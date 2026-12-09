// "How Many Ants Would It Take to Carry You?" Episode 8, the first Big-Brain What If? story, in the realistic look (lib/real.js).
// The host (the creator's own 3D character, look unchanged) is the confident half-right "big brain", lying on a carpet of ants.
// Four places, joined only by whip smears and white flashes (no hard cuts):
//   S  your street at golden hour (pavement, the ant carpet, the scent trail, the anthill, a bathroom scale, the flooded street)
//   M  ant level, 25x (a leaf-lifting ant, a jeweller's scale, a weightlifting ant)
//   X  the anthill cut open, 20x (tunnels, a pantry)
//   PL the whole planet, glittering with ants
// The world has its own clock (slow-mo on "Lift-off!") while the voice and captions run in real time. Our own ants and props:
// no logos, flags or brand colours; the phone map is generic. Everything is a pure function of t.
//
// time map (events.json: your approved voice, 40.93 s, loops)
//   0.00 S  frame 1: you on the ant carpet, briefcase on your chest; "Genius." snap zoom ......... whip down 3.70
//   3.70 M  an ant hoists a leaf (UP TO 50x); a jeweller's scale: one ant, 3 mg .................. whip 7.40
//   7.40 S  you on a bathroom scale (70 kg); the sum card (about half a million) ................. whip 12.75
//  12.75 M  "two million": the weightlifter ant topples ......................................... whip up 15.40
//  15.40 S  slow-mo lift-off (+1 cm); top-down tug of war; you spin; the phone map; smell vision;
//           the fly-along down the scent trail to the nest; "Wait." ............................ whip down 28.00
//  28.00 X  inside the nest: ants carry food home ................................................ whip up 29.70
//  29.70 S  the ants march you, feet first, to the hole: "I'm the lunch." .......................... white 32.15
//  32.15 PL 20 quadrillion ants ................................................................. white 34.55
//  34.55 S  your share: the whole street, carpeted in ants (2.5 million per person) ................ whip 37.05
//  37.05 S  sitting outside the anthill, dusting your briefcase; "Still genius. So tomorrow..." lie back down; whip 40.45 = frame 1
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, lerp, smooth, smoother, ramp, mulberry, std, mesh, noOcclude, clamp, canvasTex } from './core.js';
import { makeHuman, exprAt, PRESETS } from './human.js';
import { makeLeafyTree, makeBungalow, skyDome } from './town.js';
import { fbm } from './real.js';
import { makeSwarm, makeHeroAnt, gait, makeCarpet, carpetMaskTex, makeAnthill, antMat } from './ants.js';

// ---------------------------------------------------------------- timeline
const J = { M1: 3.7, W1: 7.4, M2: 12.75, L1: 15.4, WT: 27.5, X1: 28.0, X2: 29.7, PL: 32.15, CR: 34.55, SI: 37.05, LP: 40.45 };
const SJ = [
  { t: J.M1, kind: 'whip', dir: Math.PI / 2 },   // your face -> ant level (a downward whip)
  { t: J.W1, kind: 'whip', dir: 0 },             // the jeweller's scale -> you on the bathroom scale
  { t: J.M2, kind: 'whip', dir: 0 },             // you -> the weightlifter ant
  { t: J.L1, kind: 'whip', dir: Math.PI / 2 },   // the toppled ant -> lift-off
  { t: J.WT, kind: 'whip', dir: 0 },             // the nest -> your face ("Wait.")
  { t: J.X1, kind: 'whip', dir: Math.PI / 2 },   // your face -> inside the nest
  { t: J.X2, kind: 'whip', dir: Math.PI / 2 },   // the pantry -> the march
  { t: J.PL, kind: 'white', pre: 0.2, post: 0.3 }, // up and up -> the planet
  { t: J.CR, kind: 'white', pre: 0.2, post: 0.3 }, // the planet -> your share of the ants
  { t: J.SI, kind: 'whip', dir: 0 },             // the flooded street -> the anthill
  { t: J.LP, kind: 'whip', dir: 0 },             // lying back down -> frame 1 (the loop)
];
export const JOINS = [];
// every visible change, for the pace gate (kit/antigravity/tools/pace_check.py): nothing may stand still for more than 1.5 s
export const BEATS = [
  [0.0, 'frame 1: you on the ant carpet, briefcase on your chest, title'], [0.58, 'the carpet seethes, push in'], [1.45, 'ants surge at the edge'], [2.25, 'you point to work'],
  [3.02, 'snap zoom: smug face'], [3.7, 'whip down to ant level'], [4.41, 'the ant hoists the leaf'], [4.72, 'tag: UP TO 50x ITS WEIGHT'], [5.3, 'proud ant walk'],
  [6.03, 'whip right to the jeweller\'s scale'], [6.73, 'display 0.003 g + tag 3 mg'], [7.4, 'whip to you on the bathroom scale'], [8.14, 'snap down: 70.0 kg + tag'],
  [9.0, 'tilt up to you'], [9.65, 'the sum card'], [10.2, 'the divide line'], [10.77, 'counter rolls to 466,667'], [11.3, 'BEST CASE stamp'], [11.72, '"Easy." snap in'],
  [12.21, 'finger up: okay'], [12.75, 'whip to the weightlifter ant'], [13.24, 'tag: AT 10x: 2.3 MILLION'], [13.95, 'the ant rears and lifts'], [14.4, 'wobble'],
  [14.81, 'topples: barbell drops'], [15.4, 'whip: lift-off, low and slow-mo'], [15.58, 'impact shake, arms up'], [15.9, 'tag: +1 cm'],
  [16.4, 'crane up to top-down'], [17.0, 'the ants split into groups'], [17.25, 'tag: TUG OF WAR + arrows'], [17.9, 'wobble left, right'], [18.6, 'the spin starts'],
  [19.3, 'spin counter 1'], [20.01, 'spinning: counter 2'], [20.6, 'phone up: the map'], [21.5, 'push in on the map'], [22.2, 'ants walk over the map'], [22.54, 'smell vision: the glowing trail'],
  [22.91, 'tag: ANTS FOLLOW SCENT TRAILS'], [23.6, 'drop to ant level'], [24.3, 'fly along the trail'], [25.0, 'over the pavement edge'], [25.61, 'reveal: the anthill'],
  [26.14, 'tag: THEIR NEST'], [26.8, 'push into the entrance'], [27.5, 'whip to your face: doubt'], [28.0, 'whip down into the nest'], [28.51, 'tag: ANTS CARRY FOOD HOME'],
  [29.1, 'the pantry'], [29.7, 'whip up: the ants march you'], [30.36, 'passenger, tracking'], [30.97, 'THE reaction'], [31.27, 'tag: YOU = FOOD?'], [31.7, 'crane up'],
  [32.15, 'white flash: the planet'], [33.01, 'tag: 20 QUADRILLION'], [33.62, 'glitter wave'], [34.26, 'push in'], [34.55, 'white flash: you in the street'],
  [34.75, 'ants swarm your shoes'], [35.05, 'crane up: the street is carpeted'], [35.59, 'tag: 2.5 MILLION PER PERSON'], [36.32, 'you point at yourself'], [36.6, 'higher'], [37.05, 'whip: outside the anthill'],
  [37.6, 'dusting the briefcase'], [38.31, 'proud chin + tag'], [39.0, 'comment prompt'], [39.26, 'smug'], [39.93, 'lie back down'], [40.45, 'whip to frame 1'],
];
const O = { S: v3(0, 0, 0), M: v3(3000, 0, 0), X: v3(-3000, 0, 0), PL: v3(0, 0, -6000) };
const setOf = (t) => (t < J.M1 ? 'S' : t < J.W1 ? 'M' : t < J.M2 ? 'S' : t < J.L1 ? 'M' : t < J.X1 ? 'S' : t < J.X2 ? 'X' : t < J.PL ? 'S' : t < J.CR ? 'PL' : 'S');
const D2R = Math.PI / 180;
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
const pulse = (t, at, d) => (t >= at ? Math.exp(-(t - at) / d) : 0);
// the world clock: slow-mo through "Lift-off!"
const RATES = [[-99, 1], [15.45, 0.3], [16.3, 1]];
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

// ---------------------------------------------------------------- street places
const A = v3(0, 0, 2.1);                         // your hips on the ant carpet (frame 1)
const N = v3(2.6, 0, -0.9);                      // the anthill, in the front garden
const YAW0 = Math.PI / 2;                        // frame 1: feet pointing down the street (to work)
const FN = v3(N.x - A.x, 0, N.z - A.z).normalize();
const YAWN = Math.atan2(FN.x, FN.z);             // feet to the anthill
const YSPIN = YAWN + Math.PI * 2;                // one full extra turn
const SLIDE = 2.55;
const E = A.clone().addScaledVector(FN, SLIDE);  // where the march stops (hips)
const WP = v3(-6, 0, 2.25);                      // the bathroom scale
const C = v3(-4, -0.12, 7.6);                    // standing in the road (your share)
const feetDir = (y) => v3(Math.sin(y), 0, Math.cos(y));
const sideDir = (y) => v3(Math.cos(y), 0, -Math.sin(y));
function spinYaw(t) {
  if (t < 16.3) return YAW0;
  if (t >= 20.45) return YSPIN;
  const u = ramp(t, 16.3, 18.55);
  const wob = 0.32 * Math.sin((t - 16.3) * 2 * Math.PI * 0.95) * Math.sin(u * Math.PI);
  const d1 = 1.0 * smooth(u);
  const d2 = (YSPIN - YAW0 - 1.0) * smoother(ramp(t, 18.55, 20.45));
  return YAW0 + wob + d1 + d2;
}
const slideK = (t) => smoother(ramp(t, 29.85, 31.95));
const hipsXZ = (t) => (t >= J.X2 && t < J.PL ? A.clone().addScaledVector(FN, SLIDE * slideK(t)) : A.clone());
// the scent trail: from the carpet's edge, across the pavement and the garden, up the mound into the nest
const MR = 0.36, MH = 0.13;
const moundY = (x, z) => { const d = Math.hypot(x - N.x, z - N.z) / MR; return d >= 1 ? 0 : MH * Math.pow(Math.cos(d * Math.PI / 2), 1.6) - (d < 0.12 ? 0.035 * (1 - d / 0.12) ** 2 : 0); };
const TRAIL = new THREE.CatmullRomCurve3([[0.62, 1.3], [0.98, 0.98], [1.25, 0.62], [1.5, 0.28], [1.9, -0.18], [2.28, -0.55], [2.46, -0.74], [2.56, -0.86], [2.6, -0.9]].map(([x, z]) => v3(x, 0, z)), false, 'centripetal');
const trailAt = (u) => { const p = TRAIL.getPointAt(clamp(u, 0, 1)); p.y = moundY(p.x, p.z) + 0.002; return p; };

