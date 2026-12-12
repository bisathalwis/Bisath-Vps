// "What If I Cloned Myself to Do My Homework?" Episode 14, the seventh Big-Brain What If? story.
// The host (the creator's own 3D character, look unchanged) is the confident half-right "big brain" who clones himself.
// "Baby you" is the same host character at baby proportions (big head, tiny body, nappy, bare feet) with the beard and
// glasses kept for the joke. No other real person appears.
// Places, joined only by whip smears and one white flash (no hard cuts):
//   L  your lab-room: a desk with a homework tower, the CLONE-O-MATIC pod + its console (sample funnel, progress bar),
//      a height chart on the wall, a wall monitor (fingerprints)
//   S  a farm pen with a sheep wearing a "1996" ear tag (a generic cartoon sheep, not a portrait, not named)
//   C  inside: a cell dividing 1 -> 2 -> 4 -> 8 -> a baby in a bubble; a DNA strand with an empty MEMORIES folder
//   G  a garden fence with two cats: ORIGINAL (calico) and CLONE (not calico), generic cartoon cats
// Everything is a pure function of t.
//
// time map (events.json: your approved voice, 42.04 s, loops)
//   0.00 L  frame 1: you drop a cheek swab into the console funnel; the pod glows; "Genius." ............ whip 4.40
//   4.40 L  "Two of me": a see-through second you appears; "Half the work": the homework tower splits ... whip 7.20
//   7.20 S  the sheep, "1996" ............................................................................ whip 9.50
//   9.50 L  the progress bar fills; Ding! +9 MONTHS; the pod door opens (slow-mo); baby you ............... whip 13.62
//  13.62 L  THE reaction ................................................................................. whip 14.18
//  14.18 C  a cell divides 1 -> 8 -> a baby in a bubble .................................................. whip 18.55
//  18.55 L  the height chart: you + baby you; the age gap never closes ................................... whip 20.95
//  20.95 L  the desk: baby you on the desk, you point at the maths book .................................. whip 23.50
//  23.50 C  the DNA strand; the MEMORIES folder opens: empty ............................................. whip 25.75
//  25.75 L  baby you eats the homework; "...Genius." (baby copies your chin pose) ........................ white 29.65
//  29.65 G  the two cats; ORIGINAL / CLONE ............................................................... whip 34.93
//  34.93 L  the wall monitor: two fingerprints, NO MATCH ................................................. whip 36.68
//  36.68 L  you + baby you side by side, matching glasses: TWIN (DELAYED) ............................... whip 39.62
//  39.62 L  back at the console with a fresh swab, baby you chews a pencil; whip 41.90 = frame 1
import * as THREE from 'three';
import { v3, lerp, smooth, smoother, ramp, mulberry, std, mesh, noOcclude, clamp, canvasTex } from './core.js';
import { makeHuman, exprAt, PRESETS } from './human.js';

// ---------------------------------------------------------------- timeline
const J = { A: 4.40, S: 7.20, P: 9.50, R: 13.62, C1: 14.18, H: 18.55, D1: 20.95, C2: 23.50, D2: 25.75, G: 29.65, M: 34.93, T: 36.68, E: 39.62, LP: 41.90 };
const SJ = [
  { t: J.A, kind: 'whip', dir: 0 },                 // the funnel -> you + the see-through clone
  { t: 5.32, kind: 'whip', dir: 0 },               // -> the homework tower splits
  { t: 6.26, kind: 'whip', dir: 0 },               // -> you, smug ("Simple maths")
  { t: J.S, kind: 'whip', dir: Math.PI / 2 },       // -> the sheep
  { t: J.P, kind: 'whip', dir: Math.PI / 2 },       // -> the console + pod
  { t: 10.75, kind: 'whip', dir: 0 },               // console -> the pod
  { t: J.R, kind: 'whip', dir: 0 },                 // the baby -> THE reaction
  { t: J.C1, kind: 'whip', dir: Math.PI / 2 },      // -> inside: the cell
  { t: J.H, kind: 'whip', dir: 0 },                 // -> the height chart
  { t: J.D1, kind: 'whip', dir: 0 },                // -> the desk
  { t: J.C2, kind: 'whip', dir: Math.PI / 2 },      // -> the DNA
  { t: J.D2, kind: 'whip', dir: 0 },                // -> baby you eats the homework
  { t: J.G, kind: 'white', pre: 0.2, post: 0.3 },   // "Twist:" -> the cats
  { t: J.M, kind: 'whip', dir: 0 },                 // -> the fingerprint monitor
  { t: J.T, kind: 'whip', dir: 0 },                 // -> the twins
  { t: J.E, kind: 'whip', dir: 0 },                 // -> back at the console
  { t: J.LP, kind: 'whip', dir: 0 },                // "So, round two..." -> frame 1 (the loop)
];
export const JOINS = [];
export const BEATS = [
  [0.0, 'frame 1: swab over the funnel'], [0.55, 'the swab drops'], [0.95, 'it lands: the pod lights up'], [1.9, 'push in'], [2.6, 'push in close'], [3.6, 'snap zoom: Genius.'],
  [4.40, 'whip: two-shot'], [4.47, 'the see-through clone fades in'], [5.32, 'whip: the homework tower'], [5.45, 'it splits in half'],
  [6.26, 'whip: you smug'], [6.4, '2 x ME = ½ WORK'],
  [7.20, 'whip: the sheep'], [7.94, '1996 tag'], [8.97, 'the sheep hops'],
  [9.50, 'whip: the console'], [9.6, 'the progress bar fills'], [10.44, 'Ding! +9 MONTHS'], [10.75, 'whip: the pod'], [11.17, 'push in'], [11.9, 'the door opens (slow-mo)'], [12.6, 'steam'], [13.45, 'baby you waves'],
  [13.62, 'whip: THE reaction'],
  [14.18, 'whip: inside, one cell'], [15.06, 'it divides: 2'], [15.56, '4'], [15.9, '8 + tag'], [16.91, 'nine months'], [17.6, 'a baby in a bubble'], [18.23, 'baby'],
  [18.55, 'whip: the height chart'], [18.63, 'the age bars'], [19.57, 'they grow together'], [20.31, 'the gap stays'],
  [20.95, 'whip: the desk'], [21.6, 'you point at the book'], [22.27, 'baby you blinks'],
  [23.50, 'whip: the DNA strand'], [24.16, 'the MEMORIES folder opens: empty'], [24.61, 'tag'],
  [25.75, 'whip: baby you + a page'], [26.36, 'baby you grabs it'], [27.09, 'chomp'], [27.65, 'paper confetti'], [28.11, 'chomp 2'], [28.94, '...Genius: chin pose x2'],
  [29.65, 'white flash: the garden'], [30.58, 'push in on the cats'], [31.48, 'they look'], [32.12, 'the clone cat turns'], [32.9, 'pull back'], [33.69, 'ORIGINAL / CLONE signs + tag'], [34.29, 'the clone cat looks smug'],
  [34.93, 'whip: the monitor'], [35.33, 'two fingerprints'], [35.83, 'NO MATCH + tag'],
  [36.68, 'whip: you + baby you'], [37.63, 'push in'], [38.42, 'TWIN (DELAYED)'], [39.22, 'nudge'],
  [39.62, 'whip: the console, fresh swab'], [39.95, 'Still genius + comment prompt'], [40.88, 'push in'], [41.90, 'whip to frame 1'],
];
const O = { L: v3(0, 0, 0), S: v3(3000, 0, 0), C: v3(-3000, 0, 0), G: v3(0, 0, 3000) };
const setOf = (t) => (t < J.S ? 'L' : t < J.P ? 'S' : t < J.C1 ? 'L' : t < J.H ? 'C' : t < J.C2 ? 'L' : t < J.D2 ? 'C' : t < J.G ? 'L' : t < J.M ? 'G' : 'L');
const D2R = Math.PI / 180;
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
// slow-mo on the pod door (11.9 .. 13.2 s at 0.35x)
const RATES = [[-99, 1], [11.9, 0.35], [13.2, 1]];
function wt(t) {
  let w = 0;
  for (let i = 0; i < RATES.length; i++) {
    const a = Math.max(0, RATES[i][0]), b = i + 1 < RATES.length ? RATES[i + 1][0] : 1e9;
    if (t <= a) break;
    w += (Math.min(t, b) - a) * RATES[i][1];
  }
  return t < 0 ? t : w;
}

