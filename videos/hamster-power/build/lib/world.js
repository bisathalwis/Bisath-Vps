// "What If You Cooled Your House With an Open Fridge?" Episode 10, the third Big-Brain What If?, in the realistic look (lib/real.js).
// The host (the creator's own 3D character, look unchanged) is the confident half-right "big brain", cooling the kitchen with an open fridge.
// Two places, joined only by whip smears and white flashes (no hard cuts):
//   K  your kitchen in the mint-and-coral house (the fridge with a cartoon face, a fan, a wall thermometer, a window), and the
//      outside of the same wall (a window air-conditioner: a fridge with its hot side outside)
//   P  a print shop in 1902, in sepia (presses, hanging paper, the first modern air-conditioner)
// The world has its own clock (slow-mo while the frost grows) while the voice and captions run in real time.
// No logos, brands, flags or real people's likenesses: the workers are seen from behind. Everything is a pure function of t.
//
// time map (events.json: your approved voice B, 44.58 s, loops)
//   0.00 K  frame 1: you in front of the open fridge, arms spread, a fan, cold mist; "Genius." snap zoom ...... whip 4.46
//   4.46 K  inside the fridge looking out (INSIDE ≈ 4 °C); you turn to the cold; glasses fog; "freezing" ........ whip 10.24
//  10.24 K  the fridge's face: guilty; "doesn't make cold"; x-ray heat vision (A FRIDGE = A HEAT PUMP);
//           orbit to the hot back coils (heat haze) .................................................... whip up 18.00
//  18.00 K  top-down: heat going in circles ................................................................ whip down 21.70
//  21.70 K  into the compressor (MOTOR WORK → HEAT) ......................................................... whip 24.46
//  24.46 K  the thermometer climbs; your one big reaction (sweat); water vision ............................. whip 29.49
//  29.49 K  slow-mo: frost grows into a glacier; the fridge shivers ......................................... whip 31.93
//  31.93 K  "Wait." your face; the idea; you look at the window ............................................. whip 34.47
//  34.47 K  outside the wall: a window air-conditioner, its hot side outside ................................. white 37.47
//  37.47 P  1902, a print shop: damp paper ripples, then snaps flat ......................................... white 42.78
//  42.78 K  back in the kitchen: "Still genius. So tomorrow..." ............................................ whip 44.30 = frame 1
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, lerp, smooth, smoother, ramp, mulberry, std, mesh, noOcclude, clamp, canvasTex, woodTex } from './core.js';
import { makeHuman, exprAt, PRESETS } from './human.js';
import { plasterTex } from './nature.js';
import { makeLeafyTree, skyDome, clapTex, makeBungalow } from './town.js';

// ---------------------------------------------------------------- timeline
const J = { IN: 4.46, FC: 10.24, TOP: 18.0, CMP: 21.7, TH: 24.46, FZ: 29.49, WT: 31.93, OUT: 34.47, P: 37.47, K2: 42.78, LP: 44.3 };
const SJ = [
  { t: J.IN, kind: 'whip', dir: 0 },                // frame 1 -> inside the fridge
  { t: J.FC, kind: 'whip', dir: 0 },                // your face -> the fridge's face
  { t: J.TOP, kind: 'whip', dir: Math.PI / 2 },     // the back coils -> top-down (an upward whip)
  { t: J.CMP, kind: 'whip', dir: Math.PI / 2 },     // top-down -> into the compressor (a downward whip)
  { t: J.TH, kind: 'whip', dir: 0 },                // the compressor -> the thermometer
  { t: 26.2, kind: 'whip', dir: Math.PI / 2 },     // the thermometer -> your face (the big reaction)
  { t: J.FZ, kind: 'whip', dir: 0 },                // water vision -> the frost
  { t: J.WT, kind: 'whip', dir: 0 },                // the shivering fridge -> your face ("Wait.")
  { t: J.OUT, kind: 'whip', dir: 0 },               // through the wall -> outside
  { t: J.P, kind: 'white', pre: 0.2, post: 0.3 },   // outside -> 1902
  { t: J.K2, kind: 'white', pre: 0.2, post: 0.3 },  // 1902 -> the kitchen
  { t: J.LP, kind: 'whip', dir: 0 },                // "So tomorrow..." -> frame 1 (the loop)
];
export const JOINS = [];
// every visible change, for the pace gate (kit/antigravity/tools/pace_check.py): nothing may stand still for more than 1.5 s
export const BEATS = [
  [0.0, 'frame 1: you, arms spread, in front of the open fridge; title'], [0.7, 'cold mist rolls out, the fan spins'], [1.6, 'push in'], [2.88, 'you point at the fridge'],
  [3.08, 'snap zoom: smug face'], [3.61, '"Genius." punch'], [4.46, 'whip: inside the fridge, looking out'], [5.0, 'tag: INSIDE ≈ 4 °C'], [5.37, 'you turn to the cold, door wide'],
  [6.44, 'tag: FREE AIR-CON?'], [7.24, 'push out to your face'], [7.87, 'glasses fog + tag: HALF RIGHT'], [8.66, 'you hug yourself, shivering'], [9.51, 'teeth chatter, frost breath'],
  [10.24, 'whip: the fridge face, guilty'], [11.09, 'sweat drop on the fridge'], [12.16, 'the fridge shakes its head + tag'], [12.81, 'pull out to the side'], [13.4, 'x-ray heat vision'],
  [14.31, 'tag: A FRIDGE = A HEAT PUMP'], [15.21, 'heat pours out the back'], [15.52, 'orbit behind the fridge'], [16.25, 'the back coils glow, heat haze'], [17.2, 'push in on the coils'], [17.57, 'tag: THE BACK IS A HEATER'],
  [18.0, 'whip up: top-down'], [18.6, 'heat loop arrows draw'], [19.6, 'the loop spins'], [20.41, 'tag: HEAT GOING IN CIRCLES'], [21.19, 'the loop speeds up'],
  [21.7, 'whip down: into the compressor'], [22.55, 'x-ray: the motor spins'], [23.15, 'the compressor shakes and glows'], [23.93, 'tag: MOTOR WORK → HEAT'],
  [24.46, 'whip: the thermometer'], [25.0, 'the red line climbs'], [25.58, 'tag: WARMER, NOT COOLER'], [26.2, 'whip: THE reaction, you sweating'], [27.09, 'pull back wide'],
  [27.83, 'water vision: the air fills with droplets'], [28.5, 'droplets stream into the fridge'], [28.95, 'tag: AIR IS FULL OF WATER VAPOUR'], [29.49, 'whip: inside, frost grows (slow-mo)'],
  [30.3, 'crystals spread'], [30.95, 'the glacier swells + tag: FROST BUILD-UP'], [31.4, 'pull out: the fridge shivers'], [31.93, 'whip: your face, "Wait."'], [32.65, 'eureka finger'],
  [33.65, 'you look at the window, pan'], [34.47, 'whip through the wall: outside'], [35.0, 'a window air-conditioner pops in'], [35.64, 'tag: MY INVENTION!'], [36.39, 'tag: AIR-CON = A FRIDGE WITH ITS HOT SIDE OUTSIDE'],
  [37.0, 'crane up'], [37.47, 'white flash: 1902, sepia'], [37.97, 'tag: PLOT TWIST'], [38.7, 'crane past the press'], [39.49, 'the workers, from behind'],
  [40.05, 'tag: 1902'], [40.6, 'the paper ripples in damp air'], [41.33, 'the press rolls'], [41.96, 'the machine starts'], [42.19, 'the paper snaps flat + tag'],
  [42.78, 'white flash: the kitchen'], [43.03, 'proud chin'], [43.71, 'comment prompt'], [43.95, 'a sly look at the fridge'], [44.3, 'whip to frame 1'],
];
const O = { K: v3(0, 0, 0), P: v3(4000, 0, 0) };
const setOf = (t) => (t >= J.P && t < J.K2 ? 'P' : 'K');
const D2R = Math.PI / 180;
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
const pulse = (t, at, d) => (t >= at ? Math.exp(-(t - at) / d) : 0);
const win = (t, a, b, f = 0.2) => smooth(ramp(t, a, a + f)) * (1 - smooth(ramp(t, b - f, b)));
// the world clock: slow-mo while the frost grows
const RATES = [[-99, 1], [29.49, 0.35], [31.2, 1]];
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

// ---------------------------------------------------------------- kitchen places (metres; K is at the origin)
const ZB = -1.8;                                   // the back wall's inside face
const FW = 0.74, FD = 0.68, FH = 1.78, FZ0 = -1.56; // the fridge: width, depth, height, back face z
const FZF = FZ0 + FD;                              // its front face (-0.88)
const FMID = 1.26;                                 // the top of the fridge part (the freezer above)
const HINGE = v3(-FW / 2, 0, FZF);                 // the fridge door swings to your left
const DOOR_OPEN = 1.78;                            // about 102 degrees
const FACE = v3(0, 1.53, FZF + 0.04);              // the fridge's cartoon face (on the freezer door)
const HA = v3(0.28, 0, -0.22);                     // you, frame 1 (back to the fridge)
const HC = v3(0.8, 0, -0.42), YC = -0.62;          // you, beside the fridge, watching
const HD = v3(-1.42, 0, -1.02);                    // you, at the window (n12)
const WX = -1.42, WW = 0.95, WY0 = 1.0, WY1 = 1.95; // the window in the back wall
const THERMO = v3(1.32, 1.52, ZB + 0.03);          // the wall thermometer
const COMP = v3(0.16, 0.15, FZ0 - 0.1);            // the compressor, low behind the fridge
const FAN = v3(-1.08, 0, -0.3);
const feetDir = (y) => v3(Math.sin(y), 0, Math.cos(y));
const loc = (pos, yaw, x, y, z) => v3(x, y, z).applyAxisAngle(v3(0, 1, 0), yaw).add(pos);

// the heat's loop: from the food, into the back plate, down to the compressor, up the back coils, out into the room, round the front and back in the door
const LOOP = new THREE.CatmullRomCurve3([
  v3(0.05, 0.55, -1.2), v3(0.0, 0.95, -1.44), v3(0.12, 0.6, FZ0 - 0.05), v3(COMP.x, COMP.y + 0.05, COMP.z), v3(-0.2, 0.4, FZ0 - 0.06), v3(0.22, 0.9, FZ0 - 0.06),
  v3(-0.18, 1.4, FZ0 - 0.06), v3(0.0, 1.95, FZ0 - 0.15), v3(0.25, 2.25, -1.0), v3(0.35, 1.9, -0.2), v3(-0.2, 1.1, -0.35), v3(-0.15, 0.75, -0.75),
], true, 'centripetal');

// ---------------------------------------------------------------- textures
const softTex = (inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.35)') => canvasTex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, inner); gr.addColorStop(0.35, mid); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
const tileTex = () => canvasTex(512, 512, (g, w, h) => { const r = mulberry(4); const n = 8, s = w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = (x + y) % 2 ? [244, 238, 226] : [226, 205, 186]; const k = 0.96 + r() * 0.06; g.fillStyle = `rgb(${c[0] * k | 0},${c[1] * k | 0},${c[2] * k | 0})`; g.fillRect(x * s, y * s, s, s); } g.strokeStyle = 'rgba(120,100,80,0.35)'; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); } for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${0.03 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); } });
const brickTex = (seed) => canvasTex(512, 512, (g, w, h) => { const r = mulberry(seed); g.fillStyle = '#8a7058'; g.fillRect(0, 0, w, h); const bh = 32, bw = 96; for (let y = 0; y < h; y += bh) for (let x = (y / bh) % 2 ? -bw / 2 : 0; x < w; x += bw) { const v = 0.8 + r() * 0.35; g.fillStyle = `rgb(${150 * v | 0},${78 * v | 0},${54 * v | 0})`; g.fillRect(x + 3, y + 3, bw - 6, bh - 6); } for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${0.08 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); } }, { repeat: [3, 2] });
function scaleTex() {   // the thermometer's scale: plain ticks, no numbers to read wrong
  return canvasTex(128, 512, (g, w, h) => {
    g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a2a2a';
    for (let i = 0; i <= 20; i++) { const y = 40 + i * 20; g.lineWidth = i % 5 ? 2 : 4; g.beginPath(); g.moveTo(i % 5 ? 84 : 72, y); g.lineTo(108, y); g.stroke(); }
    g.fillStyle = '#2f7cf6'; g.fillRect(14, 360, 22, 82); g.fillStyle = '#ff3b4e'; g.fillRect(14, 40, 22, 82);
    g.fillStyle = '#2a2a2a'; g.font = '900 30px Inter'; g.textAlign = 'center'; g.fillText('°C', 64, 490);
  });
}

