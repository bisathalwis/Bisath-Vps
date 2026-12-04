// Flat 2D puppets that live in the 3D world.
// Each character is redrawn every frame on its own canvas (thick black outlines, flat fills),
// mapped onto a plane that turns about its vertical axis to face the camera (feet stay on the ground, real shadow).
// They always breathe, blink on a seeded schedule, ease between expressions and flap their mouths from the voice envelope.
import * as THREE from 'three';
import { lerp, clamp01, smooth, mulberry } from './core.js';

export const PX = 400;            // canvas pixels per metre
const CW = 640, CH = 820, GY = CH - 22;   // canvas size; ground line
const INK = '#111';

// ---------------------------------------------------------------- expressions (numeric, blendable)
const BASE = { brow: 0, browY: 0, open: 1, pupil: 1, mw: 0.5, mo: 0, mc: 0.15, teeth: 0, red: 0, steam: 0, sweat: 0, shake: 0, skew: 0, soot: 0, lookX: 0.35, lookY: 0 };
export const EXPR = {
  neutral: {},
  smug: { brow: -0.3, open: 0.55, mc: 0.55, skew: 0.7, lookX: 0.5 },
  deadpan: { open: 0.5, pupil: 0.8, mw: 0.45, mc: 0 },
  rage: { brow: -1, open: 1.05, pupil: 0.5, mw: 0.95, mo: 0.85, mc: -0.7, teeth: 1, red: 1, steam: 1, shake: 1 },
  shock: { brow: 0.9, browY: 0.6, open: 1.45, pupil: 0.33, mw: 0.45, mo: 1, mc: 0, sweat: 1, shake: 0.5 },
  fear: { brow: 1, browY: 0.3, open: 1.35, pupil: 0.38, mw: 0.85, mo: 0.45, mc: -0.6, teeth: 1, sweat: 1, shake: 1 },
  laugh: { brow: 0.35, open: 0.12, mw: 0.9, mo: 0.85, mc: 1, teeth: 1 },
  happy: { brow: 0.3, mw: 0.6, mo: 0.15, mc: 0.85 },
  proud: { brow: 0.15, open: 0.55, mw: 0.6, mc: 0.75, lookX: 0.6 },
  camera: { brow: 0.2, browY: 0.1, open: 0.8, mw: 0.62, mc: 0.8, lookX: 0, lookY: 0 },   // proud, eyes straight into the lens
  sly: { brow: -0.45, open: 0.6, mw: 0.6, mc: 0.6, skew: 1, lookX: 0.7 },
  doubt: { brow: -0.5, browY: -0.1, open: 0.7, mw: 0.4, mc: -0.3, skew: -0.6 },
  scorched: { open: 0.45, pupil: 0.75, mw: 0.4, mc: -0.1, soot: 1 },
};
const ex = (n) => ({ ...BASE, ...EXPR[n] });

// timeline [[t, name], ...] -> blended params (0.14 s ease between expressions)
export function exprAt(list, t) {
  let i = 0;
  while (i + 1 < list.length && list[i + 1][0] <= t) i++;
  const cur = ex(list[i][1]);
  if (i === 0 || t - list[i][0] > 0.14) return cur;
  const prev = ex(list[i - 1][1]), k = smooth((t - list[i][0]) / 0.14);
  const o = {};
  for (const key in cur) o[key] = lerp(prev[key], cur[key], k);
  return o;
}
// seeded blinks every 2-5 s (0.13 s long)
export function blinkAt(seed, t) {
  const r = mulberry(seed);
  let s = r() * 2;
  while (s < t + 1) {
    const d = t - s;
    if (d >= 0 && d < 0.13) return Math.sin((d / 0.13) * Math.PI);
    s += 2 + r() * 3;
  }
  return 0;
}

// ---------------------------------------------------------------- poses (2D, facing right; angles in degrees)
// arms: [shoulder angle (0 = hanging, 90 = forward, 180 = up), elbow bend (+ = forearm swings forward/up)]
export const POSE = {
  stand: { f: [12, 18], b: [-10, 14], lean: 0 },
  point: { f: [92, 4], b: [-8, 16], lean: 4 },
  fists: { f: [100, 70], b: [88, 78], lean: -4 },
  hips: { f: [-28, 95], b: [-30, 95], lean: -3 },
  fold: { f: [28, 118], b: [24, 122], lean: -4 },
  hold: { f: [38, 92], b: [30, 98], lean: 2 },
  tray: { f: [62, 28], b: [58, 30], lean: -3 },
  shrug: { f: [35, 120], b: [-30, 120], lean: 0 },
  belly: { f: [22, 100], b: [18, 105], lean: -8 },
  panic: { f: [118, 40], b: [104, 48], lean: 6 },
  present: { f: [60, 20], b: [-12, 15], lean: 3 },
  shovel: { f: [70, 10], b: [55, 40], lean: 10 },
  toss: { f: [150, 10], b: [120, 30], lean: -6 },
  sew: { f: [70, 70], b: [50, 60], lean: 12 },
  torch: { f: [80, -10], b: [-10, 20], lean: 6 },
  lift: { f: [150, 0], b: [-20, 18], lean: -4 },
  salute: { f: [122, 88], b: [-6, 10], lean: -2 },
  bsalute: { f: [150, 40], b: [-6, 10], lean: -2 },
  bdrink: { f: [80, 112], b: [-6, 14], lean: -8 },
  carry: { f: [100, 50], b: [92, 58], lean: -6 },
  drink: { f: [125, 115], b: [-6, 14], lean: -8 },
  wrestle: { f: [105, 20], b: [98, 26], lean: 12 },
  paws: { f: [40, 95], b: [30, 100], lean: 0 },
  feed: { f: [58, 8], b: [-8, 14], lean: 8 },
  stampUp: { f: [118, 40], b: [-8, 14], lean: -4 },
  stampDown: { f: [62, 44], b: [-8, 14], lean: 10 },
  wave: { f: [118, 45], b: [-8, 14], lean: 0 },
  give: { f: [72, 12], b: [-8, 14], lean: 6 },
  block: { f: [96, 6], b: [40, 90], lean: -2 },
};
export function poseAt(list, t) {
  let i = 0;
  while (i + 1 < list.length && list[i + 1][0] <= t) i++;
  const cur = POSE[list[i][1]];
  if (i === 0 || t - list[i][0] > 0.25) return { ...cur };
  const prev = POSE[list[i - 1][1]], k = smooth((t - list[i][0]) / 0.25);
  return { f: [lerp(prev.f[0], cur.f[0], k), lerp(prev.f[1], cur.f[1], k)], b: [lerp(prev.b[0], cur.b[0], k), lerp(prev.b[1], cur.b[1], k)], lean: lerp(prev.lean, cur.lean, k) };
}

// ---------------------------------------------------------------- costumes
export const KINDS = {
  general: { body: '#5d6638', dark: '#454c28', pants: '#4f5730', w: 0.5, belly: 1, hair: '#ddd', cap: 'peaked', stache: true, medals: true, belt: '#3a2a18' },
  dentist: { body: '#eef1f2', dark: '#c9d0d4', pants: '#3b3f4a', w: 0.4, hair: '#6b4426', coat: true, tie: '#b8262c', mirror: true },
  airman: { body: '#b49a68', dark: '#957d52', pants: '#8a7550', w: 0.42, hair: '#2a1d12', cap: 'side', belt: '#5a4528' },
  // Exploding Rats
  boffin: { body: '#8a6a48', dark: '#6e5238', pants: '#4a4038', w: 0.44, belly: 0.5, hair: '#d9d9d4', bald: true, glasses: 'round', bowtie: '#b8262c', stache: true, tweed: true },
  stoker: { body: '#3d5a78', dark: '#2c435a', pants: '#3a3530', w: 0.5, belly: 0.6, hair: '#2a1d12', cap: 'flat', capCol: '#4a4038', vest: '#5a4a3a', grime: true },
  officer: { body: '#626a5a', dark: '#4b5246', pants: '#4b5246', w: 0.46, hair: '#c9b48a', cap: 'peaked', capBand: '#7a2a24', glasses: 'monocle', belt: '#2a2018', boots: true },
  soldier: { body: '#626a5a', dark: '#4b5246', pants: '#4b5246', w: 0.44, hair: '#5a4026', cap: 'helmet', belt: '#2a2018', boots: true },
  cadet: { body: '#6c7464', dark: '#555c4e', pants: '#555c4e', w: 0.4, hair: '#a07a4a', cap: 'side', capCol: '#555c4e', belt: '#2a2018' },
  // Wojtek
  pol: { body: '#8c7a4e', dark: '#72633e', pants: '#7d6c44', w: 0.44, hair: '#5a4026', cap: 'beret', capCol: '#3f4a2e', belt: '#c2b48a', boots: true },
  polsgt: { body: '#8c7a4e', dark: '#72633e', pants: '#7d6c44', w: 0.5, belly: 0.7, hair: '#3a2a18', cap: 'beret', capCol: '#3f4a2e', belt: '#c2b48a', boots: true, stache: true, stacheCol: '#5a4026', chev: true },
  polgun: { body: '#8c7a4e', dark: '#72633e', pants: '#7d6c44', w: 0.44, hair: '#5a4026', cap: 'brodie', belt: '#c2b48a', boots: true },
  brit: { body: '#a08b5a', dark: '#85724a', pants: '#85724a', w: 0.44, hair: '#c9a46a', cap: 'peaked', capBand: '#a0282c', stache: true, stacheCol: '#c9a46a', belt: '#5a3a1e', boots: true, tie: '#5a4a30' },
  boy: { body: '#ece2c8', dark: '#cfc3a4', pants: '#6a5a44', w: 0.38, hair: '#1a120c', bare: true },
  vet: { body: '#4a5262', dark: '#3a4150', pants: '#3a3a40', w: 0.48, belly: 0.6, hair: '#e6e6e0', cap: 'flat', capCol: '#3a3a3a', stache: true, medals: 'few', old: true },
  vet2: { body: '#6a5640', dark: '#54442f', pants: '#3a3a40', w: 0.46, hair: '#d9d9d4', cap: 'beret', capCol: '#3f4a2e', stache: true, medals: 'few', old: true },
  // Jensen's Master Plan (generic look-alikes: no real faces, no logos)
  jensen: { body: '#2c2c34', dark: '#363640', pants: '#2a2a30', w: 0.46, hair: '#8a909c', jacket: true, shirt: '#3a3a42', boots: true },
  jyoung: { body: '#2c2c34', dark: '#363640', pants: '#2a2a30', w: 0.44, hair: '#1c1814', jacket: true, shirt: '#3a3a42', boots: true },
  fA: { body: '#6f8f4e', dark: '#5a763e', pants: '#4a4a58', w: 0.46, belly: 0.5, hair: '#5a3a22', glasses: 'round' },
  fB: { body: '#c46a3c', dark: '#a35530', pants: '#3a4058', w: 0.42, hair: '#2a1c12', stache: true, stacheCol: '#2a1c12' },
  kid: { body: '#e8483a', dark: '#c23a2e', pants: '#3a5a9a', w: 0.38, hair: '#6a3e1e' },
  investor: { body: '#2d3b5c', dark: '#23304b', pants: '#23304b', w: 0.5, belly: 0.9, hair: '#9a9a9a', bald: true, tie: '#c0302c', glasses: 'round' },
  investor2: { body: '#5a3a64', dark: '#472e50', pants: '#3a2a44', w: 0.46, hair: '#d8b878', tie: '#e0b030' },
  investor3: { body: '#3c5a4a', dark: '#2f4a3c', pants: '#2a3a32', w: 0.48, belly: 0.5, hair: '#2a1c12', tie: '#5ab0e0', stache: true, stacheCol: '#2a1c12' },
  scientist: { body: '#eef1f2', dark: '#c9d0d4', pants: '#3b3f4a', w: 0.42, hair: '#b2502a', coat: true, tie: '#2a7ac0', glasses: 'round' },
  student: { body: '#2f8a72', dark: '#256e5a', pants: '#3a3a48', w: 0.42, hair: '#2a1c12', hood: '#256e5a' },
  labA: { body: '#f0a830', dark: '#d08a20', pants: '#3a4058', w: 0.42, hair: '#3a2a1a', glasses: 'round' },
  labB: { body: '#7a5ab8', dark: '#634898', pants: '#2a2a38', w: 0.44, hair: '#c98a4a' },
  worker: { body: '#ff8a2a', dark: '#e0701a', pants: '#3a4a6a', w: 0.42, hair: '#2a1c12', cap: 'hardhat', capCol: '#ffd23a' },
  miner1: { body: '#3c6aa0', dark: '#30578a', pants: '#6a4a2a', w: 0.48, belly: 0.6, hair: '#3a2a18', cap: 'hardhat', capCol: '#f2c230', belt: '#5a3a1e', boots: true, stache: true, stacheCol: '#3a2a18' },
  miner2: { body: '#b8402e', dark: '#983426', pants: '#4a5a7a', w: 0.44, hair: '#d8a040', cap: 'hardhat', capCol: '#ff7a2a', belt: '#5a3a1e', boots: true },
  miner3: { body: '#4a8a4a', dark: '#3a723a', pants: '#5a4a3a', w: 0.46, hair: '#1a120c', cap: 'hardhat', capCol: '#f4f4f0', belt: '#5a3a1e', boots: true },
  miner4: { body: '#8a5ab0', dark: '#724898', pants: '#3a3a4a', w: 0.42, hair: '#6a3e1e', cap: 'hardhat', capCol: '#3aa0e8', belt: '#5a3a1e', boots: true },
  miner5: { body: '#d89a3a', dark: '#b8802a', pants: '#3a4a5a', w: 0.5, belly: 0.8, hair: '#888', cap: 'hardhat', capCol: '#e8304a', belt: '#5a3a1e', boots: true, stache: true },
};

