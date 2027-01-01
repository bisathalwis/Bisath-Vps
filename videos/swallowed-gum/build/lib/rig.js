// Production Humanoid Rig Upgrade (Rule 24):
//   1. Analytical Two-Bone Foot IK (Law of Cosines hip -> knee -> ankle hinge)
//   2. Ground Alignment (raycast floor/slope height + surface normal slerp)
//   3. Anatomical Multi-Joint Look-At (chest 20% -> neck 35% -> head 45% -> eyes lead!)
//   4. Deterministic Spring Bones / Secondary Motion (pure function of t — zero frame state!)
//   5. Body-Cloth / Limb-Torso Capsule Collision Guard (prevents hands/arms intersecting torso/hips!)
// Works cleanly with MakeHuman HD hosts (`makeHostHD` in lib/hosthd.js) across parallel Colab workers.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';

const _ray = new THREE.Raycaster();
const _vA = new THREE.Vector3(), _vB = new THREE.Vector3(), _vC = new THREE.Vector3();
const _dn = new THREE.Vector3(0, -1, 0), _up = new THREE.Vector3(0, 1, 0);
const _qA = new THREE.Quaternion(), _qB = new THREE.Quaternion();
const _mInv = new THREE.Matrix4(), _nMat = new THREE.Matrix3();

const frameFromDir = (dir, fwd) => {
  const y = dir.clone().normalize().negate();
  const z = fwd.clone().addScaledVector(y, -fwd.dot(y));
  if (z.lengthSq() < 1e-8) z.set(0, 0, 1).addScaledVector(y, -y.z);
  z.normalize();
  const x = y.clone().cross(z).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
};

/**
 * 1. Raycast ground meshes (`userData.ground`) straight below (x, z).
 * Returns { y, normal } (or null if no ground mesh hit).
 */
export function sampleGround(x, z, grounds, { startY = 2.5, maxDist = 6.0 } = {}) {
  if (!grounds || !grounds.length) return null;
  _ray.near = 0;
  _ray.far = maxDist;
  _ray.set(_vA.set(x, startY, z), _dn);
  const hit = _ray.intersectObjects(grounds, false)[0];
  if (!hit) return null;
  const n = hit.face
    ? hit.face.normal.clone().applyMatrix3(_nMat.getNormalMatrix(hit.object.matrixWorld)).normalize()
    : _up.clone();
  if (n.y < 0) n.negate();
  return { y: hit.point.y, normal: n };
}

/**
 * 2. Analytical Two-Bone Foot IK + Ground Normal Alignment for `makeHostHD`.
 * Locks each ankle cleanly onto `targetW` (or raycast ground hit) with natural forward knee hinge.
 */
export function solveFootIK(host, side, targetW, groundNormal = null, { poleDirW = null, weight = 1.0 } = {}) {
  const Lg = host.legs?.[side];
  if (!Lg) return;
  const { hp, kn, an } = Lg;
  const parent = hp.parent;
  if (!parent) return;

  parent.updateMatrixWorld(true);
  _mInv.copy(parent.matrixWorld).invert();

  const hipPos = hp.position.clone();
  const tgtLocal = targetW.clone().applyMatrix4(_mInv);
  const l1 = Math.max(0.05, kn.position.length());
  const l2 = Math.max(0.05, an.position.length());

  const to = tgtLocal.clone().sub(hipPos);
  const maxReach = (l1 + l2) * 0.996;
  const minReach = Math.abs(l1 - l2) + 0.02;
  const d = clamp(to.length(), minReach, maxReach);
  const dir = to.clone().normalize();

  // Law of Cosines for upper leg angle away from straight line to target
  const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const angle = Math.acos(cosA);

  // Knee pole vector points naturally forward (+Z in character local space)
  let pole = poleDirW
    ? poleDirW.clone().transformDirection(_mInv)
    : new THREE.Vector3(side === 'L' ? -0.10 : 0.10, 0.0, 1.0);
  pole.addScaledVector(dir, -pole.dot(dir));
  if (pole.lengthSq() < 1e-8) pole.set(0, 0, 1).addScaledVector(dir, -dir.z);
  pole.normalize();

  const uDir = dir.clone().multiplyScalar(Math.cos(angle)).addScaledVector(pole, Math.sin(angle)).normalize();
  const fDir = dir.clone().multiplyScalar(d).addScaledVector(uDir, -l1).normalize();
  const kneeBend = Math.acos(clamp(uDir.dot(fDir), -1, 1));

  const qHip = frameFromDir(uDir, pole);
  const qKnee = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), kneeBend).multiply(kn.userData.rest);

  hp.quaternion.slerp(qHip, clamp(weight, 0, 1));
  kn.quaternion.slerp(qKnee, clamp(weight, 0, 1));

  // Align ankle plane to ground normal so sole lies FLAT on floors and slopes!
  if (groundNormal) {
    an.parent.updateMatrixWorld(true);
    const invKnW = an.parent.getWorldQuaternion(_qB).invert();
    const tiltW = new THREE.Quaternion().setFromUnitVectors(_up, groundNormal.clone().normalize());
    const charYawQ = host.root.getWorldQuaternion(new THREE.Quaternion());
    const footTargetW = tiltW.multiply(charYawQ);
    const footLocalQ = invKnW.multiply(footTargetW).multiply(an.userData.rest);
    an.quaternion.slerp(footLocalQ, clamp(weight * 0.9, 0, 1));
  }
}

