// "What If Every Mosquito Disappeared?" — episode 18 (vertical Short, 53.7 s, the user's own voice, loops).
// The CGI look: Poly Haven photo materials + real HDR skies (lib/ph.js), AgX, AO, depth of field, bloom, grain.
// Places, joined only inside whip smears, white flashes or dark dips (no hard cuts):
//   P  the pond at dusk (you, a lantern, a stump, a jetty, reeds, lilies; the swarm; later dragonflies, moths, midges)
//      + under its water (larvae and a fish)
//   R  your bedroom at 3 a.m.          M  the macro close-up (a female on skin, amber light)
//   X  the skin cross-section (malaria parasites into a blood vessel)
//   V  a village house at dawn (a child asleep under a net, from behind)
//   E  the leaf studio (female vs male)   O  the blunt-leaf orchid   A  the Arctic tundra   L  a sunny street (the release)
// Everything is a pure function of t (house rule §11: nothing flickers).
//
// time map (events.json, 53.68 s, loops)
//   0.00 P  frame 1: macro, a mosquito on your forearm; your hand comes down; POP (1.86); pull back: the swarm pops
//   2.95 P  "Sounds perfect": you grin; the grin freezes on "misses them"; WHO MISSES THEM? .............. whip 6.10
//   6.10 R  3 a.m.: you slap your own cheek ("bites"), listen, smile, eyes shut; the clock: 3:00 ...... whip 10.12
//  10.12 M  a female on skin, amber light: #1 DEADLIEST ANIMAL ....................................... white 13.08
//  13.08 X  the cut: parasites from the proboscis into the blood; the counter to 600,000 ................. dark 16.47
//  16.47 V  dawn: the net over a sleeping child (from behind) ............................................. dark 18.62
//  18.62 P  "So, gone forever? Easy choice, right? Not so fast." (shrug, palms, the finger) ............. dark 22.84
//  22.84 E  female vs male; her blood fills her abdomen; eggs ............................................. whip 26.09
//  26.09 O  a male at the orchid: nectar; the pollinium on his eye; MOSQUITO POLLINATOR ................... whip 30.04
//  30.04 P  dive under the pond: larvae, a fish gulps one ................................................. whip 32.38
//  32.38 A  the Arctic: a swarm cloud, birds swooping through: FOOD ....................................... whip 35.64
//  35.64 P  a dragonfly hovers at the lens: SCIENTISTS THINK ........................................... whip 38.55
//  38.55 P  moths at the lantern ("other insects would fill the gap")
//  39.80 P  you turn to camera: "here's the twist" ........................................................ white 43.62
//  43.62 L  a sunny street: the release box opens: FLORIDA, 2021 / ONLY ONE SPECIES ...................... whip 47.83
//  47.83 P  the red button on the stump: PRESS IT / NO = DON'T; you press; POP ......................... white 53.45 = frame 1
import * as THREE from 'three';
import { v3, lerp, smooth, smoother, ramp, mulberry, clamp, mesh } from './core.js';
import { makeHuman, exprAt, PRESETS } from './human.js';
import { idle, saccade, armsJitter, filterArms } from './alive.js';
import { PH } from './ph.js';
import { buildPond, buildBedroom, buildMacro, buildSkinCut, buildVillage, buildLeafStudio, buildOrchid, buildTundra, buildStreet, makeMosquito } from './mq/sets.js';
import { makeSpark, popSpark } from './mq/props.js';

