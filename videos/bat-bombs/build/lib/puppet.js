// Flat 2D puppets that live in the 3D world.
// Each character is redrawn every frame on its own canvas (thick black outlines, flat fills),
// mapped onto a plane that turns about its vertical axis to face the camera (feet stay on the ground, real shadow).
// They always breathe, blink on a seeded schedule, ease between expressions and flap their mouths from the voice envelope.
import * as THREE from 'three';
import { lerp, clamp01, smooth, mulberry } from './core.js';

export const PX = 400;            // canvas pixels per metre
const CW = 512, CH = 820, GY = CH - 22;   // canvas size; ground line
const INK = '#111';

// ---------------------------------------------------------------- expressions (numeric, blendable)
const BASE = { brow: 0, browY: 0, open: 1, pupil: 1, mw: 0.5, mo: 0, mc: 0.15, teeth: 0, red: 0, steam: 0, sweat: 0, shake: 0, skew: 0, soot: 0, lookX: 0.35, lookY: 0 };
export const EXPR = {
  neutral: {},
  smug: { brow: -0.3, open: 0.55, mc: 0.55, skew: 0.7, lookX: 0.5 },
  deadpan: { open: 0.5, pupil: 0.8, mw: 0.45, mc: 0 },
  rage: { brow: -1, open: 1.05, pupil: 0.5, mw: 0.95, mo: 0.85, mc: -0.7, teeth: 1, red: 1, steam: 1, shake: 1 },
  shock: { brow: 0.9, browY: 0.6, open: 1.45, pupil: 0.33, mw: 0.45, mo: 1, mc: 0, sweat: 1, shake: 0.5 },
  fear: { brow: 1, browY: 0.3, open: 1.35, pupil: 0.38, mw: 0.85, mo: 0.45, mc: -0.6, teeth: 1, sweat: 1, shake: 1 },
  laugh: { brow: 0.35, open: 0.12, mw: 0.9, mo: 0.85, mc: 1, teeth: 1 },
  happy: { brow: 0.3, mw: 0.6, mo: 0.15, mc: 0.85 },
  proud: { brow: 0.15, open: 0.55, mw: 0.6, mc: 0.75, lookX: 0.6 },
  sly: { brow: -0.45, open: 0.6, mw: 0.6, mc: 0.6, skew: 1, lookX: 0.7 },
  doubt: { brow: -0.5, browY: -0.1, open: 0.7, mw: 0.4, mc: -0.3, skew: -0.6 },
  scorched: { open: 0.45, pupil: 0.75, mw: 0.4, mc: -0.1, soot: 1 },
};
const ex = (n) => ({ ...BASE, ...EXPR[n] });

// timeline [[t, name], ...] -> blended params (0.14 s ease between expressions)
export function exprAt(list, t) {
  let i = 0;
  while (i + 1 < list.length && list[i + 1][0] <= t) i++;
  const cur = ex(list[i][1]);
  if (i === 0 || t - list[i][0] > 0.14) return cur;
  const prev = ex(list[i - 1][1]), k = smooth((t - list[i][0]) / 0.14);
  const o = {};
  for (const key in cur) o[key] = lerp(prev[key], cur[key], k);
  return o;
}
// seeded blinks every 2-5 s (0.13 s long)
export function blinkAt(seed, t) {
  const r = mulberry(seed);
  let s = r() * 2;
  while (s < t + 1) {
    const d = t - s;
    if (d >= 0 && d < 0.13) return Math.sin((d / 0.13) * Math.PI);
    s += 2 + r() * 3;
  }
  return 0;
}

// ---------------------------------------------------------------- poses (2D, facing right; angles in degrees)
// arms: [shoulder angle (0 = hanging, 90 = forward, 180 = up), elbow bend (+ = forearm swings forward/up)]
export const POSE = {
  stand: { f: [12, 18], b: [-10, 14], lean: 0 },
  point: { f: [92, 4], b: [-8, 16], lean: 4 },
  fists: { f: [100, 70], b: [88, 78], lean: -4 },
  hips: { f: [-28, 95], b: [-30, 95], lean: -3 },
  fold: { f: [28, 118], b: [24, 122], lean: -4 },
  hold: { f: [38, 92], b: [30, 98], lean: 2 },
  tray: { f: [62, 28], b: [58, 30], lean: -3 },
  shrug: { f: [35, 120], b: [-30, 120], lean: 0 },
  belly: { f: [22, 100], b: [18, 105], lean: -8 },
  panic: { f: [118, 40], b: [104, 48], lean: 6 },
  present: { f: [60, 20], b: [-12, 15], lean: 3 },
};
export function poseAt(list, t) {
  let i = 0;
  while (i + 1 < list.length && list[i + 1][0] <= t) i++;
  const cur = POSE[list[i][1]];
  if (i === 0 || t - list[i][0] > 0.25) return { ...cur };
  const prev = POSE[list[i - 1][1]], k = smooth((t - list[i][0]) / 0.25);
  return { f: [lerp(prev.f[0], cur.f[0], k), lerp(prev.f[1], cur.f[1], k)], b: [lerp(prev.b[0], cur.b[0], k), lerp(prev.b[1], cur.b[1], k)], lean: lerp(prev.lean, cur.lean, k) };
}

