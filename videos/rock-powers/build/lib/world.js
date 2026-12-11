// "What If You Mailed Yourself Instead of Flying?" Episode 14 of the Big-Brain What If?, in the realistic look.
// The host (the creator's own 3D character, look unchanged) is the confident half-right "big brain", who mails
// himself to Grandma's in a big cardboard box instead of flying.
// Five places, joined only by whips, one dark push-through and two white flashes (no hard cuts):
//   P  the front lawn of the mint-and-coral house and the street; a plane passes high overhead (x-ray: parcels)
//   H  a plane's cargo hold: parcels, nets, your box (x-ray: you inside, smug)
//   O  a post office: the counter, shelves of parcels, a big parcel scale with a round dial
//   C  a huge sorting centre: criss-crossing conveyor belts, a chute, skylights, a giant rulebook page
//   T  1913-1914, in sepia: a country road with a mail carrier and a farmhouse; a steam mail train
// The 1913-1914 people are generic, made-up figures (no names, no likenesses). No logos, brands, flags or company
// names. Everything is a pure function of t.
//
// time map (events.json: your approved voice B, 44.28 s, loops)
//   0.00 P  frame 1: you beside the box; the plane ticket thrown away; a stamp slapped on; "Genius." ...... whip 4.31
//   4.31 P  a tiny stamp vs a plane ticket that keeps unrolling ......................................... whip 6.71
//   6.71 P  up to the sky: a plane passes; x-ray: parcels and your box in its belly; HALF RIGHT ......... dark 9.10
//   9.10 H  the cargo hold: your box; x-ray: you inside, arms spread, thumbs-up ........................... whip 11.55
//  11.55 O  the post office: you on the scale; the needle spins off the dial; 70 lb; "I'm... not." ...... whip 15.40
//  15.40 C  the sorting centre from above; belts everywhere; your box on the top belt ...................... (one move)
//  17.38 C  down the chute: the box flips; x-ray: you upside down; THIS SIDE UP points down ........... whip 20.78
//  20.78 C  days pass (the skylights go day-night-day; the calendar counts); x-ray: wrappers pile up .... whip 24.29
//  24.29 C  the giant rulebook: BEES, CHICKS, BIRDS ✔, PEOPLE ✘; "I checked." ........................... whip 27.62
//  27.62 C  "Wait." the box stops; the camera cranes up through a skylight ................................ white 30.38
//  30.38 T  1913 sepia: the dive down; the mail carrier walks the baby to Grandma's ........................ whip 36.79
//  36.79 T  1914: the mail train; a little girl with stamps on her coat; the NO CHILDREN stamp ......... whip 42.27
//  42.27 P  "Still genius. So, Grandma's..." ................................................................ whip 44.0 = frame 1
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, lerp, smooth, ramp, mulberry, std, mesh, noOcclude, clamp, canvasTex, woodTex } from './core.js';
import { makeHuman, exprAt, PRESETS } from './human.js';
import { plasterTex } from './nature.js';
import { makeLeafyTree, skyDome, clapTex, shingleTex, makeBungalow, makeCar, makeMailbox } from './town.js';

// ---------------------------------------------------------------- timeline
const J = { ST: 4.31, PL: 6.71, HO: 9.10, PO: 11.55, SC: 15.40, DY: 20.78, RB: 24.29, W: 27.62, T: 30.38, TR: 36.79, END: 42.27, LP: 44.0 };
const SJ = [
  { t: J.ST, kind: 'whip', dir: 0 },                // you and the box -> the stamp and the ticket
  { t: J.PL, kind: 'whip', dir: Math.PI / 2 },      // the ticket -> the sky, the plane
  { t: J.HO, kind: 'dark', pre: 0.2, post: 0.28 },  // into the plane's belly -> the cargo hold
  { t: J.PO, kind: 'whip', dir: 0 },                // the hold -> the post office
  { t: J.SC, kind: 'whip', dir: Math.PI / 2 },      // the face -> the sorting centre from above
  { t: J.DY, kind: 'whip', dir: 0 },                // the chute -> days passing
  { t: J.RB, kind: 'whip', dir: Math.PI / 2 },      // the box -> the rulebook
  { t: J.W, kind: 'whip', dir: 0 },                 // the rulebook -> the box, "Wait."
  { t: J.T, kind: 'white', pre: 0.22, post: 0.3 },  // up through the skylight -> the 1913 sky
  { t: J.TR, kind: 'whip', dir: 0 },                // the carrier -> the mail train
  { t: J.END, kind: 'whip', dir: 0 },               // the notice -> the lawn
  { t: J.LP, kind: 'whip', dir: 0 },                // "So, Grandma's..." -> frame 1 (the loop)
];
export const JOINS = [];
// every visible change, for the pace gate (kit/antigravity/tools/pace_check.py): nothing may stand still for more than 1.5 s
export const BEATS = [
  [0.0, 'frame 1: you beside the big box, a plane ticket in hand; title'], [0.55, 'you throw the ticket away'], [1.2, 'it flutters off'], [1.9, 'you turn to the box'], [2.4, 'SLAP: a big stamp on the box'], [2.75, 'the box smiles'], [3.2, 'push in'], [3.67, '"Genius." proud chin'],
  [4.31, 'whip: a tiny stamp'], [4.75, 'the stamp pops'], [5.13, 'the plane ticket unrolls'], [5.6, 'it keeps unrolling'], [6.05, 'tag: POSTAGE ≪ AIRFARE'],
  [6.71, 'whip up: the sky'], [7.0, 'a plane passes'], [7.8, 'x-ray: parcels in its belly'], [8.3, 'tag: HALF RIGHT'], [8.6, 'snap zoom on the belly'],
  [9.10, 'dark: the cargo hold, your box'], [9.6, 'the camera glides'], [9.85, 'x-ray: you inside, smug'], [10.5, 'arms spread: no middle seat'], [11.05, 'thumbs-up'],
  [11.55, 'whip: the post office, you on the scale'], [11.65, 'tag: PROBLEM 1'], [12.6, 'the needle climbs'], [13.1, 'tag: 70 lb'], [13.6, 'the needle spins past MAX'], [14.0, 'the glass cracks; the needle flies off'], [14.27, 'push in: "I\'m..."'], [14.72, '"not." sheepish'],
  [15.40, 'whip: the sorting centre from above'], [15.5, 'tag: PROBLEM 2'], [16.2, 'belts criss-cross'], [16.8, 'your box on the top belt'],
  [17.4, 'follow the box'], [18.33, 'down the chute'], [18.6, 'it tumbles'], [18.95, 'it lands upside down'], [19.5, 'x-ray: you upside down, smug'], [19.8, 'THIS SIDE UP points down'], [20.3, 'the box sweats'],
  [20.78, 'whip: the box at the end of the belt'], [20.85, 'tag: PROBLEM 3'], [21.6, 'night'], [22.2, 'tag: 2-5 BUSINESS DAYS'], [22.4, 'day'], [22.9, 'night'], [23.3, 'day 5'], [23.6, 'x-ray: wrappers piled up'],
  [24.29, 'whip: the rulebook'], [24.9, 'BEES ✔'], [25.3, 'CHICKS ✔'], [25.65, 'BIRDS ✔'], [26.1, 'PEOPLE ✘'], [26.8, 'tilt down to the box'], [27.11, 'x-ray: "I checked."'],
  [27.62, 'whip: the box, "Wait."'], [27.9, 'its eyes go wide'], [28.5, 'it looks up'], [29.0, 'crane up'], [29.8, 'through the skylight'],
  [30.38, 'white: the 1913 sky, sepia'], [30.5, 'tag: PLOT TWIST'], [31.31, '"yes." punch'], [32.0, 'the dive down to the road'], [32.6, 'tag: PARCEL POST BEGAN IN 1913'], [33.4, 'the mail carrier walks'],
  [34.3, 'the baby in his arms'], [35.2, 'the farmhouse'], [35.83, 'tag: 15¢'], [36.3, 'push in on the stamp tag'],
  [36.79, 'whip: the steam mail train'], [37.6, 'the mail car door'], [38.03, 'the little girl'], [38.8, 'holding the clerk\'s hand'], [39.38, 'push in: stamps on her coat'], [39.6, 'tag: 1914: 53¢'],
  [40.5, 'a notice flies up'], [41.0, 'the rubber stamp rises'], [41.46, 'THUMP: NO CHILDREN'], [41.9, 'shake'],
  [42.27, 'whip: you beside the box'], [42.48, 'proud chin'], [42.6, 'comment prompt'], [43.4, 'a sly look at the box'], [43.7, 'the box winks'], [44.0, 'whip to frame 1'],
];

const O = { P: v3(0, 0, 0), H: v3(300, 0, 0), O: v3(600, 0, 0), C: v3(900, 0, 0), T: v3(1200, 0, 0) };
const setOf = (t) => t >= J.HO && t < J.PO ? 'H' : t >= J.PO && t < J.SC ? 'O' : t >= J.SC && t < J.T ? 'C' : t >= J.T && t < J.END ? 'T' : 'P';
const D2R = Math.PI / 180;
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
const at = (k, x, y, z) => O[k].clone().add(v3(x, y, z));

// ---------------------------------------------------------------- P: the lawn
const ROADZ = 12;
const HP = v3(1.05, 0.01, 5.25);                       // you on the front path (facing the street, +z)
const BXP = v3(2.15, 0.0, 5.05);                       // the box on the lawn (base centre)
const BW = 1.0, BH = 1.5, BD = 0.9, PT = 0.02;          // the box: width, height, depth, panel thickness
const PLY = 58, PLZ = -24;                             // the plane: height and z of its flight line
const planeX = (t) => 46 * (t - 8.05);                  // the plane's centre crosses x = 0 at 8.05 s
// O: the post office
const SCL = v3(0.55, 0, 0.0), PLAT = 0.09;              // the scale platform (centre) and its top height
const DIAL = v3(1.32, 1.32, -0.18);                     // the dial's centre (facing +z)
// C: the sorting centre
const UB = { x0: -16, x1: 4, y: 2.4 }, LB = { x0: 7.6, x1: 13.2, y: 0.95 };   // the top belt and the lower belt (along x, at z = 0)
const BXC_END = 12.3;                                   // where your box stops on the lower belt
const PAGE = v3(BXC_END, 5.3, -3.2);                    // the rulebook page
const CAL = v3(BXC_END + 1.7, 2.3, -1.3);               // the wall calendar (on a pillar)
// T: 1913-1914
const TRAINZ = -30;                                     // the railway line along x
const trainX = (t) => 40 + 5.5 * (t - J.TR);           // the mail car's centre

