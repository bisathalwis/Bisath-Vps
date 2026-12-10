// "What If I Only Drank Cola for a Month?" Episode 12, the fifth Big-Brain What If? story.
// The host (the creator's own 3D character, look unchanged) is the confident half-right "big brain" with a fridge full of
// plain "COLA" cans (generic: no brand, no logo). Places, joined only by whip smears and a white flash (no hard cuts):
//   K  your kitchen: the cola fridge, a counter where the sugar cubes stack up (also the blue x-ray beat)
//   P  a giant pH scale: the can and a lemon side by side (later the diet can lands next to them)
//   T  a giant tooth: acid bubbles, a timer, then a sad face
//   L  a giant nutrition label: two red zeros
//   S  an old sailing ship: you in a pirate hat; THE reaction ("My gums bleed.")
//   G  a tooth in a glass of cola on a night table; the clock spins overnight: still there
// Everything is a pure function of t.
//
// time map (events.json: your approved voice, 43.73 s, loops)
//   0.00 K  frame 1: you at the open fridge, can in hand; slow-mo fizz; "Genius."; the flex + battery; sugar cubes; day meter .. whip 12.60
//  12.60 P  the pH scale: the can and the lemon drop in .............................................. whip 16.25
//  16.25 T  the tooth: acid bubbles + 20-minute timer; the sad face ................................. whip 21.55
//  21.55 L  the label: PROTEIN 0, VITAMINS 0 ......................................................... whip 24.95
//  24.95 K  x-ray blue: the flex goes floppy ........................................................ whip 27.45
//  27.45 S  week four; the ship; pirate hat; THE reaction; "Genius." ................................. white 33.40
//  33.40 P  the diet can lands next to the regular one ................................................ whip 38.20
//  38.20 G  the tooth in the glass, overnight: still there ............................................ whip 41.18
//  41.18 K  back at the fridge: "Still genius. So tomorrow..."; whip 43.40 = frame 1
import * as THREE from 'three';
import { v3, lerp, smooth, smoother, ramp, mulberry, std, mesh, noOcclude, clamp, canvasTex } from './core.js';
import { makeHuman, exprAt, PRESETS } from './human.js';
import { skyDome } from './town.js';

// ---------------------------------------------------------------- timeline
const J = { P: 12.6, T: 16.25, L: 21.55, X: 24.95, S: 27.45, D: 33.4, G: 38.2, E: 41.18, LP: 43.4 };
const SJ = [
  { t: 7.05, kind: 'whip', dir: 0 },               // the flex -> the counter
  { t: J.P, kind: 'whip', dir: 0 },               // the day meter -> the pH scale
  { t: J.T, kind: 'whip', dir: Math.PI / 2 },     // the lemon -> the tooth
  { t: J.L, kind: 'whip', dir: 0 },               // the sad tooth -> the label
  { t: J.X, kind: 'whip', dir: 0 },               // the zeros -> you in x-ray
  { t: J.S, kind: 'whip', dir: Math.PI / 2 },     // the floppy arm -> the ship
  { t: J.D, kind: 'white', pre: 0.2, post: 0.3 }, // "Genius." -> the pH scale again
  { t: J.G, kind: 'whip', dir: 0 },               // the diet can -> the glass
  { t: J.E, kind: 'whip', dir: 0 },               // the glass -> you at the fridge
  { t: J.LP, kind: 'whip', dir: 0 },              // "So tomorrow..." -> frame 1 (the loop)
];
export const JOINS = [];
export const BEATS = [
  [0.0, 'frame 1: you at the cola fridge, can in hand, title'], [0.7, 'slow-mo: the can cracks, fizz'], [1.9, 'push in'], [3.3, 'snap zoom: Genius.'],
  [4.64, 'pull back: drinks are food'], [5.98, 'the flex'], [6.41, 'battery fills on your chest'], [7.05, 'whip to the counter: a can'],
  [8.29, 'sugar cubes stack up + tag'], [9.4, 'more cubes'], [10.03, 'the day meter'], [10.8, 'the bar climbs past half'], [11.59, 'it overflows the limit + tag'],
  [12.6, 'whip: the pH scale'], [13.55, 'the can drops onto it'], [14.29, 'acidic + tag'], [15.22, 'the lemon drops next to it'],
  [16.25, 'whip: a giant tooth'], [16.73, 'acid bubbles'], [17.49, 'the 20-minute timer + tag'], [18.73, 'snap in: attack'], [19.95, 'push to the tooth'], [20.85, 'the sad face'],
  [21.55, 'whip: the nutrition label'], [22.64, 'PROTEIN 0 stamps'], [23.7, 'VITAMINS 0 stamps'], [24.3, 'push in'],
  [24.95, 'whip: you in x-ray blue, flexing'], [25.62, 'tag'], [26.0, 'the arm goes floppy'], [26.72, 'snap: muscles'],
  [27.45, 'whip: calendar WEEK 4'], [28.3, 'the ship, pirate hat'], [29.0, 'tag SCURVY'], [29.71, 'hello (wave)'], [30.46, 'snap: disease'],
  [31.24, 'push to your face'], [31.79, 'THE reaction + pink gums'], [32.8, 'Genius. thumbs up'], [33.4, 'white flash: the pH scale'],
  [34.39, 'the diet can drops in'], [35.5, 'push in'], [36.55, 'it lands next to the cola + tag'], [37.69, 'snap: acidic'],
  [38.2, 'whip: a tooth in a glass of cola'], [39.04, 'tag MYTH'], [39.62, 'the clock spins overnight'], [40.58, 'morning: still there'],
  [41.18, 'whip: you at the fridge'], [41.42, 'smug + comment prompt'], [42.45, 'push in'], [43.4, 'whip to frame 1'],
];
const O = { K: v3(0, 0, 0), P: v3(3000, 0, 0), T: v3(-3000, 0, 0), L: v3(0, 0, -6000), S: v3(6000, 0, 0), G: v3(0, 0, 6000) };
const setOf = (t) => (t < J.P ? 'K' : t < J.T ? 'P' : t < J.L ? 'T' : t < J.X ? 'L' : t < J.S ? 'K' : t < J.D ? 'S' : t < J.G ? 'P' : t < J.E ? 'G' : 'K');
const D2R = Math.PI / 180;
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
// slow-mo on the can opening (0.6 .. 1.6 s at 0.3x)
const RATES = [[-99, 1], [0.6, 0.3], [1.6, 1]];
function wt(t, DUR) {
  if (t >= J.LP) return t - DUR;
  let w = 0;
  for (let i = 0; i < RATES.length; i++) {
    const a = Math.max(0, RATES[i][0]), b = i + 1 < RATES.length ? RATES[i + 1][0] : 1e9;
    if (t <= a) break;
    w += (Math.min(t, b) - a) * RATES[i][1];
  }
  return t < 0 ? t : w;
}
const CRACK_W = 0.6 + 0.25 * 0.3;   // the can opens (world time)