// ---------------------------------------------------------------- costumes
export const KINDS = {
  general: { body: '#5d6638', dark: '#454c28', pants: '#4f5730', w: 0.5, belly: 1, hair: '#ddd', cap: 'peaked', stache: true, medals: true, belt: '#3a2a18' },
  dentist: { body: '#eef1f2', dark: '#c9d0d4', pants: '#3b3f4a', w: 0.4, hair: '#6b4426', coat: true, tie: '#b8262c', mirror: true },
  airman: { body: '#b49a68', dark: '#957d52', pants: '#8a7550', w: 0.42, hair: '#2a1d12', cap: 'side', belt: '#5a4528' },
};

function limb(g, ax, ay, a1, l1, a2, l2, col, w) {
  // angles: 0 = straight down, positive rotates toward +x (facing side)
  const kx = ax + Math.sin(a1) * l1, ky = ay + Math.cos(a1) * l1;
  const ex2 = kx + Math.sin(a1 + a2) * l2, ey2 = ky + Math.cos(a1 + a2) * l2;
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = INK; g.lineWidth = w + 12;
  g.beginPath(); g.moveTo(ax, ay); g.lineTo(kx, ky); g.lineTo(ex2, ey2); g.stroke();
  g.strokeStyle = col; g.lineWidth = w;
  g.beginPath(); g.moveTo(ax, ay); g.lineTo(kx, ky); g.lineTo(ex2, ey2); g.stroke();
  return [ex2, ey2, a1 + a2];
}
const D = Math.PI / 180;
function circle(g, x, y, r, fill, lw = 7) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); } }
function ellipse(g, x, y, rx, ry, fill, lw = 6, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); } }

