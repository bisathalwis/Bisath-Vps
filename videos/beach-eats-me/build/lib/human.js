// Stylised 3D look-alike humans (animated-film style, never photoreal).
// A sculpted head (displaced sphere: brow, sockets, cheekbones, nose, lips, chin), real 3D eyes with
// blinking lids and look-at, 3D brows, hair cap + instanced tufts, beards, a painted face layer for the
// mouth (smile / talk / smirk), a lathe torso with knit or suit cloth, and hands with five jointed fingers.
// Likeness comes from the preset: head proportions, nose, hairline, hair colour/volume, beard, outfit.
import * as THREE from 'three';
import { canvasTex, mulberry, clamp, lerp, smooth } from './core.js';

const DOWN = new THREE.Vector3(0, -1, 0);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion();
const C = (c) => new THREE.Color(c);

// ---------------------------------------------------------------- presets (likeness)
// face: long = head height ratio, width, jaw (1 = square, <1 = tapered), chin (forward/size),
// cheek (cheekbone size), nose {len, width, tip, bridge}, brow (ridge), ears.
// hair: style 'swept' | 'fringe' (bald crown, side band) | 'bald' | 'short' | 'bob'; vol = height on top.
export const PRESETS = {
  reed: {
    height: 1.82, build: 0.92, skin: '#e9c0a6', eye: '#5d8aa8',
    face: { long: 1.26, width: 0.86, jaw: 0.68, chin: 0.8, cheek: 0.55, brow: 0.8, nose: { len: 1.15, width: 0.9, tip: 0.8, bridge: 1.0 }, lips: 0.8, ears: 1.0, smileLines: 0.7 },
    hair: { style: 'swept', color: '#6e5a46', grey: 0.0, vol: 1.0, hairline: 0.5 }, brows: '#5b4a3a',
    beard: null,
    outfit: { kind: 'sweater', top: '#8c8e90', shirt: '#a8c5e6', pants: '#3b4456', shoes: '#4a3020' },
  },
  marc: {
    age: 0.3, height: 1.78, build: 1.0, skin: '#dca07c', eye: '#5a5a40',
    face: { long: 1.16, width: 0.92, jaw: 0.8, chin: 0.95, cheek: 0.8, brow: 1.0, nose: { len: 1.1, width: 1.0, tip: 1.0, bridge: 1.1 }, lips: 0.9, ears: 1.1, smileLines: 1.0 },
    hair: { style: 'fringe', color: '#4e4842', grey: 0.15, vol: 0.4, hairline: 0.0 }, brows: '#3e3630',
    beard: null,
    outfit: { kind: 'blazer', top: '#3e3c3c', shirt: '#eef2f8', stripe: '#9fb4d4', pants: '#2c2e36', shoes: '#2a1e16' },
  },
  antioco: {
    age: 0.6, height: 1.76, build: 1.08, skin: '#e6b89c', eye: '#5a6a72',
    face: { long: 1.14, width: 1.0, jaw: 1.0, chin: 0.9, cheek: 0.9, brow: 1.1, nose: { len: 1.05, width: 1.1, tip: 1.1, bridge: 1.0 }, lips: 0.8, ears: 1.0, smileLines: 0.9 },
    hair: { style: 'bald', color: '#8a8480', grey: 0.6, vol: 0.2, hairline: 0.0 }, brows: '#6a625a',
    beard: { style: 'full', color: '#b2aca4' },
    outfit: { kind: 'suit', top: '#24262e', shirt: '#2e3e72', pattern: '#8aa0d8', pants: '#24262e', shoes: '#18120e' },
  },
  // generic (made-up) people
  customer: {
    height: 1.74, build: 1.15, skin: '#c98e6a', eye: '#4a3a2a',
    face: { long: 1.08, width: 1.05, jaw: 1.0, chin: 0.8, cheek: 1.0, brow: 1.0, nose: { len: 1.0, width: 1.2, tip: 1.2, bridge: 0.9 }, lips: 1.0, ears: 1.0, smileLines: 0.6 },
    hair: { style: 'short', color: '#2a1e16', grey: 0, vol: 0.6, hairline: 0.2 }, brows: '#241a12',
    beard: null, outfit: { kind: 'tee', top: '#e0663a', pants: '#3a4a6a', shoes: '#eeeeee' },
  },
  cofounder2: null,
  // made-up extras (office team, a family, a film crew): varied looks, no real people
  wA: { height: 1.66, build: 0.86, skin: '#f2c9ae', eye: '#3e6a4a',
    face: { long: 1.12, width: 0.88, jaw: 0.62, chin: 0.78, cheek: 0.8, brow: 0.6, nose: { len: 0.9, width: 0.8, tip: 0.8, bridge: 0.8 }, lips: 1.1, ears: 0.9, smileLines: 0.3 },
    hair: { style: 'bob', color: '#7a4a2a', grey: 0, vol: 1.0, hairline: 0.4 }, brows: '#5a3a22', beard: null,
    outfit: { kind: 'sweater', top: '#e86a8a', shirt: '#fff4e8', pants: '#3a3e5a', shoes: '#4a2a1a' } },
  wB: { height: 1.63, build: 0.84, skin: '#a8714e', eye: '#3a2618',
    face: { long: 1.1, width: 0.9, jaw: 0.64, chin: 0.8, cheek: 0.9, brow: 0.6, nose: { len: 0.9, width: 1.0, tip: 0.9, bridge: 0.8 }, lips: 1.2, ears: 0.9, smileLines: 0.3 },
    hair: { style: 'bob', color: '#1e1612', grey: 0, vol: 1.15, hairline: 0.5 }, brows: '#1a120c', beard: null,
    outfit: { kind: 'tee', top: '#2fb5a0', pants: '#2c3450', shoes: '#f0f0f0' } },
  wC: { height: 1.7, build: 0.86, skin: '#f6d6c0', eye: '#4a6aa8',
    face: { long: 1.14, width: 0.86, jaw: 0.6, chin: 0.8, cheek: 0.75, brow: 0.6, nose: { len: 0.95, width: 0.8, tip: 0.8, bridge: 0.9 }, lips: 1.1, ears: 0.9, smileLines: 0.3 },
    hair: { style: 'bob', color: '#e8c27a', grey: 0, vol: 1.0, hairline: 0.4 }, brows: '#a8844e', beard: null,
    outfit: { kind: 'blazer', top: '#1e2a44', shirt: '#f4f4f8', stripe: '#f4f4f8', pants: '#1e2a44', shoes: '#141414' } },
  mA: { height: 1.8, build: 1.0, skin: '#e8b898', eye: '#4a6a8a',
    face: { long: 1.12, width: 0.98, jaw: 0.9, chin: 0.9, cheek: 0.8, brow: 1.0, nose: { len: 1.0, width: 1.0, tip: 1.0, bridge: 1.0 }, lips: 0.9, ears: 1.0, smileLines: 0.5 },
    hair: { style: 'short', color: '#d8b060', grey: 0, vol: 1.0, hairline: 0.5 }, brows: '#a88848', beard: null,
    outfit: { kind: 'tee', top: '#3a6ad8', pants: '#3a4a6a', shoes: '#eeeeee' } },
  mB: { height: 1.84, build: 1.05, skin: '#7a4e34', eye: '#2a1a10',
    face: { long: 1.14, width: 0.98, jaw: 0.95, chin: 0.95, cheek: 0.9, brow: 1.1, nose: { len: 1.0, width: 1.2, tip: 1.1, bridge: 0.9 }, lips: 1.2, ears: 1.0, smileLines: 0.5 },
    hair: { style: 'short', color: '#120c08', grey: 0, vol: 0.5, hairline: 0.5 }, brows: '#120c08', beard: null,
    outfit: { kind: 'suit', top: '#2a2a30', shirt: '#e8eef8', pattern: '#c8d0e0', pants: '#2a2a30', shoes: '#141010' } },
  mC: { height: 1.76, build: 1.1, skin: '#d8a882', eye: '#4a3a2a',
    face: { long: 1.08, width: 1.02, jaw: 0.95, chin: 0.85, cheek: 0.9, brow: 1.0, nose: { len: 1.05, width: 1.1, tip: 1.1, bridge: 1.0 }, lips: 0.9, ears: 1.05, smileLines: 0.6 },
    hair: { style: 'short', color: '#5a3a22', grey: 0, vol: 0.8, hairline: 0.3 }, brows: '#4a2e1a', beard: { style: 'goatee', color: '#4a2e1a' },
    outfit: { kind: 'sweater', top: '#5aa04a', shirt: '#f0e8d8', pants: '#5a4a3a', shoes: '#3a2a1a' } },
  kid: { height: 1.3, build: 0.9, skin: '#f0c2a0', eye: '#4a6a8a',
    face: { long: 1.0, width: 1.0, jaw: 0.75, chin: 0.75, cheek: 1.0, brow: 0.6, nose: { len: 0.8, width: 0.85, tip: 1.0, bridge: 0.7 }, lips: 0.9, ears: 1.05, smileLines: 0.2 },
    hair: { style: 'short', color: '#8a5a2a', grey: 0, vol: 1.4, hairline: 0.3 }, brows: '#6a4a2a', beard: null,
    outfit: { kind: 'tee', top: '#ffc42a', pants: '#4a5aa8', shoes: '#e84a3a' } },
};
// the channel's host: the creator as the series' main character (stylised from their own reference photo, at their request)
PRESETS.host = { height: 1.76, build: 1.06, skin: '#8e5a3e', eye: '#1e0e06', eyeHi: '#4a2a16',
  face: { long: 1.1, width: 0.97, jaw: 0.94, chin: 0.92, cheek: 0.95, brow: 1.0, nose: { len: 1.02, width: 1.2, tip: 1.15, bridge: 0.92 }, lips: 1.15, ears: 0.98, smileLines: 0.45 },
  hair: { style: 'swept', color: '#0e0b0a', grey: 0, vol: 1.6, hairline: 1.35 }, brows: '#0e0a08',
  beard: { style: 'trim', color: '#140e0b' },
  glasses: { frame: '#e6d2bc', opacity: 0.42, w: 0.066, h: 0.054, r: 0.017 },
  outfit: { kind: 'polo', top: '#16161a', pants: '#3a4660', shoes: '#f2f2f2', sleeves: 'short' } };