// ---------------------------------------------------------------- timeline
const J = { R: 6.10, M: 10.12, X: 13.08, V: 16.47, P2: 18.62, E: 22.84, O: 26.09, U: 30.04, A: 32.38, P3: 35.64, MO: 38.55, L: 43.62, P4: 47.83, LP: 53.45 };
const SJ = [
  { t: J.R, kind: 'whip', dir: 0 }, { t: J.M, kind: 'whip', dir: Math.PI / 2 }, { t: J.X, kind: 'white', pre: 0.15, post: 0.28 },
  { t: J.V, kind: 'dark', pre: 0.2, post: 0.4 }, { t: J.P2, kind: 'dark', pre: 0.25, post: 0.3 }, { t: J.E, kind: 'dark', pre: 0.2, post: 0.3 },
  { t: J.O, kind: 'whip', dir: 0 }, { t: J.U, kind: 'whip', dir: Math.PI / 2 }, { t: J.A, kind: 'whip', dir: 0 }, { t: J.P3, kind: 'whip', dir: Math.PI }, { t: J.MO, kind: 'whip', dir: Math.PI },
  { t: J.L, kind: 'white', pre: 0.2, post: 0.3 }, { t: J.P4, kind: 'whip', dir: 0 }, { t: J.LP, kind: 'white', pre: 0.4, post: 0.22 },
];
export const JOINS = [];
export const BEATS = [
  [0, 'frame 1: macro, a mosquito on your arm'], [0.9, 'push in'], [1.7, 'your hand comes down'], [1.86, 'POP'], [2.1, 'pull back: the swarm pops'], [2.95, 'you grin'], [4.15, 'the grin freezes'], [5.25, 'WHO MISSES THEM? tag'],
  [6.1, 'whip: 3 a.m., the bedroom'], [6.74, 'slap'], [7.4, 'you listen'], [8.3, 'smile, eyes shut'], [8.9, 'the clock 3:00'],
  [10.12, 'whip: the macro mosquito'], [11.32, 'push: #1 DEADLIEST'], [12.3, 'orbit to the front'],
  [13.08, 'white: the skin cut'], [13.5, 'parasites leave the proboscis'], [14.46, 'the counter starts'], [15.3, 'the parasites ride the blood'], [16.06, '600,000'],
  [16.47, 'dark: the village at dawn'], [17.2, 'push toward the net'],
  [18.62, 'dark: the pond, you'], [18.8, 'shrug'], [20.1, 'open palms'], [21.64, 'the finger'],
  [22.84, 'dark: the leaf studio'], [23.38, '♀ BITES'], [23.9, '♂ NEVER BITES'], [24.75, 'her blood fills'], [25.6, 'eggs'],
  [26.09, 'whip: the orchid'], [26.87, 'nectar'], [28.69, 'the pollinium + MOSQUITO POLLINATOR'], [29.4, 'he flies off'],
  [30.04, 'whip: over the pond'], [30.4, 'dive under'], [30.6, 'the fish'], [31.14, 'GULP + FOOD'],
  [32.38, 'whip: the Arctic swarm'], [33.2, 'birds cross'], [34.05, 'a bird swoops close: FOOD'],
  [35.64, 'whip: the pond, new insects'], [36.64, 'SCIENTISTS THINK'], [37.5, 'dragonfly close'], [38.6, 'moths at the lantern'],
  [39.8, 'you turn to camera'], [41.5, 'push in'], [42.6, 'closer'],
  [43.62, 'white: the sunny street'], [44.0, 'FLORIDA, 2021'], [44.76, 'the lid opens'], [45.6, 'ONLY ONE SPECIES'], [46.4, 'they fly off'],
  [47.83, 'whip: the button'], [48.69, 'you present it'], [49.54, 'PRESS IT tag'], [50.86, 'NO = DON\'T tag'], [51.6, 'thumb hovers'], [52.75, 'press: POP'], [53.45, 'white: frame 1'],
];
const SETK = ['P', 'R', 'M', 'X', 'V', 'E', 'O', 'A', 'L'];
const O = { P: v3(0, 0, 0), R: v3(5000, 0, 0), M: v3(-5000, 0, 0), X: v3(0, 0, 5000), V: v3(0, 0, -5000), E: v3(5000, 0, 5000), O: v3(-5000, 0, 5000), A: v3(5000, 0, -5000), L: v3(-5000, 0, -5000) };
const setOf = (h) => (h < J.R ? 'P' : h < J.M ? 'R' : h < J.X ? 'M' : h < J.V ? 'X' : h < J.P2 ? 'V' : h < J.E ? 'P' : h < J.O ? 'E' : h < J.U ? 'O' : h < J.A ? 'P' : h < J.P3 ? 'A' : h < J.L ? 'P' : h < J.P4 ? 'L' : 'P');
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
  P.water.material.envMap = ENV.dusk; P.water.material.envMapIntensity = 0.28; P.water.material.roughness = 0.1; P.water.material.needsUpdate = true;   // its own dim reflection (scene env made it a white sheet)
  const R = buildBedroom(mk('R'));
  const M = buildMacro(mk('M'));
  const X = buildSkinCut(mk('X'));
  const V = buildVillage(mk('V'));
  const E = buildLeafStudio(mk('E'));
  const OR = buildOrchid(mk('O'));
  const A = buildTundra(mk('A'));
  const L = buildStreet(mk('L'));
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

  // ================================================================ camera keys [t, pos, look, fov, roll(deg)] (world)
  const K = (t, p, l, fov = 40, roll = 0) => [t, p, l, fov, roll];
  const Pw = (x, y, z) => W('P', x, y, z), Rw = (x, y, z) => W('R', x, y, z), Mw = (x, y, z) => W('M', x, y, z), Xw = (x, y, z) => W('X', x, y, z), Vw = (x, y, z) => W('V', x, y, z), Ew = (x, y, z) => W('E', x, y, z), Ow = (x, y, z) => W('O', x, y, z), Aw = (x, y, z) => W('A', x, y, z), Lw = (x, y, z) => W('L', x, y, z);
  const mq = (x, y, z) => MP0.clone().add(v3(x, y, z));
  const HEADP = v3(0, 1.62, 0.04);
  // the orchid flower: where the male hovers
  OR.fl.c.updateMatrixWorld(true); SETS.O.updateMatrixWorld(true);
  const FLC = OR.fl.c.localToWorld(v3(0.02, 0.03, 0));
  const UW = P.WU.clone(); const LV = P.LARV[0].g.position.clone();
  const SEGK = [[
    // ---- frame 1: macro on the mosquito, your hand comes in; pull back to the pond as the swarm pops; you grin
    K(0.0, mq(0.012, 0.02, 0.085), mq(0, 0.004, 0), 30), K(1.35, mq(0.008, 0.017, 0.066), mq(0, 0.005, 0), 30),
    K(1.9, mq(0.06, 0.2, 0.5), mq(-0.02, 0.06, 0), 36), K(2.3, mq(0.15, 0.4, 1.0), mq(-0.05, 0.25, -0.1), 38), K(2.75, Pw(0.55, 1.5, 2.35), Pw(0.25, 1.35, -1.6), 38), K(3.6, Pw(0.42, 1.55, 1.85), Pw(0.12, 1.42, -0.6), 36),
    K(6.1, Pw(0.25, 1.6, 1.3), Pw(0.02, 1.52, 0), 34),
  ], [
    // ---- R: 3 a.m.
    K(6.1, Rw(-0.6, 1.3, 0.55), Rw(0, 1.25, -1.6), 42), K(7.5, Rw(-0.3, 1.32, -0.25), Rw(0.02, 1.3, -1.62), 40),
    K(8.4, Rw(0.1, 1.22, -0.4), Rw(0.12, 1.15, -1.6), 38), K(9.2, Rw(0.6, 0.98, -0.6), Rw(1.0, 0.68, -1.5), 36), K(10.12, Rw(0.85, 0.82, -0.95), Rw(1.14, 0.64, -1.52), 32),
  ], [
    // ---- M: the macro mosquito
    K(10.12, Mw(0.2, 0.48, 2.3), Mw(0.1, 0.3, 0), 30), K(11.2, Mw(0.35, 0.42, 1.85), Mw(0.15, 0.3, 0), 30), K(12.1, Mw(1.05, 0.3, 1.55), Mw(0.25, 0.3, 0), 30), K(13.08, Mw(1.5, 0.22, 0.75), Mw(0.35, 0.22, 0), 30),
  ], [
    // ---- X: the cut
    K(13.08, Xw(0.15, 0.35, 2.4), Xw(0.0, -0.5, 0), 40), K(14.2, Xw(0.1, -0.55, 4.2), Xw(0.0, -0.9, 0), 42), K(16.47, Xw(0.7, -0.85, 3.4), Xw(0.4, -1.25, 0), 40),
  ], [
    // ---- V: the village at dawn
    K(16.47, Vw(0.9, 0.85, 1.4), Vw(0.7, 0.55, -1.25), 40), K(18.62, Vw(0.75, 0.72, 0.4), Vw(0.75, 0.55, -1.25), 38),
  ], [
    // ---- P: "Not so fast"
    K(18.62, Pw(-0.95, 1.45, 2.0), Pw(0.0, 1.45, 0), 36), K(20.6, Pw(-0.72, 1.5, 1.6), Pw(0.0, 1.48, 0), 35), K(22.84, Pw(-0.45, 1.58, 1.1), Pw(0.0, 1.55, 0), 33),
  ], [
    // ---- E: female vs male
    K(22.84, Ew(0.2, 2.9, 4.4), Ew(0, 0.25, -0.1), 34), K(24.4, Ew(0.1, 2.6, 3.9), Ew(-0.05, 0.25, 0), 34), K(25.3, Ew(-0.25, 1.7, 3.2), Ew(-0.35, 0.25, 0.75), 34), K(26.09, Ew(-0.3, 1.35, 2.75), Ew(-0.4, 0.18, 0.95), 33),
  ], [
    // ---- O: the orchid
    K(26.09, FLC.clone().add(v3(0.62, 0.1, 0.32)), FLC.clone().add(v3(0, -0.03, 0.045)), 30), K(28.0, FLC.clone().add(v3(0.48, 0.05, 0.16)), FLC.clone().add(v3(0, -0.03, 0.045)), 28), K(29.3, FLC.clone().add(v3(0.42, 0.04, 0.1)), FLC.clone().add(v3(0, -0.02, 0.05)), 28), K(30.04, FLC.clone().add(v3(0.2, 0.16, 0.5)), FLC.clone().add(v3(0.1, 0.15, 0.25)), 30),
  ], [
    // ---- U: dive under the pond
    K(30.04, Pw(UW.x + 0.45, 0.62, UW.z + 0.75), Pw(UW.x, UW.y, UW.z), 40), K(30.32, Pw(LV.x + 0.2, 0.06, LV.z + 0.42), Pw(LV.x + 0.03, LV.y - 0.05, LV.z), 40),
    K(30.55, Pw(LV.x + 0.1, LV.y - 0.13, LV.z + 0.36), Pw(LV.x + 0.03, LV.y - 0.045, LV.z), 40), K(32.38, Pw(LV.x - 0.04, LV.y - 0.14, LV.z + 0.3), Pw(LV.x - 0.03, LV.y - 0.05, LV.z), 40),
  ], [
    // ---- A: the Arctic
    K(32.38, Aw(0.6, 0.55, 6.5), Aw(-0.6, 1.5, -6), 42), K(34.0, Aw(0.9, 0.65, 5.2), Aw(-0.8, 1.6, -6), 40), K(35.64, Aw(1.3, 0.7, 4.3), Aw(-0.9, 1.7, -6), 38),
  ], [
    // ---- P: new insects; you turn: the twist
    K(35.64, Pw(1.9, 1.4, 0.9), Pw(1.0, 0.9, -3.5), 40), K(36.6, Pw(1.75, 1.1, -1.2), Pw(1.3, 0.82, -2.85), 36), K(37.5, Pw(1.47, 0.86, -2.33), Pw(1.25, 0.72, -2.85), 32), K(38.55, Pw(1.4, 0.87, -2.25), Pw(1.25, 0.72, -2.85), 31),
  ], [
    // ---- P: moths at the lantern, then you turn: the twist
    K(38.55, Pw(-0.72, 1.17, 0.88), Pw(-1.05, 1.06, 0.37), 36), K(39.35, Pw(-0.5, 1.25, 1.2), Pw(-0.85, 1.1, 0.33), 37), K(40.0, Pw(0.3, 1.6, 1.45), Pw(0.0, 1.54, 0), 36), K(41.5, Pw(0.22, 1.62, 1.15), Pw(0.0, 1.57, 0), 34), K(43.62, Pw(0.12, 1.64, 0.78), Pw(0.0, 1.6, 0), 32),
  ], [
    // ---- L: the release
    K(43.62, Lw(1.6, 1.25, 3.3), Lw(0.4, 1.0, 1.15), 40), K(44.7, Lw(0.95, 1.15, 2.05), Lw(0.4, 1.0, 1.15), 38), K(46.0, Lw(1.15, 0.95, 2.6), Lw(0.25, 1.6, 0.4), 42), K(47.83, Lw(1.4, 0.85, 3.2), Lw(-0.1, 2.4, -1.8), 44),
  ], [
    // ---- P: the button
    K(47.83, Pw(0.45, 1.38, 2.35), Pw(0.05, 1.3, 0.3), 40), K(50.0, Pw(0.32, 1.36, 2.1), Pw(0.05, 1.31, 0.3), 38), K(52.2, Pw(0.22, 1.35, 1.95), Pw(0.05, 1.32, 0.35), 37), K(53.45, Pw(0.18, 1.35, 1.9), Pw(0.05, 1.32, 0.4), 37),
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
  function segKeys(t) { const i = SJ.filter((j) => t >= j.t).length; return SEGK[Math.min(i, SEGK.length - 1)]; }
  const HITS = [1.97, 11.32, 14.46, 21.64, 23.38, 24.78, 28.69, 31.14, 34.05, 36.64, 41.5, 44.76, 48.69, 49.54, 50.86, 52.75];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const SHAKE = [[1.97, 0.12, 0.0025], [6.75, 0.15, 0.006], [31.14, 0.15, 0.004], [52.75, 0.25, 0.01]];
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

  // ---- P (the pond)
  const EX1 = [[-9, 'annoyed'], [1.9, 'shock'], [2.95, 'grin'], [4.15, 'grin'], [4.5, 'sheepish'], [5.1, 'worried']];
  const EX2 = [[18.6, 'smug'], [20.1, 'smile'], [21.0, 'deadpan'], [21.64, 'sly']];
  const EX3 = [[35.6, 'neutral'], [37.0, 'smile'], [39.8, 'sly'], [41.5, 'nervous'], [42.4, 'sly']];
  const EX4 = [[47.8, 'sly'], [48.69, 'smile'], [49.54, 'grin'], [50.86, 'smug'], [51.6, 'sly'], [52.6, 'excited']];
  function armsP(x) {
    if (x < 2.05) return poseF1(x);
    if (x < J.R) return ARMS.rest;
    if (x < 18.75) return ARMS.rest;
    if (x < 20.05) return ARMS.shrug;
    if (x < 21.55) return ARMS.palms;
    if (x < J.E) return ARMS.finger;
    if (x < 39.8) return ARMS.hips;
    if (x < J.L) return ARMS.rest;
    if (x < 48.6) return ARMS.rest;
    if (x < 49.6) return ARMS.present;
    return ARMS.rest;
  }
  function updPond(t, ht, cam) {
    const Wc = cam.position.y < P.WY - 0.002 && setOf(ht) === 'P' && ht >= J.U && ht < J.A;
    P.under.visible = Wc; P.water.material.side = THREE.FrontSide;
    P.grass.userData.uTime && (P.grass.userData.uTime.value = t);
    P.water.material.normalMap.offset.set(t * 0.01, t * 0.006);
    // the swarm and the pops (frame 1 / the loop tail)
    const popT = (i) => SWD[i].tp;
    P.SW.visible = ht < 3.2;
    if (P.SW.visible) P.SW.userData.set((i, tt) => { const p = swPos(i, tt); const k = ht < popT(i) ? 1 : 0; return [p.x, p.y, p.z, k, SWD[i].ph]; }, t);
    for (const [s, i] of SPK) { const vis = popSpark(s, ht, popT(i), 0.22); if (vis) s.position.copy(swPos(i, popT(i))); }
    // the hero mosquito on your arm: pops at 1.86, just before your hand lands
    MQ0.g.visible = ht < 1.86; MQ0.setWings(t, 0);
    MQ0.head.rotation.z = -0.55 + 0.03 * Math.sin(t * 3);
    // new insects (after 35.64): dragonflies patrolling the shore, moths around the lantern, a midge cloud over the reeds
    const late = ht >= J.P3;
    P.DRAG.forEach((d, i) => { d.g.visible = late; if (!late) return; const a = (t - J.P3) * (0.45 + 0.1 * i) + i * 1.6; const c = v3(P.POND.cx, 0, P.POND.cz); const rx = 3.0 + 0.6 * i, rz = 2.1 + 0.4 * i; const p = v3(c.x + Math.cos(a) * rx, 0.55 + 0.25 * i + 0.1 * Math.sin(t * 2 + i), c.z + Math.sin(a) * rz); d.g.position.copy(p); d.g.rotation.set(0, -a - Math.PI / 2 + 0.2 * Math.sin(t * 3 + i), 0.15 * Math.sin(t * 5 + i)); d.flap(t, i); });
    // one dragonfly comes close to camera at 37.2-38.4 (hovering over the shore)
    if (late && ht > 36.4 && ht < 38.8) { const d = P.DRAG[0]; const u = ease(ht, 36.4, 37.3); const hov = v3(1.25, 0.78, -2.85); d.g.position.lerp(hov, u); d.g.position.y += 0.02 * Math.sin(t * 6); d.g.rotation.set(0, 2.4 + 0.1 * Math.sin(t * 2), 0); }
    const lamp = v3(-1.05, 1.1, 0.37);
    P.MOTH.forEach((m, i) => { m.g.visible = late; if (!late) return; const a = t * (2.2 + 0.4 * i) + i * 2; m.g.position.set(lamp.x + Math.cos(a) * (0.16 + 0.05 * i), lamp.y + 0.05 * Math.sin(t * 3 + i), lamp.z + Math.sin(a) * (0.16 + 0.05 * i)); m.g.rotation.y = -a; m.flap(t, i); });
    P.MIDGE.visible = late;
    if (late) P.MIDGE.userData.set((i, tt) => { const r = SWD[i]; return [1.9 + r.r[0] * 0.8 + 0.1 * Math.sin(tt * r.f * 1.5 + r.ph), 1.25 + r.r[1] * 0.6 + 0.08 * Math.sin(tt * r.f * 2 + r.ph), -3.0 + r.r[2] * 0.6 + 0.1 * Math.cos(tt * r.f + r.ph), 1, r.ph]; }, t);
    // underwater: larvae wriggle; the fish comes in and gulps one at 31.14
    const uw = ht >= J.U && ht < J.A;
    P.LARV.forEach((l, i) => { l.wiggle(t, 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 0.7 + i))); l.g.visible = !(i === 0 && uw && ht >= 31.14); });
    P.FISH.g.visible = uw && ht > 30.4;
    if (P.FISH.g.visible) {
      const L0 = P.LARV[0].g.position.clone().add(v3(0, -0.05, 0));
      const a = L0.clone().add(v3(0.55, -0.06, -0.08)), b = L0.clone().add(v3(-0.6, -0.03, -0.1));
      const u = ht < 31.14 ? 0.5 * smooth(ramp(ht, 30.4, 31.14)) : 0.5 + 0.5 * ramp(ht, 31.14, 32.3);
      const p = u < 0.5 ? a.clone().lerp(L0, u * 2) : L0.clone().lerp(b, (u - 0.5) * 2);
      P.FISH.g.position.copy(p.add(v3(-0.045, 0, 0))); P.FISH.g.rotation.set(0, Math.PI, 0.05 * Math.sin(t * 3)); P.FISH.swim(t, 1); P.FISH.mouth(ht > 30.95 && ht < 31.25 ? Math.sin(Math.PI * ramp(ht, 30.95, 31.25)) : 0);
    }
    // the button
    const press = ht >= 52.75 ? 1 - 0.6 * ease(ht, 53.0, 53.3) : ht > 52.6 ? ease(ht, 52.6, 52.75) : 0;
    P.BUTTON.press(press);
    P.BUTTON.g.visible = ht >= J.P4 || ht < 0 ? ht >= J.P4 : true;
    P.BUTTON.g.visible = ht >= J.P4;
    // you
    const shot = ht < 0 ? -1 : ht < J.R ? 1 : ht < J.E ? 2 : ht < J.L ? 3 : 4;
    const ex = shot === 1 || shot === -1 ? EX1 : shot === 2 ? EX2 : shot === 3 ? EX3 : EX4;
    const t0s = shot === 1 ? 0 : shot === 2 ? J.P2 : shot === 3 ? J.P3 : shot === 4 ? J.P4 : -1;
    let arms = filterArms(armsP, ht, t0s, 0.18);
    let lookAt = cam.position.clone(), yaw = 0, turn = 0;
    if (shot === 1 || shot === -1) {
      if (ht < 2.05) {
        // the slap: the right hand winds up, then comes down onto the forearm at ~1.97
        const u = ht < 1.55 ? 0 : smoother(ramp(ht, 1.55, 1.97));
        const tg = RUP.clone().lerp(SLAPAT, u); tg.x += 0.03 * Math.sin(t * 2) * (1 - u);
        arms = { L: { ...arms.L, target: LHAND, pole: v3(SIDE * 0.7, 0.9, -0.2), wrist: -0.15 }, R: { ...arms.R, target: tg, pole: v3(-SIDE * 0.8, 1.2, -0.4), grip: 0.05, spread: 1 } };
        lookAt = MP0.clone();
      } else if (ht < 3.3) {
        // you look at your empty palm, then your hands drop back to rest (IK hands over to the rest pose at 3.3)
        const a = ease(ht, 2.0, 2.3), b = ease(ht, 2.85, 3.3);
        const tr = SLAPAT.clone().lerp(PALM, a).lerp(RESTR, b), tl = LHAND.clone().lerp(RESTL, ease(ht, 2.2, 3.3));
        arms = { L: { fk: [0.5, 0.15, 1.4, 0], grip: 0.3, target: tl, pole: v3(SIDE * 0.7, 0.9, -0.2) }, R: { fk: [0.9, 0.2, 1.5, 0], grip: 0.1, spread: 1, target: tr, pole: v3(-SIDE * 0.8, 1.0, -0.4), wrist: -0.9 * a * (1 - b) } };
        lookAt = ht < 2.95 ? PALM.clone().add(v3(0, 0.02, 0)) : cam.position.clone();
      }
    }
    if (shot === 3) {
      if (ht < 39.8) { yaw = -0.35; lookAt = ht < J.MO ? P.DRAG[0].g.position.clone().add(O.P) : v3(-1.05, 1.15, 0.37); }
      else { yaw = -0.35 * (1 - ease(ht, 39.8, 40.5)); }
    }
    if (shot === 4) { lookAt = ht < 48.6 || ht > 51.4 ? v3(0.05, 0.95, 0.62) : cam.position.clone(); }
    if (shot === 4 && ht >= 51.0) {
      // your right hand hovers over the button, teases, then presses at 52.75
      const top = v3(0.05, 0.99, 0.62);
      const hov = ht < 52.6 ? 0.14 - 0.05 * Math.sin((ht - 51.0) * 4.2) * ease(ht, 51.2, 51.6) : lerp(0.11, 0.02, ease(ht, 52.6, 52.75));
      const above = top.clone().add(v3(0.01, hov, -0.06));
      const tgt = RESTR.clone().lerp(above, ease(ht, 51.0, 51.5));
      arms = { L: arms.L, R: { fk: [0.6, 0.2, 1.2, 0], grip: 0.75, point: 1, target: tgt, pole: v3(-SIDE * 0.7, 1.0, -0.5), wrist: -0.6 } };
    }
    placeH(t, { hip: HP, yaw, expr: exprAt(ex, ht), look: lookAt, turn, arms, energy: shot === 1 && ht < 2 ? 0.4 : 1, nod: 0 });
    // focus
    const C = [];
    if (ht < 2.0) C.push(['the mosquito', MP0.clone(), null, 0.85]);
    else if (shot === 1 && ht < 2.9) C.push(['you', headW(), host.root]);
    else C.push(['you', headW(), host.root]);
    if (shot === 3 && ht < J.MO) C.splice(0, 9, ['the dragonfly', P.DRAG[0].g.position.clone(), P.DRAG[0].g]);
    if (shot === 3 && ht >= J.MO && ht < 39.9) C.splice(0, 9, ['the moths', v3(-1.05, 1.1, 0.37), null]);
    if (shot === 4) C.push(['the button', v3(0.05, 0.97, 0.62), P.BUTTON.g]);
    const r = ht < 2.0 ? { focus: [C[0]], fd: cam.position.distanceTo(C[0][1]) } : shot === 4 ? { focus: [C[0], C[1]], fd: cam.position.distanceTo(ht < 51 ? C[0][1] : C[1][1]) } : nearest(C, cam);
    return r;
  }
  function updUnder(t, ht, cam) {
    const r = updPond(t, ht, cam); host.root.visible = false;
    const L0 = P.LARV[0].g.position.clone();
    if (ht < 30.4) return { focus: [['the pond', UW.clone(), null]], fd: cam.position.distanceTo(UW) };
    const f = ht < 31.2 && P.FISH.g.visible ? P.FISH.g.position.clone() : L0;
    void r; return { focus: [['the larvae', L0, null, 0.9]], fd: cam.position.distanceTo(ht > 30.7 && ht < 31.3 ? f : L0) };
  }
  // ---- R (the bedroom)
  const HR = R.BED.clone().add(v3(0, 0, -0.42));
  placeH(0, { hip: HR.clone().add(O.R), yaw: 0, floor: R.mattTop, sit: 0.0001, legsOut: true, arms: ARMS.bedRest, still: true, lean: -0.06 }); const HEADR = headW(), RESTBR = handW('R');
  const EXR = [[6.1, 'annoyed'], [6.74, 'ohno'], [6.95, 'annoyed'], [7.6, 'deadpan'], [8.25, 'smile']];
  function updBed(t, ht, cam) {
    const slap = ease(ht, 6.5, 6.74) * (1 - ease(ht, 6.95, 7.4));
    const cheek = HEADR.clone().add(v3(-SIDE * 0.085, -0.035, 0.05));
    const up = HEADR.clone().add(v3(-SIDE * 0.3, 0.1, 0.25));
    const tg = up.clone().lerp(cheek, slap).lerp(RESTBR, ease(ht, 7.0, 7.4));
    const base = filterArms(() => ARMS.bedRest, ht, J.R, 0);
    const arms = ht < 7.4 ? { L: base.L, R: { fk: [1.2, 0.3, 1.6, 0], grip: 0.1, spread: 1, target: tg, pole: v3(-SIDE * 0.8, 1.0, -1.0).add(O.R) } } : base;
    const shut = ease(ht, 8.3, 8.5);
    const lk = ht < 7.3 ? cam.position.clone() : ht < 8.2 ? R.BED.clone().add(O.R).add(v3(-1.2 + 2.4 * ease(ht, 7.4, 8.1), 1.6, 0.5)) : cam.position.clone();
    placeH(t, { hip: HR.clone().add(O.R), yaw: 0, floor: R.mattTop + O.R.y, sit: 0.0001, legsOut: true, expr: exprAt(EXR, ht), look: lk, arms, blink: shut, tilt: ht > 6.74 && ht < 7.2 ? SIDE * 0.12 * Math.sin(Math.PI * ramp(ht, 6.74, 7.2)) : 0, lean: -0.06 - 0.1 * ease(ht, 8.3, 9.0), energy: 0.7 });
    const clk = R.NS.clone().add(O.R).add(v3(-0.06, 0.6, 0.06));
    return ht < 8.95 ? { focus: [['you', headW(), host.root]], fd: cam.position.distanceTo(headW()) } : { focus: [['the clock', clk, R.CLOCK.g]], fd: cam.position.distanceTo(clk) };
  }
  // ---- M (the macro)
  M.MQ.head.rotation.z = -0.6;
  function updMacro(t, ht, cam) {
    M.MQ.setWings(t, 0); M.MQ.setFed(0.25 * ease(ht, 10.5, 13.0));
    M.MQ.B.rotation.z = 0.015 * Math.sin(t * 3); M.MQ.abd.rotation.z = 0.12 + 0.03 * Math.sin(t * 5);
    const p = Mw(0.15, 0.32, 0); return { focus: [['the mosquito', p, M.MQ.g, 0.8]], fd: cam.position.distanceTo(Mw(0.25, 0.32, 0.1)) };
  }
  // ---- X (the cut)
  const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E4 = new THREE.Euler();
  function updCut(t, ht, cam) {
    const flow = 0.5;
    X.RB.forEach(([x0, a, rr, s1, s2], i) => { const x = ((x0 + flow * t) % X.Wd) - X.Wd / 2; const y = X.VY + Math.cos(a) * rr * X.VR * 0.85, z = -Math.abs(Math.sin(a)) * rr * X.VR * 0.85 - 0.06; E4.set(s1 + t * 0.8, s2 + t * 0.6, 0); Q4.setFromEuler(E4); M4.compose(v3(x, y, z), Q4, v3(1, 1, 1)); X.RBC.setMatrixAt(i, M4); });
    X.RBC.instanceMatrix.needsUpdate = true;
    X.PAR.forEach((m, i) => {
      const t0 = 13.45 + i * 0.085; const u = ht - t0; m.visible = u > 0;
      if (!m.visible) return;
      const tip = X.tip; const ent = v3(0.05, X.VY + 0.05, 0.02);
      let p;
      if (u < 0.45) p = tip.clone().lerp(ent, smooth(u / 0.45));
      else { const w = u - 0.45; p = ent.clone().add(v3(flow * w * (0.9 + 0.2 * Math.sin(i)), 0.18 * Math.sin(i * 2.3) * Math.min(1, w), -0.05 - 0.05 * Math.abs(Math.sin(i)))); }
      m.position.copy(p); m.rotation.set(0, 0, 0.3 * Math.sin(t * 6 + i)); m.scale.setScalar(1);
    });
    if (ht > 13.9) label('MALARIA PARASITES', Xw(0.3, -1.25, 0.05), ease(ht, 13.9, 14.15), -150);
    if (ht > 13.3) label('BLOOD', Xw(-1.6, -1.35, 0.05), ease(ht, 13.3, 13.55) * (1 - ease(ht, 14.4, 14.6)), -110);
    const p = Xw(0.1, -1.2, 0);
    return { focus: [['the vessel', p, null, 0.85]], fd: cam.position.distanceTo(p) };
  }
  // ---- V (the village)
  function updVillage(t, ht, cam) {
    V.head.rotation.x = 0.02 * Math.sin(t * 1.2);   // slow breathing
    V.SHAFT.forEach((s, i) => { s.material.opacity = 0.28 + 0.06 * Math.sin(t * 0.5 + i); });
    const p = V.head.getWorldPosition(v3());
    return { focus: [['the child', p, null, 0.85]], fd: cam.position.distanceTo(p) };
  }
  // ---- E (female vs male)
  function updLeaf(t, ht, cam) {
    SETS.E.updateMatrixWorld(true);
    E.F.setWings(t, 0); E.Mm.setWings(t, 0);
    E.F.head.rotation.z = -0.3 + 0.03 * Math.sin(t * 2); E.Mm.head.rotation.z = -0.2 + 0.03 * Math.sin(t * 2.3 + 1);
    E.F.setFed(ease(ht, 24.7, 25.4));
    E.drop.visible = ht > 23.38; if (E.drop.visible) { E.drop.position.copy(E.F.tipW()).sub(O.E); E.drop.scale.setScalar(Math.max(0.001, pop(ht, 23.38, 0.3)) * (1 - 0.6 * ease(ht, 24.7, 25.2))); }
    E.EGGS.forEach((e, i) => { const t0 = 25.55 + i * 0.03; e.visible = ht > t0; if (e.visible) e.scale.setScalar(Math.max(0.001, pop(ht, t0, 0.2))); });
    label('♀ BITES', E.F.headW().add(v3(-0.1, 0.3, 0)), ease(ht, 23.38, 23.6));
    label('♂ NEVER BITES', E.Mm.headW().add(v3(-0.25, 0.08, 0.2)), ease(ht, 23.9, 24.12));
    label('BLOOD → EGGS', Ew(-0.42, 0.1, 1.3), ease(ht, 25.6, 25.8), -70);
    const pf = E.F.headW(), pm2 = E.Mm.headW();
    return ht < 24.6 ? nearest([['the female', pf, E.F.g], ['the male', pm2, E.Mm.g]], cam) : { focus: [['the female', pf, E.F.g]], fd: cam.position.distanceTo(pf) };
  }
  // ---- O (the orchid): the male hovers at the flower, drinks, gets the pollinium, flies off
  function updOrchid(t, ht, cam) {
    const off = ease(ht, 29.35, 30.04);
    const base = FLC.clone().add(v3(0.0, -0.035, 0.075));
    const p = base.clone().add(v3(0.008 * Math.sin(t * 3), 0.005 * Math.sin(t * 4.3), 0.004 * Math.sin(t * 2.1))).add(v3(0.15 * off, 0.35 * off * off, 0.3 * off));
    OR.MQ.g.position.copy(p).sub(O.O);
    OR.MQ.g.rotation.set(0, Math.PI / 2 + 0.15 + 0.5 * off, -0.3 + 0.55 * off);
    OR.MQ.setWings(t, 1);
    OR.MQ.head.rotation.z = -0.45 + 0.1 * Math.sin(t * 2);
    OR.POL.visible = ht > 28.69;
    if (OR.POL.visible) { OR.MQ.g.updateMatrixWorld(true); const e = OR.MQ.head.localToWorld(v3(0.03, 0.04, 0.04)); OR.POL.position.copy(e).sub(O.O); OR.POL.rotation.set(0.4, 0, -0.9); OR.POL.scale.setScalar(Math.max(0.001, pop(ht, 28.69, 0.25))); }
    label('POLLEN', OR.MQ.head.localToWorld(v3(0.03, 0.06, 0.04)), ease(ht, 28.75, 28.95) * (1 - ease(ht, 29.6, 29.8)), -80);
    const f = OR.MQ.headW();
    return { focus: [['the mosquito', f, OR.MQ.g, 0.85]], fd: cam.position.distanceTo(f) };
  }
  // ---- A (the Arctic)
  const ASC = v3(-0.8, 1.7, -6); const ar = mulberry(23);
  const AD = Array.from({ length: A.SW.count }, () => [ar() - 0.5, ar(), ar() - 0.5, 1 + ar() * 2, ar() * 6.28]);
  function updArctic(t, ht, cam) {
    A.SW.userData.set((i, tt) => { const [x, y, z, f, ph] = AD[i]; const rad = 1.2 + 1.6 * y; return [ASC.x + x * rad * 2 + 0.15 * Math.sin(tt * f + ph), 0.3 + y * 3.4 + 0.12 * Math.sin(tt * f * 1.3 + ph), ASC.z + z * rad * 2 + 0.15 * Math.cos(tt * f + ph), 1, ph]; }, t);
    A.HAZE.forEach((s, i) => { s.position.set(ASC.x + 0.8 * Math.sin(i * 2.1), 0.8 + i * 0.32, ASC.z + 0.6 * Math.cos(i * 1.7)); s.scale.setScalar(3.4 + 0.5 * Math.sin(i)); s.material.opacity = 0.36 + 0.06 * Math.sin(t + i); s.material.rotation = i + t * 0.05; });
    A.BIRDS.forEach((b, i) => {
      const t0 = 32.2 + i * 0.4, u = (ht - t0) / 2.4;
      const a = v3(-7 + i, 2.2 + 0.4 * i, -9 + i * 0.6), c = v3(6 - i * 0.5, 1.6 + 0.3 * (i % 2), -3 - i * 0.4);
      let p = a.clone().lerp(c, u); p.y += -0.8 * Math.sin(Math.PI * clamp(u, 0, 1));
      if (i === 0) { const w = ease(ht, 33.4, 34.6); p = v3(-4, 2.6, -8).lerp(v3(-0.6, 1.4, -6.2), smooth(clamp((ht - 33.0) / 1.0, 0, 1))).lerp(v3(1.2, 1.0, 2.6), w); }
      b.g.position.copy(p); const d = c.clone().sub(a); b.g.rotation.set(0, Math.atan2(-d.z, d.x), 0.1 * Math.sin(t * 2 + i)); if (i === 0) b.g.rotation.y = ht < 34 ? -0.2 : -1.1; b.flap(t, i * 1.3); b.g.visible = ht > t0 - 0.2;
    });
    const p = Aw(ASC.x, 1.7, ASC.z);
    return { focus: [['the swarm', p, null, 0.85]], fd: cam.position.distanceTo(p) };
  }
  // ---- L (the release)
  const lr = mulberry(29);
  const LD = Array.from({ length: L.SW.count }, () => [lr() - 0.5, lr(), lr() - 0.5, lr(), lr() * 6.28, 1 + lr() * 2]);
  function updStreet(t, ht, cam) {
    const open = ease(ht, 44.76, 45.05);
    L.LID.rotation.x = -1.95 * open;
    const box = L.BOX.position.clone().add(v3(0, 0.885, 0));
    L.SW.userData.set((i, tt) => {
      const [x, y, z, d, ph, f] = LD[i];
      const inside = box.clone().add(v3(x * 0.38 + 0.02 * Math.sin(tt * f * 5 + ph), (y - 0.5) * 0.24, z * 0.28 + 0.02 * Math.cos(tt * f * 5 + ph)));
      const td = 44.85 + d * 1.6, u = ht - td;
      if (u <= 0) return [inside.x, inside.y, inside.z, 1, ph];
      const out = box.clone().add(v3(0, 0.15, 0)).add(v3(x * 3 * u + 0.6 * Math.sin(u * 2 + ph) * u, 0.9 * u + 0.4 * u * u * (0.5 + y), z * 3 * u - 1.2 * u * u * (0.3 + d)));
      return [out.x, out.y, out.z, 1, ph + u];
    }, t);
    const p = Lw(0.4, 1.0, 1.15);
    return { focus: [['the box', p, L.BOX]], fd: cam.position.distanceTo(p) };
  }

  // ================================================================ lights per set
  const FOG = { P: new THREE.FogExp2('#8a7a7a', 0.012), U: new THREE.FogExp2('#2a5a4c', 1.1), A: new THREE.FogExp2('#c8d4dc', 0.004), L: new THREE.FogExp2('#d8e0e8', 0.004), V: new THREE.FogExp2('#c89070', 0.02) };
  function lights(set, t, ht, cam) {
    rim.intensity = 0; scene.backgroundIntensity = 1; scene.backgroundBlurriness = 0; scene.backgroundRotation.set(0, 0, 0); scene.environmentRotation.set(0, 0, 0);
    if (set === 'P') {
      const under = cam.position.y < P.WY - 0.002 && ht >= J.U && ht < J.A;
      scene.background = under ? new THREE.Color('#2a5a4c') : PH.sky_dusk; scene.backgroundRotation.set(0, 2.2, 0); scene.environment = ENV.dusk; scene.environmentRotation.set(0, 2.2, 0); scene.environmentIntensity = under ? 0.5 : 0.6; scene.backgroundIntensity = under ? 1 : 0.75; scene.fog = under ? FOG.U : FOG.P;
      hemi.color.set('#ffd8c0'); hemi.groundColor.set('#4a3a30'); hemi.intensity = 0.35;
      placeDir(key, Pw(-6, 3.2, -9), Pw(0, 1, 0), 6, 0.5, 40); key.intensity = 2.4; key.color.set('#ffa868');   // the low sun behind, a warm rim
      placeDir(fill, Pw(3, 3, 6), Pw(0, 1.2, 0)); fill.intensity = 0.55; fill.color.set('#a8b8e8');
      placeDir(rim, Pw(4, 2, -5), Pw(0, 1.3, 0)); rim.intensity = 0.8; rim.color.set('#ffc4a0');
      P.lampL.intensity = 2.2 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.3);
    } else if (set === 'R') {
      scene.background = new THREE.Color('#05070c'); scene.environment = ENV.dusk; scene.environmentIntensity = 0.06; scene.fog = null;
      hemi.color.set('#5a6a9a'); hemi.groundColor.set('#1a1820'); hemi.intensity = 0.25;
      placeDir(key, Rw(-3.5, 2.6, -0.4), Rw(0, 0.8, -1.2), 4); key.intensity = 0.0; key.color.set('#9ab4ff');
      placeDir(fill, Rw(1, 2, 2), Rw(0, 1, -1.4)); fill.intensity = 0.18; fill.color.set('#6a7ab0');
    } else if (set === 'M') {
      scene.background = new THREE.Color('#140a04'); scene.environment = ENV.dusk; scene.environmentIntensity = 0.35; scene.fog = null;
      hemi.color.set('#ffd0a0'); hemi.groundColor.set('#3a2010'); hemi.intensity = 0.25;
      placeDir(key, Mw(-2.5, 2.5, -2.5), Mw(0.1, 0.3, 0), 3); key.intensity = 4.2; key.color.set('#ffa040');
      placeDir(fill, Mw(2.5, 1.5, 3), Mw(0.1, 0.3, 0)); fill.intensity = 0.7; fill.color.set('#ffd0a0');
      placeDir(rim, Mw(1.5, 1.2, -3), Mw(0.1, 0.3, 0)); rim.intensity = 2.0; rim.color.set('#ffc070');
    } else if (set === 'X') {
      scene.background = new THREE.Color('#12060a'); scene.environment = ENV.dawn; scene.environmentIntensity = 0.45; scene.fog = null;
      hemi.color.set('#ffe0d8'); hemi.groundColor.set('#5a2020'); hemi.intensity = 0.5;
      placeDir(key, Xw(2, 4, 6), Xw(0, -1, 0), 5); key.intensity = 2.6; key.color.set('#fff0e8');
      placeDir(fill, Xw(-4, 1, 4), Xw(0, -1, 0)); fill.intensity = 0.6; fill.color.set('#ffc0c0');
    } else if (set === 'V') {
      scene.background = PH.sky_dawn; scene.backgroundRotation.set(0, 0.4, 0); scene.environment = ENV.dawn; scene.environmentIntensity = 0.35; scene.fog = null;
      hemi.color.set('#ffd0a8'); hemi.groundColor.set('#5a3020'); hemi.intensity = 0.3;
      key.intensity = 0; fill.intensity = 0.45; fill.color.set('#ffb890'); placeDir(fill, Vw(0, 1.5, 3), Vw(0.5, 0.5, -1.2));
    } else if (set === 'E') {
      scene.background = new THREE.Color('#060a06'); scene.environment = ENV.arctic; scene.environmentIntensity = 0.45; scene.fog = null;
      hemi.color.set('#e8f4e0'); hemi.groundColor.set('#1a2a12'); hemi.intensity = 0.35;
      placeDir(key, Ew(1.5, 4, 3), Ew(0, 0.3, 0), 3); key.intensity = 3.0; key.color.set('#fff8f0');
      placeDir(rim, Ew(-2, 1.5, -3), Ew(0, 0.4, 0)); rim.intensity = 2.4; rim.color.set('#a0d8ff');
      placeDir(fill, Ew(3, 1.2, -2.5), Ew(0, 0.4, 0)); fill.intensity = 1.6; fill.color.set('#ffc890');
    } else if (set === 'O') {
      scene.background = PH.sky_day; scene.backgroundBlurriness = 0.3; scene.backgroundRotation.set(0, 1.2, 0); scene.environment = ENV.day; scene.environmentIntensity = 0.75; scene.fog = new THREE.FogExp2('#d8e4c8', 0.03);
      hemi.color.set('#fff4d8'); hemi.groundColor.set('#3a4a20'); hemi.intensity = 0.4;
      placeDir(key, Ow(-3, 2.2, -4), Ow(0, 1.2, 0), 2.5); key.intensity = 3.6; key.color.set('#ffd8a0');
      placeDir(fill, Ow(2, 1.6, 3), Ow(0, 1.2, 0)); fill.intensity = 0.8; fill.color.set('#e0f0ff');
    } else if (set === 'A') {
      scene.background = PH.sky_arctic; scene.environment = ENV.arctic; scene.environmentIntensity = 0.9; scene.fog = FOG.A;
      hemi.color.set('#e8f0ff'); hemi.groundColor.set('#7a7058'); hemi.intensity = 0.3;
      placeDir(key, Aw(8, 7, 4), Aw(-0.5, 1, -5), 12); key.intensity = 3.2; key.color.set('#fff2e0');
      fill.intensity = 0.2; placeDir(fill, Aw(-5, 3, 5), Aw(0, 1, -5));
    } else if (set === 'L') {
      scene.background = PH.sky_day; scene.environment = ENV.day; scene.environmentIntensity = 0.85; scene.fog = FOG.L;
      hemi.color.set('#e8f0ff'); hemi.groundColor.set('#8a8070'); hemi.intensity = 0.3;
      placeDir(key, Lw(6, 9, 6), Lw(0.4, 1, 0), 6); key.intensity = 4.0; key.color.set('#fff2e0');
      fill.intensity = 0.2; placeDir(fill, Lw(-4, 3, 6), Lw(0.4, 1, 0));
    }
  }

  function update(t, camera) {
    const ht = t >= J.LP ? t - DUR : t;
    const set = setOf(ht);
    for (const k of SETK) SETS[k].visible = k === set;
    host.root.visible = false; LBL = [];
    camera.updateMatrixWorld(true);
    lights(set, t, ht, camera);
    let r;
    if (set === 'P') r = ht >= J.U && ht < J.A ? updUnder(t, ht, camera) : updPond(t, ht, camera);
    else if (set === 'R') r = updBed(t, ht, camera);
    else if (set === 'M') r = updMacro(t, ht, camera);
    else if (set === 'X') r = updCut(t, ht, camera);
    else if (set === 'V') r = updVillage(t, ht, camera);
    else if (set === 'E') r = updLeaf(t, ht, camera);
    else if (set === 'O') r = updOrchid(t, ht, camera);
    else if (set === 'A') r = updArctic(t, ht, camera);
    else r = updStreet(t, ht, camera);
    // the hero mosquito spark (frame 1)
    MSPARK.visible = false; if (set === 'P') { MSPARK.position.copy(MP0).add(v3(0, 0.005, 0)); popSpark(MSPARK, ht, 1.86, 0.03); }
    if (set !== 'P') MQ0.g.visible = false;
    const actors = [];
    if (host.root.visible) actors.push(['you', host.root, { air: false }]);
    window.__cam = camera;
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
  }
  const TAGS = [
    [5.25, 6.0, 'WHO MISSES THEM? 👀', 'fact', { px: 62 }],
    [11.32, 12.95, '#1 DEADLIEST ANIMAL', 'bad', { px: 62, sub: 'TO HUMANS' }],
    [28.69, 29.95, 'MOSQUITO POLLINATOR', 'ok', { px: 58, sub: 'THE BLUNT-LEAF ORCHID' }],
    [31.14, 32.3, 'FOOD', 'ok', { px: 70, sub: 'FOR FISH' }],
    [34.05, 35.55, 'FOOD', 'ok', { px: 70, sub: 'FOR MIGRATING BIRDS' }],
    [36.64, 39.6, 'SCIENTISTS THINK', 'fact', { px: 60, sub: 'NATURE WOULD COPE (MANY, NOT ALL)' }],
    [44.0, 45.45, 'FLORIDA, 2021', 'fact', { px: 64, sub: 'REAL RELEASES' }],
    [45.6, 47.72, 'ONLY ONE SPECIES', 'fact', { px: 60, sub: 'AEDES AEGYPTI' }],
    [49.54, 53.2, '👍 = PRESS IT', 'ok', { px: 66, y: 0.585 }],
    [50.86, 53.2, '💬 NO = DON\'T', 'bad', { px: 66, y: 0.69 }],
  ];
  function overlay(g, t, W2, H2) {
    const ht = t >= J.LP ? t - DUR : t;
    const Y = H2 * 0.66;
    // 3D labels (projected)
    const cam = window.__cam;
    if (cam) for (const [text, p, a, dy] of LBL) {
      const q = p.clone().project(cam); if (q.z > 1) continue;
      const x = (q.x * 0.5 + 0.5) * W2, y = (-q.y * 0.5 + 0.5) * H2;
      g.save(); g.globalAlpha = a; g.font = FONT(44); const tw = g.measureText(text).width;
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + dy + 34); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill();
      rr(g, x - tw / 2 - 22, y + dy - 30, tw + 44, 64, 32); g.fillStyle = 'rgba(12,14,20,0.82)'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + dy + 3); g.restore();
    }
    // the counter: 0 -> 600,000 (from "six" to "year")
    if (ht > 14.3 && ht < 16.47) {
      const v = Math.round(600000 * smooth(ramp(ht, 14.46, 16.06)) / 1000) * 1000;
      const s = pop(ht, 14.3, 0.25) * (1 - ease(ht, 16.3, 16.47));
      g.save(); g.translate(W2 / 2, H2 * 0.7); g.scale(s, s);
      g.font = FONT(150); g.textAlign = 'center'; g.textBaseline = 'middle';
      const txt = v.toLocaleString('en-US'); g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = '#000'; g.strokeText(txt, 0, 0); g.fillStyle = ht >= 16.06 ? '#ff3b4e' : '#ffffff'; g.fillText(txt, 0, 0);
      g.font = FONT(46); g.lineWidth = 12; g.strokeText('DEATHS A YEAR (WHO)', 0, 110); g.fillStyle = '#ffd23a'; g.fillText('DEATHS A YEAR (WHO)', 0, 110);
      g.restore();
    }
    for (const [t0, t1, text, sty, o] of TAGS) {
      if (ht < t0 || ht > t1 + 0.2) continue;
      pillTag(g, W2, W2 / 2, o && o.y ? H2 * o.y : Y, text, sty, pop(ht, t0) * (1 - ease(ht, t1, t1 + 0.2)), o || {});
    }
  }

  scene.updateMatrixWorld(true);
  return {
    scene, camRaw, update, overlay,
    exposure: (t) => { const ht = t >= J.LP ? t - DUR : t; const s = setOf(ht); return { P: 0.95, R: 1.9, M: 1.1, X: 1.15, V: 1.7, E: 1.15, O: 1.05, A: 0.95, L: 0.85 }[s]; },
    bloom: () => [1.2, 0.3, 0.5],
    post: (t) => { const ht = t >= J.LP ? t - DUR : t; const s = setOf(ht); const macro = s === 'P' && ht < 2.0 && ht >= -1; return { thermal: 0, warp: 0, glare: 0, sat: 1.08, aperture: macro ? 0.0009 : s === 'M' || s === 'E' || s === 'O' ? 0.0025 : s === 'A' || s === 'L' ? 0.0005 : 0.0013 }; },
    vignette: 0.2,
    title: null,
    cta: null,
    hilite: new Set(['MOSQUITO', 'VANISHED', 'PERFECT', 'MISSES', 'BITES', 'BUZZING', '3', 'A.M.', 'DEADLIEST', 'ANIMAL', 'MALARIA', 'SIX', 'HUNDRED', 'THOUSAND', 'CHILDREN', 'FOREVER?', 'FOREVER', 'FAST', 'FEMALES', 'BLOOD', 'EGGS', 'MALES', 'NECTAR', 'POLLINATE', 'FISH', 'ARCTIC', 'SWARMS', 'BIRDS', 'SCIENTISTS', 'COPE', 'TWIST', 'ACTUALLY', 'RELEASE', 'DAUGHTERS', 'DIE', 'BUTTON', 'LIKE', 'PRESS', 'NO']),
  };
}
