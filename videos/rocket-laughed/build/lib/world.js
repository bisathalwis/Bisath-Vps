// "They Laughed at His Rocket": episode 17, the first "They Laughed" story (videos/_style/laughed-at-style.md).
// The host (the creator's own 3D character, look unchanged) is the loudest mocker. The professor (the real story's hero,
// Robert Goddard) is a GENERIC cartoon figure in a brown suit and hat, kept small / from behind: never a likeness.
// Places, joined only by whip smears and white flashes (no hard cuts):
//   F  a farm field (dusk at frame 1 and the end, daylight for 1926 / 1929): the pipe rocket in its stand, the professor,
//      you, your growing pile of newspapers, a picnic table (the ladle gag), a cabbage patch, two houses, a road
//   B  a bright science room: you let go of a balloon
//   S  space: a little rocket pushes on its own flame, with no air around it
//   D  a desert with mesas: rockets climb higher and higher
//   A  a launch pad: a giant plain white rocket (no flags, no logos) lifts off toward the Moon
// Everything is a pure function of t.
//
// time map (events.json: your approved voice, 63.54 s, loops)
//   0.00 F  frame 1 (dusk): the professor points at the Moon by his rocket; you laugh in the front .......... whip 5.55
//   5.55 F  you, laughing loudest; "No air? Then what does it push on?" (you push on nothing) .............. whip 9.62
//   9.62 F  your newspaper: "...ladled out daily in high schools" ............................................ whip 12.45
//  12.45 F  the giant ladle pours HIGH SCHOOL letters into a bowl ............................................. white 15.75
//  15.75 B  "But you see": you let go of a balloon (slow-mo); air one way, balloon the other ................... whip 22.89
//  22.89 S  a little rocket in space: flame back, rocket forward; WORKS IN SPACE ................................ whip 26.50
//  26.50 F  1926 (day): the rocket lights up; flies 2.5 s (30.62 .. 33.12) into the cabbages .................. whip 33.72
//  33.72 F  you hold up a cabbage, laughing even harder ........................................................ whip 36.76
//  36.76 F  1929: a bigger rocket, BOOM ........................................................................ whip 38.84
//  38.84 F  the houses light up; a police car rolls in .......................................................... whip 40.22
//  40.22 F  the empty stand: BANNED ............................................................................. whip 42.16
//  42.16 F  "Banned! Told you!" (you, fist up, by the pile) ..................................................... white 43.73
//  43.73 D  the desert: three rockets, each higher ............................................................. white 47.94
//  47.94 A  July 1969: the giant rocket lifts off (slow-mo) and heads for the Moon ............................. whip 53.55
//  53.55 F  dusk: a little printed slip flutters down onto your pile: A CORRECTION; 49 years late; the pile tips
//           over; "Would you have laughed at him too?"; whip 63.38 = frame 1
import * as THREE from 'three';
import { v3, lerp, smooth, smoother, ramp, mulberry, std, mesh, noOcclude, clamp, canvasTex } from './core.js';
import { makeHuman, exprAt, PRESETS } from './human.js';
import { physSky, envFromSky, sunColour, surfaceMaps, surfaceMat, fieldMaps, sandMaps, scrubMaps, concreteMaps, makeGrassField, treeline, makeFarmhouse, makeOldCar, letterBlock, smokePuff, makeFlame, starfield, makePlanet, makeMesa, makeRock, makeScrub, latticeTower, makeClassroom, rocketSkin } from './realworld.js';
import { idle, saccade, armsJitter, filterArms, laughAt } from './alive.js';
import { fbm } from './real.js';
import { woodTex } from './core.js';

// ---------------------------------------------------------------- timeline
const J = { Y: 5.55, N: 9.62, K: 12.45, B: 15.75, S: 22.89, F26: 26.50, CB: 33.72, F29: 36.76, HS: 38.84, BN: 40.22, TY: 42.16, D: 43.73, A: 47.94, E: 53.55, LP: 63.38 };
const SJ = [
  { t: J.Y, kind: 'whip', dir: 0 },                 // -> you, laughing loudest
  { t: J.N, kind: 'whip', dir: Math.PI / 2 },       // -> the newspaper
  { t: J.K, kind: 'whip', dir: 0 },                 // -> the ladle
  { t: J.B, kind: 'white', pre: 0.2, post: 0.3 },   // "But you see," -> the balloon room
  { t: J.S, kind: 'whip', dir: 0 },                 // -> space
  { t: J.F26, kind: 'whip', dir: Math.PI / 2 },     // -> 1926, the field
  { t: J.CB, kind: 'whip', dir: 0 },                // -> you with the cabbage
  { t: J.F29, kind: 'whip', dir: 0 },               // -> 1929, the bigger rocket
  { t: J.HS, kind: 'whip', dir: 0 },                // -> the houses + the police car
  { t: J.BN, kind: 'whip', dir: 0 },                // -> the empty stand: BANNED
  { t: J.TY, kind: 'whip', dir: 0 },                // -> "Banned! Told you!"
  { t: J.D, kind: 'white', pre: 0.2, post: 0.3 },   // -> the desert
  { t: J.A, kind: 'white', pre: 0.2, post: 0.3 },   // -> July 1969
  { t: J.E, kind: 'whip', dir: Math.PI / 2 },       // -> the slip and your pile
  { t: J.LP, kind: 'whip', dir: 0 },                // the question -> frame 1 (the loop)
];
export const JOINS = [];
export const BEATS = [
  [0.0, 'frame 1: dusk, the professor points at the Moon, you laugh'], [1.34, 'push in on "rocket"'], [2.38, '"fly"'], [3.62, '"no air"'], [4.46, 'drift'],
  [5.55, 'whip: you laughing'], [5.9, 'the newspaper pile grows'], [7.15, '"No air?" you push on nothing'], [8.69, '"push"'],
  [9.62, 'whip: your newspaper'], [10.08, '1920 tag'], [11.49, 'push in on the line'], [12.45, 'whip: the giant ladle'], [12.6, 'letters pour'], [13.53, 'more letters'], [14.69, 'the bowl fills'],
  [15.75, 'white flash: the balloon room'], [16.78, 'you hold a balloon'], [17.52, 'push'], [18.95, 'let go (slow-mo)'], [19.95, 'AIR arrow'], [20.6, 'speed back up'], [21.83, 'BALLOON arrow'], [22.45, 'it zooms off'],
  [22.89, 'whip: space, the little rocket'], [24.33, 'flame'], [25.47, 'WORKS IN SPACE'],
  [26.5, 'whip: 1926, daylight field'], [26.68, '1926 tag'], [28.0, 'the rocket lights'], [29.32, 'smoke'], [30.62, 'lift-off'], [31.62, 'the timer'], [32.4, 'it arcs down'], [33.12, 'into the cabbages: 2.5 s'],
  [33.72, 'whip: you hold up a cabbage'], [35.36, 'laughing harder; the pile grows'],
  [36.76, 'whip: 1929, a bigger rocket'], [37.24, '1929 tag'], [38.26, 'BOOM'], [38.84, 'whip: the houses light up'], [39.3, 'the police car rolls in'], [39.64, 'bell'],
  [40.22, 'whip: the empty stand'], [40.81, 'BANNED stamp'], [42.16, 'whip: you, fist up'], [42.34, 'the pile grows again'],
  [43.73, 'white flash: the desert'], [44.3, 'NEW MEXICO tag'], [45.15, 'rocket 1'], [45.99, 'rocket 2, higher'], [46.93, 'rocket 3, higher still'],
  [47.94, 'white flash: July 1969, the giant rocket'], [48.39, 'JULY 1969 tag'], [50.21, 'lift-off (slow-mo)'], [51.8, 'speed back up'], [52.88, 'toward the Moon'],
  [53.55, 'whip: dusk, you and your pile'], [54.0, 'a slip flutters down'], [55.64, 'it lands: A CORRECTION'], [57.05, 'you read it'], [59.36, '"error"'],
  [60.52, 'Forty-nine years late: 49 YEARS tag'], [60.7, 'the pile tips over'], [62.04, 'you look at the camera; the question'], [63.38, 'whip to frame 1'],
];
const O = { F: v3(0, 0, 0), B: v3(3000, 0, 0), S: v3(-3000, 0, 0), D: v3(0, 0, 3000), A: v3(0, 0, -3000) };
const setOf = (t) => (t < J.B ? 'F' : t < J.S ? 'B' : t < J.F26 ? 'S' : t < J.D ? 'F' : t < J.A ? 'D' : t < J.E ? 'A' : 'F');
const D2R = Math.PI / 180;
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
// slow-mo: the balloon release (18.95 .. 20.6 at 0.35x) and the giant lift-off (50.21 .. 51.8 at 0.3x)
const BX = (t) => { const d = Math.max(0, wt(t) - wt(18.95)); return 0.45 * d * d + 0.25 * d; };
const RATES = [[-99, 1], [18.95, 0.35], [20.6, 1], [50.21, 0.3], [51.8, 1]];
function wt(t) {
  let w = 0;
  for (let i = 0; i < RATES.length; i++) {
    const a = Math.max(0, RATES[i][0]), b = i + 1 < RATES.length ? RATES[i + 1][0] : 1e9;
    if (t <= a) break;
    w += (Math.min(t, b) - a) * RATES[i][1];
  }
  return t < 0 ? t : w;
}
// the 1926 flight: 2.5 s, exactly the voice's "two and a half seconds"
const FL0 = 30.62, FL1 = 33.12;