function limb(g, ax, ay, a1, l1, a2, l2, col, w, fs = 1) {
  // angles: 0 = straight down, positive rotates toward +x (facing side). fs squashes the sideways reach
  // (front/back views: a limb pointing "forward" points at or away from the camera, so it looks short)
  const kx = ax + Math.sin(a1) * l1 * fs, ky = ay + Math.cos(a1) * l1;
  const ex2 = kx + Math.sin(a1 + a2) * l2 * fs, ey2 = ky + Math.cos(a1 + a2) * l2;
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = INK; g.lineWidth = w + 12;
  g.beginPath(); g.moveTo(ax, ay); g.lineTo(kx, ky); g.lineTo(ex2, ey2); g.stroke();
  g.strokeStyle = col; g.lineWidth = w;
  g.beginPath(); g.moveTo(ax, ay); g.lineTo(kx, ky); g.lineTo(ex2, ey2); g.stroke();
  return [ex2, ey2, a1 + a2];
}
const D = Math.PI / 180;
// ---------------------------------------------------------------- turnaround
// a = angle (degrees) between where the character faces and the direction to the camera:
// 0 front, 45 three-quarter (the authored drawing), 90 profile, 135 back three-quarter, 180 back.
// Every feature is keyed at front / 3/4 / profile and blended smoothly, so an orbiting camera turns the character.
function viewOf(a = 45) {
  const b = a <= 90 ? a : 180 - a;   // the back half mirrors the front half's layout
  const k = (f, q, p) => (b <= 45 ? lerp(f, q, smooth(b / 45)) : lerp(q, p, smooth((b - 45) / 45)));
  const face = 1 - smooth(clamp01((a - 98) / 24));   // face, buttons, belly patch fade as it turns away
  const back = smooth(clamp01((a - 100) / 40));      // back of the head (hair, ears) and the bear's tail
  return { a, b, k, face, back, fs: k(0.32, 1, 1) };
}
function circle(g, x, y, r, fill, lw = 7) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); } }
function ellipse(g, x, y, rx, ry, fill, lw = 6, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); } }

// ---------------------------------------------------------------- hands with fingers
// (x, y) = wrist, a = forearm angle (0 = pointing down, + toward the facing side). In the local frame the
// fingers grow along +y and the thumb sits on +x, so a hanging hand shows its thumb forward and a pointing
// hand shows its thumb up. grip: curled fingers (holding a prop); the knuckles are drawn again over the prop.
function capsule(g, x1, y1, x2, y2, w, col) {
  g.lineCap = 'round'; g.strokeStyle = col; g.lineWidth = w;
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
}
const FINGERS = [[5.6, 12.5, 0.1], [1.9, 14, 0.03], [-1.9, 13, -0.04], [-5.6, 10.5, -0.12]]; // x, length, splay
function handParts(g, sc, grip, ink, col) {
  const w = 5.2 * sc, o = ink ? 7 : 0;
  // thumb
  if (grip) capsule(g, 6 * sc, 4 * sc, 4 * sc, 13 * sc, w + 0.6 * sc + o, ink ? INK : col);
  else capsule(g, 6.5 * sc, 4 * sc, 13 * sc, 11 * sc, w + 0.6 * sc + o, ink ? INK : col);
  // fingers
  for (const [fx, len, sp] of FINGERS) {
    const L = (grip ? 5.5 : len) * sc;
    capsule(g, fx * sc, 10 * sc, fx * sc + Math.sin(sp) * L, 10 * sc + Math.cos(sp) * L, w + o, ink ? INK : col);
  }
  // palm
  g.beginPath(); g.ellipse(0, 6 * sc, 10.5 * sc + o / 2, 10 * sc + o / 2, 0, 0, Math.PI * 2); g.fillStyle = ink ? INK : col; g.fill();
}
export function drawHand(g, x, y, a, col, { grip = false, sc = 1.75 } = {}) {
  g.save(); g.translate(x, y); g.rotate(-a);
  handParts(g, sc, grip, true, col);
  handParts(g, sc, grip, false, col);
  // crease lines between the fingers so they read separately
  if (!grip) { g.strokeStyle = INK; g.lineWidth = 1.6 * sc; g.lineCap = 'round'; for (const fx of [3.75, 0, -3.75]) { g.beginPath(); g.moveTo(fx * sc, 13 * sc); g.lineTo(fx * sc, 18 * sc); g.stroke(); } }
  g.restore();
}
// curled fingers drawn over a held prop
export function drawKnuckles(g, x, y, a, col, sc = 1.75) {
  g.save(); g.translate(x, y); g.rotate(-a);
  for (const pass of [0, 1]) for (const [fx] of FINGERS) capsule(g, fx * sc, 13 * sc, fx * sc - 1.5 * sc, 17 * sc, 5.4 * sc + (pass ? 0 : 6), pass ? col : INK);
  g.restore();
}
// a bear paw: fat palm, four toes, small dark claws and a pad
export function drawPaw(g, x, y, a, S, col, pad) {
  g.save(); g.translate(x, y); g.rotate(-a);
  const TOES = [[-15, 22], [-5.5, 27], [5.5, 27], [15, 22]];
  // claws first (they poke out past the toes)
  g.strokeStyle = '#2a2018'; g.lineCap = 'round'; g.lineWidth = 4.5 * S;
  for (const [tx, ty] of TOES) { g.beginPath(); g.moveTo(tx * S * 1.02, (ty + 6) * S); g.lineTo(tx * S * 1.1, (ty + 13) * S); g.stroke(); }
  for (const ink of [1, 0]) {
    for (const [tx, ty] of TOES) circle(g, tx * S, ty * S, 9.5 * S + (ink ? 3.5 : 0), ink ? INK : col, 0);
    circle(g, 0, 6 * S, 24 * S + (ink ? 3.5 : 0), ink ? INK : col, 0);
  }
  if (pad) { ellipse(g, 0, 10 * S, 11 * S, 8 * S, pad, 0); for (const [tx, ty] of TOES) circle(g, tx * S, (ty + 1) * S, 4.2 * S, pad, 0); }
  g.restore();
}

