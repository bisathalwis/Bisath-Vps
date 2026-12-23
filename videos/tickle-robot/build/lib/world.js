// "Tickled By My Own Hand": episode 24 (vertical Short, 44.74 s, the creator's own voice, loops).
// Places, joined only inside whips, a white flash or a dark dip:
//   W the garage workshop at night   G the guard's office in the folds at the back of the brain   L the 1998 lab
// The loop has no flash: you fall back on the rug and land exactly on frame 1. The camera there is the robot's own view.
// Everything is a pure function of t. The guard and the eight-handed robot are a cartoon; the tags carry the facts.
import * as THREE from 'three';
import { v3, lerp, smooth, ramp, clamp, mesh } from './core.js';
import { exprAt } from './human.js';
import { makeHostHD, GUARD_LOOK } from './hosthd.js';
import { idle, saccade, fsn, laughAt } from './alive.js';
import { PH } from './ph.js';
import { makeRobot, makeFoamHand, makeHose, aimHand, phys } from './tk/robot.js';
import { buildWorkshop, buildOffice, buildLab, makeMemo, makeMug } from './tk/sets.js';

const J = { A: 3.86, G: 13.80, L1: 21.80, G2: 27.18, L2: 29.10, G3: 32.22, R: 35.82, F: 40.56 }, END = 44.74;
const SJ = [
  { t: J.A, kind: 'whip', dir: 0 }, { t: J.G, kind: 'white', pre: 0.20, post: 0.30 }, { t: J.L1, kind: 'whip', dir: Math.PI }, { t: J.G2, kind: 'whip', dir: Math.PI / 2 },
  { t: J.L2, kind: 'whip', dir: Math.PI / 2 }, { t: J.G3, kind: 'white', pre: 0.12, post: 0.18 }, { t: J.R, kind: 'dark', pre: 0.16, post: 0.22 }, { t: J.F, kind: 'whip', dir: Math.PI / 2 },
];
export const JOINS = [];
export const BEATS = [
  [0, 'frame 1: you on the rug, laughing, legs kicking, foam hands at your ribs'], [0.75, 'a fourth hand dives in'], [1.55, 'a hand rises in front of the lens'], [2.35, 'it waves at us'], [3.1, 'it goes back in for more'],
  [3.86, 'whip: you, standing, hands up: how?'], [5.1, 'you point at us: try it'], [6.2, 'the camera drops to your open palm'], [6.95, 'your finger draws a circle'], [7.7, 'and another'], [8.35, 'up to your bored face'], [8.75, 'TICKLE: ALMOST 0 tag'],
  [9.95, 'you hold up the palm'], [10.95, 'you wiggle the fingers'], [12.2, 'you look at us'], [12.75, 'you tap the back of your head'], [13.3, 'dive past your ear'],
  [13.80, 'white: the folds of the brain, a round door'], [14.7, 'the guard, fast asleep'], [15.4, 'the big TICKLE dial'], [16.35, 'the bell rings, he jerks awake'], [17.0, 'the tube coughs up a memo'], [17.6, 'OUR HAND. MOVING NOW.'], [18.5, 'he takes it'],
  [18.9, 'he waves it off'], [19.8, 'a huge yawn'], [20.45, 'his hand on the knob'], [20.9, 'the needle drops to LOW'],
  [21.80, 'whip: the lab, 1998'], [22.7, 'the robot arm lowers its foam'], [23.4, 'REAL EXPERIMENT tag'], [24.15, 'foam on your palm'], [24.8, 'you push the handle'], [25.6, 'the foam goes with it'], [26.4, 'and back'],
  [27.18, 'whip: the guard sips his tea'], [27.9, 'he does not look up'], [28.5, 'a tiny shrug'], [29.10, 'whip: the handle, slow motion'], [29.9, 'DELAY 0.2 s'], [30.6, 'the foam moves late'], [31.4, 'late again'],
  [32.22, 'white: a second memo: TOUCH, 0.2 s LATE'], [32.95, 'he looks from one to the other'], [33.7, 'he spits out his tea'], [34.15, 'the needle slams to HIGH'], [34.9, 'red light, he grabs the desk'],
  [35.82, 'dark: two eyes light up'], [36.6, 'the lamp clunks on'], [37.45, 'pop, pop: hands'], [38.05, 'all eight, waving'], [38.35, 'NOT SCIENCE. JUST ME. tag'], [38.95, 'you pat it for a switch'], [39.7, 'the hands turn to you'], [40.2, 'your face drops'],
  [40.56, 'whip: you scoot back on the rug, hands creep in'], [41.5, 'closer'], [42.15, 'you point at us'], [42.4, 'the comment prompt'], [43.5, 'got your foot'], [43.9, 'you fall back laughing'], [44.7, 'frame 1'],
];
const O = { W: v3(0, 0, 0), G: v3(0, 0, 3000), L: v3(3000, 0, 0) };
const setOf = (t) => (t < J.G ? 'W' : t < J.L1 ? 'G' : t < J.G2 ? 'L' : t < J.L2 ? 'G' : t < J.G3 ? 'L' : t < J.R ? 'G' : 'W');
const D2R = Math.PI / 180, TAU = Math.PI * 2;
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
const ease = (t, a, b) => smooth(ramp(t, a, b));
const win = (t, a, b, c, d) => ease(t, a, b) * (1 - ease(t, c, d));
const mixA = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));

