// "What If I Stopped Sleeping to Get More Done?" Episode 13, the sixth Big-Brain What If? story.
// The host (the creator's own 3D character, look unchanged) is the confident half-right "big brain" who unplugs his bed.
// Places, joined only by whip smears, one dark dip (the microsleep) and one white flash (no hard cuts):
//   D  your room: a standing desk (laptop, mugs piling up, the "24-HOUR DAY" list), the bed + its lamp, a window
//      (moon, then sun), a ruler on a stand by the window, a doorway, and the flowery wallpaper wall
//   B  the inside of your head: a cartoon brain office (a switchboard worker, a "TODAY" filing cabinet, a SAVE button,
//      later a little cleaning crew)
//   F  a 1960s school science fair: a tri-fold board "264 HOURS AWAKE", a first-place ribbon and a trophy (no person)
// Everything is a pure function of t.
//
// time map (events.json: your approved voice, 43.16 s, loops)
//   0.00 D  frame 1: you at your desk at night, holding the bed-lamp plug; the bed slides away; "Genius."; 16 -> 24 h;
//           typing; night one: the moon, mug 1, the list; "unstoppable" ............................... whip 11.68
//  11.68 D  morning by the window: the ruler drops (slow-mo); you grab air; the reaction meter ......... whip 16.59
//  16.59 B  the brain office: the switchboard worker nods off; ZZZ .................................... dark 19.00
//  19.00 D  back at the desk: the list says ZZZZZ; a second blink (eyes open) ........................ whip 21.24
//  21.24 D  day two: you in the doorway with a mug, blank ............................................. whip 24.07
//  24.07 B  the TODAY cabinet overflows; the SAVE button greys out; papers blow away ..................... whip 28.13
//  28.13 D  day three: the wallpaper ripples, a flower waves; THE reaction; "...Genius." (you wave back) .. white 32.99
//  32.99 F  the science-fair board: 264 HOURS; the ribbon; the trophy .................................... whip 38.17
//  38.17 B  the cleaning crew sweeps while the lights dim .................................................. whip 41.06
//  41.06 D  back at the desk at night, plug in hand: "Still genius. So tonight..."; whip 42.95 = frame 1
import * as THREE from 'three';
import { v3, lerp, smooth, smoother, ramp, mulberry, std, mesh, noOcclude, clamp, canvasTex } from './core.js';
import { makeHuman, exprAt, PRESETS } from './human.js';

// ---------------------------------------------------------------- timeline
const J = { R: 11.68, B1: 16.59, M: 19.0, DR: 21.24, B2: 24.07, W: 28.13, F: 32.99, B3: 38.17, E: 41.06, LP: 42.95 };
const SJ = [
  { t: 7.45, kind: 'whip', dir: 0 },               // you -> the window (night one)
  { t: 9.0, kind: 'whip', dir: 0 },                // the moon -> the list
  { t: 10.05, kind: 'whip', dir: 0 },              // the list -> you, fist up
  { t: J.R, kind: 'whip', dir: 0 },                 // "unstoppable" -> the ruler by the window, morning
  { t: 14.25, kind: 'whip', dir: Math.PI / 2 },     // the ruler on the floor -> you grabbing air
  { t: J.B1, kind: 'whip', dir: Math.PI / 2 },      // the reaction meter -> inside your head
  { t: J.M, kind: 'dark', pre: 0.18, post: 0.32 },  // the microsleep: the screen blinks black -> back at the desk
  { t: J.DR, kind: 'whip', dir: 0 },                // the desk -> the doorway (day two)
  { t: J.B2, kind: 'whip', dir: Math.PI / 2 },      // the doorway -> the TODAY cabinet
  { t: 26.2, kind: 'whip', dir: 0 },               // the cabinet -> the SAVE button
  { t: 27.45, kind: 'whip', dir: 0 },              // the SAVE button -> the papers flying
  { t: J.W, kind: 'whip', dir: 0 },                 // papers blow away -> the wallpaper (day three)
  { t: J.F, kind: 'white', pre: 0.2, post: 0.3 },   // "...Genius." -> the science fair
  { t: 37.45, kind: 'whip', dir: 0 },              // the board -> the trophy
  { t: J.B3, kind: 'whip', dir: Math.PI / 2 },      // the trophy -> the cleaning crew
  { t: J.E, kind: 'whip', dir: 0 },                 // the crew -> you at the desk at night
  { t: J.LP, kind: 'whip', dir: 0 },                // "So tonight..." -> frame 1 (the loop)
];
export const JOINS = [];
export const BEATS = [
  [0.0, 'frame 1: you at the desk, plug held up, title'], [0.4, 'the lamp goes out'], [0.7, 'the bed slides away'], [1.9, 'push in'], [3.0, 'snap zoom: Genius.'],
  [4.07, 'pull back + the hours dial'], [5.0, 'the dial climbs 16 -> 24'], [6.07, 'typing at blur speed'], [6.9, 'the list ticks'],
  [7.51, 'night one: the moon crosses the window'], [8.96, 'mug 1 lands'], [9.49, 'push to the list'], [10.56, 'unstoppable: fist'],
  [11.68, 'whip: morning, the ruler stand'], [12.6, 'the ruler drops (slow-mo)'], [13.91, 'it clatters on the floor'], [14.2, 'you grab air'], [14.89, 'the reaction meter swings red + tag'], [15.99, 'snap: limit'],
  [16.59, 'whip: inside your head'], [17.36, 'the worker nods off'], [17.9, 'ZZZ'],
  [19.0, 'dark blink: back at the desk, eyes shut'], [19.3, 'the list says ZZZZZ + tag'], [20.52, 'a second blink'],
  [21.24, 'whip: day two, the doorway'], [22.42, 'blank face, mug in hand'], [23.3, 'push in'],
  [24.07, 'whip: the TODAY cabinet overflows'], [25.15, 'tag: memories'], [26.47, 'the SAVE button greys out'], [27.43, 'papers blow away'],
  [28.13, 'whip: day three, the wallpaper'], [29.16, 'it ripples'], [30.14, 'a flower waves + THE reaction'], [30.9, 'tag'], [31.87, 'Genius: you wave back'], [32.4, 'the mug tower'],
  [32.99, 'white flash: the science fair'], [34.02, 'push to 264 HOURS + tag'], [35.3, 'eleven days'], [36.6, 'the ribbon spins'], [37.51, 'the trophy pops'],
  [38.17, 'whip: the cleaning crew'], [39.34, 'sweeping + tag'], [40.44, 'lights dim: maintenance'],
  [41.06, 'whip: you at the desk at night'], [41.51, 'smug + comment prompt'], [42.3, 'push in'], [42.95, 'whip to frame 1'],
];
const O = { D: v3(0, 0, 0), B: v3(3000, 0, 0), F: v3(-3000, 0, 0) };
const setOf = (t) => (t < J.B1 ? 'D' : t < J.M ? 'B' : t < J.B2 ? 'D' : t < J.W ? 'B' : t < J.F ? 'D' : t < J.B3 ? 'F' : t < J.E ? 'B' : 'D');
const D2R = Math.PI / 180;
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
// slow-mo on the ruler drop (12.55 .. 13.85 s at 0.3x)
const RATES = [[-99, 1], [12.55, 0.3], [13.85, 1]];
function wt(t) {
  let w = 0;
  for (let i = 0; i < RATES.length; i++) {
    const a = Math.max(0, RATES[i][0]), b = i + 1 < RATES.length ? RATES[i + 1][0] : 1e9;
    if (t <= a) break;
    w += (Math.min(t, b) - a) * RATES[i][1];
  }
  return t < 0 ? t : w;
}
const RULER_REL = 12.62;   // the ruler is let go (real time)