// draw a whole person facing right. s = {kind, t, e (expr params), p (pose), blink, talk, breath, walk:{phase, amt}, glint, carry}
export function drawPerson(g, s) {
  const K = KINDS[s.kind];
  const { e, p, t } = s;
  g.clearRect(0, 0, CW, CH);
  const r = mulberry(Math.floor(t * 30) * 7 + 3);
  const shake = e.shake * 3.2;
  const jx = (r() - 0.5) * shake, jy = (r() - 0.5) * shake;
  const br = s.breath;                       // -1..1
  const cx = CW / 2 + jx;
  // legs
  const legL = 168;
  const w = s.walk || { phase: 0, amt: 0 };
  const swing = Math.sin(w.phase) * 32 * w.amt, knee = Math.max(0, Math.cos(w.phase)) * 40 * w.amt;
  const lift = Math.abs(Math.sin(w.phase)) * 10 * w.amt;
  const hipY = GY - legL * 2 + 6 - lift * 0.4 + jy + (s.crouch || 0) * 60;
  const hipX = cx;
  const torsoH = 215 * (1 + br * 0.018), torsoW = K.w * PX * (1 + br * 0.022);
  const lean = (p.lean + (s.leanAdd || 0)) * D;
  const shY = hipY - torsoH;
  const shX = hipX + Math.sin(lean) * torsoH;
  // back leg, back arm (shaded)
  const legW = 26;
  const cr = (s.crouch || 0) * 50;
  const kB = Math.max(0, Math.sin(w.phase + Math.PI)) * 45 * w.amt + cr, kF = Math.max(0, Math.sin(w.phase)) * 45 * w.amt + cr;
  const bk = limb(g, hipX - 10, hipY, (-4 - swing + kB * 0.5) * D, legL, -kB * D, legL, K.pants, legW);
  ellipse(g, bk[0] + 14, Math.min(GY - 8, bk[1] + 4), 30, 13, '#1b1b1b', 5);
  const fk = limb(g, hipX + 10, hipY, (4 + swing + kF * 0.5) * D, legL, -kF * D, legL, K.pants, legW);
  ellipse(g, fk[0] + 14, Math.min(GY - 8, fk[1] + 4), 30, 13, '#1b1b1b', 5);
  const armL = 118, armW = 22;
  const bArm = limb(g, shX - 8, shY + 22, -p.b[0] * D * -1, armL, p.b[1] * D, armL, K.dark, armW);
  circle(g, bArm[0], bArm[1], 15, '#e9e9e4', 6);
  // torso
  g.save();
  g.translate(hipX, hipY); g.rotate(lean);
  const tw = torsoW, belly = (K.belly || 0) * 22;
  g.beginPath();
  g.moveTo(-tw * 0.42, 0);
  g.bezierCurveTo(-tw * 0.55, -torsoH * 0.5, -tw * 0.5, -torsoH * 0.95, -tw * 0.3, -torsoH);
  g.lineTo(tw * 0.3, -torsoH);
  g.bezierCurveTo(tw * 0.5 + belly * 0.3, -torsoH * 0.9, tw * 0.55 + belly, -torsoH * 0.35, tw * 0.42, 0);
  g.closePath();
  g.fillStyle = K.body; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
  if (K.coat) { // white coat: skirt, lapels, tie, pocket
    g.beginPath(); g.moveTo(-tw * 0.44, -4); g.lineTo(-tw * 0.5, 70); g.lineTo(tw * 0.5, 70); g.lineTo(tw * 0.44, -4); g.closePath();
    g.fillStyle = K.body; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(tw * 0.05, -torsoH); g.lineTo(tw * 0.16, -torsoH * 0.55); g.lineTo(tw * 0.0, 60); g.lineWidth = 5; g.stroke();
    g.beginPath(); g.moveTo(tw * 0.2, -torsoH + 4); g.lineTo(tw * 0.26, -torsoH * 0.6); g.lineTo(tw * 0.32, -torsoH + 4); g.closePath(); g.fillStyle = K.tie; g.fill(); g.lineWidth = 4; g.stroke();
    g.fillStyle = '#9aa'; g.fillRect(-tw * 0.3, -torsoH * 0.55, 34, 6);
  }
  if (K.belt) { g.fillStyle = K.belt; g.fillRect(-tw * 0.45, -30, tw * 0.9 + belly * 0.6, 20); g.lineWidth = 4; g.strokeRect(-tw * 0.45, -30, tw * 0.9 + belly * 0.6, 20); g.fillStyle = '#d8b24a'; g.fillRect(tw * 0.18, -28, 18, 16); }
  if (K.medals) {
    const cols = [['#c03', '#fff', '#04a'], ['#2a6', '#fd2', '#c03'], ['#04a', '#c03', '#fd2']];
    cols.forEach((row, i) => row.forEach((c, j) => { g.fillStyle = c; g.fillRect(tw * 0.02 + j * 17, -torsoH * 0.7 + i * 13, 16, 11); g.lineWidth = 2; g.strokeRect(tw * 0.02 + j * 17, -torsoH * 0.7 + i * 13, 16, 11); }));
    g.fillStyle = '#d8b24a'; g.fillRect(-tw * 0.32, -torsoH - 4, tw * 0.62, 10); // shoulder board
  }
  if (e.soot > 0) { g.globalAlpha = 0.7 * e.soot; g.fillStyle = '#222'; for (let k = 0; k < 6; k++) { const q = mulberry(k + 11); g.beginPath(); g.arc((q() - 0.5) * tw * 0.8, -q() * torsoH, 12 + q() * 18, 0, 7); g.fill(); } g.globalAlpha = 1; }
  g.restore();
  // head
  const tilt = (s.headTilt || 0) * D + lean * 0.4;
  const hR = 84;
  const hx = shX + Math.sin(tilt) * 30 + 6, hy = shY - 20 - hR + br * 2.5;
  g.save();
  g.translate(hx, hy); g.rotate(tilt);
  const skin = e.soot > 0.5 ? '#9a9a96' : `rgb(${246},${Math.round(lerp(246, 120, e.red))},${Math.round(lerp(242, 105, e.red))})`;
  // hair (behind)
  if (K.hair && !K.cap) { ellipse(g, -14, -34, 84, 58, K.hair, 6); }
  if (K.hair && K.cap === 'side') { ellipse(g, -6, -36, 84, 52, K.hair, 6); }
  circle(g, 0, 0, hR, skin, 7);
  if (e.soot > 0) { g.globalAlpha = 0.55 * e.soot; g.fillStyle = '#333'; [[-30, 20, 30], [30, -30, 22], [10, 40, 18], [-45, -20, 20]].forEach(([a, b, c]) => { g.beginPath(); g.arc(a, b, c, 0, 7); g.fill(); }); g.globalAlpha = 1; }
  // eyes
  const fx = 22; // features shifted toward the facing side (3/4 view)
  const blink = s.blink;
  const open = Math.max(0.04, e.open * (1 - blink));
  const look = [e.lookX * 7, e.lookY * 7];
  for (const [ox, sc] of [[-12, 0.92], [40, 1]]) {
    const exx = fx + ox, eyy = -6 - e.browY * 2;
    const rx = 20 * sc, ry = 25 * sc * Math.min(1.25, Math.max(open, 0.04));
    ellipse(g, exx, eyy, rx * (open > 1 ? 1 + (open - 1) * 0.6 : 1), ry, '#fff', 5);
    if (open > 0.12) {
      const pr = 8.5 * e.pupil * sc;
      circle(g, exx + look[0] + (r() - 0.5) * shake * 0.5, eyy + look[1] + Math.min(4, ry * 0.15), pr, INK, 0);
      if (e.pupil > 0.6) circle(g, exx + look[0] + 3, eyy + look[1] - 3, 2.6, '#fff', 0);
    }
    // upper lid (droop) for half-open looks
    if (open < 0.95 && open > 0.12) {
      g.save(); g.beginPath(); g.ellipse(exx, eyy, rx + 1, 25 * sc, 0, 0, Math.PI * 2); g.clip();
      g.fillStyle = skin; g.fillRect(exx - rx - 2, eyy - 30 * sc, rx * 2 + 4, 30 * sc * (1 - open) * 1.6);
      g.restore();
      g.beginPath(); g.moveTo(exx - rx, eyy - 25 * sc + 50 * sc * (1 - open) * 0.8); g.lineTo(exx + rx, eyy - 25 * sc + 50 * sc * (1 - open) * 0.8 + e.skew * 4); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    }
    if (open <= 0.12) { g.beginPath(); g.moveTo(exx - rx, eyy); g.quadraticCurveTo(exx, eyy + 7, exx + rx, eyy); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); }
    // brow: inner end toward the face centre (between the eyes, x ~ fx+14)
    const inner = ox < fx - 4 ? 1 : -1; // left eye's inner end is to its right
    const by = eyy - 34 * sc - e.browY * 10 - (open > 1 ? (open - 1) * 20 : 0);
    const tiltB = e.brow * 9; // + = worried (inner up)
    const yIn = by - tiltB, yOut = by + tiltB * 0.4;
    const xIn = exx + 18 * inner, xOut = exx - 18 * inner;
    g.beginPath(); g.moveTo(xOut, yOut); g.lineTo(xIn, yIn);
    g.lineWidth = 9; g.lineCap = 'round'; g.strokeStyle = INK; g.stroke();
  }
  // nose (small)
  g.beginPath(); g.arc(fx + 20, 18, 8, -0.6, 2.2); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  // mouth
  const talk = s.talk || 0;
  const mo = clamp01(e.mo + talk * 0.75), mw = (e.mw + talk * 0.15) * 62, mc = e.mc;
  const mx = fx + 16 + e.skew * 6, my = 46;
  if (K.stache) {
    // big moustache over the mouth
    g.save(); g.translate(fx + 18, 32);
    for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * 22, 0, 28, 13, sd * 0.25 - mc * 0.15 * sd, 0, Math.PI * 2); g.fillStyle = '#e8e6e0'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); }
    g.restore();
  }
  if (mo > 0.08) {
    const h = 6 + mo * 34;
    g.beginPath();
    g.moveTo(mx - mw / 2, my - mc * 6);
    g.quadraticCurveTo(mx, my + mc * 10 - 4, mx + mw / 2, my - mc * 6 + e.skew * -6);
    g.quadraticCurveTo(mx, my + h + mc * 8, mx - mw / 2, my - mc * 6);
    g.closePath();
    g.fillStyle = '#5a1418'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    g.save(); g.clip();
    if (e.teeth > 0.3) { g.fillStyle = '#fff'; g.fillRect(mx - mw / 2, my - 12, mw, 10 + 2 * mo); }
    g.fillStyle = '#e0626a'; g.beginPath(); g.ellipse(mx, my + h * 0.85 + mc * 6, mw * 0.3, h * 0.35, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  } else {
    g.beginPath(); g.moveTo(mx - mw / 2, my - mc * 8 - e.skew * 6); g.quadraticCurveTo(mx, my + mc * 12, mx + mw / 2, my - mc * 8 + e.skew * 6); g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = INK; g.stroke();
  }
  // blush
  g.globalAlpha = 0.35; circle(g, fx + 58, 28, 12, '#ff7a7a', 0); g.globalAlpha = 1;
  // hats / gear
  if (K.cap === 'peaked') {
    g.save(); g.translate(0, -hR + 18);
    g.beginPath(); g.moveTo(-82, 0); g.quadraticCurveTo(-70, -66, 10, -70); g.quadraticCurveTo(92, -64, 92, -6); g.closePath();
    g.fillStyle = K.body; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    g.fillStyle = '#3a2a18'; g.fillRect(-80, -12, 168, 16); g.strokeRect(-80, -12, 168, 16);
    g.beginPath(); g.moveTo(40, 2); g.quadraticCurveTo(98, 0, 118, 16); g.lineTo(60, 14); g.closePath(); g.fillStyle = '#151515'; g.fill(); g.stroke();
    circle(g, 40, -34, 12, '#e3bd4f', 4);
    if (s.capSmoke) { g.globalAlpha = 0.5; for (let k = 0; k < 4; k++) circle(g, 10 + Math.sin(t * 3 + k) * 12, -90 - ((t * 60 + k * 30) % 120), 14 + k * 4, '#555', 0); g.globalAlpha = 1; }
    g.restore();
  }
  if (K.cap === 'side') {
    g.beginPath(); g.moveTo(-70, -hR + 30); g.lineTo(-40, -hR - 18); g.lineTo(60, -hR - 10); g.lineTo(76, -hR + 34); g.closePath();
    g.fillStyle = K.dark; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  }
  if (K.mirror) {
    g.beginPath(); g.moveTo(-84, -44); g.quadraticCurveTo(0, -66, 84, -44); g.lineWidth = 9; g.strokeStyle = '#333'; g.stroke();
    circle(g, fx + 14, -64, 30, '#cfd8de', 6);
    circle(g, fx + 14, -64, 22, '#e9f2f6', 0);
    g.beginPath(); g.arc(fx + 14, -64, 7, 0, 7); g.fillStyle = '#556'; g.fill();
    const gl = s.glint || 0;
    if (gl > 0) { g.save(); g.translate(fx + 2, -76); g.rotate(t * 2); g.fillStyle = `rgba(255,255,255,${gl})`; for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -4); g.lineTo(0 + 40 * gl, 0); g.lineTo(0, 4); g.fill(); } g.restore(); }
  }
  g.restore();
  // overlays: steam, sweat
  if (e.steam > 0.05) {
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) {
      const ph = ((t * 1.6 + k / 3) % 1);
      g.globalAlpha = e.steam * (1 - ph) * 0.9;
      circle(g, hx + sd * (hR + 10 + ph * 40), hy - 10 - ph * 90, 14 + ph * 22, '#fafafa', 4);
    }
    g.globalAlpha = 1;
  }
  if (e.sweat > 0.05) {
    const ph = (t * 0.9) % 1;
    g.globalAlpha = e.sweat;
    g.save(); g.translate(hx - hR * 0.55, hy - hR * 0.35 + ph * 50);
    g.beginPath(); g.moveTo(0, -18); g.quadraticCurveTo(13, 4, 0, 10); g.quadraticCurveTo(-13, 4, 0, -18); g.fillStyle = '#7fd4ff'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    g.restore(); g.globalAlpha = 1;
  }
  // front arm last (over the torso)
  const fArm = limb(g, shX + 8, shY + 22, p.f[0] * D, armL, p.f[1] * D, armL, K.body === '#eef1f2' ? '#e4e8ea' : K.body, armW);
  circle(g, fArm[0], fArm[1], 16, '#f4f4ef', 6);
  return { hand: fArm, backHand: bArm, head: [hx, hy], mirror: [hx + fx + 14, hy - 64] };
}