// ---------------------------------------------------------------- textures
const softTex = (inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.35)') => canvasTex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, inner); gr.addColorStop(0.35, mid); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
function concreteTex(seed, { joints = true, S = 1024, grain = 1 } = {}) {
  const r = mulberry(seed);
  return canvasTex(S, S, (g, w, h) => {
    g.fillStyle = '#b9b2a6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '90,86,80' : '220,214,204'},${0.05 + r() * 0.06})`; g.beginPath(); g.ellipse(r() * w, r() * h, 40 + r() * 140, 30 + r() * 100, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 60000 * grain; i++) { const v = 110 + r() * 120; g.fillStyle = `rgba(${v},${v - 4},${v - 10},${0.25 + r() * 0.35})`; const s = 1 + r() * 2.2 * grain; g.fillRect(r() * w, r() * h, s, s); }
    for (let i = 0; i < 1800 * grain; i++) { const v = 60 + r() * 150; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.beginPath(); g.ellipse(r() * w, r() * h, 1.5 + r() * 4 * grain, 1 + r() * 3 * grain, r() * 3, 0, 7); g.fill(); }
    if (joints) { g.strokeStyle = 'rgba(70,64,58,0.75)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 2); g.lineTo(w, 2); g.moveTo(2, 0); g.lineTo(2, h); g.stroke(); }
    g.strokeStyle = 'rgba(60,54,48,0.35)'; g.lineWidth = 1.5; for (let i = 0; i < 4; i++) { g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
  });
}
function bumpNormal(seed, S = 512, k = 3.0, cell = 6) {
  const r = mulberry(seed), hgt = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) hgt[i] = r() * 0.4;
  for (let n = 0; n < S * 2.5; n++) { const cx = r() * S, cy = r() * S, rad = 1 + r() * cell; for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) { const d = (x * x + y * y) / (rad * rad); if (d < 1) { const ix = ((Math.floor(cx + x) % S) + S) % S, iy = ((Math.floor(cy + y) % S) + S) % S; hgt[iy * S + ix] += Math.sqrt(1 - d) * 0.8; } } }
  return canvasTex(S, S, (g) => {
    const img = g.createImageData(S, S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const hl = hgt[y * S + ((x + S - 1) % S)], hr = hgt[y * S + ((x + 1) % S)], hd = hgt[((y + S - 1) % S) * S + x], hu = hgt[((y + 1) % S) * S + x];
      const nx = (hl - hr) * k, ny = (hd - hu) * k, l = Math.hypot(nx, ny, 1), i = (y * S + x) * 4;
      img.data[i] = (nx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, { srgb: false });
}
const soilTex = (seed, base = '#5a3b22') => { const r = mulberry(seed); return canvasTex(512, 512, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 30000; i++) { const v = r(); g.fillStyle = v > 0.6 ? `rgba(150,110,70,${0.5 * r()})` : v > 0.3 ? `rgba(35,20,10,${0.6 * r()})` : `rgba(190,160,120,${0.3 * r()})`; const s = 1 + r() * 3; g.fillRect(r() * w, r() * h, s, s); } }); };
function lcdTex(text, { w = 512, h = 160, bg = '#9aa88e', fg = '#1a2016', px = 110 } = {}) {
  return canvasTex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,0.06)'; g.font = `700 ${px}px Inter`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText('8.888 g'.slice(-text.length), w - 30, h / 2 + 6); g.fillStyle = fg; g.fillText(text, w - 30, h / 2 + 6); });
}
function ledTex(text) { return canvasTex(512, 200, (g, w, h) => { g.fillStyle = '#0b0d10'; g.fillRect(0, 0, w, h); g.font = '700 120px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#bfe6ff'; g.shadowBlur = 18; g.fillStyle = '#e8f6ff'; g.fillText(text, w / 2, h / 2 + 8); }); }
function mapTex() {
  return canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#eef0ea'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#cfe6c4'; g.fillRect(150, 60, 90, 120); g.fillRect(10, 330, 110, 90);
    g.fillStyle = '#bcd9f2'; g.beginPath(); g.ellipse(60, 120, 50, 30, 0.4, 0, 7); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 16; for (const [a, b, c, d] of [[0, 250, 256, 230], [120, 0, 140, 512], [0, 420, 256, 470], [210, 0, 190, 512]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
    g.strokeStyle = '#2f7cf6'; g.lineWidth = 10; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(128, 450); g.lineTo(132, 245); g.lineTo(198, 238); g.lineTo(200, 95); g.stroke();
    g.fillStyle = '#2f7cf6'; g.beginPath(); g.arc(128, 450, 13, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke();
    g.fillStyle = '#ff3b4e'; g.beginPath(); g.arc(200, 80, 20, Math.PI, 0); g.lineTo(200, 118); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(200, 80, 7, 0, 7); g.fill();
    g.fillStyle = '#14213d'; g.font = '900 30px Inter'; g.textAlign = 'center'; g.fillText('WORK', 200, 40);
  });
}

// =====================================================================================================================
export function buildWorld(renderer, EVENTS, LINES) {
  const DUR = EVENTS.scene_end;
  JOINS.length = 0; JOINS.push(...SJ);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#e2c29c', 0.012);
  const SETS = {};
  const mk = (k) => { const g = new THREE.Group(); g.position.copy(O[k]); scene.add(g); SETS[k] = g; return g; };

  // ---------------------------------------------------------------- sky + lights (always present; only intensities change)
  const SUN = v3(-0.78, 0.26, -0.42).normalize();
  const sky = skyDome('#4f7fb8', '#e3a978', '#ffd49a', SUN); sky.material.fog = false; noOcclude(sky); scene.add(sky);
  sky.frustumCulled = false;
  { const pm = new THREE.PMREMGenerator(renderer); const es = new THREE.Scene(); es.add(new THREE.Mesh(sky.geometry, sky.material)); const gnd = new THREE.Mesh(new THREE.CircleGeometry(800, 32), new THREE.MeshBasicMaterial({ color: '#6d6458' })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -5; es.add(gnd); scene.environment = pm.fromScene(es, 0.02, 0.1, 3000).texture; pm.dispose(); }
  scene.environmentIntensity = 0.85;
  const hemi = new THREE.HemisphereLight('#a8c0e0', '#6a5038', 0.6); scene.add(hemi);
  const key = new THREE.DirectionalLight('#ffc48a', 3.2); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.015; key.shadow.radius = 2;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#9fb8e8', 0.55); scene.add(fill, fill.target);
  const pt = new THREE.PointLight('#ffb070', 0, 0, 1.8); scene.add(pt);
  const glowL = new THREE.PointLight('#5dffb0', 0, 0, 1.6); scene.add(glowL);
  const placeDir = (L, pos, tgt) => { L.position.copy(pos); L.target.position.copy(tgt); L.target.updateMatrixWorld(); };
  const sunAt = (tgt, ext = 4, kI = 3.2) => {
    placeDir(key, tgt.clone().addScaledVector(SUN, 40), tgt); key.intensity = kI;
    Object.assign(key.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 90 }); key.shadow.camera.updateProjectionMatrix();
    placeDir(fill, tgt.clone().add(v3(8, 6, 10)), tgt);
  };

  // ================================================================ S: your street
  const SG = mk('S');
  const paveTex = concreteTex(3); paveTex.wrapS = paveTex.wrapT = THREE.RepeatWrapping; paveTex.repeat.set(80 / 0.9, 3 / 0.9); paveTex.anisotropy = 8;
  const paveN = bumpNormal(7); paveN.wrapS = paveN.wrapT = THREE.RepeatWrapping; paveN.repeat.set(80 / 0.45, 3 / 0.45);
  const paveM = new THREE.MeshStandardMaterial({ map: paveTex, normalMap: paveN, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.92 });
  const pave = mesh(SG, new THREE.PlaneGeometry(80, 3).rotateX(-Math.PI / 2), paveM, [0, 0, 2.1], { cast: false }); pave.userData.ground = true; pave.name = 'pavement';
  const pave2 = mesh(SG, new THREE.PlaneGeometry(80, 3).rotateX(-Math.PI / 2), paveM, [0, 0, 13.4], { cast: false }); pave2.userData.ground = true;
  const kerbM = std('#a39d93', { roughness: 0.85 });
  for (const z of [3.69, 11.81]) mesh(SG, new THREE.BoxGeometry(80, 0.15, 0.18), kerbM, [0, -0.065, z]);
  const roadTex = canvasTex(1024, 1024, (g, w, h) => { const r = mulberry(8); g.fillStyle = '#3d3d40'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90000; i++) { const v = 40 + r() * 80; g.fillStyle = `rgba(${v},${v},${v + 4},0.5)`; g.fillRect(r() * w, r() * h, 2, 2); } for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(15,15,18,0.18)'; g.beginPath(); g.ellipse(r() * w, r() * h, 60 + r() * 160, 20 + r() * 60, 0, 0, 7); g.fill(); } });
  roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping; roadTex.repeat.set(16, 1.6);
  const road = mesh(SG, new THREE.PlaneGeometry(80, 7.94).rotateX(-Math.PI / 2), std(0xffffff, { map: roadTex, roughness: 0.9 }), [0, -0.12, 7.75], { cast: false }); road.userData.ground = true;
  mesh(SG, new THREE.PlaneGeometry(80, 0.12).rotateX(-Math.PI / 2), std('#e9e2cf', { roughness: 0.8 }), [0, -0.118, 7.75], { cast: false });   // a plain centre line
  // lawns + the worn patch by the anthill
  const lawnTex = canvasTex(512, 512, (g, w, h) => { const r = mulberry(12); g.fillStyle = '#4f6a2a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40000; i++) { g.fillStyle = `rgba(${60 + r() * 60},${90 + r() * 60},${30 + r() * 30},0.5)`; g.fillRect(r() * w, r() * h, 1, 3); } });
  lawnTex.wrapS = lawnTex.wrapT = THREE.RepeatWrapping; lawnTex.repeat.set(40, 8);
  const lawn = mesh(SG, new THREE.PlaneGeometry(80, 16).rotateX(-Math.PI / 2), std(0xffffff, { map: lawnTex, roughness: 0.95 }), [0, 0, -7.4], { cast: false }); lawn.userData.ground = true;
  const lawn2 = mesh(SG, new THREE.PlaneGeometry(80, 16).rotateX(-Math.PI / 2), std(0xffffff, { map: lawnTex, roughness: 0.95 }), [0, 0, 22.9], { cast: false }); lawn2.userData.ground = true;
  const PATCH = v3(1.95, 0, -0.3), PR = 1.05;
  const pst = soilTex(14, '#6a4a2e'); pst.wrapS = pst.wrapT = THREE.RepeatWrapping; pst.repeat.set(3, 3);
  const patch = mesh(SG, new THREE.CircleGeometry(PR, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: pst, alphaMap: carpetMaskTex(9), alphaTest: 0.5, roughness: 1 }), [PATCH.x, 0.0015, PATCH.z], { cast: false }); patch.userData.ground = true;
  // lawn grass: short mown blades, kept off the worn patch and the pavement
  {
    const blade = new THREE.PlaneGeometry(0.008, 0.07, 1, 3); blade.translate(0, 0.035, 0);
    const bp = blade.attributes.position; for (let i = 0; i < bp.count; i++) { const y = bp.getY(i) / 0.07; bp.setX(i, bp.getX(i) * (1 - y * 0.9)); bp.setZ(i, 0.012 * y * y); }
    blade.computeVertexNormals();
    const n = 90000, im = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, side: THREE.DoubleSide }), n);
    const r = mulberry(31), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(); let k = 0;
    for (let i = 0; i < n * 3 && k < n; i++) {
      const near = r() < 0.7; const x = near ? -2.5 + r() * 9 : -16 + r() * 32, z = near ? -4 + r() * 4.58 : -12 + r() * 12.58;
      if (Math.hypot(x - PATCH.x, z - PATCH.z) < PR * 0.92) continue;
      const pa = fbm(x * 0.8, z * 0.8, 3, 4);
      e.set((r() - 0.5) * 0.4, r() * 6.283, (r() - 0.5) * 0.4); q.setFromEuler(e);
      m4.compose(v3(x, 0, z), q, v3(1 + r() * 0.8, 0.7 + r() * 0.8 + pa * 0.4, 1)); im.setMatrixAt(k, m4);
      c.setHSL(0.2 + r() * 0.06, 0.42 + r() * 0.15, 0.17 + r() * 0.1 + pa * 0.05); im.setColorAt(k, c); k++;
    }
    im.count = k; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.receiveShadow = true; im.frustumCulled = false; im.userData.noOcclude = true; SG.add(im);
  }
  // houses: our own muted mint, coral, cream and sage bungalows, trees, low hedges
  const HC = ['#a6d2bf', '#e49a86', '#efe1c2', '#b8cfa2', '#e8b48a', '#a9c6d8'];
  [-27, -16, -5, 6, 17, 28].forEach((x, i) => { const h = makeBungalow(mulberry(40 + i), { w: 8, d: 7, h: 3, color: HC[i % 6], roof: ['#5e4a42', '#4c4a52', '#6a5246'][i % 3], door: ['#3b6a8a', '#8a3b3b', '#3b7a5a'][i % 3], lit: 0.25 }); h.position.set(x, 0, -14); SG.add(h); });
  [-22, -11, 0, 11, 22].forEach((x, i) => { const h = makeBungalow(mulberry(60 + i), { w: 8, d: 7, h: 3, color: HC[(i + 3) % 6], lit: 0.25 }); h.position.set(x, 0, 30); h.rotation.y = Math.PI; SG.add(h); });
  [[-10.5, -8.5], [12, -9], [-1.5, -10.5], [24, -8], [-20, -9], [6, 20], [-14, 21]].forEach(([x, z], i) => { const tr = makeLeafyTree(mulberry(80 + i), 1.15, ['#3f6a2a', '#4a7430', '#56783a'][i % 3]); tr.position.set(x, 0, z); SG.add(tr); });
  // the bathroom scale (generic: glass top, a small blue-white display)
  const bscale = new THREE.Group(); bscale.position.copy(WP); SG.add(bscale);
  mesh(bscale, new RoundedBoxGeometry(0.33, 0.018, 0.33, 3, 0.006), std('#d9dde2', { roughness: 0.4, metalness: 0.2 }), [0, 0.009, 0]);
  const glassTop = mesh(bscale, new RoundedBoxGeometry(0.34, 0.012, 0.34, 3, 0.005), new THREE.MeshPhysicalMaterial({ color: '#1b2026', roughness: 0.08, metalness: 0.1, clearcoat: 1 }), [0, 0.024, 0]);
  glassTop.name = 'scale';
  const SCALE_TOP = 0.03;
  const LED = { blank: ledTex('0.0'), w70: ledTex('70.0 kg') };
  const bdisp = mesh(bscale, new THREE.PlaneGeometry(0.09, 0.035).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: LED.blank, toneMapped: false, color: new THREE.Color(1.4, 1.4, 1.4) }), [0, 0.0306, 0.13], { cast: false });
  noOcclude(bdisp);
  // the anthill
  const hill = makeAnthill(MR, MH); hill.position.copy(N); SG.add(hill);
  // the carpet (follows your hips), its 3D edge ants, the trail, the nest ants
  const cmask = carpetMaskTex(5);
  const carpet = makeCarpet(2.5, 2.5, { mask: cmask, seed: 3 }); SG.add(carpet);
  const EDGE = makeSwarm(2600, { seed: 2, scale: 0.011 }); SG.add(EDGE);
  const TRL = makeSwarm(900, { seed: 4, scale: 0.012, light: 0.07 }); SG.add(TRL);
  const NEST = makeSwarm(350, { seed: 6, scale: 0.012, light: 0.07 }); SG.add(NEST);
  // the street flood (your share): two huge ant sheets on the pavements, the road and the lawns + a 3D ring at your feet
  const flood = new THREE.Group(); SG.add(flood);
  { const fm = canvasTex(64, 64, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); }, { srgb: false });
    for (const [w, d, x, y, z] of [[80, 3, 0, 0, 2.1], [80, 7.9, 0, -0.12, 7.75], [80, 3, 0, 0, 13.4], [80, 6, 0, 0, -2.4]]) { const c2 = makeCarpet(w, d, { mask: fm, seed: 21, layers: 3, tint: '#ffb08a', mass: true, glow: '#4a1d0d' }); c2.position.set(x, y, z); flood.add(c2); } }
  const CRW = makeSwarm(2600, { seed: 8, scale: 0.014, light: 0.2 }); SG.add(CRW);
  // the scent trail in smell vision: a glowing ribbon with pulses running to the nest
  const trailU = { uT: { value: 0 }, uA: { value: 0 } };
  const ribbon = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 60 }, (_, i) => trailAt(i / 59).add(v3(0, 0.006, 0)))), 240, 0.011, 8, false), new THREE.ShaderMaterial({
    uniforms: trailU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform float uT, uA; varying vec2 vUv; void main(){ float p = 0.55 + 0.45 * pow(0.5 + 0.5 * sin(vUv.x * 90.0 - uT * 9.0), 3.0); gl_FragColor = vec4(vec3(0.25, 1.1, 0.6) * p * uA, 1.0); }',
  }));
  ribbon.scale.y = 1; noOcclude(ribbon); ribbon.userData.noDepth = true; SG.add(ribbon);
  const puffTex = softTex('rgba(255,255,255,1)', 'rgba(255,255,255,0.25)');
  const puffs = Array.from({ length: 40 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: new THREE.Color(0.3, 1.4, 0.8), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); noOcclude(s); s.userData.noDepth = true; s.userData.u = i / 40; SG.add(s); return s; });
  // the briefcase (a solid of its own: it rests on your chest, it never sinks into you)
  const bcase = new THREE.Group(); SG.add(bcase);
  { const lea = new THREE.MeshPhysicalMaterial({ color: '#4a2c1a', roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4 }), brass = std('#caa45a', { metalness: 0.9, roughness: 0.3 });
    mesh(bcase, new RoundedBoxGeometry(0.44, 0.32, 0.095, 4, 0.02), lea, [0, 0, 0]).name = 'briefcase';
    const hd = mesh(bcase, new THREE.TorusGeometry(0.045, 0.011, 8, 20, Math.PI), lea, [0, 0.16, 0]); void hd;
    for (const x of [-0.13, 0.13]) mesh(bcase, new THREE.BoxGeometry(0.035, 0.022, 0.012), brass, [x, 0.13, 0.05]);
    mesh(bcase, new THREE.BoxGeometry(0.44, 0.004, 0.097), std('#2e1a10', { roughness: 0.6 }), [0, 0.06, 0]); }
  // the phone (generic map)
  const phone = new THREE.Group(); SG.add(phone);
  mesh(phone, new RoundedBoxGeometry(0.075, 0.155, 0.009, 3, 0.008), std('#1a1a20', { roughness: 0.25, metalness: 0.5 }), [0, 0, 0]).name = 'phone';
  const pscr = mesh(phone, new THREE.PlaneGeometry(0.068, 0.145), new THREE.MeshBasicMaterial({ map: mapTex(), toneMapped: false, color: new THREE.Color(1.1, 1.1, 1.1) }), [0, 0, 0.0047], { cast: false }); noOcclude(pscr);

  // ================================================================ M: ant level, 25x (1 cm becomes 25 cm)
  const MG = mk('M');
  const mTex = concreteTex(11, { joints: false, grain: 2.2 }); mTex.wrapS = mTex.wrapT = THREE.RepeatWrapping; mTex.repeat.set(30, 30); mTex.anisotropy = 8;
  const mN = bumpNormal(13, 512, 4, 9); mN.wrapS = mN.wrapT = THREE.RepeatWrapping; mN.repeat.set(60, 60);
  const mGround = mesh(MG, new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: mTex, normalMap: mN, normalScale: new THREE.Vector2(1.4, 1.4), roughness: 0.9 }), [0, 0, 0], { cast: false }); mGround.userData.ground = true;
  { // sand grains as pebbles, and a wall of giant lawn blades behind
    const r = mulberry(17), n = 900, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), n);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const x = (r() - 0.5) * 9, z = -4 + r() * 6.5; if (Math.hypot(x, z) < 0.35 || Math.hypot(x - 1.8, z) < 0.75 || Math.hypot(x + 1.8, z - 0.2) < 0.45) { m4.compose(v3(0, -9, 0), q, v3(0.001, 0.001, 0.001)); im.setMatrixAt(i, m4); continue; } const s = 0.006 + r() ** 3 * 0.05; m4.compose(v3(x, s * 0.25, z), q.setFromEuler(new THREE.Euler(r() * 3, r() * 3, r() * 3)), v3(s, s * (0.5 + r() * 0.4), s * (0.7 + r() * 0.5))); im.setMatrixAt(i, m4); const v = 0.45 + r() * 0.4; im.setColorAt(i, c.setRGB(v, v * 0.95, v * 0.88)); }
    im.castShadow = true; im.receiveShadow = true; im.userData.noOcclude = true; MG.add(im);
    const bl = new THREE.PlaneGeometry(0.12, 2.2, 1, 5); bl.translate(0, 1.1, 0); const p = bl.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 2.2; p.setX(i, p.getX(i) * (1 - y * 0.85)); p.setZ(i, 0.35 * y * y); } bl.computeVertexNormals();
    const g2 = new THREE.InstancedMesh(bl, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide }), 700);
    for (let i = 0; i < 700; i++) { const x = (r() - 0.5) * 30, z = -5.5 - r() * 3; m4.compose(v3(x, 0, z), q.setFromEuler(new THREE.Euler(0, r() * 6.28, (r() - 0.5) * 0.3)), v3(1, 0.6 + r() * 0.9, 1)); g2.setMatrixAt(i, m4); g2.setColorAt(i, c.setHSL(0.22 + r() * 0.05, 0.5, 0.2 + r() * 0.12)); }
    g2.receiveShadow = true; g2.userData.noOcclude = true; MG.add(g2);
  }
  // H1: the leaf lifter
  const HY1 = 1.35; const H1 = makeHeroAnt(0.24); H1.root.position.set(0, 0, 0); H1.root.rotation.y = HY1; MG.add(H1.root);
  const leafTex = canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#6fae3a'); gr.addColorStop(1, '#3f7a22'); g.fillStyle = gr; g.beginPath(); g.moveTo(30, 40); g.lineTo(200, 18); g.lineTo(238, 120); g.lineTo(210, 236); g.lineTo(60, 222); g.lineTo(18, 140); g.closePath(); g.fill(); g.strokeStyle = 'rgba(220,255,180,0.5)'; g.lineWidth = 4; g.beginPath(); g.moveTo(40, 200); g.lineTo(200, 40); g.stroke(); g.lineWidth = 2; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(70 + k * 22, 170 - k * 22); g.lineTo(40 + k * 30, 100 - k * 14); g.stroke(); } });
  const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.55 })); leaf.castShadow = true; MG.add(leaf);
  // the jeweller's scale with an ant on the pan (generic, no brand)
  const JS = v3(1.8, 0, 0);
  const jsc = new THREE.Group(); jsc.position.copy(JS); MG.add(jsc);
  mesh(jsc, new RoundedBoxGeometry(1.3, 0.12, 1.1, 4, 0.04), std('#2b2e33', { roughness: 0.45, metalness: 0.2 }), [0, 0.06, 0]);
  mesh(jsc, new THREE.CylinderGeometry(0.42, 0.42, 0.025, 64), std('#c9ccd0', { metalness: 1, roughness: 0.22 }), [0, 0.1325, -0.08]);
  const PAN_Y = 0.145;
  const LCD = { z: lcdTex('0.000 g'), a: lcdTex('0.003 g') };
  const lcd = mesh(jsc, new THREE.PlaneGeometry(0.3, 0.093), new THREE.MeshStandardMaterial({ map: LCD.z, roughness: 0.3, emissive: '#ffffff', emissiveMap: LCD.z, emissiveIntensity: 0.35 }), [0, 0.121, 0.44], { cast: false }); lcd.rotation.x = -Math.PI / 2;
  noOcclude(lcd);
  for (const x of [-0.3, 0.3]) mesh(jsc, new THREE.CylinderGeometry(0.035, 0.035, 0.012, 20), std('#55595f', { roughness: 0.5 }), [x, 0.124, 0.44]);
  const H2 = makeHeroAnt(0.24); H2.root.position.set(JS.x, PAN_Y, -0.08); H2.root.rotation.y = 0.35; MG.add(H2.root);
  // the weightlifter
  const WL = v3(-1.8, 0, 0.2);
  const H3 = makeHeroAnt(0.24); MG.add(H3.root);
  const bar = new THREE.Group(); MG.add(bar);
  { const iron = std('#2c2d31', { metalness: 0.7, roughness: 0.4 }); mesh(bar, new THREE.CylinderGeometry(0.008, 0.008, 0.5, 12).rotateZ(Math.PI / 2), std('#9a9da3', { metalness: 1, roughness: 0.25 }), [0, 0, 0]); for (const x of [-0.2, 0.2]) mesh(bar, new THREE.CylinderGeometry(0.06, 0.06, 0.026, 28).rotateZ(Math.PI / 2), iron, [x, 0, 0]); }
  // a few ordinary ants crossing the background with crumbs
  const MW = makeSwarm(24, { seed: 12, scale: 0.24, shadow: true }); MG.add(MW);

  // ================================================================ X: the nest cut open, 20x
  const XG = mk('X');
  const surf = (x) => 0.35 * Math.max(0, 1 - (x / 5) ** 2) ** 1.4 + 0.02 * Math.sin(x * 7);
  const TUN = [
    [[0, 0.33], [0.15, -0.55], [-0.2, -1.2], [-0.6, -1.55]],
    [[0.15, -0.55], [0.9, -1.0], [1.35, -1.5]],
    [[-0.6, -1.55], [-0.3, -2.3], [0.35, -2.85]],
  ].map((pts) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => v3(x, y, 0))));
  const CH = [[-1.3, -1.72, 0.8, 0.34, 'pantry'], [1.65, -1.75, 0.6, 0.3, 'q'], [0.95, -3.0, 0.9, 0.32, 'r']];
  const TR = 0.16;
  const tunS = TUN.map((c) => c.getSpacedPoints(80));
  const depthAt = (x, y) => {
    let d = 0;
    for (const pts of tunS) for (let i = 0; i < pts.length; i++) { const q = Math.hypot(x - pts[i].x, y - pts[i].y); if (q < TR) d = Math.max(d, 0.32 * Math.sqrt(1 - (q / TR) ** 2)); }
    for (const [cx, cy, rx, ry] of CH) { const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (q < 1) d = Math.max(d, 0.42 * Math.sqrt(1 - q) ** 0.6); }
    return d;
  };
  {
    const nx = 260, ny = 220, x0 = -4, x1 = 4, yb = -4.2;
    const g = new THREE.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5, x = lerp(x0, x1, u), y = lerp(yb, surf(x), v);
      const d = y > surf(x) - 0.02 ? 0 : depthAt(x, y);
      p.setXYZ(i, x, y, -d + (fbm(x * 3, y * 3, 3, 2) - 0.5) * 0.04);
      const k = 1 - 0.82 * clamp(d / 0.3, 0, 1) ** 0.7; col.set([k, k * 0.92, k * 0.86], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const st = soilTex(21, '#7a5634'); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(5, 3);
    const face = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: st, vertexColors: true, roughness: 1 })); face.receiveShadow = true; face.castShadow = true; face.name = 'soil'; XG.add(face);
    // the mound top, running back from the cut
    const tg = new THREE.PlaneGeometry(10, 8, 120, 40).rotateX(-Math.PI / 2); const tp = tg.attributes.position;
    for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), z = tp.getZ(i) - 4; tp.setZ(i, z); tp.setY(i, surf(x) * Math.max(0, 1 + z / 6) - 0.01 + (fbm(x * 2, z * 2, 3, 5) - 0.5) * 0.05); }
    tg.computeVertexNormals(); const top = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: st, roughness: 1 })); top.receiveShadow = true; XG.add(top);
    // giant grass on the mound, seeds and crumbs in the pantry
    const r = mulberry(5), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    const bl = new THREE.PlaneGeometry(0.1, 1.8, 1, 5); bl.translate(0, 0.9, 0); const bp = bl.attributes.position; for (let i = 0; i < bp.count; i++) { const y = bp.getY(i) / 1.8; bp.setX(i, bp.getX(i) * (1 - y * 0.85)); bp.setZ(i, 0.3 * y * y); } bl.computeVertexNormals();
    const gr = new THREE.InstancedMesh(bl, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide }), 500);
    for (let i = 0; i < 500; i++) { const x = (r() - 0.5) * 10, z = -0.3 - r() * 6; if (Math.abs(x) < 0.5 && z > -1.2) { m4.compose(v3(0, -9, 0), q, v3(0.001, 0.001, 0.001)); gr.setMatrixAt(i, m4); continue; } m4.compose(v3(x, surf(x) * Math.max(0, 1 + z / 6) - 0.02, z), q.setFromEuler(new THREE.Euler(0, r() * 6.28, (r() - 0.5) * 0.3)), v3(1, 0.5 + r() * 0.9, 1)); gr.setMatrixAt(i, m4); gr.setColorAt(i, c.setHSL(0.22 + r() * 0.05, 0.5, 0.2 + r() * 0.12)); }
    gr.userData.noOcclude = true; XG.add(gr);
    const seeds = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }), 110);
    const [px, py, prx, pry] = CH[0];
    for (let i = 0; i < 110; i++) { const a = r(), x = px + (r() - 0.5) * prx * 1.5, yy = py - pry * 0.55 + r() * 0.18 * (1 - Math.abs(x - px) / prx); const s = 0.03 + r() * 0.03; m4.compose(v3(x, yy, -depthAt(x, yy) + s + 0.02), q.setFromEuler(new THREE.Euler(r() * 3, r() * 3, r() * 3)), v3(s * 1.5, s, s)); seeds.setMatrixAt(i, m4); seeds.setColorAt(i, a > 0.5 ? c.set('#d9b26a') : a > 0.2 ? c.set('#b5793e') : c.set('#efe2c4')); }
    seeds.castShadow = true; seeds.userData.noOcclude = true; XG.add(seeds);
  }
  const XA = makeSwarm(70, { seed: 33, scale: 0.19, shadow: true }); XG.add(XA);
  const crumbs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: '#e2c28a', roughness: 0.6 }), 70); crumbs.userData.noOcclude = true; crumbs.frustumCulled = false; XG.add(crumbs);

  // ================================================================ PL: the whole planet, glittering with ants
  const PG = mk('PL');
  const GLSL_N = `
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),u.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float f=0.0, a=0.5; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<6;i++){ f+=a*vn(p); p=m*p; a*=0.5; } return f; }
`;
  const plU = { uTime: { value: 0 }, uSun: { value: v3(-1, 0.45, 0.6).normalize() }, uG: { value: 0 } };
  const earth = new THREE.Mesh(new THREE.SphereGeometry(100, 128, 96), new THREE.ShaderMaterial({
    uniforms: plU,
    vertexShader: 'varying vec3 vD; varying vec3 vNv; void main(){ vD = normalize(position); vNv = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: GLSL_N + `uniform float uTime, uG; uniform vec3 uSun; varying vec3 vD; varying vec3 vNv;
      void main(){ vec3 d = normalize(vD); float lon = atan(d.z, d.x) + uTime * 0.03, lat = asin(d.y);
        float land = smoothstep(0.53, 0.57, fbm(vec2(lon * 1.4, lat * 2.4) + 3.1));
        vec3 ocean = vec3(0.02, 0.07, 0.17), gnd = mix(vec3(0.16, 0.24, 0.08), vec3(0.42, 0.34, 0.2), fbm(vec2(lon * 6.0, lat * 9.0)));
        float ice = smoothstep(1.15, 1.32, abs(lat));
        vec3 base = mix(mix(ocean, gnd, land), vec3(0.92), ice);
        float cl = smoothstep(0.5, 0.8, fbm(vec2(lon * 2.6 + uTime * 0.03, lat * 5.0) + 7.0));
        base = mix(base, vec3(0.85, 0.87, 0.9), cl * 0.75);
        float day = smoothstep(-0.15, 0.35, dot(d, uSun));
        vec3 col = base * (0.05 + 1.25 * day);
        // ants: a fine glitter over the land, twinkling (every speck stands for billions)
        vec2 cell = floor(vec2(lon * 110.0, lat * 150.0)); float h = h21(cell);
        float tw = 0.5 + 0.5 * sin(uTime * (3.0 + h * 6.0) + h * 40.0);
        float spark = smoothstep(0.8, 0.9, h) * land * (1.0 - ice) * (1.0 - cl * 0.8) * tw;
        col += vec3(1.0, 0.72, 0.35) * spark * uG * 1.6 * (0.5 + 0.8 * day);
        float mu = clamp(dot(vNv, vec3(0.0, 0.0, 1.0)), 0.0, 1.0);
        col += vec3(0.25, 0.45, 1.0) * pow(1.0 - mu, 3.0) * (0.25 + 0.75 * day) * 0.8;
        gl_FragColor = vec4(col, 1.0); }`,
  }));
  PG.add(earth); noOcclude(earth);
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(106, 96, 64), new THREE.ShaderMaterial({
    uniforms: { uSun: plU.uSun }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vNv; varying vec3 vD; void main(){ vD = normalize(position); vNv = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 uSun; varying vec3 vNv; varying vec3 vD; void main(){ float mu = abs(dot(vNv, vec3(0.0,0.0,1.0))); float k = pow(1.0 - mu, 2.0) * smoothstep(0.0, 0.25, mu); float day = smoothstep(-0.3, 0.4, dot(normalize(vD), uSun)); gl_FragColor = vec4(vec3(0.3, 0.55, 1.0) * k * (0.2 + 1.2 * day), 1.0); }',
  }));
  PG.add(atmo); noOcclude(atmo);
  { const r = mulberry(3), n = 3000, R = 1500, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u); p.set([Math.cos(a) * s * R, u * R, Math.sin(a) * s * R], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, color: '#dfe6ff', transparent: true, opacity: 0.8, fog: false })); noOcclude(m); PG.add(m); }

  // ================================================================ the host
  const host = makeHuman(PRESETS.host, 7); scene.add(host.root);
  host.root.rotation.order = 'YXZ';
  host.root.traverse((o) => { if (o.material && o.material.sheen !== undefined && o.material.emissive) o.material.emissive.multiplyScalar(0.25); });
  const blob = host.root.children.find((c) => c.isMesh && c.material && c.material.depthWrite === false); if (blob) blob.visible = false;
  // sample points over the body, for settling on whatever it rests on (the same kind of points the contact test uses)
  const SAMP = [];
  host.root.traverse((m) => { if (!m.isMesh || !m.geometry?.attributes?.position) return; const mat = Array.isArray(m.material) ? m.material[0] : m.material; if (mat && (mat.depthWrite === false || (mat.transparent && mat.opacity < 0.5))) return; const n = Math.min(64, m.geometry.attributes.position.count), st = m.geometry.attributes.position.count / n; const idx = []; for (let k = 0; k < n; k++) idx.push(Math.floor(k * st)); SAMP.push([m, idx]); });
  const _v = v3();
  const lowest = () => { let lo = 1e9; for (const [m, idx] of SAMP) { let vis = true; for (let p = m; p; p = p.parent) if (!p.visible) { vis = false; break; } if (!vis) continue; const pa = m.geometry.attributes.position; for (const i of idx) { _v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); if (_v.y < lo) lo = _v.y; } } return lo; };
  host.update(0, {}); host.root.updateMatrixWorld(true);
  const SC = host.root.children[0].scale.x;   // body scale
  const headW = () => host.head.getWorldPosition(v3());
  const VO = EVENTS.vo;
  const talkAt = (t) => { for (const k in VO) { const L = LINES[k]; if (!L || !L.env) continue; const s = VO[k]; if (t >= s && t < s + L.duration) return clamp(L.env[Math.min(L.env.length - 1, Math.floor((t - s) * 60))] * 1.1, 0, 1); } return 0; };
  const EXL = [[0, 'smug'], [2.2, 'proud'], [3.0, 'smug'], [7.4, 'proudChin'], [9.5, 'smug'], [11.7, 'proud'], [12.2, 'deadpan'], [15.45, 'excited'], [16.3, 'deadpan'],
    [20.6, 'smug'], [22.5, 'deadpan'], [27.5, 'worried'], [29.7, 'nervous'], [30.97, 'ohno'], [32.0, 'nervous'], [34.55, 'deadpan'], [35.6, 'smug'], [36.3, 'proud'],
    [37.05, 'smug'], [38.31, 'proudChin'], [39.2, 'smug'], [39.9, 'sly']];
  const LOOPEX = [[-9, 'smug']];
  const REST = [0.06, 0.12, 0.3, 0];
  const FKP = {
    rest: { L: { fk: REST, grip: 0.35 }, R: { fk: REST, grip: 0.35 } },
    cheer: { L: { fk: [2.55, 0.35, 0.35, 0], spread: 1, grip: 0.05 }, R: { fk: [2.55, 0.35, 0.35, 0], spread: 1, grip: 0.05 } },
    pointUp: { L: { fk: REST, grip: 0.35 }, R: { fk: [2.4, 0.12, 0.05, 0], point: 1, grip: 0.8 } },
    present: { L: { fk: REST, grip: 0.3 }, R: { fk: [0.75, 0.95, 0.25, 0], spread: 1, grip: 0.05 } },
  };
  const blendFK = (a, b, k) => { const o = {}; for (const s of ['L', 'R']) { const x = a[s], y = b[s]; o[s] = { fk: x.fk.map((v, i) => lerp(v, y.fk[i], k)), grip: lerp(x.grip ?? 0.2, y.grip ?? 0.2, k), spread: lerp(x.spread || 0, y.spread || 0, k), point: lerp(x.point || 0, y.point || 0, k) }; } return o; };
  const fkAt = (list, t, f = 0.22) => { let o = FKP[list[0][1]]; for (let i = 1; i < list.length; i++) { if (t < list[i][0]) break; const k = smooth((t - list[i][0]) / f); o = blendFK(o, FKP[list[i][1]], k); } return o; };
  const loc = (pos, yaw, x, y, z) => v3(x, y, z).applyAxisAngle(v3(0, 1, 0), yaw).add(pos);

  // the briefcase on your chest: placed from the chest's frame, its underside clear of you
  const _q = new THREE.Quaternion(), _p = v3();
  const PP = () => (typeof window !== 'undefined' && window.__P) || {};
  const caseOnChest = (down = 0) => {
    host.chest.updateWorldMatrix(true, false);
    host.chest.getWorldQuaternion(_q); host.chest.getWorldPosition(_p);
    bcase.quaternion.copy(_q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0)));
    bcase.position.copy(_p).add(v3(0, 0.03 * SC - down, (0.172 + 0.0475) * SC + (PP().cz ?? -0.04)).applyQuaternion(_q));
    bcase.updateMatrixWorld(true);
  };
  const caseTop = (dx = 0, dy = 0, dz = 0) => bcase.localToWorld(v3(dx, dy, 0.0475 + (PP().hz ?? 0.075) + dz));
  const arcTo = (a, b, k, out) => { const m = a.clone().lerp(b, 0.5).add(out); const u = 1 - k; return a.clone().multiplyScalar(u * u).addScaledVector(m, 2 * u * k).addScaledVector(b, k * k); };   // quadratic arc via an outward point
  const caseSide = (sd, dy = 0) => bcase.localToWorld(v3(sd * 0.255, dy, 0.01));   // a hand gripping the case's side (the forearm stays outside it)

  // place: mode 'lie' | 'sit' | 'stand'; hips (x, z); yaw; back (0 upright .. PI/2 flat); floor = what you rest on; lift = extra height
  function place(t, { hip, yaw, back, floor = 0, clear = 0.006, legs = 'ground', expr, look, nod = 0, turn = 0, tilt = 0, arms, lean = 0 }) {
    const bb = back / (Math.PI / 2);
    for (let it = 0; it < 3; it++) {
      host.root.rotation.set(-back, yaw, 0);
      const hy = host.hips.position.y * SC;
      if (it === 0) host.root.position.copy(v3(hip.x, floor + (legs === 'stand' ? 0 : 0.12), hip.z).sub(v3(0, hy, 0).applyEuler(host.root.rotation)).add(v3(0, legs === 'stand' ? hy : 0, 0)));
      host.root.updateMatrixWorld(true);
      host.update(t, { expr, look, talk: talkAt(t), nod, turn, tilt, lean, arms: typeof arms === 'function' ? arms() : arms });
      if (legs === 'ground') for (const s of ['L', 'R']) { const Lg = host.legs[s], sd = s === 'L' ? 1 : -1; Lg.hp.rotation.set(-1.85 * (1 - bb), 0, -sd * (0.05 + 0.04 * (1 - bb))); Lg.kn.rotation.set(0.72 * (1 - bb) + 0.03, 0, 0); Lg.an.rotation.set(-0.22 * (1 - bb), 0, sd * 0.02); }
      host.root.updateMatrixWorld(true);
      host.root.position.y += floor + clear - lowest();
      host.root.updateMatrixWorld(true);
    }
    host.root.visible = true;
  }

  // the host, per shot
  const HANDS_ON_CASE = () => { caseOnChest(); return { L: { target: caseTop(-0.12, -0.02), pole: caseTop(-(PP().px ?? 0.5), PP().py ?? -0.3, PP().pz ?? 0.5).add(v3(0, 0, 0)), grip: 0 }, R: { target: caseTop(0.12, -0.02), pole: caseTop(PP().px ?? 0.5, PP().py ?? -0.3, PP().pz ?? 0.5), grip: 0 } }; };
  function hostAt(t, ht, cam) {
    // returns what to keep in frame; positions you and your props
    bcase.visible = false; phone.visible = false;
    const lieLook = cam.position.clone();
    if (ht < J.M1 || (ht >= J.L1 && t < J.PL && t >= J.L1)) {   // ---- lying on the carpet (frame 1, the loop, lift-off ... the march)
      const yaw = ht < J.M1 ? YAW0 : spinYaw(t);
      const hip = ht < J.M1 ? A.clone() : hipsXZ(t);
      const lift = ht >= 15.5 && ht < 16.8 ? 0.01 * smooth(ramp(wt(t, DUR), 15.5, 15.62)) * (1 - smooth(ramp(t, 16.35, 16.75))) : 0;
      const ex = ht < 0 ? LOOPEX : EXL;
      let arms = 'case', nod = 0.12, turn = 0, tilt = 0;
      if (ht >= 2.25 && ht < 2.95) arms = 'point';
      if (ht >= 15.5 && ht < 16.6) arms = 'cheer';
      if (ht >= 20.6 && ht < 22.55) arms = 'phone';
      if (ht >= 30.82 && ht < 31.9) arms = 'cheeks';
      const F = feetDir(yaw), headP = hip.clone().addScaledVector(F, -0.74).add(v3(0, 0.12, 0));
      const cDown = arms === 'cheeks' ? 0.26 * smooth(ramp(ht, 30.82, 30.97)) * (1 - smooth(ramp(ht, PP().c1 ?? 31.66, PP().c2 ?? 31.86)))
        : arms === 'phone' ? (PP().cdp ?? 0.08) * smooth(ramp(ht, 20.6, 20.75)) * (1 - smooth(ramp(ht, 22.35, 22.55)))
        : arms === 'cheer' ? (PP().cdc ?? 0.2) * smooth(ramp(ht, 15.5, 15.7)) * (1 - smooth(ramp(ht, 16.35, 16.6)))
        : arms === 'point' ? (PP().cd ?? 0) * smooth(ramp(ht, 2.25, 2.35)) * (1 - smooth(ramp(ht, 2.8, 2.95))) : 0;   // the case slides to your belly so your arms clear it
      let look = lieLook;
      if (arms === 'phone') look = headP.clone().add(v3(0, 0.36, 0)).addScaledVector(F, 0.16);
      if (ht >= 23.5 && ht < 27.4) look = N.clone().add(v3(0, 0.3, 0));
      const armF = () => {
        if (arms === 'case') return HANDS_ON_CASE();
        caseOnChest(cDown);
        if (arms === 'cheer') {   // both fists up: each hand arcs out over the case's side, then straight up
          const k = smooth(ramp(ht, 15.5, 15.7)) * (1 - smooth(ramp(ht, 16.35, 16.6))); const S2 = sideDir(yaw), os = PP().os ?? 1;
          const hand = (side, sd) => { const sh = host.arms[side].sh.getWorldPosition(v3()); const up = sh.clone().add(v3(0, 0.62, 0)).addScaledVector(S2, 0.1 * sd * os).addScaledVector(F, -0.06);
            const from = caseTop(0.12 * sd, -0.02); return { target: arcTo(from, up, k, S2.clone().multiplyScalar(0.28 * sd * os).add(v3(0, 0.12, 0))), pole: caseTop((PP().px ?? 0.5) * sd, PP().py ?? -0.3, PP().pz ?? 0.5).lerp(sh.clone().addScaledVector(S2, 0.5 * sd * os).add(v3(0, 0.1, 0)), k), spread: lerp(0, 1, k), grip: lerp(0, 0.05, k) }; };
          return { L: hand('L', -1), R: hand('R', 1) }; }
        if (arms === 'point') { const k = smooth(ramp(ht, 2.25, 2.45)) * (1 - smooth(ramp(ht, 2.75, 2.95))); const sh = host.arms.R.sh.getWorldPosition(v3()); const S2 = sideDir(yaw); const os = PP().os ?? 1; const tg = sh.clone().addScaledVector(F, 0.3).add(v3(0, 0.38, 0)).addScaledVector(S2, 0.12 * os); const rest = caseTop(0.12, -0.02); return { L: { target: caseTop(-0.12, -0.02), pole: caseTop(-(PP().px ?? 0.5), PP().py ?? -0.3, PP().pz ?? 0.5), grip: 0 }, R: { target: arcTo(rest, tg, k, S2.clone().multiplyScalar(0.3 * os).add(v3(0, 0.1, 0))), pole: sh.clone().add(v3(0, 0.1, 0)).addScaledVector(S2, 0.4 * os), point: k, grip: lerp(0, 0.8, k) } }; }
        if (arms === 'phone') { const k = smooth(ramp(ht, 20.6, 20.85)) * (1 - smooth(ramp(ht, 22.3, 22.55))); const S2 = sideDir(yaw); const ph = headP.clone().add(v3(0, 0.38, 0)).addScaledVector(F, 0.2).addScaledVector(S2, -0.05);
          phone.visible = k > 0.02; phone.lookAt(cam.position); phone.position.set(0, 0, 0); phone.updateMatrixWorld(true); const gOff = phone.localToWorld(v3(0, -0.105, -0.03));   // the grip, relative to the phone's centre
          phone.position.copy(arcTo(caseTop(0.12, -0.02).sub(gOff), ph, k, S2.clone().multiplyScalar(0.3 * (PP().os ?? 1)).add(v3(0, 0.22, 0)))); phone.lookAt(cam.position); phone.updateMatrixWorld(true);
          const grip = phone.localToWorld(v3(0, -0.105, -0.03)); return { L: { target: caseTop(-0.12, -0.02), pole: caseTop(-(PP().px ?? 0.5), PP().py ?? -0.3, PP().pz ?? 0.5), grip: 0 }, R: { target: grip, pole: caseTop(PP().px ?? 0.5, PP().py ?? -0.3, PP().pz ?? 0.5).lerp(grip.clone().addScaledVector(S2, 0.5 * (PP().os ?? 1)).add(v3(0, PP().phy ?? -0.2, 0)).addScaledVector(F, PP().phf ?? 0), k), grip: 0.55 } }; }
        if (arms === 'cheeks') { const hp = headW(); const S2 = sideDir(yaw); const up = smooth(ramp(ht, 30.84, 31.02)) * (1 - smooth(ramp(ht, 31.62, 31.82)));
          return { L: { target: arcTo(caseTop(-0.12, -0.02), hp.clone().addScaledVector(S2, 0.13).add(v3(0, 0.05, 0)).addScaledVector(F, 0.06), up, v3(0, 0.2, 0)), pole: caseTop(-(PP().px ?? 0.5), PP().py ?? -0.3, PP().pz ?? 0.5).lerp(hp.clone().addScaledVector(S2, 0.75).addScaledVector(F, -0.05), up), spread: 1, grip: 0.08 },
            R: { target: arcTo(caseTop(0.12, -0.02), hp.clone().addScaledVector(S2, -0.13).add(v3(0, 0.05, 0)).addScaledVector(F, 0.06), up, v3(0, 0.2, 0)), pole: caseTop(PP().px ?? 0.5, PP().py ?? -0.3, PP().pz ?? 0.5).lerp(hp.clone().addScaledVector(S2, -0.75).addScaledVector(F, -0.05), up), spread: 1, grip: 0.08 } }; }
        return FKP.rest;
      };
      if (ht >= 27.5 && ht < 28.0) { nod = 0.3; }
      if (ht < 0) nod = 0.12;
      place(t, { hip, yaw, back: Math.PI / 2, clear: 0.006 + lift, expr: exprAt(ex, ht), look, nod, turn, tilt, arms: armF, legs: 'ground' });
      bcase.visible = true; caseOnChest(cDown);
      return { mode: 'lie', hip, yaw };
    }
    if (t >= J.W1 && t < J.M2) {   // ---- on the bathroom scale
      const yaw = 0.15, pos = WP.clone();
      let arms = fkAt([[0, 'rest'], [12.2, 'pointUp']], t);
      const crossed = t >= 9.2 && t < 12.15;
      const pose = () => { host.root.updateMatrixWorld(true); if (!crossed) return arms; const p = host.root.position; return { L: { target: loc(p, yaw, 0.12, 1.2 + 0, 0.21), pole: loc(p, yaw, -0.55, 1.0, 0.1), grip: 0.6 }, R: { target: loc(p, yaw, -0.12, 1.24, 0.23), pole: loc(p, yaw, 0.55, 1.0, 0.1), grip: 0.6 } }; };
      const look = t >= 8.14 && t < 8.9 ? WP.clone().add(v3(0, 0.03, 0.13)) : cam.position.clone();
      place(t, { hip: pos, yaw, back: 0, floor: SCALE_TOP, clear: 0.002, legs: 'stand', expr: exprAt(EXL, t), look, nod: t >= 8.14 && t < 8.9 ? 0.35 : 0.02, arms: pose });
      return { mode: 'stand', hip: pos, yaw };
    }
    if (t >= J.CR && t < J.SI) {   // ---- your share: standing in the flooded road
      const yaw = 0.05;
      const arms = fkAt([[0, 'rest'], [36.25, 'present']], t);
      place(t, { hip: C, yaw, back: 0, floor: -0.12, clear: 0.002, legs: 'stand', expr: exprAt(EXL, t), look: cam.position.clone(), nod: 0.04, arms });
      return { mode: 'stand', hip: C.clone(), yaw };
    }
    if (t >= J.SI && t < J.LP) {   // ---- sitting outside the anthill; "So tomorrow..." lie back down
      const yaw = YAWN + Math.PI, back = lerp(0.18, Math.PI / 2, smoother(ramp(t, 39.95, 40.42)));   // back to the anthill, facing the street
      const S2 = sideDir(yaw), F = feetDir(yaw);
      // the briefcase stands beside your right hip; your right hand dusts it
      const cp = E.clone().addScaledVector(S2, -0.42).addScaledVector(F, 0.12);
      bcase.visible = true; bcase.position.set(cp.x, 0.0015 + 0.16 + 0.0, cp.z); bcase.quaternion.setFromEuler(new THREE.Euler(0, yaw + Math.PI / 2, 0)); bcase.updateMatrixWorld(true);
      const dust = t < 39.0 ? Math.sin((t - 37.1) * 14) : 0;
      const arms = () => { const top = bcase.localToWorld(v3(dust * 0.08, 0.2, 0.07)); const k = 1 - smooth(ramp(t, 37.95, 38.3)); const sh = host.arms.R.sh.getWorldPosition(v3()); const rest = E.clone().addScaledVector(F, 0.3).addScaledVector(S2, -0.13).add(v3(0, 0.17, 0)); /* hand on the thigh */ return { L: { fk: [0.35, 0.05, 0.6, 0], grip: 0.35 }, R: { target: rest.lerp(top, k), pole: sh.clone().addScaledVector(S2, -0.45).addScaledVector(F, -0.25).add(v3(0, -0.25, 0)), grip: 0.25, spread: 0.4 } }; };
      place(t, { hip: E, yaw, back, floor: 0.0015, clear: 0.003, legs: 'ground', expr: exprAt(EXL, t), look: t < 38.0 ? bcase.position.clone() : cam.position.clone(), nod: t < 38.0 ? 0.25 : 0.03, turn: t < 38.0 ? -0.35 : 0, arms });
      return { mode: 'sit', hip: E.clone(), yaw };
    }
    host.root.visible = false;
    return null;
  }

  // ================================================================ camera keys [t, pos, look, fov, roll(deg)]
  const s3 = (x, y, z) => v3(x, y, z);
  const Mp = (x, y, z) => O.M.clone().add(v3(x, y, z)), Xp = (x, y, z) => O.X.clone().add(v3(x, y, z)), PLp = (x, y, z) => O.PL.clone().add(v3(x, y, z));
  const faceAt = (yaw, hip = A) => hip.clone().addScaledVector(feetDir(yaw), -0.74).add(v3(0, 0.13, 0));
  const overFace = (yaw, hip, d = 0.62, back = 0.26, sd = 0.05) => faceAt(yaw, hip).addScaledVector(feetDir(yaw), back).add(v3(0, d, 0)).addScaledVector(sideDir(yaw), sd);
  const F0 = feetDir(YAW0), FS = feetDir(YSPIN), SS = sideDir(YSPIN);
  const Ap = (f, y, s, yaw = YAW0, hip = A) => hip.clone().addScaledVector(feetDir(yaw), f).add(v3(0, y, 0)).addScaledVector(sideDir(yaw), s);
  const KM = [-0.6, Ap(1.95, 2.75, 0.5), Ap(-0.55, 0.1, 0.05), 41, 0];
  const K0 = [0.0, Ap(1.75, 2.6, 0.42), Ap(-0.58, 0.1, 0.04), 40, 0];
  const K1 = [1.6, Ap(1.35, 2.25, 0.34), Ap(-0.6, 0.1, 0.03), 39, 0];
  const T = (u) => trailAt(u);
  const tcam = (u, h = 0.07, back = 0.09) => { const p = T(u - back); return p.add(v3(0, h, 0)); };
  const hipT = (t) => hipsXZ(t);
  const KEYS = [
    // ---- S1: frame 1 on the carpet; "Genius."
    KM, K0, K1,
    [2.6, Ap(1.1, 2.0, 0.3), Ap(-0.55, 0.1, 0.03), 39, 0],
    [2.92, Ap(1.0, 1.9, 0.27), Ap(-0.55, 0.1, 0.02), 39, 0],
    [3.08, overFace(YAW0, A, 0.6, 0.24), faceAt(YAW0), 30, 0],
    [3.55, overFace(YAW0, A, 0.56, 0.22), faceAt(YAW0), 29, 1],
    [3.69, overFace(YAW0, A, 0.5, 0.2), faceAt(YAW0).add(v3(0, -0.6, 0)).addScaledVector(F0, 0.6), 32, 0],
    // ---- M1: the leaf lifter, then a fast truck right to the jeweller's scale
    [3.71, Mp(0.15, 1.1, 0.8), Mp(0.06, 0.1, 0.0), 40, 0],
    [3.98, Mp(0.12, 0.3, 1.3), Mp(0.05, 0.1, 0.0), 34, 0],
    [4.7, Mp(0.1, 0.28, 1.15), Mp(0.05, 0.14, 0.0), 33, 1],
    [5.9, Mp(0.2, 0.28, 1.05), Mp(0.12, 0.14, 0.0), 32, 0],
    [6.02, Mp(0.4, 0.24, 0.76), Mp(0.5, 0.15, 0.0), 36, 0],
    [6.24, Mp(1.95, 1.2, 1.55), Mp(1.8, 0.15, 0.0), 32, 0],
    [7.2, Mp(1.93, 1.1, 1.38), Mp(1.8, 0.16, 0.0), 31, -1],
    [7.39, Mp(1.9, 1.1, 1.36), Mp(2.6, 0.16, 0.0), 33, 0],
    // ---- W: you on the bathroom scale; the sum
    [7.41, WP.clone().add(v3(-0.6, 1.1, 2.6)), WP.clone().add(v3(0, 0.85, 0)), 42, 0],
    [7.95, WP.clone().add(v3(-0.4, 1.0, 2.2)), WP.clone().add(v3(0, 0.75, 0)), 40, 0],
    [8.14, WP.clone().add(v3(0.1, 0.5, 0.58)), WP.clone().add(v3(0, 0.03, 0.12)), 34, 0],
    [8.85, WP.clone().add(v3(0.1, 0.47, 0.54)), WP.clone().add(v3(0, 0.03, 0.12)), 33, 0],
    [9.15, WP.clone().add(v3(0.45, 1.35, 2.5)), WP.clone().add(v3(0, 1.0, 0)), 40, 0],
    [11.6, WP.clone().add(v3(0.25, 1.4, 2.15)), WP.clone().add(v3(0, 1.08, 0)), 39, 0],
    [11.78, WP.clone().add(v3(0.12, 1.62, 1.05)), WP.clone().add(v3(0, 1.55, 0)), 34, 0],
    [12.6, WP.clone().add(v3(0.1, 1.6, 0.98)), WP.clone().add(v3(0, 1.55, 0)), 33, 0],
    [12.74, WP.clone().add(v3(0.1, 1.6, 0.98)), WP.clone().add(v3(1.2, 1.5, 0)), 36, 0],
    // ---- M2: the weightlifter
    [12.76, Mp(-2.35, 0.26, 1.05), Mp(-1.82, 0.1, 0.3), 38, 0],
    [13.9, Mp(-2.32, 0.3, 0.9), Mp(-1.8, 0.075, 0.3), 35, 0],
    [14.8, Mp(-2.15, 0.29, 0.88), Mp(-1.8, 0.08, 0.3), 33, 1],
    [15.39, Mp(-1.82, 0.3, 0.9), Mp(-1.8, 0.6, 0.2), 36, 0],
    // ---- S2: slow-mo lift-off, low; up to top-down; the spin
    [15.41, Ap(0.95, 1.45, 0.75), Ap(-0.3, 0.08, 0), 44, 0],
    [16.2, Ap(0.85, 1.35, 0.7), Ap(-0.3, 0.1, 0), 42, 0],
    [16.9, Ap(0.2, 3.6, 0.06), Ap(-0.35, 0.0, 0), 46, 0],
    [18.5, Ap(0.17, 3.4, 0.05), Ap(-0.35, 0.0, 0), 45, 0],
    [20.3, Ap(0.15, 3.2, 0.05), Ap(-0.35, 0.0, 0), 44, 0],
    // ---- the phone map, then smell vision
    [20.62, overFace(YSPIN, A, 0.95, 0.7, 0.1), faceAt(YSPIN).add(v3(0, 0.25, 0)).addScaledVector(FS, 0.15), 40, 0],
    [22.2, overFace(YSPIN, A, 0.85, 0.62, 0.08), faceAt(YSPIN).add(v3(0, 0.28, 0)).addScaledVector(FS, 0.18), 36, 0],
    [22.75, s3(-0.6, 2.4, 4.1), s3(1.2, 0.0, 0.6), 46, 0],
    [23.45, s3(-0.45, 2.2, 3.85), s3(1.25, 0.0, 0.55), 45, 0],
    // ---- the fly-along down the trail to the nest
    [23.85, tcam(0.02, 0.12, 0.12), T(0.06).add(v3(0, 0.03, 0)), 52, 0],
    [24.3, tcam(0.15, 0.08), T(0.24).add(v3(0, 0.02, 0)), 54, 0],
    [24.8, tcam(0.4, 0.075), T(0.5).add(v3(0, 0.02, 0)), 54, 0],
    [25.3, tcam(0.66, 0.08), T(0.76).add(v3(0, 0.03, 0)), 52, 0],
    [25.75, N.clone().add(v3(-0.7, 0.28, 0.62)), N.clone().add(v3(0, 0.1, 0)), 44, 0],
    [27.3, N.clone().add(v3(-0.46, 0.25, 0.42)), N.clone().add(v3(0, 0.1, 0)), 40, 0],
    [27.49, N.clone().add(v3(-0.44, 0.25, 0.4)), N.clone().add(v3(-1.0, 0.2, 0.9)), 40, 0],
    // ---- "Wait."
    [27.51, overFace(YSPIN, A, 0.6, 0.25), faceAt(YSPIN), 31, 0],
    [27.99, overFace(YSPIN, A, 0.54, 0.22), faceAt(YSPIN).add(v3(0, -0.4, 0)), 30, 0],
    // ---- X: inside the nest, following the food down
    [28.01, Xp(0.3, 0.5, 4.2), Xp(0.0, -1.1, 0), 50, 0],
    [28.7, Xp(0.0, -0.5, 3.3), Xp(-0.3, -1.4, 0), 46, 0],
    [29.4, Xp(-0.9, -1.25, 2.1), Xp(-1.2, -1.7, 0), 40, 0],
    [29.69, Xp(-1.0, -1.2, 2.0), Xp(-1.2, -0.2, 0), 42, 0],
    // ---- S3: the march to the nest
    [29.71, N.clone().addScaledVector(FN, 0.75).add(v3(0, 1.05, 0)).addScaledVector(SS, 0.35), hipT(29.71).add(v3(0, 0.1, 0)).addScaledVector(FS, -0.2), 40, 0],
    [30.9, N.clone().addScaledVector(FN, 0.7).add(v3(0, 1.0, 0)).addScaledVector(SS, 0.3), hipT(30.9).add(v3(0, 0.1, 0)).addScaledVector(FS, -0.2), 40, 0],
    [31.02, overFace(YSPIN, hipT(31.02), 0.62, 0.25), faceAt(YSPIN, hipT(31.02)), 32, 0],
    [31.55, overFace(YSPIN, hipT(31.55), 0.7, 0.3), faceAt(YSPIN, hipT(31.55)), 34, 0],
    [31.85, N.clone().addScaledVector(FN, 0.9).add(v3(0, 2.2, 0)).addScaledVector(SS, 0.4), hipT(31.85).addScaledVector(FS, 0.5), 46, 0],
    [32.14, N.clone().addScaledVector(FN, 2.5).add(v3(0, 8, 0)), hipT(32.14).addScaledVector(FS, 0.6), 55, 0],
    // ---- PL
    [32.16, PLp(0, 20, 235), PLp(0, -6, 0), 50, 0],
    [34.54, PLp(0, 38, 320), PLp(0, -6, 0), 50, 0],
    // ---- S4: your share (the flooded street)
    [34.56, C.clone().add(v3(0.3, 0.24, 0.9)), C.clone().add(v3(0, 0.1, 0)), 40, 0],
    [34.97, C.clone().add(v3(0.24, 0.3, 0.72)), C.clone().add(v3(0, 0.14, 0)), 40, 0],
    [35.4, C.clone().add(v3(0.6, 1.9, 2.4)), C.clone().add(v3(0, 0.9, 0)), 44, 0],
    [36.0, C.clone().add(v3(2.5, 6.5, 7.5)), C.clone().add(v3(0, 0.0, -2.5)), 50, 0],
    [37.04, C.clone().add(v3(3.4, 9.5, 9.5)), C.clone().add(v3(0.5, 0.0, -3.5)), 52, 0],
    // ---- S5: outside the anthill
    [37.06, E.clone().addScaledVector(FN, -2.0).add(v3(0, 0.95, 0)).addScaledVector(sideDir(YAWN), -0.95), E.clone().addScaledVector(FN, 0.45).add(v3(0, 0.3, 0)), 41, 0],
    [38.2, E.clone().addScaledVector(FN, -1.85).add(v3(0, 0.9, 0)).addScaledVector(sideDir(YAWN), -0.82), E.clone().addScaledVector(FN, 0.42).add(v3(0, 0.34, 0)), 40, 0],
    [38.35, E.clone().addScaledVector(FN, -1.6).add(v3(0, 0.95, 0)), E.clone().add(v3(0, 0.72, 0)), 42, 0],
    [39.8, E.clone().addScaledVector(FN, -1.5).add(v3(0, 0.93, 0)).addScaledVector(sideDir(YAWN), 0.12), E.clone().add(v3(0, 0.7, 0)), 41, 0],
    [40.3, E.clone().addScaledVector(FN, -1.25).add(v3(0, 1.9, 0)), E.clone().add(v3(0, 0.15, 0)).addScaledVector(FN, 0.35), 42, 0],
    [40.44, E.clone().addScaledVector(FN, -1.25).add(v3(0, 2.0, 0)), E.clone().add(v3(1.5, 0.15, 0)).addScaledVector(FN, 0.35), 44, 0],
  ];
  // the loop: back to the carpet in the next lap's time, landing exactly on frame 1
  const LK = [[J.LP + 0.01 - DUR, Ap(2.1, 2.5, -0.6), Ap(-0.2, 0.1, 0.05), 44, 0], KM, K0, K1];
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
  const HITS = [0.58, 3.02, 4.72, 6.73, 8.14, 10.77, 11.72, 13.24, 14.81, 15.58, 17.25, 20.01, 22.91, 26.14, 27.57, 28.51, 30.97, 31.27, 33.01, 35.59, 38.31, 39.26];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const SHAKE = [[15.58, 0.3, 0.012], [14.95, 0.25, 0.01], [30.97, 0.3, 0.012]];
  const shake = (t) => { const v = v3(); for (const [a, d, amp] of SHAKE) { const k = t > a && t < a + d * 4 ? Math.exp(-(t - a) / d) * amp : 0; v.add(v3(Math.sin(t * 91) * k, Math.sin(t * 77 + 1) * k * 0.8, Math.sin(t * 63 + 2) * k * 0.5)); } return v; };
  function camRaw(t) {
    if (t < J.LP) {
      const c = camKeys(segKeys(t), t);
      if (t > 31.02 && t < 31.55) { const u = smooth((t - 31.02) / 0.53); c.pos.copy(overFace(YSPIN, hipT(t), lerp(0.62, 0.7, u), lerp(0.25, 0.3, u))); c.look.copy(faceAt(YSPIN, hipT(t))); c.fov = lerp(32, 34, u); }   // ride along with the sliding face
      c.fov *= 1 - 0.07 * punch(t, HITS); c.pos.add(shake(t)); return c;
    }
    return camKeys(LK, t - DUR);
  }

  // ================================================================ swarms, per frame
  const hd = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
  function antsStreet(t, w, st) {
    const lieMode = st && st.mode === 'lie';
    const ctr = st && lieMode ? st.hip : A;
    const showCarpet = (t < J.SI && !(t >= J.CR)) || t >= J.LP;
    carpet.visible = showCarpet; carpet.position.set(ctr.x, 0, ctr.z); carpet.userData.tick(w);
    // edge ants: a seething ring around the carpet; in the tug of war, six groups pull outward; in the march, everyone heads for the nest
    const r = mulberry(5), tug = smooth(ramp(t, 16.9, 17.25)) * (1 - smooth(ramp(t, 20.4, 20.7)));
    const march = t >= J.X2 && t < J.PL ? smooth(ramp(t, 29.75, 30.0)) : 0;
    const lift = t >= 15.45 && t < 16.4 ? 1 : 0;
    EDGE.visible = showCarpet;
    for (let i = 0; i < EDGE.count; i++) {
      const a0 = r() * 6.283, rad = 0.35 + Math.sqrt(r()) * 0.9, sp = (0.3 + r() * 0.6) * (r() < 0.5 ? 1 : -1), ph = r();
      if (!showCarpet) break;
      let a = a0 + w * sp / rad * 0.25, rr = rad + Math.sin(w * 3 + ph * 20) * 0.02;
      const g = Math.floor(((a0 % 6.283) / 6.283) * 6), ga = g / 6 * 6.283 + 0.5;
      let x = ctr.x + Math.cos(a) * rr, z = ctr.z + Math.sin(a) * rr, h = a + (sp > 0 ? Math.PI / 2 : -Math.PI / 2);
      if (tug > 0) { const pull = Math.sin(w * 9 + g) * 0.025; const gx = ctr.x + Math.cos(ga) * (rad * 0.85 + pull) + Math.cos(a0) * 0.12, gz = ctr.z + Math.sin(ga) * (rad * 0.85 + pull) + Math.sin(a0) * 0.12; x = lerp(x, gx, tug); z = lerp(z, gz, tug); h = lerp(h, -ga + Math.PI / 2 + Math.PI, 0) * (1 - tug) + (Math.atan2(Math.cos(ga), Math.sin(ga))) * tug; }
      if (march > 0) h = lerp(h, YAWN, march) + Math.sin(w * 8 + i) * 0.15;
      EDGE.userData.set(i, x, 0.0015, z, h + Math.sin(w * 6 + ph * 9) * 0.25, lift ? -0.35 * (0.5 + 0.5 * Math.sin(w * 20 + i)) : 0, 0.9 + r() * 0.25);
    }
    EDGE.instanceMatrix.needsUpdate = true;
    // the trail: two lanes, to and from the nest
    const showTrail = !(t >= J.CR && t < J.SI);
    TRL.visible = showTrail;
    if (showTrail) { const r2 = mulberry(9); for (let i = 0; i < TRL.count; i++) { const lane = i % 2 ? 1 : -1, u0 = r2(), sp = 0.035 + r2() * 0.02; const u = ((u0 + lane * w * sp) % 1 + 1) % 1; const p = trailAt(u), q = trailAt(Math.min(1, u + 0.01)), tg = q.clone().sub(p).normalize(); const nrm = v3(-tg.z, 0, tg.x); p.addScaledVector(nrm, lane * 0.012 + (r2() - 0.5) * 0.02); const pitch = -Math.asin(clamp(tg.y, -1, 1)) * lane; TRL.userData.set(i, p.x, p.y, p.z, hd(v3(), tg) + (lane < 0 ? Math.PI : 0) + Math.sin(w * 7 + i) * 0.2, pitch, 0.9 + r2() * 0.2); } TRL.instanceMatrix.needsUpdate = true; }
    // around the nest
    { const r3 = mulberry(11); for (let i = 0; i < NEST.count; i++) { const a = r3() * 6.283 + w * (r3() - 0.5) * 0.8, d = 0.05 + r3() * 0.5; const x = N.x + Math.cos(a) * d, z = N.z + Math.sin(a) * d; NEST.userData.set(i, x, moundY(x, z) + 0.012, z, a + Math.PI / 2 * (i % 2 ? 1 : -1) + Math.sin(w * 5 + i) * 0.4, 0, 0.9 + r3() * 0.2); } NEST.instanceMatrix.needsUpdate = true; }
    // the flood
    const fl = t >= J.CR && t < J.SI; flood.visible = fl; CRW.visible = fl;
    if (fl) { flood.children.forEach((c) => c.userData.tick(w)); const r4 = mulberry(13); for (let i = 0; i < CRW.count; i++) { const a = r4() * 6.283 + w * (r4() - 0.5) * 0.5, d = 0.18 + Math.sqrt(r4()) * 1.6; CRW.userData.set(i, C.x + Math.cos(a) * d, -0.12 + 0.0015, C.z + Math.sin(a) * d, a + Math.PI / 2 + Math.sin(w * 5 + i) * 0.5, 0, 0.9 + r4() * 0.2); } CRW.instanceMatrix.needsUpdate = true; }
  }

  // ================================================================ per-set updates
  let HUD = { cam: null, t: 0, tug: [] };
  function lightsGolden(tgt, ext, smell = 0) {
    scene.background = null; sky.visible = true;
    scene.fog.color.set('#e2c29c').lerp(new THREE.Color('#06140f'), smell); scene.fog.density = lerp(0.012, 0.05, smell);
    scene.environmentIntensity = lerp(0.85, 0.12, smell);
    hemi.color.set('#a8c0e0'); hemi.groundColor.set('#6a5038'); hemi.intensity = lerp(0.6, 0.08, smell);
    sunAt(tgt, ext, lerp(3.2, 0.25, smell)); fill.intensity = lerp(0.55, 0.05, smell);
    pt.intensity = 0;
  }
  function updStreet(t, cam) {
    const loop = t >= J.LP, ht = loop ? t - DUR : t, w = wt(t, DUR);
    sky.position.copy(cam.position);
    const st = hostAt(t, ht, cam);
    const smell = t >= 22.54 && t < J.WT ? smooth(ramp(t, 22.54, 22.85)) * (1 - smooth(ramp(t, 25.95, 26.35))) : 0;
    const tgt = st ? st.hip.clone() : t >= 23.5 && t < J.WT ? N.clone() : A.clone();
    lightsGolden(tgt, t >= J.CR && t < J.SI ? 12 : t >= 22.54 && t < J.WT ? 4 : 3, smell);
    antsStreet(t, w, st);
    // the scales' display
    bdisp.material.map = t >= 7.9 ? LED.w70 : LED.blank;
    // smell vision: the ribbon and rising scent puffs
    trailU.uT.value = w; trailU.uA.value = smell; ribbon.visible = smell > 0.01;
    glowL.intensity = smell * 3; glowL.position.copy(trailAt(0.5)).add(v3(0, 0.3, 0));
    puffs.forEach((p, i) => { if (smell < 0.01) { p.visible = false; return; } const u = (p.userData.u + w * 0.05) % 1, a = ((w * 0.6 + i * 0.37) % 1); p.visible = true; p.position.copy(trailAt(u)).add(v3(Math.sin(i) * 0.01, 0.01 + a * 0.12, 0)); p.scale.setScalar(0.015 + a * 0.04); p.material.opacity = smell * 0.35 * Math.sin(a * Math.PI); });
    // tug-of-war arrow anchors (for the overlay)
    HUD.tug = []; if (st && t >= 17.0 && t < 20.6) for (let g = 0; g < 6; g++) { const ga = g / 6 * 6.283 + 0.5; HUD.tug.push([A.clone().add(v3(Math.cos(ga) * 0.75, 0.02, Math.sin(ga) * 0.75)), A.clone().add(v3(Math.cos(ga) * 1.35, 0.02, Math.sin(ga) * 1.35))]); }
    // what the frame must hold
    const focus = []; let fd = 3;
    const hd2 = host.root.visible ? headW() : null;
    const youF = () => { focus.push(['you', hd2, host.root]); fd = cam.position.distanceTo(hd2); };
    if (loop && ht < -0.3) { /* whip arriving */ fd = cam.position.distanceTo(A); }
    else if (ht < 3.5) { youF(); }
    else if (t >= J.W1 && t < J.M2) { if (t > 8.25 && t < 8.8) { const d = WP.clone().add(v3(0, 0.03, 0.13)); focus.push(['scale display', d, bscale]); fd = cam.position.distanceTo(d); } else if (t >= 9.25 && t < 12.52) youF(); else fd = cam.position.distanceTo(WP.clone().add(v3(0, 1, 0))); }
    else if (t >= J.L1 && t < 16.35) { youF(); }
    else if (t > 16.95 && t < 20.3) { focus.push(['you', A.clone().add(v3(0, 0.15, 0)), host.root]); fd = cam.position.distanceTo(A); }
    else if (t > 20.75 && t < 22.25) { const pp = phone.position.clone(); focus.push(['phone', pp, phone]); if (t > 21.0) youF(); fd = cam.position.distanceTo(pp); }
    else if (t > 22.85 && t < 23.45) { focus.push(['trail', trailAt(0.45), null], ['anthill', N.clone().add(v3(0, 0.1, 0)), hill]); fd = cam.position.distanceTo(trailAt(0.4)); }
    else if (t > 24.0 && t < 25.4) { const u = t < 24.3 ? 0.24 : t < 24.8 ? 0.24 + (t - 24.3) / 0.5 * 0.26 : 0.5 + (t - 24.8) / 0.5 * 0.26; const p = trailAt(clamp(u - 0.02, 0, 1)); fd = cam.position.distanceTo(p); }
    else if (t > 25.85 && t < 27.3) { const np = N.clone().add(v3(0, 0.1, 0)); focus.push(['anthill', np, hill]); fd = cam.position.distanceTo(np); }
    else if (t > 27.62 && t < 27.9) youF();
    else if (t > J.X2 + 0.15 && t < 31.0) { const hp = hipT(t).add(v3(0, 0.15, 0)); focus.push(['you', hp, host.root]); fd = cam.position.distanceTo(hp); }
    else if (t >= 31.08 && t < 31.6) youF();
    else if (t > 34.65 && t < 34.97) { const fp = C.clone().add(v3(0, 0.08, 0)); focus.push(['your feet', fp, host.root]); fd = cam.position.distanceTo(fp); }
    else if (t > 35.2 && t < 37.0) { const cp = C.clone().add(v3(0, 0.9, 0)); focus.push(['you in the ants', cp, host.root]); fd = cam.position.distanceTo(C); }
    else if (t > J.SI + 0.15 && t < 40.3) { youF(); }
    else if (loop) youF();
    else if (st) fd = cam.position.distanceTo(st.hip);
    return { focus, fd };
  }
  function lightsMacro(tgt) {
    scene.background = null; sky.visible = true; scene.fog.color.set('#e6c8a2'); scene.fog.density = 0.085; scene.environmentIntensity = 0.8;
    hemi.color.set('#a8c0e0'); hemi.groundColor.set('#7a6448'); hemi.intensity = 0.55; sunAt(tgt, 2.2, 3.4); fill.intensity = 0.6; pt.intensity = 0;
  }
  function updMacro(t, cam) {
    const w = wt(t, DUR);
    sky.position.copy(cam.position);
    const first = t < J.W1;
    lightsMacro(first ? (t < 6.0 ? Mp(0, 0, 0) : Mp(1.8, 0, 0)) : Mp(-1.8, 0, 0.2));
    // H1: grabs the leaf on "lift" and hoists it overhead; a proud little walk
    { const walk = smooth(ramp(t, 5.1, 5.9)); H1.root.position.set(Math.sin(HY1) * 0.05 * walk, 0, Math.cos(HY1) * 0.05 * walk);
      const lift = smooth(ramp(t, 4.41, 4.72)), dip = smooth(ramp(t, 4.1, 4.38)) * (1 - lift);
      H1.body.rotation.x = -0.18 * lift; H1.body.position.y = 0.012 * lift;
      H1.pose({ feet: walk > 0 && walk < 1 ? gait(H1, w * 1.8, 0.05) : null, wave: 1, open: lift > 0 ? 0 : 0.6, nod: 0.45 * dip - 0.25 * lift, t: w });
      H1.root.updateMatrixWorld(true);
      const held = new THREE.Matrix4().multiplyMatrices(H1.head.matrixWorld, new THREE.Matrix4().compose(v3(0, 0.085, 0.035), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, Math.PI / 2, 0, 'YXZ')), v3(1, 1, 1)));
      const ground = new THREE.Matrix4().compose(O.M.clone().add(v3(Math.sin(HY1) * 0.17, 0.004, Math.cos(HY1) * 0.17)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, HY1)), v3(1, 1, 1));
      const pa = v3(), qa = new THREE.Quaternion(), sa = v3(), pb = v3(), qb = new THREE.Quaternion();
      ground.decompose(pa, qa, sa); held.decompose(pb, qb, sa);
      const k = t < 4.41 ? 0 : lift; leaf.position.copy(pa.lerp(pb, k)).sub(O.M); leaf.quaternion.copy(qa.slerp(qb, k)); }
    // H2 on the pan; the display
    H2.pose({ wave: 1, t: w + 2, nod: Math.sin(w * 1.3) * 0.05 });
    const reading = t >= 6.73 ? 'a' : 'z'; lcd.material.map = lcd.material.emissiveMap = LCD[reading];
    if (t >= 6.55 && t < 6.73) { const f = Math.floor(t * 30) % 2; lcd.material.map = lcd.material.emissiveMap = f ? LCD.a : LCD.z; }
    // H3: rears up with the barbell, wobbles, topples onto its back
    { const rear = smooth(ramp(t, 13.95, 14.35)), top = smoother(ramp(t, 14.81, 15.05));
      const wob = Math.sin(t * 22) * 0.08 * ramp(t, 14.2, 14.8) * (1 - top);
      const pitch = -0.75 * rear + wob - (Math.PI - 0.75) * top;
      H3.root.position.copy(WL); H3.root.rotation.set(0, 0, 0); H3.body.rotation.set(pitch, 0, 0);
      // pivot about the tail end
      const pv = v3(0, 0.03, -0.38 * 0.24); H3.body.position.copy(pv.clone().sub(pv.clone().applyEuler(H3.body.rotation)));
      H3.body.position.y += top * 0.06;
      const flail = top > 0.9 ? 1 : 0;
      const feet = H3.legs.map((g) => { if (flail) return g.knee0.clone().multiplyScalar(1.1).add(v3(0, Math.sin(w * 18 + g.i * 2 + g.s) * 0.02, 0)); if (g.i === 0 && rear > 0.2) return v3(g.s * 0.06, 0.14 + 0.1 * rear, 0.16); const inv = new THREE.Matrix4().makeRotationX(-pitch); return g.foot0.clone().applyMatrix4(inv).add(v3(0, -0.01, 0)); });
      H3.pose({ feet, wave: 1, open: 0.3, t: w });
      H3.root.updateMatrixWorld(true);
      const hold = H3.body.localToWorld(v3(0, 0.14 + 0.1 * rear + 0.03, 0.17)).sub(O.M);
      const barOn = t >= 13.95 && t < 14.81;
      const fall = smooth(ramp(t, 14.81, 14.95));
      if (barOn) bar.position.copy(v3(WL.x, 0.06, WL.z + 0.2).lerp(hold, rear)); else if (t >= 14.81) bar.position.copy(hold.clone().lerp(v3(WL.x, 0.06, WL.z + 0.26), fall)); else bar.position.set(WL.x, 0.06, WL.z + 0.2);
      bar.rotation.set(0, 0, wob * 0.5); }
    // background walkers
    { const r = mulberry(21); for (let i = 0; i < MW.count; i++) { const z0 = -1.2 - r() * 2.5, x0 = (r() - 0.5) * 8, dir = r() < 0.5 ? 1 : -1, sp = 0.12 + r() * 0.1; const x = ((x0 + dir * w * sp + 4) % 8 + 8) % 8 - 4; MW.userData.set(i, x, 0, z0, dir * Math.PI / 2 + Math.sin(w * 4 + i) * 0.1, 0, 0.9 + r() * 0.2); } MW.instanceMatrix.needsUpdate = true; }
    const focus = []; let fd = 1;
    const hd1 = H1.head.getWorldPosition(v3()), hd2 = H2.head.getWorldPosition(v3()), hd3 = H3.head.getWorldPosition(v3());
    if (first) { if (t > 3.95 && t < 5.88) { focus.push(['ant', hd1, H1.root]); fd = cam.position.distanceTo(hd1); } else if (t > 6.3 && t < 7.18) { const dp = lcd.getWorldPosition(v3()); focus.push(['ant on the scale', hd2, H2.root], ['display', dp, jsc]); fd = cam.position.distanceTo(hd2); } else fd = cam.position.distanceTo(t < 6.1 ? hd1 : hd2); }
    else { if (t > 12.9 && t < 14.95) { focus.push(['weightlifter', hd3, H3.root]); } fd = cam.position.distanceTo(hd3); }
    return { focus, fd };
  }
  function updNest(t, cam) {
    const w = wt(t, DUR);
    sky.position.copy(cam.position); sky.visible = true; scene.background = null;
    scene.fog.color.set('#3a2616'); scene.fog.density = 0.03; scene.environmentIntensity = 0.45;
    hemi.color.set('#ffe0b8'); hemi.groundColor.set('#3a2414'); hemi.intensity = 0.5;
    placeDir(key, Xp(-2, 4, 6), Xp(0, -1.4, 0)); key.intensity = 2.6; key.color.set('#ffd2a0');
    Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 30 }); key.shadow.camera.updateProjectionMatrix();
    fill.intensity = 0.3; pt.position.copy(Xp(-1.3, -1.6, 0.6)); pt.intensity = 2.5;
    // ants walk the tunnels: down with crumbs, up without
    const r = mulberry(41), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < XA.count; i++) {
      const ti = i % 3, crv = TUN[ti], down = r() < 0.6, sp = 0.09 + r() * 0.05, u0 = r();
      const u = ((u0 + (down ? 1 : -1) * w * sp) % 1 + 1) % 1;
      const p = crv.getPointAt(u), p2 = crv.getPointAt(Math.min(1, u + 0.01)), tg = p2.clone().sub(p).normalize();
      if (!down) tg.negate();
      const y = p.y - TR * 0.62, z = -depthAt(p.x, p.y - TR * 0.62) + 0.005;
      // an ant on a wall walks on the tunnel floor: heading along the tunnel in the x-y plane, seen side-on
      const heading = Math.atan2(tg.x, 0.0001) ; const pitch = -Math.atan2(tg.y, Math.abs(tg.x) + 1e-4);
      XA.userData.set(i, p.x, y, Math.max(z, -0.3) + 0.0, heading, pitch, 0.9 + r() * 0.2);
      const cp = v3(p.x + Math.sign(tg.x || 1) * 0.11, y + 0.06, Math.max(z, -0.3) + 0.0);
      m4.compose(cp, q, v3(0.035, 0.03, 0.03).multiplyScalar(down ? 1 : 0.0001)); crumbs.setMatrixAt(i, m4);
    }
    XA.instanceMatrix.needsUpdate = true; crumbs.instanceMatrix.needsUpdate = true;
    const pan = Xp(-1.3, -1.72, -0.3);
    const fd = cam.position.distanceTo(t < 29.0 ? Xp(0, -0.8, 0) : pan);
    return { focus: t > 29.05 && t < 29.4 ? [['pantry', pan, null]] : [], fd };
  }
  function updPlanet(t) {
    scene.background = new THREE.Color('#000000'); sky.visible = false; scene.fog.density = 0; scene.environmentIntensity = 0;
    hemi.intensity = 0; key.intensity = 0; fill.intensity = 0; pt.intensity = 0; glowL.intensity = 0;
    plU.uTime.value = t; plU.uG.value = 0.6 + 1.4 * smooth(ramp(t, 33.6, 34.0));
    return { focus: [['planet', O.PL.clone().add(v3(0, 20, 60)), earth]], fd: 300 };
  }

  const ALL = () => { host.root.visible = false; bcase.visible = false; phone.visible = false; ribbon.visible = false; glowL.intensity = 0; puffs.forEach((p) => { p.visible = false; }); };
  function update(t, camera) {
    const set = setOf(t);
    for (const k in SETS) SETS[k].visible = k === set;
    ALL();
    camera.updateMatrixWorld(true);
    const r = set === 'S' ? updStreet(t, camera) : set === 'M' ? updMacro(t, camera) : set === 'X' ? updNest(t, camera) : updPlanet(t, camera);
    HUD.cam = camera; HUD.t = t;
    const st = host.root.visible;
    return { subjects: [], focus: r.focus, focusDist: r.fd, actors: st ? [['you', host.root, { air: false }]] : [] };
  }

  // ================================================================ the 2D overlay (tags, the sum, counters, arrows)
  const FONT = (px) => `900 ${px}px Inter`;
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const STY = { fact: ['#14213d', '#ffd23a'], bad: ['#ff3b4e', '#ffffff'], ok: ['#1fbf6a', '#ffffff'] };
  function pillTag(g, W, x, y, text, style, s, { px = 60, sub = null, check = false } = {}) {
    if (s <= 0.002) return;
    const [bg, fg] = STY[style];
    g.save(); g.translate(x, y); g.scale(s, s);
    g.font = FONT(px); const tw = g.measureText(text).width + (check ? px * 1.0 : 0);
    const k = Math.min(1, (W - 140) / tw); g.scale(k, k);
    const h = px * 1.55 + (sub ? px * 0.62 : 0), w = tw + px * 1.1;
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
    [4.72, 5.95, 'UP TO 50× ITS WEIGHT', 'ok', { check: true, sub: 'SOME ANT SPECIES' }],
    [6.73, 7.35, '1 ANT ≈ 3 mg', 'fact'],
    [8.3, 9.3, 'ME ≈ 70 kg', 'fact'],
    [13.24, 15.3, 'AT 10×: ≈ 2,300,000 ANTS', 'bad', { sub: 'MOST ANTS LIFT 10–50× THEIR WEIGHT' }],
    [15.9, 16.4, '+1 cm', 'ok', { px: 80 }],
    [17.25, 18.55, 'TUG OF WAR', 'bad', { sub: 'MOST ANTS PULL DIFFERENT WAYS', y: 0.6 }],
    [22.91, 23.9, 'ANTS FOLLOW SCENT TRAILS', 'ok', { check: true }],
    [26.14, 27.4, 'THEIR NEST', 'fact'],
    [28.51, 29.6, 'ANTS CARRY FOOD HOME', 'ok', { check: true }],
    [31.27, 32.05, 'YOU = FOOD?', 'bad', { px: 76 }],
    [33.01, 34.45, '≈ 20,000,000,000,000,000 ANTS', 'fact', { sub: '20 QUADRILLION · PNAS 2022' }],
    [35.59, 36.95, '≈ 2.5 MILLION ANTS PER PERSON', 'ok', { check: true }],
    [38.4, 38.98, "(THEY'RE NOT YOURS)", 'bad', { px: 52, y: 0.13 }],
  ];
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  function panel(g, x, y, w, h) { g.save(); g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 24; g.shadowOffsetY = 10; rr(g, x, y, w, h, 40); g.fillStyle = 'rgba(20,33,61,0.93)'; g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.stroke(); g.restore(); }
  function arrow(g, a, b, col, s) { const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy); if (L < 10) return; const ux = dx / L, uy = dy / L; g.save(); g.globalAlpha = s; g.lineCap = 'round'; g.strokeStyle = '#ffffff'; g.lineWidth = 26; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x - ux * 30, b.y - uy * 30); g.stroke(); g.strokeStyle = col; g.lineWidth = 15; g.stroke();
    g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(b.x + ux * 10, b.y + uy * 10); g.lineTo(b.x - ux * 42 - uy * 30, b.y - uy * 42 + ux * 30); g.lineTo(b.x - ux * 42 + uy * 30, b.y - uy * 42 - ux * 30); g.closePath(); g.stroke(); g.fill(); g.restore(); }
  function overlay(g, t, W, H) {
    const Y = H * 0.265;
    if (t < 3.5) {   // the cartoon label
      const a = 1 - smooth(ramp(t, 3.2, 3.5)); g.save(); g.globalAlpha = a; g.font = FONT(30); const s = 'CARTOON MATHS. REAL ANT FACTS.'; const tw = g.measureText(s).width;
      rr(g, 36, 676, tw + 44, 56, 28); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fill(); g.fillStyle = '#ffd23a'; g.textBaseline = 'middle'; g.fillText(s, 58, 705); g.restore();
    }
    for (const [t0, t1, text, sty, o] of TAGS) {
      if (t < t0 || t > t1 + 0.2) continue;
      pillTag(g, W, W / 2, o && o.y ? H * o.y : Y, text, sty, pop(t, t0) * (1 - smooth(ramp(t, t1, t1 + 0.2))), o || {});
    }
    // the sum: 70 kg / 150 mg ~ 466,667 ants (best case)
    if (t >= 9.6 && t < 12.2) {
      const a = smooth(ramp(t, 9.6, 9.8)) * (1 - smooth(ramp(t, 12.0, 12.2)));
      g.save(); g.globalAlpha = a; const x = 90, y = 290, w = W - 180, h = 460; panel(g, x, y, w, h);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#ffffff'; g.font = FONT(66); g.fillText('70 kg', W / 2, y + 75);
      if (t >= 9.85) { g.globalAlpha = a * smooth(ramp(t, 9.85, 10.05)); g.fillText('÷ 150 mg', W / 2, y + 150); g.font = FONT(30); g.fillStyle = '#9fb3d9'; g.fillText('(1 ANT LIFTS 3 mg × 50)', W / 2, y + 200); g.globalAlpha = a; }
      if (t >= 10.2) { g.fillStyle = '#ffffff'; g.fillRect(x + 80, y + 232, (w - 160) * smooth(ramp(t, 10.2, 10.4)), 8); }
      if (t >= 10.5) { const n = Math.min(466667, 466667 * smooth(ramp(t, 10.5, 11.05))); g.fillStyle = '#ffd23a'; g.font = FONT(76); g.fillText(`≈ ${fmt(n)} ANTS`, W / 2, y + 305); }
      if (t >= 11.3) { const s = pop(t, 11.3, 0.3); g.save(); g.translate(W / 2, y + 395); g.rotate(-0.05); g.scale(s, s); g.font = FONT(46); const tw = g.measureText('HALF A MILLION · BEST CASE').width + 50; rr(g, -tw / 2, -36, tw, 72, 20); g.fillStyle = '#1fbf6a'; g.fill(); g.fillStyle = '#ffffff'; g.fillText('HALF A MILLION · BEST CASE', 0, 3); g.restore(); }
      g.restore();
    }
    // tug of war arrows: from the carpet out, six ways
    if (HUD.cam && HUD.tug.length && t >= 17.25 && t < 20.5) {
      const s = smooth(ramp(t, 17.25, 17.5)) * (1 - smooth(ramp(t, 20.2, 20.5)));
      const P = (p) => { const q = p.clone().project(HUD.cam); return { x: (q.x * 0.5 + 0.5) * W, y: (-q.y * 0.5 + 0.5) * H }; };
      HUD.tug.forEach(([a, b], i) => { const wv = 0.92 + 0.08 * Math.sin(t * 10 + i * 1.7); const bb = a.clone().lerp(b, wv); arrow(g, P(a), P(bb), ['#ff3b4e', '#ffd23a', '#2f7cf6', '#1fbf6a', '#ff8a1f', '#b06bff'][i], s); });
    }
    // spin counter
    if (t >= 18.6 && t < 20.6) {
      const spins = Math.max(0, Math.floor((spinYaw(t) - YAW0 + 0.3) / (Math.PI * 2) * 2) / 2);
      const a = smooth(ramp(t, 18.6, 18.8)) * (1 - smooth(ramp(t, 20.4, 20.6)));
      const n = t < 19.3 ? 0 : t < 20.01 ? 1 : 2; void spins;
      g.save(); g.globalAlpha = a; g.font = FONT(54); g.textAlign = 'center'; g.textBaseline = 'middle'; const s = `SPINS: ${n}`; const tw = g.measureText(s).width + 70;
      const sc = 1 + 0.25 * (pulse(t, 19.3, 0.12) + pulse(t, 20.01, 0.12)); g.translate(W / 2, Y); g.scale(sc, sc);
      rr(g, -tw / 2, -46, tw, 92, 46); g.fillStyle = '#14213d'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#ffd23a'; g.fillText(s, 0, 4); g.restore();
    }
  }

  scene.updateMatrixWorld(true);
  return {
    scene, camRaw, update, overlay,
    exposure: (t) => { const s = setOf(t); const smell = t >= 22.54 && t < J.WT ? smooth(ramp(t, 22.54, 22.85)) * (1 - smooth(ramp(t, 26.3, 26.8))) : 0; return s === 'PL' ? 1.1 : s === 'X' ? 1.05 : lerp(1.0, 0.9, smell); },
    bloom: (t) => { const s = setOf(t); const smell = t >= 22.54 && t < J.WT ? 1 : 0; return s === 'PL' ? [0.9, 0.6, 0.5] : smell ? [0.55, 0.9, 0.6] : [1.4, 0.35, 0.5]; },
    post: (t) => {
      const s = setOf(t);
      const ap = s === 'PL' ? 0 : s === 'M' ? 0.0035 : s === 'X' ? 0.0012 : (t > 16.6 && t < 20.5) || (t > 22.6 && t < 23.5) || (t > 35.1 && t < J.SI) ? 0.0004 : t > 23.8 && t < 25.5 ? 0.003 : 0.0014;
      return { thermal: 0, warp: 0, glare: 0, sat: 1.0, aperture: ap };
    },
    vignette: 0.2,
    title: { lines: ['HOW MANY ANTS', 'WOULD IT TAKE', 'TO CARRY YOU?'], hi: ['ANTS', 'CARRY', 'YOU?'], hold: 2.2, out: 0.4 },
    cta: { lines: ['WHAT SHOULD I', 'TRY NEXT? 👇'], t0: 39.0, t1: DUR - 0.3 },
    hilite: new Set(['ANTS', 'GENIUS', 'WORK', '50', 'WEIGHT', 'THREE', 'MILLIGRAMS', '70', 'KILOS', 'HALF', 'MILLION', 'EASY', 'TWO', 'WEIGHTLIFTER', 'LIFT-OFF', 'PROBLEM', 'DIFFERENT', 'SPINNING', 'MAPS', 'SMELLS', 'NEST', 'FOOD', 'LUNCH', 'PASSENGER', '20', 'QUADRILLION', 'EARTH', 'HUMAN', 'EXIST', 'STILL']),
  };
}
