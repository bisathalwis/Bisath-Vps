// Acting helpers: place a rig on a stage with planted feet (leg IK) and hands on real targets (arm IK).
import * as THREE from 'three';
import { v3, clamp01, smooth, lerpV, Path, travel, lerp, lerpAngle, ballistic } from './core.js';
import { posePerson, armIK, legIK, gaitFoot, LEG } from './rigs.js';

export const ANK = 0.089; // ankle joint height above the sole, body units
export const IKLOG = []; // unreachable IK reports, read by the checker

const fwdOf = (yaw) => v3(Math.sin(yaw), 0, Math.cos(yaw));
const leftOf = (yaw) => v3(Math.cos(yaw), 0, -Math.sin(yaw)); // person's +x (their left)
export { fwdOf, leftOf };

// ideal standing foot ground point (stage-local) for a root at pos/yaw
export function footSpot(R, pos, yaw, side, wide = 1) {
  return pos.clone().add(leftOf(yaw).multiplyScalar((side === 'L' ? 1 : -1) * 0.14 * R.S * wide)).add(fwdOf(yaw).multiplyScalar(0.03 * R.S));
}

// Foot that re-plants only during explicit steps: steps = [[t0, t1], ...]; ideal(t) gives the ground point to plant at.
export function steppedFoot(ideal, steps, t, tFirst, lift = 0.1) {
  let from = ideal(tFirst);
  for (const [a, b] of steps) {
    if (t < a) return { p: from, lift: 0 };
    const to = ideal(b);
    if (t < b) { const k = smooth((t - a) / (b - a)); return { p: lerpV(from, to, k), lift: Math.sin(Math.PI * k) * lift }; }
    from = to;
  }
  return { p: from, lift: 0 };
}

/**
 * Place a person on a stage.
 * o.pos (stage-local root ground point), o.yaw, o.fk (posePerson params),
 * o.feet: {L: {p, lift}, R: {...}} ground points (stage-local); default = planted under the hips
 * o.hands: {L: {p: world target, pole?: world}, R}, o.lean: extra root pitch
 */
export function place(R, stage, o, tag = '') {
  if (R.root.parent !== stage) stage.add(R.root);
  R.root.position.copy(o.pos);
  if (o.quat) R.root.quaternion.copy(o.quat);
  else R.root.rotation.set(o.rootX || 0, o.yaw || 0, 0, 'YXZ');
  posePerson(R, o.fk || {});
  R.root.updateMatrixWorld(true);
  const yaw = o.yaw || 0;
  const fwdW = stage.localToWorld(o.pos.clone().add(fwdOf(yaw))).sub(stage.localToWorld(o.pos.clone()));
  const leftW = stage.localToWorld(o.pos.clone().add(leftOf(yaw))).sub(stage.localToWorld(o.pos.clone()));
  const upW = v3(0, 1, 0);
  if (o.feet !== false) {
    const tgt = {};
    for (const side of ['L', 'R']) {
      const f = (o.feet && o.feet[side]) || { p: footSpot(R, o.pos, yaw, side), lift: 0 };
      tgt[side] = { f, ank: stage.localToWorld(f.p.clone().add(v3(0, ANK * R.S + (f.lift || 0), 0))) };
    }
    // pelvis drop: if a planted foot is out of reach (slopes, long strides, rungs) the hips sink instead of the foot floating
    const reach = (LEG.Lu + LEG.Lf) * R.J.hips.getWorldScale(v3()).y * 0.985;
    let drop = 0;
    for (const side of ['L', 'R']) {
      const hipW = R.J['leg' + side].getWorldPosition(v3());
      const d = tgt[side].ank.clone().sub(hipW);
      const h2 = d.x * d.x + d.z * d.z;
      if (h2 < reach * reach && d.length() > reach) drop = Math.max(drop, -d.y - Math.sqrt(reach * reach - h2));
    }
    if (drop > 0) {
      drop = Math.min(drop, 0.3 * R.S);
      R.root.position.y -= drop / stage.getWorldScale(v3()).y;
      R.root.updateMatrixWorld(true);
    }
    for (const side of ['L', 'R']) {
      const { f, ank } = tgt[side];
      const hipW = R.J['leg' + side].getWorldPosition(v3());
      const pole = hipW.clone().add(fwdW.clone().multiplyScalar(1.5)).add(leftW.clone().multiplyScalar((side === 'L' ? 1 : -1) * 0.15));
      if (!legIK(R, side, ank, f.pole || pole)) IKLOG.push(`${tag} leg${side} d=${ank.distanceTo(hipW).toFixed(3)}/${reach.toFixed(3)} drop=${drop.toFixed(3)}`);
    }
  }
  if (o.hands) {
    for (const side of ['L', 'R']) {
      const h = o.hands[side];
      if (!h) continue;
      const sh = R.J['arm' + side].getWorldPosition(v3());
      const hp = typeof h.p === 'function' ? h.p() : h.p;
      const pole = h.pole || sh.clone().add(leftW.clone().multiplyScalar((side === 'L' ? 1 : -1) * 0.7)).add(fwdW.clone().multiplyScalar(-0.5)).add(upW.clone().multiplyScalar(-0.6));
      if (!armIK(R, side, hp, pole) && !h.soft) IKLOG.push(`${tag} arm${side} d=${hp.distanceTo(sh).toFixed(3)} dv=${R.root.worldToLocal(hp.clone()).sub(R.root.worldToLocal(sh.clone())).toArray().map((x) => x.toFixed(2))} root=${R.root.position.toArray().map((x) => x.toFixed(2))}`);
    }
  }
  R.root.updateMatrixWorld(true);
}