// ---------------------------------------------------------------- textures
const plankTex = (seed, base = '#a0724a') => { const r = mulberry(seed); return canvasTex(512, 512, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(0,0,0,${0.08 + 0.1 * r()})`; g.fillRect(0, i * h / 8, w, 4); } for (let i = 0; i < 300; i++) { g.strokeStyle = `rgba(${r() > 0.5 ? '60,35,20' : '220,170,120'},${0.15 * r()})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const y = r() * h; g.moveTo(0, y); g.lineTo(w, y + (r() - 0.5) * 10); g.stroke(); } }, { repeat: [3, 3] }); };
const flower = (g, x, y, s, petal, mid) => { g.fillStyle = petal; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.beginPath(); g.ellipse(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.42, s * 0.26, a, 0, 7); g.fill(); } g.fillStyle = mid; g.beginPath(); g.arc(x, y, s * 0.28, 0, 7); g.fill(); };
const wallTex = () => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#7fc8bf'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 10; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x + 32, 0); g.lineTo(x + 32, h); g.stroke(); }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) flower(g, i * 128 + (j % 2 ? 64 : 0) + 32, j * 128 + 64, 34, '#f6e8c8', '#f2a23a');
}, { repeat: [4, 2] });
const listTex = (zzz) => canvasTex(512, 720, (g, w, h) => {
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8483b'; g.fillRect(0, 0, w, 130);
  g.fillStyle = '#fff'; g.font = '900 70px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('24-HOUR DAY', w / 2, 68);
  g.textAlign = 'left'; g.fillStyle = '#1d2433';
  const rows = zzz ? ['ZZZZZ', 'ZZZZZZZ', 'ZZZZ', 'ZZZZZZ', 'ZZZZZ'] : ['WORK', 'GYM', 'LEARN PIANO', 'WRITE BOOK', 'GENIUS STUFF'];
  rows.forEach((s, i) => { const y = 200 + i * 105; g.lineWidth = 7; g.strokeStyle = '#1d2433'; g.strokeRect(40, y - 30, 60, 60); g.font = `900 ${zzz ? 64 : 50}px Inter`; g.fillText(s, 130, y + 4); if (!zzz && i < 3) { g.strokeStyle = '#1fbf6a'; g.lineWidth = 12; g.beginPath(); g.moveTo(48, y); g.lineTo(68, y + 22); g.lineTo(104, y - 34); g.stroke(); } });
});
const rulerTex = () => canvasTex(128, 1024, (g, w, h) => { g.fillStyle = '#f7d24a'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d2433'; for (let i = 0; i <= 100; i++) { const y = h - i * (h / 100); g.fillRect(0, y - 1, i % 10 === 0 ? 60 : i % 5 === 0 ? 40 : 24, 3); if (i % 10 === 0 && i > 0 && i < 100) { g.font = '900 34px Inter'; g.fillText(String(i), 66, y + 12); } } });
const brainTex = () => { const r = mulberry(12); return canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#f09ab0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 220; i++) { g.strokeStyle = `rgba(${r() > 0.5 ? '200,90,120' : '255,200,215'},${0.35 + 0.3 * r()})`; g.lineWidth = 8 + r() * 10; g.lineCap = 'round'; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 120; y += (r() - 0.5) * 120; g.quadraticCurveTo(x + (r() - 0.5) * 80, y + (r() - 0.5) * 80, x, y); } g.stroke(); } }, { repeat: [3, 2] }); };
const textTex = (w, h, bg, fg, lines, px) => canvasTex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach(([s, y, p]) => { g.font = `900 ${p || px}px Inter`; g.fillText(s, w / 2, y * h); }); });
const panelTex = () => canvasTex(1024, 768, (g, w, h) => {
  g.fillStyle = '#fdf6e3'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2b55c2'; g.lineWidth = 20; g.strokeRect(10, 10, w - 20, h - 20);
  g.fillStyle = '#2b55c2'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 64px Inter'; g.fillText('HOW LONG CAN A', w / 2, 110); g.fillText('PERSON STAY AWAKE?', w / 2, 190);
  g.fillStyle = '#e8483b'; g.font = '900 210px Inter'; g.fillText('264', w / 2, 390); g.fillStyle = '#1d2433'; g.font = '900 80px Inter'; g.fillText('HOURS AWAKE', w / 2, 540); g.font = '900 56px Inter'; g.fillText('≈ 11 DAYS', w / 2, 640);
});
const sideTex = (left) => canvasTex(512, 768, (g, w, h) => {
  g.fillStyle = '#fdf6e3'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2b55c2'; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#1d2433'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (left) { g.font = '900 54px Inter'; g.fillText('DAY BY DAY', w / 2, 80); for (let d = 0; d < 11; d++) { const x = 70 + (d % 4) * 110, y = 190 + Math.floor(d / 4) * 150; g.lineWidth = 10; g.strokeStyle = '#1d2433'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x + k * 16 - 24, y - 40); g.lineTo(x + k * 16 - 24, y + 40); g.stroke(); } g.strokeStyle = '#e8483b'; g.beginPath(); g.moveTo(x - 40, y + 30); g.lineTo(x + 40, y - 30); g.stroke(); } }
  else { g.font = '900 60px Inter'; g.fillText('SCIENCE', w / 2, 120); g.fillText('FAIR', w / 2, 200); g.fillStyle = '#e8483b'; g.font = '900 120px Inter'; g.fillText('1964', w / 2, 360); g.fillStyle = '#1d2433'; g.font = '700 40px Inter'; g.fillText('a school project', w / 2, 500); g.fillText('(don\'t try this)', w / 2, 570); }
});
const cinderTex = () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#e9e1cf'; g.fillRect(0, 0, w, h); g.strokeStyle = '#cfc6b2'; g.lineWidth = 6; for (let j = 0; j < 8; j++) { g.beginPath(); g.moveTo(0, j * 64); g.lineTo(w, j * 64); g.stroke(); for (let i = 0; i < 4; i++) { const x = i * 128 + (j % 2 ? 64 : 0); g.beginPath(); g.moveTo(x, j * 64); g.lineTo(x, j * 64 + 64); g.stroke(); } } }, { repeat: [5, 3] });
const laptopTex = () => canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#9aa3b0'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8c0cc'; g.beginPath(); g.arc(w / 2, h / 2, 14, 0, 7); g.fill(); });

// ---------------------------------------------------------------- props
function makeMug(color, s = 1) {
  const g = new THREE.Group(); const m = std(color, { roughness: 0.35 });
  mesh(g, new THREE.CylinderGeometry(0.045 * s, 0.04 * s, 0.1 * s, 24), m, [0, 0.05 * s, 0]);
  mesh(g, new THREE.CylinderGeometry(0.038 * s, 0.038 * s, 0.004 * s, 24), std('#3a1f10', { roughness: 0.2 }), [0, 0.096 * s, 0], { cast: false });
  mesh(g, new THREE.TorusGeometry(0.026 * s, 0.008 * s, 8, 16), m, [0.05 * s, 0.05 * s, 0]);
  return g;
}
// a little brain-office worker: round, friendly, no likeness of anyone
function makeWorker(color, hat = '#ffd23a') {
  const g = new THREE.Group(); const body = std(color, { roughness: 0.6 });
  mesh(g, new THREE.CapsuleGeometry(0.17, 0.32, 8, 16), body, [0, 0.38, 0]);
  for (const s of [-1, 1]) mesh(g, new THREE.CapsuleGeometry(0.05, 0.12, 6, 10), body, [s * 0.07, 0.08, 0]);
  const head = new THREE.Group(); head.position.set(0, 0.72, 0); g.add(head);
  mesh(head, new THREE.SphereGeometry(0.16, 24, 16), std('#ffd9c0', { roughness: 0.6 }), [0, 0, 0]);
  mesh(head, new THREE.SphereGeometry(0.165, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2.6), std(hat, { roughness: 0.5 }), [0, 0.07, 0]);
  mesh(head, new THREE.CylinderGeometry(0.18, 0.18, 0.012, 24), std(hat, { roughness: 0.5 }), [0, 0.1, 0.03]);
  const eyes = []; for (const s of [-1, 1]) eyes.push(mesh(head, new THREE.SphereGeometry(0.025, 12, 8), std('#14110f', { roughness: 0.3 }), [s * 0.06, -0.01, 0.145]));
  const arms = []; for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * 0.19, 0.5, 0); g.add(p); mesh(p, new THREE.CapsuleGeometry(0.04, 0.2, 6, 10), body, [0, -0.13, 0]); arms.push(p); }
  return { g, head, eyes, arms };
}