// ---------------------------------------------------------------- bats
// cell is 256 x 256. state: {flap 0..1 (wing angle), hang (upside down), eyes: 'sleep'|'open'|'wide'|'smirk'|'panic', bomb, timer 0..1, frost, zzz, t}
export function drawBat(g, x0, y0, S, st) {
  const k = S / 256;
  g.save(); g.translate(x0 + S / 2, y0 + S / 2); g.scale(k, k);
  if (st.hang) g.rotate(Math.PI);
  const body = st.frost ? '#5a5a78' : '#4a3a52', belly = st.frost ? '#9aa0bf' : '#7d6a80', wingC = st.frost ? '#3e3e58' : '#2f2436';
  g.lineJoin = 'round'; g.lineCap = 'round';
  // wings
  const a = st.wrap ? 0 : lerp(-0.9, 0.75, st.flap ?? 0.5);
  for (const sd of [-1, 1]) {
    g.save(); g.translate(sd * 26, -8); g.scale(sd, 1); g.rotate(-a);
    g.beginPath();
    if (st.wrap) { // wrapped around the body like a cloak
      g.moveTo(0, -30); g.quadraticCurveTo(40, -10, 24, 62); g.quadraticCurveTo(0, 70, -14, 50); g.closePath();
    } else {
      g.moveTo(0, -10); g.lineTo(46, -40); g.lineTo(100, -30); g.lineTo(118, 6);
      g.quadraticCurveTo(100, 0, 92, 22); g.quadraticCurveTo(76, 10, 64, 34); g.quadraticCurveTo(46, 20, 30, 40); g.lineTo(0, 22); g.closePath();
    }
    g.fillStyle = wingC; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    if (!st.wrap) { g.beginPath(); g.moveTo(46, -40); g.lineTo(64, 34); g.moveTo(100, -30); g.lineTo(92, 22); g.lineWidth = 4; g.stroke(); }
    g.restore();
  }
  // ears
  for (const sd of [-1, 1]) {
    g.beginPath(); g.moveTo(sd * 14, -54); g.lineTo(sd * 40, -104); g.lineTo(sd * 46, -44); g.closePath();
    g.fillStyle = body; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(sd * 22, -56); g.lineTo(sd * 38, -88); g.lineTo(sd * 40, -52); g.closePath(); g.fillStyle = '#d98ca0'; g.fill();
  }
  // body + head
  ellipse(g, 0, 18, 40, 50, body, 7);
  ellipse(g, 0, 26, 25, 32, belly, 0);
  circle(g, 0, -34, 44, body, 7);
  // eyes
  const eyes = st.eyes || 'open';
  for (const sd of [-1, 1]) {
    const ex2 = sd * 17, ey2 = -38;
    if (eyes === 'sleep') { g.beginPath(); g.arc(ex2, ey2 - 2, 10, 0.2, Math.PI - 0.2); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); continue; }
    const big = eyes === 'wide' || eyes === 'panic' ? 1.35 : 1;
    ellipse(g, ex2, ey2, 13 * big, 16 * big, '#fff', 5);
    const pr = eyes === 'panic' ? 3.5 : eyes === 'wide' ? 5.5 : 6.5;
    const jit = eyes === 'panic' ? Math.sin((st.t || 0) * 70 + sd) * 2 : 0;
    circle(g, ex2 + 2 * sd * 0 + 2 + jit, ey2 + 2, pr, INK, 0);
    if (eyes === 'smirk') { g.fillStyle = body; g.fillRect(ex2 - 15, ey2 - 20, 30, 15); g.beginPath(); g.moveTo(ex2 - 14, ey2 - 5 + sd * 2); g.lineTo(ex2 + 14, ey2 - 5 - sd * 2); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); }
  }
  // mouth
  g.beginPath();
  if (eyes === 'smirk') { g.moveTo(-14, -16); g.quadraticCurveTo(4, -4, 18, -20); }
  else if (eyes === 'panic' || eyes === 'wide') { g.ellipse(0, -14, 9, 8, 0, 0, Math.PI * 2); }
  else if (eyes === 'sleep') { g.moveTo(-8, -15); g.quadraticCurveTo(0, -11, 8, -15); }
  else { g.moveTo(-12, -17); g.quadraticCurveTo(0, -7, 12, -17); }
  g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  if (eyes === 'panic' || eyes === 'wide') { g.fillStyle = '#5a1418'; g.fill(); }
  // fangs
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-6, -14); g.lineTo(-3, -6); g.lineTo(0, -14); g.fill(); g.beginPath(); g.moveTo(3, -14); g.lineTo(6, -6); g.lineTo(9, -14); g.fill();
  // feet
  for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 14, 64); g.lineTo(sd * 18, 80); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); }
  // the bomb: a little grey capsule strapped to the belly, red band, timer dial
  if (st.bomb) {
    g.save(); g.translate(0, 34);
    g.fillStyle = '#5a3a22'; g.fillRect(-42, -6, 84, 9); g.lineWidth = 3; g.strokeStyle = INK; g.strokeRect(-42, -6, 84, 9);
    g.beginPath(); g.roundRect(-14, -16, 28, 52, 13); g.fillStyle = '#9aa2a8'; g.fill(); g.lineWidth = 5; g.stroke();
    g.fillStyle = '#c62828'; g.fillRect(-13, 14, 26, 7);
    if (st.timer != null) {
      circle(g, 0, -1, 9, '#fff', 3);
      const ang = st.timer * Math.PI * 2;
      g.beginPath(); g.moveTo(0, -1); g.lineTo(Math.sin(ang) * 7, -1 - Math.cos(ang) * 7); g.lineWidth = 2.5; g.strokeStyle = '#c00'; g.stroke();
    }
    g.restore();
  }
  // frost sparkle + Zzz (drawn upright even when hanging)
  g.restore();
  g.save(); g.translate(x0 + S / 2, y0 + S / 2); g.scale(k, k);
  if (st.frost) { g.fillStyle = 'rgba(230,245,255,0.9)'; for (let i = 0; i < 9; i++) { const q = mulberry(i + 40); g.fillRect((q() - 0.5) * 120, (q() - 0.5) * 140, 4, 4); } }
  if (st.zzz) {
    g.font = '900 34px Inter'; g.lineWidth = 6; g.strokeStyle = INK; g.fillStyle = '#fff';
    const ph = ((st.t || 0) * 0.6) % 1;
    ['z', 'Z'].forEach((c, i) => { const p2 = (ph + i * 0.5) % 1; g.globalAlpha = Math.sin(p2 * Math.PI); g.strokeText(c, 46 + p2 * 30, -40 - p2 * 60 - i * 6); g.fillText(c, 46 + p2 * 30, -40 - p2 * 60 - i * 6); });
    g.globalAlpha = 1;
  }
  g.restore();
}

