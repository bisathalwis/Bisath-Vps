// Scene 2 (9.4 – 40.8 s): the hold. Stores -> rats -> chewed rope, fleas, sick sailor -> the cat drops in and hunts.
import * as THREE from 'three';
import { v3, V, Path, travel, ballistic, hopTime, fallTime, landSquash, ramp, smooth, lerp, lerpAngle, lerpV, mulberry, ring, clamp01 } from './core.js';
import { buildHold, drawTally } from './world.js';
import { makePerson, makeCat, poseCat, makeRat, poseRat } from './rigs.js';
import { place, routeState } from './act.js';
import { camAt } from './cam.js';
import { CAT_SCALE } from './harbour.js';

const RAT_SCALE = 0.7;
const P = (a) => a.map(([x, z]) => v3(x, 0, z));
// entries start behind the wall (hidden), exits end behind it
const IN = {
  A: [[-7.4, 0.6], [-6.6, 0.6], [-4.1, 0.15]],
  B: [[7.4, -0.4], [6.6, -0.4], [3.0, 0.1], [1.4, 0.15]],
  C: [[-4.45, -2.95], [-4.45, -2.4], [-4.2, -1.15]],
  D: [[0.1, -2.95], [0.1, -2.4], [0.35, -1.5], [0.35, -0.6]],
};
const OUT = {
  A: [[-3.0, 0.2], [-4.1, 0.15], [-6.6, 0.58], [-7.4, 0.6]],
  C: [[-3.3, -0.75], [-4.2, -1.15], [-4.45, -2.4], [-4.45, -2.95]],
  C2: [[-1.0, -0.28], [-2.4, -0.25], [-3.3, -0.85], [-4.2, -1.15], [-4.45, -2.4], [-4.45, -2.95]],
  D: [[0.35, -0.6], [0.35, -1.5], [0.1, -2.4], [0.1, -2.95]],
  D2: [[0.6, -0.1], [0.35, -0.6], [0.35, -1.5], [0.1, -2.4], [0.1, -2.95]],
};
// cat timeline (all physical: free fall from the deck, ballistic pounces)
const C0 = { fall: 32.9, drop: v3(1.95, 4.4, 0.62), land: v3(1.85, 0, 0.6) };
C0.tLand = C0.fall + fallTime(C0.drop.y);
const SPRINT = new Path([[1.85, 0, 0.6], [0.0, 0, 1.05], [-1.45, 0, 1.2]]);
const SPRINT_T0 = 34.3, SPRINT_T1 = 34.3 + SPRINT.length / 3.6 + 0.15;
const PO1 = { A: v3(-1.45, 0, 1.2), B: v3(-2.8, 0, 0.5) };
PO1.t0 = SPRINT_T1 + 0.02; PO1.T = hopTime(PO1.A, PO1.B, 0.95); PO1.t1 = PO1.t0 + PO1.T;
const RUN2 = new Path([[-2.8, 0, 0.5], [-4.4, 0, 0.45]]);
const RUN2_T0 = PO1.t1 + 0.17, RUN2_T1 = RUN2_T0 + 0.48;
const PO2 = { A: v3(-4.4, 0, 0.45), B: null, t0: RUN2_T1 };
const WALK3 = { from: null, to: v3(-5.0, 0, -0.85) };
const BARREL = v3(-5.2, 1.2, -1.6);

const RATS = [
  // id, entry hole, t0, spot [x,z], yaw, act, exit route, extras
  { hole: 'C', t0: 16.6, spot: [-2.6, -0.75], yaw: 1.2, act: 'sniff', out: 'A0', catch: 2 },
  { hole: 'C', t0: 18.6, spot: [-2.05, -0.72], yaw: Math.PI - 0.3, act: 'chew', out: 'C' },
  { hole: 'A', t0: 20.9, spot: [-1.5, 0.05], yaw: -2.2, act: 'chew', out: 'A', spill: [-1.7, 0.95, -1.75] },
  { hole: 'A', t0: 21.15, spot: [-0.95, -0.33], yaw: Math.PI, act: 'chew', out: 'C2' },
  { hole: 'C', t0: 21.3, spot: [-3.35, -0.8], yaw: 2.6, act: 'chew', out: 'C' },
  { hole: 'D', t0: 21.0, spot: [0.32, -0.95], yaw: -Math.PI / 2, act: 'chew', out: 'D' },
  { hole: 'D', t0: 21.4, spot: [-0.1, -0.44], yaw: Math.PI, act: 'chew', out: 'D' },
  { hole: 'D', t0: 21.8, spot: [-0.4, -0.42], yaw: Math.PI, act: 'chew', out: 'D' },
  { hole: 'B', t0: 20.95, spot: [0.45, -0.15], yaw: 2.5, act: 'chew', out: 'D' },
  { hole: 'B', t0: 21.5, spot: [1.1, 0.4], yaw: -2.0, act: 'sniff', out: 'D2' },
  { hole: 'B', t0: 22.0, spot: [0.75, -0.55], yaw: 3.6, act: 'chew', out: 'D' },
  { hole: 'A', t0: 22.2, spot: [-0.35, 0.08], yaw: -2.8, act: 'chew', out: 'D' },
  { hole: 'C', t0: 22.5, spot: [-1.07, -1.27], yaw: Math.PI / 2, act: 'chew', out: 'C2' },
  { hole: 'A', t0: 22.8, spot: [-2.5, -0.2], yaw: Math.PI, act: 'chew', out: null, spill: [-2.8, 0.5, 0.98], catch: 1 },
];
const SACK = { x: -2.2, z: 0.9, hang: 1.14, snap: 25.1 };
SACK.tLand = SACK.snap + fallTime(SACK.hang + 0.06);