PRESETS.reedOld = { ...PRESETS.reed, age: 0.6, hair: { ...PRESETS.reed.hair, grey: 0.75, vol: 1.05 }, brows: '#7a6e64', beard: { style: 'goatee', color: '#c4beb6' } };
PRESETS.reedMid = { ...PRESETS.reed, hair: { ...PRESETS.reed.hair, grey: 0.35 } };

// ---------------------------------------------------------------- expressions
// mouth: smile -1..1, open 0..1, wide 0..1, smirk -1..1 (one corner); brows: raise -1..1, angle -1..1 (+ = worried/inner up);
// lids: upper openness 0..1.3 (1 = normal), squint 0..1
// new channels (default 0): round = "O" mouth 0..1, teeth = clenched-teeth grimace 0..1, skew = one brow up (-1 L .. 1 R),
// cheek = cheeks push up into the lower lids 0..1, jaw = extra jaw drop for big reactions 0..1
export const EXPR_DEF = { smile: 0, open: 0, wide: 0.5, smirk: 0, raise: 0, angle: 0, lid: 1, squint: 0, round: 0, teeth: 0, skew: 0, cheek: 0, jaw: 0 };
const X_ = (o) => ({ ...EXPR_DEF, ...o });
export const EXPR = {
  neutral: X_({ smile: 0.1 }),
  smile: X_({ smile: 0.75, open: 0.05, wide: 0.7, raise: 0.15, lid: 0.95, squint: 0.3, cheek: 0.4 }),
  grin: X_({ smile: 1, open: 0.45, wide: 0.9, raise: 0.3, lid: 0.9, squint: 0.5, cheek: 0.7 }),
  sly: X_({ smile: 0.45, wide: 0.6, smirk: 0.8, raise: -0.1, angle: -0.3, lid: 0.8, squint: 0.4 }),
  worried: X_({ smile: -0.4, open: 0.1, raise: 0.4, angle: 0.8, lid: 1.05 }),
  shock: X_({ smile: -0.1, open: 0.9, wide: 0.45, raise: 0.9, angle: 0.2, lid: 1.3, round: 0.5, jaw: 0.6 }),
  sad: X_({ smile: -0.6, raise: 0.1, angle: 0.9, lid: 0.75 }),
  proud: X_({ smile: 0.6, wide: 0.75, smirk: 0.2, raise: 0.2, angle: -0.1, lid: 0.85, squint: 0.35, cheek: 0.4 }),
  laughHold: X_({ smile: 0.55, wide: 0.55, smirk: 0.3, raise: 0.25, angle: 0.3, lid: 0.7, squint: 0.7, cheek: 0.5 }), // trying not to laugh
  annoyed: X_({ smile: -0.5, open: 0.35, wide: 0.6, smirk: -0.3, raise: -0.5, angle: -0.8, lid: 0.85, squint: 0.3 }),
  // the Big-Brain host's reactions (readable from across the frame)
  smug: X_({ smile: 0.35, wide: 0.62, smirk: 1, raise: 0.15, angle: -0.35, lid: 0.82, squint: 0.55, skew: 1, cheek: 0.35 }),
  deadpan: X_({ smile: 0, wide: 0.55, lid: 0.8, squint: 0.15, raise: -0.15 }),
  excited: X_({ smile: 1, open: 0.7, wide: 1, raise: 0.85, angle: 0.1, lid: 1.2, squint: 0.2, cheek: 0.8, jaw: 0.3 }),
  ohno: X_({ smile: -0.3, open: 1, wide: 0.35, raise: 1, angle: 0.55, lid: 1.4, round: 1, jaw: 1 }),       // the one big reaction
  nervous: X_({ smile: -0.15, open: 0.3, wide: 1, raise: 0.6, angle: 0.95, lid: 1.15, teeth: 1, squint: 0.15 }),
  sheepish: X_({ smile: 0.3, wide: 0.8, smirk: -0.4, raise: 0.45, angle: 0.7, lid: 0.85, teeth: 0.6, open: 0.18, cheek: 0.3 }),
  proudChin: X_({ smile: 0.7, wide: 0.8, smirk: 0.25, raise: 0.4, angle: -0.2, lid: 0.84, squint: 0.55, cheek: 0.6 }),
};
export function exprAt(list, t, fade = 0.25) {
  // list: [[t0, name], ...] sorted; blends into each new expression over `fade` s
  let a = EXPR[list[0][1]], out = { ...EXPR_DEF, ...a };
  for (let i = 1; i < list.length; i++) {
    if (t < list[i][0]) break;
    const k = smooth((t - list[i][0]) / fade), b = { ...EXPR_DEF, ...EXPR[list[i][1]] };
    a = out; out = {};
    for (const key in b) out[key] = lerp(a[key] ?? EXPR_DEF[key], b[key], k);
  }
  return out;
}
export function blinkAt(seed, t) {
  const r = mulberry(seed * 977 + 13);
  let at = 0.6 + r() * 2;
  while (at < t + 1) {
    const d = t - at;
    if (d > -0.001 && d < 0.16) return Math.sin((d / 0.16) * Math.PI);
    at += 2.0 + r() * 3.0;
  }
  return 0;
}