export function buildWorld(renderer, EVENTS, LINES, HOSTD, GUARDD) {
  const DUR = EVENTS.scene_end;
  JOINS.length = 0; JOINS.push(...SJ);
  const scene = new THREE.Scene(), SETS = {}; for (const k of ['W', 'G', 'L']) { const g = new THREE.Group(); g.position.copy(O[k]); scene.add(g); SETS[k] = g; }
  const hemi = new THREE.HemisphereLight('#fff4e4', '#6a5a48', 0.5); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff0dc', 2.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0002; key.shadow.radius = 4; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#b9d0ff', 0); scene.add(rim, rim.target); const fill = new THREE.DirectionalLight('#b9d0ff', 0.4); scene.add(fill, fill.target);
  const lamp = new THREE.PointLight('#ffffff', 0, 8, 2), lamp2 = new THREE.PointLight('#ffffff', 0, 8, 2); scene.add(lamp, lamp2);
  const placeDir = (L, pos, tgt, ext = 4, near = 0.05, far = 60, nb = 0.006) => { L.position.copy(pos); L.target.position.copy(tgt); L.target.updateMatrixWorld(); if (L.castShadow) { L.shadow.normalBias = nb; Object.assign(L.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near, far }); L.shadow.camera.updateProjectionMatrix(); } };
  const pm = new THREE.PMREMGenerator(renderer), ENV = {}; for (const k of ['dawn', 'day', 'dusk']) ENV[k] = pm.fromEquirectangular(PH[`sky_${k}`]).texture; pm.dispose();
  const W = (k, x, y, z) => O[k].clone().add(v3(x, y, z));

  // ================================================================ the cast
  const host = makeHostHD(HOSTD, {}, 7), guard = makeHostHD(GUARDD, GUARD_LOOK, 11); scene.add(host.root, guard.root);
  for (const H of [host, guard]) { H.root.rotation.order = 'YXZ'; const b = H.root.children.find((c) => c.isMesh && c.material && c.material.depthWrite === false); if (b) b.visible = false; H.root.updateMatrixWorld(true); H.hipH = H.hips.getWorldPosition(v3()).y; }
  host.seed = 7; guard.seed = 11;
  dressGuard(guard);
  // where the foam fingers land: points on the shirt, fixed to the chest and spine bones
  const anchors = {}; { const rc = new THREE.Raycaster(), S = host.cloth.shirt; S.computeBoundingSphere(); for (const [n, o, d, bone] of [['ribL', [-0.7, 1.20, 0.03], [1, 0, 0], 'chest'], ['ribR', [0.7, 1.24, 0.03], [-1, 0, 0], 'chest'], ['sideL', [-0.7, 1.04, 0.04], [1, 0, 0], 'spine'], ['sideR', [0.7, 1.06, 0.04], [-1, 0, 0], 'spine'], ['belly', [0.03, 1.06, 0.8], [0, 0, -1], 'spine'], ['bellyU', [-0.01, 1.17, 0.8], [0, 0, -1], 'chest'], ['low', [0.09, 1.075, 0.8], [0, 0, -1], 'spine'], ['armR', [0.10, 1.32, 0.8], [0, 0, -1], 'chest'], ['bellyL', [-0.09, 1.10, 0.8], [0, 0, -1], 'spine'], ['bellyR', [0.10, 1.14, 0.8], [0, 0, -1], 'chest']]) { rc.set(v3(...o), v3(...d)); const h = rc.intersectObject(S, false)[0]; const p = h ? h.point : v3(...o).addScaledVector(v3(...d), 0.5), B = host[bone]; B.updateWorldMatrix(true, false); anchors[n] = { B, p: B.worldToLocal(p.clone()), n: v3(...d).negate().transformDirection(B.matrixWorld.clone().invert()), ok: !!h }; } }
  const anchor = (n) => { const a = anchors[n]; a.B.updateWorldMatrix(true, false); return { p: a.B.localToWorld(a.p.clone()), n: a.n.clone().transformDirection(a.B.matrixWorld), up: v3(0, 1, 0).transformDirection(a.B.matrixWorld) }; };

  function dressGuard(H) {
    const navy = phys('#1c2b52', { roughness: 0.75, sheen: 0.5, sheenColor: new THREE.Color('#5a6a9a') }), gold = phys('#e8b548', { metalness: 0.95, roughness: 0.25 }), blk = phys('#14161c', { roughness: 0.18, clearcoat: 1 });
    // the cap, in the head's rest coordinates
    const { topY, eyY } = H.LM, c = new THREE.Group(); c.position.set(0, eyY + 0.066, 0.022); c.rotation.x = -0.10; H.headG.add(c);
    const sx = 0.0905, sz = 0.112; mesh(c, new THREE.CylinderGeometry(1, 1, 0.040, 60, 1, true).scale(sx, 1, sz), phys('#14161c', { side: THREE.DoubleSide, roughness: 0.6 }), [0, 0.012, 0]); mesh(c, new THREE.TorusGeometry(1, 0.035, 10, 70).rotateX(Math.PI / 2).scale(sx, 0.10, sz), gold, [0, 0.030, 0]);
    mesh(c, new THREE.LatheGeometry([[0.995, 0.030], [1.10, 0.050], [1.26, 0.072], [1.30, 0.084], [1.24, 0.096], [0.9, 0.104], [0, 0.108]].map((q) => new THREE.Vector2(...q)), 64).scale(sx, 1, sz), navy, [0, 0, 0]); void topY;
    { const P = [], I = [], na = 40, nr = 8, R = (a, u) => { const x = Math.cos(a), z = Math.sin(a), k = 1.0 + 0.50 * u * Math.pow(Math.max(0, z), 0.75); return v3(x * sx * (1 + 0.10 * u) , 0.004 - 0.030 * u * u * Math.max(0, z) - 0.012 * x * x * u, z * sz * k); }; for (const dy of [0, -0.0035]) for (let i = 0; i <= na; i++) for (let k = 0; k <= nr; k++) { const p = R(lerp(0.06, 0.94, i / na) * Math.PI, k / nr); P.push(p.x, p.y + dy, p.z); }
      const q = (s, i, k) => s * (na + 1) * (nr + 1) + i * (nr + 1) + k; for (let i = 0; i < na; i++) for (let k = 0; k < nr; k++) { I.push(q(0, i, k), q(0, i + 1, k), q(0, i, k + 1), q(0, i + 1, k), q(0, i + 1, k + 1), q(0, i, k + 1), q(1, i, k), q(1, i, k + 1), q(1, i + 1, k), q(1, i + 1, k), q(1, i, k + 1), q(1, i + 1, k + 1)); } for (let i = 0; i < na; i++) I.push(q(0, i, nr), q(0, i + 1, nr), q(1, i, nr), q(0, i + 1, nr), q(1, i + 1, nr), q(1, i, nr));
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bg.setIndex(I); bg.computeVertexNormals(); blk.side = THREE.DoubleSide; mesh(c, bg, blk); }
    { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, r = i % 2 ? 0.0095 : 0.020; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } mesh(c, new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 2 }), gold, [0, 0.058, sz * 1.18]).rotation.x = -0.25; }
    // tie, badge, shoulder boards: on the chest bone, touching the shirt
    const rc = new THREE.Raycaster(), S = H.cloth.shirt; S.computeBoundingSphere(); H.root.updateMatrixWorld(true); const front = (x, y) => { rc.set(v3(x, y, 0.8), v3(0, 0, -1)); const h = rc.intersectObject(S, false)[0]; return h ? h.point : v3(x, y, 0.13); }; const on = (o, B) => { B.updateWorldMatrix(true, false); const m = new THREE.Matrix4().copy(B.matrixWorld).invert().multiply(o.matrixWorld); m.decompose(o.position, o.quaternion, o.scale); B.add(o); };
    const nY = 1.4789 * (H.P.height / 1.772) + 0.026, tieM = phys('#a8263a', { roughness: 0.55, sheen: 0.6 }); const T = new THREE.Group(); scene.add(T); const rows = []; for (let i = 0; i <= 16; i++) { const u = i / 16, y = nY - 0.052 - 0.24 * u, w = u < 0.93 ? lerp(0.015, 0.034, u) : lerp(0.034, 0.002, (u - 0.93) / 0.07), z = u < 0.35 ? lerp(front(0.05, nY - 0.09).z + 0.016, front(0, y).z + 0.008, u / 0.35) : front(0, y).z + 0.008; rows.push([y, w, z]); } { const P = [], I = []; rows.forEach(([y, w, z]) => { for (const x of [-1, -0.5, 0, 0.5, 1]) P.push(x * w, y, z + 0.0035 * (1 - x * x)); }); for (let i = 0; i < 16; i++) for (let k = 0; k < 4; k++) { const a = i * 5 + k; I.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); tieM.side = THREE.DoubleSide; mesh(T, g, tieM); } mesh(T, new THREE.SphereGeometry(1, 20, 14).scale(0.019, 0.019, 0.013), tieM, [0, nY - 0.048, rows[0][2] + 0.001]);
    { const p = front(-0.092, nY - 0.145), s = new THREE.Shape(); s.moveTo(-0.021, 0.022); s.quadraticCurveTo(0, 0.032, 0.021, 0.022); s.quadraticCurveTo(0.024, -0.012, 0, -0.030); s.quadraticCurveTo(-0.024, -0.012, -0.021, 0.022); mesh(T, new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2 }), gold, [p.x, p.y, p.z + 0.001]); }
    T.updateMatrixWorld(true); on(T, H.chest); T.traverse((m) => { m.userData.noBody = true; m.frustumCulled = false; }); c.traverse((m) => { m.userData.noBody = true; });
  }

  // ---- placing a skinned body: lean 0 = upright, 90 deg = flat on the back; the lowest point rests on the floor (or the hips on a seat)
  const SAMP = new Map(), _v = v3();
  function sampler(H) { if (SAMP.has(H)) return SAMP.get(H); const L = []; H.root.traverse((m) => { if (!m.isMesh || ['hair', 'beard', 'brow', 'glasses'].includes(m.name) || m.userData.noBody) return; const mt = m.material; if (mt.depthWrite === false || (mt.transparent && mt.opacity < 0.5)) return; const ix = m.geometry.index, n = Math.min(m.isSkinnedMesh ? 500 : 90, ix ? ix.count : 0); if (!n) return; const id = []; for (let k = 0; k < n; k++) id.push(ix.getX(Math.floor(k * ix.count / n))); L.push([m, id]); }); SAMP.set(H, L); return L; }
  function lowest(H) { let lo = 1e9; for (const [m, id] of sampler(H)) { let vis = true; for (let p = m; p; p = p.parent) if (!p.visible) { vis = false; break; } if (!vis) continue; for (const i of id) { m.getVertexPosition(i, _v).applyMatrix4(m.matrixWorld); if (_v.y < lo) lo = _v.y; } } return lo; }
  function pose(H, t, { k = 'W', x = 0, z = 0, yaw = 0, lean = 0, roll = 0, seat = null, floor = 0.018, energy = 1, look, arms, o = {}, up = 0 }) {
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

  // ================================================================ the sets and the props
  const Ws = buildWorkshop(SETS.W), Gs = buildOffice(SETS.G), Ls = buildLab(SETS.L);
  const RB = makeRobot(); SETS.W.add(RB.g); RB.hands.forEach((h) => SETS.W.add(h)); RB.hoses.forEach((h) => SETS.W.add(h)); RB.hoses.forEach((h) => { h.userData.noOcclude = true; });
  const memo1 = makeMemo(['OUR HAND.', 'MOVING', 'NOW.']), memoOK = makeMemo(['OUR HAND.', 'MOVING', 'NOW.'], { stamp: 'US' }), memo2 = makeMemo(['TOUCH:', '0.2 s', 'LATE!'], { col: '#c01f34' }), mug = makeMug(); for (const m of [memo1, memoOK, memo2, mug]) { SETS.G.add(m); }
  const spit = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0052, 10, 8), phys('#d08a45', { roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.62 }), 150); spit.frustumCulled = false; spit.userData.noOcclude = spit.userData.noDepth = true; SETS.G.add(spit);
  const steam = []; { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); const tx = new THREE.CanvasTexture(cv); for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, opacity: 0.25, depthWrite: false })); s.userData.noOcclude = s.userData.noDepth = true; SETS.G.add(s); steam.push(s); } }
  const zz = []; { for (let i = 0; i < 3; i++) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); c.font = '900 110px Inter'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 14; c.strokeStyle = '#23324e'; c.strokeText('Z', 64, 68); c.fillStyle = '#fff'; c.fillText('Z', 64, 68); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, toneMapped: false })); s.userData.noOcclude = s.userData.noDepth = true; SETS.G.add(s); zz.push(s); } }

  { const b = new THREE.Box3(); for (const k in SETS) { SETS[k].updateMatrixWorld(true); SETS[k].traverse((m) => { if (!m.isMesh) return; b.setFromObject(m); if (b.min.y > 2.1 || b.max.y > 2.75 || (k === 'G' && b.max.z > O.G.z + 1.7)) m.castShadow = false; }); } }   // the ceiling, beams and lamps do not block the key light

  // ================================================================ camera keys [t, pos, look, fov, roll(deg)]
  const K = (t, k, p, l, fov = 40, roll = 0) => [t, W(k, ...p), W(k, ...l), fov, roll];
  const F1 = [[0.40, 1.40, 0.36], [0.03, 0.20, -0.33], 54, -7];
  const SEGK = [[
    K(0, 'W', ...F1), K(1.3, 'W', [0.26, 1.36, 0.34], [0.02, 0.21, -0.34], 53, 3), K(2.5, 'W', [0.10, 1.42, 0.40], [0.02, 0.21, -0.33], 53, -3), K(3.86, 'W', [-0.06, 1.36, 0.34], [0.0, 0.22, -0.37], 52, 3),
  ], [
    K(3.86, 'W', [0.12, 1.52, 0.75], [-0.42, 1.49, -0.75], 44), K(5.0, 'W', [-0.10, 1.52, 0.52], [-0.45, 1.50, -0.75], 42), K(5.95, 'W', [-0.22, 1.54, 0.36], [-0.46, 1.50, -0.75], 42), K(6.75, 'W', [-0.32, 1.62, 0.02], [-0.47, 1.17, -0.42], 34), K(8.0, 'W', [-0.38, 1.60, 0.00], [-0.47, 1.17, -0.42], 31),
    K(8.6, 'W', [-0.32, 1.60, 0.22], [-0.46, 1.54, -0.72], 34), K(9.75, 'W', [-0.36, 1.60, 0.16], [-0.46, 1.55, -0.72], 33), K(10.6, 'W', [-0.28, 1.50, 0.66], [-0.46, 1.49, -0.72], 42), K(12.0, 'W', [-0.32, 1.52, 0.58], [-0.46, 1.52, -0.72], 41), K(13.0, 'W', [-0.02, 1.60, 0.10], [-0.44, 1.62, -0.72], 36), K(13.8, 'W', [-0.12, 1.62, -0.66], [-0.44, 1.60, -0.82], 34),
  ], [
    K(13.80, 'G', [0.35, 1.75, 5.4], [0, 1.60, 1.9], 52, 3), K(14.75, 'G', [0.10, 1.48, 2.75], [0.0, 1.18, 0], 46), K(15.6, 'G', [0.06, 1.36, 1.85], [0.05, 1.12, 0], 45), K(16.6, 'G', [-0.02, 1.34, 1.74], [-0.04, 1.12, 0], 45), K(17.35, 'G', [-0.36, 1.26, 1.10], [-0.38, 1.13, 0.10], 36), K(18.15, 'G', [-0.34, 1.26, 1.04], [-0.37, 1.14, 0.10], 35), K(18.95, 'G', [-0.05, 1.33, 1.52], [-0.05, 1.18, -0.05], 41), K(20.1, 'G', [0.0, 1.33, 1.42], [0.0, 1.20, -0.05], 40), K(20.7, 'G', [0.28, 1.34, 1.62], [0.22, 1.16, 0.0], 46), K(21.80, 'G', [0.34, 1.28, 1.46], [0.25, 1.13, 0.02], 45),
  ], [
    K(21.80, 'L', [0.50, 1.75, 2.75], [0.05, 1.18, 0], 48, 2), K(23.0, 'L', [0.35, 1.62, 2.30], [0.05, 1.08, 0.1], 47), K(24.2, 'L', [0.42, 1.52, 1.74], [0.12, 1.09, 0.20], 46), K(25.1, 'L', [0.06, 1.93, 1.80], [0.02, 1.08, 0.24], 51), K(27.18, 'L', [-0.05, 1.90, 1.68], [0.01, 1.07, 0.26], 50),
  ], [
    K(27.18, 'G', [0.12, 1.35, 1.62], [-0.05, 1.19, -0.1], 43), K(29.10, 'G', [0.00, 1.34, 1.42], [-0.05, 1.20, -0.1], 42),
  ], [
    K(29.10, 'L', [-0.12, 1.88, 1.80], [-0.03, 1.09, 0.24], 50, -3), K(30.2, 'L', [0.0, 1.86, 1.74], [0.0, 1.09, 0.24], 50), K(31.2, 'L', [0.10, 1.80, 1.62], [0.05, 1.07, 0.24], 49), K(32.22, 'L', [0.16, 1.70, 1.48], [0.12, 1.05, 0.25], 47),
  ], [
    K(32.22, 'G', [-0.06, 1.33, 1.64], [-0.17, 1.17, 0.0], 46), K(33.1, 'G', [-0.02, 1.33, 1.58], [-0.13, 1.17, 0.0], 45), K(33.72, 'G', [0.05, 1.32, 1.56], [0.0, 1.16, 0.0], 45), K(34.35, 'G', [0.27, 1.32, 1.64], [0.225, 1.14, 0.0], 47), K(35.82, 'G', [0.33, 1.28, 1.48], [0.25, 1.12, 0.02], 46),
  ], [
    K(35.82, 'W', [0.42, 1.12, 1.45], [0.40, 1.14, -0.45], 36), K(36.45, 'W', [0.40, 1.14, 1.58], [0.36, 1.13, -0.45], 38), K(37.05, 'W', [0.12, 1.30, 2.85], [0.09, 1.13, -0.45], 48), K(38.9, 'W', [0.06, 1.34, 2.75], [0.08, 1.15, -0.45], 48), K(39.9, 'W', [-0.02, 1.42, 2.25], [0.0, 1.24, -0.45], 48), K(40.56, 'W', [-0.08, 1.46, 1.90], [-0.05, 1.31, -0.45], 46),
  ], [
    K(40.56, 'W', [0.74, 1.30, 2.42], [0.02, 0.52, 0.46], 52, 4), K(42.0, 'W', [0.64, 1.30, 2.14], [0.02, 0.54, 0.32], 52, -2), K(43.35, 'W', [0.58, 1.28, 1.98], [0.03, 0.53, 0.26], 52, 2), K(44.05, 'W', [0.52, 1.36, 1.02], [0.03, 0.30, -0.12], 53, -4), K(END, 'W', ...F1),
  ]];
  function herm(keys, t, idx) {
    const n = keys.length, V3 = (a) => v3(a[0], a[1], a[2]); if (t <= keys[0][0]) return V3(keys[0][idx]); if (t >= keys[n - 1][0]) return V3(keys[n - 1][idx]);
    let i = 0; while (keys[i + 1][0] < t) i++; const seg = (j) => V3(keys[j + 1][idx]).sub(V3(keys[j][idx])).divideScalar(keys[j + 1][0] - keys[j][0]);
    const tan = (j) => { if (j === 0 || j === n - 1) return v3(); const a2 = seg(j - 1), b2 = seg(j), m = V3(keys[j + 1][idx]).sub(V3(keys[j - 1][idx])).divideScalar(keys[j + 1][0] - keys[j - 1][0]), lim = 1.6 * Math.min(a2.length(), b2.length()); if (a2.dot(b2) <= 0) return v3(); return m.length() > lim ? m.setLength(lim) : m; };
    const t0 = keys[i][0], dt = keys[i + 1][0] - t0, p0 = V3(keys[i][idx]), p1 = V3(keys[i + 1][idx]), m0 = tan(i).multiplyScalar(dt), m1 = tan(i + 1).multiplyScalar(dt), u = (t - t0) / dt, u2 = u * u, u3 = u2 * u;
    return p0.multiplyScalar(2 * u3 - 3 * u2 + 1).add(m0.multiplyScalar(u3 - 2 * u2 + u)).add(p1.multiplyScalar(-2 * u3 + 3 * u2)).add(m1.multiplyScalar(u3 - u2));
  }
  const EV = SEGK.map((l) => l.map((k) => [k[0], [k[1].x, k[1].y, k[1].z], [k[2].x, k[2].y, k[2].z], [k[3], k[4] || 0, 0]]));
  const HITS = [0.02, 16.35, 17.0, 20.9, 29.9, 33.7, 34.15, 36.6, 37.45, 37.7, 37.95, 38.15, 43.5], punch = (x) => HITS.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.30)); }, 0);
  const SHAKE = [[16.35, 0.10, 0.004], [17.0, 0.10, 0.005], [33.7, 0.14, 0.008], [34.15, 0.35, 0.005], [36.6, 0.10, 0.007], [43.5, 0.12, 0.006]];
  const shake = (t) => { const v = v3(); for (const [a, d, amp] of SHAKE) { const u = t - a, k = u > 0 && u < d * 5 ? Math.exp(-u / d) * amp * Math.min(1, u / 0.02) : 0; v.add(v3(Math.sin(t * 91) * k, Math.sin(t * 77 + 1) * k * 0.8, Math.sin(t * 63 + 2) * k * 0.5)); } return v; };
  function camRaw(t) { const e = EV[SJ.filter((j) => t >= j.t).length], fr = herm(e, t, 3), c = { pos: herm(e, t, 1), look: herm(e, t, 2), fov: fr.x, roll: fr.y * D2R }; c.fov *= 1 - 0.045 * punch(t); c.pos.add(shake(t)); return c; }

  // ================================================================ lighting per set
  const BGC = { W: new THREE.Color('#0c1220'), G: new THREE.Color('#3a1024'), L: new THREE.Color('#dfeeec') }, FOG = { G: new THREE.FogExp2('#6a2038', 0.05) };
  const LB = Ws.lampBulb.material, LBE = LB.emissiveIntensity;
  function lights(set, t) {
    scene.background = BGC[set]; scene.fog = FOG[set] || null; scene.environmentRotation.set(0, 0, 0); lamp.intensity = lamp2.intensity = 0;
    if (set === 'W') {
      const on = t < J.R || t > J.F ? 1 : t < 36.6 ? 0 : Math.min(1, 0.55 + 0.45 * ramp(t, 36.66, 36.74)) * (t > 36.70 && t < 36.74 ? 0.35 : 1), fl = t < J.A || t > J.F; LB.emissiveIntensity = 0.02 + LBE * on;
      scene.environment = ENV.dusk; scene.environmentRotation.set(0, 1.2, 0); scene.environmentIntensity = lerp(0.10, 0.42, on); hemi.color.set('#ffe2b8'); hemi.groundColor.set('#5a4660'); hemi.intensity = lerp(0.10, 0.80, on);
      if (fl) placeDir(key, v3(-1.1, 3.2, 1.0), v3(0, 0.2, -0.15), 1.7, 0.4, 8); else if (t < J.G) placeDir(key, v3(-1.7, 2.9, 1.3), v3(-0.45, 1.2, -0.7), 1.5, 0.4, 8, 0.004); else placeDir(key, v3(-0.9, 3.1, 2.0), v3(0, 0.8, -0.5), 2.0, 0.4, 9);
      key.color.set('#ffdcae'); key.intensity = 3.3 * on; placeDir(rim, v3(2.0, 2.3, -2.4), v3(0, 1.0, -0.2)); rim.color.set('#7ab0ff'); rim.intensity = lerp(1.5, 2.1, on); placeDir(fill, v3(1.9, 1.5, 2.6), v3(0, 0.9, -0.3)); fill.color.set('#ffc4b4'); fill.intensity = lerp(0.03, 0.95, on);
      lamp.position.set(0.62, 2.1, -1.6); lamp.color.set('#ff4f98'); lamp.intensity = 2.0; lamp2.position.set(-0.45, 1.45, -1.75); lamp2.color.set('#ffc87a'); lamp2.intensity = 0.9 * on;
    } else if (set === 'G') {
      const al = t > 34.0 && t < J.R ? 0.5 + 0.5 * Math.sin((t - 34.0) * 15) : 0; scene.environment = ENV.dawn; scene.environmentIntensity = 0.40; hemi.color.set('#ffe0c8'); hemi.groundColor.set('#8a3a50'); hemi.intensity = 0.70;
      placeDir(key, W('G', 1.0, 2.55, 2.3), W('G', 0, 1.0, -0.1), 1.9, 0.3, 9, 0.004); key.color.set('#fff0d8'); key.intensity = 2.7; placeDir(fill, W('G', -2.0, 1.6, 2.2), W('G', 0, 1.1, 0)); fill.color.set('#ffc0c8'); fill.intensity = 0.8; placeDir(rim, W('G', -0.6, 2.6, -2), W('G', 0, 1.2, 0)); rim.color.set('#ffb27a'); rim.intensity = 1.1;
      lamp.position.copy(W('G', -0.72, 1.02, 0.55)); lamp.color.set('#ffd89a'); lamp.intensity = 0.14; lamp2.position.copy(W('G', 0.30, 1.32, 0.30)); lamp2.color.set('#ff2f3f'); lamp2.intensity = 1.6 * al; Gs.alarm.material.emissiveIntensity = 0.08 + 6 * al;
    } else {
      scene.environment = ENV.day; scene.environmentRotation.set(0, 2.0, 0); scene.environmentIntensity = 0.50; hemi.color.set('#f4fbff'); hemi.groundColor.set('#a8c4c0'); hemi.intensity = 0.75;
      placeDir(key, W('L', -1.2, 2.7, 2.2), W('L', 0, 0.9, 0.2), 1.8, 0.3, 9, 0.004); key.color.set('#fff8ec'); key.intensity = 2.0; placeDir(fill, W('L', 2.2, 1.6, 2.2), W('L', 0, 1, 0)); fill.color.set('#e4efff'); fill.intensity = 1.1; placeDir(rim, W('L', 1.4, 2.4, -1.6), W('L', 0, 1.2, 0)); rim.color.set('#ffffff'); rim.intensity = 1.2;
    }
  }

  // ================================================================ the acting
  const actors = [], act = (n, r, o) => actors.push([n, r, o || {}]);
  const talkAt = (t, k) => { const s = EVENTS.vo[k], L = LINES[k]; if (s === undefined || t < s || t > s + L.duration) return 0; const i = Math.floor((t - s) * 60); let v = 0, n = 0; for (let j = i - 2; j <= i + 2; j++) if (L.env[j] !== undefined) { v += L.env[j]; n++; } return n ? clamp(v / n * 1.05, 0, 1) : 0; };
  const talk = (t) => { let v = 0; for (const k in EVENTS.vo) v = Math.max(v, talkAt(t, k)); return v; };
  const HX = 0.0, HZ = 0.12;                                                          // where the hips lie on the rug in frame 1

  // hands of the robot: a pose is {p: wrist, f: fingers, n: palm, curl, wig, sp}
  const mixH = (a, b, k) => ({ p: a.p.clone().lerp(b.p, k), f: a.f.clone().lerp(b.f, k).normalize(), n: a.n.clone().lerp(b.n, k).normalize(), curl: lerp(a.curl, b.curl, k), wig: lerp(a.wig, b.wig, k), sp: lerp(a.sp ?? 0.6, b.sp ?? 0.6, k) });
  const onBody = (name, along, t, ph = 0, ex = 0) => { const a = anchor(name), n = a.n, jig = 0.010 * Math.sin(t * 13 + ph), f = along.clone().addScaledVector(n, -along.dot(n)).normalize(); const p = a.p.clone().addScaledVector(n, 0.068 + ex).addScaledVector(f, -0.150 + jig); return { p, f: f.clone().addScaledVector(n, -0.07).normalize(), n: n.clone().negate(), curl: 0.26, wig: 0.75, sp: 0.9 }; };
  const setHand = (i, h, t, S, d0, k = 0.45, sag = 0) => { const H = RB.hands[i], q = RB.hoses[i]; H.visible = q.visible = true; aimHand(H, h.p, h.f, h.n); H.userData.set(t, { curl: h.curl, wig: h.wig, sp: h.sp ?? 0.6, ph: i * 1.7 }); q.userData.set(S, d0, h.p.clone().addScaledVector(h.f, -0.024), h.f, k, sag, 0.012, t); };
  // the robot's shoulders when we look through its eyes: just outside the bottom and sides of the frame
  const POVS = [[-1.05, 0.55, 1.35], [1.15, 0.60, 1.25], [-1.10, 0.30, 0.85], [1.20, 0.32, 0.80], [0.70, 0.75, 1.65], [-0.70, 0.35, 1.75], [0.45, 0.25, 1.95], [-0.35, 0.25, 1.98]].map((q) => v3(...q));

  // you on your back, laughing. tau runs through the loop point (frame 1 is tau = 0), so the end meets the start exactly
  function laughPose(tau) {
    const a = TAU * 1.9 * tau, kick = (p) => ({ hip: 0.95 + 0.34 * Math.sin(a + p), knee: 1.30 + 0.42 * Math.sin(a + p + 1.0), out: 0.02 + 0.03 * Math.sin(a + p), foot: 0.25 * Math.sin(a + p + 2) });
    return { lean: Math.PI / 2 - 0.10, roll: 0.08 * Math.sin(TAU * 0.55 * tau + 0.6), legs: { L: kick(0), R: kick(Math.PI * 0.9) }, nod: 0.42 + 0.07 * Math.sin(TAU * 1.1 * tau), turn: 0.22 * Math.sin(TAU * 0.62 * tau + 0.4), tilt: 0.12 * Math.sin(TAU * 0.5 * tau + 1.4), lb: 0.16 + 0.05 * Math.sin(TAU * 2.4 * tau) };
  }
  const LAUGH = { smile: 1, open: 0.85, wide: 1, smirk: 0, raise: 0.35, angle: 0.25, lid: 0.45, squint: 0.9, round: 0, teeth: 0.1, skew: 0, cheek: 1, jaw: 0.4 };
  function floorScene(t, tau, cam) {
    const fall = t > J.F ? ease(t, 43.66, 44.30) : 1, L = laughPose(tau), sc = 1 - fall; host.setSocks(true);
    const walk = t > J.F ? t - J.F : 0, sh = Math.sin(TAU * 1.5 * walk), z = lerp(lerp(0.46, HZ, ease(t, J.F, 42.9)), HZ, fall), lean = lerp(0.62 + 0.03 * sh, L.lean, fall), move = 1 - ease(t, 42.7, 43.0);
    const jolt = t > 43.48 && t < 43.9 ? Math.sin((t - 43.48) * 30) * Math.exp(-(t - 43.48) / 0.15) : 0;
    const sitLeg = (s) => { const u = sh * (s === 'L' ? 1 : -1) * move, g = s === 'R' ? ease(t, 43.40, 43.56) : 0; return { hip: 1.62 + 0.14 * u + 0.12 * g + 0.15 * jolt, knee: 1.42 + 0.22 * u - 0.55 * g, out: 0.03, foot: 0.05 + 0.2 * g }; };
    const legs = {}; for (const s of ['L', 'R']) { const a = L.legs[s], b = sitLeg(s); legs[s] = {}; for (const k in a) legs[s][k] = lerp(b[k], a[k], fall); }
    const expr = t < J.A ? { ...LAUGH, open: 0.62 + 0.30 * Math.abs(Math.sin(TAU * 2.6 * tau)) } : null, sitE = exprAt([[40, 'nervous'], [42.05, 'excited'], [43.48, 'shock'], [43.72, 'excited']], t, 0.2);
    const e = expr || (() => { const l = { ...LAUGH, open: 0.62 + 0.30 * Math.abs(Math.sin(TAU * 2.6 * tau)) }, o = {}; for (const k in l) o[k] = lerp(sitE[k] ?? 0, l[k], fall); return o; })();
    const pt = win(t, 42.0, 42.3, 43.35, 43.55) * (t > J.F ? 1 : 0);
    const arms = () => {
      const out = {}; for (const s of ['L', 'R']) {
        const q = s === 'L' ? -1 : 1, sp = v3(), A = anchor(s === 'L' ? 'bellyL' : 'bellyR'), wob = 0.035 * Math.sin(TAU * 2.1 * tau + q), hug = s === 'L' ? A.p.clone().addScaledVector(A.n, 0.190 + 0.012 * Math.sin(TAU * 2.6 * tau)).add(v3(-0.055 + wob * 0.4, 0, 0)).addScaledVector(A.up, -0.03) : v3(HX + 0.43 + wob * 0.6, 0.092 + 0.16 * Math.abs(Math.sin(TAU * 1.9 * tau)), HZ - 0.40);
        const hp = v3(HX, 0, z), fl = hp.clone().add(v3(q * (0.30 + 0.02 * sh * q), 0.018 + 0.040 + 0.05 * Math.max(0, sh * q) * move, -0.40)); const fall = t > J.F ? (s === 'L' ? ease(t, 44.02, 44.62) : ease(t, 43.66, 44.30)) : 1; let tg = fl.lerp(hug, fall), f = v3(q * 0.35, -0.05, -1).lerp(s === 'L' ? v3(0.95, 0.10, 0.20) : v3(0.35, 0.10, -0.95), fall).normalize(), n = v3(0, -1, 0).lerp(s === 'L' ? A.n.clone().negate() : v3(0, -1, 0), fall).normalize(); let grip = lerp(0.03, 0.30, fall), point = 0;
        if (s === 'R' && pt > 0) { const cp = cam.position, c0 = host.arms.R.sh.getWorldPosition(v3()), d = cp.clone().sub(c0).normalize(), aim = c0.clone().addScaledVector(d, 0.40).add(v3(0.02, -0.02, 0)); tg = tg.lerp(aim, pt); f = f.lerp(d.clone().add(v3(-0.10, 0.42, 0)), pt).normalize(); n = n.lerp(v3(-0.25, -1, 0), pt).normalize(); grip = lerp(grip, 0.95, pt); point = pt; }
        out[s] = { target: tg, pole: host.arms[s].sh.getWorldPosition(v3()).add(v3(q * 0.55, lerp(0.05, 0.1, fall), lerp(-0.35, 0.25, fall))), aim: { f, p: n }, grip, point, spread: lerp(1.2, 0.5, fall) }; void sp;
      } return out;
    };
    const lk = fall > 0.5 ? cam.position.clone().add(v3(0.3 * Math.sin(TAU * 0.6 * tau), 0, 0)) : t < 42.0 ? v3(0.25 * Math.sin(t * 5), 0.05, 1.2) : cam.position.clone();
    pose(host, tau, { x: HX, z, lean, roll: L.roll * fall, look: lk, arms, energy: 0.6, floor: 0.018 + 0.016 * fall * sc, o: { expr: e, talk: sc * talk(t) * (t < 43.5 ? 1 : 0), blink: fall > 0.6 ? 0.55 + 0.35 * Math.sin(TAU * 1.3 * tau) : 0, legs, nod: lerp(0.12 - 0.12 * pt, L.nod, fall), turn: lerp(0.10 * sh * move, L.turn, fall), tilt: L.tilt * fall, lean: lerp(0.18, L.lb, fall), laugh: fall * 0.8 } });
    act('you', host.root, { air: false });
    // ---- the foam hands
    const up = v3(0, 0, -1), tick = [onBody('bellyU', v3(-0.25, 0, -1), t, 0), onBody('ribR', v3(-0.1, 0.35, -1), t, 2), onBody('ribL', v3(0.1, 0.35, -1), t, 4), onBody('armR', v3(-0.7, 0.2, -0.7), t, 5)]; void up;
    const hover = [[0.42, 0.62, 0.62], [-0.44, 0.52, 0.72], [0.40, 0.34, 1.05], [-0.36, 0.30, 1.12]].map(([x, y, zz2], i) => ({ p: v3(x + 0.02 * Math.sin(TAU * 0.9 * tau + i), y + 0.03 * Math.sin(TAU * 1.1 * tau + i * 2), zz2), f: v3(-x * 0.5, 0.15, -1).normalize(), n: v3(-x * 0.3, -1, 0).normalize(), curl: 0.2, wig: 0.7, sp: 1 }));
    if (t < J.A) {
      const wv = win(t, 1.45, 2.0, 3.05, 3.5), c = cam.position, d = v3(0, 0, -1).applyQuaternion(cam.quaternion), r = v3(1, 0, 0).applyQuaternion(cam.quaternion), u = v3(0, 1, 0).applyQuaternion(cam.quaternion), tw = 0.32 * Math.sin((t - 2.2) * 11) * ease(t, 2.1, 2.3) * (1 - ease(t, 2.95, 3.1));
      const hi = { p: c.clone().addScaledVector(d, 0.62).addScaledVector(r, 0.085).addScaledVector(u, -0.26), f: u.clone().addScaledVector(r, tw).normalize(), n: d.clone().negate(), curl: 0.02, wig: 0.35, sp: 1.3 };
      const dive = ease(t, 0.55, 0.85); tick.forEach((h, i) => { if (i < 3) setHand(i, h, t, POVS[i], v3(0, 0.25, -1).normalize()); });
      setHand(3, tick[3], t, POVS[3], v3(0, 0.3, -1).normalize()); setHand(4, mixH(mixH(hover[0], onBody('bellyR', v3(-0.95, 0, -0.25), t, 1, 0.085), dive), hi, wv), t, POVS[4], v3(-0.1, 0.6, -0.8).normalize()); setHand(5, hover[1], t, POVS[5], v3(0, 0.4, -1).normalize());
      for (const i of [6, 7]) { RB.hands[i].visible = RB.hoses[i].visible = false; }
    } else {
      const foot = (s) => { const L2 = host.legs[s].an; L2.updateWorldMatrix(true, false); const q = L2.getWorldQuaternion(new THREE.Quaternion()), p = L2.localToWorld(v3(0, -0.052, 0.085)), n = v3(0, -1, 0).applyQuaternion(q), f = v3(0, 0, 1).applyQuaternion(q); return { p, n, f }; };
      const fz = (foot('L').p.z + foot('R').p.z) / 2, creep = [[-0.24, 0.30, 0.16], [0.24, 0.26, 0.16], [-0.42, 0.10, 0.14], [0.44, 0.06, 0.14], [0.06, 0.44, 0.22], [-0.10, 0.40, 0.24]].map(([x, dz, y], i) => { const g = ease(t, J.F - 0.1 + i * 0.05, 43.3), st = Math.abs(Math.sin(t * 7 + i * 1.3)); return { p: v3(x, y + 0.05 * (1 - g) + 0.024 * st, fz + dz + 0.10 - 0.17 * g + 0.02 * Math.sin(t * 7 + i * 1.3)), f: v3(-x * 0.35, -0.30, -1).normalize(), n: v3(0, -1, 0.30).normalize(), curl: 0.26, wig: 0.95, sp: 1.1 }; });
      const gR = foot('R'), grab = { p: gR.p.clone().addScaledVector(gR.n, 0.084).addScaledVector(gR.f, -0.13 + 0.01 * Math.sin(t * 13)), f: gR.f.clone(), n: gR.n.clone().negate(), curl: 0.28, wig: 0.9, sp: 1 };
      const go = (i) => (i ? ease(t, 43.70 + 0.04 * i, 44.50 + 0.04 * i) : ease(t, 43.62, 44.22)), out = [mixH(creep[2], tick[0], go(0)), mixH(creep[3], tick[1], go(1)), mixH(creep[0], tick[2], go(2)), mixH(mixH(creep[1], grab, ease(t, 43.30, 43.48)), tick[3], go(3)), mixH(creep[4], hover[0], ease(t, 43.75, 44.4)), mixH(creep[5], hover[1], ease(t, 43.75, 44.4))];
      out.forEach((h, i) => { const k0 = i < 4 ? go(i) : ease(t, 43.75, 44.4), b = 4 * k0 * (1 - k0), sx = [0.30, 0.42, -0.42, -0.62, 0.30, -0.30][i]; h.p.y += b * (i < 4 ? 0.62 : 0.34); h.p.x += b * sx * 0.55; h.f.y -= b * 0.25; h.f.normalize(); const q = (x, y, z) => v3(x, y, z).applyQuaternion(cam.quaternion), k = ease(t, 43.8, 44.5), S0 = cam.position.clone().add(q([-0.42, 0.46, -0.66, 0.70, 0.16, -0.16][i], -0.74, -0.85)); setHand(i, h, t, S0.lerp(POVS[i], k), q(0, 0.05, -1).lerp(v3(0, i < 4 ? 0.28 : 0.45, -1).normalize(), k).normalize()); }); for (const i of [6, 7]) { RB.hands[i].visible = RB.hoses[i].visible = false; }
    }
    RB.g.visible = false; const f = headW(host); return { focus: [['your face', f, host.root, 0.92]], fd: cam.position.distanceTo(f) };
  }

  const HP = [-0.46, -0.75];
  function palmScene(t, cam) {
    host.setSocks(true); RB.g.visible = false; RB.hands.forEach((h) => { h.visible = false; }); RB.hoses.forEach((h) => { h.visible = false; });
    const expr = exprAt([[3, 'shock'], [4.55, 'worried'], [5.35, 'smile'], [6.3, 'neutral'], [8.2, 'deadpan'], [9.9, 'neutral'], [12.0, 'smug'], [12.9, 'sly']], t, 0.25), [x, z] = HP;
    const pm = win(t, 5.95, 6.45, 8.35, 8.75), sh = win(t, 3.6, 3.9, 4.95, 5.25), try_ = win(t, 5.1, 5.4, 5.95, 6.25), same = win(t, 9.75, 10.1, 11.9, 12.25), wig = win(t, 10.75, 11.0, 11.9, 12.2), tap = win(t, 12.3, 12.7, 13.7, 14.2);
    const ch = v3(x, 0, z), palmC = v3(x - 0.005, 1.165, z + 0.335), RT = { L: v3(x - 0.27, 0.93, z + 0.03), R: v3(x + 0.27, 0.93, z + 0.03) };
    const cf = v3(0.62, 0.02, 0.78).normalize(), blend = (list) => { let W0 = 0; const T = v3(), F = v3(), N = v3(); let g = 0, p = 0, s = 0; for (const [w, a] of list) { if (w <= 0) continue; W0 += w; T.addScaledVector(a.t, w); F.addScaledVector(a.f, w); N.addScaledVector(a.n, w); g += a.g * w; p += (a.p || 0) * w; s += (a.s || 0) * w; } return { target: T.divideScalar(W0), aim: { f: F.normalize(), p: N.normalize() }, grip: g / W0, point: p / W0, spread: s / W0 }; };
    const beat = 0.02 * Math.sin(t * 5), ti = talk(t);
    const Lw = { rest: Math.max(0.001, 1 - pm - sh - same), pm, sh, same };
    const armL = () => blend([[Lw.rest, { t: RT.L, f: v3(0.05, -1, 0.15), n: v3(1, 0, 0), g: 0.25 }], [sh, { t: v3(x - 0.36, 1.17 + beat, z + 0.22), f: v3(-0.45, 0.35, 0.8), n: v3(0.1, 1, 0.15), g: 0.10, s: 1 }], [pm, { t: palmC.clone().addScaledVector(cf, -0.085), f: cf, n: v3(0, 1, 0.18), g: 0.03, s: 0.6 }], [same, { t: v3(x - 0.13, 1.27 + beat, z + 0.30), f: v3(-0.12, 0.98, 0.1), n: v3(0.1, 0.05, 1), g: 0.05, s: 1 }]]);
    const cir = TAU * 1.05 * (t - 6.75), rr = 0.019, tip = palmC.clone().add(v3(Math.cos(cir) * rr + 0.004, 0.032 + 0.045 * (1 - ease(t, 6.55, 6.85)) + 0.05 * ease(t, 8.1, 8.4), Math.sin(cir) * rr));
    const tapT = v3(x + 0.125, 1.60 + 0.012 * Math.max(0, Math.sin(t * 13)), z - 0.085);
    const armR = (over) => blend([[Math.max(0.001, 1 - pm - sh - try_ - wig - tap), { t: RT.R, f: v3(-0.05, -1, 0.15), n: v3(-1, 0, 0), g: 0.25 }], [sh, { t: v3(x + 0.36, 1.18 - beat, z + 0.22), f: v3(0.45, 0.35, 0.8), n: v3(-0.1, 1, 0.15), g: 0.10, s: 1 }], [try_, { t: v3(x + 0.14, 1.30 + 0.012 * Math.sin(t * 9), z + 0.44), f: v3(0.22, 0.08, 1), n: v3(-0.7, -0.7, 0), g: 0.95, p: 1 }], [pm, { t: over || palmC.clone().add(v3(0.12, 0.16, -0.02)), f: v3(-0.60, -0.72, 0.18), n: v3(-0.45, 0.10, -0.85), g: 0.90, p: 1 }], [wig, { t: v3(x + 0.17, 1.27 - beat, z + 0.30), f: v3(0.12, 0.98, 0.1), n: v3(-0.1, 0.05, 1), g: 0.22 + 0.22 * Math.sin(t * 12), s: 1 }], [tap, { t: tapT.clone().add(v3(0.10, -0.12, 0.02)), f: v3(-0.62, 0.72, -0.18), n: v3(-0.55, -0.2, -0.8), g: 0.92, p: 1 }]]);
    const poles = (a, s) => ({ ...a, pole: v3(x + (s === 'L' ? -0.6 : 0.6), 0.85, z - 0.25) });
    const lookP = pm > 0.5 ? palmC.clone() : t > 10.05 && t < 10.9 ? v3(x - 0.15, 1.36, z + 0.3) : t > 10.9 && t < 11.9 ? v3(x + 0.17, 1.38, z + 0.3) : cam.position.clone();
    const P = pose(host, t, { x, z, yaw: 0.12, floor: 0.004, look: lookP, arms: () => ({ L: poles(armL(), 'L'), R: poles(armR(), 'R') }), o: { expr, talk: ti, nod: 0.36 * pm * (1 - ease(t, 8.1, 8.5)) + 0.03 * Math.sin(t * 4) * ti, turn: -0.10 * same + 0.14 * wig + 0.10 * tap, tilt: 0.10 * sh - 0.10 * tap, lean: 0.04 * pm } });
    if (pm > 0.02) touch(P, host, 'R', palmC.clone().add(v3(0.12, 0.16, -0.02)), (b) => ({ L: poles(armL(), 'L'), R: poles(armR(b), 'R') }), tip, 3);
    act('you', host.root); void ch; const f = pm > 0.08 && t > 6.3 && t < 8.25 ? palmC.clone().add(v3(0, 0.03, 0)) : headW(host); return { focus: [[Math.abs(t - 6.18) < 0.13 || Math.abs(t - 8.32) < 0.13 ? 'the pan' : f.y < 1.3 ? 'the palm' : 'your face', f, host.root, Math.abs(t - 6.18) < 0.13 || Math.abs(t - 8.32) < 0.13 ? 3 : t > 13.3 || false ? 3 : 0.92]], fd: cam.position.distanceTo(t > 13.2 ? headW(host) : f) };
  }

  function robotScene(t, cam) {
    host.setSocks(true); RB.g.visible = true; const rx = 0.40, rz = -0.55, bob = 0.012 * Math.sin(t * 5.2), sl = ease(t, 39.55, 40.1); RB.g.position.set(rx, 0.0, rz); RB.g.rotation.set(0, -0.10 - 0.55 * sl, 0.02 * Math.sin(t * 3)); RB.body.position.y = bob * 0.6; RB.head.rotation.set(0.03 * Math.sin(t * 2.1), -0.35 * sl + 0.12 * Math.sin(t * 1.7) * (1 - sl), 0.06 * Math.sin(t * 2.6)); RB.ant.rotation.set(0.12 * Math.sin(t * 7), 0, 0.16 * Math.sin(t * 6.1)); RB.nd.rotation.z = -lerp(-1.6, 1.7, ease(t, 37.4, 38.2)) + 0.12 * Math.sin(t * 17);
    const wake = pop(t, 35.98, 0.22), bl = Math.max(0, 1 - Math.abs(t - 36.42) / 0.07); RB.eyes({ open: Math.max(0.04, 1.0 * (1 - bl)) * lerp(1, 0.62, sl), happy: t > 37.9 && t < 39.5 ? 1 : 0, angle: 0, x: t < 37 ? 0.15 * Math.sin(t * 5) : lerp(0, -0.7, sl), y: 0, glow: clamp(wake, 0, 1) }); RB.bulbM.emissiveIntensity = 0.4 + 2.2 * (0.5 + 0.5 * Math.sin(t * 9)); RB.g.updateMatrixWorld(true);
    const fan = [[-0.47, 1.48, 0.10], [-0.52, 0.98, 0.16], [-0.23, 1.56, 0.30], [-0.62, 0.60, 0.30], [0.12, 1.60, 0.10], [0.42, 1.02, 0.12], [0.37, 1.42, 0.30], [0.42, 0.60, 0.30]], order = [2, 6, 0, 4, 1, 5, 3, 7];
    const hx = -0.42, hz = -0.62; fan.forEach((q, i) => {
      const t0 = 37.42 + order.indexOf(i) * 0.105, u = clamp((t - t0) / 0.30, 0, 1), k = u <= 0 ? 0 : 1 - Math.exp(-6 * u) * Math.cos(u * 10), S = RB.socket(i), w = 0.30 * Math.sin(t * 8.5 + i * 1.1) * (1 - sl); let x = rx + q[0] * 0.92, y = q[1], z = rz + q[2]; 
      const idleP = { p: v3(rx + (S.p.x - rx) * 1.25, S.p.y - 0.18, S.p.z + 0.10), f: v3(S.s * 0.2, -1, 0.2).normalize(), n: v3(-S.s, 0, 0.3).normalize(), curl: 0.75, wig: 0, sp: 0.3 }, wave = { p: v3(x, y + 0.02 * Math.sin(t * 4 + i), z + 0.18), f: v3(w + S.s * 0.12, 1, 0.05).normalize(), n: v3(0, 0, 1), curl: 0.02, wig: 0.45, sp: 1.2 };
      const side = i < 4 ? 1 : 0, reach = { p: v3(lerp(hx + 0.38, x, 0.25) + 0.05 * (i % 2) + (side ? 0 : 0.18), clamp(y, 0.80, 1.50), hz + 0.34 + 0.10 * (i % 3)), f: v3(-1, 0.05, -0.35).normalize(), n: v3(0, -0.35, -0.9).normalize(), curl: 0.32, wig: 1, sp: 1 };
      let h = mixH(idleP, wave, clamp(k, 0, 1.15)); h = mixH(h, reach, ease(t, 39.55 + 0.05 * i, 40.05 + 0.05 * i)); setHand(i, h, t, S.p, S.d, 0.42, 0.02);
    });
    // you: proud, then patting it for a switch, then not proud
    const e = exprAt([[35, 'proud'], [38.75, 'worried'], [39.9, 'nervous'], [40.15, 'ohno']], t, 0.22), pt = win(t, 38.7, 39.0, 39.75, 40.0), pr = win(t, 36.7, 37.2, 38.5, 38.85), sc = ease(t, 39.95, 40.2); const spots = [[0.12, 0.86, 0.20], [0.10, 1.12, 0.16], [0.13, 0.66, 0.22], [0.11, 0.98, 0.24]], ii = (t - 38.85) / 0.27, a = spots[((Math.floor(ii) % 4) + 4) % 4], b = spots[((Math.floor(ii) + 1) % 4 + 4) % 4], u = smooth(((ii % 1) + 1) % 1), lift = Math.sin(Math.PI * u) * 0.05;
    const pat = v3(lerp(a[0], b[0], u) - lift - 0.13, lerp(a[1], b[1], u), rz + lerp(a[2], b[2], u) - 0.02), R0 = v3(hx + 0.27, 0.90, hz + 0.05), L0 = v3(hx - 0.27, 0.90, hz + 0.05), show = v3(hx + 0.37, 1.16 + 0.01 * Math.sin(t * 6), hz + 0.27);
    const arms = () => { const tR = R0.clone().lerp(show, pr).lerp(pat, pt).lerp(v3(hx + 0.17, 1.30, hz + 0.30), sc), tL = L0.clone().lerp(v3(hx - 0.05, 1.02, hz + 0.33), pt).lerp(v3(hx - 0.20, 1.30, hz + 0.28), sc).lerp(v3(hx - 0.22, 1.02, hz + 0.03), pr); return { R: { target: tR, pole: v3(hx + 0.4, 0.8, hz - 0.5), aim: { f: v3(-0.05, -1, 0.15).lerp(v3(0.62, 0.30, 0.55), pr).lerp(v3(0.75, 0.25, 0.25), pt).lerp(v3(0.1, 1, 0.1), sc).normalize(), p: v3(-1, 0, 0).lerp(v3(-0.25, 0.92, 0.10), pr).lerp(v3(0.4, 0.0, -1), pt).lerp(v3(0, 0, 1), sc).normalize() }, grip: lerp(0.2, 0.05, Math.max(pr, pt, sc)), spread: 1 }, L: { target: tL, pole: v3(hx - 0.7, 0.9, hz - 0.3), aim: { f: v3(0.05, -1, 0.15).lerp(v3(0.4, -0.7, 0.2), pr).lerp(v3(0.8, 0.1, 0.4), pt).lerp(v3(-0.1, 1, 0.1), sc).normalize(), p: v3(1, 0, 0).lerp(v3(0.3, 0, -0.9), pr).lerp(v3(0.3, -0.5, -0.8), pt).lerp(v3(0, 0, 1), sc).normalize() }, grip: 0.2, spread: 1 } }; };
    pose(host, t, { x: hx - 0.05 * sc, z: hz, yaw: 0.10 + 0.55 * pt * (1 - sc), floor: 0.018, look: pt > 0.5 && sc < 0.5 ? pat.clone() : sc > 0.4 && t < 40.35 ? v3(0.0, 1.2, 0.0) : cam.position.clone(), arms, o: { expr: e, talk: talk(t), nod: 0.14 * pt + 0.03 * Math.sin(t * 4) * talk(t), turn: 0.12 * pr * Math.sin(t * 2) + 0.15 * pt, tilt: -0.05 * pr, lean: 0.08 * pt - 0.08 * sc } });
    act('you', host.root); const f = t < 37.2 ? RB.head.localToWorld(v3(0, 0.16, 0.23)) : headW(host); return { focus: [[t < 37.2 ? 'the robot' : 'your face', f, t < 37.2 ? RB.g : host.root, 0.95]], fd: cam.position.distanceTo(f) };
  }

  // ---------------------------------------------------------------- the guard's office
  const holdMemo = (m, s, tilt = 0.25) => { const wr = guard.arms[s].wr; wr.updateWorldMatrix(true, false); const p = wr.localToWorld(v3(0, -0.125, 0.012)).sub(O.G); m.visible = true; m.position.copy(p).add(v3(0, 0.075, 0.004)); m.rotation.set(-tilt, 0.05, 0.05); };
  const mugHome = v3(0.17, Gs.DY, 0.36), level = (t) => { if (t < 16) return 0.60 + 0.012 * Math.sin(t * 9); if (t < J.L1) { const u = ease(t, 20.75, 21.35); return lerp(0.60 + 0.03 * Math.sin(t * 9), 0.10, u) + 0.03 * Math.exp(-Math.max(0, t - 21.35) / 0.2) * Math.sin((t - 21.35) * 28) * (t > 21.35 ? 1 : 0); } if (t < 33) return 0.10 + 0.008 * Math.sin(t * 7); const v = t - 34.10; return v < 0 ? 0.10 + 0.05 * ease(t, 33.0, 34.0) * Math.sin(t * 20) : lerp(0.10, 0.93, 1 - Math.exp(-v / 0.07) * Math.cos(v * 22)) + 0.02 * Math.sin(t * 41); };
  function officeScene(t, cam) {
    Gs.set(clamp(level(t), 0, 1)); Gs.nerves.forEach(({ cv, p }, i) => { const u = (t * 0.62 + i * 0.29) % 1; p.position.copy(cv.getPoint(u)); p.scale.setScalar(0.7 + 0.5 * Math.sin(u * Math.PI)); });
    const slot = v3(Gs.TX, 0, Gs.DZ - 0.10), A = t < J.L1, B = t >= J.G2 && t < J.L2, C = t >= J.G3; const wake = A ? ease(t, 16.32, 16.55) : 1; for (const m of [memo1, memoOK, memo2, spit]) m.visible = false; steam.forEach((s) => { s.visible = false; }); zz.forEach((s) => { s.visible = false; });
    const KN = Gs.knob.localToWorld(v3(0, 0.075, 0)), PIPE = Gs.PIPE.clone().add(O.G), gx = 0, gz = -0.27, W3 = (x, y, z) => W('G', x, y, z);
    // his two hands: rest on the desk, the fist under the chin, the memo, the knob, the mug
    const deskL = { t: W3(-0.20, Gs.DY + 0.056, 0.17), f: v3(0.55, 0.06, 0.8), n: v3(0, -1, 0), g: 0.10 }, deskR = { t: W3(0.13, Gs.DY + 0.054, 0.12), f: v3(-0.65, 0.06, 0.75), n: v3(0, -1, 0), g: 0.10 };
    const read = { t: A ? W3(-0.17, 1.03, 0.19) : W3(-0.235, 0.985, 0.20), f: v3(0.12, 0.9, 0.35), n: v3(0.2, -0.3, 1), g: 0.42 }, take = { t: PIPE.clone().add(v3(0.10, 0.055, 0.0)), f: v3(-0.9, 0.35, 0.05), n: v3(-0.1, 0.2, 1), g: 0.35 }, wavO = { t: W3(-0.28 + 0.05 * Math.sin(t * 9), 1.10, 0.15), f: v3(-0.3, 0.9, 0.3), n: v3(0.2, -0.2, 1), g: 0.42 };
    const knob = { t: KN.clone().add(v3(-0.094, 0.094, -0.062)), f: v3(0.80, -0.30, 0.42), n: v3(0.25, -0.95, 0), g: 0.27 };
    const H0 = () => guard.headG.localToWorld(v3(0, 0, 0)); void H0; const sipK = B ? win(t, 27.15, 27.4, 28.05, 28.4) : C ? ease(t, 32.9, 33.35) * (1 - ease(t, 33.72, 33.95)) : 0;
    const mugAt = (k) => { const M = mouthW(guard), lo = W3(0.15, 1.00, 0.13), c = M.clone().add(v3(0.0, -0.088, 0.052)); return lo.lerp(c, k); };
    const chin = () => { const p = guard.headG.localToWorld(v3(0.045, guard.LM.chinY - 0.012, 0.10)); return { t: p.add(v3(0.018, -0.105, 0.01)), f: v3(-0.15, 1, 0.1), n: v3(-0.5, 0.0, -0.85), g: 0.85 }; };
    const L = () => { if (A) return [[1, deskL], [ease(t, 18.0, 18.35) * 9, take], [ease(t, 18.45, 18.85) * 90, read], [win(t, 18.95, 19.1, 19.6, 19.8) * 90, wavO], [ease(t, 20.2, 20.5) * 900, read]]; if (C) { const g = ease(t, 34.2, 34.45); return [[1 - g + 0.001, { ...read, t: read.t.clone().add(v3(0.0, 0.03 * Math.sin(t * 3), 0)) }], [g, deskL]]; } return [[1, read]]; };
    const R = () => { if (A) { const s = 1 - ease(t, 16.32, 16.6), k = ease(t, 20.25, 20.65); return [[Math.max(0.001, 1 - s - k), deskR], [s, chin()], [k, knob]]; } const c = mugAt(sipK), up = C ? ease(t, 34.2, 34.5) : 0; return [[1 - up + 0.001, { t: c.clone().add(v3(0.080, 0.030, -0.070)), f: v3(-0.42, 0.12, 0.85), n: v3(-0.85, 0, -0.4), g: 0.55 }], [up, deskR]]; };
    const bl = (list) => { let w0 = 0; const T = v3(), F = v3(), N = v3(); let g = 0; for (const [w, a] of list) { if (!(w > 0)) continue; w0 += w; T.addScaledVector(a.t, w); F.addScaledVector(a.f, w); N.addScaledVector(a.n, w); g += a.g * w; } return { target: T.divideScalar(w0), aim: { f: F.normalize(), p: N.normalize() }, grip: g / w0, spread: 0.4 }; };
    const lift = A ? 0.20 * Math.sin(Math.PI * ease(t, 20.25, 20.65)) : 0; const arms = () => { const r = bl(R()); r.target.y += lift; return { L: { ...bl(L()), pole: W3(-0.62, 0.72, -0.10) }, R: { ...r, pole: W3(0.62, 0.72, -0.12) } }; };
    const br = Math.sin(t * 2.1), yawn = A ? win(t, 19.55, 19.85, 20.15, 20.4) : 0, sp = C ? win(t, 33.66, 33.72, 33.86, 34.0) : 0; let expr, blink = 0, nod = 0, turn = 0, tilt = 0, look = null, lean = 0.10;
    if (A) { const s = 1 - wake, jump = t > 16.32 && t < 16.8 ? Math.exp(-(t - 16.34) / 0.12) : 0; expr = exprAt([[13, 'deadpan'], [16.34, 'shock'], [16.85, 'deadpan'], [17.1, 'worried'], [18.6, 'deadpan'], [19.0, 'sly'], [20.4, 'proud']], t, 0.18); blink = Math.max(s, t > 18.8 ? 0.30 : 0.12, yawn * 0.95); nod = 0.24 * s + 0.03 * br * s - 0.10 * jump - 0.22 * yawn + (t > 18.5 && t < 19.5 ? 0.16 : 0) * ease(t, 18.5, 18.8); tilt = -0.16 * s; look = t < 16.9 ? cam.position.clone() : t < 18.4 ? PIPE.clone().add(v3(0, 0.12, 0)) : t < 19.2 ? W3(-0.12, 1.14, 0.22) : t > 20.4 ? KN.clone() : cam.position.clone(); turn = t > 16.9 && t < 18.3 ? -0.42 * ease(t, 16.95, 17.15) * (1 - ease(t, 18.2, 18.5)) : t > 20.3 ? 0.42 * ease(t, 20.3, 20.6) : 0; if (t > 18.3 && t < 18.5) turn = -0.42 * (1 - ease(t, 18.2, 18.5)); lean = 0.10 + 0.10 * s - 0.12 * yawn + 0.10 * ease(t, 20.3, 20.6) * 1; }
    else if (B) { expr = exprAt([[27, 'deadpan'], [28.4, 'proud']], t, 0.2); blink = 0.32; nod = -0.06 * sipK + 0.05; look = W3(-0.10, 1.12, 0.3); tilt = 0.10 * win(t, 28.4, 28.6, 28.85, 29.0); lean = 0.08; }
    else { expr = exprAt([[32, 'deadpan'], [32.55, 'worried'], [33.62, 'ohno'], [34.3, 'nervous'], [34.8, 'ohno']], t, 0.12); look = t < 32.95 ? PIPE.clone().add(v3(0, 0.12, 0)) : t < 33.3 ? W3(-0.12, 1.14, 0.22) : t < 34.1 ? cam.position.clone() : t < 34.75 ? Gs.dial.localToWorld(v3(0, 0.22, 0.2)) : cam.position.clone(); turn = t < 32.95 ? -0.35 : t < 33.3 ? -0.10 : 0.30 * ease(t, 34.05, 34.25) * (1 - ease(t, 34.7, 34.95)); nod = -0.05 * sipK + 0.10 * sp; lean = 0.08 + 0.10 * sp; }
    let face = yawn > 0.01 ? { jawOpen: 0.85 * yawn, mouthFunnel: 0.25 * yawn } : sp > 0.01 ? { jawOpen: 0.35 * sp, mouthPucker: 0.9 * sp, cheekPuff: 0.5 * sp } : sipK > 0.6 ? { mouthPucker: 0.5, jawOpen: 0.05 } : undefined; const wide = C ? ease(t, 33.55, 33.68) : t > 16.32 && t < 17.2 && A ? 1 - ease(t, 16.7, 17.2) : 0; if (wide > 0) { face = { ...(face || {}), eyeWideLeft: 0.95 * wide, eyeWideRight: 0.95 * wide, browInnerUp: 0.6 * wide }; blink = 0; }
    pose(guard, t, { k: 'G', x: gx, z: gz, seat: 0.60, look: look || undefined, arms, energy: 0.8, o: { expr, blink, nod, turn, tilt, lean, face, talk: A && t > 18.85 && t < 20.0 ? talk(t) : 0, legs: { L: { hip: 1.5, knee: 1.5, out: 0.12 }, R: { hip: 1.5, knee: 1.5, out: 0.12 } } } }); act('the guard', guard.root, { air: true, desk: true, bite: sipK > 0.3 ? mouthW(guard) : null });
    // the mug, the memos
    mug.visible = true; if (A) { mug.position.copy(mugHome); mug.rotation.set(0, -0.6, 0); } else { const c = mugAt(sipK).sub(O.G), dn = C ? ease(t, 34.15, 34.4) : 0; mug.position.copy(c).add(v3(0, -0.046, 0)).lerp(mugHome, dn); mug.rotation.set(-0.45 * sipK * (1 - dn), -0.5, 0); }
    if (A) { if (t > 16.98) { const u = clamp((t - 16.98) / 0.24, 0, 1), k = 1 - Math.exp(-5 * u) * Math.cos(u * 9), got = ease(t, 18.28, 18.36); memo1.visible = true; const pz = slot.clone().add(v3(0, lerp(0.80, 1.12, k), 0)); memo1.position.copy(pz); memo1.rotation.set(-0.10, 0.02, 0.05 * Math.sin(t * 6) * Math.exp(-(t - 17) / 0.6)); if (got > 0) { const q0 = memo1.position.clone(); holdMemo(memo1, 'L', lerp(0.10, 0.30, ease(t, 18.4, 18.8))); memo1.position.lerpVectors(q0, memo1.position.clone(), got); } } }
    else if (B) holdMemo(memoOK, 'L', 0.30); else { if (t < 34.3) holdMemo(memoOK, 'L', 0.30); else { memoOK.visible = true; memoOK.position.set(-0.20, lerp(1.0, Gs.DY + 0.03, ease(t, 34.3, 34.6)), 0.30); memoOK.rotation.set(-1.45, 0, 0.3); } const u = clamp((t - 32.10) / 0.24, 0, 1), k = 1 - Math.exp(-5 * u) * Math.cos(u * 9); memo2.visible = true; memo2.position.copy(slot).add(v3(0, lerp(0.80, 1.12, k), 0)); memo2.rotation.set(-0.10, 0.06, 0.05 * Math.sin(t * 9) * Math.exp(-(t - 32.1) / 0.6)); }
    if (B || A) steam.forEach((s, i) => { const u = (t * 0.4 + i / 7) % 1; s.visible = true; s.position.copy(mug.position).add(v3(0.015 * Math.sin(u * 7 + i), 0.10 + 0.16 * u, 0)); s.scale.setScalar(0.03 + 0.06 * u); s.material.opacity = 0.35 * Math.sin(Math.PI * u); });
    if (A && t < 16.32) { const h = headW(guard).sub(O.G); zz.forEach((s, i) => { const u = (t * 0.55 + i / 3) % 1; s.visible = true; s.position.set(h.x - 0.12 - 0.16 * u, h.y + 0.14 + 0.24 * u, h.z + 0.14); s.scale.setScalar(0.035 + 0.055 * u); s.material.opacity = Math.sin(Math.PI * u) * (1 - ease(t, 16.1, 16.3)); }); }
    if (C && t > 33.68 && t < 34.75) { spit.visible = true; const M = mouthW(guard).sub(O.G), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < 150; i++) { const h = (k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }, t0 = 33.68 + 0.16 * h(1), v = t - t0, a = (h(2) - 0.5) * 1.1, e = (h(3) - 0.35) * 0.7, s0 = 1.3 + 1.5 * h(4); const p = v3(M.x + Math.sin(a) * s0 * v, M.y + Math.sin(e) * s0 * v - 3.4 * v * v, M.z + Math.cos(a) * s0 * v * 0.75); const s = v <= 0 || p.y < Gs.DY + 0.005 ? 0 : 0.4 + 0.9 * h(5) ** 2; m4.compose(p, q, v3(s, s, s)); spit.setMatrixAt(i, m4); } spit.instanceMatrix.needsUpdate = true; }
    Gs.bell.rotation.z = t > 16.32 && t < 17 ? 0.16 * Math.sin((t - 16.32) * 60) * Math.exp(-(t - 16.32) / 0.22) : 0; Gs.kn.rotation.y = t < 20.6 ? -2.6 : t < J.L1 ? lerp(-2.6, -0.5, ease(t, 20.75, 21.35)) : -0.5;
    const nm = A && t > 16.95 && t < 18.5 ? ['the memo', slot.clone().add(O.G).add(v3(0, 1.12, 0.01)), memo1] : (A && t > 20.8) ? ['the dial', Gs.dial.localToWorld(v3(0, 0.225, 0.15)), Gs.dial] : t < 14.5 ? ['the way in', W3(0, 1.3, 1.9), null] : ['the guard', headW(guard), guard.root]; return { focus: [[...nm, 0.95]], fd: cam.position.distanceTo(nm[1]) };
  }

  // ---------------------------------------------------------------- the lab
  const swing = (t) => { if (t < J.G2) { const u = Math.max(0, t - 24.72); return 0.072 * Math.sin(TAU * 0.62 * u) * smooth(u / 0.35); } const u = t - 28.6; return 0.074 * Math.sin(TAU * 0.40 * u); };          // the second pass is slow motion
  const SLOW = 0.62;                                                              // 0.2 s of real time, stretched by the slow motion
  function labScene(t, cam) {
    host.setSocks(false); const late = t >= J.L2, x1 = swing(t), x2 = late ? swing(t - SLOW) : x1, [x, z] = [0, -0.13]; Ls.slider.position.x = Ls.RX + x1; Ls.delay(late && t > 29.86 ? '0.2 s' : '0.0 s', late && t > 29.86);
    const down = ease(t, 22.6, 23.9), foamP = v3(Ls.PX + x2 * 0.62, Ls.TY + lerp(0.30, 0.0925, late ? 1 : down), Ls.PZ + 0.0), off = late ? 0 : (1 - down); foamP.x += 0.10 * off; foamP.z -= 0.05 * off; Ls.reach(foamP);
    const e = exprAt([[21, 'neutral'], [22.5, 'smile'], [25.4, 'deadpan'], [29.1, 'neutral'], [30.7, 'laughHold'], [31.4, 'excited']], t, 0.3), T0 = W('L', Ls.RX + x1, Ls.TY + 0.132, Ls.RZ), hold = ease(t, 23.7, 24.3) * (late ? 0 : 1) + (late ? 1 : 0);
    const arms = () => ({ L: { target: T0.clone().add(v3(0.004, 0.012, -0.081)).lerp(W('L', Ls.RX + 0.02, Ls.TY + 0.072, 0.10), 1 - hold).add(v3(0, 0.07 * Math.sin(Math.PI * hold), 0)), pole: W('L', -0.62, 0.62, -0.15), aim: { f: v3(0.10, -0.05, 1).normalize(), p: v3(1, 0, 0).lerp(v3(0, -1, 0), 1 - hold).normalize() }, grip: lerp(0.12, 0.63, hold) }, R: { target: W('L', Ls.PX - 0.004, Ls.TY + 0.068, 0.295), pole: W('L', 0.55, 0.45, -0.25), aim: { f: v3(-0.02, 0.0, 1).normalize(), p: v3(0, 1, 0) }, grip: 0.10 + (late ? 0.06 * win(t, 30.7, 31.0, 40, 41) * Math.sin(t * 16) : 0), spread: 0.8 } });
    pose(host, t, { k: 'L', x, z, seat: 0.60, look: t < 23.0 ? Ls.tool.getWorldPosition(v3()) : late && t > 30.8 ? cam.position.clone() : t > 25.2 ? T0.clone() : W('L', Ls.PX, Ls.TY + 0.05, Ls.PZ), arms, energy: 0.7, o: { expr: e, talk: talk(t) * 0.9, nod: 0.24, turn: t < 24.6 ? 0.16 : -0.06, lean: 0.10, laugh: late ? 0.35 * ease(t, 30.8, 31.3) : 0, legs: { L: { hip: 1.48, knee: 1.5, out: 0.12 }, R: { hip: 1.48, knee: 1.5, out: 0.12 } } } }); act('you', host.root, { air: true, desk: true });
    const f = t < 23.6 ? headW(host) : late ? W('L', lerp(Ls.RX, Ls.PX, ease(t, 29.6, 30.9)), Ls.TY + 0.08, 0.40) : t < 24.8 ? W('L', Ls.PX, Ls.TY + 0.08, Ls.PZ) : W('L', 0, Ls.TY + 0.10, 0.45); return { focus: [['the rig', f, host.root, 0.95]], fd: cam.position.distanceTo(f) };
  }

  function update(t, camera) {
    const set = setOf(t); for (const k in SETS) SETS[k].visible = k === set; host.root.visible = guard.root.visible = false; actors.length = 0; camera.updateMatrixWorld(true); lights(set, t); if (typeof window !== 'undefined') window.__cam = camera;
    let r; if (set === 'G') r = officeScene(t, camera); else if (set === 'L') r = labScene(t, camera); else if (t < J.A) r = floorScene(t, t, camera); else if (t < J.G) r = palmScene(t, camera); else if (t < J.F) r = robotScene(t, camera); else r = floorScene(t, t - DUR, camera);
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
    [8.75, 9.80, 'TICKLE: ALMOST 0', 'dark', { px: 62, y: 0.80 }],
    [22.55, 24.45, 'REAL EXPERIMENT', 'fact', { px: 58, y: 0.875, sub: 'BLAKEMORE, FRITH & WOLPERT, 1999' }],
    [29.35, 31.95, 'SLOW MOTION', 'dark', { px: 44, y: 0.655 }],
    [38.25, 39.55, 'NOT SCIENCE. JUST ME.', 'dark', { px: 56, y: 0.86 }],
    [42.35, 43.45, '💬 MOST TICKLISH SPOT?', 'ok', { px: 54, y: 0.115 }],
  ];
  function overlay(g, t, W2, H2) { for (const [t0, t1, text, sty, o] of TAGS) { if (t < t0 || t > t1 + 0.2) continue; pillTag(g, W2, W2 / 2, H2 * (o.y ?? 0.78), text, sty, pop(t, t0) * (1 - ease(t, t1, t1 + 0.2)), o); } }

  scene.updateMatrixWorld(true); void fsn; void laughAt; void makeFoamHand; void makeHose; void mixA;
  return {
    scene, camRaw, update, overlay, host, guard,
    exposure: (t) => ({ W: 1.12, G: 1.06, L: 0.90 }[setOf(t)]), bloom: (t) => [{ W: 1.35, G: 1.5, L: 1.9 }[setOf(t)], 0.26, 0.45],
    post: (t) => ({ thermal: 0, warp: 0, glare: 0, sat: 1.22, aperture: { W: 0.0012, G: 0.0013, L: 0.0011 }[setOf(t)] }),
    vignette: 0.2, title: null, cta: null,
    hilite: new Set(['TICKLED', 'OWN', 'HAND', 'IMPOSSIBLE', 'TRY', 'PALM', 'NOTHING', 'SAME', 'WHO', 'GUARD', 'BRAIN', 'MEMO', 'RELAX', 'US', 'DOWN', 'ROBOT', 'FOOL', 'STROKES', 'INSTANTLY', 'BORING', 'FIFTH', 'SECOND', 'LATE', "DOESN'T", 'MATCH', 'MORE', 'EIGHT', 'HANDS', 'OFF', 'SWITCH', 'FEET', 'YOU', 'TICKLISH']),
  };
}