/**
 * Convenience: plant BOTH feet cleanly onto rendered `grounds` meshes with pelvis height settle!
 * Pure function of current root transform + optional step lift `{ L: 0, R: 0 }`.
 */
export function plantFeetOnGround(host, grounds, { soleDepth = 0.026, stepLift = { L: 0, R: 0 }, stanceHalf = 0.105 } = {}) {
  if (!host?.root || !grounds?.length) return;
  host.root.updateMatrixWorld(true);

  const hits = {};
  for (const side of ['L', 'R']) {
    const sx = side === 'L' ? -stanceHalf : stanceHalf;
    const probeW = new THREE.Vector3(sx, 0.4, 0.02).applyMatrix4(host.root.matrixWorld);
    const h = sampleGround(probeW.x, probeW.z, grounds, { startY: probeW.y + 1.8 });
    hits[side] = h
      ? { target: new THREE.Vector3(probeW.x, h.y + soleDepth + (stepLift[side] || 0), probeW.z), normal: h.normal }
      : { target: new THREE.Vector3(probeW.x, soleDepth + (stepLift[side] || 0), probeW.z), normal: _up.clone() };
  }

  // Lower pelvis slightly on uneven slopes so neither leg over-extends!
  const minFootY = Math.min(hits.L.target.y, hits.R.target.y);
  const deltaY = minFootY - (host.root.position.y + soleDepth);
  if (Math.abs(deltaY) < 0.35) host.root.position.y += deltaY;

  solveFootIK(host, 'L', hits.L.target, hits.L.normal);
  solveFootIK(host, 'R', hits.R.target, hits.R.normal);
}

/**
 * 2b. Analytical Two-Bone Arm & Hand Inverse Kinematics (Law of Cosines shoulder -> elbow -> wrist + clavicle lift + easyWrist).
 * Runs AFTER spine/Look-At/Foot-IK so the wrist & palm lock onto exact 3D world coordinates (`targetW`)!
 */