// ---------------------------------------------------------------- puppet mesh (a person)
export function makePerson(kind, seed = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = CW; canvas.height = CH;
  const g = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const geo = new THREE.PlaneGeometry(CW / PX, CH / PX);
  geo.translate(0, CH / PX / 2 - (CH - GY) / PX, 0);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
  mesh.name = kind;
  // soft contact shadow under the feet
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: 0.55 }));
  blob.rotation.x = -Math.PI / 2; blob.scale.set(1, 0.55, 1); blob.position.y = 0.012;
  blob.userData.noOcclude = true;
  const root = new THREE.Group();
  root.add(mesh, blob);
  root.name = kind;
  let anchors = null;
  return {
    root, mesh,
    // pose for time t. o = {pos, yaw (world facing), expr, pose, talk, walk, glint, tint, ...}
    update(t, cam, o) {
      root.position.copy(o.pos);
      root.visible = o.visible !== false;
      if (!root.visible) return;
      // turn the plane to the camera (vertical axis only), flip so the drawn character faces its world direction
      const dx = cam.x - o.pos.x, dz = cam.z - o.pos.z;
      const camYaw = Math.atan2(dx, dz);
      mesh.rotation.y = camYaw;
      const fwx = Math.sin(o.yaw), fwz = Math.cos(o.yaw);
      const rightX = Math.cos(camYaw), rightZ = -Math.sin(camYaw); // the plane's +x in world
      const side = fwx * rightX + fwz * rightZ;
      mesh.scale.x = o.face ?? (side >= 0 ? 1 : -1);
      const breathRate = o.pant ? 0.55 : 3.4;
      anchors = drawPerson(g, {
        kind, t, e: o.expr, p: o.pose, blink: blinkAt(seed, t), talk: o.talk || 0,
        breath: Math.sin((t / breathRate) * Math.PI * 2 + seed), walk: o.walk, glint: o.glint, capSmoke: o.capSmoke,
        headTilt: o.headTilt, leanAdd: o.leanAdd, crouch: o.crouch,
      });
      tex.needsUpdate = true;
      mat.color.copy(o.tint || WHITE);
    },
    // canvas point -> world point (for things held in hands, the head mirror, etc.)
    world(cx, cy) {
      const lx = (cx - CW / 2) / PX * mesh.scale.x, ly = (GY - cy) / PX;
      mesh.updateMatrixWorld(true);
      return mesh.localToWorld(new THREE.Vector3(lx, ly, 0.01));
    },
    get anchors() { return anchors; },
  };
}
const WHITE = new THREE.Color(1, 1, 1);
let _blob = null;
function blobTex() {
  if (_blob) return _blob;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,0.9)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  _blob = new THREE.CanvasTexture(c);
  return _blob;
}