// ---------------------------------------------------------------- textures
const plankTex = (seed, base = '#a0724a') => { const r = mulberry(seed); return canvasTex(512, 512, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(0,0,0,${0.08 + 0.1 * r()})`; g.fillRect(0, i * h / 8, w, 4); } for (let i = 0; i < 300; i++) { g.strokeStyle = `rgba(${r() > 0.5 ? '60,35,20' : '220,170,120'},${0.15 * r()})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const y = r() * h; g.moveTo(0, y); g.lineTo(w, y + (r() - 0.5) * 10); g.stroke(); } }, { repeat: [3, 3] }); };
const wallTex = () => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#9fd8f0'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.35)'; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { if ((i + j) % 2) continue; g.beginPath(); g.arc(i * 64 + 32, j * 64 + 32, 9, 0, 7); g.fill(); }
}, { repeat: [4, 2] });
const textTex = (w, h, bg, fg, lines, px) => canvasTex(w, h, (g) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } else g.clearRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach(([s, y, p]) => { g.font = `900 ${p || px}px Inter`; g.fillText(s, w / 2, y * h); }); });
const bookTex = () => canvasTex(512, 360, (g, w, h) => {
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8c0b0'; g.fillRect(w / 2 - 3, 0, 6, h);
  g.fillStyle = '#2b55c2'; g.font = '900 38px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle';
  ['2 + 2 = ?', '7 × 8 = ?', 'x + 3 = 10'].forEach((s, i) => g.fillText(s, w / 4, 80 + i * 100));
  g.fillStyle = '#e8483b'; ['12 ÷ 4 = ?', '9² = ?', '½ + ½ = ?'].forEach((s, i) => g.fillText(s, w * 3 / 4, 80 + i * 100));
});
const sheetTex = () => canvasTex(256, 340, (g, w, h) => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9ec5ff'; g.lineWidth = 3; for (let y = 60; y < h; y += 28) { g.beginPath(); g.moveTo(14, y); g.lineTo(w - 14, y); g.stroke(); } g.fillStyle = '#1d2433'; g.font = '900 30px Inter'; g.textAlign = 'center'; g.fillText('HOMEWORK', w / 2, 38); g.font = '700 24px Inter'; ['3 × 4 =', '15 − 6 =', '8 + 9 ='].forEach((s, i) => g.fillText(s, w / 2 - 20, 110 + i * 56)); });
const chartTex = () => canvasTex(256, 1024, (g, w, h) => {
  const cols = ['#ff6b5b', '#ffd23a', '#7bd389', '#4fa3e0', '#b28dff'];
  for (let i = 0; i < 5; i++) { g.fillStyle = cols[i]; g.fillRect(0, h - (i + 1) * h / 5, w, h / 5); }
  g.fillStyle = '#1d2433'; for (let i = 0; i <= 200; i += 5) { const y = h - i / 200 * h; g.fillRect(0, y - 2, i % 50 === 0 ? 120 : i % 10 === 0 ? 70 : 34, 4); if (i % 50 === 0 && i > 0 && i < 200) { g.font = '900 52px Inter'; g.fillText(String(i), 130, y + 18); } }
});
function fingerprint(g, cx, cy, s, seed, whorl) {
  const r = mulberry(seed);
  g.strokeStyle = '#1d2433'; g.lineWidth = 5; g.lineCap = 'round';
  for (let k = 0; k < 16; k++) {
    const rad = 10 + k * 9.5;
    g.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.05) {
      if (!whorl && a > Math.PI * 1.15 && a < Math.PI * 1.85 && k > 3) { g.stroke(); g.beginPath(); continue; }
      const wob = 1 + 0.06 * Math.sin(a * 3 + seed + k * 0.3) + 0.04 * Math.sin(a * 5 + k);
      const x = cx + Math.cos(a) * rad * s * 0.78 * wob, y = cy + Math.sin(a) * rad * s * wob * 1.12 - (whorl ? 0 : k * 1.2);
      a === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.stroke();
    if (r() > 0.6) { g.save(); g.strokeStyle = '#eaf4ff'; g.lineWidth = 7; const a = r() * 6.28; g.beginPath(); g.arc(cx, cy, rad * s, a, a + 0.25); g.stroke(); g.restore(); }
  }
}
const monitorTex = () => canvasTex(1024, 600, (g, w, h) => {
  g.fillStyle = '#eaf4ff'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b55c2'; g.fillRect(0, 0, w, 90);
  g.fillStyle = '#fff'; g.font = '900 54px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FINGERPRINT SCAN', w / 2, 48);
  fingerprint(g, w * 0.27, h * 0.55, 1.15, 3, false); fingerprint(g, w * 0.73, h * 0.55, 1.15, 11, true);
  g.fillStyle = '#1d2433'; g.font = '900 46px Inter'; g.fillText('ME', w * 0.27, h - 36); g.fillText('BABY ME', w * 0.73, h - 36);
});
const consoleTex = () => canvasTex(512, 320, (g, w, h) => { g.fillStyle = '#1d2433'; g.fillRect(0, 0, w, h); g.fillStyle = '#7fe0ff'; g.font = '900 44px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CLONE PROGRESS', w / 2, 60); g.strokeStyle = '#7fe0ff'; g.lineWidth = 8; g.strokeRect(40, 130, w - 80, 80); });
// coats: a calico (white + orange + black patches) and a grey tabby-and-white
const coatTex = (calico, seed) => { const r = mulberry(seed); return canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = calico ? '#fbf7ef' : '#f4f2ee'; g.fillRect(0, 0, w, h);
  if (calico) { for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#e8832a' : '#2a2320'; g.beginPath(); g.ellipse(r() * w, r() * h, 40 + 60 * r(), 30 + 50 * r(), r() * 3, 0, 7); g.fill(); } }
  else { g.fillStyle = '#7d7f86'; g.fillRect(0, 0, w, h * 0.62); g.strokeStyle = '#3e4046'; g.lineWidth = 18; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(i * 40, 0); g.quadraticCurveTo(i * 40 + 20, h * 0.3, i * 40 - 10, h * 0.6); g.stroke(); } }
}); };

// ---------------------------------------------------------------- props
function makeBooks(n, seed) {
  const g = new THREE.Group(); const r = mulberry(seed); const cols = ['#ff6b5b', '#4fa3e0', '#ffd23a', '#7bd389', '#b28dff', '#f2a23a', '#ffffff'];
  let y = 0; for (let i = 0; i < n; i++) { const th = 0.035 + 0.03 * r(); const isSheet = r() > 0.6; mesh(g, new THREE.BoxGeometry(isSheet ? 0.22 : 0.26 + 0.05 * r(), th, isSheet ? 0.3 : 0.2 + 0.04 * r()), std(isSheet ? '#fffdf6' : cols[i % cols.length], { roughness: 0.7 }), [(r() - 0.5) * 0.04, y + th / 2, (r() - 0.5) * 0.04]).rotation.y = (r() - 0.5) * 0.4; y += th; }
  g.userData.h = y; return g;
}
function makeSheep() {
  const g = new THREE.Group(); const wool = std('#fbf8f2', { roughness: 1 }); const r = mulberry(21);
  for (let i = 0; i < 26; i++) mesh(g, new THREE.SphereGeometry(0.16 + 0.06 * r(), 16, 12), wool, [(r() - 0.5) * 0.7, 0.55 + (r() - 0.3) * 0.28, (r() - 0.5) * 0.36]);
  const head = new THREE.Group(); head.position.set(0.48, 0.66, 0); g.add(head);
  mesh(head, new THREE.SphereGeometry(0.13, 20, 14).scale(1.25, 1, 0.9), std('#2a2320', { roughness: 0.7 }), [0.05, 0, 0]);
  for (let i = 0; i < 5; i++) mesh(head, new THREE.SphereGeometry(0.07, 12, 8), wool, [-0.02 + (i % 3) * 0.04, 0.11, (i - 2) * 0.035]);
  for (const s of [-1, 1]) { mesh(head, new THREE.SphereGeometry(0.025, 10, 8), std('#ffffff'), [0.15, 0.04, s * 0.06]); mesh(head, new THREE.SphereGeometry(0.013, 8, 6), std('#111'), [0.17, 0.04, s * 0.065]); const ear = mesh(head, new THREE.SphereGeometry(0.05, 10, 8).scale(1.6, 0.5, 0.8), std('#2a2320'), [0.0, 0.02, s * 0.14]); ear.rotation.y = s * 0.4; }
  const tag = mesh(head, new THREE.PlaneGeometry(0.11, 0.07), new THREE.MeshBasicMaterial({ map: textTex(160, 100, '#ffd23a', '#1d2433', [['1996', 0.55]], 52), side: THREE.DoubleSide }), [0.0, -0.02, 0.2], { cast: false }); tag.rotation.y = 0.15;
  for (const [x, z] of [[-0.25, -0.12], [-0.25, 0.12], [0.25, -0.12], [0.25, 0.12]]) mesh(g, new THREE.CylinderGeometry(0.035, 0.03, 0.42, 10), std('#2a2320'), [x, 0.21, z]);
  return { g, head };
}
function makeCat(calico, seed) {
  const g = new THREE.Group(); const coat = new THREE.MeshStandardMaterial({ map: coatTex(calico, seed), roughness: 0.9 });
  mesh(g, new THREE.SphereGeometry(0.17, 24, 16).scale(1, 1.25, 0.95), coat, [0, 0.22, 0]);
  mesh(g, new THREE.SphereGeometry(0.1, 16, 12).scale(1.3, 0.6, 1), coat, [0, 0.06, 0.07]);
  const head = new THREE.Group(); head.position.set(0, 0.47, 0.03); g.add(head);
  mesh(head, new THREE.SphereGeometry(0.13, 24, 16).scale(1.1, 0.95, 1), coat, [0, 0, 0]);
  for (const s of [-1, 1]) { const e = mesh(head, new THREE.ConeGeometry(0.05, 0.09, 12), coat, [s * 0.075, 0.11, 0]); e.rotation.z = -s * 0.35; }
  const eyes = []; for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 0.048, 0.02, 0.115); head.add(e); mesh(e, new THREE.SphereGeometry(0.026, 14, 10), std('#9be06a', { roughness: 0.2 }), [0, 0, 0]); mesh(e, new THREE.SphereGeometry(0.012, 10, 8).scale(0.5, 1.2, 1), std('#111'), [0, 0, 0.018]); const lid = mesh(e, new THREE.SphereGeometry(0.029, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), calico ? std('#fbf7ef') : std('#7d7f86'), [0, 0, 0]); lid.rotation.x = -0.4; e.userData.lid = lid; eyes.push(e); }
  mesh(head, new THREE.SphereGeometry(0.016, 10, 8), std('#e88a9a'), [0, -0.025, 0.128]);
  const tail = new THREE.Group(); tail.position.set(0, 0.08, -0.15); g.add(tail);
  mesh(tail, new THREE.CapsuleGeometry(0.03, 0.3, 6, 10), coat, [0, 0.16, -0.04]).rotation.x = -0.3;
  return { g, head, eyes, tail };
}