// draw a whole person facing right. s = {kind, t, e (expr params), p (pose), blink, talk, breath, walk:{phase, amt}, glint, carry}
export function drawPerson(g, s) {
  const K = KINDS[s.kind];
  const { e, p, t } = s;
  const V = viewOf(s.view);
  g.clearRect(0, 0, CW, CH);
  const r = mulberry(Math.floor(t * 30) * 7 + 3);
  const shake = e.shake * 3.2;
  const jx = (r() - 0.5) * shake, jy = (r() - 0.5) * shake;
  const br = s.breath;                       // -1..1
  const cx = CW / 2 + jx;
  // legs
  const legL = 168;
  const w = s.walk || { phase: 0, amt: 0 };
  const swing = Math.sin(w.phase) * 32 * w.amt, knee = Math.max(0, Math.cos(w.phase)) * 40 * w.amt;
  const lift = Math.abs(Math.sin(w.phase)) * 10 * w.amt;
  const hipY = GY - legL * 2 + 6 - lift * 0.4 + jy + (s.crouch || 0) * 60;
  const hipX = cx;
  const torsoH = 215 * (1 + br * 0.018), torsoW = K.w * PX * (1 + br * 0.022);
  const lean = (p.lean + (s.leanAdd || 0)) * D * V.k(0.2, 1, 1);
  const shY = hipY - torsoH;
  const shX = hipX + Math.sin(lean) * torsoH;
  // back leg, back arm (shaded)
  const legW = 26;
  const cr = (s.crouch || 0) * 50;
  const kB = Math.max(0, Math.sin(w.phase + Math.PI)) * 45 * w.amt + cr, kF = Math.max(0, Math.sin(w.phase)) * 45 * w.amt + cr;
  const hs = V.k(24, 10, 4), toe = V.k(0, 14, 18), shoe = V.k(0.8, 1, 1.1);
  const bk = limb(g, hipX - hs, hipY, (-4 - swing + kB * 0.5) * D, legL, -kB * D, legL, K.pants, legW, V.fs);
  ellipse(g, bk[0] + toe, Math.min(GY - 8, bk[1] + 4), (K.boots ? 34 : 30) * shoe, K.boots ? 16 : 13, '#1b1b1b', 5);
  const fk = limb(g, hipX + hs, hipY, (4 + swing + kF * 0.5) * D, legL, -kF * D, legL, K.pants, legW, V.fs);
  ellipse(g, fk[0] + toe, Math.min(GY - 8, fk[1] + 4), (K.boots ? 34 : 30) * shoe, K.boots ? 16 : 13, '#1b1b1b', 5);
  const armL = 118, armW = 22;
  const sp = V.k(torsoW * 0.36, 0, -6);   // shoulders spread apart when seen from the front or back
  const bArm = limb(g, shX - 8 - sp, shY + 22, -p.b[0] * D * -1, armL, p.b[1] * D, armL, K.dark, armW, V.fs);
  const skinH = K.bare ? '#d9b08a' : '#f6f4ee', skinB = K.bare ? '#c9a07a' : '#e6e3db';
  drawHand(g, bArm[0], bArm[1], bArm[2], skinB, { sc: 1.65 });
  // from behind, an arm reaching forward goes behind the body
  const armFirst = V.back > 0.5 && p.f[0] > 45;
  let fArm = null;
  const frontArm = () => {
    fArm = limb(g, shX + 8 + sp, shY + 22, p.f[0] * D, armL, p.f[1] * D, armL, K.body === '#eef1f2' ? '#e4e8ea' : K.body, armW, V.fs);
    if (s.torch) { // flashlight in the front hand, beam along the forearm
      const a = fArm[2]; const dx = Math.sin(a), dy = Math.cos(a);
      const grd = g.createLinearGradient(fArm[0], fArm[1], fArm[0] + dx * 240, fArm[1] + dy * 240);
      grd.addColorStop(0, 'rgba(255,240,170,0.75)'); grd.addColorStop(1, 'rgba(255,240,170,0)');
      g.fillStyle = grd; g.beginPath(); g.moveTo(fArm[0] + dx * 30, fArm[1] + dy * 30); g.lineTo(fArm[0] + dx * 240 - dy * 70, fArm[1] + dy * 240 + dx * 70); g.lineTo(fArm[0] + dx * 240 + dy * 70, fArm[1] + dy * 240 - dx * 70); g.closePath(); g.fill();
      g.save(); g.translate(fArm[0], fArm[1]); g.rotate(-a); g.fillStyle = '#333'; g.fillRect(-9, -6, 18, 40); g.lineWidth = 4; g.strokeStyle = INK; g.strokeRect(-9, -6, 18, 40); g.fillStyle = '#fff6c0'; g.fillRect(-11, 30, 22, 8); g.restore();
    }
    if (K.chev) { const mx2 = (shX + 8 + sp + fArm[0]) / 2, my2 = (shY + 22 + fArm[1]) / 2; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(mx2 - 16, my2 - 20 + k * 9); g.lineTo(mx2, my2 - 10 + k * 9); g.lineTo(mx2 + 16, my2 - 20 + k * 9); g.lineWidth = 5; g.strokeStyle = '#e8dcb0'; g.stroke(); } }
    drawHand(g, fArm[0], fArm[1], fArm[2], skinH, { grip: !!s.prop });
    if (s.prop) { drawProp(g, s.prop, fArm[0], fArm[1], fArm[2], t); drawKnuckles(g, fArm[0], fArm[1], fArm[2], skinH); }
  };
  if (armFirst) frontArm();
  // torso
  g.save();
  g.translate(hipX, hipY); g.rotate(lean);
  const tw = torsoW, belly = (K.belly || 0) * 22 * V.k(0.3, 1, 1.1);
  g.beginPath();
  g.moveTo(-tw * 0.42, 0);
  g.bezierCurveTo(-tw * 0.55, -torsoH * 0.5, -tw * 0.5, -torsoH * 0.95, -tw * 0.3, -torsoH);
  g.lineTo(tw * 0.3, -torsoH);
  g.bezierCurveTo(tw * 0.5 + belly * 0.3, -torsoH * 0.9, tw * 0.55 + belly, -torsoH * 0.35, tw * 0.42, 0);
  g.closePath();
  g.fillStyle = K.body; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
  if (K.belt) { g.fillStyle = K.belt; g.fillRect(-tw * 0.45, -30, tw * 0.9 + belly * 0.6, 20); g.lineWidth = 4; g.strokeStyle = INK; g.strokeRect(-tw * 0.45, -30, tw * 0.9 + belly * 0.6, 20); }
  if (V.b < 30 && V.back > 0.5) { g.beginPath(); g.moveTo(0, -torsoH + 8); g.lineTo(0, -34); g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.35)'; g.stroke(); } // back seam
  const FA = V.face;
  g.save(); g.translate(V.k(-tw * 0.25, 0, tw * 0.12), 0); g.globalAlpha = FA;
  if (FA > 0.01) {
  if (K.coat) { // white coat: skirt, lapels, tie, pocket
    g.beginPath(); g.moveTo(-tw * 0.44, -4); g.lineTo(-tw * 0.5, 70); g.lineTo(tw * 0.5, 70); g.lineTo(tw * 0.44, -4); g.closePath();
    g.fillStyle = K.body; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(tw * 0.05, -torsoH); g.lineTo(tw * 0.16, -torsoH * 0.55); g.lineTo(tw * 0.0, 60); g.lineWidth = 5; g.stroke();
    g.beginPath(); g.moveTo(tw * 0.2, -torsoH + 4); g.lineTo(tw * 0.26, -torsoH * 0.6); g.lineTo(tw * 0.32, -torsoH + 4); g.closePath(); g.fillStyle = K.tie; g.fill(); g.lineWidth = 4; g.stroke();
    g.fillStyle = '#9aa'; g.fillRect(-tw * 0.3, -torsoH * 0.55, 34, 6);
  }
  if (K.jacket) { // leather jacket: tee at the neck, collar, off-centre zip, pocket zips, sheen
    g.beginPath(); g.moveTo(-tw * 0.1, -torsoH + 2); g.lineTo(tw * 0.3, -torsoH + 2); g.lineTo(tw * 0.1, -torsoH * 0.72); g.closePath(); g.fillStyle = K.shirt; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    for (const [a, b, c] of [[-tw * 0.2, -tw * 0.05, tw * 0.06], [tw * 0.38, tw * 0.26, tw * 0.13]]) { g.beginPath(); g.moveTo(a, -torsoH - 4); g.lineTo(b, -torsoH * 0.66); g.lineTo(c, -torsoH * 0.8); g.lineTo(c + (a < 0 ? -tw * 0.04 : tw * 0.04), -torsoH + 2); g.closePath(); g.fillStyle = '#34343c'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); }
    g.beginPath(); g.moveTo(tw * 0.09, -torsoH * 0.72); g.lineTo(tw * 0.13, -6); g.lineWidth = 4; g.strokeStyle = '#c8ccd4'; g.stroke();
    for (const [x0, y0] of [[-tw * 0.3, -torsoH * 0.42], [tw * 0.24, -torsoH * 0.38]]) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + 16, y0 + 34); g.lineWidth = 3; g.strokeStyle = '#a8acb4'; g.stroke(); }
    g.globalAlpha = 0.22 * FA; g.strokeStyle = '#fff'; g.lineCap = 'round';
    g.lineWidth = 9; g.beginPath(); g.moveTo(-tw * 0.34, -torsoH * 0.8); g.quadraticCurveTo(-tw * 0.42, -torsoH * 0.45, -tw * 0.33, -torsoH * 0.15); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(tw * 0.3, -torsoH * 0.55); g.lineTo(tw * 0.33, -torsoH * 0.3); g.stroke(); g.globalAlpha = FA;
    g.fillStyle = '#34343c'; g.fillRect(-tw * 0.43, -24, tw * 0.86, 16); g.lineWidth = 3; g.strokeStyle = INK; g.strokeRect(-tw * 0.43, -24, tw * 0.86, 16);
  }
  if (K.hood) { // hoodie: pouch pocket and strings
    g.beginPath(); g.moveTo(-tw * 0.26, -torsoH * 0.36); g.lineTo(tw * 0.32, -torsoH * 0.36); g.lineTo(tw * 0.38, -18); g.lineTo(-tw * 0.32, -18); g.closePath(); g.fillStyle = K.hood; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    for (const x0 of [tw * 0.02, tw * 0.2]) { g.beginPath(); g.moveTo(x0, -torsoH + 6); g.lineTo(x0 + 2, -torsoH * 0.66); g.lineWidth = 4; g.strokeStyle = '#f2f2ea'; g.stroke(); }
  }
  if (K.vest) { g.beginPath(); g.moveTo(-tw * 0.4, -torsoH * 0.2); g.lineTo(-tw * 0.3, -torsoH * 0.92); g.lineTo(-tw * 0.05, -torsoH * 0.92); g.lineTo(-tw * 0.02, -torsoH * 0.1); g.closePath(); g.fillStyle = K.vest; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); }
  if (K.tweed) { g.save(); g.beginPath(); g.rect(-tw * 0.4, -torsoH + 6, tw * 0.8, torsoH - 8); g.clip(); g.globalAlpha = 0.18; g.strokeStyle = '#3a2a18'; g.lineWidth = 2; for (let k = -6; k < 7; k++) { g.beginPath(); g.moveTo(k * 18, 0); g.lineTo(k * 18 + 40, -torsoH); g.stroke(); } g.restore(); g.globalAlpha = FA;
    g.beginPath(); g.moveTo(tw * 0.05, -torsoH); g.lineTo(tw * 0.2, -torsoH * 0.5); g.lineTo(tw * 0.08, -10); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    for (const by of [0.55, 0.35]) circle(g, tw * 0.16, -torsoH * by, 6, '#3a2a18', 3); }
  if (K.bowtie) { g.save(); g.translate(tw * 0.22, -torsoH + 8); g.fillStyle = K.bowtie; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(sd * 26, -14); g.lineTo(sd * 26, 14); g.closePath(); g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); } circle(g, 0, 0, 7, K.bowtie, 4); g.restore(); }
  if (K.grime) { g.globalAlpha = 0.35 * FA; g.fillStyle = '#1a1a1a'; for (let k = 0; k < 5; k++) { const q = mulberry(k + 31); g.beginPath(); g.arc((q() - 0.5) * tw * 0.7, -q() * torsoH * 0.8, 10 + q() * 14, 0, 7); g.fill(); } g.globalAlpha = FA; }
  if (K.belt) { g.fillStyle = '#d8b24a'; g.fillRect(tw * 0.18, -28, 18, 16); g.lineWidth = 3; g.strokeStyle = INK; g.strokeRect(tw * 0.18, -28, 18, 16); }
  if (K.medals === 'few') { ['#c03', '#2a6', '#04a'].forEach((c, j) => { g.fillStyle = c; g.fillRect(tw * 0.04 + j * 17, -torsoH * 0.7, 16, 11); g.lineWidth = 2; g.strokeStyle = INK; g.strokeRect(tw * 0.04 + j * 17, -torsoH * 0.7, 16, 11); }); }
  else if (K.medals) {
    const cols = [['#c03', '#fff', '#04a'], ['#2a6', '#fd2', '#c03'], ['#04a', '#c03', '#fd2']];
    cols.forEach((row, i) => row.forEach((c, j) => { g.fillStyle = c; g.fillRect(tw * 0.02 + j * 17, -torsoH * 0.7 + i * 13, 16, 11); g.lineWidth = 2; g.strokeRect(tw * 0.02 + j * 17, -torsoH * 0.7 + i * 13, 16, 11); }));
    g.fillStyle = '#d8b24a'; g.fillRect(-tw * 0.32, -torsoH - 4, tw * 0.62, 10); // shoulder board
  }
  if (K.tie) { g.beginPath(); g.moveTo(tw * 0.18, -torsoH + 4); g.lineTo(tw * 0.25, -torsoH * 0.55); g.lineTo(tw * 0.31, -torsoH + 4); g.closePath(); g.fillStyle = K.tie; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); }
  if (e.soot > 0) { g.globalAlpha = 0.7 * e.soot * FA; g.fillStyle = '#222'; for (let k = 0; k < 6; k++) { const q = mulberry(k + 11); g.beginPath(); g.arc((q() - 0.5) * tw * 0.8, -q() * torsoH, 12 + q() * 18, 0, 7); g.fill(); } g.globalAlpha = FA; }
  }
  g.restore(); g.globalAlpha = 1;
  g.restore();
  // head
  const tilt = (s.headTilt || 0) * D + lean * 0.4;
  const hR = 84;
  const hx = shX + Math.sin(tilt) * 30 + V.k(0, 6, 8), hy = shY - 20 - hR + br * 2.5;
  g.save();
  g.translate(hx, hy); g.rotate(tilt);
  const skin = K.bare ? '#d9b08a' : e.soot > 0.5 ? '#9a9a96' : `rgb(${246},${Math.round(lerp(246, 120, e.red))},${Math.round(lerp(242, 105, e.red))})`;
  // hair (behind)
  if (K.hair && !K.cap && !K.bald) { ellipse(g, V.k(0, -14, -24), -34, 84, 58, K.hair, 6); }
  if (V.back > 0.01 && K.hair) { g.globalAlpha = V.back * V.k(1, 0.6, 0); for (const sd of [-1, 1]) ellipse(g, sd * (hR - 2), 10, 15, 22, K.bare ? '#d9b08a' : '#f0e6dc', 5); g.globalAlpha = 1; } // ears from behind
  if (K.bald) { ellipse(g, -70, 2, 26, 34, K.hair, 5); ellipse(g, -40, 34, 22, 20, K.hair, 0); }
  if (K.hair && K.cap === 'side') { ellipse(g, -6, -36, 84, 52, K.hair, 6); }
  if (K.hood) ellipse(g, V.k(0, -18, -30), 62, 98, 44, K.hood, 6);
  circle(g, 0, 0, hR, skin, 7);
  if (V.back > 0.01 && K.hair) { // back of the head: hair (under the cap, or all over for bare heads)
    g.save(); g.beginPath(); g.arc(0, 0, hR - 3.5, 0, 7); g.clip(); g.globalAlpha = V.back;
    const bx = V.k(0, -34, -50);
    if (K.bald) ellipse(g, bx, 40, 80, 34, K.hair, 0);
    else if (K.cap) ellipse(g, bx, 52, 92, 58, K.hair, 0);
    else ellipse(g, bx, -18, 100, 92, K.hair, 0);
    g.restore(); g.globalAlpha = 1; g.beginPath(); g.arc(0, 0, hR, 0, 7); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
  }
  const fx = V.k(-14, 22, 50); // features shifted toward the facing side (3/4 view)
  g.globalAlpha = FA;
  if (FA > 0.01) {
  if (e.soot > 0) { g.globalAlpha = 0.55 * e.soot * FA; g.fillStyle = '#333'; [[-30, 20, 30], [30, -30, 22], [10, 40, 18], [-45, -20, 20]].forEach(([a, b, c]) => { g.beginPath(); g.arc(a, b, c, 0, 7); g.fill(); }); g.globalAlpha = FA; }
  // eyes
  const EYES = [[V.k(-30, 10, 48), V.k(1, 0.92, 1.02), 1, 1], [V.k(30, 62, 76), 1, V.k(1, 1, 0.32), -1]]; // x, size, width, brow side
  const blink = s.blink;
  const open = Math.max(0.04, e.open * (1 - blink));
  const look = [e.lookX * 7, e.lookY * 7];
  for (const [ex0, sc, wk, inner] of EYES) {
    const exx = ex0, eyy = -6 - e.browY * 2;
    const rx = 20 * sc * wk, ry = 25 * sc * Math.min(1.25, Math.max(open, 0.04));
    ellipse(g, exx, eyy, rx * (open > 1 ? 1 + (open - 1) * 0.6 : 1), ry, '#fff', 5);
    if (open > 0.12) {
      const pr = 8.5 * e.pupil * sc;
      circle(g, exx + look[0] + (r() - 0.5) * shake * 0.5, eyy + look[1] + Math.min(4, ry * 0.15), pr, INK, 0);
      if (e.pupil > 0.6) circle(g, exx + look[0] + 3, eyy + look[1] - 3, 2.6, '#fff', 0);
    }
    // upper lid (droop) for half-open looks
    if (open < 0.95 && open > 0.12) {
      g.save(); g.beginPath(); g.ellipse(exx, eyy, rx + 1, 25 * sc, 0, 0, Math.PI * 2); g.clip();
      g.fillStyle = skin; g.fillRect(exx - rx - 2, eyy - 30 * sc, rx * 2 + 4, 30 * sc * (1 - open) * 1.6);
      g.restore();
      g.beginPath(); g.moveTo(exx - rx, eyy - 25 * sc + 50 * sc * (1 - open) * 0.8); g.lineTo(exx + rx, eyy - 25 * sc + 50 * sc * (1 - open) * 0.8 + e.skew * 4); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    }
    if (open <= 0.12) { g.beginPath(); g.moveTo(exx - rx, eyy); g.quadraticCurveTo(exx, eyy + 7, exx + rx, eyy); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); }
    // brow: inner end toward the face centre (between the eyes, x ~ fx+14)
    const by = eyy - 34 * sc - e.browY * 10 - (open > 1 ? (open - 1) * 20 : 0);
    const tiltB = e.brow * 9; // + = worried (inner up)
    const yIn = by - tiltB, yOut = by + tiltB * 0.4;
    const xIn = exx + 18 * wk * inner, xOut = exx - 18 * wk * inner;
    g.beginPath(); g.moveTo(xOut, yOut); g.lineTo(xIn, yIn);
    g.lineWidth = 9; g.lineCap = 'round'; g.strokeStyle = INK; g.stroke();
  }
  if (K.glasses === 'round') for (const [ex0, sc, wk] of EYES) { g.beginPath(); g.ellipse(ex0, -6, 27 * sc * wk, 27 * sc, 0, 0, Math.PI * 2); g.lineWidth = 5; g.strokeStyle = '#3a2a18'; g.stroke(); if (s.glint) { g.globalAlpha = s.glint * FA; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex0 + 8 * wk, -16, 8 * wk, 14, 0.6, 0, 7); g.fill(); g.globalAlpha = FA; } }
  if (K.glasses === 'round') { const [a0, , w0] = EYES[0], [a1, s1, w1] = EYES[1]; g.beginPath(); g.moveTo(a0 + 27 * 0.92 * w0, -8); g.lineTo(a1 - 27 * s1 * w1, -8); g.lineWidth = 5; g.stroke(); g.beginPath(); g.moveTo(a0 - 27 * 0.92 * w0, -8); g.lineTo(-80, -14); g.stroke(); }
  if (K.glasses === 'monocle') { g.beginPath(); g.arc(EYES[1][0], -6, 30, 0, Math.PI * 2); g.lineWidth = 5; g.strokeStyle = '#c9a03a'; g.stroke(); g.beginPath(); g.moveTo(EYES[1][0], 24); g.quadraticCurveTo(EYES[1][0] - 10, 70, EYES[1][0] - 50, 90); g.lineWidth = 2; g.strokeStyle = '#c9a03a'; g.stroke(); if (e.open > 1.2 && s.monoclePop) { /* popped */ } }
  if (K.grime) { g.globalAlpha = 0.4 * FA; g.fillStyle = '#222'; [[-40, 30, 16], [55, 40, 12], [-20, -50, 10]].forEach(([a, b, c]) => { g.beginPath(); g.arc(a, b, c, 0, 7); g.fill(); }); g.globalAlpha = FA; }
  // nose (small)
  g.beginPath(); g.arc(V.k(2, 42, 80), 18, 8, V.k(-0.2, -0.6, -0.9), V.k(2.6, 2.2, 2.0)); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  // mouth
  const talk = s.talk || 0;
  const mo = clamp01(e.mo + talk * 0.75), mw = (e.mw + talk * 0.15) * 62 * V.k(1.1, 1, 0.62), mc = e.mc;
  const mx = V.k(2, 38, 66) + e.skew * 6, my = 46;
  if (K.stache) {
    // big moustache over the mouth
    g.save(); g.translate(V.k(0, 40, 64), 32); g.scale(V.k(1, 1, 0.62), 1);
    for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * 22, 0, 28, 13, sd * 0.25 - mc * 0.15 * sd, 0, Math.PI * 2); g.fillStyle = K.stacheCol || '#e8e6e0'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); }
    g.restore();
  }
  if (mo > 0.08) {
    const h = 6 + mo * 34;
    g.beginPath();
    g.moveTo(mx - mw / 2, my - mc * 6);
    g.quadraticCurveTo(mx, my + mc * 10 - 4, mx + mw / 2, my - mc * 6 + e.skew * -6);
    g.quadraticCurveTo(mx, my + h + mc * 8, mx - mw / 2, my - mc * 6);
    g.closePath();
    g.fillStyle = '#5a1418'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    g.save(); g.clip();
    if (e.teeth > 0.3) { g.fillStyle = '#fff'; g.fillRect(mx - mw / 2, my - 12, mw, 10 + 2 * mo); }
    g.fillStyle = '#e0626a'; g.beginPath(); g.ellipse(mx, my + h * 0.85 + mc * 6, mw * 0.3, h * 0.35, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  } else {
    g.beginPath(); g.moveTo(mx - mw / 2, my - mc * 8 - e.skew * 6); g.quadraticCurveTo(mx, my + mc * 12, mx + mw / 2, my - mc * 8 + e.skew * 6); g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = INK; g.stroke();
  }
  // blush
  g.globalAlpha = 0.35 * FA * V.k(1, 1, 0); circle(g, V.k(54, 80, 84), 28, 12, '#ff7a7a', 0);
  g.globalAlpha = 0.35 * FA * V.k(1, 0, 0); circle(g, -54, 28, 12, '#ff7a7a', 0); g.globalAlpha = FA;
  }
  g.globalAlpha = 1;
  // hats / gear
  if (K.cap === 'peaked') {
    g.save(); g.translate(0, -hR + 18);
    g.beginPath(); g.moveTo(-82, 0); g.quadraticCurveTo(-70, -66, 10, -70); g.quadraticCurveTo(92, -64, 92, -6); g.closePath();
    g.fillStyle = K.body; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    g.fillStyle = K.capBand || '#3a2a18'; g.fillRect(-80, -12, 168, 16); g.strokeRect(-80, -12, 168, 16);
    if (FA > 0.01) { g.globalAlpha = FA; g.save(); g.translate(V.k(4, 79, 98), 0); g.scale(V.k(1.9, 1, 1), 1); g.translate(-79, 0);
      g.beginPath(); g.moveTo(40, 2); g.quadraticCurveTo(98, 0, 118, 16); g.lineTo(60, 14); g.closePath(); g.fillStyle = '#151515'; g.fill(); g.lineWidth = 7 / V.k(1.9, 1, 1); g.stroke(); g.restore();
      circle(g, V.k(0, 40, 66), -34, 12, '#e3bd4f', 4); g.globalAlpha = 1; }
    if (s.capSmoke) { g.globalAlpha = 0.5; for (let k = 0; k < 4; k++) circle(g, 10 + Math.sin(t * 3 + k) * 12, -90 - ((t * 60 + k * 30) % 120), 14 + k * 4, '#555', 0); g.globalAlpha = 1; }
    g.restore();
  }
  if (K.cap === 'flat') {
    if (FA > 0.01) { g.globalAlpha = FA; ellipse(g, V.k(0, 104, 112), -hR + 40, V.k(62, 30, 26), 10, K.capCol, 6); g.globalAlpha = 1; } // the peak
    g.beginPath(); g.moveTo(-86, -hR + 52); g.quadraticCurveTo(-80, -hR - 20, 6, -hR - 22); g.quadraticCurveTo(V.k(80, 84, 84), -hR - 18, V.k(86, 96, 96), -hR + 40); g.quadraticCurveTo(0, -hR + 30, -86, -hR + 52); g.closePath();
    g.fillStyle = K.capCol; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
  }
  if (K.cap === 'helmet') {
    g.beginPath(); g.moveTo(-100, -hR + 74); g.lineTo(-88, -hR + 40); g.quadraticCurveTo(-84, -hR - 34, 0, -hR - 36); g.quadraticCurveTo(84, -hR - 34, 92, -hR + 30); g.lineTo(104, -hR + 52); g.quadraticCurveTo(10, -hR + 36, -100, -hR + 74); g.closePath();
    g.fillStyle = '#56604e'; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    g.globalAlpha = 0.25; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-20, -hR - 12, 40, 12, -0.2, 0, 7); g.fill(); g.globalAlpha = 1;
  }
  if (K.cap === 'beret') {
    g.save(); g.translate(-6, -hR + 6); g.rotate(-0.12);
    g.beginPath(); g.ellipse(0, 0, 100, 34, 0, Math.PI, 0); g.quadraticCurveTo(108, 10, 60, 14); g.lineTo(-90, 10); g.closePath();
    g.fillStyle = K.capCol; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    if (FA > 0.01) { g.globalAlpha = FA; circle(g, V.k(0, 40, 64), -10, 11, '#d8c07a', 4); g.globalAlpha = 1; }
    g.restore();
  }
  if (K.cap === 'brodie') {
    g.save(); g.translate(0, -hR + 20);
    g.beginPath(); g.ellipse(0, 0, 118, 20, 0, 0, Math.PI * 2); g.fillStyle = '#5c5a40'; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.ellipse(0, -8, 74, 46, 0, Math.PI, 0); g.closePath(); g.fillStyle = '#66643f'; g.fill(); g.stroke();
    g.restore();
  }
  if (K.cap === 'hardhat') {
    g.beginPath(); g.ellipse(V.k(0, 12, 18), -hR + 34, 112, 17, 0, 0, Math.PI * 2); g.fillStyle = K.capCol; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(-88, -hR + 32); g.quadraticCurveTo(-90, -hR - 50, 0, -hR - 52); g.quadraticCurveTo(90, -hR - 50, 92, -hR + 32); g.closePath(); g.fillStyle = K.capCol; g.fill(); g.lineWidth = 7; g.stroke();
    g.beginPath(); g.moveTo(V.k(0, 18, 30), -hR - 50); g.quadraticCurveTo(V.k(0, 22, 40), -hR - 10, V.k(0, 20, 36), -hR + 30); g.lineWidth = 12; g.strokeStyle = 'rgba(0,0,0,0.16)'; g.stroke();
    g.globalAlpha = 0.35; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-30, -hR - 26, 30, 11, -0.4, 0, 7); g.fill(); g.globalAlpha = 1;
    if (FA > 0.01) { g.globalAlpha = FA; g.beginPath(); g.roundRect(V.k(-16, 36, 70) - 16, -hR - 8, 32, 24, 6); g.fillStyle = '#e8e8e0'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); circle(g, V.k(-16, 36, 70), -hR + 4, 7, '#fff6b0', 3); g.globalAlpha = 1; }
  }
  if (K.cap === 'side') {
    g.beginPath(); g.moveTo(-70, -hR + 30); g.lineTo(-40, -hR - 18); g.lineTo(60, -hR - 10); g.lineTo(76, -hR + 34); g.closePath();
    g.fillStyle = K.capCol || K.dark; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  }
  if (K.mirror) {
    g.beginPath(); g.moveTo(-84, -44); g.quadraticCurveTo(0, -66, 84, -44); g.lineWidth = 9; g.strokeStyle = '#333'; g.stroke();
    circle(g, fx + 14, -64, 30, '#cfd8de', 6);
    circle(g, fx + 14, -64, 22, '#e9f2f6', 0);
    g.beginPath(); g.arc(fx + 14, -64, 7, 0, 7); g.fillStyle = '#556'; g.fill();
    const gl = s.glint || 0;
    if (gl > 0) { g.save(); g.translate(fx + 2, -76); g.rotate(t * 2); g.fillStyle = `rgba(255,255,255,${gl})`; for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -4); g.lineTo(0 + 40 * gl, 0); g.lineTo(0, 4); g.fill(); } g.restore(); }
  }
  g.restore();
  // overlays: steam, sweat
  if (e.steam > 0.05) {
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) {
      const ph = ((t * 1.6 + k / 3) % 1);
      g.globalAlpha = e.steam * (1 - ph) * 0.9;
      circle(g, hx + sd * (hR + 10 + ph * 40), hy - 10 - ph * 90, 14 + ph * 22, '#fafafa', 4);
    }
    g.globalAlpha = 1;
  }
  if (e.sweat > 0.05) {
    const ph = (t * 0.9) % 1;
    g.globalAlpha = e.sweat;
    g.save(); g.translate(hx - hR * 0.55, hy - hR * 0.35 + ph * 50);
    g.beginPath(); g.moveTo(0, -18); g.quadraticCurveTo(13, 4, 0, 10); g.quadraticCurveTo(-13, 4, 0, -18); g.fillStyle = '#7fd4ff'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    g.restore(); g.globalAlpha = 1;
  }
  // front arm last (over the torso)
  if (!armFirst) frontArm();
  return { hand: fArm, backHand: bArm, head: [hx, hy], mirror: [hx + fx + 14, hy - 64] };
}

