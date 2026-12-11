// "What If You Could Move Rock With Your Mind?" Episode 15 of the Big-Brain What If?, in the realistic look.
// The host (the creator's own 3D character, look unchanged) is the confident half-right "big brain", who moves rock
// with his mind to build a house in five seconds. Our own "rock powers": no beams, no stances, no names from any show.
// Rock just obeys: it cracks free, dust falls off it, and it hovers. A grumpy boulder with a face is the co-star;
// the neighbour's garden gnome survives everything.
// Five places, joined only by whips, one white flash and one dark push-through (no hard cuts):
//   P  the empty plot next to the mint-and-coral house: the stone house, the hole, the hedge, the pillar; the seesaw
//      stands further down the same street
//   G  a desert with a generic stone pyramid; a castle on a green hill (one whip-pan between them)
//   S  space: the Earth, its tidal bulge (hugely exaggerated, labelled) and the Moon
//   Q  a giant quarry: terraces, diggers, dump trucks, a muddy river beside it
// No logos, brands, flags or company names. Everything is a pure function of t.
//
// time map (events.json: your approved voice A, 48.81 s, loops)
//   0.00 P  frame 1: you raise a hand; the boulder cracks out and hovers; blocks fly from the ground into a house ...
//   6.71 P  whip: four blocks stack one per beat; weight arrows press down; HALF RIGHT ............................
//   9.19 G  whip: the pyramid ............................................. whip-pan 10.02: the castle on its hill ..
//  11.47 P  whip: you; three props pop and get a red cross each (bricks, hard hat, the bill) ......................
//  14.37 P  whip: PROBLEM 1: the seesaw: two stacked cars against one 1 m granite cube; the cars go up; it balances
//  18.52 P  whip: you push the cube with your mind; you fly backwards into the hedge ..............................
//  20.55 P  whip: PROBLEM 2: slabs rip out of the ground; pull back: the hole; the house tilts into it ............
//  26.28 P  whip: PROBLEM 3: a pillar of ground lifts you past the roofline; "Wait."; crane up into the sky .... white
//  32.65 S  space: PLOT TWIST: the Moon; the Earth's surface bulges toward it; twice a day .................... dark
//  35.51 P  you on your pillar: a ruler beside your trainers; the ground rises 30 cm and falls; you shrug .........
//  40.68 Q  whip: the quarry: diggers, trucks; the muddy river ...................................................
//  46.34 P  whip: the house stands: the door is on the roof, the gnome on top; "Okay... watch this." .... whip 48.5 = frame 1
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, lerp, smooth, ramp, mulberry, std, mesh, noOcclude, clamp, canvasTex, woodTex } from './core.js';
import { makeHuman, exprAt, PRESETS } from './human.js';
import { makeLeafyTree, skyDome, clapTex, shingleTex, makeBungalow, makeCar, makeMailbox } from './town.js';

// ---------------------------------------------------------------- timeline
const J = { WL: 6.71, G: 9.19, CA: 10.02, BK: 11.47, P1: 14.37, PU: 18.52, P2: 20.55, P3: 26.28, SP: 32.65, RU: 35.51, QU: 40.68, END: 46.34, LP: 48.5 };
const SJ = [
  { t: J.WL, kind: 'whip', dir: 0 },                // your face -> the stack
  { t: J.G, kind: 'whip', dir: 0 },                 // the stack -> the pyramid
  { t: J.CA, kind: 'whip', dir: 0 },                // the pyramid -> the castle
  { t: J.BK, kind: 'whip', dir: 0 },                // the castle -> you and the props
  { t: J.P1, kind: 'whip', dir: 0 },                // the bill -> the seesaw
  { t: J.PU, kind: 'whip', dir: 0 },                // the seesaw -> the push
  { t: J.P2, kind: 'whip', dir: Math.PI / 2 },      // the hedge -> the slabs
  { t: J.P3, kind: 'whip', dir: 0 },                // the house -> you on the plot
  { t: J.SP, kind: 'white', pre: 0.22, post: 0.3 }, // the sky -> space
  { t: J.RU, kind: 'dark', pre: 0.2, post: 0.28 },  // into the Earth -> you on your pillar
  { t: J.QU, kind: 'whip', dir: 0 },                // your shrug -> the quarry
  { t: J.END, kind: 'whip', dir: 0 },               // the river -> the finished house
  { t: J.LP, kind: 'whip', dir: 0 },                // "watch this" -> frame 1 (the loop)
];
export const JOINS = [];
// every visible change, for the pace gate (kit/antigravity/tools/pace_check.py): nothing may stand still for more than 1.5 s
export const BEATS = [
  [0.0, 'frame 1: you, hand rising; the ground cracks; title'], [0.48, 'the boulder cracks free'], [1.1, 'it hovers; dust falls'], [1.6, 'it opens its eyes: grumpy'], [2.1, 'it rises higher'], [2.8, 'pull back'],
  [3.54, 'blocks fly out of the ground'], [4.1, 'the walls rise'], [4.96, 'tag: 5 SECONDS'], [5.35, 'the roof slab slams down'], [5.5, 'the door lands... on the roof'], [6.06, 'push in: "Genius." proud chin'],
  [6.71, 'whip: the stack'], [6.85, 'block 1 slams'], [7.25, 'block 2'], [7.74, 'block 3'], [8.03, 'tag: HALF RIGHT'], [8.1, 'weight arrows press down'], [8.45, 'block 4'],
  [9.19, 'whip: the pyramid'], [9.6, 'the camera rises'], [10.02, 'whip-pan: the castle'], [10.78, 'tag: STILL STANDING'],
  [11.47, 'whip: you; bricks pop'], [11.85, '✘ on the bricks'], [12.5, 'a hard hat pops'], [12.86, '✘ on the hat'], [13.62, 'the bill pops'], [13.86, '✘ on the bill'],
  [14.37, 'whip: the seesaw, the stacked cars'], [14.45, 'tag: PROBLEM 1'], [14.9, 'the cube appears above'], [15.41, 'it drops: the cars go up'], [16.0, 'it swings'], [16.35, 'tag: 2.7 TONNES'], [17.0, 'it settles level'], [17.48, 'the cars bounce'], [18.0, 'the gnome on the cars'],
  [18.52, 'whip: you and the cube'], [18.9, 'you push'], [19.3, 'you fly backwards; tag'], [19.99, 'into the hedge'],
  [20.55, 'whip: PROBLEM 2'], [20.9, 'a slab rips out'], [21.3, 'another'], [21.8, 'another'], [22.47, 'pull back: the hole; tag'],
  [23.47, 'the boulder in the hole: deadpan'], [24.44, 'pan to the house'], [24.9, 'it starts to tilt'], [25.6, 'it leans in; the gnome stays upright'],
  [26.28, 'whip: you on the plot'], [26.35, 'tag: PROBLEM 3'], [27.33, 'the ground under you rises'], [27.85, 'up past the roofline'], [28.79, 'the pillar stops'],
  [29.37, '"Wait." push in'], [29.9, 'the boulder looks up'], [30.4, 'crane up'], [31.6, 'into the sky'],
  [32.65, 'white: space, the Earth'], [32.73, 'tag: PLOT TWIST'], [33.89, 'the Moon slides in'], [34.0, 'the bulge rises; tag'], [34.75, 'the Earth turns: twice a day'],
  [35.51, 'dark: your trainers and the ruler'], [36.37, 'the ground rises'], [37.25, 'it climbs the ruler'], [38.41, 'tag: 30 CM'], [39.3, 'it falls back'], [39.58, 'tilt up to you'], [40.04, 'you shrug'],
  [40.68, 'whip: the quarry'], [41.4, 'diggers dig'], [42.0, 'trucks drive'], [42.65, 'the camera sweeps'], [43.47, 'tag: BILLIONS OF TONNES'], [44.3, 'a bucket dumps'], [45.05, 'pan to the river; tag'],
  [46.34, 'whip: the house; the door on the roof'], [46.62, '"genius" proud chin'], [47.35, 'you raise a hand at the boulder'], [47.6, 'comment prompt'], [48.06, 'push in'], [48.5, 'whip to frame 1'],
];

const O = { P: v3(0, 0, 0), G: v3(400, 0, 0), S: v3(800, 0, 0), Q: v3(1200, 0, 0) };
const setOf = (t) => t >= J.G && t < J.BK ? 'G' : t >= J.SP && t < J.RU ? 'S' : t >= J.QU && t < J.END ? 'Q' : 'P';
const D2R = Math.PI / 180;
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
const at = (k, x, y, z) => O[k].clone().add(v3(x, y, z));

// ---------------------------------------------------------------- P: the plot
const ROADZ = 15;
const HP = v3(10.6, 0, 6.4);                            // you on the plot (facing the street, +z)
const HC = v3(6.4, 0, 1.5), HR = 2.75, HDEP = 2.2;      // the hole: centre, final radius, depth
const SH = { x0: 10.3, x1: 15.3, z0: -1.0, z1: 3.0 };   // the stone house walls (outer box)
const GP = v3(9.55, 0, 3.75);                           // the four-block stack (n1)
const GN = v3(6.05, 0, 3.85);                           // the gnome's spot (ends up on its own little column in the hole)
const PUSHP = v3(15.75, 0, 6.7), CUBEP = v3(14.3, 1.05, 6.7);   // the push (n5): you, facing -x; the cube in front of you
const HEDGE = { x: 17.35, z0: -1.5, z1: 8.6, h: 1.1, w: 0.9 };
const SS = v3(-40, 0, 5.5);                             // the seesaw (n4), further down the street
const PIL = 6.0;                                        // the pillar's height (n8)
const holeR = (t) => t < 3.5 ? 0 : t < J.P2 ? 1.5 * smooth(ramp(t, 3.5, 5.4)) : t < J.END ? lerp(1.5, HR, smooth(ramp(t, 20.7, 22.6))) : HR;
const pilH = (t) => t < J.P3 ? 0 : t < J.QU ? PIL * smooth(ramp(t, 27.3, 28.8)) + (t >= J.RU ? 0.3 * Math.sin(Math.PI * smooth(ramp(t, 36.2, 39.6))) : 0) : 0;
const tiltA = (t) => t >= 24.8 && t < J.P3 ? 10.5 * D2R * smooth(ramp(t, 24.85, 25.75)) - 0.6 * D2R * Math.sin((t - 25.75) * 9) * Math.exp(-(t - 25.75) * 3) * (t > 25.75 ? 1 : 0) : (t >= J.P3 && t < J.QU) || t >= J.END ? 10.5 * D2R : 0;
// G: the pyramid and the castle
const PYR = v3(0, 0, -42), CAS = v3(130, 0, -30), HILL = 4.6;
// S: space
const EARTH_R = 6, MOON = v3(-4, 9.5, -6);
// Q: the quarry
const QR = 30, QSTEP = 4, QDROP = 2.5, RIV = { z0: 44, z1: 54 };
const qH = (x, z) => { const r = Math.hypot(x, z); let h = 0; if (r < QR) h = -QDROP * Math.min(6, Math.ceil((QR - r) / QSTEP)); if (z > RIV.z0 - 2 && z < RIV.z1 + 2) { const u = clamp(Math.min(z - (RIV.z0 - 2), RIV.z1 + 2 - z) / 2, 0, 1); h = Math.min(h, -1.4 * smooth(u)); } return h; };
const QYOU = v3(-5.2, 0, 33.6);

