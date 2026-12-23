// "I Dropped My Watermelon": episode 23 (vertical Short, 49.23 s, the creator's own voice, loops).
// A comic break-in that travels through the body. Places, joined only inside whips, white flashes or dark dips:
//   K kitchen (real size)  F the floor at germ size  M mouth  S stomach  G gut stadium  X the way out + bathroom door
// The loop has no flash: the second slice squirts out of your hands and lands exactly on frame 1.
// Everything is a pure function of t. The slice, the germs and the stadium are a cartoon; the tags carry the facts.
import * as THREE from 'three';
import { v3, lerp, smooth, ramp, clamp, mesh } from './core.js';
import { makeHuman, exprAt, PRESETS } from './human.js';
import { idle, saccade, armsJitter } from './alive.js';
import { PH } from './ph.js';
import { makeGerm, makeGary, MOODS, moodAt, makeSuitcase, makeUmbrella, makeStopwatch, makeGummy, makeSandwich, makeCup, makeSlice, phys } from './wm/germs.js';
import { buildKitchen, buildFloor, buildMouth, buildStomach, buildGut, buildExit, juiceBlob, juiceMat, dropField } from './wm/sets.js';
import { makeSpark, popSpark } from './mq/props.js';

const J = { F: 3.80, B: 12.85, M: 14.22, S: 17.74, G: 22.68, L: 26.92, X: 35.42, D: 37.10, K2: 38.66, K3: 44.86 };
const SJ = [
  { t: J.F, kind: 'white', pre: 0.16, post: 0.26 },
  { t: J.B, kind: 'whip', dir: 0 },
  { t: J.M, kind: 'dark', pre: 0.18, post: 0.26 },
  { t: J.S, kind: 'whip', dir: Math.PI / 2 },
  { t: J.G, kind: 'dark', pre: 0.20, post: 0.30 },
  { t: J.L, kind: 'dark', pre: 0.10, post: 0.14 },
  { t: J.X, kind: 'whip', dir: Math.PI / 2 },
  { t: J.D, kind: 'white', pre: 0.16, post: 0.28 },
  { t: J.K2, kind: 'dark', pre: 0.18, post: 0.26 },
  { t: J.K3, kind: 'whip', dir: Math.PI },
];
export const JOINS = [];
export const BEATS = [
  [0, 'frame 1: the slice smacks the tiles, juice flying, you freeze'], [0.45, 'it flops flat and the puddle spreads'], [1.35, 'you look left'], [2.05, 'you look right'], [2.75, 'guilty grin to camera'], [3.30, 'the camera dives at the slice'],
  [3.80, 'white: the floor at germ size'], [4.6, 'climbers haul themselves up the red cliff'], [5.6, 'one looks back at us'], [6.2, 'the stopwatch, running'], [7.15, 'it stops at 0.8'], [7.9, 'IT CAN START IN UNDER 1 SECOND tag'],
  [8.45, 'a wave of juice, germs surfing on seeds'], [9.4, 'the camera races along with them'], [10.2, 'the gummy sweet: one bored germ'], [10.45, 'WORST / BEST tag'],
  [11.47, 'Gary, back to us, turns round'], [12.1, 'he waves'], [12.85, 'whip: you lift the slice, Gary on board'], [13.55, 'bite'], [13.8, 'push into the mouth'],
  [14.22, 'dark: the mouth'], [14.9, 'the spit starts to fall'], [15.35, 'pop'], [15.75, 'pop'], [16.1, 'pop, pop'], [16.4, 'Gary opens an umbrella'], [17.1, 'the flood carries him off'],
  [17.74, 'whip: down the slide into the stomach'], [18.35, 'a germ splashes in'], [18.85, 'another'], [19.55, 'Gary splashes in'], [20.3, 'only empty hoodies float'], [21.3, 'stillness'], [21.70, 'a hand grabs the edge'], [22.15, 'Gary pulls himself up'],
  [22.68, 'dark: the doors'], [23.2, 'they swing open on golden light'], [24.2, 'Gary walks in'], [25.05, 'the suitcase drops'], [25.75, 'arms wide'], [26.4, 'bliss'],
  [26.92, 'dark: the lights slam on, a packed stadium'], [27.5, 'second bank of lights: thousands of eyes'], [28.3, 'his arms sink'], [28.75, 'SEATS LEFT 0 board'],
  [29.30, 'down to the front row'], [30.2, 'a bag on the seat, heads shake'], [31.0, 'he tries the next one'], [31.95, 'another bag lands on it'],
  [32.95, 'he sits on his case with a sandwich'], [33.55, 'gone in one bite'], [34.3, 'a fizzing cup'], [34.95, 'he drinks, he turns purple'],
  [35.42, 'whip: the slide out'], [36.2, 'round and round'], [37.10, 'white: the bathroom door closing'], [37.75, 'a toilet roll escapes'], [38.05, 'slam, flush'],
  [38.66, 'dark: you on the kitchen floor'], [39.5, 'a window opens in your belly'], [40.4, 'they cheer'], [41.5, 'you grin'], [42.41, 'Gary pops up in a seat'], [43.0, 'gurgle: your face drops'], [43.6, 'SOME GERMS DO GET THROUGH tag'],
  [44.86, 'whip: a second slice'], [46.0, 'you eye it'], [46.9, 'the comment prompt'], [47.9, 'it starts to slip'], [48.65, 'it squirts out of your hands'], [49.2, 'lands: frame 1'],
];
const SETK = ['K', 'F', 'M', 'S', 'G', 'X'];
const O = { K: v3(0, 0, 0), F: v3(5000, 0, 0), M: v3(-5000, 0, 0), S: v3(0, 0, 5000), G: v3(0, 0, -5000), X: v3(10000, 0, 0) };
const setOf = (h) => (h < J.F ? 'K' : h < J.B ? 'F' : h < J.M ? 'K' : h < J.S ? 'M' : h < J.G ? 'S' : h < J.X ? 'G' : h < J.K2 ? 'X' : 'K');
const D2R = Math.PI / 180;
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
const ease = (t, a, b) => smooth(ramp(t, a, b));

