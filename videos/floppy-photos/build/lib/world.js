// "What If You Saved All Your Photos on Floppy Disks?" Episode 12 of the Big-Brain What If?, in the realistic look.
// The host (the creator's own 3D character, look unchanged) is the confident half-right "big brain", backing up a
// whole camera roll on 3.5-inch floppy disks.
// Three places, joined only by whip smears and two white flashes (no hard cuts):
//   L  your living room in the mint-and-coral house: a tall side table with a floppy drive (with a face), your phone on a
//      stand, a box of disks; the window goes day / night / day in a time-lapse
//   X  the outside of the same house: one stack of floppies punches out of the roof and up to 19 m
//   R  a 1970s computer room (warm vintage tint): cabinets of blinking lights, a console with an 8-inch floppy drive
// No logos, brands, flags, weapons or real people. Everything is a pure function of t.
//
// time map (events.json: your approved voice A, 44.45 s, loops)
//   0.00 L  frame 1: you behind the table; a floppy slides into the drive; "Genius." ................... whip 4.71
//   4.71 L  no cloud (a cloud, crossed out), no fee (a bill tears), nobody can hack it (a padlock) ....... whip 7.74
//   7.74 L  x-ray of the drive: the thin magnetic disk spinning inside its case: 1.44 MB .................. whip 11.27
//  11.27 L  a beach photo pops out of the phone, far too big, and squashes against the slot ............... whip 13.66
//  13.66 L  the photo is cut in half: BEACH 1/2 and BEACH 2/2; the drive sweats ......................... whip 16.45
//  16.45 L  the gallery streams out of the phone: ~2,800 photos; they turn into ~6,000 floppies ......... whip 20.99
//  20.99 L  the disks stack into one column, up through the ceiling ...................................... whip 22.20
//  22.20 X  outside: the stack punches out of the roof, up to ~19 m ....................................... whip 23.55
//  23.55 L  your one big reaction ........................................................................... whip 24.45
//  24.45 L  problem two: the drive grinds, ~40 s per disk .................................................. whip 27.78
//  27.78 L  time-lapse: day, night, day, night; you swap disks; the coffee mugs pile up ................... whip 30.39
//  30.39 L  a floppy bonks off the side of your phone: no slot ............................................. whip 32.27
//  32.27 L  "Wait." your face; the save icon on your phone; dive into it ................................... white 34.48
//  34.48 R  the 1970s computer room: the nuclear command system; an 8-inch floppy; "It still works." ..... white 42.18
//  42.18 L  "Still genius. So tomorrow..." ........................................................................ whip 44.17 = frame 1
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, lerp, smooth, ramp, mulberry, std, mesh, noOcclude, clamp, canvasTex, woodTex, sph } from './core.js';
import { makeHuman, exprAt, PRESETS } from './human.js';
import { plasterTex } from './nature.js';
import { makeLeafyTree, skyDome, clapTex, shingleTex, makeBungalow } from './town.js';
import { makeFlatTV, makeLamp, makeSofa, makeRug, makePhone, makeChair } from './props.js';
import { makeCable } from './real.js';

// ---------------------------------------------------------------- timeline
const J = { IN: 4.71, XR: 7.74, PH: 11.27, HF: 13.66, GA: 16.45, CR: 20.99, X: 22.20, RX: 23.55, P2: 24.45, TL: 27.78, SL: 30.39, WT: 32.27, R: 34.48, L2: 42.18, LP: 44.17 };
const SJ = [
  { t: J.IN, kind: 'whip', dir: 0 },               // frame 1 -> the cloud
  { t: J.XR, kind: 'whip', dir: 0 },               // the padlock -> the drive, x-ray
  { t: J.PH, kind: 'whip', dir: 0 },               // the drive -> the phone
  { t: J.HF, kind: 'whip', dir: 0 },               // the squashed photo -> the drive's front
  { t: J.GA, kind: 'whip', dir: 0 },               // the two halves -> the gallery
  { t: J.CR, kind: 'whip', dir: Math.PI / 2 },     // the pile -> the stack (low, looking up)
  { t: J.X, kind: 'whip', dir: Math.PI / 2 },      // up through the ceiling -> outside, the roof
  { t: J.RX, kind: 'whip', dir: Math.PI / 2 },     // the top of the stack -> your face
  { t: J.P2, kind: 'whip', dir: 0 },               // your face -> the drive, grinding
  { t: J.TL, kind: 'whip', dir: 0 },               // the drive -> wide: the time-lapse
  { t: J.SL, kind: 'whip', dir: 0 },               // the time-lapse -> the phone
  { t: J.WT, kind: 'whip', dir: 0 },               // the phone -> your face
  { t: J.R, kind: 'white', pre: 0.22, post: 0.3 }, // into the save icon -> the 1970s room
  { t: J.L2, kind: 'white', pre: 0.2, post: 0.3 }, // the 1970s -> the living room
  { t: J.LP, kind: 'whip', dir: 0 },               // "So tomorrow..." -> frame 1 (the loop)
];
export const JOINS = [];
// every visible change, for the pace gate (kit/antigravity/tools/pace_check.py): nothing may stand still for more than 1.5 s
export const BEATS = [
  [0.0, 'frame 1: you behind the table, the drive, the phone, the box of disks; title'], [0.8, 'push in'], [1.7, 'the drive blinks'], [2.45, 'the floppy slides into the drive'],
  [2.95, 'the drive whirs'], [3.6, 'snap to your face'], [4.2, '"Genius." punch, proud chin'], [4.71, 'whip: a cloud over the table'], [4.97, 'red cross on the cloud'],
  [5.5, 'pan to the bill'], [6.04, 'the bill tears in half'], [6.7, 'pan to the box'], [7.09, 'a padlock snaps on'], [7.2, 'tag: HALF RIGHT'],
  [7.74, 'whip: the drive'], [8.2, 'x-ray: the case goes see-through'], [8.6, 'the disk spins'], [9.0, 'tag: 1 FLOPPY = 1.44 MB'], [10.0, 'the read head moves'], [10.6, 'push in'],
  [11.27, 'whip: the phone'], [11.42, 'tag: PROBLEM 1'], [11.98, 'a photo pops out of the phone'], [12.5, 'it grows'], [12.7, 'it flies at the slot'], [13.0, 'SQUASH'], [13.04, 'tag: 1 PHONE PHOTO ≈ 2-5 MB'],
  [13.66, 'whip: the drive front, the photo squashed'], [14.6, 'the photo splits in half'], [15.05, 'two floppies: BEACH 1/2, BEACH 2/2'], [15.4, 'the drive sweats'], [15.9, 'tag: 1 PHOTO > 1 FLOPPY'],
  [16.45, 'whip: the phone, the gallery scrolls'], [16.9, 'thumbnails stream out'], [17.3, 'tag: ≈ 2,800 PHOTOS'], [18.0, 'pull back: a cloud of photos'], [18.95, 'photos turn into floppies'],
  [19.3, 'floppies rain down'], [19.6, 'tag: ≈ 6,000 FLOPPIES'], [20.2, 'the table disappears under disks'], [20.99, 'whip: low, the disks stack into a column'], [21.7, 'it hits the ceiling'],
  [22.2, 'whip: outside, the stack out of the roof'], [22.7, 'tag: ≈ 19 m'], [22.9, 'crane up the stack'], [23.3, 'the top wobbles'], [23.55, 'whip: your face, the one big reaction'], [23.9, 'sweat'],
  [24.45, 'whip: the drive, grinding'], [24.51, 'tag: PROBLEM 2'], [25.3, 'the progress bar crawls'], [26.37, 'tag: ≈ 40 s PER DISK'], [27.0, 'push in'],
  [27.78, 'whip: wide, you at the table'], [27.95, 'time-lapse: night'], [28.1, 'a mug'], [28.7, 'day'], [29.1, 'mugs pile up'], [29.3, 'tag: ≈ 3 DAYS'], [29.9, 'night again'],
  [30.39, 'whip: the phone'], [31.2, 'a floppy flies in'], [31.86, 'BONK: no slot'], [32.0, 'it falls flat'],
  [32.27, 'whip: your face, "Wait."'], [32.6, 'finger up'], [33.2, 'you look down at the phone'], [33.5, 'the save icon'], [34.0, 'zoom into the icon'],
  [34.48, 'white: a 1970s computer room'], [34.67, 'tag: PLOT TWIST'], [35.6, 'pan along the cabinets'], [35.97, 'tag: US NUCLEAR COMMAND SYSTEM'], [37.0, 'the lights blink'],
  [37.87, 'push to the console'], [38.13, 'an 8-inch floppy slides into the drive'], [38.9, 'next to your 3.5-inch one'], [39.25, 'tag: 8-INCH FLOPPIES UNTIL 2019'], [40.0, 'push in'],
  [40.66, 'pan to a cabinet'], [41.45, 'a plaque pops on: IT STILL WORKS'], [41.6, 'the lights blink proudly'], [42.18, 'white flash: the living room'], [42.47, 'proud chin'], [42.7, 'comment prompt'],
  [43.41, 'a sly look at the drive'], [43.7, 'the drive gulps'], [44.17, 'whip to frame 1'],
];
const O = { L: v3(0, 0, 0), X: v3(300, 0, 0), R: v3(600, 0, 0) };
const setOf = (t) => (t >= J.X && t < J.RX) ? 'X' : t >= J.R && t < J.L2 ? 'R' : 'L';
const D2R = Math.PI / 180;
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };

// ---------------------------------------------------------------- living-room places (metres; L is at the origin)
const ZB = -2.0, HT = 2.7, XW = 3.0;                // back wall, ceiling height, side walls at ±XW
const TBL = v3(-0.05, 0, 0.0), TOP = 1.0;           // the tall side table, its top surface
const DRV = v3(-0.12, TOP, 0.04);                   // the floppy drive (its base centre)
const DRW = 0.12, DRH = 0.03, DRD = 0.15, DFZ = DRV.z + DRD / 2;   // its size; its front face z
const SLOTY = TOP + 0.016;                          // the slot's height
const PHN = v3(0.22, TOP, 0.06), PTILT = 0.3;       // the phone on its stand; tilted back
const PNRM = v3(0, Math.sin(PTILT), Math.cos(PTILT)); // the phone screen's normal
const PSC = PHN.clone().add(v3(0, 0.088, 0.006));   // the phone screen's centre
const BOXP = v3(-0.42, TOP, -0.12);                 // the box of disks
const CLD = v3(-0.05, TOP + 0.42, 0.02);            // the cloud (n1)
const BILL = v3(0.08, TOP, 0.2);                    // the bill (n1)
const COL = v3(0.95, 0, 0.45);                      // the stack of floppies (n7), in the room
const FX = -1.35, FZ = ZB + 0.42;                   // the fireplace: centre x, front face z
const WINX = 1.85, WINW = 1.0, WY0 = 0.95, WY1 = 2.0; // the window in the back wall
const HA = v3(0.45, 0, -1.4);                       // you (behind the table, to its right)
const feetDir = (y) => v3(Math.sin(y), 0, Math.cos(y));
const loc = (pos, yaw, x, y, z) => v3(x, y, z).applyAxisAngle(v3(0, 1, 0), yaw).add(pos);
const Xp = (x, y, z) => O.X.clone().add(v3(x, y, z));
const Rp = (x, y, z) => O.R.clone().add(v3(x, y, z));
const XCOL = Xp(1.2, 0, 0.6);                       // the stack, outside (through the roof)
const XTOP = 19.1;                                  // its height: 5,800 x 3.3 mm
// the 1970s room (R)
const RZB = -2.5;                                   // its back wall
const DESK = Rp(0, 0, -0.45), DTOP = 0.75;          // the console desk
const BIGD = Rp(0.1, DTOP, -0.6);                   // the 8-inch drive unit (base centre); 0.5 x 0.22 x 0.45
const BIGFZ = BIGD.z + 0.225, BIGSY = DTOP + 0.12;  // its front face z, its slot height
const PLQ = Rp(-1.0, 1.8, -1.735);                   // the plaque on a cabinet