// =====================================================================================================================
export function buildWorld(renderer, EVENTS, LINES) {
  const DUR = EVENTS.scene_end;
  JOINS.length = 0; JOINS.push(...SJ);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#bfe3ff');
  const SETS = {};
  const mk = (k) => { const g = new THREE.Group(); g.position.copy(O[k]); scene.add(g); SETS[k] = g; return g; };
  const hemi = new THREE.HemisphereLight('#fff4e4', '#6a5a48', 0.8); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff0dc', 2.6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.015; key.shadow.radius = 2;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#b9d0ff', 0.7); scene.add(fill, fill.target);
  const glow = new THREE.PointLight('#7fe0ff', 0, 4, 1.5); scene.add(glow);
  const placeDir = (L, pos, tgt, ext = 4) => { L.position.copy(pos); L.target.position.copy(tgt); L.target.updateMatrixWorld(); if (L.castShadow) { Object.assign(L.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 0.5, far: 60 }); L.shadow.camera.updateProjectionMatrix(); } };
  { const pm = new THREE.PMREMGenerator(renderer); const es = new THREE.Scene(); es.background = new THREE.Color('#bfc8d6'); const l = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' })); l.position.set(5, 8, 5); es.add(l); scene.environment = pm.fromScene(es, 0.04).texture; pm.dispose(); }
  scene.environmentIntensity = 0.6;

  // ================================================================ the host + baby you
  const host = makeHuman(PRESETS.host, 7); scene.add(host.root);
  const BABYP = { ...PRESETS.host, height: 0.62, build: 1.35, outfit: { ...PRESETS.host.outfit, pants: PRESETS.host.skin, shoes: PRESETS.host.skin } };
  const baby = makeHuman(BABYP, 9); scene.add(baby.root);
  baby.head.scale.setScalar(1.12 * 2.35);                                   // baby proportions: a big head,
  for (const sd of ['L', 'R']) { baby.legs[sd].hp.scale.set(1.25, 0.6, 1.25); baby.arms[sd].sh.scale.set(1.2, 0.72, 1.2); }   // short chubby legs and arms
  baby.spine.scale.set(1.18, 0.82, 1.22);                                    // a round little tummy
  { const nap = std('#ffffff', { roughness: 0.95 }); mesh(baby.hips, new THREE.SphereGeometry(0.2, 24, 16).scale(1.0, 0.62, 0.82), nap, [0, -0.05, 0]);   // the nappy
    mesh(baby.hips, new THREE.TorusGeometry(0.17, 0.02, 8, 24).rotateX(Math.PI / 2).scale(1, 1, 0.8), std('#7fe0ff', { roughness: 0.6 }), [0, 0.04, 0]); }
  // the ghost: a see-through second you ("Two of me")
  const ghost = makeHuman(PRESETS.host, 7); scene.add(ghost.root);
  const ghostM = new THREE.MeshStandardMaterial({ color: '#7fe0ff', emissive: '#4fb8ff', emissiveIntensity: 0.6, transparent: true, opacity: 0.32, depthWrite: false, roughness: 0.4 });
  ghost.root.traverse((o) => { if (o.isMesh) { o.material = ghostM; o.castShadow = false; noOcclude(o); } });
  for (const H of [host, baby]) {
    H.root.rotation.order = 'YXZ';
    H.root.traverse((o) => { if (o.material && o.material.sheen !== undefined && o.material.emissive) o.material.emissive.multiplyScalar(0.25); });
    const blob = H.root.children.find((c) => c.isMesh && c.material && c.material.depthWrite === false); if (blob) blob.visible = false;
    H.update(0, {}); H.root.updateMatrixWorld(true);
  }
  ghost.root.rotation.order = 'YXZ';
  const SC = host.root.children[0].scale.x, SCB = baby.root.children[0].scale.x;
  // props carried in hands: the swab (you), a homework page and a pencil (baby you)
  const SWAB = new THREE.Group(); { mesh(SWAB, new THREE.CylinderGeometry(0.004, 0.004, 0.15, 8), std('#ffffff'), [0, 0, 0]); mesh(SWAB, new THREE.SphereGeometry(0.011, 10, 8).scale(1, 1.6, 1), std('#f4f1ea', { roughness: 1 }), [0, -0.08, 0]); } scene.add(SWAB); noOcclude(SWAB); SWAB.traverse(noOcclude);
  const PAGE = new THREE.Group(); scene.add(PAGE); const pageM = new THREE.MeshStandardMaterial({ map: sheetTex(), roughness: 0.9, side: THREE.DoubleSide });
  const PAGEM = mesh(PAGE, new THREE.PlaneGeometry(0.16, 0.21), pageM, [0, 0, 0], { cast: false }); noOcclude(PAGEM);
  const PENCIL = new THREE.Group(); scene.add(PENCIL); { mesh(PENCIL, new THREE.CylinderGeometry(0.006, 0.006, 0.12, 6), std('#ffd23a'), [0, 0, 0]).rotation.z = Math.PI / 2; mesh(PENCIL, new THREE.ConeGeometry(0.006, 0.02, 6), std('#e9c9a0'), [0.07, 0, 0]).rotation.z = -Math.PI / 2; } PENCIL.traverse(noOcclude);

  function makePlacer(H) {
    const SAMP = [];
    H.root.traverse((m) => { if (!m.isMesh || !m.geometry?.attributes?.position) return; const mat = Array.isArray(m.material) ? m.material[0] : m.material; if (mat && (mat.depthWrite === false || (mat.transparent && mat.opacity < 0.5))) return; const n = Math.min(64, m.geometry.attributes.position.count), st = m.geometry.attributes.position.count / n; const idx = []; for (let k = 0; k < n; k++) idx.push(Math.floor(k * st)); SAMP.push([m, idx]); });
    const _v = v3();
    const lowest = () => { let lo = 1e9; for (const [m, idx] of SAMP) { let vis = true; for (let p = m; p; p = p.parent) if (!p.visible) { vis = false; break; } if (!vis) continue; const pa = m.geometry.attributes.position; for (const i of idx) { _v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); if (_v.y < lo) lo = _v.y; } } return lo; };
    return function place(t, { hip, yaw, floor = 0, clear = 0.002, expr, look, nod = 0, turn = 0, tilt = 0, arms, lean = 0, blink = 0, talk = 0, free = false }) {
      for (let it = 0; it < 3; it++) {
        H.root.rotation.set(0, yaw, 0);
        if (it === 0) H.root.position.set(hip.x, floor, hip.z);
        H.root.updateMatrixWorld(true);
        H.update(t, { expr, look, talk, nod, turn, tilt, lean, blink, arms });
        H.root.updateMatrixWorld(true);
        if (free) { H.root.position.y = hip.y; H.root.updateMatrixWorld(true); break; }
        H.root.position.y += floor + clear - lowest() + (PP().sink ?? 0);
        H.root.updateMatrixWorld(true);
      }
      H.root.visible = true;
    };
  }
  const PP = () => (typeof window !== 'undefined' && window.__P) || {};
  const placeH = makePlacer(host), placeB = makePlacer(baby);
  const headW = (H = host) => H.head.getWorldPosition(v3());
  const handW = (H, s = 'R') => { H.root.updateMatrixWorld(true); return H.arms[s].hand.root.getWorldPosition(v3()); };
  const VO = EVENTS.vo;
  const talkAt = (t) => { for (const k in VO) { const L = LINES[k]; if (!L || !L.env) continue; const s = VO[k]; if (t >= s && t < s + L.duration) return clamp(L.env[Math.min(L.env.length - 1, Math.floor((t - s) * 60))] * 1.1, 0, 1); } return 0; };
  const REST = [0.06, 0.12, 0.3, 0];
  const ARMS = {
    rest: { L: { fk: REST, grip: 0.35 }, R: { fk: REST, grip: 0.35 } },
    swab: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [1.35, 0.18, 0.35, 0], grip: 0.85 } },
    drop: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [1.35, 0.18, 0.35, 0], grip: 0.0, spread: 1 } },
    hips: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 } },
    fist: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [2.5, 0.25, 0.9, 0], grip: 1.0 } },
    point: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [1.05, -0.1, 0.25, 0], grip: 0.6, point: 1 } },
    face: { L: { fk: [1.2, 0.2, 2.2, 0], grip: 0.2, spread: 1 }, R: { fk: [1.2, 0.2, 2.2, 0], grip: 0.2, spread: 1 } },
    shrug: { L: { fk: [0.45, 0.55, 1.5, 0], grip: 0.0, spread: 1 }, R: { fk: [0.45, 0.55, 1.5, 0], grip: 0.0, spread: 1 } },
    chin: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [1.0, 0.1, 2.35, 0], grip: 0.8 } },
    wave: { L: { fk: REST, grip: 0.35 }, R: { fk: [2.4, 0.5, 0.6, 0], grip: 0.1, spread: 1 } },
    eat: { L: { fk: [1.1, 0.15, 1.9, 0], grip: 0.8 }, R: { fk: [1.1, 0.15, 1.9, 0], grip: 0.8 } },
    hold: { L: { fk: REST, grip: 0.35 }, R: { fk: [0.9, 0.2, 1.3, 0], grip: 0.9 } },
  };
  const blendArms = (a, b, k) => { const o = {}; for (const s of ['L', 'R']) o[s] = { fk: a[s].fk.map((x, i) => lerp(x, b[s].fk[i], k)), grip: lerp(a[s].grip, b[s].grip, k), spread: lerp(a[s].spread || 0, b[s].spread || 0, k), point: lerp(a[s].point || 0, b[s].point || 0, k) }; return o; };

  // ================================================================ L: your lab-room
  const LG = mk('L');
  const floorL = mesh(LG, new THREE.PlaneGeometry(12, 12).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: plankTex(4), roughness: 0.6 }), [0, 0, 0]); floorL.userData.ground = true;
  const wallM = new THREE.MeshStandardMaterial({ map: wallTex(), roughness: 0.85 });
  mesh(LG, new THREE.PlaneGeometry(9, 3.2), wallM, [0, 1.6, -2.6]);
  mesh(LG, new THREE.PlaneGeometry(8, 3.2), wallM, [-4.0, 1.6, 0.6]).rotation.y = Math.PI / 2;
  mesh(LG, new THREE.PlaneGeometry(8, 3.2), wallM, [4.0, 1.6, 0.6]).rotation.y = -Math.PI / 2;
  mesh(LG, new THREE.PlaneGeometry(9, 8).rotateX(Math.PI / 2), std('#f3efe6', { roughness: 0.9 }), [0, 3.2, 0.6], { cast: false });
  mesh(LG, new THREE.BoxGeometry(9, 0.12, 0.03), std('#f4f1ea'), [0, 0.06, -2.58]);
  // the desk with the homework tower and the maths book
  const DESK = v3(-1.45, 0, -1.35), DH = 0.78;
  const deskM = new THREE.MeshStandardMaterial({ map: plankTex(9, '#c8935e'), roughness: 0.5 });
  mesh(LG, new THREE.BoxGeometry(1.3, 0.05, 0.66), deskM, [DESK.x, DH - 0.025, DESK.z]);
  for (const [x, z] of [[-0.6, -0.28], [0.6, -0.28], [-0.6, 0.28], [0.6, 0.28]]) mesh(LG, new THREE.BoxGeometry(0.05, DH - 0.05, 0.05), std('#e8483b', { roughness: 0.5 }), [DESK.x + x, (DH - 0.05) / 2, DESK.z + z]);
  const TOW = [makeBooks(16, 3), makeBooks(15, 5)]; TOW.forEach((b, i) => { b.position.set(DESK.x - 0.42, DH, DESK.z - 0.1); LG.add(b); });
  const TOWB = makeBooks(7, 6); TOWB.position.set(DESK.x - 0.42, DH, DESK.z - 0.1); LG.add(TOWB);   // the small pile left after baby you starts eating
  const BOOK = new THREE.Group(); BOOK.position.set(DESK.x - 0.02, DH, DESK.z + 0.12); BOOK.rotation.y = 0.15; LG.add(BOOK);
  mesh(BOOK, new THREE.BoxGeometry(0.42, 0.025, 0.3), std('#2b55c2', { roughness: 0.6 }), [0, 0.0125, 0]);
  mesh(BOOK, new THREE.PlaneGeometry(0.4, 0.28).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: bookTex(), roughness: 0.8 }), [0, 0.027, 0], { cast: false });
  // the height chart and the fingerprint monitor on the back wall
  const HCX = 0.15;
  mesh(LG, new THREE.PlaneGeometry(0.36, 2.0), new THREE.MeshStandardMaterial({ map: chartTex(), roughness: 0.8 }), [HCX, 1.0, -2.585], { cast: false });
  const MON = v3(DESK.x, 1.78, -2.55);
  mesh(LG, new THREE.BoxGeometry(1.16, 0.7, 0.05), std('#1d2433', { roughness: 0.4 }), [MON.x, MON.y, MON.z - 0.02]);
  mesh(LG, new THREE.PlaneGeometry(1.08, 0.63), new THREE.MeshBasicMaterial({ map: monitorTex() }), [MON.x, MON.y, MON.z + 0.007], { cast: false });
  const NOMATCH = mesh(LG, new THREE.PlaneGeometry(0.62, 0.16), new THREE.MeshBasicMaterial({ map: textTex(512, 132, '#ff3b4e', '#ffffff', [['NO MATCH', 0.54]], 84) }), [MON.x, MON.y - 0.02, MON.z + 0.02], { cast: false });
  const NEQ = mesh(LG, new THREE.PlaneGeometry(0.14, 0.14), new THREE.MeshBasicMaterial({ map: textTex(128, 128, null, '#ff3b4e', [['≠', 0.52]], 120), transparent: true }), [MON.x, MON.y + 0.05, MON.z + 0.015], { cast: false });
  // the pod: a glass capsule on a base, with a door that slides up, and its glow
  const POD = v3(1.42, 0, -1.75);
  const podMetal = std('#e8eef6', { metalness: 0.5, roughness: 0.25 });
  const PODB = mesh(LG, new THREE.CylinderGeometry(0.5, 0.55, 0.12, 40), podMetal, [POD.x, 0.06, POD.z]);
  mesh(LG, new THREE.CylinderGeometry(0.5, 0.5, 0.14, 40), podMetal, [POD.x, 2.03, POD.z]);
  mesh(LG, new THREE.CylinderGeometry(0.47, 0.47, 1.86, 40, 1, true, Math.PI * 0.25, Math.PI * 1.5), new THREE.MeshStandardMaterial({ color: '#cfeaff', transparent: true, opacity: 0.25, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }), [POD.x, 1.05, POD.z], { cast: false });
  const DOOR = new THREE.Group(); DOOR.position.set(POD.x, 1.05, POD.z); LG.add(DOOR);
  const doorM = new THREE.MeshStandardMaterial({ color: '#bfe8ff', emissive: '#7fe0ff', emissiveIntensity: 0.2, transparent: true, opacity: 0.45, roughness: 0.2, side: THREE.DoubleSide });
  noOcclude(mesh(DOOR, new THREE.CylinderGeometry(0.475, 0.475, 1.86, 40, 1, true, -Math.PI * 0.25, Math.PI * 0.5), doorM, [0, 0, 0], { cast: false }));
  const podGlowM = new THREE.MeshBasicMaterial({ color: '#7fe0ff', transparent: true, opacity: 0.5 });
  mesh(LG, new THREE.CircleGeometry(0.45, 40).rotateX(-Math.PI / 2), podGlowM, [POD.x, 0.122, POD.z], { cast: false });
  mesh(LG, new THREE.PlaneGeometry(0.9, 0.22), new THREE.MeshBasicMaterial({ map: textTex(512, 124, '#2b55c2', '#ffffff', [['CLONE-O-MATIC', 0.55]], 72) }), [POD.x, 2.25, POD.z + 0.2], { cast: false });
  const STEAM = []; { const r = mulberry(31); const sm = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, roughness: 1, depthWrite: false }); for (let i = 0; i < 10; i++) STEAM.push([noOcclude(mesh(LG, new THREE.SphereGeometry(0.12 + 0.1 * r(), 12, 10), sm, [0, 0, 0], { cast: false })), r(), r(), r()]); }
  // the console: placed under your outstretched hand (see below), with a funnel, a screen and a progress bar
  const CON = new THREE.Group(); LG.add(CON);
  const CONBOX = mesh(CON, new THREE.BoxGeometry(0.34, 1, 0.3), std('#2b55c2', { roughness: 0.45 }), [0, 0.5, 0]);
  const FUN = mesh(CON, new THREE.CylinderGeometry(0.09, 0.03, 0.1, 24, 1, true), std('#e8eef6', { metalness: 0.5, roughness: 0.25, side: THREE.DoubleSide }), [0, 1.05, 0]);
  const SCR = mesh(CON, new THREE.PlaneGeometry(0.3, 0.19), new THREE.MeshBasicMaterial({ map: consoleTex() }), [0, 0.78, 0.151], { cast: false });
  const BAR = mesh(CON, new THREE.PlaneGeometry(0.21, 0.042), new THREE.MeshBasicMaterial({ color: '#7fe0ff' }), [0, 0.765, 0.153], { cast: false });
  const LIGHT = mesh(CON, new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshStandardMaterial({ color: '#333', emissive: '#1fbf6a', emissiveIntensity: 0.2 }), [0.12, 0.96, 0.12], { cast: false });

  // ================================================================ S: the farm pen
  const SG = mk('S');
  const grass = (G, seed) => { const fl = mesh(G, new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g, w, h) => { const r = mulberry(seed); g.fillStyle = '#6cc04a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = r() > 0.5 ? 'rgba(40,120,30,0.5)' : 'rgba(170,230,110,0.45)'; g.fillRect(r() * w, r() * h, 2, 6); } }, { repeat: [10, 10] }), roughness: 0.95 }), [0, 0, 0]); fl.userData.ground = true; return fl; };
  grass(SG, 3);
  const fenceM = std('#c8935e', { roughness: 0.7 });
  for (let i = -4; i <= 4; i++) mesh(SG, new THREE.BoxGeometry(0.08, 1.0, 0.08), fenceM, [i * 0.7, 0.5, -1.2]);
  for (const y of [0.4, 0.8]) mesh(SG, new THREE.BoxGeometry(6, 0.1, 0.04), fenceM, [0, y, -1.18]);
  mesh(SG, new THREE.BoxGeometry(2.4, 1.8, 1.2), std('#c8423a', { roughness: 0.8 }), [-1.6, 0.9, -3.2]);
  mesh(SG, new THREE.ConeGeometry(1.75, 0.9, 4).rotateY(Math.PI / 4), std('#8a2e2a', { roughness: 0.8 }), [-1.6, 2.25, -3.2]);
  const SHEEP = makeSheep(); SHEEP.g.position.set(0.1, 0, -0.3); SHEEP.g.rotation.y = -0.5; SG.add(SHEEP.g);

  // ================================================================ C: inside (cells, DNA)
  const CG = mk('C');
  const flC = mesh(CG, new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), std('#1c3a5a', { roughness: 0.9 }), [0, -2, 0], { cast: false }); flC.userData.ground = true;
  const BUBS = []; { const r = mulberry(41); const bm = new THREE.MeshStandardMaterial({ color: '#9fe3ff', transparent: true, opacity: 0.18, roughness: 0.1, depthWrite: false }); for (let i = 0; i < 40; i++) BUBS.push([noOcclude(mesh(CG, new THREE.SphereGeometry(0.03 + 0.06 * r(), 12, 8), bm, [(r() - 0.5) * 10, -0.5 + r() * 4, -3 - r() * 4], { cast: false })), r()]); }
  const CELLC = v3(0, 1.4, 0);
  const cellM = new THREE.MeshPhysicalMaterial({ color: '#ffb3c8', transparent: true, opacity: 0.6, roughness: 0.2, transmission: 0, clearcoat: 0.6 });
  const nucM = std('#c8427a', { roughness: 0.4 });
  const CELLS = []; for (let i = 0; i < 8; i++) { const c = new THREE.Group(); CG.add(c); noOcclude(mesh(c, new THREE.SphereGeometry(1, 32, 24), cellM, [0, 0, 0], { cast: false })); noOcclude(mesh(c, new THREE.SphereGeometry(0.32, 16, 12), nucM, [0.1, 0.1, 0.2], { cast: false })); CELLS.push(c); }
  const BUBBLE = noOcclude(mesh(CG, new THREE.SphereGeometry(0.42, 32, 24), new THREE.MeshPhysicalMaterial({ color: '#ffe0ec', transparent: true, opacity: 0.28, roughness: 0.1, clearcoat: 1, depthWrite: false }), [CELLC.x, CELLC.y - 0.05, CELLC.z], { cast: false }));
  // the DNA strand and the MEMORIES folder
  const DNAC = v3(6, 1.4, 0);
  const DNA = new THREE.Group(); DNA.position.copy(DNAC); CG.add(DNA);
  { const a = std('#4fa3e0', { roughness: 0.3 }), b = std('#ff6b5b', { roughness: 0.3 }); const rc = ['#ffd23a', '#7bd389', '#b28dff', '#f2a23a'];
    for (let i = 0; i < 30; i++) { const y = -1.5 + i * 0.1, an = i * 0.55; const p1 = v3(Math.cos(an) * 0.28, y, Math.sin(an) * 0.28), p2 = v3(-p1.x, y, -p1.z); mesh(DNA, new THREE.SphereGeometry(0.045, 12, 8), a, [p1.x, p1.y, p1.z], { cast: false }); mesh(DNA, new THREE.SphereGeometry(0.045, 12, 8), b, [p2.x, p2.y, p2.z], { cast: false }); const rung = mesh(DNA, new THREE.CylinderGeometry(0.014, 0.014, 0.56, 6), std(rc[i % 4]), [0, y, 0], { cast: false }); rung.rotation.z = Math.PI / 2; rung.rotation.y = -an; } }
  const FOLD = new THREE.Group(); FOLD.position.set(DNAC.x + 0.62, DNAC.y - 0.35, DNAC.z + 0.25); FOLD.rotation.y = -0.35; CG.add(FOLD);
  const foldM = std('#ffd23a', { roughness: 0.6 });
  mesh(FOLD, new THREE.BoxGeometry(0.5, 0.02, 0.32), foldM, [0, 0.01, 0]);
  for (const [w, x, z, ry] of [[0.5, 0, -0.15, 0], [0.32, -0.24, 0, Math.PI / 2], [0.32, 0.24, 0, Math.PI / 2]]) mesh(FOLD, new THREE.BoxGeometry(w, 0.3, 0.02), foldM, [x, 0.15, z]).rotation.y = ry;
  mesh(FOLD, new THREE.BoxGeometry(0.5, 0.3, 0.02), foldM, [0, 0.15, 0.15]);
  mesh(FOLD, new THREE.PlaneGeometry(0.44, 0.11), new THREE.MeshBasicMaterial({ map: textTex(512, 128, '#ffffff', '#1d2433', [['MEMORIES', 0.55]], 80) }), [0, 0.15, 0.162], { cast: false });
  const FLAP = new THREE.Group(); FLAP.position.set(0, 0.3, -0.16); FOLD.add(FLAP);
  mesh(FLAP, new THREE.BoxGeometry(0.52, 0.02, 0.34), std('#f2a23a', { roughness: 0.6 }), [0, 0.01, 0.17]);
  const COBWEB = mesh(FOLD, new THREE.PlaneGeometry(0.34, 0.12), new THREE.MeshBasicMaterial({ map: textTex(512, 180, '#ffffff', '#ff3b4e', [['EMPTY', 0.55]], 120), side: THREE.DoubleSide }), [0, 0.3, 0.0], { cast: false });

  // ================================================================ G: the garden with two cats
  const GG = mk('G');
  grass(GG, 7);
  const fenceG = std('#f4ead8', { roughness: 0.7 });
  for (let i = -6; i <= 6; i++) { mesh(GG, new THREE.BoxGeometry(0.16, 1.3, 0.04), fenceG, [i * 0.2, 0.65, -0.8]); mesh(GG, new THREE.ConeGeometry(0.11, 0.12, 4).rotateY(Math.PI / 4), fenceG, [i * 0.2, 1.36, -0.8]); }
  for (const y of [0.35, 1.0]) mesh(GG, new THREE.BoxGeometry(2.7, 0.08, 0.03), fenceG, [0, y, -0.83]);
  const CAT1 = makeCat(true, 51), CAT2 = makeCat(false, 52);
  CAT1.g.position.set(-0.32, 0, -0.25); CAT2.g.position.set(0.32, 0, -0.25); CAT1.g.rotation.y = 0.25; CAT2.g.rotation.y = -0.25; GG.add(CAT1.g, CAT2.g);
  const SIGN1 = mesh(GG, new THREE.PlaneGeometry(0.5, 0.2), new THREE.MeshBasicMaterial({ map: textTex(400, 160, '#2b55c2', '#ffffff', [['ORIGINAL', 0.38, 62], ['CALICO', 0.75, 44]], 60) }), [-0.32, 1.1, -0.76], { cast: false });
  const SIGN2 = mesh(GG, new THREE.PlaneGeometry(0.5, 0.2), new THREE.MeshBasicMaterial({ map: textTex(400, 160, '#e8483b', '#ffffff', [['CLONE', 0.38, 62], ['NOT CALICO', 0.75, 44]], 60) }), [0.32, 1.1, -0.76], { cast: false });
  for (let i = 0; i < 9; i++) { const f = mesh(GG, new THREE.SphereGeometry(0.06, 10, 8), std(['#ff6b5b', '#ffd23a', '#b28dff'][i % 3]), [-1.2 + i * 0.3, 0.06, -0.6], { cast: false }); void f; }

  // ================================================================ spots
  const HP = v3(0.35, 0, -0.95), YP = 0.0;                     // by the console
  const HG = v3(HP.x - 0.62, 0, HP.z - 0.05), YG = 0.15;          // the see-through clone
  const HK = v3(DESK.x + 0.88, 0, DESK.z + 0.48), YK = -0.45;   // beside the desk
  const BD = v3(DESK.x + 0.38, 0, DESK.z + 0.06), YBD = 0.45;     // baby you on the desk
  const HH = v3(HCX + 0.4, 0, -2.2), YH = -0.15, BH = v3(HCX - 0.3, 0, -2.25), YBH = 0.2;   // at the height chart
  const BPOD = v3(POD.x, 0, POD.z + 0.05), YBP = -0.35;          // baby you in the pod
  const BFL = v3(HP.x - 0.48, 0, HP.z + 0.2), YBF = 0.35;       // baby you on the floor by the console (the end)
  placeH(0, { hip: HP, yaw: YP, arms: ARMS.swab }); const HEADP = headW(); const HANDP = handW(host);
  placeH(0, { hip: HK, yaw: YK, arms: ARMS.point }); const HEADK = headW();
  placeH(0, { hip: HH, yaw: YH, arms: ARMS.rest }); const HEADH = headW();
  placeB(0, { hip: BD, yaw: YBD, floor: DH, arms: ARMS.rest }); const BHEADD = headW(baby);
  placeB(0, { hip: BPOD, yaw: YBP, floor: 0.12, arms: ARMS.rest }); const BHEADP = headW(baby);
  host.root.visible = false; baby.root.visible = false; ghost.root.visible = false;
  // the console stands under your outstretched hand: the funnel top 0.14 below it, the box well clear of your body
  CON.position.set(HANDP.x + 0.02, 0, HANDP.z + 0.02); CON.scale.y = (HANDP.y - 0.14 - 0.05) / 1.05;
  const FUNTOP = v3(CON.position.x, (1.05 + 0.05) * CON.scale.y, CON.position.z);
  [FUN, SCR, BAR, LIGHT].forEach((m) => { m.scale.y = 1 / CON.scale.y; });
  FUN.scale.y = 1 / CON.scale.y;

  // ================================================================ camera keys [t, pos, look, fov, roll(deg)]
  const Hp = (x, y, z) => HEADP.clone().add(v3(x, y, z)), Hk = (x, y, z) => HEADK.clone().add(v3(x, y, z)), Hh = (x, y, z) => HEADH.clone().add(v3(x, y, z));
  const Lw = (x, y, z) => O.L.clone().add(v3(x, y, z)), Sw = (x, y, z) => O.S.clone().add(v3(x, y, z)), Cw = (x, y, z) => O.C.clone().add(v3(x, y, z)), Gw = (x, y, z) => O.G.clone().add(v3(x, y, z));
  const Bd = (x, y, z) => BHEADD.clone().add(v3(x, y, z)), Bp = (x, y, z) => BHEADP.clone().add(v3(x, y, z));
  const K0 = [0.0, Hp(0.55, -0.05, 2.3), Hp(0.15, 0.08, 0), 48, 0];
  const KM = [-0.6, Hp(0.7, 0.0, 2.6), Hp(0.15, 0.08, 0), 50, 0];
  const KEYS = [
    // ---- frame 1: the swab drops into the funnel; "Genius."
    KM, K0,
    [1.0, Hp(0.5, -0.15, 2.0), Hp(0.2, -0.12, 0), 46, 0],
    [2.5, Hp(0.3, -0.1, 1.6), Hp(0.05, -0.15, 0), 42, 0],
    [3.55, Hp(0.15, -0.02, 1.2), Hp(0, -0.02, 0), 38, 0],
    [3.75, Hp(0.1, 0.0, 0.9), Hp(0, 0.0, 0), 32, 0],
    [4.38, Hp(0.12, 0.0, 1.0), Hp(0, 0.0, 0), 34, 0],
    // ---- two of me
    [4.42, Hp(-0.1, -0.2, 2.9), Hp(-0.32, -0.3, 0), 48, 0],
    [5.30, Hp(-0.15, -0.18, 2.6), Hp(-0.32, -0.3, 0), 46, 0],
    // ---- the homework tower splits
    [5.34, Lw(DESK.x + 0.2, 1.3, DESK.z + 1.3), Lw(DESK.x - 0.4, 1.05, DESK.z - 0.1), 44, 0],
    [6.24, Lw(DESK.x + 0.0, 1.25, DESK.z + 1.05), Lw(DESK.x - 0.4, 1.05, DESK.z - 0.1), 40, 0],
    // ---- simple maths: you smug
    [6.28, Hp(0.25, -0.1, 1.5), Hp(0, -0.1, 0), 42, 0],
    [7.18, Hp(0.15, -0.05, 1.2), Hp(0, -0.05, 0), 38, 0],
    // ---- S: the sheep
    [7.22, Sw(1.4, 1.1, 1.9), Sw(0.2, 0.6, -0.3), 44, 0],
    [8.4, Sw(1.0, 0.95, 1.4), Sw(0.35, 0.65, -0.4), 40, 0],
    [9.48, Sw(0.85, 0.85, 1.1), Sw(0.38, 0.66, -0.45), 36, 0],
    // ---- P: the console + the pod; the door opens; baby you
    [9.52, Lw(CON.position.x + 0.45, 1.15, CON.position.z + 1.75), Lw(CON.position.x, 0.8 * CON.scale.y, CON.position.z), 44, 0],
    [10.73, Lw(CON.position.x + 0.33, 1.1, CON.position.z + 1.3), Lw(CON.position.x, 0.82 * CON.scale.y, CON.position.z), 39, 0],
    [10.77, Lw(POD.x - 0.6, 1.25, POD.z + 2.6), Lw(POD.x, 1.05, POD.z), 46, 0],
    [11.9, Lw(POD.x - 0.45, 1.0, POD.z + 2.1), Lw(POD.x, 0.72, POD.z), 44, 0],
    [13.2, Lw(POD.x - 0.3, 0.75, POD.z + 1.5), Lw(POD.x, 0.55, POD.z), 40, 0],
    [13.6, Bp(-0.25, 0.0, 1.05), Bp(0, -0.05, 0), 40, 0],
    // ---- THE reaction
    [13.64, Hp(0.3, -0.05, 1.3), Hp(0.05, -0.05, 0), 40, 0],
    [14.16, Hp(0.15, 0.0, 0.95), Hp(0.02, 0.0, 0), 34, 0],
    // ---- C1: a cell divides -> a baby in a bubble
    [14.2, Cw(0.0, 1.5, 4.2), Cw(0, 1.4, 0), 44, 0],
    [16.0, Cw(0.3, 1.5, 3.6), Cw(0, 1.4, 0), 44, 0],
    [17.4, Cw(0.15, 1.45, 2.5), Cw(0, 1.35, 0), 40, 0],
    [18.53, Cw(0.05, 1.42, 1.6), Cw(0, 1.32, 0), 38, 0],
    // ---- H: the height chart
    [18.57, Lw(HCX + 0.1, 1.15, -2.2 + 2.9), Lw(HCX + 0.05, 0.85, -2.3), 46, 0],
    [20.93, Lw(HCX + 0.05, 1.1, -2.2 + 2.5), Lw(HCX + 0.05, 0.85, -2.3), 44, 0],
    // ---- D1: the desk: baby you on the desk, the maths book, you pointing
    [20.97, Hk(-0.1, -0.15, 2.3), Hk(-0.3, -0.32, -0.1), 46, 0],
    [22.3, Hk(-0.2, -0.2, 1.9), Hk(-0.33, -0.36, -0.12), 44, 0],
    [23.48, Bd(-0.35, 0.0, 1.0), Bd(0, -0.08, 0), 40, 0],
    // ---- C2: the DNA and the MEMORIES folder
    [23.52, Cw(DNAC.x + 0.6, 1.45, 3.0), Cw(DNAC.x + 0.25, 1.3, 0), 44, 0],
    [24.3, Cw(DNAC.x + 0.85, 1.55, 1.9), Cw(DNAC.x + 0.6, 1.25, 0.25), 40, 0],
    [25.73, Cw(DNAC.x + 0.9, 1.55, 1.45), Cw(DNAC.x + 0.62, 1.25, 0.25), 36, 0],
    // ---- D2: baby you eats the homework; "...Genius."
    [25.77, Bd(-0.55, 0.05, 1.4), Bd(0.05, -0.12, 0), 44, 0],
    [27.0, Bd(-0.45, 0.03, 1.15), Bd(0.02, -0.1, 0), 42, 0],
    [28.4, Bd(-0.35, 0.02, 0.95), Bd(0.0, -0.08, 0), 40, 0],
    [28.9, Hk(-0.12, -0.12, 1.75), Hk(-0.26, -0.2, -0.1), 42, 0],
    [29.63, Hk(-0.1, -0.1, 1.9), Hk(-0.26, -0.2, -0.1), 44, 0],
    // ---- G: the two cats
    [29.67, Gw(0.1, 1.0, 2.6), Gw(0, 0.6, -0.4), 44, 0],
    [31.0, Gw(0.05, 0.85, 2.0), Gw(0, 0.55, -0.4), 42, 0],
    [32.6, Gw(0.15, 0.75, 1.55), Gw(0.05, 0.55, -0.4), 42, 0],
    [33.6, Gw(0.0, 0.9, 1.9), Gw(0, 0.72, -0.5), 44, 0],
    [34.91, Gw(0.3, 0.7, 1.4), Gw(0.25, 0.55, -0.4), 38, 0],
    // ---- M: the monitor
    [34.95, Lw(MON.x + 0.1, MON.y - 0.05, MON.z + 2.2), Lw(MON.x, MON.y, MON.z), 40, 0],
    [36.66, Lw(MON.x + 0.05, MON.y - 0.02, MON.z + 1.65), Lw(MON.x, MON.y, MON.z), 38, 0],
    // ---- T: the twins (you beside the desk, baby you on the desk)
    [36.7, Hk(-0.45, -0.15, 2.75), Hk(-0.36, -0.35, -0.1), 50, 0],
    [38.3, Hk(-0.5, -0.18, 2.45), Hk(-0.37, -0.35, -0.1), 50, 0],
    [39.6, Hk(-0.52, -0.18, 2.3), Hk(-0.37, -0.35, -0.1), 48, 0],
    // ---- E: back at the console with a fresh swab
    [39.64, Hp(0.05, -0.3, 2.7), Hp(-0.2, -0.42, 0), 50, 0],
    [40.85, Hp(0.4, -0.1, 2.45), Hp(0.1, -0.05, 0), 48, 0],
    [41.88, Hp(0.62, -0.03, 2.5), Hp(0.15, 0.06, 0), 49, 0],
  ];
  const LK = [[J.LP + 0.01 - DUR, Hp(0.66, -0.02, 2.55), Hp(0.15, 0.06, 0), 50, 0], KM, K0, KEYS[2]];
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
  const HITS = [0.95, 3.6, 4.47, 5.45, 6.32, 7.94, 8.97, 10.44, 13.45, 13.66, 15.06, 15.56, 15.9, 18.23, 19.57, 21.87, 24.16, 24.61, 27.09, 28.11, 28.94, 33.69, 35.83, 38.42, 39.95];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const SHAKE = [[0.95, 0.2, 0.004], [10.44, 0.2, 0.006], [13.66, 0.3, 0.008], [27.09, 0.2, 0.005], [35.83, 0.2, 0.005]];
  const shake = (t) => { const v = v3(); for (const [a, d, amp] of SHAKE) { const k = t > a && t < a + d * 4 ? Math.exp(-(t - a) / d) * amp : 0; v.add(v3(Math.sin(t * 91) * k, Math.sin(t * 77 + 1) * k * 0.8, Math.sin(t * 63 + 2) * k * 0.5)); } return v; };
  function camRaw(t) {
    if (t < J.LP) { const c = camKeys(segKeys(t), t); c.fov *= 1 - 0.07 * punch(t, HITS); c.pos.add(shake(t)); return c; }
    return camKeys(LK, t - DUR);
  }

  // ================================================================ per-set updates
  const indoor = (bg, tgt, kPos, kI = 2.4, ext = 4) => {
    scene.background = new THREE.Color(bg); scene.environmentIntensity = 0.6;
    hemi.color.set('#fff4e4'); hemi.groundColor.set('#6a5a48'); hemi.intensity = 0.8;
    placeDir(key, kPos, tgt, ext); key.intensity = kI; key.color.set('#fff0dc');
    placeDir(fill, tgt.clone().add(v3(-3, 2, 4)), tgt); fill.intensity = 0.6; fill.color.set('#b9d0ff'); glow.intensity = 0;
  };
  function nearest(C, cam) {
    let best = null, bd = 1e9;
    for (const c of C) { const q = c[1].clone().project(cam); const d = q.z > 1 ? 1e9 : Math.hypot(q.x, q.y * 0.8); if (d < bd) { bd = d; best = c; } }
    if (!best) best = C[0]; return { focus: [best], fd: cam.position.distanceTo(best[1]) };
  }
  const EXL = [[0, 'smug'], [0.5, 'excited'], [2.2, 'grin'], [3.45, 'proudChin'], [4.4, 'proud'], [5.3, 'smug'], [6.26, 'proudChin'],
    [9.5, 'excited'], [13.62, 'shock'], [14.1, 'ohno'], [18.55, 'deadpan'], [20.95, 'proud'], [22.3, 'smug'], [23.5, 'deadpan'],
    [25.75, 'annoyed'], [28.5, 'deadpan'], [28.9, 'proudChin'], [36.68, 'sheepish'], [38.3, 'smile'], [39.62, 'smug'], [39.9, 'proudChin'], [40.8, 'sly']];
  const LOOPEX = [[-9, 'sly'], [-0.3, 'smug']];
  const BEX = [[0, 'grin'], [18.55, 'smile'], [20.95, 'neutral'], [22.2, 'smug'], [25.75, 'excited'], [28.85, 'proudChin'], [36.68, 'grin'], [39.62, 'excited']];
  let BABYON = false, GHOSTON = false;
  function updLab(t, cam) {
    const loop = t >= J.LP, ht = loop ? t - DUR : t;
    indoor('#bfe3ff', Lw(0, 1, -1.5), Lw(1.2, 3.8, 3.5), 2.5, 4);
    // the pod: glow after the swab lands; the door slides up in slow-mo; steam
    const w = wt(t), w0 = wt(11.9);
    const open = ht >= 11.9 && ht < J.R + 30 ? smoother(clamp((w - w0) / 0.42, 0, 1)) : 0;
    const podOn = ht >= 0.95 || ht < -0.0 ? 1 : 0;
    podGlowM.opacity = 0.12 + 0.3 * podOn * (0.8 + 0.2 * Math.sin(t * 6));
    doorM.emissiveIntensity = 0.25 + 0.5 * podOn;
    DOOR.position.y = 1.05 + 1.9 * open; DOOR.visible = open < 0.99;
    glow.position.copy(Lw(POD.x, 1.0, POD.z + 0.6)); glow.intensity = podOn * (ht >= 9.5 && ht < J.R ? 1.0 + 1.2 * pop(t, 10.44, 0.3) * (ht < 11.0 ? 1 : 0) : 0.8);
    STEAM.forEach(([s, a, b, c]) => { const u = ht >= 11.9 && ht < J.R + 0.6 ? clamp((w - w0 - a * 0.2) / 0.6, 0, 1) : 0; s.visible = u > 0 && u < 1; s.position.set(POD.x + (a - 0.5) * 0.9 * u, 0.25 + b * 1.6 + u * 0.4, POD.z + 0.35 + c * 0.5 * u); s.scale.setScalar(Math.max(0.001, 0.35 + 0.5 * u)); s.material.opacity = 0.12 * (1 - u); });
    // the console: the progress bar fills to the Ding!, the light turns green
    const prog = ht >= 9.6 && ht < J.R + 30 ? smooth(ramp(ht, 9.6, 10.42)) : ht >= J.E ? 0 : 0;
    BAR.scale.x = Math.max(0.001, prog); BAR.position.x = -0.105 * (1 - prog);
    LIGHT.material.emissiveIntensity = ht >= 10.44 && ht < J.R ? 1.5 : 0.2;
    // the homework tower: whole, then split in two ("Half the work"), then the small pile (baby you eats the rest)
    const split = ht >= 5.4 && ht < J.S ? smooth(ramp(ht, 5.45, 5.9)) : 0;
    TOW[0].position.x = DESK.x - 0.42 - 0.12 * split; TOW[1].position.x = DESK.x - 0.42 + 0.22 * split;
    TOW[1].visible = split > 0.02; TOW[0].visible = !(ht >= J.P && ht >= 25.75 && ht < J.E);
    TOW[0].scale.y = split > 0.02 ? 0.55 : 1; TOW[1].scale.y = 0.5;
    TOWB.visible = ht >= 25.75 && ht < J.E;
    // the monitor: NO MATCH
    const nm = ht >= J.M && ht < J.T ? pop(t, 35.83, 0.25) : 0; NOMATCH.visible = nm > 0.01; NOMATCH.scale.setScalar(Math.max(0.001, nm)); NEQ.visible = ht >= 35.33 && ht < J.T;
    // ------------------------------------------------ you
    const ex = ht < 0 ? LOOPEX : EXL;
    let hip = HP, yaw = YP, arms = ARMS.swab, turn = 0, nod = 0.03, show = true;
    SWAB.visible = false; PAGE.visible = false; PENCIL.visible = false;
    let swabFall = -1;
    if (ht < J.S) {
      if (ht < 0 || ht < 0.55) { arms = ARMS.swab; }
      else if (ht < J.A) { arms = blendArms(ARMS.drop, ARMS.hips, smooth(ramp(ht, 1.4, 1.9))); swabFall = ht; }
      else arms = ht < 6.26 ? ARMS.hips : ARMS.chin;
      if (ht >= 3.5 && ht < J.A) arms = blendArms(ARMS.hips, ARMS.chin, smooth(ramp(ht, 3.4, 3.65)));
      if (ht >= J.A && ht < 6.26) turn = -0.3 * smooth(ramp(ht, 4.5, 4.9));
    } else if (ht >= J.R && ht < J.C1) {
      arms = blendArms(ARMS.hips, ARMS.face, smooth(ramp(ht, 13.62, 13.78)));
    } else if (ht >= J.H && ht < J.D1) {
      hip = HH; yaw = YH; arms = ARMS.rest;
    } else if ((ht >= J.D1 && ht < J.C2) || (ht >= J.D2 && ht < J.G) || (ht >= J.T && ht < J.E)) {
      hip = HK; yaw = YK;
      arms = ht < J.C2 ? blendArms(ARMS.hips, ARMS.point, smooth(ramp(ht, 21.5, 21.8))) : ht < J.G ? (ht < 28.8 ? ARMS.hips : blendArms(ARMS.hips, ARMS.chin, smooth(ramp(ht, 28.8, 29.0)))) : ARMS.hips;
      if (ht >= J.T) arms = ht < 38.3 ? ARMS.hips : blendArms(ARMS.hips, ARMS.shrug, smooth(ramp(ht, 38.3, 38.6)));
    } else if (ht >= J.E || ht < 0) {
      arms = ht < 40.6 ? blendArms(ARMS.hips, ARMS.swab, smooth(ramp(ht, 39.65, 40.0))) : ARMS.swab;
      if (ht >= 39.9 && ht < 40.6) arms = blendArms(ARMS.swab, ARMS.chin, smooth(ramp(ht, 39.9, 40.1)) * (1 - smooth(ramp(ht, 40.4, 40.6))));
    } else show = ht >= J.P && ht < J.R ? false : false;
    const look = turn ? null : cam.position.clone();
    if (show) placeH(t, { hip, yaw, expr: exprAt(ex, ht), look, nod, turn, arms, talk: talkAt(t) });
    // the swab: held, then it drops into the funnel
    if (show && hip === HP && (ht < 0.55 || ht >= J.E || swabFall >= 0)) {
      if (swabFall < 0) { SWAB.visible = true; SWAB.position.copy(handW(host)).add(v3(0, -0.05, 0.0)); SWAB.rotation.set(0, 0, 0); }
      else { const u = ramp(swabFall, 0.55, 0.95); if (u < 1) { SWAB.visible = true; const a = HANDP.clone().add(v3(0, -0.05, 0)), b = FUNTOP.clone().add(v3(0, 0.03, 0)); SWAB.position.copy(a.lerp(b, u * u)); SWAB.rotation.set(0, 0, 0.3 * u); } }
    }
    // ------------------------------------------------ the see-through clone (two of me)
    GHOSTON = ht >= J.A && ht < J.S && ht < 5.32;
    ghost.root.visible = GHOSTON;
    if (GHOSTON) { const a = smooth(ramp(ht, 4.47, 4.8)); ghostM.opacity = 0.32 * a; ghost.root.rotation.set(0, YG, 0); ghost.root.position.set(HG.x, host.root.position.y, HG.z); ghost.update(t, { expr: exprAt(EXL, 4.4), arms: ARMS.hips, look: cam.position.clone() }); }
    // ------------------------------------------------ baby you
    BABYON = false; let bhip = null, byaw = 0, bfloor = 0, barms = ARMS.rest, bturn = 0;
    if (ht >= 11.9 && ht < J.R) { bhip = BPOD; byaw = YBP; bfloor = 0.12; barms = ht < 13.4 ? ARMS.rest : blendArms(ARMS.rest, ARMS.wave, smooth(ramp(ht, 13.4, 13.6))); barms = ht >= 13.45 ? { L: ARMS.rest.L, R: { fk: [2.4, 0.5, 0.6 + 0.4 * Math.sin(t * 14), 0], grip: 0.1, spread: 1 } } : barms; }
    else if (ht >= J.H && ht < J.D1) { bhip = BH; byaw = YBH; barms = ARMS.rest; }
    else if (ht >= J.D1 && ht < J.C2) { bhip = BD; byaw = YBD; bfloor = DH; barms = ARMS.rest; bturn = -0.4 * smooth(ramp(ht, 21.8, 22.1)); }
    else if (ht >= J.D2 && ht < J.G) { bhip = BD; byaw = YBD - 0.9; bfloor = DH; barms = ht < 26.36 ? ARMS.rest : ht < 28.8 ? blendArms(ARMS.rest, ARMS.eat, smooth(ramp(ht, 26.36, 26.6))) : blendArms(ARMS.eat, ARMS.chin, smooth(ramp(ht, 28.8, 29.0))); }
    else if (ht >= J.T && ht < J.E) { bhip = v3(BD.x - 0.06, 0, BD.z - 0.08); byaw = YBD - 0.2; bfloor = DH; barms = ht < 38.3 ? ARMS.rest : blendArms(ARMS.rest, ARMS.shrug, smooth(ramp(ht, 38.3, 38.6))); }
    else if (ht >= J.E) { bhip = BFL; byaw = YBF; barms = ARMS.eat; }
    if (bhip) {
      BABYON = true;
      placeB(t, { hip: bhip, yaw: byaw, floor: bfloor, expr: exprAt(BEX, ht), look: cam.position.clone(), turn: bturn, arms: barms, nod: 0.05 });
      if (ht >= J.D2 && ht < 28.8 && ht >= 26.36) {
        PAGE.visible = true; PAGE.scale.setScalar(0.55); const hl = handW(baby, 'L'), hr = handW(baby, 'R'); PAGE.position.copy(hl.lerp(hr, 0.5)).add(v3(0, 0.02, 0.03));
        PAGE.rotation.set(-0.2, byaw, 0.1 * Math.sin(t * 9));
        const bites = (ht >= 27.09 ? 1 : 0) + (ht >= 28.11 ? 1 : 0); PAGEM.scale.set(1, Math.max(0.001, 1 - 0.32 * bites), 1); PAGEM.position.y = -0.105 * 0.32 * bites;
      }
      if (ht >= J.E) { PENCIL.visible = true; PENCIL.position.copy(handW(baby, 'R')).add(v3(0, 0.03, 0.01)); PENCIL.rotation.set(0, byaw, 0.2 * Math.sin(t * 7)); }
    }
    baby.root.visible = BABYON;
    // focus
    const C = [];
    if (show) C.push(['you', headW(), host.root]);
    if (BABYON) C.push(['baby you', headW(baby), baby.root]);
    if (ht >= 5.32 && ht < 6.26) C.push(['the homework', TOW[0].position.clone().lerp(TOW[1].position, 0.5).add(v3(0, 0.5, 0.2)), TOW[1]]);
    if (ht >= 9.5 && ht < 10.75) C.push(['the console', Lw(CON.position.x, 0.77 * CON.scale.y, CON.position.z + 0.15), null]);
    if (ht >= 11.15 && ht < 11.9) C.push(['the pod', Lw(POD.x, 1.0, POD.z + 0.45), null]);
    if (ht >= J.M && ht < J.T) C.push(['the monitor', Lw(MON.x, MON.y, MON.z + 0.02), null]);
    if (ht >= J.H && ht < J.D1) C.push(['the chart', Lw(HCX, 0.9, -2.58), null]);
    if (!C.length) C.push(['the pod', Lw(POD.x, 1.0, POD.z + 0.45), null]);
    return nearest(C, cam);
  }
  function updFarm(t, cam) {
    indoor('#9fd4ff', Sw(0, 0.6, -0.3), Sw(2, 5, 4), 2.6, 4); hemi.intensity = 1.0;
    const hop = pop(t, 8.97, 0.3) - (t > 8.97 + 0.3 ? 1 : 0); SHEEP.g.position.y = t > 8.97 && t < 9.4 ? 0.12 * Math.sin(clamp((t - 8.97) / 0.35, 0, 1) * Math.PI) : 0; void hop;
    SHEEP.head.rotation.z = 0.08 * Math.sin(t * 5); SHEEP.head.rotation.y = 0.15 * Math.sin(t * 1.3);
    return nearest([['the sheep', Sw(0.38, 0.66, -0.45), SHEEP.g]], cam);
  }
  function updInside(t, cam) {
    scene.background = new THREE.Color('#123a5c'); scene.environmentIntensity = 0.5;
    hemi.color.set('#cfefff'); hemi.groundColor.set('#1a3050'); hemi.intensity = 1.0;
    placeDir(key, Cw(2, 4, 4), Cw(0, 1.4, 0), 6); key.intensity = 1.8; key.color.set('#fff0f4');
    placeDir(fill, Cw(-3, 2, 3), Cw(0, 1.4, 0)); fill.intensity = 0.8; fill.color.set('#9fe3ff'); glow.intensity = 0;
    BUBS.forEach(([b, r]) => { b.position.y = -0.5 + ((r * 4 + t * 0.25 * (0.5 + r)) % 4); });
    const cellsOn = t < J.H;
    // one cell -> 2 -> 4 -> 8 (on "start", "as", "embryos"), the cluster shrinks into the baby at "nine months"
    const lv = t < 15.06 ? 0 : t < 15.56 ? 1 : t < 15.9 ? 2 : 3;
    const tl = [14.18, 15.06, 15.56, 15.9][lv], k = smooth(clamp((t - tl) / 0.3, 0, 1));
    const n = 2 ** lv, prev = lv ? 2 ** (lv - 1) : 1;
    const R0 = 0.55;
    const pos = (N2, i) => { if (N2 === 1) return v3(); if (N2 === 2) return v3((i ? 1 : -1) * 0.3, 0, 0); if (N2 === 4) return v3(((i & 1) ? 1 : -1) * 0.25, ((i & 2) ? 1 : -1) * 0.25, 0); return v3(((i & 1) ? 1 : -1) * 0.22, ((i & 2) ? 1 : -1) * 0.22, ((i & 4) ? 1 : -1) * 0.22); };
    const shrink = smooth(ramp(t, 16.95, 17.6));
    CELLS.forEach((c, i) => {
      c.visible = cellsOn && i < n && shrink < 0.99 && t >= J.C1 && t < J.C2;
      if (!c.visible) return;
      const from = pos(prev, Math.floor(i / 2) % prev), to = pos(n, i);
      const p = lv ? from.lerp(to, k) : to;
      const r = (R0 / Math.cbrt(lv ? (prev + (n - prev) * k) : 1)) * (1 + 0.04 * Math.sin(t * 3 + i)) * (1 - shrink);
      c.position.copy(CELLC).add(p.multiplyScalar(1 - shrink)); c.scale.setScalar(Math.max(0.001, r));
      c.rotation.y = t * 0.6 + i;
    });
    const bb = cellsOn ? pop(t, 17.25, 0.4) : 0;
    BUBBLE.visible = cellsOn && bb > 0.01; BUBBLE.scale.setScalar(Math.max(0.001, bb));
    BABYON = cellsOn && bb > 0.01;
    if (BABYON) {
      const hp = CELLC.clone().add(v3(0, -0.33 * bb + 0.02 * Math.sin(t * 2), 0)).add(O.C);
      baby.root.scale.setScalar(Math.max(0.001, bb * 0.95));
      placeB(t, { hip: hp, yaw: 0.2 * Math.sin(t), free: true, expr: exprAt(BEX, 13.5), look: cam.position.clone(), arms: { L: { fk: [0.6, 0.4, 1.8, 0], grip: 0.8 }, R: { fk: [0.6, 0.4, 1.8, 0], grip: 0.8 } }, nod: 0.25 });
      baby.root.position.y = hp.y; baby.root.updateMatrixWorld(true);
    } else baby.root.scale.setScalar(1);
    baby.root.visible = BABYON;
    // the DNA + the MEMORIES folder
    DNA.visible = FOLD.visible = !cellsOn;
    DNA.rotation.y = t * 0.8;
    const fo = smooth(ramp(t, 24.16, 24.45)); FLAP.rotation.x = -1.9 * fo; const em = pop(t, 24.3, 0.3); COBWEB.visible = em > 0.01; COBWEB.scale.setScalar(Math.max(0.001, em)); COBWEB.position.y = 0.2 + 0.22 * em;
    if (cellsOn) return nearest(BABYON ? [['baby you', headW(baby), baby.root], ['the cells', Cw(0, 1.4, 0), null]] : [['the cells', Cw(0, 1.4, 0), null]], cam);
    return nearest([['the DNA', Cw(DNAC.x, 1.4, 0), null], ['the box', Cw(DNAC.x + 0.62, 1.2, 0.3), FOLD]], cam);
  }
  function updGarden(t, cam) {
    indoor('#9fd4ff', Gw(0, 0.5, -0.3), Gw(2, 5, 4), 2.6, 4); hemi.intensity = 1.0;
    CAT1.head.rotation.y = 0.2 * Math.sin(t * 0.9); CAT1.tail.rotation.z = 0.3 * Math.sin(t * 2.2);
    const turn2 = smooth(ramp(t, 32.12, 32.5)); CAT2.head.rotation.y = -0.5 * turn2 + 0.1 * Math.sin(t * 0.8); CAT2.head.rotation.z = 0.18 * smooth(ramp(t, 34.29, 34.5)); CAT2.tail.rotation.z = 0.4 * Math.sin(t * 1.6);
    const smug = smooth(ramp(t, 34.29, 34.5)); CAT2.eyes.forEach((e) => { e.userData.lid.rotation.x = lerp(-0.4, 0.55, smug); });
    CAT1.eyes.forEach((e) => { e.userData.lid.rotation.x = -0.4; });
    const sg = pop(t, 33.69, 0.25); SIGN1.scale.setScalar(Math.max(0.001, sg)); SIGN2.scale.setScalar(Math.max(0.001, pop(t, 33.85, 0.25)));
    return nearest([['the original cat', Gw(-0.32, 0.47, -0.2), CAT1.g], ['the clone cat', Gw(0.32, 0.47, -0.2), CAT2.g]], cam);
  }

  function update(t, camera) {
    const ht = t >= J.LP ? t - DUR : t;
    const set = setOf(ht);
    for (const k in SETS) SETS[k].visible = k === set;
    host.root.visible = false; baby.root.visible = false; ghost.root.visible = false; SWAB.visible = PAGE.visible = PENCIL.visible = false; baby.root.scale.setScalar(1);
    BABYON = false;
    camera.updateMatrixWorld(true);
    const r = set === 'L' ? updLab(t, camera) : set === 'S' ? updFarm(t, camera) : set === 'C' ? updInside(t, camera) : updGarden(t, camera);
    const actors = [];
    if (host.root.visible) actors.push(['you', host.root, { air: false }]);
    if (baby.root.visible) actors.push(['baby you', baby.root, { air: set === 'C' }]);
    return { subjects: [], focus: r.focus, focusDist: r.fd, actors };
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
    [7.94, 9.35, '1996: A CLONED SHEEP', 'ok', { check: true, px: 56, sub: 'FROM AN ADULT CELL' }],
    [15.9, 18.4, 'A CLONE STARTS AS AN EMBRYO', 'fact', { px: 52 }],
    [24.61, 25.6, 'DNA ≠ MEMORIES', 'bad', { px: 62 }],
    [33.69, 34.85, '2001: THE FIRST CLONED CAT', 'fact', { px: 54, sub: 'A DIFFERENT COAT PATTERN FROM ITS DONOR' }],
    [36.0, 36.6, 'LIKE IDENTICAL TWINS', 'fact', { px: 56, sub: 'SIMILAR, NOT IDENTICAL' }],
  ];
  const chip = (g, W, H, t, t0, t1, text, col, y = 0.395) => { if (t < t0 || t > t1 + 0.2) return; const s = pop(t, t0, 0.22) * (1 - smooth(ramp(t, t1, t1 + 0.2))); g.save(); g.translate(W / 2, H * y); g.scale(s, s); g.rotate(-0.03); g.font = FONT(64); const tw = g.measureText(text).width; g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 20; rr(g, -tw / 2 - 34, -50, tw + 68, 100, 22); g.fillStyle = col; g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 3); g.restore(); };
  function overlay(g, t, W, H) {
    const Y = H * 0.265;
    if (t < 3.5) {
      const a = 1 - smooth(ramp(t, 3.2, 3.5)); g.save(); g.globalAlpha = a; g.font = FONT(30); const s = 'CARTOON LAB. REAL CLONE FACTS.'; const tw2 = g.measureText(s).width;
      rr(g, 36, 676, tw2 + 44, 56, 28); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fill(); g.fillStyle = '#ffd23a'; g.textBaseline = 'middle'; g.fillText(s, 58, 705); g.restore();
    }
    // 2 x ME = ½ WORK
    chip(g, W, H, t, 6.32, 7.05, '2 × ME = ½ WORK', '#2b55c2', 0.56);
    // the +9 MONTHS stamp
    if (t > 10.44 && t < 11.3) { const s = pop(t, 10.44, 0.18) * (1 - smooth(ramp(t, 11.1, 11.3))); g.save(); g.translate(W / 2, H * 0.4); g.rotate(-0.12); g.scale(s * (1 + 0.6 * (1 - smooth(ramp(t, 10.44, 10.56)))), s * (1 + 0.6 * (1 - smooth(ramp(t, 10.44, 10.56))))); g.font = FONT(110); const tw = g.measureText('+9 MONTHS').width; g.lineWidth = 14; g.strokeStyle = '#ff3b4e'; rr(g, -tw / 2 - 40, -80, tw + 80, 160, 24); g.stroke(); g.fillStyle = '#ff3b4e'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('+9 MONTHS', 0, 6); g.restore(); }
    // the age bars: you and baby you grow together; the gap never closes
    if (t > 18.63 && t < 20.95) {
      const s = pop(t, 18.63, 0.25) * (1 - smooth(ramp(t, 20.75, 20.95))), k = smooth(ramp(t, 19.4, 20.4));
      g.save(); g.translate(W / 2, H * 0.5); g.scale(s, s); g.fillStyle = 'rgba(0,0,0,0.6)'; rr(g, -420, -120, 840, 300, 30); g.fill();
      const bar = (y, lbl, v, col) => { g.fillStyle = '#fff'; g.font = FONT(42); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(lbl, -390, y); g.fillStyle = 'rgba(255,255,255,0.18)'; rr(g, -110, y - 26, 490, 52, 26); g.fill(); g.fillStyle = col; rr(g, -110, y - 26, Math.max(52, 490 * v), 52, 26); g.fill(); };
      bar(-40, 'ME', 0.55 + 0.35 * k, '#ffd23a'); bar(60, 'BABY ME', 0.05 + 0.35 * k, '#7fe0ff');
      g.fillStyle = '#ff6b5b'; g.font = FONT(34); g.textAlign = 'center'; g.fillText('AGE GAP: FOREVER', 0, 140); g.restore();
    }
    chip(g, W, H, t, 38.42, 39.5, 'TWIN (DELAYED)', '#e8483b', 0.16);
    for (const [t0, t1, text, sty, o] of TAGS) {
      if (t < t0 || t > t1 + 0.2) continue;
      pillTag(g, W, W / 2, o && o.y ? H * o.y : Y, text, sty, pop(t, t0) * (1 - smooth(ramp(t, t1, t1 + 0.2))), o || {});
    }
  }

  scene.updateMatrixWorld(true);
  return {
    scene, camRaw, update, overlay,
    exposure: () => 1.0,
    bloom: () => [1.3, 0.3, 0.5],
    post: (t) => { const ht = t >= J.LP ? t - DUR : t; const s = setOf(ht); return { thermal: 0, warp: 0, glare: 0, sat: 1.08, aperture: s === 'C' ? 0.0010 : 0.0014 }; },
    vignette: 0.2,
    title: null,   // no title text on frame 1 (the user's rule from episode 14: it distracts viewers; the YouTube title does that job)
    cta: { lines: ['WHAT WOULD YOUR', 'CLONE DO FOR YOU? 👇'], t0: 40.1, t1: DUR - 0.3 },
    hilite: new Set(['CLONING', 'MYSELF', 'HOMEWORK', 'GENIUS', 'TWO', 'HALF', 'SIMPLE', 'MATHS', 'SHEEP', '1996', 'EASY', 'DING', 'CLONE', 'BABY', 'EMBRYOS', 'NINE', 'MONTHS', 'ALWAYS', 'YOUNGER', 'TEACH', 'NOPE', 'MEMORIES', 'DNA', 'EATS', 'TWIST', 'LOOK', 'EXACTLY', 'CAT', 'COAT', 'FINGERPRINTS', 'DIFFERENT', 'COPY', 'TWIN', 'LATE', 'STILL', 'ROUND']),
  };
}
