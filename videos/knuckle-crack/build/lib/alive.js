// The "alive" acting layer (standing user rule from episode 17: "character acting naturally, natural moment and feels
// like alive"). Pure functions of t (frames render out of order on several workers), layered on every pose:
//   breathing and slow body drift, weight shifts between the feet (with a relaxed knee), head drift that leads,
//   eye saccades (small quick jumps of the gaze, then a hold), gestures that blend over ~0.4 s with a little
//   anticipation and overshoot, never snapping, and micro-motion in the arms so no limb is ever frozen.
import * as THREE from 'three';

function h1(i, s) { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); }
// smooth 1D value noise in -1..1
export function sn(t, s = 0) { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return (h1(i, s) + (h1(i + 1, s) - h1(i, s)) * u) * 2 - 1; }
export function fsn(t, s = 0) { return sn(t, s) * 0.65 + sn(t * 2.1, s + 7) * 0.25 + sn(t * 4.3, s + 13) * 0.1; }

// weight shifts: the weight sits on one leg, then every few seconds moves across in ~0.7 s
export function weightAt(t, seed) {
  const period = 3.6 + h1(seed, 3) * 1.6, k = Math.floor((t + seed * 0.37) / period), f = (t + seed * 0.37) / period - k;
  const side = (k % 2 ? 1 : -1) * (0.55 + 0.45 * h1(k, seed));
  const prev = ((k - 1) % 2 ? 1 : -1) * (0.55 + 0.45 * h1(k - 1, seed));
  const u = Math.min(1, f * period / 0.7), e = u * u * (3 - 2 * u);
  return prev + (side - prev) * e;
}
// eye saccades: hold, jump; returns a small offset (m at ~1 m) for the look target
export function saccade(t, seed, amp = 0.05) {
  const k = Math.floor(t / 0.55 + h1(seed, 9)), ph = t / 0.55 + h1(seed, 9) - k;
  const j = (n) => new THREE.Vector3((h1(n, seed) - 0.5) * 2 * amp, (h1(n, seed + 1) - 0.5) * 1.2 * amp, 0);
  const a = j(k - 1), b = j(k), u = Math.min(1, ph / 0.08);   // 80 ms jump, then hold
  return a.lerp(b, u * u * (3 - 2 * u));
}
// the idle layer for a standing person
export function idle(t, seed, energy = 1) {
  return {
    nod: fsn(t * 0.35, seed) * 0.035 * energy,
    turn: fsn(t * 0.28, seed + 3) * 0.06 * energy,
    tilt: fsn(t * 0.31, seed + 5) * 0.035 * energy,
    lean: fsn(t * 0.22, seed + 9) * 0.012 * energy,
    yaw: fsn(t * 0.18, seed + 11) * 0.035 * energy,
    dx: fsn(t * 0.2, seed + 17) * 0.012 * energy,
    weight: weightAt(t, seed) * energy,
  };
}
// arm micro-motion: tiny independent drift on every joint
export function armsJitter(arms, t, seed, amp = 1) {
  const o = {};
  for (const s of ['L', 'R']) {
    const a = arms[s]; const k = s === 'L' ? 0 : 50;
    o[s] = { ...a, fk: a.fk.map((x, i) => x + fsn(t * 0.45, seed + k + i * 3) * (i === 2 ? 0.05 : 0.03) * amp), grip: a.grip + fsn(t * 0.6, seed + k + 20) * 0.06 * amp };
  }
  return o;
}
// smooth gesture changes: a causal filter over a pose function f(t), so any switch blends over ~0.4 s with a small
// overshoot, and never reaches back across a camera join (t0 = the start of the current shot)
const LAGS = [0, 0.07, 0.14, 0.22, 0.31, 0.42], WTS = [0.1, 0.2, 0.26, 0.22, 0.14, 0.08];
export function filterArms(f, t, t0 = -1e9, overshoot = 0.18) {
  const blend = (list) => {
    const o = {};
    for (const s of ['L', 'R']) {
      const fk = [0, 0, 0, 0]; let grip = 0, spread = 0, point = 0;
      for (const [a, w] of list) { const A = a[s]; A.fk.forEach((x, i) => { fk[i] += (x || 0) * w; }); grip += (A.grip ?? 0.3) * w; spread += (A.spread || 0) * w; point += (A.point || 0) * w; }
      o[s] = { fk, grip, spread, point };
    }
    return o;
  };
  const smoothed = blend(LAGS.map((l, i) => [f(Math.max(t0, t - l)), WTS[i]]));
  if (!overshoot) return smoothed;
  // overshoot: push past the target by a fraction of the recent change, fading as the pose settles
  const now = f(t), late = f(Math.max(t0, t - 0.3));
  for (const s of ['L', 'R']) smoothed[s].fk = smoothed[s].fk.map((x, i) => x + (now[s].fk[i] - late[s].fk[i]) * overshoot * 0.5 - (now[s].fk[i] - smoothed[s].fk[i]) * overshoot * 0.3);
  return smoothed;
}
// a laugh envelope from ranges [[t0, t1, strength]], fading in 0.15 s and out 0.35 s
export function laughAt(t, ranges) {
  let v = 0;
  for (const [a, b, k = 1] of ranges) { if (t < a || t > b + 0.35) continue; const i = Math.min(1, (t - a) / 0.15), o = t > b ? 1 - (t - b) / 0.35 : 1; v = Math.max(v, k * i * o); }
  return v;
}
// ---------------------------------------------------------------- Zack-style snappy weighted acting helpers (pure t)
/**
 * Signed anticipation -> fast snap -> overshoot -> settle envelope for gestures, head turns, recoils.
 * Returns ~ -0.22 during anticipation, peaks ~1.16 at overshoot, settles at 1.0, returns to 0 after hold+settle.
 */
