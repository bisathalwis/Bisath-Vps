// "Someone Is Cutting My Elevator Ropes": episode 25 (vertical Short, 44.49 s, the creator's own voice, loops).
// Places: E the small old elevator car and its brick shaft (car, roof, top wheel, governor, jaws), H the 1854 hall.
// Joined only inside whips and one white flash. The last frame is one frame before frame 1: the axe lands on the first rope.
// Everything is a pure function of t. The salesman is made up; the tags carry the facts.
import * as THREE from 'three';
import { v3, lerp, smooth, ramp, clamp, mesh } from './core.js';
import { exprAt } from './human.js';
import { makeHostHD } from './hosthd.js';
import { idle, saccade } from './alive.js';
import { PH } from './ph.js';
import { makeSpark, popSpark } from './mq/props.js';
import { phys, box, cyl, brass, glow, makeRope, TAU } from './el/util.js';
import { SELLER_LOOK, HELPER_LOOK, dressSeller, flatCap, makeAxe } from './el/seller.js';
import { buildShaft, buildCar, makeShadow, RY, RZ, TOP, SOCK, CUT, ROPEX, HATCH } from './el/shaft.js';
import { buildHall, HP, DROP, SCAF } from './el/hall.js';
import { makeOrange, makeBag, makeBread, makeMilk, makeTag, makeBow } from './el/things.js';

const J = { B: 7.22, C: 13.55, D: 15.78, E: 21.66, F: 23.15, V: 25.20, J: 27.86, I: 29.92, K: 32.20, H: 33.47, M: 38.50, N: 43.38 }, END = 44.49;
const UP = Math.PI / 2, SJ = [
  { t: J.B, kind: 'whip', dir: UP }, { t: J.C, kind: 'whip', dir: UP }, { t: J.D, kind: 'whip', dir: UP }, { t: J.E, kind: 'whip', dir: UP }, { t: J.F, kind: 'whip', dir: UP }, { t: J.V, kind: 'whip', dir: UP },
  { t: J.J, kind: 'whip', dir: UP }, { t: J.I, kind: 'whip', dir: UP }, { t: J.K, kind: 'whip', dir: 0 }, { t: J.H, kind: 'white', pre: 0.14, post: 0.26 }, { t: J.M, kind: 'whip', dir: 0 }, { t: J.N, kind: 'whip', dir: UP },
];
export const JOINS = [];
export const BEATS = [
  [0, 'frame 1: a steel rope whips apart, a shadow with an axe on the wall, the car jolts'], [0.9, 'down to you, gripping the rail'], [1.7, 'the lamp swings, the groceries jump'], [2.75, 'you point up: one just snapped'], [3.7, 'the broken end sways'],
  [4.45, 'you straighten your shirt'], [5.55, 'one finger up'], [6.1, 'up to the four humming ropes'], [6.55, 'a red axe slides in'], [7.22, 'whip: your smug finger'], [7.67, 'TWANG: two'], [8.57, 'TWANG: three'], [9.2, 'you catch a bit of rope'], [9.95, 'its clean, shiny cut'], [11.0, 'your eyes go up'], [11.55, 'footsteps, dust'], [12.0, 'more footsteps'],
  [12.62, 'TWANG: four'], [13.55, 'whip: up the last rope'], [14.6, 'past the floors'], [15.3, 'the top wheel'], [15.78, 'whip: you point down'], [16.8, 'no'], [17.4, 'your finger turns up, so does the car'], [18.3, 'out: the iron weight comes down'], [19.3, 'arrows: heavier'], [20.4, 'you, the light side of a seesaw'],
  [21.66, 'whip: the shadow lifts the axe'], [22.6, 'the last rope'], [23.15, 'whip: you, staring, silence'], [24.1, 'you float'], [24.7, 'so do the oranges'], [25.2, 'whip: the wheel spins'], [26.2, 'its red arms fly out'], [27.05, 'the needle hits red'], [27.4, 'click'], [27.86, 'whip: under the floor, the jaws'], [28.95, 'bite: sparks'], [29.3, 'dead stop'],
  [29.92, 'whip: you land'], [30.15, 'orange'], [30.6, 'orange, orange'], [31.0, 'knee high'], [32.2, 'whip: the hatch'], [32.75, 'a top hat, a moustache, an axe'], [33.47, 'white: 1854, a packed hall'], [34.6, 'in on the platform'], [35.7, 'the helper lifts his axe'], [36.55, 'chop: it drops a few inches'], [37.3, 'the crowd gasps, he lifts his hat'],
  [38.5, 'whip: the roof, the salesman beams'], [39.5, 'he hands you a price tag'], [40.4, 'TESTED ON YOU'], [41.3, 'five new ropes, with bows'], [42.1, 'you, to us: stairs or elevator?'], [42.85, 'he winks and lifts the axe'], [43.38, 'whip: back to the start'], [44.0, 'the shadow swings'],
];
const O = { E: v3(0, 0, 0), H: v3(0, 0, 3000) }, DUR = END;
const setOf = (t) => (t >= J.H && t < J.M ? 'H' : 'E');
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
const ease = (t, a, b) => smooth(ramp(t, a, b)), win = (t, a, b, c, d) => ease(t, a, b) * (1 - ease(t, c, d));
const h1 = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const D2R = Math.PI / 180;

// ---------------------------------------------------------------- the story's clockwork
const T0 = -0.07, SNAP = [[1, T0], [4, 7.67], [0, 8.57], [3, 12.62], [2, 22.60]], NEW = 41.30, LAST = END + T0;       // [rope, when it is cut]; new ropes go on at NEW; the loop's chop at LAST
const JOLTS = [T0, 7.67, 8.57, 12.62, 22.60, LAST], STEPS = [11.55, 11.95, 12.32];
const ageOf = (i, t) => { if (t >= NEW) return i === 1 && t >= LAST ? t - LAST : null; const s = SNAP.find((q) => q[0] === i)[1]; return t >= s ? t - s : null; };
const jolt = (t) => { let y = 0; for (const s of JOLTS) { const a = t - s; if (a > 0 && a < 1.5) y -= (s === 22.60 ? 0.012 : 0.026) * Math.sin(a * 24) * Math.exp(-a / 0.16); } const b = t - 29.22; if (b > 0 && b < 1.5) y -= 0.03 * Math.sin(b * 30) * Math.exp(-b / 0.12); return y; };
const RISE = 1.50; function carBase(t) {
  if (t >= J.H) return 0; if (t < 17.45) return 0; if (t < J.E) { const u = (t - 17.45) / (J.E - 17.45); return RISE * (u * u * (1.7 - 0.7 * u)); }
  if (t < 24.12) return RISE; if (t < J.V) return RISE - 0.16 * ((t - 24.12) / (J.V - 24.12)) ** 2; if (t < J.J) return RISE - 0.16; if (t < 28.95) { const u = (t - J.J) / (28.95 - J.J); return RISE - 0.16 - 0.20 * (0.35 * u + 0.65 * u * u); }
  const u = clamp((t - 28.95) / 0.30, 0, 1); return RISE - 0.36 - 0.08 * (1 - (1 - u) ** 2);
}
const carY = (t) => carBase(t) + jolt(t);
const swingOf = (t) => { let a = 0; for (const s of [...JOLTS, ...STEPS, 29.22]) { const b = t - s; if (b > 0 && b < 5) a += (STEPS.includes(s) ? 0.05 : 0.20) * Math.sin(b * 6.6) * Math.exp(-b / 1.1); } return a; };
// the axe's swing: 0.1 = held up, 1.3 = on the rope
const CHOPS = [T0, 22.60, LAST]; const axeAng = (t) => { let a = 0.50 + 0.05 * Math.sin(t * 2.2); for (const c of CHOPS) { const b = t - c; if (b > -0.75 && b <= -0.13) a = lerp(a, 0.14, ease(b, -0.75, -0.3)); else if (b > -0.13 && b <= 0) a = lerp(0.14, 1.28, ((b + 0.13) / 0.13) ** 2); else if (b > 0 && b < 1.3) a = lerp(1.28 + 0.06 * Math.sin(b * 50) * Math.exp(-b / 0.08), a, ease(b, 0.35, 1.1)); } return a; };

