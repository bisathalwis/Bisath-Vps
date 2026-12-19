// "What If I Failed My A/L Exam?" — episode 20 (vertical Short, 49.47 s, the user's own voice, loops).
// The CGI look: Poly Haven photo materials + real HDR skies (lib/ph.js), AgX, AO, depth of field, bloom, grain.
// Places, joined only inside whip smears, white flashes or dark dips (no hard cuts):
//   H  our house and garden (day, then night: the kennel)   R  your bedroom (the dog has it)   X  the giant exam hall
// Everything is a pure function of t (house rule §11: nothing flickers).
//
// time map (events.json, 49.47 s, loops)
//   0.00 H  frame 1: a slipper flies at the lens in slow motion; you duck, the F F F sheet over your head
//   2.90 H  push past you to Amma in the doorway, the other slipper raised ("Amma just found out")
//   4.75 H  she throws: it curves around the pillar ("can turn corners") and bonks you (5.95) ............... whip 6.42
//   6.42 H  Thaththa in his armchair behind the newspaper; he folds it. Slowly. His face ....................... whip 11.78
//  11.78 H  close-up: you, the bump ("That's worse") ................................................................ whip 12.58
//  12.58 H  the boundary wall: 10 MINUTES LATER; the aunty pops up with binoculars; the A A A frame; a car arrives .. whip 20.22
//  20.22 H  the front door: a pillow, then your bag fly out; BANISHED; Amma points at the kennel ...................... dark 21.40
//  21.40 H  night: you in the dog house ........................................................................... whip 23.84
//  23.84 R  your bed: the dog, asleep on your pillow; "here's the twist": it opens one eye ............................ white 26.35
//  26.35 X  the exam hall: crane up over 792 desks; 0 -> 269,613; red (didn't qualify); green; gold (a seat)
//  39.60 X  back down to you: "anyway", a shrug; UP TO 3 TRIES ..................................................... dark 44.08
//  44.08 H  night: the kennel, dinner slides in; Amma at the lit door: "She still threw the other slipper"; bonk (46.75)
//  47.25 H  you rub your head and look at us: "What would your Amma do?" ............................................ white 48.95 = frame 1
import * as THREE from 'three';
import { v3, lerp, smooth, smoother, ramp, mulberry, clamp, mesh } from './core.js';
import { makeHuman, exprAt, PRESETS } from './human.js';
import { idle, saccade, armsJitter, filterArms } from './alive.js';
import { PH } from './ph.js';
import { makeCar } from './town.js';
import { buildHouse, buildRoom, buildHall, makeSlipper, makeResultSheet, makeNewspaper, makeBinoculars, makeFrame, makeBag, makePillow, makePlate } from './al/sets.js';
import { makeSpark, popSpark } from './mq/props.js';

// ---------------------------------------------------------------- timeline
const J = { T: 6.42, C: 11.78, W: 12.58, D: 20.22, N: 21.4, B: 23.84, X: 26.35, N2: 44.08, LP: 48.95 };
const SJ = [
  { t: J.T, kind: 'whip', dir: 0 }, { t: J.C, kind: 'whip', dir: Math.PI }, { t: J.W, kind: 'whip', dir: 0 }, { t: J.D, kind: 'whip', dir: Math.PI },
  { t: J.N, kind: 'dark', pre: 0.22, post: 0.32 }, { t: J.B, kind: 'whip', dir: Math.PI / 2 }, { t: J.X, kind: 'white', pre: 0.18, post: 0.3 },
  { t: J.N2, kind: 'dark', pre: 0.22, post: 0.3 }, { t: J.LP, kind: 'white', pre: 0.4, post: 0.22 },
];
export const JOINS = [];
export const BEATS = [
  [0, 'frame 1: a slipper flies at the lens, you duck'], [1.0, 'the F F F sheet'], [2.2, 'the slipper whooshes past'], [2.9, 'push to Amma'], [3.6, 'the other slipper raised'],
  [4.75, 'the throw'], [5.1, 'it curves around the pillar'], [5.95, 'BONK'],
  [6.42, 'whip: Thaththa behind the newspaper'], [7.6, 'push in'], [8.65, 'he folds it'], [9.7, 'slowly'], [10.65, 'his face'],
  [11.78, 'whip: you, the bump'],
  [12.58, 'whip: the wall'], [13.0, '10 MINUTES LATER'], [14.17, 'the aunty pops up, binoculars'], [15.87, 'you turn: before me'], [16.6, 'the A A A frame'], [17.6, 'push'], [19.24, 'a car arrives, sparkle'],
  [20.22, 'whip: the door'], [20.3, 'the pillow flies'], [20.55, 'the bag flies'], [20.98, 'BANISHED, she points'],
  [21.4, 'dark: night, the kennel'], [22.35, 'push in'],
  [23.84, 'whip: the dog in your bed'], [24.6, 'push in'], [25.6, 'one eye opens'],
  [26.35, 'white: the exam hall'], [27.16, 'crane up, the counter'], [28.8, '269,613'], [31.66, 'red desks'], [33.0, 'drift'], [34.6, '1 IN 3'], [36.2, 'green desks'], [37.6, 'gold seats, 1 IN 4'],
  [39.6, 'back down to you'], [40.85, 'shrug'], [41.2, 'like nudge'], [43.18, 'UP TO 3 TRIES, finger up'],
  [44.08, 'dark: night, the kennel'], [44.35, 'dinner slides in'], [45.2, 'Amma at the door'], [45.75, 'the throw'], [46.75, 'BONK'], [47.25, 'you look at us'], [48.0, '👇'], [48.95, 'white: frame 1'],
];
const SETK = ['H', 'R', 'X'];
const O = { H: v3(0, 0, 0), R: v3(5000, 0, 0), X: v3(-5000, 0, 0) };
const setOf = (h) => (h < J.B ? 'H' : h < J.X ? 'R' : h < J.N2 ? 'X' : 'H');
const isNight = (h) => (h >= J.N && h < J.B) || h >= J.N2;
const D2R = Math.PI / 180;
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
const ease = (t, a, b) => smooth(ramp(t, a, b));
const catmull = (pts, u) => { const n = pts.length - 1, x = clamp(u, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i; const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)]; const f2 = f * f, f3 = f2 * f; return v3(0, 0, 0).addScaledVector(p0, -0.5 * f3 + f2 - 0.5 * f).addScaledVector(p1, 1.5 * f3 - 2.5 * f2 + 1).addScaledVector(p2, -1.5 * f3 + 2 * f2 + 0.5 * f).addScaledVector(p3, 0.5 * f3 - 0.5 * f2); };

// made-up family (no real people)
const AMMA = { height: 1.57, build: 1.0, skin: '#94603f', eye: '#1e0e06', eyeHi: '#4a2a16',
  face: { long: 1.08, width: 0.95, jaw: 0.7, chin: 0.85, cheek: 1.0, brow: 0.7, nose: { len: 0.95, width: 1.1, tip: 1.0, bridge: 0.85 }, lips: 1.1, ears: 0.9, smileLines: 0.5 },
  hair: { style: 'bob', color: '#141010', grey: 0.12, vol: 1.2, hairline: 0.5 }, brows: '#141010', beard: null,
  outfit: { kind: 'tee', top: '#b8306a', pants: '#5a1e3e', shoes: '#3a2a20' } };