// ---------------------------------------------------------------- props held in a hand (x, y = hand centre, a = forearm angle)
export function drawProp(g, prop, x, y, a, t) {
  g.save(); g.translate(x, y);
  if (prop === 'bottle' || prop === 'beer' || prop === 'milk') { // a bottle along the forearm direction, neck pointing out
    g.rotate(-a + Math.PI);
    const glass = prop === 'beer' ? '#6a3a14' : 'rgba(230,240,235,0.95)';
    g.beginPath(); g.roundRect(-14, -10, 28, 62, 6); g.fillStyle = glass; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    if (prop === 'milk') { g.fillStyle = '#fffdf6'; g.fillRect(-11, 12, 22, 37); }
    g.beginPath(); g.rect(-6, -34, 12, 26); g.fillStyle = glass; g.fill(); g.stroke();
    g.fillStyle = prop === 'beer' ? '#e8d27a' : '#d8e8ee'; g.fillRect(-12, 18, 24, 16);
  } else if (prop === 'cig') {
    g.rotate(0.3); g.fillStyle = '#f6f2e6'; g.fillRect(-4, -26, 8, 30); g.lineWidth = 3; g.strokeStyle = INK; g.strokeRect(-4, -26, 8, 30); g.fillStyle = '#d88a3a'; g.fillRect(-4, -4, 8, 8);
  } else if (prop === 'clipboard') {
    g.rotate(-0.25); g.beginPath(); g.rect(-34, -86, 70, 92); g.fillStyle = '#9a6a3a'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    g.fillStyle = '#f2ecda'; g.fillRect(-28, -76, 58, 78); g.fillStyle = '#888'; g.fillRect(-12, -92, 26, 12);
    g.strokeStyle = '#555'; g.lineWidth = 2; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(-22, -64 + k * 11); g.lineTo(22, -64 + k * 11); g.stroke(); }
  } else if (prop === 'stamp') {
    g.beginPath(); g.ellipse(0, -40, 16, 22, 0, 0, Math.PI * 2); g.fillStyle = '#6a3a1a'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    g.fillStyle = '#333'; g.fillRect(-22, -18, 44, 16); g.strokeRect(-22, -18, 44, 16);
  } else if (prop === 'coins') {
    for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(-6 + k * 9, -14 - k * 3, 11, 6, 0, 0, Math.PI * 2); g.fillStyle = '#d8b24a'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
  } else if (prop === 'gpu' || prop === 'gpu2') { // a graphics card held up: shroud, two fans, glowing strip
    g.rotate(-a + Math.PI / 2 + 0.12);
    g.beginPath(); g.roundRect(-20, -44, 150, 76, 10); g.fillStyle = '#2c2f36'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    g.fillStyle = '#c8a040'; g.fillRect(-14, 32, 120, 9); g.strokeRect(-14, 32, 120, 9);
    for (const fx of [22, 88]) { circle(g, fx, -6, 28, '#1a1c20', 4); g.save(); g.translate(fx, -6); g.rotate(t * 9); g.fillStyle = '#4a4e58'; for (let k = 0; k < 7; k++) { g.rotate(Math.PI * 2 / 7); g.beginPath(); g.ellipse(12, 0, 12, 5, 0.5, 0, 7); g.fill(); } g.restore(); circle(g, fx, -6, 7, '#2c2f36', 3); }
    g.globalAlpha = 0.95; g.fillStyle = prop === 'gpu2' ? '#7af0ff' : '#ffd24a'; g.fillRect(-12, -40, 134, 7); g.fillRect(-12, 22, 134, 5); g.globalAlpha = 1;
  } else if (prop === 'napkin') {
    g.rotate(-a + Math.PI / 2 - 0.2); g.beginPath(); g.rect(-6, -60, 86, 80); g.fillStyle = '#fbfaf4'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    g.strokeStyle = '#2a4ab0'; g.lineWidth = 3; g.strokeRect(18, -40, 38, 38); for (let k = 0; k < 4; k++) { const q = 22 + k * 10; for (const [x1, y1, x2, y2] of [[q, -40, q, -50], [q, -2, q, 8], [18, -36 + k * 10, 8, -36 + k * 10], [56, -36 + k * 10, 66, -36 + k * 10]]) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); } }
  } else if (prop === 'marker') {
    g.rotate(-a + Math.PI); g.beginPath(); g.roundRect(-6, -46, 12, 50, 4); g.fillStyle = '#222'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#d8b24a'; g.fillRect(-6, -46, 12, 10);
  } else if (prop === 'pad') { // game pad held in both hands
    g.rotate(-0.1); g.beginPath(); g.ellipse(-30, -6, 30, 22, 0, 0, 7); g.ellipse(30, -6, 30, 22, 0, 0, 7); g.fillStyle = '#5a5e6a'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#5a5e6a'; g.fillRect(-30, -24, 60, 30);
    circle(g, 30, -12, 6, '#e8304a', 2); circle(g, 42, -2, 6, '#3aa0e8', 2); g.fillStyle = '#222'; g.fillRect(-40, -10, 20, 6); g.fillRect(-33, -17, 6, 20);
  } else if (prop === 'slate') { // a tiny chalkboard doing a sum
    g.rotate(-a + Math.PI / 2); g.beginPath(); g.rect(-4, -44, 70, 50); g.fillStyle = '#2a4a3a'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#8a5a2a'; g.stroke();
    g.fillStyle = '#f4f0e0'; g.font = 'bold 22px sans-serif'; g.fillText(['2+3', '7×4', '9+1', '6×6', '8-3'][Math.floor(x * 7 + t * 2.3) % 5], 4, -12);
  } else if (prop === 'shovel') { // a shovel whose blade is a little chip
    g.rotate(-a + Math.PI); g.fillStyle = '#9a6a3a'; g.fillRect(-6, -150, 12, 190); g.lineWidth = 4; g.strokeStyle = INK; g.strokeRect(-6, -150, 12, 190);
    g.beginPath(); g.roundRect(-30, -210, 60, 64, 8); g.fillStyle = '#2c2f36'; g.fill(); g.lineWidth = 5; g.stroke(); g.fillStyle = '#ffd24a'; g.fillRect(-18, -198, 36, 36);
    g.strokeStyle = '#ffd24a'; g.lineWidth = 3; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-26, -194 + k * 9); g.lineTo(-18, -194 + k * 9); g.moveTo(18, -194 + k * 9); g.lineTo(26, -194 + k * 9); g.stroke(); }
  } else if (prop === 'spade') { // an ordinary digging spade
    g.rotate(-a + Math.PI); g.fillStyle = '#8a5a2a'; g.fillRect(-6, -150, 12, 190); g.lineWidth = 4; g.strokeStyle = INK; g.strokeRect(-6, -150, 12, 190);
    g.beginPath(); g.moveTo(-26, -150); g.lineTo(26, -150); g.lineTo(20, -205); g.quadraticCurveTo(0, -222, -20, -205); g.closePath(); g.fillStyle = '#9aa0a8'; g.fill(); g.lineWidth = 5; g.stroke();
  } else if (prop === 'box') { // nothing drawn: a 3D box is carried
  } else if (prop === 'papers') {
    g.rotate(-0.15); g.beginPath(); g.rect(-30, -70, 60, 78); g.fillStyle = '#f2ecda'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    g.strokeStyle = '#777'; g.lineWidth = 2; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(-22, -58 + k * 12); g.lineTo(22, -58 + k * 12); g.stroke(); }
  }
  g.restore();
}