// ---------------------------------------------------------------- textures
const softTex = (inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.35)') => canvasTex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, inner); gr.addColorStop(0.35, mid); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
const lawnTex = (base = '#5f8a34', rep = 14, seed = 12) => canvasTex(512, 512, (g, w, h) => { const r = mulberry(seed); g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 40000; i++) { g.fillStyle = `rgba(${70 + r() * 60},${110 + r() * 60},${30 + r() * 30},0.5)`; g.fillRect(r() * w, r() * h, 1, 3); } }, { repeat: [rep, rep] });
const concTex = (rep = [2, 6], base = '#b8b4aa', seed = 3) => canvasTex(256, 256, (g, w, h) => { const r = mulberry(seed); g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${0.06 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); } }, { repeat: rep });
const roadTex = () => canvasTex(512, 128, (g, w, h) => { const r = mulberry(4); g.fillStyle = '#4a4a4e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(255,255,255,${0.05 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); } g.fillStyle = '#f0e6c0'; for (let x = 0; x < w; x += 64) g.fillRect(x, h / 2 - 2, 36, 4); }, { repeat: [16, 1] });
const soilTex = (rep = [3, 3], base = '#7a5a3a', seed = 14) => canvasTex(512, 512, (g, w, h) => { const r = mulberry(seed); g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 22000; i++) { const k = r(); g.fillStyle = `rgba(${60 + k * 70},${40 + k * 50},${25 + k * 30},0.4)`; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 2); } for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(150,140,130,${0.4 + r() * 0.3})`; g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 6, 2 + r() * 4, r() * 3, 0, 7); g.fill(); } }, { repeat: rep });
const graniteTex = (seed = 21, base = '#8e8c88', rep = [1, 1]) => canvasTex(512, 512, (g, w, h) => { const r = mulberry(seed); g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++) { const k = r(); g.fillStyle = k < 0.45 ? `rgba(40,38,36,${0.25 + r() * 0.35})` : k < 0.8 ? `rgba(230,226,220,${0.25 + r() * 0.3})` : `rgba(180,140,120,${0.3 + r() * 0.3})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); } g.strokeStyle = 'rgba(40,36,32,0.35)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 120; y += (r() - 0.5) * 120; g.lineTo(x, y); } g.stroke(); } }, { repeat: rep });
// the hole's walls: soil, then gravel, then grey rock (the layers)
const strataTex = canvasTex(1024, 256, (g, w, h) => { const r = mulberry(31); const L = [[0, 0.08, '#4e7a2c'], [0.08, 0.42, '#6e4e30'], [0.42, 0.62, '#9a7a56'], [0.62, 1.0, '#7c7a76']]; for (const [a, b, c] of L) { g.fillStyle = c; g.fillRect(0, a * h, w, (b - a) * h + 1); } for (let i = 0; i < 16000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '30,24,18' : '220,210,190'},${0.12 * r()})`; g.fillRect(r() * w, r() * h, 2 + r() * 4, 2); } for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(170,165,155,${0.5 + r() * 0.4})`; g.beginPath(); g.ellipse(r() * w, (0.45 + r() * 0.55) * h, 4 + r() * 9, 3 + r() * 6, 0, 0, 7); g.fill(); } }, { repeat: [3, 1] });
const sandTex = () => canvasTex(512, 512, (g, w, h) => { const r = mulberry(44); g.fillStyle = '#dcb77a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 30000; i++) { g.fillStyle = `rgba(${170 + r() * 70},${130 + r() * 60},${80 + r() * 40},0.35)`; g.fillRect(r() * w, r() * h, 2, 1); } }, { repeat: [40, 40] });
const blockTex = (base, seed, rows = 8, cols = 4) => canvasTex(512, 512, (g, w, h) => { const r = mulberry(seed); g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 16000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,30,20' : '255,245,225'},${0.12 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); } g.strokeStyle = 'rgba(60,45,30,0.55)'; g.lineWidth = 4; for (let y = 0; y <= rows; y++) { g.beginPath(); g.moveTo(0, y * h / rows); g.lineTo(w, y * h / rows); g.stroke(); for (let x = 0; x < cols; x++) { const xx = (x + (y % 2) * 0.5) * w / cols; g.beginPath(); g.moveTo(xx, y * h / rows); g.lineTo(xx, (y + 1) * h / rows); g.stroke(); } } });
const earthTex = canvasTex(1024, 512, (g, w, h) => { const r = mulberry(77); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a5aa8'); gr.addColorStop(0.5, '#1f6ab8'); gr.addColorStop(1, '#2a5aa8'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 14; i++) { const cx = r() * w, cy = h * (0.18 + r() * 0.64), s = 40 + r() * 110; g.fillStyle = r() < 0.6 ? '#5f8a3e' : '#b89a62'; g.beginPath(); for (let k = 0; k <= 18; k++) { const a = k / 18 * Math.PI * 2, rr = s * (0.6 + r() * 0.5); g.lineTo(cx + Math.cos(a) * rr * 1.3, cy + Math.sin(a) * rr * 0.7); } g.fill(); }
  g.fillStyle = '#f4f8ff'; g.fillRect(0, 0, w, 26); g.fillRect(0, h - 26, w, 26);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.35})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 60, 4 + r() * 8, (r() - 0.5) * 0.4, 0, 7); g.fill(); } });
