// "What If You Powered Your House With a Hamster Wheel?" Episode 11 of the Big-Brain What If?, in the realistic look.
// The host (the creator's own 3D character, look unchanged) is the confident half-right "big brain", running the house on one hamster.
// Three places, joined only by whip smears, one dark join (through the fireplace) and one white flash (no hard cuts):
//   L  your living room in the mint-and-coral house: a table with a hamster wheel and a tiny generator, a wire to the wall power
//      panel, a tiny LED, the appliances, a fireplace, a window (night -> day in a time-lapse)
//   X  the outside of the same house: stuffed with wheels, the roof bulging; the driveway (a truck of seeds); a giant balance scale
//   K  a kitchen in the 1700s, in sepia: a hearth with a roast on a spit, a turnspit dog in a wall wheel, a clockwork roasting jack
// The hamster and the dog are our own cartoon-realistic animals, built from simple shapes. No logos, brands, flags or real people.
// Everything is a pure function of t.
//
// time map (events.json: your approved voice A, 50.85 s, loops)
//   0.00 L  frame 1: you beside the table, the wheel spinning, a wire to the wall; "Genius." ................ whip 5.30
//   5.30 L  the wheel up close; the tiny LED lights; pull back: one LED in a dark room (HALF RIGHT) ............ whip 10.74
//  10.74 L  x-ray of the generator: less than one watt ........................................................ whip 14.62
//  14.62 L  the wall panel: 1,200 W; the appliances light up ................................................... whip 17.86
//  17.86 L  your face, the idea; crane up: the room fills with wheels ......................................... whip 20.72
//  20.72 L  the hamster slows, yawns; pull back: a time-lapse to day, every hamster asleep ..................... whip 26.52
//  26.52 X  the house, stuffed: the roof bulges, a wheel pops out of the chimney ............................... whip 28.86
//  28.86 L  the hamster stuffs its cheeks: a spoonful a day ................................................... whip 31.20
//  31.20 X  a truck dumps 150 kg of seeds; your one big reaction (whip in 32.36, whip out 33.05) ................ whip 34.50
//  34.50 X  the balance scale: food bill vs power bill ......................................................... whip 36.62
//  36.62 L  "Wait." you at the fireplace; push into the fire ................................................... dark 39.72
//  39.72 K  out of a 1700s hearth: the roast, the wall wheel, the turnspit dog; the roasting jack takes over ..... white 47.92
//  47.92 L  "Still genius. So tomorrow..." ........................................................................ whip 50.57 = frame 1
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, lerp, smooth, ramp, mulberry, std, mesh, noOcclude, clamp, canvasTex, woodTex, sph } from './core.js';
import { makeHuman, exprAt, PRESETS } from './human.js';
import { plasterTex } from './nature.js';
import { makeLeafyTree, skyDome, clapTex, shingleTex, makeBungalow } from './town.js';
import { makeFlatTV, makeLamp, makeSofa, makeRug } from './props.js';
import { makeCable } from './real.js';

// ---------------------------------------------------------------- timeline
const J = { IN: 5.30, XR: 10.74, PM: 14.62, CR: 17.86, P2: 20.72, X: 26.52, FD: 28.86, TR: 31.20, RX: 32.36, RO: 33.05, SC: 34.50, W: 36.62, K: 39.72, L2: 47.92, LP: 50.57 };
const SJ = [
  { t: J.IN, kind: 'whip', dir: 0 },               // frame 1 -> the wheel up close
  { t: J.XR, kind: 'whip', dir: 0 },               // the dark room -> the generator (x-ray)
  { t: J.PM, kind: 'whip', dir: 0 },               // the generator -> the wall panel
  { t: J.CR, kind: 'whip', dir: 0 },               // the appliances -> your face
  { t: J.P2, kind: 'whip', dir: Math.PI / 2 },     // the crane -> down into the hamster
  { t: J.X, kind: 'whip', dir: Math.PI / 2 },      // the room -> outside: the house
  { t: J.FD, kind: 'whip', dir: 0 },               // the chimney -> the hamster eating
  { t: J.TR, kind: 'whip', dir: 0 },               // the hamster -> the driveway
  { t: J.RX, kind: 'whip', dir: Math.PI / 2 },     // the seed mountain -> your face (the big reaction)
  { t: J.RO, kind: 'whip', dir: Math.PI / 2 },     // your face -> wide: the mountain grows
  { t: J.SC, kind: 'whip', dir: 0 },               // the driveway -> the balance scale
  { t: J.W, kind: 'whip', dir: 0 },                // the scale -> you at the fireplace
  { t: J.K, kind: 'dark', pre: 0.25, post: 0.35 }, // into the fire -> out of a 1700s hearth
  { t: J.L2, kind: 'white', pre: 0.2, post: 0.3 }, // the 1700s -> the living room
  { t: J.LP, kind: 'whip', dir: 0 },               // "So tomorrow..." -> frame 1 (the loop)
];
export const JOINS = [];
// every visible change, for the pace gate (kit/antigravity/tools/pace_check.py): nothing may stand still for more than 1.5 s
export const BEATS = [
  [0.0, 'frame 1: you, the wheel spinning on the table, a wire to the wall; title'], [0.8, 'push in'], [1.9, 'the wire glints'], [3.0, 'you present the wheel'],
  [3.6, 'snap zoom to the wheel'], [4.82, '"Genius." punch, smug face'], [5.3, 'whip: the wheel up close'], [5.55, 'tag: UP TO ~9 KM A NIGHT'], [6.16, 'the hamster sprints'],
  [7.0, 'tag: FREE ELECTRICITY?'], [8.04, 'pan to the LED'], [8.79, 'the tiny LED lights'], [9.92, 'pull back: one LED in a dark room'], [9.95, 'tag: HALF RIGHT'],
  [10.74, 'whip: x-ray of the generator'], [10.98, 'tag: PROBLEM 1'], [11.8, 'the magnet spins, the coil glows'], [12.3, 'tag: 1 HAMSTER ≈ 0.5 W'], [13.3, 'push in'], [13.87, 'the LED flickers'],
  [14.62, 'whip: the wall panel'], [15.2, 'the house bar climbs'], [15.45, 'pan: the TV turns on'], [15.75, 'the lamp turns on'], [15.85, 'tag: AVERAGE HOME ≈ 1,200 W'], [16.4, 'the fridge, the oven glow'],
  [17.42, 'tag: NONSTOP'], [17.86, 'whip: your face, scheming'], [18.55, 'finger up'], [19.45, 'crane up: wheels pop in everywhere'], [19.66, 'tag: ≈ 2,400 HAMSTERS'],
  [20.72, 'whip down: the hamster'], [20.78, 'tag: PROBLEM 2'], [21.8, 'it slows down'], [22.4, 'it yawns'], [23.3, 'it stops'],
  [23.95, 'pull back to the window'], [24.1, 'tag: MOSTLY ACTIVE AT NIGHT'], [24.6, 'time-lapse: the sun comes up'], [25.61, 'every hamster falls asleep (Zzz)'], [25.61, 'tag: ASLEEP MOST OF THE DAY'],
  [26.52, 'whip: the house outside, stuffed'], [27.23, 'the roof bulges + tag: ≈ 15,000'], [27.8, 'wheels spill out of the door'], [28.29, 'a wheel pops out of the chimney'],
  [28.86, 'whip: the hamster at a spoon of seeds'], [29.6, 'it stuffs its cheeks'], [30.0, 'tag: ≈ 10 g A DAY'], [30.6, 'cheeks full'],
  [31.2, 'whip: the driveway, a truck tips its bed'], [31.55, 'seeds pour'], [32.15, 'tag: 150 KG OF FOOD'], [32.36, 'whip: your big reaction'], [33.05, 'whip out: the mountain grows'],
  [33.14, 'tag: EVERY. SINGLE. DAY.'], [33.9, 'the mountain towers'], [34.5, 'whip: the balance scale'], [35.3, 'the food side slams down'], [35.5, 'tag: FOOD BILL ≫ POWER BILL'], [36.1, 'the bulb flies up'],
  [36.62, 'whip: you at the fireplace, "Wait."'], [37.2, 'finger up'], [37.7, 'you look at the fire'], [38.35, 'push into the fire'], [39.13, 'tag: PLOT TWIST'],
  [39.72, 'dark join: out of a 1700s hearth (sepia)'], [40.6, 'the roast turns on the spit'], [41.2, 'pan along the kitchen'], [41.76, 'the dog in the wall wheel'], [42.75, 'tag: THE TURNSPIT DOG'],
  [43.06, 'the dog runs'], [43.9, 'down the belt'], [44.96, 'the roast turns'], [45.85, 'up to the mantel'], [46.29, 'the roasting jack pops in'], [46.35, 'tag: REPLACED BY A MACHINE'],
  [46.65, 'the dog hops out'], [47.2, 'the dog curls up by the fire'], [47.57, 'happy dog'], [47.92, 'white flash: the living room'], [48.34, 'proud chin'], [48.7, 'comment prompt'],
  [49.54, 'a sly look at the hamster'], [50.0, 'the hamster gulps'], [50.57, 'whip to frame 1'],
];
const O = { L: v3(0, 0, 0), X: v3(300, 0, 0), K: v3(600, 0, 0) };
const setOf = (t) => (t >= J.X && t < J.FD) || (t >= J.TR && t < J.W) ? 'X' : t >= J.K && t < J.L2 ? 'K' : 'L';
const D2R = Math.PI / 180;
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
const pulse = (t, at, d) => (t >= at ? Math.exp(-(t - at) / d) : 0);

// ---------------------------------------------------------------- living-room places (metres; L is at the origin)
const ZB = -2.0, HT = 2.7, XW = 3.0;                // back wall, ceiling height, side walls at ±XW
const TBL = v3(-0.05, 0, 0.0), TOP = 1.0;           // the tall side table, its top surface
const WR = 0.17, WW = 0.13;                         // the hamster wheel: radius, width
const WC = v3(-0.12, TOP + 0.03 + WR, 0.0);         // the wheel's centre (axis along z, the open side to the camera)
const GEN = v3(WC.x, WC.y, WC.z - WW / 2 - 0.075);  // the generator on the axle behind the wheel
const LED = v3(0.22, TOP, 0.14);                    // the tiny LED on the table
const EAT = v3(0.2, TOP, -0.16);                    // where the hamster eats (n9)
const PNL = v3(1.25, 1.42, ZB + 0.04);              // the wall power panel
const FX = -1.35, FZ = ZB + 0.42;                   // the fireplace: centre x, front face z
const WINX = 1.85, WINW = 1.0, WY0 = 0.95, WY1 = 2.0; // the window in the back wall
const HA = v3(0.45, 0, -1.4);                      // you, frame 1 (behind the table, to its right)
const HW = v3(-0.42, 0, -1.05);                     // you, at the fireplace (n12)
const feetDir = (y) => v3(Math.sin(y), 0, Math.cos(y));
const loc = (pos, yaw, x, y, z) => v3(x, y, z).applyAxisAngle(v3(0, 1, 0), yaw).add(pos);
const Xp = (x, y, z) => O.X.clone().add(v3(x, y, z));
const Kp = (x, y, z) => O.K.clone().add(v3(x, y, z));
// the outside (X): the house front at z=+3, the driveway, the truck, the scale
const HX = Xp(3.75, 0, 6.3), HXY = -0.55;           // you, on the lawn beside the driveway (n10)
const MNT = Xp(6.0, 0.004, 5.1);                    // the seed mountain
const TRK = Xp(6.0, 0, 8.3);                        // the truck (its bed towards the house)
const SCL = Xp(-3.1, 0, 8.4);                       // the balance scale
const CHIM = Xp(-1.1, 6.45, 1.0);                  // the chimney top
// the 1700s kitchen (K)
const KZB = -2.5;                                   // its back wall
const DWC = Kp(2.1, 1.42, -2.2), DR = 0.5, DW = 0.36; // the dog wheel on the wall: centre, radius, width
const SPIT = Kp(0, 0.75, -1.5);                     // the spit (along x), the roast in the middle
const PUL = Kp(1.42, 0.75, -1.5);                   // the spit's pulley
const JACK = Kp(1.02, 1.86, -1.5);                  // the clockwork roasting jack on the mantel
const CURL = Kp(1.72, 0, -0.85);                    // where the dog curls up by the fire