// the fridge's face (drawn on its freezer door): moods happy / smug / guilty / no / hot / shiver
function drawFridgeFace(g, W, H, m) {
  g.clearRect(0, 0, W, H);
  const cx = W / 2, cy = H / 2 + 10, sh = m.shiver ? Math.sin(m.t * 70) * 5 : 0;
  // cheeks
  g.globalAlpha = 0.5; g.fillStyle = m.cheek; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 160 + sh, cy + 40, 46, 26, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
  // eyes
  for (const s of [-1, 1]) {
    const ex = cx + s * 95 + sh, ey = cy - 40;
    g.fillStyle = '#ffffff'; g.strokeStyle = '#1b1b22'; g.lineWidth = 9;
    g.beginPath(); g.ellipse(ex, ey, 44, 52 * m.lid, 0, 0, 7); g.fill(); g.stroke();
    if (m.lid > 0.25) { g.fillStyle = '#1b1b22'; g.beginPath(); g.ellipse(ex + m.lookX * 18, ey + m.lookY * 14 + 6, 19, 23 * Math.min(1, m.lid), 0, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ex + m.lookX * 18 + 6, ey + m.lookY * 14 - 2, 6, 0, 7); g.fill(); }
    // brows
    g.strokeStyle = '#1b1b22'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(ex - 36, ey - 72 - s * m.brow * 14); g.lineTo(ex + 36, ey - 72 + s * m.brow * 14); g.stroke();
  }
  // mouth
  g.strokeStyle = '#1b1b22'; g.lineWidth = 11; g.lineCap = 'round'; g.lineJoin = 'round';
  const my = cy + 70;
  if (m.mouth === 'smile' || m.mouth === 'grin') {
    g.fillStyle = '#5a1e26'; g.beginPath(); g.moveTo(cx - 95, my - 8); g.quadraticCurveTo(cx, my + (m.mouth === 'grin' ? 95 : 70), cx + 95, my - 8); g.quadraticCurveTo(cx, my + 12, cx - 95, my - 8); g.fill(); g.stroke();
  } else if (m.mouth === 'guilty') {   // a wobbly, toothy grin
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(cx - 90, my); for (let i = 0; i <= 12; i++) g.lineTo(cx - 90 + i * 15, my + Math.sin(i * 1.3 + m.t * 9) * 6 - 4); g.lineTo(cx + 90, my + 26); g.lineTo(cx - 90, my + 26); g.closePath(); g.fill(); g.stroke();
    g.lineWidth = 5; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(cx - 90 + i * 30, my - 4); g.lineTo(cx - 90 + i * 30, my + 26); g.stroke(); }
  } else if (m.mouth === 'chatter') {   // chattering teeth
    const o = 8 + Math.abs(Math.sin(m.t * 40)) * 14;
    g.fillStyle = '#ffffff'; g.fillRect(cx - 80 + sh, my - o, 160, o * 2); g.strokeRect(cx - 80 + sh, my - o, 160, o * 2);
    g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 80 + sh, my); for (let i = 0; i <= 8; i++) g.lineTo(cx - 80 + sh + i * 20, my + (i % 2 ? 7 : -7)); g.stroke();
  } else if (m.mouth === 'pant') {   // hot: mouth open, tongue out
    g.fillStyle = '#5a1e26'; g.beginPath(); g.ellipse(cx, my + 10, 70, 46, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#ff6f7d'; g.beginPath(); g.ellipse(cx + 10, my + 42, 34, 26, 0, 0, 7); g.fill();
  }
  // a sweat drop (guilty / hot)
  if (m.sweat > 0.01) { g.globalAlpha = m.sweat; g.fillStyle = '#7fd0ff'; g.strokeStyle = '#1b1b22'; g.lineWidth = 6; const sx = cx + 205, sy = cy - 95 + m.sweatY * 60; g.beginPath(); g.moveTo(sx, sy - 34); g.quadraticCurveTo(sx + 26, sy + 4, sx, sy + 16); g.quadraticCurveTo(sx - 26, sy + 4, sx, sy - 34); g.fill(); g.stroke(); g.globalAlpha = 1; }
}

