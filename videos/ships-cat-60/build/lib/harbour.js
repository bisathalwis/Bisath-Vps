// Scene 1 (0 – 9.4 s): moored warship. The deckhand carries the cat up the gangplank, the captain scoffs,
// the cat hops down and peers into the open hatch; the camera dives into the hatch.
import * as THREE from 'three';
import { v3, Path, ballistic, hopTime, landSquash, ramp, smooth, lerp, lerpAngle, lerpV, WAVES_HARBOUR } from './core.js';
import { addSky, aimSun, addClouds, makeWater, makeShip, buildHarbourProps, DECK_Y } from './world.js';
import { makePerson, makeCat, poseCat, makeGull, poseGull, personPoint } from './rigs.js';
import { place, walkState, walkFK, idleFK, steppedFoot, footSpot, fwdOf } from './act.js';
import { camAt } from './cam.js';

export const CAT_SCALE = 0.8;
// Cat held against the chest, belly out: rump on the right hand, left forearm across the front.
export const CARRY = { pos: [0, 0.24, 0.44], rump: [-0.1, -0.1, 0.0], front: [0.17, 0.25, 0.13] };
export function attachCarried(R, C, t, o = {}) {
  if (C.root.parent !== R.J.torso) R.J.torso.add(C.root);
  C.root.position.set(...(o.pos || CARRY.pos));
  C.root.rotation.set(0, o.yaw || 0, 0);
  C.root.scale.setScalar(CAT_SCALE / R.S);
  poseCat(C, 'held', t, { eyes: o.eyes || 'smug', headYaw: o.headYaw || 0 });
  C.shadow.visible = false;
  const pt = (l) => () => { C.root.updateMatrixWorld(true); return C.root.localToWorld(v3(...l)); };
  return { L: { p: pt(CARRY.front) }, R: { p: pt(CARRY.rump) } };
}