// ---------------------------------------------------------------- textures
const knitTex = (base, seed = 1) => canvasTex(256, 256, (g, w, h) => {
  const r = mulberry(seed);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 8) for (let y = 0; y < h; y += 8) {
    g.fillStyle = `rgba(255,255,255,${0.06 + r() * 0.06})`; g.beginPath(); g.ellipse(x + 2.5, y + 4, 2.2, 3.6, 0.35, 0, 7); g.fill();
    g.fillStyle = `rgba(0,0,0,${0.08 + r() * 0.06})`; g.beginPath(); g.ellipse(x + 6, y + 4, 2.2, 3.6, -0.35, 0, 7); g.fill();
  }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.07})`; g.fillRect(r() * w, r() * h, 2, 1); }
}, { repeat: [6, 4] });
const twillTex = (base, seed = 2, stripe = null) => canvasTex(256, 256, (g, w, h) => {
  const r = mulberry(seed);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = -h; i < w; i += 3) { g.strokeStyle = `rgba(255,255,255,${0.025 + r() * 0.03})`; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); }
  if (stripe) { g.strokeStyle = stripe; g.globalAlpha = 0.55; for (let x = 0; x < w; x += 16) { g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } g.globalAlpha = 1; }
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.05})`; g.fillRect(r() * w, r() * h, 2, 2); }
}, { repeat: [5, 5] });
const patternTex = (base, fg) => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? 16 : 0; x < w; x += 32) {
    g.fillStyle = fg; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.lineTo(x + 16 + Math.cos(a) * (k % 2 ? 4 : 9), y + 16 + Math.sin(a) * (k % 2 ? 4 : 9)); } g.fill();
    g.fillStyle = '#e8d0a0'; g.beginPath(); g.arc(x + 16, y + 16, 2, 0, 7); g.fill();
  }
}, { repeat: [12, 12] });
const denimTex = (base) => canvasTex(256, 256, (g, w, h) => {
  const r = mulberry(4);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = -h; i < w; i += 2) { g.strokeStyle = `rgba(255,255,255,${0.03 + r() * 0.04})`; g.beginPath(); g.moveTo(i, h); g.lineTo(i + h * 0.6, 0); g.stroke(); }
}, { repeat: [3, 6] });
function hairTex(col, seed) {
  return canvasTex(512, 512, (g, w, h) => {
    const r = mulberry(seed);
    g.fillStyle = col; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      const x = r() * w, y = r() * h, l = 30 + r() * 90, li = r() > 0.5;
      g.strokeStyle = li ? `rgba(255,245,230,${0.06 + r() * 0.12})` : `rgba(0,0,0,${0.08 + r() * 0.14})`;
      g.lineWidth = 0.8 + r() * 1.4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 14, y + l / 2, x + (r() - 0.5) * 10, y + l); g.stroke();
    }
  }, { repeat: [5, 1] });
}
function poreTex() {
  return canvasTex(256, 256, (g, w, h) => {
    const r = mulberry(9);
    g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) { const v = 120 + r() * 80; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  }, { repeat: [4, 4], srgb: false });
}
function eyeTex(iris, hi) {
  return canvasTex(512, 256, (g, w, h) => {
    const r = mulberry(3);
    g.fillStyle = '#f4efe8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { g.strokeStyle = 'rgba(200,90,90,0.12)'; g.lineWidth = 1; g.beginPath(); let x = r() * w, y = h / 2 + (r() - 0.5) * h * 0.6; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 30; y += (r() - 0.5) * 16; g.lineTo(x, y); } g.stroke(); }
    const cx = w * 0.25, cy = h / 2, R = 34;
    const gr = g.createRadialGradient(cx, cy, 4, cx, cy, R);
    const c = C(iris);
    const lighter = '#' + (hi ? C(hi) : c.clone().lerp(C('#ffffff'), 0.35)).getHexString(), darker = '#' + c.clone().multiplyScalar(0.45).getHexString();
    gr.addColorStop(0, darker); gr.addColorStop(0.35, '#' + c.getHexString()); gr.addColorStop(0.75, lighter); gr.addColorStop(0.92, '#' + c.getHexString()); gr.addColorStop(1, '#1a1410');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
    for (let i = 0; i < 70; i++) { const a = r() * 7; g.strokeStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},0.18)`; g.beginPath(); g.moveTo(cx + Math.cos(a) * 13, cy + Math.sin(a) * 13); g.lineTo(cx + Math.cos(a) * (R - 3), cy + Math.sin(a) * (R - 3)); g.stroke(); }
    g.fillStyle = '#080605'; g.beginPath(); g.arc(cx, cy, 13, 0, 7); g.fill();
  });
}

// ---------------------------------------------------------------- the sculpted head
const R = 0.112; // head radius (stylised: a little larger than life)
function gauss(nx, ny, a, b, su, sw) { return Math.exp(-(((nx - a) / su) ** 2) - (((ny - b) / sw) ** 2)); }
function sculptFn(f) {
  const nose = f.nose;
  // returns displacement (m) along the radial direction for a unit direction (nx, ny, nz)
  return (nx, ny, nz) => {
    const front = smooth((nz - 0.05) / 0.4);
    let d = 0;
    if (front > 0) {
      const ax = Math.abs(nx);
      d += 0.055 * R * f.brow * (gauss(ax, ny, 0.3, 0.3, 0.28, 0.075) + 0.7 * gauss(nx, ny, 0, 0.3, 0.14, 0.07));
      d -= 0.085 * R * gauss(ax, ny, 0.3, 0.14, 0.16, 0.11);
      d += 0.05 * R * f.cheek * gauss(ax, ny, 0.46, -0.06, 0.17, 0.14);
      // nose: ridge growing from the bridge to the tip, then the bulb, wings and a quick drop to the lip
      const tipY = -0.13 - 0.05 * (nose.len - 1);
      const along = clamp((0.22 - ny) / (0.22 - tipY), 0, 1);
      const under = smooth((ny - (tipY - 0.075)) / 0.075);
      const wid = 0.062 * nose.width;
      d += 0.13 * R * nose.bridge * along ** 1.4 * Math.exp(-((nx / wid) ** 2)) * under;
      d += 0.075 * R * nose.tip * gauss(nx, ny, 0, tipY, 0.07 * nose.width, 0.06) * under;
      d += 0.045 * R * gauss(ax, ny, 0.085 * nose.width, tipY - 0.01, 0.045, 0.045);
      // muzzle: the mouth area comes forward of the cheeks
      d += 0.05 * R * gauss(nx, ny, 0, -0.36, 0.22, 0.16) - 0.045 * R * gauss(ax, ny, 0.46, -0.32, 0.14, 0.18);
      // lips, philtrum, mouth crease, chin, jaw corners
      d += 0.03 * R * f.lips * gauss(nx, ny, 0, -0.3, 0.15, 0.05);
      d += 0.022 * R * f.lips * gauss(nx, ny, 0, -0.415, 0.12, 0.045);
      d -= 0.014 * R * gauss(nx, ny, 0, -0.36, 0.17, 0.018);
      d -= 0.02 * R * gauss(nx, ny, 0, -0.5, 0.14, 0.04);
      d += 0.07 * R * f.chin * gauss(nx, ny, 0, -0.64, 0.2, 0.1);
      d -= 0.025 * R * f.smileLines * gauss(ax, ny, 0.24, -0.26, 0.035, 0.12);
      d *= front;
    }
    return d;
  };
}
function headPoint(f, nx, ny, nz, sc) {
  // base ellipsoid + jaw taper + cranium, then sculpt displacement
  let x = nx * 0.9 * f.width, y = ny * f.long, z = nz * 1.0;
  if (ny < 0.1) { const k = smooth((0.1 - ny) / 1.0); x *= 1 - (1 - f.jaw * 0.85) * k * 0.55; z *= 1 - 0.08 * k * smooth(nz / 0.3); }
  { const k = smooth((ny + 0.45) / 0.35) * smooth(-nz / 0.35); z *= 1 + 0.07 * k; y *= 1 + 0.02 * k; }
  { const k = smooth((-0.5 - ny) / 0.4) * (1 - 0.85 * smooth((nz - 0.45) / 0.3)); x *= 1 - 0.42 * k; z *= 1 - 0.3 * k; y *= 1 - 0.06 * k; } // tuck in under the jaw
  const p = new THREE.Vector3(x, y, z).multiplyScalar(R);
  p.addScaledVector(new THREE.Vector3(nx, ny, nz), sc(nx, ny, nz));
  return p;
}
function buildHeadGeo(f, ws = 160, hs = 120, filter = null, offset = 0, fuzz = null, edgeFn = null, colFn = null) {
  const g = new THREE.SphereGeometry(1, ws, hs);
  const pos = g.attributes.position, sc = sculptFn(f);
  const keep = new Uint8Array(pos.count), edge = new Float32Array(pos.count), cols = colFn ? new Float32Array(pos.count * 3) : null;
  for (let i = 0; i < pos.count; i++) {
    const nx = pos.getX(i), ny = pos.getY(i), nz = pos.getZ(i);
    const p = headPoint(f, nx, ny, nz, sc);
    let off = offset;
    if (fuzz) off += fuzz(nx, ny, nz);
    p.addScaledVector(new THREE.Vector3(nx, ny, nz), off);
    pos.setXYZ(i, p.x, p.y, p.z);
    keep[i] = filter ? (filter(nx, ny, nz) ? 1 : 0) : 1;
    if (edgeFn) edge[i] = edgeFn(nx, ny, nz);
    if (colFn) { const c = colFn(nx, ny, nz); cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2]; }
  }
  if (colFn) g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  if (edgeFn) g.setAttribute('aEdge', new THREE.BufferAttribute(edge, 1));
  if (filter) {
    const idx = g.index.array, out = [];
    for (let i = 0; i < idx.length; i += 3) if (keep[idx[i]] && keep[idx[i + 1]] && keep[idx[i + 2]]) out.push(idx[i], idx[i + 1], idx[i + 2]);
    g.setIndex(out);
  }
  g.computeVertexNormals();
  return g;
}

// the painted face layer: mouth, lips, beard shading, blush. Planar UVs over the front of the head.
const FACE_W = 0.22, FACE_H = 0.3;
function drawFace(g, w, h, e, P, talk) {
  g.clearRect(0, 0, w, h);
  const X = (x) => w / 2 + (x / FACE_W) * w, Y = (y) => h / 2 - (y / FACE_H) * h; // metres -> px
  const s = R * P.face.long;
  const my = -0.345 * s, mw = (0.022 + 0.011 * e.wide) * (1 + 0.15 * (P.face.lips - 1)) * (1 - 0.38 * (e.round || 0)) * (1 + 0.18 * (e.teeth || 0));
  const open = clamp(e.open + talk * 0.75, 0, 1), round = e.round || 0, teeth = e.teeth || 0, jaw = e.jaw || 0;
  const sm = e.smile, sk = e.smirk;
  const cy = (side) => my + (0.012 * sm + 0.008 * sk * side) * 1.0; // corner heights
  const Lx = X(-mw), Rx = X(mw), Ly = Y(cy(-1)), Ry = Y(cy(1));
  const midTop = Y(my + 0.002 - 0.004 * sm * 0.2 + 0.004 * round), midBot = Y(my - 0.002 - open * (P.beard && P.beard.style === 'trim' ? 0.012 + 0.007 * jaw : 0.03 + 0.022 * jaw) + 0.006 * sm * 0.3);  // a trimmed beard frames the mouth: keep the opening inside it
  const rad = (x, y, r, c0, c1 = null) => { const gr = g.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), (r / FACE_W) * w); gr.addColorStop(0, c0); gr.addColorStop(1, c1 || c0.replace(/[\d.]+\)$/, '0)')); g.fillStyle = gr; g.fillRect(0, 0, w, h); };
  const ex = 0.3 * 0.9 * P.face.width * R, ey = 0.14 * s;
  // eye sockets: soft warm shadow; cheeks; nose tip; chin
  for (const sd of [-1, 1]) {
    rad(sd * ex, ey - 0.002, 0.028, 'rgba(110,50,40,0.22)');
    rad(sd * 0.045, -0.14 * s, 0.035, 'rgba(225,95,85,0.2)');
  }
  rad(0, (-0.13 - 0.05 * (P.face.nose.len - 1)) * s, 0.016, 'rgba(215,90,80,0.2)');
  rad(0, -0.62 * s, 0.03, 'rgba(200,110,90,0.1)');
  // smile lines (nasolabial) and crow's feet; forehead lines for the older look
  const sl = P.face.smileLines * (0.45 + 0.55 * Math.max(0, sm));
  g.strokeStyle = `rgba(120,55,45,${0.28 * sl})`; g.lineWidth = w * 0.006; g.lineCap = 'round';
  for (const sd of [-1, 1]) {
    g.beginPath(); g.moveTo(X(sd * 0.021), Y(-0.17 * s)); g.quadraticCurveTo(X(sd * (0.038 + 0.004 * sm)), Y(-0.27 * s), X(sd * (mw + 0.006)), Y(-0.37 * s)); g.stroke();
    if (P.age > 0.4 || e.squint > 0.3) { g.lineWidth = w * 0.003; g.strokeStyle = `rgba(120,55,45,${0.25 * Math.max(P.age || 0, e.squint)})`; for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(X(sd * (ex + 0.02)), Y(ey + k * 0.004)); g.lineTo(X(sd * (ex + 0.03)), Y(ey + k * 0.008)); g.stroke(); } }
  }
  if (P.age > 0.4) { g.strokeStyle = `rgba(120,55,45,${0.12 + 0.12 * Math.max(0, e.raise)})`; g.lineWidth = w * 0.003; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(X(-0.03), Y(0.42 * s + k * 0.007)); g.quadraticCurveTo(X(0), Y(0.43 * s + k * 0.007 + 0.002), X(0.03), Y(0.42 * s + k * 0.007)); g.stroke(); } }
  // beard stubble / goatee shadow
  if (P.beard && P.beard.style === 'goatee') { /* 3D goatee mesh handles it */ }
  // cheeks push up (smiles, smug)
  if (e.cheek) for (const sd of [-1, 1]) rad(sd * 0.05, -0.2 * s, 0.03, `rgba(255,190,160,${0.16 * e.cheek})`);
  // clenched-teeth grimace: a wide flat mouth, both rows of teeth showing
  if (teeth > 0.05 && open < 0.6) {
    const tTop = Y(my + 0.006 * teeth), tBot = Y(my - 0.008 * teeth - open * 0.01);
    g.fillStyle = '#2a0e0e'; g.beginPath(); g.moveTo(Lx, Ly); g.quadraticCurveTo(X(0), tTop - h * 0.004, Rx, Ry); g.quadraticCurveTo(X(0), tBot + h * 0.004, Lx, Ly); g.fill();
    g.save(); g.clip();
    g.fillStyle = '#f4efe6'; g.fillRect(Lx, tTop - 4, Rx - Lx, (tBot - tTop) + 8);
    g.strokeStyle = 'rgba(120,100,90,0.55)'; g.lineWidth = w * 0.0025;
    g.beginPath(); g.moveTo(Lx, (tTop + tBot) / 2); g.lineTo(Rx, (tTop + tBot) / 2); g.stroke();
    for (let k = -4; k <= 4; k++) { const xx = X(k * mw * 0.2); g.beginPath(); g.moveTo(xx, tTop); g.lineTo(xx, tBot); g.stroke(); }
    g.restore();
  }
  // mouth opening
  if (open > 0.04 && !(teeth > 0.05 && open < 0.6)) {
    g.fillStyle = '#3a1414';
    if (round > 0.3) { g.beginPath(); g.ellipse(X(0), (midTop + midBot) / 2, (Rx - Lx) / 2, (midBot - midTop) / 2 + h * 0.004, 0, 0, 7); g.fill(); }
    g.beginPath(); g.moveTo(Lx, Ly);
    g.quadraticCurveTo(X(0), midTop - (Ly - midTop) * 0.1, Rx, Ry);
    g.quadraticCurveTo(X(0), midBot + (midBot - Ry) * 0.9, Lx, Ly); g.fill();
    g.save(); g.clip();
    g.fillStyle = '#f2eee6'; g.fillRect(Lx, midTop - 2, Rx - Lx, (midBot - midTop) * 0.32 + 4);
    g.fillStyle = '#b84a52'; g.beginPath(); g.ellipse(X(0), midBot, (Rx - Lx) * 0.3, (midBot - midTop) * 0.35, 0, 0, 7); g.fill();
    g.restore();
  }
  // nostrils
  const tipY = (-0.13 - 0.05 * (P.face.nose.len - 1)) * s;
  for (const sd of [-1, 1]) { g.fillStyle = 'rgba(70,30,25,0.55)'; g.beginPath(); g.ellipse(X(sd * 0.0075 * P.face.nose.width), Y(tipY - 0.012), w * 0.011, h * 0.006, sd * 0.4, 0, 7); g.fill(); }
  // lips: soft filled shapes
  const lip = C(P.skin).lerp(C('#c0545a'), 0.32);
  const lipS = (a) => `rgba(${Math.round(lip.r * 255)},${Math.round(lip.g * 255)},${Math.round(lip.b * 255)},${a})`;
  g.fillStyle = lipS(0.75);
  g.beginPath(); g.moveTo(Lx, Ly); g.quadraticCurveTo(X(-mw * 0.4), midTop - h * 0.02, X(0), midTop - h * 0.012); g.quadraticCurveTo(X(mw * 0.4), midTop - h * 0.02, Rx, Ry);
  g.quadraticCurveTo(X(0), midTop + h * 0.004, Lx, Ly); g.fill();
  g.fillStyle = lipS(0.65);
  g.beginPath(); g.moveTo(Lx + w * 0.004, Ly + h * 0.002); g.quadraticCurveTo(X(0), midBot + h * 0.03, Rx - w * 0.004, Ry + h * 0.002); g.quadraticCurveTo(X(0), midBot + h * 0.004, Lx + w * 0.004, Ly + h * 0.002); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.ellipse(X(0), midBot + h * 0.016, w * 0.012, h * 0.004, 0, 0, 7); g.fill();
  // mouth line
  g.strokeStyle = 'rgba(70,25,25,0.75)'; g.lineWidth = w * 0.0045;
  g.beginPath(); g.moveTo(Lx, Ly); g.quadraticCurveTo(X(0), open > 0.04 ? midTop : (midTop + midBot) / 2 + (sm > 0 ? h * 0.006 : -h * 0.004), Rx, Ry); g.stroke();
  // dimples at the corners for a smile
  if (sm > 0.3 && false) { g.strokeStyle = `rgba(120,60,50,${0.35 * sm})`; g.lineWidth = w * 0.004; for (const [x, y, sd] of [[Lx, Ly, -1], [Rx, Ry, 1]]) { g.beginPath(); g.arc(x + sd * w * 0.006, y - h * 0.004, w * 0.012, sd > 0 ? -0.6 : Math.PI - 0.9, sd > 0 ? 0.9 : Math.PI + 0.6); g.stroke(); } }
}

// torso cloth with the outfit painted on: V-neck + shirt, open jacket + lapels + buttons, rib hems.
// lathe UVs: u = around (front at 0.5), v = height (TY0..TY1 linear)
const TY0 = -0.06, TY1 = 0.64;
function outfitTex(O, seed) {
  const W = 1024, H = 512;
  return canvasTex(W, H, (g) => {
    const r = mulberry(seed);
    const V = (y) => H - ((y - TY0) / (TY1 - TY0)) * H, U = (u) => u * W;
    g.fillStyle = O.top; g.fillRect(0, 0, W, H);
    if (O.kind === 'sweater') {
      for (let x = 0; x < W; x += 7) for (let y = 0; y < H; y += 7) { g.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.06})`; g.beginPath(); g.ellipse(x + 2, y + 3.5, 1.8, 3, 0.35, 0, 7); g.fill(); g.fillStyle = `rgba(0,0,0,${0.07 + r() * 0.06})`; g.beginPath(); g.ellipse(x + 5, y + 3.5, 1.8, 3, -0.35, 0, 7); g.fill(); }
      // hem rib
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, V(0.03), W, H - V(0.03));
      for (let x = 0; x < W; x += 6) { g.fillStyle = 'rgba(255,255,255,0.09)'; g.fillRect(x, V(0.03), 3, H); }
      // V-neck with shirt + collar points
      const top = V(0.6), bot = V(0.4), hw = 0.075;
      g.fillStyle = O.shirt; g.beginPath(); g.moveTo(U(0.5 - hw), top - 40); g.lineTo(U(0.5 + hw), top - 40); g.lineTo(U(0.5), bot); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(U(0.5 + k * 0.006), top); g.lineTo(U(0.5 + k * 0.004), bot); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,0.35)'; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(U(0.5 + sd * 0.012), top - 10); g.lineTo(U(0.5 + sd * 0.06), top - 10); g.lineTo(U(0.5 + sd * 0.02), top + 46); g.closePath(); g.fill(); }
      g.strokeStyle = O.top; g.lineWidth = 16; g.beginPath(); g.moveTo(U(0.5 - hw - 0.006), top - 40); g.lineTo(U(0.5), bot + 4); g.lineTo(U(0.5 + hw + 0.006), top - 40); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(U(0.5 - hw - 0.012 + k * 0.004), top - 40); g.lineTo(U(0.5), bot + 10 - k * 4); g.lineTo(U(0.5 + hw + 0.012 - k * 0.004), top - 40); g.stroke(); }
    } else if (O.kind === 'blazer' || O.kind === 'suit') {
      for (let i = -H; i < W; i += 3) { g.strokeStyle = `rgba(255,255,255,${0.02 + r() * 0.03})`; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + H, H); g.stroke(); }
      const top = V(0.62), bot = V(0.26), hw = 0.085;
      // shirt
      g.fillStyle = O.shirt; g.beginPath(); g.moveTo(U(0.5 - hw), top - 30); g.lineTo(U(0.5 + hw), top - 30); g.lineTo(U(0.5), bot); g.closePath(); g.fill();
      if (O.stripe || O.pattern) { g.save(); g.clip(); g.strokeStyle = O.stripe || O.pattern; g.globalAlpha = 0.6; g.lineWidth = 2; for (let x = U(0.5 - hw); x < U(0.5 + hw); x += O.pattern ? 9 : 7) { if (O.pattern) { for (let y = top - 30; y < bot; y += 9) { g.beginPath(); g.arc(x, y, 2, 0, 7); g.stroke(); } } else { g.beginPath(); g.moveTo(x, top - 30); g.lineTo(x, bot); g.stroke(); } } g.restore(); }
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(U(0.5) - 1, top, 2, bot - top);
      // lapels: lighter facing with a dark edge line
      for (const sd of [-1, 1]) {
        g.fillStyle = 'rgba(255,255,255,0.07)'; g.beginPath(); g.moveTo(U(0.5 + sd * hw), top - 30); g.lineTo(U(0.5 + sd * (hw + 0.05)), top + 70); g.lineTo(U(0.5 + sd * (hw + 0.012)), top + 95); g.lineTo(U(0.5), bot); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(U(0.5 + sd * hw), top - 30); g.lineTo(U(0.5), bot); g.lineTo(U(0.5 + sd * 0.01), H); g.stroke();
        g.beginPath(); g.moveTo(U(0.5 + sd * (hw + 0.05)), top + 70); g.lineTo(U(0.5 + sd * (hw + 0.012)), top + 95); g.lineTo(U(0.5 + sd * (hw * 0.5)), top + 150); g.stroke();
        // pocket
        g.strokeStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.moveTo(U(0.5 + sd * 0.12), V(0.12)); g.lineTo(U(0.5 + sd * 0.2), V(0.12)); g.stroke();
      }
      for (const y of [0.2, 0.1]) { g.fillStyle = '#121216'; g.beginPath(); g.arc(U(0.5), V(y), 7, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.2)'; g.beginPath(); g.arc(U(0.5) - 2, V(y) - 2, 2.5, 0, 7); g.fill(); }
    } else if (O.kind === 'polo') {
      for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.035})`; g.fillRect(r() * W, r() * H, 2, 2); }
      const top = V(0.635), bot = V(0.47);
      g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(U(0.5) - 16, top, 32, bot - top);
      g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 3; g.strokeRect(U(0.5) - 16, top, 32, bot - top);
      g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 2; g.beginPath(); g.moveTo(U(0.5) - 13, top); g.lineTo(U(0.5) - 13, bot - 3); g.stroke();
      for (const y of [0.6, 0.53]) { g.fillStyle = '#2a2a30'; g.beginPath(); g.arc(U(0.5), V(y), 7, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.stroke(); }
    } else {
      for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.05})`; g.fillRect(r() * W, r() * H, 2, 2); }
      g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 10; g.beginPath(); g.ellipse(U(0.5), V(0.64), U(0.06), 40, 0, 0, Math.PI); g.stroke();
    }
    // side seams / soft folds
    for (const u of [0.0, 0.25, 0.75]) { const gr = g.createLinearGradient(U(u) - 30, 0, U(u) + 30, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(U(u) - 30, 0, 60, H); }
  });
}