export function actBeat(t, t0, { anticipate = 0.12, action = 0.16, hold = 0.55, settle = 0.28, back = 0.22, over = 0.16 } = {}) {
  const d = t - t0;
  if (d < 0) return 0;
  if (d < anticipate) { const u = d / Math.max(1e-4, anticipate); return -back * Math.sin(u * Math.PI * 0.5); }
  const a0 = d - anticipate;
  if (a0 < action) { const u = a0 / Math.max(1e-4, action), e = u * u * (3 - 2 * u); return -back + (1 + over + back) * e; }
  const h0 = a0 - action;
  if (h0 < hold) { const u = Math.min(1, h0 / 0.14); return 1 + over * (1 - u * u * (3 - 2 * u)); }
  const s0 = h0 - hold;
  if (s0 < settle) { const u = s0 / Math.max(1e-4, settle); return 1 - u * u * (3 - 2 * u); }
  return 0;
}
/**
 * Snappy expression timeline (3-frame crisp hit instead of slow mushy fades).
 * list: [[t0, exprObj], ...] sorted by time.
 */
export function snapExpr(list, t, { snapDur = 0.10 } = {}) {
  if (!list || !list.length) return {};
  let a = list[0][1];
  let out = { ...a };
  for (let i = 1; i < list.length; i++) {
    if (t < list[i][0]) break;
    const u = Math.min(1, (t - list[i][0]) / Math.max(1e-4, snapDur));
    const k = u * u * (3 - 2 * u);
    const b = list[i][1];
    a = out; out = {};
    for (const key of Object.keys({ ...a, ...b })) out[key] = (a[key] ?? 0) + ((b[key] ?? 0) - (a[key] ?? 0)) * k;
  }
  return out;
}
/**
 * Eyes dart toward the next target ~120 ms BEFORE the head/arms turn (alive, filmic acting).
 */
export function eyelineLead(t, targetFn, { lead = 0.12 } = {}) {
  return targetFn(t + lead);
}