export function buildHarbour(renderer) {
  const scene = new THREE.Scene();
  const L = addSky(scene, renderer, { elevation: 34, azimuth: 24, turbidity: 3.5, rayleigh: 1.3, fog: [0xcfe3ef, 120, 700] });
  addClouds(scene, 5, 20);
  const water = makeWater(WAVES_HARBOUR, { deep: 0x174a58, shallow: 0x2f8a8c, hulls: [[0.3, 0, 8.6, 2.85]] });
  water.material.uniforms.sunDir.value.copy(L.sun);
  scene.add(water);
  const ship = makeShip({ sailsSet: false, gangway: true, hatch: [2.0, 0.6] });
  scene.add(ship);
  buildHarbourProps(scene);
  const dh = makePerson('deckhand', 1.95), cap = makePerson('captain', 2.0), sa = makePerson('sailorA', 1.9), sb = makePerson('sailorB', 1.95);
  for (const R of [dh, cap, sa, sb]) R.shadow.visible = false; // real shadow maps outdoors
  const cat = makeCat();
  cat.shadow.visible = false;
  const gulls = [0, 1, 2].map(() => { const g = makeGull(); scene.add(g.root); return g; });

  // deckhand route: dock -> gangplank -> deck -> in front of the captain
  const DH = new Path([[-3, 1.23, 10.4], [-3, 1.23, 9.95], [-3, 1.292, 9.4], [-3, 3.292, 2.25], [-3, DECK_Y, 1.75], [-0.7, DECK_Y, -0.25]]);
  const DH_T0 = -3.6, DH_T1 = 6.4;
  const CAP_POS = v3(0.9, DECK_Y, -0.9);
  const DH_END = DH.at(DH.length);
  const CAP_YAW = Math.atan2(DH_END.x - CAP_POS.x, DH_END.z - CAP_POS.z);
  const DH_YAW_END = Math.atan2(CAP_POS.x - DH_END.x, CAP_POS.z - DH_END.z);
  const STRIDE = 1.08;
  const T_LEAP = 7.62;
  const CAT_LAND = v3(0.3, DECK_Y, 0.3), CAT_SIT = v3(0.86, DECK_Y, 0.58);
  let leap = null; // filled lazily: world pose of the carried cat at T_LEAP (ship-local)

  function deckhand(t) {
    const R = dh;
    const w = walkState(R, DH, t, DH_T0, DH_T1, { stride: STRIDE });
    let yaw = w.yaw, feet = w.feet;
    if (t > DH_T1) {
      const g = walkState(R, DH, DH_T1 + 1e-4, DH_T0, DH_T1, { stride: STRIDE }).feet;
      const yawAt = (tt) => lerpAngle(w.yaw, DH_YAW_END, smooth(ramp(tt, DH_T1, DH_T1 + 0.6)));
      yaw = yawAt(t);
      feet = {};
      for (const [side, a] of [['L', DH_T1 + 0.05], ['R', DH_T1 + 0.32]]) {
        const st = steppedFoot((tt) => (tt <= DH_T1 ? g[side].p : footSpot(R, DH_END, yawAt(tt + 0.6), side)), [[a, a + 0.3]], t, DH_T1, 0.08);
        feet[side] = st;
      }
    }
    const carrying = t < T_LEAP;
    const ph = w.phase;
    const amt = w.moving ? 1 : 0;
    const fk = w.moving ? walkFK(ph, 0.75, { torsoX: -0.04, armL: [0, 0, 0], armR: [0, 0, 0] }) : idleFK(t, { torsoX: -0.03 });
    fk.t = t;
    fk.eyes = t > 7.2 ? 'half' : 'open';
    fk.mouth = t < 3.5 ? 'smile' : t > 7.2 ? 'flat' : 'flat';
    fk.headX = 0.08;
    fk.headY = t < 3.2 ? Math.sin(t * 1.3) * 0.1 : t > 7.5 ? lerp(0, 0.45, smooth(ramp(t, 7.6, 8.2))) : 0;
    let hands = null;
    if (carrying) hands = attachCarried(R, cat, t, { eyes: t < 4 ? 'smug' : t < 6.9 ? 'half' : 'smug', headYaw: t > 4 && t < 7 ? 0.5 : Math.sin(t * 0.9) * 0.3 });
    else {
      // released: hands drift from the cat's last contact points down to rest at the sides
      const k = smooth(ramp(t, T_LEAP, T_LEAP + 0.45));
      const rest = (side) => () => personPoint(R, 'torso', [(side === 'L' ? 1 : -1) * 0.37, 0.0, 0.06]);
      hands = { L: { p: () => lerpV(leap.handL, rest('L')(), k) }, R: { p: () => lerpV(leap.handR, rest('R')(), k) } };
    }
    place(R, ship, { pos: w.pos, yaw, fk, feet, hands }, 'harbour.deckhand');
    void amt;
  }

  function captain(t) {
    const R = cap;
    const talk = t > 4.0 && t < 6.94;
    const laugh = t > 7.35 && t < 8.6;
    const fk = idleFK(t, { t });
    const back = laugh ? smooth(ramp(t, 7.35, 7.55)) * (1 - smooth(ramp(t, 8.35, 8.6))) : 0;
    fk.torsoX = -0.28 * back + Math.sin(t * 22) * 0.03 * back + (talk ? 0.05 : 0);
    fk.headX = -0.3 * back + (talk ? Math.sin(t * 5) * 0.05 : 0);
    fk.headY = t < 3.9 ? lerp(-0.2, 0, smooth(ramp(t, 2.5, 3.9))) : 0;
    fk.eyes = laugh ? 'closed' : talk ? (t < 4.9 ? 'wide' : 'squint') : 'smug';
    fk.brow = talk ? (t < 4.9 ? -0.25 : 0.3) : 0.1;
    fk.browUp = talk && t < 4.9 ? 0.03 : 0;
    fk.mouth = laugh ? 'laugh' : talk ? 'talk' : 'smirk';
    fk.open = laugh ? 0.5 + 0.5 * Math.abs(Math.sin(t * 13)) : Math.abs(Math.sin(t * 15)) * 0.9;
    // hand targets (world), blended between poses
    const hip = (side) => personPoint(R, 'torso', [(side === 'L' ? 1 : -1) * 0.4 * R.B, 0.08, 0.02]);
    const belly = (side) => personPoint(R, 'torso', [(side === 'L' ? 1 : -1) * 0.13, 0.17, 0.27 * R.B + 0.08]);
    const shoulderR = () => R.J.armR.getWorldPosition(v3());
    const cannon = ship.localToWorld(v3(2.2, DECK_Y + 0.5, -1.75)), catW = () => cat.head.getWorldPosition(v3());
    const point = (dirTo) => { const s = shoulderR(); return s.clone().add(dirTo.clone().sub(s).normalize().multiplyScalar(0.6 * R.S)); };
    const kPoint = smooth(ramp(t, 4.75, 5.0)) * (1 - smooth(ramp(t, 6.7, 7.1)));
    const kKitten = smooth(ramp(t, 5.85, 6.1));
    const kLaugh = back;
    const handR = () => {
      let p = hip('R');
      if (kPoint > 0) p = lerpV(p, lerpV(point(cannon), point(catW()), kKitten), kPoint);
      if (kLaugh > 0) p = lerpV(p, belly('R'), kLaugh);
      return p;
    };
    const handL = () => (kLaugh > 0 ? lerpV(hip('L'), belly('L'), kLaugh) : hip('L'));
    const sideOut = (side) => () => personPoint(R, 'torso', [(side === 'L' ? 1 : -1) * 1.2, 0.2, -0.6]);
    place(R, ship, { pos: CAP_POS, yaw: CAP_YAW, fk, hands: { L: { p: handL, pole: sideOut('L')() }, R: { p: handR, pole: sideOut('R')() } } }, 'harbour.captain');
  }

  function catAfterLeap(t) {
    if (cat.root.parent !== ship) ship.add(cat.root);
    cat.root.scale.setScalar(CAT_SCALE);
    const T = hopTime(leap.pos, CAT_LAND, 0.18);
    const tLand = T_LEAP + T;
    const walkT0 = tLand + 0.22, dist = CAT_LAND.distanceTo(CAT_SIT), walkT1 = walkT0 + dist / 1.1;
    const yawWalk = Math.atan2(CAT_SIT.x - CAT_LAND.x, CAT_SIT.z - CAT_LAND.z);
    if (t < tLand) {
      const p = ballistic(leap.pos, CAT_LAND, T_LEAP, T, t);
      cat.root.position.copy(p);
      const k = (t - T_LEAP) / T;
      cat.root.rotation.set(0, lerpAngle(leap.yaw, Math.atan2(CAT_LAND.x - leap.pos.x, CAT_LAND.z - leap.pos.z), smooth(k * 3)), 0);
      poseCat(cat, k < 0.15 ? 'crouch' : 'pounce', t);
    } else if (t < walkT0) {
      cat.root.position.copy(CAT_LAND);
      cat.root.rotation.set(0, lerpAngle(Math.atan2(CAT_LAND.x - leap.pos.x, CAT_LAND.z - leap.pos.z), yawWalk, smooth(ramp(t, tLand + 0.1, walkT0))), 0);
      poseCat(cat, 'crouch', t, { squash: landSquash(t, tLand, 0.3) });
    } else if (t < walkT1) {
      cat.root.position.copy(lerpV(CAT_LAND, CAT_SIT, smooth(ramp(t, walkT0, walkT1))));
      cat.root.rotation.set(0, yawWalk, 0);
      poseCat(cat, 'walk', t);
    } else {
      cat.root.position.copy(CAT_SIT);
      cat.root.rotation.set(0, lerpAngle(yawWalk, Math.PI / 2, smooth(ramp(t, walkT1, walkT1 + 0.4))), 0);
      poseCat(cat, 'sit', t, { eyes: 'wide' });
      cat.neck.rotation.x += 0.55 * smooth(ramp(t, walkT1 + 0.2, walkT1 + 0.7)); // peers down into the hatch
    }
  }

  function computeLeap() {
    deckhand(T_LEAP - 1e-3);
    cat.root.updateMatrixWorld(true);
    const pos = ship.worldToLocal(cat.root.getWorldPosition(v3()));
    pos.y -= 0.0;
    const e = new THREE.Euler().setFromQuaternion(cat.root.getWorldQuaternion(new THREE.Quaternion()), 'YXZ');
    const handL = dh.J.handL.getWorldPosition(v3()), handR = dh.J.handR.getWorldPosition(v3());
    leap = { pos, yaw: e.y, handL, handR };
  }

  function bystanders(t) {
    place(sa, ship, { pos: v3(4.1, DECK_Y, -1.75), yaw: -0.4, fk: idleFK(t + 1, { t, headY: Math.sin(t * 0.6) * 0.3, eyes: 'open', mouth: 'flat' }) }, 'harbour.sa');
    const look = smooth(ramp(t, 5.5, 6.5));
    place(sb, ship, { pos: v3(5.7, DECK_Y, 0.9), yaw: lerp(-1.2, -1.75, look), fk: idleFK(t + 2, { t, headY: lerp(0, 0.35, look), eyes: 'open', mouth: 'smile' }) }, 'harbour.sb');
  }

  function update(t) {
    if (!leap) computeLeap();
    water.material.uniforms.t.value = t;
    deckhand(t);
    if (t >= T_LEAP) catAfterLeap(t);
    captain(t);
    bystanders(t);
    gulls.forEach((g, i) => {
      const a = t * 0.35 + i * 2.1, r = 9 + i * 3;
      g.root.position.set(-1 + Math.cos(a) * r, 15 + i * 2.5 + Math.sin(t * 0.8 + i) * 0.6, 2 + Math.sin(a) * r * 0.7);
      g.root.rotation.set(0, Math.atan2(-Math.sin(a) * r, Math.cos(a) * r * 0.7), Math.sin(a) * 0.25);
      poseGull(g, t + i);
    });
    const catHead = () => cat.head.getWorldPosition(v3());
    const dhHead = () => dh.J.head.getWorldPosition(v3());
    const capHead = () => cap.J.head.getWorldPosition(v3());
    const cam = camAt([
      [0.0, () => catHead().add(v3(0.3, 0.05, -1.05)), () => catHead().add(v3(0, -0.02, 0)), 40],
      [1.3, () => catHead().add(v3(1.0, 1.0, -3.0)), () => catHead().add(v3(0, 0.15, 0.6)), 46],
      [2.6, [0.2, 8.2, -1.4], () => dhHead().add(v3(0, -0.6, 0.8)), 50],
      [3.5, [-1.6, 6.9, 1.6], [0.6, 4.7, -0.7], 48],
      [4.2, () => dhHead().add(v3(-0.55, 0.5, 1.4)), capHead, 44],
      [5.2, () => dhHead().add(v3(-0.5, 0.45, 1.35)), capHead, 42],
      [6.0, () => dhHead().add(v3(-0.2, 0.5, 1.5)), capHead, 44],
      [6.8, [-1.6, 5.4, 2.6], [0.15, 4.3, -0.6], 50],
      [7.6, [0.4, 5.4, 3.7], [0.25, 4.0, -0.3], 50],
      [8.4, () => catHead().add(v3(-0.9, 0.95, 0.3)), () => catHead().lerp(ship.localToWorld(v3(2.0, DECK_Y, 0.6)), 0.6), 50],
      [9.0, [2.0, 4.0, 0.78], [2.0, 2.2, 0.55], 50],
      [9.4, [2.0, 2.6, 0.6], [2.0, 0.6, 0.5], 50],
    ], t);
    aimSun(L, ship.localToWorld(v3(0, 3, 2)));
    const subjects = [];
    if (t < 3.0) subjects.push(['cat', catHead(), cat.root]);
    if (t > 3.9 && t < 8.0) subjects.push(['captain', cap.J.head.getWorldPosition(v3()), cap.root]);
    if (t > 6.65 && t < 7.4) subjects.push(['deckhand', dh.J.head.getWorldPosition(v3()), dh.root]);
    if (t > 7.4 && t < 8.6) subjects.push(['cat', catHead(), cat.root]);
    return { cam, subjects };
  }
  return { scene, update, bloom: [1.05, 0.25, 0.4], exposure: 0.62, vignette: 0.2 };
}