const THATHTHA = { age: 0.5, height: 1.72, build: 1.12, skin: '#86553a', eye: '#1e0e06', eyeHi: '#4a2a16',
  face: { long: 1.12, width: 1.0, jaw: 0.95, chin: 0.9, cheek: 0.9, brow: 1.1, nose: { len: 1.05, width: 1.15, tip: 1.05, bridge: 0.95 }, lips: 0.95, ears: 1.0, smileLines: 0.8 },
  hair: { style: 'short', color: '#1a1614', grey: 0.55, vol: 0.5, hairline: 0.7 }, brows: '#4a4440', beard: { style: 'trim', color: '#8a847c' },
  outfit: { kind: 'polo', top: '#e8e2d2', pants: '#4a4a56', shoes: '#3a2a1e', sleeves: 'short' } };
const AUNTY = { height: 1.6, build: 1.08, skin: '#a8714e', eye: '#2a1608',
  face: { long: 1.05, width: 1.0, jaw: 0.72, chin: 0.85, cheek: 1.05, brow: 0.6, nose: { len: 0.9, width: 1.0, tip: 0.95, bridge: 0.85 }, lips: 1.15, ears: 0.9, smileLines: 0.6 },
  hair: { style: 'bob', color: '#1a1210', grey: 0, vol: 1.35, hairline: 0.4 }, brows: '#1a120c', beard: null,
  glasses: { frame: '#7a2a5a', opacity: 0.3, w: 0.062, h: 0.046, r: 0.02 },
  outfit: { kind: 'tee', top: '#2f8a7a', pants: '#2c3450', shoes: '#f0f0f0' } };