// ---------------------------------------------------------------- textures
const softTex = (inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.35)') => canvasTex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, inner); gr.addColorStop(0.35, mid); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
const flameTex = canvasTex(128, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h * 0.78, 4, w / 2, h * 0.62, h * 0.6); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(0.25, 'rgba(255,200,90,0.9)'); gr.addColorStop(0.6, 'rgba(255,110,30,0.45)'); gr.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, 0); g.bezierCurveTo(w * 0.95, h * 0.45, w, h * 0.9, w / 2, h); g.bezierCurveTo(0, h * 0.9, w * 0.05, h * 0.45, w / 2, 0); g.fill(); }, { srgb: true });
const brickTex = (seed, base = [150, 78, 54]) => canvasTex(512, 512, (g, w, h) => { const r = mulberry(seed); g.fillStyle = '#8a7058'; g.fillRect(0, 0, w, h); const bh = 32, bw = 96; for (let y = 0; y < h; y += bh) for (let x = (y / bh) % 2 ? -bw / 2 : 0; x < w; x += bw) { const v = 0.8 + r() * 0.35; g.fillStyle = `rgb(${base[0] * v | 0},${base[1] * v | 0},${base[2] * v | 0})`; g.fillRect(x + 3, y + 3, bw - 6, bh - 6); } for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${0.08 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); } }, { repeat: [2, 2] });
const lawnTex = () => canvasTex(512, 512, (g, w, h) => { const r = mulberry(12); g.fillStyle = '#5f8a34'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40000; i++) { g.fillStyle = `rgba(${70 + r() * 60},${110 + r() * 60},${30 + r() * 30},0.5)`; g.fillRect(r() * w, r() * h, 1, 3); } }, { repeat: [14, 14] });
const concTex = () => canvasTex(256, 256, (g, w, h) => { const r = mulberry(3); g.fillStyle = '#b8b4aa'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${0.06 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); } }, { repeat: [2, 6] });
const signTex2 = (lines, bg, fg, w = 512, h = 256, border = '#ffffff') => canvasTex(w, h, (g) => { g.fillStyle = bg; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 28); g.fill(); g.lineWidth = 10; g.strokeStyle = border; g.stroke(); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((s, i) => { g.font = `900 ${i ? 52 : 78}px Inter`; g.fillText(s, w / 2, h / 2 + (i - (lines.length - 1) / 2) * 84); }); });
const FCOL = ['#2a7de1', '#e8453c', '#f5c400', '#2fb58a', '#8a55d8', '#ff8a3d', '#1e1e24', '#ff6fa8'];
// a 3.5-inch floppy's label (hand-written in marker)
const labelTex = (text) => canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9d8f0'; g.lineWidth = 3; for (let y = 52; y < h; y += 30) { g.beginPath(); g.moveTo(10, y); g.lineTo(w - 10, y); g.stroke(); } g.fillStyle = '#1a2a6a'; g.font = '900 46px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(w / 2, h * 0.55); g.rotate(-0.04); g.fillText(text, 0, 0); g.restore(); });
// a phone photo: a beach
const beachTex = canvasTex(300, 400, (g, w, h) => { let gr = g.createLinearGradient(0, 0, 0, h * 0.55); gr.addColorStop(0, '#5fb4f0'); gr.addColorStop(1, '#bfe6ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h * 0.55);
  g.fillStyle = '#ffe07a'; g.beginPath(); g.arc(w * 0.74, h * 0.16, 34, 0, 7); g.fill(); g.fillStyle = '#ffffff'; for (const [x, y] of [[60, 70], [150, 110]]) { g.beginPath(); g.ellipse(x, y, 40, 14, 0, 0, 7); g.fill(); }
  gr = g.createLinearGradient(0, h * 0.5, 0, h * 0.7); gr.addColorStop(0, '#1f8ac0'); gr.addColorStop(1, '#4fd0d0'); g.fillStyle = gr; g.fillRect(0, h * 0.5, w, h * 0.2);
  g.fillStyle = '#f3dca2'; g.fillRect(0, h * 0.68, w, h); g.fillStyle = '#e8453c'; g.beginPath(); g.moveTo(w * 0.22, h * 0.62); g.lineTo(w * 0.52, h * 0.66); g.lineTo(w * 0.08, h * 0.72); g.fill(); g.fillStyle = '#5a4a3a'; g.fillRect(w * 0.29, h * 0.64, 4, h * 0.22);
  g.strokeStyle = '#ffffff'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14); });
// a generic photo thumbnail (tinted per instance)
const thumbTex = canvasTex(64, 80, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#dfe8f5'; g.fillRect(4, 4, w - 8, h * 0.5); g.fillStyle = '#b8c8a0'; g.fillRect(4, h * 0.5, w - 8, h * 0.5 - 4); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(w * 0.7, h * 0.25, 8, 0, 7); g.fill(); g.fillStyle = '#8a9a70'; g.beginPath(); g.moveTo(4, h * 0.62); g.lineTo(w * 0.4, h * 0.38); g.lineTo(w - 4, h * 0.66); g.lineTo(w - 4, h - 4); g.lineTo(4, h - 4); g.fill(); });
// the stack's side: thin stripes, one per disk (128 per tile)
const stackTex = canvasTex(32, 512, (g, w, h) => { const r = mulberry(77); for (let i = 0; i < 128; i++) { g.fillStyle = FCOL[(r() * FCOL.length) | 0]; g.fillRect(0, i * 4, w, 3); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, i * 4 + 3, w, 1); } g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(0, 0, 6, h); }, { repeat: [1, 1] });
// the cabinets' blinking lights (the texture slides, so the lights blink)
const lightsTex = canvasTex(256, 256, (g, w, h) => { const r = mulberry(61); g.fillStyle = '#20242a'; g.fillRect(0, 0, w, h); for (let y = 8; y < h; y += 16) for (let x = 8; x < w; x += 16) { const on = r() < 0.45; const c = ['#ff5a4a', '#ffd23a', '#7fff9a', '#ffffff'][(r() * 4) | 0]; g.fillStyle = on ? c : '#3a3a40'; g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill(); } }, { repeat: [1, 1] });
const tileTex = () => canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#cbb896' : '#e8dcc0'; g.fillRect(x * 64, y * 64, 64, 64); } g.strokeStyle = 'rgba(0,0,0,0.15)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, { repeat: [8, 8] });
const panelTex = () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d8ccb0'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(80,60,30,0.35)'; g.lineWidth = 3; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }, { repeat: [6, 1] });

// the phone's screen
function drawPhone(g, W, H, st) {
  g.fillStyle = '#0d0f14'; g.fillRect(0, 0, W, H);
  if (st.mode === 'gallery') {
    g.fillStyle = '#ffffff'; g.font = '900 30px Inter'; g.textBaseline = 'middle'; g.fillText('Photos', 18, 38);
    g.fillStyle = '#9aa4b8'; g.font = '700 18px Inter'; g.fillText('2,795 items', 18, 66);
    const r = mulberry(5 + Math.floor(st.scroll || 0)); const off = ((st.scroll || 0) % 1) * 62;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { g.fillStyle = `hsl(${(r() * 360) | 0},55%,${45 + r() * 25}%)`; g.fillRect(6 + x * 62, 90 + y * 62 - off, 58, 58); }
  } else if (st.mode === 'photo') {
    g.drawImage(beachTex.image, 0, 40, W, H - 80);
  } else if (st.mode === 'progress') {
    g.fillStyle = '#ffffff'; g.font = '900 28px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('READING DISK', W / 2, 150); g.font = '900 44px Inter'; g.fillStyle = '#ffd23a';
    g.fillText(`${st.n.toLocaleString('en-US')}`, W / 2, 210); g.font = '700 24px Inter'; g.fillStyle = '#9aa4b8'; g.fillText('OF 5,800', W / 2, 256);
    g.fillStyle = '#2a3040'; g.fillRect(28, 300, W - 56, 26); g.fillStyle = '#3ddc84'; g.fillRect(28, 300, (W - 56) * st.k, 26);
    g.fillStyle = '#9aa4b8'; g.font = '700 20px Inter'; g.fillText(`${Math.round(st.k * 100)}%`, W / 2, 350); g.textAlign = 'left';
  } else if (st.mode === 'save') {
    g.fillStyle = '#f4f6fa'; g.fillRect(0, 0, W, H); g.fillStyle = '#1a2a4a'; g.font = '900 28px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('My Photos', W / 2, 44);
    const s = 120, x0 = W / 2 - s / 2, y0 = 170;   // the save icon: a floppy
    g.fillStyle = '#2a5ad8'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + s * 0.82, y0); g.lineTo(x0 + s, y0 + s * 0.18); g.lineTo(x0 + s, y0 + s); g.lineTo(x0, y0 + s); g.closePath(); g.fill();
    g.fillStyle = '#d8e0ee'; g.fillRect(x0 + s * 0.22, y0, s * 0.5, s * 0.34); g.fillStyle = '#2a5ad8'; g.fillRect(x0 + s * 0.52, y0 + s * 0.05, s * 0.12, s * 0.24);
    g.fillStyle = '#ffffff'; g.fillRect(x0 + s * 0.14, y0 + s * 0.5, s * 0.72, s * 0.42);
    g.fillStyle = '#1a2a4a'; g.font = '900 30px Inter'; g.fillText('SAVE', W / 2, 340); g.textAlign = 'left';
  }
}