// ---------------------------------------------------------------- the bear (Wojtek). Same canvas and ground line as a person.
// s = {t, e, p (arm pose), blink, breath, walk, size 0.35..1 (cub..adult), sit, beret, stripe, prop, talk, huff}
const FUR = '#6e4b2c', FUR_D = '#553820', FUR_L = '#b08a5e', PAD = '#3a2a1e';
export function drawBear(g, s) {
  const { e, p, t } = s;
  const V = viewOf(s.view);
  g.clearRect(0, 0, CW, CH);
  const S = s.size ?? 1;
  const r = mulberry(Math.floor(t * 30) * 7 + 5);
  const shake = e.shake * 3;
  const cx = CW / 2 + (r() - 0.5) * shake, br = s.breath;
  const w = s.walk || { phase: 0, amt: 0 };
  const bob = Math.abs(Math.sin(w.phase)) * 8 * w.amt * S;
  const sit = s.sit ? 1 : 0;
  const hipY = GY - (sit ? 70 : 215) * S - bob;
  const torsoH = (sit ? 300 : 330) * S * (1 + br * 0.02), torsoW = 300 * S * (1 + br * 0.03);
  const lean = ((p.lean || 0) + (s.leanAdd || 0)) * D * 0.6 * V.k(0.2, 1, 1);
  const shY = hipY - torsoH * 0.86, shX = cx + Math.sin(lean) * torsoH * 0.86;
  const legW = 74 * S, armW = 64 * S, armL = 112 * S;
  // legs
  if (sit) {
    const lx = V.k(62, 30, 10), po = V.k(0, 18, 22), pp = V.k(0, 26, 30);
    for (const [ox, col] of [[-lx, FUR_D], [lx, FUR]]) {
      const lg = limb(g, cx + ox * S, hipY - 30 * S, 80 * D, 95 * S, 10 * D, 60 * S, col, legW, V.fs);
      if (V.back > 0.5) { ellipse(g, lg[0] + po * S, lg[1] - 6 * S, 34 * S, 24 * S, FUR_D, 6); continue; }
      ellipse(g, lg[0] + po * S, lg[1] - 6 * S, 36 * S, 44 * S, FUR, 6); ellipse(g, lg[0] + pp * S, lg[1] - 6 * S, 20 * S, 26 * S, PAD, 0);
    }
  } else {
    const sw = Math.sin(w.phase) * 26 * w.amt;
    const lx = V.k(52, 26, 10), toe = V.k(0, 22, 28);
    for (const [ox, sg, col] of [[-lx, -1, FUR_D], [lx, 1, FUR]]) {
      const kn = Math.max(0, Math.sin(w.phase + (sg < 0 ? Math.PI : 0))) * 30 * w.amt;
      const lg = limb(g, cx + ox * S, hipY, (sg * sw + kn * 0.5) * D, 110 * S, -kn * D, 100 * S, col, legW, V.fs);
      ellipse(g, lg[0] + toe * S, Math.min(GY - 10, lg[1] + 8 * S), V.k(40, 48, 50) * S, 20 * S, FUR_D, 6);
    }
  }
  // back arm
  const sp = V.k(torsoW * 0.3, 0, -10 * S);   // shoulders spread apart seen from the front or back
  const behind = V.back > 0.5;
  // front view carrying a crate: both arms come down the sides and the paws grip its edges
  const hold = s.prop === 'crate' ? 1 - smooth((V.b - 18) / 24) : 0;
  const pf = [lerp(p.f[0], -14, hold), lerp(p.f[1], 40, hold)], pb = [lerp(p.b[0], 14, hold), lerp(p.b[1], -40, hold)];
  let bArm = null;
  const backArm = () => { bArm = limb(g, shX - 30 * S - sp, shY + 40 * S, pb[0] * D, armL, pb[1] * D, armL * 0.95, FUR_D, armW, V.fs); drawPaw(g, bArm[0], bArm[1], bArm[2], S * 1.15, FUR_D, null); };
  const reach = (a) => behind && a > 45;   // from behind, an arm reaching forward is hidden by the body
  const armsFront = V.b < 35;  // seen from the front (or straight behind) both arms hang outside the body
  if (!armsFront && !reach(pb[0])) backArm();  // from behind: a crate and forward-reaching arms are hidden by the body
  const crate = () => {
    const cxx = shX + V.k(0, 90, 112) * S, cyy = shY + 60 * S;
    g.save(); g.translate(cxx, cyy); g.rotate(-0.06 * V.k(0, 1, 1)); g.scale(V.k(1.05, 1, 0.7), 1);
    g.fillStyle = '#9a7a4a'; g.fillRect(-92 * S, -62 * S, 184 * S, 124 * S); g.lineWidth = 7; g.strokeStyle = INK; g.strokeRect(-92 * S, -62 * S, 184 * S, 124 * S);
    g.strokeStyle = '#6a4a2a'; g.lineWidth = 4; for (const y of [-20, 22]) { g.beginPath(); g.moveTo(-90 * S, y * S); g.lineTo(90 * S, y * S); g.stroke(); }
    g.fillStyle = '#2a2a1a'; g.font = `bold ${Math.round(30 * S)}px sans-serif`; g.textAlign = 'center'; g.fillText('25 PDR', 0, 10 * S);
    g.restore();
  };
  const fArmStart = [shX + 26 * S + sp, shY + 40 * S];
  let fArmLate = null;
  const frontArm = () => { fArmLate = limb(g, fArmStart[0], fArmStart[1], pf[0] * D, armL, pf[1] * D, armL * 0.95, FUR, armW, V.fs); };
  if (behind && s.prop === 'crate') crate();
  const hideFront = !s.armBehind && reach(pf[0]);
  // torso (a soft egg) + belly patch
  g.save(); g.translate(cx, hipY); g.rotate(lean);
  g.beginPath();
  g.moveTo(-torsoW * 0.5, -torsoH * 0.1);
  g.bezierCurveTo(-torsoW * 0.62, -torsoH * 0.6, -torsoW * 0.35, -torsoH, 0, -torsoH);
  g.bezierCurveTo(torsoW * 0.4, -torsoH, torsoW * 0.62, -torsoH * 0.55, torsoW * 0.52, -torsoH * 0.08);
  g.bezierCurveTo(torsoW * 0.45, torsoH * 0.12, -torsoW * 0.45, torsoH * 0.12, -torsoW * 0.5, -torsoH * 0.1);
  g.closePath(); g.fillStyle = FUR; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  if (V.face > 0.01) { g.globalAlpha = V.face; ellipse(g, torsoW * V.k(0, 0.12, 0.2), -torsoH * 0.38, torsoW * V.k(0.34, 0.3, 0.22), torsoH * 0.34, FUR_L, 0); g.globalAlpha = 1; }
  // fur tufts
  g.strokeStyle = FUR_D; g.lineWidth = 4 * S; for (let k = 0; k < 6; k++) { const q = mulberry(k + 3); const x = (q() - 0.5) * torsoW * 0.7, y = -q() * torsoH * 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 * S, y + 14 * S); g.stroke(); }
  if (V.back > 0.01) { g.globalAlpha = V.back; circle(g, V.k(0, -torsoW * 0.36, -torsoW * 0.46), -torsoH * 0.1, 26 * S, FUR_D, 6); g.globalAlpha = 1; } // tail
  g.restore();
  if (armsFront) backArm();
  // saluting: the arm goes behind the head, only the paw shows at the brow (reads clearly in 3/4 view)
  const hR = 112 * S;
  const tilt = (s.headTilt || 0) * D + lean * 0.5;
  const hx = shX + V.k(0, 18, 26) * S, hy = shY - hR * 0.62 + br * 2.5;
  let fArmEarly = null, armMid = null;
  if (s.armBehind) {
    // elbow out in front of the snout, forearm up behind the head, paw drawn over the brow afterwards
    const P = [hx + V.k(38, 40, 30) * S, hy - 80 * S], E = [hx + hR + V.k(36, 64, 44) * S, hy + V.k(56, 40, 40) * S];
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [w, c] of [[armW + 12, INK], [armW, FUR]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(fArmStart[0], fArmStart[1]); g.lineTo(E[0], E[1]); g.lineTo(P[0], P[1]); g.stroke(); }
    fArmEarly = [P[0], P[1], Math.PI];
    armMid = [fArmStart[0] * 0.68 + E[0] * 0.32, fArmStart[1] * 0.68 + E[1] * 0.32 + 18 * S];
  }
  g.save(); g.translate(hx, hy); g.rotate(tilt);
  const fx = 26 * S;
  for (const ox of [V.k(-76, -70, -44), V.k(76, 40, -18)]) { circle(g, ox * S, -hR * 0.78, 36 * S, FUR, 7); g.globalAlpha = 1 - V.back; circle(g, ox * S, -hR * 0.78, 18 * S, FUR_L, 0); g.globalAlpha = 1; }
  circle(g, 0, 0, hR, FUR, 8);
  if (V.back > 0.01) { g.globalAlpha = V.back * 0.6; g.strokeStyle = FUR_D; g.lineWidth = 4 * S; for (let k = 0; k < 5; k++) { const q = mulberry(k + 9); const x = (q() - 0.5) * hR, y = (q() - 0.3) * hR * 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 * S, y + 14 * S); g.stroke(); } g.globalAlpha = 1; }
  const FA = V.face;
  if (s.beret) {
    g.save(); g.translate(-10 * S, -hR * 0.8); g.rotate(-0.18);
    g.beginPath(); g.ellipse(0, 0, 92 * S, 30 * S, 0, Math.PI, 0); g.quadraticCurveTo(98 * S, 10 * S, 50 * S, 12 * S); g.lineTo(-84 * S, 8 * S); g.closePath();
    g.fillStyle = '#3f4a2e'; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); if (FA > 0.01) { g.globalAlpha = FA; circle(g, V.k(0, 34, 58) * S, -8 * S, 10 * S, '#d8c07a', 4); g.globalAlpha = 1; } g.restore();
  }
  // muzzle
  const talk = s.talk || 0;
  const mo = clamp01(e.mo + talk * 0.8 + (s.huff || 0) * 0.6), mc = e.mc;
  g.globalAlpha = FA;
  if (FA > 0.01) {
  ellipse(g, V.k(0, 72, 98) * S, V.k(44, 34, 34) * S, V.k(56, 66, 66) * S, V.k(44, 50, 48) * S, FUR_L, 6);
  // eyes
  const open = Math.max(0.04, e.open * (1 - s.blink));
  for (const [ex0, sc, wk, inner] of [[V.k(-40, 8, 50), V.k(1, 0.9, 1), 1, 1], [V.k(40, 62, 72), 1, V.k(1, 1, 0.3), -1]]) {
    const ex = ex0 * S, ey = V.k(-30, -22, -22) * S - e.browY * 2;
    const rx = 15 * S * sc * wk, ry = 19 * S * sc * Math.min(1.3, open);
    if (open > 0.15) { ellipse(g, ex, ey, rx, ry, '#fff', 4); circle(g, ex + e.lookX * 5 * S, ey + 2, 8 * S * e.pupil * sc, INK, 0); circle(g, ex + e.lookX * 5 * S + 2, ey - 2, 2.4 * S, '#fff', 0); }
    else { g.beginPath(); g.moveTo(ex - rx, ey); g.quadraticCurveTo(ex, ey + 7 * S, ex + rx, ey); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); }
    const by = ey - 28 * S * sc - e.browY * 8, tb = e.brow * 7 * S;
    g.beginPath(); g.moveTo(ex - 16 * S * wk * inner, by + tb * 0.4); g.lineTo(ex + 16 * S * wk * inner, by - tb); g.lineWidth = 8 * S + 2; g.lineCap = 'round'; g.strokeStyle = '#2a1a10'; g.stroke();
  }
  // nose + mouth
  const nx = V.k(0, 122, 146) * S, ny = V.k(24, 18, 16) * S;
  ellipse(g, nx, ny, V.k(24, 20, 18) * S, V.k(16, 14, 14) * S, '#1a1210', 4);
  circle(g, nx - 4 * S, ny - 5 * S, 4 * S, '#777', 0);
  const mx = V.k(0, 98, 124) * S, my = V.k(64, 52, 50) * S, mw = 52 * S * (0.6 + e.mw * 0.5) * V.k(1.1, 1, 0.7);
  if (mo > 0.1) {
    const h = (8 + mo * 34) * S;
    g.beginPath(); g.moveTo(mx - mw / 2, my - mc * 6 * S); g.quadraticCurveTo(mx, my + mc * 8 * S - 3, mx + mw / 2, my - mc * 6 * S);
    g.quadraticCurveTo(mx, my + h, mx - mw / 2, my - mc * 6 * S); g.closePath(); g.fillStyle = '#5a1418'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    g.save(); g.clip(); g.fillStyle = '#e0626a'; g.beginPath(); g.ellipse(mx, my + h * 0.8, mw * 0.3, h * 0.35, 0, 0, 7); g.fill(); g.restore();
  } else { g.beginPath(); g.moveTo(mx - mw / 2, my - mc * 8 * S); g.quadraticCurveTo(mx, my + mc * 12 * S, mx + mw / 2, my - mc * 8 * S); g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = INK; g.stroke(); }
  g.beginPath(); g.moveTo(nx, ny + 12 * S); g.lineTo(nx + V.k(0, -6, -6) * S, ny + V.k(28, 26, 26) * S); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  g.globalAlpha = 0.3 * FA * V.k(1, 1, 0); circle(g, V.k(66, 96, 110) * S, V.k(14, 6, 6) * S, 12 * S, '#ff8a7a', 0);
  g.globalAlpha = 0.3 * FA * V.k(1, 0, 0); circle(g, -66 * S, 14 * S, 12 * S, '#ff8a7a', 0);
  }
  g.globalAlpha = 1;
  g.restore();
  if (e.sweat > 0.05) { const ph = (t * 0.9) % 1; g.globalAlpha = e.sweat; g.save(); g.translate(hx - hR * 0.6, hy - hR * 0.3 + ph * 50); g.beginPath(); g.moveTo(0, -18); g.quadraticCurveTo(13, 4, 0, 10); g.quadraticCurveTo(-13, 4, 0, -18); g.fillStyle = '#7fd4ff'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.restore(); g.globalAlpha = 1; }
  // crate held in both arms (drawn between the arms)
  if (s.prop === 'crate' && !behind) crate();
  // front arm
  if (!fArmEarly && !hideFront) frontArm();
  if (!bArm) bArm = [fArmStart[0] - 40 * S, fArmStart[1] + 60 * S, 0];
  const fArm = fArmEarly || fArmLate || [fArmStart[0], fArmStart[1] + 60 * S, 0];
  if (hideFront) { return { hand: fArm, backHand: bArm, head: [hx, hy], mouth: [hx, hy] }; }
  drawPaw(g, fArm[0], fArm[1], fArm[2], S * (fArmEarly ? 1.3 : 1.2), FUR, fArmEarly ? '#4a3424' : null);
  if (false && s.stripe && armMid) { const [mx2, my2] = armMid; for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(mx2 - 22 * S, my2 - 20 * S + k * 12 * S); g.lineTo(mx2, my2 - 6 * S + k * 12 * S); g.lineTo(mx2 + 22 * S, my2 - 20 * S + k * 12 * S); g.lineWidth = 7 * S + 2; g.strokeStyle = '#f0e2a8'; g.stroke(); } }
  if (s.stripe && !fArmEarly) { const mx2 = (fArmStart[0] + fArm[0]) / 2, my2 = (fArmStart[1] + fArm[1]) / 2; for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(mx2 - 22 * S, my2 - 20 * S + k * 12 * S); g.lineTo(mx2, my2 - 6 * S + k * 12 * S); g.lineTo(mx2 + 22 * S, my2 - 20 * S + k * 12 * S); g.lineWidth = 7 * S + 2; g.strokeStyle = '#f0e2a8'; g.stroke(); } }
  if (s.prop && s.prop !== 'crate') drawProp(g, s.prop, fArm[0], fArm[1], fArm[2], t);
  return { hand: fArm, backHand: bArm, head: [hx, hy], mouth: [hx + V.k(0, 98, 124) * S, hy + V.k(64, 52, 50) * S] };
}

