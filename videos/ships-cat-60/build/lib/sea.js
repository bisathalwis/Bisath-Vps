// Scene 3 (40.8 – 60 s): under sail. Healthy crew, the cat on the rail, then the rival ship overrun by rats.
import * as THREE from 'three';
import { v3, V, Path, ballistic, hopTime, landSquash, ramp, smooth, lerp, lerpAngle, lerpV, mulberry, WAVES_SEA, buoyancy, ring, clamp01 } from './core.js';
import { addSky, aimSun, addClouds, makeWater, makeShip, DECK_Y, animateShipCloth, rung } from './world.js';
import { makePerson, makeCat, poseCat, makeRat, poseRat, makeGull, poseGull, personPoint, makeBiscuit } from './rigs.js';
import { place, walkState, idleFK, steppedFoot, footSpot, fwdOf, leftOf, ANK } from './act.js';
import { camAt } from './cam.js';
import { CAT_SCALE, attachCarried } from './harbour.js';

const FLOW = 4.2;                 // ship speed through the water (m/s): the sea streams past both hulls
const RIVAL_AT = v3(6, 0, -42);
const RAIL_Y = DECK_Y + 0.72, RAIL_Z = -2.52;

export function buildSea(renderer) {
  const scene = new THREE.Scene();
  const L = addSky(scene, renderer, { elevation: 36, azimuth: 25, turbidity: 3, rayleigh: 1.2, fog: [0xcfe3ef, 150, 1100] });
  addClouds(scene, 9, 24);
  const water = makeWater(WAVES_SEA, { flow: FLOW, deep: 0x0b3b54, shallow: 0x1d7a8c, hulls: [[0.3, 0, 8.6, 2.85], [RIVAL_AT.x + 0.3, RIVAL_AT.z, 8.6, 2.85]], wake: true });
  water.material.uniforms.sunDir.value.copy(L.sun);
  scene.add(water);
  const hero = makeShip({ sailsSet: true, porthole: true, hatch: [2.0, 0.6] });
  const rival = makeShip({ rival: true, sailsSet: true, hatch: [0.5, 0.0] });
  scene.add(hero, rival);
  const gulls = [0, 1].map(() => { const g = makeGull(); scene.add(g.root); return g; });

  // ---------------------------------------------------------------- hero crew
  const cap = makePerson('captain', 2.0), dh = makePerson('deckhand', 1.95), sa = makePerson('sailorA', 1.9), sb = makePerson('sailorB', 1.95), sc = makePerson('sailorC', 1.95);
  const rv = makePerson('rival', 2.05);
  for (const R of [cap, dh, sa, sb, sc, rv]) R.shadow.visible = false;
  const cat = makeCat();
  cat.shadow.visible = false;
  const biscuit = makeBiscuit();
  biscuit.scale.setScalar(1.6);
  // halyard hauled hand over hand at the foremast
  const ropeTop = v3(3.55, 12.0, -0.45), ropeLead = v3(3.8, 3.36, -0.45), ropeTail = v3(6.4, DECK_Y + 0.03, -0.42);
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xb8935a, roughness: 0.9 });
  const haul = new THREE.Mesh(new THREE.BufferGeometry(), ropeMat);
  haul.castShadow = true;
  hero.add(haul);
  // crumbs (hero-local points)
  const crumbs = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(60 * 3), 3)), new THREE.PointsMaterial({ color: 0xd8a85e, size: 0.025 }));
  crumbs.userData.noOcclude = true;
  hero.add(crumbs);

  const CAP_POS = v3(0.62, DECK_Y, -2.08), DH_POS = v3(-0.6, DECK_Y, -2.0);
  const CAT_RAIL0 = v3(-1.3, RAIL_Y, RAIL_Z), CAT_RAIL1 = v3(0.25, RAIL_Y, RAIL_Z);
  const CW0 = 44.6, CW1 = CW0 + CAT_RAIL0.distanceTo(CAT_RAIL1) / 1.25;
  const PET0 = 46.0, PET1 = 48.8, LIFT0 = 48.8, LIFT1 = 49.5, TURN0 = 49.5, TURN1 = 50.2;
  const BITES = [41.45, 41.95, 42.45];

  function captain(t) {
    const R = cap;
    const yawAt = (tt) => lerpAngle(Math.PI, 0, smooth(ramp(tt, TURN0, TURN1)));
    const yaw = yawAt(t);
    const feet = {};
    for (const [side, a] of [['L', TURN0 + 0.05], ['R', TURN0 + 0.35]]) feet[side] = steppedFoot((tt) => footSpot(R, CAP_POS, yawAt(tt + 0.4), side), [[a, a + 0.3]], t, 40, 0.08);
    const fk = idleFK(t, { t });
    const eating = t < 43.0;
    const pet = t >= PET0 - 0.3 && t < LIFT0;
    fk.torsoX = pet ? 0.3 * smooth(ramp(t, PET0 - 0.3, PET0 + 0.1)) : t < LIFT1 && t >= LIFT0 ? lerp(0.3, 0.05, smooth(ramp(t, LIFT0, LIFT1))) : 0.02;
    fk.eyes = pet ? 'closed' : eating ? 'half' : 'smug';
    fk.mouth = eating ? 'chew' : pet ? 'smile' : 'smirk';
    fk.open = eating ? Math.abs(Math.sin(t * 9)) : 1;
    fk.headX = pet ? 0.25 : 0;
    const hip = (side) => personPoint(R, 'torso', [(side === 'L' ? 1 : -1) * 0.4 * R.B, 0.08, 0.02]);
    const mouthPt = () => R.J.head.localToWorld(v3(0.0, -0.2, 0.47));
    const holdBisc = () => personPoint(R, 'torso', [-0.2, 0.42, 0.45]);
    let hands;
    if (t >= LIFT0) {
      // pick up and cradle (cat attached to the torso, hands on rump + chest)
      const h = attachCarried(R, cat, t, { eyes: t > 59.2 && t < 59.5 ? 'closed' : 'smug', pos: [-0.02, 0.24, 0.44] });
      hands = { L: { ...h.L, pole: personPoint(R, 'torso', [1.2, 0.0, -0.4]) }, R: { ...h.R, pole: personPoint(R, 'torso', [-1.2, 0.0, -0.4]) } };
    } else {
      let kBite = 0;
      for (const b of BITES) kBite = Math.max(kBite, smooth(ramp(t, b - 0.28, b)) * (1 - smooth(ramp(t, b + 0.08, b + 0.35))));
      const handR = () => (t < 43.0 ? lerpV(holdBisc(), mouthPt().add(v3(0, -0.05, 0)), kBite) : lerpV(holdBisc(), hip('R'), smooth(ramp(t, 43.0, 43.5))));
      const stroke = (t - PET0) / 0.9;
      const petPt = () => { const u = (Math.sin(stroke * Math.PI * 2) + 1) / 2; return cat.body.localToWorld(v3(0, 0.25, lerp(0.16, -0.18, u))); };
      const handL = () => (pet ? lerpV(hip('L'), petPt(), smooth(ramp(t, PET0 - 0.3, PET0))) : hip('L'));
      hands = { L: { p: handL, pole: personPoint(R, 'torso', [1.2, 0.2, -0.6]) }, R: { p: handR, pole: personPoint(R, 'torso', [-1.2, 0.0, -0.5]) } };
    }
    place(R, hero, { pos: CAP_POS, yaw, fk, feet, hands }, 'sea.captain');
    // biscuit in the right hand, shrinking with each bite
    const bites = BITES.filter((b) => t > b).length;
    biscuit.visible = t < 42.6;
    if (biscuit.parent !== R.J.handR) R.J.handR.add(biscuit);
    biscuit.position.set(0, -0.1, 0.13);
    biscuit.rotation.set(1.2, 0, 0);
    biscuit.scale.setScalar(1.6 * (1 - bites * 0.28));
    // crumbs: fall from the mouth at each bite and settle on the deck (hero-local)
    const cp = crumbs.geometry.attributes.position;
    const r = mulberry(4);
    for (let i = 0; i < 60; i++) {
      const b = BITES[i % 3], d = t - b - r() * 0.05;
      const vx = (r() - 0.5) * 0.8, vz = (r() - 0.5) * 0.8, vy = r() * 0.6;
      if (d < 0) { cp.setXYZ(i, 0, -50, 0); continue; }
      const start = v3(CAP_POS.x, DECK_Y + 1.62, CAP_POS.z - 0.32);
      const tl = (vy + Math.sqrt(vy * vy + 2 * 9.8 * 1.6)) / 9.8, dd = Math.min(d, tl);
      cp.setXYZ(i, start.x + vx * dd, Math.max(DECK_Y + 0.01, start.y + vy * dd - 4.9 * dd * dd), start.z + vz * dd);
    }
    cp.needsUpdate = true;
  }

  function deckhand(t) {
    const R = dh;
    const yawAt = (tt) => lerpAngle(Math.PI, 0, smooth(ramp(tt, TURN0 + 0.2, TURN1 + 0.2)));
    const feet = {};
    for (const [side, a] of [['R', TURN0 + 0.25], ['L', TURN0 + 0.55]]) feet[side] = steppedFoot((tt) => footSpot(R, DH_POS, yawAt(tt + 0.4), side), [[a, a + 0.3]], t, 40, 0.08);
    const catW = cat.root.getWorldPosition(v3());
    const fk = idleFK(t + 0.6, { t, eyes: 'half', mouth: 'flat' });
    // watches the cat walk past on the rail
    if (t > CW0 - 0.3 && t < PET1) { const local = R.root.worldToLocal(catW.clone()); fk.headY = THREE.MathUtils.clamp(Math.atan2(local.x, local.z), -0.9, 0.9) * smooth(ramp(t, CW0 - 0.3, CW0)); }
    const hand = (side) => () => personPoint(R, 'torso', [(side === 'L' ? 1 : -1) * 0.36, 0.0, 0.07]);
    place(R, hero, { pos: DH_POS, yaw: yawAt(t), fk, feet, hands: { L: { p: hand('L') }, R: { p: hand('R') } } }, 'sea.deckhand');
  }

  // hand-over-hand hauling: each hand grips, pulls 0.36 m along the rope, lets go, reaches forward again
  const HAULERS = [{ R: sa, pos: v3(4.95, DECK_Y, -0.34), off: 0 }, { R: sb, pos: v3(5.85, DECK_Y, -0.35), off: 0.33 }];
  function haulers(t) {
    const grips = [];
    for (const h of HAULERS) {
      const R = h.R, yaw = -Math.PI / 2;
      const fwd = fwdOf(yaw), left = leftOf(yaw);
      const feet = { L: { p: h.pos.clone().add(fwd.clone().multiplyScalar(0.24)).add(left.clone().multiplyScalar(0.12)) }, R: { p: h.pos.clone().add(fwd.clone().multiplyScalar(-0.2)).add(left.clone().multiplyScalar(-0.13)) } };
      const P = 1.0, pull = 0.3;
      const hand = (ph) => {
        const f = ((t / P + ph) % 1 + 1) % 1;
        const front = hero.localToWorld(v3(h.pos.x - 0.36, DECK_Y + 1.06, -0.45));
        const dir = hero.localToWorld(v3(h.pos.x + 1, DECK_Y + 1.02, -0.45)).sub(hero.localToWorld(v3(h.pos.x, DECK_Y + 1.12, -0.45))).normalize();
        if (f < 0.55) return { p: front.add(dir.multiplyScalar(pull * (f / 0.55))), grip: true };
        const u = (f - 0.55) / 0.45;
        return { p: front.add(dir.multiplyScalar(pull * (1 - smooth(u)))).add(v3(0, Math.sin(Math.PI * u) * 0.09, 0)), grip: false };
      };
      const hl = hand(h.off), hr = hand(h.off + 0.5);
      const pump = Math.sin((t / P + h.off) * Math.PI * 4) * 0.03;
      const fk = { t, pelvis: -0.12, torsoX: -0.1 + pump, hipsX: 0.1, headX: 0.12, eyes: 'squint', mouth: 'grin', brow: -0.2 };
      place(R, hero, { pos: h.pos, yaw, fk, feet, hands: { L: { p: hl.p }, R: { p: hr.p } } }, 'sea.hauler');
      // rope passes through the solved (actual) gripping hands
      const actual = (side) => hero.worldToLocal(R.J['hand' + side].localToWorld(v3(0, -0.02, 0)));
      const g = [[hl, 'L'], [hr, 'R']].filter(([x]) => x.grip).map(([, side]) => actual(side));
      grips.push(g.length ? g.reduce((a, b) => a.add(b), v3()).divideScalar(g.length) : actual('L'));
    }
    // rope through both haulers' grips
    const path = new THREE.CurvePath();
    const pts = [ropeTop, ropeLead, ...grips, ropeTail];
    for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
    haul.geometry.dispose();
    haul.geometry = new THREE.TubeGeometry(path, 64, 0.024, 6, false);
  }

  function healthySailor(t) {
    const R = sc, pos = v3(-3.0, DECK_Y, 0.75), yaw = Math.PI;
    const flex = smooth(ramp(t, 43.35, 43.75));
    const pump = Math.sin(t * 7) * 0.04 * flex;
    const rest = (side) => personPoint(R, 'torso', [(side === 'L' ? 1 : -1) * 0.36, 0.0, 0.07]);
    const up = (side) => personPoint(R, 'torso', [(side === 'L' ? 1 : -1) * 0.42, 0.92 + pump, 0.08]);
    const pole = (side) => personPoint(R, 'torso', [(side === 'L' ? 1 : -1) * 1.4, 0.45, -0.1]);
    place(R, hero, { pos, yaw, fk: idleFK(t, { t, eyes: flex > 0.5 ? 'smug' : 'open', mouth: flex > 0.5 ? 'grin' : 'smile', torsoX: -0.05 * flex, headX: -0.1 * flex }), hands: { L: { p: () => lerpV(rest('L'), up('L'), flex), pole: pole('L') }, R: { p: () => lerpV(rest('R'), up('R'), flex), pole: pole('R') } } }, 'sea.sailorC');
  }

  function heroCat(t) {
    if (t >= LIFT0) return; // carried by the captain (posed in captain())
    if (cat.root.parent !== hero) hero.add(cat.root);
    cat.root.scale.setScalar(CAT_SCALE);
    if (t < CW0) { cat.root.position.copy(CAT_RAIL0); cat.root.rotation.set(0, Math.PI / 2, 0); poseCat(cat, t < 43 ? 'lick' : 'sit', t); return; }
    if (t < CW1) { cat.root.position.copy(lerpV(CAT_RAIL0, CAT_RAIL1, smooth(ramp(t, CW0, CW1)))); cat.root.rotation.set(0, Math.PI / 2, 0); poseCat(cat, 'walk', t); return; }
    cat.root.position.copy(CAT_RAIL1);
    cat.root.rotation.set(0, Math.PI / 2, 0);
    poseCat(cat, t > PET0 ? 'purr' : 'sit', t, { headYaw: t > PET0 ? 0.4 : 0 });
  }

  // ---------------------------------------------------------------- rival ship
  const rats = [];
  const SPOTS = [[-0.3, 1.0], [1.3, 1.35], [1.45, -1.25], [0.25, -1.35], [3.0, 1.0], [2.85, -1.15], [-0.95, 1.45], [-0.5, -1.4], [1.0, 2.0]];
  const rr = mulberry(21);
  SPOTS.forEach((s, i) => {
    const r = makeRat();
    r.root.scale.setScalar(0.7);
    r.shadow.visible = false;
    rival.add(r.root);
    const A = v3(0.5 + (rr() - 0.5) * 0.8, DECK_Y - 0.5, (rr() - 0.5) * 0.8), B = v3(s[0], DECK_Y, s[1]);
    const t0 = 51.3 + i * 0.07 + rr() * 0.1, T = hopTime(A, B, 0.5 + rr() * 0.4);
    rats.push({ r, A, B, t0, T, seed: rr() * 10 });
  });
  const king = makeRat();
  king.root.scale.setScalar(1.5);
  king.shadow.visible = false;
  rival.add(king.root);
  const KING = { A: v3(0.5, DECK_Y - 0.5, 0.2), B: v3(-0.4, DECK_Y, 0.85), t0: 51.2 };
  KING.T = hopTime(KING.A, KING.B, 0.5); KING.tLand = KING.t0 + KING.T;
  KING.path = new Path([[-0.4, DECK_Y, 0.85], [-3.55, DECK_Y, 0.35]]);
  KING.run0 = KING.tLand + 0.06; KING.run1 = KING.run0 + KING.path.length / 3.9 + 0.1;
  const HAT_T0 = 51.72, HAT_T1 = KING.run1 + 0.18;
  const RV_POS = v3(-1.3, DECK_Y, -0.5);
  const HOP0 = 51.5, HOP_T = hopTime(RV_POS, RV_POS, 0.25);
  const RUN = new Path([[-1.3, DECK_Y, -0.5], [-2.3, DECK_Y, -2.12]]);
  const RUN0 = HOP0 + HOP_T + 0.05, RUN1 = RUN0 + 0.6, CL0 = RUN1 + 0.05;
  const SH = rival.userData.shrouds['0P'];
  const rungY = (h) => (h < 0 ? DECK_Y : rung(SH, h).c.y); // -1 = deck, 0 = the rail where the shrouds meet it
  // limb schedule: [time the move ends, rung] — hands lead the feet by 3 rungs (rungs are 0.43 m apart)
  // first a step up onto the rail (rung 0), the other foot to rung 1 while the hands pull up
  const climb = { footR: [[CL0 + 0.2, 0]], footL: [[CL0 + 0.45, 1]], handR: [[CL0 + 0.5, 3]], handL: [[CL0 + 0.65, 4]] };
  for (let k = 1; k < 7; k++) {
    const b = CL0 + 0.15 + k * 0.6;
    climb.footR.push([b + 0.05, 2 * k]); climb.handR.push([b + 0.2, 3 + 2 * k]); climb.footL.push([b + 0.35, 1 + 2 * k]); climb.handL.push([b + 0.5, 4 + 2 * k]);
  }
  climb.handL.pop(); // the last reach would over-stretch: he ends clinging with the hands 2-3 rungs above the feet
  const START = { footR: -1, footL: -1, handR: 1, handL: 2 };
  function limbRung(name, t) {
    let cur = START[name];
    for (const [te, h] of climb[name]) {
      if (t >= te) { cur = h; continue; }
      if (t > te - 0.2) return { from: cur, to: h, k: smooth((t - (te - 0.2)) / 0.2) };
      break;
    }
    return { from: cur, to: cur, k: 0 };
  }
  const rungPt = (h, side, isHand) => {
    if (h < 0) return null;
    const r = rung(SH, h);
    const along = r.b.clone().sub(r.a).normalize();
    return r.c.clone().add(along.multiplyScalar((side === 'L' ? -1 : 1) * (isHand ? 0.2 : 0.13))).add(v3(0, isHand ? 0.03 : 0, 0.06));
  };

  function rivalCaptain(t) {
    const R = rv;
    let pos = RV_POS.clone(), yaw = Math.PI, feet, hands;
    const fk = idleFK(t, { t });
    const panic = t >= HOP0;
    fk.eyes = panic ? 'wide' : 'smug';
    fk.mouth = panic ? 'scream' : 'smirk';
    fk.open = 0.8 + 0.2 * Math.sin(t * 30);
    fk.headX = panic ? -0.05 : -0.18;
    fk.brow = panic ? -0.35 : 0.25;
    fk.sweat = panic;
    fk.headY = t > 51.3 && t < RUN0 ? -0.8 * smooth(ramp(t, 51.3, 51.45)) : 0;
    const behind = (side) => () => personPoint(R, 'torso', [(side === 'L' ? 1 : -1) * 0.14, 0.18, -0.33]);
    const polesBack = { L: personPoint(R, 'torso', [1.0, 0.3, -0.9]), R: personPoint(R, 'torso', [-1.0, 0.3, -0.9]) };
    if (t < HOP0) hands = { L: { p: behind('L'), pole: polesBack.L }, R: { p: behind('R'), pole: polesBack.R } };
    else if (t < RUN1) {
      // startle hop straight up (ballistic), arms flung up, then a panicked run to the shrouds
      if (t < HOP0 + HOP_T) pos = ballistic(RV_POS, RV_POS, HOP0, HOP_T, t);
      else if (t >= RUN0) { const w = walkState(R, RUN, t, RUN0, RUN1, { stride: 1.15, ease: 0.12 }); pos = w.pos; yaw = lerpAngle(Math.PI, RUN.yaw(0.5), smooth(ramp(t, RUN0, RUN0 + 0.15))); feet = w.feet; Object.assign(fk, { torsoX: 0.25 }); }
      const air = t < HOP0 + HOP_T;
      if (air) feet = { L: { p: footSpot(R, pos, yaw, 'L').setY(pos.y), lift: 0.05 }, R: { p: footSpot(R, pos, yaw, 'R').setY(pos.y), lift: 0.05 } };
      const up = (side) => () => personPoint(R, 'torso', [(side === 'L' ? 1 : -1) * 0.5, 1.05, 0.1]);
      hands = { L: { p: up('L'), soft: true }, R: { p: up('R'), soft: true } };
    } else {
      // climbing the port main shrouds on the inboard face, facing out to sea
      const fl = limbRung('footL', t), fr = limbRung('footR', t);
      const fy = (s) => lerp(rungY(s.from), rungY(s.to), s.k);
      const yL = fy(fl), yR = fy(fr);
      // the body rides between its holds: halfway between the feet and the hands' comfortable hang (1.28 m below them),
      // never higher than the lower foot allows (legs) and never so low the top hand is out of reach (arms)
      const hY = ['handL', 'handR'].map((n) => fy(limbRung(n, t)));
      let yRoot = 0.5 * ((yL + yR) / 2) + 0.5 * ((hY[0] + hY[1]) / 2 - 1.28);
      yRoot = Math.min(Math.max(yRoot, Math.max(...hY) - 1.85), Math.min(yL, yR) + 0.05);
      // the shroud's centre line at height y (rival-local): the body hangs on its inboard face as the shrouds slope in
      const shAt = (y) => { const base = SH.feet[0].clone().add(SH.feet[3]).multiplyScalar(0.5); return lerpV(base, SH.tip, (y - base.y) / (SH.tip.y - base.y)); };
      pos = v3(shAt(yRoot + 0.6).x, Math.max(DECK_Y, yRoot), shAt(yRoot + 1.0).z + 0.36);
      if (t < CL0 + 0.4) pos = lerpV(v3(-2.3, DECK_Y, -2.12), pos, smooth(ramp(t, CL0, CL0 + 0.4)));
      yaw = Math.PI;
      const footP = (s, side) => {
        const pa = s.from < 0 ? footSpot(R, v3(-2.3, DECK_Y, -2.12), Math.PI, side) : rungPt(s.from, side, false);
        const pb = s.to < 0 ? pa : rungPt(s.to, side, false);
        return { p: lerpV(pa, pb, s.k), lift: Math.sin(Math.PI * s.k) * 0.08 };
      };
      feet = { L: footP(fl, 'L'), R: footP(fr, 'R') };
      const handP = (name, side) => () => { const s = limbRung(name, t); return rival.localToWorld(lerpV(rungPt(s.from, side, true), rungPt(s.to, side, true), s.k).add(v3(0, Math.sin(Math.PI * s.k) * 0.06, 0.04 * Math.sin(Math.PI * s.k)))); };
      hands = { L: { p: handP('handL', 'L'), pole: personPoint(R, 'torso', [1.2, -0.6, 0.6]) }, R: { p: handP('handR', 'R'), pole: personPoint(R, 'torso', [-1.2, -0.6, 0.6]) } };
      Object.assign(fk, { pelvis: -0.06, torsoX: 0.12, headX: -0.25 });
      // feet of the rig are placed on rung points via IK; knees point out toward the shroud
      for (const side of ['L', 'R']) feet[side].pole = rival.localToWorld(pos.clone().add(v3(side === 'L' ? -0.25 : 0.25, 0.6, -1.2)));
    }
    place(R, rival, { pos, yaw, fk, feet, hands }, 'sea.rival');
  }
  // the top hat: on the head until the startle hop, then a ballistic arc onto the king rat's head
  const hatHome = { p: rv.hat.position.clone(), r: rv.hat.rotation.clone(), s: rv.hat.scale.clone() };
  let hatFlight = null;
  function computeHat() {
    rivalCaptain(HAT_T0); rival.updateMatrixWorld(true);
    const A = rival.worldToLocal(rv.hat.getWorldPosition(v3()));
    const qA = rival.quaternion.clone().invert().multiply(rv.hat.getWorldQuaternion(new THREE.Quaternion()));
    kingRat(HAT_T1); rival.updateMatrixWorld(true);
    const B = rival.worldToLocal(king.hatSlot.getWorldPosition(v3()));
    const qB = rival.quaternion.clone().invert().multiply(king.hatSlot.getWorldQuaternion(new THREE.Quaternion()));
    hatFlight = { A, B, qA, qB };
  }
  function kingRat(t) {
    const K = king;
    if (t < KING.t0) { K.root.visible = false; return; }
    K.root.visible = true;
    let pose = 'run', yaw = Math.atan2(KING.B.x - KING.A.x, KING.B.z - KING.A.z), p;
    if (t < KING.tLand) { p = ballistic(KING.A, KING.B, KING.t0, KING.T, t); pose = 'hop'; }
    else if (t < KING.run1) { const s = (t - KING.run0) / (KING.run1 - KING.run0); p = KING.path.at(KING.path.length * smooth(clamp01(s))); yaw = KING.path.yaw(0.5); }
    else { p = v3(-3.55, DECK_Y, 0.35); yaw = lerpAngle(KING.path.yaw(0.5), Math.PI / 2, smooth(ramp(t, KING.run1, KING.run1 + 0.15))); pose = 'steer'; }
    K.root.position.copy(p);
    K.root.rotation.set(0, yaw, 0);
    poseRat(K, pose, t, {});
  }
  function hat(t) {
    const H = rv.hat;
    if (t < HAT_T0) { if (H.parent !== rv.J.head) rv.J.head.add(H); H.position.copy(hatHome.p); H.rotation.copy(hatHome.r); H.scale.copy(hatHome.s); return; }
    if (t < HAT_T1) {
      if (H.parent !== rival) rival.add(H);
      const T = HAT_T1 - HAT_T0, k = (t - HAT_T0) / T;
      H.position.copy(ballistic(hatFlight.A, hatFlight.B, HAT_T0, T, t));
      H.quaternion.copy(hatFlight.qA).slerp(hatFlight.qB, smooth(k)).multiply(new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), Math.PI * 2 * smooth(k)));
      H.scale.setScalar(rv.S);
      return;
    }
    if (H.parent !== king.hatSlot) king.hatSlot.add(H);
    H.position.set(0, 0.0, 0);
    H.rotation.set(0, 0, 0);
    H.scale.setScalar(rv.S / 1.5);
    H.position.y = ring(t, HAT_T1, 5, 9) * 0.01;
  }

  // ---------------------------------------------------------------- per frame
  function update(t) {
    water.material.uniforms.t.value = t;
    const bh = buoyancy(WAVES_SEA, 0.3, 0, t, FLOW, { heel: 0.025 });
    hero.position.set(0, bh.y, 0);
    hero.rotation.set(bh.roll, 0, bh.pitch);
    const br = buoyancy(WAVES_SEA, RIVAL_AT.x + 0.3, RIVAL_AT.z, t, FLOW, { heel: 0.025 });
    rival.position.set(RIVAL_AT.x, br.y, RIVAL_AT.z);
    rival.rotation.set(br.roll, 0, br.pitch);
    scene.updateMatrixWorld(true);
    animateShipCloth(hero, t, 1);
    animateShipCloth(rival, t + 3, 1);
    if (!hatFlight) computeHat();
    heroCat(t);
    captain(t);
    deckhand(t);
    haulers(t);
    healthySailor(t);
    kingRat(t);
    rivalCaptain(t);
    hat(t);
    rats.forEach((o, i) => {
      const R = o.r;
      R.root.visible = t >= o.t0;
      if (!R.root.visible) return;
      const tl = o.t0 + o.T;
      if (t < tl) { R.root.position.copy(ballistic(o.A, o.B, o.t0, o.T, t)); R.root.rotation.set(0, Math.atan2(o.B.x - o.A.x, o.B.z - o.A.z), 0); poseRat(R, 'hop', t); }
      else { R.root.position.copy(o.B); R.root.rotation.set(0, lerpAngle(Math.atan2(o.B.x - o.A.x, o.B.z - o.A.z), Math.PI + (o.seed - 5) * 0.08, smooth(ramp(t, tl, tl + 0.3))), 0); poseRat(R, t < tl + 0.25 ? 'startle' : 'cheer', t + o.seed); }
    });
    gulls.forEach((g, i) => {
      const a = t * 0.5 + i * 3;
      g.root.position.set(2 + Math.cos(a) * 7, 19 + i * 2 + Math.sin(t + i) * 0.5, -3 + Math.sin(a) * 5);
      g.root.rotation.set(0, Math.atan2(-Math.sin(a) * 7, Math.cos(a) * 5), Math.sin(a) * 0.2);
      poseGull(g, t * 0.8 + i);
    });
    scene.updateMatrixWorld(true);

    const H = (x, y, z) => () => hero.localToWorld(v3(x, y, z));
    const Rv = (x, y, z) => () => rival.localToWorld(v3(x, y, z));
    const catHead = () => cat.head.getWorldPosition(v3());
    const capHead = () => cap.J.head.getWorldPosition(v3());
    const rvHead = () => rv.J.head.getWorldPosition(v3());
    const kingHead = () => king.head.getWorldPosition(v3());
    const cam = camAt([
      [40.8, H(-5.2, 1.15, -3.0), H(-5.2, 1.2, -6.0), 42],
      [41.4, H(-3.4, 3.4, -6.4), H(-0.6, 4.6, -1.2), 48],
      [41.75, H(0.85, 5.3, -4.4), capHead, 46],
      [42.1, H(1.05, 5.35, -4.2), capHead, 45],
      [42.5, H(3.4, 5.9, -4.7), H(4.9, 4.45, -0.4), 48],
      [42.95, H(4.0, 5.7, -4.6), H(5.3, 4.3, -0.3), 46],
      [43.55, H(-1.6, 5.8, -4.9), H(-3.0, 4.75, 0.75), 46],
      [44.15, H(-2.1, 5.6, -4.3), H(-2.9, 4.75, 0.6), 46],
      [44.8, () => catHead().add(v3(-0.15, 0.55, -2.0)), catHead, 46],
      [45.9, () => catHead().add(v3(0.4, 0.75, -2.9)), () => catHead().add(v3(0.2, 0.3, 0.6)), 46],
      [47.1, H(0.45, 5.4, -5.0), H(0.4, 4.4, -2.2), 46],
      [47.7, H(0.9, 6.6, -6.0), H(1.5, 6.0, -12.0), 50],
      [48.7, [3.2, 15.0, -24.0], Rv(-1.0, 6.0, 0), 50],
      [49.7, Rv(-1.3, 5.8, -7.2), Rv(-1.4, 4.75, -0.4), 46],
      [50.8, Rv(-0.5, 5.6, -7.6), Rv(-0.5, 4.3, -0.2), 46],
      [51.6, Rv(-1.5, 5.4, -6.0), rvHead, 44],
      [52.4, Rv(-3.1, 5.2, -5.6), Rv(-2.9, 4.3, -0.2), 46],
      [53.1, Rv(-3.2, 4.5, 1.6), () => kingHead().add(v3(0, -0.05, 0)), 44], // clear of the capstan and the climber
      [53.9, Rv(1.5, 7.0, 6.0), Rv(-0.5, 3.4, -0.4), 50], // high 3/4 over the starboard rail: the rat crew + the captain up the shrouds
      [54.5, Rv(1.1, 7.6, 6.9), Rv(-0.6, 3.6, -0.6), 50],
      [55.2, [3.0, 15.5, -13.0], H(0.2, 4.8, -2.0), 50],
      [55.8, H(1.6, 8.5, 6.5), H(0.1, 4.7, -2.0), 50],
      [56.4, H(0.9, 5.6, 3.6), H(0.05, 4.6, -2.0), 48],
      [58.0, H(0.65, 5.05, 2.75), H(0.05, 4.6, -2.0), 46],
      [60.0, H(0.55, 4.95, 2.35), H(0.05, 4.62, -2.0), 45],
    ], t);
    aimSun(L, cam.look);
    const subjects = [];
    if (t > 41.75 && t < 42.12) subjects.push(['captain', capHead(), cap.root]);
    if (t > 42.45 && t < 43.0) subjects.push(['hauler', sa.J.head.getWorldPosition(v3()), sa.root]);
    if (t > 43.5 && t < 44.3) subjects.push(['sailorC', sc.J.head.getWorldPosition(v3()), sc.root]);
    if (t > 44.8 && t < 47.2) subjects.push(['cat', catHead(), cat.root]);
    if (t > 49.6 && t < 52.0) subjects.push(['rival', rvHead(), rv.root]);
    if (t > 52.97 && t < 53.2) subjects.push(['king rat', kingHead(), king.root]);
    if (t > 56.6) { subjects.push(['cat', catHead(), cat.root], ['captain', capHead(), cap.root], ['deckhand', dh.J.head.getWorldPosition(v3()), dh.root]); }
    return { cam, subjects };
  }
  return { scene, update, bloom: [1.05, 0.22, 0.4], exposure: 0.62, vignette: 0.2, handheld: 1 };
}