// ---------------------------------------------------------------- the floppies and the drive (our own; no brands)
// a 3.5-inch floppy, lying flat; the edge with the metal shutter goes in first (toward -z)
function makeFloppy(color, label, { xray = false } = {}) {
  const g = new THREE.Group();
  const caseM = new THREE.MeshStandardMaterial({ color, roughness: 0.45, transparent: xray, opacity: 1 });
  mesh(g, new RoundedBoxGeometry(0.09, 0.0033, 0.094, 1, 0.0012), caseM, [0, 0.00165, 0]).name = 'floppy';
  const metal = std('#c9ccd2', { metalness: 0.9, roughness: 0.25 });
  mesh(g, new THREE.BoxGeometry(0.05, 0.0036, 0.032), metal, [0.004, 0.0017, -0.03]).name = 'floppy shutter';
  const labM = std(0xffffff, { map: labelTex(label), roughness: 0.8, transparent: xray });
  mesh(g, new THREE.PlaneGeometry(0.068, 0.045).rotateX(-Math.PI / 2), labM, [0, 0.0034, 0.022], { cast: false });
  let disk = null;
  if (xray) { disk = new THREE.Group(); g.add(disk); disk.position.y = 0.0016; disk.visible = false;
    const dm = new THREE.MeshStandardMaterial({ color: '#9a6a3a', emissive: '#5a3418', emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.4, depthTest: false, transparent: true });
    mesh(disk, new THREE.CylinderGeometry(0.042, 0.042, 0.0006, 48), dm, [0, 0, 0]).renderOrder = 5;
    mesh(disk, new THREE.CylinderGeometry(0.012, 0.012, 0.001, 24), metal, [0, 0.0002, 0]);
    for (let i = 0; i < 3; i++) { const sp = mesh(disk, new THREE.BoxGeometry(0.07, 0.0002, 0.003), new THREE.MeshStandardMaterial({ color: '#f0d8a8', depthTest: false, transparent: true }), [0, 0.0004, 0]); sp.rotation.y = i * 1.05; sp.renderOrder = 6; } }
  return { g, caseM, labM, disk };
}
// the external drive: a dark case, a slot, a little cartoon face on top (eyes)
function makeDrive() {
  const g = new THREE.Group();
  const caseM = new THREE.MeshStandardMaterial({ color: '#2c3036', roughness: 0.4, metalness: 0.3, transparent: true, opacity: 1 });
  mesh(g, new RoundedBoxGeometry(DRW, DRH, DRD, 2, 0.006), caseM, [0, DRH / 2, 0]).name = 'floppy drive';
  mesh(g, new THREE.BoxGeometry(0.098, 0.0055, 0.004), std('#08090b', { roughness: 0.9 }), [0, SLOTY - TOP, DRD / 2 - 0.0015], { cast: false });
  const btn = mesh(g, new THREE.BoxGeometry(0.014, 0.006, 0.003), std('#5a5e66', { roughness: 0.5 }), [0.042, 0.007, DRD / 2 + 0.001]); void btn;
  const ledM = new THREE.MeshStandardMaterial({ color: '#2a4a2a', emissive: '#7fff7a', emissiveIntensity: 0 });
  mesh(g, new THREE.BoxGeometry(0.006, 0.003, 0.002), ledM, [-0.042, 0.007, DRD / 2 + 0.001], { cast: false });
  const EYES = [], PUP = [];
  for (const s of [-1, 1]) { const e = mesh(g, new THREE.SphereGeometry(0.011, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), std('#ffffff', { roughness: 0.3 }), [s * 0.022, DRH - 0.001, DRD / 2 - 0.018], { cast: false }); EYES.push(e);
    const p = mesh(e, new THREE.SphereGeometry(0.0052, 12, 8), std('#0e0e12', { roughness: 0.1 }), [0, 0.0075, 0.006], { cast: false }); PUP.push(p); }
  const BROWS = []; for (const s of [-1, 1]) { const b = mesh(g, new THREE.BoxGeometry(0.016, 0.002, 0.003), std('#0e0e12'), [s * 0.022, DRH + 0.014, DRD / 2 - 0.02], { cast: false }); BROWS.push(b); }
  // mood: { open 0..1.4 (eye size), worry 0..1 (brows), look x (-1..1), shake }
  function face(m) {
    EYES.forEach((e, i) => { e.visible = !m.hide; e.scale.set(1, Math.max(0.15, m.open ?? 1), 1); });
    PUP.forEach((p) => { p.position.x = 0.004 * (m.look || 0); });
    BROWS.forEach((b, i) => { const s = i ? 1 : -1; b.rotation.z = s * 0.5 * (m.worry || 0); b.position.y = DRH + 0.014 + 0.004 * (m.worry || 0); b.visible = !m.hide && (m.worry || 0) > 0.05; });
  }
  return { g, caseM, ledM, face };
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
  const deskL = new THREE.PointLight('#fff2dc', 0, 0, 2); scene.add(deskL);
  const lampL = new THREE.PointLight('#ffd9a0', 0, 0, 1.8); scene.add(lampL);
  const placeDir = (L, pos, tgt) => { L.position.copy(pos); L.target.position.copy(tgt); L.target.updateMatrixWorld(); };

  function makeFire(parent, pos, s = 1) {
    const g = new THREE.Group(); g.position.copy(pos); g.scale.setScalar(s); parent.add(g);
    const logM = std('#4a2e1a', { roughness: 0.9 }), emb = new THREE.MeshStandardMaterial({ color: '#2a1408', emissive: '#ff5a10', emissiveIntensity: 1.2, roughness: 0.9 });
    for (const [x, ry] of [[-0.05, 0.4], [0.06, -0.5], [0, 1.5]]) { const l = mesh(g, new THREE.CylinderGeometry(0.05, 0.055, 0.42, 10), x === 0 ? emb : logM, [x, 0.06 + (x === 0 ? 0.07 : 0), 0]); l.rotation.set(0, ry, Math.PI / 2); l.name = 'logs'; }
    const FL = [];
    for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ map: flameTex, color: i % 3 ? '#ffb040' : '#ffe08a', transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); f.position.set((i - 4) * 0.04, 0.06, ((i * 7) % 3 - 1) * 0.04); f.userData.noOcclude = true; f.userData.noDepth = true; g.add(f); FL.push(f); }
    return (w, cam) => { const cp = cam.position.clone(); g.worldToLocal(cp); FL.forEach((f, i) => { const fl = 0.75 + 0.25 * Math.sin(w * (9 + i) + i * 2) + 0.12 * Math.sin(w * 23 + i * 3); f.scale.set((0.13 + 0.04 * (i % 3)) * (0.9 + 0.1 * Math.sin(w * 17 + i)), (0.26 + 0.1 * (i % 2)) * fl, 1); f.rotation.set(0, Math.atan2(cp.x - f.position.x, cp.z - f.position.z), 0); }); };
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
  const pend = new THREE.Group(); pend.position.set(1.1, HT, 0.7); LG.add(pend);
  mesh(pend, new THREE.CylinderGeometry(0.004, 0.004, 0.55, 6), std('#333'), [0, -0.27, 0]);
  mesh(pend, new THREE.SphereGeometry(0.17, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), std('#ff9f8f', { roughness: 0.5, side: THREE.DoubleSide }), [0, -0.55, 0]);
  const pendB = mesh(pend, new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshStandardMaterial({ color: '#fff6e0', emissive: '#fff0d0', emissiveIntensity: 0 }), [0, -0.57, 0], { cast: false });
  const brickM = std(0xffffff, { map: brickTex(31), roughness: 0.95 });
  { const B = new THREE.Group(); B.position.set(FX, 0, 0); LG.add(B); const d = FZ - ZB, zc = (FZ + ZB) / 2;
    for (const s of [-1, 1]) mesh(B, new THREE.BoxGeometry(0.35, HT, d), brickM, [s * 0.575, HT / 2, zc]).name = 'fireplace';
    mesh(B, new THREE.BoxGeometry(0.8, HT - 0.85, d), brickM, [0, (HT + 0.85) / 2, zc]).name = 'fireplace';
    mesh(B, new THREE.BoxGeometry(0.8, 0.85, 0.06), std('#2a1a12', { roughness: 0.95 }), [0, 0.425, ZB + 0.03]);
    mesh(B, new THREE.BoxGeometry(1.7, 0.06, d + 0.22), std('#f6f1e8', { roughness: 0.4 }), [0, 1.16, zc + 0.08]).name = 'mantel';
    mesh(B, new THREE.BoxGeometry(1.5, 0.04, 0.32), std('#5a5550', { roughness: 0.8 }), [0, 0.02, FZ + 0.16]).name = 'hearth';
    for (const [x, c] of [[-0.5, '#ffd23f'], [0.45, '#2fb5a0']]) mesh(B, new RoundedBoxGeometry(0.12, 0.22, 0.12, 2, 0.03), std(c, { roughness: 0.5 }), [x, 1.3, zc + 0.05]); }
  const fireLR = makeFire(LG, v3(FX, 0.0, ZB + 0.2), 0.95);
  // the table
  const tblM = std(0xffffff, { map: woodTex('#c08a5a', { planks: 4, seed: 9 }), roughness: 0.5 });
  mesh(LG, new RoundedBoxGeometry(1.0, 0.04, 0.62, 2, 0.01), tblM, [TBL.x, TOP - 0.02, TBL.z]).name = 'table';
  for (const [x, z] of [[-0.44, -0.25], [0.44, -0.25], [-0.44, 0.25], [0.44, 0.25]]) mesh(LG, new THREE.CylinderGeometry(0.022, 0.018, TOP - 0.04, 10), std('#8a5a3a', { roughness: 0.6 }), [TBL.x + x, (TOP - 0.04) / 2, TBL.z + z]).name = 'table leg';
  // the drive, the hero floppy, the phone, the cable, the box of disks
  const drive = makeDrive(); drive.g.position.copy(DRV); LG.add(drive.g);
  const F0 = makeFloppy('#2a7de1', 'PHOTOS 1', { xray: true }); LG.add(F0.g);
  const phone = makePhone(canvasTex(8, 8, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 8, 8); }));
  const phCan = document.createElement('canvas'); phCan.width = 256; phCan.height = 512; const phTex = new THREE.CanvasTexture(phCan); phTex.colorSpace = THREE.SRGBColorSpace; phone.scr.material.map = phTex; phone.scr.material.needsUpdate = true;
  const PHG = new THREE.Group(); PHG.position.copy(PHN); LG.add(PHG);
  { const st = mesh(PHG, new THREE.BoxGeometry(0.07, 0.012, 0.06), std('#e8e4dc', { roughness: 0.5 }), [0, 0.006, 0.0]); st.name = 'phone stand';
    const back = mesh(PHG, new THREE.BoxGeometry(0.05, 0.1, 0.008), std('#e8e4dc', { roughness: 0.5 }), [0, 0.055, -0.03]); back.rotation.x = -PTILT; back.name = 'phone stand'; }
  phone.g.position.set(0, 0.088, 0.0); phone.g.rotation.x = -PTILT; PHG.add(phone.g); phone.g.children[0].name = 'phone';
  let phKey = ''; const setPhone = (st) => { const k = JSON.stringify(st); if (k === phKey) return; phKey = k; drawPhone(phCan.getContext('2d'), 256, 512, st); phTex.needsUpdate = true; };
  LG.add(makeCable([DRV.clone().add(v3(DRW / 2 - 0.01, 0.012, -0.05)), DRV.clone().add(v3(DRW / 2 + 0.04, 0.004, -0.06)), PHN.clone().add(v3(-0.05, 0.004, -0.06)), PHN.clone().add(v3(0, 0.01, -0.035))], 0.0035));
  const BOX = new THREE.Group(); BOX.position.copy(BOXP); LG.add(BOX);
  { const bm = std('#e8d6b0', { roughness: 0.8 });
    mesh(BOX, new THREE.BoxGeometry(0.11, 0.06, 0.004), bm, [0, 0.03, 0.06]).name = 'disk box'; mesh(BOX, new THREE.BoxGeometry(0.11, 0.06, 0.004), bm, [0, 0.03, -0.06]); for (const s of [-1, 1]) mesh(BOX, new THREE.BoxGeometry(0.004, 0.06, 0.12), bm, [s * 0.055, 0.03, 0]); mesh(BOX, new THREE.BoxGeometry(0.11, 0.004, 0.12), bm, [0, 0.002, 0]);
    mesh(BOX, new THREE.PlaneGeometry(0.09, 0.04), std(0xffffff, { map: labelTex('PHOTOS'), roughness: 0.8 }), [0, 0.03, 0.0625], { cast: false });
    for (let i = 0; i < 9; i++) { const f = makeFloppy(FCOL[i % FCOL.length], `PHOTOS ${i + 2}`); f.g.rotation.x = Math.PI / 2 - 0.12; f.g.position.set(0, 0.05, -0.045 + i * 0.011); BOX.add(f.g); } }
  // n1: the cloud (crossed out), the bill (torn), the padlock
  const cloud = new THREE.Group(); cloud.position.copy(CLD); LG.add(cloud);
  { const cm = std('#ffffff', { roughness: 0.9 }); for (const [x, y, r] of [[-0.09, 0, 0.07], [0, 0.03, 0.09], [0.09, 0, 0.07], [0.04, -0.03, 0.06], [-0.04, -0.03, 0.06]]) mesh(cloud, new THREE.SphereGeometry(r, 18, 12), cm, [x, y, 0], { cast: false });
    for (const s of [-1, 1]) { const b = mesh(cloud, new THREE.BoxGeometry(0.3, 0.035, 0.02), new THREE.MeshStandardMaterial({ color: '#ff3b4e', emissive: '#ff3b4e', emissiveIntensity: 0.4 }), [0, 0, 0.1], { cast: false }); b.rotation.z = s * 0.75; b.userData.cross = true; } }
  cloud.traverse((o) => { if (o.isMesh) o.userData.noOcclude = true; });
  const billTex = canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a2a4a'; g.font = '900 30px Inter'; g.fillText('MONTHLY FEE', 16, 40); g.fillStyle = '#e8453c'; g.font = '900 52px Inter'; g.fillText('$ $ $', 16, 110); g.fillStyle = '#c0c8d8'; for (let y = 125; y < 150; y += 10) g.fillRect(16, y, 200, 4); });
  const BILLS = []; for (const s of [0, 1]) { const m = new THREE.MeshStandardMaterial({ map: billTex, roughness: 0.8, side: THREE.DoubleSide }); const geo = new THREE.PlaneGeometry(0.08, 0.1).rotateX(-Math.PI / 2); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.5 + s * 0.5); const p = new THREE.Group(); LG.add(p); mesh(p, geo, m, [s ? 0.04 : -0.04, 0, 0], { cast: false }); BILLS.push(p); }
  const lock = new THREE.Group(); LG.add(lock);
  { const gold = std('#e0b040', { metalness: 0.85, roughness: 0.3 }); mesh(lock, new RoundedBoxGeometry(0.05, 0.04, 0.02, 2, 0.006), gold, [0, 0, 0]).name = 'padlock'; const sh = mesh(lock, new THREE.TorusGeometry(0.016, 0.004, 8, 16, Math.PI), std('#c9ccd2', { metalness: 0.9, roughness: 0.25 }), [0, 0.02, 0]); void sh; mesh(lock, new THREE.CylinderGeometry(0.004, 0.004, 0.003, 10).rotateX(Math.PI / 2), std('#2a2a2a'), [0, -0.002, 0.011]); }
  // n3-n4: the photo (two halves), the two floppies BEACH 1/2, BEACH 2/2, the drive's sweat
  const PHOTO = []; for (const s of [0, 1]) { const geo = new THREE.PlaneGeometry(0.034, 0.09); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.5 + s * 0.5); const p = new THREE.Group(); LG.add(p); const m = mesh(p, geo, new THREE.MeshStandardMaterial({ map: beachTex, roughness: 0.6, side: THREE.DoubleSide }), [s ? 0.017 : -0.017, 0, 0], { cast: false }); m.userData.noOcclude = true; m.name = 'photo'; PHOTO.push(p); }
  const FB = [makeFloppy('#f5c400', 'BEACH 1/2'), makeFloppy('#ff8a3d', 'BEACH 2/2')]; FB.forEach((f) => LG.add(f.g));
  const F1 = makeFloppy('#e8453c', 'PHOTOS 99'); LG.add(F1.g);   // n10: the one that bonks off the phone
  const DSWEAT = []; for (let i = 0; i < 3; i++) { const d = mesh(LG, new THREE.SphereGeometry(0.0035, 10, 8), new THREE.MeshStandardMaterial({ color: '#8fd4ff', roughness: 0.05, transparent: true, opacity: 0.85, emissive: '#6fc8ff', emissiveIntensity: 0.3 }), [0, -50, 0], { cast: false }); d.scale.set(1, 1.5, 1); d.userData.noOcclude = true; DSWEAT.push(d); }
  // n5-n6: the gallery's thumbnails, then the floppies (instanced)
  const NTH = 260, NF = 760;
  const thumbs = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.03, 0.04), new THREE.MeshStandardMaterial({ map: thumbTex, roughness: 0.7, side: THREE.DoubleSide }), NTH);
  thumbs.userData.noOcclude = true; thumbs.frustumCulled = false; LG.add(thumbs);
  const TH = []; { const r = mulberry(23); for (let i = 0; i < NTH; i++) { const c = new THREE.Color().setHSL(r(), 0.55, 0.55 + r() * 0.2); thumbs.setColorAt(i, c); TH.push([-0.85 + r() * 1.75, 1.18 + r() * 1.05, -0.35 + r() * 0.6, r() * 0.4 - 0.2]); } thumbs.instanceColor.needsUpdate = true; }
  const flopGeo = new RoundedBoxGeometry(0.09, 0.0033, 0.094, 1, 0.0012), labGeo = new THREE.PlaneGeometry(0.068, 0.045).rotateX(-Math.PI / 2).translate(0, 0.0034, 0.022);
  const flops = new THREE.InstancedMesh(flopGeo, std('#ffffff', { roughness: 0.45 }), NF); flops.castShadow = true; flops.receiveShadow = true; flops.userData.noOcclude = true; flops.frustumCulled = false; LG.add(flops);
  const flabs = new THREE.InstancedMesh(labGeo, std('#fbf8ef', { roughness: 0.8 }), NF); flabs.userData.noOcclude = true; flabs.frustumCulled = false; LG.add(flabs);
  const FP = []; { const r = mulberry(31); const tops = {}; const cell = (x, z) => `${Math.round(x / 0.08)},${Math.round(z / 0.08)}`;
    for (let i = 0; i < NF; i++) { flops.setColorAt(i, new THREE.Color(FCOL[(r() * FCOL.length) | 0]));
      let x, z, base, tries = 0;
      do { tries++; if (i < 220) { x = TBL.x - 0.46 + r() * 0.92; z = TBL.z - 0.28 + r() * 0.56; base = TOP; } else { const a = r() * Math.PI * 2, d = 0.65 + Math.sqrt(r()) * 1.6; x = TBL.x + Math.cos(a) * d; z = TBL.z + Math.sin(a) * d * 0.9 + 0.2; base = 0; } }
      while (tries < 40 && ((base === 0 && (Math.hypot(x - HA.x, z - HA.z) < 0.55 || Math.hypot(x - COL.x, z - COL.z) < 0.25 || x < -XW + 0.9 || x > XW - 0.2 || z < ZB + 0.15 || z > 2.9 || (x < FX + 0.7 && z < FZ + 0.3))) || (base === TOP && (Math.abs(x - PHN.x) < 0.07 && Math.abs(z - PHN.z) < 0.06))));
      const k = cell(x, z) + base; const n = tops[k] || 0; tops[k] = n + 1;
      FP.push([x, base + n * 0.0034, z, r() * 6.28, r(), r() * 0.9 - 0.45]); }
    flops.instanceColor.needsUpdate = true; }
  // n7: the column of floppies (in the room; and outside, through the roof)
  const colGeo = new THREE.BoxGeometry(0.09, 1, 0.094).translate(0, 0.5, 0);
  const stackL = stackTex.clone(); stackL.needsUpdate = true; const stackX = stackTex.clone(); stackX.needsUpdate = true;
  const colL = mesh(LG, colGeo, std(0xffffff, { map: stackL, roughness: 0.5 }), [COL.x, 0, COL.z]); colL.name = 'stack of floppies';
  // n9: coffee mugs
  const MUGS = []; for (const [x, z, c] of [[-0.3, -0.22, '#ffffff'], [0.02, -0.25, '#ff9f8f'], [0.15, -0.2, '#8fd6c0'], [0.4, -0.2, '#ffd23f'], [-0.44, 0.16, '#ffffff'], [0.42, 0.22, '#9fc4ff']]) { const m = new THREE.Group(); m.position.set(TBL.x + x, TOP, TBL.z + z); LG.add(m); mesh(m, new THREE.CylinderGeometry(0.036, 0.032, 0.09, 18), std(c, { roughness: 0.4 }), [0, 0.045, 0]).name = 'mug'; mesh(m, new THREE.TorusGeometry(0.022, 0.006, 6, 12), std(c, { roughness: 0.4 }), [0.04, 0.05, 0]); mesh(m, new THREE.CylinderGeometry(0.031, 0.031, 0.002, 16), std('#3a2014', { roughness: 0.2 }), [0, 0.082, 0], { cast: false }); MUGS.push(m); }
  // the rest of the room: a TV, a lamp, a sofa, a rug
  const tvOff = canvasTex(16, 16, (g, w, h) => { g.fillStyle = '#0c0d10'; g.fillRect(0, 0, w, h); });
  const TV = makeFlatTV(tvOff); TV.g.position.set(-XW + 0.3, 0, -0.55); TV.g.rotation.y = Math.PI / 2; LG.add(TV.g);
  const lamp = makeLamp('#ffe6b0'); lamp.position.set(-XW + 0.35, 0, -1.55); LG.add(lamp);
  const lampShade = []; lamp.traverse((o) => { if (o.material && o.material.emissive && o.material.emissiveIntensity > 1) lampShade.push(o.material); });
  const sofa = makeSofa('#ff9f8f'); sofa.position.set(-XW + 0.55, 0, 1.25); sofa.rotation.y = Math.PI / 2; LG.add(sofa);
  const rug = makeRug(1.5, 1.0, '#ffd23f', '#e0785e'); rug.position.set(-1.45, 0.003, 0.35); rug.receiveShadow = true; LG.add(rug);
  { mesh(LG, new THREE.PlaneGeometry(40, 20).rotateX(-Math.PI / 2), std(0xffffff, { map: lawnTex(), roughness: 0.95 }), [0, -0.05, ZB - 10.2], { cast: false });
    const q = mulberry(5); for (const [x, z, s] of [[5.2, -7.5, 1.0], [-1.5, -9, 1.1], [8, -11, 0.9]]) { const tr = makeLeafyTree(q, s); tr.position.set(x, 0, z); LG.add(tr); } }
  const moon = mesh(LG, new THREE.SphereGeometry(1.1, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff3d0', transparent: true, toneMapped: false, fog: false }), [14, 6.2, -30], { cast: false }); noOcclude(moon);

  // ================================================================ X: outside the house
  const XG = mk('X');
  const lawnX = mesh(XG, new THREE.PlaneGeometry(80, 60).rotateX(-Math.PI / 2), std(0xffffff, { map: lawnTex(), roughness: 0.95 }), [0, 0, 5], { cast: false }); lawnX.userData.ground = true; lawnX.name = 'lawn';
  mesh(XG, new THREE.PlaneGeometry(3.2, 16).rotateX(-Math.PI / 2), std(0xffffff, { map: concTex(), roughness: 0.85 }), [6.0, 0.004, 9.5], { cast: false });
  mesh(XG, new THREE.PlaneGeometry(80, 5).rotateX(-Math.PI / 2), std('#4a4a4e', { roughness: 0.9 }), [0, 0.006, 19.5], { cast: false });
  const HOUSE = new THREE.Group(); XG.add(HOUSE);
  const clapM = std(0xffffff, { map: clapTex('#8fd6c0', 77), roughness: 0.85 });
  mesh(HOUSE, new THREE.BoxGeometry(7.0, 3.0, 6.0), clapM, [0, 1.9, 0]).name = 'house';
  mesh(HOUSE, new THREE.BoxGeometry(7.1, 0.4, 6.1), std('#8a7a6a', { roughness: 0.95 }), [0, 0.2, 0]).name = 'foundation';
  for (const x of [-2.2, 2.2]) { mesh(HOUSE, new THREE.BoxGeometry(1.2, 1.1, 0.06), std('#dff2ff', { roughness: 0.1, metalness: 0.2 }), [x, 2.0, 3.0]); mesh(HOUSE, new THREE.BoxGeometry(1.32, 1.22, 0.04), frameM, [x, 2.0, 2.99]); }
  mesh(HOUSE, new THREE.BoxGeometry(1.0, 2.1, 0.06), std('#e0785e', { roughness: 0.6 }), [0.5, 1.45, 3.02]).name = 'front door';
  mesh(HOUSE, new THREE.BoxGeometry(1.6, 0.2, 0.7), std('#9a8a7a', { roughness: 0.95 }), [0.5, 0.1, 3.4]).name = 'step';
  { const sh = new THREE.Shape(); sh.moveTo(-3.5, 0); sh.lineTo(3.5, 0); sh.lineTo(0, 1.8); sh.closePath();
    const rg = new THREE.ExtrudeGeometry(sh, { depth: 7.6, bevelEnabled: false }); rg.translate(0, 0, -3.8); rg.rotateY(Math.PI / 2);
    mesh(HOUSE, rg, std(0xffffff, { map: shingleTex('#6a4e44', 9), roughness: 0.85 }), [0, 3.4, 0]).name = 'roof'; }
  mesh(HOUSE, new THREE.BoxGeometry(0.7, 3.0, 0.7), std(0xffffff, { map: brickTex(32), roughness: 0.95 }), [-1.1, 4.5, 1.0]).name = 'chimney';
  const colX = new THREE.Group(); colX.position.copy(XCOL).sub(O.X); XG.add(colX);
  const colXm = mesh(colX, colGeo, std(0xffffff, { map: stackX, roughness: 0.5 }), [0, 0, 0]); colXm.name = 'stack of floppies';
  const SHARDS = []; for (let i = 0; i < 10; i++) { const s = mesh(XG, new THREE.BoxGeometry(0.12, 0.02, 0.18), std('#6a4e44', { roughness: 0.85 }), [0, -50, 0]); SHARDS.push(s); }   // roof shingles knocked off
  { const q = mulberry(8); for (const [x, z, s] of [[-6.5, -4, 1.2], [8.5, -5, 1.1], [-9, 6, 1.0], [11, 2, 1.2], [-11, -10, 1.0]]) { const tr = makeLeafyTree(q, s); tr.position.set(x, 0, z); XG.add(tr); }
    for (const [x, z, c] of [[-13, -14, '#ffc98a'], [12, -15, '#c7b3f0'], [-2, -22, '#ffd6e0']]) { const b = makeBungalow(q, { color: c }); b.position.set(x, 0, z); XG.add(b); } }

  // ================================================================ R: a 1970s computer room (generic; no people, no weapons, no flags)
  const RG = mk('R');
  const RFL = mesh(RG, new THREE.PlaneGeometry(8, 7).rotateX(-Math.PI / 2), std(0xffffff, { map: tileTex(), roughness: 0.6 }), [0, 0, 0.8], { cast: false }); RFL.userData.ground = true; RFL.name = 'computer-room floor';
  const rWallM = std(0xffffff, { map: panelTex(), roughness: 0.85 });
  mesh(RG, new THREE.BoxGeometry(8, 3.0, 0.2), rWallM, [0, 1.5, RZB - 0.1]);
  for (const s of [-1, 1]) mesh(RG, new THREE.BoxGeometry(0.2, 3.0, 7), rWallM, [s * 4.0, 1.5, 0.8]);
  mesh(RG, new THREE.BoxGeometry(8, 0.1, 7), std('#efe8d8', { roughness: 0.9 }), [0, 3.05, 0.8], { cast: false });
  const tubeM = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6e0', emissiveIntensity: 1.6 });
  for (const x of [-2, 0, 2]) for (const z of [-1.2, 0.8]) mesh(RG, new THREE.BoxGeometry(1.2, 0.03, 0.22), tubeM, [x, 2.98, z], { cast: false });
  const LIGHTMATS = [];
  const CAB = []; for (let i = 0; i < 7; i++) { const x = -3.0 + i * 1.0, c = new THREE.Group(); c.position.set(x, 0, -2.05); RG.add(c); CAB.push(c);
    mesh(c, new THREE.BoxGeometry(0.8, 1.95, 0.6), std('#c8bea8', { roughness: 0.6 }), [0, 0.975, 0]).name = 'computer cabinet';
    const lt = lightsTex.clone(); lt.needsUpdate = true; lt.wrapS = lt.wrapT = THREE.RepeatWrapping; lt.repeat.set(0.5, 0.5); lt.offset.set((i * 0.37) % 1, (i * 0.21) % 1);
    const lm = new THREE.MeshStandardMaterial({ map: lt, emissive: '#ffffff', emissiveMap: lt, emissiveIntensity: 0.9, roughness: 0.4 }); LIGHTMATS.push(lt);
    mesh(c, new THREE.PlaneGeometry(0.6, 0.5), lm, [0, 1.35, 0.301], { cast: false });
    if (i % 2 === 0) for (const s of [-1, 1]) { const reel = new THREE.Group(); reel.position.set(s * 0.17, 0.72, 0.305); c.add(reel); mesh(reel, new THREE.CylinderGeometry(0.13, 0.13, 0.01, 28).rotateX(Math.PI / 2), std('#3a3a40', { roughness: 0.5 }), [0, 0, 0]); mesh(reel, new THREE.CylinderGeometry(0.06, 0.06, 0.012, 20).rotateX(Math.PI / 2), std('#8a6a4a', { roughness: 0.6 }), [0, 0, 0.002]); for (let k = 0; k < 3; k++) mesh(reel, new THREE.BoxGeometry(0.02, 0.1, 0.014), std('#c8c8c8', { metalness: 0.7 }), [0, 0, 0.004]).rotation.z = k * 1.05; c.userData.reels = (c.userData.reels || []).concat(reel); }
    else mesh(c, new THREE.BoxGeometry(0.6, 0.3, 0.02), std('#8a8070', { roughness: 0.6 }), [0, 0.6, 0.305]); }
  const desk = new THREE.Group(); desk.position.copy(DESK).sub(O.R); RG.add(desk);
  { const dm = std('#7a6a52', { roughness: 0.6 }); mesh(desk, new THREE.BoxGeometry(1.6, 0.05, 0.8), dm, [0, DTOP - 0.025, 0]).name = 'console desk'; for (const s of [-1, 1]) mesh(desk, new THREE.BoxGeometry(0.05, DTOP - 0.05, 0.75), std('#5a4c3a', { roughness: 0.6 }), [s * 0.77, (DTOP - 0.05) / 2, 0]); }
  const big = new THREE.Group(); big.position.copy(BIGD).sub(O.R); RG.add(big);
  { mesh(big, new RoundedBoxGeometry(0.5, 0.22, 0.45, 2, 0.02), std('#e6dcc4', { roughness: 0.55 }), [0, 0.11, 0]).name = '8-inch drive';
    mesh(big, new THREE.BoxGeometry(0.24, 0.012, 0.006), std('#0a0a0c'), [0, BIGSY - DTOP, 0.225], { cast: false });
    mesh(big, new THREE.BoxGeometry(0.06, 0.03, 0.006), std('#8a3a2a'), [0.17, 0.06, 0.226], { cast: false }); }
  const bigLed = new THREE.MeshStandardMaterial({ color: '#3a1a1a', emissive: '#ff4a2a', emissiveIntensity: 0 }); mesh(big, new THREE.BoxGeometry(0.012, 0.012, 0.004), bigLed, [-0.18, 0.06, 0.227], { cast: false });
  // the 8-inch floppy (a black jacket, a white label, the centre hole)
  const F8 = new THREE.Group(); RG.add(F8);
  { mesh(F8, new THREE.BoxGeometry(0.2, 0.002, 0.2), std('#141416', { roughness: 0.6 }), [0, 0.001, 0]).name = '8-inch floppy';
    mesh(F8, new THREE.PlaneGeometry(0.11, 0.05).rotateX(-Math.PI / 2), std(0xffffff, { map: canvasTex(220, 100, (g, w, h) => { g.fillStyle = '#f6f0dc'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3a3a'; g.font = '700 22px Inter'; g.fillText('SYSTEM DISK', 12, 38); g.fillRect(12, 60, 160, 3); g.fillRect(12, 76, 120, 3); }) }), [0, 0.0021, 0.06], { cast: false });
    mesh(F8, new THREE.RingGeometry(0.018, 0.03, 24).rotateX(-Math.PI / 2), std('#6a5a4a', { roughness: 0.4 }), [0, 0.0022, -0.01], { cast: false }); }
  const F35 = makeFloppy('#2a7de1', 'PHOTOS 1'); F35.g.position.copy(Rp(-0.32, DTOP, -0.25)).sub(O.R); F35.g.rotation.y = 0.2; RG.add(F35.g);
  const chair = makeChair('#6a5a4a'); chair.position.set(0.1, 0, 0.35); chair.rotation.y = Math.PI; RG.add(chair);
  const plaque = mesh(RG, new THREE.PlaneGeometry(0.56, 0.28), std(0xffffff, { map: signTex2(['IT STILL WORKS'], '#5a4030', '#f6e6c8', 768, 384, '#e0c890'), roughness: 0.5 }), [PLQ.x - O.R.x, PLQ.y, PLQ.z], { cast: false }); plaque.name = 'plaque';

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
  // expressions: one readable face per line, the one big reaction on "six-storey building"
  const EXL = [[0, 'smug'], [1.2, 'proud'], [2.5, 'smug'], [4.2, 'proudChin'], [4.71, 'proud'], [7.0, 'smug'], [7.74, 'proud'], [11.27, 'deadpan'],
    [16.45, 'proud'], [18.9, 'nervous'], [20.99, 'worried'], [23.55, 'ohno'], [24.45, 'deadpan'], [27.78, 'worried'], [30.39, 'deadpan'],
    [32.27, 'shock'], [32.6, 'excited'], [33.2, 'sly'], [42.18, 'proudChin'], [43.41, 'sly']];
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
    if (set !== 'L') return null;
    const talk = talkAt(t), pos = HA.clone().add(v3(0, SOLE, 0)), yaw = 0;
    const DRVL = DRV.clone().add(v3(0, 0.02, 0.05));
    if (ht < J.IN || t >= J.L2) {   // ---- frame 1 / the loop / "Still genius."
      const end = t >= J.L2 && ht >= 0;
      let arms = fkAt([[0, 'hips'], [2.2, 'present'], [3.7, 'hips']], ht), look = cam.position.clone(), turn = 0, nod = 0.02;
      if (ht >= 2.3 && ht < 3.5) { look = DRVL; turn = 0.3 * smooth(ramp(ht, 2.3, 2.55)); }
      if (end) { arms = fkAt([[0, 'hips']], t); if (t >= 43.41) { look = DRVL; turn = 0.4 * smooth(ramp(t, 43.41, 43.65)); } nod = t >= 42.4 && t < 43.0 ? -0.16 : 0.02; }
      pose(t, { pos, yaw, expr: exprAt(ht < 0 ? LOOPEX : EXL, ht), look, talk, nod, turn, arms });
      return { pos, yaw };
    }
    let arms = fkAt([[0, 'hips'], [J.GA, 'rest'], [17.2, 'spread'], [18.9, 'rest']], t), look = DRVL, nod = 0.1, turn = 0.3, lean = 0, talk2 = 0;
    if (t >= J.GA && t < J.CR) { look = v3(0.05, 1.6, -0.0); turn = 0.15; }
    if (t >= J.CR && t < J.P2) { look = v3(COL.x, 2.6, COL.z); turn = 0.4; arms = fkAt([[0, 'rest']], t); }
    if (t >= J.RX && t < J.P2) { const up = smooth(ramp(t, J.RX, J.RX + 0.18)); arms = cheeks(pos, yaw, up); look = cam.position.clone(); turn = 0; lean = -0.06 * up; talk2 = talk; }
    if (t >= J.TL && t < J.SL) { const ph = Math.floor((t - J.TL) / 0.26) % 2; arms = FKP[ph ? 'present' : 'rest']; look = DRVL; nod = 0.25; turn = 0.3; }
    if (t >= J.SL && t < J.WT) { look = PSC.clone(); turn = 0.25; }
    if (t >= J.WT) { arms = fkAt([[0, 'rest'], [32.6, 'pointUp'], [33.3, 'rest']], t); look = t < 33.15 ? cam.position.clone() : PSC.clone(); turn = t < 33.15 ? 0 : 0.3 * smooth(ramp(t, 33.15, 33.4)); nod = t < 33.15 ? 0.05 : 0.3; talk2 = talk; }
    pose(t, { pos, yaw, expr: exprAt(EXL, t), look, talk: talk2, nod, turn, lean, arms });
    return { pos, yaw };
  }

  // ================================================================ camera keys [t, pos, look, fov, roll(deg)]
  const s3 = (x, y, z) => v3(x, y, z);
  const K0 = [0.0, s3(0.0, 1.22, 1.6), s3(0.12, 1.3, -0.6), 50, 0];
  const K1 = [1.9, s3(-0.02, 1.23, 1.42), s3(0.1, 1.31, -0.6), 49, 0];
  const faceL = (d, yaw = 0, dy = 0) => HEADA.clone().addScaledVector(feetDir(yaw), d).add(v3(0, dy, 0));
  const DRVF = DRV.clone().add(v3(0, 0.015, 0.02));
  const KEYS = [
    // ---- frame 1: the floppy goes in; "Genius."
    K0, K1,
    [2.55, s3(-0.1, 1.24, 0.78), DRVF, 40, 0],
    [3.5, s3(-0.09, 1.23, 0.66), DRVF, 38, 0],
    [4.2, faceL(1.45, 0, -0.03), HEADA, 34, 0],
    [4.69, faceL(1.38, 0, -0.03), HEADA, 33, 1],
    // ---- no cloud, no fee, nobody can hack it
    [4.73, s3(0.05, 1.5, 1.2), CLD, 44, 0],
    [5.45, s3(0.1, 1.42, 0.98), BILL.clone().add(v3(0, 0.06, 0)), 42, 0],
    [6.35, s3(0.12, 1.3, 0.74), BILL.clone().add(v3(0, 0.02, 0)), 38, 0],
    [6.75, s3(-0.25, 1.32, 0.58), BOXP.clone().add(v3(0, 0.06, 0.05)), 38, 0],
    [7.72, s3(-0.28, 1.3, 0.5), BOXP.clone().add(v3(0, 0.06, 0.05)), 36, 0],
    // ---- x-ray of the drive
    [7.76, DRV.clone().add(v3(0.08, 0.28, 0.42)), DRV.clone().add(v3(0, 0.012, -0.005)), 36, 0],
    [9.2, DRV.clone().add(v3(0.04, 0.25, 0.38)), DRV.clone().add(v3(0, 0.01, -0.01)), 35, 0],
    [11.25, DRV.clone().add(v3(-0.03, 0.23, 0.34)), DRV.clone().add(v3(0, 0.01, -0.01)), 34, 0],
    // ---- the photo: out of the phone, far too big, SQUASH
    [11.29, s3(0.3, 1.2, 0.52), PSC, 40, 0],
    [12.3, s3(0.18, 1.24, 0.78), s3(0.16, 1.13, 0.14), 44, 0],
    [12.75, s3(0.08, 1.25, 0.78), s3(0.02, 1.12, 0.14), 46, 0],
    [13.0, s3(-0.04, 1.24, 0.74), s3(-0.1, 1.1, 0.12), 44, 0],
    [13.64, s3(-0.06, 1.23, 0.7), s3(-0.1, 1.08, 0.1), 42, 0],
    // ---- cut in half: two floppies; the drive sweats
    [13.68, s3(DRV.x + 0.03, 1.13, 0.5), s3(DRV.x, 1.04, 0.14), 40, 0],
    [15.0, s3(DRV.x + 0.0, 1.12, 0.46), s3(DRV.x, 1.035, 0.16), 38, 0],
    [16.43, s3(DRV.x - 0.02, 1.11, 0.43), s3(DRV.x, 1.035, 0.15), 36, 0],
    // ---- the gallery streams out; ~6,000 floppies rain down
    [16.47, s3(0.32, 1.3, 0.75), PSC, 40, 0],
    [17.3, s3(0.36, 1.42, 1.25), s3(0.1, 1.35, 0.0), 46, 0],
    [18.4, s3(0.4, 1.6, 1.9), s3(0.0, 1.5, -0.2), 52, 0],
    [19.4, s3(0.5, 1.9, 2.4), s3(0.0, 1.0, -0.2), 54, 0],
    [20.97, s3(0.7, 2.3, 2.8), s3(0.1, 0.7, -0.3), 58, 0],
    // ---- the column: low, looking up; it hits the ceiling
    [21.01, s3(0.35, 0.55, 1.95), s3(0.9, 0.22, 0.45), 56, 0],
    [21.3, s3(0.38, 0.62, 1.86), s3(0.92, 0.55, 0.45), 57, 0],
    [21.7, s3(0.42, 0.75, 1.75), s3(0.95, 1.9, 0.45), 60, 0],
    [22.18, s3(0.48, 0.9, 1.6), s3(0.95, 2.6, 0.45), 62, 0],
    // ---- outside: the stack out of the roof, up to ~19 m
    [22.22, Xp(4.8, 1.6, 17.5), Xp(1.2, 6.0, 0.6), 50, 0],
    [22.8, Xp(2.6, 6.2, 3.8), Xp(1.2, 9.5, 0.6), 56, 0],
    [23.15, Xp(2.2, 13.5, 3.0), Xp(1.2, 17.6, 0.6), 54, 0],
    [23.53, Xp(1.9, 18.0, 2.4), Xp(1.2, 18.9, 0.6), 50, 0],
    // ---- your one big reaction
    [23.57, HEADA.clone().add(v3(0.0, -0.22, 0.95)), HEADA.clone().add(v3(0, 0.02, 0)), 34, 0],
    [24.43, HEADA.clone().add(v3(0.02, -0.2, 1.05)), HEADA.clone().add(v3(0, 0.02, 0)), 35, 0],
    // ---- problem two: the drive grinds, the progress bar crawls
    [24.47, DRV.clone().add(v3(0.03, 0.2, 0.38)), DRV.clone().add(v3(0, 0.012, 0)), 38, 0],
    [25.0, DRV.clone().add(v3(0.06, 0.19, 0.36)), DRV.clone().add(v3(0.02, 0.012, 0)), 37, 0],
    [25.6, s3(0.21, 1.2, 0.44), PSC, 38, 0],
    [27.76, s3(0.22, 1.17, 0.34), PSC, 33, 0],
    // ---- time-lapse: you swapping disks, the window day / night
    [27.8, s3(-0.95, 1.45, 1.65), s3(0.6, 1.35, -1.3), 46, 0],
    [30.37, s3(-0.85, 1.45, 1.45), s3(0.6, 1.35, -1.3), 44, 0],
    // ---- the phone: no floppy slot
    [30.41, s3(0.36, 1.17, 0.42), PSC.clone().add(v3(0.02, -0.01, 0)), 36, 0],
    [32.25, s3(0.34, 1.16, 0.38), PSC.clone().add(v3(0.02, -0.01, 0)), 34, 0],
    // ---- "Wait." your face; the save icon; into it
    [32.29, faceL(1.0, 0, 0.02), HEADA, 36, 0],
    [33.15, faceL(1.08, 0, 0.02), HEADA, 36, 0],
    [33.55, PSC.clone().addScaledVector(PNRM, 0.3).add(v3(0.03, 0.02, 0)), PSC, 34, 0],
    [34.46, PSC.clone().addScaledVector(PNRM, 0.17).add(v3(0, 0.012, 0)), PSC.clone().add(v3(0, 0.012, 0)), 16, 0],
    // ---- the 1970s room
    [34.5, Rp(0, 1.6, 2.6), Rp(0, 1.2, -1.8), 54, 0],
    [35.6, Rp(-0.6, 1.5, 1.9), Rp(-0.2, 1.15, -1.8), 50, 0],
    [36.9, Rp(0.8, 1.42, 1.5), Rp(0.2, 1.0, -1.7), 48, 0],
    [37.9, Rp(0.45, 1.25, 0.55), BIGD.clone().add(v3(0, 0.1, 0.1)), 44, 0],
    [38.9, Rp(0.22, 1.18, 0.35), Rp(0.04, 0.84, -0.4), 42, 0],
    [39.5, Rp(0.17, 1.17, 0.32), Rp(-0.08, 0.8, -0.35), 42, 0],
    [40.0, Rp(0.1, 1.15, 0.28), Rp(-0.14, 0.78, -0.3), 42, 0],
    [40.62, Rp(-0.3, 1.45, 0.7), PLQ.clone().add(v3(0, -0.05, 0)), 46, 0],
    [41.5, Rp(-0.6, 1.5, 0.5), PLQ, 44, 0],
    [42.16, Rp(-0.7, 1.5, 0.3), PLQ, 42, 0],
    // ---- the living room: "Still genius. So tomorrow..."
    [42.2, s3(0.35, 1.45, 1.6), s3(0.15, 1.38, -0.5), 40, 0],
    [43.4, s3(0.3, 1.42, 1.45), s3(0.12, 1.36, -0.5), 39, 0],
    [44.15, s3(0.25, 1.4, 1.35), s3(0.18, 1.32, -0.5), 41, 0],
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
  const HITS = [4.2, 4.97, 6.04, 7.09, 9.03, 11.42, 13.0, 13.24, 15.41, 17.26, 19.46, 21.7, 22.78, 23.62, 24.51, 26.37, 29.47, 31.86, 32.34, 34.67, 35.97, 38.13, 39.68, 41.57, 42.47];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const SHAKE = [[13.0, 0.2, 0.004], [21.7, 0.3, 0.015], [22.5, 0.4, 0.05], [23.6, 0.3, 0.008], [25.3, 2.0, 0.0012], [31.86, 0.2, 0.004]];
  const shake = (t) => { const v = v3(); for (const [a, d, amp] of SHAKE) { const k = t > a && t < a + d * 4 ? Math.exp(-(t - a) / d) * amp : 0; v.add(v3(Math.sin(t * 91) * k, Math.sin(t * 77 + 1) * k * 0.8, Math.sin(t * 63 + 2) * k * 0.5)); } return v; };
  function camRaw(t) {
    if (t < J.LP) { const c = camKeys(segKeys(t), t); c.fov *= 1 - 0.07 * punch(t, HITS); c.pos.add(shake(t)); return c; }
    return camKeys(LK, t - DUR);
  }

  // ================================================================ per-frame updates
  let HUD = { cam: null, t: 0 };
  const dayAt = (t) => (t >= J.TL + 0.15 && t < J.SL - 0.05 ? 0.5 + 0.5 * Math.cos(2 * Math.PI * (t - J.TL - 0.15) / 0.8 + Math.PI) * -1 : 1);
  const im4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler();
  function lightsL(t, cam, day) {
    sky.visible = true; scene.background = null; sky.position.copy(cam.position); setSky(day);
    scene.fog.density = 0; scene.environmentIntensity = lerp(0.18, 0.7, day);
    hemi.color.set(day > 0.5 ? '#e8f2ff' : '#8a9ad8'); hemi.groundColor.set('#a08a70'); hemi.intensity = lerp(0.34, 0.75, day);
    placeDir(key, v3(WINX, 1.4, ZB).add(v3(SUN.x, lerp(0.35, SUN.y, day), SUN.z).normalize().multiplyScalar(30)), v3(0.2, 0.6, -0.4));
    key.intensity = lerp(0.12, 2.8, day); key.color.set(day > 0.5 ? '#fff0d8' : '#a8c0ff');
    Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 60 }); key.shadow.camera.updateProjectionMatrix();
    placeDir(fill, v3(2, 3, 4), v3(0, 0.8, -1)); fill.intensity = lerp(0.35, 0.5, day); fill.color.set(day > 0.5 ? '#cfe0ff' : '#ffd8b0');
    ceil.position.set(1.1, HT - 0.6, 0.7); ceil.intensity = 0.8 + 1.6 * (1 - day); pendB.material.emissiveIntensity = 3 * (1 - day);
    fireL.position.set(FX, 0.55, FZ + 0.25); fireL.intensity = (1.6 + 0.3 * Math.sin(t * 11)) * lerp(1.4, 0.6, day);
    lampL.position.set(-XW + 0.35, 1.45, -1.55); lampL.intensity = 1.2 * (1 - day); for (const m of lampShade) m.emissiveIntensity = 1.4 * (1 - day) + 0.05;
    deskL.position.copy(DRV).add(v3(0.1, 0.35, 0.35)); deskL.intensity = 0.25;
  }
  const flopAt = (g, x, y, z, ry = 0) => { g.position.set(x, y, z); g.rotation.set(0, ry, 0); g.visible = true; };
  function updL(t, cam) {
    const loop = t >= J.LP, ht = loop ? t - DUR : t, w = loop ? t - DUR : t, day = dayAt(t);
    const fresh = ht < J.IN || t >= J.L2;   // frame 1 and the end: the table as it starts
    lightsL(t, cam, day); moon.visible = day < 0.4; moon.material.opacity = 1 - smooth(ramp(day, 0, 0.4));
    ceilM.visible = cam.position.y < HT; pend.visible = cam.position.y < HT;
    SIDEW[0].visible = cam.position.x > -XW; SIDEW[1].visible = cam.position.x < XW; BACK.visible = cam.position.z > ZB;
    fireLR(w, cam);
    // the hero floppy: slides into the drive on "floppy disks" (frame 1); inside the drive after that; x-ray in n2
    const ins = ht < 0 ? 0 : t >= J.L2 ? 0 : smooth(ramp(ht, 2.45, 2.95));
    const zOut = DFZ + 0.05, zIn = DRV.z - 0.005;
    flopAt(F0.g, DRV.x, ins > 0.02 ? SLOTY - 0.0017 : TOP, lerp(zOut, zIn, ins)); if (ins > 0.02 && ins < 0.3) F0.g.position.y = lerp(TOP, SLOTY - 0.0017, ins / 0.3);
    const xr = t >= J.XR && t < J.PH ? smooth(ramp(t, 8.1, 8.5)) : 0;
    drive.caseM.opacity = 1 - 0.82 * xr; drive.caseM.depthWrite = xr < 0.5; F0.caseM.opacity = 1 - 0.75 * xr; F0.caseM.depthWrite = xr < 0.5; F0.labM.opacity = 1 - 0.85 * xr; F0.disk.visible = xr > 0.05; F0.disk.rotation.y = -t * 31;
    const spinning = (ht >= 2.9 && ht < J.IN) || (t >= J.XR && t < J.PH) || (t >= J.P2 && t < J.SL);
    drive.ledM.emissiveIntensity = spinning ? 2.2 : 0.2;
    // the drive's face
    let mood = { open: 1, worry: 0, look: 0 };
    if (t >= 12.6 && t < J.GA) mood = { open: lerp(1, 1.4, smooth(ramp(t, 12.6, 12.9))), worry: smooth(ramp(t, 13.0, 13.3)), look: t < 14.5 ? 0.6 : 0 };
    if (t >= J.P2 && t < J.SL) mood = { open: 0.55 + 0.1 * Math.sin(t * 20), worry: 1, look: 0 };
    if (t >= 43.6 && t < J.LP) mood = { open: 1.25, worry: 0.6, look: 0.8 };
    if (xr > 0.5) mood.hide = true;
    drive.face(mood);
    const grind = t >= 25.2 && t < J.SL ? 1 : 0; drive.g.position.set(DRV.x + Math.sin(t * 83) * 0.0006 * grind, DRV.y, DRV.z);
    const sweat = (t >= 15.4 && t < J.GA) || (t >= 25.6 && t < J.TL);
    DSWEAT.forEach((d, i) => { d.visible = sweat; if (!sweat) return; const f = ((t * (0.9 + i * 0.25)) + i * 0.33) % 1; d.position.set(DRV.x + (i - 1) * 0.035, TOP + DRH + 0.006 - f * 0.03, DFZ - 0.004 + f * 0.012); });
    // the phone's screen
    let ps = { mode: 'gallery', scroll: 0 };
    if (t >= 11.9 && t < 12.25) ps = { mode: 'photo' };
    if (t >= J.GA && t < J.CR) ps = { mode: 'gallery', scroll: Math.floor((t - J.GA) * 12) / 2 };
    if (t >= J.P2 && t < J.SL) { const n = t < J.TL ? 1 : Math.min(5800, 1 + Math.floor(5799 * smooth(ramp(t, J.TL, J.SL - 0.1)))); const k = t < J.TL ? Math.round(60 * clamp((t - 25.0) / 40, 0, 1)) / 100 : Math.round(((t * 7) % 1) * 20) / 20; ps = { mode: 'progress', n, k }; }
    if (t >= 32.9 && t < J.R) ps = { mode: 'save' };
    setPhone(ps);
    // n1: the cloud, the bill, the padlock
    cloud.visible = t >= J.IN && t < J.XR; if (cloud.visible) { cloud.scale.setScalar(Math.max(0.001, pop(t, 4.75, 0.3))); cloud.position.y = CLD.y + Math.sin(t * 2) * 0.01; cloud.children.forEach((c) => { if (c.userData.cross) c.scale.set(Math.max(0.001, pop(t, 4.97, 0.2)), 1, 1); }); }
    const tear = t >= 6.04 ? smooth(ramp(t, 6.04, 6.4)) : 0;
    BILLS.forEach((p, i) => { p.visible = t >= J.IN && t < J.XR; const s = i ? 1 : -1; p.position.set(BILL.x + s * 0.03 * tear, TOP + 0.0015 + 0.03 * Math.sin(tear * Math.PI), BILL.z); p.rotation.set(0, s * 0.35 * tear, s * 0.25 * Math.sin(tear * Math.PI)); });
    lock.visible = t >= 7.09 && t < J.R; lock.position.copy(BOXP).add(v3(0, 0.035, 0.074)); lock.scale.setScalar(Math.max(0.001, pop(t, 7.09, 0.2)));
    // n3-n4: the photo
    const showPh = t >= 11.98 && t < 15.3;
    PHOTO.forEach((p) => { p.visible = showPh; });
    if (showPh) {
      const grow = smooth(ramp(t, 11.98, 12.5)), fly = smooth(ramp(t, 12.55, 13.0));
      const a = PSC.clone().addScaledVector(PNRM, 0.006), b = PSC.clone().add(v3(-0.02, 0.06, 0.13)), c = v3(DRV.x, SLOTY + 0.09, DFZ + 0.012);
      const p = t < 12.55 ? a.clone().lerp(b, grow) : b.clone().lerp(c, fly);
      if (t >= 12.55 && t < 13.0) p.y += Math.sin(fly * Math.PI) * 0.04;
      const sc = lerp(1, 2.2, grow); const sq = t >= 13.0 ? Math.exp(-(t - 13.0) * 4) * Math.sin((t - 13.0) * 26) * 0.12 : 0;
      const split = smooth(ramp(t, 14.6, 14.95)), shrink = 1 - smooth(ramp(t, 15.0, 15.25));
      PHOTO.forEach((h, i) => { const s = i ? 1 : -1; h.position.copy(p).add(v3(s * 0.05 * split, -0.05 * split, 0.03 * split)); h.rotation.set(t < 12.55 ? -PTILT * (1 - grow) : -0.05 * fly, 0, s * 0.3 * split); h.scale.set(sc * (1 + 0.2 * (t >= 13.0 ? 1 : 0) * (1 - split) + sq), sc * (1 - 0.15 * (t >= 13.0 ? 1 : 0) * (1 - split) - sq), 1); h.scale.multiplyScalar(Math.max(0.001, shrink)); });
    }
    FB.forEach((f, i) => { const on = t >= 15.05 && t < J.GA; f.g.visible = on; if (on) { const s = i ? 1 : -1; flopAt(f.g, DRV.x + s * 0.05, TOP, DFZ + 0.062, s * 0.12); f.g.scale.setScalar(Math.max(0.001, pop(t, 15.05 + i * 0.1, 0.22))); } });
    // n5-n6: thumbnails stream out of the phone, then turn into floppies that rain down
    const thOn = t >= 16.9 && t < 19.6; thumbs.visible = thOn;
    if (thOn) { for (let i = 0; i < NTH; i++) { const [x, y, z, rz] = TH[i]; const t0 = 16.9 + i * 0.0065, u = smooth(ramp(t, t0, t0 + 0.5)); const tf = 18.95 + (2.3 - y) * 0.25, gone = smooth(ramp(t, tf, tf + 0.12));
      const p = PSC.clone().lerp(v3(x, y, z), u); p.y += Math.sin(u * Math.PI) * 0.15; const s = Math.max(0.0001, (u > 0 ? lerp(0.5, 1, u) : 0) * (1 - gone));
      im4.compose(p, q4.setFromEuler(e4.set(0, 0, rz * u)), v3(s, s, s)); thumbs.setMatrixAt(i, im4); } thumbs.instanceMatrix.needsUpdate = true; }
    const flOn = t >= 18.95 && t < 21.9; flops.visible = flOn; flabs.visible = flOn;
    if (flOn) { for (let i = 0; i < NF; i++) { const [x, y, z, ry, r, dx] = FP[i]; const src = i < NTH ? TH[i] : [x + dx * 0.5, 2.3 + r * 0.3, z]; const t0 = i < NTH ? 18.95 + (2.3 - src[1]) * 0.25 : 19.0 + r * 1.3;
      const u = clamp((t - t0) / 0.45, 0, 1), fall = u * u; let p = v3(lerp(src[0], x, u), lerp(src[1], y, fall), lerp(src[2], z, u)); let s = u > 0 ? 1 : 0.0001;
      // n7: everything flies into the column's base, in order
      const tg = 21.0 + (i / NF) * 0.75, g2 = smooth(ramp(t, tg, tg + 0.22)); if (g2 > 0) { p = p.lerp(v3(COL.x, 0.05, COL.z), g2); s = Math.max(0.0001, 1 - g2); }
      im4.compose(p, q4.setFromEuler(e4.set(u < 1 ? (1 - u) * 2 * r : 0, ry, u < 1 ? (1 - u) * 3 * dx : 0)), v3(s, s, s)); flops.setMatrixAt(i, im4); flabs.setMatrixAt(i, im4); }
      flops.instanceMatrix.needsUpdate = true; flabs.instanceMatrix.needsUpdate = true; }
    // n7: the column grows to the ceiling, and stays until the time-lapse ends
    const hL = t >= J.CR && t < J.WT ? 0.05 + (HT - 0.05) * smooth(ramp(t, 21.05, 21.75)) : 0; colL.visible = hL > 0.01; colL.scale.y = Math.max(0.001, hL); stackL.repeat.set(1, hL / (128 * 0.0033));
    // n9: the mugs pile up; n10: a floppy bonks off the phone
    MUGS.forEach((m, i) => { const t0 = 28.15 + i * 0.36; m.visible = t >= t0 && t < J.R && !fresh; m.scale.setScalar(Math.max(0.001, pop(t, t0, 0.2))); });
    const bonk = t >= 31.2 && t < J.WT + 0.5; F1.g.visible = bonk;
    if (bonk) { const a = v3(PHN.x + 0.42, TOP + 0.2, PHN.z + 0.05), b = v3(PHN.x + 0.045, TOP + 0.088, PHN.z + 0.01), c = v3(PHN.x + 0.11, TOP, PHN.z + 0.06);
      if (t < 31.86) { const u = ramp(t, 31.2, 31.86); const p = a.clone().lerp(b, u); p.y += Math.sin(u * Math.PI) * 0.05; F1.g.position.copy(p); F1.g.rotation.set(0, Math.PI / 2, Math.PI / 2 * u); }
      else { const u = smooth(ramp(t, 31.86, 32.1)); const p = b.clone().lerp(c, u); p.y += Math.sin(u * Math.PI) * 0.03; F1.g.position.copy(p); F1.g.rotation.set(0, Math.PI / 2 + 0.6 * u, Math.PI / 2 * (1 - u)); } }
    const wob = t >= 31.86 && t < 32.4 ? Math.sin((t - 31.86) * 40) * 0.05 * Math.exp(-(t - 31.86) * 8) : 0; PHG.rotation.z = wob;
    // you
    const st = hostState(t, ht, cam, 'L');
    // what the frame must hold
    const focus = []; let fd = 2.5;
    const hd = st ? headW() : null;
    if (st && ((ht >= 0 && ht < 2.2) || (ht >= 4.0 && ht < J.IN) || (t >= J.RX && t < J.P2) || (t >= J.TL + 0.1 && t < J.SL) || (t >= J.WT && t < 33.15) || (t >= J.L2 + 0.05 && t < J.LP - 0.1))) { focus.push(['you', hd, host.root]); fd = cam.position.distanceTo(hd); }
    else if ((ht >= 2.6 && ht < 3.6) || (t >= J.XR && t < J.PH) || (t >= J.HF && t < J.GA) || (t >= J.P2 && t < 25.05)) { const c = DRV.clone().add(v3(0, 0.015, 0)); focus.push(['floppy drive', c, drive.g]); fd = cam.position.distanceTo(c); }
    else if (t >= 4.8 && t < 5.2) { focus.push(['cloud', CLD.clone(), cloud]); fd = cam.position.distanceTo(CLD); }
    else if (t >= 5.6 && t < 6.4) { focus.push(['bill', BILL.clone(), LG]); fd = cam.position.distanceTo(BILL); }
    else if (t >= 6.9 && t < J.XR) { const c = BOXP.clone().add(v3(0, 0.04, 0)); focus.push(['disk box', c, BOX]); fd = cam.position.distanceTo(c); }
    else if ((t >= J.PH && t < 12.0) || (t >= J.GA && t < 16.9) || (t >= 25.55 && t < J.TL) || (t >= J.SL && t < J.WT) || (t >= 33.6 && t < 34.2)) { focus.push(['phone', PSC.clone(), PHG]); fd = cam.position.distanceTo(PSC); }
    else if (t >= 12.0 && t < J.HF) { const c = PHOTO[0].getWorldPosition(v3()); focus.push(['photo', c, PHOTO[0]]); fd = cam.position.distanceTo(c); }
    else if (t >= 17.4 && t < J.CR) { fd = cam.position.distanceTo(v3(0, 1.3, 0)); }
    else if (t >= J.CR && t < J.X) { const c = v3(COL.x, Math.max(0.25, hL - 0.3), COL.z); focus.push(['stack', c, colL]); fd = cam.position.distanceTo(c); }
    else if (st) fd = cam.position.distanceTo(hd);
    if (t >= 33.15 && t < J.R) fd = cam.position.distanceTo(PSC);
    return { focus, fd, st, actors: [] };
  }
  function updX(t, cam) {
    sky.visible = true; scene.background = null; sky.position.copy(cam.position); setSky(1);
    scene.fog.color.set('#cfe0ee'); scene.fog.density = 0.006; scene.environmentIntensity = 0.8;
    hemi.color.set('#e8f2ff'); hemi.groundColor.set('#7a8a5a'); hemi.intensity = 0.75;
    placeDir(key, O.X.clone().add(SUN.clone().multiplyScalar(40)), O.X.clone().add(v3(1, 0, 4))); key.intensity = 2.9; key.color.set('#fff0d8');
    Object.assign(key.shadow.camera, { left: -14, right: 14, top: 22, bottom: -6, near: 1, far: 90 }); key.shadow.camera.updateProjectionMatrix();
    placeDir(fill, O.X.clone().add(v3(-6, 4, 10)), O.X.clone().add(v3(0, 1, 3))); fill.intensity = 0.5; fill.color.set('#cfe0ff');
    ceil.intensity = 0; fireL.intensity = 0; deskL.intensity = 0; lampL.intensity = 0;
    const g = smooth(ramp(t, J.X, 23.3)), h = lerp(6.2, XTOP, g);
    const wob = Math.sin(t * 5.5) * 0.012 * g + Math.sin(t * 8.3) * 0.004;
    colX.rotation.set(0, 0, wob); colXm.scale.y = h; stackX.repeat.set(1, h / (128 * 0.0033));
    SHARDS.forEach((s, i) => { const u = t - 22.25; if (u < 0) { s.visible = false; return; } s.visible = true; const a = i * 0.63; s.position.set(XCOL.x - O.X.x + Math.cos(a) * u * 1.6, 5.0 + u * 3.5 - 4.9 * u * u, XCOL.z - O.X.z + Math.sin(a) * u * 1.6); s.rotation.set(u * 9 + i, u * 5, u * 7); });
    const focus = []; const top = XCOL.clone().add(v3(0, h - 0.4, 0));
    focus.push(['top of the stack', top, colX]);
    return { focus, fd: cam.position.distanceTo(top), st: null, actors: [] };
  }
  function updR(t, cam) {
    sky.visible = false; scene.background = new THREE.Color('#2a241c');
    scene.fog.color.set('#6a5a44'); scene.fog.density = 0.02; scene.environmentIntensity = 0.35;
    hemi.color.set('#fff0d8'); hemi.groundColor.set('#6a5a44'); hemi.intensity = 0.9;
    placeDir(key, Rp(-3, 6, 4), Rp(0, 0.8, -1.2)); key.intensity = 1.8; key.color.set('#fff0dc');
    Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 40 }); key.shadow.camera.updateProjectionMatrix();
    placeDir(fill, Rp(3, 3, 6), Rp(0, 1, -1)); fill.intensity = 0.4; fill.color.set('#ffe8c8');
    ceil.position.copy(Rp(0, 2.6, 0.3)); ceil.intensity = 3.0; fireL.intensity = 0; lampL.intensity = 0;
    deskL.position.copy(BIGD).add(v3(0, 0.6, 0.6)); deskL.intensity = 0.8;
    // the lights blink (the texture steps); faster and in step once the plaque is up ("proudly")
    const proud = t >= 41.5;
    LIGHTMATS.forEach((lt, i) => { const step = Math.floor(t * (proud ? 8 : 4)); lt.offset.set(((i * 0.37) + (proud ? (step % 2) * 0.5 : step * 0.0625)) % 1, (i * 0.21) % 1); });
    CAB.forEach((c, i) => { (c.userData.reels || []).forEach((r, k) => { r.rotation.z = t * (1.5 + 0.4 * k) * (i % 2 ? -1 : 1); }); });
    // the 8-inch floppy slides in on "eight-inch floppies"
    const lift = smooth(ramp(t, 37.95, 38.2)), slide = smooth(ramp(t, 38.2, 38.75));
    F8.position.set(BIGD.x - O.R.x, lerp(DTOP + 0.001, BIGSY - 0.001, lift), lerp(BIGFZ + 0.16, BIGD.z - O.R.z + 0.0, slide)); F8.visible = slide < 0.98 || t < 38.75;
    bigLed.emissiveIntensity = t >= 38.75 ? 2.5 * (0.6 + 0.4 * Math.sin(t * 20)) : 0.2;
    plaque.visible = t >= 41.45; plaque.scale.setScalar(Math.max(0.001, pop(t, 41.45, 0.25)));
    const focus = []; let fd = 3;
    if (t >= 34.6 && t < 37.7) { const c = Rp(0, 1.3, -1.75); focus.push(['cabinets', c, RG]); fd = cam.position.distanceTo(c); }
    else if (t >= 39.5 && t < 40.02) { const c = Rp(-0.12, 0.78, -0.32); focus.push(['two floppies', c, RG]); fd = cam.position.distanceTo(c); }
    else if (t >= 38.0 && t < 39.3) { const c = BIGD.clone().add(v3(0, 0.12, 0.2)); focus.push(['8-inch drive', c, big]); fd = cam.position.distanceTo(c); }
    else if (t >= 41.5) { focus.push(['plaque', PLQ.clone(), plaque]); fd = cam.position.distanceTo(PLQ); }
    return { focus, fd, st: null, actors: [] };
  }

  function update(t, camera) {
    const set = setOf(t);
    for (const k in SETS) SETS[k].visible = k === set;
    host.root.visible = false; SWEAT.forEach((d) => { d.visible = false; });
    camera.updateMatrixWorld(true);
    HUD.cam = camera; HUD.t = t;
    const r = set === 'L' ? updL(t, camera) : set === 'X' ? updX(t, camera) : updR(t, camera);
    // your sweat (the one big reaction)
    const sw = t >= J.RX && t < J.P2 ? smooth(ramp(t, J.RX, J.RX + 0.12)) : 0;
    SWEAT.forEach((d, i) => { if (sw < 0.01 || !r.st) { d.visible = false; return; } d.visible = true; const hp = headW(); const f = feetDir(0), sd = v3(1, 0, 0); const fall = ((t - J.RX) * (0.35 + i * 0.1)) % 0.25; d.position.copy(hp).addScaledVector(f, 0.105 - fall * 0.05).add(v3(0, 0.085 - fall, 0)).addScaledVector(sd, (i - 1.5) * 0.045); });
    const actors = [...r.actors];
    if (host.root.visible) actors.push(['you', host.root, {}]);
    return { subjects: [], focus: r.focus, focusDist: r.fd, actors };
  }

  // ================================================================ the 2D overlay (tags)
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
  }  const TAGS = [
    [7.2, 7.72, 'HALF RIGHT', 'ok', { check: true, sub: 'OFFLINE = NO ONLINE HACKING' }],
    [9.0, 11.15, '1 FLOPPY = 1.44 MB', 'fact', { sub: 'A HIGH-DENSITY 3.5-INCH DISK' }],
    [11.42, 12.2, 'PROBLEM 1', 'bad', { px: 72 }],
    [13.04, 13.62, '1 PHONE PHOTO ≈ 2–5 MB', 'fact', { sub: 'WE USE ~3 MB' }],
    [15.9, 16.4, '1 PHOTO > 1 FLOPPY', 'bad'],
    [17.3, 18.85, '≈ 2,800 PHOTOS', 'fact', { sub: 'AVERAGE US CAMERA ROLL (2023 SURVEY)' }],
    [19.6, 20.9, '≈ 6,000 FLOPPIES', 'bad', { sub: '2,800 × ~3 MB ÷ 1.44 MB (ESTIMATE)' }],
    [22.7, 23.5, '≈ 19 m TALL', 'bad', { sub: '5,800 × 3.3 mm · ABOUT A 6-STOREY BUILDING' }],
    [24.51, 25.4, 'PROBLEM 2', 'bad', { px: 72 }],
    [26.37, 27.7, '≈ 40 s PER DISK', 'fact', { sub: 'A FULL DISK READS IN ~30–50 s' }],
    [29.3, 30.35, '6,000 × 40 s ≈ 3 DAYS', 'night', { sub: 'WORST CASE: SEARCHING EVERY DISK' }],
    [34.67, 35.5, 'PLOT TWIST', 'old', { px: 72 }],
    [35.97, 37.75, 'TRUE: US NUCLEAR COMMAND SYSTEM', 'old', { sub: 'SACCS · SENDS EMERGENCY MESSAGES TO US NUCLEAR FORCES' }],
    [39.25, 40.55, '8-INCH FLOPPIES UNTIL 2019', 'old', { sub: 'THEN SOLID-STATE STORAGE (JUNE 2019)' }],
    [41.6, 42.1, '"IT STILL WORKS."', 'old', { sub: 'A PENTAGON SPOKESPERSON, 2016' }],
  ];
  function overlay(g, t, W, H) {
    const Y = H * 0.265;
    if (t < 3.0) {   // the cartoon label
      const a = 1 - smooth(ramp(t, 2.7, 3.0)); g.save(); g.globalAlpha = a; g.font = FONT(30); const s = 'CARTOON HOUSE. REAL STORAGE MATH.'; const tw = g.measureText(s).width;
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
    exposure: (t) => { const s = setOf(t); if (s === 'R') return 1.15; if (s === 'X') return 1.0; return lerp(1.1, 1.0, dayAt(t)); },
    bloom: (t) => { const s = setOf(t); return s === 'R' ? [1.0, 0.45, 0.6] : s === 'X' ? [1.5, 0.3, 0.5] : [lerp(0.85, 1.4, dayAt(t)), 0.45, 0.55]; },
    post: (t) => {
      const s = setOf(t), old = s === 'R';
      const xr = t >= J.XR && t < J.PH ? smooth(ramp(t, 8.1, 8.5)) : 0;
      const close = (t > J.XR && t < J.GA) || (t > J.P2 && t < J.TL) || (t > J.SL && t < J.WT) || (t > 33.5 && t < J.R);
      const ap = old ? 0.0012 : close ? 0.0024 : 0.0012;
      return { thermal: 0, warp: 0, glare: 0, sat: old ? 0.55 : 1.0, aperture: ap, tint: old ? [1.08, 1.0, 0.84] : xr > 0.01 ? [lerp(1, 0.85, xr), lerp(1, 0.95, xr), lerp(1, 1.18, xr)] : null };
    },
    vignette: 0.22,
    title: { lines: ['WHAT IF YOU SAVED', 'ALL YOUR PHOTOS ON', 'FLOPPY DISKS?'], hi: ['SAVED', 'PHOTOS', 'FLOPPY', 'DISKS?'], hold: 2.2, out: 0.4 },
    cta: { lines: ['WHAT SHOULD I', 'TRY NEXT? 👇'], t0: 42.75, t1: DUR - 0.3 },
    hilite: new Set(['FLOPPY', 'FLOPPIES', 'DISKS', 'DISK', 'GENIUS', 'PHOTOS', 'PHOTO', 'HACK', 'PROBLEM', 'MEGABYTES', 'THREE', 'THOUSAND', 'SIX', 'SIX-STOREY', 'BUILDING', 'FORTY', 'SECONDS', 'DAYS', 'SLOT', 'WAIT', 'PLOT', 'TWIST', 'NUCLEAR', 'EIGHT-INCH', '2019', 'WORKS', 'STILL']),
  };
}