// ---------------------------------------------------------------- bats
// cell is 256 x 256. state: {flap 0..1 (wing angle), hang (upside down), eyes: 'sleep'|'open'|'wide'|'smirk'|'panic', bomb, timer 0..1, frost, zzz, t}
export function drawBat(g, x0, y0, S, st) {
  const k = S / 256;
  g.save(); g.translate(x0 + S / 2, y0 + S / 2); g.scale(k, k);
  if (st.hang) g.rotate(Math.PI);
  const body = st.frost ? '#5a5a78' : '#4a3a52', belly = st.frost ? '#9aa0bf' : '#7d6a80', wingC = st.frost ? '#3e3e58' : '#2f2436';
  g.lineJoin = 'round'; g.lineCap = 'round';
  // wings
  const a = st.wrap ? 0 : lerp(-0.9, 0.75, st.flap ?? 0.5);
  for (const sd of [-1, 1]) {
    g.save(); g.translate(sd * 26, -8); g.scale(sd, 1); g.rotate(-a);
    g.beginPath();
    if (st.wrap) { // wrapped around the body like a cloak
      g.moveTo(0, -30); g.quadraticCurveTo(40, -10, 24, 62); g.quadraticCurveTo(0, 70, -14, 50); g.closePath();
    } else {
      g.moveTo(0, -10); g.lineTo(46, -40); g.lineTo(100, -30); g.lineTo(118, 6);
      g.quadraticCurveTo(100, 0, 92, 22); g.quadraticCurveTo(76, 10, 64, 34); g.quadraticCurveTo(46, 20, 30, 40); g.lineTo(0, 22); g.closePath();
    }
    g.fillStyle = wingC; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    if (!st.wrap) { g.beginPath(); g.moveTo(46, -40); g.lineTo(64, 34); g.moveTo(100, -30); g.lineTo(92, 22); g.lineWidth = 4; g.stroke(); }
    g.restore();
  }
  // ears
  for (const sd of [-1, 1]) {
    g.beginPath(); g.moveTo(sd * 14, -54); g.lineTo(sd * 40, -104); g.lineTo(sd * 46, -44); g.closePath();
    g.fillStyle = body; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(sd * 22, -56); g.lineTo(sd * 38, -88); g.lineTo(sd * 40, -52); g.closePath(); g.fillStyle = '#d98ca0'; g.fill();
  }
  // body + head
  ellipse(g, 0, 18, 40, 50, body, 7);
  ellipse(g, 0, 26, 25, 32, belly, 0);
  circle(g, 0, -34, 44, body, 7);
  // eyes
  const eyes = st.eyes || 'open';
  for (const sd of [-1, 1]) {
    const ex2 = sd * 17, ey2 = -38;
    if (eyes === 'sleep') { g.beginPath(); g.arc(ex2, ey2 - 2, 10, 0.2, Math.PI - 0.2); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); continue; }
    const big = eyes === 'wide' || eyes === 'panic' ? 1.35 : 1;
    ellipse(g, ex2, ey2, 13 * big, 16 * big, '#fff', 5);
    const pr = eyes === 'panic' ? 3.5 : eyes === 'wide' ? 5.5 : 6.5;
    const jit = eyes === 'panic' ? Math.sin((st.t || 0) * 70 + sd) * 2 : 0;
    circle(g, ex2 + 2 * sd * 0 + 2 + jit, ey2 + 2, pr, INK, 0);
    if (eyes === 'smirk') { g.fillStyle = body; g.fillRect(ex2 - 15, ey2 - 20, 30, 15); g.beginPath(); g.moveTo(ex2 - 14, ey2 - 5 + sd * 2); g.lineTo(ex2 + 14, ey2 - 5 - sd * 2); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); }
  }
  // mouth
  g.beginPath();
  if (eyes === 'smirk') { g.moveTo(-14, -16); g.quadraticCurveTo(4, -4, 18, -20); }
  else if (eyes === 'panic' || eyes === 'wide') { g.ellipse(0, -14, 9, 8, 0, 0, Math.PI * 2); }
  else if (eyes === 'sleep') { g.moveTo(-8, -15); g.quadraticCurveTo(0, -11, 8, -15); }
  else { g.moveTo(-12, -17); g.quadraticCurveTo(0, -7, 12, -17); }
  g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  if (eyes === 'panic' || eyes === 'wide') { g.fillStyle = '#5a1418'; g.fill(); }
  // fangs
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-6, -14); g.lineTo(-3, -6); g.lineTo(0, -14); g.fill(); g.beginPath(); g.moveTo(3, -14); g.lineTo(6, -6); g.lineTo(9, -14); g.fill();
  // feet
  for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 14, 64); g.lineTo(sd * 18, 80); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); }
  // the bomb: a little grey capsule strapped to the belly, red band, timer dial
  if (st.bomb) {
    g.save(); g.translate(0, 34);
    g.fillStyle = '#5a3a22'; g.fillRect(-42, -6, 84, 9); g.lineWidth = 3; g.strokeStyle = INK; g.strokeRect(-42, -6, 84, 9);
    g.beginPath(); g.roundRect(-14, -16, 28, 52, 13); g.fillStyle = '#9aa2a8'; g.fill(); g.lineWidth = 5; g.stroke();
    g.fillStyle = '#c62828'; g.fillRect(-13, 14, 26, 7);
    if (st.timer != null) {
      circle(g, 0, -1, 9, '#fff', 3);
      const ang = st.timer * Math.PI * 2;
      g.beginPath(); g.moveTo(0, -1); g.lineTo(Math.sin(ang) * 7, -1 - Math.cos(ang) * 7); g.lineWidth = 2.5; g.strokeStyle = '#c00'; g.stroke();
    }
    g.restore();
  }
  // frost sparkle + Zzz (drawn upright even when hanging)
  g.restore();
  g.save(); g.translate(x0 + S / 2, y0 + S / 2); g.scale(k, k);
  if (st.frost) { g.fillStyle = 'rgba(230,245,255,0.9)'; for (let i = 0; i < 9; i++) { const q = mulberry(i + 40); g.fillRect((q() - 0.5) * 120, (q() - 0.5) * 140, 4, 4); } }
  if (st.zzz) {
    g.font = '900 34px Inter'; g.lineWidth = 6; g.strokeStyle = INK; g.fillStyle = '#fff';
    const ph = ((st.t || 0) * 0.6) % 1;
    ['z', 'Z'].forEach((c, i) => { const p2 = (ph + i * 0.5) % 1; g.globalAlpha = Math.sin(p2 * Math.PI); g.strokeText(c, 46 + p2 * 30, -40 - p2 * 60 - i * 6); g.fillText(c, 46 + p2 * 30, -40 - p2 * 60 - i * 6); });
    g.globalAlpha = 1;
  }
  g.restore();
}

