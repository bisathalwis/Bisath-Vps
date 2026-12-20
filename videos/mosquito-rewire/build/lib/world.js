// "What If Mosquitoes Stopped Drinking Blood?" — episode 21 (vertical Short, 49.8 s, the user's own voice, loops).
// The sequel to episode 18, from a viewer's comment. The CGI look: Poly Haven photo materials + real HDR skies
// (lib/ph.js), AgX, AO, depth of field, bloom, grain. Places, joined only inside whip smears, white flashes or
// dark dips (no hard cuts):
//   P  the pond at dusk (frame 1's forearm macro, you, the egg rafts on the water, under the water, the stump)
//   E  the leaf studio (the DNA strand, the female and her eggs, blood as plain protein, the grid of a hundred)
//   O  the blunt-leaf orchid (the elephant mosquito)     L  the rearing room (racks of trays)
// Everything is a pure function of t (house rule §11: nothing flickers).
//
// time map (events.json, 49.79 s, loops)
//   0.00 P  frame 1: macro, her needle probes your arm, folds back, and she leaves for a flower ......... whip  3.72
//   3.72 P  you at the pond: the viewer's question ("could we rewire them?") ........................... white  8.02
//   8.02 E  the DNA strand; one rung lights: ALREADY IN THE DNA
//  10.72 E  the female, the red drop, the eggs: only females bite
//  13.96 E  the drop becomes a plain protein block; she flies past it ................................... whip 17.55
//  17.55 E  the grid of a hundred; three light gold: ~3 IN 100 .......................................... dark 21.75
//  21.75 P  two egg rafts on the water: ~100 with no blood against ~120
//  25.77 P  raft after raft: blood lets her do it again
//  29.57 P  you turn to camera: "here's the twist" ..................................................... white 33.08
//  33.08 O  the elephant mosquito at the orchid: nectar only, pollen on its eye ........................ whip 37.00
//  37.00 P  under the water: its larva takes the wrigglers around it ................................... whip 40.02
//  40.02 L  the rearing room: along the racks of trays ................................................. whip 42.30
//  42.30 P  it lands on your finger and does not bite
//  45.05 P  the two buttons on the stump: REWIRE / ERASE; your thumb presses green .................... white 49.62 = frame 1
import * as THREE from 'three';
import { v3, lerp, smooth, smoother, ramp, mulberry, clamp, mesh } from './core.js';
import { makeHuman, exprAt, PRESETS } from './human.js';
import { idle, saccade, armsJitter, filterArms } from './alive.js';
import { PH } from './ph.js';
import { buildPond, buildLeafStudio, buildOrchid, makeMosquito } from './mq/sets.js';
import { makeSpark, popSpark } from './mq/props.js';
import { makeElephantMosquito, makePredatorLarva, makeRearingRoom, makeEggRaft, makeHelix, makeIconGrid, makeVoteButtons, makeFlower } from './mq/rewire.js';