// =====================================================================================================================
export function buildWorld(renderer, EVENTS, LINES) {
  const DUR = EVENTS.scene_end;
  JOINS.length = 0; JOINS.push(...SJ);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#14203a');
  const SETS = {};
  const mk = (k) => { const g = new THREE.Group(); g.position.copy(O[k]); scene.add(g); SETS[k] = g; return g; };
  const hemi = new THREE.HemisphereLight('#fff4e4', '#6a5a48', 0.8); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff0dc', 2.6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.015; key.shadow.radius = 2;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#b9d0ff', 0.7); scene.add(fill, fill.target);
  const lamp = new THREE.PointLight('#ffcf8a', 0, 5, 1.5); scene.add(lamp);
  const placeDir = (L, pos, tgt, ext = 4) => { L.position.copy(pos); L.target.position.copy(tgt); L.target.updateMatrixWorld(); if (L.castShadow) { Object.assign(L.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 0.5, far: 60 }); L.shadow.camera.updateProjectionMatrix(); } };
  { const pm = new THREE.PMREMGenerator(renderer); const es = new THREE.Scene(); es.background = new THREE.Color('#bfc8d6'); const l = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' })); l.position.set(5, 8, 5); es.add(l); scene.environment = pm.fromScene(es, 0.04).texture; pm.dispose(); }
  scene.environmentIntensity = 0.6;

  // ================================================================ D: your room
  const DG = mk('D');
  const floorD = mesh(DG, new THREE.PlaneGeometry(12, 12).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: plankTex(4), roughness: 0.6 }), [0, 0, 0]); floorD.userData.ground = true;
  const wallM = new THREE.MeshStandardMaterial({ map: wallTex(), roughness: 0.85 });
  // the back wall: left part (ripples on day three), the part right of the door, and the lintel
  const WALL = mesh(DG, new THREE.PlaneGeometry(6.0, 3.2, 120, 64), wallM, [-1.0, 1.6, -2.6]);
  const WALL0 = WALL.geometry.attributes.position.array.slice();
  { const t2 = wallTex(); t2.repeat.set(0.8 * 2 / 3, 2); mesh(DG, new THREE.PlaneGeometry(1.0, 3.2), new THREE.MeshStandardMaterial({ map: t2, roughness: 0.85 }), [3.5, 1.6, -2.6]); }
  { const t3 = wallTex(); t3.repeat.set(1.6 * 2 / 3, 1.1 * 2 / 3.2); mesh(DG, new THREE.PlaneGeometry(1.0, 1.1), new THREE.MeshStandardMaterial({ map: t3, roughness: 0.85 }), [2.5, 2.65, -2.6]); }
  mesh(DG, new THREE.PlaneGeometry(8, 3.2), wallM, [-4.0, 1.6, 0.6]).rotation.y = Math.PI / 2;
  mesh(DG, new THREE.PlaneGeometry(8, 3.2), wallM, [4.0, 1.6, 0.6]).rotation.y = -Math.PI / 2;
  mesh(DG, new THREE.PlaneGeometry(8, 8).rotateX(Math.PI / 2), std('#f3efe6', { roughness: 0.9 }), [0, 3.2, 0.6], { cast: false });
  // skirting
  mesh(DG, new THREE.BoxGeometry(6.0, 0.12, 0.03), std('#f4f1ea'), [-1.0, 0.06, -2.58]);
  // the doorway (x 2.0 .. 3.0) and the dark hallway behind it
  const trim = std('#f4f1ea', { roughness: 0.4 });
  for (const x of [2.0, 3.0]) mesh(DG, new THREE.BoxGeometry(0.08, 2.14, 0.14), trim, [x, 1.07, -2.58]);
  mesh(DG, new THREE.BoxGeometry(1.08, 0.08, 0.14), trim, [2.5, 2.14, -2.58]);
  mesh(DG, new THREE.PlaneGeometry(1.0, 2.1), std('#2a2f45', { roughness: 0.9 }), [2.5, 1.05, -3.6]);
  for (const x of [2.0, 3.0]) mesh(DG, new THREE.PlaneGeometry(1.0, 2.1), std('#3a3f58', { roughness: 0.9 }), [x, 1.05, -3.1]).rotation.y = x < 2.5 ? Math.PI / 2 : -Math.PI / 2;
  // the window (x 0.4 .. 1.3), the sky behind it, the moon and the sun
  const WINC = v3(0.85, 1.75, -2.6);
  const SKYW = mesh(DG, new THREE.PlaneGeometry(1.0, 1.1), new THREE.MeshBasicMaterial({ color: '#0d1a3a' }), [WINC.x, WINC.y, -2.596], { cast: false });
  const MOON = mesh(DG, new THREE.CircleGeometry(0.11, 32), new THREE.MeshBasicMaterial({ color: '#fff6d8' }), [WINC.x, WINC.y, -2.592], { cast: false });
  const SUN = mesh(DG, new THREE.CircleGeometry(0.14, 32), new THREE.MeshBasicMaterial({ color: '#ffe27a' }), [WINC.x, WINC.y, -2.592], { cast: false });
  { const fm = std('#f4f1ea', { roughness: 0.4 }); for (const [w, h, x, y] of [[1.0, 0.07, 0, 0.55], [1.0, 0.07, 0, -0.55], [0.07, 1.17, -0.5, 0], [0.07, 1.17, 0.5, 0], [1.0, 0.04, 0, 0], [0.04, 1.1, 0, 0]]) mesh(DG, new THREE.BoxGeometry(w, h, 0.08), fm, [WINC.x + x, WINC.y + y, -2.58]); }
  // the standing desk, the laptop (seen from the back: plain, no logo), the mugs
  const DESK = v3(-0.6, 0, -1.2), DH = 1.02;
  const deskM = new THREE.MeshStandardMaterial({ map: plankTex(9, '#c8935e'), roughness: 0.5 });
  mesh(DG, new THREE.BoxGeometry(1.3, 0.05, 0.62), deskM, [DESK.x, DH, DESK.z]);
  for (const x of [-0.58, 0.58]) { mesh(DG, new THREE.BoxGeometry(0.06, DH, 0.06), std('#2a2a2e', { metalness: 0.6, roughness: 0.4 }), [DESK.x + x, DH / 2, DESK.z]); mesh(DG, new THREE.BoxGeometry(0.08, 0.04, 0.55), std('#2a2a2e', { metalness: 0.6 }), [DESK.x + x, 0.02, DESK.z]); }
  const LAP = new THREE.Group(); LAP.position.set(DESK.x, DH + 0.025, DESK.z - 0.12); DG.add(LAP);
  mesh(LAP, new THREE.BoxGeometry(0.42, 0.018, 0.3), std('#9aa3b0', { metalness: 0.6, roughness: 0.3 }), [0, 0.009, 0]);
  const lid = new THREE.Group(); lid.position.set(0, 0.018, 0.15); LAP.add(lid); lid.rotation.x = 0.3;
  mesh(lid, new THREE.BoxGeometry(0.42, 0.28, 0.012), [std('#9aa3b0'), std('#9aa3b0'), std('#9aa3b0'), std('#9aa3b0'), new THREE.MeshStandardMaterial({ map: laptopTex(), metalness: 0.5, roughness: 0.35 }), new THREE.MeshBasicMaterial({ color: '#cfe8ff' })], [0, 0.14, 0]);
  const MCOL = ['#ffffff', '#ff6b5b', '#4fa3e0', '#ffd23a', '#7bd389', '#b28dff'];
  const MUGS = []; for (let i = 0; i < 6; i++) { const m = makeMug(MCOL[i % 6], 1.1); m.position.set(DESK.x + 0.32 + (i % 3) * 0.1, DH + 0.025, DESK.z + 0.08 - Math.floor(i / 3) * 0.12); m.rotation.y = i * 1.3; DG.add(m); MUGS.push(m); }
  // the mug tower (day three): a stack beside the desk, up past the frame
  const TOWER = []; for (let i = 0; i < 36; i++) { const m = makeMug(MCOL[(i + 2) % 6], 1.6); m.position.set(DESK.x - 0.4, DH + 0.025 + i * 0.165, DESK.z + 0.15); m.rotation.y = i * 0.9; DG.add(m); TOWER.push(m); }
  // the list on the wall
  const LISTA = mesh(DG, new THREE.PlaneGeometry(0.5, 0.7), new THREE.MeshStandardMaterial({ map: listTex(false), roughness: 0.8 }), [DESK.x - 0.1, 1.95, -2.585], { cast: false });
  const LISTZ = mesh(DG, new THREE.PlaneGeometry(0.5, 0.7), new THREE.MeshStandardMaterial({ map: listTex(true), roughness: 0.8 }), [DESK.x - 0.1, 1.95, -2.585], { cast: false });
  // the bed, the nightstand and the lamp
  const BED = new THREE.Group(); BED.position.set(-1.95, 0, -1.1); DG.add(BED);
  mesh(BED, new THREE.BoxGeometry(1.3, 0.35, 2.0), std('#6b4a32', { roughness: 0.7 }), [0, 0.2, 0]);
  mesh(BED, new THREE.BoxGeometry(1.24, 0.18, 1.94), std('#f4f1ea', { roughness: 0.9 }), [0, 0.45, 0]);
  mesh(BED, new THREE.BoxGeometry(1.26, 0.1, 1.3), std('#4fa3e0', { roughness: 0.9 }), [0, 0.57, 0.33]);
  mesh(BED, new THREE.BoxGeometry(0.55, 0.12, 0.3), std('#ffffff', { roughness: 0.9 }), [-0.3, 0.6, -0.75]); mesh(BED, new THREE.BoxGeometry(0.55, 0.12, 0.3), std('#ffffff', { roughness: 0.9 }), [0.3, 0.6, -0.75]);
  mesh(BED, new THREE.BoxGeometry(1.3, 0.9, 0.08), std('#6b4a32', { roughness: 0.7 }), [0, 0.45, -1.0]);
  const NS = v3(DESK.x - 0.48, DH + 0.025 - 0.55, DESK.z - 0.12);
  mesh(DG, new THREE.CylinderGeometry(0.07, 0.08, 0.02, 20), std('#2a2a2e', { metalness: 0.5 }), [NS.x, NS.y + 0.56, NS.z]);
  mesh(DG, new THREE.CylinderGeometry(0.012, 0.012, 0.3, 10), std('#2a2a2e', { metalness: 0.5 }), [NS.x, NS.y + 0.7, NS.z]);
  const shadeM = new THREE.MeshStandardMaterial({ color: '#fff1d6', emissive: '#ffcf8a', emissiveIntensity: 1, roughness: 0.8, side: THREE.DoubleSide });
  mesh(DG, new THREE.CylinderGeometry(0.1, 0.16, 0.18, 24, 1, true), shadeM, [NS.x, NS.y + 0.9, NS.z], { cast: false });
  const PLUG = new THREE.Group(); scene.add(PLUG); PLUG.userData.noOcclude = true;
  mesh(PLUG, new THREE.BoxGeometry(0.035, 0.05, 0.025), std('#f4f4f4', { roughness: 0.4 }), [0, 0, 0]);
  for (const s of [-1, 1]) mesh(PLUG, new THREE.BoxGeometry(0.005, 0.025, 0.002), std('#d6b25a', { metalness: 0.9, roughness: 0.3 }), [s * 0.008, 0.035, 0]);
  const cordM = std('#f4f4f4', { roughness: 0.5 });
  PLUG.traverse((m) => noOcclude(m));
  let CORD = null;
  // the ruler stand by the window
  const RS = v3(1.55, 0, -1.55);
  mesh(DG, new THREE.CylinderGeometry(0.16, 0.18, 0.04, 24), std('#2a2a2e', { metalness: 0.6 }), [RS.x + 0.45, 0.02, RS.z]);
  mesh(DG, new THREE.CylinderGeometry(0.02, 0.02, 2.4, 12), std('#9aa3b0', { metalness: 0.7, roughness: 0.3 }), [RS.x + 0.45, 1.2, RS.z]);
  const RARM = mesh(DG, new THREE.BoxGeometry(0.5, 0.03, 0.03), std('#9aa3b0', { metalness: 0.7, roughness: 0.3 }), [RS.x + 0.2, 2.3, RS.z]);
  const CLAMP = mesh(DG, new THREE.BoxGeometry(0.06, 0.08, 0.06), std('#e8483b', { roughness: 0.4 }), [RS.x, 2.26, RS.z]);
  const RULER = new THREE.Group(); DG.add(RULER);
  mesh(RULER, new THREE.BoxGeometry(0.06, 1.0, 0.008), [std('#e0b83a'), std('#e0b83a'), std('#e0b83a'), std('#e0b83a'), new THREE.MeshStandardMaterial({ map: rulerTex(), roughness: 0.5 }), new THREE.MeshStandardMaterial({ map: rulerTex(), roughness: 0.5 })], [0, 0.5, 0]);
  // the waving wallpaper flower (day three)
  const FLW = new THREE.Group(); FLW.position.set(-1.25, 1.55, -2.55); DG.add(FLW); noOcclude(FLW);
  { const tx = canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); flower(g, w / 2, h / 2, 100, '#f6e8c8', '#f2a23a'); g.fillStyle = '#14110f'; for (const s of [-1, 1]) { g.beginPath(); g.arc(w / 2 + s * 14, h / 2 - 6, 6, 0, 7); g.fill(); } g.lineWidth = 5; g.strokeStyle = '#14110f'; g.beginPath(); g.arc(w / 2, h / 2 + 4, 12, 0.2, Math.PI - 0.2); g.stroke(); });
    mesh(FLW, new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshStandardMaterial({ map: tx, transparent: true, alphaTest: 0.3, roughness: 0.8 }), [0, 0, 0.01], { cast: false }); }
  const LEAF = new THREE.Group(); LEAF.position.set(0.1, -0.06, 0.02); FLW.add(LEAF);
  mesh(LEAF, new THREE.SphereGeometry(0.06, 16, 8).scale(0.45, 1.3, 0.2), std('#5fb85a', { roughness: 0.6 }), [0.04, 0.08, 0], { cast: false });

  // ================================================================ B: the brain office
  const BG = mk('B');
  const floorB = mesh(BG, new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), std('#7a4a8a', { roughness: 0.8 }), [0, 0, 0]); floorB.userData.ground = true;
  const dome = mesh(BG, new THREE.SphereGeometry(6, 48, 32, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: brainTex(), side: THREE.BackSide, roughness: 0.7 }), [0, 0, 0], { cast: false });
  void dome;
  // the switchboard
  const SWB = v3(0, 0, -1.0);
  mesh(BG, new THREE.BoxGeometry(1.8, 0.95, 0.5), std('#3a4a6a', { roughness: 0.5 }), [SWB.x, 0.475, SWB.z]);
  const panel = mesh(BG, new THREE.BoxGeometry(1.8, 0.9, 0.1), std('#2a3450', { roughness: 0.5 }), [SWB.x, 1.4, SWB.z - 0.2]); void panel;
  const LEDS = []; { const r = mulberry(5); for (let i = 0; i < 24; i++) { const m = new THREE.MeshStandardMaterial({ color: '#333', emissive: ['#ff3b4e', '#1fbf6a', '#ffd23a'][i % 3], emissiveIntensity: 1 }); LEDS.push([mesh(BG, new THREE.SphereGeometry(0.035, 12, 8), m, [SWB.x - 0.75 + (i % 8) * 0.215, 1.2 + Math.floor(i / 8) * 0.2, SWB.z - 0.14], { cast: false }), r() * 6]); } }
  const W1 = makeWorker('#4fa3e0'); W1.g.position.set(SWB.x + 0.45, 0, SWB.z + 0.6); W1.g.rotation.y = -0.35; BG.add(W1.g);
  // the TODAY cabinet + papers, the SAVE button
  const CAB = v3(-1.7, 0, -0.9);
  mesh(BG, new THREE.BoxGeometry(0.75, 1.35, 0.6), std('#9aa3b0', { metalness: 0.5, roughness: 0.4 }), [CAB.x, 0.675, CAB.z]);
  for (let i = 0; i < 3; i++) mesh(BG, new THREE.BoxGeometry(0.66, 0.38, 0.03), std('#b8c0cc', { metalness: 0.5, roughness: 0.4 }), [CAB.x, 0.25 + i * 0.43, CAB.z + 0.31]);
  mesh(BG, new THREE.PlaneGeometry(0.5, 0.16), new THREE.MeshBasicMaterial({ map: textTex(256, 80, '#fffaf0', '#1d2433', [['TODAY', 0.55]], 58) }), [CAB.x, 1.11, CAB.z + 0.33], { cast: false });
  const PAP = []; { const r = mulberry(8); const pm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, side: THREE.DoubleSide }); for (let i = 0; i < 26; i++) { const p = noOcclude(mesh(BG, new THREE.PlaneGeometry(0.16, 0.21), pm, [0, 0, 0], { cast: false })); PAP.push({ p, a: r() * 6.28, h: r(), s: r(), d: r() }); } }
  const SAVE = v3(1.6, 0, -0.7);
  mesh(BG, new THREE.CylinderGeometry(0.22, 0.26, 0.85, 24), std('#2a3450', { roughness: 0.5 }), [SAVE.x, 0.425, SAVE.z]);
  const btnM = new THREE.MeshStandardMaterial({ color: '#ff3b4e', emissive: '#ff3b4e', emissiveIntensity: 0.4, roughness: 0.3 });
  const BTN = mesh(BG, new THREE.CylinderGeometry(0.2, 0.2, 0.1, 32), btnM, [SAVE.x, 0.9, SAVE.z]);
  const saveLbl = mesh(BG, new THREE.PlaneGeometry(0.34, 0.12), new THREE.MeshBasicMaterial({ map: textTex(256, 90, '#2a3450', '#ffffff', [['SAVE', 0.55]], 64) }), [SAVE.x, 0.7, SAVE.z + 0.27], { cast: false }); void saveLbl;
  // the cleaning crew + the bits of brain waste they sweep up
  const W2 = makeWorker('#7bd389', '#ff6b5b'), W3 = makeWorker('#b28dff', '#4fa3e0');
  W2.g.position.set(-0.28, 0, 0.45); W3.g.position.set(0.3, 0, 0.1); BG.add(W2.g, W3.g);
  const BROOMS = [W2, W3].map((w) => { const b = new THREE.Group(); w.arms[1].add(b); b.position.set(0, -0.25, 0.05); mesh(b, new THREE.CylinderGeometry(0.012, 0.012, 0.7, 8), std('#c8935e'), [0, -0.1, 0.1]).rotation.x = 0.5; mesh(b, new THREE.BoxGeometry(0.2, 0.08, 0.05), std('#ffd23a'), [0, -0.4, 0.28]); return b; });
  const DUST = []; { const r = mulberry(14); const dm = new THREE.MeshStandardMaterial({ color: '#a06ab4', roughness: 0.8 }); for (let i = 0; i < 30; i++) DUST.push([noOcclude(mesh(BG, new THREE.SphereGeometry(0.02 + 0.025 * r(), 10, 8), dm, [(r() - 0.5) * 1.2, 0.03, (r() - 0.1) * 1.0], { cast: false })), r()]); }
  const BLAMP = new THREE.PointLight('#fff0e0', 0, 8, 1.4); BLAMP.position.set(0, 3.2, 1.0); BG.add(BLAMP);

  // ================================================================ F: the science fair
  const FG = mk('F');
  const floorF = mesh(FG, new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: plankTex(17, '#d8a86a'), roughness: 0.4 }), [0, 0, 0]); floorF.userData.ground = true;
  mesh(FG, new THREE.PlaneGeometry(20, 6), new THREE.MeshStandardMaterial({ map: cinderTex(), roughness: 0.9 }), [0, 3, -2.2]);
  mesh(FG, new THREE.BoxGeometry(2.2, 0.06, 0.8), std('#2b55c2', { roughness: 0.6 }), [0, 0.76, -1.1]);
  mesh(FG, new THREE.BoxGeometry(2.24, 0.72, 0.84), std('#e8e8ee', { roughness: 0.8 }), [0, 0.37, -1.1]);
  const BOARD = new THREE.Group(); BOARD.position.set(0, 0.79, -1.3); FG.add(BOARD);
  mesh(BOARD, new THREE.BoxGeometry(1.0, 0.75, 0.015), [std('#ccc'), std('#ccc'), std('#ccc'), std('#ccc'), new THREE.MeshStandardMaterial({ map: panelTex(), roughness: 0.8 }), std('#ccc')], [0, 0.375, 0]);
  for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * 0.5, 0, 0); p.rotation.y = -s * 0.45; BOARD.add(p); mesh(p, new THREE.BoxGeometry(0.5, 0.75, 0.015), [std('#ccc'), std('#ccc'), std('#ccc'), std('#ccc'), new THREE.MeshStandardMaterial({ map: sideTex(s < 0), roughness: 0.8 }), std('#ccc')], [s * 0.25, 0.375, 0]); }
  const RIB = new THREE.Group(); RIB.position.set(0.42, 1.5, -1.27); FG.add(RIB); noOcclude(RIB);
  { const rm = std('#2b55c2', { roughness: 0.5 }); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; mesh(RIB, new THREE.SphereGeometry(0.035, 10, 8).scale(1.6, 0.7, 0.4), rm, [Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0], { cast: false }).rotation.z = a; }
    mesh(RIB, new THREE.CircleGeometry(0.055, 24), new THREE.MeshBasicMaterial({ map: textTex(128, 128, '#ffd23a', '#2b55c2', [['1ST', 0.55]], 56) }), [0, 0, 0.02], { cast: false });
    for (const s of [-1, 1]) mesh(RIB, new THREE.BoxGeometry(0.035, 0.14, 0.005), rm, [s * 0.025, -0.12, 0], { cast: false }).rotation.z = s * 0.2; }
  const TROPHY = new THREE.Group(); TROPHY.position.set(-0.75, 0.79, -0.95); FG.add(TROPHY);
  { const gm = new THREE.MeshStandardMaterial({ color: '#e8b830', metalness: 0.9, roughness: 0.25 }); mesh(TROPHY, new THREE.BoxGeometry(0.16, 0.06, 0.16), std('#3a2a1a'), [0, 0.03, 0]); mesh(TROPHY, new THREE.CylinderGeometry(0.02, 0.03, 0.12, 12), gm, [0, 0.12, 0]); mesh(TROPHY, new THREE.CylinderGeometry(0.09, 0.04, 0.14, 24, 1, true), gm, [0, 0.25, 0]); for (const s of [-1, 1]) mesh(TROPHY, new THREE.TorusGeometry(0.04, 0.01, 8, 16, Math.PI), gm, [s * 0.09, 0.26, 0]).rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2; }
  const BULBS = []; for (let i = 0; i < 7; i++) BULBS.push(mesh(FG, new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff3c4', emissiveIntensity: 1.2 }), [-1.5 + i * 0.5, 2.3 + 0.12 * Math.sin(i), -2.15], { cast: false }));

  // ================================================================ the host
  const host = makeHuman(PRESETS.host, 7); scene.add(host.root);
  host.root.rotation.order = 'YXZ';
  host.root.traverse((o) => { if (o.material && o.material.sheen !== undefined && o.material.emissive) o.material.emissive.multiplyScalar(0.25); });
  const blob = host.root.children.find((c) => c.isMesh && c.material && c.material.depthWrite === false); if (blob) blob.visible = false;
  host.update(0, {}); host.root.updateMatrixWorld(true);
  const SC = host.root.children[0].scale.x;
  const HMUG = makeMug('#ffffff', 1); host.arms.R.hand.root.add(HMUG); HMUG.visible = false;
  const SAMP = [];
  host.root.traverse((m) => { if (!m.isMesh || !m.geometry?.attributes?.position) return; const mat = Array.isArray(m.material) ? m.material[0] : m.material; if (mat && (mat.depthWrite === false || (mat.transparent && mat.opacity < 0.5))) return; const n = Math.min(64, m.geometry.attributes.position.count), st = m.geometry.attributes.position.count / n; const idx = []; for (let k = 0; k < n; k++) idx.push(Math.floor(k * st)); SAMP.push([m, idx]); });
  const _v = v3();
  const lowest = () => { let lo = 1e9; for (const [m, idx] of SAMP) { let vis = true; for (let p = m; p; p = p.parent) if (!p.visible) { vis = false; break; } if (!vis) continue; const pa = m.geometry.attributes.position; for (const i of idx) { _v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); if (_v.y < lo) lo = _v.y; } } return lo; };
  const headW = () => host.head.getWorldPosition(v3());
  const VO = EVENTS.vo;
  const talkAt = (t) => { for (const k in VO) { const L = LINES[k]; if (!L || !L.env) continue; const s = VO[k]; if (t >= s && t < s + L.duration) return clamp(L.env[Math.min(L.env.length - 1, Math.floor((t - s) * 60))] * 1.1, 0, 1); } return 0; };
  const EXL = [[0, 'smug'], [0.35, 'excited'], [2.4, 'grin'], [2.95, 'proudChin'], [4.0, 'proud'], [6.0, 'excited'], [7.4, 'smug'], [10.45, 'proudChin'],
    [11.68, 'deadpan'], [14.1, 'worried'], [14.8, 'deadpan'], [19.0, 'deadpan'], [20.4, 'nervous'], [21.24, 'deadpan'], [22.4, 'sheepish'],
    [28.13, 'deadpan'], [30.0, 'ohno'], [31.75, 'proudChin'], [41.06, 'smug'], [41.5, 'proudChin'], [42.2, 'sly']];
  const LOOPEX = [[-9, 'sly'], [-0.3, 'smug']];
  // sleepiness: heavier lids as the days go by (not on the big reaction)
  const droop = (t) => (t < J.R || t >= J.E ? 0 : t < J.DR ? 0.3 : t < J.W ? 0.42 : t >= 29.95 && t < 31.75 ? 0 : 0.5);
  const REST = [0.06, 0.12, 0.3, 0];
  const PP = () => (typeof window !== 'undefined' && window.__P) || {};
  function place(t, { hip, yaw, floor = 0, clear = 0.002, expr, look, nod = 0, turn = 0, tilt = 0, arms, lean = 0, blink = 0 }) {
    for (let it = 0; it < 3; it++) {
      host.root.rotation.set(0, yaw, 0);
      if (it === 0) host.root.position.set(hip.x, floor, hip.z);
      host.root.updateMatrixWorld(true);
      host.update(t, { expr, look, talk: talkAt(t), nod, turn, tilt, lean, blink, arms: typeof arms === 'function' ? arms() : arms });
      host.root.updateMatrixWorld(true);
      host.root.position.y += floor + clear - lowest() + (PP().sink ?? 0);
      host.root.updateMatrixWorld(true);
    }
    host.root.visible = true;
  }
  const ARMS = {
    rest: { L: { fk: REST, grip: 0.35 }, R: { fk: REST, grip: 0.35 } },
    plug: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [2.3, 0.3, 0.9, 0], grip: 0.9 } },
    type: { L: { fk: [0.85, 0.05, 1.25, 0], grip: 0.25 }, R: { fk: [0.85, 0.05, 1.25, 0], grip: 0.25 } },
    fist: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [2.5, 0.25, 0.9, 0], grip: 1.0 } },
    open: { L: { fk: REST, grip: 0.35 }, R: { fk: [0.75, 0.02, 0.75, 0], grip: 0.0, spread: 1 } },
    shut: { L: { fk: REST, grip: 0.35 }, R: { fk: [0.75, 0.02, 0.75, 0], grip: 1.0 } },
    mug: { L: { fk: REST, grip: 0.35 }, R: { fk: [0.6, 0.22, 1.85, 0], grip: 0.85 } },
    wave: { L: { fk: REST, grip: 0.35 }, R: { fk: [2.4, 0.5, 0.6, 0], grip: 0.1, spread: 1 } },
    face: { L: { fk: [1.2, 0.2, 2.2, 0], grip: 0.2, spread: 1 }, R: { fk: [1.2, 0.2, 2.2, 0], grip: 0.2, spread: 1 } },
    hips: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 } },
    waveHip: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [2.4, 0.5, 0.6, 0], grip: 0.1, spread: 1 } },   // day three: the free hand goes to the hip (never down through the desk)
  };
  const blendArms = (a, b, k) => { const o = {}; for (const s of ['L', 'R']) o[s] = { fk: a[s].fk.map((x, i) => lerp(x, b[s].fk[i], k)), grip: lerp(a[s].grip, b[s].grip, k), spread: lerp(a[s].spread || 0, b[s].spread || 0, k) }; return o; };
  const HD = v3(DESK.x, 0, DESK.z - 0.55), YD = 0.0, HD3 = v3(DESK.x, 0, DESK.z - 0.8);          // behind the standing desk, facing the room
  const HR = v3(RS.x - 0.05, 0, RS.z + 0.32), YR = -0.25;      // by the ruler stand
  const HDR = v3(2.5, 0, -2.55), YDR = -0.1;                  // in the doorway
  place(0, { hip: HD, yaw: YD, arms: ARMS.plug }); const HEADD = headW();
  place(0, { hip: HR, yaw: YR, arms: ARMS.open }); const HEADR = headW(); host.root.updateMatrixWorld(true); const HANDR = host.arms.R.hand.root.getWorldPosition(v3());
  place(0, { hip: HDR, yaw: YDR, arms: ARMS.mug }); const HEADDR = headW();
  host.root.visible = false;
  const holdMug = () => { HMUG.visible = true; HMUG.position.set(0, -0.06 / SC, 0.0); HMUG.rotation.set(0, Math.PI / 2, 0); HMUG.scale.setScalar(1 / SC); };
  // the ruler hangs with its bottom just above your open hand
  const RX = HANDR.x, RZ = HANDR.z, RY0 = HANDR.y - 0.02;
  CLAMP.position.set(RX, RY0 + 1.05, RZ); RARM.position.set((RX + RS.x + 0.45) / 2, RY0 + 1.09, RZ); RARM.scale.x = Math.abs(RS.x + 0.45 - RX) / 0.5;
  RARM.rotation.y = Math.atan2(-(RZ - RS.z), RS.x + 0.45 - RX); RARM.scale.x = Math.hypot(RS.x + 0.45 - RX, RZ - RS.z) / 0.5;
  RARM.position.set((RX + RS.x + 0.45) / 2, RY0 + 1.09, (RZ + RS.z) / 2);

  // ================================================================ camera keys [t, pos, look, fov, roll(deg)]
  const Dp = (x, y, z) => HEADD.clone().add(v3(x, y, z)), Dw = (x, y, z) => O.D.clone().add(v3(x, y, z));
  const Rp = (x, y, z) => HEADR.clone().add(v3(x, y, z)), Xp = (x, y, z) => HEADDR.clone().add(v3(x, y, z));
  const Bp = (x, y, z) => O.B.clone().add(v3(x, y, z)), Fp = (x, y, z) => O.F.clone().add(v3(x, y, z));
  const K0 = [0.0, Dp(0.35, -0.05, 2.5), Dp(-0.12, -0.12, 0), 50, 0];
  const KM = [-0.6, Dp(0.5, -0.05, 2.9), Dp(-0.12, -0.14, 0), 52, 0];
  const KEYS = [
    // ---- D1: frame 1, the plug, the bed slides away, "Genius.", the dial, typing, night one, the list
    KM, K0,
    [1.0, Dp(0.15, -0.08, 2.2), Dp(-0.3, -0.2, 0), 50, 0],
    [2.7, Dp(0.25, -0.05, 1.6), Dp(0, -0.05, 0), 42, 0],
    [3.05, Dp(0.12, 0.0, 0.95), Dp(0, 0.0, 0), 32, 0],
    [4.1, Dp(0.55, -0.15, 2.5), Dp(0, -0.3, 0), 50, 0],
    [6.0, Dp(0.35, -0.25, 1.8), Dp(0, -0.35, 0), 44, 0],
    [7.43, Dp(0.3, -0.2, 1.6), Dp(0, -0.3, 0), 42, 0],
    [7.47, Dw(0.5, 1.6, 0.4), Dw(0.85, 1.7, -2.6), 46, 0],
    [8.98, Dw(0.6, 1.65, -0.3), Dw(0.85, 1.72, -2.6), 40, 0],
    [9.02, Dw(0.55, 1.95, -0.9), Dw(-0.7, 1.75, -2.6), 44, 0],
    [10.03, Dw(0.25, 1.9, -1.45), Dw(-0.7, 1.78, -2.6), 40, 0],
    [10.07, Dp(0.45, 0.0, 1.7), Dp(0, -0.05, 0), 44, 0],
    [11.66, Dp(0.3, 0.0, 1.4), Dp(0, 0.0, 0), 40, 0],
    // ---- R: morning, the ruler
    [11.7, Rp(-0.6, -0.15, 2.3), Rp(0.15, -0.35, 0), 46, 0],
    [12.55, Rp(-0.4, -0.2, 1.7), Rp(0.1, -0.3, 0), 42, 0],
    [13.55, Rp(-0.35, -0.4, 1.6), Rp(0.1, -0.6, 0), 44, 0],
    [13.95, Rp(-0.3, -0.75, 1.5), Rp(0.1, -1.35, 0), 46, 0],
    [14.23, Rp(-0.35, -0.75, 1.6), Rp(0.1, -1.4, 0), 46, 0],
    [14.27, Rp(-0.4, -0.2, 1.6), Rp(0.05, -0.3, 0), 42, 0],
    [14.6, Rp(-0.5, -0.2, 1.9), Rp(0.05, -0.3, 0), 44, 0],
    [16.57, Rp(-0.2, -0.05, 1.3), Rp(0, -0.05, 0), 38, 0],
    // ---- B1: the switchboard worker nods off
    [16.61, Bp(1.1, 1.5, 2.5), Bp(0.3, 0.9, -0.6), 46, 0],
    [17.8, Bp(0.7, 0.85, 1.3), Bp(0.45, 0.72, -0.4), 42, 0],
    [18.98, Bp(0.6, 0.78, 0.8), Bp(0.45, 0.7, -0.4), 38, 0],
    // ---- D2: back at the desk after the dark blink (daylight)
    [19.02, Dp(0.35, -0.1, 1.5), Dp(0.0, -0.05, 0), 44, 0],
    [19.6, Dp(0.6, 0.15, 1.8), Dp(-0.1, 0.25, -0.5), 46, 0],
    [20.4, Dp(0.4, 0.0, 1.5), Dp(0.0, -0.05, 0), 42, 0],
    [21.22, Dp(0.2, 0.0, 1.1), Dp(0, 0.0, 0), 36, 0],
    // ---- DR: day two, the doorway
    [21.26, Xp(-0.5, -0.15, 2.8), Xp(0, -0.35, 0), 48, 0],
    [22.4, Xp(-0.3, -0.1, 2.0), Xp(0, -0.2, 0), 44, 0],
    [24.05, Xp(-0.15, 0.0, 1.3), Xp(0, -0.05, 0), 38, 0],
    // ---- B2: the TODAY cabinet, the SAVE button
    [24.09, Bp(-0.6, 1.4, 2.2), Bp(-1.6, 1.0, -0.8), 46, 0],
    [25.6, Bp(-0.9, 1.25, 1.5), Bp(-1.65, 1.05, -0.8), 42, 0],
    [26.18, Bp(-1.0, 1.2, 1.3), Bp(-1.65, 1.05, -0.8), 40, 0],
    [26.22, Bp(1.25, 1.35, 1.1), Bp(1.6, 0.6, -0.7), 42, 0],
    [27.43, Bp(1.3, 1.3, 0.95), Bp(1.6, 0.6, -0.7), 38, 0],
    [27.47, Bp(-0.3, 1.45, 2.0), Bp(-1.1, 1.3, -0.6), 48, 0],
    [28.11, Bp(-0.2, 1.5, 2.4), Bp(-1.0, 1.4, -0.5), 52, 0],
    // ---- W: day three, the wallpaper
    [28.15, Dp(0.9, -0.05, 2.0), Dp(-0.6, -0.05, -0.6), 48, 0],
    [29.6, Dp(0.6, 0.0, 1.6), Dp(-0.7, 0.0, -0.8), 46, 0],
    [30.1, Dp(0.3, 0.0, 1.2), Dp(-0.3, 0.0, -0.3), 40, 0],
    [30.6, Dp(0.15, 0.0, 0.95), Dp(0, 0.0, 0), 34, 0],
    [31.7, Dp(0.35, -0.05, 1.5), Dp(-0.2, -0.1, 0), 42, 0],
    [32.4, Dp(0.9, 0.1, 2.4), Dp(-0.5, 0.2, -0.3), 50, 0],
    [32.97, Dp(1.0, 0.2, 2.6), Dp(-0.5, 0.35, -0.3), 52, 0],
    // ---- F: the science fair
    [33.01, Fp(0.6, 1.5, 2.6), Fp(0, 1.1, -1.3), 46, 0],
    [34.4, Fp(0.2, 1.25, 1.3), Fp(0, 1.15, -1.3), 40, 0],
    [36.3, Fp(0.45, 1.35, 0.8), Fp(0.3, 1.35, -1.3), 36, 0],
    [37.43, Fp(0.3, 1.3, 0.85), Fp(0.15, 1.25, -1.3), 38, 0],
    [37.47, Fp(-0.3, 1.2, 1.0), Fp(-0.6, 1.0, -0.95), 38, 0],
    [38.15, Fp(-0.4, 1.15, 0.8), Fp(-0.7, 1.0, -0.95), 36, 0],
    // ---- B3: the cleaning crew
    [38.19, Bp(0.2, 1.4, 3.2), Bp(0, 0.55, 0.25), 48, 0],
    [40.0, Bp(0.1, 1.15, 2.5), Bp(0, 0.55, 0.25), 46, 0],
    [41.04, Bp(0.0, 1.05, 2.2), Bp(0, 0.55, 0.25), 44, 0],
    // ---- E: back at the desk at night
    [41.08, Dp(0.6, -0.05, 2.9), Dp(0.05, -0.2, 0), 50, 0],
    [42.3, Dp(0.45, -0.08, 2.4), Dp(-0.12, -0.2, 0), 48, 0],
    [42.94, Dp(0.55, -0.06, 2.75), Dp(-0.12, -0.18, 0), 50, 0],
  ];
  const LK = [[J.LP + 0.01 - DUR, Dp(0.6, -0.05, 2.95), Dp(-0.12, -0.16, 0), 52, 0], KM, K0, KEYS[2]];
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
  const HITS = [0.4, 3.0, 6.07, 8.96, 10.56, 13.91, 14.2, 14.89, 15.99, 17.36, 19.3, 20.52, 22.42, 25.15, 26.47, 27.43, 30.14, 31.87, 34.02, 36.6, 37.51, 39.34, 41.51];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const SHAKE = [[0.4, 0.2, 0.004], [13.91, 0.2, 0.007], [26.47, 0.2, 0.006], [30.14, 0.3, 0.008], [37.51, 0.2, 0.006]];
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
    placeDir(fill, tgt.clone().add(v3(-3, 2, 4)), tgt); fill.intensity = 0.6; fill.color.set('#b9d0ff'); lamp.intensity = 0;
  };
  function cord(on) {
    if (CORD) { DG.remove(CORD); CORD.geometry.dispose(); CORD = null; }
    if (!on) return;
    const a = PLUG.localToWorld(v3(0, -0.03, 0)), b = v3(NS.x + 0.06, NS.y + 0.57, NS.z + 0.04);
    const mid = a.clone().lerp(b, 0.5); mid.y = Math.min(a.y, b.y) - 0.12;
    const curve = new THREE.CatmullRomCurve3([a, a.clone().add(v3(0, -0.12, 0)), mid, b]);
    CORD = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.006, 6, false), cordM); noOcclude(CORD); DG.add(CORD);
  }
  function updRoom(t, cam) {
    const loop = t >= J.LP, ht = loop ? t - DUR : t;
    const night = ht < J.R || ht >= J.E;
    const day3 = ht >= J.W && ht < J.F;
    // light: night (desk lamp + moon), morning sun, a slightly odd afternoon on day three
    if (night) { indoor('#0d1a3a', Dw(0, 1, -1.5), Dw(1.5, 3.5, -4.5), 0.55, 4); key.color.set('#9ab4ff'); fill.intensity = 0.25; fill.color.set('#6a88ff'); hemi.intensity = 0.22; hemi.color.set('#6a88d8'); hemi.groundColor.set('#1a1a30'); scene.environmentIntensity = 0.25; lamp.position.copy(Dw(DESK.x + 0.3, 1.85, DESK.z + 0.5)); lamp.intensity = 3.2; lamp.color.set('#ffcf8a'); }
    else { indoor('#bfe3ff', Dw(0, 1, -1.5), Dw(1.2, 3.8, 3.5), day3 ? 2.2 : 2.6, 4); if (day3) { hemi.color.set('#ffe6f4'); } }
    SKYW.material.color.set(night ? '#0d1a3a' : day3 ? '#ffc9a0' : '#9fd4ff');
    // the moon crosses the window on night one; the sun is up in the day
    const mk2 = smooth(ramp(ht, 7.3, 10.8));
    MOON.visible = night; MOON.position.set(WINC.x - 0.32 + 0.64 * (ht < J.R && ht >= 0 ? mk2 : 0.2), WINC.y - 0.3 + 0.55 * Math.sin(Math.PI * (ht < J.R && ht >= 0 ? mk2 : 0.2)), -2.592);
    SUN.visible = !night; SUN.position.set(WINC.x + 0.2, WINC.y + 0.25, -2.592);
    // the bed lamp goes out as you pull the plug; the bed slides away
    const off = ht >= 0.4 || ht < -0.0 ? 1 : 0;
    shadeM.emissiveIntensity = ht < 0 || ht >= J.E ? 0 : 1 - off;
    const bs = ht < 0 || ht >= J.E ? 1 : smoother(ramp(ht, 0.7, 1.5));
    BED.position.x = -1.95 - 3.5 * bs; BED.visible = bs < 0.99;
    // mugs: one per beat on night one, more each day
    const nM = ht < 8.96 && ht >= 0 ? 0 : ht < J.R && ht >= 0 ? 1 : ht < J.DR ? 3 : 6;
    MUGS.forEach((m, i) => { m.visible = i < nM; m.scale.setScalar(i === 0 && ht >= 8.96 && ht < 9.4 ? Math.max(0.001, pop(t, 8.96, 0.22)) : 1); m.position.y = DH + 0.025 + (i === 0 && ht >= 8.96 && ht < 9.2 ? (1 - smooth(ramp(ht, 8.96, 9.1))) * 0.25 : 0); });
    const nT = day3 ? Math.floor(4 + 32 * smooth(ramp(t, 31.6, 32.6))) : ht >= J.M && ht < J.F ? 4 : 0;
    TOWER.forEach((m, i) => { m.visible = i < nT; });
    // the list: ZZZZZ after the microsleep
    const zz = ht >= J.M && ht < J.DR; LISTA.visible = !zz; LISTZ.visible = zz;
    // the wallpaper ripples on day three; one flower waves
    const pa = WALL.geometry.attributes.position, A = pa.array;
    if (day3) { const k = smooth(ramp(t, 29.16, 29.6)) * (1 - smooth(ramp(t, 32.4, 32.9))); for (let i = 0; i < pa.count; i++) { const x = WALL0[i * 3], y = WALL0[i * 3 + 1]; A[i * 3 + 2] = k * 0.035 * Math.sin(x * 5 + y * 2 - t * 5) * Math.exp(-((x + 0.75) ** 2) / 2); } pa.needsUpdate = true; WALL.geometry.computeVertexNormals(); WALL.userData.rip = true; }
    else if (WALL.userData.rip) { for (let i = 0; i < pa.count; i++) A[i * 3 + 2] = WALL0[i * 3 + 2]; pa.needsUpdate = true; WALL.geometry.computeVertexNormals(); WALL.userData.rip = false; }
    const fw = day3 ? pop(t, 29.9, 0.3) : 0; FLW.visible = fw > 0.01; FLW.scale.setScalar(Math.max(0.001, 1.2 + 0.8 * fw));
    LEAF.rotation.z = 0.6 + 0.7 * Math.sin(t * 9);
    // the ruler (world time: slow-mo)
    const w = wt(t), wr = wt(RULER_REL);
    const fallen = ht >= RULER_REL && ht < J.M + 99 ? 4.9 * Math.max(0, w - wr) ** 2 : 0;
    let ry = RY0 - fallen, rtilt = 0;
    const HANDY = RY0 + 0.02;
    if (ht >= J.R && ht < J.B1) { if (RY0 - fallen < 0) { const tl = Math.max(0, t - 13.91); ry = 0; rtilt = Math.min(Math.PI / 2 - 0.02, 0.8 * tl * tl * 30 + tl * 2) ; } RULER.visible = true; }
    else { RULER.visible = false; }
    // you
    const ex = ht < 0 ? LOOPEX : EXL;
    let hip = HD, yaw = YD, arms = ARMS.plug, turn = 0, nod = 0.03, blink = droop(t);
    PLUG.visible = false; HMUG.visible = false;
    if (ht < 0 || ht < J.R) {
      if (ht >= 0 && ht < 3.9) arms = ARMS.plug;
      else if (ht >= 3.9 && ht < 10.3) { const ty = ARMS.type, j = (s) => 0.08 * Math.sin(t * 38 + s); arms = blendArms(ARMS.plug, { L: { ...ty.L, fk: [ty.L.fk[0] + j(0), ty.L.fk[1], ty.L.fk[2] + j(1), 0] }, R: { ...ty.R, fk: [ty.R.fk[0] + j(2), ty.R.fk[1], ty.R.fk[2] + j(3), 0] } }, smooth(ramp(ht, 3.9, 4.3))); nod = 0.18; }
      else if (ht >= 10.3) arms = blendArms(ARMS.type, ARMS.fist, smooth(ramp(ht, 10.3, 10.6)));
      if (ht >= 7.3 && ht < 9.8) turn = 0.35 * smooth(ramp(ht, 7.3, 7.7)) * (1 - smooth(ramp(ht, 9.4, 9.8)));
    } else if (ht < J.B1) {
      hip = HR; yaw = YR; arms = ht < 14.1 ? ARMS.open : blendArms(ARMS.open, ARMS.shut, smooth(ramp(ht, 14.1, 14.22))); nod = 0.15;
    } else if (ht < J.DR) {
      arms = ARMS.type; nod = 0.12; if (ht < 19.45) blink = 1; else if (ht > 20.52 && ht < 20.75) blink = 0;   // eyes shut, then wide open
    } else if (ht < J.W) {
      hip = HDR; yaw = YDR; arms = ARMS.mug; nod = 0.05;
    } else if (ht < J.F) {
      hip = HD3;
      arms = ht < 31.75 ? (ht > 30.0 ? blendArms(ARMS.rest, ARMS.face, smooth(ramp(ht, 30.0, 30.25))) : ARMS.rest) : blendArms(ARMS.face, ARMS.waveHip, smooth(ramp(ht, 31.75, 31.95)));
      if (ht > 32.4) arms = blendArms(ARMS.waveHip, ARMS.hips, smooth(ramp(ht, 32.4, 32.7)));
      if (ht < 31.75 && ht > 29.0) turn = -0.55 * smooth(ramp(ht, 29.1, 29.5));
      else if (ht >= 31.75) turn = -0.3;
    } else { arms = ARMS.plug; }
    if (ht >= J.R && ht < J.B1) { turn = 0; }
    const look = turn ? null : cam.position.clone();
    place(t, { hip, yaw, expr: exprAt(ex, ht), look, nod, turn, arms, blink });
    if (hip === HDR) holdMug();
    if (RULER.visible) { host.root.updateMatrixWorld(true); const hp = host.arms.R.hand.root.getWorldPosition(v3()); const fw = v3(Math.sin(YR), 0, Math.cos(YR)), rt = v3(Math.cos(YR), 0, -Math.sin(YR)); const PO = PP().ro || [0.1, -0.09]; const hx = hp.x + fw.x * PO[0] + rt.x * PO[1], hz = hp.z + fw.z * PO[0] + rt.z * PO[1], hy = HANDY; RULER.userData.hx = hx; RULER.userData.hz = hz;
      ry = hy - 0.02 - fallen; if (ry < 0) ry = 0; RULER.position.set(hx, ry + (rtilt > 0 ? 0.004 : 0), hz); RULER.rotation.set(0, 0, -rtilt);
      CLAMP.position.set(hx, hy + 1.03, hz); RARM.rotation.y = Math.atan2(-(hz - RS.z), RS.x + 0.45 - hx); RARM.scale.x = Math.hypot(RS.x + 0.45 - hx, hz - RS.z) / 0.5; RARM.position.set((hx + RS.x + 0.45) / 2, hy + 1.07, (hz + RS.z) / 2); }
    const plugOn = (ht < 3.9 && ht >= -99) || ht >= J.E;
    if (plugOn && hip === HD) { PLUG.visible = true; host.root.updateMatrixWorld(true); host.arms.R.hand.root.getWorldPosition(PLUG.position); PLUG.position.add(v3(0, 0.06, 0.02)); }
    cord(PLUG.visible);
    const h = headW();
    const C = [['you', h, host.root]];
    if (ht >= 7.45 && ht < 9.0) C.push(['the moon', Dw(WINC.x, WINC.y, -2.6), null]);
    if (ht >= 9.0 && ht < 10.05) C.push(['the list', Dw(DESK.x - 0.1, 1.7, -2.5), null]);
    if (ht >= 12.55 && ht < 14.25) C.push(['the ruler', v3(RULER.userData.hx ?? RX, RULER.position.y + (RULER.rotation.z < -0.5 ? 0.03 : 0.3), RULER.userData.hz ?? RZ), null]);
    if (day3 && FLW.visible) C.push(['the waving flower', FLW.getWorldPosition(v3()), null]);
    if (day3 && !FLW.visible) C.push(['the wallpaper', Dw(-1.0, 1.5, -2.6), null]);
    return nearest(C, cam);
  }
  // the focus goes to whichever subject is nearest the middle of the frame (during swings between two)
  function nearest(C, cam) {
    let best = null, bd = 1e9;
    for (const c of C) { const q = c[1].clone().project(cam); const d = q.z > 1 ? 1e9 : Math.hypot(q.x, q.y * 0.8); if (d < bd) { bd = d; best = c; } }
    return { focus: [best], fd: cam.position.distanceTo(best[1]) };
  }
  function updBrain(t, cam) {
    const crew = t >= J.B3;
    const dim = crew ? smooth(ramp(t, 39.9, 40.8)) : 0;
    indoor('#3a1a3a', Bp(0, 0.8, -0.5), Bp(2, 4.5, 4), lerp(2.4, 0.8, dim), 4);
    hemi.color.set('#ffe0ea'); hemi.groundColor.set('#5a2a5a'); hemi.intensity = lerp(0.9, 0.35, dim);
    BLAMP.intensity = lerp(1.5, 0.3, dim);
    // the switchboard worker: nods off on "takes naps"
    const sleep = t < J.M ? smooth(ramp(t, 17.36, 17.8)) : 0;
    W1.head.rotation.x = 0.22 * sleep + (sleep > 0.9 ? 0.05 * Math.sin(t * 3) : 0); W1.eyes.forEach((e) => e.scale.set(1, lerp(1, 0.12, sleep), 1));
    W1.arms.forEach((a, i) => { a.rotation.x = -0.9 + 0.7 * sleep + (sleep < 0.5 ? 0.25 * Math.sin(t * 14 + i * 2) : 0); });
    LEDS.forEach(([m, ph]) => { m.material.emissiveIntensity = t < J.M ? (sleep > 0.5 ? 0.15 : 0.6 + 0.5 * Math.sin(t * 8 + ph)) : crew ? 0.3 : 0.6 + 0.5 * Math.sin(t * 8 + ph); });
    W1.g.visible = !crew;
    // the TODAY cabinet: papers overflow; SAVE greys out; papers blow away
    const cab = t >= J.B2 && t < J.W;
    const grey = cab ? smooth(ramp(t, 26.47, 26.7)) : 0;
    btnM.color.set('#ff3b4e').lerp(new THREE.Color('#7a7f88'), grey); btnM.emissiveIntensity = 0.4 * (1 - grey);
    BTN.position.y = 0.9 - (cab ? 0.04 * pop(t, 26.47, 0.2) * (1 - grey * 0.5) : 0);
    const blow = cab ? Math.max(0, t - 27.43) : 0;
    PAP.forEach((q, i) => {
      q.p.visible = cab && t > 24.07 + q.d * 1.2;
      if (!q.p.visible) return;
      const u = clamp((t - 24.07 - q.d * 1.2) / 0.8, 0, 1);
      const base = v3(CAB.x + Math.cos(q.a) * 0.25 * u, 1.38 + q.h * 0.5 * u + 0.05 * Math.sin(t * 3 + q.a), CAB.z + Math.sin(q.a) * 0.15 * u);
      base.x += blow * (0.6 + q.s * 1.2); base.y += blow * (0.9 + q.h) - 0.4 * blow * blow; base.z += blow * (0.8 + q.s * 1.2);
      q.p.position.copy(base);
      q.p.rotation.set(q.a + t * (0.5 + blow * 3), q.h * 2 + blow * 4, q.s);
    });
    // the cleaning crew
    W2.g.visible = W3.g.visible = crew;
    BROOMS.forEach((b) => { b.visible = crew; });
    [W2, W3].forEach((w, i) => { w.arms[1].rotation.x = -0.4 + 0.45 * Math.sin(t * 6 + i * 1.7); w.arms[0].rotation.x = -0.4 + 0.45 * Math.sin(t * 6 + i * 1.7); w.g.rotation.y = 0.4 * Math.sin(t * 1.5 + i) + (i ? -0.5 : 0.5); w.head.rotation.x = 0.1; });
    DUST.forEach(([d, r]) => { d.visible = crew; if (crew) { const k = smooth(ramp(t, 38.4 + r * 1.6, 39.2 + r * 1.6)); d.scale.setScalar(Math.max(0.001, 1 - k)); d.position.x = (r - 0.5) * 1.2 * (1 - k); } });
    if (t < J.M) return nearest([['worker', Bp(0.45, 0.72, -0.4), W1.g]], cam);
    if (cab) return nearest([['cabinet', Bp(-1.65, 1.15, -0.5), null], ['SAVE button', Bp(1.6, 0.97, -0.7), null], ['papers', Bp(-1.2, 1.55, -0.2), null]], cam);
    return nearest([['crew', Bp(0.3, 0.72, 0.1), W3.g]], cam);
  }
  function updFair(t, cam) {
    indoor('#e9e1cf', Fp(0, 1, -1.2), Fp(1.5, 4, 3), 2.4, 3);
    hemi.intensity = 0.9;
    BULBS.forEach((b, i) => { b.material.emissiveIntensity = 1.0 + 0.4 * Math.sin(t * 4 + i); });
    const rb = pop(t, 36.6, 0.3); RIB.scale.setScalar(Math.max(0.001, 0.6 + 0.4 * rb)); RIB.rotation.z = t > 36.6 ? Math.max(0, 1 - (t - 36.6) / 0.8) * Math.PI * 4 * (1 - (t - 36.6) / 0.8) : 0;
    const tp = pop(t, 37.51, 0.3); TROPHY.scale.setScalar(Math.max(0.001, tp)); TROPHY.visible = tp > 0.01; TROPHY.rotation.y = t * 0.8;
    return nearest([['the board', Fp(0, 1.15, -1.3), null], ['the ribbon', Fp(0.42, 1.5, -1.25), null]].concat(t >= 37.45 ? [['the trophy', Fp(-0.75, 1.0, -0.95), null]] : []), cam);
  }

  function update(t, camera) {
    const set = setOf(t >= J.LP ? t - DUR : t);
    for (const k in SETS) SETS[k].visible = k === set;
    host.root.visible = false; PLUG.visible = false; HMUG.visible = false;
    camera.updateMatrixWorld(true);
    const r = set === 'D' ? updRoom(t, camera) : set === 'B' ? updBrain(t, camera) : updFair(t, camera);
    if (set !== 'D') cord(false);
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
    [14.89, 16.5, '≈ 24 h AWAKE = REACTIONS LIKE 0.10 % ALCOHOL', 'bad', { px: 44, sub: 'THE DRINK-DRIVE LIMIT IS 0.08 % (US, UK)' }],
    [19.3, 21.1, 'MICROSLEEP: A FEW SECONDS', 'fact', { px: 54, sub: 'CAN HAPPEN WITH YOUR EYES OPEN' }],
    [25.15, 27.3, 'SLEEP HELPS STORE MEMORIES', 'ok', { check: true, px: 52 }],
    [30.9, 32.8, 'HALLUCINATIONS: COMMON AFTER ~2–3 DAYS AWAKE', 'bad', { px: 42 }],
    [34.02, 36.4, '264 HOURS ≈ 11 DAYS (1964)', 'fact', { px: 56, sub: 'A SCHOOL SCIENCE-FAIR PROJECT · EXPERTS: DON\'T TRY IT' }],
    [39.34, 41.0, 'SLEEP CLEARS BRAIN WASTE', 'ok', { check: true, px: 54, sub: 'SEEN IN MICE' }],
  ];
  const HUD = { cam: null };
  const proj = (p, W, H) => { const q = p.clone().project(HUD.cam); return [(q.x * 0.5 + 0.5) * W, (-q.y * 0.5 + 0.5) * H]; };
  const chip = (g, W, H, t, t0, t1, text, col) => { if (t < t0 || t > t1 + 0.2) return; const s = pop(t, t0, 0.22) * (1 - smooth(ramp(t, t1, t1 + 0.2))); g.save(); g.translate(W / 2, H * 0.395); g.scale(s, s); g.rotate(-0.03); g.font = FONT(58); const tw = g.measureText(text).width; g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 20; rr(g, -tw / 2 - 34, -46, tw + 68, 92, 22); g.fillStyle = col; g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 3); g.restore(); };
  function overlay(g, t, W, H) {
    const Y = H * 0.265;
    if (t < 3.5) {
      const a = 1 - smooth(ramp(t, 3.2, 3.5)); g.save(); g.globalAlpha = a; g.font = FONT(30); const s = 'CARTOON HOUSE. REAL BRAIN FACTS.'; const tw2 = g.measureText(s).width;
      rr(g, 36, 676, tw2 + 44, 56, 28); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fill(); g.fillStyle = '#ffd23a'; g.textBaseline = 'middle'; g.fillText(s, 58, 705); g.restore();
    }
    // the hours dial: 16 -> 24 hours awake
    if (t > 4.07 && t < 7.4) {
      const s = pop(t, 4.07, 0.25) * (1 - smooth(ramp(t, 7.2, 7.4))), k = smooth(ramp(t, 4.9, 6.1)), hrs = 16 + 8 * k; const x = W * 0.76, y = H * 0.33, r = 110;
      g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = 'rgba(0,0,0,0.6)'; g.beginPath(); g.arc(0, 0, r + 16, 0, 7); g.fill();
      g.fillStyle = k > 0.98 ? '#1fbf6a' : '#ffd23a'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + hrs / 24 * Math.PI * 2); g.fill();
      g.lineWidth = 8; g.strokeStyle = '#fff'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.font = FONT(64); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${Math.round(hrs)} h`, 0, 0);
      g.font = FONT(32); g.fillText('AWAKE A DAY', 0, r + 50); g.restore();
    }
    // day chips
    chip(g, W, H, t, 7.51, 10.9, 'NIGHT 1 🌙', '#2b55c2'); chip(g, W, H, t, 11.7, 12.9, 'NEXT MORNING ☀️', '#f2a23a');
    chip(g, W, H, t, 21.26, 23.9, 'DAY 2', '#f2a23a'); chip(g, W, H, t, 28.15, 29.9, 'DAY 3', '#e8483b');
    // the reaction meter
    if (t > 14.39 && t < 16.55) {
      const s = pop(t, 14.39, 0.25) * (1 - smooth(ramp(t, 16.35, 16.55))), k = smooth(ramp(t, 14.6, 15.6)); const x = W / 2, y = H * 0.6, r = 170;
      g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = 'rgba(0,0,0,0.6)'; rr(g, -r - 40, -r - 40, 2 * r + 80, r + 110, 30); g.fill();
      const segs = [['#1fbf6a', 0, 0.33], ['#ffd23a', 0.33, 0.66], ['#ff3b4e', 0.66, 1]]; for (const [c, a0, a1] of segs) { g.strokeStyle = c; g.lineWidth = 40; g.beginPath(); g.arc(0, 0, r - 20, Math.PI + a0 * Math.PI, Math.PI + a1 * Math.PI); g.stroke(); }
      const a = Math.PI + (0.12 + 0.76 * k + 0.03 * Math.sin(t * 20) * k) * Math.PI; g.strokeStyle = '#fff'; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * (r - 30), Math.sin(a) * (r - 30)); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill(); g.font = FONT(40); g.textAlign = 'center'; g.fillText('REACTIONS', 0, 52); g.restore();
    }
    // ZZZ over the sleeping worker
    if (t > 17.7 && t < J.M && HUD.cam) {
      W1.g.updateMatrixWorld(true); const [x, y] = proj(W1.head.localToWorld(v3(0.1, 0.2, 0)), W, H);
      g.save(); g.fillStyle = '#fff'; g.strokeStyle = '#2b55c2'; g.lineWidth = 10; g.textAlign = 'center';
      for (let i = 0; i < 3; i++) { const u = ((t - 17.7) * 0.9 + i / 3) % 1; g.globalAlpha = Math.sin(u * Math.PI); g.font = FONT(50 + 30 * u); g.strokeText('Z', x + 40 + u * 120, y - u * 220); g.fillText('Z', x + 40 + u * 120, y - u * 220); }
      g.restore();
    }
    // the second microsleep: a quick blink to black
    if (t > 20.5 && t < 20.85) { const a = Math.sin(clamp((t - 20.5) / 0.3, 0, 1) * Math.PI); g.save(); g.fillStyle = `rgba(6,5,4,${0.92 * a})`; g.fillRect(0, 0, W, H); g.restore(); }
    for (const [t0, t1, text, sty, o] of TAGS) {
      if (t < t0 || t > t1 + 0.2) continue;
      pillTag(g, W, W / 2, o && o.y ? H * o.y : Y, text, sty, pop(t, t0) * (1 - smooth(ramp(t, t1, t1 + 0.2))), o || {});
    }
  }
  const update2 = (t, camera) => { HUD.cam = camera; return update(t, camera); };

  scene.updateMatrixWorld(true);
  return {
    scene, camRaw, update: update2, overlay,
    exposure: (t) => { const ht = t >= J.LP ? t - DUR : t; const s = setOf(ht); return s === 'D' && (ht < J.R || ht >= J.E) ? 0.95 : 1.0; },
    bloom: () => [1.3, 0.3, 0.5],
    post: (t) => { const ht = t >= J.LP ? t - DUR : t; const s = setOf(ht); return { thermal: 0, warp: 0, glare: 0, sat: s === 'D' && ht >= J.W && ht < J.F ? 1.15 : 1.05, aperture: s === 'D' ? 0.0016 : 0.0012 }; },
    vignette: 0.22,
    title: { lines: ['WHAT IF I STOPPED', 'SLEEPING', 'TO GET MORE DONE?'], hi: ['SLEEPING'], hold: 2.2, out: 0.4 },
    cta: { lines: ['WHAT WOULD YOU DO', 'WITH 8 EXTRA HOURS? 👇'], t0: 41.3, t1: DUR - 0.3 },
    hilite: new Set(['NEVER', 'SLEEPING', 'GENIUS', 'EIGHT', 'EXTRA', 'HOURS', 'PRODUCTIVE', 'NIGHT', 'COFFEE', 'UNSTOPPABLE', 'MORNING', 'REACTIONS', 'SLOWER', 'DRINK-DRIVE', 'LIMIT', 'BRAIN', 'NAPS', 'MICROSLEEPS', 'SECONDS', 'EYES', 'OPEN', 'TWO', 'WHY', 'MEMORIES', 'SLEEP', 'SAVING', 'THREE', 'WALLPAPER', 'WAVING', 'TWIST', 'RECORD', 'ELEVEN', 'DAYS', 'TEENAGER', 'SCIENCE', 'FAIR', 'WASTED', 'MAINTENANCE', 'STILL', 'TONIGHT']),
  };
}