const moonTex = canvasTex(512, 256, (g, w, h) => { const r = mulberry(5); g.fillStyle = '#b8b6b0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, s = 3 + r() * 22; g.fillStyle = `rgba(90,88,84,${0.25 + r() * 0.3})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.strokeStyle = 'rgba(230,228,222,0.35)'; g.lineWidth = 2; g.beginPath(); g.arc(x + 1, y + 1, s, 0, 7); g.stroke(); } });
const riverTex = canvasTex(256, 256, (g, w, h) => { const r = mulberry(8); g.fillStyle = '#6a7a78'; g.fillRect(0, 0, w, h); for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '200,190,160' : '80,70,50'},${0.2 * r()})`; g.fillRect(r() * w, r() * h, 10 + r() * 30, 2); } }, { repeat: [12, 2] });
const STY = { fact: ['#14213d', '#ffd23a'], bad: ['#ff3b4e', '#ffffff'], ok: ['#1fbf6a', '#ffffff'], sun: ['#f5a623', '#14213d'] };

// ---------------------------------------------------------------- helpers
function liveTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; let k0 = ''; return { tex: t, set: (st) => { const k = JSON.stringify(st); if (k === k0) return; k0 = k; draw(c.getContext('2d'), w, h, st); t.needsUpdate = true; } }; }
// the boulder's face: grumpy (default), smug, wide (scared), deadpan, worried; look: -1..1 sideways; up: eyes up
function drawRockFace(g, W, H, st) {
  g.clearRect(0, 0, W, H); if (!st.on) return;
  const m = st.mood, ex = st.look || 0, up = st.up ? -16 : 0;
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#1c1a18';
  for (const s of [-1, 1]) {
    const x = W / 2 + s * 96, y = 220, r = m === 'wide' ? 54 : 44;
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y, r, r + 4, 0, 0, 7); g.fill(); g.lineWidth = 8; g.stroke();
    g.fillStyle = '#1c1a18'; g.beginPath(); g.arc(x + ex * 15, y + 6 + up, m === 'wide' ? 12 : 17, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + ex * 15 - 5, y + up, 5, 0, 7); g.fill();
    if (m === 'deadpan' || m === 'smug') { g.fillStyle = '#7d7a74'; g.fillRect(x - r - 6, y - r - 10, 2 * r + 12, r * (m === 'deadpan' ? 1.0 : 0.85) + 10); g.lineWidth = 10; g.beginPath(); g.moveTo(x - r, y - r * (m === 'deadpan' ? 0 : 0.15)); g.lineTo(x + r, y - r * (m === 'deadpan' ? 0 : 0.15)); g.stroke(); }
    g.lineWidth = 18; g.beginPath();   // the brows
    if (m === 'grumpy') { g.moveTo(x - s * 60, y - 82); g.lineTo(x + s * 36, y - 52); }
    else if (m === 'wide' || m === 'worried') { g.moveTo(x - s * 50, y - 70); g.lineTo(x + s * 40, y - 96); }
    else if (m === 'smug') { g.moveTo(x - 50, y - 70 + s * 8); g.lineTo(x + 46, y - 76 - s * 8); }
    else { g.moveTo(x - 50, y - 80); g.lineTo(x + 50, y - 80); }
    g.stroke();
  }
  g.lineWidth = 15; g.beginPath();
  if (m === 'smug') { g.moveTo(W / 2 - 70, 356); g.quadraticCurveTo(W / 2 + 10, 384, W / 2 + 80, 330); g.stroke(); }
  else if (m === 'wide') { g.fillStyle = '#4a1e14'; g.beginPath(); g.ellipse(W / 2, 366, 36, 46, 0, 0, 7); g.fill(); }
  else if (m === 'deadpan') { g.moveTo(W / 2 - 60, 360); g.lineTo(W / 2 + 60, 360); g.stroke(); }
  else if (m === 'worried') { g.moveTo(W / 2 - 70, 378); g.quadraticCurveTo(W / 2 - 35, 344, W / 2, 370); g.quadraticCurveTo(W / 2 + 35, 396, W / 2 + 70, 358); g.stroke(); }
  else { g.moveTo(W / 2 - 72, 380); g.quadraticCurveTo(W / 2, 330, W / 2 + 72, 380); g.stroke(); }   // grumpy frown
}
// a rough rock: an icosphere pushed in and out
function rockGeo(r, seed, detail = 3, flat = 0.25) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, q = mulberry(seed), v = v3();
  const bumps = []; for (let i = 0; i < 9; i++) bumps.push([v3(q() - 0.5, q() - 0.5, q() - 0.5).normalize(), (q() - 0.5) * 0.22]);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(); let k = 1; for (const [d, a] of bumps) k += a * Math.max(0, n.dot(d)) ** 3; if (n.y < -0.5) k *= 1 - flat * (-n.y - 0.5) * 2; v.copy(n).multiplyScalar(r * k); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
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

  // ---------------------------------------------------------------- sky + lights
  const SUN = v3(0.55, 0.6, 0.55).normalize();
  const sky = skyDome('#5d93d6', '#a9cdee', '#f1e6d2', SUN); sky.material.fog = false; noOcclude(sky); scene.add(sky); sky.frustumCulled = false;
  { const pm = new THREE.PMREMGenerator(renderer); const es = new THREE.Scene(); es.add(new THREE.Mesh(sky.geometry, sky.material)); const gnd = new THREE.Mesh(new THREE.CircleGeometry(800, 32), new THREE.MeshBasicMaterial({ color: '#9a9284' })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -5; es.add(gnd); scene.environment = pm.fromScene(es, 0.02, 0.1, 3000).texture; pm.dispose(); }
  const hemi = new THREE.HemisphereLight('#e8f2ff', '#a08a70', 0.7); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff0d8', 2.6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02; key.shadow.radius = 3;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#cfe0ff', 0.5); scene.add(fill, fill.target);
  const placeDir = (L, pos, tgt) => { L.position.copy(pos); L.target.position.copy(tgt); L.target.updateMatrixWorld(); };
  const frameM = std('#ffffff', { roughness: 0.45 });
  const granM = std(0xffffff, { map: graniteTex(21), roughness: 0.75 });
  const blockM = std(0xffffff, { map: graniteTex(23, '#a29e96'), roughness: 0.8 });

  // ---------------------------------------------------------------- the boulder (the co-star) and the gnome (moved between places)
  const BOULDER = new THREE.Group(); scene.add(BOULDER);
  const BROCK = mesh(BOULDER, rockGeo(0.62, 3), std(0xffffff, { map: graniteTex(25, '#8a8680'), roughness: 0.8 }), [0, 0, 0]); BROCK.name = 'boulder';
  const rfLT = liveTex(512, 512, drawRockFace);
  const RFACE = mesh(BOULDER, new THREE.PlaneGeometry(0.72, 0.72), new THREE.MeshBasicMaterial({ map: rfLT.tex, transparent: true, depthWrite: false, toneMapped: false }), [0, 0.06, 0.7], { cast: false }); RFACE.userData.noOcclude = true; RFACE.renderOrder = 3;
  const GNOME = new THREE.Group(); scene.add(GNOME);
  { mesh(GNOME, new THREE.CylinderGeometry(0.1, 0.13, 0.2, 14), std('#2f5fb0', { roughness: 0.6 }), [0, 0.1, 0]).name = 'gnome';
    mesh(GNOME, new THREE.SphereGeometry(0.075, 16, 12), std('#f2c8a0', { roughness: 0.6 }), [0, 0.26, 0]).name = 'gnome';
    mesh(GNOME, new THREE.ConeGeometry(0.075, 0.16, 14), std('#ffffff', { roughness: 0.8 }), [0, 0.2, 0.04]).rotation.x = Math.PI;
    mesh(GNOME, new THREE.ConeGeometry(0.085, 0.24, 16), std('#d8342a', { roughness: 0.6 }), [0, 0.42, 0]).name = 'gnome';
    mesh(GNOME, new THREE.SphereGeometry(0.02, 8, 6), std('#e89a80'), [0, 0.26, 0.075]);
    for (const s of [-1, 1]) mesh(GNOME, new THREE.SphereGeometry(0.012, 8, 6), std('#1a1a1a'), [s * 0.03, 0.285, 0.066]); }
  GNOME.traverse((o) => { if (o.isMesh) o.userData.noOcclude = true; });
  const CUBE = new THREE.Group(); scene.add(CUBE);
  mesh(CUBE, new RoundedBoxGeometry(1, 1, 1, 3, 0.04), granM, [0, 0, 0]).name = 'granite cube';
  // little stones that fly when rock cracks free, and dust puffs
  const CHIPS = []; { const q = mulberry(61); for (let i = 0; i < 24; i++) { const c = mesh(scene, rockGeo(0.05 + q() * 0.07, 100 + i, 1, 0), std('#7a6a58', { roughness: 0.9 }), [0, -50, 0], { cast: false }); c.userData.noOcclude = true; c.userData.d = v3(q() - 0.5, 0.6 + q(), q() - 0.5).normalize().multiplyScalar(2.5 + q() * 3); CHIPS.push(c); } }
  const DUST = []; for (let i = 0; i < 10; i++) { const d = mesh(scene, new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sTex, color: '#c8b89a', transparent: true, depthWrite: false, opacity: 0 }), [0, -50, 0], { cast: false }); noOcclude(d); DUST.push(d); }
  // bursts: [time, centre (world), spread]
  const BURSTS = [[0.48, at('P', 12.15, 0.1, 5.9), 1], [15.41, at('P', SS.x - 2.6, 1.0, SS.z), 1.2], [20.9, at('P', HC.x - 1.2, 0, HC.z + 1.0), 1.4], [21.3, at('P', HC.x + 1.4, 0, HC.z - 0.6), 1.4], [21.8, at('P', HC.x, 0, HC.z - 1.6), 1.4], [27.33, at('P', HP.x, 0.1, HP.z), 1.3], [5.35, at('P', 12.8, 2.6, 1.0), 1.2]];

  // ================================================================ P: the plot, the street, the house
  const PG = mk('P');
  // the lawn, with a round hole cut where the pit will be; the cover ring shrinks as the hole grows
  const lawnM = std(0xffffff, { map: lawnTex('#5f8a34', 1, 12), roughness: 0.95 }); lawnM.map.repeat.set(1 / 4.33, 1 / 4.33);
  { const sh = new THREE.Shape(); sh.moveTo(-130, -110); sh.lineTo(130, -110); sh.lineTo(130, 110); sh.lineTo(-130, 110); sh.closePath();
    const hl = new THREE.Path(); hl.absarc(HC.x, -HC.z, HR + 0.005, 0, Math.PI * 2, true); sh.holes.push(hl);
    const lawn = mesh(PG, new THREE.ShapeGeometry(sh, 64).rotateX(-Math.PI / 2), lawnM, [0, 0, 0], { cast: false }); lawn.userData.ground = true; lawn.name = 'lawn'; }
  const coverM = std(0xffffff, { map: lawnTex('#5f8a34', 1, 12), roughness: 0.95 }); coverM.map.repeat.set(2 * HR / 4.33, 2 * HR / 4.33);
  const COVER = mesh(PG, new THREE.RingGeometry(0.001, HR + 0.02, 64), coverM, [HC.x, 0.002, HC.z], { cast: false }); COVER.rotation.x = -Math.PI / 2; COVER.userData.ground = true; COVER.name = 'lawn';
  let coverR = -1; const setCover = (r) => { if (Math.abs(r - coverR) < 0.004) return; coverR = r; COVER.geometry.dispose(); COVER.geometry = new THREE.RingGeometry(Math.max(0.001, r), HR + 0.02, 64, 1); };
  const HWALL = mesh(PG, new THREE.CylinderGeometry(1, 1, HDEP, 48, 1, true), std(0xffffff, { map: strataTex, roughness: 0.95, side: THREE.BackSide }), [HC.x, -HDEP / 2, HC.z], { cast: false }); HWALL.name = 'hole wall';
  HWALL.material.map.wrapS = THREE.RepeatWrapping;
  const HBOT = mesh(PG, new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), std(0xffffff, { map: soilTex([2, 2], '#6a5a48', 15), roughness: 0.95 }), [HC.x, -HDEP, HC.z], { cast: false }); HBOT.userData.ground = true; HBOT.name = 'hole floor';
  const GCOL = new THREE.Group(); GCOL.position.copy(GN); PG.add(GCOL);   // the gnome's column, left standing in the hole
  { mesh(GCOL, new THREE.CylinderGeometry(0.26, 0.34, HDEP, 16, 1, true), std(0xffffff, { map: strataTex, roughness: 0.95 }), [0, -HDEP / 2, 0], { cast: false }).name = 'gnome column';
    const top = mesh(GCOL, new THREE.CircleGeometry(0.26, 16).rotateX(-Math.PI / 2), std(0xffffff, { map: lawnTex('#5f8a34', 1, 13), roughness: 0.95 }), [0, 0.004, 0], { cast: false }); top.userData.ground = true; }
  mesh(PG, new THREE.PlaneGeometry(260, 5).rotateX(-Math.PI / 2), std(0xffffff, { map: roadTex(), roughness: 0.9 }), [0, 0.006, ROADZ], { cast: false }).name = 'road';
  mesh(PG, new THREE.PlaneGeometry(260, 1.6).rotateX(-Math.PI / 2), std(0xffffff, { map: concTex([60, 1]), roughness: 0.85 }), [0, 0.012, ROADZ - 3.3], { cast: false });
  const plot = mesh(PG, new THREE.PlaneGeometry(7.6, 10.6).rotateX(-Math.PI / 2), std(0xffffff, { map: soilTex([2, 3]), roughness: 0.95 }), [13.0, 0.008, 3.3], { cast: false }); plot.userData.ground = true; plot.name = 'plot';
  mesh(PG, new THREE.PlaneGeometry(1.2, 8.0).rotateX(-Math.PI / 2), std(0xffffff, { map: concTex([1, 5]), roughness: 0.85 }), [0.5, 0.01, 7.6], { cast: false });
  // the mint-and-coral house (it tips toward the hole, hinged on its right edge)
  const HOUSE = new THREE.Group(); HOUSE.position.set(3.5, 0, 0); PG.add(HOUSE);
  { const hb = new THREE.Group(); hb.position.set(-3.5, 0, 0); HOUSE.add(hb);
    const clapM = std(0xffffff, { map: clapTex('#8fd6c0', 77), roughness: 0.85 });
    mesh(hb, new THREE.BoxGeometry(7.0, 3.0, 6.0), clapM, [0, 1.9, 0]).name = 'house';
    mesh(hb, new THREE.BoxGeometry(7.1, 0.4, 6.1), std('#8a7a6a', { roughness: 0.95 }), [0, 0.2, 0]);
    for (const x of [-2.2, 2.2]) { mesh(hb, new THREE.BoxGeometry(1.2, 1.1, 0.06), std('#dff2ff', { roughness: 0.1, metalness: 0.2 }), [x, 2.0, 3.0]); mesh(hb, new THREE.BoxGeometry(1.32, 1.22, 0.04), frameM, [x, 2.0, 2.99]); }
    mesh(hb, new THREE.BoxGeometry(1.0, 2.1, 0.06), std('#e0785e', { roughness: 0.6 }), [0.5, 1.45, 3.02]);
    mesh(hb, new THREE.BoxGeometry(1.6, 0.16, 0.7), std('#b8b0a2', { roughness: 0.9 }), [0.5, 0.08, 3.35]).name = 'step';
    const sh = new THREE.Shape(); sh.moveTo(-3.5, 0); sh.lineTo(3.5, 0); sh.lineTo(0, 1.8); sh.closePath();
    const rg = new THREE.ExtrudeGeometry(sh, { depth: 7.6, bevelEnabled: false }); rg.translate(0, 0, -3.8); rg.rotateY(Math.PI / 2);
    mesh(hb, rg, std(0xffffff, { map: shingleTex('#6a4e44', 9), roughness: 0.85 }), [0, 3.4, 0]).name = 'roof'; }
  { const mb = makeMailbox(); mb.position.set(-0.6, 0, ROADZ - 4.3); PG.add(mb); }
  // the neighbourhood
  { const q = mulberry(8); const PAST = ['#ffc98a', '#c7b3f0', '#ffd6e0', '#9ccff5', '#ffe08a', '#b9e48f', '#ff9f8f'];
    let k = 0; for (let ix = -7; ix <= 8; ix++) for (const z of [-14, 0, 29, 41]) { const x = ix * 12 + (z % 7); if (z === 0 && x > -8 && x < 22) continue; const b = makeBungalow(q, { color: PAST[k++ % PAST.length] }); b.position.set(x, 0, z); if (z > ROADZ) b.rotation.y = Math.PI; PG.add(b); }
    for (let i = 0; i < 70; i++) { const tr = makeLeafyTree(q, 0.9 + q() * 0.5); const x = -90 + q() * 190, z = -40 + q() * 100; if (Math.abs(z - ROADZ) < 4 || (x > -8 && x < 22 && z > -5 && z < 24) || (Math.abs(x - SS.x) < 9 && z > -4 && z < 24) || (z > 1 && z < 12)) continue; tr.position.set(x, 0, z); PG.add(tr); } }
  { const c1 = makeCar('#9ccff5'); c1.position.set(-8, 0, ROADZ + 1.2); PG.add(c1); }
  const PCLOUDS = []; { const q = mulberry(41); for (let i = 0; i < 26; i++) { const c = mesh(PG, new THREE.PlaneGeometry(1, 0.6), new THREE.MeshBasicMaterial({ map: sTex, transparent: true, depthWrite: false, opacity: 0.85, toneMapped: false }), [HP.x + (q() - 0.5) * 50, 18 + q() * 60, HP.z - 8 - q() * 30], { cast: false }); const s = 8 + q() * 14; c.scale.set(s, s * 0.7, 1); noOcclude(c); PCLOUDS.push(c); } }
  // the hedge along the plot's right edge
  const HEDGEM = mesh(PG, new RoundedBoxGeometry(HEDGE.w, HEDGE.h, HEDGE.z1 - HEDGE.z0, 3, 0.25), std(0xffffff, { map: lawnTex('#3f6e26', 3, 19), roughness: 0.9 }), [HEDGE.x, HEDGE.h / 2, (HEDGE.z0 + HEDGE.z1) / 2]); HEDGEM.name = 'hedge'; HEDGEM.userData.noOcclude = true;
  { const q = mulberry(17); for (let i = 0; i < 40; i++) { const b = mesh(PG, new THREE.IcosahedronGeometry(0.22 + q() * 0.12, 1), std('#4a7c2c', { roughness: 0.9 }), [HEDGE.x + (q() - 0.5) * 0.8, 0.85 + q() * 0.3, HEDGE.z0 + 0.3 + q() * (HEDGE.z1 - HEDGE.z0 - 0.6)], { cast: false }); b.userData.noOcclude = true; } }
  // the stone house: blocks fly out of the ground into five courses; the roof slab; the door (on the roof)
  const BLK = []; { const C = 5; for (let c = 0; c < C; c++) { const y = 0.25 + 0.5 * c;
      for (let i = 0; i < 5; i++) { const x = SH.x0 + 0.5 + i; if (!(c < 4 && i === 2)) BLK.push([x, y, SH.z1 - 0.25, 0]); BLK.push([x, y, SH.z0 + 0.25, 0]); }
      for (let i = 0; i < 3; i++) { const z = SH.z0 + 1.0 + i; BLK.push([SH.x0 + 0.25, y, z, 1]); BLK.push([SH.x1 - 0.25, y, z, 1]); } } }
  BLK.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const BLKM = new THREE.InstancedMesh(new RoundedBoxGeometry(0.98, 0.48, 0.48, 2, 0.03), blockM, BLK.length); BLKM.castShadow = true; BLKM.receiveShadow = true; PG.add(BLKM); BLKM.name = 'stone blocks';
  const BLK_T0 = 3.54, BLK_DT = 1.7 / BLK.length;
  const ROOF = mesh(PG, new RoundedBoxGeometry(5.3, 0.3, 4.3, 2, 0.04), blockM, [12.8, 2.65, 1.0]); ROOF.name = 'stone roof';
  const DOOR = new THREE.Group(); PG.add(DOOR);
  { const fm = std('#f4f0e6', { roughness: 0.5 }); for (const x of [-0.56, 0.56]) mesh(DOOR, new THREE.BoxGeometry(0.12, 2.2, 0.16), fm, [x, 1.1, 0]).name = 'door frame'; mesh(DOOR, new THREE.BoxGeometry(1.24, 0.12, 0.16), fm, [0, 2.16, 0]).name = 'door frame';
    const leaf = new THREE.Group(); leaf.position.set(-0.5, 0, 0.02); DOOR.add(leaf); leaf.rotation.y = -0.35;
    mesh(leaf, new THREE.BoxGeometry(1.0, 2.08, 0.06), std('#e0785e', { roughness: 0.6 }), [0.5, 1.04, 0]).name = 'door';
    mesh(leaf, new THREE.SphereGeometry(0.045, 10, 8), std('#d8b040', { metalness: 0.8, roughness: 0.3 }), [0.86, 1.0, 0.06]);
    mesh(DOOR, new THREE.BoxGeometry(1.3, 0.06, 0.6), std('#b8b0a2', { roughness: 0.9 }), [0, 0.03, 0.2]); }
  const DOOR_AT = v3(12.8, 2.8, 2.35);
  // the four-block stack (n1) and its weight arrows
  const STACK = []; for (let i = 0; i < 4; i++) { const b = mesh(PG, new RoundedBoxGeometry(0.8, 0.48, 0.8, 2, 0.03), blockM, [0, -40, 0]); b.name = 'stack block'; STACK.push(b); }
  const STACK_T = [6.85, 7.25, 7.74, 8.45];
  const ARROWS = []; { const am = new THREE.MeshBasicMaterial({ color: '#ff3b4e', toneMapped: false }); for (let i = 0; i < 3; i++) { const g = new THREE.Group(); PG.add(g); mesh(g, new THREE.CylinderGeometry(0.04, 0.04, 0.4, 10), am, [0, 0.38, 0], { cast: false }); mesh(g, new THREE.ConeGeometry(0.11, 0.2, 14), am, [0, 0.1, 0], { cast: false }).rotation.x = Math.PI; g.traverse((o) => { if (o.isMesh) o.userData.noOcclude = true; }); ARROWS.push(g); } }
  // the three props (n3) and their red crosses
  const PROPS = new THREE.Group(); PG.add(PROPS);
  const BRICKS = new THREE.Group(); PROPS.add(BRICKS);
  { const bm = std('#b5532e', { roughness: 0.85 }); for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - (r === 2 ? 1 : 0); i++) mesh(BRICKS, new THREE.BoxGeometry(0.2, 0.065, 0.1), bm, [-0.21 + i * 0.21 + (r % 2) * 0.1, r * 0.07, 0], { cast: false }); }
  const HAT = new THREE.Group(); PROPS.add(HAT);
  { const hm = std('#f5c400', { roughness: 0.4 }); mesh(HAT, new THREE.SphereGeometry(0.15, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), hm, [0, 0, 0], { cast: false }); mesh(HAT, new THREE.CylinderGeometry(0.2, 0.2, 0.02, 24), hm, [0, 0, 0.03], { cast: false }); mesh(HAT, new THREE.BoxGeometry(0.03, 0.04, 0.3), hm, [0, 0.14, 0], { cast: false }); }
  const billLT = liveTex(256, 360, (g, W, H) => { g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, W, H); g.fillStyle = '#1a2a4a'; g.font = '900 40px Inter'; g.textAlign = 'center'; g.fillText('BILL', W / 2, 52); g.font = '700 20px Inter'; g.textAlign = 'left'; let y = 100; for (const s of ['BRICKS', 'BUILDERS', 'CEMENT', 'CRANE', 'TEA']) { g.fillText(s, 18, y); g.textAlign = 'right'; g.fillText('$$$', W - 18, y); g.textAlign = 'left'; y += 36; } g.fillRect(18, y - 14, W - 36, 4); g.font = '900 30px Inter'; g.fillStyle = '#c0392b'; g.textAlign = 'center'; g.fillText('$$$$$$', W / 2, y + 30); });
  billLT.set({}); const BILL = mesh(PROPS, new THREE.PlaneGeometry(0.32, 0.45), new THREE.MeshStandardMaterial({ map: billLT.tex, roughness: 0.7, side: THREE.DoubleSide }), [0, 0, 0], { cast: false });
  const XM = new THREE.MeshBasicMaterial({ color: '#ff2a3e', toneMapped: false });
  const XS = [0, 1, 2].map(() => { const g = new THREE.Group(); PROPS.add(g); for (const s of [-1, 1]) { const b = mesh(g, new THREE.BoxGeometry(0.62, 0.09, 0.03), XM, [0, 0, 0], { cast: false }); b.rotation.z = s * Math.PI / 4; } return g; });
  PROPS.traverse((o) => { if (o.isMesh) o.userData.noOcclude = true; });
  const PROPAT = v3(11.35, 1.32, 7.55);
  // the slabs that rip out of the ground (n6)
  const SLABS = []; { const q = mulberry(91); for (let i = 0; i < 4; i++) { const s = mesh(PG, new RoundedBoxGeometry(1.3, 2.4, 0.55, 3, 0.1), [std(0xffffff, { map: graniteTex(40 + i, '#8a8278'), roughness: 0.85 }), std(0xffffff, { map: graniteTex(40 + i, '#8a8278'), roughness: 0.85 }), std(0xffffff, { map: soilTex([1, 1]), roughness: 0.95 }), std(0xffffff, { map: soilTex([1, 1]), roughness: 0.95 }), std(0xffffff, { map: graniteTex(44 + i, '#8a8278'), roughness: 0.85 }), std(0xffffff, { map: graniteTex(44 + i, '#8a8278'), roughness: 0.85 })], [0, -40, 0]); s.name = 'slab'; s.userData.noOcclude = true; s.userData.q = [q(), q(), q()]; SLABS.push(s); } }
  const SLAB_T = [20.9, 21.3, 21.8, 22.15];
  const SLAB_AT = [v3(-1.2, 0, 1.0), v3(1.4, 0, -0.6), v3(0, 0, -1.6), v3(-1.7, 0, -1.1)].map((v) => v.add(HC));
  // the pillar of ground (n8)
  const PILLAR = new THREE.Group(); PG.add(PILLAR);
  { const pm = std(0xffffff, { map: soilTex([1, 7], '#6e5034', 27), roughness: 0.95 }); const b = mesh(PILLAR, new THREE.BoxGeometry(1.7, 12, 1.7), [pm, pm, std(0xffffff, { map: soilTex([1, 1]), roughness: 0.95 }), pm, pm, pm], [0, -6, 0]); b.name = 'pillar';
    const top = mesh(PILLAR, new THREE.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2), std(0xffffff, { map: soilTex([1, 1]), roughness: 0.95 }), [0, 0.002, 0], { cast: false }); top.userData.ground = true; top.name = 'pillar top'; }
  // the ruler (n11): pinned where the pillar's top started, so the rising ground climbs its marks
  const rulerTex = canvasTex(64, 512, (g, w, h) => { g.fillStyle = '#f2d24a'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2010'; for (let i = 0; i <= 35; i++) { const y = h - 8 - i * (h - 16) / 35; g.fillRect(0, y - 1, i % 5 === 0 ? 34 : 18, 3); if (i % 10 === 0) { g.font = '900 20px Inter'; g.fillText(String(i), 38, y + 7); } } });
  const RULER = mesh(PG, new THREE.BoxGeometry(0.06, 0.37, 0.012), [std('#e8c840'), std('#e8c840'), std('#e8c840'), std('#e8c840'), std(0xffffff, { map: rulerTex, roughness: 0.5 }), std('#e8c840')], [11.05, PIL + 0.18, HP.z + 0.858], { cast: false }); RULER.name = 'ruler'; RULER.userData.noOcclude = true;
  const GHOST = mesh(PG, new THREE.PlaneGeometry(0.5, 0.012), new THREE.MeshBasicMaterial({ color: '#46e0ff', transparent: true, opacity: 0.9, depthTest: false, toneMapped: false }), [11.05, PIL, HP.z + 0.866], { cast: false }); GHOST.renderOrder = 6; noOcclude(GHOST);
  // the seesaw (n4): a fulcrum, a plank, two stacked cars and the cube
  const SEE = new THREE.Group(); SEE.position.copy(SS); PG.add(SEE);
  const PLANK = new THREE.Group(); PLANK.position.set(0, 1.45, 0); SEE.add(PLANK);
  { const sh = new THREE.Shape(); sh.moveTo(-0.9, 0); sh.lineTo(0.9, 0); sh.lineTo(0, 1.4); sh.closePath(); const fg = new THREE.ExtrudeGeometry(sh, { depth: 1.6, bevelEnabled: false }); fg.translate(0, 0, -0.8); mesh(SEE, fg, std('#c03a2a', { roughness: 0.5 }), [0, 0, 0]).name = 'fulcrum';
    mesh(PLANK, new THREE.BoxGeometry(6.9, 0.16, 1.9), std(0xffffff, { map: woodTex('#b07840', { planks: 3, seed: 7 }), roughness: 0.6 }), [0, 0.03, 0]).name = 'plank';
    mesh(PLANK, new THREE.BoxGeometry(2.2, 0.06, 2.0), std('#5a5e66', { metalness: 0.4, roughness: 0.5 }), [2.4, 0.14, 0]); }
  const CARS = new THREE.Group(); PLANK.add(CARS); CARS.position.set(2.4, 0.17, 0);
  { const a = makeCar('#ff9f8f'); a.rotation.y = Math.PI / 2; a.scale.setScalar(0.82); CARS.add(a); const b = makeCar('#9ccff5', 2); b.rotation.y = Math.PI / 2; b.scale.setScalar(0.82); b.position.y = 1.27; CARS.add(b); }
  const SEE_YOU = v3(SS.x - 1.55, 0, SS.z + 2.3);
  const plankA = (t) => {   // right side (the cars) down, then the cube drops: the cars go up, it swings and settles level
    const down = -Math.asin(1.45 / 3.45) + 0.01;
    if (t < 15.41) return down;
    const u = t - 15.41; return 0.34 * Math.exp(-u * 2.6) * Math.cos(u * 6.5) * (1 - Math.exp(-u * 60)) + down * Math.exp(-u * 60) + (t > 17.48 && t < 17.9 ? 0.03 * Math.sin((t - 17.48) * 15) * Math.exp(-(t - 17.48) * 6) : 0);
  };

  // ================================================================ G: the pyramid in the desert; the castle on its hill
  const GG = mk('G');
  { const sand = mesh(GG, new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), std(0xffffff, { map: sandTex(), roughness: 0.95 }), [-110, 0, 0], { cast: false }); sand.userData.ground = true;
    const grass = mesh(GG, new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), std(0xffffff, { map: lawnTex('#6a9a3e', 60, 33), roughness: 0.95 }), [290, 0, 0], { cast: false }); grass.userData.ground = true;
    const pg = new THREE.ConeGeometry(32, 34, 4, 1); pg.rotateY(Math.PI / 4);
    mesh(GG, pg, std(0xffffff, { map: blockTex('#d4b07a', 51, 40, 16), roughness: 0.9 }), [PYR.x, 17, PYR.z]).name = 'pyramid';
    const pg2 = new THREE.ConeGeometry(18, 19, 4, 1); pg2.rotateY(Math.PI / 4); mesh(GG, pg2, std(0xffffff, { map: blockTex('#ccaa74', 52, 24, 10), roughness: 0.9 }), [PYR.x - 52, 9.5, PYR.z - 30]);
    const hill = mesh(GG, new THREE.SphereGeometry(42, 40, 20), std(0xffffff, { map: lawnTex('#6a9a3e', 12, 34), roughness: 0.95 }), [CAS.x, 0, CAS.z]); hill.scale.set(1, 0.11, 1); hill.userData.ground = true;
    const stoneM = std(0xffffff, { map: blockTex('#9a968c', 61, 10, 6), roughness: 0.85 });
    const C = new THREE.Group(); C.position.set(CAS.x, HILL - 0.3, CAS.z); GG.add(C);
    for (const [x, z, w, d] of [[0, 9, 18, 1.4], [0, -9, 18, 1.4], [9, 0, 1.4, 18], [-9, 0, 1.4, 18]]) { mesh(C, new THREE.BoxGeometry(w, 7, d), stoneM, [x, 3.5, z]).name = 'castle wall'; const n = Math.round(Math.max(w, d) / 1.2); for (let i = 0; i < n; i += 2) { const k = -Math.max(w, d) / 2 + 0.6 + i * 1.2; mesh(C, new THREE.BoxGeometry(w > d ? 0.7 : d * 0.9, 0.8, w > d ? d * 0.9 : 0.7), stoneM, [x + (w > d ? k : 0), 7.4, z + (w > d ? 0 : k)]); } }
    for (const [x, z] of [[9, 9], [-9, 9], [9, -9], [-9, -9]]) { mesh(C, new THREE.CylinderGeometry(2.4, 2.6, 11, 20), stoneM, [x, 5.5, z]).name = 'castle tower'; mesh(C, new THREE.ConeGeometry(2.9, 3.6, 20), std('#7a4a3a', { roughness: 0.8 }), [x, 12.8, z]); }
    mesh(C, new THREE.BoxGeometry(7, 13, 7), stoneM, [0, 6.5, -1]).name = 'castle keep';
    mesh(C, new THREE.BoxGeometry(2.2, 3.2, 0.3), std('#4a3020', { roughness: 0.7 }), [0, 1.6, 9.75]);
    const q = mulberry(5); for (let i = 0; i < 26; i++) { const tr = makeLeafyTree(q, 1.0 + q() * 0.6); const a = q() * Math.PI * 2, r = 46 + q() * 30; tr.position.set(CAS.x + Math.cos(a) * r, 0, CAS.z + Math.sin(a) * r); if (tr.position.z > 0) continue; GG.add(tr); } }

  // ================================================================ S: space
  const SG = mk('S');
  const EARTH = new THREE.Group(); SG.add(EARTH);
  mesh(EARTH, new THREE.SphereGeometry(EARTH_R, 64, 40), std(0xffffff, { map: earthTex, roughness: 0.6 }), [0, 0, 0], { cast: false }).name = 'Earth';
  const PIN = mesh(EARTH, new THREE.ConeGeometry(0.22, 0.6, 12), new THREE.MeshBasicMaterial({ color: '#ff3b4e', toneMapped: false }), [0, 0, 0], { cast: false }); PIN.position.set(0, 0, EARTH_R + 0.25); PIN.rotation.x = -Math.PI / 2;
  const BULGE = new THREE.Group(); SG.add(BULGE);   // aligned with the Moon
  const bulgeM = new THREE.MeshBasicMaterial({ color: '#ffb040', transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false, side: THREE.BackSide });
  const BSH = mesh(BULGE, new THREE.SphereGeometry(EARTH_R * 0.998, 48, 32), bulgeM, [0, 0, 0], { cast: false }); BSH.renderOrder = 2; BSH.userData.noOcclude = true;
  const MOONM = mesh(SG, new THREE.SphereGeometry(1.7, 40, 24), std(0xffffff, { map: moonTex, roughness: 0.95 }), [0, 0, 0], { cast: false }); MOONM.name = 'Moon';
  { const n = 1600, p = new Float32Array(n * 3), q = mulberry(9); for (let i = 0; i < n; i++) { const v = v3(q() - 0.5, q() - 0.5, q() - 0.5).normalize().multiplyScalar(300); p.set([v.x, v.y, v.z], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const st = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 1.3, sizeAttenuation: false, toneMapped: false })); SG.add(st); }

  // ================================================================ Q: the quarry and the river
  const QG = mk('Q');
  { const N = 200, S = 200, g = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2), p = g.attributes.position, col = new Float32Array(p.count * 3), q = mulberry(3);
    const cG = new THREE.Color('#5f8a34'), cT = [new THREE.Color('#b89a72'), new THREE.Color('#a89478'), new THREE.Color('#9a9288'), new THREE.Color('#8c8a86')], cR = new THREE.Color('#7a6a50'), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = qH(x, z); p.setY(i, h); const r = Math.hypot(x, z);
      if (r < QR + 0.6) c.copy(cT[Math.min(3, Math.round(-h / QDROP) % 4)]); else if (z > RIV.z0 - 2.6 && z < RIV.z1 + 2.6) c.copy(cR); else c.copy(cG);
      const k = 0.9 + q() * 0.2; col.set([c.r * k, c.g * k, c.b * k], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const tm = std(0xffffff, { vertexColors: true, roughness: 0.95, map: soilTex([30, 30], '#c8c0b4', 4) });
    const terr = mesh(QG, g, tm, [0, 0, 0], { cast: false }); terr.userData.ground = true; terr.name = 'quarry ground'; }
  const WATER = mesh(QG, new THREE.PlaneGeometry(200, RIV.z1 - RIV.z0 + 1.5).rotateX(-Math.PI / 2), std('#8ab8d8', { map: riverTex, roughness: 0.3, metalness: 0.05 }), [0, -0.55, (RIV.z0 + RIV.z1) / 2], { cast: false }); WATER.name = 'river';
  const yel = std('#f2b818', { roughness: 0.45, metalness: 0.2 }), dkM = std('#2a2a2e', { roughness: 0.8 });
  function makeDigger() {
    const D = new THREE.Group();
    for (const z of [-0.9, 0.9]) mesh(D, new RoundedBoxGeometry(3.4, 0.8, 0.6, 2, 0.15), dkM, [0, 0.4, z]);
    const top = new THREE.Group(); top.position.y = 0.85; D.add(top);
    mesh(top, new RoundedBoxGeometry(3.0, 1.1, 2.2, 2, 0.1), yel, [-0.4, 0.55, 0]); mesh(top, new RoundedBoxGeometry(1.1, 1.2, 1.0, 2, 0.08), std('#2a3a48', { roughness: 0.1, metalness: 0.5 }), [0.5, 1.6, -0.5]);
    const boom = new THREE.Group(); boom.position.set(0.9, 1.0, 0.45); top.add(boom);
    mesh(boom, new THREE.BoxGeometry(3.4, 0.4, 0.4), yel, [1.7, 0, 0]);
    const stick = new THREE.Group(); stick.position.set(3.4, 0, 0); boom.add(stick); mesh(stick, new THREE.BoxGeometry(0.3, 2.4, 0.3), yel, [0, -1.2, 0]);
    const bucket = new THREE.Group(); bucket.position.set(0, -2.4, 0); stick.add(bucket); mesh(bucket, new THREE.BoxGeometry(0.8, 0.6, 0.9), dkM, [0.25, -0.2, 0]);
    D.userData = { top, boom, stick, bucket }; return D;
  }
  function makeTruck() {
    const T = new THREE.Group();
    mesh(T, new THREE.BoxGeometry(5.2, 0.5, 2.2), dkM, [0, 0.9, 0]);
    for (const x of [-1.6, 0.2, 1.9]) for (const z of [-1.05, 1.05]) { const w = mesh(T, new THREE.CylinderGeometry(0.62, 0.62, 0.45, 18), dkM, [x, 0.62, z]); w.rotation.x = Math.PI / 2; }
    mesh(T, new RoundedBoxGeometry(1.4, 1.5, 2.2, 2, 0.1), yel, [2.0, 1.9, 0]); mesh(T, new THREE.BoxGeometry(0.06, 0.6, 1.9), std('#2a3a48', { roughness: 0.1, metalness: 0.5 }), [2.71, 2.15, 0]);
    const bed = new THREE.Group(); bed.position.set(1.2, 1.2, 0); T.add(bed); mesh(bed, new THREE.BoxGeometry(3.6, 1.3, 2.3), yel, [-1.8, 0.65, 0]); mesh(bed, new THREE.BoxGeometry(3.3, 0.3, 2.0), std(0xffffff, { map: soilTex([1, 1], '#8a7a62'), roughness: 0.95 }), [-1.8, 1.2, 0]);
    T.userData = { bed }; return T;
  }
  const DIGS = [[-6, 1, -15, 2.4], [11, 2, 8, -2.2], [-14, 3, 4, 0.8]].map(([x, k, z, yaw]) => { const d = makeDigger(); const h = qH(x, z); d.position.set(x, h, z); d.rotation.y = yaw; QG.add(d); return d; });
  const TRUCKS = [[1, 0.0], [1, 3.1], [2, 1.5], [3, 4.4], [2, 4.6]].map(([k, a]) => { const t = makeTruck(); QG.add(t); t.userData.k = k; t.userData.a = a; return t; });
  const terrR = (k) => QR - QSTEP * k + QSTEP / 2;
  // a few rocks in the trucks' path? no: the terraces stay clear; dust only

  // ================================================================ the people
  const host = makeHuman(PRESETS.host, 7); scene.add(host.root);
  host.root.traverse((o) => { if (o.material && o.material.sheen !== undefined && o.material.emissive) o.material.emissive.multiplyScalar(0.25); });
  const lowestY = (o) => { let m = 1e9; const v = v3(); o.traverse((c) => { if (!c.isMesh || c.material.depthWrite === false) return; const p = c.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(c.matrixWorld); m = Math.min(m, v.y); } }); return m; };
  const soleOf = (H) => { for (let i = 0; i < 6; i++) H.update(0, { pos: v3(), yaw: 0 }); H.root.updateMatrixWorld(true); return -Math.min(lowestY(H.legs.L.kn), lowestY(H.legs.R.kn)); };
  const SOLE = soleOf(host);
  let poseT = new Map();
  const poseH = (H, t, o) => { const k = poseT.get(H); const n = k === undefined || Math.abs(t - k) > 0.2 ? 8 : 1; poseT.set(H, t); for (let i = 0; i < n; i++) { H.update(t, o); H.root.updateMatrixWorld(true); } H.root.visible = true; };
  const headW = (H = host) => H.head.getWorldPosition(v3());
  const VO = EVENTS.vo;
  const talkAt = (t) => { for (const k in VO) { const L = LINES[k]; if (!L || !L.env) continue; const s = VO[k]; if (t >= s && t < s + L.duration) return clamp(L.env[Math.min(L.env.length - 1, Math.floor((t - s) * 60))] * 1.1, 0, 1); } return 0; };
  const EXL = [[0, 'smug'], [0.5, 'excited'], [1.6, 'smug'], [3.5, 'excited'], [5.4, 'proud'], [6.0, 'proudChin'],
    [11.47, 'smug'], [11.9, 'proud'], [13.0, 'smug'], [13.9, 'proudChin'],
    [14.37, 'proud'], [15.5, 'nervous'], [16.6, 'deadpan'],
    [18.52, 'smug'], [19.3, 'ohno'], [20.1, 'deadpan'],
    [20.55, 'deadpan'], [22.6, 'nervous'], [23.1, 'deadpan'], [25.6, 'sheepish'],
    [26.28, 'smug'], [27.4, 'excited'], [28.6, 'proud'], [29.35, 'deadpan'], [29.9, 'shock'],
    [35.51, 'deadpan'], [38.4, 'smug'], [39.6, 'deadpan'],
    [40.68, 'shock'], [42.0, 'excited'],
    [46.34, 'proudChin'], [47.3, 'sly'], [48.0, 'smug']];
  const LOOPEX = [[-9, 'smug']];
  const REST = [0.06, 0.12, 0.3, 0];
  const FKP = {
    rest: { L: { fk: REST, grip: 0.35 }, R: { fk: REST, grip: 0.35 } },
    raiseR: { L: { fk: REST, grip: 0.35 }, R: { fk: [1.55, 0.55, 0.12, 0], spread: 1, grip: 0.0 } },
    raiseL: { L: { fk: [1.55, 0.55, 0.12, 0], spread: 1, grip: 0.0 }, R: { fk: REST, grip: 0.35 } },
    bothUp: { L: { fk: [2.0, 0.6, 0.2, 0], spread: 1, grip: 0.0 }, R: { fk: [2.0, 0.6, 0.2, 0], spread: 1, grip: 0.0 } },
    push: { L: { fk: [1.45, 0.12, 0.08, 0], spread: 1, grip: 0.0 }, R: { fk: [1.45, 0.12, 0.08, 0], spread: 1, grip: 0.0 } },
    flail: { L: { fk: [2.4, 0.9, 0.4, 0], spread: 1, grip: 0.0 }, R: { fk: [2.4, 0.9, 0.4, 0], spread: 1, grip: 0.0 } },
    spread: { L: { fk: [0.25, 1.2, 0.25, 0], spread: 1, grip: 0.05 }, R: { fk: [0.25, 1.2, 0.25, 0], spread: 1, grip: 0.05 } },
    shrug: { L: { fk: [0.35, 0.75, 1.3, 0], spread: 1, grip: 0.05 }, R: { fk: [0.35, 0.75, 1.3, 0], spread: 1, grip: 0.05 } },
    presentL: { L: { fk: [0.75, 0.95, 0.25, 0], spread: 1, grip: 0.05 }, R: { fk: REST, grip: 0.3 } },
    point: { L: { fk: REST, grip: 0.35 }, R: { fk: [1.5, 0.25, 0.05, 0], point: 1, grip: 0.8 } },
    pointUp: { L: { fk: REST, grip: 0.35 }, R: { fk: [2.7, 0.3, 0.1, 0], point: 1, grip: 0.8 } },
    hips: { L: { fk: [0.1, 0.55, 1.5, 0], grip: 0.6 }, R: { fk: [0.1, 0.55, 1.5, 0], grip: 0.6 } },
    // the rock moves (grounded kung-fu style: fists chambered at the hips, rising fists, straight punches, palm pushes)
    fistsHip: { L: { fk: [-0.35, 0.18, 1.65, 0], grip: 1 }, R: { fk: [-0.35, 0.18, 1.65, 0], grip: 1 } },
    fistsUp: { L: { fk: [1.15, 0.22, 1.35, 0], grip: 1 }, R: { fk: [1.15, 0.22, 1.35, 0], grip: 1 } },
    palmsUp: { L: { fk: [0.45, 0.3, 0.55, 0], spread: 1, grip: 0 }, R: { fk: [0.45, 0.3, 0.55, 0], spread: 1, grip: 0 } },
    palmsDown: { L: { fk: [0.95, 0.2, 0.25, 0], spread: 1, grip: 0, wrist: -0.9 }, R: { fk: [0.95, 0.2, 0.25, 0], spread: 1, grip: 0, wrist: -0.9 } },
    punchR: { L: { fk: [-0.35, 0.18, 1.65, 0], grip: 1 }, R: { fk: [1.5, 0.04, 0.04, 0], grip: 1 } },
    punchL: { L: { fk: [1.5, 0.04, 0.04, 0], grip: 1 }, R: { fk: [-0.35, 0.18, 1.65, 0], grip: 1 } },
  };
  const LGP = {
    stand: { L: [0, 0.025, 0.03], R: [0, 0.025, 0.03] },
    horse: { L: [0.75, 0.38, 1.25], R: [0.75, 0.38, 1.25] },          // wide, low stance
    kneeUpR: { L: [0.15, 0.06, 0.25], R: [1.45, 0.12, 1.75] },       // right knee up, ready to stomp
    front: { L: [0.55, 0.12, 0.85], R: [-0.42, 0.12, 0.05] },        // front stance: left leg bent forward, right leg straight back
  };
  // [t, pose, fade]: a stomp lands fast, a lift rises slowly
  const legAt = (list, t) => { let o = LGP[list[0][1]]; for (let i = 1; i < list.length; i++) { if (t < list[i][0]) break; const k = smooth((t - list[i][0]) / (list[i][2] || 0.2)), b = LGP[list[i][1]]; o = { L: o.L.map((v, j) => lerp(v, b.L[j], k)), R: o.R.map((v, j) => lerp(v, b.R[j], k)) }; } return o; };
  const fkAtF = (list, t) => { let o = FKP[list[0][1]]; for (let i = 1; i < list.length; i++) { if (t < list[i][0]) break; const k = smooth((t - list[i][0]) / (list[i][2] || 0.22)); o = blendFK(o, FKP[list[i][1]], k); } return o; };
  const blendFK = (a, b, k) => { const o = {}; for (const s of ['L', 'R']) { const x = a[s], y = b[s]; o[s] = { fk: x.fk.map((v, i) => lerp(v, y.fk[i], k)), grip: lerp(x.grip ?? 0.2, y.grip ?? 0.2, k), spread: lerp(x.spread || 0, y.spread || 0, k), point: lerp(x.point || 0, y.point || 0, k), wrist: lerp(x.wrist || 0, y.wrist || 0, k) }; } return o; };
  const fkAt = (list, t, f = 0.22) => { let o = FKP[list[0][1]]; for (let i = 1; i < list.length; i++) { if (t < list[i][0]) break; const k = smooth((t - list[i][0]) / f); o = blendFK(o, FKP[list[i][1]], k); } return o; };

  // ---------------------------------------------------------------- the boulder, per moment (world centre, mood)
  const bob = (t) => 0.05 * Math.sin(t * 2.3);
  function boulderAt(t, ht) {
    if (setOf(t) !== 'P') return null;
    if (ht < J.WL) { const y = ht < 0.48 ? -0.35 + 0.12 * smooth(ramp(ht, 0, 0.48)) + 0.02 * Math.sin(ht * 70) : lerp(0.65, 1.75, smooth(ramp(ht, 0.48, 2.3))) + (ht > 0.48 ? bob(ht) : 0) - 0.4 * Math.exp(-(ht - 0.48) * 9) * (ht > 0.48 ? 1 : 0);
      return { p: at('P', 12.15, y, 5.9), mood: ht < 1.6 ? 'grumpy' : ht < 3.4 ? 'grumpy' : ht < 5.4 ? 'worried' : 'grumpy', look: ht >= 3.5 && ht < 5.4 ? -0.8 : -0.5, eyes: ht >= 1.45 }; }
    if (t >= J.BK && t < J.P1) return { p: at('P', 12.3, 1.85 + bob(t), 5.7), mood: t < 12.9 ? 'grumpy' : 'smug', look: -0.7, eyes: true };
    if (t >= J.PU && t < J.P2) return { p: at('P', 15.0, 2.6 + bob(t), 3.9), mood: t < 19.3 ? 'grumpy' : 'wide', look: t < 19.3 ? 0.4 : 0.9, eyes: true };
    if (t >= J.P2 && t < J.P3) { const d = smooth(ramp(t, 21.0, 22.2)); return { p: at('P', lerp(8.6, HC.x + 0.7, d), lerp(2.0, -HDEP + 0.5, d) + (1 - d) * bob(t), lerp(5.0, HC.z + 0.2, d)), mood: t < 22.2 ? 'wide' : 'deadpan', look: 0, eyes: true }; }
    if (t >= J.P3 && t < J.SP) { const u = smooth(ramp(t, 27.6, 29.2)); const hp = pilH(t); return { p: at('P', lerp(HC.x + 0.7, 12.05, u), lerp(-HDEP + 0.5, hp + 0.85, u) + u * bob(t), lerp(HC.z + 0.2, HP.z - 0.3, u)), mood: t < 29.8 ? (t < 27.6 ? 'deadpan' : 'grumpy') : 'worried', look: t < 29.8 ? -0.6 : 0, up: t >= 29.9, eyes: true }; }
    if (t >= J.RU && t < J.QU) return { p: at('P', 12.1, pilH(t) + 0.95 + bob(t), HP.z - 0.3), mood: t < 38.3 ? 'grumpy' : 'smug', look: -0.6, eyes: true };
    if (t >= J.END) return { p: at('P', 12.75, 1.6 + bob(t), 5.95), mood: t < 47.35 ? 'grumpy' : 'wide', look: t < 47.35 ? -0.6 : -0.9, eyes: true };
    return null;
  }

  // ---------------------------------------------------------------- the host, per moment
  function hostState(t, ht, cam) {
    const talk = talkAt(t), set = setOf(t);
    let pos, yaw = 0, look = cam.position.clone(), turn = 0, nod = 0.03, arms, extra = {}, air = false;
    const B = boulderAt(t, ht);
    if (set === 'P' && ht < J.WL) {   // frame 1
      pos = at('P', HP.x, SOLE + 0.008, HP.z);
      const h0 = Math.max(0, ht);
      arms = fkAtF([[0, 'fistsHip'], [0.55, 'fistsUp', 0.9], [3.45, 'punchR', 0.1], [3.8, 'punchL', 0.1], [4.15, 'punchR', 0.1], [4.5, 'punchL', 0.1], [4.85, 'punchR', 0.1], [5.15, 'palmsDown', 0.15], [5.75, 'hips', 0.3]], h0);
      extra.legs = legAt([[0, 'kneeUpR'], [0.33, 'horse', 0.13], [5.65, 'stand', 0.35]], h0);
      if (ht < 0) { arms = FKP.fistsHip; extra.legs = LGP.kneeUpR; }
      if (ht < 1.6 && B) { look = B.p.clone(); turn = 0.45; }
      if (ht >= 3.5 && ht < 5.4) { look = at('P', 12.8, 1.6, 1.0); turn = 0.25; }
    } else if (set === 'P' && t >= J.WL && t < J.G) return null;
    else if (set === 'P' && t >= J.BK && t < J.P1) {
      pos = at('P', HP.x, SOLE + 0.008, HP.z);
      arms = fkAt([[0, 'presentL'], [12.2, 'rest'], [12.45, 'presentL'], [13.3, 'rest'], [13.55, 'presentL']], t);
      if ((t > 11.7 && t < 12.0) || (t > 12.7 && t < 13.0) || (t > 13.75 && t < 14.0)) { look = PROPAT.clone(); turn = 0.3; }
    } else if (set === 'P' && t >= J.P1 && t < J.PU) {
      pos = at('P', SEE_YOU.x, SOLE + 0.002, SEE_YOU.z); yaw = 0.25;
      arms = fkAtF([[0, 'rest'], [14.7, 'fistsHip', 0.15], [14.9, 'fistsUp', 0.35], [15.25, 'palmsDown', 0.12], [15.8, 'rest', 0.3], [17.4, 'spread']], t);
      extra.legs = legAt([[0, 'stand'], [14.7, 'horse', 0.2], [16.0, 'stand', 0.35]], t);
      if (t >= 14.8 && t < 16.4) { look = at('P', SS.x - 2.6, 3.0, SS.z); turn = 0.55; }
    } else if (set === 'P' && t >= J.PU && t < J.P2) {
      const fly = smooth(ramp(t, 19.3, 19.95));
      const p0 = v3(PUSHP.x, SOLE + 0.008, PUSHP.z), p1 = v3(HEDGE.x - 0.3, 0.92, PUSHP.z + 0.1);
      pos = at('P', lerp(p0.x, p1.x, fly), lerp(p0.y, p1.y, fly) + Math.sin(fly * Math.PI) * 0.55, lerp(p0.z, p1.z, fly)); yaw = -Math.PI / 2;
      arms = fkAtF([[0, 'rest'], [18.6, 'fistsHip', 0.15], [18.85, 'push', 0.08], [19.3, 'flail'], [20.0, 'spread']], t);
      if (t < 19.3) extra.legs = legAt([[0, 'stand'], [18.6, 'front', 0.2]], t);
      if (t >= 19.3) { extra.lean = -0.25 * fly; air = true; }
      if (t >= 19.95) { extra.sit = 0.5; extra.spread = 0.35; extra.lean = -0.3; }
      look = t < 19.3 ? CUBEP.clone().add(O.P) : cam.position.clone(); turn = t < 19.3 ? 0 : 0.5;
    } else if (set === 'P' && t >= J.P2 && t < J.P3) {
      pos = at('P', 9.55, SOLE + 0.008, 5.6); yaw = -0.35;
      arms = fkAtF([[0, 'palmsUp'], [20.75, 'fistsUp', 0.15], [21.05, 'palmsUp', 0.15], [21.2, 'fistsUp', 0.15], [21.55, 'palmsUp', 0.15], [21.7, 'fistsUp', 0.15], [22.45, 'rest', 0.3], [25.3, 'spread']], t);
      extra.legs = legAt([[0, 'horse'], [22.4, 'stand', 0.35]], t);
      if (t < 22.4) { look = at('P', HC.x, 1.5, HC.z); turn = 0.3; }
      if (t >= 24.4 && t < 25.6) { look = at('P', 1.0, 2.5, 1.0); turn = 0.5; }
    } else if (set === 'P' && t >= J.P3 && t < J.SP) {
      pos = at('P', HP.x, pilH(t) + SOLE + 0.017, HP.z); air = t >= 27.3 && t < 28.85;
      arms = fkAtF([[0, 'hips'], [26.9, 'fistsHip', 0.2], [27.38, 'fistsUp', 0.3], [28.3, 'point', 0.3], [29.3, 'rest'], [29.85, 'pointUp']], t);
      extra.legs = legAt([[0, 'stand'], [26.9, 'kneeUpR', 0.22], [27.2, 'horse', 0.12], [28.9, 'stand', 0.35]], t);
      if (t >= 29.85) { look = at('P', HP.x, 40, HP.z - 4); turn = 0; nod = -0.25; }
    } else if (set === 'P' && t >= J.RU && t < J.QU) {
      pos = at('P', HP.x, pilH(t) + SOLE + 0.017, HP.z);
      arms = fkAt([[0, 'rest'], [39.7, 'shrug']], t);
      if (t < 39.4) { look = at('P', 11.05, PIL + 0.1, HP.z + 0.9); turn = 0.25; nod = 0.25; }
    } else if (set === 'Q') {
      pos = at('Q', QYOU.x, qH(QYOU.x, QYOU.z) + SOLE, QYOU.z); yaw = Math.PI * 0.85;
      arms = fkAt([[0, 'spread'], [42.0, 'hips']], t); look = at('Q', 2, -8, 0); turn = 0.2;
      if (t > 45.0) { look = at('Q', 4, -0.5, 49); }
    } else if (set === 'P' && t >= J.END) {
      pos = at('P', 11.15, SOLE + 0.008, HP.z); yaw = 0.15;
      arms = fkAtF([[0, 'hips'], [47.3, 'fistsHip', 0.3]], t);
      extra.legs = legAt([[0, 'stand'], [47.95, 'kneeUpR', 0.45]], t);
      if (t >= 47.3 && B) { look = B.p.clone(); turn = 0.45; }
    } else return null;
    poseH(host, t, { pos, yaw, expr: exprAt(ht < 0 ? LOOPEX : EXL, ht < 0 ? ht : t), look, talk, nod, turn, arms, ...extra });
    return { pos, air };
  }

  // ================================================================ camera keys [t, pos, look, fov, roll(deg)]
  const P = (x, y, z) => at('P', x, y, z), Gg = (x, y, z) => at('G', x, y, z), Ss = (x, y, z) => at('S', x, y, z), Qq = (x, y, z) => at('Q', x, y, z);
  const HEAD = (y = 1.66) => P(HP.x, y, HP.z);
  const K0 = [0.0, P(11.15, 1.45, 12.3), P(11.15, 1.35, 6.0), 50, 0];
  const K1 = [2.2, P(11.25, 1.55, 12.0), P(11.3, 1.5, 6.0), 50, 0];
  const KEYS = [
    // ---- frame 1: the boulder cracks out; the house builds itself; "Genius."
    K0, K1,
    [3.3, P(11.9, 3.6, 14.6), P(12.2, 1.6, 2.8), 50, 0],
    [4.6, P(12.2, 4.4, 15.4), P(12.6, 1.4, 1.6), 50, 0],
    [5.6, P(11.6, 2.4, 12.0), P(11.6, 1.6, 4.5), 46, 0],
    [6.06, P(10.75, 1.72, 8.3), HEAD(), 36, 0],
    [6.69, P(10.72, 1.72, 8.0), HEAD(), 34, 1],
    // ---- the stack (n1)
    [6.73, P(7.7, 1.45, 8.6), P(GP.x, 1.05, GP.z), 46, 0],
    [8.0, P(7.9, 1.6, 8.3), P(GP.x, 1.2, GP.z), 45, 0],
    [9.17, P(8.1, 1.85, 8.0), P(GP.x, 1.35, GP.z), 43, 0],
    // ---- the pyramid; the castle (n2)
    [9.21, Gg(-10, 3.0, 34), Gg(0, 16, -42), 56, 0],
    [10.0, Gg(-4, 6.0, 30), Gg(0, 18, -42), 54, 0],
    [10.04, Gg(116, 7, 14), Gg(CAS.x, 9, CAS.z), 50, 0],
    [11.45, Gg(121, 6, 9), Gg(CAS.x, 9, CAS.z), 46, 0],
    // ---- you and the props (n3)
    [11.49, P(11.1, 1.6, 11.1), P(11.0, 1.4, 6.8), 46, 0],
    [12.9, P(11.15, 1.6, 10.8), P(11.0, 1.4, 6.8), 45, 0],
    [14.35, P(11.2, 1.58, 10.5), P(11.1, 1.4, 6.8), 44, 0],
    // ---- the seesaw (n4)
    [14.39, P(SS.x + 0.2, 3.6, SS.z + 13.4), P(SS.x + 0.2, 2.5, SS.z), 56, 0],
    [15.6, P(SS.x + 0.1, 3.4, SS.z + 12.6), P(SS.x + 0.1, 2.4, SS.z), 56, 0],
    [17.4, P(SS.x + 0.2, 3.3, SS.z + 12.2), P(SS.x + 0.2, 2.5, SS.z), 55, 0],
    [18.5, P(SS.x + 0.8, 3.4, SS.z + 11.2), P(SS.x + 1.0, 2.9, SS.z), 53, 0],
    // ---- the push; the hedge (n5)
    [18.54, P(15.0, 1.6, 12.6), P(15.1, 1.15, 6.7), 52, 0],
    [19.3, P(15.3, 1.6, 12.4), P(15.5, 1.15, 6.7), 52, 0],
    [20.0, P(16.1, 1.7, 11.8), P(16.6, 1.25, 6.7), 48, 0],
    [20.53, P(16.3, 1.7, 11.4), P(16.75, 1.3, 6.7), 45, 0],
    // ---- PROBLEM 2: the slabs; the hole; the house tilts (n6, n7)
    [20.57, P(10.2, 2.3, 10.9), P(7.0, 1.9, 1.8), 50, 0],
    [21.9, P(10.6, 5.5, 12.6), P(6.8, 0.6, 1.8), 50, 0],
    [22.6, P(10.0, 9.0, 13.6), P(6.4, -0.8, 1.6), 50, 0],
    [23.6, P(9.6, 7.0, 11.6), P(6.3, -1.2, 1.8), 48, 0],
    [24.6, P(6.4, 3.4, 17.5), P(3.4, 2.0, 1.6), 52, 0],
    [26.26, P(6.2, 3.2, 16.2), P(3.6, 1.9, 1.8), 50, 0],
    // ---- PROBLEM 3: the pillar; "Wait."; crane up (n8, n9)
    [26.3, P(11.2, 1.55, 10.9), P(10.8, 1.25, 6.4), 48, 0],
    [27.3, P(11.3, 1.6, 10.6), P(10.8, 1.3, 6.4), 47, 0],
    [28.0, P(12.2, 3.8, 13.6), P(10.9, 3.6, 6.4), 52, 0],
    [28.85, P(12.6, 7.4, 14.2), P(10.9, 6.9, 6.4), 52, 0],
    [29.4, P(11.4, 7.7, 10.7), P(11.3, 7.45, 6.4), 50, 0],
    [29.95, P(11.5, 7.8, 10.9), P(11.35, 7.6, 6.3), 52, 0],
    [30.6, P(11.6, 9.4, 9.8), P(11.0, 13.0, 4.5), 52, 0],
    [31.6, P(11.4, 15.0, 9.2), P(10.8, 38, 0), 56, 0],
    [32.63, P(11.2, 26.0, 8.6), P(10.5, 70, -8), 60, 0],
    // ---- space (n10)
    [32.67, Ss(0, 1.0, 34), Ss(0, 2.0, 0), 50, 0],
    [33.9, Ss(0, 2.0, 37), Ss(-0.5, 3.6, 0), 50, 0],
    [34.9, Ss(1.5, 2.0, 34), Ss(-0.5, 3.4, 0), 50, 0],
    [35.49, Ss(0.5, 1.0, 12.5), Ss(0, 0.4, 0), 56, 0],
    // ---- your pillar, the ruler (n11)
    [35.53, P(11.55, PIL + 0.3, 9.9), P(10.95, PIL + 0.26, 7.25), 36, 0],
    [37.6, P(11.5, PIL + 0.34, 9.7), P(10.95, PIL + 0.3, 7.25), 35, 0],
    [39.2, P(11.45, PIL + 0.7, 9.8), P(10.9, PIL + 0.55, 7.0), 38, 0],
    [40.0, P(11.4, PIL + 1.75, 9.9), P(10.7, PIL + 1.55, 6.4), 42, 0],
    [40.66, P(11.35, PIL + 1.8, 9.7), P(10.65, PIL + 1.62, 6.4), 40, 0],
    // ---- the quarry (n12)
    [40.7, Qq(-8, 7.5, 44), Qq(-2, -1.5, 22), 52, 0],
    [42.0, Qq(-10, 14, 48), Qq(0, -7, 6), 54, 0],
    [43.4, Qq(-2, 18, 50), Qq(2, -9, 0), 54, 0],
    [44.5, Qq(6, 16, 62), Qq(2, -4, 24), 54, 0],
    [45.3, Qq(7, 15, 68), Qq(2, -1.0, 47), 54, 0],
    [46.32, Qq(8, 14, 69), Qq(2.5, -1.0, 47), 52, 0],
    // ---- the finished house: the door on the roof (n13)
    [46.36, P(12.0, 3.0, 13.4), P(12.3, 2.45, 2.8), 52, 0],
    [47.3, P(12.05, 2.6, 13.3), P(12.2, 2.1, 3.0), 50, 0],
    [48.06, P(11.95, 1.75, 11.4), P(12.0, 1.6, 5.2), 47, 0],
    [48.48, P(11.9, 1.7, 10.9), P(11.95, 1.6, 5.4), 46, 0],
  ];
  const LK = [[J.LP + 0.01 - DUR, P(11.1, 1.42, 12.7), P(11.1, 1.33, 6.0), 51, 0], K0, K1];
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
  const HITS = [0.48, 2.1, 4.96, 6.06, 6.85, 7.74, 8.03, 9.32, 10.78, 11.85, 12.86, 13.86, 14.45, 15.41, 16.35, 18.9, 19.99, 20.6, 22.47, 25.6, 26.35, 27.85, 29.37, 32.73, 33.89, 38.41, 43.47, 45.05, 46.62, 47.35];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const SHAKE = [[0.48, 0.2, 0.012], [5.35, 0.15, 0.008], [15.41, 0.2, 0.015], [19.99, 0.18, 0.01], [20.9, 0.3, 0.012], [21.8, 0.25, 0.01], [25.6, 0.25, 0.01], [27.33, 0.4, 0.012]];
  const shake = (t) => { const v = v3(); for (const [a, d, amp] of SHAKE) { const k = t > a && t < a + d * 4 ? Math.exp(-(t - a) / d) * amp : 0; v.add(v3(Math.sin(t * 91) * k, Math.sin(t * 77 + 1) * k * 0.8, Math.sin(t * 63 + 2) * k * 0.5)); } return v; };
  function camRaw(t) {
    if (t < J.LP) { const c = camKeys(segKeys(t), t); c.fov *= 1 - 0.07 * punch(t, HITS); c.pos.add(shake(t)); return c; }
    return camKeys(LK, t - DUR);
  }

  // ================================================================ per-frame updates
  function lightsDay(cam, ctr, { fog = 0, env = 0.75, shadow = 4, sun = SUN, far = 140 } = {}) {
    sky.visible = true; scene.background = null; sky.position.copy(cam.position);
    scene.fog.color.set('#cfe0ee'); scene.fog.density = fog; scene.environmentIntensity = env;
    hemi.color.set('#e8f2ff'); hemi.groundColor.set('#8a8a6a'); hemi.intensity = 0.75;
    placeDir(key, ctr.clone().add(sun.clone().multiplyScalar(60)), ctr); key.intensity = 2.8; key.color.set('#fff0d8');
    Object.assign(key.shadow.camera, { left: -shadow, right: shadow, top: shadow, bottom: -shadow, near: 1, far }); key.shadow.camera.updateProjectionMatrix();
    placeDir(fill, ctr.clone().add(v3(-6, 4, 10)), ctr); fill.intensity = 0.5; fill.color.set('#cfe0ff');
  }
  // bursts of chips and dust
  function bursts(t) {
    let b = null; for (const x of BURSTS) if (t >= x[0] && t < x[0] + 1.1 && setOf(t) === setOf(x[0])) b = x;
    CHIPS.forEach((c) => { c.visible = false; }); DUST.forEach((d) => { d.visible = false; });
    if (!b) return; const u = t - b[0];
    CHIPS.forEach((c, i) => { const d = c.userData.d.clone().multiplyScalar(b[2]); const p = b[1].clone().add(v3(d.x * u, d.y * u - 4.9 * u * u, d.z * u)); if (p.y < b[1].y - 0.4 || (b[1].y < 0.5 && p.y < 0.02)) return; c.visible = true; c.position.copy(p); c.rotation.set(u * 7 + i, u * 5, u * 3); });
    DUST.forEach((d, i) => { const a = i / DUST.length * Math.PI * 2; d.visible = true; d.position.copy(b[1]).add(v3(Math.cos(a) * (0.3 + u * 1.4) * b[2], 0.3 + u * 0.5, Math.sin(a) * (0.3 + u * 1.4) * b[2])); const s = (0.8 + u * 2.0) * b[2]; d.scale.set(s, s, 1); d.material.opacity = 0.55 * (1 - u / 1.1); d.lookAt(camRef.position); });
  }
  let camRef = null;
  function setBoulder(t, ht, cam) {
    const B = boulderAt(t, ht); BOULDER.visible = !!B; if (!B) return null;
    BOULDER.position.copy(B.p); const d = cam.position.clone().sub(B.p); BOULDER.rotation.set(0.08 * Math.sin(t * 1.7), Math.atan2(d.x, d.z) + 0.15 * Math.sin(t * 1.1), 0.05 * Math.sin(t * 1.3));
    rfLT.set({ on: B.eyes, mood: B.mood, look: B.look, up: !!B.up }); RFACE.visible = B.eyes;
    return B;
  }
  function updP(t, cam) {
    const loop = t >= J.LP, ht = loop ? t - DUR : t;
    lightsDay(cam, t >= J.P1 && t < J.PU ? P(SS.x, 1, SS.z) : t >= J.P3 && t < J.QU ? P(HP.x, pilH(t) * 0.6, HP.z) : P(11, 1, 4), { fog: 0.003, env: 0.8, shadow: t >= J.P2 && t < J.P3 ? 11 : t >= J.P3 && t < J.SP && t > 30 ? 16 : 9 });
    PCLOUDS.forEach((c) => { c.visible = t >= 29.9 && t < J.SP; c.lookAt(cam.position); });
    // the hole, the tilt, the gnome
    const r = loop ? 0 : holeR(t); setCover(r);
    HWALL.visible = HBOT.visible = r > 0.02; HWALL.scale.set(Math.max(r, 0.01), 1, Math.max(r, 0.01)); HBOT.scale.set(Math.max(r, 0.01), 1, Math.max(r, 0.01)); HWALL.material.map.repeat.set(3 * r / HR, 1);
    GCOL.visible = !loop && r > 2.1;
    HOUSE.rotation.z = loop ? 0 : -tiltA(t);
    GNOME.visible = true;
    if (t >= J.P1 && t < J.PU) { GNOME.position.copy(CARS.localToWorld(v3(0, 2.83 / 0.82 * 0.82 + 0.02, 0.2))); GNOME.rotation.set(0, 0.3, 0); }   // on the top car
    else if (t >= J.END && !loop) { GNOME.position.copy(P(DOOR_AT.x + 0.1, DOOR_AT.y + 2.22, DOOR_AT.z)); GNOME.rotation.set(0, 0.2, 0); }
    else { GNOME.position.copy(P(GN.x, 0.004, GN.z)); GNOME.rotation.set(0, 0.5, 0); }
    // the stone house: blocks fly in from the ground (frame 1); after that it stands
    const built = loop ? -1 : ht;
    BLKM.visible = built >= BLK_T0; const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = v3(1, 1, 1), _p = v3();
    if (BLKM.visible) { BLK.forEach(([x, y, z, rot], i) => { const t0 = BLK_T0 + i * BLK_DT, u = ramp(built, t0, t0 + 0.38); if (u <= 0) { _m.makeScale(0, 0, 0); BLKM.setMatrixAt(i, _m); return; }
        const k = smooth(u); _p.set(lerp(HC.x + (i % 5 - 2) * 0.3, x, k), lerp(-0.4, y, k) + Math.sin(k * Math.PI) * 2.2, lerp(HC.z, z, k)); _q.setFromEuler(new THREE.Euler((1 - k) * 2.5, rot ? Math.PI / 2 : 0, (1 - k) * 1.5)); _s.set(1, 1, 1); _m.compose(_p, _q, _s); BLKM.setMatrixAt(i, _m); });
      BLKM.instanceMatrix.needsUpdate = true; }
    ROOF.visible = built >= 5.1; if (ROOF.visible) ROOF.position.y = 2.65 + 3.0 * (1 - smooth(ramp(built, 5.1, 5.35))) ** 1.5;
    DOOR.visible = built >= 5.3; if (DOOR.visible) { const u = smooth(ramp(built, 5.3, 5.55)); DOOR.position.copy(P(DOOR_AT.x, DOOR_AT.y + 3.0 * (1 - u) ** 1.5, DOOR_AT.z)); DOOR.rotation.set(0, (1 - u) * 2.0, 0); }
    // the stack (n1)
    STACK.forEach((b, i) => { const t0 = STACK_T[i]; b.visible = !loop && t >= t0 - 0.3; if (!b.visible) return; const u = smooth(ramp(t, t0 - 0.3, t0)); b.position.set(GP.x + (1 - u) * 0.6, 0.24 + i * 0.5 + (1 - u) * 1.6, GP.z); b.rotation.set(0, (i % 2) * 0.12 + (1 - u) * 1.2, 0); });
    ARROWS.forEach((a, i) => { a.visible = t >= 8.1 && t < J.G; if (!a.visible) return; const s = pop(t, 8.1 + i * 0.07, 0.25); a.scale.setScalar(Math.max(0.001, s)); a.position.set(GP.x - 0.25 + i * 0.25, 2.0 + 0.06 * Math.sin((t - 8.1) * 9 + i), GP.z); });
    // the props (n3)
    PROPS.visible = t >= J.BK && t < J.P1;
    if (PROPS.visible) { const seq = [[BRICKS, 11.49, 11.85, 12.35], [HAT, 12.5, 12.86, 13.4], [BILL, 13.62, 13.86, 99]];
      seq.forEach(([o, a, x, b], i) => { o.visible = t >= a && t < b + 0.25; const out = smooth(ramp(t, b, b + 0.25)); o.position.copy(PROPAT).add(v3(out * 1.6, out * 0.8 + 0.03 * Math.sin(t * 3 + i), 0)); o.scale.setScalar(Math.max(0.001, pop(t, a, 0.25)) * (1 - out) + 0.001); o.rotation.set(i === 1 ? 0.25 : 0, 0.4 * Math.sin(t * 1.4 + i), 0);
        const X = XS[i]; X.visible = t >= x && t < b + 0.25; X.position.copy(o.position).add(v3(0, 0.02, 0.2)); X.scale.setScalar(Math.max(0.001, pop(t, x, 0.18)) * (1 - out) + 0.001); }); }
    // the seesaw (n4) and the cube
    SEE.visible = t >= J.P1 - 0.1 && t < J.PU;
    PLANK.rotation.z = plankA(t); CARS.position.y = 0.17 + (t > 17.48 && t < 17.8 ? 0.12 * Math.sin((t - 17.48) / 0.32 * Math.PI) : 0);
    CUBE.visible = (t >= 14.85 && t < J.PU) || (t >= J.PU && t < J.P2);
    if (t >= 14.85 && t < J.PU) { if (t < 15.41) { const u = ramp(t, 15.1, 15.41); CUBE.position.copy(P(SS.x - 2.6, 1.45 + 0.08 + 0.5 + 1.9 * (1 - u * u), SS.z)); CUBE.rotation.set(0, 0.3 * (1 - u), 0); CUBE.scale.setScalar(Math.max(0.001, pop(t, 14.85, 0.25))); }
      else { CUBE.scale.setScalar(1); CUBE.position.copy(PLANK.localToWorld(v3(-2.6, 0.08 + 0.5, 0))); CUBE.rotation.set(0, 0, PLANK.rotation.z); } }
    if (t >= J.PU && t < J.P2) { CUBE.scale.setScalar(1); CUBE.position.copy(P(CUBEP.x - 0.25 * smooth(ramp(t, 19.0, 19.4)), CUBEP.y + bob(t) * 0.5, CUBEP.z)); CUBE.rotation.set(0, 0.2, 0); }
    // the slabs (n6..n9) and the pillar (n8..n11)
    SLABS.forEach((s, i) => { const t0 = SLAB_T[i]; s.visible = !loop && t >= t0 && t < J.SP; if (!s.visible) return; const u = smooth(ramp(t, t0, t0 + 0.6)); const q = s.userData.q; s.position.copy(SLAB_AT[i]).add(v3(0, lerp(-1.6, 2.6 + q[0] * 1.6, u) + 0.08 * Math.sin(t * 1.5 + i), 0)); s.rotation.set((q[1] - 0.5) * 0.5, q[2] * 3 + t * 0.12, (q[0] - 0.5) * 0.4); });
    PILLAR.visible = !loop && t >= J.P3 && t < J.QU; PILLAR.position.set(HP.x, pilH(t) + 0.009, HP.z);
    RULER.visible = GHOST.visible = t >= J.RU && t < J.QU;
    // the boulder, bursts, you
    const B = setBoulder(t, ht, cam);
    bursts(ht >= 0 ? t : ht);
    const st = hostState(t, ht, cam);
    // what must stay in frame
    const focus = []; let fd = 4;
    const hd = st ? headW() : null;
    if (st && ((ht >= 0 && ht < 3.2) || (t >= 5.9 && t < J.WL) || (t >= J.BK + 0.1 && t < J.P1) || (t >= J.PU + 0.05 && t < J.P2) || (t >= J.P3 + 0.05 && t < 30.1) || (t >= 39.7 && t < J.QU) || (t >= J.END + 0.05 && t < J.LP - 0.05))) { focus.push(['you', hd, host.root]); fd = cam.position.distanceTo(hd); }
    if (B && ((ht >= 0.6 && ht < 3.2) || (t >= 29.5 && t < 30.15) || (t >= J.END + 0.05 && t < J.LP - 0.05))) focus.push(['boulder', B.p.clone(), BOULDER]);
    if (t >= 6.9 && t < J.G) { const c = P(GP.x, 0.9, GP.z + 0.46); focus.push(['stack', c, null]); fd = cam.position.distanceTo(c); }
    if (t >= 11.6 && t < J.P1) focus.push(['prop', PROPAT.clone(), PROPS]);
    if (t >= J.P1 + 0.05 && t < J.PU) { focus.push(['cars', CARS.localToWorld(v3(0, 1.2, 0)), CARS]); if (t >= 15.45 && t < 17.45) focus.push(['cube', CUBE.position.clone(), CUBE]); fd = cam.position.distanceTo(P(SS.x, 2, SS.z)); }
    if (t >= 22.4 && t < 23.9) focus.push(['hole', P(HC.x, -1.0, HC.z), null]);
    if (t >= 24.9 && t < J.P3) { const c = P(2.6, 2.4, 3.0); focus.push(['house', c, null]); fd = cam.position.distanceTo(c); }
    if (t >= 35.6 && t < 38.85) { const c = P(11.05, PIL + 0.2, HP.z + 0.86); focus.push(['ruler', c, RULER]); fd = cam.position.distanceTo(c); }
    if (t >= J.END + 0.05 && t < 47.3) focus.push(['door on the roof', DOOR.position.clone().add(v3(0, 1.1, 0)), DOOR]);
    const opt = st ? { air: st.air } : {};
    return { focus, fd, actors: st ? [['you', host.root, opt]] : [] };
  }
  function updG(t, cam) {
    lightsDay(cam, t < J.CA ? Gg(0, 0, -30) : Gg(CAS.x, 4, CAS.z), { fog: 0.0025, env: 0.85, shadow: 60, far: 400 });
    BOULDER.visible = false; GNOME.visible = false; CUBE.visible = false; bursts(-9);
    const c = t < J.CA ? Gg(0, 8, -23.5) : Gg(CAS.x, 7, CAS.z + 10.6);
    return { focus: [[t < J.CA ? 'pyramid' : 'castle', c, null]], fd: cam.position.distanceTo(c), actors: [] };
  }
  function updS(t, cam) {
    sky.visible = false; scene.background = new THREE.Color('#02040a'); scene.fog.density = 0; scene.environmentIntensity = 0.15;
    hemi.intensity = 0.12; hemi.color.set('#9ab0ff'); hemi.groundColor.set('#000000');
    placeDir(key, Ss(60, 30, 40), Ss(0, 0, 0)); key.intensity = 3.2; key.color.set('#fff4e4'); fill.intensity = 0.05;
    BOULDER.visible = false; GNOME.visible = false; CUBE.visible = false; bursts(-9);
    EARTH.rotation.y = (t - J.SP) * 1.1;
    const mIn = smooth(ramp(t, 33.6, 34.2)); MOONM.position.copy(MOON).add(v3(-14 * (1 - mIn), 6 * (1 - mIn), 0)); MOONM.visible = t >= 33.55;
    const b = smooth(ramp(t, 34.0, 34.6)); BULGE.visible = b > 0.01; const dir = MOON.clone().normalize(); BULGE.quaternion.setFromUnitVectors(v3(0, 0, 1), dir); BSH.scale.set(1, 1, 1 + 0.3 * b); bulgeM.opacity = 0.55 * b;
    const c = Ss(0, 0, 0);
    const ce = Ss(0, 1.0, EARTH_R + 0.4);
    return { focus: t >= 34.0 && t < 35.0 ? [['Moon', MOONM.position.clone().add(O.S), MOONM], ['Earth', ce, null]] : t < 35.0 ? [['Earth', ce, null]] : [], fd: cam.position.distanceTo(c), actors: [] };
  }
  function updQ(t, cam) {
    lightsDay(cam, Qq(0, -6, 18), { fog: 0.004, env: 0.8, shadow: 50, far: 300 });
    BOULDER.visible = false; CUBE.visible = false; bursts(-9);
    GNOME.visible = true; GNOME.position.copy(Qq(QYOU.x + 0.9, qH(QYOU.x + 0.9, QYOU.z - 0.3) + 0.004, QYOU.z - 0.3)); GNOME.rotation.set(0, Math.PI * 0.9, 0);
    WATER.material.map.offset.x = -t * 0.06;
    DIGS.forEach((d, i) => { const ph = t * 1.3 + i * 2.1, u = 0.5 - 0.5 * Math.cos(ph); const U = d.userData; U.top.rotation.y = 0.8 * Math.sin(ph * 0.5); U.boom.rotation.z = lerp(-0.35, 0.25, u); U.stick.rotation.z = lerp(0.35, -0.5, u); U.bucket.rotation.z = lerp(-0.6, 0.9, u); });
    TRUCKS.forEach((tr) => { const k = tr.userData.k, rr = terrR(k), a = tr.userData.a + t * (6.5 / rr) * (k % 2 ? 1 : -1); tr.position.set(Math.cos(a) * rr, -QDROP * k + 0.0, Math.sin(a) * rr); tr.rotation.y = -a + (k % 2 ? -Math.PI / 2 : Math.PI / 2) + Math.PI / 2; tr.userData.bed.rotation.z = 0; });
    const st = hostState(t, t, cam);
    const focus = []; let fd = 30;
    if (t >= 41.0 && t < 44.2) { const c = Qq(0, -8, 0); focus.push(['quarry', c, null]); fd = cam.position.distanceTo(c); }
    if (t >= 45.3 && t < J.END) { const c = Qq(2, -0.5, 49); focus.push(['river', c, null]); fd = cam.position.distanceTo(c); }
    return { focus, fd, actors: st ? [['you', host.root, {}]] : [] };
  }

  function update(t, camera) {
    const set = setOf(t); camRef = camera;
    for (const k in SETS) SETS[k].visible = k === set;
    host.root.visible = false;
    camera.updateMatrixWorld(true);
    const r = set === 'P' ? updP(t, camera) : set === 'G' ? updG(t, camera) : set === 'S' ? updS(t, camera) : updQ(t, camera);
    return { subjects: [], focus: r.focus, focusDist: r.fd, actors: r.actors };
  }

  // ================================================================ the 2D overlay (tags)
  const FONT = (px) => `900 ${px}px Inter`;
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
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
    [4.96, 5.8, 'BUILD TIME: 5 SECONDS', 'sun', {}],
    [8.03, 9.0, 'HALF RIGHT', 'ok', { check: true, sub: 'STACKED STONE IS VERY STRONG UNDER SQUEEZING' }],
    [10.78, 11.4, 'STILL STANDING', 'ok', { check: true, sub: 'STONE PYRAMIDS: ABOUT 4,500 YEARS OLD' }],
    [14.45, 15.3, 'PROBLEM 1', 'bad', { px: 72 }],
    [16.35, 18.3, '1 m³ GRANITE ≈ 2.7 TONNES', 'fact', { sub: '≈ TWO SMALL CARS' }],
    [19.3, 20.45, "NEWTON'S THIRD LAW", 'fact', { sub: 'EVERY PUSH PUSHES BACK' }],
    [20.6, 21.5, 'PROBLEM 2', 'bad', { px: 72 }],
    [22.47, 23.4, 'THE ROCK CAME FROM HERE', 'bad', {}],
    [26.35, 27.2, 'PROBLEM 3', 'bad', { px: 72 }],
    [32.73, 33.6, 'PLOT TWIST', 'sun', { px: 72 }],
    [34.0, 35.4, 'TRUE: THE GROUND HAS TIDES', 'sun', { sub: "THE MOON PULLS THE ROCK TOO · BULGE HUGELY EXAGGERATED" }],
    [38.41, 39.55, 'UP TO ≈ 30 CM, TWICE A DAY', 'sun', { sub: 'SOLID-EARTH TIDES · SPED UP HERE' }],
    [43.47, 44.95, '≈ 30–45 BILLION TONNES A YEAR', 'fact', { sub: 'ROCK & SOIL MOVED BY PEOPLE' }],
    [45.05, 46.25, 'TRUE: HUMANS OUT-MOVE RIVERS', 'sun', { sub: 'WE SHIFT MORE EARTH THAN ALL RIVERS DO' }],
  ];
  function overlay(g, t, W, H) {
    const Y = H * 0.265;
    if (t < 3.0) {   // the cartoon label
      const a = 1 - smooth(ramp(t, 2.7, 3.0)); g.save(); g.globalAlpha = a; g.font = FONT(30); const s = 'CARTOON. ROCK POWERS NOT INCLUDED.'; const tw = g.measureText(s).width;
      rr(g, 36, 1500, tw + 44, 56, 28); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fill(); g.fillStyle = '#ffd23a'; g.textBaseline = 'middle'; g.fillText(s, 58, 1529); g.restore();
    }
    for (const [t0, t1, text, sty, o] of TAGS) {
      if (t < t0 || t > t1 + 0.2) continue;
      pillTag(g, W, W / 2, o && o.y ? H * o.y : Y, text, sty, pop(t, t0) * (1 - smooth(ramp(t, t1, t1 + 0.2))), o || {});
    }
  }

  scene.updateMatrixWorld(true);
  return {
    scene, camRaw, update, overlay,
    exposure: (t) => { const s = setOf(t); return s === 'S' ? 1.2 : 1.0; },
    bloom: (t) => { const s = setOf(t); return s === 'S' ? [1.2, 0.5, 0.4] : [1.4, 0.3, 0.5]; },
    post: (t) => {
      const close = (t > J.WL && t < J.G) || (t > J.RU && t < 39.6) || (t > 29.3 && t < 30.2);
      return { thermal: 0, warp: 0, glare: 0, sat: 1.0, aperture: close ? 0.0022 : 0.0012, tint: null };
    },
    vignette: 0.22,
    title: { lines: ['WHAT IF YOU', 'HAD ROCK', 'POWERS?'], hi: ['ROCK', 'POWERS?'], hold: 2.2, out: 0.4 },
    cta: { lines: ['WHAT SHOULD I', 'TRY NEXT? 👇'], t0: 47.0, t1: DUR - 0.3 },
    hilite: new Set(['ROCK', 'MIND', 'HOUSE', 'FIVE', 'SECONDS', 'GENIUS', 'STONE', 'STRONG', 'PYRAMIDS', 'CASTLES', 'STANDING', 'BRICKS', 'BUILDERS', 'BILL', 'PROBLEM', 'BIG', 'TWO', 'CARS', 'PUSH', 'BACK', 'SOMEWHERE', 'HOLE', 'NOTICED', 'LIFTED', 'GROUND', 'WAIT', 'SOLID', 'PLOT', 'TWIST', 'MOON', 'TWICE', 'RULER', 'FEEL', 'HUMANS', 'DIGGERS', 'EARTH', 'RIVERS', 'STILL']),
  };
}