// ---------------------------------------------------------------- timeline (episode 21; times from the approved take)
const J = { A: 3.72, B: 8.02, C: 17.55, D: 21.75, E2: 33.08, F: 37.00, G: 40.02, H: 42.30, LP: 49.62 };
const SJ = [
  { t: J.A, kind: 'whip', dir: 0 },
  { t: J.B, kind: 'white', pre: 0.14, post: 0.26 },
  { t: J.C, kind: 'whip', dir: Math.PI / 2 },
  { t: J.D, kind: 'dark', pre: 0.2, post: 0.32 },
  { t: J.E2, kind: 'white', pre: 0.18, post: 0.3 },
  { t: J.F, kind: 'whip', dir: Math.PI },
  { t: J.G, kind: 'whip', dir: Math.PI / 2 },
  { t: J.H, kind: 'whip', dir: 0 },
  { t: J.LP, kind: 'white', pre: 0.34, post: 0.2 },
];
export const JOINS = [];
export const BEATS = [
  [0, 'frame 1: macro, her needle on your arm'], [0.75, 'the needle bends'], [1.35, 'it retracts'], [1.9, 'she lifts off'], [2.5, 'the camera follows her'], [3.1, 'she lands on the flower and drinks'],
  [3.72, 'whip: you at the pond'], [4.3, 'the comment card'], [5.6, 'you read it'], [6.8, 'you shrug: could we?'],
  [8.02, 'white: the DNA strand'], [8.7, 'it turns'], [9.5, 'one rung lights gold'], [10.0, 'ALREADY THERE tag'],
  [10.72, 'the female + the red drop'], [11.6, 'EP. 18 callback card'], [12.4, 'the drop flows to the eggs'],
  [13.96, 'the drop becomes a PROTEIN block'], [14.9, 'she ignores it'], [15.9, 'she flies past'],
  [17.55, 'whip: the grid of 100'], [18.4, 'three light gold'], [19.6, '~3 IN 100 tag'], [20.8, 'push in on the three'],
  [21.75, 'dark: two egg rafts on the water'], [22.5, 'NO BLOOD ~100'], [23.6, 'BLOOD ~120'], [24.6, 'they are nearly the same'],
  [25.77, 'raft after raft after raft'], [27.0, 'the water fills'], [28.2, 'pull back wide'],
  [29.57, 'you turn to camera'], [31.0, 'push in'], [32.2, 'closer'],
  [33.08, 'white: the elephant mosquito on the orchid'], [34.2, 'TOXORHYNCHITES'], [35.3, 'pollen sticks to its eye'], [36.2, 'NEVER BITES'],
  [37.00, 'whip: under the water'], [37.6, 'the predator winds back'], [38.2, 'it strikes'], [39.0, 'HUNDREDS EACH'],
  [40.02, 'whip: the rearing room'], [40.7, 'along the racks'], [41.4, 'HARRIS COUNTY, TEXAS'],
  [42.30, 'whip: it lands on your finger'], [43.2, 'you hold still'], [44.1, 'it does not bite'], [44.6, 'you grin'],
  [45.05, 'the two buttons'], [45.9, 'REWIRE tag'], [46.9, 'ERASE tag'], [48.0, 'your thumb hovers'], [49.62, 'white: frame 1'],
];
const SETK = ['P', 'E', 'O', 'L'];
const O = { P: v3(0, 0, 0), E: v3(5000, 0, 0), O: v3(-5000, 0, 0), L: v3(0, 0, 5000) };
const setOf = (h) => (h < J.B ? 'P' : h < J.D ? 'E' : h < J.E2 ? 'P' : h < J.F ? 'O' : h < J.G ? 'P' : h < J.H ? 'L' : 'P');
const D2R = Math.PI / 180;
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
const ease = (t, a, b) => smooth(ramp(t, a, b));
export function buildWorld(renderer, EVENTS, LINES) {
  const DUR = EVENTS.scene_end;
  JOINS.length = 0; JOINS.push(...SJ);
  const VO = EVENTS.vo;
  const scene = new THREE.Scene();
  const SETS = {}; const mk = (k) => { const g = new THREE.Group(); g.position.copy(O[k]); scene.add(g); SETS[k] = g; return g; };
  const hemi = new THREE.HemisphereLight('#fff4e4', '#6a5a48', 0.5); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff0dc', 2.6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0002; key.shadow.normalBias = 0.01; key.shadow.radius = 2;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#b9d0ff', 0); scene.add(rim, rim.target);
  const fill = new THREE.DirectionalLight('#b9d0ff', 0.4); scene.add(fill, fill.target);
  const placeDir = (L, pos, tgt, ext = 4, near = 0.05, far = 60) => { L.position.copy(pos); L.target.position.copy(tgt); L.target.updateMatrixWorld(); if (L.castShadow) { Object.assign(L.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near, far }); L.shadow.camera.updateProjectionMatrix(); } };
  const pm = new THREE.PMREMGenerator(renderer);
  const ENV = {}; for (const k of ['dusk', 'dawn', 'arctic', 'day']) ENV[k] = pm.fromEquirectangular(PH[`sky_${k}`]).texture; pm.dispose();

  // ================================================================ the host (look unchanged)
  const host = makeHuman(PRESETS.host, 7); scene.add(host.root); host.root.rotation.order = 'YXZ';
  { const blob = host.root.children.find((c) => c.isMesh && c.material && c.material.depthWrite === false); if (blob) blob.visible = false; }
  host.seed = 7;
  const PP = () => (typeof window !== 'undefined' && window.__P) || {};
  function makePlacer(H) {
    const SAMP = [];
    H.root.traverse((m) => { if (!m.isMesh || !m.geometry?.attributes?.position) return; const mat = Array.isArray(m.material) ? m.material[0] : m.material; if (mat && (mat.depthWrite === false || (mat.transparent && mat.opacity < 0.5))) return; if (m.userData.prop) return; const n = Math.min(64, m.geometry.attributes.position.count), st = m.geometry.attributes.position.count / n; const idx = []; for (let k = 0; k < n; k++) idx.push(Math.floor(k * st)); SAMP.push([m, idx]); });
    const _v = v3();
    const lowest = () => { let lo = 1e9; for (const [m, idx] of SAMP) { let vis = true; for (let p = m; p; p = p.parent) if (!p.visible) { vis = false; break; } if (!vis || m.userData.prop) continue; const pa = m.geometry.attributes.position; for (const i of idx) { _v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); if (_v.y < lo) lo = _v.y; } } return lo; };
    return function place(t, { hip, yaw, floor = 0, clear = 0.002, expr, look, nod = 0, turn = 0, tilt = 0, arms, lean = 0, blink = 0, talk = 0, energy = 1, still = false, sit = 0, legsOut = false }) {
      const I = still ? { nod: 0, turn: 0, tilt: 0, lean: 0, yaw: 0, dx: 0, weight: 0 } : idle(t, H.seed, energy);
      if (sit) I.weight = 0;
      const lk = look ? look.clone().add(saccade(t, H.seed, 0.035 * Math.max(0.6, look.distanceTo(H.root.position) * 0.4))) : look;
      const am = arms && !still ? armsJitter(arms, t, H.seed, energy) : arms;
      if (arms) for (const s of ['L', 'R']) if (arms[s].target) { am[s].target = arms[s].target; am[s].pole = arms[s].pole; am[s].wrist = arms[s].wrist; }
      const yw = yaw + I.yaw, side = v3(Math.cos(yw), 0, -Math.sin(yw));
      for (let it = 0; it < 3; it++) {
        H.root.rotation.set(0, yw, 0);
        if (it === 0) H.root.position.set(hip.x + side.x * I.dx, floor, hip.z + side.z * I.dx);
        H.root.updateMatrixWorld(true);
        H.update(t, { expr, look: lk, talk, nod: nod + I.nod, turn: turn + I.turn, tilt: tilt + I.tilt, lean: lean + I.lean, blink, arms: am, weight: I.weight * 0.8, sit, legsOut });
        H.root.updateMatrixWorld(true);
        H.root.position.y += floor + clear - lowest() + (PP().sink ?? 0);
        H.root.updateMatrixWorld(true);
      }
      H.root.visible = true;
    };
  }
  const placeH = makePlacer(host);
  const headW = () => host.head.getWorldPosition(v3());
  const handW = (s = 'R') => { host.root.updateMatrixWorld(true); return host.arms[s].hand.root.getWorldPosition(v3()); };
  const talkAt = () => 0;   // you are the narrator: the voice is over the picture (no lip-sync)
  void talkAt;
  const REST = [0.06, 0.12, 0.3, 0];
  const ARMS = {
    rest: { L: { fk: REST, grip: 0.35 }, R: { fk: REST, grip: 0.35 } },
    shrug: { L: { fk: [0.45, 0.55, 1.5, 0], grip: 0.0, spread: 1 }, R: { fk: [0.45, 0.55, 1.5, 0], grip: 0.0, spread: 1 } },
    palms: { L: { fk: [0.75, 0.32, 1.05, -0.4], grip: 0.05, spread: 1 }, R: { fk: [0.75, 0.32, 1.05, -0.4], grip: 0.05, spread: 1 } },
    finger: { L: { fk: REST, grip: 0.35 }, R: { fk: [1.25, 0.12, 2.15, 0], grip: 0.85, point: 1 } },
    hips: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 } },
    look: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [0.3, 0.2, 1.3, 0], grip: 0.4 } },
    bedRest: { L: { fk: [0.35, 0.3, 0.55, 0], grip: 0.3 }, R: { fk: [0.35, 0.3, 0.55, 0], grip: 0.3 } },
    present: { L: { fk: [0.65, 0.35, 0.65, -0.5], grip: 0.05, spread: 1 }, R: { fk: [0.55, 0.15, 1.1, 0], grip: 0.3 } },
  };
  // ================================================================ the sets
  const P = buildPond(mk('P'));
  P.water.material.envMap = ENV.dusk; P.water.material.envMapIntensity = 0.28; P.water.material.roughness = 0.1; P.water.material.needsUpdate = true;
  const E = buildLeafStudio(mk('E'));
  const OR = buildOrchid(mk('O'));
  const RM = makeRearingRoom({}); mk('L').add(RM.g);
  const L = { RM };
  const W = (k, x, y, z) => O[k].clone().add(v3(x, y, z));

  // ---------------------------------------------------------------- P: your poses + the mosquito on your forearm
  const HP = v3(0, 0, 0);
  const SIDE = (() => { placeH(0, { hip: HP, yaw: 0, arms: ARMS.rest, still: true }); return Math.sign(handW('L').x); })();   // +1 if your left hand is at +x when you face +z
  const LHAND = v3(SIDE * 0.02, 1.06, 0.36), RUP = v3(-SIDE * 0.28, 1.52, 0.3);
  const poseF1 = (t) => ({ L: { fk: [0.5, 0.15, 1.4, 0], grip: 0.25, target: LHAND, pole: v3(SIDE * 0.7, 0.9, -0.2), wrist: -0.15 }, R: { fk: [2.2, 0.3, 1.2, 0], grip: 0.05, spread: 1, target: RUP.clone(), pole: v3(-SIDE * 0.8, 1.2, -0.4) } });
  placeH(0, { hip: HP, yaw: 0, arms: poseF1(0), still: true, expr: exprAt([[0, 'annoyed']], 0) });
  // find the top of the forearm (skin) by a ray straight down, then fix the mosquito to the forearm bone
  const elb = host.arms.L.el, hnd = host.arms.L.hand.root;
  const ep = elb.getWorldPosition(v3()), hp = hnd.getWorldPosition(v3());
  const mid = ep.clone().lerp(hp, 0.58);
  const ray = new THREE.Raycaster(mid.clone().add(v3(0, 0.3, 0)), v3(0, -1, 0), 0, 0.6);
  const hit = ray.intersectObject(host.root, true).find((h) => h.object.isMesh && !(h.object.material && h.object.material.transparent));
  const MQ0 = makeMosquito({ male: false, s: 0.0115, seed: 2 });
  scene.add(MQ0.g);
  const MP0 = hit ? hit.point.clone() : mid.clone().add(v3(0, 0.035, 0));
  const nrm = hit ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : v3(0, 1, 0);
  { const fwd = hp.clone().sub(ep).normalize(); const up = nrm.clone().normalize(); const fx = fwd.clone().sub(up.clone().multiplyScalar(fwd.dot(up))).normalize(); const z = new THREE.Vector3().crossVectors(fx, up).normalize(); const m4 = new THREE.Matrix4().makeBasis(fx, up, z); MQ0.g.quaternion.setFromRotationMatrix(m4); MQ0.g.position.copy(MP0); MQ0.g.updateMatrixWorld(true); }
  elb.attach(MQ0.g);   // from now on it rides the forearm
  MQ0.head.rotation.z = -0.55;   // proboscis down into the skin
  // reference hand / head positions (so IK targets hand over to FK poses without a jump)
  placeH(0, { hip: HP, yaw: 0, arms: ARMS.rest, still: true }); const RESTL = handW('L'), RESTR = handW('R');
  const PALM = v3(-SIDE * 0.16, 1.28, 0.42);
  const MSPARK = makeSpark(); scene.add(MSPARK);
  const SLAPAT = MP0.clone().add(v3(0, 0.045, 0));
  // the swarm over the water: a mating dance; everyone pops between 1.95 and 2.85
  const SC = v3(0.9, 1.55, -5.4); const swr = mulberry(17);
  const SWD = Array.from({ length: P.SW.count }, (_, i) => ({ r: [swr() - 0.5, swr() - 0.5, swr() - 0.5], f: 1.5 + swr() * 2.5, ph: swr() * 6.28, tp: 1.95 + 0.9 * swr() }));
  const swPos = (i, t) => { const d = SWD[i]; return v3(SC.x + d.r[0] * 2.4 + 0.25 * Math.sin(t * d.f + d.ph), SC.y + d.r[1] * 1.1 + 0.18 * Math.sin(t * d.f * 1.3 + d.ph * 2), SC.z + d.r[2] * 1.6 + 0.25 * Math.cos(t * d.f * 0.9 + d.ph)); };
  const SPK = P.SPARK.map((s, k) => { const i = Math.floor(k * P.SW.count / P.SPARK.length); return [s, i]; });
  // ================================================================ episode 21 props
  MQ0.head.rotation.z = -0.12;                                   // she is only probing: the needle never goes in
  // P: the garden flower she gives up and feeds on instead
  const FLW = makeFlower({ s: 0.7, col: '#f3dca6' });
  FLW.g.position.set(0.30, 0.70, 0.45); FLW.g.rotation.y = -0.5; SETS.P.add(FLW.g);
  FLW.g.traverse((m) => { if (m.isMesh) m.userData.prop = true; });
  // P: once she lifts off the arm a free body takes over (MQ0 rides the forearm bone)
  const MQF = makeMosquito({ male: false, s: 0.0115, seed: 3 }); SETS.P.add(MQF.g); MQF.g.visible = false;
  // P: the egg rafts on the water — two to compare, then raft after raft
  const RW = v3(0.42, P.WY + 0.003, -2.30);
  const RAFT = Array.from({ length: 16 }, (_, i) => {
    const r = makeEggRaft({ n: i < 2 ? 120 : 96, s: 0.34, seed: 61 + i });
    const a = i * 2.39996, rr = i < 2 ? 0 : 0.06 + 0.055 * Math.sqrt(i);
    r.g.position.set(RW.x + (i === 1 ? 0.085 : Math.cos(a) * rr), RW.y, RW.z + (i === 1 ? 0 : Math.sin(a) * rr * 0.75));
    r.g.rotation.y = a * 0.4; r.g.visible = false; SETS.P.add(r.g);
    r.g.traverse((m) => { if (m.isMesh) m.userData.prop = true; });
    return r;
  });
  // P: the predator larva under the water, among episode 18's wrigglers
  const PLV = makePredatorLarva({ s: 0.030, seed: 41 });
  PLV.g.position.copy(P.LARV[0].g.position).add(v3(0.05, -0.004, 0.02));
  PLV.g.rotation.set(0, 0.25, -0.95); SETS.P.add(PLV.g);
  PLV.g.traverse((m) => { if (m.isMesh) m.userData.prop = true; });
  // four of episode 18's wrigglers move in close, so the predator is seen among its prey
  [[0.026, 0.016], [-0.019, 0.030], [0.008, -0.026], [-0.030, -0.012]].forEach(([dx, dz], i) => {
    const l = P.LARV[i + 1]; if (!l) return;
    l.g.position.set(PLV.g.position.x + dx, P.WY - 0.004, PLV.g.position.z + dz);
    l.g.rotation.set(0, 1.1 * i, 0.25 * (i % 2 ? 1 : -1));
  });
  // P: the elephant mosquito that lands on your finger, and the two buttons on the stump
  const BIG = makeElephantMosquito({ s: 0.013, seed: 33 }); SETS.P.add(BIG.g); BIG.g.visible = false;
  P.BUTTON.g.visible = false;
  const VB = makeVoteButtons({ s: 1 });
  VB.g.position.set(P.STUMP.x, 0.822, P.STUMP.z); VB.g.rotation.y = 0.35; SETS.P.add(VB.g);
  VB.g.traverse((m) => { if (m.isMesh) m.userData.prop = true; });
  // E: the DNA strand, the plain-protein block and the grid of a hundred
  const HX = makeHelix({ turns: 3, h: 1.15, rad: 0.16, rungs: 26 });
  HX.g.position.set(0, 0.62, 0); SETS.E.add(HX.g);
  HX.g.traverse((m) => { if (m.isMesh) m.userData.prop = true; });
  const PBLK = new THREE.Group(); PBLK.position.set(-0.05, 0.28, 0.62); SETS.E.add(PBLK);
  { const bm = new THREE.MeshPhysicalMaterial({ color: '#d8c08a', roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.25, transmission: 0.12, thickness: 0.08 });
    const b = mesh(PBLK, new THREE.BoxGeometry(0.085, 0.085, 0.085), bm, [0, 0, 0]); b.userData.prop = true;
    for (const [dx, dy, dz] of [[0.052, 0.03, 0.01], [-0.045, -0.018, 0.04], [0.01, 0.055, -0.045]]) { const s2 = mesh(PBLK, new THREE.SphereGeometry(0.013, 14, 10), bm, [dx, dy, dz]); s2.userData.prop = true; } }
  PBLK.visible = false;
  const GRID = makeIconGrid({ n: 100, cols: 10, gap: 0.1 });
  GRID.g.position.set(0, 0.98, 0); SETS.E.add(GRID.g); GRID.g.visible = false;
  // O: the elephant mosquito at the orchid (episode 18's small male steps aside)
  OR.MQ.g.visible = false;
  const TOX = makeElephantMosquito({ s: 0.07, seed: 31 }); SETS.O.add(TOX.g);
  TOX.g.traverse((m) => { if (m.isMesh) m.userData.prop = true; });
  // the fingertip she lands on at 42.4 (measured once, so the camera keys can aim at it)
  placeH(0, { hip: HP, yaw: 0.22, arms: ARMS.finger, still: true });
  const FING = handW('R').add(v3(0.03, 0.012, 0.055));
  placeH(0, { hip: HP, yaw: 0, arms: ARMS.rest, still: true });
  // ================================================================ camera keys [t, pos, look, fov, roll(deg)] (world)
  const K = (t, p, l, fov = 40, roll = 0) => [t, p, l, fov, roll];
  const Pw = (x, y, z) => W('P', x, y, z), Ew = (x, y, z) => W('E', x, y, z), Ow = (x, y, z) => W('O', x, y, z), Lw = (x, y, z) => W('L', x, y, z);
  const mq = (x, y, z) => MP0.clone().add(v3(x, y, z));
  // the orchid flower (set O) and the garden flower she feeds on in the cold open (set P)
  OR.fl.c.updateMatrixWorld(true); SETS.O.updateMatrixWorld(true);
  const FLC = OR.fl.c.localToWorld(v3(0.02, 0.03, 0));
  SETS.P.updateMatrixWorld(true); FLW.g.updateMatrixWorld(true);
  const FNC = FLW.nectarW();
  const fw = (x, y, z) => FNC.clone().add(v3(x, y, z));
  const ow = (x, y, z) => FLC.clone().add(v3(x, y, z));
  const UW = P.WU.clone(); const LV = P.LARV[0].g.position.clone();
  const PLP = PLV.g.position.clone().add(v3(-0.025, -0.026, 0.006));   // its head, after the tilt
  const uw = (x, y, z) => PLP.clone().add(v3(x, y, z));
  const fg = (x, y, z) => FING.clone().add(v3(x, y, z));
  const SEGK = [[
    // ---- 0-3.72  frame 1: her needle on your arm bends and pulls away; she lifts off and feeds at a flower
    K(0.0, mq(0.012, 0.02, 0.085), mq(0, 0.004, 0), 30), K(1.3, mq(0.0105, 0.017, 0.068), mq(0, 0.005, 0), 30),
    K(2.0, mq(0.03, 0.05, 0.115), mq(0.006, 0.014, 0), 33), K(2.45, fw(-0.075, 0.095, 0.195), fw(-0.145, 0.082, -0.045), 36),
    K(2.95, fw(0.050, 0.044, 0.112), fw(0, 0.004, 0), 34), K(3.72, fw(0.038, 0.032, 0.085), fw(0, 0.003, 0), 32),
  ], [
    // ---- 3.72-8.02  you at the pond, reading the viewer's question
    K(3.72, Pw(0.62, 1.52, 2.25), Pw(0.12, 1.46, 0), 39), K(5.3, Pw(0.45, 1.55, 1.92), Pw(0.08, 1.5, 0), 37),
    K(6.9, Pw(0.3, 1.57, 1.62), Pw(0.04, 1.52, 0), 35), K(8.02, Pw(0.22, 1.58, 1.44), Pw(0.02, 1.53, 0), 34),
  ], [
    // ---- 8.02-17.55  the studio: the DNA strand, then the female and her eggs, then blood as plain protein
    K(8.02, Ew(0.70, 0.82, 2.80), Ew(0, 0.64, 0), 36), K(9.4, Ew(-0.45, 0.74, 2.45), Ew(0, 0.62, 0), 34),
    K(10.3, Ew(-0.75, 0.70, 2.75), Ew(-0.05, 0.56, 0), 35),
    K(11.3, Ew(0.2, 2.5, 4.0), Ew(0, 0.25, -0.05), 34), K(13.2, Ew(0.0, 2.2, 3.5), Ew(-0.05, 0.25, 0.05), 33),
    K(14.6, Ew(-0.35, 1.9, 3.2), Ew(-0.2, 0.3, 0.2), 33), K(16.4, Ew(-0.6, 1.7, 2.9), Ew(-0.3, 0.3, 0.35), 33),
    K(17.55, Ew(-0.7, 1.62, 2.8), Ew(-0.34, 0.3, 0.4), 33),
  ], [
    // ---- 17.55-21.75  the grid of a hundred, three of them gold
    K(17.55, Ew(0.75, 1.20, 2.55), Ew(0, 0.98, 0), 36), K(19.2, Ew(0.18, 1.02, 2.15), Ew(0, 0.98, 0), 34),
    K(20.6, Ew(-0.14, 0.995, 1.60), Ew(-0.03, 1.00, 0), 31), K(21.75, Ew(-0.18, 0.995, 1.34), Ew(-0.04, 1.00, 0), 29),
  ], [
    // ---- 21.75-33.08  two egg rafts, then raft after raft, then you turn to camera for the twist
    K(21.75, Pw(0.60, 0.115, -2.00), Pw(0.465, -0.072, -2.30), 36), K(23.4, Pw(0.575, 0.100, -2.04), Pw(0.465, -0.072, -2.30), 34),
    K(25.0, Pw(0.555, 0.092, -2.07), Pw(0.465, -0.073, -2.30), 33),
    K(26.6, Pw(0.60, 0.22, -1.90), Pw(0.46, -0.07, -2.33), 40), K(28.4, Pw(0.88, 0.80, -1.30), Pw(0.48, -0.06, -2.45), 48),
    K(29.6, Pw(0.78, 1.62, 1.5), Pw(0.08, 1.5, 0), 38), K(31.4, Pw(0.5, 1.58, 1.2), Pw(0.04, 1.52, 0), 34),
    K(33.08, Pw(0.34, 1.57, 0.98), Pw(0.02, 1.53, 0), 31),
  ], [
    // ---- 33.08-37.00  the elephant mosquito at the orchid: profile first, so the curved proboscis reads
    K(33.08, ow(0.26, 0.34, 0.44), ow(0.03, -0.01, 0.02), 34), K(34.4, ow(0.11, 0.26, 0.36), ow(0.03, -0.01, 0.01), 31),
    K(35.6, ow(-0.10, 0.24, 0.30), ow(0.01, 0.0, 0.0), 29), K(37.0, ow(-0.19, 0.25, 0.27), ow(0.0, 0.005, 0), 29),
  ], [
    // ---- 37.00-40.02  under the water: the predator takes the wrigglers around it
    K(37.0, uw(0.030, 0.016, 0.165), uw(0, 0.002, 0), 34), K(38.1, uw(0.024, 0.013, 0.138), uw(0.002, 0.002, 0), 31),
    K(39.0, uw(0.020, 0.011, 0.118), uw(0.003, 0.001, 0), 29), K(40.02, uw(0.019, 0.013, 0.128), uw(0.002, 0.002, 0), 30),
  ], [
    // ---- 40.02-42.30  the rearing room: along the racks of trays
    K(40.02, Lw(0.52, 1.74, 3.70), Lw(-0.90, 1.12, -0.9), 46), K(41.2, Lw(0.30, 1.62, 2.35), Lw(-1.20, 1.02, -1.6), 41),
    K(42.3, Lw(0.14, 1.52, 1.25), Lw(-1.45, 0.96, -2.1), 37),
  ], [
    // ---- 42.30-49.62  it lands on your finger, then the two buttons, then the white flash home
    K(42.3, fg(0.185, 0.072, 0.062), fg(0, 0.004, 0), 33), K(43.6, fg(0.150, 0.050, 0.046), fg(0, 0.006, 0), 30),
    K(44.9, Pw(0.46, 1.34, 1.08), Pw(0.10, 1.12, 0.45), 34),
    K(45.6, Pw(0.40, 1.22, 1.26), Pw(0.08, 0.90, 0.66), 36), K(47.4, Pw(0.33, 1.10, 1.12), Pw(0.07, 0.89, 0.64), 33),
    K(48.8, Pw(0.28, 1.02, 0.99), Pw(0.06, 0.885, 0.63), 31), K(49.62, Pw(0.25, 0.98, 0.93), Pw(0.055, 0.88, 0.63), 30),
  ]];
  // the loop tail (t >= LP plays frame 1 at t - DUR)
  const LK = [K(-0.6, mq(0.016, 0.024, 0.1), mq(0, 0.004, 0), 30), K(0, mq(0.012, 0.02, 0.085), mq(0, 0.004, 0), 30)];
  function herm(keys, t, idx) {
    const n = keys.length, V3 = (a) => v3(a[0], a[1], a[2]);
    if (t <= keys[0][0]) return V3(keys[0][idx]);
    if (t >= keys[n - 1][0]) return V3(keys[n - 1][idx]);
    let i = 0; while (keys[i + 1][0] < t) i++;
    const seg = (j) => V3(keys[j + 1][idx]).sub(V3(keys[j][idx])).divideScalar(keys[j + 1][0] - keys[j][0]);
    const tan = (j) => { if (j === 0 || j === n - 1) return v3(); const a2 = seg(j - 1), b2 = seg(j); const m = V3(keys[j + 1][idx]).sub(V3(keys[j - 1][idx])).divideScalar(keys[j + 1][0] - keys[j - 1][0]); const lim = 1.6 * Math.min(a2.length(), b2.length()); if (a2.dot(b2) <= 0) return v3(); return m.length() > lim ? m.setLength(lim) : m; };
    const t0 = keys[i][0], t1 = keys[i + 1][0], dt = t1 - t0;
    const p0 = V3(keys[i][idx]), p1 = V3(keys[i + 1][idx]);
    const m0 = tan(i).multiplyScalar(dt), m1 = tan(i + 1).multiplyScalar(dt);
    const u = (t - t0) / dt, u2 = u * u, u3 = u2 * u;
    return p0.multiplyScalar(2 * u3 - 3 * u2 + 1).add(m0.multiplyScalar(u3 - 2 * u2 + u)).add(p1.multiplyScalar(-2 * u3 + 3 * u2)).add(m1.multiplyScalar(u3 - u2));
  }
  function camKeys(list, t) {
    const ev = list.map((k) => [k[0], [k[1].x, k[1].y, k[1].z], [k[2].x, k[2].y, k[2].z], [k[3], k[4] || 0, 0]]);
    const fr = herm(ev, t, 3);
    return { pos: herm(ev, t, 1), look: herm(ev, t, 2), fov: fr.x, roll: fr.y * D2R };
  }
  if (SEGK.length !== SJ.length) throw new Error(`camera segments ${SEGK.length} != joins ${SJ.length}`);
  function segKeys(t) { const i = SJ.filter((j) => t >= j.t).length; return SEGK[Math.min(i, SEGK.length - 1)]; }  const HITS = [1.35, 9.5, 12.4, 13.96, 18.4, 22.5, 25.9, 29.57, 34.2, 38.2, 40.11, 42.37, 45.9, 46.9, 48.6];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const SHAKE = [[38.2, 0.14, 0.004], [1.35, 0.1, 0.0018], [49.4, 0.2, 0.006]];
  const shake = (t) => { const v = v3(); for (const [a, d, amp] of SHAKE) { const k = t > a && t < a + d * 4 ? Math.exp(-(t - a) / d) * amp : 0; v.add(v3(Math.sin(t * 91) * k, Math.sin(t * 77 + 1) * k * 0.8, Math.sin(t * 63 + 2) * k * 0.5)); } return v; };
  function camRaw(t) {
    if (t < J.LP) { const c = camKeys(segKeys(t), t); c.fov *= 1 - 0.05 * punch(t, HITS); c.pos.add(shake(t)); return c; }
    return camKeys(LK, t - DUR);
  }

  // ================================================================ per-set updates
  const proj = (p, cam) => p.clone().project(cam);
  function nearest(C, cam) {
    let best = null, bd = 1e9;
    for (const c of C) { const q = proj(c[1], cam); const d = q.z > 1 ? 1e9 : Math.hypot(q.x, q.y * 0.8); if (d < bd) { bd = d; best = c; } }
    if (!best) best = C[0]; return { focus: [best], fd: cam.position.distanceTo(best[1]) };
  }
  let LBL = [];
  const label = (text, p, a, dy = -90) => { if (a > 0.01) LBL.push([text, p.clone(), a, dy]); };
  function look(k, ht) { return k; }
  void look;

  // ================================================================ lighting per set
  const FOG = { P: new THREE.FogExp2('#8a7a7a', 0.012), U: new THREE.FogExp2('#2a5a4c', 1.1), L: new THREE.FogExp2('#cfd6d2', 0.05) };
  function lights(set, t, ht, cam) {
    rim.intensity = 0; scene.backgroundIntensity = 1; scene.backgroundBlurriness = 0; scene.backgroundRotation.set(0, 0, 0); scene.environmentRotation.set(0, 0, 0);
    if (set === 'P') {
      const under = ht >= J.F && ht < J.G;
      scene.background = under ? new THREE.Color('#2a5a4c') : PH.sky_dusk; scene.backgroundRotation.set(0, 2.2, 0);
      scene.environment = ENV.dusk; scene.environmentRotation.set(0, 2.2, 0);
      scene.environmentIntensity = under ? 0.5 : 0.6; scene.backgroundIntensity = under ? 1 : 0.75;
      scene.fog = under ? FOG.U : FOG.P;
      hemi.color.set('#ffd8c0'); hemi.groundColor.set('#4a3a30'); hemi.intensity = 0.35;
      placeDir(key, Pw(-6, 3.2, -9), Pw(0, 1, 0), 6, 0.5, 40); key.intensity = 2.4; key.color.set('#ffa868');
      placeDir(fill, Pw(3, 3, 6), Pw(0, 1.2, 0)); fill.intensity = 0.55; fill.color.set('#a8b8e8');
      placeDir(rim, Pw(4, 2, -5), Pw(0, 1.3, 0)); rim.intensity = 0.8; rim.color.set('#ffc4a0');
      P.lampL.intensity = 2.2 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.3);
      if (ht >= J.D && ht < 29.6) {
        // the egg-raft macro sits at water level in the dark: a soft sky bounce so the rafts read
        hemi.color.set('#cfe0ff'); hemi.groundColor.set('#3a4450'); hemi.intensity = 1.25;
        scene.environmentIntensity = 1.15;
        placeDir(fill, Pw(1.5, 1.1, -1.5), Pw(0.46, -0.07, -2.3), 1.2, 0.05, 6); fill.intensity = 2.6; fill.color.set('#dbe8ff');
        placeDir(rim, Pw(-0.6, 0.55, -3.3), Pw(0.46, -0.07, -2.3), 1.2, 0.05, 6); rim.intensity = 2.2; rim.color.set('#ffd2a8');
        key.intensity = 1.4;
      }
    } else if (set === 'E') {
      scene.background = new THREE.Color('#060a06'); scene.environment = ENV.arctic; scene.environmentIntensity = 0.45; scene.fog = null;
      hemi.color.set('#e8f4e0'); hemi.groundColor.set('#1a2a12'); hemi.intensity = 0.35;
      placeDir(key, Ew(1.5, 4, 3), Ew(0, 0.3, 0), 3); key.intensity = 3.0; key.color.set('#fff8f0');
      placeDir(rim, Ew(-2, 1.5, -3), Ew(0, 0.4, 0)); rim.intensity = 2.4; rim.color.set('#a0d8ff');
      placeDir(fill, Ew(3, 1.2, -2.5), Ew(0, 0.4, 0)); fill.intensity = 1.6; fill.color.set('#ffc890');
    } else if (set === 'O') {
      scene.background = PH.sky_day; scene.backgroundBlurriness = 0.3; scene.backgroundRotation.set(0, 1.2, 0);
      scene.environment = ENV.day; scene.environmentIntensity = 0.75; scene.fog = new THREE.FogExp2('#d8e4c8', 0.03);
      hemi.color.set('#fff4d8'); hemi.groundColor.set('#3a4a20'); hemi.intensity = 0.4;
      placeDir(key, Ow(-3, 2.2, -4), Ow(0, 1.2, 0), 2.5); key.intensity = 3.6; key.color.set('#ffd8a0');
      placeDir(fill, Ow(2, 1.6, 3), Ow(0, 1.2, 0)); fill.intensity = 0.8; fill.color.set('#e0f0ff');
    } else {
      // L: the rearing room — fluorescent strips overhead, no sky
      scene.background = new THREE.Color('#141a1c'); scene.environment = ENV.day; scene.environmentIntensity = 0.26; scene.fog = FOG.L;
      hemi.color.set('#dfeaf0'); hemi.groundColor.set('#3a4046'); hemi.intensity = 0.3;
      placeDir(key, Lw(1.2, 2.9, 2.2), Lw(-1.2, 1.0, -1.6), 5, 0.3, 14); key.intensity = 0.8; key.color.set('#e8f2f6');
      placeDir(fill, Lw(-2.4, 2.4, 1.4), Lw(0.4, 1.1, -1.2)); fill.intensity = 0.3; fill.color.set('#cfe2ea');
      placeDir(rim, Lw(-2.6, 1.6, -3.4), Lw(0.2, 1.2, 0.4)); rim.intensity = 0.5; rim.color.set('#9fc4d4');
    }
    void cam;
  }

  // ================================================================ per-set updates
  const EX_OPEN = [[0, 'curious'], [1.3, 'surprised'], [2.6, 'amused']];
  const EX_READ = [[3.82, 'curious'], [6.5, 'thinking']];
  const EX_TWIST = [[29.57, 'confident'], [31.2, 'amused']];
  const EX_FING = [[42.37, 'surprised'], [43.9, 'amused'], [45.0, 'confident']];
  function armsP(x) {
    if (x < 3.82) return ARMS.rest;
    if (x < 6.6) return ARMS.present;
    if (x < 8.02) return ARMS.shrug;
    if (x < 31.4) return ARMS.palms;
    if (x < 42.37) return ARMS.finger;
    if (x < 45.05) return ARMS.finger;
    return ARMS.present;
  }

  // ---- P, 0-3.72: the macro. Her needle probes, pulls back, and she leaves for the flower.
  function updMacroArm(t, ht, cam) {
    // your arm has to be on screen for the macro to mean anything (MQ0 rides the forearm bone)
    const settle = ease(ht, 2.6, 3.4);
    const armsM = { L: { fk: [0.5, 0.15, 1.4, 0], grip: 0.25, target: LHAND.clone().lerp(RESTL, settle), pole: v3(SIDE * 0.7, 0.9, -0.2), wrist: -0.15 },
      R: { fk: [2.2, 0.3, 1.2, 0], grip: 0.05, spread: 1, target: RUP.clone().lerp(RESTR, settle), pole: v3(-SIDE * 0.8, 1.2, -0.4) } };
    placeH(t, { hip: HP, yaw: 0, expr: exprAt(EX_OPEN, ht), look: ht < 2.6 ? MP0.clone() : FNC.clone(), arms: armsM, energy: 0.45, still: ht < 1.9 });
    const off = ease(ht, 1.9, 2.55);                                  // she lifts off between 1.9 and 2.55
    MQ0.g.visible = off < 0.001; MQF.g.visible = !MQ0.g.visible;
    MQ0.setWings(t, off > 0 ? 1 : 0.12);
    // 0.0-0.75 probing, 0.75-1.35 the needle folds back up, 1.35-1.9 she gives up
    const fold = ease(ht, 0.75, 1.35);
    MQ0.head.rotation.z = -0.12 + 0.012 * Math.sin(t * 9) * (1 - fold) + 0.46 * fold;
    if (MQF.g.visible) {
      MQF.setWings(t, 1);
      const u = smooth(ramp(ht, 1.9, 2.95));
      const a = MP0.clone().add(v3(0, 0.004, 0)), b = FNC.clone().add(v3(0, 0.012, 0.004));
      const p = a.clone().lerp(b, u);
      p.y += 0.055 * Math.sin(Math.PI * u) + 0.004 * Math.sin(t * 7);
      p.x += 0.012 * Math.sin(t * 5.2) * (1 - u);
      MQF.g.position.copy(p);
      const dir = b.clone().sub(a);
      MQF.g.rotation.set(0.1 * Math.sin(t * 6), Math.atan2(dir.x, dir.z) - Math.PI / 2 + 1.2 * (1 - u), -0.25 + 0.45 * u);
      MQF.head.rotation.z = -0.1 - 0.5 * ease(ht, 2.95, 3.3);          // the needle goes into the nectar instead
    }
    MSPARK.visible = false;
    const f = MQ0.g.visible ? MP0.clone() : MQF.g.position.clone();
    label('NO BITE', MP0.clone().add(v3(0.01, 0.02, 0)), ease(ht, 1.35, 1.6) * (1 - ease(ht, 1.95, 2.15)), -70);
    return { focus: [['her', f, null, 0.85]], fd: cam.position.distanceTo(f) };
  }

  // ---- P, 3.72-8.02: you at the pond with the viewer's question
  function updHostQ(t, ht, cam) {
    MQ0.g.visible = false; MQF.g.visible = false;
    const arms = filterArms(armsP, ht, 3.82, 0.2);
    placeH(t, { hip: HP, yaw: 0.05, expr: exprAt(EX_READ, ht), look: cam.position.clone(), arms, energy: 1 });
    const h = headW();
    return { focus: [['you', h, host.root]], fd: cam.position.distanceTo(h) };
  }

  // ---- P, 21.75-29.57: the egg rafts on the water
  function updRafts(t, ht, cam) {
    MQ0.g.visible = false; MQF.g.visible = false;
    RAFT.forEach((r, i) => {
      const t0 = i < 2 ? (i === 0 ? 22.3 : 23.4) : 25.9 + (i - 2) * 0.22;
      r.g.visible = ht > t0;
      if (!r.g.visible) return;
      const s = Math.max(0.001, pop(ht, t0, 0.26));
      r.g.scale.setScalar(s);
      r.g.position.y = RW.y + 0.0015 * Math.sin(t * 2.2 + i * 1.7);
      if (i === 0) r.setCount(100); else if (i === 1) r.setCount(120);
    });
    label('~100', RAFT[0].g.position.clone().add(v3(0, 0.03, 0)), ease(ht, 22.5, 22.75) * (1 - ease(ht, 25.5, 25.8)), -60);
    label('~120', RAFT[1].g.position.clone().add(v3(0, 0.03, 0)), ease(ht, 23.6, 23.85) * (1 - ease(ht, 25.5, 25.8)), -60);
    const f = RAFT[1].g.visible && ht > 23.6 && ht < 25.5 ? RAFT[1].g.position.clone() : RAFT[0].g.position.clone();
    return { focus: [['the rafts', f, null, 0.9]], fd: cam.position.distanceTo(f) };
  }

  // ---- P, 29.57-33.08: you turn to camera for the twist
  function updTwist(t, ht, cam) {
    MQ0.g.visible = false; MQF.g.visible = false;
    if (ht >= 29.6) RAFT.forEach((r) => { r.g.visible = false; });
    const arms = filterArms(armsP, ht, 28.6, 0.2);
    placeH(t, { hip: HP, yaw: 0.05, expr: exprAt(EX_TWIST, ht), look: cam.position.clone(), arms, energy: 1.1 });
    const h = headW();
    if (ht < 29.5) {
      // the camera rises off the water and swings round to you: focus rides the middle of that move
      const u = smooth(ramp(ht, 28.6, 29.5));
      const fwd = v3(0, 0, -1).applyQuaternion(cam.quaternion);
      const d = lerp(cam.position.distanceTo(RW), cam.position.distanceTo(h), u);
      return { focus: [['the pond', cam.position.clone().add(fwd.multiplyScalar(d)), null, 0.9]], fd: d };
    }
    return { focus: [['you', h, host.root]], fd: cam.position.distanceTo(h) };
  }

  // ---- P, 37.00-40.02: under the water, the predator takes the wrigglers
  function updUnder(t, ht, cam) {
    MQ0.g.visible = false; MQF.g.visible = false;
    P.under.visible = true; P.water.material.side = THREE.FrontSide;
    P.FISH.g.visible = false;
    const eaten = (i) => 38.2 + (i - 1) * 0.42;
    P.LARV.forEach((l, i) => { l.wiggle(t, 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 0.7 + i))); l.g.visible = i === 0 ? false : ht < eaten(i) || i > 4; });
    PLV.wiggle(t, 0.8);
    PLV.strike(t, 38.2, 0.34);
    const m = PLV.mouthW();
    label('EATS LARVAE', m.clone().add(v3(0, 0.004, 0)), ease(ht, 38.6, 38.85) * (1 - ease(ht, 39.7, 39.95)), 150);
    return { focus: [['the predator', m, PLV.g, 0.9]], fd: cam.position.distanceTo(m) };
  }

  // ---- P, 42.30-49.62: she lands on your finger, then the two buttons
  function updFinger(t, ht, cam) {
    MQ0.g.visible = false; MQF.g.visible = false;
    RAFT.forEach((r) => { r.g.visible = false; });
    const land = ease(ht, 42.3, 43.1);
    BIG.g.visible = ht < 45.4;
    if (BIG.g.visible) {
      const a = FING.clone().add(v3(0.05, 0.09, 0.06)), b = FING.clone();
      const p = a.clone().lerp(b, land);
      p.y += 0.004 * Math.sin(t * 6) * (1 - land);
      BIG.g.position.copy(p);
      BIG.g.rotation.set(0, 2.1 + 0.5 * (1 - land) + 0.06 * Math.sin(t * 1.7), 0.06 * Math.sin(t * 2.3));
      BIG.setFly(t, 1 - land);
      label('NEVER BITES', FING.clone().add(v3(0, 0.022, 0)), ease(ht, 43.9, 44.15) * (1 - ease(ht, 44.9, 45.1)), -70);
    }
    const press = ht > 48.6 ? ease(ht, 48.6, 48.95) * (1 - 0.5 * ease(ht, 49.25, 49.55)) : 0;
    VB.press('rewire', press);
    VB.press('erase', 0);
    const BT = v3(P.STUMP.x, 0.9, P.STUMP.z);
    // your acting: hold still for her, then your thumb comes over the green cap
    const base = filterArms(armsP, ht, ht < 45.05 ? 42.37 : 45.05, 0.2);
    let arms = base;
    if (ht < 45.0) {
      arms = { L: base.L, R: { fk: [0.6, 0.2, 1.2, 0], grip: 0.8, point: 1, target: FING.clone().add(v3(-0.03, -0.012, -0.055)), pole: v3(-SIDE * 0.7, 1.05, -0.45), wrist: -0.45 } };
    } else if (ht > 47.6) {
      const top = BT.clone().add(v3(-0.1, 0.09, -0.04));
      const hov = ht < 48.6 ? 0.1 - 0.035 * Math.sin((ht - 47.6) * 4.4) : lerp(0.08, 0.012, ease(ht, 48.6, 48.95));
      const tgt = RESTR.clone().lerp(BT.clone().add(v3(-0.1, hov, -0.04)), ease(ht, 47.6, 48.1));
      void top;
      arms = { L: base.L, R: { fk: [0.6, 0.2, 1.2, 0], grip: 0.75, point: 1, target: tgt, pole: v3(-SIDE * 0.7, 1.0, -0.5), wrist: -0.6 } };
    }
    const lookAt = ht < 45.0 ? FING.clone() : ht < 47.4 ? cam.position.clone() : BT.clone();
    placeH(t, { hip: HP, yaw: 0.22, expr: exprAt(EX_FING, ht), look: lookAt, arms, energy: ht < 45.0 ? 0.35 : 1, still: ht < 44.4 });
    if (ht < 43.9) return { focus: [['her', FING.clone(), null, 0.9]], fd: cam.position.distanceTo(FING) };
    if (ht < 45.25) {
      // the camera flies from the fingertip back to the stump: focus rides the middle of that move
      const u = smooth(ramp(ht, 43.9, 45.25));
      const fwd = v3(0, 0, -1).applyQuaternion(cam.quaternion);
      const d = lerp(cam.position.distanceTo(FING), cam.position.distanceTo(BT), u);
      return { focus: [['the stump', cam.position.clone().add(fwd.multiplyScalar(d)), null, 0.9]], fd: d };
    }
    return { focus: [['the buttons', BT.clone(), VB.g, 0.95]], fd: cam.position.distanceTo(BT) };
  }

  // ---- P dispatch + the things that run across the whole pond
  function updPond(t, ht, cam) {
    const under = ht >= J.F && ht < J.G;
    P.under.visible = under;
    P.water.material.side = THREE.FrontSide;
    P.grass.userData.uTime && (P.grass.userData.uTime.value = t);
    P.water.material.normalMap.offset.set(t * 0.01, t * 0.006);
    P.SW.visible = false; P.MIDGE.visible = false;
    for (const d of P.DRAG) d.g.visible = false;
    for (const m of P.MOTH) m.g.visible = false;
    for (const [s] of SPK) s.visible = false;
    if (!under) { P.FISH.g.visible = false; P.LARV.forEach((l, i) => { l.g.visible = false; void i; }); }
    PLV.g.visible = under;
    RAFT.forEach((r) => { if (!(ht >= J.D && ht < 29.6)) r.g.visible = false; });
    BIG.g.visible = false;
    VB.g.visible = ht >= J.H || ht < 0;
    FLW.g.visible = true;
    if (ht < J.A) return updMacroArm(t, ht, cam);
    if (ht < J.B) return updHostQ(t, ht, cam);
    if (ht < 28.6) return updRafts(t, ht, cam);
    if (ht < J.E2) return updTwist(t, ht, cam);
    if (under) return updUnder(t, ht, cam);
    return updFinger(t, ht, cam);
  }

  // ---- E, 8.02-21.75: the DNA strand, the female and her eggs, blood as plain protein, the grid of a hundred
  function updLeaf(t, ht, cam) {
    SETS.E.updateMatrixWorld(true);
    const phase = ht < 10.72 ? 0 : ht < 17.55 ? 1 : 2;
    HX.g.visible = phase === 0;
    E.F.g.visible = phase === 1; E.Mm.g.visible = phase === 1;
    GRID.g.visible = phase === 2;
    PBLK.visible = phase === 1 && ht >= 13.96 && ht < 16.9;
    if (phase === 0) {
      HX.g.rotation.y = (ht - 8.02) * 0.9;
      const lit = ht > 9.5;
      for (let i = 0; i < 26; i++) HX.light(i, lit && (i === 11 || i === 12));
      const p = HX.g.getWorldPosition(v3());
      label('ALREADY IN THE DNA', p.clone().add(v3(0, 0.3, 0)), ease(ht, 10.0, 10.25) * (1 - ease(ht, 10.55, 10.7)), -70);
      return { focus: [['the strand', p, HX.g, 0.9]], fd: cam.position.distanceTo(p) };
    }
    if (phase === 1) {
      E.F.setWings(t, 0); E.Mm.setWings(t, 0);
      E.F.head.rotation.z = -0.3 + 0.03 * Math.sin(t * 2);
      E.Mm.head.rotation.z = -0.2 + 0.03 * Math.sin(t * 2.3 + 1);
      E.F.setFed(ease(ht, 11.2, 12.2) * (1 - ease(ht, 13.3, 13.9)));
      E.drop.visible = ht > 11.0 && ht < 13.9;
      if (E.drop.visible) { E.drop.position.copy(E.F.tipW()).sub(O.E); E.drop.scale.setScalar(Math.max(0.001, pop(ht, 11.0, 0.3)) * (1 - 0.7 * ease(ht, 12.4, 13.0))); }
      E.EGGS.forEach((e, i) => { const t0 = 12.5 + i * 0.03; e.visible = ht > t0 && ht < 17.4; if (e.visible) e.scale.setScalar(Math.max(0.001, pop(ht, t0, 0.2))); });
      if (PBLK.visible) { PBLK.rotation.set(0.3, (ht - 13.96) * 1.1, 0); PBLK.scale.setScalar(Math.max(0.001, pop(ht, 13.96, 0.3))); }
      label('♀ ONLY', E.F.headW().add(v3(-0.1, 0.3, 0)), ease(ht, 10.9, 11.15) * (1 - ease(ht, 13.4, 13.6)));
      label('PROTEIN FOR EGGS', Ew(-0.42, 0.1, 1.3), ease(ht, 12.7, 12.95) * (1 - ease(ht, 13.7, 13.9)), -70);
      label('JUST PROTEIN', PBLK.getWorldPosition(v3()).add(v3(0, 0.12, 0)), ease(ht, 14.3, 14.55) * (1 - ease(ht, 16.6, 16.85)), -70);
      const pf = E.F.headW();
      const fb = PBLK.visible && ht > 14.2 && ht < 16.6 ? PBLK.getWorldPosition(v3()) : pf;
      return { focus: [['the female', pf, E.F.g], ['the protein', fb, PBLK]], fd: cam.position.distanceTo(fb) };
    }
    const gold = ht < 18.4 ? 0 : 3;
    GRID.setGoldAt(gold ? [44, 45, 54] : []);
    const p = GRID.g.getWorldPosition(v3()).add(v3(-0.03, 0.03, 0));
    label('~3 IN 100', p.clone().add(v3(0, 0.6, 0)), ease(ht, 19.6, 19.85) * (1 - ease(ht, 21.4, 21.6)), -70);
    return { focus: [['the hundred', p, GRID.g, 0.95]], fd: cam.position.distanceTo(p) };
  }

  // ---- O, 33.08-37.00: the elephant mosquito at the orchid
  function updOrchid(t, ht, cam) {
    SETS.O.updateMatrixWorld(true);
    const base = FLC.clone().add(v3(0.0, -0.028, 0.065));
    const inn = ease(ht, 33.08, 34.4);
    const p = base.clone().add(v3(0.1 * (1 - inn), 0.12 * (1 - inn), 0.1 * (1 - inn)))
      .add(v3(0.006 * Math.sin(t * 3), 0.004 * Math.sin(t * 4.3), 0.003 * Math.sin(t * 2.1)));
    TOX.g.position.copy(p).sub(O.O);
    TOX.g.rotation.set(0, Math.PI / 2 + 0.1, -0.22 + 0.06 * Math.sin(t * 2));
    TOX.setFly(t, 1 - 0.85 * inn);
    OR.POL.visible = ht > 35.3;
    if (OR.POL.visible) { TOX.g.updateMatrixWorld(true); const e = TOX.headW().add(v3(0.004, 0.006, 0.006)); OR.POL.position.copy(e).sub(O.O); OR.POL.rotation.set(0.4, 0, -0.9); OR.POL.scale.setScalar(Math.max(0.001, pop(ht, 35.3, 0.25))); }
    label('NECTAR ONLY', TOX.headW().add(v3(0, 0.07, 0)), ease(ht, 36.2, 36.45), -70);
    const f = TOX.headW();
    return { focus: [['the elephant mosquito', f, TOX.g, 0.85]], fd: cam.position.distanceTo(f) };
  }

  // ---- L, 40.02-42.30: the rearing room
  function updRoom(t, ht, cam) {
    SETS.L.updateMatrixWorld(true);
    RM.light.intensity = 2.4 * (1 - 0.025 * Math.sin(t * 31));
    RM.light2.intensity = 1.8 * (1 - 0.02 * Math.sin(t * 27 + 1));
    const f = Lw(-1.30, 1.10, -1.55);
    return { focus: [['the trays', f, null, 0.95]], fd: cam.position.distanceTo(f) };
  }

  function update(t, camera) {
    const ht = t >= J.LP ? t - DUR : t;
    const set = setOf(ht);
    for (const k of SETK) SETS[k].visible = k === set;
    host.root.visible = false; LBL = [];
    camera.updateMatrixWorld(true);
    lights(set, t, ht, camera);
    let r;
    if (set === 'P') r = updPond(t, ht, camera);
    else if (set === 'E') r = updLeaf(t, ht, camera);
    else if (set === 'O') r = updOrchid(t, ht, camera);
    else r = updRoom(t, ht, camera);
    if (set !== 'P') { MQ0.g.visible = false; MSPARK.visible = false; }
    const actors = [];
    if (host.root.visible) actors.push(['you', host.root, { air: false }]);
    if (typeof window !== 'undefined') window.__cam = camera;
    return { subjects: [], focus: r.focus, focusDist: r.fd, actors };
  }

  // ================================================================ the 2D overlay
  const FONT = (px) => `900 ${px}px Inter, "Noto Color Emoji"`;
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const STY = { fact: ['#14213d', '#ffd23a'], bad: ['#ff3b4e', '#ffffff'], ok: ['#1fbf6a', '#ffffff'], dark: ['rgba(10,12,16,0.78)', '#ffffff'] };
  function pillTag(g, W2, x, y, text, style, s, { px = 60, sub = null } = {}) {
    if (s <= 0.002) return;
    const [bg, fg] = STY[style];
    g.save(); g.translate(x, y); g.scale(s, s);
    g.font = FONT(px); const tw = g.measureText(text).width;
    let sw = 0; if (sub) { g.font = FONT(Math.round(px * 0.42)); sw = g.measureText(sub).width; g.font = FONT(px); }
    const k = Math.min(1, (W2 - 140) / Math.max(tw, sw)); g.scale(k, k);
    const h = px * 1.55 + (sub ? px * 0.62 : 0), w = Math.max(tw, sw) + px * 1.1;
    g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 22; g.shadowOffsetY = 9;
    rr(g, -w / 2, -h / 2, w, h, Math.min(h / 2, 44)); g.fillStyle = bg; g.fill();
    g.shadowColor = 'transparent'; g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.stroke();
    g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = fg;
    g.fillText(text, 0, -(sub ? px * 0.31 : 0) + px * 0.04);
    if (sub) { g.font = FONT(Math.round(px * 0.42)); g.globalAlpha = 0.9; g.fillText(sub, 0, px * 0.52); }
    g.restore();
  }  const TAGS = [
    [1.45, 3.4, 'IT REFUSED TO BITE', 'fact', { px: 60, y: 0.70 }],
    [4.35, 7.6, 'A VIEWER ASKED', 'dark', { px: 50, y: 0.705, sub: 'COULD WE REWIRE THEM TO FEED ON SOMETHING ELSE?' }],
    [9.6, 10.6, 'ALREADY IN THE DNA', 'ok', { px: 58, y: 0.70 }],
    [11.5, 13.5, 'ONLY FEMALES BITE', 'fact', { px: 58, y: 0.70, sub: 'SHE NEEDS PROTEIN FOR HER EGGS' }],
    [14.25, 17.2, 'BLOOD IS JUST PROTEIN', 'fact', { px: 54, y: 0.70, sub: 'SOME FEMALES ALREADY SKIP IT' }],
    [19.0, 21.5, '~3 IN 100', 'ok', { px: 70, y: 0.70, sub: 'KENYAN STUDY · AEDES AEGYPTI' }],
    [22.6, 25.4, '~100 EGGS WITH NO BLOOD', 'ok', { px: 46, y: 0.705, sub: 'AGAINST ~120 AFTER A BLOOD MEAL' }],
    [26.2, 29.2, 'BLOOD = SHE CAN DO IT AGAIN', 'fact', { px: 48, y: 0.70, sub: 'CLUTCH AFTER CLUTCH' }],
    [34.1, 36.9, 'TOXORHYNCHITES', 'ok', { px: 56, y: 0.70, sub: 'THE ELEPHANT MOSQUITO · NECTAR AND SAP' }],
    [38.3, 39.9, 'HUNDREDS EACH', 'bad', { px: 64, y: 0.70, sub: 'ITS LARVAE EAT OTHER MOSQUITO LARVAE' }],
    [41.0, 42.2, 'HARRIS COUNTY, TEXAS', 'fact', { px: 52, y: 0.70, sub: 'REARED AND RELEASED FOR REAL' }],
    [43.3, 44.9, 'A BIGGER MOSQUITO', 'ok', { px: 58, y: 0.70 }],
    [45.9, 49.5, '👍 = REWIRE', 'ok', { px: 64, y: 0.585 }],
    [46.9, 49.5, '💬 ERASE = DELETE', 'bad', { px: 60, y: 0.69 }],
  ];
  function overlay(g, t, W2, H2) {
    const ht = t >= J.LP ? t - DUR : t;
    const Y = H2 * 0.70;
    const cam = typeof window !== 'undefined' ? window.__cam : null;
    if (cam) for (const [text, p, a, dy] of LBL) {
      const q = p.clone().project(cam); if (q.z > 1) continue;
      const x = (q.x * 0.5 + 0.5) * W2, y = (-q.y * 0.5 + 0.5) * H2;
      g.save(); g.globalAlpha = a; g.font = FONT(44); const tw = g.measureText(text).width;
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + dy + 34); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill();
      rr(g, x - tw / 2 - 22, y + dy - 30, tw + 44, 64, 32); g.fillStyle = 'rgba(12,14,20,0.82)'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + dy + 3); g.restore();
    }
    for (const [t0, t1, text, sty, o] of TAGS) {
      if (ht < t0 || ht > t1 + 0.2) continue;
      pillTag(g, W2, W2 / 2, o && o.y ? H2 * o.y : Y, text, sty, pop(ht, t0) * (1 - ease(ht, t1, t1 + 0.2)), o || {});
    }
  }

  scene.updateMatrixWorld(true);
  return {
    scene, camRaw, update, overlay,
    exposure: (t) => { const ht = t >= J.LP ? t - DUR : t; const s = setOf(ht); const e = { P: 0.95, E: 1.15, O: 1.05, L: 0.72 }[s]; return s === 'P' && ((ht >= J.D && ht < 29.57) || (ht >= J.F && ht < J.G)) ? e * 1.9 : e; },
    bloom: () => [1.2, 0.3, 0.5],
    post: (t) => {
      const ht = t >= J.LP ? t - DUR : t; const s = setOf(ht);
      const macro = s === 'P' && ht < J.A;
      const close = s === 'P' && (ht >= J.D && ht < 29.57 || ht >= J.F && ht < J.G || ht >= J.H && ht < 45.4);
      return { thermal: 0, warp: 0, glare: 0, sat: 1.08, aperture: macro ? 0.0009 : close ? 0.0011 : s === 'E' || s === 'O' ? 0.0025 : s === 'L' ? 0.0007 : 0.0013 };
    },
    vignette: 0.2,
    title: null,
    cta: null,
    hilite: new Set(['MOSQUITO', 'LANDED', 'REFUSED', 'BITE', 'REWIRE', 'DNA', 'FEMALES', 'PROTEIN', 'EGGS', 'BLOOD', 'SKIP', 'THREE', 'HUNDRED', 'KENYAN', 'TWIST', 'NATURE', 'NEVER', 'BITES', 'ELEPHANT', 'NECTAR', 'SAP', 'BABIES', 'HUNDREDS', 'BREED', 'RELEASE', 'CURE', 'BIGGER', 'LIKE', 'ERASE', 'DELETE']),
  };
}