/** Walk along a Path between t0 and t1 (trapezoid speed), feet planted with gaitFoot. Returns {pos, yaw, s, moving, phase}. */
export function walkState(R, path, t, t0, t1, { stride = 1.05, ease = 0.4, sep = 0.13 } = {}) {
  const s = travel(t, t0, t1, path.length, ease);
  const pos = path.at(s);
  const yaw = path.yaw(Math.min(path.length - 0.01, s));
  const k = R.S;
  const feet = {};
  for (const side of ['L', 'R']) { const g = gaitFoot(path, s, stride * k, sep * k, side, k); feet[side] = { p: g.p, lift: g.lift }; }
  const phase = (s / (stride * k)) * Math.PI * 2;
  const moving = t > t0 && t < t1;
  return { s, pos, yaw, feet, phase, moving };
}
export function walkFK(ph, amt = 1, extra = {}) {
  return {
    pelvis: -0.1 - 0.02 * Math.abs(Math.cos(ph)) * amt,
    torsoX: 0.06 * amt, torsoY: Math.sin(ph) * 0.08 * amt, hipsY: -Math.sin(ph) * 0.06 * amt,
    armL: [Math.sin(ph) * 0.4 * amt, 0, 0.1], armR: [-Math.sin(ph) * 0.4 * amt, 0, 0.1], elbowL: -0.3, elbowR: -0.3,
    ...extra,
  };
}
export const idleFK = (t, extra = {}) => ({ pelvis: -0.04 + Math.sin(t * 1.7) * 0.006, torsoX: Math.sin(t * 1.7) * 0.012, armL: [0.02, 0, 0.1], armR: [0.02, 0, 0.1], ...extra });

// Position + orientation of an object that hops along a ballistic arc (stage-local).
export function hopState(A, B, t0, T, t) {
  const p = ballistic(A, B, t0, T, t);
  const pn = ballistic(A, B, t0, T, Math.min(t0 + T, t + 0.01));
  const yaw = Math.atan2(B.x - A.x, B.z - A.z);
  const vy = (pn.y - p.y) / 0.01;
  return { p, yaw, vy };
}

// A poly-line route with per-leg timing for small animals: returns {pos, yaw, moving}
export function routeState(path, t, t0, speed, ease = 0.15) {
  const T = path.length / speed + ease;
  const s = travel(t, t0, t0 + T, path.length, ease);
  return { pos: path.at(s), yaw: path.yaw(Math.min(path.length - 0.01, Math.max(0.01, s))), moving: t > t0 && t < t0 + T, tEnd: t0 + T };
}
export { Path, lerp, lerpAngle, clamp01, smooth, lerpV };