// ---------------------------------------------------------------- a single hero bat (own canvas, camera-facing)
export function makeHeroBat(size = 0.42) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  mesh.castShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
  return {
    mesh,
    update(t, cam, o) {
      mesh.visible = o.visible !== false;
      if (!mesh.visible) return;
      mesh.position.copy(o.pos);
      mesh.quaternion.copy(cam.quaternion); // fully camera-facing
      if (o.roll) mesh.rotateZ(o.roll);
      g.clearRect(0, 0, 256, 256);
      drawBat(g, 0, 0, 256, { ...o, t });
      tex.needsUpdate = true;
      mat.color.copy(o.tint || WHITE);
    },
  };
}

// ---------------------------------------------------------------- crowds of bats: one Points draw call over an atlas
// atlas cells (4 x 4 of 256 px): 0-7 flight frames, 8 hang+sleep+frost, 9 hang+sleep, 10 hang+open, 11 hang+smirk, 12 fly+bomb (flap .2), 13 fly+bomb (flap .8), 14 silhouette flap up, 15 silhouette flap down
let ATLAS = null;
export function batAtlas() {
  if (ATLAS) return ATLAS;
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d');
  const cells = [];
  for (let i = 0; i < 8; i++) cells.push({ flap: 0.5 + 0.5 * Math.sin((i / 8) * Math.PI * 2), eyes: 'open', bomb: true });
  cells.push({ hang: true, wrap: true, eyes: 'sleep', bomb: true, frost: true }, { hang: true, wrap: true, eyes: 'sleep', bomb: true }, { hang: true, wrap: true, eyes: 'open', bomb: true }, { hang: true, wrap: true, eyes: 'smirk', bomb: true });
  cells.push({ flap: 0.2, eyes: 'wide', bomb: true }, { flap: 0.8, eyes: 'wide', bomb: true });
  cells.forEach((st, i) => drawBat(g, (i % 4) * 256, Math.floor(i / 4) * 256, 256, st));
  // silhouettes for the far swarm
  for (const [i, fl] of [[14, 1], [15, 0]]) {
    const x = (i % 4) * 256, y = Math.floor(i / 4) * 256;
    const tmp = document.createElement('canvas'); tmp.width = tmp.height = 256;
    drawBat(tmp.getContext('2d'), 0, 0, 256, { flap: fl, eyes: 'open' });
    g.drawImage(tmp, x, y);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#1a1418'; g.fillRect(x, y, 256, 256); g.globalCompositeOperation = 'source-over';
  }
  ATLAS = new THREE.CanvasTexture(c);
  ATLAS.colorSpace = THREE.SRGBColorSpace;
  ATLAS.generateMipmaps = true;
  return ATLAS;
}
export function makeBatCloud(n) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('frame', new THREE.BufferAttribute(new Float32Array(n), 1));
  geo.setAttribute('size', new THREE.BufferAttribute(new Float32Array(n), 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: batAtlas() }, scale: { value: 1000 }, tint: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: `attribute float frame; attribute float size; varying float vF; uniform float scale;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = size * scale / max(0.05,-mv.z); vF = frame; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 tint; varying float vF;
      void main(){ float f = floor(vF + 0.5); float c = mod(f, 4.0), r = floor(f / 4.0);
        vec2 uv = vec2((c + gl_PointCoord.x) / 4.0, 1.0 - (r + gl_PointCoord.y) / 4.0);
        vec4 col = texture2D(map, uv); if (col.a < 0.45) discard; gl_FragColor = vec4(col.rgb * tint, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.userData.noOcclude = true;
  return {
    pts,
    // fill(i, pos, frame, sizeMetres)
    set(i, p, frame, size) { const a = geo.attributes; a.position.setXYZ(i, p.x, p.y, p.z); a.frame.setX(i, frame); a.size.setX(i, size); },
    hideFrom(k) { for (let i = k; i < n; i++) geo.attributes.size.setX(i, 0); },
    commit(cam, H) {
      for (const a of ['position', 'frame', 'size']) geo.attributes[a].needsUpdate = true;
      mat.uniforms.scale.value = H / 2 / Math.tan((cam.fov * Math.PI) / 360);
    },
    mat,
  };
}