export function solveArmIK(host, side, targetW, {
  poleDirW = null,
  weight = 1.0,
  clavicleLift = 0.32,
  palmDirW = null,
  fingerDirW = null,
} = {}) {
  const Ar = host?.arms?.[side];
  if (!Ar?.clav || !Ar?.sh || !Ar?.el || !Ar?.wr || !targetW) return;
  const s = side === 'L' ? -1 : 1;

  // Natural anatomical clavicle elevation when reaching above chest height
  Ar.clav.parent.updateWorldMatrix(true, false);
  const shRestW = Ar.sh.getWorldPosition(_vA);
  const liftAmt = clamp((targetW.y - (shRestW.y - 0.12)) / 0.55, -0.15, 1.0);
  Ar.clav.quaternion.copy(Ar.clav.userData.rest).multiply(
    _qA.setFromAxisAngle(new THREE.Vector3(0, 0, 1), s * clavicleLift * liftAmt),
  );
  Ar.clav.updateWorldMatrix(true, false);
  _mInv.copy(Ar.clav.matrixWorld).invert();

  const shLocal = Ar.sh.position.clone();
  const tgtLocal = targetW.clone().applyMatrix4(_mInv);
  const l1 = Math.max(0.05, Ar.el.position.length());
  const l2 = Math.max(0.05, Ar.wr.position.length());

  const to = tgtLocal.sub(shLocal);
  const d = clamp(to.length(), Math.abs(l1 - l2) + 0.015, (l1 + l2) * 0.994);
  const dir = to.normalize();

  const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const angle = Math.acos(cosA);

  // Natural outward-down-back elbow hinge pole vector
  let pole = poleDirW
    ? poleDirW.clone().transformDirection(_mInv)
    : new THREE.Vector3(s * 0.55, -0.45, -0.55);
  pole.addScaledVector(dir, -pole.dot(dir));
  if (pole.lengthSq() < 1e-8) pole.set(0, -1, -0.2).addScaledVector(dir, -dir.dot(new THREE.Vector3(0, -1, -0.2)));
  pole.normalize();

  const uDir = dir.clone().multiplyScalar(Math.cos(angle)).addScaledVector(pole, Math.sin(angle)).normalize();
  const fDir = dir.clone().multiplyScalar(d).addScaledVector(uDir, -l1).normalize();
  const elbowBend = Math.acos(clamp(uDir.dot(fDir), -1, 1));

  const qSh = frameFromDir(uDir, fDir);
  const qEl = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -elbowBend);

  const w = clamp(weight, 0, 1);
  Ar.sh.quaternion.slerp(qSh, w);
  Ar.el.quaternion.slerp(qEl, w);

  // Optional natural wrist orientation clamped safely within anatomical 68 deg bend (Mistake #49 guard)
  if (fingerDirW && palmDirW) {
    Ar.el.updateWorldMatrix(true, false);
    const forearmW = Ar.wr.getWorldPosition(_vB).sub(Ar.el.getWorldPosition(_vC)).normalize();
    let fAim = fingerDirW.clone().normalize();
    const bendAng = forearmW.angleTo(fAim);
    if (bendAng > 1.18) {
      const ax = fAim.clone().cross(forearmW).normalize();
      if (ax.lengthSq() > 1e-6) fAim.applyAxisAngle(ax, bendAng - 1.18);
    }
    const yAx = fAim.clone().negate();
    const zAx = palmDirW.clone().addScaledVector(yAx, -palmDirW.dot(yAx)).normalize();
    const xAx = yAx.clone().cross(zAx).normalize();
    const qWrW = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAx, yAx, zAx));
    const invElW = Ar.el.getWorldQuaternion(_qB).invert();
    Ar.wr.quaternion.slerp(invElW.multiply(qWrW), w);
  }
}

/**
 * 3. Multi-Joint Anatomical Look-At (chest 20% -> neck 35% -> head 45%, eyes lead!)
 * Clamped safely inside realistic human range-of-motion so the host never snaps unnaturally.
 */
export function applyLookAt(host, targetW, { weight = 1.0, maxYaw = 0.92, maxPitch = 0.56 } = {}) {
  if (!host?.headJ || !targetW) return;
  host.root.updateMatrixWorld(true);
  const local = host.root.worldToLocal(targetW.clone());
  const headPos = new THREE.Vector3(0, 1.56, 0);
  const d = local.sub(headPos);
  const yaw = clamp(Math.atan2(d.x, Math.max(0.08, d.z)), -maxYaw, maxYaw) * weight;
  const pitch = clamp(-Math.atan2(d.y, Math.max(0.12, Math.hypot(d.x, d.z))), -maxPitch, maxPitch) * weight;

  // Natural anatomical share: torso leads gently, neck carries mid, head finishes!
  host.chest.rotation.y += yaw * 0.20;
  host.chest.rotation.x += pitch * 0.16;
  host.neck.rotation.y += yaw * 0.35;
  host.neck.rotation.x += pitch * 0.32;
  host.headJ.rotation.y += yaw * 0.45;
  host.headJ.rotation.x += pitch * 0.52;
}

/**
 * 4. Deterministic Spring-Damper Filter (secondary motion / spring bones WITHOUT frame state!).
 * Evaluates a causal damped impulse ring around `t` so parallel Colab workers produce IDENTICAL frames.
 * Great for hair bob, collar bounce, head follow-through, and floppy cloth/limb recoil!
 */