// ---------------------------------------------------------------- textures
const flameTex = canvasTex(128, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h * 0.78, 4, w / 2, h * 0.62, h * 0.6); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(0.25, 'rgba(255,200,90,0.9)'); gr.addColorStop(0.6, 'rgba(255,110,30,0.45)'); gr.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, 0); g.bezierCurveTo(w * 0.95, h * 0.45, w, h * 0.9, w / 2, h); g.bezierCurveTo(0, h * 0.9, w * 0.05, h * 0.45, w / 2, 0); g.fill(); }, { srgb: true });
const softTex = (inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.35)') => canvasTex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, inner); gr.addColorStop(0.35, mid); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
const brickTex = (seed, base = [150, 78, 54]) => canvasTex(512, 512, (g, w, h) => { const r = mulberry(seed); g.fillStyle = '#8a7058'; g.fillRect(0, 0, w, h); const bh = 32, bw = 96; for (let y = 0; y < h; y += bh) for (let x = (y / bh) % 2 ? -bw / 2 : 0; x < w; x += bw) { const v = 0.8 + r() * 0.35; g.fillStyle = `rgb(${base[0] * v | 0},${base[1] * v | 0},${base[2] * v | 0})`; g.fillRect(x + 3, y + 3, bw - 6, bh - 6); } for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${0.08 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); } }, { repeat: [2, 2] });
const stoneTex = (seed) => canvasTex(512, 512, (g, w, h) => { const r = mulberry(seed); g.fillStyle = '#6a5e50'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 64) for (let x = (y / 64) % 2 ? -40 : 0; x < w; x += 80 + r() * 30) { const v = 0.75 + r() * 0.35; g.fillStyle = `rgb(${150 * v | 0},${136 * v | 0},${116 * v | 0})`; g.beginPath(); g.roundRect(x + 4, y + 4, 76 + r() * 20, 56, 10); g.fill(); } for (let i = 0; i < 12000; i++) { g.fillStyle = `rgba(0,0,0,${0.08 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); } }, { repeat: [3, 2] });
const seedTex = () => canvasTex(512, 512, (g, w, h) => { const r = mulberry(41); g.fillStyle = '#b8935a'; g.fillRect(0, 0, w, h); const C = ['#e8d6a8', '#7a5a34', '#2a2420', '#d9b56a', '#f3ead2', '#9a7a48', '#c9a46a']; for (let i = 0; i < 9000; i++) { g.fillStyle = C[(r() * C.length) | 0]; g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 6); g.beginPath(); g.ellipse(0, 0, 5 + r() * 3, 2.5 + r() * 1.5, 0, 0, 7); g.fill(); g.restore(); } }, { repeat: [3, 3] });
const lawnTex = () => canvasTex(512, 512, (g, w, h) => { const r = mulberry(12); g.fillStyle = '#5f8a34'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40000; i++) { g.fillStyle = `rgba(${70 + r() * 60},${110 + r() * 60},${30 + r() * 30},0.5)`; g.fillRect(r() * w, r() * h, 1, 3); } }, { repeat: [14, 14] });
const concTex = () => canvasTex(256, 256, (g, w, h) => { const r = mulberry(3); g.fillStyle = '#b8b4aa'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${0.06 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); } g.strokeStyle = 'rgba(60,60,60,0.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, h - 1); g.lineTo(w, h - 1); g.stroke(); }, { repeat: [2, 6] });
const signTex2 = (lines, bg, fg, w = 512, h = 256) => canvasTex(w, h, (g) => { g.fillStyle = bg; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 28); g.fill(); g.lineWidth = 10; g.strokeStyle = '#ffffff'; g.stroke(); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((s, i) => { g.font = `900 ${i ? 52 : 78}px Inter`; g.fillText(s, w / 2, h / 2 + (i - (lines.length - 1) / 2) * 84); }); });
// a window crammed with wheels and hamsters (the house from outside, n8)
const packedTex = (seed) => canvasTex(256, 256, (g, w, h) => { const r = mulberry(seed); g.fillStyle = '#3a2e28'; g.fillRect(0, 0, w, h);
  for (let y = h + 20; y > -30; y -= 34) for (let x = -20; x < w + 30; x += 36) { const cx = x + (r() - 0.5) * 10, cy = y + (r() - 0.5) * 8, R = 17 + r() * 5;
    g.fillStyle = ['#ff9f8f', '#8fd6c0', '#ffd23f', '#9fc4ff'][(r() * 4) | 0]; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.fillStyle = '#4a3a30'; g.beginPath(); g.arc(cx, cy, R - 4, 0, 7); g.fill();
    g.fillStyle = '#d99a4e'; g.beginPath(); g.ellipse(cx, cy + R - 11, 10, 6.5, 0, 0, 7); g.fill(); g.fillStyle = '#fbf1df'; g.beginPath(); g.ellipse(cx + 5, cy + R - 9, 5, 3.5, 0, 0, 7); g.fill(); g.fillStyle = '#111'; g.fillRect(cx + 5, cy + R - 14, 2, 2); }
  g.strokeStyle = '#ffffff'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12); g.lineWidth = 8; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); });
// the wall panel's screen: what one hamster makes vs what the house uses
function drawPanel(g, W, H, k, led) {
  g.fillStyle = '#0d1a16'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#8fd6c0'; g.font = '900 34px Inter'; g.textBaseline = 'middle'; g.fillText('POWER', 24, 34);
  g.font = '900 30px Inter'; g.fillStyle = '#e8fff6'; g.fillText('HAMSTER', 24, 96); g.fillText('HOUSE', 24, 176);
  g.fillStyle = '#1f3a32'; g.fillRect(200, 80, 290, 34); g.fillRect(200, 160, 290, 34);
  g.fillStyle = led ? '#7fe0a0' : '#3a6a5a'; g.fillRect(200, 80, 3, 34);
  g.fillStyle = '#ff5a5a'; g.fillRect(200, 160, 290 * k, 34);
  g.fillStyle = '#e8fff6'; g.font = '900 26px Inter'; g.textAlign = 'right'; g.fillText('0.5 W', 490, 136); g.fillText(`${Math.round(1200 * k).toLocaleString('en-US')} W`, 490, 216); g.textAlign = 'left';
}

// ---------------------------------------------------------------- the animals (our own; feet at y=0, facing +x)
function makeHamster(sc = 1) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.scale.setScalar(sc);
  const fur = std('#d6964c', { roughness: 0.92 }), cream = std('#fbf1df', { roughness: 0.92 }), pink = std('#f2a7a0', { roughness: 0.7 }), ink = std('#0e0c0c', { roughness: 0.15 });
  const torso = mesh(body, sph(1, 0.074, 0.05, 0.054), fur, [0, 0.055, 0]); torso.name = 'hamster';
  mesh(body, sph(1, 0.062, 0.036, 0.046), cream, [0.008, 0.045, 0]);
  const head = new THREE.Group(); head.position.set(0.06, 0.066, 0); body.add(head);
  mesh(head, sph(1, 0.044, 0.04, 0.042), fur, [0, 0, 0]);
  mesh(head, sph(1, 0.026, 0.02, 0.026), cream, [0.03, -0.012, 0]);
  mesh(head, sph(0.0062), pink, [0.055, -0.003, 0]);
  const EYES = []; for (const s of [-1, 1]) { const e = mesh(head, sph(0.0078), ink, [0.03, 0.013, s * 0.026], { cast: false }); EYES.push(e); mesh(e, sph(0.0022), new THREE.MeshBasicMaterial({ color: '#ffffff' }), [0.004, 0.003, 0], { cast: false }); }
  for (const s of [-1, 1]) { const ear = mesh(head, sph(1, 0.012, 0.014, 0.005), fur, [-0.008, 0.038, s * 0.024]); ear.rotation.x = s * 0.4; mesh(ear, sph(1, 0.008, 0.01, 0.004), pink, [0.001, 0, s * 0.002]); }
  const CHEEK = []; for (const s of [-1, 1]) CHEEK.push(mesh(head, sph(1, 0.02, 0.018, 0.018), fur, [0.018, -0.016, s * 0.028]));
  const mouth = mesh(head, sph(1, 0.012, 0.014, 0.011), std('#5a1e26'), [0.05, -0.03, 0], { cast: false }); mouth.scale.setScalar(0.01);
  { const pts = []; for (const s of [-1, 1]) for (const a of [-0.25, 0, 0.25]) { pts.push(0.05, -0.008, s * 0.012, 0.064, -0.006 + a * 0.02, s * (0.04 + Math.abs(a) * 0.01)); }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const wl = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#f6f0e6', transparent: true, opacity: 0.8 })); head.add(wl); }
  const LEGS = []; for (const [x, z] of [[0.038, 0.026], [0.038, -0.026], [-0.034, 0.03], [-0.034, -0.03]]) { const p = new THREE.Group(); p.position.set(x, 0.022, z); body.add(p); mesh(p, new THREE.CapsuleGeometry(0.0075, 0.007, 4, 8), pink, [0, -0.011, 0]); LEGS.push(p); }
  mesh(body, sph(0.007), pink, [-0.073, 0.04, 0]);
  // st: { ph (run phase), speed 0..1, sleep 0..1, yawn 0..1, pouch 0..1, look -1..1 }
  function update(st) {
    const sp = st.speed || 0, ph = st.ph || 0, sl = st.sleep || 0;
    LEGS.forEach((L, i) => { L.rotation.z = Math.sin(ph + (i < 2 ? 0 : Math.PI) + (i % 2) * 0.5) * 0.9 * sp * (1 - sl); });
    body.position.y = Math.abs(Math.sin(ph)) * 0.004 * sp * sc;
    torso.scale.y = 1 - 0.1 * sl; body.scale.set(sc * (1 - 0.2 * sl), sc, sc);
    head.rotation.z = -0.15 * sl + 0.25 * (st.yawn || 0); head.rotation.y = (st.look || 0) * 0.5;
    head.position.y = 0.066 - 0.004 * sl;
    for (const e of EYES) e.scale.y = Math.max(0.12, 1 - 0.9 * Math.max(sl, (st.yawn || 0) * 0.8));
    const pu = st.pouch || 0; CHEEK.forEach((c) => c.scale.setScalar(1 + 1.1 * pu));
    mouth.scale.setScalar(Math.max(0.01, st.yawn || 0));
  }
  return { root, update };
}
function makeDog() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const brown = std('#8a5a32', { roughness: 0.9 }), white = std('#f4ece0', { roughness: 0.9 }), ink = std('#141010', { roughness: 0.2 }), pink = std('#e07a86', { roughness: 0.6 });
  const torso = mesh(body, new THREE.CapsuleGeometry(0.085, 0.24, 8, 16), brown, [0, 0.175, 0]); torso.rotation.z = Math.PI / 2; torso.name = 'turnspit dog';
  mesh(body, sph(1, 0.1, 0.07, 0.07), white, [0.1, 0.15, 0]);
  const head = new THREE.Group(); head.position.set(0.21, 0.25, 0); body.add(head);
  mesh(head, sph(1, 0.075, 0.068, 0.068), brown, [0, 0, 0]);
  mesh(head, new THREE.CapsuleGeometry(0.035, 0.05, 6, 12), white, [0.07, -0.025, 0]).rotation.z = Math.PI / 2;
  mesh(head, sph(0.016), ink, [0.125, -0.018, 0]);
  const EYES = []; for (const s of [-1, 1]) { const e = mesh(head, sph(0.012), ink, [0.05, 0.022, s * 0.036], { cast: false }); EYES.push(e); mesh(e, sph(0.0035), new THREE.MeshBasicMaterial({ color: '#ffffff' }), [0.007, 0.004, 0], { cast: false }); }
  const EARS = []; for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(-0.01, 0.045, s * 0.055); head.add(p); const e = mesh(p, sph(1, 0.03, 0.055, 0.012), std('#5a3a20', { roughness: 0.9 }), [0, -0.045, s * 0.008]); e.rotation.x = s * 0.25; EARS.push(p); }
  const tongue = mesh(head, sph(1, 0.02, 0.006, 0.016), pink, [0.08, -0.06, 0], { cast: false });
  const LEGS = []; for (const [x, z] of [[0.13, 0.05], [0.13, -0.05], [-0.13, 0.05], [-0.13, -0.05]]) { const p = new THREE.Group(); p.position.set(x, 0.12, z); body.add(p); mesh(p, new THREE.CapsuleGeometry(0.026, 0.065, 4, 10), x > 0 ? white : brown, [0, -0.0585, 0]); LEGS.push(p); }
  const tail = new THREE.Group(); tail.position.set(-0.2, 0.2, 0); body.add(tail); mesh(tail, new THREE.CapsuleGeometry(0.018, 0.12, 4, 8), brown, [-0.06, 0.04, 0]).rotation.z = 1.0;
  // st: { ph, speed, curl 0..1, happy 0..1, tuck (legs in the air) 0..1 }
  function update(st) {
    const sp = st.speed || 0, ph = st.ph || 0, cu = st.curl || 0, tk = st.tuck || 0;
    LEGS.forEach((L, i) => { const sw = Math.sin(ph + (i < 2 ? 0 : Math.PI) + (i % 2) * Math.PI / 2) * 0.75 * sp; L.rotation.z = lerp(sw + (i < 2 ? -0.9 : 0.9) * tk, (i < 2 ? -1.45 : 1.45), cu); L.position.y = 0.12 + 0.0 * cu; });
    body.position.y = Math.abs(Math.sin(ph)) * 0.005 * sp - 0.075 * cu;
    torso.rotation.y = 0; body.rotation.y = 0;
    head.position.set(lerp(0.21, 0.2, cu), lerp(0.25, 0.17, cu), lerp(0, 0.07, cu)); head.rotation.z = -0.25 * cu + 0.1 * sp * Math.sin(ph * 2) * 0.3; head.rotation.y = 0.5 * cu;
    tail.rotation.z = Math.sin(ph * 2) * 0.5 * sp + (st.happy || 0) * 0.4 * Math.sin(ph * 3) - 1.2 * cu; tail.rotation.y = 1.3 * cu;
    EARS.forEach((e, i) => { e.rotation.z = Math.sin(ph + i) * 0.35 * sp; });
    for (const e of EYES) e.scale.y = Math.max(0.15, 1 - 0.85 * Math.max(cu, st.happy || 0));
    tongue.visible = sp > 0.3; tongue.position.y = -0.06 - Math.abs(Math.sin(ph)) * 0.006;
  }
  return { root, update };
}
// a running wheel (axis along z, the open side +z): rungs / slats, a back disc, two rims, an axle
function makeWheel(R, W, n, { rung = 0.0025, slat = null, disc = '#ff9f8f', rim = '#ffffff', wood = false } = {}) {
  const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
  const rimM = wood ? std('#7a5634', { roughness: 0.8 }) : std(rim, { roughness: 0.35, metalness: 0.4 });
  const discM = wood ? std('#6a4a2c', { roughness: 0.85 }) : std(disc, { roughness: 0.4 });
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2;
    const r = slat ? mesh(spin, new THREE.BoxGeometry(slat, 0.016, W), rimM, [Math.cos(a) * R, Math.sin(a) * R, 0]) : mesh(spin, new THREE.CylinderGeometry(rung, rung, W, 6).rotateX(Math.PI / 2), rimM, [Math.cos(a) * R, Math.sin(a) * R, 0]);
    r.rotation.z = slat ? a + Math.PI / 2 : 0; r.name = wood ? 'dog wheel slat' : 'wheel rung'; }
  for (const z of [-W / 2, W / 2]) mesh(spin, new THREE.TorusGeometry(R + 0.004, wood ? 0.02 : 0.006, 8, 64), rimM, [0, 0, z]).name = 'wheel rim';
  const d = mesh(spin, new THREE.CylinderGeometry(R + 0.006, R + 0.006, wood ? 0.02 : 0.006, 48).rotateX(Math.PI / 2), discM, [0, 0, -W / 2 - (wood ? 0.02 : 0.006)]); d.name = 'wheel back';
  if (!wood) for (let i = 0; i < 6; i++) { const s = mesh(spin, new THREE.BoxGeometry(0.008, R * 1.9, 0.003), std('#ffffff', { roughness: 0.4 }), [0, 0, -W / 2 - 0.0005]); s.rotation.z = i * Math.PI / 6; }
  else for (let i = 0; i < 6; i++) { const s = mesh(spin, new THREE.BoxGeometry(0.05, R * 1.95, 0.03), rimM, [0, 0, -W / 2 - 0.045]); s.rotation.z = i * Math.PI / 6; }
  mesh(g, new THREE.CylinderGeometry(wood ? 0.04 : 0.008, wood ? 0.04 : 0.008, wood ? 0.3 : 0.1, 12).rotateX(Math.PI / 2), std('#9a9a9a', { metalness: 0.8, roughness: 0.3 }), [0, 0, -W / 2 - (wood ? 0.17 : 0.05)]);
  return { g, spin };
}
// a small wheel unit for the crowds (instanced): a base, a rim, a hamster
function unitGeos() {
  return { base: new THREE.BoxGeometry(0.3, 0.03, 0.2), rim: new THREE.TorusGeometry(0.12, 0.012, 6, 28), ham: sph(1, 0.06, 0.042, 0.045, 12, 8), back: new THREE.CylinderGeometry(0.125, 0.125, 0.006, 24).rotateX(Math.PI / 2) };
}

// =====================================================================================================================
export function buildWorld(renderer, EVENTS, LINES) {
  const DUR = EVENTS.scene_end;
  JOINS.length = 0; JOINS.push(...SJ);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#dfe8e4', 0.0);
  const SETS = {};
  const mk = (k) => { const g = new THREE.Group(); g.position.copy(O[k]); scene.add(g); SETS[k] = g; return g; };
  const sTex = softTex();

  // ---------------------------------------------------------------- sky + lights (always present; only intensities change)
  const SUN = v3(0.55, 0.6, -0.6).normalize();
  const sky = skyDome('#5d93d6', '#a9cdee', '#f1e6d2', SUN); sky.material.fog = false; noOcclude(sky); scene.add(sky); sky.frustumCulled = false;
  const SKYD = [new THREE.Color('#5d93d6'), new THREE.Color('#a9cdee'), new THREE.Color('#f1e6d2')], SKYN = [new THREE.Color('#01030c'), new THREE.Color('#060c22'), new THREE.Color('#121a3a')];
  { const pm = new THREE.PMREMGenerator(renderer); const es = new THREE.Scene(); es.add(new THREE.Mesh(sky.geometry, sky.material)); const gnd = new THREE.Mesh(new THREE.CircleGeometry(800, 32), new THREE.MeshBasicMaterial({ color: '#9a9284' })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -5; es.add(gnd); scene.environment = pm.fromScene(es, 0.02, 0.1, 3000).texture; pm.dispose(); }
  const setSky = (day) => { const u = sky.material.uniforms; u.top.value.copy(SKYN[0]).lerp(SKYD[0], day); u.mid.value.copy(SKYN[1]).lerp(SKYD[1], day); u.hor.value.copy(SKYN[2]).lerp(SKYD[2], day); u.sun.value.set(SUN.x, lerp(-0.8, SUN.y, day), SUN.z).normalize(); };
  const hemi = new THREE.HemisphereLight('#e8f2ff', '#a08a70', 0.7); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff0d8', 2.6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02; key.shadow.radius = 3;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#cfe0ff', 0.5); scene.add(fill, fill.target);
  const ceil = new THREE.PointLight('#ffe2b8', 0, 0, 1.6); scene.add(ceil);
  const fireL = new THREE.PointLight('#ff8a3a', 0, 0, 1.6); scene.add(fireL);
  const ledL = new THREE.PointLight('#9fffc8', 0, 0, 2); scene.add(ledL);
  const lampL = new THREE.PointLight('#ffd9a0', 0, 0, 1.8); scene.add(lampL);
  const placeDir = (L, pos, tgt) => { L.position.copy(pos); L.target.position.copy(tgt); L.target.updateMatrixWorld(); };

  // a fire: logs, flame cones, glow sprites (returns an update)
  function makeFire(parent, pos, s = 1) {
    const g = new THREE.Group(); g.position.copy(pos); g.scale.setScalar(s); parent.add(g);
    const logM = std('#4a2e1a', { roughness: 0.9 }), emb = new THREE.MeshStandardMaterial({ color: '#2a1408', emissive: '#ff5a10', emissiveIntensity: 1.2, roughness: 0.9 });
    for (const [x, ry] of [[-0.05, 0.4], [0.06, -0.5], [0, 1.5]]) { const l = mesh(g, new THREE.CylinderGeometry(0.05, 0.055, 0.42, 10), x === 0 ? emb : logM, [x, 0.06 + (x === 0 ? 0.07 : 0), 0]); l.rotation.set(0, ry, Math.PI / 2); l.name = 'logs'; }
    const FL = []; const fm = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ map: flameTex, color: i % 3 ? '#ffb040' : '#ffe08a', transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); f.position.set((i - 4) * 0.04, 0.06, ((i * 7) % 3 - 1) * 0.04); f.userData.noOcclude = true; f.userData.noDepth = true; g.add(f); FL.push(f); }
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sTex, color: '#ff8a2a', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); glow.userData.noOcclude = true; glow.userData.noDepth = true; glow.position.set(0, 0.25, 0.05); g.add(glow);
    return (w, cam, k = 1) => { const cp = cam.position.clone(); g.worldToLocal(cp); FL.forEach((f, i) => { const fl = 0.75 + 0.25 * Math.sin(w * (9 + i) + i * 2) + 0.12 * Math.sin(w * 23 + i * 3); f.scale.set((0.13 + 0.04 * (i % 3)) * (0.9 + 0.1 * Math.sin(w * 17 + i)), (0.26 + 0.1 * (i % 2)) * fl * k, 1); f.rotation.set(0, Math.atan2(cp.x - f.position.x, cp.z - f.position.z), 0); }); glow.lookAt(cam.position); glow.scale.setScalar(0.7 + 0.08 * Math.sin(w * 13)); glow.visible = glow.getWorldPosition(v3()).distanceTo(cam.position) > 1.0; g.visible = k > 0.01; };
  }

  // ================================================================ L: the living room
  const LG = mk('L');
  const floor = mesh(LG, new THREE.PlaneGeometry(2 * XW, 5.2).rotateX(-Math.PI / 2), std(0xffffff, { map: (() => { const t = woodTex('#b07a4a', { planks: 9, seed: 5 }); t.repeat.set(2, 2); return t; })(), roughness: 0.55 }), [0, 0, 0.6], { cast: false });
  floor.userData.ground = true; floor.name = 'living-room floor';
  const wallM = std(0xffffff, { map: plasterTex('#bfe9dc', 21), roughness: 0.92 });
  const BACK = new THREE.Group(); LG.add(BACK);
  const wallPiece = (w, h, x, y) => mesh(BACK, new THREE.BoxGeometry(w, h, 0.08), wallM, [x, y, ZB - 0.04]);
  { const x0 = WINX - WINW / 2, x1 = WINX + WINW / 2;
    wallPiece(x0 + XW, HT, (x0 - XW) / 2, HT / 2); wallPiece(XW - x1, HT, (XW + x1) / 2, HT / 2);
    wallPiece(WINW, WY0, WINX, WY0 / 2); wallPiece(WINW, HT - WY1, WINX, (HT + WY1) / 2); }
  const frameM = std('#ffffff', { roughness: 0.45 });
  for (const [w, h, x, y] of [[WINW + 0.12, 0.07, WINX, WY0], [WINW + 0.12, 0.07, WINX, WY1], [0.07, WY1 - WY0, WINX - WINW / 2, (WY0 + WY1) / 2], [0.07, WY1 - WY0, WINX + WINW / 2, (WY0 + WY1) / 2], [0.04, WY1 - WY0, WINX, (WY0 + WY1) / 2]]) mesh(BACK, new THREE.BoxGeometry(w, h, 0.06), frameM, [x, y, ZB + 0.01]);
  mesh(BACK, new THREE.BoxGeometry(WINW + 0.2, 0.04, 0.18), frameM, [WINX, WY0 - 0.02, ZB + 0.08]);
  noOcclude(mesh(BACK, new THREE.PlaneGeometry(WINW, WY1 - WY0), new THREE.MeshStandardMaterial({ color: '#dff2ff', transparent: true, opacity: 0.1, roughness: 0.05, depthWrite: false }), [WINX, (WY0 + WY1) / 2, ZB - 0.02], { cast: false }));
  const SIDEW = []; for (const s of [-1, 1]) SIDEW.push(mesh(LG, new THREE.BoxGeometry(0.1, HT, 5.2), wallM, [s * (XW + 0.05), HT / 2, 0.6]));
  const ceilM = mesh(LG, new THREE.BoxGeometry(2 * XW + 0.2, 0.1, 5.2), std('#f6f2ea', { roughness: 0.95 }), [0, HT + 0.05, 0.6], { cast: false });
  mesh(LG, new THREE.BoxGeometry(2 * XW, 0.1, 0.02), std('#ffffff'), [0, 0.05, ZB + 0.01]);
  // the pendant (off until the house "turns on")
  const pend = new THREE.Group(); pend.position.set(1.1, HT, 0.7); LG.add(pend);
  mesh(pend, new THREE.CylinderGeometry(0.004, 0.004, 0.55, 6), std('#333'), [0, -0.27, 0]);
  mesh(pend, new THREE.SphereGeometry(0.17, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), std('#ff9f8f', { roughness: 0.5, side: THREE.DoubleSide }), [0, -0.55, 0]);
  const pendB = mesh(pend, new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshStandardMaterial({ color: '#fff6e0', emissive: '#fff0d0', emissiveIntensity: 0 }), [0, -0.57, 0], { cast: false });
  // the fireplace: a brick chimney breast, a firebox, a mantel
  const brickM = std(0xffffff, { map: brickTex(31), roughness: 0.95 });
  { const B = new THREE.Group(); B.position.set(FX, 0, 0); LG.add(B); const d = FZ - ZB, zc = (FZ + ZB) / 2;
    for (const s of [-1, 1]) mesh(B, new THREE.BoxGeometry(0.35, HT, d), brickM, [s * 0.575, HT / 2, zc]).name = 'fireplace';
    mesh(B, new THREE.BoxGeometry(0.8, HT - 0.85, d), brickM, [0, (HT + 0.85) / 2, zc]).name = 'fireplace';
    mesh(B, new THREE.BoxGeometry(0.8, 0.85, 0.06), std('#2a1a12', { roughness: 0.95 }), [0, 0.425, ZB + 0.03]);
    for (const s of [-1, 1]) mesh(B, new THREE.BoxGeometry(0.02, 0.85, d - 0.06), std('#3a2418', { roughness: 0.95 }), [s * 0.39, 0.425, zc + 0.03]);
    mesh(B, new THREE.BoxGeometry(1.7, 0.06, d + 0.22), std('#f6f1e8', { roughness: 0.4 }), [0, 1.16, zc + 0.08]).name = 'mantel';
    const hearth = mesh(B, new THREE.BoxGeometry(1.5, 0.04, 0.32), std('#5a5550', { roughness: 0.8 }), [0, 0.02, FZ + 0.16]); hearth.name = 'hearth';
    for (const [x, c] of [[-0.5, '#ffd23f'], [0.45, '#2fb5a0']]) mesh(B, new RoundedBoxGeometry(0.12, 0.22, 0.12, 2, 0.03), std(c, { roughness: 0.5 }), [x, 1.3, zc + 0.05]);
    { const fr = new THREE.Group(); fr.position.set(-0.05, 1.19, zc); B.add(fr); mesh(fr, new THREE.BoxGeometry(0.34, 0.26, 0.03), std('#ffffff', { roughness: 0.5 }), [0, 0.13, 0]); mesh(fr, new THREE.PlaneGeometry(0.28, 0.2), std(0xffffff, { map: canvasTex(128, 96, (g, w, h) => { g.fillStyle = '#9fd8ff'; g.fillRect(0, 0, w, h); g.fillStyle = '#5f8a34'; g.fillRect(0, h * 0.65, w, h); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(w * 0.75, h * 0.3, 12, 0, 7); g.fill(); }) }), [0, 0.13, 0.016], { cast: false }); }
  }
  const fireLR = makeFire(LG, v3(FX, 0.0, ZB + 0.2), 0.95);
  // the table, the wheel, the generator, the LED, the wire
  const tblM = std(0xffffff, { map: woodTex('#c08a5a', { planks: 4, seed: 9 }), roughness: 0.5 });
  mesh(LG, new RoundedBoxGeometry(1.0, 0.04, 0.62, 2, 0.01), tblM, [TBL.x, TOP - 0.02, TBL.z]).name = 'table';
  for (const [x, z] of [[-0.44, -0.25], [0.44, -0.25], [-0.44, 0.25], [0.44, 0.25]]) mesh(LG, new THREE.CylinderGeometry(0.022, 0.018, TOP - 0.04, 10), std('#8a5a3a', { roughness: 0.6 }), [TBL.x + x, (TOP - 0.04) / 2, TBL.z + z]).name = 'table leg';
  mesh(LG, new RoundedBoxGeometry(0.34, 0.02, 0.24, 2, 0.006), std('#8fd6c0', { roughness: 0.5 }), [WC.x, TOP + 0.01, WC.z - 0.03]).name = 'wheel base';
  for (const s of [-1, 1]) { const leg = mesh(LG, new THREE.BoxGeometry(0.014, WR + 0.03, 0.014), std('#8fd6c0', { roughness: 0.5 }), [WC.x + s * 0.06, TOP + 0.02 + (WR + 0.03) / 2 - 0.005, WC.z - WW / 2 - 0.045]); leg.rotation.z = -s * 0.36; }
  const HW0 = makeWheel(WR, WW, 72, { rung: 0.0032 }); HW0.g.position.copy(WC); LG.add(HW0.g);
  const genG = new THREE.Group(); genG.position.copy(GEN); LG.add(genG);
  const genCase = new THREE.MeshStandardMaterial({ color: '#4a4f56', roughness: 0.4, metalness: 0.6, transparent: true, opacity: 1 });
  mesh(genG, new THREE.CylinderGeometry(0.045, 0.045, 0.07, 24).rotateX(Math.PI / 2), genCase, [0, 0, 0]).name = 'generator';
  mesh(genG, new THREE.BoxGeometry(0.07, WC.y - TOP - 0.03, 0.05), std('#8fd6c0', { roughness: 0.5 }), [0, -(WC.y - TOP) / 2 + 0.005, 0]);
  const coilM = new THREE.MeshStandardMaterial({ color: '#c87533', metalness: 0.9, roughness: 0.3, emissive: '#ffb040', emissiveIntensity: 0 });
  const genIn = new THREE.Group(); genG.add(genIn); genIn.visible = false;
  for (const s of [-1, 1]) { const c = mesh(genIn, new THREE.TorusGeometry(0.016, 0.009, 8, 16), coilM, [s * 0.026, 0, 0]); c.rotation.y = Math.PI / 2; }
  const rotor = new THREE.Group(); genIn.add(rotor);
  mesh(rotor, new THREE.BoxGeometry(0.016, 0.03, 0.05), std('#e0483a', { roughness: 0.4 }), [0, 0.015, 0]); mesh(rotor, new THREE.BoxGeometry(0.016, 0.03, 0.05), std('#3a6ae0', { roughness: 0.4 }), [0, -0.015, 0]);
  const ledG = new THREE.Group(); ledG.position.copy(LED); LG.add(ledG);
  mesh(ledG, new THREE.CylinderGeometry(0.016, 0.018, 0.012, 16), std('#ffffff', { roughness: 0.4 }), [0, 0.006, 0]);
  const ledM = new THREE.MeshStandardMaterial({ color: '#d8ffe8', emissive: '#7fffb0', emissiveIntensity: 0, roughness: 0.1, transparent: true, opacity: 0.9 });
  mesh(ledG, new THREE.CapsuleGeometry(0.0065, 0.008, 4, 10), ledM, [0, 0.024, 0], { cast: false }).name = 'LED';
  const ledGlow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sTex, color: '#7fffb0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); ledGlow.userData.noOcclude = true; ledGlow.userData.noDepth = true; ledGlow.position.set(0, 0.026, 0); ledG.add(ledGlow);
  LG.add(makeCable([GEN.clone().add(v3(0, -0.01, -0.035)), v3(GEN.x + 0.05, TOP + 0.012, GEN.z - 0.05), v3(TBL.x + 0.2, TOP + 0.012, TBL.z - 0.3), v3(TBL.x + 0.25, TOP - 0.02, TBL.z - 0.33), v3(0.35, 0.012, -0.75), v3(PNL.x - 0.05, 0.012, ZB + 0.06), v3(PNL.x, 0.3, ZB + 0.03), v3(PNL.x, PNL.y - 0.3, ZB + 0.03)], 0.007));
  { const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([GEN.clone().add(v3(0.03, -0.02, 0)), v3(GEN.x + 0.12, TOP + 0.006, GEN.z + 0.02), v3(LED.x - 0.05, TOP + 0.006, LED.z - 0.04), LED.clone().add(v3(0, 0.004, -0.012))]), 40, 0.0028, 6), std('#e0483a', { roughness: 0.5 })); LG.add(wire); }
  // the wall power panel
  const panCan = document.createElement('canvas'); panCan.width = 512; panCan.height = 256; const panTex = new THREE.CanvasTexture(panCan); panTex.colorSpace = THREE.SRGBColorSpace;
  { const P = new THREE.Group(); P.position.copy(PNL); LG.add(P); mesh(P, new RoundedBoxGeometry(0.42, 0.3, 0.05, 2, 0.015), std('#f2f2ee', { roughness: 0.45 }), [0, 0, 0]).name = 'power panel';
    mesh(P, new THREE.PlaneGeometry(0.36, 0.18), new THREE.MeshBasicMaterial({ map: panTex, toneMapped: false }), [0, 0.0, 0.026], { cast: false }); }
  let panKey = ''; const setPanel = (k, led) => { const s = `${k.toFixed(3)}${led}`; if (s === panKey) return; panKey = s; drawPanel(panCan.getContext('2d'), 512, 256, k, led); panTex.needsUpdate = true; };
  // the appliances: a TV, a floor lamp, a fridge, an oven (they glow on when the house "uses" its 1,200 W)
  const tvOn = canvasTex(256, 144, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#3a8ad8'); gr.addColorStop(1, '#8fd6c0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(w * 0.3, h * 0.55, 26, 0, 7); g.fill(); g.fillStyle = '#ff9f8f'; g.fillRect(w * 0.55, h * 0.35, 70, 50); });
  const tvOff = canvasTex(16, 16, (g, w, h) => { g.fillStyle = '#0c0d10'; g.fillRect(0, 0, w, h); });
  const TV = makeFlatTV(tvOff); TV.g.position.set(-XW + 0.3, 0, -0.55); TV.g.rotation.y = Math.PI / 2; LG.add(TV.g);
  const lamp = makeLamp('#ffe6b0'); lamp.position.set(-XW + 0.35, 0, -1.55); LG.add(lamp);
  const lampShade = []; lamp.traverse((o) => { if (o.material && o.material.emissive && o.material.emissiveIntensity > 1) lampShade.push(o.material); });
  const sofa = makeSofa('#ff9f8f'); sofa.position.set(-XW + 0.55, 0, 1.25); sofa.rotation.y = Math.PI / 2; LG.add(sofa);
  const rug = makeRug(1.5, 1.0, '#ffd23f', '#e0785e'); rug.position.set(-1.45, 0.003, 0.35); rug.receiveShadow = true; LG.add(rug);
  const APP = new THREE.Group(); LG.add(APP);
  const frM = std('#f5f5f2', { roughness: 0.32 });
  const fridge = new THREE.Group(); fridge.position.set(XW - 0.38, 0, -1.0); fridge.rotation.y = -Math.PI / 2; APP.add(fridge);
  mesh(fridge, new RoundedBoxGeometry(0.72, 1.8, 0.68, 3, 0.03), frM, [0, 0.92, 0]).name = 'fridge';
  mesh(fridge, new THREE.BoxGeometry(0.7, 0.008, 0.01), std('#cfd6da', { metalness: 0.6 }), [0, 1.3, 0.345]);
  for (const y of [1.0, 1.55]) mesh(fridge, new THREE.BoxGeometry(0.025, 0.3, 0.03), std('#cfd6da', { metalness: 0.7, roughness: 0.25 }), [0.3, y, 0.36]);
  const fridgeLed = new THREE.MeshStandardMaterial({ color: '#8fd6ff', emissive: '#8fd6ff', emissiveIntensity: 0 }); mesh(fridge, new THREE.BoxGeometry(0.1, 0.03, 0.005), fridgeLed, [-0.15, 1.45, 0.345], { cast: false });
  const oven = new THREE.Group(); oven.position.set(XW - 0.33, 0, 0.1); oven.rotation.y = -Math.PI / 2; APP.add(oven);
  mesh(oven, new THREE.BoxGeometry(0.62, 0.9, 0.6), std('#ff9f8f', { roughness: 0.55 }), [0, 0.45, 0]).name = 'oven';
  mesh(oven, new THREE.BoxGeometry(0.66, 0.04, 0.64), std('#f6f1e8', { roughness: 0.35 }), [0, 0.92, 0]);
  const ovenGl = new THREE.MeshStandardMaterial({ color: '#1a1414', emissive: '#ff7a2a', emissiveIntensity: 0, roughness: 0.1 }); mesh(oven, new THREE.BoxGeometry(0.44, 0.3, 0.01), ovenGl, [0, 0.42, 0.302], { cast: false });
  mesh(oven, new THREE.BoxGeometry(0.42, 0.025, 0.03), std('#d8d8d8', { metalness: 0.8 }), [0, 0.66, 0.32]);
  // outside the window: a lawn and trees (seen through the glass)
  { const lawn = mesh(LG, new THREE.PlaneGeometry(40, 20).rotateX(-Math.PI / 2), std(0xffffff, { map: lawnTex(), roughness: 0.95 }), [0, -0.05, ZB - 10.2], { cast: false }); void lawn;
    const q = mulberry(5); for (const [x, z, s] of [[5.2, -7.5, 1.0], [-1.5, -9, 1.1], [8, -11, 0.9]]) { const tr = makeLeafyTree(q, s); tr.position.set(x, 0, z); LG.add(tr); } }
  const moon = mesh(LG, new THREE.SphereGeometry(1.1, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff3d0', transparent: true, toneMapped: false, fog: false }), [14, 6.2, -30], { cast: false }); noOcclude(moon);
  // the crowd of wheels (n5-n7): instanced units on the floor, stacked
  const UG = unitGeos();
  const CELLS = []; { const r = mulberry(19);
    for (let ix = 0; ix < 16; ix++) for (let iz = 0; iz < 13; iz++) { const x = -2.7 + ix * 0.36, z = -1.75 + iz * 0.36;
      if (x > TBL.x - 0.68 && x < TBL.x + 0.68 && z > TBL.z - 0.5 && z < TBL.z + 0.5) continue;
      if (x > HA.x - 0.42 && x < HA.x + 0.42 && z > HA.z - 0.4 && z < HA.z + 0.4) continue;
      if (x < FX + 0.95 && z < FZ + 0.4) continue;
      if (x > XW - 0.85 && z < 0.55) continue;
      if (x < -XW + 0.75 && z < 0.4) continue;
      if (x < -XW + 1.15 && z > 0.65) continue;
      const lv = 1 + ((r() * 3.2) | 0);
      for (let k = 0; k < lv; k++) CELLS.push([x + (r() - 0.5) * 0.03, z + (r() - 0.5) * 0.03, k, r(), Math.hypot(x - WC.x, z - WC.z)]); } }
  const NU = CELLS.length;
  const crowdM = { base: std('#8fd6c0', { roughness: 0.5 }), rim: std('#ffffff', { roughness: 0.4, metalness: 0.3 }), ham: std('#d6964c', { roughness: 0.9 }), back: std('#ff9f8f', { roughness: 0.5 }) };
  const CROWD = {}; for (const k of ['base', 'rim', 'ham', 'back']) { const im = new THREE.InstancedMesh(UG[k], crowdM[k], NU); im.castShadow = true; im.receiveShadow = true; im.userData.noOcclude = true; im.frustumCulled = false; LG.add(im); CROWD[k] = im; }
  const im4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler();

  // ================================================================ X: outside the house
  const XG = mk('X');
  const lawnX = mesh(XG, new THREE.PlaneGeometry(80, 60).rotateX(-Math.PI / 2), std(0xffffff, { map: lawnTex(), roughness: 0.95 }), [0, 0, 5], { cast: false }); lawnX.userData.ground = true; lawnX.name = 'lawn';
  const drive = mesh(XG, new THREE.PlaneGeometry(3.2, 16).rotateX(-Math.PI / 2), std(0xffffff, { map: concTex(), roughness: 0.85 }), [6.0, 0.004, 9.5], { cast: false }); drive.userData.ground = true; drive.name = 'driveway';
  mesh(XG, new THREE.PlaneGeometry(80, 5).rotateX(-Math.PI / 2), std('#4a4a4e', { roughness: 0.9 }), [0, 0.006, 19.5], { cast: false });
  const HOUSE = new THREE.Group(); XG.add(HOUSE);
  const clapM = std(0xffffff, { map: clapTex('#8fd6c0', 77), roughness: 0.85 });
  const WALLS = new THREE.Group(); HOUSE.add(WALLS);
  mesh(WALLS, new THREE.BoxGeometry(7.0, 3.0, 6.0), clapM, [0, 1.9, 0]).name = 'house';
  mesh(HOUSE, new THREE.BoxGeometry(7.1, 0.4, 6.1), std('#8a7a6a', { roughness: 0.95 }), [0, 0.2, 0]).name = 'foundation';
  for (const [x, w, h, y] of [[-2.2, 1.2, 1.1, 2.0], [2.2, 1.2, 1.1, 2.0]]) { mesh(WALLS, new THREE.PlaneGeometry(w, h), std(0xffffff, { map: packedTex(x > 0 ? 3 : 4), roughness: 0.6 }), [x, y, 3.011], { cast: false }); }
  mesh(WALLS, new THREE.BoxGeometry(1.0, 2.1, 0.06), std('#e0785e', { roughness: 0.6 }), [0.5, 1.45, 3.02]).name = 'front door';
  mesh(HOUSE, new THREE.BoxGeometry(1.6, 0.2, 0.7), std('#9a8a7a', { roughness: 0.95 }), [0.5, 0.1, 3.4]).name = 'step';
  const ROOF = new THREE.Group(); ROOF.position.set(0, 3.4, 0); HOUSE.add(ROOF);
  { const sh = new THREE.Shape(); sh.moveTo(-3.5, 0); sh.lineTo(3.5, 0); sh.lineTo(0, 1.8); sh.closePath();
    const rg = new THREE.ExtrudeGeometry(sh, { depth: 7.6, bevelEnabled: false }); rg.translate(0, 0, -3.8); rg.rotateY(Math.PI / 2);
    mesh(ROOF, rg, std(0xffffff, { map: shingleTex('#6a4e44', 9), roughness: 0.85 }), [0, 0, 0]).name = 'roof'; }
  const chim = mesh(HOUSE, new THREE.BoxGeometry(0.7, 3.0, 0.7), std(0xffffff, { map: brickTex(32), roughness: 0.95 }), [CHIM.x - O.X.x, 4.5, CHIM.z - O.X.z]); chim.name = 'chimney';
  // wheels spilling out of the door (n8)
  const SPILL = []; for (let i = 0; i < 7; i++) { const u = new THREE.Group(); const w = mesh(u, UG.rim, crowdM.rim, [0, 0.13, 0]); w.rotation.y = 0; mesh(u, UG.back, crowdM.back, [0, 0.13, -0.01]); mesh(u, UG.ham, crowdM.ham, [0, 0.055, 0]); XG.add(u); SPILL.push(u); }
  const popW = new THREE.Group(); { mesh(popW, UG.rim, crowdM.rim, [0, 0, 0]); mesh(popW, UG.back, crowdM.back, [0, 0, -0.01]); mesh(popW, UG.ham, crowdM.ham, [0, -0.08, 0]); } popW.scale.setScalar(2.6); XG.add(popW);
  { const q = mulberry(8); for (const [x, z, s] of [[-6.5, -4, 1.2], [8.5, -5, 1.1], [-9, 6, 1.0], [11, 2, 1.2], [-11, -10, 1.0]]) { const tr = makeLeafyTree(q, s); tr.position.set(x, 0, z); XG.add(tr); }
    for (const [x, z, c] of [[-13, -14, '#ffc98a'], [12, -15, '#c7b3f0'], [-2, -22, '#ffd6e0']]) { const b = makeBungalow(q, { color: c }); b.position.set(x, 0, z); XG.add(b); }
    mesh(XG, new RoundedBoxGeometry(8, 0.9, 0.7, 3, 0.25), std('#3f7a34', { roughness: 0.9 }), [-6.5, 0.45, 14.5]); }
  // the truck (our own; no logo): a cab, a chassis, a tipping bed
  const truck = new THREE.Group(); truck.position.copy(TRK).sub(O.X); XG.add(truck);
  const paint = std('#ff9f8f', { roughness: 0.35, metalness: 0.3 }), dark = std('#2a2a2e', { roughness: 0.6 });
  mesh(truck, new THREE.BoxGeometry(2.0, 0.35, 4.6), dark, [0, 0.7, 0.4]);
  mesh(truck, new RoundedBoxGeometry(2.1, 1.5, 1.6, 3, 0.12), paint, [0, 1.55, 1.9]).name = 'truck';
  mesh(truck, new THREE.BoxGeometry(1.9, 0.6, 0.05), std('#1d2a38', { roughness: 0.05, metalness: 0.6 }), [0, 1.85, 2.71]);
  for (const z of [-1.2, 0.1, 1.9]) for (const s of [-1, 1]) { const w = mesh(truck, new THREE.CylinderGeometry(0.42, 0.42, 0.32, 20), std('#1a1a1c', { roughness: 0.8 }), [s * 0.95, 0.42, z]); w.rotation.z = Math.PI / 2; w.name = 'truck wheel'; }
  const bed = new THREE.Group(); bed.position.set(0, 0.9, -1.85); truck.add(bed);
  { const bm = std('#ffd23f', { roughness: 0.5, metalness: 0.2 }); mesh(bed, new THREE.BoxGeometry(2.1, 0.08, 2.9), bm, [0, 0.04, 1.45]); for (const s of [-1, 1]) mesh(bed, new THREE.BoxGeometry(0.08, 0.8, 2.9), bm, [s * 1.01, 0.44, 1.45]); mesh(bed, new THREE.BoxGeometry(2.1, 0.8, 0.08), bm, [0, 0.44, 2.86]);
    const load = mesh(bed, new THREE.BoxGeometry(1.94, 0.55, 2.7), std(0xffffff, { map: seedTex(), roughness: 0.95 }), [0, 0.35, 1.5]); load.name = 'seed load'; bed.userData.load = load; }
  const mount = mesh(XG, new THREE.ConeGeometry(1, 1, 40, 4), std(0xffffff, { map: seedTex(), roughness: 0.95 }), [MNT.x - O.X.x, 0.5, MNT.z - O.X.z]); mount.name = 'seed mountain';
  const POURN = 220; const pourG = new THREE.BufferGeometry(); pourG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(POURN * 3), 3));
  const pour = new THREE.Points(pourG, new THREE.PointsMaterial({ color: '#c9a46a', size: 0.06, transparent: true, opacity: 1 })); pour.frustumCulled = false; noOcclude(pour); XG.add(pour);
  // the balance scale: food on the left, electricity on the right
  const scale = new THREE.Group(); scale.position.copy(SCL).sub(O.X); XG.add(scale);
  const brassM = std('#c9a24a', { roughness: 0.3, metalness: 0.85 });
  mesh(scale, new THREE.CylinderGeometry(0.7, 0.85, 0.2, 32), std('#5a4a3a', { roughness: 0.7 }), [0, 0.1, 0]).name = 'scale base';
  mesh(scale, new THREE.CylinderGeometry(0.07, 0.09, 2.3, 16), brassM, [0, 1.35, 0]).name = 'scale post';
  const beam = new THREE.Group(); beam.position.set(0, 2.5, 0); scale.add(beam);
  mesh(beam, new THREE.BoxGeometry(2.8, 0.1, 0.1), brassM, [0, 0, 0]).name = 'scale beam'; mesh(beam, new THREE.SphereGeometry(0.12, 16, 12), brassM, [0, 0, 0]);
  const PANS = []; for (const s of [-1, 1]) { const p = new THREE.Group(); scale.add(p); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; const c = mesh(p, new THREE.CylinderGeometry(0.008, 0.008, 1.0, 6), brassM, [Math.cos(a) * 0.32, -0.5, Math.sin(a) * 0.32]); c.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); }
    mesh(p, new THREE.CylinderGeometry(0.62, 0.5, 0.08, 32), brassM, [0, -1.0, 0]).name = 'scale pan'; PANS.push(p); }
  { const L0 = PANS[0], R0 = PANS[1]; const sackM = std('#d8c49a', { roughness: 0.95 });
    for (const [x, y, z, r] of [[-0.18, -0.78, 0.05, 0.1], [0.2, -0.78, -0.05, -0.15], [0.0, -0.5, 0.0, 0.05]]) { const s = mesh(L0, new RoundedBoxGeometry(0.42, 0.3, 0.3, 3, 0.1), sackM, [x, y, z]); s.rotation.y = r; s.name = 'seed sack'; }
    mesh(L0, new THREE.PlaneGeometry(0.9, 0.45), std(0xffffff, { map: signTex2(['FOOD'], '#e0785e', '#ffffff'), roughness: 0.6 }), [0, -0.05, 0.05], { cast: false });
    const bulb = mesh(R0, new THREE.SphereGeometry(0.17, 24, 16), new THREE.MeshStandardMaterial({ color: '#fff8d8', emissive: '#ffe07a', emissiveIntensity: 1.2, roughness: 0.1, transparent: true, opacity: 0.9 }), [0, -0.72, 0]); bulb.name = 'bulb';
    mesh(R0, new THREE.CylinderGeometry(0.08, 0.08, 0.12, 16), std('#b0b0b0', { metalness: 0.8 }), [0, -0.92, 0]);
    mesh(R0, new THREE.PlaneGeometry(0.9, 0.45), std(0xffffff, { map: signTex2(['POWER'], '#3a6ae0', '#ffffff'), roughness: 0.6 }), [0, -0.05, 0.05], { cast: false }); }

  // ================================================================ K: a kitchen in the 1700s (sepia)
  const KG = mk('K');
  const KFL = mesh(KG, new THREE.PlaneGeometry(9, 7).rotateX(-Math.PI / 2), std(0xffffff, { map: stoneTex(14), roughness: 0.9 }), [0, 0, 0.8], { cast: false }); KFL.userData.ground = true; KFL.name = 'kitchen floor';
  const stoneM = std(0xffffff, { map: stoneTex(15), roughness: 0.95 });
  mesh(KG, new THREE.BoxGeometry(9, 3.4, 0.2), stoneM, [0, 1.7, KZB - 0.1]);
  mesh(KG, new THREE.BoxGeometry(0.2, 3.4, 7), stoneM, [-4.5, 1.7, 0.8]); mesh(KG, new THREE.BoxGeometry(0.2, 3.4, 7), stoneM, [4.5, 1.7, 0.8]);
  for (const x of [-3, -1, 1, 3]) mesh(KG, new THREE.BoxGeometry(0.22, 0.25, 7), std('#3a2a1c', { roughness: 0.85 }), [x, 3.2, 0.8]);
  mesh(KG, new THREE.BoxGeometry(9, 0.1, 7), std('#4a3828', { roughness: 0.9 }), [0, 3.4, 0.8], { cast: false });
  { // the hearth: a stone breast, a big opening, an oak lintel, a mantel
    const zc = (KZB - 1.6) / 2, d = -1.6 - KZB;
    for (const s of [-1, 1]) mesh(KG, new THREE.BoxGeometry(0.45, 3.4, d), stoneM, [s * 1.175, 1.7, zc]).name = 'hearth';
    mesh(KG, new THREE.BoxGeometry(1.9, 1.65, d), stoneM, [0, 2.575, zc]).name = 'hearth';
    mesh(KG, new THREE.BoxGeometry(2.1, 0.22, 0.25), std('#4a3220', { roughness: 0.85 }), [0, 1.65, -1.55]).name = 'lintel';
    mesh(KG, new THREE.BoxGeometry(2.9, 0.07, 0.3), std('#5a3c24', { roughness: 0.85 }), [0, 1.8, -1.5]).name = 'mantel';
    mesh(KG, new THREE.BoxGeometry(1.9, 1.5, 0.05), std('#1a120c', { roughness: 0.95 }), [0, 0.75, KZB + 0.12]);
    for (const [x, c] of [[-1.15, '#b06a3a'], [-0.7, '#8a8a8a'], [-0.35, '#b06a3a']]) { const p = mesh(KG, new THREE.CylinderGeometry(0.11, 0.09, 0.14, 16), std(c, { roughness: 0.4, metalness: 0.7 }), [x, 1.92, -1.5]); p.name = 'pot'; } }
  const fireK = makeFire(KG, v3(0, 0, -2.05), 1.5);
  // the spit, the firedogs, the roast, the pulley
  const ironM = std('#2a2826', { roughness: 0.55, metalness: 0.6 });
  for (const x of [-0.75, 0.75]) { mesh(KG, new THREE.BoxGeometry(0.04, 0.75, 0.04), ironM, [x, 0.375, SPIT.z - O.K.z]).name = 'firedog'; mesh(KG, new THREE.BoxGeometry(0.04, 0.04, 0.4), ironM, [x, 0.02, SPIT.z - O.K.z]); mesh(KG, new THREE.TorusGeometry(0.03, 0.01, 6, 12), ironM, [x, 0.77, SPIT.z - O.K.z]); }
  const spitG = new THREE.Group(); spitG.position.copy(SPIT).sub(O.K); KG.add(spitG);
  mesh(spitG, new THREE.CylinderGeometry(0.012, 0.012, 2.55, 8).rotateZ(Math.PI / 2), ironM, [0.17, 0, 0]).name = 'spit';
  const roast = mesh(spitG, sph(1, 0.28, 0.17, 0.17), std('#8a4a22', { roughness: 0.55 }), [0, 0, 0]); roast.name = 'roast';
  mesh(spitG, sph(1, 0.06, 0.05, 0.05), std('#f2e6d0', { roughness: 0.6 }), [0.29, 0, 0]);
  const pulley = mesh(spitG, new THREE.CylinderGeometry(0.09, 0.09, 0.04, 20).rotateZ(Math.PI / 2), std('#6a4a2c', { roughness: 0.8 }), [PUL.x - SPIT.x, 0, 0]); pulley.name = 'pulley';
  // the dog wheel on the wall, the belt
  const DWH = makeWheel(DR, DW, 40, { slat: 0.079, wood: true }); DWH.g.position.copy(DWC).sub(O.K); KG.add(DWH.g);
  const beltM = std('#3a2414', { roughness: 0.8 });
  const BELT = new THREE.Group(); KG.add(BELT);
  for (const s of [-1, 1]) { const a = DWC.clone().sub(O.K).add(v3(-DR - 0.02, s * 0.06, DW / 2 + 0.01)), b = PUL.clone().sub(O.K).add(v3(0, s * 0.09, 0)); const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 8, 0.009, 6), beltM); m.castShadow = true; m.name = 'belt'; BELT.add(m); }
  // the clockwork roasting jack: a brass box of gears, a weight on a cord, a chain to the spit
  const jack = new THREE.Group(); jack.position.copy(JACK).sub(O.K); KG.add(jack);
  mesh(jack, new THREE.BoxGeometry(0.26, 0.2, 0.16), std('#2a2018', { roughness: 0.6, metalness: 0.4 }), [0, 0.1, 0]).name = 'roasting jack';
  const GEARS = []; for (const [x, y, r] of [[-0.06, 0.1, 0.055], [0.06, 0.12, 0.04], [0.04, 0.05, 0.03]]) { const gr = new THREE.Group(); gr.position.set(x, y, 0.085); jack.add(gr); mesh(gr, new THREE.CylinderGeometry(r, r, 0.012, 16).rotateX(Math.PI / 2), std('#e0b860', { roughness: 0.25, metalness: 0.9 }), [0, 0, 0]); for (let i = 0; i < 10; i++) { const tth = mesh(gr, new THREE.BoxGeometry(0.012, 0.012, 0.012), std('#e0b860', { metalness: 0.9, roughness: 0.25 }), [Math.cos(i * 0.628) * r, Math.sin(i * 0.628) * r, 0]); tth.rotation.z = i * 0.628; } GEARS.push(gr); }
  const fly = new THREE.Group(); fly.position.set(0, 0.24, 0); jack.add(fly); mesh(fly, new THREE.CylinderGeometry(0.005, 0.005, 0.08, 6), brassM, [0, 0, 0]); for (const s of [-1, 1]) mesh(fly, new THREE.BoxGeometry(0.1, 0.04, 0.004), brassM, [s * 0.05, 0.03, 0]);
  const weight = new THREE.Group(); jack.add(weight); const cord = mesh(weight, new THREE.CylinderGeometry(0.003, 0.003, 1, 4), std('#3a2a1a'), [-0.14, -0.5, 0]); const wgt = mesh(weight, new THREE.CylinderGeometry(0.045, 0.045, 0.14, 12), ironM, [-0.14, -1.0, 0]); wgt.name = 'jack weight';
  const chain = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(JACK.clone().sub(O.K).add(v3(0.1, 0.02, 0)), PUL.clone().sub(O.K).add(v3(0, 0.09, 0))), 8, 0.006, 6), std('#5a5550', { metalness: 0.8, roughness: 0.35 })); KG.add(chain);
  // a table with bread and a jug, hanging pans, a window glow
  { const tb = new THREE.Group(); tb.position.set(-2.6, 0, -0.6); KG.add(tb); mesh(tb, new THREE.BoxGeometry(1.4, 0.07, 0.75), std(0xffffff, { map: woodTex('#7a5534', { planks: 4, seed: 3 }), roughness: 0.8 }), [0, 0.8, 0]).name = 'kitchen table'; for (const [x, z] of [[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]]) mesh(tb, new THREE.BoxGeometry(0.07, 0.77, 0.07), std('#5a3c24'), [x, 0.385, z]);
    mesh(tb, sph(1, 0.16, 0.08, 0.1), std('#c08a4a', { roughness: 0.7 }), [-0.2, 0.9, 0]); mesh(tb, new THREE.CylinderGeometry(0.07, 0.09, 0.24, 16), std('#d8c8a8', { roughness: 0.5 }), [0.3, 0.955, 0.05]);
    mesh(KG, new THREE.PlaneGeometry(1.0, 1.4), new THREE.MeshBasicMaterial({ color: '#fff2d0' }), [-4.38, 1.9, -0.2]).rotation.y = Math.PI / 2; }
  const KDUST = []; for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sTex, color: '#fff2d0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); m.userData.noDepth = true; m.userData.noOcclude = true; KG.add(m); KDUST.push(m); }

  // ================================================================ the animals
  const ham = makeHamster(0.85); LG.add(ham.root);
  const dog = makeDog(); KG.add(dog.root);

  // ================================================================ the host
  const host = makeHuman(PRESETS.host, 7); scene.add(host.root);
  host.root.traverse((o) => { if (o.material && o.material.sheen !== undefined && o.material.emissive) o.material.emissive.multiplyScalar(0.25); });
  const lowestY = (o) => { let m = 1e9; const v = v3(); o.traverse((c) => { if (!c.isMesh || c.material.depthWrite === false) return; const p = c.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(c.matrixWorld); m = Math.min(m, v.y); } }); return m; };
  for (let i = 0; i < 6; i++) host.update(0, { pos: v3(), yaw: 0 });
  host.root.updateMatrixWorld(true);
  const SOLE = -Math.min(lowestY(host.legs.L.kn), lowestY(host.legs.R.kn));
  const SWEAT = []; for (let i = 0; i < 4; i++) { const d = mesh(scene, new THREE.SphereGeometry(0.006, 10, 8), new THREE.MeshStandardMaterial({ color: '#8fd4ff', roughness: 0.05, transparent: true, opacity: 0.85, emissive: '#6fc8ff', emissiveIntensity: 0.3 }), [0, -50, 0], { cast: false }); d.scale.set(1, 1.5, 1); d.userData.noOcclude = true; SWEAT.push(d); }
  let poseT = null;
  const pose = (t, o) => { const n = poseT === null || Math.abs(t - poseT) > 0.2 ? 8 : 1; poseT = t; for (let i = 0; i < n; i++) { host.update(t, o); host.root.updateMatrixWorld(true); } host.root.visible = true; };
  const headW = () => host.head.getWorldPosition(v3());
  const VO = EVENTS.vo;
  const talkAt = (t) => { for (const k in VO) { const L = LINES[k]; if (!L || !L.env) continue; const s = VO[k]; if (t >= s && t < s + L.duration) return clamp(L.env[Math.min(L.env.length - 1, Math.floor((t - s) * 60))] * 1.1, 0, 1); } return 0; };
  // expressions: one readable face per line, the one big reaction on "a hundred and fifty kilos"
  const EXL = [[0, 'smug'], [1.2, 'proud'], [3.4, 'smug'], [4.82, 'proudChin'], [5.3, 'proud'], [8.6, 'excited'], [10.74, 'deadpan'], [14.62, 'worried'], [17.86, 'sly'], [19.45, 'excited'],
    [20.72, 'nervous'], [23.95, 'worried'], [28.86, 'worried'], [31.2, 'nervous'], [32.36, 'ohno'], [33.1, 'nervous'], [34.5, 'deadpan'], [36.62, 'shock'], [37.2, 'excited'], [37.7, 'sly'],
    [39.72, 'proud'], [47.92, 'proudChin'], [49.54, 'sly']];
  const LOOPEX = [[-9, 'smug']];
  const REST = [0.06, 0.12, 0.3, 0];
  const FKP = {
    rest: { L: { fk: REST, grip: 0.35 }, R: { fk: REST, grip: 0.35 } },
    spread: { L: { fk: [0.25, 1.2, 0.25, 0], spread: 1, grip: 0.05 }, R: { fk: [0.25, 1.2, 0.25, 0], spread: 1, grip: 0.05 } },
    pointUp: { L: { fk: REST, grip: 0.35 }, R: { fk: [2.4, 0.12, 0.05, 0], point: 1, grip: 0.8 } },
    present: { L: { fk: REST, grip: 0.3 }, R: { fk: [0.75, 0.95, 0.25, 0], spread: 1, grip: 0.05 } },
    presentL: { L: { fk: [0.75, 0.95, 0.25, 0], spread: 1, grip: 0.05 }, R: { fk: REST, grip: 0.3 } },
    hips: { L: { fk: [0.1, 0.55, 1.5, 0], grip: 0.6 }, R: { fk: [0.1, 0.55, 1.5, 0], grip: 0.6 } },
  };
  const blendFK = (a, b, k) => { const o = {}; for (const s of ['L', 'R']) { const x = a[s], y = b[s]; o[s] = { fk: x.fk.map((v, i) => lerp(v, y.fk[i], k)), grip: lerp(x.grip ?? 0.2, y.grip ?? 0.2, k), spread: lerp(x.spread || 0, y.spread || 0, k), point: lerp(x.point || 0, y.point || 0, k) }; } return o; };
  const fkAt = (list, t, f = 0.22) => { let o = FKP[list[0][1]]; for (let i = 1; i < list.length; i++) { if (t < list[i][0]) break; const k = smooth((t - list[i][0]) / f); o = blendFK(o, FKP[list[i][1]], k); } return o; };
  const crossed = (pos, yaw) => ({ L: { target: loc(pos, yaw, 0.12, 1.22, 0.2), pole: loc(pos, yaw, -0.55, 1.0, 0.1), grip: 0.6 }, R: { target: loc(pos, yaw, -0.12, 1.26, 0.22), pole: loc(pos, yaw, 0.55, 1.0, 0.1), grip: 0.6 } });
  const cheeks = (pos, yaw, up) => { const hp = loc(pos, yaw, 0, 1.6, 0.05);
    return { L: { target: loc(pos, yaw, 0.26, 0.86, 0.06).lerp(loc(hp, yaw, 0.15, -0.05, 0.1).sub(hp).add(hp), up), pole: loc(pos, yaw, 0.7, 0.9, -0.2), spread: 1, grip: 0.08 },
      R: { target: loc(pos, yaw, -0.26, 0.86, 0.06).lerp(loc(hp, yaw, -0.15, -0.05, 0.1).sub(hp).add(hp), up), pole: loc(pos, yaw, -0.7, 0.9, -0.2), spread: 1, grip: 0.08 } }; };
  const HEADA = v3(HA.x, 1.6, HA.z);

  // where you are, per moment (pos = feet, before SOLE); returns null when you are not in the shot's place
  function hostState(t, ht, cam, set) {
    const talk = talkAt(t);
    if (set === 'L' && (ht < J.IN || t >= J.L2)) {   // ---- frame 1 / the loop / "Still genius."
      const pos = HA.clone().add(v3(0, SOLE, 0)), end = t >= J.L2 && ht >= 0;
      let arms = fkAt([[0, 'hips'], [2.95, 'present'], [4.7, 'hips']], ht), look = cam.position.clone(), turn = 0, nod = 0.02;
      if (ht >= 3.0 && ht < 4.5) { look = WC.clone(); turn = 0.35 * smooth(ramp(ht, 3.0, 3.25)); }
      if (end) { arms = fkAt([[0, 'hips']], t); if (t >= 49.54) { look = WC.clone(); turn = 0.45 * smooth(ramp(t, 49.54, 49.8)); } nod = t >= 48.3 && t < 48.9 ? -0.16 : 0.02; }
      pose(t, { pos, yaw: 0, expr: exprAt(ht < 0 ? LOOPEX : EXL, ht), look, talk, nod, turn, arms });
      return { pos, yaw: 0 };
    }
    if (set === 'L' && t < J.W && !(t >= J.FD && t < J.TR)) {   // ---- n1-n9 in the living room: behind the table, watching the hamster
      const pos = HA.clone().add(v3(0, SOLE, 0)), yaw = 0;
      let arms = fkAt([[0, 'hips'], [J.CR, 'rest'], [18.5, 'pointUp'], [19.45, 'spread'], [20.6, 'rest']], t), look = WC.clone(), nod = 0.1, turn = 0.3;
      if (t >= J.CR && t < J.P2) { look = cam.position.clone(); turn = 0; nod = 0.02; }
      if (t >= J.P2) arms = crossed(pos, yaw);
      if (t >= J.FD) look = EAT.clone();
      pose(t, { pos, yaw, expr: exprAt(EXL, t), look, talk: t >= J.CR && t < J.P2 ? talk : 0, nod, turn, arms });
      return { pos, yaw };
    }
    if (set === 'X' && t >= J.TR && t < J.SC) {   // ---- n10: on the lawn by the seed mountain
      const pos = HX.clone().add(v3(0, SOLE, 0)), yaw = HXY;
      let arms = fkAt([[0, 'rest']], t), look = MNT.clone().add(v3(0, 0.5, 0)), turn = 0.5, lean = 0;
      if (t >= J.RX && t < J.RO + 0.1) { const up = smooth(ramp(t, J.RX, J.RX + 0.18)) * (1 - smooth(ramp(t, J.RO - 0.1, J.RO + 0.1))); arms = cheeks(pos, yaw, up); look = cam.position.clone(); turn = 0; lean = -0.08 * up; }
      pose(t, { pos, yaw, expr: exprAt(EXL, t), look, talk: t >= J.RX && t < J.RO ? talk : 0, nod: 0.02, turn, lean, arms });
      return { pos, yaw };
    }
    if (set === 'L' && t >= J.W && t < J.K) {   // ---- n12: at the fireplace
      const pos = HW.clone().add(v3(0, SOLE, 0)), yaw = 0.15;
      const arms = fkAt([[0, 'rest'], [37.2, 'pointUp'], [37.9, 'rest']], t);
      const look = t < 37.7 ? cam.position.clone() : v3(FX, 0.45, ZB + 0.2);
      pose(t, { pos, yaw, expr: exprAt(EXL, t), look, talk, nod: t < 37.2 ? 0.12 : 0.02, turn: t < 37.7 ? 0 : -0.75 * smooth(ramp(t, 37.7, 38.0)), tilt: t >= 37.2 && t < 37.8 ? -0.08 : 0, arms });
      return { pos, yaw };
    }
    return null;
  }

  // ================================================================ camera keys [t, pos, look, fov, roll(deg)]
  const s3 = (x, y, z) => v3(x, y, z);
  const K0 = [0.0, s3(0.0, 1.22, 1.6), s3(0.12, 1.3, -0.6), 50, 0];
  const K1 = [1.9, s3(-0.02, 1.23, 1.42), s3(0.1, 1.31, -0.6), 49, 0];
  const faceL = (d, yaw = 0, dy = 0) => HEADA.clone().addScaledVector(feetDir(yaw), d).add(v3(0, dy, 0));
  const HEADW = v3(HW.x, 1.6, HW.z), HEADX = HX.clone().add(v3(0, 1.6, 0));
  const KEYS = [
    // ---- frame 1; "Genius."
    K0, K1,
    [3.0, s3(-0.04, 1.24, 1.05), s3(-0.05, 1.28, -0.4), 46, 0],
    [3.6, s3(-0.06, 1.25, 0.72), WC.clone().add(v3(0.04, 0.02, 0)), 40, 0],
    [4.82, faceL(1.45, 0, -0.03), HEADA, 34, 0],
    [5.28, faceL(1.38, 0, -0.03), HEADA, 33, 1],
    // ---- the wheel up close; the LED; the dark room
    [5.32, s3(0.02, 1.22, 0.5), WC.clone().add(v3(0, -0.11, 0)), 42, 0],
    [6.5, s3(-0.04, 1.2, 0.44), WC.clone().add(v3(0, -0.12, 0)), 40, -1],
    [7.9, s3(0.08, 1.18, 0.46), WC.clone().add(v3(0.05, -0.12, 0)), 40, 0],
    [8.8, s3(0.36, 1.12, 0.5), LED.clone().add(v3(0, 0.03, 0)), 34, 0],
    [9.85, s3(0.38, 1.12, 0.47), LED.clone().add(v3(0, 0.03, 0)), 32, 0],
    [10.7, s3(0.55, 1.65, 2.6), s3(0.1, 1.15, -0.6), 52, 0],
    // ---- the generator, x-ray
    [10.76, s3(0.42, 1.44, -0.62), GEN, 40, 0],
    [12.3, s3(0.36, 1.4, -0.55), GEN, 38, 0],
    [13.4, s3(0.27, 1.35, -0.46), GEN, 34, 0],
    [14.6, s3(0.24, 1.33, -0.43), GEN, 32, 0],
    // ---- the wall panel; the appliances
    [14.64, s3(1.25, 1.42, -0.75), PNL, 40, 0],
    [15.2, s3(1.2, 1.45, -0.6), PNL, 42, 0],
    [15.9, s3(0.6, 1.6, 0.9), s3(-1.9, 1.0, -0.9), 54, 0],
    [16.6, s3(0.3, 1.65, 1.2), s3(2.2, 1.0, -0.4), 54, 0],
    [17.84, s3(0.5, 1.6, 1.0), s3(2.6, 1.05, -0.5), 46, 0],
    // ---- your face; the crane up: wheels everywhere
    [17.88, faceL(1.05, 0.05, 0.02), HEADA, 36, 0],
    [19.3, faceL(1.15, 0.05, 0.03), HEADA, 36, 0],
    [20.0, s3(0.2, 3.2, 3.0), s3(0.0, 0.6, -0.4), 52, 0],
    [20.7, s3(0.1, 4.6, 3.6), s3(0.0, 0.3, -0.5), 56, 2],
    // ---- the hamster slows, yawns; pull back: time-lapse to day
    [20.74, s3(0.05, 1.23, 0.5), WC.clone().add(v3(0.03, -0.07, 0)), 34, 0],
    [22.3, s3(0.06, 1.18, 0.4), WC.clone().add(v3(0.05, -0.09, 0)), 30, 0],
    [23.9, s3(0.06, 1.18, 0.38), WC.clone().add(v3(0.05, -0.09, 0)), 30, 0],
    [24.8, s3(0.1, 1.6, 1.9), s3(1.1, 1.2, -1.6), 50, 0],
    [26.5, s3(0.0, 1.85, 2.5), s3(0.9, 0.9, -1.4), 54, 0],
    // ---- outside: the house, stuffed; the chimney
    [26.54, Xp(1.2, 2.0, 19.0), Xp(0.0, 2.9, 0), 46, 0],
    [27.6, Xp(0.9, 2.2, 17.5), Xp(0.0, 3.1, 0), 46, 0],
    [28.3, Xp(0.5, 2.5, 16.5), Xp(-0.6, 4.2, -0.5), 48, 0],
    [28.84, Xp(0.3, 2.9, 16.0), Xp(-1.0, 6.4, 0.5), 50, 0],
    // ---- the hamster stuffs its cheeks
    [28.88, s3(0.12, TOP + 0.12, 0.42), EAT.clone().add(v3(-0.06, 0.045, 0)), 36, 0],
    [30.1, s3(0.08, TOP + 0.1, 0.36), EAT.clone().add(v3(-0.1, 0.045, 0)), 36, 0],
    [31.18, s3(0.08, TOP + 0.095, 0.32), EAT.clone().add(v3(-0.09, 0.045, 0)), 34, 0],
    // ---- the driveway: the truck, the seeds; your face; the mountain
    [31.22, Xp(1.0, 3.4, 9.6), Xp(5.6, 0.7, 5.6), 50, 0],
    [32.34, Xp(1.3, 3.2, 9.3), Xp(5.6, 0.7, 5.5), 48, 0],
    [32.38, HEADX.clone().addScaledVector(feetDir(HXY), 0.9).add(v3(0, 0.02, 0)), HEADX, 32, 0],
    [33.03, HEADX.clone().addScaledVector(feetDir(HXY), 1.0).add(v3(0, 0.03, 0)), HEADX, 33, 0],
    [33.07, Xp(0.5, 3.6, 10.6), Xp(5.6, 0.8, 5.4), 54, 0],
    [34.48, Xp(0.8, 4.0, 10.2), Xp(5.7, 1.0, 5.3), 52, 0],
    // ---- the balance scale
    [34.52, SCL.clone().add(v3(0.5, 1.9, 8.4)), SCL.clone().add(v3(0, 1.6, 0)), 44, 0],
    [35.4, SCL.clone().add(v3(0.3, 1.85, 8.0)), SCL.clone().add(v3(0, 1.55, 0)), 44, 0],
    [36.6, SCL.clone().add(v3(-0.2, 1.8, 7.4)), SCL.clone().add(v3(0, 1.5, 0)), 42, 0],
    // ---- "Wait." you at the fireplace; into the fire
    [36.64, HEADW.clone().addScaledVector(feetDir(0.15), 1.1), HEADW, 36, 0],
    [37.6, HEADW.clone().addScaledVector(feetDir(0.15), 1.25).add(v3(0, 0.02, 0)), HEADW, 38, 0],
    [38.35, s3(-0.45, 1.3, 1.0), s3(-1.05, 0.85, -1.6), 46, 0],
    [39.2, s3(-1.3, 0.75, -0.55), s3(FX, 0.42, ZB), 48, 0],
    [39.7, s3(FX, 0.48, FZ + 0.05), s3(FX, 0.4, ZB), 54, 0],
    // ---- 1700s: out of the hearth; the dog; the belt; the roast; the jack; the dog by the fire
    [39.74, Kp(0, 1.3, -1.8), Kp(0, 1.1, 1.0), 56, 0],
    [40.6, Kp(0.15, 1.35, -0.45), Kp(0, 0.75, -1.6), 48, 0],
    [41.25, Kp(0.3, 1.45, 1.6), Kp(0.5, 1.0, -1.8), 50, 0],
    [41.9, Kp(1.15, 1.45, 0.9), DWC.clone().add(v3(0, -0.1, 0)), 44, 0],
    [42.64, Kp(1.25, 1.4, 0.7), DWC.clone().add(v3(0, -0.12, 0)), 42, 0],
    [42.7, Kp(1.75, 1.3, -0.25), DWC.clone().add(v3(0, -0.28, 0)), 42, 0],
    [43.9, Kp(1.95, 1.2, -0.1), Kp(1.6, 0.95, -1.8), 46, 0],
    [44.9, Kp(0.7, 1.0, -0.5), SPIT.clone().add(v3(0.1, 0, 0)), 40, 0],
    [45.8, Kp(0.6, 1.1, -0.4), SPIT.clone().add(v3(0.2, 0.1, 0)), 40, 0],
    [46.35, Kp(0.75, 1.72, -0.35), JACK.clone().add(v3(0, 0.06, 0)), 36, 0],
    [46.75, Kp(0.9, 1.35, 1.0), Kp(1.85, 0.6, -1.4), 50, 0],
    [47.3, Kp(1.05, 0.72, 0.1), CURL.clone().add(v3(0.1, 0.12, 0.08)), 42, 0],
    [47.9, Kp(1.1, 0.68, 0.0), CURL.clone().add(v3(0.1, 0.12, 0.08)), 40, 0],
    // ---- the living room: "Still genius. So tomorrow..."
    [47.94, s3(0.35, 1.45, 1.6), s3(0.15, 1.38, -0.5), 40, 0],
    [49.5, s3(0.3, 1.42, 1.45), s3(0.12, 1.36, -0.5), 39, 0],
    [50.55, s3(0.25, 1.4, 1.35), s3(0.18, 1.32, -0.5), 41, 0],
  ];
  const LK = [[J.LP + 0.01 - DUR, s3(-0.6, 1.4, 1.7), s3(0.0, 1.2, -0.5), 48, 0], K0, K1];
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
  const HITS = [4.82, 6.16, 8.79, 10.05, 10.98, 12.41, 13.87, 15.88, 17.42, 18.6, 19.66, 20.78, 22.4, 25.61, 27.23, 28.29, 29.92, 32.15, 32.4, 33.75, 35.45, 36.68, 38.35, 39.13, 41.76, 43.06, 44.96, 46.29, 47.57, 48.34];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const SHAKE = [[27.23, 0.4, 0.02], [28.29, 0.3, 0.025], [31.55, 0.6, 0.01], [32.4, 0.3, 0.008], [35.3, 0.35, 0.03], [46.29, 0.2, 0.006]];
  const shake = (t) => { const v = v3(); for (const [a, d, amp] of SHAKE) { const k = t > a && t < a + d * 4 ? Math.exp(-(t - a) / d) * amp : 0; v.add(v3(Math.sin(t * 91) * k, Math.sin(t * 77 + 1) * k * 0.8, Math.sin(t * 63 + 2) * k * 0.5)); } return v; };
  function camRaw(t) {
    if (t < J.LP) { const c = camKeys(segKeys(t), t); c.fov *= 1 - 0.07 * punch(t, HITS); c.pos.add(shake(t)); return c; }
    return camKeys(LK, t - DUR);
  }

  // ================================================================ per-frame updates
  let HUD = { cam: null, t: 0, zzz: [] };
  const dayAt = (t) => (t >= J.L2 || t < 24.6 ? 0 : t < J.X ? smooth(ramp(t, 24.6, 26.1)) : 1);
  // the hamster's state: running, slowing, yawning, asleep, eating, side-eye
  function hamState(t, ht) {
    if (ht < J.P2 || t >= J.L2) { const run = t >= 49.9 && t < J.LP ? 1 - smooth(ramp(t, 49.9, 50.15)) : 1; return { where: 'wheel', speed: run, ph: ht * 26, look: t >= 49.9 && t < J.LP ? 0.8 : 0 }; }
    if (t < J.X) { const sp = 1 - smooth(ramp(t, 21.6, 23.2)); const yawn = t >= 22.35 && t < 23.2 ? Math.sin(ramp(t, 22.35, 23.2) * Math.PI) : 0;
      let ph = 21.6 * 26; for (let x = 21.6; x < t; x += 0.02) ph += 26 * 0.02 * (1 - smooth(ramp(x, 21.6, 23.2)));
      return { where: 'wheel', speed: sp, ph: t < 21.6 ? t * 26 : ph, yawn, sleep: smooth(ramp(t, 25.4, 25.9)) }; }
    if (t >= J.FD && t < J.TR) return { where: 'eat', speed: 0, ph: 0, pouch: smooth(ramp(t, 29.6, 30.6)), look: Math.sin(t * 3) * 0.1 };
    return { where: 'wheel', speed: 0, sleep: 1, ph: 0 };
  }
  function lightsL(t, cam, day) {
    sky.visible = true; scene.background = null; sky.position.copy(cam.position); setSky(day);
    scene.fog.density = 0; scene.environmentIntensity = lerp(0.18, 0.7, day);
    hemi.color.set(day > 0.5 ? '#e8f2ff' : '#8a9ad8'); hemi.groundColor.set('#a08a70'); hemi.intensity = lerp(0.34, 0.75, day);
    placeDir(key, v3(WINX, 1.4, ZB).add(v3(SUN.x, lerp(0.35, SUN.y, day), SUN.z).normalize().multiplyScalar(30)), v3(0.2, 0.6, -0.4));
    key.intensity = lerp(0.12, 2.8, day); key.color.set(day > 0.5 ? '#fff0d8' : '#a8c0ff');
    Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 60 }); key.shadow.camera.updateProjectionMatrix();
    placeDir(fill, v3(2, 3, 4), v3(0, 0.8, -1)); fill.intensity = lerp(0.35, 0.5, day); fill.color.set(day > 0.5 ? '#cfe0ff' : '#ffd8b0');
    ceil.position.set(1.1, HT - 0.6, 0.7);
    fireL.position.set(FX, 0.55, FZ + 0.25);
  }
  function updL(t, cam) {
    const loop = t >= J.LP, ht = loop ? t - DUR : t, w = loop ? t - DUR : t, day = dayAt(t);
    lightsL(t, cam, day); moon.material.opacity = 1 - smooth(ramp(day, 0, 0.4)); moon.visible = day < 0.4;
    // cutaways: the ceiling lifts for the crane; a side wall goes when the camera is beyond it
    ceilM.visible = cam.position.y < HT; pend.visible = cam.position.y < HT;
    SIDEW[0].visible = cam.position.x > -XW; SIDEW[1].visible = cam.position.x < XW; BACK.visible = cam.position.z > ZB;
    // the fire (always lit), the LED, the generator
    fireLR(w, cam, 1); fireL.intensity = (2.2 + 0.4 * Math.sin(w * 11) + 0.2 * Math.sin(w * 27)) * lerp(1, 0.6, day);
    const hs = hamState(t, ht);
    const ledOn = (ht < 8.79 && ht >= 0 && t < J.L2 && !loop) ? (ht < J.IN ? 1 : 0) : 1;
    let led = ledOn * (hs.where === 'wheel' ? clamp(0.25 + 0.75 * (hs.speed || 0), 0, 1) * (1 - (hs.sleep || 0)) : 0);
    if (t >= 13.87 && t < 14.4) led *= 0.35 + 0.65 * Math.abs(Math.sin((t - 13.87) * 40));
    if (t >= 8.79 && t < 8.95) led *= ramp(t, 8.79, 8.95);
    ledM.emissiveIntensity = 1.4 * led; ledGlow.material.opacity = 0.45 * led; ledGlow.lookAt(cam.position); ledGlow.scale.setScalar(0.035 + 0.01 * led);
    ledL.position.copy(LED).add(v3(0, 0.12, 0.05)); ledL.intensity = 0.015 * led;
    const xr = t >= J.XR && t < J.PM ? smooth(ramp(t, 11.3, 11.7)) : 0;
    genCase.opacity = 1 - 0.85 * xr; genCase.depthWrite = xr < 0.5; genIn.visible = xr > 0.05; coilM.emissiveIntensity = 0.6 * xr * (0.6 + 0.4 * Math.sin(w * 30));
    // the wheel spins with the hamster
    const spinW = hs.where === 'wheel' ? hs.ph / 26 * 4.2 : 0;
    HW0.spin.rotation.z = -spinW; rotor.rotation.z = -spinW;
    // the hamster
    ham.update(hs); ham.root.visible = true;
    if (hs.where === 'wheel') { const th = 0.08 * (hs.speed || 0); const Rin = WR - 0.0032 - 0.004; ham.root.position.set(WC.x + Math.sin(th) * Rin, WC.y - Math.cos(th) * Rin, WC.z); ham.root.rotation.set(0, 0, th); }
    else { ham.root.position.copy(EAT); ham.root.rotation.set(0, Math.PI, 0); }
    // the spoon of seeds (n9)
    // (drawn as part of the table props below)
    spoon.visible = t >= J.FD && t < J.TR; if (spoon.visible) { const k = smooth(ramp(t, 29.4, 30.5)); SEEDS.forEach((s, i) => { s.visible = i / SEEDS.length >= k; }); }
    // the panel
    const demand = t >= J.PM && t < J.CR ? smooth(ramp(t, 15.0, 16.9)) : t >= J.CR && t < J.W ? 1 : 0;
    setPanel(demand, led > 0.2);
    // the appliances switch on (n4) and stay on until the hamsters sleep
    const on = (a) => (t >= a && t < 25.6 ? 1 : 0);
    TV.scr.material.map = on(15.45) ? tvOn : tvOff; TV.scr.material.needsUpdate = true;
    for (const m of lampShade) m.emissiveIntensity = 1.4 * on(15.75) + 0.05;
    lampL.position.set(-XW + 0.35, 1.45, -1.55); lampL.intensity = 1.6 * on(15.75);
    fridgeLed.emissiveIntensity = 2.5 * on(16.2); ovenGl.emissiveIntensity = 2.2 * on(16.55);
    pendB.material.emissiveIntensity = 3 * on(16.05); ceil.intensity = lerp(0.35, 0.8, day) + 2.2 * on(16.05);
    // the crowd of wheels: pops in on "a few thousand", sleeps on "sleep all day"
    const crowd = t >= 19.4 && t < J.W && setOf(t) === 'L';
    for (const k in CROWD) CROWD[k].visible = crowd;
    HUD.zzz = [];
    if (crowd) {
      const sl = smooth(ramp(t, 25.4, 26.0));
      for (let i = 0; i < NU; i++) { const [x, z, lv, r, d] = CELLS[i]; const s = Math.max(0.0001, pop(t, 19.45 + d * 0.22 + lv * 0.06 + r * 0.1, 0.22)); const y = lv * 0.3;
        const run = 1 - sl, bob = Math.abs(Math.sin(t * 22 + r * 9)) * 0.006 * run;
        im4.compose(v3(x, y + 0.015 * s, z), q4.identity(), v3(s, s, s)); CROWD.base.setMatrixAt(i, im4);
        im4.compose(v3(x, y + 0.03 + 0.135 * s, z), q4.identity(), v3(s, s, s)); CROWD.rim.setMatrixAt(i, im4);
        im4.compose(v3(x, y + 0.03 + 0.135 * s, z - 0.06 * s), q4.identity(), v3(s, s, s)); CROWD.back.setMatrixAt(i, im4);
        im4.compose(v3(x + 0.01 * run * s, y + 0.03 + (0.042 + bob - 0.012 * sl) * s, z), q4.setFromEuler(e4.set(0, 0, 0.15 * run)), v3(s, s * (1 - 0.25 * sl), s)); CROWD.ham.setMatrixAt(i, im4);
        if (sl > 0.5 && i % 23 === 0 && lv === 0) HUD.zzz.push(v3(x, y + 0.3, z)); }
      for (const k in CROWD) CROWD[k].instanceMatrix.needsUpdate = true;
    }
    // you
    const st = hostState(t, ht, cam, 'L');
    // focus: what the frame must hold
    const focus = []; let fd = 2.5; const hw = ham.root.getWorldPosition(v3()).add(v3(hs.where === 'eat' ? -0.05 : 0, 0.05, 0));
    if (st && ((ht >= 0 && ht < 2.8) || (ht >= 4.6 && ht < J.IN) || (t >= 17.9 && t < 19.3) || (t >= 36.7 && t < 38.0) || (t >= 48.0 && t < 50.4))) { const hd = headW(); focus.push(['you', hd, host.root]); fd = cam.position.distanceTo(hd); }
    else if ((t > 5.4 && t < 7.9) || (t > 20.8 && t < 23.9) || (t > 28.9 && t < 31.1)) { focus.push(['hamster', hw, ham.root]); fd = cam.position.distanceTo(hw); }
    else if (t > 8.9 && t < 9.9) { focus.push(['LED', LED.clone().add(v3(0, 0.024, 0)), ledG]); fd = cam.position.distanceTo(LED); }
    else if (t > 10.8 && t < 14.6) { fd = cam.position.distanceTo(GEN); }
    else if (t > 14.7 && t < 15.3) { focus.push(['power panel', PNL.clone(), LG]); fd = cam.position.distanceTo(PNL); }
    else if (t > 24.8 && t < 26.4) fd = cam.position.distanceTo(v3(0.6, 0.6, -0.8));
    else if (t > 38.4 && t < 39.7) fd = cam.position.distanceTo(v3(FX, 0.4, ZB + 0.2));
    else if (st) fd = cam.position.distanceTo(headW());
    if (t >= J.W && t < J.K) { const hd = headW(); fd = t < 38.3 ? cam.position.distanceTo(hd) : fd; }
    return { focus, fd, st, actors: [['hamster', ham.root, {}]] };
  }
  // the spoon of seeds on the table (n9)
  const spoon = new THREE.Group(); spoon.position.copy(EAT).add(v3(-0.135, 0, 0.0)); LG.add(spoon);
  { mesh(spoon, new THREE.BoxGeometry(0.12, 0.004, 0.014), std('#d8d8d8', { metalness: 0.9, roughness: 0.2 }), [-0.08, 0.004, 0.0]).rotation.z = 0.08;
    const bowl = mesh(spoon, new THREE.SphereGeometry(0.024, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std('#e0e0e0', { metalness: 0.9, roughness: 0.2, side: THREE.DoubleSide }), [0, 0.024, 0]); bowl.scale.set(1.3, 0.75, 1); bowl.name = 'spoon'; }
  const SEEDS = []; { const r = mulberry(55); const C = ['#e8d6a8', '#7a5a34', '#2a2420', '#d9b56a']; for (let i = 0; i < 26; i++) { const s = mesh(spoon, sph(1, 0.006, 0.003, 0.004, 6, 4), std(C[i % 4], { roughness: 0.7 }), [(r() - 0.5) * 0.034, 0.018 + r() * 0.012, (r() - 0.5) * 0.026], { cast: false }); s.rotation.set(r() * 3, r() * 3, 0); SEEDS.push(s); } }

  function updX(t, cam) {
    sky.visible = true; scene.background = null; sky.position.copy(cam.position); setSky(1);
    scene.fog.color.set('#cfe0ee'); scene.fog.density = 0.006; scene.environmentIntensity = 0.8;
    hemi.color.set('#e8f2ff'); hemi.groundColor.set('#7a8a5a'); hemi.intensity = 0.75;
    placeDir(key, O.X.clone().add(SUN.clone().multiplyScalar(40)), O.X.clone().add(v3(1, 0, 4))); key.intensity = 2.9; key.color.set('#fff0d8');
    Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 90 }); key.shadow.camera.updateProjectionMatrix();
    placeDir(fill, O.X.clone().add(v3(-6, 4, 10)), O.X.clone().add(v3(0, 1, 3))); fill.intensity = 0.5; fill.color.set('#cfe0ff');
    ceil.intensity = 0; fireL.intensity = 0; ledL.intensity = 0; lampL.intensity = 0;
    // the house, stuffed: the roof bulges, the walls creak
    const bu = t >= J.X && t < J.FD ? smooth(ramp(t, 27.2, 27.75)) : 1, wob = t >= 27.2 && t < 28.6 ? Math.sin((t - 27.2) * 18) * 0.04 * Math.exp(-(t - 27.2) * 2) : 0;
    ROOF.scale.set(1 + 0.07 * bu + wob, 1 + 0.45 * bu + wob * 3, 1 + 0.07 * bu); WALLS.scale.set(1 + 0.05 * bu + wob * 0.6, 1 + 0.03 * bu, 1 + 0.05 * bu); WALLS.position.y = -0.03 * bu;
    scale.visible = t >= J.SC; truck.visible = t >= J.TR; mount.visible = t >= J.TR;
    chim.position.y = 4.5 + 0.45 * bu;
    // wheels roll out of the door
    SPILL.forEach((u, i) => { const t0 = 27.75 + i * 0.12, k = t >= t0 ? smooth(ramp(t, t0, t0 + 0.55)) : 0; u.visible = k > 0; const a = (i - 3) * 0.42; u.position.set(0.5 + Math.sin(a) * (0.4 + 2.2 * k), 0, 3.9 + Math.cos(a) * (0.1 + 2.0 * k)); u.rotation.y = a * 0.4; u.scale.setScalar(2.2); u.children[0].rotation.x = 0; });
    // one wheel pops out of the chimney
    const pk = t >= 28.29 && t < J.FD + 0.1 ? t - 28.29 : -1; popW.visible = pk >= 0;
    if (pk >= 0) { popW.position.set(CHIM.x - O.X.x + pk * 0.8, CHIM.y + pk * 4.5 - 2.0 * pk * pk, CHIM.z - O.X.z + pk * 1.5); popW.rotation.set(pk * 6, pk * 3, pk * 9); }
    // the truck tips its bed; seeds pour; the mountain grows (twice: "Every day.")
    const inTR = t >= J.TR && t < J.SC;
    const tip = inTR ? Math.max(smooth(ramp(t, 31.25, 31.6)) * (1 - smooth(ramp(t, 32.7, 33.0))), smooth(ramp(t, 33.1, 33.35)) * (1 - smooth(ramp(t, 34.2, 34.45)))) : 0;
    bed.rotation.x = -0.75 * tip; bed.userData.load.scale.y = Math.max(0.05, 1 - 0.85 * (inTR ? smooth(ramp(t, 31.5, 32.6)) * (t < 33.1 ? 1 : 0) + (t >= 33.1 ? smooth(ramp(t, 33.3, 34.1)) : 0) : 0));
    bed.userData.load.position.y = 0.35 * bed.userData.load.scale.y;
    const m1 = inTR ? smooth(ramp(t, 31.5, 32.55)) : t >= J.SC ? 1 : 0, m2 = inTR ? smooth(ramp(t, 33.25, 34.2)) : t >= J.SC ? 1 : 0;
    const mr = 0.05 + 0.85 * m1 + 0.75 * m2, mh = 0.03 + 0.6 * m1 + 0.55 * m2;
    mount.scale.set(mr, mh, mr); mount.position.y = 0.004 + mh / 2;
    const pouring = inTR && ((t >= 31.45 && t < 32.65) || (t >= 33.2 && t < 34.2)); pour.visible = pouring;
    if (pouring) { const pa = pourG.attributes.position; const lip = TRK.clone().sub(O.X).add(v3(0, 0.9 + Math.sin(0.75) * 2.9 * 0.2, -1.85)); for (let i = 0; i < POURN; i++) { const u = ((i / POURN) + t * 1.7) % 1, sx = Math.sin(i * 12.9) * 0.8; const p = lip.clone().add(v3(sx, -u * (lip.y - mh * 0.7), -u * (TRK.z - MNT.z - 1.85) * 0.9)); pa.setXYZ(i, p.x, p.y, p.z); } pa.needsUpdate = true; }
    // the scale: the food side slams down on "costs more"
    const sl = t >= J.SC && t < J.W ? smooth(ramp(t, 35.25, 35.45)) : 0, bounce = t >= 35.45 && t < 36.3 ? Math.sin((t - 35.45) * 20) * 0.05 * Math.exp(-(t - 35.45) * 5) : 0;
    const ang = 0.05 * Math.sin(t * 2) * (1 - sl) + 0.38 * sl + bounce;
    beam.rotation.z = ang; PANS.forEach((p, i) => { const s = i ? 1 : -1; p.position.set(s * 1.3 * Math.cos(ang), 2.5 + s * 1.3 * Math.sin(ang), 0); });
    // you (n10)
    const st = hostState(t, t, cam, 'X');
    const sw = t >= J.RX && t < J.RO ? smooth(ramp(t, J.RX, J.RX + 0.12)) : 0;
    SWEAT.forEach((d, i) => { if (sw < 0.01 || !st) { d.visible = false; return; } d.visible = true; const hp = headW(); const f = feetDir(HXY), sd = v3(f.z, 0, -f.x); const fall = ((t - J.RX) * (0.35 + i * 0.1)) % 0.25; d.position.copy(hp).addScaledVector(f, 0.105 - fall * 0.05).add(v3(0, 0.085 - fall, 0)).addScaledVector(sd, (i - 1.5) * 0.045); });
    const focus = []; let fd = 8;
    if (t >= J.X && t < J.FD) { const c = t < 28.1 ? O.X.clone().add(v3(0, 3, 3)) : CHIM.clone(); focus.push([t < 28.1 ? 'house' : 'chimney', c, HOUSE]); fd = cam.position.distanceTo(c); }
    else if (t >= J.RX && t < J.RO && st) { const hd = headW(); focus.push(['you', hd, host.root]); fd = cam.position.distanceTo(hd); }
    else if (inTR) { focus.push(['seed mountain', MNT.clone().add(v3(0, 0.3, 0)), mount]); fd = cam.position.distanceTo(MNT); }
    else if (t >= J.SC && t < J.W) { const c = SCL.clone().add(v3(0, 1.5, 0)); focus.push(['scale', c, scale]); fd = cam.position.distanceTo(c); }
    return { focus, fd, st, actors: [] };
  }
  function updK(t, cam) {
    sky.visible = false; scene.background = new THREE.Color('#1a120c');
    scene.fog.color.set('#5a4430'); scene.fog.density = 0.035; scene.environmentIntensity = 0.3;
    hemi.color.set('#ffe6c0'); hemi.groundColor.set('#5a4230'); hemi.intensity = 0.85;
    placeDir(key, Kp(-12, 6, 3), Kp(1, 0.8, -1.5)); key.intensity = 2.6; key.color.set('#ffe2b0');
    Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 40 }); key.shadow.camera.updateProjectionMatrix();
    placeDir(fill, Kp(3, 3, 6), Kp(0, 1, -1)); fill.intensity = 0.35; fill.color.set('#ffd8b0');
    ceil.position.copy(Kp(1.5, 2.4, 0.2)); ceil.intensity = 3.2; ledL.intensity = 0; lampL.intensity = 0;
    fireK(t, cam, 1); fireL.position.copy(Kp(0, 0.7, -1.7)); fireL.intensity = 5 + 0.8 * Math.sin(t * 11) + 0.4 * Math.sin(t * 27);
    // the dog: runs in the wheel, hops out when the jack takes over, curls up by the fire
    const HOP0 = 46.62, HOP1 = 47.08;
    const jackIn = t >= 46.29 ? pop(t, 46.29, 0.3) : 0;
    jack.scale.setScalar(Math.max(0.001, jackIn)); jack.visible = jackIn > 0.001; chain.visible = t >= 46.45; BELT.visible = t < 46.45;
    const dogSpin = t < HOP0 ? (t - J.K) * 4.5 : (HOP0 - J.K) * 4.5;
    const jackSpin = t >= 46.45 ? (t - 46.45) * 3.2 : 0;
    DWH.spin.rotation.z = -dogSpin * 0.55;
    spitG.rotation.x = t < 46.45 ? -dogSpin * 0.55 * DR / 0.09 * 0.25 : -(HOP0 - J.K) * 4.5 * 0.55 * DR / 0.09 * 0.25 - jackSpin;
    GEARS.forEach((g, i) => { g.rotation.z = (i % 2 ? -1 : 1) * jackSpin * (2 + i); }); fly.rotation.y = jackSpin * 12;
    weight.position.y = -0.15 * smooth(ramp(t, 46.45, 48));
    const air = t >= HOP0 && t < HOP1;
    if (t < HOP0) { const th = 0.06; const Rin = DR - 0.008 - 0.004; dog.root.position.set(DWC.x - O.K.x + Math.sin(th) * Rin, DWC.y - Math.cos(th) * Rin, DWC.z - O.K.z); dog.root.rotation.set(0, 0, th); dog.update({ ph: t * 16, speed: 1 }); }
    else if (air) { const u = ramp(t, HOP0, HOP1); const a = DWC.clone().sub(O.K).add(v3(0, -(DR - 0.008), 0.05)), b = CURL.clone().sub(O.K); const p = a.clone().lerp(b, u); p.y += Math.sin(u * Math.PI) * 0.32; dog.root.position.copy(p); dog.root.rotation.set(0, Math.atan2(-(b.z - a.z), b.x - a.x) * smooth(ramp(u, 0, 0.3)), 0); dog.update({ ph: 0, speed: 0, tuck: Math.sin(u * Math.PI) }); }
    else { const a = DWC.clone().sub(O.K), b = CURL.clone().sub(O.K); dog.root.position.copy(b); const y0 = Math.atan2(-(b.z - a.z), b.x - a.x); dog.root.rotation.set(0, lerp(y0, -0.72, smooth(ramp(t, HOP1, HOP1 + 0.4))), 0); dog.update({ ph: t * 6, speed: 0, curl: smooth(ramp(t, HOP1 + 0.05, HOP1 + 0.4)), happy: smooth(ramp(t, 47.4, 47.6)) }); }
    KDUST.forEach((m, i) => { const r = mulberry(i + 3); const x = -3.5 + r() * 7, y = 0.6 + r() * 2.4, z = -2 + r() * 4.5; m.position.copy(Kp(x + Math.sin(t * 0.3 + i) * 0.2, y + Math.sin(t * 0.5 + i * 2) * 0.1, z)); m.lookAt(cam.position); m.scale.setScalar(0.03 + r() * 0.03); m.material.opacity = 0.45; m.visible = true; });
    const focus = []; let fd = 3; const dw = dog.root.getWorldPosition(v3()).add(v3(0.1, 0.2, 0));
    if (t > 41.9 && t < 43.4) { focus.push(['dog', dw, dog.root]); fd = cam.position.distanceTo(dw); }
    else if (t > 44.9 && t < 45.8) { focus.push(['roast', SPIT.clone(), spitG]); fd = cam.position.distanceTo(SPIT); }
    else if (t > 46.32 && t < 46.45) { focus.push(['roasting jack', JACK.clone().add(v3(0, 0.1, 0)), jack]); fd = cam.position.distanceTo(JACK); }
    else if (t > 47.35) { focus.push(['dog', dw, dog.root]); fd = cam.position.distanceTo(dw); }
    else fd = cam.position.distanceTo(t < 41 ? SPIT : DWC);
    return { focus, fd, st: null, actors: [['dog', dog.root, { air }]] };
  }

  function update(t, camera) {
    const set = setOf(t);
    for (const k in SETS) SETS[k].visible = k === set;
    host.root.visible = false; SWEAT.forEach((d) => { d.visible = false; });
    camera.updateMatrixWorld(true);
    HUD.cam = camera; HUD.t = t;
    const r = set === 'L' ? updL(t, camera) : set === 'X' ? updX(t, camera) : updK(t, camera);
    const actors = [...r.actors];
    if (host.root.visible) actors.push(['you', host.root, {}]);
    return { subjects: [], focus: r.focus, focusDist: r.fd, actors };
  }

  // ================================================================ the 2D overlay (tags, Zzz)
  const FONT = (px) => `900 ${px}px Inter`;
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const STY = { fact: ['#14213d', '#ffd23a'], bad: ['#ff3b4e', '#ffffff'], ok: ['#1fbf6a', '#ffffff'], night: ['#2b2f7a', '#ffffff'], old: ['#5a4030', '#f6e6c8'] };
  function pillTag(g, W, x, y, text, style, s, { px = 60, sub = null, check = false } = {}) {
    if (s <= 0.002) return;
    const [bg, fg] = STY[style];
    g.save(); g.translate(x, y); g.scale(s, s);
    g.font = FONT(px); const tw = g.measureText(text).width + (check ? px * 1.0 : 0);
    g.font = FONT(Math.round(px * 0.42)); const sw = sub ? g.measureText(sub).width : 0; g.font = FONT(px);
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
    [5.55, 6.95, 'UP TO ~9 KM A NIGHT', 'night', { sub: 'HOW FAR A PET HAMSTER CAN RUN ON ITS WHEEL' }],
    [7.0, 7.95, 'FREE ELECTRICITY?', 'fact', { px: 64 }],
    [9.95, 10.7, 'HALF RIGHT', 'ok', { check: true, sub: 'ENOUGH FOR ONE TINY LED' }],
    [10.98, 12.15, 'PROBLEM 1', 'bad', { px: 72 }],
    [12.3, 14.5, '1 HAMSTER ≈ 0.5 W', 'fact', { sub: 'AT BEST · LESS THAN ONE WATT' }],
    [15.85, 17.3, 'AVERAGE HOME ≈ 1,200 W', 'fact', { sub: 'ABOUT 28 kWh A DAY (US AVERAGE)' }],
    [17.42, 17.85, 'NONSTOP', 'bad', { px: 72 }],
    [19.66, 20.65, '≈ 2,400 HAMSTERS', 'fact', { sub: 'IF EVERY ONE RAN NONSTOP' }],
    [20.78, 22.2, 'PROBLEM 2', 'bad', { px: 72 }],
    [24.1, 25.45, 'MOSTLY ACTIVE AT NIGHT', 'night', { sub: 'THEY RUN IN BURSTS' }],
    [25.61, 26.45, 'ASLEEP MOST OF THE DAY', 'night'],
    [27.23, 28.8, '≈ 15,000 HAMSTERS', 'bad', { sub: 'ROUGH ESTIMATE · ~4 HOURS OF RUNNING A DAY' }],
    [30.0, 31.15, '≈ 10 g OF FOOD A DAY', 'fact', { sub: 'ABOUT A SPOONFUL, PER HAMSTER' }],
    [32.15, 32.95, '150 KG OF FOOD', 'bad', { sub: '15,000 × 10 g' }],
    [33.14, 34.45, 'EVERY. SINGLE. DAY.', 'bad'],
    [35.5, 36.55, 'FOOD BILL ≫ POWER BILL', 'bad', { sub: '≈ $300 OF FOOD vs ≈ $5 OF POWER A DAY (ESTIMATES)' }],
    [39.13, 40.6, 'PLOT TWIST', 'old', { px: 72 }],
    [42.75, 44.3, 'THE TURNSPIT DOG', 'old', { sub: '1500s–1800s · BRED TO RUN IN KITCHEN WHEELS' }],
    [44.96, 45.8, 'WHEEL → BELT → SPIT', 'old'],
    [46.35, 47.5, 'REPLACED BY A MACHINE', 'old', { sub: 'THE CLOCKWORK ROASTING JACK' }],
  ];
  function overlay(g, t, W, H) {
    const Y = H * 0.265;
    if (t < 3.0) {   // the cartoon label
      const a = 1 - smooth(ramp(t, 2.7, 3.0)); g.save(); g.globalAlpha = a; g.font = FONT(30); const s = 'CARTOON HOUSE. REAL HAMSTER MATH.'; const tw = g.measureText(s).width;
      rr(g, 36, 1500, tw + 44, 56, 28); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fill(); g.fillStyle = '#ffd23a'; g.textBaseline = 'middle'; g.fillText(s, 58, 1529); g.restore();
    }
    for (const [t0, t1, text, sty, o] of TAGS) {
      if (t < t0 || t > t1 + 0.2) continue;
      pillTag(g, W, W / 2, o && o.y ? H * o.y : Y, text, sty, pop(t, t0) * (1 - smooth(ramp(t, t1, t1 + 0.2))), o || {});
    }
    // Zzz over the sleeping hamsters
    if (HUD.cam && t >= 25.6 && t < J.X) {
      const P = (p) => { const q = p.clone().project(HUD.cam); return q.z < 1 ? { x: (q.x * 0.5 + 0.5) * W, y: (-q.y * 0.5 + 0.5) * H } : null; };
      const pts = [WC.clone().add(v3(0.05, 0.05, 0)), ...HUD.zzz];
      g.save(); g.font = FONT(44); g.textAlign = 'center'; g.lineWidth = 9; g.strokeStyle = '#2b2f7a'; g.fillStyle = '#ffffff';
      pts.forEach((p, i) => { const s = P(p); if (!s) return; const a = smooth(ramp(t, 25.7 + (i % 5) * 0.08, 25.95 + (i % 5) * 0.08)); for (let k = 0; k < 3; k++) { const u = ((t * 0.7 + k / 3 + i * 0.13) % 1); g.globalAlpha = a * Math.sin(u * Math.PI); g.font = FONT(28 + k * 10); g.strokeText('z', s.x + u * 40 + k * 8, s.y - u * 90); g.fillText('z', s.x + u * 40 + k * 8, s.y - u * 90); } });
      g.restore();
    }
  }

  scene.updateMatrixWorld(true);
  return {
    scene, camRaw, update, overlay,
    exposure: (t) => { const s = setOf(t); if (s === 'K') return 1.3; if (s === 'X') return 1.0; const d = dayAt(t); return lerp(1.1, 1.0, d); },
    bloom: (t) => { const s = setOf(t); return s === 'K' ? [1.0, 0.5, 0.6] : s === 'X' ? [1.5, 0.3, 0.5] : [lerp(0.85, 1.4, dayAt(t)), 0.45, 0.55]; },
    post: (t) => {
      const s = setOf(t), sepia = s === 'K';
      const xr = t >= J.XR && t < J.PM ? smooth(ramp(t, 11.3, 11.7)) : 0;
      const ap = sepia ? 0.0012 : (t > 5.3 && t < 10.0) || (t > 20.72 && t < 24.0) || (t > J.FD && t < J.TR) ? 0.0022 : xr > 0 ? 0.0025 : 0.0012;
      return { thermal: 0, warp: 0, glare: 0, sat: sepia ? 0.22 : 1.0, aperture: ap, tint: sepia ? [1.12, 0.98, 0.78] : xr > 0.01 ? [lerp(1, 0.85, xr), lerp(1, 0.95, xr), lerp(1, 1.18, xr)] : null };
    },
    vignette: 0.22,
    title: { lines: ['WHAT IF YOU POWERED', 'YOUR HOUSE WITH A', 'HAMSTER WHEEL?'], hi: ['POWERED', 'HAMSTER', 'WHEEL?'], hold: 2.2, out: 0.4 },
    cta: { lines: ['WHAT SHOULD I', 'TRY NEXT? 👇'], t0: 48.7, t1: DUR - 0.3 },
    hilite: new Set(['HAMSTER', 'HAMSTERS', 'WHEEL', 'GENIUS', 'ELECTRICITY', 'WORKS', 'PROBLEM', 'WATT', 'TWELVE', 'HUNDRED', 'NONSTOP', 'THOUSAND', 'SLEEP', 'FIFTEEN', 'SPOONFUL', 'FIFTY', 'KILOS', 'FOOD', 'WAIT', 'BIGGER', 'PLOT', 'TWIST', 'DOGS', 'TURNSPIT', 'ROAST', 'GADGET', 'RELATABLE', 'STILL']),
  };
}