export function buildWorld(renderer, EVENTS, LINES, HOSTD, SELLD, HELPD) {
  JOINS.length = 0; JOINS.push(...SJ);
  const scene = new THREE.Scene(), SETS = {}; for (const k of ['E', 'H']) { const g = new THREE.Group(); g.position.copy(O[k]); scene.add(g); SETS[k] = g; }
  const hemi = new THREE.HemisphereLight('#fff4e4', '#6a5a48', 0.5); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff0dc', 2.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0002; key.shadow.radius = 4; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#b9d0ff', 0); scene.add(rim, rim.target); const fill = new THREE.DirectionalLight('#b9d0ff', 0.4); scene.add(fill, fill.target);
  const lampL = new THREE.PointLight('#ffffff', 0, 6, 2), lamp2 = new THREE.PointLight('#ffffff', 0, 8, 2); scene.add(lampL, lamp2);
  const placeDir = (L, pos, tgt, ext = 4, near = 0.05, far = 60, nb = 0.006) => { L.position.copy(pos); L.target.position.copy(tgt); L.target.updateMatrixWorld(); if (L.castShadow) { L.shadow.normalBias = nb; Object.assign(L.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near, far }); L.shadow.camera.updateProjectionMatrix(); } };
  const pm = new THREE.PMREMGenerator(renderer), ENV = {}; for (const k of ['dawn', 'day', 'dusk']) ENV[k] = pm.fromEquirectangular(PH[`sky_${k}`]).texture; pm.dispose();
  const W = (k, x, y, z) => O[k].clone().add(v3(x, y, z)); let CY = 0; const c = (x, y, z) => v3(x, y + CY, z);       // c = a point in the car's own frame

  // ================================================================ the cast
  const host = makeHostHD(HOSTD, {}, 7), seller = makeHostHD(SELLD, SELLER_LOOK, 11), helper = makeHostHD(HELPD, HELPER_LOOK, 5); scene.add(host.root, seller.root, helper.root);
  for (const H of [host, seller, helper]) { H.root.rotation.order = 'YXZ'; const b = H.root.children.find((q) => q.isMesh && q.material && q.material.depthWrite === false); if (b) b.visible = false; H.root.updateMatrixWorld(true); H.hipH = H.hips.getWorldPosition(v3()).y; }
  host.seed = 7; seller.seed = 11; helper.seed = 5; dressSeller(seller, scene); flatCap(helper);
  const axe = makeAxe(), axe2 = makeAxe(); scene.add(axe, axe2);

  // ---- placing a skinned body: lean 0 = upright, 90 deg = flat on the back; the lowest point rests on the floor (or the hips on a seat)
  const SAMP = new Map(), _v = v3();
  function sampler(H) { if (SAMP.has(H)) return SAMP.get(H); const L = []; H.root.traverse((m) => { if (!m.isMesh || ['hair', 'beard', 'brow', 'glasses'].includes(m.name) || m.userData.noBody) return; const mt = m.material; if (mt.depthWrite === false || (mt.transparent && mt.opacity < 0.5)) return; const ix = m.geometry.index, n = Math.min(m.isSkinnedMesh ? 500 : 90, ix ? ix.count : 0); if (!n) return; const id = []; for (let k = 0; k < n; k++) id.push(ix.getX(Math.floor(k * ix.count / n))); L.push([m, id]); }); SAMP.set(H, L); return L; }
  function lowest(H) { let lo = 1e9; for (const [m, id] of sampler(H)) { let vis = true; for (let p = m; p; p = p.parent) if (!p.visible) { vis = false; break; } if (!vis) continue; for (const i of id) { m.getVertexPosition(i, _v).applyMatrix4(m.matrixWorld); if (_v.y < lo) lo = _v.y; } } return lo; }
  function pose(H, t, { k = 'E', x = 0, z = 0, yaw = 0, lean = 0, roll = 0, seat = null, floor = 0.018, energy = 1, look, arms, o = {}, up = 0 }) {
    const I = idle(t, H.seed, energy), Rt = H.root; Rt.visible = true; Rt.rotation.set(-lean, yaw + (seat || lean ? 0 : I.yaw), roll);
    const lk = look ? look.clone().add(saccade(t, H.seed, 0.03)) : undefined, q = { ...o, look: lk, nod: (o.nod || 0) + I.nod, turn: (o.turn || 0) + I.turn, tilt: (o.tilt || 0) + I.tilt, lean: (o.lean || 0) + I.lean, weight: seat || lean || o.legs ? 0 : I.weight * 0.7 };
    const put = (y) => { const h = v3(0, H.hipH, 0).applyEuler(Rt.rotation); Rt.position.set(O[k].x + x - h.x, y, O[k].z + z - h.z); Rt.updateMatrixWorld(true); };
    let y = seat !== null ? seat - H.hipH : floor; put(y); const A = () => (typeof arms === 'function' ? arms() : arms);
    H.update(t, { ...q, arms: A() }); Rt.updateMatrixWorld(true);
    if (seat === null) for (let i = 0; i < 2; i++) { y += floor + 0.002 - lowest(H) + up; put(y); H.update(t, { ...q, arms: A() }); Rt.updateMatrixWorld(true); }
    else { H.update(t, { ...q, arms: A() }); Rt.updateMatrixWorld(true); }
    return { re: (more = {}, arms2 = null) => { H.update(t, { ...q, ...more, arms: arms2 || A() }); Rt.updateMatrixWorld(true); } };
  }
  const headW = (H) => H.headG.localToWorld(v3(0, H.LM.eyY - 0.02, 0.06)), mouthW = (H) => H.headG.localToWorld(v3(0, H.LM.lipY, H.LM.lz + 0.004));
  const tipW = (H, s, f = 0) => { const b = H.arms[s].hand.fingers[f][2]; b.updateWorldMatrix(true, false); return b.localToWorld(v3(0, -0.024, 0)); };
  // reach so that a fingertip (not the wrist) lands on p
  function touch(P, H, s, base, armsOf, p, n = 3) { const off = v3(); for (let i = 0; i < n; i++) { P.re({}, armsOf(base.clone().add(off))); off.add(p).sub(tipW(H, s)); } P.re({}, armsOf(base.clone().add(off))); }

  // one arm from a weighted list of poses {t: wrist, f: fingers, n: palm, g: grip, p: point, s: spread}
  const arm = (list, pole) => { let w0 = 0, g = 0, p = 0, s = 0; const T = v3(), F = v3(), N = v3(); for (const [w, a] of list) { if (!(w > 0.0005)) continue; w0 += w; T.addScaledVector(a.t, w); F.addScaledVector(a.f, w); N.addScaledVector(a.n, w); g += (a.g ?? 0.2) * w; p += (a.p || 0) * w; s += (a.s ?? 0.4) * w; } return { target: T.divideScalar(w0), aim: { f: F.normalize(), p: N.normalize() }, grip: g / w0, point: p / w0, spread: s / w0, pole }; };
  const over = (base, ...L) => { let list = [[1, base]]; for (const [w, a] of L) { if (w <= 0) continue; list = list.map(([q, b]) => [q * (1 - w), b]); list.push([w, a]); } return list; };
  // an axe in a hand: the handle across the palm, the blade the way the knuckles point
  const GRIP = 0.56, HANDLE = [-0.086, 0.050];
  const inHand = (ax, H, s, flip = 1, slide = 0, roll = 0, hd = HANDLE) => { const wr = H.arms[s].wr; wr.updateWorldMatrix(true, false); const q = s === 'L' ? -1 : 1, p = wr.localToWorld(v3(0, hd[0], hd[1])), y = v3(-q, 0.10, 0.28).multiplyScalar(flip).normalize().transformDirection(wr.matrixWorld), x0 = v3(0, -1, 0).transformDirection(wr.matrixWorld), z = x0.clone().cross(y).normalize(), x = y.clone().cross(z); ax.visible = true; ax.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); if (roll) ax.rotateY(roll); ax.position.copy(p).addScaledVector(y, slide); };

  // ================================================================ the sets and the props
  const Sh = buildShaft(SETS.E), Car = buildCar(SETS.E), Hl = buildHall(SETS.H), C = Car.C;
  const upper = ROPEX.map(() => makeRope(0.017, 110)), lower = ROPEX.map(() => makeRope(0.017, 44)), cwRope = makeRope(0.017, 20); [...upper, ...lower, cwRope].forEach((r) => SETS.E.add(r));
  const shadow = makeShadow(); SETS.E.add(shadow); const bows = ROPEX.map(() => { const b = makeBow(); SETS.E.add(b); return b; });
  const bag = makeBag(), bread = makeBread(), milk = makeMilk(), oranges = Array.from({ length: 6 }, (_, i) => makeOrange(i)); C.add(bag, bread, milk); oranges.forEach((o) => C.add(o));
  const chunk = makeRope(0.017, 16); SETS.E.add(chunk); const tagP = makeTag(); SETS.E.add(tagP);
  const flashes = [0, 1, 2].map(() => { const s = makeSpark(); scene.add(s); return s; });
  const bits = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0055, 0.0055, 0.05), new THREE.MeshBasicMaterial({ color: '#ffd27a', toneMapped: false }), 260); bits.frustumCulled = false; bits.userData.noOcclude = bits.userData.noDepth = true; scene.add(bits);
  const dust = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0042, 7, 5), phys('#d8c4a4', { roughness: 1 }), 150); dust.frustumCulled = false; dust.userData.noOcclude = true; scene.add(dust);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion();
  { const b = new THREE.Box3(); C.updateMatrixWorld(true); C.traverse((m) => { if (!m.isMesh) return; b.setFromObject(m); if (b.min.y > 2.05 && b.max.y < RY + 0.05 || m.isInstancedMesh) m.castShadow = false; }); }                    // the ceiling does not block the light into the car

  // ================================================================ camera keys [t, pos, look, fov, roll(deg)], in the car's frame where the shot rides it
  const K = (t, p, l, fov = 44, roll = 0) => [t, p, l, [fov, roll, 0]];
  const F1 = [[0.10, 2.44, 3.25], [0.02, 2.50, -0.42], 46, -2];
  const HK = (t, p, l, f, r) => K(t, [p[0], p[1], p[2] + 3000], [l[0], l[1], l[2] + 3000], f, r);
  const SEG = [
    { r: 1, k: [K(0, ...F1), K(0.55, [0.08, 2.36, 3.10], [0.03, 2.38, -0.42], 46, 0), K(1.55, [0.02, 1.56, 1.85], [0.10, 1.44, -0.05], 45, 1), K(2.7, [0.00, 1.54, 1.66], [0.10, 1.52, -0.05], 43), K(4.2, [0.05, 1.54, 1.52], [0.14, 1.53, -0.05], 42), K(5.65, [0.12, 1.54, 1.42], [0.17, 1.55, 0], 42), K(6.30, [0.06, 2.80, 1.95], [0.00, 2.93, -0.42], 45), K(J.B, [0.02, 2.98, 1.62], [0.02, 3.00, -0.42], 44)] },
    { r: 1, k: [K(J.B, [-0.24, 1.46, 2.10], [0.02, 1.26, 0], 47, -1), K(8.5, [-0.20, 1.44, 1.98], [0.00, 1.29, 0], 47, 1), K(9.25, [-0.14, 1.44, 1.76], [0.02, 1.40, 0], 44), K(9.95, [-0.03, 1.55, 1.42], [0.04, 1.50, 0.30], 40), K(10.75, [-0.01, 1.55, 1.32], [0.04, 1.51, 0.30], 39), K(11.25, [0.02, 1.46, 1.52], [0.16, 1.56, 0], 42), K(12.45, [0.03, 1.44, 1.44], [0.16, 1.57, 0], 42), K(12.95, [-0.14, 1.42, 1.98], [0.08, 1.24, 0], 47, 2), K(J.C, [-0.12, 1.45, 1.90], [0.08, 1.28, 0], 47)] },
    { r: 0, k: [K(J.C, [0.42, 3.05, 0.95], [0.02, 3.85, -0.42], 52, -3), K(14.7, [0.62, 6.75, 1.25], [0.12, 7.75, -0.42], 52, 3), K(15.35, [0.62, 8.95, 1.85], [0.42, 9.18, -0.42], 50), K(J.D, [0.55, 9.05, 1.95], [0.46, 9.20, -0.42], 50)] },
    { r: 0.72, k: [K(J.D, [0.02, 1.48, 1.72], [0.17, 1.44, 0], 44), K(17.25, [0.04, 1.50, 1.60], [0.18, 1.49, 0], 43), K(18.0, [0.10, 1.44, 1.78], [0.22, 1.47, 0], 45), K(19.0, [0.62, 1.52, 3.85], [0.60, 1.68, -0.30], 49), K(20.4, [0.66, 1.42, 3.70], [0.62, 1.70, -0.30], 49), K(J.E, [0.66, 1.36, 3.45], [0.60, 1.68, -0.30], 49)] },
    { r: 1, k: [K(J.E, [0.16, 2.90, 1.90], [0.02, 3.06, -0.42], 46, 2), K(22.55, [0.12, 2.94, 1.62], [0.02, 3.08, -0.42], 45), K(J.F, [0.10, 2.92, 1.72], [0.02, 3.06, -0.42], 46)] },
    { r: 0.86, k: [K(J.F, [0.10, 1.70, 1.35], [0.18, 1.66, 0], 42), K(24.0, [0.12, 1.70, 1.22], [0.18, 1.67, 0], 41), K(24.42, [-0.02, 1.62, 1.95], [0.06, 1.60, 0], 48, -3), K(J.V, [-0.06, 1.60, 1.90], [0.06, 1.60, 0], 48, 4)] },
    { r: 0, k: [K(J.V, [-0.90, 9.06, 1.55], [-1.24, 8.90, -0.10], 42, 2), K(26.6, [-1.02, 9.02, 1.42], [-1.24, 8.89, -0.10], 41), K(27.35, [-1.06, 9.02, 1.30], [-1.23, 8.91, -0.10], 41), K(J.J, [-1.06, 9.02, 1.30], [-1.23, 8.91, -0.10], 41)] },
    { r: 1, k: [K(J.J, [0.12, -0.74, 0.06], [0.95, -0.22, -0.42], 44, -4), K(28.85, [0.28, -0.65, -0.24], [0.95, -0.245, -0.42], 43), K(J.I, [0.30, -0.64, -0.26], [0.95, -0.240, -0.42], 43, 2)] },
    { r: 1, k: [K(J.I, [-0.08, 1.24, 2.45], [0.10, 1.10, 0], 49, 2), K(30.7, [0.04, 1.22, 2.42], [0.20, 1.10, 0], 49), K(31.2, [0.16, 1.18, 2.36], [0.30, 1.08, 0], 48), K(J.K, [0.17, 1.17, 2.28], [0.31, 1.08, 0], 48)] },
    { r: 1, k: [K(J.K, [0.12, 1.10, -0.56], [0.30, 2.06, 0.12], 52, -2), K(32.8, [0.16, 1.10, -0.54], [0.34, 2.20, 0.12], 50), K(J.H, [0.20, 1.18, -0.48], [0.37, 2.26, 0.12], 48)] },
    { r: 0, k: [HK(J.H, [1.15, 2.05, 9.0], [0.15, 3.45, 0], 52, 2), HK(34.8, [0.75, 2.35, 7.3], [0.25, 3.75, 0], 51), HK(36.45, [0.45, 2.85, 6.2], [0.40, 4.10, 0], 50), HK(37.15, [0.18, 3.30, 4.3], [0.05, 3.72, 0], 47), HK(37.9, [0.10, 3.70, 2.75], [0.02, 3.84, 0.1], 44), HK(J.M, [0.08, 3.74, 2.55], [0.02, 3.86, 0.1], 44)] },
    { r: 1, k: [K(J.M, [0.16, 3.46, 3.20], [0.00, 3.60, 0.1], 47, -2), K(39.35, [0.12, 3.44, 2.95], [0.00, 3.56, 0.12], 46), K(40.3, [0.16, 3.22, 1.98], [0.17, 3.19, 0.30], 40), K(40.95, [0.16, 3.24, 2.02], [0.17, 3.22, 0.28], 41), K(41.6, [0.08, 3.44, 3.00], [0.00, 3.58, 0.05], 47), K(42.35, [0.34, 3.16, 1.78], [0.31, 3.10, 0.14], 43), K(42.70, [0.31, 3.18, 1.80], [0.27, 3.14, 0.14], 43), K(43.05, [-0.02, 3.64, 2.42], [-0.18, 3.84, 0.05], 46), K(J.N, [-0.04, 3.64, 2.36], [-0.18, 3.86, 0.05], 46)] },
    { r: 1, k: [K(J.N, [0.04, 1.95, 2.75], [0.06, 1.85, -0.42], 47, 1), K(44.1, [0.09, 2.38, 3.18], [0.02, 2.42, -0.42], 46, -1), K(END, ...F1)] },
  ];
  function herm(keys, t, idx) {
    const n = keys.length, V3 = (a) => v3(a[0], a[1], a[2]); if (t <= keys[0][0]) return V3(keys[0][idx]); if (t >= keys[n - 1][0]) return V3(keys[n - 1][idx]);
    let i = 0; while (keys[i + 1][0] < t) i++; const seg = (j) => V3(keys[j + 1][idx]).sub(V3(keys[j][idx])).divideScalar(keys[j + 1][0] - keys[j][0]);
    const tan = (j) => { if (j === 0 || j === n - 1) return v3(); const a2 = seg(j - 1), b2 = seg(j), m = V3(keys[j + 1][idx]).sub(V3(keys[j - 1][idx])).divideScalar(keys[j + 1][0] - keys[j - 1][0]), lim = 1.6 * Math.min(a2.length(), b2.length()); if (a2.dot(b2) <= 0) return v3(); return m.length() > lim ? m.setLength(lim) : m; };
    const t0 = keys[i][0], dt = keys[i + 1][0] - t0, p0 = V3(keys[i][idx]), p1 = V3(keys[i + 1][idx]), m0 = tan(i).multiplyScalar(dt), m1 = tan(i + 1).multiplyScalar(dt), u = (t - t0) / dt, u2 = u * u, u3 = u2 * u;
    return p0.multiplyScalar(2 * u3 - 3 * u2 + 1).add(m0.multiplyScalar(u3 - 2 * u2 + u)).add(p1.multiplyScalar(-2 * u3 + 3 * u2)).add(m1.multiplyScalar(u3 - u2));
  }
  const HITS = [T0, 7.67, 8.57, 9.95, 12.62, 22.60, 24.15, 27.40, 28.95, 30.10, 32.95, 36.55, LAST], punch = (x) => HITS.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.30)); }, 0);
  const SHAKE = [[T0, 0.13, 0.016], [7.67, 0.12, 0.012], [8.57, 0.14, 0.014], [11.55, 0.07, 0.003], [11.95, 0.07, 0.003], [12.32, 0.07, 0.004], [12.62, 0.15, 0.015], [22.60, 0.12, 0.010], [27.40, 0.05, 0.004], [28.95, 0.22, 0.012], [30.10, 0.06, 0.003], [36.55, 0.16, 0.030], [36.72, 0.14, 0.030], [LAST, 0.13, 0.016]];
  const shake = (t) => { const v = v3(); for (const [a, d, amp] of SHAKE) { const u = t - a, k = u > 0 && u < d * 5 ? Math.exp(-u / d) * amp * Math.min(1, u / 0.02) : 0; if (k) v.add(v3(Math.sin((u + 1) * 91) * k * 0.7, Math.sin((u + 1) * 77) * k, Math.sin((u + 1) * 63) * k * 0.4)); } return v; };
  function camRaw(t) { const s = SEG[SJ.filter((j) => t >= j.t).length], fr = herm(s.k, t, 3), y = s.r * carBase(t) + (s.y || 0), o = { pos: herm(s.k, t, 1), look: herm(s.k, t, 2), fov: fr.x, roll: fr.y * D2R }; o.pos.y += y; o.look.y += y; o.fov *= 1 - 0.045 * punch(t); o.pos.add(shake(t)); return o; }

  // ================================================================ light
  const BGC = { E: new THREE.Color('#0d0b0e'), H: new THREE.Color('#ffe2b0') }, FOG = { E: new THREE.FogExp2('#1a1216', 0.055), H: new THREE.FogExp2('#ffdca4', 0.028) };
  function lights(set, t) {
    scene.background = BGC[set]; scene.fog = FOG[set]; scene.environmentRotation.set(0, 0, 0); lampL.intensity = lamp2.intensity = 0;
    if (set === 'E') {
      const roof = (t > 6.0 && t < J.B) || (t >= J.C && t < J.D) || (t >= J.E && t < J.F) || t >= J.M, top = (t >= J.C && t < J.D && t > 14.4) || (t >= J.V && t < J.J), low = t >= J.J && t < J.I;
      const cam = camRaw(t), ty = roof || top || low ? cam.look.y : CY + 1.15; scene.environment = ENV.dusk; scene.environmentRotation.set(0, 1.4, 0); scene.environmentIntensity = 0.50; hemi.color.set('#ffdcae'); hemi.groundColor.set('#5a3a40'); hemi.intensity = 0.62;
      const flick = t > 12.62 && t < 13.3 ? 0.55 + 0.45 * Math.sign(Math.sin((t - 12.62) * 47)) * Math.exp(-(t - 12.62) / 0.35) : 1;
      placeDir(key, v3(-1.5, ty + 2.1, 3.0), v3(0.05, ty, -0.2), low ? 1.3 : 1.7, 0.2, 9, 0.004); key.color.set('#ffe2b8'); key.intensity = 2.7 * (0.6 + 0.4 * flick); placeDir(fill, v3(2.2, ty + 0.4, 2.8), v3(0, ty, -0.2)); fill.color.set('#9fc0ff'); fill.intensity = 0.85; placeDir(rim, v3(1.6, ty + 2.4, -1.35), v3(0, ty, -0.1)); rim.color.set('#8fd0ff'); rim.intensity = 1.9;
      const sw = swingOf(t); lampL.position.set(-0.40 + Math.sin(sw) * 0.26, CY + 1.96, 0.05 + 0.04); lampL.color.set('#ffc983'); lampL.intensity = 1.5 * flick; Car.lampM.emissiveIntensity = 2.6 * flick; lamp2.position.set(-1.1, ty + 1.4, -0.9); lamp2.color.set('#ff9a4a'); lamp2.intensity = 2.6;
      if (t >= J.K && t < J.H) { lamp2.position.set(0.05, CY + 1.45, -0.35); lamp2.color.set('#ffe0b0'); lamp2.intensity = 1.6; } if (low) { lamp2.position.set(0.1, CY - 0.45, 0.35); lamp2.color.set('#ffb36a'); lamp2.intensity = 1.1; }
    } else {
      scene.environment = ENV.dawn; scene.environmentIntensity = 0.65; hemi.color.set('#fff0d0'); hemi.groundColor.set('#a8764a'); hemi.intensity = 1.0;
      placeDir(key, W('H', -4.5, 10.5, 6.5), W('H', 0, 2.8, 0.8), 5.2, 1, 24, 0.012); key.color.set('#fff0cc'); key.intensity = 3.0; placeDir(fill, W('H', 5, 4, 7), W('H', 0, 3, 0)); fill.color.set('#ffd9a8'); fill.intensity = 0.8; placeDir(rim, W('H', 2.5, 8, -9), W('H', 0, 3, 0)); rim.color.set('#fff2c8'); rim.intensity = 2.6;
    }
  }

  // ================================================================ the ropes
  const topAt = (i) => v3(0.005 * (i - 2), TOP, RZ + (i - 2) * 0.06 + 0.03), sockP = (i) => c(ROPEX[i], RY + SOCK, RZ);
  function ropes(t) {
    const hum = (i) => { let a = 0.0010; for (const s of JOLTS) { const b = t - s; if (b > 0 && b < 3) a += 0.012 * Math.exp(-b / 0.45); } return a * Math.sin(t * 95 + i * 2); };
    const show = (t >= J.J && t < J.K) ? 0 : 1; const fresh = t >= NEW;
    ROPEX.forEach((_, i) => {
      const a = ageOf(i, t), A = sockP(i), B = topAt(i), U = upper[i], L = lower[i], pp = fresh ? pop(t, NEW + 0.09 * i, 0.22) : 1; U.visible = !!show; L.visible = false; bows[i].visible = false;
      if (a === null) { if (fresh && pp <= 0) { U.visible = false; return; } const h = hum(i), yT = fresh && pp < 1 ? lerp(A.y + 0.2, TOP, pp) : TOP; U.userData.set((u, p) => { const y = lerp(A.y, yT, u), k = (y - A.y) / (TOP - A.y); p.set(lerp(A.x, B.x, k) + h * Math.sin(k * Math.PI * 9), y, lerp(A.z, B.z, k)); }); if (fresh && t < J.N) { bows[i].visible = true; bows[i].position.set(A.x, A.y + 0.10, A.z + 0.02); bows[i].scale.setScalar(Math.max(0.001, pp)); } return; }
      // the top part flies up and swings; the bottom stub flops over
      const cy = A.y + CUT - SOCK, kc = (cy - A.y) / (TOP - A.y), e = (i === 2 ? 0 : (TOP - 0.05 - cy - 0.6) * clamp((t - 12.95) / 1.55, 0, 1) ** 2) + cy + 0.62 * (1 - Math.exp(-a / 0.05)) * (0.72 + 0.28 * Math.exp(-a / 0.5) * Math.cos(a * 11)), s = i % 2 ? 1 : -1, sw = 0.30 * Math.sin(a * 5.2) * Math.exp(-a / 1.6) + 0.012 * Math.sin(t * 1.3 + i), wv = 0.10 * Math.exp(-a / 0.28);
      U.visible = !!show && e < TOP - 0.15; U.userData.set((u, p) => { const y = lerp(e, TOP, u), k = (y - A.y) / (TOP - A.y), d = 1 - u, q = Math.pow(d, 5); p.set(lerp(A.x, B.x, k) + s * sw * q + wv * d * d * d * Math.sin(u * 60 - a * 40) * s, y, lerp(A.z, B.z, k) + 0.5 * wv * d * d * d * Math.cos(u * 47 - a * 33) + 0.10 * q * Math.sin(a * 4)); }, true, false); void kc;
      L.visible = !!show; const len = CUT - SOCK, flop = (1.55 + 0.15 * i) * (1 - Math.exp(-a / 0.10) * Math.cos(a * 13)), dir = (i - 2) * 0.35 + s * 0.4 + (i === 2 ? 1.2 : 0), dx = Math.sin(dir), dz = Math.cos(dir); let px = A.x, py = A.y, pz = A.z, last = 0; L.userData.set((u, p) => { const n = u - last; last = u; const th = flop * Math.pow(Math.max(0, u - 0.12) / 0.88, 0.8) * 1.15, ds = n * len; px += Math.sin(th) * dx * ds; pz += Math.sin(th) * dz * ds; py += Math.cos(th) * ds; p.set(px, py, pz); }, false, true);
    });
    // the counterweight: it goes the other way
    const b = t - 22.60, fell = t >= 22.60 && t < NEW; Sh.CW.position.set(1.40, fell ? Math.max(-3.4, 3.35 - RISE - 4.9 * b * b) : 3.35 - carBase(t), RZ); cwRope.visible = !fell && !!show; if (cwRope.visible) cwRope.userData.set((u, p) => p.set(1.40, lerp(Sh.CW.position.y + 0.95, TOP, u), RZ + 0.03)); Sh.spin.rotation.z = carBase(t) / 0.70;
    // the governor: it feels the speed
    let spd = 0.05; if (t >= 24.12 && t < 28.95) spd = lerp(0.12, 0.97, ease(t, J.V + 0.1, 27.2)); const ang = -(t < J.V ? carBase(t) * 4 : t < 27.40 ? 4 + 5.5 * (t - J.V) + 9 * (t - J.V) ** 2 / 2 : 4 + 5.5 * 2.2 + 9 * 2.42 + 0.35 * (1 - Math.exp(-(t - 27.4) / 0.05))); Sh.gov.set(ang, t > 25 && t < 30 ? ease(t, 25.9, 27.0) : 0.05, spd * (t > 27.4 ? lerp(1, 0.97, 1) : 1), 0, t >= 27.40 && t < 33 ? 1 : 0);
  }

  // ================================================================ small things
  const HOLD = v3(-0.44, 0, 0.30), INB = [[-0.03, 0.37, 0.03], [0.05, 0.36, 0.05], [0.01, 0.355, -0.04], [-0.05, 0.30, -0.03], [0.05, 0.29, -0.03], [0, 0.29, 0.03]].map((q) => v3(...q).add(HOLD)), R0 = 0.038;
  const FLO = [v3(0.36, R0, 0.52), v3(-0.18, R0, 0.50), v3(0.02, R0, 0.40)], arc = (a, b, u, h) => { const p = a.clone().lerp(b, u); p.y += 4 * h * u * (1 - u); return p; }, FLY = [[-0.40, 1.52, 0.42], [0.62, 1.10, 0.42], [-0.12, 0.92, 0.50], [0.44, 1.86, 0.30], [-0.58, 1.05, 0.30], [0.60, 0.55, 0.46]].map((q) => v3(...q));
  const HEADT = [30.10, 30.36, 30.62], END3 = [v3(-0.30, R0, 0.45), v3(0.52, R0, 0.48), v3(-0.05, R0, 0.56)];
  function groceries(t, headTop) {
    const hop = (a, h, d) => (a > 0 && a < d ? 4 * h * (a / d) * (1 - a / d) : 0), a0 = t - T0, a1 = t - LAST, inB = t >= J.N, fl = t >= 24.12 && t < J.I ? ease(t, 24.12, 25.4) : 0, late = t >= J.I && t < J.N;
    bag.position.copy(HOLD).add(v3(0, hop(a0, 0.05, 0.22) + hop(a1, 0.05, 0.22) + hop(t - 7.67, 0.05, 0.22) + hop(t - 8.57, 0.05, 0.22) + 0.10 * fl, 0)); bag.rotation.set(0, 0.25, late ? 1.45 : 0.10 * fl); if (late) bag.position.add(v3(0.10, 0.10, -0.06));
    bread.visible = milk.visible = true; bread.position.copy(HOLD).add(v3(-0.06, 0.16 + hop(a0, 0.10, 0.30) + hop(a1, 0.10, 0.30) + hop(t - 8.57, 0.10, 0.3), -0.04)); bread.rotation.set(0.05, 0.3, 0.16); milk.position.copy(HOLD).add(v3(0.055, 0.17 + hop(a0, 0.05, 0.24) + hop(a1, 0.05, 0.24), -0.05)); milk.rotation.set(0, 0.3, -0.04);
    if (fl > 0) { bread.position.lerp(v3(-0.52, 1.20, 0.30), fl); bread.rotation.set(0.4 * fl, 0.3 + fl, 0.16 + 1.0 * fl); milk.position.lerp(v3(0.66, 1.55, 0.30), fl); milk.rotation.set(0.9 * fl, 0.3, -0.04 + 0.7 * fl); } if (late) { bread.position.set(-0.18, 0.037, 0.30); bread.rotation.set(0, 0.4, Math.PI / 2); milk.position.set(0.40, 0.045, 0.36); milk.rotation.set(Math.PI / 2, 0, 0.7); }
    oranges.forEach((o, i) => {
      let p = INB[i].clone(), roll = 0; p.y += hop(a0 - i * 0.012, 0.17 - 0.02 * i, 0.38) + hop(a1 - i * 0.012, 0.17 - 0.02 * i, 0.38);
      if (!inB) {
        const st = [7.68, 8.58, 8.62][i]; if (i < 3 && t > st) { const L1 = [v3(-0.14, R0, 0.42), v3(-0.62, R0, 0.50), v3(-0.24, R0, 0.46)][i], u = (t - st) / 0.42; if (u < 1) p = arc(INB[i], L1, u, 0.17); else { const v = ease(t, st + 0.42, st + 1.7); p = L1.clone().lerp(FLO[i], 1 - (1 - v) ** 2); p.y += hop(t - st - 0.42, 0.05, 0.2); roll = (FLO[i].x - L1.x) * (1 - (1 - v) ** 2) / R0; } }
        if (fl > 0) { p.lerp(FLY[i], fl); p.y += 0.02 * Math.sin(t * 3 + i * 2); roll += fl * 2; }
        if (late) { p = i < 3 ? null : [v3(-0.62, R0, 0.10), v3(0.08, R0, 0.50), v3(0.60, R0, 0.30)][i - 3]; if (!p) { const tc = HEADT[i], H = headTop.clone(); H.y += R0; if (t < tc) { const d = tc - t; p = H.clone(); p.y = Math.min(2.12, H.y + 1.4 * d + 4.9 * d * d); if (d > 0.45) p.y = 2.12; } else { const u = (t - tc) / 0.62; p = u < 1 ? arc(H, END3[i], u, 0.20) : END3[i].clone(); if (u >= 1) p.y += hop(t - tc - 0.62, 0.06, 0.24); roll = Math.min(1, u) * 5; } } }
      }
      o.position.copy(p); o.rotation.set(0.3 * i, i, -roll);
    });
  }
  // sparks and dust
  const BURST = [[T0, () => sockP(1).add(v3(0, CUT - SOCK, 0)), 40, 2.4], [LAST, () => sockP(1).add(v3(0, CUT - SOCK, 0)), 40, 2.4], [22.60, () => sockP(2).add(v3(0, CUT - SOCK, 0)), 55, 2.6], [27.40, () => W('E', -0.98, 9.18, -0.05), 22, 1.4]];
  function fx(t) {
    let n = 0; const put = (p, d, s, l) => { if (n >= 260) return; q4.setFromUnitVectors(v3(0, 0, 1), d.clone().normalize()); m4.compose(p, q4, v3(s, s, l)); bits.setMatrixAt(n++, m4); }; flashes.forEach((f) => { f.visible = false; });
    for (const [t0, P, N, v] of BURST) { const a = t - t0; if (a < 0 || a > 0.7) continue; const o = P(); if (a < 0.35) { popSpark(flashes[0], t, t0, 0.34); flashes[0].position.copy(o).add(v3(0, 0, 0.05)); } for (let i = 0; i < N; i++) { const life = 0.25 + 0.45 * h1(i, 1); if (a > life) continue; const th = h1(i, 2) * TAU, e = h1(i, 3) - 0.35, s0 = v * (0.35 + 0.65 * h1(i, 4)), d = v3(Math.cos(th) * s0, e * s0, Math.sin(th) * s0 * 0.7 + 0.3), p = o.clone().addScaledVector(d, a); p.y -= 4.9 * a * a; d.y -= 9.8 * a; put(p, d, 0.9 * (1 - a / life) + 0.15, 0.35 + 0.18 * d.length()); } }
    if (t > 28.95 && t < 29.75) for (let i = 0; i < 200; i++) { const st = 28.95 + 0.42 * h1(i, 7), a = t - st, life = 0.18 + 0.32 * h1(i, 1); if (a < 0 || a > life) continue; const o = c(0.915, -0.33 + 0.18 * h1(i, 8), RZ + (i % 2 ? 0.02 : -0.02)), d = v3(-0.5 - 1.5 * h1(i, 2), 1.2 + 2.4 * h1(i, 3), (i % 2 ? 1 : -0.6) * (0.4 + 1.4 * h1(i, 4))), p = o.addScaledVector(d, a); p.y -= 4.9 * a * a; d.y -= 9.8 * a; put(p, d, 1.0 * (1 - a / life) + 0.2, 0.35 + 0.16 * d.length()); }
    if (t > 28.95 && t < 29.3) { popSpark(flashes[1], t, 28.95, 0.30); flashes[1].position.copy(c(0.88, -0.24, RZ + 0.02)); }
    const zero = v3(1e-6, 1e-6, 1e-6); for (let i = n; i < 260; i++) { m4.compose(v3(0, -50, 0), q4, zero); bits.setMatrixAt(i, m4); } bits.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 150; i++) { const st = [...STEPS, 7.67, 8.57][i % 5] + 0.05 * h1(i, 5), a = t - st; if (a < 0 || a > 1.1) { m4.compose(v3(0, -50, 0), q4, zero); } else { const x = lerp(-0.55, 0.65, h1(i, 6)), z = lerp(-0.4, 0.45, h1(i, 9)), y = 2.20 - 0.5 * a - 0.9 * a * a; const s = 0.5 + 1.1 * h1(i, 3) ** 2; m4.compose(c(x + 0.05 * Math.sin(a * 5 + i), y, z), q4, y < 0.01 ? zero : v3(s, s, s)); } dust.setMatrixAt(i, m4); } dust.instanceMatrix.needsUpdate = true;
  }

  // ================================================================ the acting
  const actors = [], act = (n, r, o) => actors.push([n, r, o || {}]);
  const talkAt = (t, k) => { const s = EVENTS.vo[k], L = LINES[k]; if (s === undefined || t < s || t > s + L.duration) return 0; const i = Math.floor((t - s) * 60); let v = 0, n = 0; for (let j = i - 2; j <= i + 2; j++) if (L.env[j] !== undefined) { v += L.env[j]; n++; } return n ? clamp(v / n * 1.05, 0, 1) : 0; };
  const talk = (t) => { let v = 0; for (const k in EVENTS.vo) v = Math.max(v, talkAt(t, k)); return v; };
  const HX = 0.18, HZ = 0.0;
  const grabR = () => ({ t: c(0.612, 1.046, 0.10), f: v3(1, -0.22, 0.10), n: v3(-0.15, -1, 0), g: 0.62, s: 0.2 });
  const pointUp = (x, y, z) => ({ t: c(x, y, z), f: v3(0.02, 1, 0.06), n: v3(-0.15, 0, 1), g: 0.92, p: 1, s: 0.1 });

  function inCar(tt, cam) {                                      // you, standing in the car
    const lp = tt >= J.N ? tt - DUR : tt, t = tt >= J.N ? lp : tt, ti = talk(tt), B2 = (s) => (s === 'L' ? -1 : 1), hx = tt >= J.K && tt < J.H ? -0.34 : HX, hz = tt >= J.K && tt < J.H ? 0.16 : HZ;
    const rest = (s) => ({ t: c(hx + B2(s) * 0.265, 0.93, hz + 0.05), f: v3(-0.04 * B2(s), -1, 0.14), n: v3(-B2(s), 0, 0), g: 0.24 }), beat = 0.014 * Math.sin(t * 5.3) + 0.03 * ti;
    const hold = t > 9.18 && t < J.C, showK = ease(t, 9.35, 9.85), lookAx = ease(t, 10.95, 11.3), fl = tt >= J.F ? ease(t, 24.12, 24.75) * (t < J.I ? 1 : 0) : 0, land = tt >= J.I && tt < J.K ? 1 - ease(t, 30.62, 31.0) : 0, low = tt >= J.I && tt < J.K ? ease(t, 30.7, 31.05) : 0;
    const R = [], L = [];
    // n0, n1
    R.push([win(t, -0.05, 0.13, 4.25, 4.55), grabR()]); L.push([win(t, -0.03, 0.12, 0.9, 1.4), { t: c(-0.30, 1.30, 0.26), f: v3(-0.55, 0.65, 0.5), n: v3(0.2, 0.3, 1), g: 0.05, s: 1.3 }], [win(t, 2.55, 2.85, 4.0, 4.35), pointUp(-0.10, 1.40 + beat, 0.27)]);
    { const w = win(t, 4.42, 4.7, 5.3, 5.55), tug = 0.018 * Math.sin((t - 4.5) * 11); for (const s of ['L', 'R']) (s === 'L' ? L : R).push([w, { t: c(HX + B2(s) * 0.135, 1.225 - tug, 0.235), f: v3(-B2(s) * 0.55, 0.75, -0.15), n: v3(-B2(s) * 0.45, -0.1, -0.9), g: 0.52 }]); }
    R.push([win(t, 5.42, 5.68, 7.70, 7.80), pointUp(0.36, 1.40 + beat, 0.26)]);
    // n2, n3, n4
    R.push([win(t, 7.72, 7.88, 9.7, 10.0), grabR()]); L.push([win(t, 7.72, 7.86, 8.72, 8.9), { t: c(-0.26, 1.28 + 0.05 * Math.sin(t * 9), 0.30), f: v3(-0.6, 0.55, 0.55), n: v3(0.1, 0.2, 1), g: 0.05, s: 1.3 }]);
    const cat = { t: c(-0.13, 1.20, 0.415), f: v3(0.35, 0.10, 1), n: v3(1, 0.05, -0.30), g: lerp(0.05, 0.62, ease(t, 9.16, 9.26)), s: 0.4 }, shw = { t: c(-0.105, 1.295 + 0.008 * Math.sin(t * 2), 0.345), f: v3(0.9, 0.43, -0.05), n: v3(-0.29, 0.52, -0.76), g: 0.62 }; const hw = win(t, 8.86, 9.08, J.C, J.C + 0.1); L.push([hw, cat], [hw * showK, shw]);
    R.push([win(t, 10.05, 10.35, 10.95, 11.2), { t: c(0.215, 1.365, 0.30), f: v3(-0.80, 0.50, 0.30), n: v3(-0.45, -0.35, -0.82), g: 0.92, p: 1 }], [win(t, 12.62, 12.76, J.C, J.C + 0.2), grabR()]);
    // n5, n6
    if (t >= J.D && t < J.F) { const a = lerp(-1.42, 1.45, ease(t, 17.28, 17.75)) + 0.05 * Math.sin(t * 8) * (t < 16.7 ? 1 : 0), w = win(t, 15.6, 15.85, 18.15, 18.45); R.push([w, { t: c(0.44, lerp(1.13, 1.36, ease(t, 17.28, 17.75)) + (t < 16.75 ? 0.02 * Math.sin(t * 9) : 0), 0.30), f: v3(0, Math.sin(a), Math.cos(a)), n: v3(0, -Math.cos(a), Math.sin(a)), g: 0.92, p: 1 }]);
      R.push([win(t, 18.3, 18.6, 19.7, 20.0), { t: c(0.545, 1.26, 0.20), f: v3(1, 0.25, 0.12), n: v3(0, -1, 0.1), g: 0.92, p: 1 }]); const sw = win(t, 19.95, 20.3, 21.8, 22), tip = 0.12 * ease(t, 20.3, 20.75) + 0.012 * Math.sin(t * 4); L.push([sw, { t: c(-0.13, 1.17 + tip, 0.28), f: v3(-0.25, 0.10, 1), n: v3(0, 1, 0), g: 0.10, s: 0.7 }]); R.push([sw, { t: c(0.47, 1.17 - tip, 0.28), f: v3(0.25, 0.05, 1), n: v3(0, 1, 0), g: 0.10, s: 0.7 }]); }
    // n8, n11
    if (fl > 0) { const w2 = 0.05 * Math.sin(t * 6); L.push([fl, { t: c(-0.22, 1.66 + w2, 0.22), f: v3(-0.35, 1, 0.25), n: v3(0.2, -0.2, 1), g: 0.04, s: 1.4 }]); R.push([fl, { t: c(0.56, 1.70 - w2, 0.20), f: v3(0.30, 1, 0.25), n: v3(-0.2, -0.2, 1), g: 0.04, s: 1.4 }]); }
    if (land > 0 || low > 0) { const y = 0.52; L.push([land, { t: c(-0.22, 0.92, 0.32), f: v3(-0.6, 0.1, 0.8), n: v3(0, -1, 0), g: 0.05, s: 1.2 }], [low, { t: c(0.02, 0.83, 0.17), f: v3(0.35, -0.9, 0.25), n: v3(0.2, -0.3, -1), g: 0.25 }]); R.push([land, { t: c(0.55, 0.92, 0.32), f: v3(0.6, 0.1, 0.8), n: v3(0, -1, 0), g: 0.05, s: 1.2 }], [low, { t: c(0.50, y + 0.045 + 0.012 * Math.sin(t * 6), 0.30), f: v3(-0.10, 0.02, 1), n: v3(0, -1, 0), g: 0.03, s: 0.3 }]); }
    const arms = () => ({ L: arm(over(rest('L'), ...L), c(hx - 0.55, low > 0.5 ? 0.9 : 0.85, hz - 0.35)), R: arm(over(rest('R'), ...R), c(hx + 0.50, low > 0.5 ? 0.95 : 0.85, hz - 0.35)) });
    // the face
    const e = exprAt([[-5, 'deadpan'], [-0.55, 'worried'], [-0.05, 'shock'], [1.15, 'worried'], [4.3, 'neutral'], [4.75, 'smug'], [7.68, 'shock'], [8.35, 'nervous'], [8.58, 'ohno'], [9.35, 'worried'], [10.9, 'deadpan'], [11.25, 'worried'], [12.63, 'ohno'], [13.2, 'nervous'], [15.7, 'worried'], [16.75, 'deadpan'], [17.35, 'smug'], [18.4, 'neutral'], [20.0, 'worried'], [22.9, 'deadpan'], [24.12, 'shock'], [29.9, 'nervous'], [30.72, 'deadpan'], [32.1, 'worried']], t, 0.14);
    let look = cam.position.clone(), nod = 0.03 * Math.sin(t * 4) * ti, turn = 0, tilt = 0, lean = 0, blink = 0, up = 0, k2 = 0; const wide = {};
    if (t < 4.4) { const u = win(t, -0.62, -0.25, 1.0, 1.4) + win(t, 2.5, 2.8, 4.0, 4.3); if (u > 0.5) look = c(-0.05, 2.9, 0.1); nod -= 0.34 * u; tilt = 0.05 * u; } if (t > 5.9 && t < 7.6) nod -= 0.05;
    if (t > 7.68 && t < 9.05) { const u = win(t, 7.72, 7.9, 8.8, 9.0); if (u > 0.5) look = c(-0.10, 2.7, 0.3); nod -= 0.26 * u; } if (t > 9.05 && t < 10.95) { look = c(0.02, 1.38, 0.40); nod += 0.22 * win(t, 9.05, 9.3, 10.85, 11.1); turn -= 0.12 * win(t, 9.05, 9.3, 10.85, 11.1); }
    if (t >= 10.95 && t < 12.62) { look = t < 11.42 ? cam.position.clone() : c(0.02 + 0.25 * Math.sin((t - 11.4) * 1.9), 2.6, 0.2); nod -= 0.30 * ease(t, 11.35, 11.6); turn += 0.16 * Math.sin((t - 11.4) * 2.4) * ease(t, 11.5, 11.8); } if (t >= 12.62 && t < J.D) { const u = win(t, 12.64, 12.8, 13.2, 13.45); if (u > 0.5) look = c(0, 2.7, 0.2); nod -= 0.22 * u; k2 = ease(t, 12.62, 12.8) * 0.34; }
    if (t >= 16.75 && t < 17.35) turn += 0.26 * Math.sin((t - 16.75) * 14) * win(t, 16.75, 16.9, 17.15, 17.35); if (t >= J.D && t < 16.6) { look = t < 16.35 ? c(0.35, 0.2, 0.5) : cam.position.clone(); nod += 0.16 * win(t, 15.7, 15.9, 16.3, 16.5); } if (t > 17.4 && t < 18.2) { nod -= 0.12; } if (t > 18.3 && t < J.E) { look = t < 19.8 || (t > 20.7 && t < 21.2) ? Sh.CW.getWorldPosition(v3()) : cam.position.clone(); turn += 0.55 * win(t, 18.3, 18.6, 19.7, 20.0); }
    if (t >= J.F && t < 24.1) { blink = win(t, 23.62, 23.67, 23.69, 23.75); } if (fl > 0) { look = t < 24.6 ? cam.position.clone() : c(0.1, 1.2, 0.8); up = 0.115 * fl; nod -= 0.10 * fl; tilt = 0.10 * Math.sin(t * 2.4) * fl; }
    if (tt >= J.I && tt < J.K) { const hits = HEADT.reduce((s, h) => s + (t > h && t < h + 0.4 ? Math.exp(-(t - h) / 0.09) : 0), 0); nod += 0.20 * hits + 0.02 * low; blink = Math.max(blink, Math.min(1, hits * 1.4)); lean = 0.18 * land + 0.52 * low; k2 = 0.55 * land + 0.34 * low; nod -= 0.32 * low; if (low > 0.5 && t < 31.35) look = c(0.5, 0.5, 0.45); }
    if (tt >= J.K && tt < J.H) { look = c(0.36, 2.25, 0.12); nod = -0.50; turn = 0.45; tilt = -0.05; }
    const legs = k2 > 0.01 || fl > 0.01 ? (() => { const f = fl; const m = (s) => { const q = f * 0.10 * Math.sin(t * 7 + (s === 'L' ? 0 : 2)); return { hip: k2 * 1.15 + 0.10 * low + f * 0.35 + q, knee: k2 * 2.1 + f * 0.7 - q, out: 0.05 + 0.10 * f + 0.05 * k2, foot: k2 * 0.95 - f * 0.4 }; }; return { L: m('L'), R: m('R') }; })() : undefined;
    pose(host, t, { x: hx, z: hz, yaw: tt >= J.K && tt < J.H ? 0.5 : 0, floor: CY + 0.002, up, energy: tt >= J.F && t < 24.1 ? 0.12 : 0.8, look, arms, o: { expr: e, talk: ti, nod, turn, tilt, lean, blink, legs, side: low * 0.10, face: wide } });
    act('you', host.root, { air: fl > 0 || (tt >= J.F && t < 24.2) }); return { f: headW(host), hold };
  }

  function sellerTop(t, cam) {                                   // his face in the hatch, seen from below
    const k = ease(t, 32.72, 33.02), over1 = 1 + 0.12 * Math.sin(Math.PI * ramp(t, 32.95, 33.2)); void over1; const X = 0.385, tgt = c(X + 0.01 * Math.sin(t * 5), lerp(RY + 0.80, RY + 0.40, k), lerp(0.42, 0.22, k)), look = t < 33.25 ? cam.position.clone() : headW(host);
    const arms = () => ({ R: arm([[1, { t: c(X + 0.215, RY + 0.10, 0.22), f: v3(0.05, -0.55, -0.8), n: v3(-0.9, -0.1, 0.1), g: 0.50 }]], c(X + 0.6, RY + 0.6, 0.7)), L: arm([[1, { t: c(HATCH.x0 - 0.05, RY + 0.055, 0.28), f: v3(0.30, -0.15, -0.95), n: v3(0, -1, 0.1), g: 0.10, s: 0.9 }]], c(X - 0.7, RY + 0.6, 0.7)) });
    const P = { x: X, z: 0.8, yaw: Math.PI, lean: -1.05, floor: CY + RY, look, arms, energy: 0.4, o: { expr: exprAt([[30, 'proud'], [32.9, 'grin']], t, 0.2), nod: -0.45, tilt: 0.10 * Math.sin(t * 3.2), legs: { L: { hip: 2.4, knee: 2.65, out: 0.25 }, R: { hip: 2.4, knee: 2.65, out: 0.25 } } } }; const q = pose(seller, t, P); for (let i = 0; i < 2; i++) { seller.root.position.add(tgt.clone().sub(headW(seller))); seller.root.updateMatrixWorld(true); q.re(); } inHand(axe, seller, 'R', -1, -0.33, 0.4); act('salesman', seller.root, { air: true });
  }

  function roofScene(t, cam) {                                   // the roof: he sells, you listen
    const ti = talk(t), hx = 0.385, hz = 0.14, HF = RY - 0.985; const give = win(t, 39.15, 39.5, 41.05, 41.35), take = ease(t, 39.75, 40.05), sh = win(t, 41.75, 42.05, 42.75, 43.0);
    const tagAt = c(0.055, 3.105 + 0.006 * Math.sin(t * 3), 0.37);
    { const lk = t < 39.35 ? headW(seller) : t < 41.15 ? tagAt.clone() : t < 41.72 ? c(-0.05, 3.1, -0.42) : cam.position.clone(), hand = (s) => ({ t: c(hx + s * 0.225, RY + 0.072, 0.455), f: v3(-s * 0.18, -0.04, 1), n: v3(0, -1, 0), g: 0.03, s: 0.6 });
      const arms = () => ({ R: arm(over(hand(1), [sh, { t: c(hx + 0.30, RY + 0.50 + 0.02 * ti, 0.42), f: v3(0.55, 0.35, 0.75), n: v3(-0.1, 1, 0.1), g: 0.08, s: 0.9 }]), c(hx + 0.38, RY + 0.05, -0.15)), L: arm(over(hand(-1), [take * give, { t: tagAt.clone().add(v3(0.232, -0.165, -0.02)), f: v3(-0.45, 0.85, 0.15), n: v3(-0.7, -0.35, 0.5), g: 0.42 }], [sh, { t: c(hx - 0.24, RY + 0.46 + 0.02 * ti, 0.42), f: v3(-0.45, 0.35, 0.8), n: v3(0.1, 1, 0.1), g: 0.08, s: 0.9 }]), c(hx - 0.40, RY + 0.02, -0.10)) });
      const e = exprAt([[38, 'shock'], [39.0, 'worried'], [39.6, 'neutral'], [40.35, 'annoyed'], [41.35, 'shock'], [41.72, 'deadpan']], t, 0.18), turn = t < 39.35 ? -0.55 : t < 41.15 ? -0.34 : t < 41.72 ? -0.6 : 0; const w = (a) => ease(t, a, a + 0.25);
      const tn = lerp(lerp(lerp(-0.55, -0.34, w(39.3)), -0.65, w(41.12)), 0, w(41.68)); void turn; pose(host, t, { x: hx, z: hz, yaw: 0, floor: CY + HF, energy: 0.5, look: lk, arms, o: { expr: e, talk: ti * (t > 41.4 ? 1 : 0.7), nod: (t < 39.35 ? -0.22 : t < 41.1 ? 0.12 : 0) + 0.03 * Math.sin(t * 5) * ti, turn: tn, tilt: 0.06 * sh, blink: 0 } }); act('you', host.root, { air: true }); }
    const sx = -0.40, sz = 0.14, wink = win(t, 42.86, 42.95, 43.12, 43.25), lift = ease(t, 42.75, 43.15), fla = win(t, 41.12, 41.45, 42.2, 42.6), bow = win(t, 38.55, 38.8, 38.95, 39.25);
    const L = over({ t: c(sx - 0.27, RY + 0.98, sz + 0.12), f: v3(0, -1, 0.15), n: v3(1, 0, 0), g: 0.3 }, [win(t, 38.4, 38.6, 39.0, 39.3), { t: c(sx - 0.18, RY + 1.32, sz + 0.34), f: v3(-0.3, 0.6, 0.6), n: v3(0.2, 0.6, 0.8), g: 0.08, s: 0.9 }], [give, { t: tagAt.clone().add(v3(-0.16, 0.13, -0.05)), f: v3(0.92, -0.05, 0.32), n: v3(0.15, -0.9, 0.3), g: 0.45 }], [fla, { t: c(sx - 0.20, RY + 1.10, sz + 0.36), f: v3(-0.15, 0.40, 0.9), n: v3(0.25, 0.9, -0.35), g: 0.06, s: 0.8 }]);
    const up = { t: c(sx + 0.40, RY + 1.50, sz + 0.14), f: v3(-0.30, 0.75, 0.50), n: v3(-0.6, -0.5, 0.55), g: GRIP }, shd = { t: c(sx - 0.30 + 0.0, RY + 1.18, sz + 0.24), f: v3(0.1, 0.35, 0.9), n: v3(1, 0.2, 0), g: GRIP }; void shd; const Rr = over({ t: c(sx + 0.05 - 0.33, RY + 1.14, sz + 0.27), f: v3(0.05, 0.25, 1), n: v3(-1, 0, 0), g: GRIP }, [lift, up]);
    // he is right-handed: the axe rests on his far shoulder, then goes up
    const armsS = () => ({ L: arm(L, c(sx - 0.6, RY + 0.9, sz - 0.2)), R: arm(over({ t: c(sx + 0.20, RY + 1.16, sz + 0.27), f: v3(-0.25, 0.45, 0.85), n: v3(-0.95, 0.1, -0.2), g: GRIP }, [lift, up]), c(sx + 0.45, RY + 0.75, sz - 0.1)) }); void Rr;
    const e2 = exprAt([[38, 'grin'], [39.6, 'proud'], [40.2, 'grin'], [41.2, 'excited'], [42.3, 'proud'], [42.85, 'grin']], t, 0.2), face = wink > 0.01 ? { eyeBlinkLeft: wink, cheekSquintLeft: wink * 0.7 } : undefined, lk2 = t < 41.1 || (t > 41.7 && t < 42.75) ? headW(host) : t < 41.7 ? c(0, 3.2, -0.42) : cam.position.clone();
    pose(seller, t, { x: sx, z: sz, yaw: lerp(0.62, 0.25, lift), floor: CY + RY + 0.002, energy: 1, look: lk2, arms: armsS, o: { expr: e2, face, talk: 0, nod: 0.16 * bow + 0.10 + 0.05 * Math.sin(t * 6) * give + 0.02 * lift, turn: 0.10 + 0.10 * give - 0.25 * lift, tilt: 0.10 * Math.sin(t * 2.7) + 0.10 * wink, lean: 0.10 * bow + 0.05 * give } }); act('salesman', seller.root); inHand(axe, seller, 'R', 1, -0.06);
    // the price tag, and its string to his fingers
    tagP.visible = give > 0.02; tagP.position.copy(tagAt).add(v3(0, -0.02 - 0.25 * (1 - give), 0)); tagP.rotation.set(-0.08, 0.10, 0.05 * Math.sin(t * 5)); tagP.scale.setScalar(Math.max(0.001, pop(t, 39.12, 0.3) * give));
    const near = t > 39.4 && t < 41.05 ? tagAt : t > 41.9 && t < 42.95 ? headW(host) : headW(seller); return { focus: [[near === tagAt ? 'the tag' : 'a face', near, near === tagAt ? tagP : (t > 41.9 && t < 42.95 ? host.root : seller.root), 0.95]], fd: cam.position.distanceTo(near) };
  }

  const CUTT = 36.55; function hallScene(t, cam) {
    const a = t - CUTT, fall = a <= 0 ? 0 : Math.min(DROP, 4.9 * a * a), hit = a - Math.sqrt(DROP / 4.9), yP = HP - fall + (hit > 0 ? 0.022 * Math.sin(hit * 30) * Math.exp(-hit / 0.16) : 0); Hl.P.position.y = yP; const spr = a <= 0 ? 0 : clamp(a / 0.08, 0, 1); Hl.dogs.forEach((d, i) => { d.rotation.z = (i ? 1 : -1) * lerp(-0.75, 0.10, spr); }); Hl.spring.scale.y = lerp(1.55, 0.9, spr);
    const top = yP + 2.60, B = Hl.BEAM - 0.13, cut = 5.62; if (a <= 0) { Hl.ropeA.userData.set((u, p) => p.set(0.004 * Math.sin(u * 20 + t * 60) * (t > 35.5 ? 1 : 0.4), lerp(top - 0.03, B, u), 0)); Hl.ropeB.visible = false; } else { Hl.ropeB.visible = true; Hl.ropeA.userData.set((u, p) => p.set(0.22 * Math.sin(a * 5) * Math.exp(-a / 1.4) * (1 - u) ** 2, lerp(cut + 0.25 * (1 - Math.exp(-a / 0.06)), B, u), 0.08 * Math.sin(a * 7) * (1 - u) ** 2), true, false); const L = cut - HP - 2.6 + 0.03, th0 = 2.3 * (1 - Math.exp(-a / 0.12) * Math.cos(a * 9)); let px = 0, py = top - 0.03, pz = 0, l = 0; Hl.ropeB.userData.set((u, p) => { const ds = (u - l) * L; l = u; const th = th0 * u; px -= Math.sin(th) * ds; py += Math.cos(th) * ds; pz += Math.sin(th) * ds * 0.3; p.set(px, py, pz); }, false, true); }
    Hl.crowd(t, CUTT);
    const X = 0.06, Z = 0.22, w = (x, y, z) => W('H', x, y + yP, z), hatK = win(t, 37.05, 37.40, 38.4, 38.9), ta = win(t, 33.0, 33.6, 36.35, 36.6), wob = a > 0 ? Math.exp(-a / 0.30) : 0;
    const hatP = () => seller.headG.localToWorld(v3(0.150, seller.LM.eyY + 0.085, 0.02)); let LK = cam.position.clone(); if (t < 36.3) LK = W('H', Math.sin(t * 1.3) * 3, 1.7, 5);
    const arms = () => ({ L: arm(over({ t: w(X - 0.27, 0.95, Z + 0.06), f: v3(0, -1, 0.1), n: v3(1, 0, 0), g: 0.2 }, [ta, { t: w(X - 0.50, 1.36 + 0.03 * Math.sin(t * 3), Z + 0.18), f: v3(-0.85, 0.35, 0.3), n: v3(0.1, 0.75, 0.6), g: 0.05, s: 0.9 }], [wob, { t: w(X - 0.46, 1.20, Z + 0.24), f: v3(-0.7, 0.2, 0.6), n: v3(0, -1, 0), g: 0.05, s: 1 }], [hatK, { t: w(X - 0.47, 1.22, Z + 0.22), f: v3(-0.8, 0.15, 0.5), n: v3(0, 0.9, 0.4), g: 0.05, s: 0.8 }]), w(X - 0.6, 0.8, Z - 0.3)),
      R: arm(over({ t: w(X + 0.27, 0.95, Z + 0.06), f: v3(0, -1, 0.1), n: v3(-1, 0, 0), g: 0.2 }, [ta, { t: w(X + 0.50, 1.40 - 0.03 * Math.sin(t * 3), Z + 0.18), f: v3(0.85, 0.35, 0.3), n: v3(-0.1, 0.75, 0.6), g: 0.05, s: 0.9 }], [wob, { t: w(X + 0.46, 1.20, Z + 0.24), f: v3(0.7, 0.2, 0.6), n: v3(0, -1, 0), g: 0.05, s: 1 }], [hatK, { t: w(X + 0.30, 1.80 + 0.17 * ease(t, 37.3, 37.6), Z + 0.10), f: v3(-0.62, 0.45, 0.10), n: v3(-0.35, -0.75, 0.2), g: 0.45 }]), w(X + 0.62, 1.0, Z - 0.25)) });
    const e = exprAt([[33, 'proud'], [36.56, 'shock'], [36.85, 'proudChin'], [37.4, 'grin']], t, 0.12); pose(seller, t, { k: 'H', x: X, z: Z, yaw: 0, floor: yP + 0.002, look: LK, arms, o: { expr: e, nod: t < 36.4 ? 0.14 : 0.10 * hatK, turn: t < 36.4 ? 0.22 * Math.sin(t * 1.3) : 0, tilt: 0.08 * hatK, lean: 0.10 * hatK, legs: wob > 0.05 ? { L: { hip: 0.30 * wob, knee: 0.62 * wob, out: 0.08, foot: 0.3 * wob }, R: { hip: 0.30 * wob, knee: 0.62 * wob, out: 0.08, foot: 0.3 * wob } } : undefined } }); act('inventor', seller.root, { air: true });
    const lift = ease(t, 37.3, 37.6) * (1 - ease(t, 38.5, 38.9)), H0 = seller.hat.userData.p0 || (seller.hat.userData.p0 = seller.hat.position.clone()); seller.hat.position.copy(H0).add(v3(0.06 * lift, 0.19 * lift, 0.02 * lift)); seller.hat.rotation.set(-0.09, 0, -0.35 * lift); void hatP; axe.visible = false;
    // the helper on his scaffold, with the axe
    const hx = 1.40, u = t - CUTT, ang = u < -1.0 ? 0 : u < -0.14 ? ease(u, -1.0, -0.35) : u < 0 ? 1 - ((u + 0.14) / 0.14) ** 2 * 1.6 : lerp(-0.6, -0.2, ease(u, 0.3, 1)), s = (x, y, z) => W('H', x, y + SCAF, z), hi = { t: s(hx - 0.10, 1.72, 0.34), f: v3(-0.3, 0.75, -0.2), n: v3(-0.6, -0.1, -0.7), g: 0.52 }, mid = { t: s(hx - 0.30, 1.20, 0.34), f: v3(-0.85, 0.25, 0.1), n: v3(-0.2, -0.4, -0.85), g: 0.52 }, lo = { t: s(hx - 0.42, 1.16, 0.42), f: v3(-1, -0.12, -0.1), n: v3(-0.1, -0.35, -0.9), g: 0.52 };
    const aR = ang >= 0 ? [[1 - ang + 0.001, mid], [ang, hi]] : [[1 + ang, mid], [-ang + 0.001, lo]], offs = (p) => ({ ...p, t: p.t.clone().add(v3(0.13, -0.02, -0.13)) }); pose(helper, t, { k: 'H', x: hx, z: 0.10, yaw: -1.35, floor: SCAF + 0.002, look: u < 0.3 ? W('H', 0, 5.6, 0) : seller.root.position.clone().add(v3(0, 1.6, 0)), arms: () => ({ R: arm(aR, s(hx + 0.2, 0.6, 0.9)), L: arm(aR.map(([q, p]) => [q, offs(p)]), s(hx + 0.1, 0.6, -0.7)) }), o: { expr: exprAt([[33, 'neutral'], [36.6, 'nervous']], t, 0.2), nod: 0.10, turn: -0.10, lean: 0.12 - 0.10 * Math.max(0, ang) + 0.14 * Math.max(0, -ang) } }); act('helper', helper.root); inHand(axe2, helper, 'R', 1, -0.10);
    const f = t < 36.7 ? W('H', 0.45, 4.2, 0.35) : headW(seller); return { focus: [[t < 36.7 ? 'the hoist' : 'his face', f, t < 36.7 ? SETS.H : seller.root, 0.95]], fd: cam.position.distanceTo(f) };
  }

  function update(t, camera) {
    const set = setOf(t); for (const k in SETS) SETS[k].visible = k === set; host.root.visible = seller.root.visible = helper.root.visible = axe.visible = axe2.visible = false; actors.length = 0; camera.updateMatrixWorld(true); if (typeof window !== 'undefined') window.__cam = camera; CY = carY(t); if (seller.hat.userData.p0) { seller.hat.position.copy(seller.hat.userData.p0); seller.hat.rotation.set(-0.09, 0, 0); } if (set === 'H') CY = 0;
    { const hid = t >= J.K && t < J.H; for (const k of ['L', 'R']) seller.legs[k].hp.scale.setScalar(hid ? 0.02 : 1); seller.tails = seller.tails || seller.hips.getObjectByName('coat tails'); seller.tails.visible = !hid; }                    // kneeling behind the hatch, his legs are out of the picture
    lights(set, t); bits.visible = set === 'E'; dust.visible = set === 'E'; fx(set === 'E' ? t : -9); if (set === 'H') { const r = hallScene(t, camera); return { subjects: [], focus: r.focus, focusDist: r.fd, actors: actors.slice() }; }
    // ---- the shaft
    C.position.y = CY; const la = swingOf(t); Sh.fw.visible = t >= J.K && t < J.H; Car.lamp.rotation.z = la; Car.lamp.rotation.x = la * 0.35; Car.ptr.rotation.z = 0.25 - carBase(t) * 0.22 + 0.10 * Math.sin(la * 6); Car.setJaws(t >= 28.0 && t < J.K ? ease(t, 28.80, 28.95) : 0); Car.lid.rotation.z = -(t >= J.K && t < J.H ? 1.75 * ease(t, 32.42, 32.74) : t >= J.M && t < J.N ? 2.15 : 0); ropes(t);
    shadow.visible = t < J.B || (t >= J.E && t < J.F) || t >= J.N; if (shadow.visible) { shadow.position.set(t >= J.E && t < J.F ? 0.02 : 0.44, CY + RY + 0.80, Sh.BZ + 0.135); shadow.userData.set(axeAng(t), 1, 0.4 * Math.sin(t * 1.7)); } tagP.visible = false; chunk.visible = false; C.visible = !(t >= J.V && t < J.J) && !(t >= 14.2 && t < J.D);
    const Fc = (n, p, root, need = 0.95) => ({ focus: [[n, p, root, need]], fd: camera.position.distanceTo(p) }); let r;
    if (t >= J.M && t < J.N) r = roofScene(t, camera);
    else if (t >= J.C && t < J.D) r = Fc(t < 15 ? 'the last rope' : 'the wheel', v3(t < 15 ? 0 : 0.4, camRaw(t).look.y, RZ), null);
    else if (t >= J.V && t < J.J) r = Fc('the governor', W('E', -1.28, 9.05, 0), Sh.gov.g);
    else if (t >= J.J && t < J.I) r = Fc('the jaws', c(0.92, -0.20, RZ + 0.1), null);
    else {
      const h = inCar(t, camera); if (t >= J.K && t < J.H) { sellerTop(t, camera); r = Fc(t < 32.75 ? 'the hatch' : 'his face', t < 32.75 ? c(0.38, RY, 0.14) : headW(seller), t < 32.75 ? C : seller.root); }
      else if ((t > 5.92 && t < J.B) || (t >= J.E && t < J.F)) r = Fc('the ropes', c(0, RY + 0.75, RZ), SETS.E); else if (t < 0.7 || t > 44.0) r = Fc('the rope', c(-0.18, RY + CUT, RZ), SETS.E); else if (t > 9.7 && t < 10.95) r = Fc('the cut end', c(0.02, 1.42, 0.38), SETS.E); else if (t > 18.6 && t < J.E) r = Fc('you', h.f, host.root); else r = Fc('your face', h.f, host.root);
      // the red axe that slides in by the humming ropes
      if (t > 6.4 && t < J.B) { const k = ease(t, 6.45, 6.75), tap = 0.03 * Math.max(0, Math.sin((t - 6.8) * 16)) * ease(t, 6.8, 6.85); axe.visible = true; axe.position.copy(c(lerp(1.25, 0.60, k) + 0.0 + tap, RY + 0.36, -0.26)); axe.rotation.set(0.12, Math.PI, -0.10); }
      // the bit of rope that falls past, and the hand that catches it
      if (t > 8.70 && t < J.C) { const wr = host.arms.L.wr; wr.updateWorldMatrix(true, false); const g = wr.localToWorld(v3(0, -0.085, 0.030)), ax = v3(1, 0.12, 0.25).normalize().transformDirection(wr.matrixWorld), tc = 9.20, d = tc - t; const mid = d > 0 ? g.clone().add(v3(0, 0.5 * 9.8 * 0 + 3.0 * d + 4.0 * d * d, 0.02 * d)) : g; if (d > 0) ax.applyAxisAngle(v3(0, 0, 1), d * 5); chunk.visible = true; const sgn = ax.y < 0 && d <= 0 ? -1 : 1; ax.multiplyScalar(sgn); chunk.userData.set((u, p) => p.copy(mid).addScaledVector(ax, lerp(-0.085, 0.165, u)), true, true); }
    }
    const ht = host.root.visible ? host.headG.localToWorld(v3(0, host.LM.topY + 0.035, 0.02)).sub(v3(0, CY, 0)) : v3(HX, 1.7, 0); groceries(t, ht);
    return { subjects: [], focus: r.focus, focusDist: r.fd, actors: actors.slice() };
  }

  // ================================================================ the 2D overlay
  const FONT = (px) => `900 ${px}px Inter, "Noto Color Emoji"`;
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const STY = { fact: ['#14213d', '#ffd23a'], bad: ['#ff3b4e', '#ffffff'], ok: ['#1fbf6a', '#ffffff'], dark: ['rgba(10,12,16,0.78)', '#ffffff'] };
  function pillTag(g, W2, x, y, text, style, s, { px = 60, sub = null } = {}) {
    if (s <= 0.002) return; const [bg, fg] = STY[style]; g.save(); g.translate(x, y); g.scale(s, s); g.font = FONT(px); const tw = g.measureText(text).width; let sw = 0; if (sub) { g.font = FONT(Math.round(px * 0.46)); sw = g.measureText(sub).width; g.font = FONT(px); }
    const k = Math.min(1, (W2 - 140) / Math.max(tw, sw)); g.scale(k, k); const h = px * 1.55 + (sub ? px * 0.66 : 0), w = Math.max(tw, sw) + px * 1.1; g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 22; g.shadowOffsetY = 9; rr(g, -w / 2, -h / 2, w, h, Math.min(h / 2, 44)); g.fillStyle = bg; g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.stroke();
    g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = fg; g.fillText(text, 0, -(sub ? px * 0.33 : 0) + px * 0.04); if (sub) { g.font = FONT(Math.round(px * 0.46)); g.globalAlpha = 0.92; g.fillText(sub, 0, px * 0.56); } g.restore();
  }
  const TAGS = [
    [5.80, 7.10, 'MY ELEVATOR. OTHERS DIFFER', 'dark', { px: 46, y: 0.875 }],
    [9.98, 10.90, 'NOT WORN. CUT.', 'bad', { px: 62, y: 0.80 }],
    [17.42, 18.70, 'IF THE BRAKE SLIPS', 'dark', { px: 52, y: 0.875 }],
    [26.95, 27.80, 'TOO FAST!', 'bad', { px: 76, y: 0.655 }],
    [31.05, 32.10, 'KNEE HIGH', 'fact', { px: 62, y: 0.885, sub: 'SLOW ELEVATOR, OUR ESTIMATE' }],
    [33.75, 35.35, '1854', 'fact', { px: 92, y: 0.86, sub: 'REAL EVENT, MADE-UP MOUSTACHE' }],
    [36.80, 38.35, 'IT FELL A FEW INCHES', 'fact', { px: 54, y: 0.875 }],
    [42.15, 43.25, '💬 STAIRS OR ELEVATOR?', 'ok', { px: 54, y: 0.875 }],
  ];
  // how many ropes are left: five little ropes, one goes grey at each snap
  const LEFT = [[0.35, 2.4], [7.35, 9.35], [12.45, 13.42], [22.45, 23.10]];
  function counter(g, t, W2, H2) {
    for (const [a, b] of LEFT) { if (t < a || t > b + 0.15) continue; const s = pop(t, a, 0.2) * (1 - ease(t, b, b + 0.15)); g.save(); g.translate(W2 / 2, H2 * 0.875); g.scale(s, s); g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 22; g.shadowOffsetY = 9; rr(g, -250, -72, 500, 144, 44); g.fillStyle = 'rgba(12,14,18,0.86)'; g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke();
      let left = 0; for (let i = 0; i < 5; i++) { const age = ageOf(i, t), x = -196 + i * 48, ok = age === null; if (ok) left++; g.lineCap = 'round'; g.lineWidth = 17; g.strokeStyle = ok ? '#ffd23a' : '#5a5f68'; const y1 = 44, y0 = -44; g.beginPath(); if (ok) { g.moveTo(x, y0); g.lineTo(x, y1); } else { const k = Math.min(1, age / 0.12); g.moveTo(x, y0); g.lineTo(x - 2 * k, y0 + 24); g.moveTo(x + 2 * k, y1); g.lineTo(x, y1 - 24); } g.stroke(); if (!ok && age < 0.35) { g.globalAlpha = 1 - age / 0.35; g.fillStyle = '#ff3b4e'; g.beginPath(); g.arc(x, 0, 14 + age * 120, 0, 7); g.fill(); g.globalAlpha = 1; } }
      g.font = FONT(84); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = left <= 1 ? '#ff5b66' : '#fff'; const k = SNAP.reduce((m, [, q]) => (t >= q && t < q + 0.25 ? 1 + 0.4 * Math.sin((t - q) / 0.25 * Math.PI) : m), 1); g.translate(62, 5); g.scale(k, k); g.fillText(String(left), 0, 0); g.scale(1 / k, 1 / k); g.font = FONT(44); g.fillText('LEFT', 62, 2); g.restore(); }
  }
  // the seesaw: you and the car go up, the weight goes down
  function arrows(g, t, W2, H2, cam) {
    const s = win(t, 19.15, 19.4, 21.35, 21.55); if (s <= 0.01) return; const pr = (p) => { const q = p.clone().project(cam); return [(q.x + 1) / 2 * W2, (1 - q.y) / 2 * H2]; }; const y0 = 26 * Math.sin(t * 7);
    for (const [p, d, col, txt] of [[c(-0.52, 1.30, 0.75), -1, '#1fbf6a', 'LIGHT'], [Sh.CW.getWorldPosition(v3()).add(v3(0, 0.62, 0.2)), 1, '#ff3b4e', 'HEAVY']]) { const [x, y] = pr(p); g.save(); g.translate(clamp(x, 120, W2 - 120), y + d * y0); g.scale(s, s); g.lineJoin = 'round'; g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 18; g.beginPath(); g.moveTo(0, d * 118); g.lineTo(66, d * 38); g.lineTo(28, d * 38); g.lineTo(28, -d * 84); g.lineTo(-28, -d * 84); g.lineTo(-28, d * 38); g.lineTo(-66, d * 38); g.closePath(); g.lineWidth = 16; g.strokeStyle = '#fff'; g.stroke(); g.shadowColor = 'transparent'; g.fillStyle = col; g.fill(); g.restore(); void txt; }
  }
  // how far you really fell: floor to your hand
  function knee(g, t, W2, H2, cam) { const s = win(t, 30.95, 31.15, 32.05, 32.18); if (s <= 0.01) return; const pr = (p) => { const q = p.clone().project(cam); return [(q.x + 1) / 2 * W2, (1 - q.y) / 2 * H2]; }, [x0, y0] = pr(c(0.70, 0.02, 0.36)), [, y1] = pr(c(0.70, 0.545, 0.36)), ym = lerp(y0, y1, s); g.save(); g.lineCap = g.lineJoin = 'round'; for (const [w, col] of [[26, '#12151b'], [13, '#ffd23a']]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.moveTo(x0 - 42, y0); g.lineTo(x0 + 42, y0); g.moveTo(x0, y0); g.lineTo(x0, ym); g.moveTo(x0 - 42, ym); g.lineTo(x0 + 42, ym); g.stroke(); } g.restore(); }
  function overlay(g, t, W2, H2) { knee(g, t, W2, H2, window.__cam); counter(g, t, W2, H2); arrows(g, t, W2, H2, window.__cam); for (const [t0, t1, text, sty, o] of TAGS) { if (t < t0 || t > t1 + 0.2) continue; pillTag(g, W2, W2 / 2, H2 * (o.y ?? 0.78), text, sty, pop(t, t0) * (1 - ease(t, t1, t1 + 0.2)), o); } }

  scene.updateMatrixWorld(true); void mesh; void box; void cyl; void brass; void glow; void mouthW; void touch;
  return {
    scene, camRaw, update, overlay, host, seller,
    exposure: (t) => ({ E: 1.16, H: 0.86 }[setOf(t)]), bloom: (t) => [{ E: 1.35, H: 2.4 }[setOf(t)], 0.26, 0.45],
    post: (t) => ({ thermal: 0, warp: 0, glare: 0, sat: 1.22, aperture: { E: 0.0011, H: 0.0006 }[setOf(t)] }),
    vignette: 0.22, title: null, cta: null,
    hilite: new Set(['FIVE', 'SNAPPED', 'RELAX', 'ALL', 'TWO', 'THREE', 'AXE', 'FOUR', 'ONE', 'DROP', 'NO', 'UP', 'WEIGHT', 'HEAVIER', 'LAST', 'WHEEL', 'FAST', 'STEEL', 'JAWS', 'THIS', "WHO'S", '1854', 'ROPE', 'CUT', 'HIM', 'KILL', 'SELLING', 'STAIRS', 'ELEVATOR']),
  };
}