// ---------------------------------------------------------------- textures
const softTex = (inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.35)') => canvasTex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, inner); gr.addColorStop(0.35, mid); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
const lawnTex = (base = '#5f8a34', rep = 14, seed = 12) => canvasTex(512, 512, (g, w, h) => { const r = mulberry(seed); g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 40000; i++) { g.fillStyle = `rgba(${70 + r() * 60},${110 + r() * 60},${30 + r() * 30},0.5)`; g.fillRect(r() * w, r() * h, 1, 3); } }, { repeat: [rep, rep] });
const concTex = (rep = [2, 6], base = '#b8b4aa', seed = 3) => canvasTex(256, 256, (g, w, h) => { const r = mulberry(seed); g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${0.06 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); } }, { repeat: rep });
const roadTex = () => canvasTex(512, 128, (g, w, h) => { const r = mulberry(4); g.fillStyle = '#4a4a4e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(255,255,255,${0.05 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); } g.fillStyle = '#f0e6c0'; for (let x = 0; x < w; x += 64) g.fillRect(x, h / 2 - 2, 36, 4); }, { repeat: [16, 1] });
const dirtTex = () => canvasTex(512, 512, (g, w, h) => { const r = mulberry(14); g.fillStyle = '#a88a62'; g.fillRect(0, 0, w, h); for (let i = 0; i < 20000; i++) { g.fillStyle = `rgba(${90 + r() * 60},${70 + r() * 40},${40 + r() * 30},0.35)`; g.fillRect(r() * w, r() * h, 2, 2); } g.strokeStyle = 'rgba(80,60,40,0.35)'; g.lineWidth = 10; for (const x of [0.38, 0.62]) { g.beginPath(); g.moveTo(x * w, 0); g.lineTo(x * w, h); g.stroke(); } }, { repeat: [1, 12] });
// the cardboard (our own print: no brands)
const cardboard = (seed, base = '#c49a64') => canvasTex(512, 512, (g, w, h) => { const r = mulberry(seed); g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(90,60,30,${0.05 + 0.05 * r()})`; g.lineWidth = 1 + r() * 2; const y = r() * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (r() - 0.5) * 6); g.stroke(); } for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(60,40,20,${0.06 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); } });
const boxSideTex = canvasTex(512, 768, (g, w, h) => {
  const r = mulberry(7); g.fillStyle = '#c49a64'; g.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { g.strokeStyle = `rgba(90,60,30,${0.05 + 0.05 * r()})`; g.lineWidth = 1 + r() * 2; const y = r() * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (r() - 0.5) * 6); g.stroke(); }
  g.fillStyle = 'rgba(214,190,140,0.85)'; g.fillRect(w / 2 - 34, 0, 68, 120); g.fillRect(w / 2 - 34, h - 110, 68, 110);   // tape
  g.fillStyle = '#2a1e14'; g.font = '900 54px Inter'; g.textAlign = 'center'; g.fillText('THIS SIDE UP', w / 2, 230);
  g.lineWidth = 22; g.strokeStyle = '#2a1e14'; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(w / 2, 470); g.lineTo(w / 2, 290); g.moveTo(w / 2 - 70, 360); g.lineTo(w / 2, 290); g.lineTo(w / 2 + 70, 360); g.stroke();
  g.fillStyle = '#c03a2a'; g.font = '900 64px Inter'; g.fillText('FRAGILE', w / 2, 600);
  g.fillStyle = '#2a1e14'; for (const [x, y] of [[96, 690], [190, 700], [322, 700], [416, 690]]) { g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); }   // air holes you drew yourself
});
const boxFrontTex = canvasTex(512, 768, (g, w, h) => {
  const r = mulberry(9); g.fillStyle = '#c69c66'; g.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { g.strokeStyle = `rgba(90,60,30,${0.05 + 0.05 * r()})`; g.lineWidth = 1 + r() * 2; const y = r() * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (r() - 0.5) * 6); g.stroke(); }
  g.fillStyle = 'rgba(214,190,140,0.85)'; g.fillRect(w / 2 - 34, 0, 68, 90);
  g.fillStyle = '#fbf8ef'; g.fillRect(70, 560, 300, 150); g.strokeStyle = '#2a1e14'; g.lineWidth = 4; g.strokeRect(70, 560, 300, 150);
  g.fillStyle = '#2a1e14'; g.font = '900 40px Inter'; g.textAlign = 'left'; g.fillText('TO: GRANDMA', 90, 615); g.font = '700 26px Inter'; g.fillText('FROM: ME (INSIDE)', 90, 660); g.fillRect(90, 680, 200, 6);
});
const stampTex = (big = false) => canvasTex(256, 300, (g, w, h) => {
  g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, w, h); g.fillStyle = '#fbf8ef'; for (let x = 0; x <= w; x += 24) for (const y of [0, h]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fillStyle = 'rgba(0,0,0,0)'; }
  g.fillStyle = '#d84a3a'; g.fillRect(20, 20, w - 40, h - 40); g.fillStyle = '#fbf8ef'; g.fillRect(34, 34, w - 68, h - 68);
  g.fillStyle = '#2a6ab8'; g.beginPath(); g.moveTo(w / 2, 70); g.lineTo(w / 2 + 50, 160); g.lineTo(w / 2 - 50, 160); g.closePath(); g.fill();   // a tiny paper-plane emblem
  g.fillStyle = '#2a1e14'; g.font = '900 54px Inter'; g.textAlign = 'center'; g.fillText(big ? 'POSTAGE' : 'STAMP', w / 2, 230);
  g.strokeStyle = '#fbf8ef'; g.lineWidth = 0; g.fillStyle = '#ffffff'; for (let x = 6; x < w; x += 22) { g.beginPath(); g.arc(x, 4, 7, 0, 7); g.fill(); g.beginPath(); g.arc(x, h - 4, 7, 0, 7); g.fill(); } for (let y = 6; y < h; y += 22) { g.beginPath(); g.arc(4, y, 7, 0, 7); g.fill(); g.beginPath(); g.arc(w - 4, y, 7, 0, 7); g.fill(); }
});
const ticketTex = canvasTex(256, 2048, (g, w, h) => {
  g.fillStyle = '#f4f7fb'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a4a8a'; g.fillRect(0, 0, w, 150); g.fillStyle = '#ffffff'; g.font = '900 40px Inter'; g.textAlign = 'center'; g.fillText('PLANE', w / 2, 70); g.fillText('TICKET', w / 2, 118);
  g.fillStyle = '#1a2a4a'; g.font = '900 30px Inter'; let y = 220; for (const s of ['SEAT: MIDDLE', 'BAG FEE', 'SEAT FEE', 'SNACK FEE', 'TAXES', 'MORE TAXES', 'FEE FOR FEES', 'WINDOW FEE', 'AIR FEE', 'BREATHING FEE', 'TOTAL:']) { g.textAlign = 'left'; g.fillText(s, 20, y); g.textAlign = 'right'; g.fillText('$$$', w - 20, y); y += 150; }
  g.fillStyle = '#e8453c'; g.font = '900 48px Inter'; g.textAlign = 'center'; g.fillText('$$$$$', w / 2, y + 20);
  g.fillStyle = '#9aa4b8'; for (let i = 0; i < 40; i++) g.fillRect(20 + (i % 2) * 20, 180 + i * 46, w - 60 - (i * 13) % 60, 6);
});
const STY = { fact: ['#14213d', '#ffd23a'], bad: ['#ff3b4e', '#ffffff'], ok: ['#1fbf6a', '#ffffff'], sun: ['#f5a623', '#14213d'] };

// ---------------------------------------------------------------- helpers
function pathAt(keys, t) {
  const n = keys.length; if (t <= keys[0][0]) return v3(...keys[0][1]); if (t >= keys[n - 1][0]) return v3(...keys[n - 1][1]);
  let i = 0; while (keys[i + 1][0] < t) i++;
  const P = (j) => v3(...keys[clamp(j, 0, n - 1)][1]), T = (j) => keys[clamp(j, 0, n - 1)][0];
  const u = (t - T(i)) / (T(i + 1) - T(i)), dt = T(i + 1) - T(i);
  const m0 = P(i + 1).sub(P(i - 1)).divideScalar(Math.max(1e-3, T(i + 1) - T(i - 1))).multiplyScalar(i === 0 ? 0 : dt);
  const m1 = P(i + 2).sub(P(i)).divideScalar(Math.max(1e-3, T(i + 2) - T(i))).multiplyScalar(i + 1 === n - 1 ? 0 : dt);
  const u2 = u * u, u3 = u2 * u;
  return P(i).multiplyScalar(2 * u3 - 3 * u2 + 1).add(m0.multiplyScalar(u3 - 2 * u2 + u)).add(P(i + 1).multiplyScalar(-2 * u3 + 3 * u2)).add(m1.multiplyScalar(u3 - u2));
}
// a canvas texture that redraws only when its state changes
function liveTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; let k0 = ''; return { tex: t, set: (st) => { const k = JSON.stringify(st); if (k === k0) return; k0 = k; draw(c.getContext('2d'), w, h, st); t.needsUpdate = true; } }; }
// the box's own face (the "objects with feelings" gag): happy, sweat, worried, deadpan, wide, wink
function drawBoxFace(g, W, H, st) {
  g.clearRect(0, 0, W, H); if (!st.on) return;
  const m = st.mood, ex = st.look || 0;
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#2a1e14'; g.fillStyle = '#2a1e14';
  for (const s of [-1, 1]) {
    const x = W / 2 + s * 92, y = 200;
    if (m === 'wink' && s > 0) { g.lineWidth = 16; g.beginPath(); g.arc(x, y + 6, 34, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); continue; }
    if (m === 'deadpan') { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y, 44, 46, 0, 0, 7); g.fill(); g.lineWidth = 7; g.stroke(); g.fillStyle = '#2a1e14'; g.beginPath(); g.ellipse(x + ex * 14, y + 8, 17, 17, 0, 0, 7); g.fill(); g.fillStyle = '#c69c66'; g.fillRect(x - 50, y - 52, 100, 46); g.lineWidth = 9; g.beginPath(); g.moveTo(x - 46, y - 6); g.lineTo(x + 46, y - 6); g.stroke(); continue; }
    const r = m === 'wide' ? 56 : 46;
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y, r, r + 4, 0, 0, 7); g.fill(); g.lineWidth = 7; g.stroke();
    g.fillStyle = '#2a1e14'; g.beginPath(); g.ellipse(x + ex * 16, y + (st.up ? -14 : 4), m === 'wide' ? 13 : 18, m === 'wide' ? 13 : 18, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + ex * 16 - 5, y - 4 + (st.up ? -14 : 0), 5, 0, 7); g.fill();
    if (m === 'worried' || m === 'sweat') { g.lineWidth = 9; g.beginPath(); g.moveTo(x - 40 * s, y - 70); g.lineTo(x + 30 * s, y - 84); g.stroke(); }
    if (m === 'happy' || m === 'smug') { g.lineWidth = 9; g.beginPath(); g.moveTo(x - 36, y - 72); g.quadraticCurveTo(x, y - 90, x + 36, y - 72); g.stroke(); }
  }
  g.lineWidth = 14; g.beginPath();
  if (m === 'happy' || m === 'wink' || m === 'smug') { g.moveTo(W / 2 - 80, 330); g.quadraticCurveTo(W / 2, 410, W / 2 + 80, 330); g.stroke(); }
  else if (m === 'wide') { g.fillStyle = '#5a2a1a'; g.beginPath(); g.ellipse(W / 2, 360, 34, 42, 0, 0, 7); g.fill(); }
  else if (m === 'deadpan') { g.moveTo(W / 2 - 60, 350); g.lineTo(W / 2 + 60, 350); g.stroke(); }
  else { g.moveTo(W / 2 - 70, 370); g.quadraticCurveTo(W / 2 - 35, 336, W / 2, 362); g.quadraticCurveTo(W / 2 + 35, 388, W / 2 + 70, 350); g.stroke(); }
  if (m === 'sweat') { g.fillStyle = '#7fc8ff'; for (const [x, y, s] of [[W / 2 + 175, 150, 1], [W / 2 - 180, 230, 0.8]]) { g.beginPath(); g.moveTo(x, y - 34 * s); g.quadraticCurveTo(x + 22 * s, y, x, y + 14 * s); g.quadraticCurveTo(x - 22 * s, y, x, y - 34 * s); g.fill(); } }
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
  const lampA = new THREE.PointLight('#ffe2b8', 0, 0, 1.6); scene.add(lampA);
  const lampB = new THREE.PointLight('#ffd6a0', 0, 0, 1.6); scene.add(lampB);
  const placeDir = (L, pos, tgt) => { L.position.copy(pos); L.target.position.copy(tgt); L.target.updateMatrixWorld(); };
  const frameM = std('#ffffff', { roughness: 0.45 });
  const metal = std('#9aa2ac', { metalness: 0.6, roughness: 0.4 }), darkMetal = std('#3a3e46', { metalness: 0.5, roughness: 0.5 });

  // ---------------------------------------------------------------- the box (one, moved between places) and its face
  const BOXG = new THREE.Group(); scene.add(BOXG);              // origin = the box's centre
  const BOXIN = new THREE.Group(); BOXG.add(BOXIN);             // the inside (you, the stool, the wrappers): shown in x-ray
  const sideM = new THREE.MeshStandardMaterial({ map: boxSideTex, roughness: 0.85, transparent: true, opacity: 1 });
  const frontM = new THREE.MeshStandardMaterial({ map: boxFrontTex, roughness: 0.85, transparent: true, opacity: 1 });
  const plainM = new THREE.MeshStandardMaterial({ map: cardboard(11), roughness: 0.85, transparent: true, opacity: 1 });
  const PANELS = [];
  const panel = (w, h, d, x, y, z, m, nm) => { const p = mesh(BOXG, new THREE.BoxGeometry(w, h, d), m, [x, y, z]); p.name = nm; PANELS.push(p); return p; };
  panel(BW, BH, PT, 0, 0, BD / 2 - PT / 2, frontM, 'box front');
  panel(BW, BH, PT, 0, 0, -BD / 2 + PT / 2, plainM, 'box back');
  panel(PT, BH, BD - 2 * PT, -BW / 2 + PT / 2, 0, 0, sideM, 'box side');
  panel(PT, BH, BD - 2 * PT, BW / 2 - PT / 2, 0, 0, sideM, 'box side');
  const BFLOOR = panel(BW - 2 * PT, PT, BD - 2 * PT, 0, -BH / 2 + PT / 2, 0, plainM, 'box floor'); BFLOOR.userData.ground = true;
  const BLID = panel(BW - 2 * PT, PT, BD - 2 * PT, 0, BH / 2 - PT / 2, 0, plainM, 'box lid');
  const faceLT = liveTex(512, 512, drawBoxFace);
  const FACE = mesh(BOXG, new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({ map: faceLT.tex, transparent: true, depthWrite: false, toneMapped: false }), [0, 0.22, BD / 2 + 0.003], { cast: false }); FACE.userData.noOcclude = true; FACE.renderOrder = 3;
  const STAMPM = mesh(BOXG, new THREE.PlaneGeometry(0.2, 0.235), new THREE.MeshStandardMaterial({ map: stampTex(true), roughness: 0.7, transparent: true }), [0.31, -0.3, BD / 2 + 0.004], { cast: false }); STAMPM.userData.noOcclude = true; STAMPM.renderOrder = 3;
  const STOOL = mesh(BOXIN, new THREE.BoxGeometry(0.32, 0.36, 0.3), new THREE.MeshStandardMaterial({ map: cardboard(13, '#a8865a'), roughness: 0.9 }), [0, -BH / 2 + PT + 0.18, -0.18]); STOOL.name = 'cushion';
  const WRAP = []; { const q = mulberry(23); const C = ['#e8453c', '#2a7de1', '#f5c400', '#2fb58a', '#c050c0']; for (let i = 0; i < 26; i++) { const w = mesh(BOXIN, new THREE.IcosahedronGeometry(0.035 + q() * 0.02, 0), std(C[i % 5], { roughness: 0.3, metalness: 0.4 }), [(q() - 0.5) * 0.8, -BH / 2 + PT + 0.03 + (i > 13 ? 0.05 : 0), (q() - 0.5) * 0.25 + 0.2], { cast: false }); w.scale.set(1.4, 0.5, 1); w.rotation.set(q() * 6, q() * 6, q() * 6); w.userData.noOcclude = true; WRAP.push(w); } }
  const XRAYCOL = new THREE.Color('#8fe3ff');

  // ================================================================ P: the lawn, the street, the sky
  const PG = mk('P');
  const lawn = mesh(PG, new THREE.PlaneGeometry(260, 220).rotateX(-Math.PI / 2), std(0xffffff, { map: lawnTex('#5f8a34', 60), roughness: 0.95 }), [0, 0, 0], { cast: false }); lawn.userData.ground = true; lawn.name = 'lawn';
  mesh(PG, new THREE.PlaneGeometry(260, 5).rotateX(-Math.PI / 2), std(0xffffff, { map: roadTex(), roughness: 0.9 }), [0, 0.006, ROADZ], { cast: false }).name = 'road';
  mesh(PG, new THREE.PlaneGeometry(260, 1.6).rotateX(-Math.PI / 2), std(0xffffff, { map: concTex(), roughness: 0.85 }), [0, 0.012, ROADZ - 3.3], { cast: false });
  const path = mesh(PG, new THREE.PlaneGeometry(1.2, 7.6).rotateX(-Math.PI / 2), std(0xffffff, { map: concTex([1, 5]), roughness: 0.85 }), [0.6, 0.01, 6.9], { cast: false }); path.userData.ground = true; path.name = 'front path';
  const HOUSE = new THREE.Group(); PG.add(HOUSE);
  { const clapM = std(0xffffff, { map: clapTex('#8fd6c0', 77), roughness: 0.85 });
    mesh(HOUSE, new THREE.BoxGeometry(7.0, 3.0, 6.0), clapM, [0, 1.9, 0]).name = 'house';
    mesh(HOUSE, new THREE.BoxGeometry(7.1, 0.4, 6.1), std('#8a7a6a', { roughness: 0.95 }), [0, 0.2, 0]);
    for (const x of [-2.2, 2.2]) { mesh(HOUSE, new THREE.BoxGeometry(1.2, 1.1, 0.06), std('#dff2ff', { roughness: 0.1, metalness: 0.2 }), [x, 2.0, 3.0]); mesh(HOUSE, new THREE.BoxGeometry(1.32, 1.22, 0.04), frameM, [x, 2.0, 2.99]); }
    mesh(HOUSE, new THREE.BoxGeometry(1.0, 2.1, 0.06), std('#e0785e', { roughness: 0.6 }), [0.5, 1.45, 3.02]);
    mesh(HOUSE, new THREE.BoxGeometry(1.6, 0.16, 0.7), std('#b8b0a2', { roughness: 0.9 }), [0.5, 0.08, 3.35]).name = 'step';
    const sh = new THREE.Shape(); sh.moveTo(-3.5, 0); sh.lineTo(3.5, 0); sh.lineTo(0, 1.8); sh.closePath();
    const rg = new THREE.ExtrudeGeometry(sh, { depth: 7.6, bevelEnabled: false }); rg.translate(0, 0, -3.8); rg.rotateY(Math.PI / 2);
    mesh(HOUSE, rg, std(0xffffff, { map: shingleTex('#6a4e44', 9), roughness: 0.85 }), [0, 3.4, 0]).name = 'roof';
    const mb = makeMailbox(); mb.position.set(-0.6, 0, ROADZ - 4.3); PG.add(mb); }
  { const q = mulberry(8); const PAST = ['#ffc98a', '#c7b3f0', '#ffd6e0', '#9ccff5', '#ffe08a', '#b9e48f', '#ff9f8f'];
    let k = 0; for (let ix = -6; ix <= 8; ix++) for (const z of [-14, 0, 26, 38]) { const x = ix * 12 + (z % 7); if (Math.abs(x) < 6 && z === 0) continue; const b = makeBungalow(q, { color: PAST[k++ % PAST.length] }); b.position.set(x, 0, z); if (z > ROADZ) b.rotation.y = Math.PI; PG.add(b); }
    for (let i = 0; i < 60; i++) { const tr = makeLeafyTree(q, 0.9 + q() * 0.5); const x = -80 + q() * 180, z = -40 + q() * 100; if (Math.abs(z - ROADZ) < 4 || (Math.abs(x) < 7 && z > -4 && z < 11) || (Math.abs(x - 2) < 9 && z > 3 && z < 20)) continue; tr.position.set(x, 0, z); PG.add(tr); } }
  const CARP = makeCar('#ff9f8f'); CARP.position.set(-5.5, 0, ROADZ + 1.2); PG.add(CARP);
  // the plane ticket (frame 1, in your hand) and the close-up stamp and long ticket (n1)
  const TICKH = new THREE.Group(); scene.add(TICKH);
  mesh(TICKH, new THREE.PlaneGeometry(0.1, 0.2), new THREE.MeshStandardMaterial({ map: ticketTex, roughness: 0.6, side: THREE.DoubleSide }), [0, 0, 0], { cast: false }).name = 'ticket';
  TICKH.children[0].material.map = ticketTex.clone(); TICKH.children[0].material.map.repeat.set(1, 0.12); TICKH.children[0].material.map.offset.set(0, 0.88); TICKH.children[0].material.map.needsUpdate = true;
  const CU = new THREE.Group(); CU.position.set(2.2, 1.45, 6.4); PG.add(CU);       // the comparison, floating in front of the box
  const CSTAMP = mesh(CU, new THREE.PlaneGeometry(0.11, 0.13), new THREE.MeshStandardMaterial({ map: stampTex(), roughness: 0.6, side: THREE.DoubleSide }), [-0.17, 0, 0], { cast: false }); CSTAMP.name = 'stamp';
  const ctTex = ticketTex.clone(); ctTex.needsUpdate = true;
  const CTICK = mesh(CU, new THREE.PlaneGeometry(0.16, 1).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ map: ctTex, roughness: 0.6, side: THREE.DoubleSide }), [0.1, 0.09, 0], { cast: false }); CTICK.name = 'plane ticket';
  const CROLL = mesh(CU, new THREE.CylinderGeometry(0.026, 0.026, 0.16, 16).rotateZ(Math.PI / 2), std('#f4f7fb', { roughness: 0.6 }), [0.1, 0, 0.01], { cast: false });
  // the plane (our own: plain white, no airline marks)
  const PLANE = new THREE.Group(); PG.add(PLANE);
  const bellyM = std('#e8ecf0', { roughness: 0.35, metalness: 0.2, transparent: true, opacity: 1 });
  { const white = std('#f6f8fa', { roughness: 0.35, metalness: 0.2 });
    mesh(PLANE, new THREE.CylinderGeometry(2.0, 2.0, 30, 28, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), white, [0, 0, 0], { cast: false });
    mesh(PLANE, new THREE.CylinderGeometry(2.0, 2.0, 30, 28, 1, true, Math.PI, Math.PI).rotateZ(Math.PI / 2), bellyM, [0, 0, 0], { cast: false }).name = 'plane belly';
    const nose = mesh(PLANE, new THREE.SphereGeometry(2.0, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), white, [15, 0, 0], { cast: false }); nose.rotation.z = -Math.PI / 2; nose.scale.set(1, 1.7, 1);
    const tail = mesh(PLANE, new THREE.ConeGeometry(2.0, 8, 24), white, [-19, 0.5, 0], { cast: false }); tail.rotation.z = Math.PI / 2;
    mesh(PLANE, new THREE.BoxGeometry(6, 0.35, 34), white, [1, -0.8, 0], { cast: false });
    mesh(PLANE, new THREE.BoxGeometry(4, 5.5, 0.35), white, [-20, 3.6, 0], { cast: false });
    mesh(PLANE, new THREE.BoxGeometry(3.2, 0.3, 11), white, [-20.5, 0.9, 0], { cast: false });
    for (const z of [-6.5, 6.5]) mesh(PLANE, new THREE.CylinderGeometry(1.0, 1.0, 4, 18).rotateZ(Math.PI / 2), std('#c8ced6', { metalness: 0.5, roughness: 0.3 }), [3, -1.6, z], { cast: false });
    mesh(PLANE, new THREE.BoxGeometry(30.5, 0.5, 4.05), std('#2a6ab8', { roughness: 0.4 }), [0, 0.2, 0], { cast: false }); }
  const PCARGO = new THREE.Group(); PLANE.add(PCARGO);
  { const q = mulberry(31); for (let i = 0; i < 26; i++) { const s = 0.6 + q() * 0.6; const m = new THREE.MeshBasicMaterial({ color: i === 13 ? '#ffd23a' : (i % 3 ? '#e8b878' : '#d89a58'), transparent: true, depthTest: false, toneMapped: false }); const b = mesh(PCARGO, new THREE.BoxGeometry(s, s * 0.8, s), m, [-11 + (i % 13) * 1.8, -1.1 + Math.floor(i / 13) * 0.5 - (i === 13 ? 0 : 0), (q() - 0.5) * 1.2], { cast: false }); b.renderOrder = 7; b.userData.noOcclude = true; } }
  const PCLOUDS = []; { const q = mulberry(41); for (let i = 0; i < 18; i++) { const c = mesh(PG, new THREE.PlaneGeometry(1, 0.6), new THREE.MeshBasicMaterial({ map: sTex, transparent: true, depthWrite: false, opacity: 0.9, toneMapped: false }), [(q() - 0.5) * 160, 40 + q() * 30, PLZ - 20 - q() * 40], { cast: false }); const s = 14 + q() * 18; c.scale.set(s, s, 1); noOcclude(c); PCLOUDS.push(c); } }

  // ================================================================ H: the cargo hold
  const HG = mk('H');
  { const fl = mesh(HG, new THREE.PlaneGeometry(14, 6.4).rotateX(-Math.PI / 2), std('#5a5e66', { roughness: 0.7, metalness: 0.3 }), [0, 0, 0], { cast: false }); fl.userData.ground = true; fl.name = 'hold floor';
    for (let x = -6.5; x <= 6.5; x += 0.5) if (Math.abs(x) > 0.9) mesh(HG, new THREE.CylinderGeometry(0.03, 0.03, 5.6, 8).rotateX(Math.PI / 2), darkMetal, [x, 0.03, 0], { cast: false });
    const shell = mesh(HG, new THREE.CylinderGeometry(3.2, 3.2, 14, 32, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), std('#c8ccd2', { roughness: 0.7, side: THREE.DoubleSide }), [0, 0, 0], { cast: false }); shell.name = 'hold wall';
    for (let x = -6.5; x <= 6.5; x += 1.3) { if (Math.abs(x) < 1.0) continue; const rib = mesh(HG, new THREE.TorusGeometry(3.18, 0.05, 6, 24, Math.PI), darkMetal, [x, 0, 0], { cast: false }); rib.rotation.y = Math.PI / 2; }
    const q = mulberry(51); for (let i = 0; i < 40; i++) { const s = 0.35 + q() * 0.5; const x = -6 + (i % 14) * 0.9, z = i < 14 ? -2.2 : i < 28 ? 2.2 : -1.5, y = i >= 28 ? 0.75 : 0; if (Math.abs(x) < 1.9 && z > 0) continue; const b = mesh(HG, new THREE.BoxGeometry(s, s * 0.8, s), std(0xffffff, { map: cardboard(60 + i), roughness: 0.85 }), [x, y + s * 0.4, z + (q() - 0.5) * 0.3], { cast: false }); b.rotation.y = (q() - 0.5) * 0.3; b.name = 'parcel'; }
    const netM = new THREE.LineBasicMaterial({ color: '#2a2e36' }); for (let i = 0; i < 9; i++) { const g = new THREE.BufferGeometry().setFromPoints([v3(-6 + i * 1.5, 0.1, -2.6), v3(-6 + i * 1.5, 2.2, -2.0)]); HG.add(new THREE.Line(g, netM)); }
    for (const x of [-4, 0, 4]) mesh(HG, new THREE.BoxGeometry(0.8, 0.06, 0.2), new THREE.MeshStandardMaterial({ color: '#fff6e0', emissive: '#fff0d0', emissiveIntensity: 1.2 }), [x, 3.1, 0], { cast: false }); }

  // ================================================================ O: the post office
  const OG = mk('O');
  { const fl = mesh(OG, new THREE.PlaneGeometry(12, 10).rotateX(-Math.PI / 2), std(0xffffff, { map: (() => { const t = woodTex('#9a6a44', { planks: 9, seed: 15 }); t.repeat.set(3, 3); return t; })(), roughness: 0.6 }), [0, 0, 1], { cast: false }); fl.userData.ground = true; fl.name = 'post office floor';
    const wallM = std(0xffffff, { map: plasterTex('#f4e2c4', 33), roughness: 0.92 });
    mesh(OG, new THREE.BoxGeometry(12, 3.4, 0.1), wallM, [0, 1.7, -2.2]).name = 'wall';
    mesh(OG, new THREE.BoxGeometry(0.1, 3.4, 10), wallM, [-4.5, 1.7, 1]).name = 'wall';
    mesh(OG, new THREE.BoxGeometry(12, 0.12, 0.04), std('#c03a2a'), [0, 2.4, -2.14], { cast: false });
    // the counter
    mesh(OG, new RoundedBoxGeometry(2.2, 1.05, 0.7, 2, 0.02), std('#6a4a32', { roughness: 0.55 }), [-2.1, 0.525, -0.6]).name = 'counter';
    mesh(OG, new THREE.BoxGeometry(2.3, 0.05, 0.8), std('#d8d2c6', { roughness: 0.4 }), [-2.1, 1.07, -0.6]).name = 'counter';
    // shelves of parcels
    for (const [x0, w] of [[-2.6, 3.2], [1.9, 2.6]]) { const g = new THREE.Group(); g.position.set(x0, 0, -1.9); OG.add(g);
      for (const y of [0.4, 1.1, 1.8, 2.5]) mesh(g, new THREE.BoxGeometry(w, 0.04, 0.5), std('#8a6a4a', { roughness: 0.7 }), [0, y, 0]);
      const q = mulberry(70 + x0 * 10); for (const y of [0.42, 1.12, 1.82]) for (let x = -w / 2 + 0.25; x < w / 2 - 0.2; x += 0.42 + q() * 0.1) { const s = 0.25 + q() * 0.22; mesh(g, new THREE.BoxGeometry(s, s * 0.9, 0.36), std(0xffffff, { map: cardboard(80 + Math.round(x * 10 + y * 7)), roughness: 0.85 }), [x, y + s * 0.45, 0], { cast: false }); } }
    // the parcel scale: a platform you stand on, a column and a round dial beside it
    const plat = mesh(OG, new RoundedBoxGeometry(0.9, PLAT, 0.9, 2, 0.015), std('#b8bcc4', { metalness: 0.5, roughness: 0.35 }), [SCL.x, PLAT / 2, SCL.z]); plat.name = 'scale platform';
    const ptop = mesh(OG, new THREE.PlaneGeometry(0.86, 0.86).rotateX(-Math.PI / 2), std('#3a3e46', { roughness: 0.8 }), [SCL.x, PLAT + 0.001, SCL.z], { cast: false }); ptop.userData.ground = true; ptop.name = 'scale top';
    mesh(OG, new THREE.CylinderGeometry(0.05, 0.06, DIAL.y, 12), metal, [DIAL.x, DIAL.y / 2, DIAL.z - 0.06]).name = 'scale column';
    mesh(OG, new THREE.BoxGeometry(0.3, 0.04, 0.3), metal, [DIAL.x, 0.02, DIAL.z - 0.06]); }
  const dialLT = liveTex(512, 512, (g, W, H, st) => {
    g.fillStyle = '#fbf8f0'; g.beginPath(); g.arc(W / 2, H / 2, W / 2 - 6, 0, 7); g.fill(); g.lineWidth = 14; g.strokeStyle = '#2a2a30'; g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const ang = (v) => Math.PI * 0.75 + (v / 80) * Math.PI * 1.5;
    for (let v = 0; v <= 80; v += 5) { const a = ang(v), big = v % 10 === 0; g.lineWidth = big ? 7 : 4; g.strokeStyle = v > 70 ? '#e8453c' : '#2a2a30'; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * 200, H / 2 + Math.sin(a) * 200); g.lineTo(W / 2 + Math.cos(a) * (big ? 168 : 182), H / 2 + Math.sin(a) * (big ? 168 : 182)); g.stroke(); if (big) { g.fillStyle = v >= 70 ? '#e8453c' : '#2a2a30'; g.font = '900 30px Inter'; g.fillText(String(v), W / 2 + Math.cos(a) * 138, H / 2 + Math.sin(a) * 138); } }
    g.fillStyle = '#e8453c'; g.font = '900 34px Inter'; g.fillText('MAX 70 lb', W / 2, H / 2 + 120);
    g.fillStyle = '#2a2a30'; g.font = '900 30px Inter'; g.fillText('lb', W / 2, H / 2 + 70);
    if (!st.gone) { const a = st.a; g.save(); g.translate(W / 2, H / 2); g.rotate(a); g.fillStyle = '#c0392b'; g.beginPath(); g.moveTo(-8, 18); g.lineTo(186, 0); g.lineTo(-8, -18); g.closePath(); g.fill(); g.restore(); }
    g.fillStyle = '#2a2a30'; g.beginPath(); g.arc(W / 2, H / 2, 20, 0, 7); g.fill();
    if (st.crack) { g.strokeStyle = 'rgba(40,40,50,0.8)'; g.lineWidth = 4; const r = mulberry(3); for (let i = 0; i < 9; i++) { let x = W / 2 + 60, y = H / 2 - 80; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { const a = i / 9 * Math.PI * 2 + (r() - 0.5) * 0.5; x += Math.cos(a) * (30 + r() * 40); y += Math.sin(a) * (30 + r() * 40); g.lineTo(x, y); } g.stroke(); } }
  });
  const DIALG = new THREE.Group(); DIALG.position.copy(DIAL); OG.add(DIALG);
  mesh(DIALG, new THREE.CylinderGeometry(0.27, 0.27, 0.08, 40).rotateX(Math.PI / 2), darkMetal, [0, 0, -0.03]).name = 'scale dial';
  mesh(DIALG, new THREE.CircleGeometry(0.25, 40), new THREE.MeshBasicMaterial({ map: dialLT.tex, toneMapped: false }), [0, 0, 0.012], { cast: false });
  const NEEDLE = mesh(OG, new THREE.BoxGeometry(0.17, 0.02, 0.006), std('#c0392b', { roughness: 0.5 }), [0, -50, 0], { cast: false }); NEEDLE.userData.noOcclude = true;

  // ================================================================ C: the sorting centre
  const CG = mk('C');
  const SKY_DAY = new THREE.Color('#fff6e0'), SKY_NIGHT = new THREE.Color('#1a2a5a');
  const skyM = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6e0', emissiveIntensity: 1.3 });
  { const fl = mesh(CG, new THREE.PlaneGeometry(80, 50).rotateX(-Math.PI / 2), std(0xffffff, { map: concTex([10, 6], '#9a9890', 5), roughness: 0.8 }), [0, 0, 0], { cast: false }); fl.userData.ground = true; fl.name = 'sorting floor';
    for (const x of [-20, 0, 20]) for (const z of [-8, 8]) mesh(CG, new THREE.PlaneGeometry(0.15, 50).rotateX(-Math.PI / 2), std('#f5c400'), [x + z * 0.1, 0.004, 0], { cast: false });
    const wallM = std('#c8ccd0', { roughness: 0.8, metalness: 0.2 });
    mesh(CG, new THREE.BoxGeometry(80, 12, 0.3), wallM, [0, 6, -14]).name = 'wall';
    mesh(CG, new THREE.BoxGeometry(80, 12, 0.3), wallM, [0, 6, 16]).name = 'wall';
    mesh(CG, new THREE.BoxGeometry(0.3, 12, 30), wallM, [26, 6, 1]).name = 'wall';
    // the roof, with skylight strips (one is open: the camera leaves through it)
    for (let z = -13; z <= 15; z += 4) { mesh(CG, new THREE.BoxGeometry(80, 0.3, 2.6), std('#8a8e94', { roughness: 0.7 }), [0, 12.15, z]).name = 'roof'; }
    for (let z = -11; z <= 13; z += 4) for (let x = -36; x <= 36; x += 6) { if (Math.abs(x - 12) < 2 && Math.abs(z - 1) < 2) continue; mesh(CG, new THREE.PlaneGeometry(5.6, 1.3).rotateX(Math.PI / 2), skyM, [x, 12.02, z], { cast: false }).name = 'skylight'; }
    for (const z of [-11, -3, 5, 13]) mesh(CG, new THREE.BoxGeometry(80, 0.5, 0.25), darkMetal, [0, 11.6, z]);
    for (const x of [-24, -12, 0, 24]) for (const z of [-10, 11]) mesh(CG, new THREE.BoxGeometry(0.4, 12, 0.4), std('#e8b040', { roughness: 0.5 }), [x, 6, z]).name = 'pillar';
    mesh(CG, new THREE.BoxGeometry(0.4, 12, 0.4), std('#e8b040', { roughness: 0.5 }), [CAL.x, 6, CAL.z - 0.3]).name = 'pillar'; }
  // the belts: a frame, a moving belt surface, legs
  const beltTex = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#26282c'; g.fillRect(0, 0, w, h); g.fillStyle = '#34373c'; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 3); }, { repeat: [1, 1] });
  const BELTS = [];
  function belt(x0, x1, y, z, { along = 'x', speed = 2.2, w = 1.1 } = {}) {
    const L = Math.abs(x1 - x0), g = new THREE.Group(); CG.add(g);
    const mid = (x0 + x1) / 2; g.position.set(along === 'x' ? mid : z, 0, along === 'x' ? z : mid); if (along === 'z') g.rotation.y = Math.PI / 2;
    const tex = beltTex.clone(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, L / 0.5); tex.needsUpdate = true;
    mesh(g, new THREE.BoxGeometry(L, 0.16, w + 0.16), metal, [0, y - 0.1, 0]).name = 'conveyor';
    const top = mesh(g, new THREE.PlaneGeometry(w, L).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), std(0xffffff, { map: tex, roughness: 0.8 }), [0, y + 0.002, 0], { cast: false }); top.userData.ground = true; top.name = 'belt';
    for (const s of [-1, 1]) mesh(g, new THREE.BoxGeometry(L, 0.12, 0.05), std('#e8b040', { roughness: 0.5 }), [0, y + 0.04, s * (w / 2 + 0.06)], { cast: false });
    for (let x = -L / 2 + 0.6; x < L / 2; x += 3) for (const s of [-1, 1]) mesh(g, new THREE.BoxGeometry(0.08, y - 0.18, 0.08), metal, [x, (y - 0.18) / 2, s * (w / 2)], { cast: false });
    BELTS.push({ tex, speed, L }); return g;
  }
  belt(UB.x0, UB.x1, UB.y, 0, { speed: 3.5 });
  belt(LB.x0, LB.x1 + 1.6, LB.y, 0, { speed: 2.5 });
  belt(-30, 24, 1.2, -6, { speed: 2.0 }); belt(-30, 24, 3.6, 7.5, { speed: 2.6 }); belt(-30, 24, 1.0, 10.5, { speed: 1.8 });
  belt(-12, 14, 4.6, -8, { along: 'z', speed: 2.4 }); belt(-12, 14, 2.8, 20, { along: 'z', speed: 2.0 });
  // the chute: a slide from the top belt down to the lower belt
  { const g = new THREE.Group(); CG.add(g); const a = v3(UB.x1, UB.y, 0), b = v3(LB.x0, LB.y, 0), L = a.distanceTo(b), ang = Math.atan2(a.y - b.y, b.x - a.x);
    g.position.copy(a.clone().add(b).multiplyScalar(0.5)); g.rotation.z = -ang;
    mesh(g, new THREE.BoxGeometry(L, 0.06, 1.3), std('#b8bcc4', { metalness: 0.7, roughness: 0.25 }), [0, -0.05, 0], { cast: false }).name = 'chute';
    for (const s of [-1, 1]) mesh(g, new THREE.BoxGeometry(L, 0.4, 0.05), std('#e8b040', { roughness: 0.5 }), [0, 0.15, s * 0.68], { cast: false }); }
  // moving parcels on every belt (one instanced mesh)
  const PQ = mulberry(91), NPAR = 150;
  const parM = new THREE.MeshStandardMaterial({ map: cardboard(17), roughness: 0.85 });
  const PAR = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), parM, NPAR); PAR.castShadow = true; PAR.receiveShadow = true; CG.add(PAR); PAR.name = 'parcels'; PAR.userData.noOcclude = true;
  const PARD = []; { const lanes = [[-30, 24, 1.2, -6, 'x', 2.0], [-30, 24, 3.6, 7.5, 'x', 2.6], [-30, 24, 1.0, 10.5, 'x', 1.8], [-12, 14, 4.6, -8, 'z', 2.4], [-12, 14, 2.8, 20, 'z', 2.0], [UB.x0, UB.x1, UB.y, 0, 'x', 3.5]];
    for (let i = 0; i < NPAR; i++) { const l = lanes[i % lanes.length]; PARD.push({ l, o: PQ() * Math.abs(l[1] - l[0]), s: v3(0.35 + PQ() * 0.4, 0.25 + PQ() * 0.3, 0.3 + PQ() * 0.4), r: (PQ() - 0.5) * 0.4 }); } }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = v3(), _s = v3();
  // the wall calendar (days passing) and the rulebook page
  const calLT = liveTex(256, 320, (g, W, H, st) => { g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, W, H); g.fillStyle = '#e8453c'; g.fillRect(0, 0, W, 80); g.fillStyle = '#ffffff'; g.font = '900 44px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DAY', W / 2, 42); g.fillStyle = '#1a2a4a'; g.font = '900 170px Inter'; g.fillText(String(st.d), W / 2, 200); });
  const CALM = mesh(CG, new THREE.PlaneGeometry(0.62, 0.78), new THREE.MeshStandardMaterial({ map: calLT.tex, roughness: 0.8 }), [CAL.x, CAL.y, CAL.z - 0.09], { cast: false }); CALM.name = 'calendar';
  const ruleLT = liveTex(800, 1000, (g, W, H, st) => {
    g.fillStyle = '#fcfaf4'; g.fillRect(0, 0, W, H); g.fillStyle = '#1a2a4a'; g.font = '900 60px Inter'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('THE RULES:', 60, 90); g.font = '700 36px Inter'; g.fillStyle = '#5a6478'; g.fillText('LIVE ANIMALS YOU MAY MAIL', 60, 160);
    g.fillStyle = '#9aa4b8'; for (let y = 210; y < 270; y += 24) g.fillRect(60, y, W - 120 - ((y * 7) % 90), 10);
    const rows = [['BEES', true], ['DAY-OLD CHICKS', true], ['SOME BIRDS', true], ['PEOPLE', false]];
    rows.forEach(([s, ok], i) => { if (st.n <= i) return; const y = 360 + i * 150; g.fillStyle = '#1a2a4a'; g.font = '900 70px Inter'; g.fillText(s, 60, y);
      g.lineWidth = 18; g.lineCap = 'round'; g.strokeStyle = ok ? '#1fbf6a' : '#ff3b4e'; g.beginPath();
      if (ok) { g.moveTo(W - 190, y); g.lineTo(W - 150, y + 40); g.lineTo(W - 80, y - 40); } else { g.moveTo(W - 180, y - 45); g.lineTo(W - 90, y + 45); g.moveTo(W - 90, y - 45); g.lineTo(W - 180, y + 45); } g.stroke(); });
  });
  const PAGEM = mesh(CG, new THREE.PlaneGeometry(3.2, 4.0), new THREE.MeshStandardMaterial({ map: ruleLT.tex, roughness: 0.85, side: THREE.DoubleSide }), [PAGE.x, PAGE.y, PAGE.z], { cast: false }); PAGEM.name = 'rulebook'; noOcclude(PAGEM);
  const SHAFTS = []; for (let i = 0; i < 5; i++) { const s = mesh(CG, new THREE.PlaneGeometry(1.6, 12), new THREE.MeshBasicMaterial({ map: sTex, color: '#fff2d0', transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), [6 + i * 4, 6, -1 + (i % 2) * 3], { cast: false }); s.rotation.z = 0.25; s.userData.noOcclude = true; s.userData.noDepth = true; SHAFTS.push(s); }

  // ================================================================ T: 1913-1914 (generic, sepia)
  const TG = mk('T');
  { const gr = mesh(TG, new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), std(0xffffff, { map: lawnTex('#7a8a4a', 70, 29), roughness: 0.95 }), [0, 0, 0], { cast: false }); gr.userData.ground = true; gr.name = 'field';
    const rd = mesh(TG, new THREE.PlaneGeometry(4, 120).rotateX(-Math.PI / 2), std(0xffffff, { map: dirtTex(), roughness: 0.95 }), [0, 0.008, 0], { cast: false }); rd.userData.ground = true; rd.name = 'dirt road';
    const fp = mesh(TG, new THREE.PlaneGeometry(1.4, 10).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), std(0xffffff, { map: dirtTex(), roughness: 0.95 }), [6.5, 0.009, -8], { cast: false }); fp.userData.ground = true; fp.name = 'farm path';
    const fh = makeBungalow(mulberry(3), { color: '#f2ece0', roof: '#6a5a4a', door: '#5a3a2a', lit: 0.2 }); fh.position.set(14.5, 0, -8); fh.rotation.y = -Math.PI / 2; TG.add(fh);
    const postM = std('#7a5a3a', { roughness: 0.9 }); for (let z = -50; z <= 50; z += 2.5) for (const x of [-3, 3]) { if (x > 0 && z > -10.5 && z < -5.5) continue; mesh(TG, new THREE.BoxGeometry(0.1, 1.0, 0.1), postM, [x, 0.5, z], { cast: false }); }
    for (const x of [-3, 3]) for (const y of [0.45, 0.85]) { const g1 = mesh(TG, new THREE.BoxGeometry(0.04, 0.06, 100), postM, [x, y, 0], { cast: false }); if (x > 0) g1.visible = false; }
    const q = mulberry(61); for (let i = 0; i < 50; i++) { const x = (q() - 0.5) * 160, z = -80 + q() * 140; if (Math.abs(x) < 8 || (Math.abs(z - TRAINZ) < 6)) continue; const tr = makeLeafyTree(q, 1.0 + q() * 0.6); tr.position.set(x, 0, z); TG.add(tr); }
    // the railway
    for (const s of [-0.72, 0.72]) mesh(TG, new THREE.BoxGeometry(400, 0.1, 0.08), metal, [0, 0.12, TRAINZ + s], { cast: false });
    for (let x = -200; x < 200; x += 0.8) mesh(TG, new THREE.BoxGeometry(0.2, 0.08, 2.2), std('#5a4030', { roughness: 0.9 }), [x, 0.04, TRAINZ], { cast: false }); }
  const TRAIN = new THREE.Group(); TG.add(TRAIN);
  { const blk = std('#1e1e22', { metalness: 0.5, roughness: 0.45 }), red = std('#7a2a22', { roughness: 0.6 }), wood = std(0xffffff, { map: woodTex('#5a3a2a', { planks: 6, seed: 21 }), roughness: 0.7 });
    // the locomotive (in front, +x)
    const L = new THREE.Group(); L.position.set(11, 0, 0); TRAIN.add(L);
    mesh(L, new THREE.CylinderGeometry(0.9, 0.9, 5.5, 24).rotateZ(Math.PI / 2), blk, [0.6, 1.9, 0]).name = 'locomotive';
    mesh(L, new THREE.BoxGeometry(2.4, 2.6, 2.4), blk, [-2.6, 2.1, 0]).name = 'locomotive';
    mesh(L, new THREE.CylinderGeometry(0.3, 0.4, 1.2, 14), blk, [2.6, 3.2, 0]);
    mesh(L, new THREE.BoxGeometry(6.6, 0.4, 2.3), red, [-0.2, 0.75, 0]);
    for (const x of [-2.6, -1.0, 0.6, 2.2]) for (const z of [-1.0, 1.0]) mesh(L, new THREE.CylinderGeometry(0.55, 0.55, 0.15, 20).rotateX(Math.PI / 2), red, [x, 0.6, z], { cast: false });
    // the mail car (our own lettering: "U.S. MAIL" is generic public lettering, no logo)
    mesh(TRAIN, new THREE.BoxGeometry(12, 0.25, 2.8), wood, [0, 1.12, 0]).name = 'mail car floor';
    const fl = mesh(TRAIN, new THREE.PlaneGeometry(11.8, 2.7).rotateX(-Math.PI / 2), wood, [0, 1.25, 0], { cast: false }); fl.userData.ground = true; fl.name = 'mail car floor';
    const sideTex = canvasTex(1024, 256, (g, w, h) => { g.fillStyle = '#5a2a1e'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 3; for (let x = 0; x < w; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } g.fillStyle = '#e8d8a8'; g.font = '900 64px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RAILWAY MAIL', w * 0.25, h * 0.35); });
    const sm = std(0xffffff, { map: sideTex, roughness: 0.7 });
    mesh(TRAIN, new THREE.BoxGeometry(12, 2.6, 0.12), sm, [0, 2.55, -1.4]).name = 'mail car wall';
    for (const [x, w] of [[-3.9, 4.2], [3.9, 4.2]]) mesh(TRAIN, new THREE.BoxGeometry(w, 2.6, 0.12), sm, [x, 2.55, 1.4]).name = 'mail car wall';   // the open door in the middle (x -1.8..1.8)
    mesh(TRAIN, new THREE.BoxGeometry(3.6, 0.5, 0.12), sm, [0, 3.6, 1.4]);
    for (const s of [-1, 1]) mesh(TRAIN, new THREE.BoxGeometry(0.12, 2.6, 2.8), sm, [s * 6, 2.55, 0]);
    mesh(TRAIN, new THREE.BoxGeometry(12.4, 0.2, 3.1), std('#3a2a22', { roughness: 0.7 }), [0, 3.95, 0]);
    for (const x of [-4.5, -3.2, 3.2, 4.5]) for (const z of [-1.0, 1.0]) mesh(TRAIN, new THREE.CylinderGeometry(0.45, 0.45, 0.15, 18).rotateX(Math.PI / 2), blk, [x, 0.5, z], { cast: false });
    // mail sacks inside
    for (const [x, z] of [[-4.6, -0.6], [-4.0, 0.2], [4.4, -0.4], [4.9, 0.5]]) mesh(TRAIN, new THREE.SphereGeometry(0.4, 14, 10), std('#c8b890', { roughness: 0.95 }), [x, 1.6, z], { cast: false }).scale.set(1, 1.1, 0.8); }
  const SMOKE = []; for (let i = 0; i < 10; i++) { const s = mesh(TG, new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sTex, color: '#e8e2d6', transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false }), [0, -50, 0], { cast: false }); s.userData.noOcclude = true; s.userData.noDepth = true; SMOKE.push(s); }
  // the baby bundle (a swaddled bundle with a parcel tag; never a box)
  const BUNDLE = new THREE.Group(); scene.add(BUNDLE);
  { mesh(BUNDLE, new THREE.SphereGeometry(0.1, 18, 12), std('#f6f2ea', { roughness: 0.95 }), [0, 0, 0], { cast: false }).scale.set(1, 0.9, 2.2);
    mesh(BUNDLE, new THREE.SphereGeometry(0.062, 16, 12), std('#f0c2a0', { roughness: 0.7 }), [0, 0.035, 0.2], { cast: false });
    mesh(BUNDLE, new THREE.SphereGeometry(0.07, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), std('#f6f2ea', { roughness: 0.95 }), [0, 0.04, 0.18], { cast: false }).rotation.x = 0.9;
    const tag = mesh(BUNDLE, new THREE.PlaneGeometry(0.07, 0.085), new THREE.MeshStandardMaterial({ map: stampTex(), roughness: 0.7, side: THREE.DoubleSide }), [0.09, 0.03, 0.0], { cast: false }); tag.rotation.y = Math.PI / 2; tag.name = 'stamp tag'; }
  BUNDLE.traverse((o) => { if (o.isMesh) o.name = o.name || 'bundle'; });
  // the notice and the rubber stamp (n13)
  const noticeLT = liveTex(800, 1000, (g, W, H, st) => { g.fillStyle = '#f2e6c8'; g.fillRect(0, 0, W, H); g.fillStyle = '#3a2a1a'; g.font = '900 64px Inter'; g.textAlign = 'center'; g.fillText('POST OFFICE', W / 2, 120); g.fillText('NOTICE', W / 2, 200); g.fillStyle = 'rgba(58,42,26,0.45)'; for (let y = 280; y < 820; y += 34) g.fillRect(80, y, W - 160 - ((y * 13) % 120), 12);
    if (st.stamp) { g.save(); g.translate(W / 2, 560); g.rotate(-0.12); g.strokeStyle = '#c0281e'; g.lineWidth = 16; g.strokeRect(-330, -110, 660, 220); g.fillStyle = '#c0281e'; g.font = '900 96px Inter'; g.textBaseline = 'middle'; g.fillText('NO CHILDREN', 0, -18); g.font = '900 44px Inter'; g.fillText('BY PARCEL POST', 0, 62); g.restore(); } });
  const NOTICE = mesh(scene, new THREE.PlaneGeometry(1.6, 2.0), new THREE.MeshStandardMaterial({ map: noticeLT.tex, roughness: 0.85, side: THREE.DoubleSide }), [0, -80, 0], { cast: false }); NOTICE.name = 'notice'; noOcclude(NOTICE);
  const RSTAMP = new THREE.Group(); scene.add(RSTAMP);
  { mesh(RSTAMP, new THREE.BoxGeometry(1.4, 0.14, 0.5), std('#3a2a1a', { roughness: 0.6 }), [0, 0, 0], { cast: false }); mesh(RSTAMP, new THREE.CylinderGeometry(0.12, 0.16, 0.6, 14), std('#7a4a2a', { roughness: 0.5 }), [0, 0.37, 0], { cast: false }); mesh(RSTAMP, new THREE.SphereGeometry(0.2, 14, 10), std('#7a4a2a', { roughness: 0.5 }), [0, 0.72, 0], { cast: false }); }
  RSTAMP.traverse((o) => { if (o.isMesh) o.userData.noOcclude = true; });

  // ================================================================ the people
  const host = makeHuman(PRESETS.host, 7); scene.add(host.root);
  host.root.traverse((o) => { if (o.material && o.material.sheen !== undefined && o.material.emissive) o.material.emissive.multiplyScalar(0.25); });
  const lowestY = (o) => { let m = 1e9; const v = v3(); o.traverse((c) => { if (!c.isMesh || c.material.depthWrite === false) return; const p = c.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(c.matrixWorld); m = Math.min(m, v.y); } }); return m; };
  const soleOf = (H) => { for (let i = 0; i < 6; i++) H.update(0, { pos: v3(), yaw: 0 }); H.root.updateMatrixWorld(true); return -Math.min(lowestY(H.legs.L.kn), lowestY(H.legs.R.kn)); };
  const SOLE = soleOf(host);
  // the seated host: where the soles sit for a given seat height (measured, not assumed)
  for (let i = 0; i < 6; i++) host.update(0, { pos: v3(), yaw: 0, sit: 0.45 }); host.root.updateMatrixWorld(true);
  const SITSOLE = -Math.min(lowestY(host.legs.L.kn), lowestY(host.legs.R.kn));     // soles below the root, seated at 0.45
  // 1913: a mail carrier in a grey-blue uniform and cap; 1914: a little girl in a coat and a railway mail clerk
  const CARRIER = makeHuman({ ...PRESETS.mC, beard: { style: 'goatee', color: '#4a2e1a' }, outfit: { kind: 'blazer', top: '#4a5a6e', shirt: '#ece6d6', stripe: '#ece6d6', pants: '#4a5a6e', shoes: '#2a1a10' } }, 11); scene.add(CARRIER.root);
  const GIRL = makeHuman({ ...PRESETS.kid, hair: { style: 'bob', color: '#6a4a2a', grey: 0, vol: 1.25, hairline: 0.4 }, brows: '#5a3a22', outfit: { kind: 'blazer', top: '#8a4a3a', shirt: '#f4efe4', stripe: '#f4efe4', pants: '#5a4a40', shoes: '#2a1a10' } }, 13); scene.add(GIRL.root);
  const CLERK = makeHuman({ ...PRESETS.mA, hair: { style: 'short', color: '#5a4030', grey: 0, vol: 0.8, hairline: 0.4 }, brows: '#4a3020', outfit: { kind: 'blazer', top: '#3a4656', shirt: '#ece6d6', stripe: '#ece6d6', pants: '#3a4656', shoes: '#2a1a10' } }, 17); scene.add(CLERK.root);
  const capOn = (H, col) => { const c = new THREE.Group(); H.head.add(c); c.position.set(0, 0.1, 0); mesh(c, new THREE.CylinderGeometry(0.105, 0.11, 0.08, 20), std(col, { roughness: 0.7 }), [0, 0.04, -0.005], { cast: false }); const v = mesh(c, new THREE.CylinderGeometry(0.08, 0.08, 0.012, 20, 1, false, -Math.PI / 2, Math.PI), std('#1a1a1e', { roughness: 0.4 }), [0, 0.0, 0.07], { cast: false }); v.scale.set(1, 1, 0.6); c.traverse((o) => { if (o.isMesh) o.name = 'cap'; }); return c; };
  capOn(CARRIER, '#4a5a6e'); capOn(CLERK, '#3a4656');
  // the stamps on her coat
  { const st = stampTex(); for (const [x, y] of [[-0.06, 1.0], [0.05, 0.96], [-0.02, 0.88]]) { const m = mesh(GIRL.chest, new THREE.PlaneGeometry(0.05, 0.06), new THREE.MeshStandardMaterial({ map: st, roughness: 0.7 }), [x, 0, 0], { cast: false }); m.position.set(x, y - 0.9, 0.125); m.rotation.z = x * 2; m.name = 'stamp'; } }
  const C_SOLE = soleOf(CARRIER), G_SOLE = soleOf(GIRL), K_SOLE = soleOf(CLERK);
  let poseT = new Map();
  const poseH = (H, t, o) => { const k = poseT.get(H); const n = k === undefined || Math.abs(t - k) > 0.2 ? 8 : 1; poseT.set(H, t); for (let i = 0; i < n; i++) { H.update(t, o); H.root.updateMatrixWorld(true); } H.root.visible = true; };
  const headW = (H = host) => H.head.getWorldPosition(v3());
  const VO = EVENTS.vo;
  const talkAt = (t) => { for (const k in VO) { const L = LINES[k]; if (!L || !L.env) continue; const s = VO[k]; if (t >= s && t < s + L.duration) return clamp(L.env[Math.min(L.env.length - 1, Math.floor((t - s) * 60))] * 1.1, 0, 1); } return 0; };
  const EXL = [[0, 'smug'], [0.5, 'excited'], [1.5, 'proud'], [1.9, 'smug'], [3.67, 'proudChin'], [4.31, 'proud'],
    [9.1, 'smug'], [10.5, 'proud'], [11.0, 'proudChin'], [11.55, 'proud'], [12.4, 'smug'], [13.4, 'nervous'], [14.2, 'deadpan'], [14.72, 'sheepish'],
    [15.4, 'smug'], [19.4, 'smug'], [20.78, 'deadpan'], [23.5, 'deadpan'], [27.0, 'deadpan'],
    [42.27, 'proudChin'], [43.3, 'sly']];
  const LOOPEX = [[-9, 'smug']];
  const REST = [0.06, 0.12, 0.3, 0];
  const FKP = {
    rest: { L: { fk: REST, grip: 0.35 }, R: { fk: REST, grip: 0.35 } },
    spread: { L: { fk: [0.25, 1.2, 0.25, 0], spread: 1, grip: 0.05 }, R: { fk: [0.25, 1.2, 0.25, 0], spread: 1, grip: 0.05 } },
    spreadSit: { L: { fk: [0.6, 1.0, 0.6, 0], spread: 1, grip: 0.05 }, R: { fk: [0.6, 1.0, 0.6, 0], spread: 1, grip: 0.05 } },
    thumb: { L: { fk: [0.35, 0.15, 0.4, 0], grip: 0.4 }, R: { fk: [1.2, 0.15, 1.5, 0], point: 1, grip: 0.8 } },
    lap: { L: { fk: [0.55, 0.2, 0.9, 0], grip: 0.4 }, R: { fk: [0.55, 0.2, 0.9, 0], grip: 0.4 } },
    present: { L: { fk: REST, grip: 0.3 }, R: { fk: [0.75, 0.95, 0.25, 0], spread: 1, grip: 0.05 } },
    presentL: { L: { fk: [0.75, 0.95, 0.25, 0], spread: 1, grip: 0.05 }, R: { fk: REST, grip: 0.3 } },
    slapL: { L: { fk: [1.25, 0.5, 0.15, 0], spread: 1, grip: 0.0 }, R: { fk: REST, grip: 0.3 } },
    hips: { L: { fk: [0.1, 0.55, 1.5, 0], grip: 0.6 }, R: { fk: [0.1, 0.55, 1.5, 0], grip: 0.6 } },
    holdTicket: { L: { fk: [0.1, 0.55, 1.5, 0], grip: 0.6 }, R: { fk: [0.55, 0.25, 0.9, 0], grip: 0.7 } },
    throwR: { L: { fk: REST, grip: 0.35 }, R: { fk: [2.1, 0.7, 0.2, 0], spread: 1, grip: 0.1 } },
    cradle: { L: { fk: [0.85, 0.15, 1.45, 0], grip: 0.4 }, R: { fk: [0.8, 0.2, 1.55, 0], grip: 0.4 } },
  };
  const blendFK = (a, b, k) => { const o = {}; for (const s of ['L', 'R']) { const x = a[s], y = b[s]; o[s] = { fk: x.fk.map((v, i) => lerp(v, y.fk[i], k)), grip: lerp(x.grip ?? 0.2, y.grip ?? 0.2, k), spread: lerp(x.spread || 0, y.spread || 0, k), point: lerp(x.point || 0, y.point || 0, k) }; } return o; };
  const fkAt = (list, t, f = 0.22) => { let o = FKP[list[0][1]]; for (let i = 1; i < list.length; i++) { if (t < list[i][0]) break; const k = smooth((t - list[i][0]) / f); o = blendFK(o, FKP[list[i][1]], k); } return o; };

  // ---------------------------------------------------------------- where the box is, per moment
  // {parent set, centre (set-local), rotZ, face}
  const UBX = (t) => lerp(-1.5, UB.x1 - 0.55, ramp(t, 16.5, 18.33));
  function boxState(t, ht) {
    if (setOf(t) === 'P') return { k: 'P', c: v3(BXP.x, BXP.y + BH / 2, BXP.z), rz: 0, ry: 0 };
    if (setOf(t) === 'H') return { k: 'H', c: v3(0.2, BH / 2, 0.2), rz: 0, ry: 0 };
    if (setOf(t) === 'C') {
      if (t < 18.33) return { k: 'C', c: v3(UBX(t), UB.y + BH / 2, 0), rz: 0, ry: 0 };
      if (t < 18.95) { const u = ramp(t, 18.33, 18.95), a = v3(UB.x1 - 0.55, UB.y + BH / 2, 0), b = v3(LB.x0 + 0.7, LB.y + BH / 2, 0); const p = a.lerp(b, smooth(u)); p.y += Math.sin(u * Math.PI) * 0.45; return { k: 'C', c: p, rz: -Math.PI * smooth(u), ry: 0, air: true }; }
      const x = lerp(LB.x0 + 0.7, BXC_END, smooth(ramp(t, 18.95, 19.9)));
      return { k: 'C', c: v3(x, LB.y + BH / 2, 0), rz: -Math.PI, ry: 0, flip: true };
    }
    return null;
  }

  // ---------------------------------------------------------------- the host, per moment
  function hostState(t, ht, cam, set, bs) {
    const talk = talkAt(t);
    if (set === 'P') {
      if (!(ht < J.PL || t >= J.END)) return null;
      const pos = v3(HP.x, HP.y + SOLE, HP.z), yaw = 0;
      let arms = fkAt([[0, 'holdTicket'], [0.45, 'throwR'], [1.05, 'rest'], [1.95, 'slapL'], [2.55, 'presentL'], [3.2, 'hips']], ht), look = cam.position.clone(), turn = 0, nod = 0.02;
      if (ht >= 0.4 && ht < 1.1) { look = v3(-3, 1.5, 5); turn = -0.35; }
      if (ht >= 1.9 && ht < 2.9) { look = v3(BXP.x, 1.2, BXP.z + 0.3); turn = 0.5 * smooth(ramp(ht, 1.9, 2.1)); }
      if (t >= J.END && ht >= 0) { arms = fkAt([[0, 'hips']], t); look = cam.position.clone(); turn = 0; nod = t >= 42.45 && t < 43.0 ? -0.16 : 0.02; if (t >= 43.3) { look = v3(BXP.x, 1.3, BXP.z + 0.3); turn = 0.5 * smooth(ramp(t, 43.3, 43.5)); } }
      if (ht >= J.ST && t < J.END) return null;
      poseH(host, t, { pos, yaw, expr: exprAt(ht < 0 ? LOOPEX : EXL, ht < 0 ? ht : (t >= J.END ? t : ht)), look, talk, nod, turn, arms });
      return { pos, yaw };
    }
    if (set === 'O') {
      const pos = v3(SCL.x, PLAT + SOLE, SCL.z), yaw = 0.12;
      let look = cam.position.clone(), turn = 0, nod = 0.04;
      if (t >= 13.0 && t < 14.2) { look = DIAL.clone(); turn = 0.55 * smooth(ramp(t, 13.0, 13.2)); nod = 0.1; }
      poseH(host, t, { pos: pos.clone().add(O.O), yaw, expr: exprAt(EXL, t), look: look.clone().add(t >= 13.0 && t < 14.2 ? O.O : v3()), talk, nod, turn, arms: fkAt([[0, 'hips'], [13.2, 'rest'], [14.6, 'spread']], t) });
      return { pos, yaw };
    }
    // inside the box (H, C): seated on the cushion, parented to the box
    if ((set === 'H' || set === 'C') && bs) {
      const pos = v3(0, -BH / 2 + PT + SITSOLE + 0.004, -0.12);
      let arms = fkAt([[0, 'lap']], t), look = cam.position.clone(), nod = 0.05;
      if (set === 'H') arms = fkAt([[0, 'lap'], [10.45, 'spreadSit'], [10.95, 'thumb']], t);
      if (set === 'C' && t >= 23.3) arms = fkAt([[0, 'lap']], t);
      poseH(host, t, { pos, yaw: 0, sit: 0.45, spread: 0.18, expr: exprAt(EXL, t), look, talk, nod, arms });
      return { pos, yaw: 0, inBox: true };
    }
    return null;
  }

  // ================================================================ camera keys [t, pos, look, fov, roll(deg)]
  const s3 = (x, y, z) => v3(x, y, z);
  const P = (x, y, z) => at('P', x, y, z), Hh = (x, y, z) => at('H', x, y, z), Oo = (x, y, z) => at('O', x, y, z), Cc = (x, y, z) => at('C', x, y, z), Tt = (x, y, z) => at('T', x, y, z);
  const HEADP = v3(HP.x, 1.66, HP.z);
  const K0 = [0.0, P(1.55, 1.36, 9.7), P(1.55, 1.12, 5.1), 50, 0];
  const K1 = [1.8, P(1.6, 1.34, 9.3), P(1.6, 1.12, 5.1), 49, 0];
  const track = (fn, t0, t1, off, lookOff, fov, step = 0.3) => { const out = []; for (let t = t0; t < t1 - 1e-6; t += step) out.push([t, fn(t).add(off), fn(t).add(lookOff), fov, 0]); out.push([t1, fn(t1).add(off), fn(t1).add(lookOff), fov, 0]); return out; };
  const boxC = (t) => { const b = boxState(t, t); return at(b.k, b.c.x, b.c.y, b.c.z); };
  const carrierAt = (t) => v3(lerp(-1.0, 6.5, smooth(ramp(t, 32.9, 36.6))) + 0 * t, 0, lerp(-1.5, -8, smooth(ramp(t, 33.8, 36.6))));
  const carW = (t) => Tt(trainX(t), 0, TRAINZ);
  const KEYS = [
    // ---- frame 1: the ticket goes; the stamp goes on; the box smiles; "Genius."
    K0, K1,
    [2.4, P(1.85, 1.3, 8.7), P(1.62, 1.15, 5.1), 47, 0],
    [3.05, P(1.75, 1.36, 8.1), P(1.55, 1.22, 5.1), 45, 0],
    [3.45, P(1.35, 1.58, 7.3), P(1.2, 1.48, 5.2), 39, 0],
    [3.72, P(1.05, 1.62, 6.9), HEADP.clone(), 34, 0],
    [4.29, P(1.03, 1.63, 6.75), HEADP.clone(), 33, 1],
    // ---- the stamp vs the ticket (n1)
    [4.33, P(2.15, 1.42, 7.6), P(2.15, 1.38, 6.4), 44, 0],
    [5.4, P(2.15, 1.3, 7.75), P(2.15, 1.15, 6.4), 50, 0],
    [6.69, P(2.15, 1.1, 8.0), P(2.15, 0.85, 6.4), 58, 0],
    // ---- the sky: the plane passes over; x-ray; snap zoom into its belly (n2)
    [6.73, P(1.8, 1.7, 8.0), P(-6, 40, PLZ + 10), 56, 0],
    [7.6, P(1.8, 1.7, 8.0), P(-9, PLY - 1, PLZ), 48, 0],
    [8.3, P(1.8, 1.7, 8.0), P(planeX(8.3) * 0.98, PLY - 1.2, PLZ), 30, 0],
    [8.8, P(1.8, 1.7, 8.0), P(planeX(8.8), PLY - 1.6, PLZ), 12, 0],
    [9.08, P(1.8, 1.7, 8.0), P(planeX(9.08), PLY - 1.8, PLZ), 5, 0],
    // ---- the cargo hold: your box; x-ray (n3)
    [9.12, Hh(-1.5, 1.45, 2.6), Hh(0.0, 0.85, 0.2), 56, 0],
    [10.2, Hh(-0.6, 1.35, 2.55), Hh(0.15, 0.85, 0.2), 52, 0],
    [11.53, Hh(0.25, 1.3, 2.45), Hh(0.2, 0.88, 0.2), 50, 0],
    // ---- the post office: the scale (n4)
    [11.57, Oo(1.9, 1.45, 3.6), Oo(0.85, 1.1, 0.0), 50, 0],
    [12.6, Oo(1.7, 1.4, 3.2), Oo(0.9, 1.05, 0.0), 48, 0],
    [13.1, Oo(1.55, 1.38, 1.1), DIAL.clone().add(O.O).add(v3(0, -0.02, 0)), 44, 0],
    [14.0, Oo(1.45, 1.36, 0.75), DIAL.clone().add(O.O), 42, 0],
    [14.3, Oo(0.7, 1.7, 1.35), Oo(0.57, 1.68, 0.0), 40, 0],
    [15.38, Oo(0.66, 1.72, 1.2), Oo(0.56, 1.7, 0.0), 36, 0],
    // ---- the sorting centre from above, then the box on the top belt (n5, n6)
    [15.42, Cc(-6, 10.5, 9), Cc(0, 2.0, -2), 60, 0],
    [16.4, Cc(-5, 8.0, 7.5), Cc(-1, 2.4, 0), 56, 0],
    ...track(boxC, 16.9, 18.2, v3(-2.6, 1.3, 3.6), v3(0.5, -0.1, 0), 50, 0.33),
    [18.7, Cc(4.4, 3.4, 5.0), Cc(6.4, 2.0, 0), 52, 0],
    [19.3, Cc(7.4, 2.6, 4.4), Cc(9.0, 1.6, 0), 46, 0],
    [20.0, Cc(BXC_END - 1.0, 2.2, 3.4), Cc(BXC_END, 1.75, 0), 44, 0],
    [20.76, Cc(BXC_END - 0.7, 2.1, 3.0), Cc(BXC_END, 1.75, 0), 42, 0],
    // ---- days pass (n7)
    [20.8, Cc(BXC_END + 0.5, 2.6, 6.2), Cc(BXC_END + 0.8, 1.95, -0.5), 54, 0],
    [22.5, Cc(BXC_END + 0.6, 2.45, 5.6), Cc(BXC_END + 0.8, 1.9, -0.5), 52, 0],
    [23.4, Cc(BXC_END + 0.1, 2.15, 3.1), Cc(BXC_END, 1.75, 0), 44, 0],
    [24.27, Cc(BXC_END, 2.05, 2.8), Cc(BXC_END, 1.72, 0), 42, 0],
    // ---- the rulebook (n8)
    [24.31, Cc(PAGE.x, 5.2, 3.4), Cc(PAGE.x, 5.25, PAGE.z), 52, 0],
    [26.2, Cc(PAGE.x, 5.0, 2.9), Cc(PAGE.x, 5.0, PAGE.z), 50, 0],
    [26.9, Cc(PAGE.x, 3.1, 3.6), Cc(PAGE.x, 2.2, 0), 50, 0],
    [27.6, Cc(PAGE.x, 2.3, 3.2), Cc(PAGE.x, 1.8, 0), 46, 0],
    // ---- "Wait." the box; crane up through the skylight (n9)
    [27.64, Cc(BXC_END - 0.4, 1.9, 3.9), Cc(BXC_END, 1.7, 0), 46, 0],
    [28.6, Cc(BXC_END - 0.3, 2.1, 3.5), Cc(BXC_END, 1.9, 0), 48, 0],
    [29.2, Cc(BXC_END - 0.1, 5.0, 2.4), Cc(BXC_END, 8, 1), 56, 0],
    [29.8, Cc(BXC_END, 9.5, 1.6), Cc(BXC_END, 14, 1), 60, 0],
    [30.36, Cc(BXC_END, 13.5, 1.1), Cc(BXC_END, 22, 1), 64, 0],
    // ---- 1913: the dive; the carrier walks the baby to Grandma's (n10, n11)
    [30.4, Tt(-30, 40, 30), Tt(0, 6, -10), 56, 0],
    [31.4, Tt(-22, 26, 22), Tt(0, 3, -8), 52, 0],
    [32.6, Tt(4, 6.0, 8), Tt(0, 1.2, -2), 46, 0],
    [33.4, Tt(2.6, 2.0, 2.4), Tt(-0.6, 1.3, -1.5), 44, 0],
    ...track((t) => Tt(0, 0, 0).add(carrierAt(t)), 34.0, 36.0, v3(2.5, 1.5, -0.4), v3(0, 1.25, 0), 44, 0.4),
    [36.77, Tt(9.2, 1.6, -7.4), Tt(6.6, 1.3, -7.9), 40, 0],
    // ---- 1914: the mail train; the little girl; the notice (n12, n13)
    ...track(carW, J.TR + 0.02, 38.0, v3(-2.6, 2.6, 7.5), v3(0.3, 2.2, 0), 44, 0.3),
    [38.8, carW(38.8).add(v3(-0.6, 2.2, 4.4)), carW(38.8).add(v3(0.1, 1.9, 1.0)), 40, 0],
    [39.6, carW(39.6).add(v3(-0.25, 2.15, 2.9)), carW(39.6).add(v3(0.05, 2.05, 1.0)), 34, 0],
    [40.5, carW(40.5).add(v3(0.6, 2.4, 6.4)), carW(40.5).add(v3(0.7, 2.35, 1.9)), 44, 0],
    [41.4, carW(41.4).add(v3(0.75, 2.4, 6.1)), carW(41.4).add(v3(0.75, 2.35, 1.9)), 42, 0],
    [42.25, carW(42.25).add(v3(0.75, 2.4, 6.0)), carW(42.25).add(v3(0.75, 2.35, 1.9)), 41, 0],
    // ---- the lawn: "Still genius. So, Grandma's..."
    [42.3, P(1.6, 1.38, 9.9), P(1.58, 1.14, 5.1), 50, 0],
    [43.4, P(1.57, 1.36, 9.6), P(1.56, 1.13, 5.1), 49, 0],
    [43.98, P(1.56, 1.36, 9.4), P(1.56, 1.13, 5.1), 49, 0],
  ];
  const LK = [[J.LP + 0.01 - DUR, P(1.5, 1.38, 10.3), P(1.52, 1.12, 5.1), 52, 0], K0, K1];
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
  const HITS = [2.4, 3.67, 4.75, 5.13, 6.05, 7.8, 8.3, 9.85, 11.05, 11.65, 13.1, 14.0, 14.72, 15.5, 18.95, 19.8, 20.85, 22.2, 24.9, 25.3, 25.65, 26.1, 27.71, 30.5, 31.31, 32.6, 35.83, 39.6, 41.46, 42.48];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const SHAKE = [[2.4, 0.15, 0.004], [14.0, 0.2, 0.01], [18.95, 0.25, 0.02], [41.46, 0.25, 0.02]];
  const shake = (t) => { const v = v3(); for (const [a, d, amp] of SHAKE) { const k = t > a && t < a + d * 4 ? Math.exp(-(t - a) / d) * amp : 0; v.add(v3(Math.sin(t * 91) * k, Math.sin(t * 77 + 1) * k * 0.8, Math.sin(t * 63 + 2) * k * 0.5)); } return v; };
  function camRaw(t) {
    if (t < J.LP) { const c = camKeys(segKeys(t), t); c.fov *= 1 - 0.07 * punch(t, HITS); c.pos.add(shake(t)); return c; }
    return camKeys(LK, t - DUR);
  }

  // ================================================================ per-frame updates
  function lightsDay(cam, ctr, { fog = 0, env = 0.75, shadow = 4, sun = SUN } = {}) {
    sky.visible = true; scene.background = null; sky.position.copy(cam.position);
    scene.fog.color.set('#cfe0ee'); scene.fog.density = fog; scene.environmentIntensity = env;
    hemi.color.set('#e8f2ff'); hemi.groundColor.set('#8a8a6a'); hemi.intensity = 0.75;
    placeDir(key, ctr.clone().add(sun.clone().multiplyScalar(40)), ctr); key.intensity = 2.8; key.color.set('#fff0d8');
    Object.assign(key.shadow.camera, { left: -shadow, right: shadow, top: shadow, bottom: -shadow, near: 1, far: 140 }); key.shadow.camera.updateProjectionMatrix();
    placeDir(fill, ctr.clone().add(v3(-6, 4, 10)), ctr); fill.intensity = 0.5; fill.color.set('#cfe0ff');
    lampA.intensity = 0; lampB.intensity = 0;
  }
  function interior(cam, ctr, { env = 0.6, keyI = 1.6, keyC = '#fff0d8', shadow = 6, from = v3(3, 8, 5), hemiI = 0.55 } = {}) {
    sky.visible = false; scene.background = new THREE.Color('#2a2c30'); scene.fog.density = 0; scene.environmentIntensity = env;
    hemi.color.set('#f4f0e8'); hemi.groundColor.set('#6a6258'); hemi.intensity = hemiI;
    placeDir(key, ctr.clone().add(from), ctr); key.intensity = keyI; key.color.set(keyC);
    Object.assign(key.shadow.camera, { left: -shadow, right: shadow, top: shadow, bottom: -shadow, near: 0.5, far: 60 }); key.shadow.camera.updateProjectionMatrix();
    placeDir(fill, ctr.clone().add(v3(-4, 3, 6)), ctr); fill.intensity = 0.35; fill.color.set('#cfe0ff');
  }
  // the box: place it, x-ray it, set its face
  function setBox(t, bs, xr, face) {
    BOXG.visible = !!bs; if (!bs) return;
    BOXG.position.copy(at(bs.k, bs.c.x, bs.c.y, bs.c.z)); BOXG.rotation.set(0, bs.ry || 0, bs.rz || 0);
    const op = 1 - 0.82 * xr;
    for (const m of [sideM, frontM, plainM]) { m.opacity = op; if (m.transparent !== xr > 0.001) { m.transparent = xr > 0.001; m.needsUpdate = true; } m.depthWrite = xr < 0.5; m.emissive.copy(XRAYCOL).multiplyScalar(0.5 * xr); }
    FACE.rotation.z = bs.flip || (bs.air && bs.rz < -Math.PI / 2) ? Math.PI : 0; FACE.position.y = FACE.rotation.z ? -0.22 : 0.22;
    BFLOOR.userData.ground = !(bs.flip || (bs.air && bs.rz < -Math.PI / 2)); BLID.userData.ground = !BFLOOR.userData.ground;
    BOXIN.visible = xr > 0.02; FACE.material.opacity = 1 - xr; FACE.visible = xr < 0.98;
    faceLT.set(face || { on: false });
    BOXG.updateMatrixWorld(true);
  }
  function hostToBox(inBox) { const want = inBox ? BOXG : scene; if (host.root.parent !== want) { want.add(host.root); poseT.delete(host); } }

  function updP(t, cam) {
    const loop = t >= J.LP, ht = loop ? t - DUR : t;
    lightsDay(cam, ht < J.PL || t >= J.END ? P(1.4, 1, 5) : cam.position.clone().setY(0), { fog: ht >= J.PL && ht < J.HO ? 0.002 : 0.003, env: 0.8, shadow: ht >= J.PL && ht < J.HO ? 40 : 7 });
    PCLOUDS.forEach((c) => { c.lookAt(cam.position); });
    // the box, its stamp and its face
    const stampOn = (ht >= 2.4 && ht < J.PL) || false;
    STAMPM.visible = stampOn; if (stampOn) STAMPM.scale.setScalar(Math.max(0.001, pop(ht, 2.4, 0.2)));
    let face = { on: true, mood: 'smug', look: -0.4 };
    if (ht >= 2.7 && ht < J.PL) face = { on: true, mood: 'happy', look: -0.6 };
    if (t >= J.END && !loop) face = { on: true, mood: t >= 43.6 ? 'wink' : 'happy', look: t >= 43.3 ? -0.7 : 0 };
    if (loop || ht < 0) face = { on: true, mood: 'happy', look: 0 };
    hostToBox(false);
    setBox(t, ht < J.PL || t >= J.END ? boxState(t, ht) : null, 0, face);
    // the ticket in your hand, thrown away (frame 1)
    const throwU = ht >= 0 && ht < J.ST ? ramp(ht, 0.5, 1.5) : 0;
    TICKH.visible = (ht < J.ST && throwU < 0.999) || t >= J.END;
    // the stamp/ticket comparison (n1)
    CU.visible = t >= J.ST && t < J.PL;
    if (CU.visible) { CSTAMP.scale.setScalar(Math.max(0.001, pop(t, 4.75, 0.25))); const L = 0.12 + 1.5 * smooth(ramp(t, 5.13, 6.4)); CTICK.scale.set(1, L, 1); CTICK.visible = t >= 5.0; ctTex.repeat.set(1, L / 1.6); ctTex.offset.set(0, 1 - L / 1.6); CROLL.visible = t >= 5.0; CROLL.position.y = 0.09 - L; CU.rotation.set(0, 0.06 * Math.sin(t * 1.3), 0); }
    // the plane (n2)
    PLANE.visible = ht >= J.PL - 0.1 && ht < J.HO;
    if (PLANE.visible) { PLANE.position.set(planeX(t), PLY, PLZ); PLANE.rotation.set(0, 0, 0.02 * Math.sin(t)); const xr = smooth(ramp(t, 7.75, 8.0)); bellyM.opacity = 1 - 0.75 * xr; bellyM.depthWrite = xr < 0.5; PCARGO.visible = xr > 0.02; PCARGO.children.forEach((b) => { b.material.opacity = xr; }); }
    // you
    const st = hostState(t, ht, cam, 'P', null);
    if (TICKH.visible && st) { const hand = host.arms.R.wr.getWorldPosition(v3()); if (throwU <= 0 || t >= J.END) { TICKH.position.copy(hand).add(v3(0.02, 0.06, 0.05)); TICKH.rotation.set(-0.3, 0.2, 0.2); } else { const a = hand.clone().add(v3(0.02, 0.06, 0.05)), u = throwU; TICKH.position.set(a.x - 3.2 * u, a.y + 1.2 * Math.sin(u * Math.PI) - 0.6 * u * u, a.z + 0.8 * u); TICKH.rotation.set(u * 9, u * 7, u * 5); } }
    else if (TICKH.visible) TICKH.visible = false;
    const focus = []; let fd = 4;
    if (st) { const hd = headW(); if ((ht >= 0 && ht < 2.0) || (ht >= 3.4 && ht < J.ST) || (t >= J.END + 0.05 && t < J.LP - 0.1)) { focus.push(['you', hd, host.root]); fd = cam.position.distanceTo(hd); } }
    if ((ht >= 2.3 && ht < 2.8) || (t >= J.END + 0.05 && t < J.LP - 0.1)) { const c = BOXG.getWorldPosition(v3()).add(v3(0, 0.22, 0.45)); focus.push(['box', c, BOXG]); if (!(t >= J.END)) fd = cam.position.distanceTo(c); }
    if (t >= 4.5 && t < J.PL) { const c = CU.getWorldPosition(v3()); focus.push(['stamp vs ticket', c, CU]); fd = cam.position.distanceTo(c); }
    if (t >= 7.5 && t < 8.7) { const c = PLANE.getWorldPosition(v3()); focus.push(['plane', c, PLANE, 0.9]); fd = 200; }
    return { focus, fd, st, actors: st ? [['you', host.root, {}]] : [] };
  }
  function updH(t, cam) {
    interior(cam, Hh(0, 0.8, 0), { env: 0.45, keyI: 1.2, keyC: '#ffe6c0', from: v3(-1.5, 2.2, 1.5), shadow: 4, hemiI: 0.45 });
    lampA.position.copy(Hh(-1.5, 2.3, 0)); lampA.intensity = 1.2; lampB.position.copy(Hh(2.5, 2.3, 0.5)); lampB.intensity = 0.8;
    const bs = boxState(t, t), xr = t >= 9.85 && t < J.PO ? smooth(ramp(t, 9.85, 10.1)) * (1 - smooth(ramp(t, 11.35, 11.5))) : 0;
    hostToBox(true); setBox(t, bs, xr, { on: true, mood: t < 9.85 ? 'happy' : 'smug', look: 0 });
    WRAP.forEach((w) => { w.visible = false; });
    STAMPM.visible = true; STAMPM.scale.setScalar(1);
    host.root.visible = false;
    const st = xr > 0.02 ? hostState(t, t, cam, 'H', bs) : null;
    const focus = []; let fd = 2.4; const c = BOXG.getWorldPosition(v3()).add(v3(0, 0.2, 0.45));
    if (t >= 9.4) { focus.push(['box', c, BOXG]); fd = cam.position.distanceTo(c); }
    return { focus, fd, st, actors: st ? [['you', host.root, {}]] : [] };
  }
  function updO(t, cam) {
    interior(cam, Oo(0.5, 1.0, 0), { env: 0.6, keyI: 1.7, from: v3(2.5, 4.5, 4), shadow: 4 });
    lampA.position.copy(Oo(-1, 2.9, 1)); lampA.intensity = 1.6; lampB.position.copy(Oo(2, 2.9, 2)); lampB.intensity = 1.0;
    hostToBox(false); setBox(t, null, 0, null);
    // the needle: climbs, spins past MAX, flies off at 14.0; the glass cracks
    const climb = smooth(ramp(t, 12.2, 13.2)) * 58 + Math.max(0, t - 13.2) * 140;
    const gone = t >= 14.0;
    dialLT.set({ a: Math.PI * 0.75 + (Math.min(climb, 400) / 80) * Math.PI * 1.5, gone, crack: t >= 14.0 });
    NEEDLE.visible = gone && t < 14.9; if (NEEDLE.visible) { const u = t - 14.0; NEEDLE.position.copy(DIAL).add(O.O).add(v3(-0.4 * u, 0.9 * u - 1.6 * u * u, 1.2 * u)); NEEDLE.rotation.set(u * 9, u * 5, u * 14); }
    const st = hostState(t, t, cam, 'O', null);
    const focus = []; let fd = 3;
    const hd = headW();
    if ((t >= 11.7 && t < 12.75) || (t >= 14.35 && t < J.SC)) { focus.push(['you', hd, host.root]); fd = cam.position.distanceTo(hd); }
    if (t >= 13.25 && t < 14.05) { const c = DIAL.clone().add(O.O); focus.push(['scale dial', c, DIALG]); fd = cam.position.distanceTo(c); }
    return { focus, fd, st, actors: [['you', host.root, {}]] };
  }
  function updC(t, cam) {
    // the skylights: day; days pass in n7 (day, night, day, night, day)
    const cyc = t >= 21.4 && t < 23.4 ? 0.5 - 0.5 * Math.cos((t - 21.4) / 2.0 * Math.PI * 4) : 0;   // 0 day .. 1 night
    const night = cyc;
    interior(cam, Cc(BXC_END - 4, 2, 0), { env: lerp(0.65, 0.2, night), keyI: lerp(2.2, 0.35, night), keyC: night > 0.5 ? '#9ab4ff' : '#fff0d8', from: v3(6, 20, 8), shadow: 16, hemiI: lerp(0.6, 0.2, night) });
    skyM.emissive.copy(SKY_DAY).lerp(SKY_NIGHT, night); skyM.emissiveIntensity = lerp(1.3, 0.8, night);
    scene.background = new THREE.Color('#2a2c30'); if (t >= 28.9) { sky.visible = true; scene.background = null; sky.position.copy(cam.position); }
    lampA.position.copy(Cc(BXC_END - 2, 6, 2)); lampA.intensity = lerp(0.6, 1.4, night); lampB.position.copy(Cc(BXC_END + 2, 6, -2)); lampB.intensity = lerp(0.3, 0.9, night);
    SHAFTS.forEach((s, i) => { s.material.opacity = 0.12 * (1 - night); s.visible = night < 0.95; });
    // belts and parcels
    for (const b of BELTS) b.tex.offset.y = -(t * b.speed / 0.5) % 1;
    PARD.forEach((p, i) => { const [a0, a1, y, z, al, sp] = p.l, L = Math.abs(a1 - a0); let u = ((p.o + t * sp) % L + L) % L; if (al === 'x' && a0 === UB.x0) { u = ((p.o + t * sp) % L + L) % L; } const along = a0 + u;
      if (al === 'x') _p.set(along, y + p.s.y / 2, z); else _p.set(z, y + p.s.y / 2, along);
      if (a0 === UB.x0 && Math.abs(along - UBX(t)) < 1.3 && t < 18.4) _p.y = -20;   // keep the top belt clear around your box
      _q.setFromAxisAngle(UP, p.r); _s.copy(p.s); _m.compose(_p, _q, _s); PAR.setMatrixAt(i, _m); });
    PAR.instanceMatrix.needsUpdate = true;
    // the calendar and the rulebook
    calLT.set({ d: t < 21.4 ? 1 : Math.min(5, 1 + Math.floor((t - 21.4) / 0.5)) });
    let n = 0; for (const [tt, k] of [[24.75, 1], [25.15, 2], [25.5, 3], [25.95, 4]]) if (t >= tt) n = k; ruleLT.set({ n });
    PAGEM.visible = t >= 24.0 && t < 27.9; if (PAGEM.visible) { PAGEM.scale.setScalar(Math.max(0.001, pop(t, 24.35, 0.3))); PAGEM.rotation.set(0, 0, 0.03 * Math.sin(t * 1.3)); }
    // the box: the top belt, the chute (the flip), the lower belt; x-ray twice; the face
    const bs = boxState(t, t);
    const xr = t >= 19.4 && t < 20.7 ? smooth(ramp(t, 19.4, 19.65)) * (1 - smooth(ramp(t, 20.5, 20.7))) : t >= 23.45 && t < 24.29 ? smooth(ramp(t, 23.45, 23.65)) : t >= 26.95 && t < 27.62 ? smooth(ramp(t, 26.95, 27.15)) : 0;
    let face = { on: true, mood: 'happy', look: 0 };
    if (t >= 18.33 && t < 19.0) face = { on: true, mood: 'wide' };
    else if (t >= 19.0 && t < 20.78) face = { on: true, mood: 'sweat' };
    else if (t >= 20.78 && t < 24.29) face = { on: true, mood: 'worried', look: 0.5 };
    else if (t >= 24.29 && t < 27.62) face = { on: true, mood: 'deadpan', look: 0 };
    else if (t >= 27.62) face = { on: true, mood: t < 27.85 ? 'deadpan' : 'wide', up: t >= 28.4, look: 0 };
    hostToBox(true); setBox(t, bs, xr, face);
    WRAP.forEach((w, i) => { w.visible = t >= 21.5 && i < Math.round(26 * clamp((t - 21.5) / 2.0, 0, 1)); });
    STAMPM.visible = true; STAMPM.scale.setScalar(1);
    host.root.visible = false;
    const st = xr > 0.02 ? hostState(t, t, cam, 'C', bs) : null;
    const focus = []; let fd = 6; const bc = BOXG.getWorldPosition(v3());
    if ((t >= 17.15 && t < 18.3) || (t >= 19.2 && t < 24.25) || (t >= 27.7 && t < 28.6)) { focus.push(['box', bc, BOXG]); fd = cam.position.distanceTo(bc); }
    if (t >= 24.6 && t < 26.4) { const c = PAGE.clone().add(O.C); focus.push(['rulebook', c, PAGEM]); fd = cam.position.distanceTo(c); }
    if (t >= 21.6 && t < 22.85) focus.push(['calendar', CAL.clone().add(O.C), CALM]);
    return { focus, fd, st, actors: st ? [['you', host.root, { air: !!bs.flip || !!bs.air }]] : [] };
  }
  function updT(t, cam) {
    lightsDay(cam, cam.position.clone().setY(0).add(v3(0, 0, -6)), { fog: 0.006, env: 0.7, shadow: t < J.TR ? 14 : 18 });
    key.color.set('#ffe8c0');
    hostToBox(false); setBox(t, null, 0, null);
    // the carrier (1913)
    const onC = t < J.TR;
    CARRIER.root.visible = false; GIRL.root.visible = false; CLERK.root.visible = false; BUNDLE.visible = false;
    const actors = [];
    if (onC) {
      const p = carrierAt(t), q = carrierAt(t + 0.05), d = q.clone().sub(p), sp = d.length() / 0.05;
      const yaw = d.length() > 1e-4 ? Math.atan2(d.x, d.z) : Math.atan2(1, -0.4);
      const walk = clamp(sp / 1.3, 0, 1), phase = (p.length() / 1.3);
      poseH(CARRIER, t, { pos: Tt(p.x, C_SOLE + 0.026, p.z), yaw, walk, phase, expr: exprAt([[0, 'smile']], t), look: cam.position.clone(), arms: fkAt([[0, 'cradle']], t), turn: 0 });
      const hl = CARRIER.arms.L.wr.getWorldPosition(v3()), hr = CARRIER.arms.R.wr.getWorldPosition(v3());
      BUNDLE.visible = true; if (BUNDLE.parent !== CARRIER.root) CARRIER.root.add(BUNDLE); const bw = hl.add(hr).multiplyScalar(0.5).add(v3(0, 0.1, 0)); BUNDLE.position.copy(CARRIER.root.worldToLocal(bw)); BUNDLE.rotation.set(0, Math.PI / 2, 0);
      actors.push(['mail carrier', CARRIER.root, {}]);
    } else {
      const car = carW(t);
      const g = car.clone().add(v3(0.35, 1.25 + G_SOLE, 0.75)), c = car.clone().add(v3(-0.35, 1.25 + K_SOLE, 0.55));
      const gHand = g.clone().add(v3(-0.2, 0.62, 0.02));
      poseH(CLERK, t, { pos: c, yaw: 0.25, expr: exprAt([[0, 'smile']], t), look: cam.position.clone(), arms: { L: { fk: REST, grip: 0.35 }, R: { fk: [0.35, 0.1, 0.4, 0], grip: 0.6, target: gHand.clone().add(v3(0.02, 0, 0)) } } });
      poseH(GIRL, t, { pos: g, yaw: -0.2, expr: exprAt([[0, 'smile'], [39.3, 'excited']], t), look: cam.position.clone(), arms: { L: { fk: [0.35, 0.15, 0.4, 0], grip: 0.6, target: gHand.clone() }, R: { fk: REST, grip: 0.35 } } });
      actors.push(['little girl', GIRL.root, {}], ['clerk', CLERK.root, {}]);
    }
    TRAIN.visible = t >= J.TR - 0.3; TRAIN.position.set(trainX(t), 0, TRAINZ);
    SMOKE.forEach((s, i) => { if (!TRAIN.visible) { s.visible = false; return; } const u = ((t * 1.4 + i / SMOKE.length) % 1); s.visible = true; const base = v3(trainX(t) + 13.6 - u * 6, 3.9 + u * 3.5, TRAINZ + Math.sin(i) * u * 0.8).add(O.T); s.position.copy(base); const sc = 0.8 + u * 3.2; s.scale.set(sc, sc, 1); s.material.opacity = 0.6 * (1 - u); s.lookAt(cam.position); });
    // the notice and the rubber stamp (n13), in front of the mail car
    NOTICE.visible = t >= 40.5; RSTAMP.visible = t >= 40.9 && t < 42.2;
    if (NOTICE.visible) { const car = carW(t); const s = pop(t, 40.55, 0.3); NOTICE.position.copy(car).add(v3(0.75, 2.4, 1.9)); NOTICE.scale.setScalar(Math.max(0.001, s)); NOTICE.rotation.set(0, 0, 0.04 * Math.sin(t * 2)); noticeLT.set({ stamp: t >= 41.46 });
      if (RSTAMP.visible) { const down = t < 41.46 ? smooth(ramp(t, 41.0, 41.46)) : 1 - smooth(ramp(t, 41.6, 42.0)); RSTAMP.position.copy(NOTICE.position).add(v3(0, 0.0 + 1.4 * (1 - down) + 0.0, 0.05 + 0.45 * (1 - down))); RSTAMP.rotation.set(Math.PI / 2 * down, 0, -0.12); } }
    const focus = []; let fd = 10;
    if (t >= 33.6 && t < 36.1) { const c = BUNDLE.getWorldPosition(v3()); focus.push(['baby bundle', c, BUNDLE]); fd = cam.position.distanceTo(c); }
    if (t >= 37.7 && t < 40.4) { const hd = GIRL.head.getWorldPosition(v3()); focus.push(['little girl', hd, GIRL.root]); fd = cam.position.distanceTo(hd); }
    if (t >= 40.8 && t < 42.2) { const c = NOTICE.getWorldPosition(v3()); focus.push(['notice', c, NOTICE]); fd = cam.position.distanceTo(c); }
    return { focus, fd, st: null, actors };
  }

  function update(t, camera) {
    const set = setOf(t);
    for (const k in SETS) SETS[k].visible = k === set;
    host.root.visible = false; CARRIER.root.visible = false; GIRL.root.visible = false; CLERK.root.visible = false; BUNDLE.visible = false; NOTICE.visible = false; RSTAMP.visible = false; TICKH.visible = false; NEEDLE.visible = false;
    camera.updateMatrixWorld(true);
    const r = set === 'P' ? updP(t, camera) : set === 'H' ? updH(t, camera) : set === 'O' ? updO(t, camera) : set === 'C' ? updC(t, camera) : updT(t, camera);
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
    [6.05, 6.65, 'STAMP ≪ PLANE TICKET', 'fact', { sub: 'POSTAGE COSTS FAR LESS THAN AIRFARE' }],
    [8.3, 9.0, 'HALF RIGHT', 'ok', { check: true, sub: 'AIR MAIL REALLY RIDES IN CARGO HOLDS' }],
    [11.65, 12.4, 'PROBLEM 1', 'bad', { px: 72 }],
    [13.1, 13.95, 'US PARCEL LIMIT: 70 lb', 'bad', { sub: '≈ 32 kg · AN ADULT WEIGHS FAR MORE' }],
    [15.5, 16.3, 'PROBLEM 2', 'bad', { px: 72 }],
    [20.85, 21.6, 'PROBLEM 3', 'bad', { px: 72 }],
    [22.2, 23.3, 'GROUND PARCELS: 2–5 DAYS', 'fact', { sub: 'BUSINESS DAYS · NOT EXPRESS' }],
    [30.5, 31.25, 'PLOT TWIST', 'sun', { px: 72 }],
    [32.6, 33.9, 'TRUE: US PARCEL POST BEGAN IN 1913', 'sun', { sub: 'AND PEOPLE TESTED THE RULES' }],
    [35.83, 36.7, '1913: 15¢ POSTAGE', 'sun', { sub: 'A BABY, MAILED TO HIS GRANDMA · OHIO' }],
    [39.6, 40.45, '1914: 53¢ IN STAMPS', 'sun', { sub: 'A LITTLE GIRL, BY MAIL TRAIN · IDAHO' }],
  ];
  function overlay(g, t, W, H) {
    const Y = H * 0.265;
    if (t < 3.0) {   // the cartoon label
      const a = 1 - smooth(ramp(t, 2.7, 3.0)); g.save(); g.globalAlpha = a; g.font = FONT(30); const s = "CARTOON. DON'T MAIL YOURSELF."; const tw = g.measureText(s).width;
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
    exposure: (t) => { const s = setOf(t); return s === 'C' ? 1.1 : s === 'H' ? 1.15 : s === 'O' ? 1.05 : 1.0; },
    bloom: (t) => { const s = setOf(t); return s === 'P' || s === 'T' ? [1.4, 0.3, 0.5] : [1.0, 0.4, 0.55]; },
    post: (t) => {
      const s = setOf(t);
      const close = (t > J.ST && t < J.PL) || (t > 13.0 && t < 15.4) || (t > 38.5 && t < 40.5);
      return { thermal: 0, warp: 0, glare: 0, sat: s === 'T' ? 0.35 : 1.0, aperture: close ? 0.0022 : 0.0012, tint: s === 'T' ? [1.12, 1.0, 0.8] : null };
    },
    vignette: 0.22,
    title: { lines: ['WHAT IF YOU', 'MAILED', 'YOURSELF?'], hi: ['MAILED', 'YOURSELF?'], hold: 2.2, out: 0.4 },
    cta: { lines: ['WHAT SHOULD I', 'TRY NEXT? 👇'], t0: 42.6, t1: DUR - 0.3 },
    hilite: new Set(['GRANDMA', 'MAILING', 'MYSELF', 'GENIUS', 'STAMP', 'PLANE', 'FLY', 'CARGO', 'SECURITY', 'MIDDLE', 'PROBLEM', 'SEVENTY', 'POUNDS', 'NOT', 'SORTING', 'CHUTES', 'UP', 'EXPRESS', 'DAYS', 'BOX', 'PEOPLE', 'CHECKED', 'WAIT', 'PLOT', 'TWIST', 'YES', '1913', 'BABY', 'FIFTEEN', 'GIRL', 'STAMPS', 'BANNED', 'STILL']),
  };
}
const UP = new THREE.Vector3(0, 1, 0);