export function buildWorld(renderer, EVENTS, LINES) {
  const DUR = EVENTS.scene_end; void LINES;
  JOINS.length = 0; JOINS.push(...SJ);
  const scene = new THREE.Scene();
  const SETS = {}; const mk = (k) => { const g = new THREE.Group(); g.position.copy(O[k]); scene.add(g); SETS[k] = g; return g; };
  const hemi = new THREE.HemisphereLight('#fff4e4', '#6a5a48', 0.5); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff0dc', 2.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0002; key.shadow.radius = 2; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#b9d0ff', 0); scene.add(rim, rim.target);
  const fill = new THREE.DirectionalLight('#b9d0ff', 0.4); scene.add(fill, fill.target);
  const lamp = new THREE.PointLight('#ffffff', 0, 60, 2); scene.add(lamp);
  const placeDir = (L, pos, tgt, ext = 4, near = 0.05, far = 60, nb = 0.01) => { L.position.copy(pos); L.target.position.copy(tgt); L.target.updateMatrixWorld(); if (L.castShadow) { L.shadow.normalBias = nb; Object.assign(L.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near, far }); L.shadow.camera.updateProjectionMatrix(); } };
  const pm = new THREE.PMREMGenerator(renderer); const ENV = {}; for (const k of ['dawn', 'arctic', 'day']) ENV[k] = pm.fromEquirectangular(PH[`sky_${k}`]).texture; pm.dispose();

  // ================================================================ the host (look unchanged)
  const host = makeHuman(PRESETS.host, 7); scene.add(host.root); host.root.rotation.order = 'YXZ';
  // ep 23: the window sky and the back light turned the bare forearms white. A less shiny copy of the skin for the arms only; same colour, face untouched.
  { const seen = new Map(); for (const k of ['L', 'R']) host.arms[k].sh.traverse((o) => { const m = o.material; if (!o.isMesh || !m || !m.isMeshPhysicalMaterial || !m.sheen) return;
    if (!seen.has(m)) { const c = m.clone(); c.specularIntensity = 0.25; c.clearcoat = 0; c.sheen = 0; seen.set(m, c); } o.material = seen.get(m); }); }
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
  const mouthW = () => host.head.localToWorld(v3(0, -0.045, 0.118));

  // ================================================================ the sets
  const Ks = buildKitchen(mk('K')), Fs = buildFloor(mk('F')), Ms = buildMouth(mk('M')), Ss = buildStomach(mk('S')), Gs = buildGut(mk('G')), Xs = buildExit(mk('X'));
  const W = (k, x, y, z) => O[k].clone().add(v3(x, y, z));
  const put = (o, k, x, y, z, ry = 0, s = null) => { if (o.parent !== SETS[k]) SETS[k].add(o); o.position.set(x, y, z); o.rotation.set(0, ry, 0); if (s) o.scale.setScalar(s); o.visible = true; };

  // ---------------------------------------------------------------- K props
  const R = 0.24, HALF = 0.55, TH = 0.026;
  const SL = makeSlice(R, TH, HALF); SETS.K.add(SL);
  const BIT = makeSlice(R, TH, HALF, true); SETS.K.add(BIT);           // the eaten one, beside you at the end
  const LAND = v3(0.17, 0, 1.76);
  const corners = [v3(0, 0, 0), v3(Math.sin(HALF) * R, Math.cos(HALF) * R, 0), v3(-Math.sin(HALF) * R, Math.cos(HALF) * R, 0), v3(0, R, 0)];
  const KP = mesh(SETS.K, juiceBlob(0.17, 0.12, 2, 0.35, 0.0022), juiceMat({ opacity: 0.8 }), [LAND.x - 0.10, 0.0012, LAND.z + 0.07], { cast: false }); KP.userData.noOcclude = true;
  const KD = dropField(130, 0.0085, '#e8142e'); SETS.K.add(KD);
  const kd = Array.from({ length: 130 }, (_, i) => { const h = (k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }; const a = h(1) * 6.283, sp = 0.35 + 1.3 * h(2); return { vx: Math.cos(a) * sp, vz: Math.sin(a) * sp * 0.8, vy: 0.9 + 2.4 * h(3), s: 0.45 + 1.2 * h(4) ** 2, ox: (h(5) - 0.5) * 0.16 }; });
  const HPK = v3(-0.06, 0, -0.40), HPF = v3(-0.22, 0, -0.60);
  const KG = makeGary(); SETS.K.add(KG.g); KG.g.traverse((m) => { m.userData.prop = true; });

  // ---------------------------------------------------------------- F: climbers, surfers, the stopwatch, the gummy, Gary
  const CL = [['#a6d94a', '#ff8a1f', 21], ['#7cc84a', '#ffd23a', 22], ['#c2dc4e', '#ff5a6a', 23]].map(([c, h, s]) => makeGerm({ color: c, helmet: h, seed: s }));
  const TOPG = makeGerm({ color: '#8fd14a', helmet: '#38c0ff', seed: 24 });
  const SF = [['#b4e04a', 31], ['#86c83e', 32], ['#d2dc48', 33]].map(([c, s]) => { const q = makeGerm({ color: c, seed: s }); q.board = mesh(q.g, new THREE.SphereGeometry(1, 28, 16).scale(0.34, 0.10, 0.95), Fs.sd, [0, -0.05, 0]); return q; });
  const SW = makeStopwatch(); const TIMER = makeGerm({ color: '#9ccc3c', helmet: '#ffffff', seed: 41 });
  const GUM = makeGummy(); put(GUM, 'F', 12.0, 0, -0.7, -0.25, 1.25); const LON = makeGerm({ color: '#a2cf4a', seed: 42 });
  const GF = makeGary(), CF = makeSuitcase(); const PALS = [['#86c83e', '#7a7f88', 43], ['#b4d84a', '#c94f7a', 44]].map(([c, h, s]) => makeGerm({ color: c, hoodie: h, seed: s }));

  // ---------------------------------------------------------------- M: Gary's friends pop, the umbrella
  const FR = [[-1.75, -0.7, '#86c83e', '#7a7f88', 15.35], [1.65, -0.5, '#b4d84a', '#e0a02a', 15.75], [-0.95, -2.4, '#a0d050', '#5a8f5a', 16.10], [0.80, -2.3, '#90c848', '#c94f7a', 16.22], [2.75, 0.5, '#c0dc54', '#8a5ac0', 16.62], [-2.6, 0.7, '#98cc40', '#d85a3a', 16.95]].map(([x, z, c, h, tp], i) => { const q = makeGerm({ color: c, hoodie: h, seed: 50 + i }); const sp = makeSpark(); scene.add(sp); sp.visible = false; const bits = dropField(16, 0.075, phys(h, { roughness: 0.8 })); SETS.M.add(bits); return { q, x, z, tp, sp, bits }; });
  const GM = makeGary(), UM = makeUmbrella();
  // ---------------------------------------------------------------- S: sliders, Gary on the ledge
  const SG = [['#86c83e', '#7a7f88', 18.35], ['#b4d84a', '#c94f7a', 18.85]].map(([c, h, tp], i) => ({ q: makeGerm({ color: c, hoodie: h, seed: 60 + i }), tp }));
  const GS = makeGary(), CS = makeSuitcase(); const SPL = dropField(90, 0.09, '#a8f03a'); SETS.S.add(SPL);
  // ---------------------------------------------------------------- G: Gary, the front row, the thieves
  const GG = makeGary(), CG = makeSuitcase();
  const RC = ['#ff8f6b', '#c77dff', '#ffb84d', '#6fd6c9', '#ff6f91', '#f7d154', '#b08cff', '#ff9d5c', '#7fd0ff'];
  const mid = Gs.hero.map(({ s }) => s).sort((a, b) => a.a - b.a); const E1 = Math.floor(mid.length / 2) - 1, E2 = E1 + 2;         // the two seats with nobody in them
  const HER = mid.map((s, i) => (i === E1 || i === E2 ? { s, bag: true } : { s, q: makeGerm({ color: RC[i % RC.length], seed: 70 + i, nubs: 0 }) }));
  const mkBag = (c, d) => { const g = new THREE.Group(); const m = phys(c, { roughness: 0.55, clearcoat: 0.3 }), k = phys(d, { roughness: 0.6 }); mesh(g, new THREE.SphereGeometry(1, 32, 22).scale(0.36, 0.27, 0.23), m, [0, 0.26, 0]); mesh(g, new THREE.CylinderGeometry(0.27, 0.31, 0.12, 30).scale(1, 1, 0.68), k, [0, 0.45, 0]); mesh(g, new THREE.TorusGeometry(0.18, 0.026, 10, 30, Math.PI), k, [0, 0.50, 0]); mesh(g, new THREE.SphereGeometry(0.045, 14, 10), phys('#ffe08a', { metalness: 0.9, roughness: 0.2 }), [0, 0.45, 0.215]); SETS.G.add(g); return g; };
  const BG1 = mkBag('#e4475e', '#8e2036'), BG2 = mkBag('#3f8fe0', '#1c4c8a');
  const THIEF = makeGerm({ color: '#ff8f6b', seed: 90, nubs: 0 }), POIS = makeGerm({ color: '#c77dff', seed: 91, nubs: 0 }), SAND = makeSandwich(), CUP = makeCup(); const CRB = dropField(26, 0.035, phys('#f0d6a4', { roughness: 0.9 })); SETS.G.add(CRB);
  const BASE = GG.skin.color.clone(), BASEE = GG.skin.emissive.clone(), PURP = new THREE.Color('#9a3ae6');
  // ---------------------------------------------------------------- X: Gary on his suitcase
  const GX = makeGary(), CX = makeSuitcase(); const XD = dropField(120, 0.06, '#bfe6ff'); SETS.X.add(XD);
  // ---------------------------------------------------------------- K2: the window in your belly
  const POR = new THREE.Group(); host.spine.add(POR); POR.traverse((m) => { m.userData.prop = true; });
  const pr = 0.135; mesh(POR, new THREE.CircleGeometry(pr, 64), new THREE.MeshBasicMaterial({ color: '#e88a3c' }), [0, 0, 0], { cast: false }); mesh(POR, new THREE.TorusGeometry(pr, 0.011, 14, 72), phys('#fff6e0', { roughness: 0.3, clearcoat: 1 }), [0, 0, 0.004]);
  const PG = [[-0.072, -0.074, '#ff8f6b'], [0.0, -0.098, '#c77dff'], [0.072, -0.074, '#6fd6c9'], [-0.040, -0.004, '#ffd154'], [0.040, -0.004, '#ff6f91']].map(([x, y, c], i) => { const q = makeGerm({ color: c, seed: 100 + i, nubs: 0 }); q.g.scale.set(0.054, 0.054, 0.028); q.g.position.set(x, y, y > -0.05 ? 0.012 : 0.028); q.x = x; q.y = y; POR.add(q.g); return q; });
  const PGA = makeGary(); PGA.g.scale.set(0.060, 0.060, 0.030); POR.add(PGA.g); POR.traverse((m) => { m.userData.prop = true; });
  const allG = [KG, ...CL, TOPG, ...SF, TIMER, LON, GF, ...PALS, GM, ...FR.map((f) => f.q), ...SG.map((s) => s.q), GS, GG, THIEF, POIS, GX, ...HER.filter((h) => h.q).map((h) => h.q)];

  // ================================================================ camera keys [t, pos, look, fov, roll(deg)]
  const K = (t, k, p, l, fov = 40, roll = 0) => [t, W(k, ...p), W(k, ...l), fov, roll];
  const F1 = [[0.26, 0.42, 2.92], [0.02, 0.655, 0.40], 58];
  const SEGK = [[
    K(0, 'K', ...F1), K(0.65, 'K', [0.25, 0.60, 3.15], [0.03, 0.66, 0.50], 65), K(1.35, 'K', [0.22, 1.18, 1.45], [-0.04, 1.44, -0.35], 46), K(2.70, 'K', [0.14, 1.36, 0.88], [-0.05, 1.55, -0.38], 43),
    K(3.20, 'K', [0.14, 1.36, 0.92], [-0.04, 1.52, -0.32], 43), K(3.45, 'K', [0.15, 0.80, 2.85], [0.08, 0.02, 1.80], 46), K(3.80, 'K', [0.10, 0.12, 2.26], [0.07, 0.02, 1.83], 38),
  ], [
    K(3.80, 'F', [3.4, 1.3, 9.5], [0.2, 2.3, -2.0], 50), K(5.0, 'F', [1.5, 1.7, 6.4], [-0.5, 2.7, -2.0], 48), K(5.9, 'F', [0.7, 2.1, 4.9], [-0.7, 2.9, -2.0], 46),
    K(6.5, 'F', [2.5, 1.6, 6.6], [2.85, 1.45, 0.9], 42), K(7.9, 'F', [2.7, 1.5, 6.0], [2.85, 1.35, 0.9], 41), K(8.55, 'F', [-1.2, 1.9, 6.6], [-1.8, 1.7, -0.6], 48),
    K(9.50, 'F', [4.0, 1.8, 6.2], [3.0, 1.6, -0.6], 48), K(10.25, 'F', [11.1, 1.7, 6.4], [11.55, 1.45, -0.4], 46), K(11.10, 'F', [11.4, 1.6, 6.0], [11.6, 1.35, -0.4], 45),
    K(11.75, 'F', [15.8, 1.2, 6.8], [15.6, 1.10, 2.4], 37), K(12.85, 'F', [15.65, 1.1, 6.0], [15.6, 1.05, 2.4], 35),
  ], [
    K(12.85, 'K', [0.52, 1.66, 0.78], [-0.05, 1.47, -0.20], 42), K(13.55, 'K', [0.40, 1.66, 0.62], [-0.05, 1.49, -0.20], 38), K(14.22, 'K', [0.07, 1.47, 0.14], [-0.05, 1.42, -0.25], 30),
  ], [
    K(14.22, 'M', [0.3, 2.2, 8.5], [0, 1.5, -1.5], 60), K(15.3, 'M', [0.3, 1.9, 5.6], [0, 1.15, -1.0], 52), K(16.5, 'M', [-0.2, 1.5, 4.9], [0, 1.35, -0.3], 46), K(17.2, 'M', [-0.2, 1.55, 4.3], [0, 1.25, -1.2], 46), K(17.74, 'M', [0, 1.7, 1.4], [0, 0.7, -5.5], 56),
  ], [
    K(17.74, 'S', [2.4, 4.6, 7.4], [-1.2, 4.2, -5.0], 58), K(18.7, 'S', [2.0, 3.4, 8.2], [-0.5, 2.0, -1.8], 54), K(19.6, 'S', [1.3, 2.6, 8.8], [-0.1, 1.3, -0.3], 50), K(20.8, 'S', [0.7, 2.05, 9.2], [-0.2, 0.9, 2.2], 46), K(21.6, 'S', [0.35, 1.60, 8.7], [0, 0.95, 4.9], 40), K(22.68, 'S', [0.12, 1.50, 7.9], [0, 1.05, 4.9], 37),
  ], [
    K(22.68, 'G', [0.2, 1.9, -2.6], [0, 2.0, 7.4], 50), K(24.0, 'G', [0.2, 1.6, -1.6], [0, 1.65, 7.0], 46), K(25.2, 'G', [0.3, 1.25, -1.6], [0, 1.15, 2.6], 44), K(26.92, 'G', [0.15, 1.15, -0.8], [0, 1.10, 2.6], 41),
  ], [
    K(26.92, 'G', [0, 1.4, 5.2], [0, 3.0, -4], 58), K(28.5, 'G', [0, 3.0, 6.9], [0, 4.0, -7], 62), K(29.2, 'G', [-0.35, 2.8, 5.2], [-0.35, 2.5, -5], 56), K(30.0, 'G', [-0.55, 1.75, 2.7], [-0.60, 1.45, -3.6], 48), K(31.0, 'G', [-0.35, 1.70, 2.7], [-0.45, 1.45, -3.6], 48), K(31.65, 'G', [1.75, 1.65, 2.6], [1.80, 1.40, -3.6], 48),
    K(32.7, 'G', [1.55, 1.5, 2.5], [1.50, 1.30, -2.0], 46), K(33.6, 'G', [1.85, 1.3, 2.95], [1.85, 1.20, -1.6], 46), K(34.2, 'G', [0.85, 1.28, 2.75], [0.82, 1.20, -1.6], 46), K(35.0, 'G', [1.05, 1.25, 2.0], [1.0, 1.15, -1.6], 43), K(35.42, 'G', [1.15, 1.35, 1.6], [1.1, 0.8, -1.6], 43),
  ], null, [
    K(37.10, 'X', [60.02, 1.10, 0.75], [60.02, 0.95, -1.2], 60), K(37.8, 'X', [60.30, 1.36, 2.30], [60.02, 0.92, 0], 52), K(38.66, 'X', [60.34, 1.42, 2.75], [60.02, 0.90, 0], 50),
  ], [
    K(38.66, 'K', [0.42, 1.05, 1.40], [-0.20, 0.68, -0.45], 46), K(40.0, 'K', [0.22, 0.86, 1.20], [-0.22, 0.70, -0.50], 45), K(42.2, 'K', [0.08, 0.80, 1.12], [-0.22, 0.70, -0.50], 45), K(43.1, 'K', [0.02, 0.80, 1.04], [-0.22, 0.71, -0.50], 45), K(44.86, 'K', [-0.06, 0.82, 1.00], [-0.22, 0.72, -0.50], 45),
  ], [
    K(44.86, 'K', [0.42, 1.46, 1.20], [0.0, 1.41, -0.35], 44), K(46.4, 'K', [0.22, 1.40, 1.12], [0.0, 1.41, -0.35], 43), K(48.2, 'K', [0.30, 1.32, 1.25], [-0.03, 1.40, -0.30], 44), K(48.85, 'K', [0.28, 0.78, 2.45], [0.0, 0.95, 0.10], 54), K(49.23, 'K', ...F1),
  ]];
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
  // the tube: the camera rides ahead of Gary and looks back at him
  const xu = (t) => lerp(0.18, 0.565, ramp(t, J.X - 0.1, J.D + 0.1));
  const tubeAt = (u, dy) => { const c = Xs.path.getPoint(clamp(u, 0, 1)); c.y += dy; return c.add(O.X); };
  function segKeys(t) { return SJ.filter((j) => t >= j.t).length; }
  const HITS = [0.02, 7.15, 12.1, 13.55, 15.35, 15.75, 16.10, 18.35, 18.85, 19.55, 21.70, 25.05, 27.50, 31.95, 33.55, 38.05, 42.41, 48.65];
  const punch = (x) => HITS.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const SHAKE = [[0.0, 0.10, 0.009, 'K'], [13.55, 0.10, 0.003], [15.35, 0.08, 0.02], [15.75, 0.08, 0.02], [16.10, 0.08, 0.02], [19.55, 0.12, 0.03], [21.70, 0.10, 0.03], [25.05, 0.10, 0.03], [27.50, 0.12, 0.02], [31.95, 0.08, 0.02], [38.05, 0.12, 0.010], [43.0, 0.30, 0.0030]];
  const shake = (t) => { const v = v3(); for (const [a, d, amp] of SHAKE) { const u = t - a; const k = u > 0 && u < d * 5 ? Math.exp(-u / d) * amp * Math.min(1, u / 0.02) : 0; v.add(v3(Math.sin(t * 91) * k, Math.sin(t * 77 + 1) * k * 0.8, Math.sin(t * 63 + 2) * k * 0.5)); } return v; };
  function camRaw(t) {
    const i = segKeys(t); let c;
    if (!SEGK[i]) { const u = xu(t); c = { pos: tubeAt(u + 0.050, 0.25), look: tubeAt(u, -0.55), fov: 60, roll: 0.16 * Math.sin((t - J.X) * 3.4) }; } else c = camKeys(SEGK[i], t);
    c.fov *= 1 - 0.05 * punch(t); c.pos.add(shake(t)); return c;
  }

  // ================================================================ lighting per set
  const FOG = { F: new THREE.FogExp2('#a8c8c4', 0.0055), M: new THREE.FogExp2('#5a1020', 0.028), S: new THREE.FogExp2('#3a3a0c', 0.018), G: new THREE.FogExp2('#7a3424', 0.012) };
  const BGC = { K: new THREE.Color('#cfe6ea'), F: new THREE.Color('#a8c8c4'), M: new THREE.Color('#200408'), S: new THREE.Color('#1a0a04'), G: new THREE.Color('#1a0806'), X: new THREE.Color('#2a0c08') };
  function lights(set, ht) {
    rim.intensity = 0; lamp.intensity = 0; scene.background = BGC[set]; scene.fog = FOG[set] || null; scene.environmentRotation.set(0, 0, 0);
    if (set === 'K') {
      scene.environment = ENV.day; scene.environmentRotation.set(0, 2.2, 0); scene.environmentIntensity = 0.55; hemi.color.set('#fff3dc'); hemi.groundColor.set('#a88a66'); hemi.intensity = 0.55;
      placeDir(key, v3(2.0, 3.6, 3.4), v3(-0.1, 0.8, 0), 2.6, 0.5, 12); key.intensity = 1.9; key.color.set('#fff0d6');
      placeDir(fill, v3(-2.6, 1.6, 2.4), v3(0, 1, -0.4)); fill.intensity = 0.7; fill.color.set('#d4e6ff'); placeDir(rim, v3(-0.9, 2.2, -2.6), v3(0, 1.2, -0.3)); rim.intensity = 0.7; rim.color.set('#e6f4ff');
    } else if (set === 'F') {
      scene.environment = ENV.day; scene.environmentRotation.set(0, 1.0, 0); scene.environmentIntensity = 0.6; hemi.color.set('#fff6e6'); hemi.groundColor.set('#c89a80'); hemi.intensity = 0.6;
      const x = ht < 9.6 ? 1 : ht < 10 ? lerp(1, 13.5, ramp(ht, 9.6, 10)) : 13.5; placeDir(key, W('F', x + 5, 11, 10), W('F', x, 1, -0.5), 10, 0.5, 34, 0.03); key.intensity = 2.3; key.color.set('#fff0d4');
      placeDir(fill, W('F', -8, 4, 9), W('F', 0, 1, 0)); fill.intensity = 0.6; fill.color.set('#cfe4ff'); placeDir(rim, W('F', -5, 7, -12), W('F', 2, 1, 0)); rim.intensity = 1.4; rim.color.set('#ffffff');
    } else if (set === 'M') {
      scene.environment = ENV.dawn; scene.environmentIntensity = 0.30; hemi.color.set('#ffd8d8'); hemi.groundColor.set('#a03048'); hemi.intensity = 0.55;
      placeDir(key, W('M', 1.8, 5.5, 8.5), W('M', 0, 0.6, -1), 7, 0.5, 24, 0.03); key.intensity = 2.6; key.color.set('#fff2e4'); placeDir(fill, W('M', -5, 2, 5), W('M', 0, 1, -1)); fill.intensity = 0.5; fill.color.set('#ffc0d0');
      placeDir(rim, W('M', 0, 3, -8), W('M', 0, 1, 0)); rim.intensity = 1.6; rim.color.set('#ff9ab0');
    } else if (set === 'S') {
      scene.environment = ENV.dawn; scene.environmentIntensity = 0.22; hemi.color.set('#e8c890'); hemi.groundColor.set('#7ad820'); hemi.intensity = 0.55;
      placeDir(key, W('S', 3.5, 9, 7), W('S', -0.3, 0.8, 1), 9, 0.5, 26, 0.03); key.intensity = 2.2; key.color.set('#ffe6c0'); placeDir(fill, W('S', -4, 0.2, 5), W('S', 0, 2, 0)); fill.intensity = 0.7; fill.color.set('#a8ff4a');
      placeDir(rim, W('S', -2, 5, -8), W('S', 0, 1, 3)); rim.intensity = 0.6; rim.color.set('#c8ff6a'); lamp.position.copy(W('S', 0, 1.6, 1.5)); lamp.color.set('#9cff30'); lamp.intensity = 16;
    } else if (set === 'G') {
      const open = ease(ht, 23.1, 24.2), dark = ht < J.L; scene.environment = ENV.dawn; hemi.color.set('#ffd8a8'); hemi.groundColor.set('#a0503a');
      if (dark) { scene.environmentIntensity = 0.10 + 0.10 * open; hemi.intensity = 0.10 + 0.25 * open; placeDir(key, W('G', 1.6, 6.5, 15), W('G', 0, 1, 3), 7, 0.5, 30, 0.03); key.intensity = 3.6 * open; key.color.set('#ffc45a'); placeDir(fill, W('G', -1.5, 3.2, -4), W('G', 0, 1, 3)); fill.intensity = 0.25 + 1.35 * ease(ht, 24.2, 25.4); fill.color.set('#ffdca8'); placeDir(rim, W('G', -4, 5, 12), W('G', 0, 1, 3)); rim.intensity = 1.8 * open; rim.color.set('#ffb84a'); lamp.position.copy(W('G', 0, 2.6, 8.6)); lamp.color.set('#ffc860'); lamp.intensity = 40 * open; }
      else { const a = ease(ht, J.L, J.L + 0.08) * 0.55 + 0.45 * ease(ht, 27.48, 27.56); scene.environmentIntensity = 0.36 * a; hemi.intensity = 0.7 * a; placeDir(key, W('G', 5, 15, 9), W('G', 0, 2, -4), ht < 29.4 ? 16 : 8, 0.5, 44, 0.03); key.intensity = 2.9 * a; key.color.set('#fff0d6'); placeDir(fill, W('G', -8, 9, 9), W('G', 0, 3, -6)); fill.intensity = 0.9 * a; fill.color.set('#ffe0c0'); placeDir(rim, W('G', -3, 9, -14), W('G', 0, 1, -1)); rim.intensity = 1.3 * a; rim.color.set('#ffd0e8'); }
    } else if (ht < J.D) {
      scene.environment = ENV.dawn; scene.environmentIntensity = 0.25; hemi.color.set('#ffc8a8'); hemi.groundColor.set('#a04830'); hemi.intensity = 0.7; const c = tubeAt(xu(ht), 0.05), q = tubeAt(xu(ht) + 0.05, 1.0);
      placeDir(key, q.clone().add(v3(0, 0.4, 0)), c, 3, 0.05, 12, 0.03); key.intensity = 2.0; key.color.set('#fff0dc'); placeDir(fill, c.clone().add(v3(2, 1, 0)), c); fill.intensity = 0.5; fill.color.set('#ffb8a0'); lamp.position.copy(q); lamp.color.set('#ffe0c8'); lamp.intensity = 9;
    } else {
      scene.environment = ENV.day; scene.environmentIntensity = 0.5; hemi.color.set('#fff6e8'); hemi.groundColor.set('#a8825a'); hemi.intensity = 0.55; placeDir(key, W('X', 61.6, 2.5, 3.0), W('X', 60, 0.9, 0), 2.2, 0.2, 9); key.intensity = 1.9; key.color.set('#ffeed0'); placeDir(fill, W('X', 58.4, 1.6, 3), W('X', 60, 1, 0)); fill.intensity = 0.6; fill.color.set('#cfe2ff'); lamp.position.copy(W('X', 60, 2.2, -0.9)); lamp.color.set('#f4fbff'); lamp.intensity = 5;
    }
  }

  // ================================================================ per-set updates
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), _e = new THREE.Euler();
  let LBL = []; const label = (text, p, a, dy = -90) => { if (a > 0.01) LBL.push([text, p.clone(), a, dy]); };
  const actors = []; const act = (n, g, o = {}) => actors.push([n, g, o]);
  const hands = (hip, yaw, l, r) => { const f = (p) => hip.clone().add(v3(p[0], p[1], p[2]).applyAxisAngle(v3(0, 1, 0), yaw)); const pole = (s) => hip.clone().add(v3(s * 0.75, 0.55, -0.25).applyAxisAngle(v3(0, 1, 0), yaw)); return { L: { fk: [0.6, 0.2, 1.2, 0], grip: l[3] ?? 0.1, spread: l[4] ?? 1, target: f(l), pole: pole(-1), wrist: l[5] || 0 }, R: { fk: [0.6, 0.2, 1.2, 0], grip: r[3] ?? 0.1, spread: r[4] ?? 1, target: f(r), pole: pole(1), wrist: r[5] || 0 } }; };
  const mixH = (a, b, k) => a.map((x, i) => lerp(x, b[i] ?? x, k));
  const OOPS = [[-0.25, 1.10, 0.33, 0.05, 1, 0], [0.25, 1.10, 0.33, 0.05, 1, 0]];
  const HOLD = [[-0.14, 1.09, 0.34, 0.55, 0.2, 0], [0.14, 1.09, 0.34, 0.55, 0.2, 0]];

  // the free slice: tau < 0 in the air, 0 = impact (frame 1), then it flops flat
  const QA = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.28, 0.12, 2.55)), QB = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 2.55 - 0.35));
  const HAND_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.30, 0, Math.PI)), HAND_P = v3(0.035, 1.31, 0.03);
  function sliceFree(tau) {
    if (tau >= 0) { const k = smooth(clamp(tau / 0.42, 0, 1)); SL.quaternion.copy(QA).slerp(QB, k * k); const lo = Math.min(...corners.map((c) => c.clone().applyQuaternion(SL.quaternion).y)); const thk = TH / 2 * Math.abs(v3(0, 0, 1).applyQuaternion(SL.quaternion).y); SL.position.set(LAND.x, -lo + thk + 0.0005 + 0.035 * Math.abs(Math.sin(tau * 9)) * Math.exp(-tau / 0.13), LAND.z); const s = 0.10 * Math.exp(-tau / 0.05); SL.scale.set(1 + s, 1 - s, 1); return; }
    const T = 0.58, u = clamp((tau + T) / T, 0, 1); SL.scale.setScalar(1); SL.quaternion.copy(QA); const lo = Math.min(...corners.map((c) => c.clone().applyQuaternion(QA).y)), end = v3(LAND.x, -lo + 0.002, LAND.z); const x = u * T, vy = (end.y - HAND_P.y + 4.9 * T * T) / T;
    SL.position.set(lerp(HAND_P.x, end.x, u), HAND_P.y + vy * x - 4.9 * x * x, lerp(HAND_P.z, end.z, u)); SL.quaternion.copy(HAND_Q).slerp(QA, smooth(u));
  }
  function splash(tau) {
    KD.visible = tau >= -0.001 && tau < 3.8; KP.visible = KD.visible; if (!KD.visible) return; const g = clamp((tau + 0.10) / 0.45, 0.25, 1); KP.scale.set(smooth(g), 1, smooth(g));
    kd.forEach((d, i) => { const x = tau + 0.075; let y = 0.03 + d.vy * x - 4.9 * x * x; const tl = (d.vy + Math.sqrt(d.vy ** 2 + 19.6 * 0.03)) / 9.8, on = x >= tl, h = Math.min(x, tl); const s = d.s * (on ? 1.25 : 1); m4.compose(v3(LAND.x - 0.07 + d.ox + d.vx * h, on ? 0.0022 : y, LAND.z + d.vz * h), q0.identity(), on ? v3(s, 0.22, s) : v3(s, s * (1 + 0.12 * Math.abs(d.vy - 9.8 * x)), s)); KD.setMatrixAt(i, m4); }); KD.instanceMatrix.needsUpdate = true;
  }
  const EX1 = [[0, 'ohno'], [1.30, 'nervous'], [2.75, 'sheepish']], EXB = [[12.8, 'smug'], [13.15, 'excited'], [13.62, 'proud']], EXF = [[38.6, 'worried'], [39.9, 'smile'], [41.0, 'grin'], [42.55, 'deadpan'], [43.0, 'ohno'], [43.9, 'nervous']], EXE = [[44.8, 'sly'], [46.2, 'smug'], [47.0, 'excited'], [48.0, 'worried'], [48.62, 'ohno']];

  function updKitchen(t, cam) {
    const seg = t < J.F ? 0 : t < J.M ? 1 : t < J.K3 ? 2 : 3; SL.visible = seg !== 2; BIT.visible = seg === 2; KG.g.visible = seg === 1; POR.visible = false; KP.visible = KD.visible = false; const cp = cam.position.clone();
    if (seg === 0 || seg === 3) {
      const tt = seg ? t - DUR : t; let L = OOPS[0], Rr = OOPS[1], look = LAND.clone().setY(0.1), nod = 0.16, turn = 0, lean = 0.10, ex = seg ? EXE : EX1;
      if (!seg) {
        const a = ease(t, 1.25, 1.5) * (1 - ease(t, 1.95, 2.2)), b = ease(t, 2.0, 2.3) * (1 - ease(t, 2.55, 2.8)), c = ease(t, 2.6, 2.9); turn = 0.62 * a - 0.62 * b; nod = 0.16 * (1 - ease(t, 1.15, 1.4)); lean = 0.10 * (1 - ease(t, 1.1, 1.5)); if (t > 1.2) look = t < 2.62 ? headW().add(v3(a > b ? 2 : -2, -0.1, 1.4)) : cp;
        const dn = ease(t, 0.95, 1.45); L = mixH(OOPS[0], [-0.24, 1.00, 0.30, 0.3, 0.4], dn); Rr = mixH(OOPS[1], [0.24, 1.00, 0.30, 0.3, 0.4], dn); L = mixH(L, [-0.36, 1.14, 0.24, 0, 1], c); Rr = mixH(Rr, [0.36, 1.14, 0.24, 0, 1], c); sliceFree(t); splash(t);
      } else {
        const up = ease(t, 44.6, 45.3), slip = ease(t, 48.56, 48.78), jug = ease(t, 47.8, 48.0) * (1 - ease(t, 48.55, 48.65)); const w = jug * Math.sin(t * 26) * 0.022; L = mixH(HOLD[0], OOPS[0], slip); Rr = mixH(HOLD[1], OOPS[1], slip); L = [...L]; Rr = [...Rr]; L[1] += w - 0.16 * (1 - up); Rr[1] += -w - 0.16 * (1 - up);
        const near = ease(t, 47.0, 47.6) * (1 - ease(t, 47.8, 48.1)) * 0.05; L[1] += near; Rr[1] += near; nod = 0.05 + 0.11 * ease(t, 48.7, 49.1); lean = 0.03 + 0.07 * slip; look = t < 46.0 || (t > 46.6 && t < 47.5) ? cp : t < 48.75 ? HAND_P : SL.position.clone();
        if (t < 48.65) { SL.scale.setScalar(1); SL.position.copy(HAND_P).add(v3(0, -0.16 * (1 - up) + near + 0.014 * jug * Math.sin(t * 21), 0)); SL.quaternion.copy(HAND_Q); SL.rotateZ(w * 7); } else sliceFree(t - DUR); }
      placeH(tt, { hip: HPK, yaw: 0.05, expr: exprAt(ex, t), look, nod, turn, lean, arms: hands(HPK, 0.05, L, Rr), energy: 0.8 }); act('you', host.root);
      const onS = seg ? t > 48.95 : t < 0.95 || t > 3.36; const f = onS ? SL.position.clone().add(v3(0, 0.04, 0)) : headW(); const fd = seg ? lerp(cp.distanceTo(headW()), cp.distanceTo(SL.position), ease(t, 48.8, 49.15)) : lerp(lerp(cp.distanceTo(SL.position), cp.distanceTo(headW()), ease(t, 0.7, 1.3)), cp.distanceTo(SL.position), ease(t, 3.25, 3.5)); return { focus: [[onS ? 'the slice' : 'you', f, onS ? SL : host.root, 0.9]], fd };
    }
    if (seg === 1) {      // the bite
      const yaw = 0.18, hip = HPK; placeH(t, { hip, yaw, expr: exprAt(EXB, t), look: cp, nod: 0.03, still: true }); const M = mouthW(), fw = v3(Math.sin(yaw), 0, Math.cos(yaw)), d = fw.clone().multiplyScalar(0.93).add(v3(0, -0.37, 0)).normalize(), sd = v3(Math.cos(yaw), 0, -Math.sin(yaw)), n = sd.clone().negate().cross(d).normalize();
      const gap = lerp(0.12, 0.012, ease(t, 13.05, 13.52)); const tip = M.clone().addScaledVector(d, gap); m4.makeBasis(sd.clone().negate(), d, sd.clone().negate().cross(d)); SL.quaternion.setFromRotationMatrix(m4); SL.position.copy(tip); SL.scale.setScalar(1); SL.updateMatrixWorld(true);
      const HG = [0.0, 0.03, -0.015], hp = (s) => SL.localToWorld(v3(-s * (Math.sin(HALF) * R + HG[0]), Math.cos(HALF) * R + HG[1], HG[2])); const arms = { L: { fk: [1, 0.2, 1.6, 0], grip: 0.6, spread: 0.2, target: hp(-1), pole: hip.clone().add(v3(-0.7, 0.7, 0.1)) }, R: { fk: [1, 0.2, 1.6, 0], grip: 0.6, spread: 0.2, target: hp(1), pole: hip.clone().add(v3(0.7, 0.7, 0.1)) } };
      const chew = t > 13.6 ? 0.5 + 0.5 * Math.sin(t * 16) : 0; placeH(t, { hip, yaw, expr: exprAt(EXB, t), look: t < 13.1 ? cp : tip.clone().addScaledVector(d, 0.55), nod: 0.03, still: true, talk: chew * 0.4, arms }); act('you', host.root, t > 13.3 ? { bite: mouthW() } : {});
      const up = n.y > 0 ? 1 : -1; KG.g.position.copy(SL.localToWorld(v3(0.012, R * 0.44, up * 0.0))).addScaledVector(n, up * (TH / 2)); KG.g.quaternion.setFromUnitVectors(v3(0, 1, 0), n.clone().multiplyScalar(up)); KG.g.rotateY(0.55); KG.g.scale.setScalar(0.046);
      KG.set(t, { mood: moodAt([[12.8, 'sly'], [13.3, 'happy']], t), hR: v3(0.74 + 0.10 * Math.sin(t * 11), 1.32, 0.18), rR: -0.25 + 0.25 * Math.sin(t * 11), hL: v3(-0.66, 0.5, 0.15), look: [0, 0.1] });
      const f = KG.g.localToWorld(v3(0, 0.8, 0)); return { focus: [['Gary on the slice', f, KG.g, 0.95]], fd: lerp(cp.distanceTo(headW()), cp.distanceTo(f), 0.5) };
    }
    // on the kitchen floor, looking at your own belly
    BIT.position.set(0.20, TH / 2 + 0.0008, -0.02); BIT.rotation.set(-Math.PI / 2, 0, -0.5); const toB = t < 42.0 ? ease(t, 39.1, 39.6) : 1; const g = ease(t, 42.95, 43.2);
    placeH(t, { hip: HPF, yaw: 0.10, sit: 0.05, legsOut: true, expr: exprAt(EXF, t), look: t < 39.0 || (t > 41.1 && t < 42.3) || t > 43.7 ? cp : headW().add(v3(0.02, -1.0, 0.7)), nod: 0.02 + 0.24 * toB * (t > 41.1 && t < 42.3 ? 0.35 : 1) * (1 - 0.7 * ease(t, 43.6, 43.9)), lean: 0.0, arms: hands(v3(HPF.x, 0, HPF.z), 0.10, [-0.235, 0.27, 0.20, 0.15, 0.6, 0.2], [0.235, 0.27, 0.20, 0.15, 0.6, 0.2]), energy: 0.7 }); act('you', host.root);
    const s = pop(t, 39.5, 0.35) * (1 + g * 0.05 * Math.sin(t * 23)); POR.visible = s > 0.01; POR.scale.setScalar(Math.max(0.01, s * 1.08)); POR.position.set(0, 0.215, 0.138);
    const ch = ease(t, 40.2, 40.4) * (1 - ease(t, 42.2, 42.4)); PG.forEach((q, i) => { const j = Math.abs(Math.sin(t * 8 + i * 1.3)) * ch; q.g.position.y = q.y + 0.014 * j; q.set(t, { mood: moodAt([[39, 'calm'], [40.2, 'happy'], [42.45, 'shock']], t), hL: v3(-0.62, lerp(0.5, 1.35, ch), 0.2), hR: v3(0.62, lerp(0.5, 1.35, ch), 0.2), look: t > 42.45 ? [q.x < 0 ? 0.6 : q.x > 0 ? -0.6 : 0, 0.3] : [0, 0] }); });
    const gu = pop(t, 42.41, 0.3); PGA.g.visible = gu > 0.01; PGA.g.position.set(0, lerp(-0.12, -0.020, clamp(gu, 0, 1.1)), 0.040); PGA.set(t, { mood: MOODS.sly, hR: v3(0.72 + 0.08 * Math.sin(t * 11), 1.32, 0.2), hL: v3(-0.62, 0.5, 0.2), look: [0, 0.1] });
    const f = headW(); return { focus: [['you', f, host.root, 0.9]], fd: cp.distanceTo(f) - 0.05 };
  }

  function updFloor(t, cam) {
    const cp = cam.position; const surf = ease(t, 8.0, 8.5) * (1 - ease(t, 10.0, 10.4)); Fs.pud.visible = surf < 0.02;
    CL.forEach((q, i) => { q.g.visible = TOPG.g.visible = t < 8.6; if (!q.g.visible) return; const x = Fs.ROPES[i], ph = (t - 3.4) * 1.5 + i * 0.33, st = Math.floor(ph), u = smooth(ph - st), y = [0.10, 0.75, 0.0][i] + (st + u) * 0.36; const yy = Math.min(y, 2.75), z = Fs.cliffZ(x, clamp(yy + 0.6, 0, 3.5)) + 0.80; put(q.g, 'F', x, yy, z, Math.PI, 0.78);
      const bk = i === 1 ? ease(t, 5.4, 5.7) * (1 - ease(t, 6.3, 6.5)) : 0; const a = st % 2 ? u : 1 - u; q.set(t, { mood: bk > 0.3 ? MOODS.happy : MOODS.grim, turn: bk * 2.2, hL: v3(0.06 - 0.0, 1.30 + 0.34 * a, 0.62), hR: v3(-0.02, 1.30 + 0.34 * (1 - a), 0.62), rL: -0.3, rR: 0.3, fL: v3(-0.24, 0.02 + 0.22 * a, 0.42), fR: v3(0.24, 0.02 + 0.22 * (1 - a), 0.42), roll: 0.10 * (a - 0.5), look: [0, 0.4] }); act(`climber ${i + 1}`, q.g, { air: true }); });
    put(TOPG.g, 'F', 2.25, Fs.H + 0.05, -4.15, -0.25, 0.8); TOPG.set(t, { mood: MOODS.happy, hL: v3(-0.62, 1.25 + 0.16 * Math.sin(t * 7), 0.2), hR: v3(0.62, 1.25 + 0.16 * Math.sin(t * 7 + 1), 0.2), look: [0, -0.4] });
    const wv = t > 5.8 && t < 8.7; SW.g.visible = TIMER.g.visible = wv; if (wv) { put(SW.g, 'F', 3.35, 0, 0.85, -0.10, 1.12); SW.show(clamp((t - 6.35) / 0.8, 0, 1) * 8 + 0.001); put(TIMER.g, 'F', 2.05, 0, 1.25, 0.25, 0.86); const h = pop(t, 7.15, 0.3); TIMER.set(t, { mood: moodAt([[5, 'calm'], [7.12, 'happy']], t), hR: v3(0.72, lerp(0.9, 1.05, h), -0.02), rR: -1.3, hL: v3(-0.60, lerp(0.5, 1.4, h), 0.2), look: t < 7.2 ? [0.6, 0.1] : [0, 0.05] }); act('the timekeeper', TIMER.g); }
    Fs.setWave(t, surf, clamp(lerp(-3, 5.4, ramp(t, 8.3, 9.9)), -2, 4.4)); Fs.foam.visible = surf > 0.05;
    if (Fs.foam.visible) { Fs.fd.forEach((d, i) => { const x = lerp(-3, 7, ramp(t, 8.3, 10.0)) + (d[0] - 0.5) * 9, u = (t * (1.1 + d[1]) + d[2]) % 1; m4.compose(v3(x, 0.7 + 1.3 * u - 1.7 * u * u + 0.4 * d[3], 0.1 + 1.1 * u), q0.identity(), v3(1, 1, 1).multiplyScalar((0.4 + d[3]) * surf * Math.sin(u * Math.PI))); Fs.foam.setMatrixAt(i, m4); }); Fs.foam.instanceMatrix.needsUpdate = true; }
    SF.forEach((q, i) => { q.g.visible = t > 8.15 && t < 10.25; if (!q.g.visible) return; const x = lerp(-6.2, 8.4, ramp(t, 8.15, 10.25)) - i * 1.75 + 0.8, z = -0.15 + 0.55 * Math.sin(i * 2.1 + t * 1.3) + 0.25 * i; const y = Fs.waveH(x, z, t) * surf + 0.16; put(q.g, 'F', x, y, z, Math.PI / 2 - 0.30, 0.84); q.g.rotation.z = -0.10 + 0.08 * Math.sin(t * 5 + i); q.set(t, { mood: MOODS.happy, sq: 0.06 + 0.04 * Math.sin(t * 6 + i), hL: v3(-0.78, 1.02 + 0.12 * Math.sin(t * 6 + i), 0.05), hR: v3(0.78, 0.95 + 0.12 * Math.sin(t * 6 + i + 2), 0.05), fL: v3(-0.05, 0.05, -0.34), fR: v3(0.05, 0.05, 0.36), look: [0.35, 0] }); });
    LON.g.visible = t > 9.4; if (LON.g.visible) { put(LON.g, 'F', 10.80, 0, 0.35, 0.45, 0.80); const sh = ease(t, 10.55, 10.8) * (1 - ease(t, 11.3, 11.5)); LON.set(t, { mood: moodAt([[9, 'grim'], [10.55, 'worry']], t), hL: v3(-0.72, lerp(0.5, 0.95, sh), 0.25), hR: v3(0.72, lerp(0.5, 0.95, sh), 0.25), rL: 1.2, rR: -1.2, look: t < 10.5 ? [0.7, 0.2] : [-0.2, 0.1] }); act('the bored germ', LON.g); }
    GF.g.visible = CF.visible = t > 10.6; PALS.forEach((q) => { q.g.visible = t > 10.6; });
    if (GF.g.visible) { const tr = ease(t, 11.50, 11.90); put(GF.g, 'F', 15.6, 0, 2.4, lerp(-2.5, 0.02, tr), 1); const w = ease(t, 11.95, 12.2); GF.set(t, { mood: moodAt([[10, 'calm'], [11.6, 'sly'], [12.3, 'happy']], t), hR: v3(lerp(0.66, 0.80, w) + 0.10 * w * Math.sin(t * 11), lerp(0.46, 1.34, w), 0.2), rR: w > 0.4 ? -0.25 + 0.3 * Math.sin(t * 11) : undefined, hL: v3(-1.02, 0.68, 0.17), look: [0, 0.03] }); act('Gary', GF.g);
      const sn = Math.sin(GF.g.rotation.y), cs = Math.cos(GF.g.rotation.y); put(CF, 'F', 15.6 - 1.02 * cs + 0.10 * sn, 0.0, 2.4 + 1.02 * sn + 0.10 * cs, GF.g.rotation.y, 1); [[14.35, 0.7, 0.4], [16.95, 0.8, -0.4]].forEach(([x, z, r], i) => { put(PALS[i].g, 'F', x, 0, z, r, 0.86); PALS[i].set(t, { mood: MOODS.grim, look: [i ? -0.6 : 0.6, 0] }); act(`friend ${i + 1}`, PALS[i].g); }); }
    const f = t < 6.15 ? CL[1].g.localToWorld(v3(0, 0.8, 0)) : t < 8.2 ? SW.g.localToWorld(v3(0, 0.7, 0)) : t < 9.95 ? SF[1].g.localToWorld(v3(0, 0.8, 0)) : t < 11.4 ? GUM.localToWorld(v3(0, 0.9, 0)) : GF.g.localToWorld(v3(0, 0.8, 0.3));
    const nm = t < 6.15 ? ['a climber', CL[1].g] : t < 8.2 ? ['the stopwatch', SW.g] : t < 9.95 ? ['a surfer', SF[1].g] : t < 11.4 ? ['the gummy', GUM] : ['Gary', GF.g];
    return { focus: [[nm[0], f, nm[1], 0.95]], fd: cp.distanceTo(f) };
  }

  function updMouth(t, cam) {
    Ms.falls.forEach((f, i) => { f.material.bumpMap.offset.y = t * 1.6 + i * 0.4; f.scale.y = lerp(0.3, 1, ease(t, 14.4, 15.0)); f.material.opacity = 0.58 * ease(t, 14.35, 14.9); });
    const rain = ease(t, 14.8, 15.3); Ms.dd.forEach((d, i) => { const u = (t * (0.9 + 0.5 * d[1]) + d[2]) % 1, x = (d[0] - 0.5) * 8.5, z = -3.6 + 5.6 * d[3], y0 = 4.6, g = Ms.th(x, z); const nearG = Math.hypot(x, z - 0.9) < 0.85 && t > 16.3; const y = lerp(y0, g + (nearG ? 2.35 : 0.05), u * u); m4.compose(v3(x, y, z), q0.identity(), v3(1, 1.9, 1).multiplyScalar(rain * (0.6 + d[1] * 0.8))); Ms.drops.setMatrixAt(i, m4); }); Ms.drops.instanceMatrix.needsUpdate = true;
    for (const f of FR) { const y = Ms.th(f.x, f.z) + 0.06; const a = t < f.tp; f.q.g.visible = a; const sw = ease(t, f.tp - 0.28, f.tp);
      if (a) { put(f.q.g, 'M', f.x, y, f.z, -f.x * 0.12, 0.88 * (1 + 0.34 * sw)); f.q.set(t, { mood: t < f.tp - 0.7 ? MOODS.happy : MOODS.shock, hL: v3(-0.74, lerp(0.6, 1.1, sw) + 0.06 * Math.sin(t * 13), 0.2), hR: v3(0.74, lerp(0.6, 1.1, sw) + 0.06 * Math.sin(t * 13 + 2), 0.2), look: [0, t < f.tp - 0.7 ? 0 : 0.55], bob: 0.03 * Math.abs(Math.sin(t * 9 + f.x)) }); act('a friend', f.q.g, { air: true }); }
      const u = t - f.tp; f.sp.visible = u >= 0 && u < 0.6; if (f.sp.visible) { f.sp.position.copy(W('M', f.x, y + 0.75, f.z)); popSpark(f.sp, t, f.tp, 0.95); }
      f.bits.visible = u >= 0 && u < 1.1; if (f.bits.visible) { for (let i = 0; i < 16; i++) { const an = i * 2.4, sp = 2.0 + 1.3 * ((i * 0.37) % 1); m4.compose(v3(f.x + Math.cos(an) * sp * u, Math.max(y + 0.03, y + 0.75 + (2.6 + (i % 5) * 0.5) * u - 6.5 * u * u), f.z + Math.sin(an) * sp * u), q0.setFromEuler(_e.set(u * 9 + i, u * 7, i)), v3(1.5, 0.25, 1.1)); f.bits.setMatrixAt(i, m4); } f.bits.instanceMatrix.needsUpdate = true; } }
    const wash = ramp(t, 17.0, 17.75) ** 2, gz = lerp(0.9, -5.2, wash), gy = Ms.th(0.0, gz) + 0.055 + 0.12 * ease(t, 16.95, 17.1); put(GM.g, 'M', -0.60 * Math.sin(wash * 2.9), gy, gz, 0.0, 1); GM.g.rotation.x = -0.35 * ease(t, 17.0, 17.25);
    const op = pop(t, 16.40, 0.32), rs = ease(t, 16.15, 16.4); const hR = v3(lerp(0.66, 0.56, rs), lerp(0.55, 1.02, rs), lerp(0.2, 0.42, rs)); GM.set(t, { mood: moodAt([[14, 'calm'], [15.3, 'shock'], [16.45, 'sly'], [17.05, 'shock']], t), hR, rR: 0, hL: v3(-0.68, lerp(0.5, 0.95, ease(t, 15.3, 15.5) * (1 - ease(t, 16.4, 16.6))), 0.2), look: t < 15.3 ? [0, 0] : t < 16.3 ? [t < 15.72 ? -0.6 : 0.6, 0.2] : [0, 0.1] }); act('Gary', GM.g, { air: true });
    UM.g.visible = rs > 0.05; if (UM.g.visible) { if (UM.g.parent !== GM.g) GM.g.add(UM.g); UM.g.position.copy(hR).add(v3(0, 0.0, 0.05)); UM.g.rotation.set(-0.06, 0, 0.30); UM.g.scale.setScalar(Math.max(0.05, rs) * 1.12); UM.open(clamp(op, 0, 1.1)); }
    const f = GM.g.localToWorld(v3(0, 0.8, 0.4)); return { focus: [['Gary', f, GM.g, 0.9]], fd: cam.position.distanceTo(f) };
  }

  function updStomach(t, cam) {
    Ss.setAcid(t); Ss.bd.forEach((d, i) => { const u = (t * d[4] * 0.7 + d[3]) % 1; const s = d[2] * smooth(u / 0.7) * (u > 0.93 ? (1 - u) / 0.07 : 1); m4.compose(v3(d[0], Ss.h(d[0], d[1], t) - 0.4 * d[2] + 0.35 * d[2] * u, d[1]), q0.identity(), v3(1, 1, 1).multiplyScalar(Math.max(0.001, s))); Ss.bub.setMatrixAt(i, m4); }); Ss.bub.instanceMatrix.needsUpdate = true;
    Ss.floats.forEach((s, i) => { const t0 = [0, 18.9, 0, 19.35, 0][i]; const x = s.position.x, z = s.position.z, a = s.userData.a; s.visible = t > t0; s.position.y = Ss.h(x, z, t) + lerp(-0.7, 0.40, ease(t, t0, t0 + 0.6)) + 0.03 * Math.sin(t * 1.4 + a); s.rotation.set(0.06 + 0.10 * Math.sin(t * 1.2 + a), 0.4 * Math.sin(a) + 0.15 * Math.sin(t * 0.5 + a), 0.14 * Math.sin(t * 1.1 + a * 2)); });
    const ride = (g, tp, extra = 0) => { const u = ramp(t, tp - 0.85, tp - 0.12), p = Ss.path.getPoint(clamp(u, 0, 1)); if (t > tp - 0.12) { const x = t - tp + 0.12; const e = v3(0.4, 0, 1.0); p.add(e.multiplyScalar(x * 2.6)); p.y += 0.6 * x - 11 * x * x; } g.position.set(p.x, p.y + 0.06 + extra, p.z); g.rotation.set(-0.45, 0.15, 0.12 * Math.sin(t * 9)); g.visible = t > tp - 0.85 && p.y > -1.7; return p; };
    let sp = null; SG.forEach(({ q, tp }) => { if (q.g.parent !== SETS.S) SETS.S.add(q.g); q.g.scale.setScalar(0.88); ride(q.g, tp); if (q.g.visible) { q.set(t, { mood: MOODS.shock, hL: v3(-0.62, 1.4, 0.2), hR: v3(0.62, 1.4, 0.2), fL: v3(-0.22, 0.05, 0.42), fR: v3(0.22, 0.05, 0.42) }); act('a friend', q.g, { air: true }); } if (t > tp + 0.14 && t < tp + 1.0) sp = tp + 0.14; });
    CS.visible = false; const out = t > 21.5;
    if (!out) { if (GS.g.parent !== SETS.S) SETS.S.add(GS.g); GS.g.scale.setScalar(1); ride(GS.g, 19.55, 0.0); if (GS.g.visible) { GS.set(t, { mood: MOODS.shock, hL: v3(-0.66, 1.35, 0.2), hR: v3(0.62, 1.25, 0.3), fL: v3(-0.22, 0.05, 0.42), fR: v3(0.22, 0.05, 0.42) }); if (t > 19.69 - 0.9 && t < 19.8) { put(CS, 'S', GS.g.position.x - 0.85, GS.g.position.y + 0.1, GS.g.position.z + 0.1, 0.5, 0.9); } act('Gary', GS.g, { air: true }); } if (t > 19.69 && t < 20.6) sp = 19.69; }
    else { const pull = ease(t, 21.95, 22.45), drip = 0.02 * Math.sin(t * 9) * pull; put(GS.g, 'S', 0, lerp(-1.75, -0.42, pull) + drip, 4.22, 0, 1); const a = pop(t, 21.60, 0.14), b = pop(t, 21.95, 0.14); const gy = GS.g.position.y; const hy = (k) => lerp(-0.6, 0.66, clamp(k, 0, 1)) - gy + 0.14 * Math.max(0, 1 - Math.abs(k - 0.6) * 2.4); GS.set(t, { mood: moodAt([[21, 'grim'], [22.35, 'sly']], t), hR: v3(0.52, hy(a), lerp(0.3, 1.22, clamp(a, 0, 1))), hL: v3(-0.52, hy(b), lerp(0.3, 1.22, clamp(b, 0, 1))), xL: 1.25, xR: 1.25, rL: 0.1, rR: -0.1, look: [0, 0.12], noBlink: true }); act('Gary', GS.g, { air: true }); }
    SPL.visible = sp != null; if (sp != null) { const u = t - sp; for (let i = 0; i < 90; i++) { const hh = (q) => { const x = Math.sin(i * 91.7 + q * 47.3) * 43758.5; return x - Math.floor(x); }; const an = hh(1) * 6.283, k = 0.5 + 2.2 * hh(2), vy = 1.6 + 4.8 * hh(3); const y = 0.05 + vy * u - 6.5 * u * u; const s = y < -0.02 ? 0.001 : 0.4 + 0.9 * hh(4) ** 2; m4.compose(v3(0.45 + Math.cos(an) * k * u, y, 0.15 + Math.sin(an) * k * u), q0.identity(), v3(s, s * 1.3, s)); SPL.setMatrixAt(i, m4); } SPL.instanceMatrix.needsUpdate = true; }
    const f = out ? W('S', 0.45, 0.70, 5.15) : t < 18.45 && SG[0].q.g.visible ? SG[0].q.g.localToWorld(v3(0, 0.8, 0)) : t < 19.75 && GS.g.visible ? GS.g.localToWorld(v3(0, 0.8, 0)) : W('S', -0.4, 0.35, 3.1);
    return { focus: [[out ? 'the hand on the edge' : t < 19.75 ? 'the slide' : 'the lake', f, out ? GS.g : null, 0.95]], fd: cam.position.distanceTo(f) };
  }

  function updGut(t, cam) {
    const cp = cam.position; const op = ease(t, 23.0, 23.9); Gs.doors[0].rotation.y = 1.85 * op; Gs.doors[1].rotation.y = -1.85 * op; Gs.gold.visible = t < J.L; const lit = t >= J.L; const c = Gs.sb.visible = lit; void c;
    // Gary's walk through the gut
    const s1 = mid[E1].p.x + 1.22, s2 = mid[E2].p.x + 1.22, zl = t < J.L ? 2.6 : 0.9; const wk = [[23.5, 0, 11.5], [24.95, 0, zl], [29.35, 0, zl], [30.15, s1, -1.7], [30.95, s1, -1.7], [31.70, s2, -1.7], [32.45, s2, -1.7], [32.85, 1.25, -1.55]]; let i = 0; while (i + 2 < wk.length && t >= wk[i + 1][0]) i++; const a = wk[i], b = wk[i + 1], u = clamp((t - a[0]) / (b[0] - a[0]), 0, 1), x = lerp(a[1], b[1], smooth(u)), z = lerp(a[2], b[2], i === 0 ? u : smooth(u)); const dist = Math.hypot(b[1] - a[1], b[2] - a[2]), mv = u > 0 && u < 1 && dist > 0.2;
    const st = { look: [0, 0.05] }; let ry = 0;
    if (t < J.L) ry = Math.PI; else if (t < 29.35) ry = Math.PI; else if (t < 32.4) { ry = mv && i === 3 ? Math.PI + 0.55 * Math.sin(u * Math.PI) : mv ? Math.PI - 0.9 * Math.sin(u * Math.PI) : Math.PI; ry = Math.PI; if (mv && i === 5) ry = Math.PI - 1.1 * Math.sin(u * Math.PI); ry += 1.70 * (ease(t, 29.95, 30.2) * (1 - ease(t, 30.9, 31.05)) + ease(t, 31.6, 31.8)); } ry = t >= 32.4 ? lerp(Math.PI + 1.70, Math.PI * 2, ease(t, 32.4, 32.8)) : ry;
    const sit = t > 32.65, up0 = 0.33 * ease(t, 32.45, 32.65) + 0.18 * Math.sin(Math.PI * ramp(t, 32.45, 32.92)); const carry = t < 25.05 || (t > 29.3 && t < 32.5); put(GG.g, 'G', x, up0, z - 0.05 * ease(t, 32.45, 32.85), ry, 1); if (mv) st.walk = u * dist / 0.62;
    st.mood = moodAt([[22, 'calm'], [24.6, 'happy'], [25.75, 'bliss'], [27.0, 'shock'], [28.4, 'worry'], [30.3, 'worry'], [32.7, 'sly'], [33.6, 'shock'], [34.4, 'happy'], [34.98, 'sick']], t);
    if (carry) st.hL = v3(-1.08, 0.76, 0.08); const wide = ease(t, 25.45, 25.85) * (1 - ease(t, 27.9, 28.5)); if (t > 25.2 && t < 29.2) { st.hL = v3(lerp(-0.60, -0.92, wide), lerp(0.60, 1.20, wide), 0.24); st.hR = v3(lerp(0.66, 0.92, wide), lerp(0.46, 1.20, wide), 0.18); st.lean = -0.18 * wide * (t < J.L ? 1 : 0.4); }
    if ((t > 30.1 && t < 30.9) || (t > 31.65 && t < 32.4)) { st.hR = v3(0.42, 0.92 + 0.05 * Math.sin(t * 9), 0.78); st.rR = -0.4; }
    // the suitcase: in his hand, dropped, or under him
    const loc = carry ? GG.g.localToWorld(v3(-1.08, 0.10, 0.02)).sub(O.G) : null; if (carry) put(CG, 'G', loc.x, 0.08 + 0.03 * Math.abs(Math.sin(t * 9)) * (mv ? 1 : 0), loc.z, ry + (t > 29.3 ? Math.PI / 2 * ease(t, 29.4, 29.9) : 0), 1); else if (t < 29.3) { const d = clamp((t - 25.05) / 0.10, 0, 1); put(CG, 'G', 1.08, 0.08 * (1 - d) + 0.05 * Math.abs(Math.sin((t - 25.15) * 14)) * Math.exp(-Math.max(0, t - 25.15) / 0.10) * (d >= 1 ? 1 : 0), zl, Math.PI, 1); } else { const e = ease(t, 32.5, 32.85); put(CG, 'G', lerp(s2 - 0.13, 1.25, e), 0.08 * (1 - e), lerp(-2.71, -1.62, e), lerp(Math.PI * 2.5 + 1.70 - Math.PI, Math.PI * 2, e), 1); }
    const nrow = t > J.L; HER.forEach((h, k) => { if (h.q) { h.q.g.visible = nrow; if (!nrow) return; const p = h.s.p; put(h.q.g, 'G', p.x, p.y + 0.0, p.z + 0.03, h.s.ry, 0.90); const near = Math.abs(p.x - x) < 2.6 && t > 30.0 && t < 32.6, sh = near ? 0.42 * Math.sin(t * 11 + k) * ease(t, 30.15, 30.35) : 0; const L = GG.g.position.x - p.x; const sst = { sit: 1, mood: MOODS.stare, turn: clamp(L * 0.12, -0.4, 0.4) + sh, look: [clamp(L * 0.2, -0.6, 0.6), 0.05], hL: v3(-0.42, 0.58, 0.44), hR: v3(0.42, 0.58, 0.44) }; if (k === E1 - 1) { sst.hR = v3(0.80, 0.95, 0.12); sst.rR = -1.3; } if (k === E2 + 1 && t > 31.7) { const v = ease(t, 31.72, 31.95); sst.hL = v3(-0.84, lerp(1.5, 0.98, v), 0.12); sst.rL = 1.3; } h.q.set(t, sst); act('front row', h.q.g); } });
    for (const [B, e, t0] of [[BG1, E1, -1], [BG2, E2, 31.95]]) { const p = mid[e].p; B.visible = nrow && t > t0 - 0.22; const fall = t0 > 0 ? clamp((t0 - t) / 0.22, 0, 1) : 0; B.position.set(p.x, p.y + 0.055 + 0.9 * fall * fall, p.z + 0.05); B.rotation.y = mid[e].ry; const sq = t0 > 0 && t > t0 ? 0.25 * Math.exp(-(t - t0) / 0.10) * Math.cos((t - t0) * 30) : 0; B.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5); }
    if (nrow) Gs.setCrowd(t, GG.g.localToWorld(v3(0, 0.8, 0)));
    // the sandwich and the cup
    const eat = t >= 32.6 && t < J.X; THIEF.g.visible = POIS.g.visible = eat; SAND.visible = t > 32.75 && t < 33.56; CUP.g.visible = t > 33.9 && eat; CRB.visible = t >= 33.56 && t < 34.5;
    if (sit) { st.sit = 1; st.lean = 0; st.fL = v3(-0.22, -up0, 0.46); st.fR = v3(0.22, -up0, 0.46);
      if (t < 33.6) { st.hL = v3(-0.20, 0.25, 0.76); st.hR = v3(0.20, 0.25, 0.76); st.rL = -0.5; st.rR = 0.5; } else { const g = ease(t, 34.45, 34.62), d = ease(t, 34.62, 34.85) * (1 - ease(t, 35.05, 35.25)); st.hL = v3(-0.55, 0.42, 0.42); st.hR = v3(lerp(0.20, 0.10, g), lerp(0.25, lerp(0.42, 0.50, d), g), lerp(0.74, lerp(0.82, 0.74, d), g)); if (t < 34.45) { st.hL = v3(-0.2, 0.25, 0.76); } st.look = t < 34.2 ? [0.3, -0.25] : t < 34.6 ? [-0.5, 0] : [0, 0.1]; if (t > 34.9) st.roll = 0.10 * Math.sin(t * 7); } }
    GG.set(t, st); const pk = ease(t, 34.95, 35.25); GG.skin.color.copy(BASE).lerp(PURP, pk * 0.90); GG.skin.emissive.copy(BASEE).lerp(PURP, pk * 0.12); GG.E.forEach((e) => { e.lid.material.color.copy(GG.skin.color); }); act('Gary', GG.g, { air: t > 32.45 });
    if (eat) {
      const l = ease(t, 33.30, 33.52) * (1 - ease(t, 33.62, 33.85)); put(THIEF.g, 'G', lerp(2.95, 2.66, l), 0, -0.95, lerp(-0.55, -1.0, l), 0.95); const chew = t > 33.6 ? 0.5 + 0.5 * Math.sin(t * 17) : 0; THIEF.set(t, { mood: t > 33.3 && t < 33.56 ? MOODS.happy : t > 33.6 ? { ...MOODS.bliss, open: 0.1 + 0.2 * chew, gum: 1 } : MOODS.sly, lean: 0.40 * l, sq: 0.05 * chew, look: [-0.5, 0] }); act('the sandwich thief', THIEF.g);
      if (SAND.visible) { put(SAND, 'G', x, up0 + 0.50, z - 0.05 + 0.80, 0, 0.95); SAND.rotation.set(0.30, 0, 0); }
      if (CRB.visible) { const v = t - 33.56; for (let k = 0; k < 26; k++) { const an = k * 2.4; m4.compose(v3(x + 0.15 + Math.cos(an) * v * (0.5 + (k % 5) * 0.15), Math.max(0.03, 0.90 + (0.6 + (k % 7) * 0.2) * v - 4.9 * v * v), z + 0.75 + Math.sin(an) * v * 0.6), q0.setFromEuler(_e.set(k, v * 6, k)), v3(1, 0.6, 1.2)); CRB.setMatrixAt(k, m4); } CRB.instanceMatrix.needsUpdate = true; }
      const of = ease(t, 34.0, 34.3); put(POIS.g, 'G', lerp(-0.45, -0.12, of), 0, -0.72, 0.75, 0.95); const got = ease(t, 34.45, 34.60); POIS.set(t, { mood: moodAt([[32, 'calm'], [34.2, 'sly'], [35.0, 'happy']], t), hR: v3(0.62, lerp(lerp(0.5, 0.86, of), 0.6, got), lerp(0.2, 0.62, of)), look: [0.4, 0] }); act('the poisoner', POIS.g);
      if (CUP.g.visible) { const A = POIS.L.aR.hand.getWorldPosition(v3()).sub(O.G).add(v3(0.02, -0.04, 0.19)); GG.g.updateMatrixWorld(true); const B = GG.L.aR.hand.getWorldPosition(v3()).sub(O.G).add(v3(0, -0.08, 0.20)); const p = A.lerp(B, got); put(CUP.g, 'G', p.x, p.y, p.z, 0, 1); const d = ease(t, 34.62, 34.85) * (1 - ease(t, 35.05, 35.25)); CUP.g.rotation.x = -0.45 * d; CUP.fizz(t); }
    }
    const nm = !lit ? ['Gary', GG.g.localToWorld(v3(0, 0.8, 0.4)), GG.g] : t < 29.3 ? ['the crowd', W('G', 0, 2.2, -6.2), null] : ['Gary', GG.g.localToWorld(sit ? v3(0, 1.0, 0.35) : v3(0, 0.8, 0)), GG.g]; if (t < 24.2) { nm[0] = 'the doors'; nm[1] = W('G', 0, 1.6, 7.2); nm[2] = null; }
    return { focus: [[nm[0], nm[1], nm[2], 0.95]], fd: cp.distanceTo(nm[1]) };
  }

  function updExit(t, cam) {
    if (t < J.D) {
      const u = xu(t), p = tubeAt(u, 0).sub(O.X), n = tubeAt(u + 0.01, 0).sub(O.X), d = n.sub(p); const sway = 0.35 * Math.sin(t * 5.2); const yb = p.y - Xs.R + 0.20 + 0.10 * Math.abs(sway); const yaw = Math.atan2(d.x, d.z); put(CX, 'X', p.x, yb, p.z, yaw, 1); CX.rotation.order = 'YXZ'; CX.rotation.set(-Math.PI / 2 + 0.18, yaw, 0); CX.position.y += 0.16;
      put(GX.g, 'X', p.x - Math.sin(yaw) * 0.02, yb + 0.18, p.z, yaw, 1); GX.g.rotation.order = 'YXZ'; GX.g.rotation.set(0.10, yaw, 0.18 * Math.sin(t * 5.2)); const w = Math.sin(t * 14); GX.skin.color.copy(BASE).lerp(PURP, 0.90); GX.E.forEach((e) => { e.lid.material.color.copy(GX.skin.color); }); GX.set(t, { sit: 1, mood: moodAt([[35, 'sick'], [36.0, 'shock']], t), hL: v3(-0.70, 1.25 + 0.12 * w, 0.2), hR: v3(0.70, 1.25 - 0.12 * w, 0.2), look: [0, 0.1] }); act('Gary', GX.g, { air: true });
      XD.visible = true; for (let i = 0; i < 120; i++) { const a = i * 2.4, uu = u - 0.10 + 0.18 * ((i * 0.618 + t * 0.55) % 1), c = Xs.path.getPoint(clamp(uu, 0, 1)); const r = 1.25 * Math.sqrt(0.25 + 0.75 * ((i * 0.37) % 1)); m4.compose(v3(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, c.z + Math.cos(a + 1) * 0.3), q0.identity(), v3(0.6, 0.6, 0.6).multiplyScalar(0.5 + ((i * 0.23) % 1))); XD.setMatrixAt(i, m4); } XD.instanceMatrix.needsUpdate = true; GX.g.visible = CX.visible = true;
      const f = GX.g.localToWorld(v3(0, 0.75, 0.3)); return { focus: [['Gary', f, GX.g, 0.95]], fd: cam.position.distanceTo(f) };
    }
    GX.g.visible = CX.visible = XD.visible = false; const k = ramp(t, 37.30, 38.05); const sh = t > 38.05 ? 0.012 * Math.exp(-(t - 38.05) / 0.12) * Math.sin((t - 38.05) * 50) : 0; Xs.door.rotation.y = -1.75 * (1 - k * k) + 0 + (t > 38.05 ? -Math.abs(sh) : 0);
    const ru = 1 - (1 - ramp(t, 37.25, 38.5)) ** 2, z = lerp(-0.7, 0.80, ru), rx = lerp(0.05, 0.26, ru); Xs.roll.position.set(rx, 0.057, z); Xs.roll.rotation.set((z + 0.7) / 0.056, 0, 0); const z0 = k < 1 ? -0.9 : 0.05, zz = Math.max(z0 + 0.02, z); Xs.trail.scale.z = zz - z0; Xs.trail.position.set((rx + 0.05) / 2 + 0.02, 0.004, (z0 + zz) / 2);
    const f = Xs.door.localToWorld(v3(0.45, 1.2, 0)); return { focus: [['the door', t < 37.7 ? W('X', 60, 0.8, -0.5) : f, null, 0.95]], fd: cam.position.distanceTo(W('X', 60, 1, 0)) };
  }

  const TOPG_ = TOPG.g; void TOPG_; void allG; void Ks;
  let seatsBoard = null; scene.traverse((o) => { if (o.name === 'seatsBoard') seatsBoard = o; });
  function update(t, camera) {
    seatsBoard ??= scene.getObjectByName('seatsBoard'); if (seatsBoard) seatsBoard.userData.lit(!(t > 28.87 && t < 29.55));   // the LED board blinks off while the caption passes over it
    const set = setOf(t); for (const k of SETK) SETS[k].visible = k === set; host.root.visible = false; LBL = []; actors.length = 0; FR.forEach((f) => { f.sp.visible = false; });
    camera.updateMatrixWorld(true); lights(set, t);
    const r = { K: updKitchen, F: updFloor, M: updMouth, S: updStomach, G: updGut, X: updExit }[set](t, camera);
    if (typeof window !== 'undefined') window.__cam = camera;
    return { subjects: [], focus: r.focus, focusDist: r.fd, actors: actors.slice() };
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
    [7.20, 8.20, 'IT CAN START IN UNDER 1 SECOND', 'fact', { px: 46, y: 0.76, sub: 'RUTGERS STUDY, 2016 · LONGER CONTACT MOVES MORE' }],
    [9.00, 11.25, 'WATERMELON: WORST', 'bad', { px: 54, y: 0.775 }],
    [10.40, 11.25, 'GUMMY SWEETS: BEST', 'ok', { px: 54, y: 0.85, sub: 'OF THE FOUR FOODS THEY TESTED' }],
    [12.00, 12.75, 'GARY', 'dark', { px: 70, y: 0.80 }],
    [29.40, 32.60, 'TRILLIONS LIVE IN YOUR GUT', 'fact', { px: 46, y: 0.86, sub: 'ABOUT 38 TRILLION BACTERIA IN A 70 KG ADULT' }],
    [43.10, 44.70, 'SOME GERMS DO GET THROUGH', 'bad', { px: 48, y: 0.86 }],
    [46.60, 48.55, '💬 YOUR RULE: ___ SECONDS', 'ok', { px: 50, y: 0.80 }],
  ];
  function overlay(g, t, W2, H2) {
    for (const [t0, t1, text, sty, o] of TAGS) { if (t < t0 || t > t1 + 0.2) continue; pillTag(g, W2, W2 / 2, H2 * (o.y ?? 0.78), text, sty, pop(t, t0) * (1 - ease(t, t1, t1 + 0.2)), o); }
  }

  scene.updateMatrixWorld(true);
  return {
    scene, camRaw, update, overlay, camExact: (t) => t >= J.X && t < J.D,
    exposure: (t) => ({ K: 1.05, F: 0.95, M: 1.10, S: 0.98, G: 1.10, X: 1.10 }[setOf(t)]),
    bloom: (t) => (setOf(t) === 'S' ? [1.0, 0.35, 0.5] : [1.2, 0.28, 0.5]),
    post: (t) => ({ thermal: 0, warp: 0, glare: 0, sat: 1.30, aperture: { K: 0.0016, F: 0.0011, M: 0.0010, S: 0.0009, G: t < 29.4 ? 0.0004 : 0.0012, X: 0.0010 }[setOf(t)] }),
    vignette: 0.2, title: null, cta: null,
    hilite: new Set(['WATERMELON', 'FIVE-SECOND', 'WRONG', 'GERMS', 'ONE', 'SECOND', 'WET', 'WORST', 'GARY', 'SICK', 'SPIT', 'POPS', 'BALLOONS', 'ACID', 'NOBODY', 'OUT', 'GUT', 'PERFECT', 'SEAT', 'TAKEN', 'TRILLIONS', 'SHARE', 'EAT', 'POISON', 'LEAVES', 'SAVED', 'YOUR', 'HONEST', 'SECONDS']),
  };
}