export function buildWorld(renderer, EVENTS, LINES) {
  const DUR = EVENTS.scene_end;
  JOINS.length = 0; JOINS.push(...SJ);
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
  const ENV = {}; for (const k of ['dusk', 'day']) ENV[k] = pm.fromEquirectangular(PH[`sky_${k}`]).texture; pm.dispose();

  // ================================================================ people
  const PP = () => (typeof window !== 'undefined' && window.__P) || {};
  const person = (preset, seed) => { const h = makeHuman(preset, seed); scene.add(h.root); h.root.rotation.order = 'YXZ'; const blob = h.root.children.find((c) => c.isMesh && c.material && c.material.depthWrite === false); if (blob) blob.visible = false; h.seed = seed; return h; };
  const host = person(PRESETS.host, 7), amma = person(AMMA, 11), dad = person(THATHTHA, 12), aunty = person(AUNTY, 13);
  function makePlacer(H) {
    const SAMP = [];
    H.root.traverse((m) => { if (!m.isMesh || !m.geometry?.attributes?.position) return; const mat = Array.isArray(m.material) ? m.material[0] : m.material; if (mat && (mat.depthWrite === false || (mat.transparent && mat.opacity < 0.5))) return; if (m.userData.prop) return; const n = Math.min(64, m.geometry.attributes.position.count), st = m.geometry.attributes.position.count / n; const idx = []; for (let k = 0; k < n; k++) idx.push(Math.floor(k * st)); SAMP.push([m, idx]); });
    const _v = v3();
    const lowest = () => { let lo = 1e9; for (const [m, idx] of SAMP) { let vis = true; for (let p = m; p; p = p.parent) if (!p.visible) { vis = false; break; } if (!vis || m.userData.prop) continue; const pa = m.geometry.attributes.position; for (const i of idx) { _v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); if (_v.y < lo) lo = _v.y; } } return lo; };
    return function place(t, { hip, yaw, floor = 0, clear = 0.002, expr, look, nod = 0, turn = 0, tilt = 0, arms, lean = 0, blink = 0, talk = 0, energy = 1, still = false, sit = 0, legsOut = false }) {
      const I = still ? { nod: 0, turn: 0, tilt: 0, lean: 0, yaw: 0, dx: 0, weight: 0 } : idle(t, H.seed, energy);
      if (sit) { I.weight = 0; I.dx = 0; I.yaw *= 0.3; }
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
  const placeH = makePlacer(host), placeA = makePlacer(amma), placeD = makePlacer(dad), placeU = makePlacer(aunty);
  const headOf = (H) => H.head.getWorldPosition(v3());
  const GRIP = [];   // [name, actor, side, target]: a hand that must reach a held prop (checked below)
  const handOf = (H, s = 'R') => { H.root.updateMatrixWorld(true); return H.arms[s].hand.root.getWorldPosition(v3()); };
  const REST = [0.06, 0.12, 0.3, 0];
  const ARMS = {
    rest: { L: { fk: REST, grip: 0.35 }, R: { fk: REST, grip: 0.35 } },
    duck: { L: { fk: [2.55, 0.35, 1.95, 0], grip: 0.2, spread: 0.6 }, R: { fk: [2.55, 0.35, 1.95, 0], grip: 0.75 } },
    shrug: { L: { fk: [0.45, 0.55, 1.5, 0], grip: 0.0, spread: 1 }, R: { fk: [0.45, 0.55, 1.5, 0], grip: 0.0, spread: 1 } },
    palms: { L: { fk: [0.75, 0.32, 1.05, -0.4], grip: 0.05, spread: 1 }, R: { fk: [0.75, 0.32, 1.05, -0.4], grip: 0.05, spread: 1 } },
    finger: { L: { fk: REST, grip: 0.35 }, R: { fk: [1.25, 0.12, 2.15, 0], grip: 0.85, point: 1 } },
    upOne: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [2.0, 0.2, 1.6, 0], grip: 0.85, point: 1 } },
    point: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [1.45, 0.15, 0.1, 0], grip: 0.85, point: 1 } },
    hips: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 } },
    windup: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [2.5, 0.55, 1.7, 0], grip: 0.85 } },
    thrown: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [1.35, 0.2, 0.25, 0], grip: 0.25, spread: 0.6 } },
    hug: { L: { fk: [0.55, 0.3, 1.9, 0], grip: 0.5 }, R: { fk: [0.55, 0.3, 1.9, 0], grip: 0.5 } },
    bedRest: { L: { fk: [0.35, 0.3, 0.55, 0], grip: 0.3 }, R: { fk: [0.35, 0.3, 0.55, 0], grip: 0.3 } },
  };

  // ================================================================ the sets
  const Hs = buildHouse(mk('H'));
  const R = buildRoom(mk('R'));
  const X = buildHall(mk('X'));
  const W = (k, x, y, z) => O[k].clone().add(v3(x, y, z));
  Hs.KN.g.children[0].userData.ground = true;   // the kennel floor is something you sit on
  // which side is a left hand on (+1 = +x when facing +z)
  const SIDE = (() => { placeH(0, { hip: v3(0, 0, 0), yaw: 0, arms: ARMS.rest, still: true }); return Math.sign(handOf(host, 'L').x || 1); })();

  // props
  const SLA = makeSlipper(1); scene.add(SLA);   // the first slipper (frame 1) and, at night, "the other slipper"
  const SLB = makeSlipper(1); scene.add(SLB);   // the corner-turner
  const SHEET = makeResultSheet(); scene.add(SHEET);
  const NP = makeNewspaper(); scene.add(NP.g);
  const BINO = makeBinoculars(); scene.add(BINO);
  const FRAME = makeFrame(); scene.add(FRAME);
  const BAG = makeBag(); scene.add(BAG);
  const PIL = makePillow(); scene.add(PIL);
  const PLATE = makePlate(); scene.add(PLATE);
  const CAR = makeCar('#c9ced6', 2); CAR.rotation.y = Math.PI / 2; SETS.H.add(CAR);
  { const fs = mesh(SETS.H, new THREE.BoxGeometry(0.5, 0.5, 0.42), new THREE.MeshStandardMaterial({ color: '#6a3a1a', roughness: 0.5 }), [0, 0, 0]); fs.position.copy(Hs.TC).addScaledVector(v3(Math.sin(-0.64), 0, Math.cos(-0.64)), 0.78); fs.position.y = Hs.VY + 0.257; fs.rotation.y = -0.64; fs.userData.ground = true; }
  const STOOL = mesh(SETS.H, new THREE.BoxGeometry(0.42, 0.45, 0.42), new THREE.MeshStandardMaterial({ color: '#3a6ab0', roughness: 0.6 }), [6.78, 0.225, 3.3]); STOOL.userData.ground = true;
  const SPK = [makeSpark(), makeSpark(), makeSpark()]; SPK.forEach((s) => scene.add(s));
  const BUMP = mesh(null, new THREE.SphereGeometry(0.02, 16, 12), new THREE.MeshPhysicalMaterial({ color: '#9a5a40', roughness: 0.5, sheen: 0.2 }), [0, 0, 0], { cast: false });
  { placeH(0, { hip: v3(0, 0, 0), yaw: 0, arms: ARMS.rest, still: true }); const hp = headOf(host); BUMP.position.copy(hp).add(v3(-SIDE * 0.04, 0.085, 0.1)); scene.add(BUMP); host.head.attach(BUMP); }

  // ---------------------------------------------------------------- key places (world, H at the origin)
  const VY = Hs.VY, TC = Hs.TC, KP = Hs.KP;
  const HP = v3(0.9, 0, 3.6);                      // you, in the yard (opening)
  const HPT = v3(0.9, 0, 3.6);                     // (Thaththa shot: you stay there, out of frame)
  const HPW = v3(5.3, 0, 4.22), YAWW = -0.8;     // you, by the boundary wall
  const HPD = v3(1.34, 0, 3.42), YAWD = -2.75;     // you, by the door (facing it)
  const HPK = KP.clone().add(v3(0, 0, -0.32));     // you, in the kennel
  const AP = v3(0, VY + 0.01, 0.38);                      // Amma in the doorway
  const DADF = v3(Math.sin(-0.64), 0, Math.cos(-0.64));
  const DADP = TC.clone().addScaledVector(DADF, -0.1);
  const AUP = v3(6.78, 0, 3.3), AUP0 = v3(7.25, 0, 3.3);   // the aunty on her stool / beside it
  void HPT;

  // ================================================================ camera keys [t, pos, look, fov, roll(deg)] (world)
  const K = (t, p, l, fov = 40, roll = 0) => [t, p, l, fov, roll];
  const Hw = (x, y, z) => W('H', x, y, z), Rw = (x, y, z) => W('R', x, y, z), Xw = (x, y, z) => W('X', x, y, z);
  const DOGP = R.DOG.g.position.clone().add(O.R);
  const SEGK = [[
    // ---- frame 1: the slipper at the lens, you ducking; push to Amma; the corner shot; BONK
    K(0.0, Hw(0.75, 1.45, 6.3), Hw(0.55, 1.35, 3.6), 38), K(2.2, Hw(0.8, 1.42, 5.85), Hw(0.55, 1.32, 3.6), 37),
    K(2.95, Hw(0.55, 1.52, 5.2), Hw(0.2, 1.42, 1.4), 35), K(4.5, Hw(0.3, 1.55, 4.55), Hw(0.05, 1.42, 0.4), 30),
    K(5.05, Hw(-0.15, 2.3, 6.9), Hw(-0.85, 1.35, 2.6), 48), K(5.95, Hw(0.9, 1.85, 5.6), Hw(0.85, 1.55, 3.6), 36), K(6.42, Hw(1.0, 1.75, 5.0), Hw(0.9, 1.56, 3.6), 32),
  ], [
    // ---- Thaththa behind the newspaper
    K(6.42, Hw(1.45, 1.45, 3.25), Hw(3.1, 1.25, 1.05), 38), K(8.6, Hw(1.85, 1.42, 2.75), Hw(3.1, 1.35, 1.05), 33), K(11.78, Hw(2.12, 1.5, 2.38), Hw(3.05, 1.5, 1.05), 30),
  ], [
    // ---- you, close: the bump
    K(11.78, Hw(1.12, 1.64, 4.75), Hw(0.9, 1.62, 3.6), 30), K(12.58, Hw(1.05, 1.65, 4.5), Hw(0.9, 1.63, 3.6), 29),
  ], [
    // ---- the boundary wall: the aunty, the frame, the car
    K(12.58, Hw(4.2, 1.72, 5.2), Hw(6.6, 1.7, 3.4), 40), K(14.4, Hw(4.3, 1.75, 5.1), Hw(6.65, 1.82, 3.4), 38), K(16.6, Hw(4.5, 1.85, 4.9), Hw(6.72, 1.88, 3.35), 34),
    K(18.6, Hw(4.6, 1.9, 4.9), Hw(6.9, 1.75, 3.5), 34), K(19.5, Hw(9.0, 2.7, 11.8), Hw(6.4, 1.1, 4.2), 44), K(20.22, Hw(9.0, 2.75, 12.0), Hw(6.4, 1.1, 4.1), 44),
  ], [
    // ---- the front door: banished
    K(20.22, Hw(1.8, 1.5, 5.8), Hw(0.2, 1.3, 1.2), 38), K(21.4, Hw(1.6, 1.5, 5.45), Hw(0.1, 1.35, 1.0), 36),
  ], [
    // ---- night: the dog house
    K(21.4, Hw(-1.05, 1.05, 8.4), Hw(-1.4, 0.8, 4.9), 36), K(22.6, Hw(-1.2, 1.0, 7.5), Hw(-1.4, 0.8, 4.8), 34), K(23.84, Hw(-1.32, 0.98, 6.9), Hw(-1.4, 0.82, 4.75), 32),
  ], [
    // ---- the bedroom: the dog
    K(23.84, Rw(0.9, 1.35, 0.6), DOGP.clone().add(v3(0.05, 0.0, 0.1)), 40), K(25.2, Rw(0.55, 1.12, -0.5), DOGP.clone().add(v3(0.02, 0.0, 0.05)), 36), K(26.35, Rw(0.35, 1.02, -0.92), DOGP.clone().add(v3(0, 0.0, 0.03)), 33),
  ], [
    // ---- the exam hall: the crane
    K(26.35, Xw(0.25, 1.6, 3.4), Xw(0, 1.5, 1.2), 36), K(27.2, Xw(0.3, 1.95, 4.3), Xw(0, 1.3, 0.0), 40), K(29.6, Xw(0.4, 6.4, 7.4), Xw(0, 0.2, -18), 44),
    K(33.0, Xw(-0.3, 7.2, 8.4), Xw(0, 0, -24), 44), K(37.0, Xw(0.5, 7.0, 8.0), Xw(0, 0, -22), 42), K(39.6, Xw(0.4, 5.6, 6.6), Xw(0, 0.6, -14), 42),
    K(41.4, Xw(0.35, 2.15, 4.4), Xw(0, 1.4, 1.2), 38), K(44.08, Xw(0.2, 1.7, 3.0), Xw(0, 1.55, 1.2), 34),
  ], [
    // ---- night: the kennel, the plate, the throw, BONK, you look at us
    K(44.08, Hw(-0.7, 1.15, 8.4), Hw(-0.8, 0.95, 3.6), 38), K(45.4, Hw(-0.75, 1.15, 8.0), Hw(-0.6, 1.0, 2.8), 38),
    K(46.6, Hw(-1.05, 1.0, 7.3), Hw(-1.3, 0.92, 4.7), 34), K(47.3, Hw(-1.25, 0.98, 6.75), Hw(-1.4, 0.9, 4.7), 31), K(48.95, Hw(-1.32, 0.97, 6.45), Hw(-1.4, 0.92, 4.7), 30),
  ]];
  const LK = [K(-0.6, Hw(0.75, 1.48, 6.6), Hw(0.55, 1.36, 3.6), 38), K(0, Hw(0.75, 1.45, 6.3), Hw(0.55, 1.35, 3.6), 38)];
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
  const HITS = [5.95, 10.65, 14.17, 15.87, 16.6, 19.24, 20.98, 28.8, 31.66, 34.7, 37.27, 43.18, 46.75];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const SHAKE = [[5.95, 0.15, 0.012], [20.4, 0.1, 0.004], [46.75, 0.15, 0.012]];
  const shake = (t) => { const v = v3(); for (const [a, d, amp] of SHAKE) { const k = t > a && t < a + d * 4 ? Math.exp(-(t - a) / d) * amp : 0; v.add(v3(Math.sin(t * 91) * k, Math.sin(t * 77 + 1) * k * 0.8, Math.sin(t * 63 + 2) * k * 0.5)); } return v; };
  function camRaw(t) {
    if (t < J.LP) { const c = camKeys(segKeys(t), t); c.fov *= 1 - 0.05 * punch(t, HITS); c.pos.add(shake(t)); return c; }
    return camKeys(LK, t - DUR);
  }

  // ================================================================ flights
  // slipper A, frame 1: slow motion, from just past your head straight at the lens (passes at ~2.3 s)
  const SA0 = v3(0.5, 1.28, 4.7), SA1 = v3(0.85, 1.42, 6.6);
  const slipA = (ht) => { const u = Math.max(0, (ht + 0.6) / 3.0) ** 1.8; const p = SA0.clone().lerp(SA1, u); return { p, rot: [0.6 + u * 2.2, 0.3 + u * 1.4, 0.2 + u * 3.0], vis: u < 1 }; };
  // slipper B: out of the door, around the left pillar, into the side of your head (5.95), then it drops
  const HEADY = (() => { placeH(0, { hip: HP, yaw: 0, arms: ARMS.rest, still: true }); return headOf(host); })();
  const SBP = [v3(0.25, 1.55, 0.7), v3(-0.6, 1.55, 1.6), v3(-1.6, 1.52, 2.15), v3(-1.85, 1.5, 2.85), v3(-1.2, 1.55, 3.45), v3(-0.2, 1.62, 3.75), HEADY.clone().add(v3(-SIDE * 0.37, 0.1, 0.06))];
  const SBREST = v3(0.9 - SIDE * 0.7, 0.012, 3.85);
  // the night throw: out of the lit door, wide right, then around into your forehead in the kennel (46.75)
  const HEADK = (() => { placeH(0, { hip: HPK, yaw: 0, floor: 0.06, sit: 0.0001, legsOut: true, arms: ARMS.hug, still: true }); return headOf(host); })();
  const SCP = [v3(0.25, 1.55, 0.7), v3(1.9, 1.7, 2.75), v3(1.3, 1.5, 4.8), v3(0.4, 1.2, 6.5), v3(-0.9, 1.0, 6.4), HEADK.clone().add(v3(0, 0.06, 0.24))];
  const SCREST = HPK.clone().add(v3(-0.3, 0.075, 0.95));

  // ================================================================ per-set updates
  let LBL = [];
  const label = (text, p, a, dy = -90) => { if (a > 0.01) LBL.push([text, p.clone(), a, dy]); };
  void label;
  const bonk = (sp, ht, t0, p) => { const v = popSpark(sp, ht, t0, 0.35); if (v) sp.position.copy(p); };

  // ---- the house (day and night)
  const EXH = [[-9, 'shock'], [2.45, 'nervous'], [3.0, 'sheepish'], [4.6, 'smug'], [5.55, 'worried'], [5.95, 'ohno'], [6.5, 'sad'],
    [11.78, 'worried'], [12.58, 'deadpan'], [14.17, 'shock'], [14.7, 'annoyed'], [15.87, 'shock'], [16.6, 'annoyed'], [19.24, 'ohno'], [19.9, 'sad'], [20.22, 'sad'], [20.98, 'ohno'],
    [21.4, 'sad'], [44.08, 'smug'], [45.8, 'shock'], [46.75, 'ohno'], [47.25, 'sheepish'], [47.9, 'smile']];
  const EXA = [[-9, 'annoyed'], [4.6, 'annoyed'], [5.95, 'smug'], [20.22, 'annoyed'], [44.08, 'annoyed'], [46.75, 'smug']];
  const EXD = [[6.4, 'deadpan'], [10.65, 'annoyed'], [11.4, 'deadpan']];
  const EXU = [[14.0, 'sly'], [15.13, 'smug'], [16.6, 'proud'], [17.38, 'proudChin'], [19.24, 'smug']];
  const RESTR = (() => { placeH(0, { hip: HP, yaw: 0, arms: ARMS.rest, still: true }); return handOf(host, 'R'); })();
  function armsHost(x) {
    if (x < 2.35) return ARMS.duck;
    if (x < 4.6) return ARMS.rest;
    if (x < 5.9) return ARMS.hips;
    if (x < 6.4) return ARMS.rest;
    if (x < J.W) return ARMS.rest;
    if (x < 16.6) return ARMS.rest;
    if (x < 19.2) return ARMS.hips;
    if (x < J.D) return ARMS.rest;
    if (x < 20.95) return ARMS.palms;
    if (x < J.N) return ARMS.rest;
    if (x < J.B) return ARMS.hug;
    if (x < 45.7) return ARMS.hug;
    if (x < 46.7) return ARMS.palms;
    return ARMS.hug;
  }
  function armsAmma(x) {
    if (x < 1.4) return ARMS.thrown;
    if (x < 2.9) return ARMS.hips;
    if (x < 4.6) return ARMS.windup;
    if (x < 5.6) return ARMS.thrown;
    if (x < J.D) return ARMS.hips;
    if (x < 20.4) return ARMS.windup;
    if (x < 20.5) return ARMS.thrown;
    if (x < 20.65) return ARMS.windup;
    if (x < 20.85) return ARMS.thrown;
    if (x < J.N) return ARMS.point;
    if (x < 45.2) return ARMS.hips;
    if (x < 45.72) return ARMS.windup;
    if (x < 46.6) return ARMS.thrown;
    return ARMS.hips;
  }
  const NPOPEN = (() => { placeD(0, { hip: DADP, yaw: -0.64, floor: VY + 0.512, sit: 0.0001, legsOut: true, lean: -0.12, arms: ARMS.rest, still: true }); return headOf(dad); })();
  function updHouse(t, ht, cam) {
    const night = isNight(ht);
    const segS = SJ.filter((j) => ht >= j.t).reduce((m, j) => Math.max(m, j.t), ht < 0 ? -1 : 0);
    // lights and the clock
    Hs.BULB.intensity = night ? 3.5 : 0; Hs.bulbM.emissiveIntensity = night ? 3 : 0; Hs.inL.intensity = night ? 5 : 6;
    const hr = night ? 9.2 : 10.15; Hs.CLK.H.rotation.z = -(hr / 12) * Math.PI * 2; Hs.CLK.M.rotation.z = -((hr % 1) + (ht > 12.58 && ht < J.D ? 0.17 : 0)) * Math.PI * 2; Hs.CLK.S.rotation.z = -t * Math.PI * 2 / 60;
    // ---------------- you
    let hip = HP, yaw = 0, floor = 0, sit = 0, legsOut = false, lookAt = cam.position.clone(), lean = 0, nod = 0, turn = 0, tilt = 0;
    let arms = filterArms(armsHost, ht, segS, 0.18);
    if (ht < J.T) {
      if (ht < 2.45) { lean = 0.32 * (1 - ease(ht, 2.2, 2.6)); nod = 0.35 * (1 - ease(ht, 2.2, 2.6)); lookAt = slipA(ht).p; }
      else if (ht < 4.6) { lookAt = AP.clone().add(v3(0, 1.4, 0)); turn = 0; yaw = -0.5 * ease(ht, 2.6, 3.1) * (1 - ease(ht, 4.2, 4.7)); }
      if (ht > 5.95) { tilt = -SIDE * 0.2 * Math.sin(Math.PI * ramp(ht, 5.95, 6.3)); nod = 0.08 * ease(ht, 5.95, 6.2); }
    } else if (ht < J.C) { lookAt = TC.clone().add(v3(0, 1.0, 0)); yaw = 0.6; }
    else if (ht < J.W) { lookAt = cam.position.clone(); nod = 0.06; }
    else if (ht < J.D) { hip = HPW; yaw = YAWW; lookAt = ht < 15.7 ? cam.position.clone() : AUP.clone().add(v3(0, 1.9, 0)); if (ht > 19.24) lookAt = CAR.position.clone().add(v3(0, 1, 0)); }
    else if (ht < J.N) { hip = HPD; yaw = YAWD; lookAt = AP.clone().add(v3(0, 1.4, 0)); }
    else { hip = HPK; yaw = 0; floor = 0.06; sit = 0.0001; legsOut = true; lean = -0.04; nod = 0.12;
      lookAt = ht < J.B ? cam.position.clone().add(v3(0, -0.3, 0)) : ht < 44.9 ? PLATE.position.clone() : ht < 46.75 ? (ht < 45.6 ? cam.position.clone() : SLA.position.clone()) : cam.position.clone();
      if (ht >= J.N2 && ht < 44.9) nod = 0.25;
      if (ht >= J.N2) nod = ht < 44.9 ? 0.25 : 0.05;
      if (ht > 46.75 && ht < 47.25) { tilt = 0.22 * Math.sin(Math.PI * ramp(ht, 46.75, 47.2)); nod = -0.12 * Math.sin(Math.PI * ramp(ht, 46.75, 47.2)); }
    }
    // rub your head after each bonk (IK)
    if ((ht > 6.0 && ht < J.T) || (ht > 47.0)) {
      const hd = (ht > 47.0 ? HEADK : HEADY).clone(); const tg = hd.clone().add(v3(-SIDE * 0.07, 0.1, 0.2)); tg.x += 0.012 * Math.sin(t * 14);
      const k = ht > 47.0 ? ease(ht, 47.0, 47.35) : ease(ht, 6.0, 6.3);
      if (ht > 47.0) { const base = hd.clone().add(v3(-SIDE * 0.25, -0.55, 0.22)); arms = { L: arms.L, R: { fk: [1.4, 0.3, 2.2, 0], grip: 0.4, target: base.lerp(tg, k), pole: hd.clone().add(v3(-SIDE * 0.6, -0.4, -0.3)) } }; }
      else arms = { L: arms.L, R: { fk: [1.4, 0.3, 2.2, 0], grip: 0.4, target: RESTR.clone().lerp(tg, k), pole: hd.clone().add(v3(-SIDE * 0.6, -0.4, -0.3)) } };
    }
    placeH(t, { hip, yaw, floor, sit, legsOut, expr: exprAt(EXH, ht), look: lookAt, arms, lean, nod, turn, tilt, energy: ht < 2.4 ? 0.3 : 1 });
    BUMP.visible = (ht > 5.95 && ht < J.N) || ht > 46.75; BUMP.scale.setScalar(Math.max(0.001, ht > 46.75 ? 1.25 * pop(ht, 46.75, 0.3) : pop(ht, 5.95, 0.3)));
    // the result sheet: in your right hand, held over your head, until you are banished
    SHEET.visible = ht < J.D;
    if (SHEET.visible) { const hd = handOf(host, 'R'); const hh = handOf(host, 'L'); SHEET.position.copy(hd).lerp(hh, ht < 2.45 ? 0.5 : 0).add(v3(0, ht < 2.45 ? 0.12 : -0.17, ht < 2.45 ? 0.02 : 0.06)); SHEET.rotation.set(ht < 2.45 ? -1.35 : -0.2, yaw, 0); }
    // ---------------- Amma
    const ammaOn = ht < J.N || ht >= 45.0;
    amma.root.visible = false;
    if (ammaOn) {
      let ay = 0; if (ht >= 20.9 && ht < J.N) ay = -0.29 * ease(ht, 20.85, 21.1);
      const aS = ht >= 44 ? J.N2 : segS;
      placeA(t, { hip: AP, yaw: ay, floor: VY + 0.01, expr: exprAt(EXA, ht), look: ht < 4.75 ? headOf(host) : ht < 5.95 ? SLB.position.clone() : ht < 45.7 ? headOf(host) : ht < 46.75 ? SLA.position.clone() : headOf(host), arms: filterArms(armsAmma, ht, aS, 0.2) });
    }
    // slippers
    const a = slipA(ht);
    // a held slipper sticks straight out of Amma's fist, away from her chest, so it never passes through her head or arm
    const holdSlipper = (S) => { const h = handOf(amma, 'R'); const ch = headOf(amma).add(v3(0, -0.4, 0)); const d = h.clone().sub(ch).normalize(); S.position.copy(h).addScaledVector(d, 0.185); S.quaternion.setFromUnitVectors(v3(0, 0, 1), d); };
    SLA.visible = false;
    if (ht < 2.6 && a.vis) { SLA.visible = true; SLA.position.copy(a.p); SLA.rotation.set(...a.rot); }
    if (ht >= 45.0) {
      SLA.visible = true;
      if (ht < 45.75) { holdSlipper(SLA); }
      else if (ht < 46.75) { const u = smooth(ramp(ht, 45.75, 46.75)) * 0.75 + ramp(ht, 45.75, 46.75) * 0.25; SLA.position.copy(catmull(SCP, u)); SLA.rotation.set(t * 9, t * 4, t * 2); }
      else { const u = ease(ht, 46.75, 47.25); const p0 = SCP[SCP.length - 1]; SLA.position.copy(catmull([p0, p0.clone().add(v3(0, 0.12, 0.3)), SCREST.clone().add(v3(0, 0.25, 0.05)), SCREST], u)); SLA.rotation.set(lerp(2, 0, u), 0.5, lerp(1, 0, u)); }
    }
    SLB.visible = ht < J.N;
    if (SLB.visible) {
      if (ht < 4.75) { holdSlipper(SLB); SLB.visible = ht > 2.8; }
      else if (ht < 5.95) { const u = ramp(ht, 4.75, 5.95); SLB.position.copy(catmull(SBP, u * 0.85 + smooth(u) * 0.15)); SLB.rotation.set(0.3, t * 7, 0.4 * Math.sin(t * 5)); }
      else { const u = ease(ht, 5.95, 6.35); const p0 = SBP[SBP.length - 1]; SLB.position.copy(p0.clone().lerp(SBREST, u)); SLB.position.y = lerp(p0.y, SBREST.y, u * u) + 0.15 * Math.sin(Math.PI * u); SLB.rotation.set(0, 0.8 + u * 2, 0); }
    }
    bonk(SPK[0], ht, 5.95, SBP[SBP.length - 1]); bonk(SPK[1], ht, 46.75, SCP[SCP.length - 1]);
    // ---------------- Thaththa (day only)
    dad.root.visible = false; NP.g.visible = false;
    if (!night && ht < J.N) {
      // the newspaper: open in front of his face, folded 8.65-10.8 (slowly), lowered to his lap 10.6-11.5
      const fk = ease(ht, 8.65, 10.8), low = ease(ht, 10.4, 11.4);
      NP.fold(fk);
      const c = NPOPEN.clone().addScaledVector(DADF, 0.43 - 0.08 * low).add(v3(0, -0.06 - 0.4 * low, 0)).addScaledVector(v3(Math.cos(-0.64), 0, -Math.sin(-0.64)), 0.15 * fk);   // the folded half stays centred on him
      NP.g.position.copy(c); NP.g.rotation.set(0.12 + 0.9 * low, -0.64, 0, 'YXZ'); NP.g.visible = true; NP.g.updateMatrixWorld(true);
      const eA = NP.R.localToWorld(v3(0.27 - 0.14 * Math.sin(Math.PI * fk), -0.02, 0)), eB = NP.L.localToWorld(v3(-0.27, -0.02, 0));
      // the hand on the +x side (paper local) holds the folding page
      const left = SIDE > 0 ? eA : eB, right = SIDE > 0 ? eB : eA;
      const hd = NPOPEN;
      const darms = { L: { fk: [0.9, 0.3, 1.6, 0], grip: 0.85, target: left, pole: hd.clone().add(v3(0, -0.8, 0)).addScaledVector(DADF, -0.3) }, R: { fk: [0.9, 0.3, 1.6, 0], grip: 0.85, target: right, pole: hd.clone().add(v3(0, -0.8, 0)).addScaledVector(DADF, -0.3) } };
      GRIP.push(['Thaththa', dad, 'L', left], ['Thaththa', dad, 'R', right]);
      placeD(t, { hip: DADP, yaw: -0.64, floor: VY + 0.512, sit: 0.0001, legsOut: true, expr: exprAt(EXD, ht), look: ht < 10.6 ? NP.g.position.clone() : cam.position.clone(), arms: darms, energy: 0.5, nod: ht < 10.4 ? 0.05 : 0, lean: -0.12 });
    }
    // ---------------- the aunty (the wall shot)
    aunty.root.visible = false; BINO.visible = false; FRAME.visible = false;
    if (!night && ht >= 13.5 && ht < J.N) {
      const up = ease(ht, 13.95, 14.25);
      const hip2 = AUP0.clone().lerp(AUP, up), fl = 0.45 * up;
      const pre = { hip: hip2, yaw: -Math.PI / 2, floor: fl, expr: exprAt(EXU, ht), look: headOf(host), arms: ARMS.rest, energy: 0.9 };
      placeU(t, pre);
      const hd = headOf(aunty); const F = v3(-1, 0, 0);
      let uarms = ARMS.rest;
      if (ht < 16.45) {
        BINO.visible = true; BINO.position.copy(hd).addScaledVector(F, 0.2).add(v3(0, 0.01 - 0.6 * ease(ht, 16.15, 16.45), 0)); BINO.rotation.set(0, -Math.PI / 2, 0);
        const sL = BINO.localToWorld(v3(-0.085, -0.01, -0.02)), sR = BINO.localToWorld(v3(0.085, -0.01, -0.02));
        const l = SIDE > 0 ? sR : sL, r = SIDE > 0 ? sL : sR;
        uarms = { L: { fk: [1.4, 0.3, 2.2, 0], grip: 0.85, target: l, pole: hd.clone().add(v3(0.3, -0.6, 0)) }, R: { fk: [1.4, 0.3, 2.2, 0], grip: 0.85, target: r, pole: hd.clone().add(v3(0.3, -0.6, 0)) } };
        GRIP.push(['the aunty', aunty, 'L', l], ['the aunty', aunty, 'R', r]);
      } else {
        const k = ease(ht, 16.45, 16.9), kp = pop(ht, 16.85, 0.35);
        FRAME.visible = true; FRAME.position.copy(hd).add(v3(-0.22, lerp(-0.54, 0.25, k) + 0.04 * kp + 0.015 * Math.sin(t * 5), 0)); FRAME.rotation.set(0, -1.25, 0.04 * Math.sin(t * 3.1)); FRAME.scale.setScalar(1);
        const sL = FRAME.localToWorld(v3(-0.205, -0.04, 0)), sR = FRAME.localToWorld(v3(0.205, -0.04, 0));
        const l = SIDE > 0 ? sR : sL, r = SIDE > 0 ? sL : sR;
        const pl = (q) => q.clone().add(v3(0.25, -0.45, Math.sign(q.z - hd.z) * 0.45));
        uarms = { L: { fk: [0.9, 0.3, 1.4, 0], grip: 0.85, target: l, pole: pl(l) }, R: { fk: [0.9, 0.3, 1.4, 0], grip: 0.85, target: r, pole: pl(r) } };
        GRIP.push(['the aunty', aunty, 'L', l], ['the aunty', aunty, 'R', r]);
      }
      placeU(t, { ...pre, arms: uarms, look: ht < 16.4 ? headOf(host) : cam.position.clone() });
    }
    // ---------------- the car (19.24) and its sparkle
    CAR.visible = !night && ht > 18.4 && ht < J.N;
    if (CAR.visible) { const u = ease(ht, 18.4, 19.24); CAR.position.set(7.35, 0, lerp(16, 6.2, u)); }
    { const v = popSpark(SPK[2], ht, 19.3, 0.9); if (v) SPK[2].position.set(7.35, 1.75, 4.0); }
    // ---------------- the pillow and the bag (out of the door), then by the kennel at night
    PIL.visible = ht >= 20.28 && ht < 44.08 ? ht < J.B : false;
    if (PIL.visible) {
      if (ht < J.N) { const u = ramp(ht, 20.28, 20.78); const a2 = v3(0.1, 1.35, 0.95), b2 = v3(0.45, 0.09, 3.75); const p = a2.clone().lerp(b2, u); p.y = lerp(a2.y, b2.y, u) + 1.1 * Math.sin(Math.PI * u) * (1 - u * 0.3); if (u >= 1) p.y = b2.y; PIL.position.copy(p); PIL.rotation.set(0.3 * (1 - u), u * 3.2, 0.25 * Math.sin(u * 7) * (1 - u)); }
      else { PIL.position.copy(HPK).add(v3(-0.45, 0.165, 0.0)); PIL.rotation.set(0, 1.45, 0); PIL.scale.setScalar(0.8); }
    }
    BAG.visible = ht >= 20.5 && (ht < J.B || ht >= J.N2);
    if (BAG.visible) {
      if (ht < J.N) { const u = ramp(ht, 20.5, 21.0); const a2 = v3(0.15, 1.35, 0.95), b2 = v3(-0.35, 0.2, 4.15); const p = a2.clone().lerp(b2, u); p.y = lerp(a2.y, b2.y, u) + 1.2 * Math.sin(Math.PI * u); if (u >= 1) p.y = b2.y + 0.05 * Math.max(0, Math.sin((ht - 21.0) * 18)) * Math.exp(-(ht - 21.0) * 8); BAG.position.copy(p); BAG.rotation.set(0.4 * Math.sin(u * 9) * (1 - u), u * 4.5, 0); }
      else { BAG.position.copy(KP).add(v3(1.05, 0.2, 0.75)); BAG.rotation.set(0, -0.5, 0.1); }
    }
    // ---------------- dinner (night 2): the plate slides into the kennel
    PLATE.visible = ht >= 44.3;
    if (PLATE.visible) { const u = ease(ht, 44.35, 44.9); PLATE.position.copy(v3(-0.4, 0.003, 7.2).lerp(HPK.clone().add(v3(0.4, 0.063, 0.68)), u)); PLATE.position.y = lerp(0.003, 0.064, smooth(ramp(u, 0.55, 0.7))); PLATE.rotation.set(0, u * 2.4, 0); }
    // focus
    const C = [];
    if (ht < 2.3) C.push(['the slipper', SLA.position.clone(), SLA, 0.9]);
    else if (ht < 4.75) C.push(['Amma', headOf(amma), amma.root]);
    else if (ht < 5.9) C.push(['the slipper', SLB.position.clone(), SLB]);
    else if (ht < J.T) C.push(['you', headOf(host), host.root]);
    else if (ht < J.C) C.push(['Thaththa', ht < 10.6 ? NP.g.position.clone() : headOf(dad), dad.root]);
    else if (ht < J.W) C.push(['you', headOf(host), host.root]);
    else if (ht < J.D) C.push(ht < 13.9 ? ['you', headOf(host), host.root] : ht < 19.2 ? ['the aunty', headOf(aunty), aunty.root] : ['the car', CAR.position.clone().add(v3(0, 1, 0)), CAR]);
    else if (ht < J.N) C.push(['Amma', headOf(amma), amma.root], ['the pillow', PIL.position.clone(), PIL]);
    else if (ht < 45.5 || ht > 46.5) C.push(['you', headOf(host), host.root]);
    else C.push(['Amma', headOf(amma), amma.root]);
    const fp = C[0][1];
    return { focus: C, fd: cam.position.distanceTo(fp) };
  }
  // ---- R (the bedroom): the dog, asleep on your pillow; one eye opens at "twist"
  const eyes = []; R.DOG.head.traverse((m) => { if (m.isMesh && m.geometry.type === 'TorusGeometry') eyes.push(m); });
  const OPEN = mesh(R.DOG.head, new THREE.SphereGeometry(0.014, 12, 10), new THREE.MeshPhysicalMaterial({ color: '#2a1608', roughness: 0.1, clearcoat: 1 }), [SIDE * 0.045, 0.03, 0.096], { cast: false }); OPEN.visible = false;
  function updBed(t, ht, cam) {
    const br = Math.sin(t * 1.6); R.DOG.head.rotation.set(0.04 * br, 0, 0); R.DOG.g.scale.set(1, 1 + 0.01 * br, 1);
    const o = ease(ht, 25.6, 25.75) * (1 - ease(ht, 26.2, 26.3));
    OPEN.visible = o > 0.05; OPEN.scale.set(1, Math.max(0.05, o), 1); eyes.forEach((e) => { e.visible = !(o > 0.05 && Math.sign(e.position.x) === SIDE); });
    if (ht > 25.6) R.DOG.head.rotation.y = 0.12 * ease(ht, 25.6, 25.9);
    const p = R.DOG.head.getWorldPosition(v3());
    return { focus: [['the dog', p, R.DOG.g, 0.85]], fd: cam.position.distanceTo(p) };
  }
  // ---- X (the exam hall)
  const HPX = Xw(0, 0, 1.15);
  const EXX = [[26.35, 'smile'], [27.16, 'neutral'], [29.0, 'shock'], [31.66, 'worried'], [36.2, 'smile'], [37.6, 'shock'], [39.6, 'sly'], [40.85, 'smug'], [42.24, 'proud'], [43.18, 'excited']];
  function armsHall(x) { if (x < 40.6) return ARMS.rest; if (x < 42.0) return ARMS.shrug; if (x < 43.0) return ARMS.palms; return ARMS.upOne; }
  function updHall(t, ht, cam) {
    X.FANS.forEach((f, i) => { f.rotation.y = t * 5 + i; });
    const red = ease(ht, 31.66, 32.1), green = ease(ht, 36.2, 36.6), cull = ease(ht, 37.6, 38.0) * 0.82, gold = ease(ht, 37.6, 38.0);
    X.state(red, green, cull, gold);
    placeH(t, { hip: HPX, yaw: 0, expr: exprAt(EXX, ht), look: ht > 29 && ht < 39.6 ? Xw(0, 1.0, -14) : cam.position.clone(), arms: filterArms(armsHall, ht, J.X, 0.18), turn: 0 });
    const p = headOf(host);
    const far = cam.position.y > 3.5;
    return far ? { focus: [['the hall', Xw(0, 0.8, -14), null, 0.85]], fd: cam.position.distanceTo(Xw(0, 0.8, -10)) } : { focus: [['you', p, host.root]], fd: cam.position.distanceTo(p) };
  }

  // ================================================================ lights per set
  const FOG = { day: new THREE.FogExp2('#e4ecf2', 0.006), night: new THREE.FogExp2('#0a1020', 0.03), hall: new THREE.FogExp2('#e8e2d4', 0.005) };
  function lights(set, t, ht) {
    rim.intensity = 0; scene.backgroundIntensity = 1; scene.backgroundBlurriness = 0; scene.backgroundRotation.set(0, 0, 0); scene.environmentRotation.set(0, 0, 0);
    if (set === 'H' && !isNight(ht)) {
      scene.background = PH.sky_day; scene.backgroundRotation.set(0, 0.8, 0); scene.environment = ENV.day; scene.environmentRotation.set(0, 0.8, 0); scene.environmentIntensity = 0.7; scene.fog = FOG.day;
      hemi.color.set('#fff4e0'); hemi.groundColor.set('#6a4a30'); hemi.intensity = 0.35;
      placeDir(key, Hw(9, 13, 11), Hw(1.5, 0.8, 3.5), 9, 1, 50); key.intensity = 3.4; key.color.set('#fff0d8');
      placeDir(fill, Hw(-6, 4, 8), Hw(1, 1.2, 3)); fill.intensity = 0.45; fill.color.set('#c8d8ff');
    } else if (set === 'H') {
      scene.background = new THREE.Color('#060a16'); scene.environment = ENV.dusk; scene.environmentIntensity = 0.08; scene.fog = FOG.night;
      hemi.color.set('#5a6a9a'); hemi.groundColor.set('#141018'); hemi.intensity = 0.22;
      placeDir(key, Hw(-6, 9, 10), Hw(-1.2, 0.6, 5), 6, 1, 40); key.intensity = 0.7; key.color.set('#9ab4ff');
      placeDir(fill, Hw(2, 2, 10), Hw(-1.4, 0.8, 5)); fill.intensity = 0.25; fill.color.set('#ffc890');
    } else if (set === 'R') {
      scene.background = new THREE.Color('#05070c'); scene.environment = ENV.dusk; scene.environmentIntensity = 0.06; scene.fog = null;
      hemi.color.set('#5a6a9a'); hemi.groundColor.set('#1a1820'); hemi.intensity = 0.25;
      placeDir(key, Rw(-3.5, 2.6, -0.4), Rw(0, 0.8, -1.2), 4); key.intensity = 0.0;
      placeDir(fill, Rw(1, 2, 2), Rw(0, 1, -1.4)); fill.intensity = 0.22; fill.color.set('#6a7ab0');
    } else {
      scene.background = new THREE.Color('#f4f0e6'); scene.environment = ENV.day; scene.environmentIntensity = 0.55; scene.fog = FOG.hall;
      hemi.color.set('#fffaf0'); hemi.groundColor.set('#8a8070'); hemi.intensity = 0.55;
      placeDir(key, Xw(14, 8, -6), Xw(0, 0, -12), 22, 1, 60); key.intensity = 2.2; key.color.set('#fff4e4');
      placeDir(fill, Xw(-10, 6, 6), Xw(0, 1, -6)); fill.intensity = 0.6; fill.color.set('#e0ecff');
    }
  }

  function update(t, camera) {
    GRIP.length = 0;
    const ht = t >= J.LP ? t - DUR : t;
    const set = setOf(ht);
    for (const k of SETK) SETS[k].visible = k === set;
    for (const h of [host, amma, dad, aunty]) h.root.visible = false;
    for (const p of [SLA, SLB, SHEET, NP.g, BINO, FRAME, BAG, PIL, PLATE, BUMP, CAR]) p.visible = false;
    LBL = [];
    camera.updateMatrixWorld(true);
    lights(set, t, ht);
    let r;
    if (set === 'H') r = updHouse(t, ht, camera);
    else if (set === 'R') r = updBed(t, ht, camera);
    else r = updHall(t, ht, camera);
    if (set !== 'H') SPK.forEach((s) => { s.visible = false; });
    const actors = [];
    if (host.root.visible) actors.push(['you', host.root, { air: false }]);
    if (amma.root.visible) actors.push(['Amma', amma.root, { air: false }]);
    if (dad.root.visible) actors.push(['Thaththa', dad.root, { air: false }]);
    if (aunty.root.visible && ht > 14.35) actors.push(['the aunty', aunty.root, { air: false }]);
    // moving props: nothing may pass through anything (held props touching their holder's hand are listed as HELD)
    for (const o of [SLA, SLB, SHEET, NP.g, BINO, FRAME, BAG, PIL, PLATE]) o.userData.prop = true;   // held props: a hand on them is a GRIP
    for (const [n, o] of [['slipper A', SLA], ['slipper B', SLB], ['the sheet', SHEET], ['the newspaper', NP.g], ['the binoculars', BINO], ['the frame', FRAME], ['the bag', BAG], ['the pillow', PIL], ['the plate', PLATE], ['the car', CAR]]) if (o.visible) actors.push([n, o, { air: true }]);
    window.__cam = camera;
    const ik = GRIP.filter(([, A]) => A.root.visible).map(([n, A, sd, q]) => [n, sd, handOf(A, sd).distanceTo(q)]).filter((e) => e[2] > 0.05).map(([n, sd, d]) => `${n} ${sd} hand misses its prop by ${(d * 100).toFixed(0)} cm`);
    return { subjects: [], focus: r.focus, focusDist: r.fd, actors, ik };
  }

  // ================================================================ the 2D overlay
  const FONT = (px) => `900 ${px}px Inter, "Noto Color Emoji"`;
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const STY = { fact: ['#14213d', '#ffd23a'], bad: ['#ff3b4e', '#ffffff'], ok: ['#1fbf6a', '#ffffff'], gold: ['#d8a020', '#ffffff'], dark: ['rgba(10,12,16,0.78)', '#ffffff'] };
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
    [13.0, 14.1, '⏱ 10 MINUTES LATER', 'fact', { px: 60, y: 0.9 }],
    [19.3, 20.1, '+ A CAR 🚗', 'gold', { px: 64, y: 0.9 }],
    [20.98, 21.35, 'BANISHED', 'bad', { px: 72, y: 0.9 }],
    [31.66, 34.5, '≈ 96,000', 'bad', { px: 70, sub: "DIDN'T QUALIFY FOR UNIVERSITY" }],
    [34.6, 36.15, '≈ 1 IN 3', 'bad', { px: 76, sub: "DIDN'T QUALIFY" }],
    [37.27, 39.55, '≈ 1 IN 4', 'gold', { px: 76, sub: 'OF THOSE WHO PASS GET A STATE UNI SEAT' }],
    [40.9, 43.0, '👍 IF YOU\'D SIT IT AGAIN', 'ok', { px: 56, y: 0.8 }],
    [43.18, 44.0, 'UP TO 3 TRIES', 'fact', { px: 66, y: 0.8 }],
    [47.4, 48.85, '👇 TELL US', 'fact', { px: 64, y: 0.8 }],
  ];
  function overlay(g, t, W2, H2) {
    const ht = t >= J.LP ? t - DUR : t;
    const Y = H2 * 0.62;
    // the counter: 0 -> 269,613 (from "2023" to "sat it")
    if (ht > 27.0 && ht < 31.5) {
      const v = Math.round(269613 * smooth(ramp(ht, 27.16, 29.95)));
      const s = pop(ht, 27.0, 0.25) * (1 - ease(ht, 31.2, 31.5));
      g.save(); g.translate(W2 / 2, H2 * 0.62); g.scale(s, s);
      g.font = FONT(150); g.textAlign = 'center'; g.textBaseline = 'middle';
      const txt = v.toLocaleString('en-US'); g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = '#000'; g.strokeText(txt, 0, 0); g.fillStyle = ht >= 29.95 ? '#ffd23a' : '#ffffff'; g.fillText(txt, 0, 0);
      g.font = FONT(46); g.lineWidth = 12; g.strokeText('SAT THE 2023 A/L', 0, 110); g.fillStyle = '#ffd23a'; g.fillText('SAT THE 2023 A/L', 0, 110);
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
    exposure: (t) => { const ht = t >= J.LP ? t - DUR : t; const s = setOf(ht); return s === 'H' ? (isNight(ht) ? 1.15 : 1.0) : s === 'R' ? 1.9 : 0.82; },
    bloom: (t) => { const ht = t >= J.LP ? t - DUR : t; return setOf(ht) === 'X' ? [0.85, 0.55, 0.5] : [1.2, 0.3, 0.5]; },
    post: (t) => { const ht = t >= J.LP ? t - DUR : t; const s = setOf(ht); const slow = s === 'H' && ht < 2.4; return { thermal: 0, warp: 0, glare: 0, sat: 1.08, aperture: slow ? 0.0016 : s === 'X' ? (ht > 27.5 && ht < 41 ? 0.0003 : 0.0012) : s === 'R' ? 0.0022 : 0.0013 }; },
    vignette: 0.2,
    title: null,
    cta: null,
    hilite: new Set(['FAILED', 'ADVANCED', 'LEVEL', 'EXAM', 'AMMA', 'SLIPPER', 'CORNERS', 'THATHTHA', 'NOTHING', 'NEWSPAPER', 'SLOWLY', 'WORSE', 'TEN', 'MINUTES', 'AUNTY', 'KNOWS', 'BEFORE', 'THREE', "A'S", 'CAR', 'BANISHED', 'DOG', 'HOUSE', 'ROOM', 'TWIST', '2023', 'SEVENTY', 'THOUSAND', 'NINETY-SIX', 'ONE', 'FOUR', 'SEAT', 'MOST', 'ANYWAY', 'AGAIN', 'TIMES', 'OTHER']),
  };
}