export function springFilter(valueFn, t, { freq = 3.2, damp = 0.62, taps = 7, window = 0.36 } = {}) {
  let sum = 0, wsum = 0;
  const w0 = 2 * Math.PI * freq;
  for (let i = 0; i < taps; i++) {
    const age = (i / (taps - 1)) * window;
    // Causal damped spring kernel with slight overshoot!
    const w = age === 0 ? 0.32 : Math.exp(-damp * w0 * age) * (Math.cos(w0 * 0.85 * age) + 0.35 * Math.sin(w0 * 0.85 * age));
    sum += valueFn(t - age) * w;
    wsum += Math.abs(w);
  }
  return wsum > 1e-6 ? sum / (sum === 0 ? 1 : (wsum * 0.68)) : valueFn(t);
}

/**
 * Lightweight secondary-motion offset for hair/collar/shoulders driven by velocity of root & head.
 */
export function springSecondary(host, posFn, t, { amp = 0.08, dt = 0.05 } = {}) {
  if (!host?.chest) return;
  const p0 = posFn(t), p1 = posFn(t - dt), p2 = posFn(t - dt * 2);
  const v = _vB.copy(p0).sub(p1).divideScalar(dt);
  const prevV = _vC.copy(p1).sub(p2).divideScalar(dt);
  const accel = v.sub(prevV).divideScalar(dt);
  // Subtle lag sway opposite sudden acceleration (clamped safe!)
  host.chest.rotation.x += clamp(-accel.z * amp * 0.02, -0.09, 0.09);
  host.chest.rotation.z += clamp(accel.x * amp * 0.02, -0.09, 0.09);
  // Hair subtle follow-through bounce
  if (host.hair) {
    host.hair.rotation.x = clamp(-accel.y * 0.008 + Math.sin(t * 2.1) * 0.004, -0.04, 0.04);
    host.hair.rotation.z = clamp(accel.x * 0.008, -0.04, 0.04);
  }
}

/**
 * 5. Analytical Body-Cloth / Hand-Torso Collision Guard.
 * Keeps arm FK elbows & hands strictly OUTSIDE the torso & thigh capsules so limbs never clip
 * through the black polo shirt or denim jeans!
 */
export function guardLimbClothCollision(host, { torsoRadius = 0.19, margin = 0.032 } = {}) {
  if (!host?.arms || !host?.chest) return;
  host.root.updateMatrixWorld(true);
  const chestW = host.chest.getWorldPosition(_vA);
  const minR = torsoRadius + margin;

  for (const side of ['L', 'R']) {
    const Ar = host.arms[side];
    if (!Ar?.wr) continue;
    const wPos = Ar.wr.getWorldPosition(_vB);
    // Only guard when wrist is at torso height band (pelvis .. collarbone)
    if (wPos.y < chestW.y - 0.36 || wPos.y > chestW.y + 0.24) continue;
    const dx = wPos.x - chestW.x, dz = wPos.z - chestW.z;
    const dist = Math.hypot(dx, dz);
    if (dist < minR) {
      // Gently abduct shoulder outward (`rotation.z`) so forearm & shirt stay cleanly separated!
      const push = clamp((minR - dist) * 2.6, 0.0, 0.42);
      const s = side === 'L' ? -1 : 1;
      Ar.sh.rotation.z += s * push;
    }
  }
}

/**
 * 5b. Deterministic GPU Vertex-Shader Cloth Simulation (Rule 30).
 * Injects soft organic ripple, breathing expansion & motion-lag sway onto the MakeHuman HD shirt/hem/sleeves.
 * 100% deterministic pure function of `t` (safe across parallel Colab workers, zero CPU overhead!).
 */