// ---------------------------------------------------------------- textures
const canTex = (diet = false) => canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = diet ? '#c9ced6' : '#c8202a'; g.fillRect(0, 0, w, h);
  const r = mulberry(diet ? 3 : 2); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${0.04 * r()})`; g.fillRect(r() * w, r() * h, 3, 1); }
  g.fillStyle = diet ? '#1d2433' : '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const x of [w * 0.25, w * 0.75]) { g.font = `900 ${diet ? 46 : 74}px Inter`; if (diet) { g.fillText('DIET', x, h * 0.36); g.fillText('COLA', x, h * 0.6); } else g.fillText('COLA', x, h * 0.5); }
  g.fillStyle = diet ? '#8a919c' : '#7a1016'; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 12, w, 12);
}, { repeat: [1, 1] });
const tileTex = () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#e9e4da'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9c2b4'; g.lineWidth = 6; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); } }, { repeat: [4, 4] });
const wallTex = () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#9fd8c9'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 3; for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? 0 : 16; x < w; x += 32) g.strokeRect(x, y, 32, 32); });
const plankTex = (seed, base = '#8a5e3a') => { const r = mulberry(seed); return canvasTex(512, 512, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(0,0,0,${0.08 + 0.1 * r()})`; g.fillRect(0, i * h / 8, w, 4); } for (let i = 0; i < 300; i++) { g.strokeStyle = `rgba(${r() > 0.5 ? '60,35,20' : '200,150,100'},${0.15 * r()})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const y = r() * h; g.moveTo(0, y); g.lineTo(w, y + (r() - 0.5) * 10); g.stroke(); } }, { repeat: [2, 2] }); };
const phTex = () => canvasTex(2048, 256, (g, w, h) => {
  const cols = ['#e0262a', '#ee4a24', '#f57a22', '#f9a31e', '#f9d21c', '#d6dc22', '#8ccc2e', '#3fb24a', '#1fa37a', '#1a92a8', '#2276c6', '#2b55c2', '#3c3aa8', '#4b2c8f', '#5a2378'];
  cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * w / 15, 0, w / 15 + 1, h); });
  g.fillStyle = '#ffffff'; g.font = '900 110px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < 15; i++) { g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 10; g.strokeText(String(i), (i + 0.5) * w / 15, h / 2); g.fillText(String(i), (i + 0.5) * w / 15, h / 2); }
});
const labelTex = () => canvasTex(1024, 1536, (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 18; g.strokeRect(30, 30, w - 60, h - 60);
  g.fillStyle = '#111'; g.textBaseline = 'middle'; g.font = '900 108px Inter'; g.fillText('NUTRITION', 80, 140); g.font = '700 54px Inter'; g.fillText('per can (330 ml)', 80, 240);
  g.fillRect(70, 300, w - 140, 26);
  const rows = [['Energy', '139 kcal'], ['Sugars', '35 g'], ['Fat', '0 g'], ['Protein', '0 g'], ['Vitamins', '0'], ['Minerals', '≈ 0']];
  rows.forEach(([a, b], i) => { const y = 420 + i * 175; g.font = '900 76px Inter'; g.textAlign = 'left'; g.fillText(a, 80, y); g.textAlign = 'right'; g.fillText(b, w - 80, y); g.fillRect(70, y + 75, w - 140, 6); });
});
const clockTex = () => canvasTex(512, 512, (g, w, h) => { const c = w / 2; g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(c, c, c - 4, 0, 7); g.fill(); g.strokeStyle = '#1d2433'; g.lineWidth = 16; g.beginPath(); g.arc(c, c, c - 14, 0, 7); g.stroke(); g.fillStyle = '#1d2433'; g.font = '900 64px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [n, a] of [[12, 0], [3, 90], [6, 180], [9, 270]]) g.fillText(String(n), c + Math.sin(a * D2R) * (c - 80), c - Math.cos(a * D2R) * (c - 80)); });
const sailTex = () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#f3ead6'; g.fillRect(0, 0, w, h); const r = mulberry(6); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(120,100,70,${0.1 * r()})`; g.lineWidth = 2; g.beginPath(); g.moveTo(r() * w, 0); g.lineTo(r() * w, h); g.stroke(); } g.fillStyle = 'rgba(120,100,70,0.25)'; g.fillRect(0, h * 0.48, w, 8); });
const seaTex = () => { const r = mulberry(9); return canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#1f7fb8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.strokeStyle = `rgba(255,255,255,${0.15 * r()})`; g.lineWidth = 2 + r() * 3; g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.quadraticCurveTo(x + 12, y - 6, x + 26, y); g.stroke(); } }, { repeat: [12, 12] }); };

// ---------------------------------------------------------------- props
function makeCan(diet = false, s = 1) {
  const g = new THREE.Group();
  const ct = canTex(diet); ct.offset.x = 0.25; const side = new THREE.MeshPhysicalMaterial({ map: ct, metalness: 0.55, roughness: 0.3, clearcoat: 0.8 });
  const alu = std('#c9ced6', { metalness: 0.9, roughness: 0.25 });
  mesh(g, new THREE.CylinderGeometry(0.033 * s, 0.033 * s, 0.1 * s, 32, 1, true), side, [0, 0.055 * s, 0]);
  mesh(g, new THREE.CylinderGeometry(0.028 * s, 0.033 * s, 0.01 * s, 32), alu, [0, 0.11 * s, 0]);
  mesh(g, new THREE.CylinderGeometry(0.033 * s, 0.028 * s, 0.01 * s, 32), alu, [0, 0.0 * s + 0.005 * s, 0]);
  mesh(g, new THREE.BoxGeometry(0.014 * s, 0.002 * s, 0.022 * s), alu, [0, 0.116 * s, 0.006 * s]);
  return g;
}
function makeTooth(s = 1, mat) {
  const g = new THREE.Group();
  const m = mat || new THREE.MeshPhysicalMaterial({ color: '#f7f3ea', roughness: 0.25, clearcoat: 0.9, clearcoatRoughness: 0.2 });
  mesh(g, new THREE.SphereGeometry(0.5 * s, 48, 32).scale(1.05, 0.72, 0.95), m, [0, 0.35 * s, 0]);
  for (const [x, z] of [[-0.24, -0.2], [0.24, -0.2], [-0.24, 0.2], [0.24, 0.2]]) mesh(g, new THREE.SphereGeometry(0.22 * s, 24, 16), m, [x * s, 0.6 * s, z * s]);
  for (const x of [-0.22, 0.22]) { const r = mesh(g, new THREE.ConeGeometry(0.2 * s, 0.75 * s, 24).rotateX(Math.PI), m, [x * s, -0.18 * s, 0]); r.rotation.z = x > 0 ? 0.12 : -0.12; }
  return g;
}

// =====================================================================================================================
export function buildWorld(renderer, EVENTS, LINES) {
  const DUR = EVENTS.scene_end;
  JOINS.length = 0; JOINS.push(...SJ);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1d2b4a');
  const SETS = {};
  const mk = (k) => { const g = new THREE.Group(); g.position.copy(O[k]); scene.add(g); SETS[k] = g; return g; };
  const hemi = new THREE.HemisphereLight('#fff4e4', '#6a5a48', 0.8); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff0dc', 2.6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.015; key.shadow.radius = 2;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#b9d0ff', 0.7); scene.add(fill, fill.target);
  const lamp = new THREE.PointLight('#ffffff', 0, 4, 1.5); scene.add(lamp);
  const placeDir = (L, pos, tgt, ext = 4) => { L.position.copy(pos); L.target.position.copy(tgt); L.target.updateMatrixWorld(); if (L.castShadow) { Object.assign(L.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 0.5, far: 60 }); L.shadow.camera.updateProjectionMatrix(); } };
  { const pm = new THREE.PMREMGenerator(renderer); const es = new THREE.Scene(); es.background = new THREE.Color('#bfc8d6'); const l = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' })); l.position.set(5, 8, 5); es.add(l); scene.environment = pm.fromScene(es, 0.04).texture; pm.dispose(); }
  scene.environmentIntensity = 0.6;
  const SUNDIR = v3(0.5, 0.8, 0.4).normalize();
  const sky = skyDome('#4f9be0', '#a8d6f5', '#eaf6ff', SUNDIR); sky.material.fog = false; noOcclude(sky); scene.add(sky); sky.frustumCulled = false;

  // ================================================================ K: the kitchen
  const KG = mk('K');
  const floorK = mesh(KG, new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tileTex(), roughness: 0.6 }), [0, 0, 0]); floorK.userData.ground = true;
  mesh(KG, new THREE.PlaneGeometry(10, 4), new THREE.MeshStandardMaterial({ map: wallTex(), roughness: 0.8 }), [0, 2, -2.6]);
  mesh(KG, new THREE.PlaneGeometry(6, 4), new THREE.MeshStandardMaterial({ map: wallTex(), roughness: 0.8 }), [-2.8, 2, 0.2]).rotation.y = Math.PI / 2;
  // the fridge, door open, full of cans
  const FR = new THREE.Group(); FR.position.set(-1.05, 0, -2.15); KG.add(FR);
  const white = std('#f4f6f8', { roughness: 0.35 });
  for (const [w, h, d, x, y, z] of [[0.86, 0.05, 0.7, 0, 0.025, 0], [0.86, 0.05, 0.7, 0, 1.875, 0], [0.05, 1.9, 0.7, -0.405, 0.95, 0], [0.05, 1.9, 0.7, 0.405, 0.95, 0], [0.86, 1.9, 0.04, 0, 0.95, -0.33]]) mesh(FR, new THREE.BoxGeometry(w, h, d), white, [x, y, z]);
  const door = new THREE.Group(); door.position.set(-0.43, 0, 0.35); FR.add(door);
  mesh(door, new THREE.BoxGeometry(0.86, 1.9, 0.06), white, [0.43, 0.95, 0.03]); mesh(door, new THREE.BoxGeometry(0.03, 0.5, 0.04), std('#9aa2ad', { metalness: 0.7 }), [0.78, 1.1, 0.09]);
  door.rotation.y = -1.9;
  const cans = new THREE.Group(); FR.add(cans);
  for (let sh = 0; sh < 5; sh++) {
    mesh(FR, new THREE.BoxGeometry(0.76, 0.015, 0.6), new THREE.MeshPhysicalMaterial({ color: '#dfeef5', transmission: 0, roughness: 0.1, transparent: true, opacity: 0.6 }), [0, 0.12 + sh * 0.36, 0]);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const c = makeCan(false, 1.25); c.position.set(-0.32 + i * 0.08, 0.13 + sh * 0.36, -0.2 + j * 0.12); c.rotation.y = i * 0.7 + j; cans.add(c); }
  }
  const frLight = new THREE.PointLight('#e6f4ff', 1.4, 2.2, 1.6); frLight.position.set(0, 1.5, 0.1); FR.add(frLight);
  // the counter + the sugar cubes
  const CT = v3(1.2, 0, -2.0);
  mesh(KG, new THREE.BoxGeometry(1.8, 0.86, 0.62), std('#3f6f8a', { roughness: 0.6 }), [CT.x, 0.43, CT.z]);
  mesh(KG, new THREE.BoxGeometry(1.86, 0.04, 0.66), std('#f1ece2', { roughness: 0.3 }), [CT.x, 0.88, CT.z]);
  const CAN2 = makeCan(false, 1.6); CAN2.position.set(CT.x - 0.35, 0.9, CT.z + 0.1); KG.add(CAN2);
  const cubeM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 });
  const CUBES = []; for (let i = 0; i < 9; i++) { const c = mesh(KG, new THREE.BoxGeometry(0.05, 0.05, 0.05), cubeM, [CT.x - 0.1 + (i % 3) * 0.055, 0.925 + Math.floor(i / 3) * 0.052, CT.z + 0.1]); c.rotation.y = (i * 0.37) % 0.3; CUBES.push(c); }
  const kLamp = v3(0, 2.6, 0.5);

  // ================================================================ P: the pH scale
  const PG = mk('P');
  const floorP = mesh(PG, new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), std('#24365c', { roughness: 0.9 }), [0, 0, 0]); floorP.userData.ground = true;
  const PH0 = -2.25, PHW = 0.3;                       // x of pH 0 (left edge), width per unit
  const phX = (ph) => PH0 + ph * PHW;
  mesh(PG, new THREE.BoxGeometry(4.5, 0.25, 0.5), [std('#ddd'), std('#ddd'), new THREE.MeshStandardMaterial({ map: phTex(), roughness: 0.5 }), std('#ddd'), new THREE.MeshStandardMaterial({ map: phTex(), roughness: 0.5 }), std('#ddd')], [0, 0.125, 0]);
  const PCAN = makeCan(false, 3); PG.add(PCAN);
  const LEMON = new THREE.Group(); PG.add(LEMON);
  mesh(LEMON, new THREE.SphereGeometry(0.11, 32, 24).scale(1.25, 1, 1), new THREE.MeshStandardMaterial({ color: '#f6d22b', roughness: 0.55 }), [0, 0.1, 0]);
  for (const s of [-1, 1]) mesh(LEMON, new THREE.SphereGeometry(0.03, 12, 8).scale(1.4, 1, 1), std('#e2bb1e'), [s * 0.14, 0.1, 0]);
  const DCAN = makeCan(true, 3); PG.add(DCAN);
  const SIGN = mesh(PG, new THREE.PlaneGeometry(1.6, 0.3), new THREE.MeshBasicMaterial({ map: canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#14213d'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23a'; g.font = '900 56px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ACID  ←  →  BASE', w / 2, h / 2 + 4); }) }), [0, 0.55, -0.8], { cast: false });
  void SIGN;

  // ================================================================ T: the giant tooth
  const TG = mk('T');
  const enamel = new THREE.MeshPhysicalMaterial({ color: '#f7f3ea', roughness: 0.25, clearcoat: 0.9, clearcoatRoughness: 0.2 });
  const TOOTH = makeTooth(1, enamel); TOOTH.position.set(0, 0.9, 0); TG.add(TOOTH);
  const gum = mesh(TG, new THREE.CylinderGeometry(1.1, 1.3, 0.5, 48), std('#e98a9a', { roughness: 0.6 }), [0, 0.45, 0]);
  void gum;
  const BUB = []; { const r = mulberry(21); const bm = new THREE.MeshPhysicalMaterial({ color: '#b8f06a', roughness: 0.1, transparent: true, opacity: 0.6, clearcoat: 1 }); for (let i = 0; i < 40; i++) { const a = r() * 6.28, y0 = 1.0 + r() * 0.5; const b = noOcclude(mesh(TG, new THREE.SphereGeometry(0.02 + 0.03 * r(), 12, 8), bm, [0, 0, 0], { cast: false })); BUB.push({ b, a, y0, ph: r() * 3, sp: 0.2 + 0.3 * r(), rr: 0.5 + 0.08 * r() }); } }
  const FACE = new THREE.Group(); FACE.position.set(0, 1.25, 0.45); TG.add(FACE); FACE.userData.noOcclude = true;
  for (const s of [-1, 1]) mesh(FACE, new THREE.SphereGeometry(0.045, 16, 12), std('#14110f', { roughness: 0.3 }), [s * 0.14, 0.05, 0]);
  const mouth = mesh(FACE, new THREE.TorusGeometry(0.09, 0.018, 8, 24, Math.PI), std('#14110f'), [0, -0.12, 0]);
  void mouth; noOcclude(FACE);
  const TLAMP = new THREE.PointLight('#ffffff', 0, 6, 1.5); TLAMP.position.set(1.5, 2.5, 2.5); TG.add(TLAMP);

  // ================================================================ L: the label
  const LG = mk('L');
  const LBL = mesh(LG, new THREE.PlaneGeometry(1.6, 2.4), new THREE.MeshStandardMaterial({ map: labelTex(), roughness: 0.7 }), [0, 1.4, 0]);
  void LBL;
  const ringM = new THREE.MeshBasicMaterial({ color: '#ff2d3d' });
  const RING1 = mesh(LG, new THREE.TorusGeometry(0.16, 0.018, 8, 48).scale(1.6, 1, 1), ringM, [0.55, 1.4 + 1.2 - (420 + 3 * 175) / 1536 * 2.4, 0.02], { cast: false });
  const RING2 = mesh(LG, new THREE.TorusGeometry(0.16, 0.018, 8, 48).scale(1.6, 1, 1), ringM, [0.6, 1.4 + 1.2 - (420 + 4 * 175) / 1536 * 2.4, 0.02], { cast: false });
  mesh(LG, new THREE.PlaneGeometry(20, 20), std('#e8483b', { roughness: 0.9 }), [0, 1.4, -0.5]);

  // ================================================================ S: the ship
  const SG = mk('S');
  const deck = mesh(SG, new THREE.BoxGeometry(5, 0.3, 3), new THREE.MeshStandardMaterial({ map: plankTex(4), roughness: 0.8 }), [0, -0.15, 0]); deck.userData.ground = true;
  mesh(SG, new THREE.BoxGeometry(5.2, 0.7, 3.2), std('#5a3a22', { roughness: 0.8 }), [0, -0.6, 0]);
  for (const z of [-1.5, 1.5]) for (let i = 0; i < 9; i++) mesh(SG, new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8), std('#6e4a2c'), [-2.4 + i * 0.6, 0.3, z]);
  for (const z of [-1.5, 1.5]) mesh(SG, new THREE.BoxGeometry(5, 0.06, 0.08), std('#6e4a2c'), [0, 0.6, z]);
  mesh(SG, new THREE.CylinderGeometry(0.09, 0.11, 6, 16), std('#7a5230', { roughness: 0.8 }), [0.4, 3, -1.0]);
  mesh(SG, new THREE.CylinderGeometry(0.04, 0.04, 2.6, 10).rotateZ(Math.PI / 2), std('#7a5230'), [0.4, 4.5, -0.95]);
  const sail = mesh(SG, new THREE.PlaneGeometry(2.4, 2.4, 12, 12), new THREE.MeshStandardMaterial({ map: sailTex(), side: THREE.DoubleSide, roughness: 0.9 }), [0.4, 3.25, -0.9]);
  { const p = sail.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.35 * Math.cos(x / 2.4 * Math.PI) * (0.6 + 0.4 * Math.cos(y / 2.4 * Math.PI))); } sail.geometry.computeVertexNormals(); }
  mesh(SG, new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: seaTex(), roughness: 0.3, metalness: 0.1 }), [0, -0.8, 0], { cast: false });
  const BARREL = mesh(SG, new THREE.CylinderGeometry(0.25, 0.25, 0.6, 20), new THREE.MeshStandardMaterial({ map: plankTex(7, '#7a5232'), roughness: 0.8 }), [-1.6, 0.3, -0.9]);
  void BARREL;

  // ================================================================ G: the glass overnight
  const GG = mk('G');
  const floorG = mesh(GG, new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2), std('#3a2f4a', { roughness: 0.9 }), [0, 0, 0]); floorG.userData.ground = true;
  mesh(GG, new THREE.PlaneGeometry(10, 5), std('#4a5f8a', { roughness: 0.9 }), [0, 2.5, -1.2]);
  mesh(GG, new THREE.BoxGeometry(0.9, 0.7, 0.6), new THREE.MeshStandardMaterial({ map: plankTex(9, '#8a6a4a'), roughness: 0.7 }), [0, 0.35, -0.6]);
  const GL = v3(0, 0.7, -0.5);
  mesh(GG, new THREE.CylinderGeometry(0.09, 0.08, 0.24, 40, 1, true), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide, clearcoat: 1 }), [GL.x, GL.y + 0.12, GL.z], { cast: false });
  const COLA = mesh(GG, new THREE.CylinderGeometry(0.085, 0.08, 0.085, 40), new THREE.MeshStandardMaterial({ color: '#3a1405', emissive: '#1a0702', roughness: 0.25, envMapIntensity: 0.3, transparent: true, opacity: 0.93, depthWrite: false }), [GL.x, GL.y + 0.0475, GL.z], { cast: false });
  void COLA;
  const GTOOTH = makeTooth(0.07, enamel); GTOOTH.position.set(GL.x, GL.y + 0.055, GL.z); GG.add(GTOOTH);
  const CLK = new THREE.Group(); CLK.position.set(0.0, 1.55, -1.18); GG.add(CLK);
  mesh(CLK, new THREE.CircleGeometry(0.28, 48), new THREE.MeshStandardMaterial({ map: clockTex(), roughness: 0.6 }), [0, 0, 0.01], { cast: false });
  const hand = (len, wd, z) => { const p = new THREE.Group(); p.position.z = z; CLK.add(p); mesh(p, new THREE.BoxGeometry(wd, len, 0.01), std('#1d2433'), [0, len / 2 - 0.02, 0], { cast: false }); return p; };
  const CH = hand(0.15, 0.025, 0.02), CM = hand(0.22, 0.016, 0.03);
  const WIN = mesh(GG, new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ color: '#0d1a3a' }), [0.9, 1.6, -1.18], { cast: false });

  // ================================================================ the host
  const host = makeHuman(PRESETS.host, 7); scene.add(host.root);
  host.root.rotation.order = 'YXZ';
  host.root.traverse((o) => { if (o.material && o.material.sheen !== undefined && o.material.emissive) o.material.emissive.multiplyScalar(0.25); });
  const blob = host.root.children.find((c) => c.isMesh && c.material && c.material.depthWrite === false); if (blob) blob.visible = false;
  host.update(0, {}); host.root.updateMatrixWorld(true);
  const SC = host.root.children[0].scale.x;
  // the pirate hat (only on the ship): a tricorn-ish hat sitting on the top of the head
  const HAT = new THREE.Group(); host.head.add(HAT);
  { const bb = new THREE.Box3(); host.head.traverse((m) => { if (m.isMesh && m.geometry) { m.geometry.computeBoundingBox(); bb.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); } });
    const sc = host.head.getWorldScale(v3()).x; const top = host.head.worldToLocal(v3(bb.getCenter(v3()).x, bb.max.y, bb.getCenter(v3()).z)); const hw = bb.getSize(v3()).x / sc;
    const hm = std('#1b1714', { roughness: 0.8 });
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(hw * 0.34, hw * 0.4, hw * 0.32, 24), hm); crown.position.copy(top).add(v3(0, -hw * 0.02, 0)); HAT.add(crown);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(hw * 0.62, hw * 0.62, hw * 0.05, 3), hm); brim.position.copy(top).add(v3(0, -hw * 0.12, 0)); brim.rotation.y = Math.PI / 6; HAT.add(brim);
    const skull = new THREE.Mesh(new THREE.CircleGeometry(hw * 0.08, 16), std('#f4f1e8')); skull.position.copy(top).add(v3(0, 0.0, hw * 0.4)); HAT.add(skull); }
  HAT.visible = false;
  const HCAN = makeCan(false, 1); host.arms.R.hand.root.add(HCAN); HCAN.visible = false;
  const SAMP = [];
  host.root.traverse((m) => { if (!m.isMesh || !m.geometry?.attributes?.position) return; const mat = Array.isArray(m.material) ? m.material[0] : m.material; if (mat && (mat.depthWrite === false || (mat.transparent && mat.opacity < 0.5))) return; const n = Math.min(64, m.geometry.attributes.position.count), st = m.geometry.attributes.position.count / n; const idx = []; for (let k = 0; k < n; k++) idx.push(Math.floor(k * st)); SAMP.push([m, idx]); });
  const _v = v3();
  const lowest = () => { let lo = 1e9; for (const [m, idx] of SAMP) { let vis = true; for (let p = m; p; p = p.parent) if (!p.visible) { vis = false; break; } if (!vis) continue; const pa = m.geometry.attributes.position; for (const i of idx) { _v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); if (_v.y < lo) lo = _v.y; } } return lo; };
  const HMATS = []; host.root.traverse((m) => { if (!m.isMesh) return; for (const mt of [].concat(m.material)) if (mt && mt.color && !HMATS.find((x) => x[0] === mt)) HMATS.push([mt, mt.color.clone(), mt.emissive ? mt.emissive.clone() : null]); });
  const XRAY = new THREE.Color('#5fc8ff');
  const tint = (k) => { for (const [mt, c, em] of HMATS) { mt.color.copy(c).lerp(XRAY, 0.75 * k); if (mt.emissive && em) mt.emissive.copy(em).lerp(new THREE.Color('#0a3a66'), k); } };
  const untint = () => { for (const [mt, c, em] of HMATS) { mt.color.copy(c); if (em) mt.emissive.copy(em); } };
  const headW = () => host.head.getWorldPosition(v3());
  const VO = EVENTS.vo;
  const talkAt = (t) => { for (const k in VO) { const L = LINES[k]; if (!L || !L.env) continue; const s = VO[k]; if (t >= s && t < s + L.duration) return clamp(L.env[Math.min(L.env.length - 1, Math.floor((t - s) * 60))] * 1.1, 0, 1); } return 0; };
  const EXL = [[0, 'smug'], [0.6, 'excited'], [2.0, 'smug'], [3.2, 'proudChin'], [4.6, 'proud'], [6.0, 'excited'], [7.0, 'smug'], [10.0, 'deadpan'],
    [24.95, 'proud'], [26.0, 'worried'], [27.45, 'deadpan'], [29.6, 'grin'], [30.6, 'deadpan'], [31.7, 'ohno'], [32.75, 'proudChin'], [41.18, 'smug'], [42.0, 'proudChin'], [42.4, 'sly']];
  const LOOPEX = [[-9, 'sly'], [-0.3, 'smug']];
  const REST = [0.06, 0.12, 0.3, 0];
  const PP = () => (typeof window !== 'undefined' && window.__P) || {};
  function place(t, { hip, yaw, floor = 0, clear = 0.002, expr, look, nod = 0, turn = 0, tilt = 0, arms, lean = 0 }) {
    for (let it = 0; it < 3; it++) {
      host.root.rotation.set(0, yaw, 0);
      if (it === 0) host.root.position.set(hip.x, floor, hip.z);
      host.root.updateMatrixWorld(true);
      host.update(t, { expr, look, talk: talkAt(t), nod, turn, tilt, lean, arms: typeof arms === 'function' ? arms() : arms });
      host.root.updateMatrixWorld(true);
      host.root.position.y += floor + clear - lowest() + (PP().sink ?? 0);
      host.root.updateMatrixWorld(true);
    }
    host.root.visible = true;
  }
  const ARMS = {
    can: { L: { fk: REST, grip: 0.35 }, R: { fk: [0.6, 0.22, 1.85, 0], grip: 0.85 } },
    canHips: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [0.6, 0.22, 1.85, 0], grip: 0.85 } },
    flex: { L: { fk: [0.15, 1.45, 2.2, 0], grip: 1.0 }, R: { fk: [0.6, 0.22, 1.85, 0], grip: 0.85 } },
    flex2: { L: { fk: [0.15, 1.45, 2.2, 0], grip: 1.0 }, R: { fk: [0.15, 1.45, 2.2, 0], grip: 1.0 } },
    floppy: { L: { fk: [0.05, 0.9, 0.1, 0], grip: 0.1 }, R: { fk: [0.05, 0.9, 0.1, 0], grip: 0.1 } },
    wave: { L: { fk: REST, grip: 0.35 }, R: { fk: [2.4, 0.5, 0.6, 0], grip: 0.1, spread: 1 } },
    hips: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 } },
    fist: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [2.5, 0.25, 0.9, 0], grip: 1.0 } },
    face: { L: { fk: [1.2, 0.2, 2.2, 0], grip: 0.2, spread: 1 }, R: { fk: [1.2, 0.2, 2.2, 0], grip: 0.2, spread: 1 } },
  };
  const blendArms = (a, b, k) => { const o = {}; for (const s of ['L', 'R']) o[s] = { fk: a[s].fk.map((x, i) => lerp(x, b[s].fk[i], k)), grip: lerp(a[s].grip, b[s].grip, k), spread: lerp(a[s].spread || 0, b[s].spread || 0, k) }; return o; };
  const HK = v3(-0.1, 0, -1.0), YK = 0.15;
  const HS = v3(-0.4, 0, 0.3), YS = 0.1;
  place(0, { hip: HK, yaw: YK, arms: ARMS.can }); const HEADK = headW();
  place(0, { hip: O.S.clone().add(HS), yaw: YS, arms: ARMS.hips }); const HEADS = headW();
  host.root.visible = false;
  const holdCan = () => { HCAN.visible = true; HCAN.position.set(0, -0.075 / SC, 0.0); HCAN.rotation.set(0, 0, 0); HCAN.scale.setScalar(1 / SC); };

  // ================================================================ camera keys [t, pos, look, fov, roll(deg)]
  const Kp = (x, y, z) => HEADK.clone().add(v3(x, y, z)), Kw = (x, y, z) => O.K.clone().add(v3(x, y, z));
  const Pp = (x, y, z) => O.P.clone().add(v3(x, y, z)), Tp = (x, y, z) => O.T.clone().add(v3(x, y, z)), Lp = (x, y, z) => O.L.clone().add(v3(x, y, z));
  const Sp = (x, y, z) => HEADS.clone().add(v3(x, y, z)), Gp = (x, y, z) => O.G.clone().add(v3(x, y, z));
  const K0 = [0.0, Kp(0.55, -0.05, 2.4), Kp(-0.3, -0.12, 0), 50, 0];
  const KM = [-0.6, Kp(0.7, -0.05, 2.8), Kp(-0.3, -0.14, 0), 52, 0];
  const KEYS = [
    // ---- K1: frame 1, the fizz, "Genius.", the flex, the sugar, the meter
    KM, K0,
    [0.9, Kp(0.45, -0.1, 1.6), Kp(0.05, -0.12, 0), 44, 0],
    [1.6, Kp(0.45, -0.1, 1.5), Kp(0.05, -0.12, 0), 44, 0],
    [3.15, Kp(0.3, -0.05, 1.5), Kp(0, -0.05, 0), 40, 0],
    [3.4, Kp(0.15, 0.0, 0.9), Kp(0, 0.0, 0), 32, 0],
    [4.6, Kp(0.6, -0.1, 2.6), Kp(0, -0.4, 0), 50, 0],
    [6.6, Kp(0.3, -0.2, 2.0), Kp(0, -0.35, 0), 46, 0],
    [7.03, Kp(0.3, -0.2, 1.9), Kp(0, -0.35, 0), 46, 0],
    [7.07, Kw(1.0, 1.35, -0.6), Kw(1.1, 0.98, -1.9), 46, 0],
    [9.6, Kw(1.15, 1.2, -1.05), Kw(1.15, 1.0, -1.9), 40, 0],
    [12.58, Kw(1.05, 1.4, -0.45), Kw(1.0, 1.0, -1.9), 48, 0],
    // ---- P: the pH scale
    [12.62, Pp(0.6, 1.1, 3.4), Pp(-0.9, 0.3, 0), 44, 0],
    [14.4, Pp(-0.4, 0.8, 2.2), Pp(-1.2, 0.35, 0), 40, 0],
    [16.23, Pp(-0.9, 0.7, 1.7), Pp(-1.35, 0.35, 0), 38, 0],
    // ---- T: the tooth
    [16.27, Tp(1.2, 1.9, 3.2), Tp(0, 1.15, 0), 42, 0],
    [18.6, Tp(0.6, 1.5, 2.2), Tp(0, 1.15, 0), 40, 0],
    [18.85, Tp(0.35, 1.35, 1.6), Tp(0, 1.15, 0), 36, 0],
    [21.53, Tp(0.1, 1.35, 1.9), Tp(0, 1.2, 0), 38, 0],
    // ---- L: the label
    [21.57, Lp(0.5, 1.6, 4.9), Lp(0, 1.4, 0), 44, 0],
    [24.93, Lp(0.1, 1.2, 4.0), Lp(0.05, 1.1, 0), 42, 0],
    // ---- X: you in x-ray
    [24.97, Kp(0.5, -0.2, 2.2), Kp(0, -0.35, 0), 48, 0],
    [26.6, Kp(0.25, -0.25, 1.7), Kp(0, -0.35, 0), 44, 0],
    [27.43, Kp(0.3, -0.2, 1.9), Kp(0, -0.35, 0), 46, 0],
    // ---- S: the ship
    [27.47, Sp(1.6, 0.8, 4.2), Sp(0, -0.2, 0), 48, 0],
    [29.6, Sp(0.7, -0.1, 2.5), Sp(0, -0.25, 0), 46, 0],
    [31.2, Sp(0.4, -0.05, 1.6), Sp(0, -0.1, 0), 40, 0],
    [31.75, Sp(0.15, 0.0, 0.85), Sp(0, -0.02, 0), 32, 0],
    [32.7, Sp(0.2, 0.0, 0.95), Sp(0, -0.02, 0), 34, 0],
    [33.38, Sp(0.5, -0.1, 1.9), Sp(0, -0.2, 0), 44, 0],
    // ---- D: the diet can on the pH scale
    [33.42, Pp(0.2, 1.4, 3.8), Pp(-0.8, 0.3, 0), 46, 0],
    [36.4, Pp(-0.5, 0.8, 2.2), Pp(-1.15, 0.35, 0), 40, 0],
    [38.18, Pp(-0.6, 0.65, 1.6), Pp(-1.2, 0.35, 0), 36, 0],
    // ---- G: the glass overnight
    [38.22, Gp(0.5, 1.1, 0.9), Gp(0, 0.82, -0.5), 40, 0],
    [39.3, Gp(0.25, 1.0, 0.6), Gp(0, 0.82, -0.5), 36, 0],
    [40.0, Gp(0.35, 1.2, 1.4), Gp(0.05, 1.12, -0.7), 44, 0],
    [40.7, Gp(0.25, 1.05, 0.7), Gp(0, 0.85, -0.5), 38, 0],
    [41.16, Gp(0.1, 0.95, 0.4), Gp(0, 0.78, -0.5), 34, 0],
    // ---- E: back at the fridge
    [41.2, Kp(0.9, -0.05, 2.8), Kp(-0.3, -0.25, 0), 50, 0],
    [42.6, Kp(0.6, -0.1, 2.2), Kp(-0.3, -0.25, 0), 48, 0],
    [43.39, Kp(0.65, -0.1, 2.6), Kp(-0.3, -0.25, 0), 50, 0],
  ];
  const LK = [[J.LP + 0.01 - DUR, Kp(0.75, -0.05, 2.9), Kp(-0.3, -0.25, 0), 52, 0], KM, K0, KEYS[2]];
  function herm(keys, t, idx) {
    const n = keys.length, V3 = (a) => v3(a[0], a[1], a[2]);
    if (t <= keys[0][0]) return V3(keys[0][idx]);
    if (t >= keys[n - 1][0]) return V3(keys[n - 1][idx]);
    let i = 0; while (keys[i + 1][0] < t) i++;
    const seg = (j) => V3(keys[j + 1][idx]).sub(V3(keys[j][idx])).divideScalar(keys[j + 1][0] - keys[j][0]);
    const tan = (j) => {
      if (j === 0 || j === n - 1) return v3();
      const a2 = seg(j - 1), b2 = seg(j);
      const m = V3(keys[j + 1][idx]).sub(V3(keys[j - 1][idx])).divideScalar(keys[j + 1][0] - keys[j - 1][0]);
      const lim = 1.6 * Math.min(a2.length(), b2.length());
      if (a2.dot(b2) <= 0) return v3();
      return m.length() > lim ? m.setLength(lim) : m;
    };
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
  function segKeys(t) { let lo = -1e9, hi = 1e9; for (const j of SJ) { if (t < j.t) hi = Math.min(hi, j.t); else lo = Math.max(lo, j.t); } return KEYS.filter((k) => k[0] >= lo && k[0] < hi); }
  const HITS = [0.85, 3.3, 5.98, 8.29, 11.59, 13.75, 14.29, 15.4, 17.49, 18.73, 20.85, 22.64, 23.7, 26.72, 27.55, 30.46, 31.79, 32.8, 34.6, 37.69, 39.04, 40.58, 41.42];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const SHAKE = [[0.85, 0.2, 0.004], [13.75, 0.2, 0.008], [31.79, 0.3, 0.008], [34.6, 0.2, 0.008]];
  const shake = (t) => { const v = v3(); for (const [a, d, amp] of SHAKE) { const k = t > a && t < a + d * 4 ? Math.exp(-(t - a) / d) * amp : 0; v.add(v3(Math.sin(t * 91) * k, Math.sin(t * 77 + 1) * k * 0.8, Math.sin(t * 63 + 2) * k * 0.5)); } return v; };
  function camRaw(t) {
    if (t < J.LP) { const c = camKeys(segKeys(t), t); c.fov *= 1 - 0.07 * punch(t, HITS); c.pos.add(shake(t)); return c; }
    return camKeys(LK, t - DUR);
  }

  // ================================================================ per-set updates
  const indoor = (bg, tgt, kPos, kI = 2.4, ext = 4) => {
    sky.visible = false; scene.background = new THREE.Color(bg); scene.environmentIntensity = 0.6;
    hemi.color.set('#fff4e4'); hemi.groundColor.set('#6a5a48'); hemi.intensity = 0.8;
    placeDir(key, kPos, tgt, ext); key.intensity = kI; key.color.set('#fff0dc');
    placeDir(fill, tgt.clone().add(v3(-3, 2, 4)), tgt); fill.intensity = 0.6; lamp.intensity = 0;
  };
  // the fizz: a little spray of droplets from the can's top during the slow-mo
  const FIZZ = []; { const r = mulberry(31); const fm = new THREE.MeshPhysicalMaterial({ color: '#c8742a', roughness: 0.1, transparent: true, opacity: 0.8, clearcoat: 1 }); for (let i = 0; i < 24; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.004 + 0.004 * r(), 8, 6), fm); noOcclude(d); scene.add(d); FIZZ.push({ d, v: v3((r() - 0.5) * 0.5, 0.6 + r() * 0.6, (r() - 0.5) * 0.5), t0: r() * 0.15 }); } }
  function updKitchen(t, cam) {
    const loop = t >= J.LP, ht = loop ? t - DUR : t, w = wt(t, DUR);
    const xr = t >= J.X && t < J.S;
    indoor(xr ? '#06142a' : '#2a3a5a', Kw(0, 1, -1), Kw(2.5, 4, 3), xr ? 0.8 : 2.4, 4);
    lamp.position.copy(Kw(0, 2.6, 0.4)); lamp.intensity = xr ? 0 : 3;
    hemi.intensity = xr ? 0.35 : 0.8;
    // cubes stack up on "thirty-five grams"
    CUBES.forEach((c, i) => { c.scale.setScalar(Math.max(0.001, ht >= 0 && ht < J.P ? pop(t, 8.29 + i * 0.12, 0.2) : 0)); });
    // you
    const ex = ht < 0 ? LOOPEX : EXL;
    let arms = ARMS.can;
    if (!xr && ht >= 5.85 && ht < J.P) arms = blendArms(ARMS.can, ARMS.flex, smooth(ramp(ht, 5.85, 6.2)) * (1 - smooth(ramp(ht, 7.0, 7.4))));
    if (xr) arms = t < 25.95 ? blendArms(ARMS.can, ARMS.flex2, smooth(ramp(t, 24.95, 25.3))) : blendArms(ARMS.flex2, ARMS.floppy, smooth(ramp(t, 25.95, 26.5)));
    if (ht >= J.E || ht < 0) arms = ARMS.canHips;
    const look = cam.position.clone();
    place(t, { hip: HK, yaw: YK, expr: exprAt(ex, ht), look, nod: xr && t > 26.0 ? 0.25 : 0.03, arms, lean: xr && t > 26.3 ? 0.08 : 0 });
    if (!xr || t < 25.3) holdCan();
    if (xr) tint(smooth(ramp(t, 24.95, 25.2)));
    // the fizz (slow-mo, world time)
    const showF = ht >= 0 && ht < 3.0 && HCAN.visible;
    host.root.updateMatrixWorld(true);
    const top = HCAN.localToWorld(v3(0, 0.12, 0));
    for (const f of FIZZ) { const u = w - CRACK_W - f.t0; f.d.visible = showF && u > 0 && u < 0.5; if (f.d.visible) f.d.position.copy(top).addScaledVector(f.v, u).add(v3(0, -2.5 * u * u, 0)); }
    const h = headW();
    const focus = [];
    if (ht >= 7.05 && ht < J.P) { const p = Kw(1.1, 1.0, -1.9); focus.push(['sugar cubes', p, null]); return { focus, fd: cam.position.distanceTo(p) }; }
    focus.push(['you', h, host.root]);
    return { focus, fd: cam.position.distanceTo(h) };
  }
  function updPH(t, cam) {
    indoor('#1d2b4a', Pp(0, 0.3, 0), Pp(2, 4, 4), 2.6, 3);
    const diet = t >= J.D;
    const drop = (obj, t0, x, ph0 = 0) => { const k = smoother(ramp(t, t0, t0 + 0.35)); const b = t > t0 + 0.35 ? Math.abs(Math.sin((t - t0 - 0.35) * 14)) * 0.04 * Math.exp(-(t - t0 - 0.35) * 6) : 0; obj.position.set(x, 0.25 + (1 - k) * 2.2 + b, ph0); obj.visible = t > t0 - 0.05; };
    if (!diet) { drop(PCAN, 13.4, phX(2.5)); drop(LEMON, 15.05, phX(2.2) - 0.25, 0.05); DCAN.visible = false; }
    else { PCAN.position.set(phX(2.5), 0.25, 0); PCAN.visible = true; LEMON.visible = false; drop(DCAN, 34.25, phX(3.2) + 0.15); }
    const p = Pp(-1.25, 0.4, 0);
    return { focus: [['pH scale', p, null]], fd: cam.position.distanceTo(p) };
  }
  function updTooth(t, cam) {
    indoor('#163a5a', Tp(0, 1, 0), Tp(2, 4, 4), 2.4, 3);
    TLAMP.intensity = 1.5;
    const ac = smooth(ramp(t, 16.6, 17.0)) * (1 - smooth(ramp(t, 20.3, 20.8)));
    for (const b of BUB) { const u = ((t * b.sp + b.ph) % 1); b.b.visible = ac > 0.02; b.b.position.set(Math.cos(b.a + t * 0.3) * b.rr * 1.05, b.y0 + u * 0.35, Math.sin(b.a + t * 0.3) * b.rr * 0.95); b.b.scale.setScalar(Math.max(0.001, ac * (1 - u))); }
    enamel.color.set('#f7f3ea').lerp(new THREE.Color('#e8e2b8'), ac * 0.4);
    const f = pop(t, 20.85, 0.3); FACE.scale.setScalar(Math.max(0.001, f)); FACE.visible = f > 0.01;
    TOOTH.rotation.z = t > 20.85 ? 0.05 * Math.sin((t - 20.85) * 3) : 0;
    const p = Tp(0, 1.15, 0);
    return { focus: [['tooth', p, TOOTH]], fd: cam.position.distanceTo(p) };
  }
  function updLabel(t, cam) {
    indoor('#e8483b', Lp(0, 1.4, 0), Lp(1.5, 3, 3), 2.2, 3);
    RING1.scale.setScalar(Math.max(0.001, pop(t, 22.64, 0.25))); RING1.scale.x *= 1.0;
    RING2.scale.setScalar(Math.max(0.001, pop(t, 23.7, 0.25)));
    const p = t < 22.3 ? Lp(0, 1.5, 0) : Lp(0.3, 1.05, 0);
    return { focus: [['label', p, null]], fd: cam.position.distanceTo(p) };
  }
  function updShip(t, cam) {
    sky.visible = true; sky.position.copy(cam.position); scene.background = null; scene.environmentIntensity = 0.8;
    hemi.color.set('#cfe8ff'); hemi.groundColor.set('#5a4a3a'); hemi.intensity = 0.8;
    placeDir(key, O.S.clone().add(SUNDIR.clone().multiplyScalar(20)), O.S.clone(), 4); key.intensity = 2.8; key.color.set('#fff2dc');
    placeDir(fill, O.S.clone().add(v3(-3, 2, 4)), O.S.clone()); fill.intensity = 0.5; lamp.intensity = 0;
    SG.rotation.z = 0.02 * Math.sin(t * 0.9); SG.position.y = 0.03 * Math.sin(t * 0.7);
    SG.updateMatrixWorld(true);
    const hip = SG.localToWorld(HS.clone());
    let arms = ARMS.hips;
    if (t >= 29.6 && t < 30.4) arms = blendArms(ARMS.hips, ARMS.wave, smooth(ramp(t, 29.6, 29.8)) * (1 - smooth(ramp(t, 30.2, 30.4))));
    if (t >= 31.4 && t < 32.7) arms = blendArms(ARMS.hips, ARMS.face, smooth(ramp(t, 31.4, 31.6)) * (1 - smooth(ramp(t, 32.5, 32.7))));
    if (t >= 32.7) arms = blendArms(ARMS.hips, ARMS.fist, smooth(ramp(t, 32.7, 32.95)));
    place(t, { hip, yaw: YS, floor: hip.y, clear: 0.002 + 0.25 * Math.abs(Math.sin(SG.rotation.z)), expr: exprAt(EXL, t), look: cam.position.clone(), nod: t >= 31.7 && t < 32.7 ? -0.12 : 0.03, arms, tilt: 0.02 * Math.sin(t * 0.9) });
    // standing on the (rocking) deck: re-seat on the deck under your feet
    HAT.visible = true;
    const h = headW();
    return { focus: [['you', h, host.root]], fd: cam.position.distanceTo(h) };
  }
  function updGlass(t, cam) {
    const night = 1 - smooth(ramp(t, 39.6, 40.5));
    indoor(night > 0.5 ? '#0d1a3a' : '#f2c98a', Gp(0, 0.8, -0.5), Gp(1.5, 3, 2), lerp(2.4, 0.8, night), 2);
    hemi.intensity = lerp(0.8, 0.35, night); hemi.color.set(night > 0.5 ? '#8aa8ff' : '#fff4e4');
    WIN.material.color.set(night > 0.5 ? '#0d1a3a' : '#ffd88a');
    const spin = smooth(ramp(t, 39.6, 40.5)) * 8;
    CM.rotation.z = -(spin) * Math.PI * 2; CH.rotation.z = -(11 + spin) / 12 * Math.PI * 2;
    GTOOTH.rotation.y = t * 0.3;
    const p = t > 39.55 && t < 40.4 ? Gp(0, 1.15, -0.9) : Gp(0, 0.8, -0.5);
    return { focus: [['tooth in the glass', p, null]], fd: cam.position.distanceTo(p) };
  }

  function update(t, camera) {
    const set = setOf(t >= J.LP ? t - DUR : t);
    for (const k in SETS) SETS[k].visible = k === set;
    host.root.visible = false; HAT.visible = false; HCAN.visible = false; untint(); for (const f of FIZZ) f.d.visible = false;
    camera.updateMatrixWorld(true);
    const r = set === 'K' ? updKitchen(t, camera) : set === 'P' ? updPH(t, camera) : set === 'T' ? updTooth(t, camera) : set === 'L' ? updLabel(t, camera) : set === 'S' ? updShip(t, camera) : updGlass(t, camera);
    const st = host.root.visible;
    return { subjects: [], focus: r.focus, focusDist: r.fd, actors: st ? [['you', host.root, { air: false }]] : [] };
  }

  // ================================================================ the 2D overlay
  const FONT = (px) => `900 ${px}px Inter`;
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const STY = { fact: ['#14213d', '#ffd23a'], bad: ['#ff3b4e', '#ffffff'], ok: ['#1fbf6a', '#ffffff'] };
  function pillTag(g, W, x, y, text, style, s, { px = 60, sub = null, check = false, cross = false } = {}) {
    if (s <= 0.002) return;
    const [bg, fg] = STY[style];
    g.save(); g.translate(x, y); g.scale(s, s);
    g.font = FONT(px); const tw = g.measureText(text).width + (check || cross ? px * 1.0 : 0);
    let sw = 0; if (sub) { g.font = FONT(Math.round(px * 0.42)); sw = g.measureText(sub).width; g.font = FONT(px); }
    const k = Math.min(1, (W - 140) / Math.max(tw, sw)); g.scale(k, k);
    const h = px * 1.55 + (sub ? px * 0.62 : 0), w = Math.max(tw, sw) + px * 1.1;
    g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 22; g.shadowOffsetY = 9;
    rr(g, -w / 2, -h / 2, w, h, Math.min(h / 2, 44)); g.fillStyle = bg; g.fill();
    g.shadowColor = 'transparent'; g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.stroke();
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = fg;
    let x0 = -tw / 2;
    if (check || cross) { g.save(); g.translate(x0 + px * 0.38, -(sub ? px * 0.31 : 0)); g.lineWidth = px * 0.16; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = fg; g.beginPath(); if (check) { g.moveTo(-px * 0.28, 0); g.lineTo(-px * 0.06, px * 0.22); g.lineTo(px * 0.32, -px * 0.24); } else { g.moveTo(-px * 0.24, -px * 0.24); g.lineTo(px * 0.24, px * 0.24); g.moveTo(px * 0.24, -px * 0.24); g.lineTo(-px * 0.24, px * 0.24); } g.stroke(); g.restore(); x0 += px * 1.0; }
    g.fillText(text, x0, -(sub ? px * 0.31 : 0) + px * 0.04);
    if (sub) { g.font = FONT(Math.round(px * 0.42)); g.textAlign = 'center'; g.globalAlpha = 0.9; g.fillText(sub, 0, px * 0.52); }
    g.restore();
  }
  const TAGS = [
    [8.29, 9.95, '≈ 35 g SUGAR PER CAN', 'ok', { check: true, sub: '330 ml · ABOUT 9 SUGAR CUBES' }],
    [11.59, 12.55, 'WHO IDEAL LIMIT: ≈ 25 g A DAY', 'bad', { px: 52 }],
    [14.29, 16.2, 'COLA: pH ≈ 2.5', 'bad', { sub: 'LEMON JUICE: pH ≈ 2–2.6' }],
    [17.49, 19.3, 'ACID ATTACK: ABOUT 20–30 MIN', 'bad', { px: 52, sub: 'AFTER EVERY SIP' }],
    [25.62, 27.4, 'NO PROTEIN → BODY BREAKS DOWN MUSCLE', 'fact', { px: 44 }],
    [29.0, 31.2, 'SCURVY: NO VITAMIN C', 'bad', { sub: 'CAN START AFTER ABOUT A MONTH · BLEEDING GUMS' }],
    [36.67, 38.15, 'DIET COLA: pH ≈ 3', 'bad', { sub: 'NO SUGAR, STILL ERODES ENAMEL' }],
    [39.04, 41.1, 'TOOTH MELTS OVERNIGHT', 'fact', { cross: true, px: 54, sub: 'MYTH: DAMAGE IS SLOW, FROM SIPPING ALL DAY' }],
  ];
  const HUD = { cam: null };
  const proj = (p, W, H) => { const q = p.clone().project(HUD.cam); return [(q.x * 0.5 + 0.5) * W, (-q.y * 0.5 + 0.5) * H]; };
  function overlay(g, t, W, H) {
    const Y = H * 0.265;
    if (t < 3.5) {
      const a = 1 - smooth(ramp(t, 3.2, 3.5)); g.save(); g.globalAlpha = a; g.font = FONT(30); const s = 'CARTOON KITCHEN. REAL BODY FACTS.'; const tw2 = g.measureText(s).width;
      rr(g, 36, 676, tw2 + 44, 56, 28); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fill(); g.fillStyle = '#ffd23a'; g.textBaseline = 'middle'; g.fillText(s, 58, 705); g.restore();
    }
    // the battery on your chest: "Look: energy!"
    if (t > 5.9 && t < 7.2 && HUD.cam) {
      host.root.updateMatrixWorld(true); const [x, y] = proj(host.chest.getWorldPosition(v3()), W, H); const s = pop(t, 5.9, 0.25) * (1 - smooth(ramp(t, 7.0, 7.2))); const lv = smooth(ramp(t, 6.3, 6.9));
      g.save(); g.translate(x, y - 40); g.scale(s, s); g.lineWidth = 12; g.strokeStyle = '#fff'; g.fillStyle = 'rgba(0,0,0,0.55)'; rr(g, -110, -55, 220, 110, 18); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillRect(110, -22, 20, 44);
      g.fillStyle = lv > 0.95 ? '#1fbf6a' : '#ffd23a'; g.fillRect(-96, -41, 192 * lv, 82); g.fillStyle = '#fff'; g.font = FONT(44); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${Math.round(lv * 100)}%`, 0, 2); g.restore();
    }
    // the day meter: over the ideal limit
    if (t > 10.0 && t < J.P) {
      const s = pop(t, 10.0, 0.25), lv = smooth(ramp(t, 10.4, 11.9)) * 1.4; const bw = W * 0.72, x0 = (W - bw) / 2, y0 = H * 0.62;
      g.save(); g.globalAlpha = s; g.fillStyle = 'rgba(0,0,0,0.6)'; rr(g, x0 - 20, y0 - 70, bw + 40, 160, 24); g.fill();
      g.fillStyle = '#fff'; g.font = FONT(36); g.textAlign = 'left'; g.fillText('SUGAR TODAY (ONE CAN)', x0, y0 - 30);
      g.fillStyle = '#333'; g.fillRect(x0, y0, bw, 50); g.fillStyle = lv > 1 ? '#ff3b4e' : '#ffd23a'; g.fillRect(x0, y0, bw / 1.4 * lv, 50);
      g.fillStyle = '#fff'; g.fillRect(x0 + bw / 1.4 - 4, y0 - 12, 8, 74); g.font = FONT(28); g.textAlign = 'center'; g.fillText('IDEAL LIMIT', x0 + bw / 1.4, y0 + 80); g.restore();
    }
    // the acid timer
    if (t > 17.4 && t < 19.4) {
      const s = pop(t, 17.4, 0.25) * (1 - smooth(ramp(t, 19.2, 19.4))), k = smooth(ramp(t, 17.5, 19.1)); const x = W * 0.78, y = H * 0.56, r = 90;
      g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = 'rgba(0,0,0,0.6)'; g.beginPath(); g.arc(0, 0, r + 14, 0, 7); g.fill(); g.fillStyle = '#b8f06a'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); g.fill();
      g.lineWidth = 8; g.strokeStyle = '#fff'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.font = FONT(40); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${Math.round(k * 20)} MIN`, 0, r + 50); g.restore();
    }
    // the muscle meter (x-ray)
    if (t > 25.6 && t < J.S) {
      const s = pop(t, 25.6, 0.25), lv = 1 - 0.45 * smooth(ramp(t, 26.0, 26.9)); const bw = W * 0.5, x0 = (W - bw) / 2, y0 = H * 0.36;
      g.save(); g.globalAlpha = s; g.fillStyle = 'rgba(0,0,0,0.55)'; rr(g, x0 - 20, y0 - 60, bw + 40, 120, 20); g.fill(); g.fillStyle = '#fff'; g.font = FONT(32); g.textAlign = 'left'; g.fillText('MUSCLE', x0, y0 - 22);
      g.fillStyle = '#333'; g.fillRect(x0, y0, bw, 36); g.fillStyle = lv > 0.7 ? '#5fc8ff' : '#ff3b4e'; g.fillRect(x0, y0, bw * lv, 36); g.restore();
    }
    // the calendar: week four
    if (t > J.S - 0.05 && t < 28.6) {
      const s = pop(t, J.S, 0.2) * (1 - smooth(ramp(t, 28.4, 28.6))); const wk = t < 27.75 ? 1 + Math.floor((t - J.S) / 0.1) : 4;
      g.save(); g.translate(W / 2, H * 0.45); g.scale(s, s); g.rotate(-0.04); g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 24; g.fillStyle = '#fffaf0'; g.fillRect(-230, -260, 460, 520); g.shadowColor = 'transparent';
      g.fillStyle = '#e8483b'; g.fillRect(-230, -260, 460, 130); g.fillStyle = '#fff'; g.font = FONT(64); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('COLA ONLY', 0, -195);
      g.fillStyle = '#1d2433'; g.font = FONT(72); g.fillText('WEEK', 0, -40); g.font = FONT(220); g.fillText(String(Math.min(4, wk)), 0, 130); g.restore();
    }
    // pink gums (cartoon marks at your mouth)
    if (t > 31.79 && t < 32.75 && HUD.cam) {
      host.root.updateMatrixWorld(true); const m = host.head.localToWorld(v3(0, 0, 0)); const fwd = HUD.cam.position.clone().sub(m).setY(0).normalize();
      const [x, y] = proj(m.clone().add(v3(0, -0.075, 0)).addScaledVector(fwd, 0.1), W, H); const a = smooth(ramp(t, 31.79, 31.95)) * (1 - smooth(ramp(t, 32.6, 32.75)));
      g.save(); g.globalAlpha = a; g.fillStyle = '#ff6fa0'; for (const [dx, dy, r] of [[-38, -6, 12], [-10, -12, 9], [22, -8, 11], [44, 0, 8]]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); }
      g.strokeStyle = '#ff6fa0'; g.lineWidth = 8; g.font = FONT(40); g.fillStyle = '#fff'; g.textAlign = 'center'; g.strokeStyle = '#000'; g.lineWidth = 10; g.strokeText('GUMS', x + 160, y - 60); g.fillText('GUMS', x + 160, y - 60); g.restore();
    }
    for (const [t0, t1, text, sty, o] of TAGS) {
      if (t < t0 || t > t1 + 0.2) continue;
      pillTag(g, W, W / 2, o && o.y ? H * o.y : Y, text, sty, pop(t, t0) * (1 - smooth(ramp(t, t1, t1 + 0.2))), o || {});
    }
  }
  const update2 = (t, camera) => { HUD.cam = camera; return update(t, camera); };

  scene.updateMatrixWorld(true);
  return {
    scene, camRaw, update: update2, overlay,
    exposure: (t) => { const s = setOf(t >= J.LP ? t - DUR : t); return s === 'S' ? 0.95 : 1.0; },
    bloom: () => [1.3, 0.3, 0.5],
    post: (t) => { const s = setOf(t >= J.LP ? t - DUR : t); return { thermal: 0, warp: 0, glare: 0, sat: 1.05, aperture: s === 'G' ? 0.003 : s === 'K' ? 0.0016 : 0.0012 }; },
    vignette: 0.22,
    title: { lines: ['WHAT IF I ONLY DRANK', 'COLA', 'FOR A MONTH?'], hi: ['COLA'], hold: 2.2, out: 0.4 },
    cta: { lines: ['WHAT SHOULD I EAT', 'ONLY FOR A MONTH? 👇'], t0: 41.42, t1: DUR - 0.3 },
    hilite: new Set(['COLA', 'MONTH', 'GENIUS', 'FOOD', 'ENERGY', 'SUGAR', 'THIRTY-FIVE', 'GRAMS', 'LIMIT', 'PROBLEM', 'ACIDIC', 'LEMON', 'TWENTY-MINUTE', 'ACID', 'ATTACK', 'SAD', 'ZERO', 'PROTEIN', 'VITAMINS', 'MUSCLES', 'FOUR', 'VITAMIN', 'PIRATE', 'DISEASE', 'GUMS', 'BLEED', 'TWIST', 'DIET', 'TEETH', 'MELT', 'OVERNIGHT', 'MYTH', 'STILL']),
  };
}