// ---------------------------------------------------------------- textures
const textTex = (w, h, bg, fg, lines, px) => canvasTex(w, h, (g) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } else g.clearRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach(([s, y, p, c]) => { g.font = `900 ${p || px}px Inter`; if (c) g.fillStyle = c; g.fillText(s, w / 2, y * h); g.fillStyle = fg; }); });
const fieldTex = () => canvasTex(512, 512, (g, w, h) => {
  const r = mulberry(5); g.fillStyle = '#7cae4c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) { g.fillStyle = r() > 0.5 ? 'rgba(50,110,30,0.45)' : 'rgba(190,220,120,0.4)'; g.fillRect(r() * w, r() * h, 2, 7); }
  for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(250,252,255,0.85)'; g.beginPath(); g.ellipse(r() * w, r() * h, 18 + 30 * r(), 8 + 14 * r(), r() * 3, 0, 7); g.fill(); }   // old snow patches (March)
}, { repeat: [14, 14] });
const sandTex = () => canvasTex(512, 512, (g, w, h) => { const r = mulberry(8); g.fillStyle = '#e8b878'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1600; i++) { g.fillStyle = r() > 0.5 ? 'rgba(170,110,60,0.25)' : 'rgba(255,230,180,0.35)'; g.fillRect(r() * w, r() * h, 3, 2); } }, { repeat: [20, 20] });
const padTex = () => canvasTex(512, 512, (g, w, h) => { const r = mulberry(12); g.fillStyle = '#b8b4ac'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${0.05 * r()})`; g.fillRect(r() * w, r() * h, 4, 4); } g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); } }, { repeat: [10, 10] });
// your newspaper: a made-up masthead (no real paper's name); the one quoted line is real (13 Jan 1920)
const paperTex = () => canvasTex(720, 1000, (g, w, h) => {
  g.fillStyle = '#f2ead8'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1d1a16'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 64px Georgia, serif'; g.fillText('THE DAILY OPINION', w / 2, 70);
  g.fillRect(30, 115, w - 60, 5); g.font = '700 26px Georgia, serif'; g.fillText('JANUARY 13, 1920', w / 2, 142); g.fillRect(30, 162, w - 60, 3);
  g.font = '900 58px Georgia, serif'; g.fillText('TOPICS OF THE DAY', w / 2, 225);
  const r = mulberry(3); g.fillStyle = 'rgba(30,26,22,0.5)';
  for (let c = 0; c < 2; c++) for (let i = 0; i < 26; i++) { if (c === 0 && i > 8 && i < 15) continue; g.fillRect(40 + c * 330, 290 + i * 26, 270 * (0.7 + 0.3 * r()), 9); }
  g.fillStyle = '#fff1a0'; g.fillRect(36, 515, 300, 158);
  g.fillStyle = '#1d1a16'; g.font = '900 30px Georgia, serif'; g.textAlign = 'left';
  ['"...the knowledge', 'ladled out daily', 'in high schools."'].forEach((s, i) => g.fillText(s, 50, 552 + i * 46));
});
const slipTex = () => textTex(512, 300, '#f2ead8', '#1d1a16', [['A CORRECTION', 0.36, 74], ['JULY 17, 1969', 0.7, 40]], 60);
const letterTex = (ch) => textTex(128, 128, '#ffd23a', '#1d2433', [[ch, 0.54]], 96);
const roomTex = () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#ffe4c8'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.4)'; for (let i = 0; i < 8; i++) g.fillRect(i * 64, 0, 28, h); }, { repeat: [4, 2] });
const arrowTex = (label, col, left) => canvasTex(512, 200, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.fillStyle = col; g.strokeStyle = '#ffffff'; g.lineWidth = 10; g.lineJoin = 'round';
  g.beginPath(); if (left) { g.moveTo(20, 100); g.lineTo(150, 20); g.lineTo(150, 65); g.lineTo(490, 65); g.lineTo(490, 135); g.lineTo(150, 135); g.lineTo(150, 180); } else { g.moveTo(492, 100); g.lineTo(362, 20); g.lineTo(362, 65); g.lineTo(22, 65); g.lineTo(22, 135); g.lineTo(362, 135); g.lineTo(362, 180); }
  g.closePath(); g.stroke(); g.fill();
  g.fillStyle = '#1d2433'; g.font = '900 54px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, left ? 310 : 200, 102);
});

// ---------------------------------------------------------------- props
// a slim liquid-fuel rocket (space shot and the desert): brushed aluminium body, steel nose, fins, a motor at the tail
let _alu = null;
const aluMat = () => _alu || (_alu = new THREE.MeshPhysicalMaterial({ color: '#d4d7db', metalness: 0.5, roughness: 0.38, clearcoat: 0.3, ...(() => { const m = surfaceMaps({ N: 256, rep: 1, seed: 5, strength: 1.5, height: (x, y) => fbm(x / 1.0, y / 40, 2, 5) * 0.6 + ((y % 64) < 1.5 ? 0 : 0.4), palette: (h) => [205 + 30 * h, 207 + 30 * h, 212 + 30 * h], rough: (h) => 0.25 + 0.2 * (1 - h) }); return { map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap }; })() }));
function makePipeRocket(s = 1) {
  const g = new THREE.Group();
  const red = new THREE.MeshPhysicalMaterial({ color: '#8e2a22', roughness: 0.45, clearcoat: 0.5 }), steel = new THREE.MeshStandardMaterial({ color: '#3a3d42', metalness: 0.85, roughness: 0.35 });
  mesh(g, new THREE.CylinderGeometry(0.06 * s, 0.06 * s, 0.75 * s, 32), aluMat(), [0, 0.375 * s, 0]);
  mesh(g, new THREE.ConeGeometry(0.06 * s, 0.18 * s, 32), red, [0, 0.84 * s, 0]);
  for (let i = 0; i < 3; i++) { const f = mesh(g, new THREE.BoxGeometry(0.006 * s, 0.14 * s, 0.1 * s), red, [Math.cos(i * 2.094) * 0.08 * s, 0.07 * s, Math.sin(i * 2.094) * 0.08 * s]); f.rotation.y = -i * 2.094; }
  for (const y of [0.2, 0.55]) mesh(g, new THREE.CylinderGeometry(0.0615 * s, 0.0615 * s, 0.01 * s, 32), steel, [0, y * s, 0]);
  mesh(g, new THREE.CylinderGeometry(0.035 * s, 0.05 * s, 0.06 * s, 24), steel, [0, -0.02 * s, 0]);
  const flame = new THREE.Group(); flame.position.y = -0.05 * s; g.add(flame);
  const fl = makeFlame(0.4 * s, 0.1 * s); flame.add(fl);
  return { g, flame, fm: fl };
}
// Goddard's 1926 design, as in the photos: the motor sits on TOP, fed by two long pipes from the tanks at the bottom,
// with a cone shield over the tanks; the flame points down between the pipes
function makeGoddard(s = 1) {
  const g = new THREE.Group();
  const pipe = new THREE.MeshStandardMaterial({ color: '#b8bcc2', metalness: 0.9, roughness: 0.3 });
  const tank = new THREE.MeshStandardMaterial({ color: '#9aa0a6', metalness: 0.8, roughness: 0.35 });
  const brass = new THREE.MeshStandardMaterial({ color: '#b08d57', metalness: 0.9, roughness: 0.3 });
  for (const x of [-1, 1]) mesh(g, new THREE.CylinderGeometry(0.008 * s, 0.008 * s, 0.62 * s, 10), pipe, [x * 0.035 * s, 0.5 * s, 0]);
  mesh(g, new THREE.CylinderGeometry(0.03 * s, 0.03 * s, 0.13 * s, 20), tank, [0, 0.08 * s, 0]);
  mesh(g, new THREE.CylinderGeometry(0.03 * s, 0.03 * s, 0.11 * s, 20), tank, [0, 0.21 * s, 0]);
  mesh(g, new THREE.ConeGeometry(0.045 * s, 0.07 * s, 20), tank, [0, 0.3 * s, 0]);
  mesh(g, new THREE.CylinderGeometry(0.022 * s, 0.022 * s, 0.07 * s, 18), brass, [0, 0.86 * s, 0]);
  mesh(g, new THREE.ConeGeometry(0.02 * s, 0.05 * s, 18), brass, [0, 0.81 * s, 0]).rotation.x = Math.PI;
  mesh(g, new THREE.CylinderGeometry(0.004 * s, 0.004 * s, 0.09 * s, 6), pipe, [0, 0.93 * s, 0]);
  const flame = new THREE.Group(); flame.position.y = 0.785 * s; g.add(flame);
  const fl = makeFlame(0.3 * s, 0.06 * s); flame.add(fl);
  return { g, flame, fm: fl };
}
function makeStand(s = 1) {
  const g = new THREE.Group(); const pm = new THREE.MeshStandardMaterial({ color: '#5a5e64', metalness: 0.85, roughness: 0.45 });
  for (const [x, z] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) { const p = mesh(g, new THREE.CylinderGeometry(0.018, 0.018, 1.9 * s, 8), pm, [x * 0.55, 0.95 * s, z * 0.55]); p.rotation.set(-z * 0.18, 0, x * 0.18); }
  for (const y of [0.5, 1.2]) mesh(g, new THREE.TorusGeometry(0.17 - y * 0.05, 0.012, 6, 20).rotateX(Math.PI / 2), pm, [0, y * s, 0]);
  return g;
}
function makeHouse(color) {
  const g = new THREE.Group(); const wall = std(color, { roughness: 0.85 });
  mesh(g, new THREE.BoxGeometry(3, 2.2, 2.6), wall, [0, 1.1, 0]);
  mesh(g, new THREE.ConeGeometry(2.4, 1.3, 4).rotateY(Math.PI / 4), std('#7a3e32', { roughness: 0.8 }), [0, 2.85, 0]);
  const win = new THREE.MeshStandardMaterial({ color: '#2a3048', emissive: '#ffc860', emissiveIntensity: 0, roughness: 0.3 });
  for (const x of [-0.8, 0.8]) mesh(g, new THREE.BoxGeometry(0.6, 0.6, 0.05), win, [x, 1.35, 1.31], { cast: false });
  mesh(g, new THREE.BoxGeometry(0.55, 1.0, 0.05), std('#5a3a22'), [0, 0.5, 1.31], { cast: false });
  return { g, win };
}
function makeGiant() {
  const g = new THREE.Group(); const sk = rocketSkin(); for (const t of Object.values(sk)) t.repeat.set(3, 4); const wh = surfaceMat(sk, { envMapIntensity: 0.9 }), bk = new THREE.MeshStandardMaterial({ color: '#16161a', roughness: 0.55 });
  mesh(g, new THREE.CylinderGeometry(1.6, 1.6, 12, 32), wh, [0, 7, 0]);
  for (let i = 0; i < 4; i++) mesh(g, new THREE.BoxGeometry(0.06, 11.6, 0.9), bk, [Math.cos(i * Math.PI / 2) * 1.6, 7, Math.sin(i * Math.PI / 2) * 1.6]).rotation.y = -i * Math.PI / 2;
  mesh(g, new THREE.CylinderGeometry(1.6, 1.6, 0.5, 32), bk, [0, 13.2, 0]);
  mesh(g, new THREE.CylinderGeometry(1.25, 1.6, 1.4, 32), wh, [0, 14.1, 0]);
  mesh(g, new THREE.CylinderGeometry(1.25, 1.25, 6, 32), wh, [0, 17.8, 0]);
  mesh(g, new THREE.CylinderGeometry(1.25, 1.25, 0.4, 32), bk, [0, 20.9, 0]);
  mesh(g, new THREE.CylinderGeometry(0.85, 1.25, 1.2, 32), wh, [0, 21.7, 0]);
  mesh(g, new THREE.CylinderGeometry(0.85, 0.85, 3.2, 32), wh, [0, 23.9, 0]);
  mesh(g, new THREE.ConeGeometry(0.85, 2.4, 32), wh, [0, 26.7, 0]);
  mesh(g, new THREE.CylinderGeometry(0.06, 0.06, 2.0, 8), std('#c8c8c8'), [0, 28.8, 0]);
  for (let i = 0; i < 4; i++) { const f = mesh(g, new THREE.BoxGeometry(0.2, 2.2, 1.4), wh, [Math.cos(i * Math.PI / 2 + 0.78) * 1.9, 1.6, Math.sin(i * Math.PI / 2 + 0.78) * 1.9]); f.rotation.y = -(i * Math.PI / 2 + 0.78); }
  for (let i = 0; i < 5; i++) mesh(g, new THREE.CylinderGeometry(0.32, 0.55, 1.0, 16), std('#3a3e46', { metalness: 0.7, roughness: 0.3 }), i === 4 ? [0, 0.6, 0] : [Math.cos(i * Math.PI / 2 + 0.78) * 0.85, 0.6, Math.sin(i * Math.PI / 2 + 0.78) * 0.85]);
  const flame = new THREE.Group(); g.add(flame);
  flame.add(makeFlame(10, 4.2));
  return { g, flame };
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
  const glow = new THREE.PointLight('#ffb23a', 0, 8, 1.5); scene.add(glow);
  const placeDir = (L, pos, tgt, ext = 4) => { L.position.copy(pos); L.target.position.copy(tgt); L.target.updateMatrixWorld(); if (L.castShadow) { Object.assign(L.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 0.5, far: 80 }); L.shadow.camera.updateProjectionMatrix(); } };
  // physical skies (sun elevation / azimuth per place) and image-based lighting from each
  const SK = {
    dusk: physSky({ elev: 3.5, az: 75, turbidity: 10, rayleigh: 2.2, mie: 0.008, g: 0.88 }),
    day: physSky({ elev: 34, az: 140, turbidity: 2.8, rayleigh: 2.0 }),
    desert: physSky({ elev: 48, az: 150, turbidity: 2.2, rayleigh: 1.8 }),
    pad: physSky({ elev: 28, az: 95, turbidity: 3, rayleigh: 1.9 }),
  };
  const ENV = { dusk: envFromSky(renderer, SK.dusk.sky, 0x2a2420), day: envFromSky(renderer, SK.day.sky, 0x4a4232), desert: envFromSky(renderer, SK.desert.sky, 0x8a6a48), pad: envFromSky(renderer, SK.pad.sky, 0x5a5a48) };
  const sunPos = (k, d = 40) => SK[k].sun.clone().multiplyScalar(d);
  scene.environment = ENV.day; scene.environmentIntensity = 0.8;

  // ================================================================ the host + the professor (generic)
  const host = makeHuman(PRESETS.host, 7); scene.add(host.root);
  const PROFP = { ...PRESETS.mA, height: 1.74, skin: '#eab896', hair: { style: 'short', color: '#4a3a2a', grey: 0.2, vol: 0.5, hairline: 0.3 }, brows: '#3a2a1a',
    outfit: { kind: 'suit', top: '#7a5a3a', shirt: '#f2ece0', pattern: '#e0d6c4', pants: '#6a4e34', shoes: '#2a1e16' } };
  const prof = makeHuman(PROFP, 23); scene.add(prof.root);
  { const hm = std('#3a2e24', { roughness: 0.8 }); mesh(prof.head, new THREE.CylinderGeometry(0.17, 0.17, 0.012, 28), hm, [0, 0.075, -0.005]); mesh(prof.head, new THREE.CylinderGeometry(0.1, 0.112, 0.1, 24), hm, [0, 0.13, -0.005]); mesh(prof.head, new THREE.CylinderGeometry(0.113, 0.113, 0.022, 24), std('#1d1a16'), [0, 0.092, -0.005]); }
  for (const H of [host, prof]) {
    H.root.rotation.order = 'YXZ';
    H.root.traverse((o) => { if (o.material && o.material.sheen !== undefined && o.material.emissive) o.material.emissive.multiplyScalar(0.25); });
    const blob = H.root.children.find((c) => c.isMesh && c.material && c.material.depthWrite === false); if (blob) blob.visible = false;
    H.update(0, {}); H.root.updateMatrixWorld(true);
  }
  // hand props: the newspaper (both hands), a cabbage, the balloon
  const PAPER = new THREE.Group(); scene.add(PAPER);
  const paperGeo = new THREE.PlaneGeometry(0.46, 0.64, 16, 16); { const pp = paperGeo.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i); pp.setZ(i, 0.025 * Math.cos(x / 0.23 * 1.4) + 0.008 * Math.sin(y * 9 + x * 4)); } paperGeo.computeVertexNormals(); }
  const PAPERM = noOcclude(mesh(PAPER, paperGeo, new THREE.MeshStandardMaterial({ map: paperTex(), color: '#ebe4d4', roughness: 0.92, side: THREE.DoubleSide }), [0, 0, 0], { cast: true })); void PAPERM;
  // a real-looking cabbage: a veined, slightly bumpy head inside curled outer leaves
  const cabMaps = surfaceMaps({ N: 256, rep: 1, seed: 27, strength: 6, height: (x, y) => { const vx = Math.abs(((x + fbm(x / 30, y / 30, 2, 27) * 40) % 64) - 32) / 32; return 0.6 + 0.4 * Math.pow(vx, 0.3) - fbm(x / 6, y / 6, 2, 28) * 0.15; }, palette: (h, n) => [120 + 70 * (1 - h) + 10 * n, 160 + 50 * (1 - h) + 10 * n, 96 + 60 * (1 - h) + 8 * n], rough: () => 0.55 });
  const cabM = new THREE.MeshPhysicalMaterial({ ...cabMaps, roughness: 1, sheen: 0.6, sheenColor: new THREE.Color('#dff0d0'), clearcoat: 0.25 });
  const cabM2 = new THREE.MeshPhysicalMaterial({ ...cabMaps, roughness: 1, sheen: 0.5, sheenColor: new THREE.Color('#cfe6c0'), color: '#a8c49a', side: THREE.DoubleSide });
  const leafGeo = (s) => { const g = new THREE.SphereGeometry(0.12 * s, 20, 12, 0, Math.PI * 0.9, 0, Math.PI * 0.55); const pp = g.attributes.position; for (let i = 0; i < pp.count; i++) { const k = 1 + 0.06 * Math.sin(pp.getX(i) * 90 + pp.getZ(i) * 60); pp.setXYZ(i, pp.getX(i) * k, pp.getY(i) * k, pp.getZ(i) * k); } g.computeVertexNormals(); return g; };
  const mkCab = (s = 1) => { const c = new THREE.Group(); const hd = mesh(c, new THREE.SphereGeometry(0.1 * s, 28, 20), cabM, [0, 0.095 * s, 0]); hd.scale.set(1, 0.92, 1); for (let i = 0; i < 6; i++) { const l = mesh(c, leafGeo(s), cabM2, [0, 0.06 * s, 0]); l.rotation.set(0.55 + (i % 2) * 0.25, i * 1.05, 0); l.scale.setScalar(1.05); } return c; };
  const CABH = mkCab(0.9); scene.add(CABH); noOcclude(CABH);
  const BAL = new THREE.Group(); scene.add(BAL);
  mesh(BAL, new THREE.SphereGeometry(0.16, 48, 32).scale(1.25, 1, 1), new THREE.MeshPhysicalMaterial({ color: '#c8202e', roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.15, sheen: 0.4, sheenColor: new THREE.Color('#ff8a8a') }), [0.04, 0, 0]);
  mesh(BAL, new THREE.ConeGeometry(0.03, 0.06, 16).rotateZ(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#a01822', roughness: 0.4, clearcoat: 0.6 }), [-0.18, 0, 0]); mesh(BAL, new THREE.TorusGeometry(0.012, 0.006, 8, 16).rotateY(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#a01822', roughness: 0.4 }), [-0.215, 0, 0]);
  noOcclude(BAL);

  function makePlacer(H) {
    const SAMP = [];
    H.root.traverse((m) => { if (!m.isMesh || !m.geometry?.attributes?.position) return; const mat = Array.isArray(m.material) ? m.material[0] : m.material; if (mat && (mat.depthWrite === false || (mat.transparent && mat.opacity < 0.5))) return; const n = Math.min(64, m.geometry.attributes.position.count), st = m.geometry.attributes.position.count / n; const idx = []; for (let k = 0; k < n; k++) idx.push(Math.floor(k * st)); SAMP.push([m, idx]); });
    const _v = v3();
    const lowest = () => { let lo = 1e9; for (const [m, idx] of SAMP) { let vis = true; for (let p = m; p; p = p.parent) if (!p.visible) { vis = false; break; } if (!vis) continue; const pa = m.geometry.attributes.position; for (const i of idx) { _v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); if (_v.y < lo) lo = _v.y; } } return lo; };
    return function place(t, { hip, yaw, floor = 0, clear = 0.002, expr, look, nod = 0, turn = 0, tilt = 0, arms, lean = 0, blink = 0, talk = 0, energy = 1, laugh = 0, still = false }) {
      // the alive layer: breathing drift, weight shifts, head drift, eye saccades, arm micro-motion (alive.js)
      const I = still ? { nod: 0, turn: 0, tilt: 0, lean: 0, yaw: 0, dx: 0, weight: 0 } : idle(t, H.seed, energy);
      const lk = look ? look.clone().add(saccade(t, H.seed, 0.035 * Math.max(0.6, look.distanceTo(H.root.position) * 0.4))) : look;
      const am = arms && !still ? armsJitter(arms, t, H.seed, energy) : arms;
      const yw = yaw + I.yaw, side = v3(Math.cos(yw), 0, -Math.sin(yw));
      for (let it = 0; it < 3; it++) {
        H.root.rotation.set(0, yw, 0);
        if (it === 0) H.root.position.set(hip.x + side.x * I.dx, floor, hip.z + side.z * I.dx);
        H.root.updateMatrixWorld(true);
        H.update(t, { expr, look: lk, talk, nod: nod + I.nod, turn: turn + I.turn, tilt: tilt + I.tilt, lean: lean + I.lean, blink, arms: am, weight: I.weight * 0.8, laugh });
        H.root.updateMatrixWorld(true);
        H.root.position.y += floor + clear - lowest() + (PP().sink ?? 0);
        H.root.updateMatrixWorld(true);
      }
      H.root.visible = true;
    };
  }
  const PP = () => (typeof window !== 'undefined' && window.__P) || {};
  host.seed = 7; prof.seed = 23;
  const placeH = makePlacer(host), placeP = makePlacer(prof);
  const headW = (H = host) => H.head.getWorldPosition(v3());
  const handW = (H, s = 'R') => { H.root.updateMatrixWorld(true); return H.arms[s].hand.root.getWorldPosition(v3()); };
  const VO = EVENTS.vo;
  const talkAt = (t) => { for (const k in VO) { const L = LINES[k]; if (!L || !L.env) continue; const s = VO[k]; if (t >= s && t < s + L.duration) return clamp(L.env[Math.min(L.env.length - 1, Math.floor((t - s) * 60))] * 1.1, 0, 1); } return 0; };
  // you only "talk" on your own quoted lines (the mocker); the storyteller voice is over the picture
  const MOCK = [[7.1, 9.5], [33.7, 34.8], [42.2, 43.5]];
  const talkYou = (t) => (MOCK.some(([a, b]) => t >= a && t < b) ? talkAt(t) : 0);
  const REST = [0.06, 0.12, 0.3, 0];
  const ARMS = {
    rest: { L: { fk: REST, grip: 0.35 }, R: { fk: REST, grip: 0.35 } },
    hips: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 } },
    belly: { L: { fk: [0.45, 0.35, 1.7, 0], grip: 0.3, spread: 1 }, R: { fk: [0.45, 0.35, 1.7, 0], grip: 0.3, spread: 1 } },
    push: { L: { fk: [1.4, 0.15, 0.3, 0], grip: 0.0, spread: 1 }, R: { fk: [1.4, 0.15, 0.3, 0], grip: 0.0, spread: 1 } },
    paper: { L: { fk: [1.05, 0.25, 1.35, 0], grip: 0.85 }, R: { fk: [1.05, 0.25, 1.35, 0], grip: 0.85 } },
    fist: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [2.5, 0.25, 0.9, 0], grip: 1.0 } },
    cab: { L: { fk: [0.45, 0.35, 1.7, 0], grip: 0.3, spread: 1 }, R: { fk: [2.3, 0.3, 0.55, 0], grip: 0.9 } },
    bal: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [1.25, 0.05, 0.35, 0], grip: 0.9 } },
    balgo: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [1.3, 0.05, 0.3, 0], grip: 0.0, spread: 1 } },
    face: { L: { fk: [1.2, 0.2, 2.2, 0], grip: 0.2, spread: 1 }, R: { fk: [1.2, 0.2, 2.2, 0], grip: 0.2, spread: 1 } },
    shrug: { L: { fk: [0.45, 0.55, 1.5, 0], grip: 0.0, spread: 1 }, R: { fk: [0.45, 0.55, 1.5, 0], grip: 0.0, spread: 1 } },
    up: { L: { fk: REST, grip: 0.35 }, R: { fk: [3.0, -0.12, 0.05, 0], grip: 0.6, point: 1 } },
  };
  const blendArms = (a, b, k) => { const o = {}; for (const s of ['L', 'R']) o[s] = { fk: a[s].fk.map((x, i) => lerp(x, b[s].fk[i], k)), grip: lerp(a[s].grip, b[s].grip, k), spread: lerp(a[s].spread || 0, b[s].spread || 0, k), point: lerp(a[s].point || 0, b[s].point || 0, k) }; return o; };

  // ================================================================ F: the farm field (Auburn, March: dry grass, the last snow)
  const FG = mk('F');
  const flF = mesh(FG, new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), surfaceMat(fieldMaps(80), { envMapIntensity: 0.7 }), [0, 0, 0]); flF.userData.ground = true;
  const DUSK = SK.dusk.sky; FG.add(DUSK);
  const DAY = SK.day.sky; FG.add(DAY);
  FG.add(makeGrassField({ count: 60000, radius: 16, centre: v3(0, 0, -1), seed: 9, avoid: [[-1.45, -1.9, 0.6], [1.12, -0.05, 0.4], [2.6, 1.4, 1.0], [-3.4, -4.9, 1.6], [0.5, 0.15, 0.3], [-0.85, -1.55, 0.3], [1.0, 0.6, 0.3]], hue: [0.1, 0.19], sat: [0.2, 0.4], lum: [0.2, 0.36], tall: 0.8 }));
  const MOONP = v3(-55, 62, -150);
  const moonTex = canvasTex(512, 512, (g, w, h) => { const img = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const m = fbm(x / 70, y / 70, 5, 3), c = fbm(x / 9, y / 9, 3, 8); const v = 200 - 70 * Math.max(0, m - 0.5) * 2.2 - 18 * c; const i = (y * w + x) * 4; img.data[i] = v; img.data[i + 1] = v - 2; img.data[i + 2] = v - 6; img.data[i + 3] = 255; } g.putImageData(img, 0, 0); });
  const MOON = mesh(FG, new THREE.SphereGeometry(5, 48, 32), new THREE.MeshBasicMaterial({ map: moonTex, color: '#fff4e0', toneMapped: false, fog: false }), [MOONP.x, MOONP.y, MOONP.z], { cast: false });
  // the frame-1 Easter egg: a thin vapour trail already rising toward the Moon (the 1969 rocket from the ending)
  const trailC = new THREE.CatmullRomCurve3([v3(-14, 3, -80), v3(-22, 14, -95), v3(-34, 30, -115), v3(-45, 46, -135)]);
  const trailTex = canvasTex(256, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,240,230,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const TRAIL = mesh(FG, new THREE.TubeGeometry(trailC, 60, 0.32, 10), new THREE.MeshBasicMaterial({ map: trailTex, color: '#ffe8d8', transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false, fog: false }), [0, 0, 0], { cast: false });
  const TRAILDOT = noOcclude(makeFlame(2.2, 1.0)); TRAILDOT.position.set(-45, 46, -135); TRAILDOT.rotation.z = 0.7; FG.add(TRAILDOT);
  // bare late-winter trees and pines around the field
  treeline(FG, { n: 140, a0: -1.6, a1: 1.6, d0: 48, d1: 80, seed: 17, pines: 0.3 });
  treeline(FG, { n: 60, a0: 1.6, a1: 4.6, d0: 40, d1: 70, seed: 29, pines: 0.4 });
  // the rocket stand + Goddard's rocket (1926) and a bigger one (1929)
  const RK = v3(-1.45, 0, -1.9);
  const STAND = makeStand(); STAND.position.copy(RK); FG.add(STAND);
  const ROCK = makeGoddard(1); FG.add(ROCK.g);
  const ROCK2 = makePipeRocket(1.5); FG.add(ROCK2.g);
  const SMOKE = []; { const r = mulberry(31); for (let i = 0; i < 16; i++) { const sp = smokePuff('#d6d2ca', 0.6); sp.position.y = -50; FG.add(sp); SMOKE.push([sp, r(), r(), r()]); } }
  // the professor's spot (back to the camera, facing his rocket and the Moon)
  const PF = v3(-0.85, 0, -1.55), YPF = Math.PI + 0.45;
  // you + your stack of newspapers
  const HF = v3(0.5, 0, 0.15), YHF = -0.3;
  const PL = v3(1.12, 0, -0.05);
  const PILE = new THREE.Group(); PILE.position.copy(PL); FG.add(PILE);
  const newsTop = canvasTex(256, 192, (g, w, h) => { const r = mulberry(4); g.fillStyle = '#e8e0cc'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(30,26,22,0.8)'; g.fillRect(14, 10, w - 28, 18); g.fillStyle = 'rgba(30,26,22,0.45)'; for (let c = 0; c < 4; c++) for (let i = 0; i < 18; i++) g.fillRect(14 + c * 58, 38 + i * 8, 50 * (0.6 + 0.4 * r()), 3); g.fillStyle = 'rgba(60,50,40,0.35)'; g.fillRect(130, 40, 100, 60); });
  const newsSide = canvasTex(128, 16, (g, w, h) => { g.fillStyle = '#e4dcc6'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(80,70,50,${0.15 + 0.1 * Math.random()})`; g.fillRect(0, y, w, 1); } });
  const nTop = new THREE.MeshStandardMaterial({ map: newsTop, roughness: 0.95 }), nSide = new THREE.MeshStandardMaterial({ map: newsSide, roughness: 0.95 });
  const PILEB = []; { const r = mulberry(44); for (let i = 0; i < 26; i++) { const b = mesh(PILE, new THREE.BoxGeometry(0.42, 0.045, 0.3), [nSide, nSide, nTop, nSide, nSide, nSide], [(r() - 0.5) * 0.05, 0.0225 + i * 0.046, (r() - 0.5) * 0.05]); b.rotation.y = (r() - 0.5) * 0.35; PILEB.push(b); } }
  const SLIP = noOcclude(mesh(FG, new THREE.PlaneGeometry(0.26, 0.15), new THREE.MeshStandardMaterial({ map: slipTex(), roughness: 0.9, side: THREE.DoubleSide }), [0, -50, 0], { cast: false }));
  // the picnic table, the bowl and the giant ladle
  const TB = v3(2.6, 0, 1.4);
  const tw = woodTex('#7a5634', { planks: 5, seams: 1, seed: 21, dark: 0.55 }); tw.anisotropy = 8;
  const woodM = new THREE.MeshStandardMaterial({ map: tw, roughness: 0.75 });
  mesh(FG, new THREE.BoxGeometry(1.4, 0.06, 0.8), woodM, [TB.x, 0.74, TB.z]);
  for (const [x, z] of [[-0.6, -0.32], [0.6, -0.32], [-0.6, 0.32], [0.6, 0.32]]) mesh(FG, new THREE.BoxGeometry(0.06, 0.72, 0.06), woodM, [TB.x + x, 0.36, TB.z + z]);
  const BOWL = mesh(FG, new THREE.SphereGeometry(0.24, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#f2efe8', roughness: 0.2, clearcoat: 1, side: THREE.DoubleSide }), [TB.x + 0.15, 1.0, TB.z], { cast: true });
  const SOUP = mesh(FG, new THREE.CircleGeometry(0.22, 40).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#c8782a', roughness: 0.15, clearcoat: 1 }), [TB.x + 0.15, 0.86, TB.z], { cast: false });
  const LADLE = new THREE.Group(); LADLE.position.set(TB.x - 0.35, 1.55, TB.z); FG.add(LADLE);
  { const lm = new THREE.MeshStandardMaterial({ color: '#c8ccd4', metalness: 1, roughness: 0.18 }); mesh(LADLE, new THREE.SphereGeometry(0.2, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c8ccd4', metalness: 1, roughness: 0.18, side: THREE.DoubleSide }), [0.3, 0, 0]); const hd = mesh(LADLE, new THREE.CylinderGeometry(0.025, 0.025, 1.0, 16), lm, [-0.18, 0.38, 0]); hd.rotation.z = 0.95; }
  const LET = 'HIGHSCHOOL'.split('').map((ch, i) => { const b = noOcclude(letterBlock(ch, i)); b.position.y = -50; FG.add(b); return b; });
  // the cabbage patch: rows in dark tilled soil
  const LAND = v3(-3.4, 0, -4.9);
  const soil = surfaceMaps({ N: 256, rep: 1, seed: 41, strength: 8, height: (x, y) => 0.5 + 0.35 * Math.sin(x / 256 * Math.PI * 2 * 6) + fbm(x / 8, y / 8, 3, 41) * 0.3, palette: (h, n) => [52 + 30 * h + 8 * n, 40 + 22 * h + 6 * n, 30 + 16 * h + 5 * n], rough: () => 0.97 });
  mesh(FG, new THREE.PlaneGeometry(3.2, 2.2).rotateX(-Math.PI / 2), surfaceMat(soil), [LAND.x - 0.0, 0.004, LAND.z - 0.0], { cast: false });
  const CABS = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const c = mkCab(1.2 + 0.15 * Math.sin(i * 3 + j)); c.position.set(LAND.x - 1.0 + i * 0.42, 0, LAND.z - 0.6 + j * 0.42); c.rotation.y = i * 1.7 + j; FG.add(c); CABS.push(c); }
  // two farmhouses (the neighbours) and a dirt road; the police car (late 1920s)
  const HOUSES = [makeFarmhouse({ base: '#e6e0d2', seed: 3 }), makeFarmhouse({ base: '#c9b89a', seed: 7, w: 6, h: 4 })];
  HOUSES.forEach((h) => h.g.scale.setScalar(0.85));
  HOUSES[0].g.position.set(5.5, 0, -9); HOUSES[0].g.rotation.y = -0.35; HOUSES[1].g.position.set(9.5, 0, -11.5); HOUSES[1].g.rotation.y = -0.5; HOUSES.forEach((h) => FG.add(h.g));
  const road = surfaceMaps({ N: 512, rep: 1, seed: 37, strength: 6, height: (x, y) => { const v = y / 512; const rut = Math.exp(-(((v - 0.3) * 14) ** 2)) + Math.exp(-(((v - 0.7) * 14) ** 2)); return 0.6 - rut * 0.35 + fbm(x / 10, y / 10, 4, 37) * 0.3; }, palette: (h, n) => [96 + 40 * h + 10 * n, 82 + 34 * h + 8 * n, 62 + 26 * h + 6 * n], rough: () => 0.95 });
  for (const t of Object.values(road)) t.repeat.set(12, 1);
  mesh(FG, new THREE.PlaneGeometry(60, 2.6).rotateX(-Math.PI / 2), surfaceMat(road), [10, 0.006, -5.2], { cast: false });
  const CAR = makeOldCar({ paint: '#121418' }); CAR.scale.setScalar(0.85); FG.add(CAR);
  const BELL = mesh(CAR, new THREE.SphereGeometry(0.13, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c8a050', metalness: 1, roughness: 0.25 }), [0.55, 1.77, 0]);
  // ================================================================ B: the classroom (the balloon)
  const BG = mk('B');
  const ROOM = makeClassroom(); BG.add(ROOM.g);
  const flB = ROOM.g.children.find((c) => c.userData.ground);
  const HB = v3(-0.9, 0, 0.0).add(O.B), YHB = 1.05;
  const AIRA = noOcclude(mesh(BG, new THREE.PlaneGeometry(0.62, 0.24), new THREE.MeshBasicMaterial({ map: arrowTex('AIR', '#7fe0ff', true), transparent: true, depthTest: false }), [0, -50, 0], { cast: false }));
  const BALA = noOcclude(mesh(BG, new THREE.PlaneGeometry(0.62, 0.24), new THREE.MeshBasicMaterial({ map: arrowTex('BALLOON', '#ffd23a', false), transparent: true, depthTest: false }), [0, -50, 0], { cast: false }));
  AIRA.renderOrder = BALA.renderOrder = 10;
  const PUFF = []; for (let i = 0; i < 14; i++) { const sp = smokePuff('#eef6ff', 0.22); sp.position.y = -50; BG.add(sp); PUFF.push(sp); }
  // ================================================================ S: space
  const SG = mk('S');
  starfield(SG, { n: 6000, r0: 400, r1: 600 });
  const PLANET = makePlanet(14, 3); PLANET.position.set(-10, -22, -30); SG.add(PLANET);
  const SUNS = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.08, 'rgba(255,248,230,0.9)'); gr.addColorStop(0.3, 'rgba(255,220,170,0.15)'); gr.addColorStop(1, 'rgba(255,200,150,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
  SUNS.scale.setScalar(90); SUNS.position.set(260, 140, -320); SUNS.userData.noOcclude = true; SG.add(SUNS);
  const SROCK = makePipeRocket(2.2); SG.add(SROCK.g); SROCK.g.rotation.z = -Math.PI / 2;
  const PUSHA = noOcclude(mesh(SG, new THREE.PlaneGeometry(0.9, 0.35), new THREE.MeshBasicMaterial({ map: arrowTex('FIRE', '#ffb23a', true), transparent: true, depthTest: false }), [0, -50, 0], { cast: false }));
  const GOA = noOcclude(mesh(SG, new THREE.PlaneGeometry(0.9, 0.35), new THREE.MeshBasicMaterial({ map: arrowTex('ROCKET', '#ffd23a', false), transparent: true, depthTest: false }), [0, -50, 0], { cast: false }));
  PUSHA.renderOrder = GOA.renderOrder = 10;
  const SPUFF = []; for (let i = 0; i < 14; i++) { const sp = smokePuff('#ffb060', 0.5); sp.material.blending = THREE.AdditiveBlending; sp.material.toneMapped = false; sp.position.y = -50; SG.add(sp); SPUFF.push(sp); }
  // ================================================================ D: the desert (Roswell, New Mexico)
  const DG = mk('D');
  const flD = mesh(DG, new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), surfaceMat(sandMaps(90), { envMapIntensity: 0.6 }), [0, 0, 0]); flD.userData.ground = true;
  DG.add(SK.desert.sky);
  { const r = mulberry(81); for (let i = 0; i < 11; i++) { const a = -1.1 + i * 0.22 + r() * 0.05, d = 80 + r() * 60, w = 8 + r() * 14, h = 8 + r() * 14; const m = makeMesa(w, h, i + 3); m.position.x = Math.sin(a) * d; m.position.z = -Math.cos(a) * d; DG.add(m); } }
  { const r = mulberry(83); for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = 3 + r() * 40; const x = Math.sin(a) * d, z = -6 + Math.cos(a) * d; if (Math.hypot(x, z + 6) < 2.5) continue; const o = r() < 0.55 ? makeScrub(0.4 + r() * 0.6, i) : makeRock(0.15 + r() * 0.45, i); o.position.set(x, 0, z); o.rotation.y = r() * 6; DG.add(o); } }
  const TOWER = new THREE.Group(); TOWER.position.set(0, 0, -6); DG.add(TOWER);
  TOWER.add(noOcclude(latticeTower({ h: 8, w: 1.4, color: '#6e7278', step: 1.0, member: 0.06, top: 0.85 })));
  const DROCK = [0, 1, 2].map(() => { const r = makePipeRocket(3.2); DG.add(r.g); return r; });
  const DTRAIL = [0, 1, 2].map(() => Array.from({ length: 18 }, () => { const sp = smokePuff('#f2ece2', 0.7); sp.position.y = -50; DG.add(sp); return sp; }));
  // ================================================================ A: the launch pad (July 1969)
  const AG = mk('A');
  const flA = mesh(AG, new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), surfaceMat(scrubMaps(80)), [0, 0, 0]); flA.userData.ground = true;
  mesh(AG, new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), surfaceMat(concreteMaps(5)), [0, 0.01, -10], { cast: false });
  AG.add(SK.pad.sky);
  mesh(AG, new THREE.PlaneGeometry(1200, 300).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#2a4a5a', roughness: 0.08, metalness: 0.1, clearcoat: 1 }), [0, 0.05, -420], { cast: false });   // the ocean, far behind
  const AMOON = mesh(AG, new THREE.SphereGeometry(10, 48, 32), new THREE.MeshBasicMaterial({ map: moonTex, color: '#f4f6ff', transparent: true, opacity: 0.55, toneMapped: false, fog: false }), [-30, 150, -140], { cast: false });
  { const r = mulberry(91); for (let i = 0; i < 90; i++) { const a = r() * 6.28, d = 30 + 60 * r(); const o = makeScrub(0.8 + r() * 1.4, 200 + i); o.position.set(Math.sin(a) * d, 0, -10 + Math.cos(a) * d); DG && AG.add(o); } }
  const GIANT = makeGiant(); GIANT.g.position.set(0, 0.6, -10); AG.add(GIANT.g);
  mesh(AG, new THREE.BoxGeometry(6, 1.2, 6), surfaceMat(concreteMaps(1, false)), [0, 0.3, -10]);   // the pad block (the rocket stands on it)
  const GTW = new THREE.Group(); GTW.position.set(-5.2, 0, -10); AG.add(GTW);
  GTW.add(latticeTower({ h: 34, w: 2.4, color: '#a8442a', step: 2.0, member: 0.16, top: 1 }));
  for (let y = 6; y < 30; y += 6) { const arm = latticeTower({ h: 2.6, w: 0.5, color: '#a8442a', step: 0.6, member: 0.06, top: 1 }); arm.rotation.z = -Math.PI / 2; arm.position.set(0.9, y, 0); GTW.add(arm); }
  const ASMOKE = []; { const r = mulberry(93); for (let i = 0; i < 30; i++) { const sp = smokePuff('#f0eee8', 0.9); sp.position.y = -60; AG.add(sp); ASMOKE.push([sp, r(), r()]); } }

  const FOG = { dusk: new THREE.FogExp2('#c89a80', 0.0075), day: new THREE.FogExp2('#b8c8d8', 0.0035), desert: new THREE.FogExp2('#e8d8c0', 0.0035), pad: new THREE.FogExp2('#d8e0e6', 0.003) };
  const GRASSU = []; scene.traverse((o) => { if (o.userData.uTime) GRASSU.push(o.userData.uTime); });
  // ================================================================ reference poses (for the camera)
  placeH(0, { hip: HF, yaw: YHF, arms: ARMS.paper, still: true }); const PAPP = handW(host, 'L').lerp(handW(host, 'R'), 0.5).add(v3(0, -0.22, 0.04));
  placeH(0, { hip: HF, yaw: YHF, arms: ARMS.belly, still: true }); const HEADF = headW();
  placeH(0, { hip: HB, yaw: YHB, arms: ARMS.bal, still: true }); const HEADB = headW(); const BALHAND = handW(host);
  placeP(0, { hip: PF, yaw: YPF, arms: ARMS.up, still: true }); const PHEAD = headW(prof);
  host.root.visible = false; prof.root.visible = false;

  // ================================================================ camera keys [t, pos, look, fov, roll(deg)]
  const Fw = (x, y, z) => O.F.clone().add(v3(x, y, z)), Bw = (x, y, z) => O.B.clone().add(v3(x, y, z)), Sw = (x, y, z) => O.S.clone().add(v3(x, y, z)), Dw = (x, y, z) => O.D.clone().add(v3(x, y, z)), Aw = (x, y, z) => O.A.clone().add(v3(x, y, z));
  const Pa = (x, y, z) => PAPP.clone().add(v3(x, y, z)), Hf = (x, y, z) => HEADF.clone().add(v3(x, y, z)), Hb = (x, y, z) => HEADB.clone().add(v3(x, y, z));
  // the space rocket's path: x = 1.1 m/s from 22.9 (tracked alongside)
  const SRX = (t) => -2 + 1.1 * (t - J.S);
  const K0 = [0.0, Fw(1.05, 1.5, 2.45), Fw(-0.25, 1.62, -0.9), 46, 0];
  const KM = [-0.6, Fw(1.2, 1.52, 2.8), Fw(-0.25, 1.62, -0.9), 48, 0];
  const KEYS = [
    // ---- frame 1 (dusk): you laughing in front, the professor pointing at the Moon by his rocket
    KM, K0,
    [1.4, Fw(0.95, 1.48, 2.2), Fw(-0.3, 1.64, -1.0), 45, 0],
    [3.6, Fw(0.6, 1.45, 2.3), Fw(-0.6, 1.75, -1.6), 44, 0],
    [5.53, Fw(0.45, 1.42, 2.1), Fw(-0.7, 1.85, -1.8), 43, 0],
    // ---- you, laughing loudest; "No air? Then what does it push on?"
    [5.57, Hf(0.25, -0.15, 1.9), Hf(0, -0.25, 0), 44, 0],
    [7.1, Hf(0.18, -0.1, 1.45), Hf(0, -0.18, 0), 40, 0],
    [9.6, Hf(0.12, -0.05, 1.2), Hf(0, -0.12, 0), 36, 0],
    // ---- the newspaper
    [9.64, Pa(0.25, 0.12, 1.75), Pa(0.0, 0.1, 0), 40, 0],
    [11.4, Pa(0.1, 0.05, 1.2), Pa(0.0, 0.03, 0), 36, 0],
    [12.43, Pa(-0.02, -0.04, 0.85), Pa(-0.08, -0.05, 0), 32, 0],
    // ---- the giant ladle
    [12.47, Fw(TB.x + 0.3, 1.55, TB.z + 2.1), Fw(TB.x, 1.15, TB.z), 44, 0],
    [15.73, Fw(TB.x + 0.2, 1.35, TB.z + 1.45), Fw(TB.x + 0.1, 1.0, TB.z), 40, 0],
    // ---- B: the balloon
    [15.77, Hb(0.7, -0.2, 2.6), Hb(0.4, -0.25, 0), 46, 0],
    [18.9, Hb(0.6, -0.2, 2.0), Hb(0.45, -0.25, 0), 42, 0],
    [20.6, Bw(BALHAND.x - O.B.x + 0.5 + BX(20.6) * 0.6, 1.4, 2.1), Bw(BALHAND.x - O.B.x + 0.2 + BX(20.6) * 0.8, 1.35, 0), 44, 0],
    [21.8, Bw(BALHAND.x - O.B.x + BX(21.8), 1.45, 2.0), Bw(BALHAND.x - O.B.x + BX(21.8) + 0.05, 1.45, 0), 44, 0],
    [22.87, Bw(BALHAND.x - O.B.x + BX(22.87) - 0.2, 1.5, 2.1), Bw(BALHAND.x - O.B.x + BX(22.87) + 0.05, 1.55, 0), 44, 0],
    // ---- S: space
    [22.91, Sw(SRX(22.91) + 0.6, 0.6, 5.4), Sw(SRX(22.91) + 0.6, 0.2, 0), 46, 0],
    [24.7, Sw(SRX(24.7) + 0.7, 0.5, 4.8), Sw(SRX(24.7) + 0.6, 0.15, 0), 44, 0],
    [26.48, Sw(SRX(26.48) + 0.9, 0.4, 4.2), Sw(SRX(26.48) + 0.8, 0.1, 0), 42, 0],
    // ---- 1926: the rocket lights, flies 2.5 s into the cabbages
    [26.52, Fw(1.2, 1.6, 2.6), Fw(-1.2, 1.0, -2.0), 46, 0],
    [29.9, Fw(0.6, 1.4, 1.4), Fw(-1.4, 1.0, -2.1), 42, 0],
    [30.62, Fw(0.5, 1.5, 1.2), Fw(-1.5, 1.4, -2.2), 44, 0],
    [31.2, Fw(0.6, 2.2, 1.4), Fw(-1.9, 3.5, -2.6), 56, 0],
    [31.9, Fw(0.7, 2.5, 1.3), Fw(-2.4, 3.9, -3.6), 58, 0],
    [32.55, Fw(-1.2, 2.4, -0.6), Fw(-2.8, 3.1, -4.1), 54, 0],
    [33.1, Fw(-2.0, 1.9, -1.9), Fw(-3.3, 0.3, -4.8), 46, 0],
    [33.7, Fw(-2.4, 1.5, -2.9), Fw(-3.4, 0.25, -4.9), 42, 0],
    // ---- you with the cabbage
    [33.74, Hf(0.3, -0.05, 1.9), Hf(0.05, 0.0, 0), 44, 0],
    [36.74, Hf(0.2, -0.05, 1.5), Hf(0.05, -0.02, 0), 40, 0],
    // ---- 1929: the bigger rocket, BOOM
    [36.78, Fw(0.9, 1.3, 1.6), Fw(-1.4, 1.2, -2.0), 46, 0],
    [38.2, Fw(0.6, 1.2, 1.1), Fw(-1.4, 1.3, -2.0), 44, 0],
    [38.82, Fw(0.6, 1.3, 1.3), Fw(-1.5, 4.7, -2.1), 58, 0],
    // ---- the houses + the police car
    [38.86, Fw(0.9, 2.0, 0.8), Fw(6.0, 1.3, -8.4), 50, 0],
    [40.2, Fw(1.4, 1.9, 0.2), Fw(6.6, 1.0, -7.2), 50, 0],
    // ---- the empty stand: BANNED
    [40.24, Fw(-0.2, 1.3, 0.6), Fw(-1.45, 1.0, -1.9), 44, 0],
    [42.14, Fw(-0.5, 1.25, 0.0), Fw(-1.45, 1.0, -1.9), 40, 0],
    // ---- "Banned! Told you!"
    [42.18, Hf(0.45, -0.1, 2.2), Hf(0.2, -0.05, 0), 46, 0],
    [43.71, Hf(0.35, -0.05, 1.8), Hf(0.15, 0.0, 0), 42, 0],
    // ---- D: the desert, higher and higher
    [43.75, Dw(4.0, 1.6, 7.0), Dw(0, 2.2, -6), 46, 0],
    [45.9, Dw(3.6, 1.5, 6.4), Dw(0, 4.6, -6), 50, 0],
    [47.92, Dw(3.4, 1.4, 6.0), Dw(0, 14.0, -6), 58, 0],
    // ---- A: July 1969
    [47.96, Aw(16, 3.0, 22), Aw(0, 13, -10), 44, 0],
    [50.2, Aw(14, 2.6, 19), Aw(0, 13, -10), 42, 0],
    [51.8, Aw(13.5, 2.5, 18), Aw(0, 16, -10), 46, 0],
    [53.53, Aw(13, 2.4, 17.5), Aw(-6, 70, -40), 54, 0],
    // ---- E: dusk, the slip lands on your pile
    [53.57, Fw(PL.x + 0.6, 2.0, PL.z + 2.8), Fw(PL.x - 0.1, 1.5, PL.z), 50, 0],
    [54.9, Fw(PL.x + 0.4, 1.8, PL.z + 1.8), Fw(PL.x, 1.45, PL.z), 48, 0],
    [55.6, Fw(PL.x + 0.25, 1.6, PL.z + 1.05), Fw(PL.x, 1.3, PL.z), 40, 0],
    [57.3, Fw(PL.x + 0.15, 1.5, PL.z + 0.75), Fw(PL.x, 1.23, PL.z), 34, 0],
    [57.8, Fw(1.3, 1.5, 2.3), Fw(0.85, 1.35, 0.05), 46, 0],
    [58.3, Hf(0.55, -0.1, 1.9), Hf(0.25, -0.15, 0), 44, 0],
    [60.4, Hf(0.5, -0.12, 2.1), Hf(0.3, -0.3, 0), 46, 0],
    [61.9, Hf(0.2, -0.05, 1.5), Hf(0.05, -0.05, 0), 40, 0],
    [63.36, Hf(0.12, -0.03, 1.15), Hf(0.02, -0.03, 0), 36, 0],
  ];
  const LK = [[J.LP + 0.01 - DUR, Fw(1.18, 1.52, 2.75), Fw(-0.25, 1.62, -0.9), 48, 0], KM, K0, KEYS[2]];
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
  const HITS = [1.34, 3.62, 5.62, 7.15, 8.69, 10.08, 12.55, 14.69, 16.78, 18.95, 19.95, 21.83, 24.33, 25.47, 26.68, 28.0, 30.62, 33.12, 34.34, 35.36, 37.24, 38.26, 39.64, 40.81, 42.34, 44.3, 45.15, 45.99, 46.93, 48.39, 50.21, 52.88, 55.64, 59.36, 60.52, 62.04];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const SHAKE = [[33.12, 0.2, 0.006], [38.26, 0.35, 0.014], [40.81, 0.2, 0.006], [50.21, 1.2, 0.02], [60.75, 0.25, 0.006]];
  const shake = (t) => { const v = v3(); for (const [a, d, amp] of SHAKE) { const k = t > a && t < a + d * 4 ? Math.exp(-(t - a) / d) * amp : 0; v.add(v3(Math.sin(t * 91) * k, Math.sin(t * 77 + 1) * k * 0.8, Math.sin(t * 63 + 2) * k * 0.5)); } return v; };
  function camRaw(t) {
    if (t < J.LP) { const c = camKeys(segKeys(t), t); c.fov *= 1 - 0.06 * punch(t, HITS); c.pos.add(shake(t)); return c; }
    return camKeys(LK, t - DUR);
  }

  // ================================================================ per-set updates
  function nearest(C, cam) {
    let best = null, bd = 1e9;
    for (const c of C) { const q = c[1].clone().project(cam); const d = q.z > 1 ? 1e9 : Math.hypot(q.x, q.y * 0.8); if (d < bd) { bd = d; best = c; } }
    if (!best) best = C[0]; return { focus: [best], fd: cam.position.distanceTo(best[1]) };
  }
  const EXL = [[0, 'excited'], [0.6, 'grin'], [5.55, 'excited'], [7.1, 'smug'], [9.62, 'smug'], [12.45, 'grin'], [15.75, 'smug'], [18.9, 'excited'], [20.5, 'shock'], [26.5, 'smug'],
    [30.6, 'shock'], [33.72, 'grin'], [36.76, 'smug'], [38.3, 'shock'], [42.16, 'excited'], [53.55, 'smug'], [57.0, 'deadpan'], [59.3, 'nervous'], [60.5, 'ohno'], [61.6, 'sheepish'], [62.02, 'deadpan']];
  const LOOPEX = [[-9, 'deadpan'], [-0.3, 'excited']];
  const LAUGH = [[-9, 4.9, 1], [5.55, 6.95, 1], [33.85, 36.7, 1], [35.36, 36.7, 1]];
  function shotStart(ht) { let lo = ht < 0 ? J.LP - DUR : -1e9; for (const j of SJ) if (ht >= j.t) lo = Math.max(lo, j.t); return lo; }
  // your pose in the field as a pure function of time (so gestures can be blended smoothly)
  function hostPoseF(ht, cam) {
    let arms = ARMS.belly, show = true, hip = HF, yaw = YHF, turn = 0, look = cam.position.clone();
    if (ht < J.Y || ht < 0) { arms = ARMS.belly; }
    else if (ht < J.N) { arms = ht < 7.1 ? ARMS.belly : ht < 8.55 ? ARMS.push : ARMS.shrug; }
    else if (ht < J.K) { arms = ARMS.paper; }
    else if (ht < J.B) { show = false; }
    else if (ht >= J.F26 && ht < J.CB) { hip = v3(1.0, 0, 0.6); yaw = -0.7; arms = ht < FL0 ? ARMS.hips : ARMS.face; look = null; turn = ht >= 27.0 ? -0.5 : 0; }
    else if (ht >= J.CB && ht < J.F29) { arms = ARMS.cab; }
    else if (ht >= J.F29 && ht < J.BN) { hip = v3(1.0, 0, 0.6); yaw = -0.7; arms = ht < 38.26 ? ARMS.hips : ARMS.face; look = null; turn = -0.5; }
    else if (ht >= J.BN && ht < J.TY) { show = false; }
    else if (ht >= J.TY && ht < J.D) { arms = ht < 42.2 ? ARMS.hips : ARMS.fist; }
    else if (ht >= J.E) { arms = ht < 60.5 ? ARMS.hips : ht < 61.6 ? ARMS.face : ARMS.shrug; turn = ht >= 55.0 && ht < 60.3 ? 0.55 : 0; look = turn ? null : cam.position.clone(); }
    else show = false;
    return { arms, show, hip, yaw, turn, look };
  }
  function updField(t, cam) {
    const loop = t >= J.LP, ht = loop ? t - DUR : t;
    const dusk = ht < J.N + 6.2 || ht >= J.E;   // frame 1 .. the ladle, and the ending
    DUSK.visible = dusk; DAY.visible = !dusk; MOON.visible = dusk; TRAIL.visible = TRAILDOT.visible = dusk && ht < J.N;
    scene.background = null;
    if (dusk) {
      scene.environment = ENV.dusk; scene.environmentIntensity = 0.95; scene.fog = FOG.dusk;
      hemi.color.set('#ffd8c0'); hemi.groundColor.set('#6a5a48'); hemi.intensity = 0.55;
      const sp = sunPos('dusk', 30); sp.y = Math.max(sp.y, 3.0);
      placeDir(key, Fw(sp.x, sp.y, sp.z), Fw(0, 0.8, -0.8), 7); key.intensity = 3.4; key.color.set('#ffb070');
      placeDir(fill, Fw(-3, 3, 5), Fw(0, 1, 0)); fill.intensity = 0.25; fill.color.set('#8aa0d8');
    } else {
      scene.environment = ENV.day; scene.environmentIntensity = 1.05; scene.fog = FOG.day;
      hemi.color.set('#e8f0ff'); hemi.groundColor.set('#8a7a5a'); hemi.intensity = 0.5;
      placeDir(key, Fw(...sunPos('day', 30).toArray()), Fw(-1, 0.8, -2), 8); key.intensity = 3.8; key.color.copy(sunColour(34));
      placeDir(fill, Fw(-3, 2, 5), Fw(0, 1, 0)); fill.intensity = 0.15; fill.color.set('#b9d0ff');
    }
    GRASSU.forEach((u) => { u.value = t; });
    glow.intensity = 0;
    // ---- the rockets
    const is29 = ht >= J.F29 && ht < J.D;
    ROCK.g.visible = !is29 || ht < 0; ROCK2.g.visible = is29 && ht < 38.9;
    const r1Base = v3(RK.x, 0.95, RK.z);
    ROCK.g.position.copy(r1Base); ROCK.g.rotation.set(0, 0, 0); ROCK.flame.visible = false;
    if (ht >= J.F26 && ht < J.D) {
      if (ht >= 28.0 && ht < FL0) { ROCK.flame.visible = true; ROCK.flame.scale.setScalar(0.5 + 0.3 * smooth(ramp(ht, 28.0, FL0)) + 0.08 * Math.sin(t * 40)); glow.position.copy(r1Base); glow.intensity = 2; }
      if (ht >= FL0) {
        const u = clamp((ht - FL0) / (FL1 - FL0), 0, 1);
        const a = r1Base, b = LAND.clone().add(v3(0.1, 0.35, 0.05));
        const p = a.clone().lerp(b, u); p.y += 3.4 * 4 * u * (1 - u);
        ROCK.g.position.copy(p);
        const du = 0.01, q = a.clone().lerp(b, Math.min(1, u + du)); q.y += 3.4 * 4 * Math.min(1, u + du) * (1 - Math.min(1, u + du));
        const dir = q.sub(p).normalize(); if (u >= 1) dir.set(-0.3, -1, -0.4).normalize();
        ROCK.g.quaternion.setFromUnitVectors(v3(0, 1, 0), dir);
        ROCK.flame.visible = u < 1; ROCK.flame.scale.setScalar(0.9 + 0.1 * Math.sin(t * 50));
      }
    }
    if (is29) {
      ROCK2.g.position.set(RK.x, 0.95, RK.z); ROCK2.g.rotation.set(0, 0, 0); ROCK2.flame.visible = ht >= 37.6;
      ROCK2.flame.scale.setScalar(0.7 + 0.4 * smooth(ramp(ht, 37.6, 38.26)) + 0.1 * Math.sin(t * 45));
      if (ht >= 38.26) { const w = ht - 38.26; ROCK2.g.position.y = 0.95 + 9 * w * w + 2 * w; ROCK2.flame.scale.setScalar(1.6); }
      if (ht >= 37.6 && ht < 38.9) { glow.position.set(RK.x, 1.0, RK.z + 0.6); glow.intensity = 3 + 8 * pop(t, 38.26, 0.15); }
    }
    // smoke: the 1926 ignition and landing; the 1929 boom
    SMOKE.forEach(([s, a, b, c], i) => {
      let on = false, u = 0, base = null, spread = 0.6, size = 1;
      if (ht >= 28.6 && ht < FL0 + 0.6 && i < 6) { u = ((ht - 28.6) * 0.5 + a) % 1; base = v3(RK.x, 0.4, RK.z); on = true; }
      else if (ht >= FL1 && ht < J.CB && i >= 6 && i < 11) { u = clamp((ht - FL1) / 0.6 - a * 0.3, 0, 1); base = LAND.clone().add(v3(0, 0.15, 0)); on = u > 0; spread = 0.5; }
      else if (ht >= 38.26 && ht < J.TY) { u = clamp((ht - 38.26) / 1.8 - a * 0.2, 0, 1); base = v3(RK.x, 0.3, RK.z); on = u > 0; spread = 1.6; size = 2.2; }
      s.visible = on && u < 1;
      if (s.visible) { s.position.copy(base).add(v3((a - 0.5) * spread * (0.3 + u), 0.1 + b * spread * u, (c - 0.5) * spread * (0.3 + u))); s.scale.setScalar(Math.max(0.001, size * 0.9 * (0.4 + 1.2 * u))); s.material.opacity = 0.7 * (1 - u) * Math.min(1, u * 6 + 0.2); s.material.rotation = a * 6 + u * (b - 0.5); }
    });
    // the houses light up; the police car rolls in (with its bell)
    const lit = ht >= 38.98 && ht < J.D ? smooth(ramp(ht, 38.98, 39.3)) : 0;
    HOUSES[0].win.emissiveIntensity = 1.6 * lit; HOUSES[1].win.emissiveIntensity = 1.6 * smooth(ramp(ht, 39.18, 39.5)) * (ht < J.D ? 1 : 0);
    const cu = smooth(ramp(ht, 39.2, 40.1));
    CAR.visible = ht >= 38.84 && ht < J.D; CAR.position.set(lerp(13, 6.6, cu), 0, -5.2); CAR.rotation.y = Math.PI;
    BELL.rotation.z = ht >= 39.64 && ht < 40.4 ? 0.35 * Math.sin(t * 40) : 0;
    // the pile of newspapers: grows with every laugh; tips over at "Forty-nine years late"
    const lv = ht < 0 ? 0 : (ht >= 5.9 ? 6 : 0) + (ht >= 10.5 ? 6 : 0) + (ht >= 35.36 ? 6 : 0) + (ht >= 42.34 ? 8 : 0);
    const grow = (t0) => pop(t, t0, 0.2);
    PILEB.forEach((b, i) => { const step = i < 6 ? 5.9 : i < 12 ? 10.5 : i < 18 ? 35.36 : 42.34; b.visible = i < lv; b.scale.setScalar(b.visible ? Math.max(0.001, grow(step)) : 1); });
    const tip = ht >= 60.62 ? smoother(ramp(ht, 60.62, 61.25)) : 0;
    PILE.rotation.z = -1.35 * tip; PILE.position.set(PL.x + 0.21 * tip, 0, PL.z);
    PILE.visible = ht < 0 ? false : true;
    // the slip flutters down onto the pile (lands on "correction" at 55.64)
    const pileTop = PL.clone().add(v3(0, 26 * 0.046 + 0.005, 0));
    SLIP.visible = ht >= 53.6 && !loop;
    if (SLIP.visible) {
      const u = clamp((ht - 53.6) / (55.64 - 53.6), 0, 1);
      const p = pileTop.clone().add(v3(0.5 * Math.sin(u * 7) * (1 - u), 1.6 * (1 - u) + 0.003, 0.15 * Math.cos(u * 5) * (1 - u)));
      if (tip > 0) { p.sub(PL).applyAxisAngle(v3(0, 0, 1), -1.35 * tip).add(PL); p.x += 0.21 * tip; }
      SLIP.position.copy(p); SLIP.rotation.set(-Math.PI / 2 + (1 - u) * 0.9 * Math.sin(u * 9), 0.3, -1.35 * tip);
    }
    // the ladle pours letters into the bowl
    const pour = ht >= 12.45 && ht < J.B ? smooth(ramp(ht, 12.5, 12.9)) : 0;
    LADLE.rotation.z = -1.1 * pour;
    const tipW = LADLE.localToWorld(v3(0.48, -0.02, 0));
    LET.forEach((m, i) => {
      const t0 = 12.6 + i * 0.27; const u = clamp((ht - t0) / 0.5, 0, 1);
      m.visible = ht >= J.K && ht < J.B && ht >= t0;
      if (m.visible) { const end = v3(TB.x + 0.15 + ((i % 3) - 1) * 0.07, 0.885, TB.z + (((i * 7) % 5) - 2) * 0.04); const p = tipW.clone().lerp(end, u); p.y += 0.15 * Math.sin(u * Math.PI); m.position.copy(p); m.rotation.set(u < 1 ? t * 3 + i : -Math.PI / 2, i * 0.7, 0); }
    });
    SOUP.position.y = 0.86 + 0.03 * smooth(ramp(ht, 12.6, 15.3)) * (ht >= J.K && ht < J.B ? 1 : 0);
    // ---- the professor (frame 1, 1926 and 1929; back to the camera)
    const profOn = ht < J.N || (ht >= J.F26 && ht < J.BN) || ht < 0;
    if (profOn) {
      const arms = (ht < J.N || ht < 0) ? ARMS.up : ht >= 28.0 && ht < FL0 ? ARMS.rest : ARMS.rest;
      const pa = filterArms((x) => ((x < J.N) ? ARMS.up : ARMS.rest), ht, shotStart(ht));
      placeP(t, { hip: PF, yaw: YPF, expr: exprAt([[0, 'smile']], ht), look: null, turn: 0, arms: arms === ARMS.up && ht < J.N ? pa : pa, nod: -0.12, energy: 0.8 });
    }
    // ---- you
    const ex = ht < 0 ? LOOPEX : EXL;
    PAPER.visible = false; CABH.visible = false;
    const P0 = hostPoseF(ht, cam);
    let { show, hip, yaw, look } = P0, nod = 0;
    const t0s = shotStart(ht);
    const arms = filterArms((x) => hostPoseF(x, cam).arms, ht, t0s, 0.2);
    const turn = [0, 0.07, 0.14, 0.22, 0.31, 0.42].reduce((m, l, i) => m + hostPoseF(Math.max(t0s, ht - l), cam).turn * [0.1, 0.2, 0.26, 0.22, 0.14, 0.08][i], 0);
    const laugh = laughAt(ht, LAUGH);
    if (show) placeH(t, { hip, yaw, expr: exprAt(ex, ht), look, nod, turn, arms, talk: talkYou(ht), laugh, energy: 1 + 0.4 * laugh });
    if (show && ht >= J.N && ht < J.K) {
      const hl = handW(host, 'L'), hr = handW(host, 'R'); PAPER.visible = true; PAPER.position.copy(hl.lerp(hr, 0.5)).add(v3(0, -0.22, 0.04)); PAPER.rotation.set(-0.1, YHF, 0); PAPER.updateMatrixWorld(true);
    }
    if (show && ht >= J.CB && ht < J.F29) { CABH.visible = true; CABH.position.copy(handW(host, 'R')).add(v3(0, 0.02, 0)); }
    // focus
    const C = [];
    if (show) C.push(['you', headW(), host.root]);
    if (profOn && prof.root.visible && ht < J.N) C.push(['the professor', headW(prof), prof.root]);
    if (ht >= J.N && ht < J.K) C.push(['the newspaper', PAPER.position.clone(), PAPER]);
    if (ht >= J.K && ht < J.B) C.push(['the ladle', v3(TB.x, 1.05, TB.z), LADLE]);
    if (ht >= J.F26 && ht < J.CB) C.push(['the rocket', ROCK.g.position.clone().add(v3(0, 0.3, 0)), ROCK.g]);
    if (ht >= FL1 && ht < J.CB) C.push(['the cabbages', LAND.clone().add(v3(0, 0.25, 0)), null]);
    if (ht >= J.F29 && ht < J.HS) C.push(['the rocket', ROCK2.g.position.clone().add(v3(0, 0.5, 0)), ROCK2.g]);
    if (ht >= J.HS && ht < J.BN) { C.push(['the houses', v3(5.5, 1.4, -9), HOUSES[0].g]); C.push(['the police car', CAR.position.clone().add(v3(0, 0.6, 0)), CAR]); }
    if (ht >= J.BN && ht < J.TY) C.push(['the stand', v3(RK.x, 1.0, RK.z), STAND]);
    if (ht >= J.E) C.push(['the pile', PILE.position.clone().add(v3(0, 1.1, 0)), PILE]);
    if (SLIP.visible && ht > 55.15 && ht < 57.6) C.push(['the slip', SLIP.position.clone(), SLIP]);
    if (!C.length) C.push(['the rocket', v3(RK.x, 1.0, RK.z), STAND]);
    return nearest(C, cam);
  }
  function updRoom(t, cam) {
    scene.background = new THREE.Color('#2a2622'); scene.environment = ENV.day; scene.environmentIntensity = 1.0; scene.fog = null;
    hemi.color.set('#fff4e4'); hemi.groundColor.set('#8a6a4a'); hemi.intensity = 0.7;
    placeDir(key, Bw(7.5, 3.4, 1.5), Bw(0, 1, 0), 5); key.intensity = 3.6; key.color.set('#fff4e6');   // daylight through the window
    placeDir(fill, Bw(-3, 2.5, 4), Bw(0, 1.2, 0)); fill.intensity = 0.7; fill.color.set('#ffe0c0'); glow.intensity = 0;
    const go = 18.95, w = wt(t), w0 = wt(go);
    const arms = t < go ? ARMS.bal : blendArms(ARMS.bal, ARMS.balgo, smooth(ramp(t, go, go + 0.15)));
    placeH(t, { hip: HB, yaw: YHB, expr: exprAt(EXL, t), look: t < 20.0 ? cam.position.clone() : BAL.position.clone(), arms: t < go ? filterArms(() => ARMS.bal, t, J.B) : arms, nod: 0.02, energy: t < go ? 1 : 0.6 });
    // the balloon: held, then let go; it shoots right while air rushes out left
    const held = handW(host).add(v3(0.12, 0.05, 0.02));
    const dw = Math.max(0, w - w0);
    const x = BX(t);
    BAL.position.copy(held).add(v3(x, 0.04 * Math.sin(dw * 9) + 0.12 * dw, 0.03 * Math.sin(dw * 6)));
    BAL.rotation.set(0.15 * Math.sin(dw * 8), 0, 0.12 * Math.sin(dw * 11));
    BAL.scale.setScalar(Math.max(0.55, 1 - 0.12 * dw));
    BAL.visible = true;
    const noz = BAL.position.clone().add(v3(-0.22, 0, 0)).sub(O.B);
    PUFF.forEach((p, i) => { const age = (dw - i * 0.06); p.visible = dw > 0 && age > 0 && age < 0.9; if (p.visible) { const born = noz.clone(); p.position.copy(born).add(v3(-0.5 * age - 0.05, 0.03 * Math.sin(i * 3), 0.03 * Math.cos(i * 5))); p.scale.setScalar(Math.max(0.001, 0.07 * (0.6 + 2 * age))); p.material.opacity = 0.25 * (1 - age / 0.9); } });
    const a1 = pop(t, 19.95, 0.25), a2 = pop(t, 21.83, 0.25);
    AIRA.visible = t >= 19.95; AIRA.position.copy(noz).add(v3(-0.2, 0.22, 0.08)); AIRA.scale.setScalar(Math.max(0.001, a1)); AIRA.lookAt(cam.position);
    BALA.visible = t >= 21.83; BALA.position.copy(BAL.position).sub(O.B).add(v3(0.1, 0.26, 0.05)); BALA.scale.setScalar(Math.max(0.001, a2)); BALA.lookAt(cam.position);
    return nearest(t < 20.0 ? [['you', headW(), host.root], ['the balloon', BAL.position.clone(), BAL]] : [['the balloon', BAL.position.clone(), BAL]], cam);
  }
  function updSpace(t, cam) {
    scene.background = new THREE.Color('#000000'); scene.environment = ENV.dusk; scene.environmentIntensity = 0.3; scene.fog = null;
    hemi.color.set('#9ab0ff'); hemi.groundColor.set('#3a5a8a'); hemi.intensity = 0.35;   // a little blue earthshine from below
    placeDir(key, Sw(SRX(t) + 5, 4.5, 6), Sw(SRX(t), 0, 0), 6); key.intensity = 4.0; key.color.set('#fffaf0');   // hard sunlight
    placeDir(fill, Sw(SRX(t) - 3, -6, 3), Sw(SRX(t), 0, 0)); fill.intensity = 0.2; fill.color.set('#6a90d8'); glow.intensity = 0;
    if (PLANET.userData.clouds) PLANET.userData.clouds.rotation.y = t * 0.012;
    PLANET.rotation.y = t * 0.05;
    const x = SRX(t);
    SROCK.g.position.set(x, 0, 0); SROCK.flame.visible = t >= 23.1; SROCK.flame.scale.setScalar(t >= 24.33 ? 1.1 + 0.12 * Math.sin(t * 50) : 0.7 + 0.1 * Math.sin(t * 50));
    SPUFF.forEach((p, i) => { const age = ((t - J.S) * 1.5 + i / 14) % 1; p.visible = t >= 23.1; p.position.set(x - 0.6 - age * 1.6, 0.06 * Math.sin(i * 2.1), 0.06 * Math.cos(i * 3.3)); p.scale.setScalar(Math.max(0.001, 0.12 * (0.6 + 2.2 * age))); p.material.opacity = 0.55 * (1 - age); });
    const a1 = pop(t, 24.33, 0.25), a2 = pop(t, 25.15, 0.25);
    PUSHA.visible = t >= 24.33; PUSHA.position.set(x - 1.25, 0.35, 0.1); PUSHA.scale.setScalar(Math.max(0.001, a1)); PUSHA.lookAt(cam.position);
    GOA.visible = t >= 25.15; GOA.position.set(x + 0.6, 0.45, 0.1); GOA.scale.setScalar(Math.max(0.001, a2)); GOA.lookAt(cam.position);
    return nearest([['the rocket', Sw(x + 1.0, 0, 0), SROCK.g]], cam);
  }
  function updDesert(t, cam) {
    scene.background = null; scene.environment = ENV.desert; scene.environmentIntensity = 1.1; scene.fog = FOG.desert;
    hemi.color.set('#e8f0ff'); hemi.groundColor.set('#c8a070'); hemi.intensity = 0.45;
    placeDir(key, Dw(...sunPos('desert', 30).toArray()).add(v3(0, 0, -6)), Dw(0, 2, -6), 12); key.intensity = 3.6; key.color.copy(sunColour(48));
    placeDir(fill, Dw(-4, 3, 6), Dw(0, 2, -6)); fill.intensity = 0.12; glow.intensity = 0;
    const L0 = [45.15, 45.99, 46.93], TOP = [7, 13, 24];
    DROCK.forEach((r, i) => {
      const u = clamp((t - L0[i]) / 1.4, 0, 1);
      r.g.visible = t >= L0[i] - (i === 0 ? 0.6 : 0.15) && (i === 2 || t < (L0[i + 1] ?? 99) + 0.6);
      const y = 0.3 + TOP[i] * smooth(u);
      r.g.position.set(0.0, y, -6); r.flame.visible = u > 0 && u < 1; r.flame.scale.setScalar(1 + 0.1 * Math.sin(t * 40));
      const on = u > 0 && r.g.visible && t < (L0[i + 1] ?? 99); DTRAIL[i].forEach((sp, k) => { const f = k / 17, yy = 0.3 + (y - 0.3) * f; sp.visible = on && yy < y - 0.2; if (!sp.visible) return; const age = (1 - f) * (t - L0[i]); sp.position.set(0.15 * Math.sin(k * 2.3) * (1 + age), yy, -6 + 0.12 * Math.cos(k * 1.7)); sp.scale.setScalar(0.6 + 0.9 * age + 0.3 * (k % 3)); sp.material.opacity = 0.75 * Math.max(0, 1 - age * 0.25); sp.material.rotation = k * 1.3; });
    });
    const C = DROCK.map((r, i) => (r.g.visible ? ['the rocket', r.g.position.clone().add(O.D).add(v3(0, 1.4, 0)), r.g] : null)).filter(Boolean);
    return nearest(C.length ? C : [['the tower', Dw(0, 3, -6), TOWER]], cam);
  }
  function updPad(t, cam) {
    scene.background = null; scene.environment = ENV.pad; scene.environmentIntensity = 1.1; scene.fog = FOG.pad;
    hemi.color.set('#e8f0ff'); hemi.groundColor.set('#8a8a6a'); hemi.intensity = 0.45;
    placeDir(key, Aw(...sunPos('pad', 60).toArray()).add(v3(0, 0, -10)), Aw(0, 12, -10), 30); key.intensity = 3.4; key.color.copy(sunColour(28));
    placeDir(fill, Aw(-10, 10, 20), Aw(0, 12, -10)); fill.intensity = 0.12;
    const w = wt(t), w0 = wt(50.21), dw = Math.max(0, w - w0);
    const y = 0.6 + 6 * dw * dw;
    GIANT.g.position.set(0, y, -10);
    GIANT.flame.visible = t >= 49.6; GIANT.flame.scale.setScalar((t < 50.21 ? 0.5 : 1.1) + 0.06 * Math.sin(t * 40));
    glow.position.copy(Aw(0, Math.max(1, y - 2), -7)); glow.intensity = t >= 49.6 ? 30 : 0; glow.distance = 60;
    ASMOKE.forEach(([s, a, b], i) => { const u = t >= 49.8 ? clamp((w - wt(49.8)) / 2.2 - a * 0.3, 0, 1) : 0; s.visible = u > 0; if (s.visible) { const ang = a * 6.28; s.position.set(Math.cos(ang) * (2 + 14 * u), 1.5 + b * 3 * u, -10 + Math.sin(ang) * (2 + 8 * u)); s.scale.setScalar(Math.max(0.001, 2 * (2 + 1.5 * a) * (0.6 + 1.6 * u))); s.material.opacity = 0.9 * Math.min(1, u * 5) * (1 - u * 0.4); s.material.rotation = a * 5 + u; } });
    void AMOON;
    return nearest([['the giant rocket', GIANT.g.position.clone().add(O.A).add(v3(0, 14, 0)), GIANT.g]], cam);
  }

  function update(t, camera) {
    const ht = t >= J.LP ? t - DUR : t;
    const set = setOf(ht);
    for (const k in SETS) SETS[k].visible = k === set;
    host.root.visible = false; prof.root.visible = false; PAPER.visible = CABH.visible = BAL.visible = false; glow.distance = 8;
    camera.updateMatrixWorld(true);
    const r = set === 'F' ? updField(t, camera) : set === 'B' ? updRoom(t, camera) : set === 'S' ? updSpace(t, camera) : set === 'D' ? updDesert(t, camera) : updPad(t, camera);
    const actors = [];
    if (host.root.visible) actors.push(['you', host.root, { air: false }]);
    if (prof.root.visible) actors.push(['the professor', prof.root, { air: false }]);
    return { subjects: [], focus: r.focus, focusDist: r.fd, actors };
  }

  // ================================================================ the 2D overlay
  const FONT = (px) => `900 ${px}px Inter`;
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const STY = { fact: ['#14213d', '#ffd23a'], bad: ['#ff3b4e', '#ffffff'], ok: ['#1fbf6a', '#ffffff'] };
  function pillTag(g, W, x, y, text, style, s, { px = 60, sub = null, check = false } = {}) {
    if (s <= 0.002) return;
    const [bg, fg] = STY[style];
    g.save(); g.translate(x, y); g.scale(s, s);
    g.font = FONT(px); const tw = g.measureText(text).width + (check ? px * 1.0 : 0);
    let sw = 0; if (sub) { g.font = FONT(Math.round(px * 0.42)); sw = g.measureText(sub).width; g.font = FONT(px); }
    const k = Math.min(1, (W - 140) / Math.max(tw, sw)); g.scale(k, k);
    const h = px * 1.55 + (sub ? px * 0.62 : 0), w = Math.max(tw, sw) + px * 1.1;
    g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 22; g.shadowOffsetY = 9;
    rr(g, -w / 2, -h / 2, w, h, Math.min(h / 2, 44)); g.fillStyle = bg; g.fill();
    g.shadowColor = 'transparent'; g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.stroke();
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = fg;
    let x0 = -tw / 2;
    if (check) { g.save(); g.translate(x0 + px * 0.38, -(sub ? px * 0.31 : 0)); g.lineWidth = px * 0.16; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = fg; g.beginPath(); g.moveTo(-px * 0.28, 0); g.lineTo(-px * 0.06, px * 0.22); g.lineTo(px * 0.32, -px * 0.24); g.stroke(); g.restore(); x0 += px * 1.0; }
    g.fillText(text, x0, -(sub ? px * 0.31 : 0) + px * 0.04);
    if (sub) { g.font = FONT(Math.round(px * 0.42)); g.textAlign = 'center'; g.globalAlpha = 0.9; g.fillText(sub, 0, px * 0.52); }
    g.restore();
  }
  const TAGS = [
    [10.08, 12.3, '1920: A BIG NEWSPAPER', 'fact', { px: 56, sub: 'MOCKED THE ROCKET PROFESSOR' }],
    [17.0, 18.8, 'ROCKETS DON\'T PUSH ON AIR', 'fact', { px: 52 }],
    [25.47, 26.4, 'WORKS IN SPACE', 'ok', { check: true, px: 62, sub: 'NO AIR NEEDED' }],
    [26.68, 28.6, '16 MARCH 1926', 'fact', { px: 58, sub: 'THE FIRST LIQUID-FUEL ROCKET' }],
    [37.24, 38.6, '1929: A BIGGER ROCKET', 'fact', { px: 56 }],
    [44.3, 45.9, 'NEW MEXICO, FROM 1930', 'fact', { px: 54, sub: 'HIGHER AND HIGHER' }],
    [48.39, 50.0, 'JULY 1969', 'fact', { px: 64, sub: 'APOLLO 11 LIFTS OFF FOR THE MOON' }],
    [55.8, 57.4, '17 JULY 1969', 'fact', { px: 58, sub: 'THE NEWSPAPER PRINTS A CORRECTION' }],
    [60.52, 61.9, '1920 → 1969: 49 YEARS', 'bad', { px: 58 }],
  ];
  function overlay(g, t, W, H) {
    const ht = t >= J.LP ? t - DUR : t;
    const Y = H * 0.66;   // fact tags sit in the lower half: only the captions are on top (episode 17 rule)
    if (ht < 3.5 && ht >= -0.2) {
      const a = 1 - smooth(ramp(ht, 3.2, 3.5)); g.save(); g.globalAlpha = a; g.font = FONT(30); const s = 'TRUE STORY. CARTOON PEOPLE.'; const tw2 = g.measureText(s).width;
      rr(g, 36, 1676, tw2 + 44, 56, 28); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fill(); g.fillStyle = '#ffd23a'; g.textBaseline = 'middle'; g.fillText(s, 58, 1705); g.restore();
    }
    // the flight timer (0.0 -> 2.5 s)
    if (t >= FL0 && t < FL1 + 0.55) {
      const v = clamp(t - FL0, 0, 2.5), s = pop(t, FL0, 0.2) * (1 - smooth(ramp(t, FL1 + 0.35, FL1 + 0.55)));
      g.save(); g.translate(W / 2, H * 0.78); g.scale(s, s); g.font = FONT(120); const txt = `${v.toFixed(1)} s`; const tw = g.measureText('0.0 s').width;
      g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 20; rr(g, -tw / 2 - 40, -85, tw + 80, 170, 30); g.fillStyle = t >= FL1 ? '#ff3b4e' : 'rgba(20,33,61,0.85)'; g.fill();
      g.shadowColor = 'transparent'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, 6); g.restore();
    }
    // the BANNED stamp
    if (t > 40.81 && t < 42.1) { const s = pop(t, 40.81, 0.18) * (1 - smooth(ramp(t, 41.9, 42.1))); const k = s * (1 + 0.6 * (1 - smooth(ramp(t, 40.81, 40.93)))); g.save(); g.translate(W / 2, H * 0.55); g.rotate(-0.14); g.scale(k, k); g.font = FONT(150); const tw = g.measureText('BANNED').width; g.lineWidth = 16; g.strokeStyle = '#ff3b4e'; rr(g, -tw / 2 - 44, -100, tw + 88, 200, 26); g.stroke(); g.fillStyle = '#ff3b4e'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BANNED', 0, 8); g.restore(); }
    for (const [t0, t1, text, sty, o] of TAGS) {
      if (t < t0 || t > t1 + 0.2) continue;
      pillTag(g, W, W / 2, o && o.y ? H * o.y : Y, text, sty, pop(t, t0) * (1 - smooth(ramp(t, t1, t1 + 0.2))), o || {});
    }
  }

  scene.updateMatrixWorld(true);
  return {
    scene, camRaw, update, overlay,
    exposure: (t) => { const ht = t >= J.LP ? t - DUR : t; const st = setOf(ht); return st === 'F' && (ht < J.N + 6.2 || ht >= J.E) ? 1.55 : st === 'S' ? 1.25 : st === 'B' ? 1.35 : 1.3; },   // brighter (user, 12 Dec 2026)
    bloom: () => [1.3, 0.3, 0.5],
    post: (t) => { const ht = t >= J.LP ? t - DUR : t; const s = setOf(ht); return { thermal: 0, warp: 0, glare: 0, sat: 1.08, aperture: s === 'A' || s === 'D' ? 0.0004 : s === 'S' ? 0.0008 : 0.0014 }; },
    vignette: 0.2,
    title: null,   // no title text on frame 1 (the user's rule from episode 14)
    cta: { lines: ['WOULD YOU HAVE', 'LAUGHED TOO? YES or NO 👇'], t0: 62.1, t1: DUR - 0.3 },
    hilite: new Set(['PROFESSOR', 'ROCKET', 'FLY', 'AIR', 'LAUGHED', 'LOUDEST', 'PUSH', 'NEWSPAPER', 'LADLED', 'SCHOOLS', 'SEE', 'ROCKETS', 'BALLOON', 'SHOOTS', 'FIRE', 'NEEDED', '1926', 'FIRST', 'SECONDS', 'CABBAGE', 'HARDER', 'LOUDER', 'POLICE', 'BANNED', 'TOLD', 'DESERT', 'HIGHER', '1969', 'GIANT', 'MOON', 'CORRECTION', 'WORK', 'ERROR', 'FORTY-NINE', 'LATE', 'YOU', 'TOO']),
  };
}