// ---------------------------------------------------------------- puppet mesh (a person)
// the scene's sun direction (world), set by the world each frame for the 2.5D shading
const SUN = new THREE.Vector3(-0.4, 0.6, 0.7).normalize();
export function setPuppetLight(v) { SUN.copy(v).normalize(); }
export function makePerson(kind, seed = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = CW; canvas.height = CH;
  const g = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const geo = new THREE.PlaneGeometry(CW / PX, CH / PX);
  geo.translate(0, CH / PX / 2 - (CH - GY) / PX, 0);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, toneMapped: false });
  // 2.5D: a soft height map from the drawing (each part between ink lines bulges), lit by the scene's sun
  const hc = document.createElement('canvas'); hc.width = CW / 2; hc.height = CH / 2;
  const hg = hc.getContext('2d');
  const htex = new THREE.CanvasTexture(hc); htex.generateMipmaps = false; htex.minFilter = THREE.LinearFilter;
  const U = { hMap: { value: htex }, hTex: { value: new THREE.Vector2(2 / hc.width, 2 / hc.height) }, lightL: { value: new THREE.Vector3(-0.4, 0.6, 0.7).normalize() }, bump: { value: 4.0 } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = 'uniform sampler2D hMap; uniform vec2 hTex; uniform vec3 lightL; uniform float bump;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        float hC = texture2D(hMap, vMapUv).r;
        vec2 gr = vec2(0.0);   // Sobel-style gradient over a wider ring: smooth, no 8-bit contour steps
        for (int i = 0; i < 8; i++) { float a = float(i) * 0.7853982; vec2 d = vec2(cos(a), sin(a));
          for (int k = 1; k <= 2; k++) { float h = texture2D(hMap, vMapUv + d * hTex * float(k) * 1.6).r; gr += d * h / float(k); } }
        vec3 n = normalize(vec3(-gr * bump, 1.0));
        float lum = dot(sampledDiffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        float ink = 1.0 - smoothstep(0.09, 0.2, lum);
        float dif = dot(n, lightL) - lightL.z;              // 0 on flat areas: the drawn colours stay as designed
        float ao = mix(0.62, 1.0, smoothstep(0.08, 0.75, hC)); // soft creases next to the ink lines
        float spec = pow(max(dot(reflect(-lightL, n), vec3(0.0, 0.0, 1.0)), 0.0), 18.0) * 0.2;
        float shade = (1.0 + 0.95 * dif) * ao;
                diffuseColor.rgb = mix(diffuseColor.rgb * shade + spec * (1.0 - ink) * (1.0 - step(0.999, n.z)), diffuseColor.rgb, ink);
      }`);
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
  mesh.name = kind;
  // soft contact shadow under the feet
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: 0.55 }));
  blob.rotation.x = -Math.PI / 2; blob.scale.set(1, 0.55, 1); blob.position.y = 0.012;
  blob.userData.noOcclude = true;
  const root = new THREE.Group();
  root.add(mesh, blob);
  root.name = kind;
  let anchors = null;
  return {
    root, mesh,
    // pose for time t. o = {pos, yaw (world facing), expr, pose, talk, walk, glint, tint, ...}
    update(t, cam, o) {
      root.position.copy(o.pos);
      root.visible = o.visible !== false;
      if (!root.visible) return;
      // turn the plane to the camera (vertical axis only), flip so the drawn character faces its world direction
      const dx = cam.x - o.pos.x, dz = cam.z - o.pos.z;
      const camYaw = Math.atan2(dx, dz);
      mesh.rotation.y = camYaw;
      const fwx = Math.sin(o.yaw), fwz = Math.cos(o.yaw);
      const rightX = Math.cos(camYaw), rightZ = -Math.sin(camYaw); // the plane's +x in world
      const side = fwx * rightX + fwz * rightZ;
      mesh.scale.x = o.face ?? (side >= 0 ? 1 : -1);
      const toCam = (fwx * dx + fwz * dz) / (Math.hypot(dx, dz) || 1);
      const view = o.view ?? Math.min(o.maxView ?? 180, Math.acos(Math.max(-1, Math.min(1, toCam))) / D);   // 0 front .. 180 back; maxView cheats a face toward the camera
      const breathRate = o.pant ? 0.55 : 3.4;
      const st = {
        kind, t, e: o.expr, p: o.pose, blink: blinkAt(seed, t), talk: o.talk || 0,
        breath: Math.sin((t / breathRate) * Math.PI * 2 + seed), walk: o.walk, glint: o.glint, capSmoke: o.capSmoke,
        headTilt: o.headTilt, leanAdd: o.leanAdd, crouch: o.crouch, torch: o.torch, prop: o.prop,
        size: o.size, sit: o.sit, beret: o.beret, stripe: o.stripe, huff: o.huff, armBehind: o.armBehind, view,
      };
      anchors = kind === 'bear' ? drawBear(g, st) : drawPerson(g, st);
      root.scale.setScalar(o.scale || 1);
      tex.needsUpdate = true;
      // height map: ink -> 0, fills -> 1, blurred into soft domes
      hg.filter = 'none'; hg.fillStyle = '#000'; hg.fillRect(0, 0, hc.width, hc.height);
      hg.globalCompositeOperation = 'lighter';
      for (const [bl, al] of [[4, 0.25], [14, 0.3], [40, 0.45]]) { hg.globalAlpha = al; hg.filter = `grayscale(1) brightness(6) contrast(4) blur(${bl}px)`; hg.drawImage(canvas, 0, 0, hc.width, hc.height); }
      hg.filter = 'none'; hg.globalAlpha = 1; hg.globalCompositeOperation = 'source-over';
      htex.needsUpdate = true;
      // the sun in the plane's own frame (x follows the mirror flip); kept in front so faces never go black
      const sx = mesh.scale.x, rx = Math.cos(camYaw) * sx, rz = -Math.sin(camYaw) * sx;
      const L = U.lightL.value.set(SUN.x * rx + SUN.z * rz, SUN.y, SUN.x * Math.sin(camYaw) + SUN.z * Math.cos(camYaw));
      { let lx = L.x, ly = L.y; const m = Math.hypot(lx, ly); if (m < 0.2) { lx = -0.5; ly = 0.85; } else { lx /= m; ly /= m; } L.set(lx * 0.8, ly * 0.8, 0.6).normalize(); } // a raking key light so the volume reads
      mat.color.copy(o.tint || WHITE);
    },
    // canvas point -> world point (for things held in hands, the head mirror, etc.)
    world(cx, cy) {
      const lx = (cx - CW / 2) / PX * mesh.scale.x, ly = (GY - cy) / PX;
      mesh.updateMatrixWorld(true);
      return mesh.localToWorld(new THREE.Vector3(lx, ly, 0.01));
    },
    get anchors() { return anchors; },
  };
}
const WHITE = new THREE.Color(1, 1, 1);
let _blob = null;
function blobTex() {
  if (_blob) return _blob;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,0.9)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  _blob = new THREE.CanvasTexture(c);
  return _blob;
}

// ---------------------------------------------------------------- a single hero bat (own canvas, camera-facing)
export function makeHeroBat(size = 0.42) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  mesh.castShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
  return {
    mesh,
    update(t, cam, o) {
      mesh.visible = o.visible !== false;
      if (!mesh.visible) return;
      mesh.position.copy(o.pos);
      mesh.quaternion.copy(cam.quaternion); // fully camera-facing
      if (o.roll) mesh.rotateZ(o.roll);
      g.clearRect(0, 0, 256, 256);
      drawBat(g, 0, 0, 256, { ...o, t });
      tex.needsUpdate = true;
      mat.color.copy(o.tint || WHITE);
    },
  };
}

// ---------------------------------------------------------------- crowds of bats: one Points draw call over an atlas
// atlas cells (4 x 4 of 256 px): 0-7 flight frames, 8 hang+sleep+frost, 9 hang+sleep, 10 hang+open, 11 hang+smirk, 12 fly+bomb (flap .2), 13 fly+bomb (flap .8), 14 silhouette flap up, 15 silhouette flap down
let ATLAS = null;
export function batAtlas() {
  if (ATLAS) return ATLAS;
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d');
  const cells = [];
  for (let i = 0; i < 8; i++) cells.push({ flap: 0.5 + 0.5 * Math.sin((i / 8) * Math.PI * 2), eyes: 'open', bomb: true });
  cells.push({ hang: true, wrap: true, eyes: 'sleep', bomb: true, frost: true }, { hang: true, wrap: true, eyes: 'sleep', bomb: true }, { hang: true, wrap: true, eyes: 'open', bomb: true }, { hang: true, wrap: true, eyes: 'smirk', bomb: true });
  cells.push({ flap: 0.2, eyes: 'wide', bomb: true }, { flap: 0.8, eyes: 'wide', bomb: true });
  cells.forEach((st, i) => drawBat(g, (i % 4) * 256, Math.floor(i / 4) * 256, 256, st));
  // silhouettes for the far swarm
  for (const [i, fl] of [[14, 1], [15, 0]]) {
    const x = (i % 4) * 256, y = Math.floor(i / 4) * 256;
    const tmp = document.createElement('canvas'); tmp.width = tmp.height = 256;
    drawBat(tmp.getContext('2d'), 0, 0, 256, { flap: fl, eyes: 'open' });
    g.drawImage(tmp, x, y);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#1a1418'; g.fillRect(x, y, 256, 256); g.globalCompositeOperation = 'source-over';
  }
  ATLAS = new THREE.CanvasTexture(c);
  ATLAS.colorSpace = THREE.SRGBColorSpace;
  ATLAS.generateMipmaps = true;
  return ATLAS;
}
export function makeBatCloud(n, atlas = null) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('frame', new THREE.BufferAttribute(new Float32Array(n), 1));
  geo.setAttribute('size', new THREE.BufferAttribute(new Float32Array(n), 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: atlas || batAtlas() }, scale: { value: 1000 }, tint: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: `attribute float frame; attribute float size; varying float vF; uniform float scale;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = size * scale / max(0.05,-mv.z); vF = frame; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 tint; varying float vF;
      void main(){ float f = floor(vF + 0.5); float c = mod(f, 4.0), r = floor(f / 4.0);
        vec2 uv = vec2((c + gl_PointCoord.x) / 4.0, 1.0 - (r + gl_PointCoord.y) / 4.0);
        vec4 col = texture2D(map, uv); if (col.a < 0.45) discard; gl_FragColor = vec4(col.rgb * tint, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.userData.noOcclude = true;
  return {
    pts,
    // fill(i, pos, frame, sizeMetres)
    set(i, p, frame, size) { const a = geo.attributes; a.position.setXYZ(i, p.x, p.y, p.z); a.frame.setX(i, frame); a.size.setX(i, size); },
    hideFrom(k) { for (let i = k; i < n; i++) geo.attributes.size.setX(i, 0); },
    commit(cam, H) {
      for (const a of ['position', 'frame', 'size']) geo.attributes[a].needsUpdate = true;
      mat.uniforms.scale.value = H / 2 / Math.tan((cam.fov * Math.PI) / 360);
    },
    mat,
  };
}

// ---------------------------------------------------------------- rats (Exploding Rats)
// cell 256 x 256, rat lying on its side, head to the right, resting on y = 200.
// st: {pose: 'dead'|'alive'|'hang', eyes: 'x'|'wink'|'open'|'sly', belly: 'none'|'open'|'stitch', stitch 0..1, putty 0..1,
//      fuse, spark, needle 0..1 (a hand sewing), soot, sniff, t}
export function drawRat(g, x0, y0, S, st) {
  const k = S / 256, t = st.t || 0;
  g.save(); g.translate(x0, y0); g.scale(k, k);
  g.lineJoin = 'round'; g.lineCap = 'round';
  const fur = st.soot ? '#4a4440' : '#8c8078', furD = st.soot ? '#3a3430' : '#6e625a', bel = st.soot ? '#6a625c' : '#cdbcaa';
  if (st.pose === 'hang') { g.translate(128, 40); g.rotate(Math.PI / 2 + Math.sin(t * 5) * 0.12); g.translate(-30, -150); }
  if (st.pose === 'alive') {
    // standing on four legs, sniffing
    const sn = Math.sin(t * 18 + (st.ph || 0)) * (st.sniff ?? 1);
    g.beginPath(); g.moveTo(52, 170); g.bezierCurveTo(10, 160, 6, 120, 30, 110); g.lineWidth = 10; g.strokeStyle = INK; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#e8a0a8'; g.stroke();
    for (const lx of [80, 150]) { g.beginPath(); g.moveTo(lx, 175); g.lineTo(lx + 4, 200); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); g.lineWidth = 4; g.strokeStyle = '#e8a0a8'; g.stroke(); }
    ellipse(g, 110, 150, 66, 40, fur, 7);
    ellipse(g, 110, 168, 44, 16, bel, 0);
    g.save(); g.translate(176, 136); g.rotate(sn * 0.05);
    g.beginPath(); g.moveTo(-20, -30); g.quadraticCurveTo(40, -24, 58 + sn * 2, 8); g.quadraticCurveTo(20, 26, -24, 24); g.closePath(); g.fillStyle = fur; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    circle(g, -4, -30, 18, fur, 6); circle(g, -4, -30, 9, '#e8a0a8', 0);
    circle(g, 22, -6, 6, INK, 0); circle(g, 24, -8, 2, '#fff', 0);
    circle(g, 60 + sn * 2, 6, 6, '#e8848e', 3);
    g.lineWidth = 2; g.strokeStyle = INK; for (const a of [-0.25, 0, 0.25]) { g.beginPath(); g.moveTo(52, 10); g.lineTo(52 + Math.cos(a + sn * 0.2) * 40, 10 + Math.sin(a + sn * 0.2) * 40); g.stroke(); }
    g.restore(); g.restore(); return;
  }
  // tail
  g.beginPath(); g.moveTo(56, 168); g.bezierCurveTo(10, 176, 4, 130, 30, 120); g.bezierCurveTo(50, 110, 36, 90, 18, 96);
  g.lineWidth = 10; g.strokeStyle = INK; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#e8a0a8'; g.stroke();
  // stiff legs in the air
  for (const [lx, a] of [[86, -0.35], [104, -0.1], [150, 0.1], [168, 0.35]]) { g.beginPath(); g.moveTo(lx, 150); g.lineTo(lx + Math.sin(a) * 30, 150 - Math.cos(a) * 36); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); g.lineWidth = 4; g.strokeStyle = '#e8a0a8'; g.stroke(); }
  // body (on its side / back), bulging when stuffed
  const bulge = 1 + (st.putty || 0) * 0.08 + (st.belly === 'stitch' ? 0.08 : 0);
  ellipse(g, 120, 172, 70 * bulge, 32 * bulge, fur, 7);
  ellipse(g, 120, 162, 52 * bulge, 15 * bulge, bel, 0);
  // the belly cut: open (with a grey block of explosive sliding in) or stitched
  if (st.belly === 'open' || st.belly === 'stitch') {
    const open = st.belly === 'open' ? 1 : 1 - (st.stitch || 0);
    if (open > 0.02) { ellipse(g, 120, 160, 40, 9 * open, '#3a1418', 4); }
    if ((st.putty || 0) > 0) {
      const py = lerp(110, 160, st.putty);
      g.save(); g.beginPath(); g.rect(60, 60, 130, py > 150 ? 102 : 140); g.clip();
      g.fillStyle = '#d8d2b0'; g.beginPath(); g.roundRect(92, py - 30, 56, 30, 6); g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
      g.font = '900 16px Inter'; g.fillStyle = '#7a2a24'; g.fillText('P.E.', 104, py - 9);
      g.restore();
    }
    const nS = Math.floor((st.stitch || 0) * 7 + 0.001);
    g.lineWidth = 3.5; g.strokeStyle = INK;
    if (st.belly === 'stitch') { g.beginPath(); g.moveTo(82, 160); g.lineTo(82 + 76 * Math.min(1, (st.stitch || 0) * 1.05), 160); g.stroke(); }
    for (let i = 0; i < nS; i++) { const x = 86 + i * 11; g.beginPath(); g.moveTo(x - 4, 152); g.lineTo(x + 4, 168); g.stroke(); }
  }
  // head
  g.beginPath(); g.moveTo(170, 150); g.quadraticCurveTo(236, 156, 244, 186); g.quadraticCurveTo(210, 204, 168, 196); g.closePath(); g.fillStyle = fur; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
  circle(g, 180, 148, 20, furD, 6); circle(g, 180, 148, 10, '#e8a0a8', 0);
  circle(g, 244, 186, 7, '#e8848e', 3);
  g.lineWidth = 2; g.strokeStyle = INK; for (const a of [-0.3, 0, 0.3]) { g.beginPath(); g.moveTo(236, 186); g.lineTo(236 + Math.cos(a) * 34, 186 + Math.sin(a) * 34); g.stroke(); }
  // teeth
  g.fillStyle = '#fff'; g.fillRect(228, 194, 7, 9); g.lineWidth = 2; g.strokeRect(228, 194, 7, 9);
  // eye
  const eyes = st.eyes || 'x';
  if (eyes === 'x') { g.lineWidth = 5; g.strokeStyle = INK; g.beginPath(); g.moveTo(198, 166); g.lineTo(212, 180); g.moveTo(212, 166); g.lineTo(198, 180); g.stroke(); }
  else {
    const w = st.wink ?? 1; // 0 = x-eye closed line, 1 = sly open
    ellipse(g, 205, 172, 11, 12 * Math.max(0.1, w), '#fff', 4);
    if (w > 0.3) { circle(g, 208, 174, 5, INK, 0); g.fillStyle = fur; g.fillRect(193, 158, 26, 9 * (eyes === 'sly' ? 1 : 0.3)); g.beginPath(); g.moveTo(194, 166); g.lineTo(218, 163); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); }
    // smirk
    g.beginPath(); g.moveTo(214, 196); g.quadraticCurveTo(226, 200, 236, 192); g.lineWidth = 4; g.stroke();
  }
  // a fuse out of the mouth
  if (st.fuse) {
    g.beginPath(); g.moveTo(238, 196); g.quadraticCurveTo(254, 214, 246, 236); g.lineWidth = 6; g.strokeStyle = '#2a2a2a'; g.stroke();
    if (st.spark) { const fl = 0.6 + 0.4 * Math.sin(t * 40); g.fillStyle = `rgba(255,${Math.round(180 + 60 * fl)},60,0.95)`; for (let i = 0; i < 6; i++) { const a = i + t * 9; g.beginPath(); g.moveTo(246, 236); g.lineTo(246 + Math.cos(a) * 16 * fl, 236 + Math.sin(a) * 16 * fl); g.lineWidth = 3; g.strokeStyle = g.fillStyle; g.stroke(); } }
  }
  // a hand with a needle, sewing the belly shut
  if (st.needle > 0 && st.needle < 1) {
    const x = 84 + st.needle * 72, bob = Math.sin(st.needle * 7 * Math.PI * 2) * 14;
    g.beginPath(); g.moveTo(x, 150 + bob); g.lineTo(x + 20, 110 + bob); g.lineWidth = 3; g.strokeStyle = '#bbb'; g.stroke();
    g.beginPath(); g.moveTo(x + 20, 110 + bob); g.quadraticCurveTo(x + 60, 70, x + 40, 30); g.lineWidth = 2; g.strokeStyle = '#7a2a24'; g.stroke();
    ellipse(g, x + 30, 96 + bob, 24, 16, '#f2d6c0', 5, -0.6);
    g.fillStyle = '#6e5238'; g.beginPath(); g.moveTo(x + 40, 84 + bob); g.lineTo(x + 90, 40 + bob); g.lineTo(x + 110, 60 + bob); g.lineTo(x + 52, 104 + bob); g.closePath(); g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  }
  g.restore();
}
// a single hero rat: vertical plane turning about Y to face the camera, resting on its base line
export function makeHeroRat(size = 0.34) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const g = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, toneMapped: false });
  const geo = new THREE.PlaneGeometry(size, size);
  geo.translate(0, size * (0.5 - 200 / 256) * -1 + 0, 0); // canvas y=200 -> local y=0
  geo.translate(0, -size * 0.0, 0);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
  mesh.userData.noOcclude = true;
  return {
    mesh,
    update(t, cam, o) {
      mesh.visible = o.visible !== false;
      if (!mesh.visible) return;
      mesh.position.copy(o.pos);
      mesh.rotation.set(0, Math.atan2(cam.position.x - o.pos.x, cam.position.z - o.pos.z), 0);
      mesh.scale.set(o.flip ? -1 : 1, 1, 1);
      if (o.roll) mesh.rotateZ(o.roll);
      g.clearRect(0, 0, 512, 512);
      drawRat(g, 0, 0, 512, { ...o, t });
      tex.needsUpdate = true;
      mat.color.copy(o.tint || WHITE);
    },
  };
}
// atlas: 0-5 dead rats (stitched, some with fuses), 6-7 live rats (sniff frames), 8-9 dead hanging, rest dead variants
let RATLAS = null;
export function ratAtlas() {
  if (RATLAS) return RATLAS;
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d');
  const cells = [
    { belly: 'stitch', stitch: 1, fuse: true }, { belly: 'stitch', stitch: 1 }, { belly: 'stitch', stitch: 1, fuse: true, flipX: true }, { belly: 'stitch', stitch: 1, flipX: true },
    { belly: 'stitch', stitch: 1, rot: 0.4 }, { belly: 'stitch', stitch: 1, fuse: true, rot: -0.35 },
    { pose: 'alive', t: 0 }, { pose: 'alive', t: 0.09 },
    { pose: 'hang', belly: 'stitch', stitch: 1, fuse: true }, { pose: 'hang', belly: 'stitch', stitch: 1 },
    { pose: 'alive', t: 0.2, flipX: true }, { pose: 'alive', t: 0.3, flipX: true },
    { soot: 1 }, { soot: 1, flipX: true }, { belly: 'stitch', stitch: 1, rot: 1.2 }, { belly: 'stitch', stitch: 1, rot: -1.1, flipX: true },
  ];
  cells.forEach((st, i) => {
    const x = (i % 4) * 256, y = Math.floor(i / 4) * 256;
    g.save(); g.translate(x + 128, y + 128); if (st.flipX) g.scale(-1, 1); if (st.rot) g.rotate(st.rot); g.translate(-128, -150);
    drawRat(g, 0, 0, 256, st); g.restore();
  });
  RATLAS = new THREE.CanvasTexture(c);
  RATLAS.colorSpace = THREE.SRGBColorSpace;
  return RATLAS;
}
export const makeRatCloud = (n) => makeBatCloud(n, ratAtlas());
export { CW, CH, GY, INK };