// =====================================================================================================================
export function buildWorld(renderer, EVENTS, LINES) {
  const DUR = EVENTS.scene_end;
  JOINS.length = 0; JOINS.push(...SJ);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#dfe8e4', 0.0);
  const SETS = {};
  const mk = (k) => { const g = new THREE.Group(); g.position.copy(O[k]); scene.add(g); SETS[k] = g; return g; };

  // ---------------------------------------------------------------- sky + lights (always present; only intensities change)
  const SUN = v3(-0.55, 0.62, -0.56).normalize();   // a bright afternoon, the sun behind the house (in through the window)
  const sky = skyDome('#5d93d6', '#a9cdee', '#f1e6d2', SUN); sky.material.fog = false; noOcclude(sky); scene.add(sky); sky.frustumCulled = false;
  { const pm = new THREE.PMREMGenerator(renderer); const es = new THREE.Scene(); es.add(new THREE.Mesh(sky.geometry, sky.material)); const gnd = new THREE.Mesh(new THREE.CircleGeometry(800, 32), new THREE.MeshBasicMaterial({ color: '#9a9284' })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -5; es.add(gnd); scene.environment = pm.fromScene(es, 0.02, 0.1, 3000).texture; pm.dispose(); }
  scene.environmentIntensity = 0.7;
  const hemi = new THREE.HemisphereLight('#e8f2ff', '#a08a70', 0.7); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff0d8', 2.6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02; key.shadow.radius = 3;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#cfe0ff', 0.5); scene.add(fill, fill.target);
  const ceil = new THREE.PointLight('#ffe2b8', 0, 0, 1.6); scene.add(ceil);
  const coldL = new THREE.PointLight('#cfe8ff', 0, 0, 1.8); scene.add(coldL);       // the fridge's inside light
  const hotL = new THREE.PointLight('#ff7a2a', 0, 0, 1.8); scene.add(hotL);         // the glow off the back coils / compressor
  const placeDir = (L, pos, tgt) => { L.position.copy(pos); L.target.position.copy(tgt); L.target.updateMatrixWorld(); };

  // ================================================================ K: the kitchen
  const KG = mk('K');
  const floor = mesh(KG, new THREE.PlaneGeometry(4.4, 4.6).rotateX(-Math.PI / 2), std(0xffffff, { map: (() => { const t = tileTex(); t.repeat.set(2.2, 2.3); return t; })(), roughness: 0.4 }), [0, 0, 0.5], { cast: false });
  floor.userData.ground = true; floor.name = 'kitchen floor';
  const wallM = std(0xffffff, { map: plasterTex('#bfe9dc', 21), roughness: 0.92 });
  const HT = 2.6;
  // the back wall: plaster inside, mint clapboard outside, a hole for the window
  const BACK = new THREE.Group(); KG.add(BACK);
  const outM = std(0xffffff, { map: clapTex('#8fd6c0', 77), roughness: 0.85 });
  const wallPiece = (w, h, x, y) => { mesh(BACK, new THREE.BoxGeometry(w, h, 0.06), wallM, [x, y, ZB - 0.03]); mesh(BACK, new THREE.BoxGeometry(w, h, 0.1), outM, [x, y, ZB - 0.11]); };
  { const L = -2.2, R = 4.0, x0 = WX - WW / 2, x1 = WX + WW / 2;
    wallPiece(x0 - L, HT + 0.4, (L + x0) / 2, (HT + 0.4) / 2 - 0.2); wallPiece(R - x1, HT + 0.4, (R + x1) / 2, (HT + 0.4) / 2 - 0.2);
    wallPiece(WW, WY0 + 0.2, WX, (WY0 - 0.2) / 2); wallPiece(WW, HT + 0.2 - WY1, WX, (HT + 0.2 + WY1) / 2); }
  const frameM = std('#ffffff', { roughness: 0.45 });
  for (const zz of [ZB + 0.01, ZB - 0.17]) for (const [w, h, x, y] of [[WW + 0.12, 0.07, WX, WY0], [WW + 0.12, 0.07, WX, WY1], [0.07, WY1 - WY0, WX - WW / 2, (WY0 + WY1) / 2], [0.07, WY1 - WY0, WX + WW / 2, (WY0 + WY1) / 2]]) mesh(BACK, new THREE.BoxGeometry(w, h, 0.05), frameM, [x, y, zz]);
  mesh(BACK, new THREE.BoxGeometry(WW + 0.2, 0.04, 0.2), frameM, [WX, WY0 - 0.02, ZB + 0.08]);
  const glass = mesh(BACK, new THREE.PlaneGeometry(WW, WY1 - WY0), new THREE.MeshStandardMaterial({ color: '#dff2ff', transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.1, depthWrite: false }), [WX, (WY0 + WY1) / 2, ZB - 0.08], { cast: false });
  noOcclude(glass);
  const plant = new THREE.Group(); plant.position.set(WX + 0.3, WY0, ZB + 0.1); KG.add(plant);
  mesh(plant, new THREE.CylinderGeometry(0.07, 0.055, 0.12, 16), std('#e0785e', { roughness: 0.8 }), [0, 0.06, 0]);
  for (let i = 0; i < 7; i++) { const lf = mesh(plant, new THREE.SphereGeometry(0.05, 10, 8), std('#3f8a3a', { roughness: 0.7 }), [Math.sin(i * 2.4) * 0.05, 0.16 + (i % 3) * 0.04, Math.cos(i * 2.4) * 0.04]); lf.scale.set(0.6, 1.4, 0.4); lf.rotation.z = Math.sin(i * 2.4) * 0.6; }
  // side walls + ceiling (the ceiling lifts away for the top-down shot)
  const SIDEW = [];
  for (const s of [-1, 1]) SIDEW.push(mesh(KG, new THREE.BoxGeometry(0.1, HT, 4.6), wallM, [s * 2.25, HT / 2, 0.5]));
  const ceilM = mesh(KG, new THREE.BoxGeometry(4.6, 0.1, 4.6), std('#f6f2ea', { roughness: 0.95 }), [0, HT + 0.05, 0.5], { cast: false });
  const lampG = new THREE.Group(); lampG.position.set(0.2, HT, 0.2); KG.add(lampG);
  mesh(lampG, new THREE.CylinderGeometry(0.004, 0.004, 0.5, 6), std('#333'), [0, -0.25, 0]);
  mesh(lampG, new THREE.SphereGeometry(0.16, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), std('#ff9f8f', { roughness: 0.5, side: THREE.DoubleSide }), [0, -0.5, 0]);
  mesh(lampG, new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshStandardMaterial({ color: '#fff6e0', emissive: '#fff0d0', emissiveIntensity: 3 }), [0, -0.52, 0], { cast: false });
  // coral counters to the right of the fridge, upper cabinets, a kettle and a bowl of lemons
  const coral = std('#ff9f8f', { roughness: 0.55 }), top = std('#f6f1e8', { roughness: 0.35 });
  mesh(KG, new THREE.BoxGeometry(1.7, 0.86, 0.6), coral, [1.38, 0.43, ZB + 0.3]);
  mesh(KG, new THREE.BoxGeometry(1.74, 0.04, 0.64), top, [1.38, 0.88, ZB + 0.32]);
  for (const x of [0.75, 1.17, 1.59, 2.0]) { mesh(KG, new THREE.BoxGeometry(0.38, 0.7, 0.01), std('#ffb2a5', { roughness: 0.5 }), [x, 0.43, ZB + 0.605]); mesh(KG, new THREE.BoxGeometry(0.1, 0.015, 0.02), std('#d8d8d8', { metalness: 0.8, roughness: 0.3 }), [x, 0.7, ZB + 0.62]); }
  mesh(KG, new THREE.BoxGeometry(0.8, 0.7, 0.34), coral, [1.82, 2.0, ZB + 0.17]);
  { const k = new THREE.Group(); k.position.set(2.0, 0.9, ZB + 0.3); KG.add(k); mesh(k, new THREE.CylinderGeometry(0.08, 0.1, 0.2, 20), std('#e9eef2', { metalness: 0.7, roughness: 0.25 }), [0, 0.1, 0]); mesh(k, new THREE.TorusGeometry(0.06, 0.012, 8, 16, Math.PI), std('#333'), [0, 0.22, 0]); }
  { const b = new THREE.Group(); b.position.set(0.95, 0.9, ZB + 0.32); KG.add(b); mesh(b, new THREE.SphereGeometry(0.12, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std('#ffffff', { roughness: 0.3, side: THREE.DoubleSide }), [0, 0.12, 0]); for (let i = 0; i < 5; i++) { const l = mesh(b, new THREE.SphereGeometry(0.04, 12, 8), std('#ffd23f', { roughness: 0.5 }), [Math.sin(i * 1.3) * 0.05, 0.06 + (i > 2 ? 0.04 : 0), Math.cos(i * 1.3) * 0.05]); l.scale.set(1.3, 1, 1); } }

  // ---- the fridge (a white top-freezer, our own; no logo)
  const FR = new THREE.Group(); KG.add(FR);
  const shellM = std('#f5f5f2', { roughness: 0.32, metalness: 0.05 }), linerM = std('#f2f6f8', { roughness: 0.55 }), gasketM = std('#d8dde0', { roughness: 0.8 });
  const zc = (FZ0 + FZF) / 2, T = 0.035;
  const SHELL = [];
  SHELL.push(mesh(FR, new THREE.BoxGeometry(T, FH, FD), shellM, [-FW / 2 + T / 2, FH / 2 + 0.03, zc]));
  SHELL.push(mesh(FR, new THREE.BoxGeometry(T, FH, FD), shellM, [FW / 2 - T / 2, FH / 2 + 0.03, zc]));
  SHELL.push(mesh(FR, new RoundedBoxGeometry(FW, T * 1.4, FD, 2, 0.015), shellM, [0, FH + 0.03 - T * 0.7, zc]));
  SHELL.push(mesh(FR, new THREE.BoxGeometry(FW, 0.07, FD), shellM, [0, 0.065, zc]));
  SHELL.push(mesh(FR, new THREE.BoxGeometry(FW, FH, T), shellM, [0, FH / 2 + 0.03, FZ0 + T / 2]));
  SHELL.push(mesh(FR, new THREE.BoxGeometry(FW - 2 * T, 0.06, FD - T), shellM, [0, FMID + 0.03, zc + T / 2]));
  for (const [x, z] of [[-0.3, FZF - 0.06], [0.3, FZF - 0.06], [-0.3, FZ0 + 0.06], [0.3, FZ0 + 0.06]]) mesh(FR, new THREE.CylinderGeometry(0.02, 0.022, 0.03, 10), std('#555'), [x, 0.015, z]);
  // the inside: a liner, two glass shelves, a crisper, food (no brands)
  const IN = new THREE.Group(); FR.add(IN);
  mesh(IN, new THREE.BoxGeometry(FW - 2 * T - 0.004, 0.01, FD - T - 0.01), linerM, [0, 0.105, zc + T / 2]);
  const shelfM = new THREE.MeshStandardMaterial({ color: '#e6f4ff', transparent: true, opacity: 0.55, roughness: 0.1 });
  for (const y of [0.4, 0.74]) { const s = mesh(IN, new THREE.BoxGeometry(FW - 2 * T - 0.01, 0.008, FD - T - 0.06), shelfM, [0, y, zc + T / 2 - 0.02]); s.name = 'glass shelf'; mesh(IN, new THREE.BoxGeometry(FW - 2 * T - 0.01, 0.018, 0.012), std('#c8d2d8', { metalness: 0.6, roughness: 0.3 }), [0, y, FZF - 0.05]); }
  mesh(IN, new RoundedBoxGeometry(FW - 2 * T - 0.04, 0.24, FD - 0.16, 2, 0.02), new THREE.MeshStandardMaterial({ color: '#dff1ff', transparent: true, opacity: 0.5, roughness: 0.2 }), [0, 0.24, zc + 0.02]);
  { const r = mulberry(3);
    const carton = new THREE.Group(); carton.position.set(-0.18, 0.404, -1.25); IN.add(carton); mesh(carton, new THREE.BoxGeometry(0.09, 0.2, 0.09), std('#ffffff', { roughness: 0.6 }), [0, 0.1, 0]); mesh(carton, new THREE.BoxGeometry(0.092, 0.05, 0.092), std('#4a8ad8', { roughness: 0.6 }), [0, 0.12, 0]); const roof = mesh(carton, new THREE.CylinderGeometry(0.0, 0.066, 0.05, 4), std('#ffffff'), [0, 0.225, 0]); roof.rotation.y = Math.PI / 4;
    for (const [x, c] of [[0.1, '#3a8a4a'], [0.2, '#c8862a']]) { const b = new THREE.Group(); b.position.set(x, 0.404, -1.32 + r() * 0.05); IN.add(b); const gm = new THREE.MeshStandardMaterial({ color: c, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.85 }); mesh(b, new THREE.CylinderGeometry(0.035, 0.035, 0.2, 16), gm, [0, 0.1, 0]); mesh(b, new THREE.CylinderGeometry(0.012, 0.03, 0.06, 12), gm, [0, 0.23, 0]); mesh(b, new THREE.CylinderGeometry(0.014, 0.014, 0.02, 10), std('#e8e8e8'), [0, 0.27, 0]); }
    const cheese = mesh(IN, new THREE.CylinderGeometry(0.08, 0.08, 0.05, 3, 1, false, 0, 1.2), std('#ffd23f', { roughness: 0.6 }), [0.15, 0.77, -1.12]); cheese.rotation.y = 0.4;
    for (let i = 0; i < 4; i++) mesh(IN, new THREE.SphereGeometry(0.035, 14, 10), std(i % 2 ? '#e0483a' : '#7cc04a', { roughness: 0.45 }), [-0.18 + i * 0.06, 0.15, -1.1 - (i % 2) * 0.05]);
    const jar = new THREE.Group(); jar.position.set(-0.08, 0.744, -1.12); IN.add(jar); mesh(jar, new THREE.CylinderGeometry(0.045, 0.045, 0.1, 16), new THREE.MeshStandardMaterial({ color: '#d8553a', roughness: 0.2, transparent: true, opacity: 0.9 }), [0, 0.05, 0]); mesh(jar, new THREE.CylinderGeometry(0.047, 0.047, 0.025, 16), std('#e9c84a', { metalness: 0.5, roughness: 0.4 }), [0, 0.112, 0]); }
  // the cooling plate at the back of the inside, where the frost grows
  const PLATE_Z = FZ0 + T + 0.012;
  mesh(IN, new THREE.BoxGeometry(FW - 0.16, 0.36, 0.012), std('#d9e1e6', { metalness: 0.6, roughness: 0.35 }), [0, 1.02, PLATE_Z]);
  // frost: crystals on the plate and shelves, a growing ice slab, icicles
  const FROSTN = 420, frost = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#f4fbff', roughness: 0.25, metalness: 0.0, emissive: '#bfe6ff', emissiveIntensity: 0.15 }), FROSTN);
  const FROSTP = []; { const r = mulberry(17); for (let i = 0; i < FROSTN; i++) { const onPlate = i < 300; const p = onPlate ? v3((r() - 0.5) * (FW - 0.18), 0.85 + r() * 0.36, PLATE_Z + 0.008 + r() * 0.01) : v3((r() - 0.5) * (FW - 0.1), r() < 0.5 ? 0.408 : 0.748, FZ0 + 0.06 + r() * 0.4); FROSTP.push([p, 0.01 + r() * 0.022, r(), new THREE.Euler(r() * 3, r() * 3, r() * 3)]); } }
  frost.castShadow = false; frost.userData.noOcclude = true; IN.add(frost);
  const slab = mesh(IN, new RoundedBoxGeometry(FW - 0.14, 0.4, 0.2, 3, 0.05), new THREE.MeshStandardMaterial({ color: '#cfeeff', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.92, emissive: '#9fd8ff', emissiveIntensity: 0.02 }), [0, 1.02, PLATE_Z], { cast: false });
  slab.userData.noOcclude = true;
  const ICI = []; for (let i = 0; i < 9; i++) { const c = mesh(IN, new THREE.ConeGeometry(0.012, 1, 8), std('#eaf8ff', { roughness: 0.1, emissive: '#9fd8ff', emissiveIntensity: 0.15 }), [-0.28 + i * 0.07, 0, FZF - 0.06], { cast: false }); c.rotation.x = Math.PI; c.userData.noOcclude = true; ICI.push(c); }
  // the doors
  const doorG = new THREE.Group(); doorG.position.copy(HINGE); FR.add(doorG);
  mesh(doorG, new RoundedBoxGeometry(FW, FMID - 0.08, 0.06, 2, 0.012), shellM, [FW / 2, (FMID - 0.08) / 2 + 0.07, 0.03]).name = 'fridge door';
  mesh(doorG, new THREE.BoxGeometry(FW - 0.06, FMID - 0.16, 0.012), gasketM, [FW / 2, (FMID - 0.08) / 2 + 0.07, -0.004]);
  for (const y of [0.32, 0.62, 0.95]) { mesh(doorG, new THREE.BoxGeometry(FW - 0.12, 0.012, 0.09), linerM, [FW / 2, y, -0.055]); mesh(doorG, new THREE.BoxGeometry(FW - 0.12, 0.06, 0.008), std('#dff1ff', { transparent: true, opacity: 0.6 }), [FW / 2, y + 0.03, -0.1]); }
  { const r = mulberry(9); for (let i = 0; i < 4; i++) { const c = ['#ffffff', '#ffd23f', '#e0483a', '#7cc04a'][i]; mesh(doorG, new THREE.CylinderGeometry(0.03, 0.03, 0.13 + r() * 0.05, 12), std(c, { roughness: 0.4 }), [0.14 + i * 0.15, 0.62 + 0.08, -0.055]); } }
  mesh(doorG, new THREE.BoxGeometry(0.025, 0.36, 0.03), std('#cfd6da', { metalness: 0.7, roughness: 0.25 }), [FW - 0.06, 0.95, 0.075]);
  const fzDoor = mesh(FR, new RoundedBoxGeometry(FW, FH - FMID - 0.02, 0.06, 2, 0.012), shellM, [0, (FH + FMID) / 2 + 0.02, FZF + 0.03]); fzDoor.name = 'freezer door';
  mesh(FR, new THREE.BoxGeometry(0.025, 0.2, 0.03), std('#cfd6da', { metalness: 0.7, roughness: 0.25 }), [FW / 2 - 0.06, FMID + 0.12, FZF + 0.075]);
  const faceCan = document.createElement('canvas'); faceCan.width = 512; faceCan.height = 320;
  const faceTex = new THREE.CanvasTexture(faceCan); faceTex.colorSpace = THREE.SRGBColorSpace;
  const facePl = mesh(FR, new THREE.PlaneGeometry(0.6, 0.375), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.5, depthWrite: false }), [FACE.x, FACE.y, FACE.z + 0.022], { cast: false });
  noOcclude(facePl);
  let faceKey = '';
  const setFace = (m) => { const k = JSON.stringify(m, (kk, v) => (typeof v === 'number' ? +v.toFixed(2) : v)); if (k === faceKey) return; faceKey = k; drawFridgeFace(faceCan.getContext('2d'), 512, 320, m); faceTex.needsUpdate = true; };
  // the back: a wire-and-tube coil, the compressor, pipes
  const BACKC = new THREE.Group(); FR.add(BACKC);
  const coilM = new THREE.MeshStandardMaterial({ color: '#1c1c1e', roughness: 0.55, metalness: 0.6, emissive: '#ff4a10', emissiveIntensity: 0 });
  { const pts = []; const rows = 14; for (let i = 0; i <= rows; i++) { const y = 0.32 + i * (1.3 / rows), x = i % 2 ? 0.28 : -0.28; pts.push(v3(-x, y, FZ0 - 0.045), v3(x, y, FZ0 - 0.045)); }
    mesh(BACKC, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05), 400, 0.008, 8), coilM).name = 'back coils';
    for (let i = 0; i < 12; i++) mesh(BACKC, new THREE.CylinderGeometry(0.0025, 0.0025, 1.34, 5), coilM, [-0.29 + i * 0.053, 0.97, FZ0 - 0.056]); }
  const compM = new THREE.MeshStandardMaterial({ color: '#202022', roughness: 0.45, metalness: 0.5, emissive: '#ff4a10', emissiveIntensity: 0, transparent: true, opacity: 1 });
  const comp = new THREE.Group(); comp.position.copy(COMP); FR.add(comp);
  const compShell = mesh(comp, new THREE.CapsuleGeometry(0.09, 0.08, 8, 20), compM, [0, 0, 0]); compShell.rotation.z = Math.PI / 2; compShell.name = 'compressor';
  mesh(comp, new THREE.BoxGeometry(0.3, 0.012, 0.16), std('#333', { metalness: 0.4 }), [0, -0.095, 0]);
  const rotor = new THREE.Group(); comp.add(rotor);
  mesh(rotor, new THREE.CylinderGeometry(0.05, 0.05, 0.12, 20), new THREE.MeshStandardMaterial({ color: '#c87533', metalness: 0.9, roughness: 0.3, emissive: '#ff6a20', emissiveIntensity: 0 }), [0, 0, 0]).rotation.z = Math.PI / 2;
  for (let i = 0; i < 6; i++) { const b = mesh(rotor, new THREE.BoxGeometry(0.13, 0.012, 0.02), std('#8a8a8a', { metalness: 0.9, roughness: 0.3 }), [0, Math.cos(i) * 0.05, Math.sin(i) * 0.05]); b.rotation.x = i; }
  rotor.visible = false;
  mesh(FR, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(COMP.x + 0.08, COMP.y + 0.04, COMP.z), v3(0.25, 0.3, FZ0 - 0.05), v3(0.28, 0.32, FZ0 - 0.045)]), 30, 0.006, 8), coilM);
  mesh(FR, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(COMP.x - 0.08, COMP.y + 0.03, COMP.z), v3(-0.05, 0.4, FZ0 - 0.03), v3(-0.02, 1.0, FZ0 - 0.01)]), 30, 0.006, 8), std('#b87333', { metalness: 0.8, roughness: 0.35 }));
  // cold mist spilling out of the open door
  const sTex = softTex();
  const MIST = []; for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sTex, color: '#e8f6ff', transparent: true, opacity: 0, depthWrite: false })); m.userData.noDepth = true; m.userData.noOcclude = true; m.userData.u = i / 16; KG.add(m); MIST.push(m); }
  // heat: glowing dots that travel the loop
  const HEATN = 90; const heatG = new THREE.BufferGeometry(); heatG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(HEATN * 3), 3));
  const heat = new THREE.Points(heatG, new THREE.PointsMaterial({ map: softTex('rgba(255,240,200,1)', 'rgba(255,140,40,0.6)'), color: '#ffb24a', size: 0.09, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  heat.frustumCulled = false; heat.userData.noDepth = true; noOcclude(heat); KG.add(heat);
  const SHIM = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sTex, color: '#ff9a50', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); m.userData.noDepth = true; m.userData.noOcclude = true; KG.add(m); SHIM.push(m); }
  // water vision: droplets in the air
  const DROPN = 260; const dropG = new THREE.BufferGeometry(); dropG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DROPN * 3), 3));
  const drops = new THREE.Points(dropG, new THREE.PointsMaterial({ map: softTex('rgba(230,250,255,1)', 'rgba(80,190,255,0.7)'), color: '#8fe0ff', size: 0.075, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  drops.frustumCulled = false; drops.userData.noDepth = true; noOcclude(drops); scene.add(drops);
  const DROPS0 = []; { const r = mulberry(23); for (let i = 0; i < DROPN; i++) DROPS0.push([r(), r(), r(), r()]); }
  // the floor fan (blowing the fridge's air into the room)
  const fan = new THREE.Group(); fan.position.copy(FAN); fan.rotation.y = 0.5; KG.add(fan);
  const fanM = std('#ffffff', { roughness: 0.4 }), fanD = std('#ff9f8f', { roughness: 0.5 });
  mesh(fan, new THREE.CylinderGeometry(0.17, 0.19, 0.035, 24), fanD, [0, 0.018, 0]);
  mesh(fan, new THREE.CylinderGeometry(0.015, 0.015, 0.95, 10), std('#d8d8d8', { metalness: 0.8, roughness: 0.3 }), [0, 0.5, 0]);
  const head = new THREE.Group(); head.position.set(0, 1.0, 0); fan.add(head);
  mesh(head, new THREE.CapsuleGeometry(0.05, 0.08, 6, 12), fanD, [0, 0, -0.06]).rotation.x = Math.PI / 2;
  const cage = new THREE.Group(); head.add(cage);
  for (const z of [0.0, 0.08]) mesh(cage, new THREE.TorusGeometry(0.2, 0.005, 6, 40), fanM, [0, 0, z]);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const sp = mesh(cage, new THREE.CylinderGeometry(0.0025, 0.0025, 0.4, 4), fanM, [0, 0, 0.08]); sp.rotation.z = a; }
  const blades = new THREE.Group(); blades.position.z = 0.04; head.add(blades);
  for (let i = 0; i < 3; i++) { const b = mesh(blades, new THREE.SphereGeometry(0.09, 12, 6), std('#bfe9dc', { roughness: 0.4, side: THREE.DoubleSide }), [Math.cos(i * 2.094) * 0.09, Math.sin(i * 2.094) * 0.09, 0]); b.scale.set(1, 0.45, 0.1); b.rotation.z = i * 2.094; }
  mesh(blades, new THREE.SphereGeometry(0.03, 12, 8), fanD, [0, 0, 0.01]);
  // the wall thermometer
  const thermo = new THREE.Group(); thermo.position.copy(THERMO); KG.add(thermo);
  mesh(thermo, new RoundedBoxGeometry(0.16, 0.56, 0.025, 3, 0.02), std('#ffffff', { map: scaleTex(), roughness: 0.6 }), [0, 0, 0]);
  mesh(thermo, new THREE.CylinderGeometry(0.014, 0.014, 0.44, 12), new THREE.MeshStandardMaterial({ color: '#f4fbff', transparent: true, opacity: 0.35, roughness: 0.05 }), [0.015, 0.03, 0.025], { cast: false }).userData.noOcclude = true;
  const bulb = mesh(thermo, new THREE.SphereGeometry(0.026, 16, 12), new THREE.MeshStandardMaterial({ color: '#ff2a3a', emissive: '#ff2a3a', emissiveIntensity: 0.3, roughness: 0.3 }), [0.015, -0.215, 0.025]);
  const col = mesh(thermo, new THREE.CylinderGeometry(0.008, 0.008, 1, 10), new THREE.MeshStandardMaterial({ color: '#ff2a3a', emissive: '#ff2a3a', emissiveIntensity: 0.35, roughness: 0.3 }), [0.015, 0, 0.025]);
  void bulb;
  // ---- the window air-conditioner (n12): a fridge with its hot side outside
  const AC = new THREE.Group(); AC.position.set(WX, WY0 + 0.01, ZB - 0.1); KG.add(AC);
  const acM = std('#f2f2ee', { roughness: 0.45 });
  mesh(AC, new RoundedBoxGeometry(0.66, 0.4, 0.78, 3, 0.02), acM, [0, 0.2, 0]).name = 'air-conditioner';
  { const louv = canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#e8ece8'; g.fillRect(0, 0, w, h); g.fillStyle = '#9aa4a8'; for (let y = 12; y < h; y += 14) g.fillRect(10, y, w - 20, 5); });
    mesh(AC, new THREE.PlaneGeometry(0.6, 0.34), std(0xffffff, { map: louv, roughness: 0.6 }), [0, 0.2, 0.392], { cast: false });
    const grill = canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#26262a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4a4a50'; g.lineWidth = 3; for (let x = 6; x < w; x += 9) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } });
    const back = mesh(AC, new THREE.PlaneGeometry(0.6, 0.34), new THREE.MeshStandardMaterial({ map: grill, roughness: 0.6, emissive: '#ff5a1a', emissiveIntensity: 0 }), [0, 0.2, -0.392], { cast: false }); back.rotation.y = Math.PI; AC.userData.back = back;
    for (const s of [-1, 1]) { const g2 = mesh(AC, new THREE.PlaneGeometry(0.7, 0.32), std(0xffffff, { map: grill, roughness: 0.6 }), [s * 0.332, 0.2, -0.2], { cast: false }); g2.rotation.y = s * Math.PI / 2; g2.scale.x = 0.5; }
    mesh(AC, new THREE.BoxGeometry(0.06, 0.02, 0.012), std('#3a3a3a'), [0.22, 0.36, 0.395]); mesh(AC, new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshStandardMaterial({ color: '#7fe0c4', emissive: '#7fe0c4', emissiveIntensity: 2 }), [0.27, 0.36, 0.396]); }
  for (const s of [-1, 1]) mesh(AC, new THREE.BoxGeometry(0.02, 0.02, 0.4), std('#8a8a8a', { metalness: 0.6 }), [s * 0.25, -0.12, -0.25]);
  for (const s of [-1, 1]) { const br = mesh(AC, new THREE.BoxGeometry(0.02, 0.2, 0.02), std('#8a8a8a', { metalness: 0.6 }), [s * 0.25, -0.05, -0.43]); br.rotation.x = 0.6; }
  const COLDP = []; for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sTex, color: '#cfefff', transparent: true, opacity: 0, depthWrite: false })); m.userData.noDepth = true; m.userData.noOcclude = true; KG.add(m); COLDP.push(m); }
  // ---- outside: the lawn, a hedge, trees, the neighbours
  const OUTS = new THREE.Group(); KG.add(OUTS);
  { const lawnT = canvasTex(512, 512, (g, w, h) => { const r = mulberry(12); g.fillStyle = '#5f8a34'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40000; i++) { g.fillStyle = `rgba(${70 + r() * 60},${110 + r() * 60},${30 + r() * 30},0.5)`; g.fillRect(r() * w, r() * h, 1, 3); } }, { repeat: [12, 12] });
    const lawn = mesh(OUTS, new THREE.PlaneGeometry(60, 40).rotateX(-Math.PI / 2), std(0xffffff, { map: lawnT, roughness: 0.95 }), [0, -0.02, ZB - 20.2], { cast: false }); lawn.userData.ground = true;
    mesh(OUTS, new THREE.BoxGeometry(8, 0.3, 0.12), std('#9a8a7a', { roughness: 0.95 }), [0.9, 0.13, ZB - 0.22]);
    const q = mulberry(5); for (const [x, z, s] of [[-5.5, -9, 1.0], [3.5, -12, 1.2], [8, -7, 0.9], [-10, -14, 1.1]]) { const tr = makeLeafyTree(q, s); tr.position.set(x, 0, z); OUTS.add(tr); }
    const hedge = mesh(OUTS, new RoundedBoxGeometry(14, 0.9, 0.7, 3, 0.25), std('#3f7a34', { roughness: 0.9 }), [0, 0.45, -7.5]); hedge.receiveShadow = true;
    for (const [x, z, c] of [[-9, -16, '#ffc98a'], [6, -17, '#c7b3f0']]) { const b = makeBungalow(q, { color: c }); b.position.set(x, 0, z); OUTS.add(b); } }

  // ================================================================ P: a print shop in 1902 (sepia)
  const PG = mk('P');
  const PFL = mesh(PG, new THREE.PlaneGeometry(12, 10).rotateX(-Math.PI / 2), std(0xffffff, { map: (() => { const t = woodTex('#7a5534', { planks: 10, seed: 8 }); t.repeat.set(3, 3); return t; })(), roughness: 0.8 }), [0, 0, 0], { cast: false });
  PFL.userData.ground = true;
  const brickM = std(0xffffff, { map: brickTex(31), roughness: 0.95 });
  mesh(PG, new THREE.BoxGeometry(12, 4.5, 0.2), brickM, [0, 2.25, -4.1]);
  mesh(PG, new THREE.BoxGeometry(0.2, 4.5, 10), brickM, [5.1, 2.25, 0]);
  { // the left wall with tall windows
    const L = new THREE.Group(); L.position.set(-5.1, 0, 0); PG.add(L);
    for (const z of [-3.6, -1.2, 1.2, 3.6]) mesh(L, new THREE.BoxGeometry(0.2, 4.5, 1.2), brickM, [0, 2.25, z]);
    for (const z of [-2.4, 0, 2.4]) { mesh(L, new THREE.BoxGeometry(0.2, 1.0, 1.2), brickM, [0, 0.5, z]); mesh(L, new THREE.BoxGeometry(0.2, 1.0, 1.2), brickM, [0, 4.0, z]); mesh(L, new THREE.PlaneGeometry(1.2, 2.5), new THREE.MeshBasicMaterial({ color: '#fff4dc' }), [-0.12, 2.25, z]).rotation.y = Math.PI / 2; for (const dy of [-0.6, 0, 0.6]) mesh(L, new THREE.BoxGeometry(0.06, 0.04, 1.2), std('#3a2a1e'), [0, 2.25 + dy, z]); }
  }
  mesh(PG, new THREE.BoxGeometry(12, 0.2, 10), std('#5a4636', { roughness: 0.9 }), [0, 4.6, 0], { cast: false });
  for (const x of [-3, 0, 3]) mesh(PG, new THREE.BoxGeometry(0.25, 0.3, 10), std('#4a3424', { roughness: 0.8 }), [x, 4.35, 0]);
  const iron = std('#2a2826', { roughness: 0.55, metalness: 0.6 }), brass = std('#b08a3a', { roughness: 0.35, metalness: 0.8 }), paperM = std('#f2ead8', { roughness: 0.9, side: THREE.DoubleSide });
  const PRESSES = [];
  const makePress = (x, z, ry) => {   // an old flatbed press: an iron frame, a big flywheel, rollers, a paper feed board
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; PG.add(g);
    for (const s of [-1, 1]) mesh(g, new THREE.BoxGeometry(0.12, 1.1, 1.5), iron, [s * 0.55, 0.55, 0]);
    mesh(g, new THREE.BoxGeometry(1.2, 0.12, 1.5), iron, [0, 0.95, 0]);
    mesh(g, new THREE.BoxGeometry(1.0, 0.04, 1.3), std('#6a645a', { roughness: 0.6, metalness: 0.4 }), [0, 1.03, 0]);
    const rollers = []; for (const zz of [-0.35, 0.1]) { const rl = mesh(g, new THREE.CylinderGeometry(0.12, 0.12, 1.05, 24), iron, [0, 1.2, zz]); rl.rotation.z = Math.PI / 2; rollers.push(rl); }
    const fly = mesh(g, new THREE.TorusGeometry(0.5, 0.05, 10, 40), iron, [0.72, 0.9, 0.3]); fly.rotation.y = Math.PI / 2;
    const spokes = new THREE.Group(); spokes.position.set(0.72, 0.9, 0.3); g.add(spokes); for (let i = 0; i < 6; i++) { const sp = mesh(spokes, new THREE.BoxGeometry(0.03, 0.96, 0.03), iron, [0, 0, 0]); sp.rotation.x = i * Math.PI / 6; }
    const board = mesh(g, new THREE.BoxGeometry(0.9, 0.03, 0.6), std('#8a6a48', { roughness: 0.8 }), [0, 1.35, -0.6]); board.rotation.x = -0.35;
    for (let i = 0; i < 6; i++) mesh(g, new THREE.BoxGeometry(0.62, 0.006, 0.44), paperM, [0, 1.38 + i * 0.006, -0.6 - i * 0.002]).rotation.x = -0.35;
    mesh(g, new THREE.BoxGeometry(0.05, 0.05, 0.05), brass, [0.55, 1.15, -0.7]);
    PRESSES.push({ rollers, spokes }); return g;
  };
  makePress(-1.3, -1.7, 0.1); makePress(1.7, -2.3, -0.15);
  // stacks of paper, a type case, crates
  { const r = mulberry(7); for (const [x, z] of [[-3.4, 0.6], [-3.0, -2.8], [3.6, 0.8]]) for (let i = 0; i < 12; i++) mesh(PG, new THREE.BoxGeometry(0.62 + r() * 0.02, 0.03, 0.44), paperM, [x + (r() - 0.5) * 0.02, 0.015 + i * 0.031, z + (r() - 0.5) * 0.02]);
    for (const [x, z] of [[-3.6, -1.0], [3.4, -1.6]]) { mesh(PG, new THREE.BoxGeometry(0.7, 0.7, 0.6), std('#6a4a30', { roughness: 0.9 }), [x, 0.35, z]); } }
  // the first modern air-conditioner: a big cabinet of cooling coils with a fan, pipes to the ceiling
  const MACH = new THREE.Group(); MACH.position.set(3.6, 0, -3.3); PG.add(MACH);
  mesh(MACH, new THREE.BoxGeometry(1.4, 2.4, 1.0), std('#4a4038', { roughness: 0.7, metalness: 0.3 }), [0, 1.2, 0]);
  for (let i = 0; i < 9; i++) { const c = mesh(MACH, new THREE.TorusGeometry(0.4, 0.03, 8, 30), std('#9a6a3a', { metalness: 0.8, roughness: 0.35 }), [0, 0.5 + i * 0.18, 0.52]); c.scale.y = 0.35; }
  for (const x of [-0.5, 0.5]) mesh(MACH, new THREE.CylinderGeometry(0.07, 0.07, 2.2, 14), std('#7a6a5a', { metalness: 0.6, roughness: 0.4 }), [x, 3.5, 0]);
  const mfan = new THREE.Group(); mfan.position.set(-0.71, 1.7, 0); mfan.rotation.y = -Math.PI / 2; MACH.add(mfan);
  mesh(mfan, new THREE.TorusGeometry(0.32, 0.03, 8, 30), iron, [0, 0, 0]);
  for (let i = 0; i < 4; i++) { const b = mesh(mfan, new THREE.BoxGeometry(0.26, 0.09, 0.01), std('#8a7a6a', { metalness: 0.5 }), [Math.cos(i * 1.571) * 0.14, Math.sin(i * 1.571) * 0.14, 0]); b.rotation.z = i * 1.571; }
  // hanging sheets on a line; the hero sheet ripples in the damp air, then snaps flat
  mesh(PG, new THREE.CylinderGeometry(0.006, 0.006, 2.6, 6), std('#3a2a1e'), [-2.45, 2.08, 1.2]).rotation.z = Math.PI / 2;
  const SHEETS = []; { const r = mulberry(13); for (let i = 0; i < 4; i++) { const x = -3.3 + i * 0.55 + (r() - 0.5) * 0.05; const g = new THREE.PlaneGeometry(0.5, 0.7, 14, 20); g.translate(0, -0.35, 0); const m = mesh(PG, g, std('#f4ecd9', { roughness: 0.9, side: THREE.DoubleSide, map: canvasTex(256, 360, (c, w, h) => { c.fillStyle = '#f4ecd9'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(40,30,20,0.75)'; c.fillRect(24, 26, w - 48, 30); for (let k = 0; k < 18; k++) c.fillRect(24, 76 + k * 14, (w - 48) * (0.6 + r() * 0.4), 6); }) }), [x, 2.06, 1.2], { cast: true }); m.userData.base = g.attributes.position.array.slice(); m.userData.ph = r() * 6; SHEETS.push(m); mesh(PG, new THREE.BoxGeometry(0.02, 0.06, 0.02), std('#c8a878'), [x, 2.07, 1.21]); } }
  const HERO = SHEETS[2];
  // the workers (seen from behind): two plain period outfits, our own characters
  const WORKERS = [];
  const workerAt = (preset, seed, pos, yaw) => { const w = makeHuman(preset, seed); PG.add(w.root); for (let i = 0; i < 6; i++) w.update(0, {}); w.root.updateMatrixWorld(true); w.base = pos.clone(); w.yaw = yaw; w.root.traverse((o) => { if (o.material && o.material.emissive) o.material.emissive.multiplyScalar(0.25); }); WORKERS.push(w); return w; };
  workerAt({ ...PRESETS.mA, outfit: { kind: 'tee', top: '#4a5a6a', pants: '#4a3c30', shoes: '#2a1e16' }, hair: { ...PRESETS.mA.hair, color: '#3a2a1a' } }, 11, v3(-1.25, 0, -0.32), Math.PI + 0.1);
  workerAt({ ...PRESETS.mC, outfit: { kind: 'tee', top: '#7a4a3a', pants: '#3a3228', shoes: '#2a1e16' }, beard: null }, 12, v3(1.75, 0, -0.95), Math.PI - 0.15);
  const PDUST = []; for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sTex, color: '#fff2d0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); m.userData.noDepth = true; m.userData.noOcclude = true; PG.add(m); PDUST.push(m); }

  // ================================================================ the host
  const host = makeHuman(PRESETS.host, 7); scene.add(host.root);
  host.root.traverse((o) => { if (o.material && o.material.sheen !== undefined && o.material.emissive) o.material.emissive.multiplyScalar(0.25); });
  const lowestY = (o) => { let m = 1e9; const v = v3(); o.traverse((c) => { if (!c.isMesh || c.material.depthWrite === false) return; const p = c.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(c.matrixWorld); m = Math.min(m, v.y); } }); return m; };
  for (let i = 0; i < 6; i++) host.update(0, { pos: v3(), yaw: 0 });
  host.root.updateMatrixWorld(true);
  const SOLE = -Math.min(lowestY(host.legs.L.kn), lowestY(host.legs.R.kn));
  for (const w of WORKERS) { w.update(0, { pos: v3(), yaw: 0 }); w.root.position.set(0, 0, 0); w.root.updateMatrixWorld(true); w.sole = -Math.min(lowestY(w.legs.L.kn), lowestY(w.legs.R.kn)); }
  // glasses: fog them on "it works!"
  const LENS = []; host.root.traverse((o) => { if (o.isMesh && o.material && o.material.transparent && o.parent && (o.parent.name === 'glasses' || (o.parent.parent && o.parent.parent.name === 'glasses'))) LENS.push([o, o.material.color.clone(), o.material.opacity, o.material.roughness]); });
  const SWEAT = []; for (let i = 0; i < 4; i++) { const d = mesh(scene, new THREE.SphereGeometry(0.006, 10, 8), new THREE.MeshStandardMaterial({ color: '#8fd4ff', roughness: 0.05, transparent: true, opacity: 0.85, emissive: '#6fc8ff', emissiveIntensity: 0.3 }), [0, -50, 0], { cast: false }); d.scale.set(1, 1.5, 1); d.userData.noOcclude = true; SWEAT.push(d); }
  let poseT = null;
  const pose = (t, o) => { const n = poseT === null || Math.abs(t - poseT) > 0.2 ? 8 : 1; poseT = t; for (let i = 0; i < n; i++) { host.update(t, o); host.root.updateMatrixWorld(true); } host.root.visible = true; };
  const headW = () => host.head.getWorldPosition(v3());
  const VO = EVENTS.vo;
  const talkAt = (t) => { for (const k in VO) { const L = LINES[k]; if (!L || !L.env) continue; const s = VO[k]; if (t >= s && t < s + L.duration) return clamp(L.env[Math.min(L.env.length - 1, Math.floor((t - s) * 60))] * 1.1, 0, 1); } return 0; };
  // expressions: one readable face per line, the one big reaction on "It's warming up."
  const EXL = [[0, 'smug'], [1.2, 'proud'], [3.0, 'smug'], [4.46, 'proud'], [7.6, 'excited'], [8.6, 'nervous'], [10.24, 'deadpan'], [12.8, 'deadpan'], [15.5, 'worried'], [18.0, 'deadpan'],
    [24.46, 'worried'], [26.2, 'ohno'], [27.1, 'nervous'], [31.93, 'shock'], [32.5, 'excited'], [33.6, 'sly'], [34.47, 'proud'], [35.6, 'proudChin'], [42.78, 'proudChin'], [43.9, 'sly']];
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
  const crossed = (pos, yaw, sh = 0) => ({ L: { target: loc(pos, yaw, 0.12 + sh, 1.22, 0.2), pole: loc(pos, yaw, -0.55, 1.0, 0.1), grip: 0.6 }, R: { target: loc(pos, yaw, -0.12 - sh, 1.26, 0.22), pole: loc(pos, yaw, 0.55, 1.0, 0.1), grip: 0.6 } });
  const cheeks = (pos, yaw, up) => { const hp = loc(pos, yaw, 0, 1.6, 0.05);
    return { L: { target: loc(pos, yaw, 0.26, 0.86, 0.06).lerp(loc(hp, yaw, 0.15, -0.05, 0.1).sub(hp).add(hp), up), pole: loc(pos, yaw, 0.7, 0.9, -0.2), spread: 1, grip: 0.08 },
      R: { target: loc(pos, yaw, -0.26, 0.86, 0.06).lerp(loc(hp, yaw, -0.15, -0.05, 0.1).sub(hp).add(hp), up), pole: loc(pos, yaw, -0.7, 0.9, -0.2), spread: 1, grip: 0.08 } }; };
  const AIR = () => false;

  // where you are, per moment (pos = feet, before SOLE)
  function hostState(t, ht, cam) {
    const talk = talkAt(t);
    if (ht < J.IN || t >= J.K2) {   // ---- frame 1 / the loop / "Still genius."
      const pos = HA.clone().add(v3(0, SOLE, 0));
      const end = t >= J.K2 && ht >= 0;
      let arms = fkAt([[0, 'spread'], [2.85, 'present'], [3.5, 'spread']], ht);
      let look = cam.position.clone(), turn = 0, nod = 0.02, tilt = 0;
      if (ht >= 2.85 && ht < 3.45) { arms = fkAt([[0, 'spread'], [2.85, 'presentL']], ht); look = FACE.clone(); turn = -0.4; }
      if (end) { arms = fkAt([[0, 'hips'], [43.9, 'presentL']], t); if (t >= 43.9) { look = FACE.clone(); turn = -0.55 * smooth(ramp(t, 43.9, 44.15)); } nod = t >= 43.03 && t < 43.7 ? -0.16 : 0.02; }
      pose(t, { pos, yaw: 0, expr: exprAt(ht < 0 ? LOOPEX : EXL, ht), look, talk, nod, turn, tilt, arms });
      return { pos, yaw: 0 };
    }
    if (t < J.FC) {   // ---- n1-n2: turned to the open fridge, soaking up the cold
      const pos = HA.clone().add(v3(0, SOLE, 0)), yaw = Math.PI;
      const shiv = t >= 8.6 ? Math.sin(t * 60) * 0.008 * smooth(ramp(t, 8.6, 8.8)) : 0;
      const k = smooth(ramp(t, 8.62, 8.9));
      let arms = fkAt([[0, 'hips']], t);
      if (k > 0) { const c = crossed(pos, yaw, shiv * 3); arms = k < 1 ? { L: { ...c.L, target: c.L.target }, R: { ...c.R } } : c; }
      const look = FACE.clone().add(v3(0, -0.6, 0.2));
      pose(t, { pos: pos.clone().add(v3(shiv, 0, 0)), yaw, expr: exprAt(EXL, t), look, talk, nod: t < 8.6 ? -0.05 : 0.08, tilt: t >= 7.8 && t < 8.6 ? 0.08 : 0, arms });
      return { pos, yaw };
    }
    if (t >= J.OUT && t < J.P) {   // ---- n12: at the window, behind the air-conditioner
      const pos = HD.clone().add(v3(0, SOLE, 0)), yaw = Math.PI;
      const arms = fkAt([[0, 'rest'], [35.6, 'hips']], t);
      pose(t, { pos, yaw, expr: exprAt(EXL, t), look: cam.position.clone(), talk, nod: t >= 35.64 && t < 36.3 ? -0.14 : 0.02, arms });
      return { pos, yaw };
    }
    // ---- n3-n11: beside the fridge, watching (and reacting)
    const pos = HC.clone().add(v3(0, SOLE, 0)), yaw = YC;
    let arms = fkAt([[0, 'rest'], [15.5, 'hips'], [18.0, 'rest'], [32.6, 'pointUp'], [33.5, 'rest']], t);
    let look = FACE.clone(), turn = 0, nod = 0.04, tilt = 0, lean = 0;
    if (t >= J.TH - 0.2 && t < 26.15) { look = THERMO.clone(); turn = 0.6; nod = -0.05; }
    if (t >= 26.15 && t < 27.2) { const up = smooth(ramp(t, 26.2, 26.4)) * (1 - smooth(ramp(t, 26.95, 27.2))); arms = cheeks(pos, yaw, up); look = cam.position.clone(); lean = -0.08 * up; }
    if (t >= 27.2 && t < 29.5) { arms = crossed(pos, yaw); look = FACE.clone().add(v3(0, -0.4, 0)); }
    if (t >= J.WT && t < J.OUT) { look = t < 33.6 ? cam.position.clone() : v3(WX, 1.45, ZB); turn = t < 33.6 ? 0 : 0.65 * smooth(ramp(t, 33.6, 33.95)); nod = t < 32.5 ? 0.12 : 0.02; tilt = t >= 32.6 && t < 33.5 ? -0.08 : 0; }
    if (t >= 12.0 && t < 12.6) nod = 0.18;
    pose(t, { pos, yaw, expr: exprAt(EXL, t), look, talk, nod, turn, tilt, lean, arms });
    return { pos, yaw };
  }

  // ================================================================ camera keys [t, pos, look, fov, roll(deg)]
  const s3 = (x, y, z) => v3(x, y, z);
  const Pp = (x, y, z) => O.P.clone().add(v3(x, y, z));
  const HEADA = s3(HA.x, 1.56, HA.z), HEADC = s3(HC.x, 1.52, HC.z), FC = feetDir(YC);
  const inFrontC = (d, dy = 0, sd = 0) => HEADC.clone().addScaledVector(FC, d).add(v3(0, dy, 0)).addScaledVector(v3(FC.z, 0, -FC.x), sd);
  const K0 = [0.0, s3(0.7, 1.25, 2.75), s3(0.2, 1.58, -0.75), 44, 0];
  const K1 = [1.6, s3(0.65, 1.27, 2.5), s3(0.2, 1.58, -0.75), 43, 0];
  const KEYS = [
    // ---- frame 1: arms spread at the open fridge; "Genius."
    K0, K1,
    [2.85, s3(0.55, 1.32, 2.1), s3(0.15, 1.56, -0.7), 41, 0],
    [3.08, s3(0.4, 1.6, 0.75), HEADA, 32, 0],
    [3.9, s3(0.38, 1.6, 0.68), HEADA, 31, 1],
    [4.44, s3(0.34, 1.6, 0.62), s3(0.05, 1.2, -1.0), 36, 0],
    // ---- inside the fridge, looking out (FRIDGE CAM); then out to your fogged glasses and shivering face
    [4.48, s3(0.08, 1.11, -1.42), s3(0.25, 1.52, -0.2), 56, 0],
    [5.4, s3(0.08, 1.11, -1.38), s3(0.26, 1.54, -0.2), 54, 0],
    [6.4, s3(0.08, 1.12, -1.3), s3(0.27, 1.55, -0.2), 52, -1],
    [7.24, s3(0.1, 1.0, -0.72), s3(0.2, 1.55, -0.2), 46, 0],
    [7.85, s3(0.24, 1.48, -0.8), HEADA, 40, 0],
    [8.7, s3(0.24, 1.5, -0.79), HEADA, 40, 0],
    [10.2, s3(0.24, 1.5, -0.78), HEADA, 40, 0],
    // ---- the fridge's face; x-ray; round the back to the hot coils
    [10.26, s3(0.12, 1.45, 0.55), FACE.clone().add(v3(0, -0.12, 0)), 38, 0],
    [11.0, s3(0.08, 1.48, 0.38), FACE.clone().add(v3(0, -0.1, 0)), 36, 0],
    [12.2, s3(0.06, 1.5, 0.3), FACE.clone().add(v3(0, -0.1, 0)), 35, 0],
    [12.9, s3(-0.55, 1.95, 0.75), s3(0.0, 0.85, -1.2), 44, 0],
    [14.3, s3(-0.85, 2.1, 0.4), s3(0.0, 0.85, -1.25), 44, 0],
    [15.5, s3(-1.9, 1.7, -0.7), s3(0.0, 0.9, -1.45), 42, 0],
    [16.5, s3(-1.0, 1.15, -2.65), s3(0.0, 0.95, -1.6), 42, 0],
    [17.95, s3(-0.55, 1.1, -2.75), s3(0.0, 0.98, -1.62), 40, 0],
    // ---- top-down: heat going in circles
    [18.02, s3(0.55, 4.6, 0.9), s3(0.0, 0.6, -0.85), 50, 0],
    [19.8, s3(0.25, 4.8, 0.6), s3(0.0, 0.6, -0.9), 49, 4],
    [21.68, s3(-0.2, 4.9, 0.4), s3(0.0, 0.6, -0.95), 48, 8],
    // ---- into the compressor
    [21.72, s3(-0.7, 1.0, -2.75), s3(COMP.x, COMP.y + 0.05, COMP.z), 46, 0],
    [22.6, s3(-0.4, 0.62, -2.75), s3(COMP.x, COMP.y + 0.1, COMP.z), 40, 0],
    [24.4, s3(-0.3, 0.55, -2.6), s3(COMP.x, COMP.y + 0.08, COMP.z), 37, 0],
    // ---- the thermometer; THE reaction; water vision
    [24.48, s3(1.05, 1.45, -0.6), THERMO, 36, 0],
    [25.6, s3(1.1, 1.47, -0.72), THERMO.clone().add(v3(0, 0.02, 0)), 34, 0],
    [26.12, s3(1.05, 1.5, -0.65), THERMO.clone().add(v3(0, 0.04, 0)), 35, 0],
    [26.22, inFrontC(0.62, 0.0, 0.02), HEADC, 32, 0],
    [27.0, inFrontC(0.72, 0.02, 0.04), HEADC, 34, 0],
    [27.9, s3(-0.55, 1.75, 1.55), s3(0.05, 1.0, -0.8), 48, 0],
    [29.45, s3(-0.35, 1.45, 0.75), s3(0.0, 0.95, -1.05), 44, 0],
    // ---- the frost (slow-mo), then the shivering fridge
    [29.51, s3(0.15, 1.02, -0.4), s3(0.0, 0.92, PLATE_Z), 46, 0],
    [30.8, s3(0.1, 1.02, -0.55), s3(0.0, 0.95, PLATE_Z), 42, 0],
    [31.3, s3(0.15, 1.3, 0.35), s3(0.0, 1.2, -0.9), 42, 0],
    [31.9, s3(0.2, 1.38, 0.75), s3(0.0, 1.2, -0.9), 42, 0],
    // ---- "Wait." your face, the idea, the window
    [31.95, inFrontC(0.72, -0.02), HEADC, 33, 0],
    [32.7, inFrontC(0.78, -0.03, 0.02), HEADC.clone().add(v3(0, 0.05, 0)), 35, 0],
    [33.6, inFrontC(0.82, -0.03, 0.04), HEADC, 35, 0],
    [34.0, inFrontC(0.9, 0.0, 0.1), s3(-0.5, 1.5, -1.2), 40, 0],
    [34.45, inFrontC(0.95, -0.02, 0.12), s3(WX, 1.42, ZB), 40, 0],
    // ---- outside: the air-conditioner in your window
    [34.5, s3(-0.55, 1.55, -4.3), s3(WX, 1.3, ZB - 0.2), 42, 0],
    [35.6, s3(-0.9, 1.45, -3.7), s3(WX, 1.3, ZB - 0.3), 40, 0],
    [36.5, s3(-0.8, 1.55, -3.85), s3(WX, 1.38, ZB - 0.2), 41, 0],
    [37.45, s3(-1.3, 2.9, -5.0), s3(WX, 1.5, ZB - 0.2), 46, 0],
    // ---- 1902: the print shop
    [37.49, Pp(0.2, 3.3, 4.6), Pp(0.0, 1.2, -1.6), 50, 0],
    [38.8, Pp(0.9, 2.1, 2.6), Pp(1.6, 1.2, -1.3), 44, 0],
    [39.9, Pp(-0.5, 1.7, 1.9), Pp(-1.2, 1.25, -0.8), 42, 0],
    [40.9, Pp(-1.2, 1.72, 2.6), Pp(-2.2, 1.68, 1.2), 40, 0],
    [41.4, Pp(-0.4, 1.8, 2.6), Pp(2.6, 1.5, -2.8), 44, 0],
    [41.95, Pp(-1.25, 1.75, 2.55), Pp(-2.2, 1.68, 1.2), 38, 0],
    [42.76, Pp(-1.2, 1.78, 2.7), Pp(-2.2, 1.7, 1.2), 40, 0],
    // ---- the kitchen: "Still genius. So tomorrow..."
    [42.8, s3(0.65, 1.5, 1.45), s3(0.28, 1.42, -0.4), 40, 0],
    [43.9, s3(0.6, 1.48, 1.3), s3(0.28, 1.42, -0.4), 38, 0],
    [44.28, s3(0.45, 1.5, 1.2), s3(0.0, 1.4, -0.7), 40, 0],
  ];
  // the loop: back to frame 1 in the next lap's time, landing exactly on frame 1
  const LK = [[J.LP + 0.01 - DUR, s3(1.6, 1.5, 2.4), s3(0.5, 1.45, -0.7), 46, 0], K0, K1];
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
  const HITS = [3.08, 3.61, 5.0, 7.87, 10.3, 12.16, 14.31, 17.57, 20.41, 22.55, 23.93, 25.58, 26.3, 28.95, 30.95, 31.97, 32.65, 35.64, 36.39, 37.97, 40.05, 42.19, 43.03];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const SHAKE = [[22.55, 0.5, 0.004], [23.15, 0.45, 0.006], [26.3, 0.3, 0.01], [42.19, 0.2, 0.008]];
  const shake = (t) => { const v = v3(); for (const [a, d, amp] of SHAKE) { const k = t > a && t < a + d * 4 ? Math.exp(-(t - a) / d) * amp : 0; v.add(v3(Math.sin(t * 91) * k, Math.sin(t * 77 + 1) * k * 0.8, Math.sin(t * 63 + 2) * k * 0.5)); } return v; };
  function camRaw(t) {
    if (t < J.LP) { const c = camKeys(segKeys(t), t); c.fov *= 1 - 0.07 * punch(t, HITS); c.pos.add(shake(t)); return c; }
    return camKeys(LK, t - DUR);
  }

  // ================================================================ per-frame updates
  let HUD = { cam: null, t: 0 };
  // the heat dots: how much of the loop is lit, how fast it runs
  const heatAt = (t) => (t >= 13.3 && t < J.TOP + 0.01 ? smooth(ramp(t, 13.3, 13.7)) * (1 - smooth(ramp(t, 17.0, 17.6))) : t >= J.TOP && t < J.CMP ? 1 : t >= J.CMP && t < J.TH ? 0.7 : 0);
  const hotAt = (t) => (t >= 15.0 && t < J.TH ? Math.max(smooth(ramp(t, 15.2, 16.25)), t >= J.CMP ? 1 : 0) : t >= J.TH && t < 27.0 ? 0.6 : 0);   // coils / compressor glow (a cartoon exaggeration of "warm")
  const frostAt = (t) => (t >= J.FZ && t < J.WT + 2.5 ? smooth(ramp(wt(t, DUR), wt(29.6, DUR), wt(31.4, DUR))) : 0);
  const waterAt = (t) => (t >= 27.7 && t < J.FZ + 0.4 ? smooth(ramp(t, 27.7, 28.0)) : 0);
  function lightsKitchen(t, cam) {
    sky.visible = true; scene.background = null; sky.position.copy(cam.position);
    scene.fog.density = 0; scene.environmentIntensity = 0.75;
    hemi.color.set('#e8f2ff'); hemi.groundColor.set('#a08a70'); hemi.intensity = 0.75;
    placeDir(key, v3(WX, 1.4, ZB).addScaledVector(SUN, 30), v3(0, 0.6, -0.6)); key.intensity = 2.8; key.color.set('#fff0d8');
    Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 60 }); key.shadow.camera.updateProjectionMatrix();
    placeDir(fill, v3(2, 3, 4), v3(0, 0.8, -1)); fill.intensity = 0.5;
    ceil.position.set(0.2, HT - 0.55, 0.2); ceil.intensity = 2.2;
    coldL.position.set(0, 1.18, -0.98); coldL.intensity = t >= J.FZ && t < J.WT ? 0.25 : 0.7;
  }
  function updKitchen(t, cam) {
    const loop = t >= J.LP, ht = loop ? t - DUR : t, w = wt(t, DUR);
    lightsKitchen(t, cam);
    // cutaways: the back wall goes when the camera is behind it (except outside, n12); the ceiling lifts for the top-down
    const outside = t >= J.OUT && t < J.P;
    BACK.visible = !(cam.position.z < ZB - 0.05 && !outside);
    OUTS.visible = outside || BACK.visible;
    ceilM.visible = cam.position.y < HT; lampG.visible = cam.position.y < HT;
    SIDEW[0].visible = cam.position.x > -2.2; SIDEW[1].visible = cam.position.x < 2.2;
    // the fridge door, the fan
    doorG.rotation.y = -DOOR_OPEN;
    blades.rotation.z = -w * 22; head.rotation.y = Math.sin(w * 0.6) * 0.25;
    // x-ray: the shell goes see-through; the compressor opens up
    const xr = t >= 13.3 && t < 15.9 ? smooth(ramp(t, 13.3, 13.6)) * (1 - smooth(ramp(t, 15.5, 15.9))) : 0;
    const cx = t >= 22.3 && t < J.TH ? smooth(ramp(t, 22.3, 22.6)) : 0;
    for (const m of SHELL) { m.material.transparent = xr > 0.01; m.material.opacity = 1 - 0.8 * xr; m.material.depthWrite = xr < 0.5; }
    compM.opacity = 1 - 0.75 * cx; compM.transparent = cx > 0.01; compM.depthWrite = cx < 0.5; rotor.visible = cx > 0.05;
    rotor.rotation.x = w * 40;
    const hot = hotAt(t), hum = t >= J.CMP && t < J.TH ? 1 : 0;
    coilM.emissiveIntensity = 0.9 * hot * (0.85 + 0.15 * Math.sin(w * 6));
    compM.emissiveIntensity = (t >= J.CMP && t < 27 ? 0.18 + 0.5 * pulse(t, 23.93, 0.6) : 0.1 * hot);
    rotor.children[0].material.emissiveIntensity = 1.2 * cx;
    comp.position.copy(COMP).add(hum ? v3(Math.sin(w * 95) * 0.002, Math.sin(w * 83) * 0.0015, 0) : v3());
    hotL.position.set(0, 0.9, FZ0 - 0.25); hotL.intensity = 1.0 * hot + 0.8 * (t >= J.CMP && t < J.TH ? 1 : 0);
    if (t >= J.CMP && t < J.TH) hotL.position.copy(COMP).add(v3(0, 0.15, -0.25));
    // the fridge's face
    const fm = { t: w, lid: 1, lookX: 0, lookY: 0, brow: 0, mouth: 'smile', cheek: '#ff9f8f', sweat: 0, sweatY: 0, shiver: false };
    if (t >= J.FC && t < 12.85) { Object.assign(fm, { mouth: 'guilty', lookX: t < 11.6 ? 0.9 : -0.2, lookY: 0.2, brow: -0.6, sweat: smooth(ramp(t, 11.09, 11.3)), sweatY: ramp(t, 11.1, 12.6) }); }
    else if (t >= 12.85 && t < 24.46) Object.assign(fm, { mouth: 'pant', brow: -0.4, lid: 0.75, cheek: '#ff5a3a', sweat: 0.8, sweatY: (w * 0.6) % 1 });
    else if (t >= 27.0 && t < J.WT + 2.5) { const s = smooth(ramp(t, 30.6, 31.0)); Object.assign(fm, s > 0.5 ? { mouth: 'chatter', brow: 0.7, lid: 1.15, cheek: '#7fc8ff', shiver: true } : { mouth: 'guilty', brow: 0.3, lid: 1.05 }); }
    else if (ht < J.IN || t >= J.K2) Object.assign(fm, { mouth: t >= 43.9 && !loop ? 'guilty' : 'smile', lookX: t >= 43.9 && !loop ? 0.6 : 0, brow: t >= 43.9 && !loop ? -0.5 : 0.2 });
    setFace(fm);
    const shake2 = t >= 12.05 && t < 12.7 ? Math.sin((t - 12.05) * 30) * 0.018 * (1 - ramp(t, 12.05, 12.7)) : 0;
    const shiv = fm.shiver ? Math.sin(w * 70) * 0.003 : 0;
    facePl.position.x = FACE.x + shake2 + shiv; facePl.rotation.y = shake2 * 3;
    FR.position.x = shiv;
    // frost + icicles
    const fr = frostAt(t), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < FROSTN; i++) { const [p, s, d, e] = FROSTP[i]; const k = clamp((fr - d * 0.7) / 0.3, 0, 1); m4.compose(p, q.setFromEuler(e), v3(s, s * 0.6, s).multiplyScalar(k)); frost.setMatrixAt(i, m4); }
    frost.instanceMatrix.needsUpdate = true; frost.visible = fr > 0.001;
    slab.visible = fr > 0.05; slab.scale.set(0.3 + 0.7 * fr, 0.4 + 0.6 * fr, 0.1 + 0.5 * fr); slab.position.z = PLATE_Z + 0.05 * fr;
    ICI.forEach((c, i) => { const L = (0.03 + 0.06 * ((i * 7) % 5) / 5) * smooth(ramp(fr, 0.4, 1)); c.visible = L > 0.002; c.scale.set(1, L, 1); c.position.y = 0.74 - L / 2; });
    // cold mist: rolls out of the open door along the floor (off in heat vision)
    const mistA = (ht < J.IN || t >= J.K2 || t < J.FC) && !(t >= 13 && t < J.TH) ? 1 : 0.4;
    MIST.forEach((m, i) => { const a = (m.userData.u + w * 0.12) % 1; const x = -0.15 + Math.sin(i * 2.3) * 0.2 + a * 0.2, z = FZF + 0.05 + a * 1.2, y = 0.12 + (1 - a) * 0.4 * ((i % 3) / 2); m.position.set(x, y, z); m.lookAt(cam.position); m.scale.setScalar(0.35 + a * 0.6); m.material.opacity = 0.09 * mistA * Math.sin(a * Math.PI) * (xr > 0.3 ? 0 : 1); m.visible = m.material.opacity > 0.003; });
    // heat dots along the loop
    const ha = heatAt(t); heat.material.opacity = ha; heat.visible = ha > 0.01;
    if (heat.visible) { const pa = heatG.attributes.position; const sp = t >= 21.19 && t < J.CMP ? 0.26 : 0.16; for (let i = 0; i < HEATN; i++) { const u = (i / HEATN + w * sp) % 1; const p = LOOP.getPointAt(u); pa.setXYZ(i, p.x + Math.sin(i * 7.1) * 0.03, p.y + Math.sin(i * 3.3 + w * 3) * 0.03, p.z + Math.cos(i * 5.7) * 0.03); } pa.needsUpdate = true; heat.material.size = t >= J.TOP && t < J.CMP ? 0.16 : 0.09; }
    // heat shimmer off the back
    SHIM.forEach((m, i) => { const a = ((w * 0.5 + i / SHIM.length) % 1); m.visible = hot > 0.05; m.position.set(Math.sin(i * 2.1) * 0.25, 0.4 + a * 1.8, FZ0 - 0.12); m.lookAt(cam.position); m.scale.setScalar(0.25 + a * 0.3); m.material.opacity = 0.07 * hot * Math.sin(a * Math.PI); });
    // the thermometer: climbs on "isn't cooling down"; frame 1 and the loop start low
    const lvl = ht < J.TH && !(t >= J.K2) ? 0.0 : t >= J.K2 ? 1 : smooth(ramp(t, 24.7, 26.4));
    const ch = 0.16 + 0.22 * lvl; col.scale.set(1, ch, 1); col.position.y = -0.2 + ch / 2;
    // glasses fog
    const fog = t >= 7.8 && t < J.FC ? smooth(ramp(t, 7.8, 8.05)) * (1 - smooth(ramp(t, 9.7, 10.2))) : 0;
    for (const [m, c0, o0, r0] of LENS) { m.material.color.copy(c0).lerp(new THREE.Color('#ffffff'), fog); m.material.opacity = lerp(o0, 0.92, fog); m.material.roughness = lerp(r0, 1, fog); }
    // water vision: droplets drift in the room air and stream into the open fridge
    const wa = waterAt(t); drops.material.opacity = wa; drops.visible = wa > 0.01;
    if (drops.visible) { const pa = dropG.attributes.position; for (let i = 0; i < DROPN; i++) { const [a, b, c, d] = DROPS0[i]; const p0 = v3(-1.9 + a * 3.8, 0.2 + b * 2.0, -1.0 + c * 2.6); const k = smooth(clamp((ramp(t, 28.2, 29.6) - d * 0.5) / 0.5, 0, 1)); const tgt = v3((a - 0.5) * 0.5, 0.3 + b * 0.8, -1.25); const p = p0.lerp(tgt, k); p.y += Math.sin(w * 1.3 + d * 9) * 0.03; pa.setXYZ(i, p.x, p.y, p.z); } pa.needsUpdate = true; }
    // the air-conditioner appears (n12); its back glows warm, cold air puffs inside
    const acOn = t >= J.OUT && t < J.P; AC.visible = acOn; const acPop = acOn ? pop(t, 34.95, 0.3) : 0; AC.scale.setScalar(Math.max(0.001, acPop));
    AC.userData.back.material.emissiveIntensity = acOn ? 0.9 * smooth(ramp(t, 35.3, 35.8)) : 0;
    COLDP.forEach((m, i) => { const a = ((w * 0.5 + i / COLDP.length) % 1); m.visible = acOn && t > 35.2; m.position.set(WX + Math.sin(i * 2.3) * 0.2, WY0 + 0.25 - a * 0.3, ZB + 0.35 + a * 0.6); m.lookAt(cam.position); m.scale.setScalar(0.2 + a * 0.4); m.material.opacity = 0.22 * Math.sin(a * Math.PI); });
    if (acOn) SHIM.forEach((m, i) => { const a = ((w * 0.6 + i / SHIM.length) % 1); m.visible = t > 35.3; m.position.set(WX + Math.sin(i * 2.1) * 0.25, WY0 + 0.2 + a * 1.2, ZB - 0.6 - a * 0.2); m.lookAt(cam.position); m.scale.setScalar(0.25 + a * 0.35); m.material.opacity = 0.2 * Math.sin(a * Math.PI); });
    // you
    const st = hostState(t, ht, cam);
    // sweat on the big reaction
    const sw = t >= 26.2 && t < 27.6 ? smooth(ramp(t, 26.25, 26.4)) : 0;
    SWEAT.forEach((d, i) => { if (sw < 0.01) { d.visible = false; return; } d.visible = true; const hp = headW(); const f = feetDir(YC), sd = v3(f.z, 0, -f.x); const fall = ((t - 26.25) * (0.35 + i * 0.1)) % 0.25; d.position.copy(hp).addScaledVector(f, 0.105 - fall * 0.05).add(v3(0, 0.085 - fall, 0)).addScaledVector(sd, (i - 1.5) * 0.045); });
    // focus: what the frame must hold
    const focus = []; let fd = 2.5;
    const hd2 = headW();
    const youF = () => { focus.push(['you', hd2, host.root]); fd = cam.position.distanceTo(hd2); };
    if (loop && ht < -0.15) fd = cam.position.distanceTo(HA);
    else if (ht < 4.3) youF();
    else if (t > 4.7 && t < 7.1) { fd = cam.position.distanceTo(hd2); }
    else if (t > 7.7 && t < 10.1) youF();
    else if (t > 10.45 && t < 12.6) { focus.push(['fridge face', FACE.clone(), FR]); fd = cam.position.distanceTo(FACE); }
    else if (t > 13.3 && t < 15.3) { const c = v3(0, 0.9, -1.2); focus.push(['fridge', c, FR]); fd = cam.position.distanceTo(c); }
    else if (t > 16.6 && t < 17.9) { const c = v3(0, 0.95, FZ0 - 0.05); focus.push(['back coils', c, FR]); fd = cam.position.distanceTo(c); }
    else if (t > 18.4 && t < 21.5) { const c = v3(0, 0.9, -1.2); focus.push(['fridge', c, FR]); fd = cam.position.distanceTo(c); }
    else if (t > 22.3 && t < 24.3) { focus.push(['compressor', COMP.clone(), FR]); fd = cam.position.distanceTo(COMP); }
    else if (t > 24.7 && t < 26.05) { focus.push(['thermometer', THERMO.clone(), thermo]); fd = cam.position.distanceTo(THERMO); }
    else if (t > 26.5 && t < 27.0) youF();
    else if (t > 28.0 && t < 29.4) { const c = v3(0, 0.9, -1.1); focus.push(['open fridge', c, FR]); fd = cam.position.distanceTo(c); }
    else if (t > 29.7 && t < 30.9) { const c = v3(0, 1.02, PLATE_Z); fd = cam.position.distanceTo(c); }
    else if (t > 31.45 && t < 31.85) { focus.push(['fridge face', FACE.clone(), FR]); fd = cam.position.distanceTo(FACE); }
    else if (t > 32.1 && t < 33.5) youF();
    else if (t > 35.0 && t < 37.0) { const c = v3(WX, WY0 + 0.2, ZB - 0.3); focus.push(['air-conditioner', c, AC]); fd = cam.position.distanceTo(c); }
    else if (t > 42.95 && t < 44.2) youF();
    else fd = cam.position.distanceTo(hd2);
    return { focus, fd, st };
  }
  function updPrint(t, cam) {
    const w = wt(t, DUR);
    sky.visible = false; scene.background = new THREE.Color('#2a2118');
    scene.fog.color.set('#6a5640'); scene.fog.density = 0.04; scene.environmentIntensity = 0.35;
    hemi.color.set('#ffe6c0'); hemi.groundColor.set('#3a2a1a'); hemi.intensity = 0.55;
    placeDir(key, Pp(-12, 7, 1), Pp(0, 0.8, -1)); key.intensity = 3.4; key.color.set('#ffe2b0');
    Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 40 }); key.shadow.camera.updateProjectionMatrix();
    placeDir(fill, Pp(4, 3, 6), Pp(0, 1, -1)); fill.intensity = 0.35;
    ceil.position.copy(Pp(0, 3.6, 0)); ceil.intensity = 1.2; coldL.intensity = 0; hotL.intensity = 0;
    // the presses run; the machine's fan starts on "paper", the air dries, the paper snaps flat
    for (const P of PRESSES) { P.rollers.forEach((r) => { r.rotation.x = w * 3; }); P.spokes.rotation.x = w * 2.2; }
    const dry = smooth(ramp(t, 42.12, 42.3)), fanOn = smooth(ramp(t, 41.9, 42.3));
    mfan.rotation.z = -(w * 2 + fanOn * (w - 41.9) * 30);
    for (const S of SHEETS) {
      const pa = S.geometry.attributes.position, b = S.userData.base, ph = S.userData.ph;
      const amp = (S === HERO ? 1.4 : 0.9) * smooth(ramp(t, 38.0, 40.6)) * (1 - dry);
      for (let i = 0; i < pa.count; i++) { const x = b[i * 3], y = b[i * 3 + 1]; const d = -y / 0.7; pa.setZ(i, amp * (0.05 * Math.sin(x * 14 + ph + w * 1.5) * d + 0.07 * d * d * Math.sin(ph + w * 0.8) + 0.04 * Math.sin(y * 20 + ph) * Math.abs(x) * 3)); }
      pa.needsUpdate = true; S.geometry.computeVertexNormals();
    }
    PDUST.forEach((m, i) => { const r = mulberry(i + 3); const x = -4.5 + r() * 3.5, y = 0.8 + r() * 3, z = -3 + r() * 6; m.position.copy(Pp(x + Math.sin(w * 0.3 + i) * 0.2, y + Math.sin(w * 0.5 + i * 2) * 0.1, z)); m.lookAt(cam.position); m.scale.setScalar(0.03 + r() * 0.03); m.material.opacity = 0.5; m.visible = true; });
    // damp air: droplets, gone when the machine dries it
    const wa = smooth(ramp(t, 39.96, 40.4)) * (1 - dry); drops.material.opacity = wa * 0.7; drops.visible = wa > 0.01;
    if (drops.visible) { const pa = dropG.attributes.position; for (let i = 0; i < DROPN; i++) { const [a, b, c, d] = DROPS0[i]; pa.setXYZ(i, O.P.x - 2.5 + a * 5, 0.5 + b * 2.6 + Math.sin(w + d * 9) * 0.05, -2 + c * 3.5); } pa.needsUpdate = true; }
    // the workers, from behind, working the presses
    WORKERS.forEach((W2, i) => { const sw = Math.sin(w * 3 + i * 2); const pos = W2.base.clone().add(v3(0, W2.sole, 0)); const R2 = [0.45 + 0.15 * sw, 0.2, 0.6, 0], L2 = [0.45 - 0.15 * sw, 0.2, 0.6, 0];
      for (let k = 0; k < 2; k++) { W2.update(w, { pos, yaw: W2.yaw, expr: exprAt([[0, 'neutral']], 0), arms: { L: { fk: L2, grip: 0.6 }, R: { fk: R2, grip: 0.6 } }, nod: 0.25 }); W2.root.updateMatrixWorld(true); } });
    const focus = []; let fd = 3;
    const hs = HERO.getWorldPosition(v3()).add(v3(0, -0.35, 0));
    if (t > 40.6 && t < 40.95) { focus.push(['paper', hs, HERO]); fd = cam.position.distanceTo(hs); }
    else if (t > 42.05 && t < 42.7) { focus.push(['paper', hs, HERO]); fd = cam.position.distanceTo(hs); }
    else if (t > 38.0 && t < 40.0) fd = cam.position.distanceTo(Pp(0, 1.3, -1.2));
    else fd = cam.position.distanceTo(hs);
    return { focus, fd };
  }

  function update(t, camera) {
    const set = setOf(t);
    for (const k in SETS) SETS[k].visible = k === set;
    host.root.visible = false; SWEAT.forEach((d) => { d.visible = false; }); drops.visible = false;
    camera.updateMatrixWorld(true);
    HUD.cam = camera; HUD.t = t;
    const r = set === 'K' ? updKitchen(t, camera) : updPrint(t, camera);
    const actors = [];
    if (host.root.visible) actors.push(['you', host.root, { air: AIR(t) }]);
    if (set === 'P') WORKERS.forEach((W2, i) => actors.push([`worker ${i + 1}`, W2.root, {}]));
    return { subjects: [], focus: r.focus, focusDist: r.fd, actors };
  }

  // ================================================================ the 2D overlay (tags, the heat loop arrows)
  const FONT = (px) => `900 ${px}px Inter`;
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const STY = { fact: ['#14213d', '#ffd23a'], bad: ['#ff3b4e', '#ffffff'], ok: ['#1fbf6a', '#ffffff'], cold: ['#2f7cf6', '#ffffff'], old: ['#5a4030', '#f6e6c8'] };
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
    [5.0, 6.3, 'INSIDE ≈ 4 °C', 'cold', { sub: 'A FRIDGE KEEPS FOOD AT ABOUT 4 °C' }],
    [6.44, 7.15, 'FREE AIR-CON?', 'fact', { px: 64 }],
    [7.87, 10.1, 'HALF RIGHT', 'ok', { check: true, sub: 'COLD AIR SPILLS OUT... FOR A WHILE' }],
    [12.16, 12.78, "IT DOESN'T MAKE COLD", 'bad', { px: 56 }],
    [14.31, 15.45, 'A FRIDGE = A HEAT PUMP', 'fact', { sub: 'IT MOVES HEAT FROM INSIDE TO OUTSIDE' }],
    [17.57, 17.95, 'THE BACK = A HEATER', 'bad'],
    [20.41, 21.65, 'HEAT GOING IN CIRCLES', 'bad', { sub: 'DOOR OPEN: KITCHEN → FRIDGE → KITCHEN' }],
    [23.93, 24.4, 'MOTOR WORK → HEAT', 'bad', { sub: 'ITS ELECTRICITY ENDS UP AS HEAT IN THE ROOM' }],
    [25.58, 26.15, 'WARMER, NOT COOLER', 'bad'],
    [28.95, 29.45, 'AIR IS FULL OF WATER VAPOUR', 'cold', { px: 54 }],
    [30.95, 31.88, 'FROST BUILD-UP', 'cold', { sub: 'THE VAPOUR FREEZES ON THE COLD PLATE' }],
    [35.64, 36.3, 'MY INVENTION!', 'fact', { px: 70 }],
    [36.39, 37.4, 'AIR-CON = A FRIDGE', 'ok', { check: true, sub: 'WITH ITS HOT SIDE OUTSIDE' }],
    [37.97, 39.4, 'PLOT TWIST', 'old', { px: 70 }],
    [41.96, 42.7, '1902: BUILT FOR PAPER', 'old', { sub: 'NOT PEOPLE · THE FIRST MODERN AIR-CONDITIONER' }],
  ];
  function arrow(g, a, b, col, s, wd = 15) { const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy); if (L < 10) return; const ux = dx / L, uy = dy / L; g.save(); g.globalAlpha = s; g.lineCap = 'round'; g.strokeStyle = '#ffffff'; g.lineWidth = wd + 11; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x - ux * 30, b.y - uy * 30); g.stroke(); g.strokeStyle = col; g.lineWidth = wd; g.stroke();
    g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(b.x + ux * 10, b.y + uy * 10); g.lineTo(b.x - ux * 42 - uy * 30, b.y - uy * 42 + ux * 30); g.lineTo(b.x - ux * 42 + uy * 30, b.y - uy * 42 - ux * 30); g.closePath(); g.stroke(); g.fill(); g.restore(); }
  function overlay(g, t, W, H) {
    const Y = H * 0.265;
    if (t < 3.0) {   // the cartoon label
      const a = 1 - smooth(ramp(t, 2.7, 3.0)); g.save(); g.globalAlpha = a; g.font = FONT(30); const s = 'CARTOON KITCHEN. REAL FRIDGE PHYSICS.'; const tw = g.measureText(s).width;
      rr(g, 36, 1500, tw + 44, 56, 28); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fill(); g.fillStyle = '#ffd23a'; g.textBaseline = 'middle'; g.fillText(s, 58, 1529); g.restore();
    }
    for (const [t0, t1, text, sty, o] of TAGS) {
      if (t < t0 || t > t1 + 0.2) continue;
      pillTag(g, W, W / 2, o && o.y ? H * o.y : Y, text, sty, pop(t, t0) * (1 - smooth(ramp(t, t1, t1 + 0.2))), o || {});
    }
    // "1902": a big date stamp
    if (t >= 40.05 && t < 41.9) {
      const s = pop(t, 40.05, 0.3) * (1 - smooth(ramp(t, 41.7, 41.9)));
      g.save(); g.translate(W / 2, Y); g.rotate(-0.06); g.scale(s, s); g.font = FONT(150); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 16; g.strokeStyle = '#2a1a10'; g.strokeText('1902', 0, 0); g.fillStyle = '#f6e6c8'; g.fillText('1902', 0, 0);
      g.font = FONT(34); g.lineWidth = 8; g.strokeText('A PRINT SHOP · BROOKLYN, NEW YORK', 0, 105); g.fillText('A PRINT SHOP · BROOKLYN, NEW YORK', 0, 105); g.restore();
    }
    // the heat loop (top-down): a ring of arrows round the fridge and the kitchen
    if (HUD.cam && t >= 18.5 && t < J.CMP) {
      const s = smooth(ramp(t, 18.5, 18.8)) * (1 - smooth(ramp(t, 21.45, 21.68)));
      const P = (p) => { const q = p.clone().project(HUD.cam); return { x: (q.x * 0.5 + 0.5) * W, y: (-q.y * 0.5 + 0.5) * H }; };
      const c = P(v3(0.2, 0.6, -0.9)), R2 = W * 0.33, rot = (t - 18.5) * (t >= 21.19 ? 2.6 : 1.3);
      for (let i = 0; i < 4; i++) { const draw = Math.min(1, ramp(t, 18.6 + i * 0.15, 18.9 + i * 0.15)); if (draw <= 0) continue; const a0 = rot + i * Math.PI / 2, a1 = a0 + 1.1 * draw;
        const pt = (a) => ({ x: c.x + Math.cos(a) * R2, y: c.y + Math.sin(a) * R2 * 1.15 });
        g.save(); g.globalAlpha = s; g.lineCap = 'round'; g.beginPath(); for (let k = 0; k <= 16; k++) { const p = pt(a0 + (a1 - a0) * k / 16 * 0.92); k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); } g.strokeStyle = '#ffffff'; g.lineWidth = 30; g.stroke(); g.strokeStyle = i % 2 ? '#ff8a1f' : '#ff3b4e'; g.lineWidth = 18; g.stroke(); g.restore();
        arrow(g, pt(a1 - 0.18), pt(a1), i % 2 ? '#ff8a1f' : '#ff3b4e', s, 18); }
      g.save(); g.globalAlpha = s * smooth(ramp(t, 19.0, 19.3)); g.font = FONT(42); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,0.8)';
      for (const [p, txt] of [[P(v3(0, 1.0, -1.05)), 'HEAT IN'], [P(v3(0.0, 1.2, FZ0 - 0.2)), 'HEAT OUT'], [P(v3(0.7, 0.9, 0.1)), 'BACK TO THE KITCHEN']]) { g.strokeText(txt, p.x, p.y); g.fillStyle = '#ffffff'; g.fillText(txt, p.x, p.y); }
      g.restore();
    }
    // the thermometer's reading: an arrow up
    if (t >= 24.8 && t < 26.15) {
      const a = smooth(ramp(t, 24.8, 25.0)) * (1 - smooth(ramp(t, 25.95, 26.15)));
      const bob = Math.sin(t * 10) * 10;
      g.save(); g.globalAlpha = a; g.translate(W * 0.78, H * 0.46 + bob); g.fillStyle = '#ff3b4e'; g.strokeStyle = '#ffffff'; g.lineWidth = 8;
      g.beginPath(); g.moveTo(0, -110); g.lineTo(60, -30); g.lineTo(22, -30); g.lineTo(22, 70); g.lineTo(-22, 70); g.lineTo(-22, -30); g.lineTo(-60, -30); g.closePath(); g.stroke(); g.fill(); g.restore();
    }
  }

  scene.updateMatrixWorld(true);
  return {
    scene, camRaw, update, overlay,
    exposure: (t) => { const s = setOf(t); const th = t >= 13.3 && t < 15.9 ? 1 : 0; return s === 'P' ? 1.05 : th ? 0.2 : t >= J.IN && t < 7.3 ? 0.8 : (t >= 15.9 && t < J.TOP) || (t >= J.CMP && t < J.TH) ? 0.8 : 1.0; },
    bloom: (t) => { const s = setOf(t); return s === 'P' ? [1.2, 0.45, 0.6] : (t >= 13.3 && t < J.TH) ? [1.1, 0.45, 0.5] : t >= 27.7 && t < J.FZ ? [0.8, 0.7, 0.5] : [1.4, 0.35, 0.5]; },
    post: (t) => {
      const s = setOf(t);
      const thermal = t >= 13.3 && t < 16.0 ? 0.92 * smooth(ramp(t, 13.3, 13.55)) * (1 - smooth(ramp(t, 15.6, 16.0))) : 0;
      const hot = hotAt(t);
      const warp = Math.max(t >= 15.9 && t < J.TOP ? 0.5 * hot : 0, t >= J.CMP && t < J.TH ? 0.35 : 0, t >= 35.3 && t < J.P ? 0.25 : 0);
      const water = waterAt(t);
      const sepia = s === 'P';
      const ap = sepia ? 0.0012 : (t >= J.TOP && t < J.CMP) ? 0.0002 : (t > 4.46 && t < 7.2) || (t > 29.49 && t < 31.0) ? 0.0008 : (t >= J.CMP && t < J.TH) ? 0.0025 : 0.0012;
      return { thermal, warp, glare: 0, sat: sepia ? 0.22 : 1.0 - 0.25 * water, aperture: ap, tint: sepia ? [1.12, 0.98, 0.78] : water > 0.01 ? [lerp(0.98, 0.78, water), lerp(1.0, 0.96, water), lerp(1.04, 1.25, water)] : null };
    },
    vignette: 0.22,
    title: { lines: ['WHAT IF YOU COOLED', 'YOUR HOUSE WITH', 'AN OPEN FRIDGE?'], hi: ['COOLED', 'OPEN', 'FRIDGE?'], hold: 2.2, out: 0.4 },
    cta: { lines: ['WHAT SHOULD I', 'TRY NEXT? 👇'], t0: 43.6, t1: DUR - 0.3 },
    hilite: new Set(['FRIDGE', 'FRIDGES', 'GENIUS', 'COLD', 'AIR-CON', 'FREEZING', 'PROBLEM', 'HEAT', 'HEATER', 'MOTOR', 'NONSTOP', 'WARMING', 'WATER', 'GLACIER', 'WAIT', 'OUTSIDE', 'INVENTED', 'AIR-CONDITIONER', 'PLOT', 'TWIST', 'PEOPLE', 'NINETEEN-OH-TWO', 'PAPER', 'FLAT', 'STILL']),
  };
}