// hair / beard material whose edge breaks up into strands (discard by a per-strand threshold)
function strandMat(map, rough = 0.62, cols = 900.0) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map, roughness: rough });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aEdge; varying float vEdge;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEdge = aEdge;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vEdge;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float sid = floor(vMapUv.x * ${cols.toFixed(1)});
        float n = fract(sin(sid * 12.9898 + floor(vMapUv.y * 4.0) * 0.37) * 43758.5453);
        if (vEdge < n * 0.92 + 0.04) discard;
        diffuseColor.rgb *= mix(0.7, 1.0, smoothstep(0.0, 0.6, vEdge));`);
  };
  m.customProgramCacheKey = () => 'strand' + cols;
  return m;
}

// ---------------------------------------------------------------- body helpers
function taper(r1, r2, len, seg = 20) { const g = new THREE.CylinderGeometry(r1, r2, len, seg, 4, true); g.translate(0, -len / 2, 0); return g; }
function capsule(r, len, seg = 12) { const g = new THREE.CapsuleGeometry(r, len, 6, seg); g.translate(0, -len / 2, 0); return g; }
function M(parent, geo, mat, pos = [0, 0, 0]) { const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; }
function J(parent, pos = [0, 0, 0]) { const o = new THREE.Object3D(); o.position.set(...pos); parent.add(o); return o; }

export function solveIK(parent, joint, mid, Lu, Lf, targetW, poleW) {
  parent.updateWorldMatrix(true, false);
  _m.copy(parent.matrixWorld).invert();
  const T = targetW.clone().applyMatrix4(_m), P = poleW.clone().applyMatrix4(_m), S = joint.position.clone();
  const toT = T.clone().sub(S); let d = toT.length();
  const dir = d > 1e-6 ? toT.clone().divideScalar(d) : DOWN.clone();
  d = clamp(d, Math.abs(Lu - Lf) + 1e-3, Lu + Lf - 1e-4);
  const a = Math.acos(clamp((Lu * Lu + d * d - Lf * Lf) / (2 * Lu * d), -1, 1));
  const toP = P.clone().sub(S);
  let perp = toP.sub(dir.clone().multiplyScalar(toP.dot(dir)));
  if (perp.lengthSq() < 1e-8) perp = new THREE.Vector3(0, 0, 1).cross(dir);
  perp.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(a)).add(perp.multiplyScalar(Math.sin(a))).normalize();
  const E = S.clone().add(u.clone().multiplyScalar(Lu));
  const f = S.clone().add(dir.clone().multiplyScalar(d)).sub(E).normalize();
  joint.quaternion.setFromUnitVectors(DOWN, u);
  mid.quaternion.setFromUnitVectors(DOWN, f.applyQuaternion(_q.copy(joint.quaternion).invert()));
}

// a hand: palm + four 3-segment fingers + a 2-segment thumb; side = -1 (left) / +1 (right)
function makeHand(parent, skin, side) {
  const H = { root: J(parent), fingers: [], thumb: [] };
  M(H.root, new THREE.SphereGeometry(1, 20, 14).scale(0.036, 0.046, 0.016).translate(0, -0.042, 0), skin);
  const xs = [-0.024, -0.008, 0.008, 0.023], lens = [[0.026, 0.017, 0.015], [0.03, 0.02, 0.016], [0.029, 0.019, 0.016], [0.022, 0.015, 0.013]];
  xs.forEach((x, i) => {
    let p = J(H.root, [x * side, -0.082, 0.0]); const segs = [];
    lens[i].forEach((L, k) => {
      const r = 0.0082 - k * 0.0011 - (i === 3 ? 0.0009 : 0);
      M(p, capsule(r, L, 10), skin);
      segs.push(p); p = J(p, [0, -L, 0]);
    });
    H.fingers.push(segs);
  });
  let p = J(H.root, [0.03 * side, -0.035, 0.012]); p.rotation.z = side * 0.6; p.rotation.x = -0.5;
  [0.028, 0.022].forEach((L, k) => { M(p, capsule(0.0095 - k * 0.0012, L, 10), skin); H.thumb.push(p); p = J(p, [0, -L, 0]); });
  return H;
}
// grip 0 (open, relaxed) .. 1 (fist / holding); point = index straight
function poseHand(H, grip = 0.15, point = 0, spread = 0) {
  H.fingers.forEach((segs, i) => {
    const g = i === 0 && point ? grip * (1 - point) : grip;
    segs.forEach((s, k) => { s.rotation.x = -(0.25 + g * 1.25) * (k ? 1.05 : 0.8); });
    segs[0].rotation.z = (i - 1.5) * 0.08 * (1 + spread * 2) * (H.side || 1);
  });
  H.thumb[0].rotation.x = -(0.5 + grip * 0.5); H.thumb[1].rotation.x = -(0.2 + grip * 0.6);
}

// ---------------------------------------------------------------- the human
export function makeHuman(preset, seed = 1) {
  const P = typeof preset === 'string' ? PRESETS[preset] : preset;
  const f = P.face, sc = P.height / 1.82, B = P.build;
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body); body.scale.setScalar(sc);
  const skinCol = C(P.skin);
  const pores = poreTex();
  const skin = new THREE.MeshPhysicalMaterial({ color: skinCol, roughness: 0.6, roughnessMap: pores, sheen: 0.18, sheenColor: C('#ffb8a0'), sheenRoughness: 0.5, clearcoat: 0.06, clearcoatRoughness: 0.5, emissive: skinCol.clone().multiplyScalar(0.07) });
  const hairCol = C(P.hair.color).lerp(C('#d8d4ce'), P.hair.grey);
  const hairMat = strandMat(hairTex('#' + hairCol.getHexString(), seed), 0.6);
  const O = P.outfit;
  const topMat = O.kind === 'sweater' ? new THREE.MeshStandardMaterial({ color: 0xffffff, map: knitTex(O.top, seed), roughness: 0.95 })
    : O.kind === 'tee' || O.kind === 'polo' ? new THREE.MeshStandardMaterial({ color: O.top, roughness: 0.85 })
      : new THREE.MeshStandardMaterial({ color: 0xffffff, map: twillTex(O.top, seed), roughness: 0.75 });
  const shirtMat = O.shirt ? new THREE.MeshStandardMaterial({ color: 0xffffff, map: O.pattern ? patternTex(O.shirt, O.pattern) : twillTex(O.shirt, seed + 1, O.stripe || null), roughness: 0.7 }) : topMat;
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: O.kind === 'sweater' || O.kind === 'tee' || O.kind === 'polo' ? denimTex(O.pants) : twillTex(O.pants, seed + 2), roughness: 0.85 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: O.shoes, roughness: 0.4 });

  // skeleton (rest: limbs hang along -y; character faces +z)
  const legL = 0.82, Lu = 0.4, Lf = 0.36;
  const hips = J(body, [0, legL, 0]);
  const spine = J(hips, [0, 0.0, 0]);
  const chest = J(spine, [0, 0.3, 0]);
  const neck = J(chest, [0, 0.29, 0.0]);
  const headJ = J(neck, [0, 0.06, 0.016]);
  // torso: lathe (front = +z at u = 0.5)
  const ctl = [[-0.06, 0.158], [0.0, 0.165], [0.12, 0.155], [0.22, 0.152], [0.34, 0.168], [0.44, 0.186], [0.5, 0.19], [0.55, 0.178], [0.59, 0.145], [0.62, 0.09], [0.64, 0.058]];
  const rAt = (y) => { for (let i = 1; i < ctl.length; i++) if (y <= ctl[i][0]) { const k = smooth((y - ctl[i - 1][0]) / (ctl[i][0] - ctl[i - 1][0])); return lerp(ctl[i - 1][1], ctl[i][1], k); } return ctl[ctl.length - 1][1]; };
  const prof = []; for (let i = 0; i <= 40; i++) { const y = TY0 + (TY1 - TY0) * i / 40; prof.push(new THREE.Vector2(rAt(y) * (y > 0.6 ? 1 : B), y)); }
  const torsoG = new THREE.LatheGeometry(prof, 48, Math.PI, Math.PI * 2); torsoG.scale(1, 1, 0.66);
  const torsoMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: outfitTex(O, seed), roughness: O.kind === 'sweater' ? 0.95 : 0.75 });
  M(spine, torsoG, torsoMat, [0, -0.0, 0]);
  // belt / pants top
  M(hips, new THREE.CylinderGeometry(0.157 * B, 0.162 * B, 0.12, 32).scale(1, 1, 0.68), pantsMat, [0, -0.04, 0]);
  if (O.skirt) {   // optional A-line skirt (backward compatible: only when outfit.skirt is set), waist to just below the knee
    const sk = M(hips, new THREE.CylinderGeometry(0.165 * B, 0.29 * B, 0.5, 36, 3, true).scale(1, 1, 0.78), new THREE.MeshStandardMaterial({ color: O.skirt, roughness: 0.8, side: THREE.DoubleSide }), [0, -0.27, 0.005]);
    sk.name = 'skirt';
    M(hips, new THREE.TorusGeometry(0.165 * B, 0.012, 8, 36).rotateX(Math.PI / 2).scale(1, 1, 0.78), new THREE.MeshStandardMaterial({ color: new THREE.Color(O.skirt).multiplyScalar(0.7), roughness: 0.7 }), [0, -0.02, 0.005]);
  }
  // shirt collar band + two collar points
  if (O.shirt) {
    M(neck, new THREE.CylinderGeometry(0.058, 0.066, 0.05, 24, 1, true), shirtMat, [0, -0.005, 0.004]);
    for (const s2 of [-1, 1]) { const c = M(neck, new THREE.BoxGeometry(0.04, 0.045, 0.004), shirtMat, [s2 * 0.03, -0.028, 0.06]); c.rotation.set(-0.5, s2 * 0.55, s2 * 0.6); }
  }
  if (O.kind === 'polo') {   // a soft knit collar: a band and two flaps lying on the shoulders, open at the front
    M(neck, new THREE.CylinderGeometry(0.064, 0.074, 0.04, 28, 1, true, 0.35, Math.PI * 2 - 0.7), topMat, [0, -0.01, 0.0]);
    for (const s2 of [-1, 1]) { const c = M(neck, new THREE.BoxGeometry(0.08, 0.007, 0.06), topMat, [s2 * 0.045, -0.04, 0.042]); c.rotation.set(0.55, s2 * -0.45, s2 * -0.3); }
  }
  M(neck, new THREE.CylinderGeometry(0.056, 0.062, 0.12, 20), skin, [0, 0.02, 0]);

  // head
  const head = J(headJ, [0, R * f.long * 0.74, 0.006]);
  head.scale.setScalar(1.12);
  const headSkin = skin.clone(); headSkin.vertexColors = true;
  const shave = P.beard ? 0 : (P.shave ?? 0.6);
  const skinVar = (nx, ny, nz) => {
    const ax = Math.abs(nx), fr = smooth((nz - 0.1) / 0.5);
    let r = 1, g = 1, b = 1;
    const rosy = 0.1 * gauss(ax, ny, 0.45, -0.12, 0.2, 0.16) * fr + 0.1 * gauss(nx, ny, 0, -0.14, 0.09, 0.08) * fr + 0.06 * smooth((ax - 0.85) / 0.1);
    r += rosy * 0.4; g -= rosy * 0.9; b -= rosy * 0.8;
    const fore = 0.05 * smooth((ny - 0.35) / 0.3) * fr; r += fore * 0.3; g += fore * 0.3; b += fore * 0.1;
    const sh = shave * 0.09 * smooth((-0.25 - ny) / 0.15) * smooth((nz + 0.1) / 0.4) * (1 - gauss(nx, ny, 0, -0.36, 0.1, 0.06));
    r -= sh * 1.2; g -= sh * 1.05; b -= sh * 0.8;
    const sock = 0.07 * gauss(ax, ny, 0.3, 0.14, 0.13, 0.1) * fr; r -= sock * 0.6; g -= sock * 1.0; b -= sock * 0.8;
    return [r, g, b];
  };
  M(head, buildHeadGeo(f, 160, 120, null, 0, null, null, skinVar), headSkin);
  // ears
  for (const s of (P.hair.style === 'bob' ? [] : [-1, 1])) {
    const e = new THREE.Group(); head.add(e);
    const p = headPoint(f, s * 0.985, 0.02, -0.17, sculptFn(f)); e.position.copy(p).add(new THREE.Vector3(s * 0.004, 0, 0));
    e.rotation.set(0.12, s * 0.5, 0); e.scale.setScalar(f.ears);
    const earDark = new THREE.MeshStandardMaterial({ color: skinCol.clone().multiplyScalar(0.7).lerp(C('#c46a5a'), 0.15), roughness: 0.75 });
    M(e, new THREE.SphereGeometry(1, 20, 16).scale(0.006, 0.03, 0.019).translate(s * 0.002, 0, 0), skin);
    const rim = new THREE.TorusGeometry(1, 0.17, 8, 28, Math.PI * 1.55).rotateZ(-Math.PI * 0.42).rotateY(Math.PI / 2).scale(0.035, 0.029, 0.018);
    M(e, rim, skin, [s * 0.006, 0.001, 0]);
    M(e, new THREE.SphereGeometry(1, 14, 10).scale(0.003, 0.016, 0.01), earDark, [s * 0.0068, -0.001, 0.002]);
    M(e, new THREE.SphereGeometry(1, 12, 10).scale(0.005, 0.009, 0.008), skin, [s * 0.004, -0.027, 0.004]);
    M(e, new THREE.SphereGeometry(1, 10, 8).scale(0.004, 0.006, 0.005), skin, [s * 0.006, -0.006, 0.016]);
  }
  // eyes
  const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: eyeTex(P.eye, P.eyeHi), roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 });
  const lidMat = skin.clone(); lidMat.vertexColors = true;
  const eyes = [-1, 1].map((s) => {
    const n = new THREE.Vector3(s * 0.3, 0.14, 0); n.z = Math.sqrt(1 - n.x * n.x - n.y * n.y);
    const er = 0.0158;
    const p = headPoint(f, n.x, n.y, n.z, sculptFn(f)).addScaledVector(n, -er * 0.62);
    const grp = new THREE.Group(); grp.position.copy(p); head.add(grp);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(er, 32, 20), eyeMat); grp.add(ball);
    const mkLid = (upper) => {
      const g = new THREE.SphereGeometry(er * 1.09, 32, 12, 0, Math.PI * 2, upper ? 0 : Math.PI / 2, Math.PI / 2);
      const col = []; const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / (er * 1.09); const k = Math.abs(y) < 0.18 ? (upper ? 0.18 : 0.6) : 1; col.push(k, k, k); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const m = new THREE.Mesh(g, lidMat); m.castShadow = true; grp.add(m); return m;
    };
    const up = mkLid(true), lo = mkLid(false);
    const lash = new THREE.Mesh(new THREE.TorusGeometry(er * 1.1, er * 0.075, 6, 28, Math.PI).rotateX(Math.PI / 2).scale(1, 1, 1.02), new THREE.MeshStandardMaterial({ color: 0x1a120e, roughness: 0.8 }));
    lash.rotation.x = 0.0; up.add(lash);
    const crease = new THREE.Mesh(new THREE.TorusGeometry(er * 1.16, er * 0.05, 5, 24, Math.PI * 0.8).rotateX(Math.PI / 2).rotateY(Math.PI * 0.1), new THREE.MeshStandardMaterial({ color: skinCol.clone().multiplyScalar(0.62), roughness: 0.8 }));
    crease.position.y = er * 0.42; crease.scale.set(0.95, 1, 0.9); up.add(crease);
    return { grp, ball, up, lo, side: s };
  });
  if (P.glasses) {
    const G = P.glasses, gw = G.w, gh = G.h, gr = G.r, th = 0.0026;
    const frameMat = new THREE.MeshPhysicalMaterial({ color: C(G.frame), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: G.opacity, depthWrite: false });
    const lensMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.035, depthWrite: false });
    const glasses = new THREE.Group(); head.add(glasses); glasses.name = 'glasses';
    const rect = (cx, cy, w, h, r, n = 12) => { const pts = []; const c = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, Math.PI / 2], [-w / 2 + r, -h / 2 + r, Math.PI], [w / 2 - r, -h / 2 + r, Math.PI * 1.5]];
      for (const [x, y, a0] of c) for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * Math.PI / 2; pts.push(new THREE.Vector3(cx + x + Math.cos(a) * r, cy + y + Math.sin(a) * r, 0)); } return pts; };
    const outer = [];
    for (const E of eyes) {
      const s = E.side, ep = E.grp.position;
      const lens = new THREE.Group(); lens.position.set(ep.x + s * 0.005, ep.y + 0.003, ep.z + 0.024); lens.rotation.y = s * 0.16; glasses.add(lens);
      const pts = rect(0, 0, gw, gh * (1 + 0.0), gr).map((v) => { v.y += -0.004 * (v.x * s > 0 ? (v.x * s) / gw : 0); return v; });   // a little lower at the outer corner
      M(lens, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 96, th, 8, true), frameMat).castShadow = false;
      const sh2 = new THREE.Shape(pts.map((v) => new THREE.Vector2(v.x, v.y)));
      M(lens, new THREE.ShapeGeometry(sh2, 16), lensMat).castShadow = false;
      lens.updateMatrix(); outer.push(new THREE.Vector3(s * gw / 2, gh * 0.3, 0).applyMatrix4(lens.matrix));
    }
    // the bridge: a gentle arch between the lenses
    const bl = eyes.map((E) => E.grp.position);
    const bz = bl[0].z + 0.026, by = bl[0].y + 0.012;
    M(glasses, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.013, by, bz), new THREE.Vector3(0, by + 0.006, bz + 0.004), new THREE.Vector3(0.013, by, bz)), 16, th * 0.9, 8), frameMat).castShadow = false;
    // temples: from the outer top corner back over the ear
    for (const o of outer) { const s = Math.sign(o.x), ear = headPoint(f, s * 1.0, 0.08, -0.12, sculptFn(f)).add(new THREE.Vector3(s * 0.004, 0, 0));
      M(glasses, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([o, o.clone().add(new THREE.Vector3(s * 0.006, 0, -0.012)), ear]), 24, th * 0.85, 6), frameMat).castShadow = false; }
  }
  // brows
  const browMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: hairTex('#' + C(P.brows).lerp(C('#d8d4ce'), P.hair.grey * 0.6).getHexString(), seed + 9), roughness: 0.85 });
  const brows = [-1, 1].map((s) => {
    const n = new THREE.Vector3(s * 0.3, 0.295, 0); n.z = Math.sqrt(1 - n.x * n.x - n.y * n.y);
    const piv = new THREE.Group(); piv.position.copy(headPoint(f, n.x, n.y, n.z, sculptFn(f))).addScaledVector(n, 0.002); head.add(piv);
    piv.lookAt(piv.position.clone().add(n)); // +z along the surface normal
    const g = new THREE.CapsuleGeometry(0.0052, 0.032, 4, 10); g.rotateZ(Math.PI / 2);
    const pos = g.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), outer = clamp((x * s + 0.02) / 0.04, 0, 1); pos.setY(i, pos.getY(i) * (1.25 - 0.75 * outer) - 2.7 * x * x - 0.002 * outer); pos.setZ(i, pos.getZ(i) * 0.45 - 1.5 * x * x); }
    g.computeVertexNormals(); g.scale(1, 0.85, 1);
    const inner = new THREE.Group(); piv.add(inner); M(inner, g, browMat);
    return { piv, inner, side: s, base: piv.position.clone() };
  });
  // painted face layer (mouth/lips): the front of the head geometry, offset 0.6 mm, planar UVs
  const faceCanvas = document.createElement('canvas'); faceCanvas.width = faceCanvas.height = 512;
  const faceTexture = new THREE.CanvasTexture(faceCanvas); faceTexture.colorSpace = THREE.SRGBColorSpace; faceTexture.anisotropy = 4;
  const fg = buildHeadGeo(f, 160, 120, (nx, ny, nz) => nz > 0.5 && ny < 0.72, 0.0007);
  { const pos = fg.attributes.position, uv = fg.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / FACE_W, 0.5 + pos.getY(i) / FACE_H); uv.needsUpdate = true; }
  const faceMesh = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: faceTexture, transparent: true, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }));
  faceMesh.renderOrder = 2; head.add(faceMesh);
  let faceKey = '';

  // hair
  const rr = mulberry(seed * 31 + 7);
  const hs = P.hair.style;
  // margin > 0 inside the hair region (distance-like, in unit-sphere units)
  const margin = (nx, ny, nz) => {
    const side = Math.abs(nx);
    if (hs === 'bald') return -1;
    if (hs === 'fringe') {
      const top = 0.3 - 0.12 * nz - ny;                       // below the bald crown
      const bot = ny + 0.52;                                  // above the nape
      const face = side > 0.86 ? 1 : -nz + 0.12;              // not on the face
      const ear = Math.hypot(side - 0.98, ny + 0.0, (nz + 0.1) * 1.2) - 0.2; // around the ear
      return Math.min(top, bot, face, side > 0.7 ? ear + 0.08 : 1) * 0.8;
    }
    const front = 0.6 + 0.12 * P.hair.hairline - 0.32 * side * side; // forehead line, lower at the temples
    if (hs === 'bob') { // chin-length bob: sides fall past the ears, a soft fringe line, the back to the nape
      const foreB = (ny - front + 0.1) + 2.2 * smooth((0.42 - nz) / 0.3);
      return Math.min(foreB, ny + 0.58 + 0.1 * smooth((-nz) / 0.6));
    }
    const fore = (ny - front) + 2.0 * smooth((0.25 - nz) / 0.45);
    // hair hugs the ear: sideburn to mid-ear, an arc over the ear, then the nape tapers lower at the back
    const ear = Math.hypot(side - 0.97, ny - 0.03, (nz + 0.13) * 1.05) - 0.16;
    const temple = side > 0.55 && nz > -0.1 ? ny + 0.02 + 0.3 * smooth((nz - 0.02) / 0.25) : 1;
    const bot = ny + 0.06 + 0.46 * smooth((-0.05 - nz) / 0.85);
    return Math.min(fore, temple, side > 0.7 ? ear : 1, bot);
  };
  if (hs !== 'bald') {
    const vol = P.hair.vol;
    const fuzz = (nx, ny, nz) => {
      const m = margin(nx, ny, nz), edge = smooth((m + 0.03) / 0.22), side = Math.abs(nx);
      const phi = Math.atan2(nx, nz);
      let th = 0.0035;
      if (hs === 'swept') th += 0.024 * vol * smooth((ny - 0.2) / 0.5) * (1 - 0.75 * smooth((side - 0.5) / 0.35)) * (0.5 + 0.5 * smooth((nz + 0.3) / 0.9)) + 0.005 * vol + 0.007 * vol * smooth((nz - 0.2) / 0.5) * smooth((ny - 0.45) / 0.3) + 0.004 * vol * Math.sin(Math.atan2(nx, nz) * 5 + ny * 3);
      if (hs === 'short') th += 0.007 * vol * smooth((ny + 0.1) / 0.6);
      if (hs === 'bob') th += 0.02 * vol * (0.55 + 0.45 * smooth((ny - 0.1) / 0.6)) + 0.012 * vol * smooth((side - 0.6) / 0.3) * smooth((0.2 - ny) / 0.6);
      const comb = hs === 'fringe' ? 0.0008 : 0.0022;
      const groove = Math.sin(phi * 34 + 2.5 * Math.sin(ny * 5)) * 0.5 + Math.sin(phi * 13 + ny * 9) * 0.5;
      return (th + comb * groove) * edge + 0.0006;
    };
    M(head, buildHeadGeo(f, 180, 130, (nx, ny, nz) => margin(nx, ny, nz) > -0.03, 0.0, fuzz, (nx, ny, nz) => smooth((margin(nx, ny, nz) + 0.03) / 0.07)), hairMat);
    // optional extra hair (backward compatible: only when P.hair.tail is set): 'pony' | 'bun' | 'long'
    const tail = P.hair.tail;
    if (tail) {
      const solid = (g) => { g.setAttribute('aEdge', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1)); return g; };
      const back = headPoint(f, 0, 0.28, -0.96, sculptFn(f));
      if (tail === 'bun' || tail === 'pony') M(head, solid(new THREE.SphereGeometry(R * 0.38, 20, 14)), hairMat, [back.x, back.y + 0.006, back.z - R * 0.2]);
      if (tail === 'pony') {
        const pt = new THREE.Group(); pt.position.set(back.x, back.y - 0.004, back.z - R * 0.42); pt.rotation.x = 0.32; head.add(pt);
        M(pt, solid(new THREE.CapsuleGeometry(R * 0.2, R * 1.5, 6, 14).translate(0, -R * 0.85, 0)), hairMat);
      }
      if (tail === 'long') {   // a curtain of hair behind the head, down past the shoulders
        const g = solid(new THREE.CylinderGeometry(R * 0.95, R * 1.18, R * 2.6, 30, 6, true, Math.PI * 0.62, Math.PI * 0.76));
        const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 + 0.04 * Math.sin(y * 60))); }
        g.computeVertexNormals();
        M(head, g, hairMat, [0, -R * 1.0, -R * 0.12]).material.side = THREE.DoubleSide;
      }
    }
  }
  // beard
  if (P.beard) {
    const bc = C(P.beard.color);
    const bm = strandMat(hairTex('#' + bc.getHexString(), seed + 5), 0.8, 1400.0);
    const st = P.beard.style;
    const area = (nx, ny, nz) => {
      const ax = Math.abs(nx);
      const mouthHole = (nx / 0.28) ** 2 + ((ny + 0.395) / 0.105) ** 2 < 1;
      if (st === 'goatee') return ((nx / 0.21) ** 2 + ((ny + 0.52) / 0.33) ** 2 < 1) && ((nx / 0.105) ** 2 + ((ny + 0.355) / 0.042) ** 2 > 1) && !(ny > -0.27 && ax < 0.05) && nz > 0.3;
      if (mouthHole || (nz < 0.05 && st !== 'trim') || nz < 0.0) return false;
      if (st === 'trim') {
        const stacheT = ax < 0.24 && ny < -0.265 + 0.04 * (ax / 0.24) && ny > -0.318 && !(ax < 0.03 && ny > -0.29);
        const soul = ax < 0.06 && ny < -0.44 && ny > -0.5;
        const burn = ax > 0.86 && ny < -0.02 && nz > 0.02 && nz < 0.2 + 0.12 * smooth((-0.15 - ny) / 0.15);   // sideburns join the beard
        return burn || stacheT || soul || (ny < -0.3 - 0.2 * smooth((0.78 - ax) / 0.5) && ny > -0.95 && !(ax < 0.2 && ny > -0.47 && ny < -0.33));
      }
      const stache = ax < 0.26 && ny < -0.25 + 0.05 * (ax / 0.26) && ny > -0.33 && !(ax < 0.035 && ny > -0.29);
      return stache || (ny < -0.2 - 0.16 * smooth((0.8 - ax) / 0.45) && ny > -0.95);
    };
    const bm2 = (nx, ny, nz) => { let m = 1; for (const [dx, dy] of [[0.04, 0], [-0.04, 0], [0, 0.04], [0, -0.04]]) if (!area(nx + dx, ny + dy, nz)) m -= 0.25; return m; };
    const bfuzz = (nx, ny, nz) => ((st === 'goatee' ? 0.0032 : st === 'trim' ? 0.0024 : 0.0055) + 0.0006 * Math.sin(Math.atan2(nx, nz) * 40 + ny * 6)) * smooth(bm2(nx, ny, nz)) + 0.0005;
    M(head, buildHeadGeo(f, 160, 120, area, 0.0, bfuzz, (nx, ny, nz) => smooth(bm2(nx, ny, nz) * 1.1)), bm).name = 'beard';
  }

  // arms
  const arm = (s) => {
    const sh = J(chest, [s * 0.178 * B, 0.235, -0.005]);
    M(sh, new THREE.SphereGeometry(0.066 * B, 24, 16).scale(1.05, 0.95, 0.95), topMat, [-0.014 * s, 0.0, 0]);
    const short = O.sleeves === 'short';
    M(sh, taper(0.058 * B, 0.047, 0.29), short ? skin : topMat);
    if (short) M(sh, taper(0.061 * B, 0.056 * B, 0.15), topMat, [0, 0.005, 0]);
    const el = J(sh, [0, -0.29, 0]);
    M(el, new THREE.SphereGeometry(0.045, 16, 12), short ? skin : topMat);
    M(el, taper(0.047, 0.038, 0.25), short ? skin : topMat);
    if (!short) M(el, new THREE.CylinderGeometry(0.037, 0.035, 0.03, 16), O.kind === 'sweater' ? topMat : shirtMat, [0, -0.25, 0]);
    const wr = J(el, [0, -0.265, 0]);
    M(wr, new THREE.CylinderGeometry(0.024, 0.026, 0.04, 14), skin, [0, 0.0, 0]);
    if (short) {   // bare arms: round the forearm into the hand (it was an open tube: close-ups showed a gap, ep 22)
      const pr = [[0.0389, -0.226], [0.0388, -0.238], [0.0385, -0.248], [0.0366, -0.257], [0.0332, -0.264], [0.0305, -0.273], [0.028, -0.283], [0.0245, -0.292], [0.016, -0.298], [0, -0.3]];
      const wg = new THREE.LatheGeometry(new THREE.SplineCurve(pr.map((q) => new THREE.Vector2(...q))).getPoints(24).map((q) => new THREE.Vector2(Math.max(0, q.x), q.y)).reverse(), 32);
      M(el, wg, skin);
    }
    const hand = makeHand(wr, skin, s); hand.side = s;
    hand.root.rotation.y = s * -Math.PI / 2 * 0.9; // palms face the thighs
    return { sh, el, wr, hand };
  };
  const arms = { L: arm(-1), R: arm(1) };
  // legs
  const leg = (s) => {
    const hp = J(hips, [s * 0.088 * B, -0.03, 0]);
    M(hp, taper(0.088 * B, 0.066, Lu), pantsMat);
    const kn = J(hp, [0, -Lu, 0]);
    M(kn, new THREE.SphereGeometry(0.062, 14, 10), pantsMat);
    M(kn, taper(0.066, 0.058, Lf + 0.02), pantsMat);
    const an = J(kn, [0, -Lf, 0]);
    if (O.boots) {  // wellington boots (costume for one episode): glossy rubber shaft up the shin
      const bootMat = new THREE.MeshPhysicalMaterial({ color: O.boots, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25 });
      M(kn, new THREE.CylinderGeometry(0.074, 0.068, 0.3, 24, 1).translate(0, -Lf + 0.13, 0.004), bootMat);
      M(kn, new THREE.TorusGeometry(0.073, 0.007, 8, 24).rotateX(Math.PI / 2).translate(0, -Lf + 0.28, 0.004), bootMat);
      M(an, new THREE.SphereGeometry(1, 24, 14).scale(0.062, 0.055, 0.14).translate(0, -0.028, 0.045), bootMat);
    } else
    M(an, new THREE.SphereGeometry(1, 24, 14).scale(0.052, 0.045, 0.13).translate(0, -0.03, 0.045), shoeMat);
    M(an, new THREE.BoxGeometry(0.1, 0.014, 0.255).translate(0, -0.062, 0.045), new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.9 }));
    return { hp, kn, an };
  };
  const legs = { L: leg(-1), R: leg(1) };
  // soft contact shadow
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.32, 28), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.25, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.01; blob.renderOrder = 1; root.add(blob);

  const H = {
    root, P, head, headJ, neck, chest, spine, hips, arms, legs, eyes, brows,
    // o: {pos, yaw, expr, look (Vector3 world), talk 0..1, blink 0..1, breath, arms: {L:{fk:[x,z,bend], grip}, R:...}, lean, nod, turn}
    update(t, o = {}) {
      if (o.pos) root.position.copy(o.pos);
      if (o.yaw !== undefined) root.rotation.y = o.yaw;
      if (o.scale) root.scale.setScalar(o.scale);
      root.visible = o.visible !== false;
      const e = o.expr || EXPR.neutral, talk = o.talk || 0;
      const br = Math.sin(t * 1.6 + seed) * 0.5 + 0.5;
      chest.scale.set(1 + br * 0.012, 1 + br * 0.008, 1 + br * 0.018);
      // alive layer (episode 17): o.weight shifts the weight onto one leg (-1 left .. 1 right); o.laugh shakes the chest
      const wgt = o.weight || 0, lau = o.laugh || 0;
      const lb = lau * (0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 5.2)) * (0.75 + 0.25 * Math.sin(t * 2.3 + seed));
      spine.rotation.x = (o.lean || 0) + Math.sin(t * 0.8 + seed) * 0.01 - lau * 0.06 + lb * 0.05;
      spine.rotation.z = Math.sin(t * 0.6 + seed * 2) * 0.012 - wgt * 0.035;
      hips.rotation.z = wgt * 0.045;
      chest.position.y = (chest.userData.y0 ?? (chest.userData.y0 = chest.position.y)) + lb * 0.012;
      headJ.rotation.set((o.nod || 0) + Math.sin(t * 0.9 + seed) * 0.02 + talk * 0.03 * Math.sin(t * 9) - lau * 0.1 - lb * 0.05, (o.turn || 0) + Math.sin(t * 0.5 + seed) * 0.03, (o.tilt || 0) + Math.sin(t * 0.7) * 0.015);
      // eyes: look-at (clamped), blink, lids from expression
      const blink = Math.max(o.blink || 0, blinkAt(seed, t));
      for (const E of eyes) {
        if (o.look) {
          E.grp.updateWorldMatrix(true, false);
          const lp = E.grp.worldToLocal(o.look.clone());
          const yaw = clamp(Math.atan2(lp.x, lp.z), -0.5, 0.5), pit = clamp(Math.atan2(lp.y, Math.hypot(lp.x, lp.z)), -0.35, 0.35);
          E.ball.rotation.set(-pit, yaw, 0);
        } else E.ball.rotation.set(0, 0, 0);
        const open = clamp(e.lid, 0, 1.4) * (1 - blink);
        E.up.rotation.x = lerp(1.35, -0.42 - 0.25 * (open - 1), clamp(open, 0, 1.4) / 1.0 > 1 ? 1 : clamp(open, 0, 1)) - (open > 1 ? (open - 1) * 0.6 : 0) + E.ball.rotation.x * 0.4;
        E.lo.rotation.x = lerp(0.05, 0.42 - 0.3 * e.squint - 0.12 * (e.cheek || 0), clamp(1 - blink * 0.7, 0, 1)) + E.ball.rotation.x * 0.2;
      }
      for (const Bw of brows) {
        const s = Bw.side;
        Bw.inner.position.set(0, 0.012 * (e.raise + 0.7 * (e.skew || 0) * s), 0);
        Bw.inner.rotation.z = -s * 0.4 * e.angle;
      }
      const key = [e.smile, e.open, e.wide, e.smirk, e.round || 0, e.teeth || 0, e.jaw || 0, e.cheek || 0].map((v) => v.toFixed(2)).join() + (talk).toFixed(2);
      if (key !== faceKey) { faceKey = key; drawFace(faceCanvas.getContext('2d'), 512, 512, e, P, talk); faceTexture.needsUpdate = true; }
      // arms: FK [forward, out, elbowBend, twist]
      for (const side of ['L', 'R']) {
        const A = arms[side], s = side === 'L' ? -1 : 1, a = (o.arms && o.arms[side]) || {};
        const fk = a.fk || [0.08, 0.1, 0.28, 0];
        const sway = Math.sin(t * 1.6 + seed + (s > 0 ? 0 : 1)) * 0.015;
        A.sh.rotation.set(-fk[0] + sway, fk[3] || 0, s * (fk[1] + 0.02));
        A.el.rotation.set(-fk[2], 0, 0);
        A.wr.rotation.set(a.wrist || 0, 0, 0);
        poseHand(A.hand, a.grip ?? 0.2, a.point || 0, a.spread || 0);
        if (a.target) solveIK(chest, A.sh, A.el, 0.29, 0.265, a.target, a.pole || A.sh.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(s * 0.4, -0.2, -0.4)));
      }
      // legs: stance, or a human gait cycle (long video, 15 Dec 2026: "animations more accurate to real human")
      // o.walk 0..1 blends in the walk, o.phase = gait cycle (1 = two steps; the world sets it from distance / stride).
      // Curves follow normal human gait data: hip 30 deg flexed at heel strike -> 10 deg extended at toe-off; knee 15 deg
      // loading bend then ~60 deg in swing; ankle rolls over the heel and pushes off; the pelvis rises at mid-stance, drops
      // at double support, turns and tilts a few degrees; the arms swing against the legs and the chest counter-rotates.
      const w = o.walk || 0, cyc = ((o.phase || 0) % 1 + 1) % 1, D = Math.PI / 180;
      const G = (x, m, sd) => Math.exp(-0.5 * ((x - m) / sd) ** 2);
      const gait = (p) => {                                     // p = 0 at this leg's heel strike
        const hip = 10 + 20 * Math.cos(2 * Math.PI * p) + 6 * G(p, 0.86, 0.08);
        const knee = 15 * G(p, 0.14, 0.07) + 60 * G(p, 0.72, 0.11) + 4;
        const ank = -6 * G(p, 0.02, 0.04) + 9 * G(p, 0.42, 0.1) - 17 * G(p, 0.62, 0.05) + 4 * G(p, 0.85, 0.08);
        return [hip * D, knee * D, ank * D];
      };
      for (const side of ['L', 'R']) {
        const Lg = legs[side], s = side === 'L' ? 1 : -1;
        // o.legsOut: sitting up in bed, legs straight out under the duvet
        if (o.sit) { const sp = o.spread ?? 0.1; Lg.hp.rotation.set(-1.5, 0, -s * sp); Lg.kn.rotation.set(o.legsOut ? 0.06 : 1.5 + (o.tuck || 0) * (s > 0 ? 1 : 0.6), 0, 0); Lg.an.rotation.set(0, 0, s * sp); continue; }
        const relax = Math.max(0, wgt * s) * 0.22 * (1 - w);       // the free leg bends a little at the knee
        const [gh, gk, ga] = gait((cyc + (s > 0 ? 0 : 0.5)) % 1);
        Lg.hp.rotation.set(-(gh * w) - relax * 0.45, 0, -s * 0.025 - wgt * 0.045 * (1 - w));
        Lg.kn.rotation.set(gk * w + 0.03 * (1 - w) + relax, 0, 0);
        Lg.an.rotation.set(-ga * w - (1 - w) * Lg.kn.rotation.x * 0.3, 0, s * 0.025);
      }
      if (w > 0 && !o.sit) {
        const a2 = 2 * Math.PI * cyc;
        hips.rotation.y = Math.sin(a2) * 4 * D * w;                // the pelvis turns with the leading leg
        hips.rotation.z += Math.sin(2 * a2) * 2.5 * D * w;         // and drops on the swing side
        spine.rotation.y = -Math.sin(a2) * 5 * D * w;              // the chest turns against it
        spine.rotation.x += 3 * D * w;                             // a slight forward lean when walking
        for (const side of ['L', 'R']) {                           // arms swing against the legs (left arm with right leg)
          const A = arms[side], sg = side === 'L' ? 1 : -1, u = o.arms && o.arms[side];
          if (u && u.target) continue;
          const swing = Math.sin(a2 + Math.PI / 2) * sg * 0.32 * w;
          A.sh.rotation.x -= swing;
          A.el.rotation.x -= (0.12 + Math.max(0, swing) * 0.5) * w;
        }
      } else { hips.rotation.y = 0; spine.rotation.y = 0; }
      hips.position.y = o.sit ? o.sit + 0.03 + 0.04 : legL;   // the walking bob comes from the leg angles: the placer grounds the lowest foot
    },
  };
  H.update(0);
  return H;
}