export function buildHoldScene() {
  const { scene, S } = buildHold();
  const cat = makeCat();
  cat.root.scale.setScalar(CAT_SCALE);
  scene.add(cat.root);
  const sailor = makePerson('sailorC', 1.95);
  sailor.shadow.visible = false;
  S.hammocks[0].add(sailor.root);
  const rats = RATS.map((d, i) => { const r = makeRat(); r.root.scale.setScalar(RAT_SCALE); scene.add(r.root); return { ...d, r, i, seed: i * 1.37 }; });
  // "two rats can turn into hundreds": a swarm pours in through the holes, feeds, and scurries back out before the sack falls.
  // Spots and straight final legs are rejection-sampled so no rat walks through the coil, pillars, crate or another rat.
  const swarm = [];
  {
    const sr = mulberry(77);
    const taken = RATS.map((d) => v3(d.spot[0], 0, d.spot[1]));
    const segClear = (a, b, c, r) => { const ab = b.clone().sub(a), k = clamp01(c.clone().sub(a).dot(ab) / ab.lengthSq()); return a.clone().add(ab.multiplyScalar(k)).distanceTo(c) > r; };
    const blocked = (a, b) => !segClear(a, b, v3(-1.0, 0, 0.35), 0.6) || !segClear(a, b, v3(0.9, 0, -0.35), 0.32) || !segClear(a, b, v3(-4.1, 0, -0.35), 0.32) || !segClear(a, b, v3(-0.4, 0, -1.0), 0.62);
    for (let tries = 0; swarm.length < 36 && tries < 4000; tries++) {
      const spot = v3(-2.7 + sr() * 3.3, 0, -0.75 + sr() * 1.55); // keep clear of the camera (x < 0.6, z < 0.8)
      if (taken.some((p) => p.distanceTo(spot) < 0.3)) continue;
      const holes = spot.x > -0.7 ? ['B', 'D'] : ['A', 'C'];
      const hole = holes[sr() < 0.5 ? 0 : 1];
      const last = IN[hole][IN[hole].length - 1];
      const lastV = v3(last[0], 0, last[1]);
      if (blocked(lastV, spot) || spot.distanceTo(v3(-1.0, 0, 0.35)) < 0.6) continue;
      taken.push(spot);
      const path = new Path(P([...IN[hole], [spot.x, spot.z]]));
      swarm.push({ spot, path, back: new Path(P([[spot.x, spot.z], ...IN[hole].slice().reverse()])), seed: 50 + swarm.length * 0.77, yaw: sr() * Math.PI * 2, act: sr() < 0.7 ? 'chew' : 'sniff' });
    }
    swarm.sort((a, b) => a.path.length - b.path.length);
    swarm.forEach((w, i) => {
      // arrivals are spread through the swarm shot (21.0 - 22.6 s); long routes simply start earlier
      w.v = 2.7 + sr() * 0.6;
      w.inEnd = 21.0 + ((i * 7) % swarm.length) / swarm.length * 1.6 + sr() * 0.1;
      w.t0 = w.inEnd - 0.15 - w.path.length / w.v;
      w.tR = 23.9 + sr() * 0.45;
      w.vR = 3.0 + sr() * 0.4;
      w.r = makeRat(); w.r.root.scale.setScalar(RAT_SCALE * (0.85 + sr() * 0.25)); scene.add(w.r.root);
    });
  }
  const spar = makeRat(); spar.root.scale.setScalar(RAT_SCALE); spar.shadow.visible = false; scene.add(spar.root);
  const hrat = makeRat(); hrat.root.scale.setScalar(RAT_SCALE); hrat.shadow.visible = false; S.hammocks[0].add(hrat.root);
  // sack ropes: upper stub stays on the spar, lower piece falls with the sack
  const ropeM = new THREE.MeshStandardMaterial({ color: 0xb8935a, roughness: 0.9 });
  const ropeUp = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.5, 8).translate(0, -0.25, 0), ropeM);
  ropeUp.position.set(SACK.x, 2.98, SACK.z);
  ropeUp.castShadow = true;
  scene.add(ropeUp);
  const ropeLow = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.5, 8).translate(0, 0.25, 0), ropeM);
  ropeLow.position.set(0, 0.8, 0);
  ropeLow.castShadow = true;
  S.sack.add(ropeLow);
  // glowing eyes in the dark ("hundreds")
  const eyeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,240,170,1)'); gr.addColorStop(0.4, 'rgba(255,170,40,0.7)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); return t; })();
  const rng = mulberry(77);
  const eyes = [];
  for (let i = 0; i < 46; i++) {
    const side = rng();
    let x, y, z;
    if (side < 0.55) { x = -6.8 + rng() * 1.6; z = -2.2 + rng() * 4.0; y = 0.08 + rng() * 0.25; }
    else if (side < 0.8) { x = 5.6 + rng() * 1.3; z = -2.2 + rng() * 4.2; y = 0.08 + rng() * 0.3; }
    else { x = [-4.45, 0.1, 3.1, 4.9][Math.floor(rng() * 4)] + (rng() - 0.5) * 0.4; z = -2.35; y = 0.08 + rng() * 1.1; }
    const g = new THREE.Group();
    g.position.set(x, y, z);
    for (const s of [-1, 1]) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: eyeTex, color: 0xffe9a0, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); sp.scale.set(0.07, 0.07, 1); sp.position.x = s * 0.04; sp.userData.noOcclude = true; g.add(sp); }
    g.userData.noOcclude = true;
    scene.add(g);
    eyes.push({ g, t: 20.9 + rng() * 1.6, ph: rng() * 10 });
  }

  // ------------------------------------------------ cat state (hold-local)
  function catPos(t) {
    if (t < C0.fall) return null;
    if (t < C0.tLand) return ballistic(C0.drop, C0.land, C0.fall, C0.tLand - C0.fall, t);
    if (t < SPRINT_T0) return C0.land.clone();
    if (t < SPRINT_T1) return routeState(SPRINT, t, SPRINT_T0, 3.6).pos;
    if (t < PO1.t1) return ballistic(PO1.A, PO1.B, PO1.t0, PO1.T, t);
    if (t < RUN2_T0) return PO1.B.clone();
    if (t < RUN2_T1) return RUN2.at(travel(t, RUN2_T0, RUN2_T1, RUN2.length, 0.1));
    if (t < PO2.t1) return ballistic(PO2.A, PO2.B, PO2.t0, PO2.T, t);
    if (t < WALK3.t0) return PO2.B.clone();
    if (t < WALK3.t1) return lerpV(PO2.B, WALK3.to, smooth(ramp(t, WALK3.t0, WALK3.t1)));
    if (t < WALK3.tJ1) return ballistic(WALK3.to, BARREL, WALK3.tJ0, WALK3.tJ1 - WALK3.tJ0, t);
    return BARREL.clone();
  }
  // rat 0 is caught at the end of pounce 2: solve its flee timing so it is exactly under the cat on landing
  const r0 = rats[0];
  const fleeA0 = new Path(P([r0.spot, [-4.1, 0.15], [-6.6, 0.58], [-7.4, 0.6]]));
  const RAT_FLEE_V = 2.6;
  PO2.T = hopTime(PO2.A, PO2.A, 0.55); // horizontal hop: flight time depends on apex only
  PO2.t1 = PO2.t0 + PO2.T;
  {
    // find s on the flee path where the rat is when the cat lands: pick catch point at s* = 3.92 m along the path
    const sCatch = fleeA0.at(0).distanceTo(V([-4.1, 0, 0.15])) + 2.17;
    PO2.B = fleeA0.at(sCatch);
    r0.fleeT = PO2.t1 - sCatch / RAT_FLEE_V;
    r0.catchT = PO2.t1;
  }
  WALK3.t0 = PO2.t1 + 0.55; WALK3.t1 = WALK3.t0 + PO2.B.distanceTo(WALK3.to) / 1.7;
  WALK3.tJ0 = WALK3.t1 + 0.05; WALK3.tJ1 = WALK3.tJ0 + hopTime(WALK3.to, BARREL, 0.25);
  const rat13 = rats[13];
  rat13.catchT = PO1.t1;

  // flee trigger: first time the cat comes within 1.9 m (after it lands), unless scripted
  for (const rd of rats) {
    const spotNow = (t) => (rd.spill && t > SACK.tLand + 0.4 ? v3(rd.spill[0], 0, rd.spill[1]) : v3(rd.spot[0], 0, rd.spot[1]));
    rd.spotAt = spotNow;
    if (rd.fleeT || rd.catch === 1) continue;
    rd.fleeT = 37.5;
    for (let t = C0.tLand; t < 37.5; t += 0.05) { const c = catPos(t); if (c && c.distanceTo(spotNow(t)) < 1.9) { rd.fleeT = t + 0.12; break; } }
    rd.inPath = new Path(P([...IN[rd.hole], rd.spot]));
  }
  for (const rd of rats) {
    if (!rd.inPath) rd.inPath = new Path(P([...IN[rd.hole], rd.spot]));
    rd.inSpeed = rd.t0 > 20 ? 2.8 : 1.7; // the swarm arrives at a scurry
    rd.inEnd = rd.t0 + rd.inPath.length / rd.inSpeed + 0.15;
    if (rd.out === 'A0') rd.outPath = fleeA0;
    else if (rd.out) {
      const from = rd.spill ? [rd.spill[0], rd.spill[1]] : rd.spot;
      rd.outPath = new Path(P([from, ...OUT[rd.out]]));
    }
    if (rd.spill) rd.spillPath = new Path(P([rd.spot, [rd.spill[0], rd.spill[1]]]));
  }

  function ratState(rd, t) {
    const R = rd.r;
    if (t < rd.t0 || (rd.catchT && t >= rd.catchT)) return { vis: false };
    if (t < rd.inEnd) { const s = routeState(rd.inPath, t, rd.t0, rd.inSpeed); return { vis: true, pos: s.pos, yaw: s.yaw, pose: 'run' }; }
    if (rd.fleeT && t >= rd.fleeT && rd.outPath) {
      const s = routeState(rd.outPath, t, rd.fleeT, RAT_FLEE_V, 0.08);
      if (!s.moving && t > s.tEnd) return { vis: false };
      return { vis: true, pos: s.pos, yaw: s.yaw, pose: 'run' };
    }
    // startled by the falling sack
    const spot = v3(rd.spot[0], 0, rd.spot[1]);
    const near = spot.distanceTo(v3(SACK.x, 0, SACK.z)) < 1.45;
    if (near && t >= SACK.tLand && t < SACK.tLand + 0.42) {
      const T = hopTime(spot, spot, 0.22);
      const p = ballistic(spot, spot, SACK.tLand, T, t);
      return { vis: true, pos: p, yaw: rd.yaw, pose: 'startle' };
    }
    if (rd.spill && t >= SACK.tLand + 0.42) {
      const t0 = SACK.tLand + 0.45;
      if (t < t0 + rd.spillPath.length / 1.6 + 0.12) { const s = routeState(rd.spillPath, t, t0, 1.6); return { vis: true, pos: s.pos, yaw: s.yaw, pose: 'run' }; }
      return { vis: true, pos: v3(rd.spill[0], 0, rd.spill[1]), yaw: rd.spill[2], pose: 'chew', food: true };
    }
    const turn = smooth(ramp(t, rd.inEnd, rd.inEnd + 0.25));
    const inYaw = rd.inPath.yaw(rd.inPath.length - 0.02);
    return { vis: true, pos: spot, yaw: lerpAngle(inYaw, rd.yaw, turn), pose: t < rd.inEnd + 0.6 ? 'sniff' : rd.act, food: true };
  }

  // ------------------------------------------------ per-frame
  const roll = (t) => 0.03 * Math.sin((2 * Math.PI * t) / 6.5) + 0.012 * Math.sin((2 * Math.PI * t) / 3.1 + 1);
  const fleas = [];
  const fr = mulberry(9);
  for (let i = 0; i < 34; i++) fleas.push({ tj: 25.85 + fr() * 2.4, src: v3((fr() - 0.5) * 0.12, 0.1 + fr() * 0.08, (fr() - 0.5) * 0.25), dst: [(fr() - 0.5) * 0.5, 0.1 + fr() * 0.5, 0.15 + fr() * 0.12], T: 0.28 + fr() * 0.12 });
  const grains = [];
  const gr = mulberry(12);
  for (let i = 0; i < 120; i++) { const a = gr() * Math.PI * 2, sp = 0.4 + gr() * 1.4; grains.push({ v: v3(Math.cos(a) * sp + 0.6, 0.8 + gr() * 1.6, Math.sin(a) * sp), d: gr() * 0.06 }); }

  const SAILOR_Q = (() => {
    const yAx = v3(-1, 0, 0), zAx = v3(0, 0.86, -0.51).normalize(), xAx = yAx.clone().cross(zAx);
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAx, yAx, zAx));
  })();
  function sickSailor(t) {
    // lying in the hammock: body axis along -x (head end), face up and turned toward the room
    const R = sailor;
    const pos = v3(-0.05 + 0.9 * R.S, -1.58, 0);
    const c1 = t > 27.72 ? Math.exp(-(t - 27.72) * 7) : 0, c2 = t > 28.32 ? Math.exp(-(t - 28.32) * 7) : 0;
    const cough = Math.max(c1, c2);
    const fk = { t, pelvis: 0, torsoX: 0.32 + cough * 0.35, headX: 0.2 + cough * 0.3, legL: -0.3, legR: -0.22, kneeL: 0.35, kneeR: 0.45, eyes: cough > 0.2 ? 'closed' : 'sick', mouth: cough > 0.15 ? 'scream' : 'frown', open: 0.4 + cough * 0.6, sick: 1, sweat: true, brow: -0.3 };
    const handL = () => R.J.torso.localToWorld(v3(0.05, 0.25, 0.27 + 0.08));
    const handR = () => R.J.armR.getWorldPosition(v3()).add(v3(0.05, -0.56 * R.S, -0.14 * R.S)); // dangles over the edge
    place(R, S.hammocks[0], { pos, quat: SAILOR_Q, fk, feet: false, hands: { L: { p: handL, soft: true }, R: { p: handR, soft: true } } }, 'hold.sailor');
  }

  function update(t) {
    const rl = roll(t);
    // lanterns and hammocks hang plumb while the hull rolls -> they swing relative to the hold
    S.lanterns.forEach(({ pv, l }, i) => { pv.rotation.x = -roll(t - 0.25) * 1.15 + Math.sin(t * 2.1 + i) * 0.015; pv.rotation.z = Math.sin(t * 1.7 + i * 2) * 0.03; l.intensity = 6.5 * (0.93 + 0.07 * Math.sin(t * 13 + i * 3) * Math.sin(t * 7.3 + i)); });
    S.hammocks.forEach((pv, i) => { pv.rotation.x = -roll(t - 0.4) * 0.9 + (i === 0 ? 0 : Math.sin(t * 1.4 + i) * 0.02); });
    S.hams.forEach((pv, i) => { pv.rotation.x = -roll(t - 0.3) * 1.1; pv.rotation.z = Math.sin(t * 1.9 + i * 1.7) * 0.05; });
    // dust motes drift through the light
    const dp = S.dust.geometry.attributes.position;
    for (let i = 0; i < dp.count; i++) { dp.array[i * 3] = S.dustBase[i * 3] + Math.sin(t * 0.3 + i) * 0.15; dp.array[i * 3 + 1] = ((S.dustBase[i * 3 + 1] + t * 0.03 * (1 + (i % 5) * 0.2)) % 4); dp.array[i * 3 + 2] = S.dustBase[i * 3 + 2] + Math.cos(t * 0.25 + i * 1.3) * 0.15; }
    dp.needsUpdate = true;
    // time-lapse "all night": the daylight through the hatch and porthole dips and returns
    const night = Math.sin(Math.PI * ramp(t, 37.9, 39.6));
    scene.children.forEach((o) => { if (o.isSpotLight) o.intensity = 120 * (1 - 0.85 * night); });
    // sack: hangs, the rope is gnawed, it snaps and falls 1.2 m under gravity, lands with a squash
    if (t < SACK.snap) { S.sack.position.set(SACK.x, SACK.hang + Math.sin(t * 1.3) * 0.004, SACK.z); S.sack.rotation.set(-roll(t - 0.3) * 1.0, t * 0.05, 0); S.sack.scale.set(1, 1, 1); ropeLow.rotation.set(0, 0, 0); }
    else if (t < SACK.tLand) { const d = t - SACK.snap; S.sack.position.set(SACK.x, SACK.hang - 0.5 * 9.8 * d * d, SACK.z); S.sack.rotation.set(0, 0, d * 0.5); }
    else {
      const sq = landSquash(t, SACK.tLand, 0.28);
      S.sack.position.set(SACK.x, -0.06 + Math.max(0, ring(t, SACK.tLand + 0.08, 2.2, 9)) * 0.04, SACK.z);
      S.sack.rotation.set(0, 0, 0.25 * smooth(ramp(t, SACK.tLand, SACK.tLand + 0.3)));
      S.sack.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
      ropeLow.rotation.set(0, 0, 1.25 * smooth(ramp(t, SACK.tLand, SACK.tLand + 0.45)) + ring(t, SACK.tLand + 0.45, 3, 8) * 0.1);
    }
    ropeUp.scale.y = t < SACK.snap ? 2.04 : 1; // before the snap one rope runs spar -> sack
    ropeUp.rotation.z = t < SACK.snap ? 0 : ring(t, SACK.snap, 1.6, 2.5) * 0.25;
    ropeLow.visible = t >= SACK.snap;
    const spillK = smooth(ramp(t, SACK.tLand, SACK.tLand + 0.7));
    S.spill.visible = spillK > 0.01;
    S.spill.position.set(SACK.x + 0.38, 0.0, SACK.z + 0.1);
    S.spill.scale.set(spillK, spillK * 0.9, spillK);
    // grain bursting out on impact (ballistic, settles on the floor)
    const gp = S.grain.geometry.attributes.position;
    for (let i = 0; i < grains.length; i++) {
      const g = grains[i], d = t - SACK.tLand - g.d;
      if (d < 0) { gp.setXYZ(i, 0, -50, 0); continue; }
      const y = 0.45 + g.v.y * d - 4.9 * d * d;
      const tl = (g.v.y + Math.sqrt(g.v.y * g.v.y + 4 * 4.9 * 0.44)) / 9.8;
      const dd = Math.min(d, tl);
      gp.setXYZ(i, SACK.x + 0.25 + g.v.x * dd * 0.6, Math.max(0.012, y), SACK.z + g.v.z * dd * 0.6);
    }
    gp.needsUpdate = true;
    // dust puffs: sack impact, cat landing, two catches
    const puffs = [[SACK.tLand, v3(SACK.x, 0.1, SACK.z), 0.9], [C0.tLand, C0.land, 0.6], [PO1.t1, PO1.B, 0.5], [PO2.t1, PO2.B, 0.5]];
    const pp = S.puff.geometry.attributes.position;
    let op = 0;
    const pr = mulberry(31);
    const active = puffs.find(([t0]) => t >= t0 && t < t0 + 0.9);
    for (let i = 0; i < pp.count; i++) {
      const a = pr() * Math.PI * 2, sp = 0.3 + pr() * 0.9, up = 0.05 + pr() * 0.3;
      if (!active) { pp.setXYZ(i, 0, -50, 0); continue; }
      const [t0, c, sz] = active;
      const d = t - t0, k = 1 - Math.exp(-d * 4);
      pp.setXYZ(i, c.x + Math.cos(a) * sp * k * sz, 0.04 + up * k * sz, c.z + Math.sin(a) * sp * k * sz);
      op = 0.55 * (1 - ramp(d, 0.1, 0.9));
    }
    pp.needsUpdate = true;
    S.puff.material.opacity = op;
    // tally: one mark per catch, then dozens through the night
    const caught = (t >= PO1.t1 ? 1 : 0) + (t >= PO2.t1 ? 1 : 0);
    drawTally(S, Math.floor(caught + 26 * smooth(ramp(t, PO2.t1 + 0.4, 39.6))));
    // eyes in the dark
    eyes.forEach((e) => { const on = smooth(ramp(t, e.t, e.t + 0.2)) * (1 - smooth(ramp(t, C0.tLand, C0.tLand + 0.8))); const blink = Math.sin(t * 2.3 + e.ph) > 0.97 ? 0 : 1; e.g.visible = on * blink > 0.02; e.g.children.forEach((s) => { s.material.opacity = on; }); });

    // rats
    for (const rd of rats) {
      const st = ratState(rd, t);
      const R = rd.r;
      R.root.visible = st.vis;
      if (!st.vis) continue;
      R.root.position.copy(st.pos);
      R.root.rotation.set(0, st.yaw, 0);
      poseRat(R, st.pose, t + rd.seed, { food: st.food, stink: false });
      R.shadow.position.y = (0.012 - st.pos.y) / RAT_SCALE;
    }
    for (const w of swarm) {
      const R = w.r;
      let st = null;
      if (t >= w.t0 && t < w.inEnd) { const s = routeState(w.path, t, w.t0, w.v); st = { pos: s.pos, yaw: s.yaw, pose: 'run' }; }
      else if (t >= w.inEnd && t < w.tR) st = { pos: w.spot, yaw: lerpAngle(w.path.yaw(w.path.length - 0.02), w.yaw, smooth(ramp(t, w.inEnd, w.inEnd + 0.3))), pose: t < w.inEnd + 0.5 ? 'sniff' : w.act, food: true };
      else if (t >= w.tR) { const s = routeState(w.back, t, w.tR, w.vR, 0.08); if (s.moving) st = { pos: s.pos, yaw: s.yaw, pose: 'run' }; }
      R.root.visible = !!st;
      if (!st) continue;
      R.root.position.copy(st.pos);
      R.root.rotation.set(0, st.yaw, 0);
      poseRat(R, st.pose, t + w.seed, { food: st.food, stink: false });
    }
    // spar rat: walks along the spar, gnaws the rope, flinches when it snaps
    {
      const y = 3.15;
      const x = t < 23.6 ? -2.85 : lerp(-2.85, -2.47, smooth(ramp(t, 23.6, 24.1)));
      spar.root.position.set(x, y, SACK.z);
      spar.root.rotation.set(0, Math.PI / 2, 0);
      const gnaw = t > 24.1 && t < SACK.snap;
      poseRat(spar, t < 24.1 ? 'sniff' : gnaw ? 'chew' : t < SACK.snap + 0.5 ? 'startle' : 'sniff', t, { food: false });
      if (gnaw) spar.neck.rotation.x = 0.55 + Math.sin(t * 30) * 0.15;
      if (t > SACK.snap + 0.5) spar.neck.rotation.x = 0.7; // peers down at the mess
    }
    // hammock rat at the sick sailor's feet, fleas jump from it to him
    hrat.root.position.set(1.05, -1.33, 0);
    hrat.root.rotation.set(0, -Math.PI / 2, 0);
    poseRat(hrat, 'sniff', t + 3, {});
    sickSailor(t);
    S.hammocks[0].updateMatrixWorld(true);
    const fp = S.fleas.geometry.attributes.position;
    fleas.forEach((f, i) => {
      const a = hrat.body.localToWorld(f.src.clone());
      const b = sailor.J.torso.localToWorld(v3(...f.dst));
      const p = t < f.tj ? a : t > f.tj + f.T ? b : ballistic(a, b, f.tj, f.T, t);
      fp.setXYZ(i, p.x, p.y, p.z);
    });
    for (let i = fleas.length; i < fp.count; i++) fp.setXYZ(i, 0, -50, 0);
    fp.needsUpdate = true;
    S.fleas.visible = t > 23;

    // cat
    const cp = catPos(t);
    cat.root.visible = !!cp;
    if (cp) {
      cat.root.position.copy(cp);
      let yaw = 0, pose = 'sit', o = {};
      if (t < C0.tLand) { yaw = -1.6; pose = 'fall'; }
      else if (t < SPRINT_T0) { yaw = lerpAngle(-1.6, SPRINT.yaw(0.1), smooth(ramp(t, C0.tLand + 0.15, SPRINT_T0))); pose = 'crouch'; o.squash = landSquash(t, C0.tLand, 0.35); o.headYaw = Math.sin(t * 6) * 0.25 * ramp(t, C0.tLand + 0.1, C0.tLand + 0.3); }
      else if (t < SPRINT_T1) { yaw = routeState(SPRINT, t, SPRINT_T0, 3.6).yaw; pose = 'run'; }
      else if (t < PO1.t1) { yaw = Math.atan2(PO1.B.x - PO1.A.x, PO1.B.z - PO1.A.z); pose = 'pounce'; }
      else if (t < RUN2_T0) { yaw = Math.atan2(PO1.B.x - PO1.A.x, PO1.B.z - PO1.A.z); pose = 'crouch'; o.squash = landSquash(t, PO1.t1, 0.3); }
      else if (t < RUN2_T1) { yaw = RUN2.yaw(0.5); pose = 'run'; }
      else if (t < PO2.t1) { yaw = Math.atan2(PO2.B.x - PO2.A.x, PO2.B.z - PO2.A.z); pose = 'pounce'; }
      else if (t < WALK3.t0) { yaw = Math.atan2(PO2.B.x - PO2.A.x, PO2.B.z - PO2.A.z); pose = t < PO2.t1 + 0.25 ? 'crouch' : 'sit'; o.squash = landSquash(t, PO2.t1, 0.3); o.eyes = 'smug'; }
      else if (t < WALK3.t1) { yaw = Math.atan2(WALK3.to.x - PO2.B.x, WALK3.to.z - PO2.B.z); pose = 'walk'; }
      else if (t < WALK3.tJ1) { yaw = lerpAngle(Math.atan2(BARREL.x - WALK3.to.x, BARREL.z - WALK3.to.z), Math.PI, smooth(ramp(t, WALK3.tJ0, WALK3.tJ1))); pose = t < WALK3.tJ0 ? 'crouch' : 'pounce'; }
      else { yaw = Math.PI; pose = 'sit'; o.squash = landSquash(t, WALK3.tJ1, 0.2); o.eyes = 'open'; }
      cat.root.rotation.set(0, yaw, 0);
      poseCat(cat, pose, t, o);
      if (pose === 'sit' && t > WALK3.tJ1) cat.neck.rotation.x -= 0.35 * smooth(ramp(t, WALK3.tJ1 + 0.1, WALK3.tJ1 + 0.5)); // looks up at the porthole
      const ground = t >= WALK3.tJ1 ? BARREL.y : 0;
      cat.shadow.position.y = (ground + 0.012 - cp.y) / CAT_SCALE;
    }

    const ratHead = (i) => rats[i].r.head.getWorldPosition(v3());
    const catW = () => (cp ? cat.head.getWorldPosition(v3()) : v3(1.95, 4.2, 0.62));
    const catF = (off, lookOff) => [() => catW().add(V(off)), () => catW().add(V(lookOff))];
    // side-tracking dolly on a fixed line z = 2.0 (clear of the hull ribs at z 2.37)
    const side = ([dx, y], lookOff) => [() => { const c = catW(); return v3(c.x + dx, y, 2.0); }, () => catW().add(V(lookOff))];
    const sailorHead = () => sailor.J.head.getWorldPosition(v3());
    const cam = camAt([
      [9.4, [2.0, 4.5, 0.6], [1.7, 0.0, 0.1], 55],
      [10.3, [1.6, 2.7, 1.1], [-0.2, 1.0, -1.0], 52],
      [11.6, [0.7, 1.7, 1.2], [-0.5, 0.6, -1.0], 48],
      [13.4, [0.2, 1.15, 0.2], [-0.4, 0.38, -1.0], 44],
      [14.4, [0.02, 0.95, -0.12], [-0.4, 0.33, -1.0], 42],
      [15.3, [1.0, 2.05, 1.45], [-0.1, 2.75, -0.15], 50],
      [16.3, [-1.3, 1.3, 0.25], [-2.3, 0.6, -1.3], 46],
      [17.6, [-1.2, 0.75, 0.75], [-2.4, 0.35, -0.9], 48],
      [18.9, [-1.45, 0.45, 0.35], [-2.5, 0.25, -0.75], 44],
      [20.2, [-1.0, 0.9, 0.85], [-2.9, 0.2, -0.4], 48],
      [21.7, [0.7, 1.9, 1.7], [-0.9, 0.0, -0.6], 54], // crane up: the two rats become a swarm
      [22.6, [0.5, 1.8, 1.6], [-0.8, 0.0, -0.55], 52],
      [23.4, [0.45, 1.05, 0.75], [-0.35, 0.3, -0.75], 46],
      [24.5, [-1.35, 2.5, 0.05], [-2.25, 3.05, 0.9], 46],
      [25.2, [-1.3, 2.3, -0.1], [-2.2, 2.6, 0.9], 48],
      [25.8, [-1.2, 1.55, -0.45], [-2.2, 0.45, 0.85], 50],
      [26.6, [-2.45, 2.25, 0.15], [-3.15, 2.3, 1.7], 46],
      [27.6, [-3.15, 2.75, 0.15], sailorHead, 46],
      [28.7, [-3.35, 2.8, 0.05], sailorHead, 46],
      [30.4, [1.2, 2.9, 1.3], [-2.5, 1.2, -0.4], 54],
      [31.9, [1.0, 0.95, 1.55], [1.9, 2.6, 0.6], 52],
      [32.9, [0.95, 0.85, 1.6], () => catW(), 52],
      [33.4, [0.8, 0.6, 1.62], () => catW(), 50],
      [33.95, () => catW().add(v3(-1.2, 0.45, 1.05)), () => catW().add(v3(0, 0.32, 0)), 46],
      [34.7, ...side([0.15, 1.9], [-0.12, -0.05, 0]), 54],
      [35.4, ...side([0.1, 2.0], [-0.12, -0.05, 0]), 54],
      [36.3, ...side([0.1, 2.0], [-0.12, -0.05, 0]), 54],
      [37.2, ...side([0.15, 1.9], [-0.1, -0.05, 0]), 54],
      [38.2, ...catF([0.8, 1.0, 1.6], [-0.2, 0.1, -0.3]), 50],
      [39.4, [-4.55, 1.6, 0.3], [-5.15, 1.15, -1.75], 50],
      [40.25, [-5.05, 2.02, -1.0], [-5.2, 2.2, -2.6], 46],
      [40.8, [-5.2, 2.2, -2.42], [-5.2, 2.2, -3.5], 42],
    ], t);
    const subjects = [];
    if (t > 13.0 && t < 14.6) subjects.push(['biscuits', v3(-0.4, 0.45, -1.0), null]);
    if (t > 18.6 && t < 19.75) subjects.push(['rat0', ratHead(0), rats[0].r.root]);
    if (t > 24.3 && t < 25.1) subjects.push(['spar rat', spar.head.getWorldPosition(v3()), spar.root]);
    if (t > 27.4 && t < 28.9) subjects.push(['sailor', sailorHead(), sailor.root]);
    if (cp && ((t > 33.85 && t < 37.6) || (t > 38.0 && t < 39.2) || (t > 39.9 && t < 40.15))) subjects.push(['cat', catW(), cat.root]);
    return { cam, subjects };
  }
  return { scene, update, bloom: [0.92, 0.42, 0.5], exposure: 1.0, vignette: 0.5, handheld: 0.8 };
}