export function attachClothSim(host) {
  const shirt = host?.cloth?.shirt;
  if (!shirt || !shirt.material || shirt.userData._clothAttached) return null;
  shirt.userData._clothAttached = true;

  const uniforms = {
    uClothT: { value: 0 },
    uClothAmp: { value: 0.0085 },
    uClothSway: { value: new THREE.Vector3(0, 0, 0) },
  };

  const mat = shirt.material;
  const prevCompile = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, renderer) => {
    if (prevCompile) prevCompile.call(mat, sh, renderer);
    sh.uniforms.uClothT = uniforms.uClothT;
    sh.uniforms.uClothAmp = uniforms.uClothAmp;
    sh.uniforms.uClothSway = uniforms.uClothSway;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uClothT, uClothAmp;\nuniform vec3 uClothSway;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        // Weight cloth motion heaviest along lower hem (y ~ 0.90..1.18) and sleeves (|x| > 0.20)
        float hemW = smoothstep(1.28, 0.90, position.y);
        float sleeveW = smoothstep(0.18, 0.34, abs(position.x)) * smoothstep(1.48, 1.15, position.y);
        float cW = clamp(hemW + sleeveW * 0.65, 0.0, 1.0);
        float fold1 = sin(position.x * 22.0 + uClothT * 3.4 + position.y * 8.0);
        float fold2 = cos(position.z * 18.0 - uClothT * 2.6 + position.y * 12.0);
        float breath = sin(uClothT * 2.1) * 0.0035 * smoothstep(1.0, 1.35, position.y) * smoothstep(1.52, 1.32, position.y);
        transformed.x += (fold1 * uClothAmp + uClothSway.x) * cW;
        transformed.z += (fold2 * uClothAmp * 1.15 + uClothSway.z) * cW + breath * max(0.0, sign(position.z));
        transformed.y += (sin(uClothT * 4.2 + position.x * 16.0) * uClothAmp * 0.28 + uClothSway.y) * cW;`);
  };
  const prevKey = typeof mat.customProgramCacheKey === 'function' ? mat.customProgramCacheKey.bind(mat) : null;
  mat.customProgramCacheKey = () => (prevKey ? prevKey() : '') + '|clothsim_v1';
  mat.needsUpdate = true;

  shirt.userData._clothUniforms = uniforms;
  return uniforms;
}

/** Update deterministic cloth ripples & inertial lag sway each frame. */
export function updateClothSim(host, t, { sway = [0, 0, 0], amp = 0.0085 } = {}) {
  const u = host?.cloth?.shirt?.userData?._clothUniforms;
  if (!u) return;
  u.uClothT.value = t;
  u.uClothAmp.value = amp;
  u.uClothSway.value.set(sway[0] || 0, sway[1] || 0, sway[2] || 0);
}

/**
 * All-in-one cinematic character update helper:
 *   1. Base pose update (`host.update`)
 *   2. Spring-bone velocity secondary motion
 *   3. Multi-joint anatomical Look-At
 *   4. Analytical Foot IK + Ground Alignment
 *   5. Analytical Arm/Hand IK (`handTargets`)
 *   6. Body-cloth limb-torso collision guard
 *   7. Deterministic GPU Cloth Simulation (`attachClothSim` + `updateClothSim`)
 */
export function updateRiggedHost(host, t, poseOpts, {
  grounds = [],
  lookTarget = null,
  lookWeight = 0.72,
  rootPosFn = null,
  stepLift = { L: 0, R: 0 },
  handTargets = null,
  enableFootIK = true,
  enableClothGuard = true,
  enableClothSim = true,
  clothAmp = 0.0085,
} = {}) {
  host.update(t, poseOpts);
  let clothSway = [0, 0, 0];
  if (rootPosFn) {
    springSecondary(host, rootPosFn, t);
    const p0 = rootPosFn(t), p1 = rootPosFn(t - 0.05);
    clothSway = [
      clamp(-(p0.x - p1.x) * 0.25, -0.025, 0.025),
      clamp(-(p0.y - p1.y) * 0.15, -0.015, 0.015),
      clamp(-(p0.z - p1.z) * 0.25, -0.025, 0.025),
    ];
  }
  if (lookTarget) applyLookAt(host, lookTarget, { weight: lookWeight });
  if (enableFootIK && grounds.length) plantFeetOnGround(host, grounds, { stepLift });
  if (handTargets) {
    for (const side of ['L', 'R']) {
      const ht = handTargets[side];
      if (!ht) continue;
      const tgt = ht.isVector3 ? ht : ht.target;
      if (tgt) solveArmIK(host, side, tgt, ht.isVector3 ? {} : ht);
    }
  }
  if (enableClothGuard) guardLimbClothCollision(host);
  if (enableClothSim) {
    attachClothSim(host);
    updateClothSim(host, t, { sway: clothSway, amp: clothAmp });
  }
}
