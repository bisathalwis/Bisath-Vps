// "What If You Fell Through the Earth?": our own look. Stylised 3D people in vibrant, high-detail 3D sets, one flowing camera.
// P. a tiny planet (our own design): your backyard and your mint-and-coral house on the north pole, a quarter cut away to show
//    the layers (crust, mantle, outer core, white-hot inner core), a glowing tunnel pole to pole, a little island on the south pole
// K. an Arctic drill site on a floating cut-out block of ground: 1970-1989 at night under the aurora, then the ruins today
//   0.00 P hook = the loop frame: you at the glowing hole; jump; the whole planet; push into the cut-away
//   5.79 P n1 the fall, faster and faster; 10.1 n2 flip at the centre, slow down, pop out on the island
//  14.93 P n3 the core (~6,000 C) and a little Sun; 20.56 n4 up to a tiny drill rig on the crust          -> [dark 22.60]
//  22.65 K n5 1970: the rig, the crew; 19 years: down the cut face to 12 km; 28.73 n6 180 C, the drill stops -> [white 31.60]
//  31.68 P n7 pull back: 12 km is a scratch, 0.2 % of the way to the centre                               -> [dark 34.38]
//  34.42 K n8 the ruins today and the rusty cap                                                         -> [white 36.85]
//  36.85 P the backyard: you dig your own hole; the camera settles into frame 1 (the last frame IS frame 1)
// No logos, no flags, no real people. Everything is a pure function of t.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, lerp, smooth, smoother, ramp, mulberry, std, mesh, noOcclude, clamp } from './core.js';
import { makeHuman, exprAt, PRESETS } from './human.js';
import { makeMailbox, makeLeafyTree, shingleTex, PASTELS } from './town.js';
import { makeBush, makeFlowers, makePalm, normalTex, bumpy } from './nature.js';
import * as P from './props.js';

// ---------------------------------------------------------------- timeline
const J1 = 22.6, J2 = 31.6, J3 = 34.38, JE = 36.85;
const SJ = [{ t: J1, kind: 'dark', pre: 0.25, post: 0.35 }, { t: J2, kind: 'white' }, { t: J3, kind: 'dark', pre: 0.25, post: 0.35 }, { t: JE, kind: 'white' }];
export const JOINS = [];
const O = { P: v3(0, 0, 0), K: v3(6000, 0, 0) };
const k3 = (x, y, z) => v3(O.K.x + x, y, O.K.z + z);
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
const PAL = ['#ff3b4e', '#ff8a2a', '#ffd23f', '#4cd964', '#2ec4b6', '#3a86ff', '#8338ec', '#ff5fa2', '#ffffff', '#ff6f61'];
const MINTH = '#8fe3c8', CORAL = '#ff6f61';
const D2R = Math.PI / 180;

// ---------------------------------------------------------------- the tiny planet's numbers
const R = 60;                                   // radius (world m)
const CY = 58.2, CR = Math.sqrt(R * R - CY * CY); // flattened polar caps: your backyard (north) and the island (south)
const YC = R * Math.cos(20 * D2R), LR = R * Math.sin(20 * D2R); // the cut-away stops under a 20-degree "lid" at each pole
const TR = 1.3;                                 // tunnel radius
// real proportions of the layers (fraction of the radius); the crust is drawn thicker so it can be seen
const L_CRUST = 0.955, L_UM = 0.85, L_CORE = 0.546, L_INNER = 0.19;
// the fall: feet height yF(t). Centre at TC, stop at the far surface at TS
const T0F = 0.75, TC = 9.3, TS = 14.0;
function fallY(t) {
  if (t < T0F) return CY;
  if (t < TC) { const x = (t - T0F) / (TC - T0F); return CY * (1 - (0.4 * x - 1.44 * x * x + 2.04 * x * x * x)); }
  if (t < TS) { const x = (t - TC) / (TS - TC); return -CY * (1 - (1 - x) * (1 - x)); }
  return -CY;
}
const flipAt = (t) => smooth(ramp(t, TC - 0.45, TC + 0.45));
const minutesAt = (y) => 38 * Math.acos(clamp(y / CY, -1, 1)) / Math.PI;  // simple-harmonic fall: time from depth
const VMAX = (2 * CY) / (TS - TC);
const speedAt = (t) => Math.abs(fallY(t + 0.02) - fallY(t - 0.02)) / 0.04;

function sun(g, color, k, box = 24, far = 300) {
  const s = new THREE.DirectionalLight(color, k); s.castShadow = true;
  s.shadow.mapSize.set(4096, 4096); Object.assign(s.shadow.camera, { left: -box, right: box, top: box, bottom: -box, near: 1, far });
  s.shadow.bias = -0.0003; s.shadow.normalBias = 0.02; g.add(s, s.target); return s;
}
// ---------------------------------------------------------------- pop-in tags (billboards: they face the camera)
function pill(g, w, h, r) { g.beginPath(); g.moveTo(r, 0); g.lineTo(w - r, 0); g.quadraticCurveTo(w, 0, w, r); g.lineTo(w, h - r); g.quadraticCurveTo(w, h, w - r, h); g.lineTo(r, h); g.quadraticCurveTo(0, h, 0, h - r); g.lineTo(0, r); g.quadraticCurveTo(0, 0, r, 0); g.closePath(); }
function tagDraw(g, w, h, text, { bg = CORAL, fg = '#ffffff', px = 150, sub = null } = {}) {
  g.clearRect(0, 0, w, h);
  g.save(); g.translate(10, 14); pill(g, w - 20, h - 28, (h - 28) / 2); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fill(); g.restore();
  pill(g, w - 20, h - 28, (h - 28) / 2); g.fillStyle = bg; g.fill(); g.lineWidth = 12; g.strokeStyle = '#ffffff'; g.stroke();
  g.font = P.FONT(px); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg;
  g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,0.25)'; g.strokeText(text, (w - 20) / 2, (h - 28) / 2 + (sub ? -22 : 4)); g.fillText(text, (w - 20) / 2, (h - 28) / 2 + (sub ? -22 : 4));
  if (sub) { g.font = P.FONT(Math.round(px * 0.38), 800); g.fillText(sub, (w - 20) / 2, (h - 28) / 2 + px * 0.5); }
}
function makeTag(text, width, opts = {}, w = 1024, h = 300) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  let key = '';
  const draw = (txt, o = opts) => { const k2 = txt + JSON.stringify(o); if (k2 === key) return; key = k2; tagDraw(c.getContext('2d'), w, h, txt, o); tex.needsUpdate = true; };
  draw(text);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, (width * h) / w), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
  m.renderOrder = 6; noOcclude(m); m.visible = false; m.userData.draw = draw; return m;
}
// ---------------------------------------------------------------- textures
const brickTex = (base, mortar, seed) => P.texOf(512, 512, (g, w, h) => {
  g.fillStyle = mortar; g.fillRect(0, 0, w, h); const r = mulberry(seed), bh = 32, bw = 96;
  for (let y = 0, row = 0; y < h; y += bh, row++) for (let x = row % 2 ? -bw / 2 : 0; x < w; x += bw) {
    const c = new THREE.Color(base).offsetHSL((r() - 0.5) * 0.015, (r() - 0.5) * 0.06, (r() - 0.5) * 0.07);
    g.fillStyle = '#' + c.getHexString(); g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + 3, y + 3, bw - 6, 4);
  }
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.06})`; g.fillRect(r() * w, r() * h, 2, 2); }
});
const grassTex = (base = '#6cc04a', seed = 12) => P.texOf(512, 512, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); const r = mulberry(seed);
  for (let i = 0; i < 14000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '170,230,110' : '40,100,30'},${r() * 0.2})`; g.fillRect(r() * w, r() * h, 2, 4); }
});
const sandTex = () => P.texOf(512, 512, (g, w, h) => {
  g.fillStyle = '#f2d39a'; g.fillRect(0, 0, w, h); const r = mulberry(17);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,244,214' : '190,140,80'},${r() * 0.2})`; g.fillRect(r() * w, r() * h, 2, 2); }
});
const snowTex = () => P.texOf(512, 512, (g, w, h) => {
  g.fillStyle = '#eef4fb'; g.fillRect(0, 0, w, h); const r = mulberry(5);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '150,175,210'},${r() * 0.18})`; g.fillRect(r() * w, r() * h, 3, 3); }
  for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(170,190,225,0.18)'; g.lineWidth = 4 + r() * 8; g.beginPath(); const y = r() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 10); g.stroke(); }
});
const rustTex = () => P.texOf(512, 512, (g, w, h) => {
  g.fillStyle = '#8a4a2a'; g.fillRect(0, 0, w, h); const r = mulberry(33);
  for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, rr = 6 + r() * 40; const gr = g.createRadialGradient(x, y, 0, x, y, rr); const c = ['176,90,40', '110,52,28', '200,120,60', '70,40,30', '120,110,100'][Math.floor(r() * 5)]; gr.addColorStop(0, `rgba(${c},0.55)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '230,140,70' : '40,20,10'},${r() * 0.25})`; g.fillRect(r() * w, r() * h, 2, 2); }
});
const concTex = (seed = 3) => P.texOf(256, 256, (g, w, h) => {
  g.fillStyle = '#b8b4ac'; g.fillRect(0, 0, w, h); const r = mulberry(seed);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '230,226,220' : '80,76,70'},${r() * 0.2})`; g.fillRect(r() * w, r() * h, 2, 2); }
  for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(70,64,58,0.35)'; g.lineWidth = 1.5; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 50; y += (r() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(120,70,40,0.2)'; g.fillRect(r() * w, 0, 3 + r() * 6, h * r()); }
});

// the planet's surface: our own made-up continents (a smooth noise), the same function places the trees
const NDIRS = (() => { const q = mulberry(404), out = []; for (let i = 0; i < 9; i++) { const d = v3(q() * 2 - 1, q() * 2 - 1, q() * 2 - 1).normalize(); out.push([d, 2.2 + q() * 4.5, q() * 6.28, 1 / (1 + i * 0.45)]); } return out; })();
const landF = (x, y, z) => { let f = 0; for (const [d, k, ph, a] of NDIRS) f += a * Math.sin(k * (d.x * x + d.y * y + d.z * z) + ph); return f / 2.4; };
const LAND = 0.12;
// azimuth: 0 = +x, 90 = +z. The cut-away wedge is the quadrant x > 0, z > 0.
const inWedge = (x, z, pad = 0) => Math.atan2(z, x) > -pad * D2R && Math.atan2(z, x) < (90 + pad) * D2R;
function surfaceTex() {
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data;
  const deep = new THREE.Color('#1c5fc8'), shal = new THREE.Color('#38c6e6'), sand = new THREE.Color('#f0d49a'), green = new THREE.Color('#5cc24a'), lime = new THREE.Color('#a6e05a'), hill = new THREE.Color('#3f9a3a'), lawn = new THREE.Color('#6cc04a');
  const col = new THREE.Color();
  for (let py = 0; py < H; py++) {
    const theta = (py + 0.5) / H * Math.PI, lat = Math.PI / 2 - theta, cl = Math.cos(lat), sl = Math.sin(lat);
    for (let px = 0; px < W; px++) {
      const a = -2 * Math.PI * (px + 0.5) / W;        // phi = pi + 2 pi u  ->  azimuth = pi - phi
      const x = cl * Math.cos(a), z = cl * Math.sin(a), y = sl;
      const f = landF(x, y, z), n = 0.5 + 0.5 * Math.sin(x * 40 + Math.sin(z * 31) * 2) * Math.sin(y * 37);
      if (lat > 74 * D2R) col.copy(lawn).lerp(lime, n * 0.25);
      else if (lat < -74 * D2R) col.copy(shal).lerp(new THREE.Color('#7ee8f0'), 0.3 + 0.3 * n);
      else if (f < LAND - 0.12) col.copy(deep).lerp(shal, smooth((f - (LAND - 0.5)) / 0.38) * 0.7 + n * 0.06);
      else if (f < LAND) col.copy(shal).lerp(new THREE.Color('#7ee8f0'), (f - (LAND - 0.12)) / 0.12);
      else if (f < LAND + 0.03) col.copy(sand);
      else col.copy(green).lerp(lime, n * 0.45).lerp(hill, smooth((f - LAND - 0.2) / 0.3) * 0.7);
      const i = (py * W + px) * 4; d[i] = col.r * 255; d[i + 1] = col.g * 255; d[i + 2] = col.b * 255; d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// the cut faces: concentric layers in real proportions, drawn in (s = distance from the axis, y)
function layerTex() {
  const W = 1024, H = 2048;
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const cc = mk(), gc = mk(), ic = cc.getContext('2d').createImageData(W, H), ig = gc.getContext('2d').createImageData(W, H);
  const C = (h) => new THREE.Color(h);
  const crust = C('#8a6446'), crust2 = C('#b48a5a'), um = C('#a83a24'), lm1 = C('#d4502a'), lm2 = C('#f07c2c'), oc1 = C('#ff8a14'), oc2 = C('#ffb62a'), ic1 = C('#ffd84a');
  const col = new THREE.Color(), glo = new THREE.Color();
  for (let py = 0; py < H; py++) {
    const y = (1 - (py + 0.5) / H) * 2 * R - R;
    for (let px = 0; px < W; px++) {
      const s = (px + 0.5) / W * R, r = Math.hypot(s, y) / R, ang = Math.atan2(y, s);
      const wob = 0.004 * Math.sin(ang * 23 + 1.3) + 0.003 * Math.sin(ang * 51);
      const sw = Math.sin(ang * 7 + r * 26 + Math.sin(r * 41 + ang * 3) * 1.4), sw2 = Math.sin(ang * 13 - r * 60 + Math.sin(ang * 9) * 2);
      let line = 0;
      for (const b of [L_CRUST, L_UM, L_CORE, L_INNER]) line = Math.max(line, 1 - Math.abs(r - b - wob) / 0.004);
      if (r > 1.001) { col.set(0, 0, 0); glo.set(0, 0, 0); }
      else if (r > L_CRUST + wob) { const k = 0.5 + 0.5 * Math.sin(r * 900 + Math.sin(ang * 40) * 3); col.copy(crust).lerp(crust2, k * 0.5); glo.set(0, 0, 0); }
      else if (r > L_UM + wob) { col.copy(um).lerp(lm1, 0.25 + 0.2 * sw); glo.copy(um).multiplyScalar(0.18 + 0.06 * sw); }
      else if (r > L_CORE + wob) { const k = (L_UM - r) / (L_UM - L_CORE); col.copy(lm1).lerp(lm2, k * 0.8 + 0.2 * sw); glo.copy(col).multiplyScalar(0.3 + 0.25 * k + 0.08 * sw); }
      else if (r > L_INNER + wob) { const k = (L_CORE - r) / (L_CORE - L_INNER); col.copy(oc1).lerp(oc2, k * 0.7 + 0.25 * sw2); glo.copy(col).multiplyScalar(0.45 + 0.2 * k + 0.08 * sw2); }
      else { col.copy(oc2).lerp(ic1, smooth((L_INNER - r) / 0.06)); glo.copy(col).multiplyScalar(0.5 + 0.2 * smooth((L_INNER - r) / L_INNER)); }
      if (line > 0 && r > L_INNER + 0.01) { col.multiplyScalar(1 - 0.35 * line); glo.multiplyScalar(1 - 0.5 * line); }
      const i = (py * W + px) * 4;
      ic.data[i] = col.r * 255; ic.data[i + 1] = col.g * 255; ic.data[i + 2] = col.b * 255; ic.data[i + 3] = 255;
      ig.data[i] = Math.min(255, glo.r * 160); ig.data[i + 1] = Math.min(255, glo.g * 160); ig.data[i + 2] = Math.min(255, glo.b * 160); ig.data[i + 3] = 255;
    }
  }
  cc.getContext('2d').putImageData(ic, 0, 0); gc.getContext('2d').putImageData(ig, 0, 0);
  const tx = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(1 / R, 1 / (2 * R)); t.offset.set(0, 0.5); return t; };
  return { map: tx(cc), glow: tx(gc) };
}
// the drill site's cut face: snow, soil, then bands of rock that get hotter with depth; km marks every 2 km (6 m = 1 km)
const KD = 72, KM = KD / 12, KW = 120, KZ = 120, KB = 84;  // block: x in [-60, 60], z in [-120, 0], y in [-84, 0]
function strataTex(withMarks) {
  return P.texOf(512, 2048, (g, w, h) => {
    const r = mulberry(61), mpp = KB / h;           // metres per pixel (vertical)
    const bands = ['#c8a2a0', '#9a8a8e', '#d4b0a0', '#7a6e78', '#b8a6a6', '#8c7a80', '#cfae98', '#6e6470'];
    let y = 0, k = 0;
    while (y < h) { const hh = 40 + r() * 140; g.fillStyle = bands[k++ % bands.length]; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.012 + k) * 10); g.lineTo(w, y + hh + 20); g.lineTo(0, y + hh + 20); g.fill(); y += hh; }
    for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,250,250' : '30,20,30'},${r() * 0.22})`; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2); }
    // heat with depth
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,90,20,0)'); gr.addColorStop(0.55, 'rgba(255,90,20,0.05)'); gr.addColorStop(0.86, 'rgba(230,50,20,0.35)'); gr.addColorStop(1, 'rgba(255,60,20,0.6)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // snow + soil on top
    g.fillStyle = '#5a4434'; g.fillRect(0, 0, w, 3.2 / mpp); g.fillStyle = '#f2f6fb'; g.fillRect(0, 0, w, 1.0 / mpp);
    if (withMarks) {
      g.font = P.FONT(30); g.textAlign = 'left'; g.textBaseline = 'middle';
      for (let km = 2; km <= 12; km += 2) { const yy = km * KM / mpp; g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(w * 0.5 + 18, yy - 2, 60, 4); g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,0.5)'; g.strokeText(`${km} KM`, w * 0.5 + 90, yy); g.fillText(`${km} KM`, w * 0.5 + 90, yy); }
    }
  });
}

// ---------------------------------------------------------------- your house: our own design (mint painted brick, coral roof)
const HW = 9, HD = 7, F0 = 0.5, WH = 6.2, EAVE = F0 + WH, RH = 3.0, RIDGE = EAVE + RH, DECK = 0.6;
function makeMyHouse() {
  const g = new THREE.Group();
  const bt = brickTex(MINTH, '#e6faf2', 4);
  const wm = (rx, ry) => { const t = bt.clone(); t.repeat.set(rx, ry); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, roughness: 0.85 }); };
  const fm = wm(2.8, 1.9), sm = wm(2.2, 1.9), gm = wm(0.31, 0.31);
  const trim = std('#ffffff', { roughness: 0.5 }), coral = std(CORAL, { roughness: 0.6 });
  mesh(g, new THREE.BoxGeometry(HW + 0.3, F0, HD + 0.3), std('#9a8f86', { roughness: 0.95 }), [0, F0 / 2, 0]);
  mesh(g, new THREE.BoxGeometry(HW, WH, 0.25), fm, [0, F0 + WH / 2, HD / 2 - 0.125]);
  mesh(g, new THREE.BoxGeometry(HW, WH, 0.25), fm, [0, F0 + WH / 2, -HD / 2 + 0.125]);
  for (const s of [-1, 1]) mesh(g, new THREE.BoxGeometry(0.25, WH, HD - 0.5), sm, [s * (HW / 2 - 0.125), F0 + WH / 2, 0]);
  for (const s of [-1, 1]) for (const z of [-1, 1]) mesh(g, new THREE.BoxGeometry(0.3, WH, 0.3), trim, [s * HW / 2, F0 + WH / 2, z * HD / 2]);
  mesh(g, new THREE.BoxGeometry(HW + 0.2, 0.22, HD + 0.2), trim, [0, EAVE - 0.05, 0]);
  mesh(g, new THREE.BoxGeometry(HW + 0.1, 0.16, 0.1), trim, [0, F0 + 3.2, HD / 2 + 0.05]);
  const tri = new THREE.Shape(); tri.moveTo(-HD / 2, 0); tri.lineTo(HD / 2, 0); tri.lineTo(0, RH); tri.closePath();
  const pg = new THREE.ExtrudeGeometry(tri, { depth: HW, bevelEnabled: false }); pg.translate(0, 0, -HW / 2); pg.rotateY(Math.PI / 2);
  mesh(g, pg, gm, [0, EAVE, 0]);
  const rt = shingleTex(CORAL, 11); rt.repeat.set(5, 3);
  const roofM = new THREE.MeshStandardMaterial({ color: 0xffffff, map: rt, roughness: 0.8 });
  const a = Math.atan2(RH, HD / 2), Ls = Math.hypot(HD / 2, RH) + 0.75;
  for (const s of [-1, 1]) { const sl = mesh(g, new THREE.BoxGeometry(HW + 1.0, 0.2, Ls), roofM, [0, RIDGE - Math.sin(a) * (Ls / 2 - 0.05) + Math.cos(a) * 0.1, s * (Math.cos(a) * (Ls / 2 - 0.05) + Math.sin(a) * 0.1)]); sl.rotation.x = s * a; }
  mesh(g, new THREE.BoxGeometry(HW + 1.1, 0.22, 0.32), coral, [0, RIDGE + 0.15, 0]);
  const dz = HD / 2 - 0.35;
  mesh(g, new THREE.BoxGeometry(2.4, 1.9, 2.8), fm, [0, EAVE + 0.95, dz - 1.4]);
  const dtri = new THREE.Shape(); dtri.moveTo(-1.45, 0); dtri.lineTo(1.45, 0); dtri.lineTo(0, 1.1); dtri.closePath();
  const dg = new THREE.ExtrudeGeometry(dtri, { depth: 3.2, bevelEnabled: false }); dg.translate(0, 0, -3.2);
  mesh(g, dg, [trim, roofM], [0, EAVE + 1.9, dz + 0.25]);
  const glass = new THREE.MeshStandardMaterial({ color: '#bfe6ff', roughness: 0.06, metalness: 0.35, emissive: '#fff4d8', emissiveIntensity: 0.18 });
  mesh(g, new THREE.CircleGeometry(0.55, 32), glass, [0, EAVE + 0.95, dz + 0.02], { cast: false });
  mesh(g, new THREE.TorusGeometry(0.58, 0.07, 10, 32), trim, [0, EAVE + 0.95, dz + 0.03]);
  const cb = brickTex('#e4573f', '#f6d0c4', 9); cb.repeat.set(0.5, 1.2);
  mesh(g, new THREE.BoxGeometry(1.0, 3.6, 1.0), new THREE.MeshStandardMaterial({ color: 0xffffff, map: cb, roughness: 0.9 }), [2.9, RIDGE - 0.4, -1.7]);
  mesh(g, new THREE.BoxGeometry(1.25, 0.22, 1.25), trim, [2.9, RIDGE + 1.45, -1.7]);
  const win = (x, y, w, h, box) => {
    mesh(g, new THREE.BoxGeometry(w + 0.26, h + 0.26, 0.12), trim, [x, y, HD / 2 + 0.04]);
    mesh(g, new THREE.BoxGeometry(w, h, 0.05), glass, [x, y, HD / 2 + 0.09], { cast: false });
    mesh(g, new THREE.BoxGeometry(0.07, h, 0.08), trim, [x, y, HD / 2 + 0.11]); mesh(g, new THREE.BoxGeometry(w, 0.07, 0.08), trim, [x, y, HD / 2 + 0.11]);
    for (const s of [-1, 1]) mesh(g, new THREE.BoxGeometry(0.42, h + 0.1, 0.06), coral, [x + s * (w / 2 + 0.36), y, HD / 2 + 0.06]);
    if (box) { mesh(g, new THREE.BoxGeometry(w + 0.2, 0.28, 0.34), std('#ffffff'), [x, y - h / 2 - 0.25, HD / 2 + 0.2]); g.add(makeFlowers(16, (r) => [x + (r() - 0.5) * w, HD / 2 + 0.2 + (r() - 0.5) * 0.15], { colors: [0xff4d6d, 0xffd23f, 0xff8c42, 0xffffff, 0xc77dff], size: 0.07, stem: 0.12, seed: Math.round(x * 10 + y) }).translateY(y - h / 2 - 0.12)); }
  };
  win(-2.9, F0 + 1.7, 1.5, 1.6, true); win(2.9, F0 + 1.7, 1.5, 1.6, true);
  win(-2.9, F0 + 4.6, 1.3, 1.5, false); win(0, F0 + 4.6, 1.3, 1.5, false); win(2.9, F0 + 4.6, 1.3, 1.5, false);
  mesh(g, new THREE.BoxGeometry(1.5, 2.6, 0.1), trim, [0, F0 + 1.25, HD / 2 + 0.03]);
  mesh(g, new THREE.BoxGeometry(1.2, 2.35, 0.08), std('#ffc93c', { roughness: 0.45 }), [0, F0 + 1.17, HD / 2 + 0.07]);
  mesh(g, new THREE.CircleGeometry(0.26, 24), glass, [0, F0 + 1.85, HD / 2 + 0.12], { cast: false });
  mesh(g, new THREE.SphereGeometry(0.06, 10, 8), std('#e8c060', { metalness: 0.8, roughness: 0.3 }), [0.42, F0 + 1.1, HD / 2 + 0.14]);
  const pz = HD / 2 + 1.15, wood = std('#f4efe6', { roughness: 0.7 });
  mesh(g, new THREE.BoxGeometry(7.6, 0.2, 2.3), std('#c9a27a', { roughness: 0.8 }), [0, DECK - 0.1, pz]);
  mesh(g, new THREE.BoxGeometry(7.6, DECK - 0.2, 2.3), std('#9a8f86'), [0, (DECK - 0.2) / 2, pz]);
  for (const x of [-3.7, -1.0, 1.0, 3.7]) mesh(g, new THREE.BoxGeometry(0.2, 2.9, 0.2), wood, [x, DECK + 1.45, pz + 1.05]);
  const pr = mesh(g, new THREE.BoxGeometry(8.0, 0.16, 2.7), roofM, [0, DECK + 3.0, pz + 0.1]); pr.rotation.x = 0.16;
  for (const [x0, x1] of [[-3.7, -1.0], [1.0, 3.7]]) {
    mesh(g, new THREE.BoxGeometry(x1 - x0, 0.1, 0.12), wood, [(x0 + x1) / 2, DECK + 0.95, pz + 1.05]);
    for (let x = x0 + 0.2; x < x1 - 0.1; x += 0.22) mesh(g, new THREE.BoxGeometry(0.05, 0.85, 0.05), wood, [x, DECK + 0.45, pz + 1.05], { cast: false });
  }
  for (const s of [-1, 1]) mesh(g, new THREE.BoxGeometry(0.1, 0.95, 2.3), wood, [s * 3.75, DECK + 0.48, pz]);
  for (let k = 0; k < 3; k++) mesh(g, new THREE.BoxGeometry(1.9, 0.2, 0.32), std('#c9a27a'), [0, 0.1 + k * 0.17, pz + 1.3 + (2 - k) * 0.3]);
  const bench = new THREE.Group(); bench.position.set(-1.75, DECK, HD / 2 + 0.45); g.add(bench);
  mesh(bench, new THREE.BoxGeometry(1.3, 0.08, 0.5), std('#ffd23f', { roughness: 0.6 }), [0, 0.45, 0]);
  mesh(bench, new THREE.BoxGeometry(1.3, 0.5, 0.06), std('#ffd23f', { roughness: 0.6 }), [0, 0.75, -0.24]);
  return g;
}

// ---------------------------------------------------------------- a lattice drill tower (our own design)
function makeDerrick(h = 40, base = 8, top = 2.2, { paint = '#e8452a', bulbs = true } = {}) {
  const g = new THREE.Group(), red = std(paint, { roughness: 0.5, metalness: 0.3 }), white = std('#f2f2ee', { roughness: 0.5, metalness: 0.3 });
  const at = (u, sx, sz) => { const w = lerp(base, top, u) / 2; return v3(sx * w, u * h, sz * w); };
  const bar = (a, b, r, m) => { const d = b.clone().sub(a), L = d.length(); const c = mesh(g, new THREE.CylinderGeometry(r, r, L, 6), m, [0, 0, 0]); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); return c; };
  const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], NL = 8;
  for (const [sx, sz] of C) for (let k = 0; k < NL; k++) bar(at(k / NL, sx, sz), at((k + 1) / NL, sx, sz), h * 0.006, k % 2 ? white : red);
  for (let k = 1; k <= NL; k++) for (let i = 0; i < 4; i++) { const [ax, az] = C[i], [bx, bz] = C[(i + 1) % 4]; bar(at(k / NL, ax, az), at(k / NL, bx, bz), h * 0.004, red); bar(at((k - 1) / NL, ax, az), at(k / NL, bx, bz), h * 0.0028, white); }
  mesh(g, new THREE.BoxGeometry(top * 1.3, h * 0.03, top * 1.3), red, [0, h, 0]);
  const lamp = mesh(g, new THREE.SphereGeometry(h * 0.012, 10, 8), P.glowMat('#ff3030', 4), [0, h * 1.03, 0], { cast: false });
  if (bulbs) {
    const pts = []; for (const [sx, sz] of C) for (let k = 1; k < 16; k++) pts.push(at(k / 16, sx * 1.02, sz * 1.02));
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(h * 0.005, 8, 6), P.glowMat('#ffd68a', 3), pts.length);
    const M = new THREE.Matrix4(); pts.forEach((p, i) => { M.makeTranslation(p.x, p.y, p.z); im.setMatrixAt(i, M); }); noOcclude(im); g.add(im);
  }
  return { g, lamp };
}

export function buildWorld(renderer, EVENTS) {
  const DUR = EVENTS.scene_end;
  JOINS.length = 0; JOINS.push(...SJ);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35;
  const SETS = {}, FOG = { P: null };
  const mk = (k) => { const g = new THREE.Group(); g.position.copy(O[k]); g.visible = false; scene.add(g); SETS[k] = g; return g; };
  const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _S = v3(), _P = v3(), _E = new THREE.Euler();

  // ---------------------------------------------------------------- people (made up: "you", the drill crew)
  PRESETS.you = { height: 1.78, build: 1.0, skin: '#d9a07e', eye: '#4a3020',
    face: { long: 1.1, width: 0.96, jaw: 0.85, chin: 0.9, cheek: 0.95, brow: 0.9, nose: { len: 1.0, width: 1.05, tip: 1.05, bridge: 0.95 }, lips: 1.0, ears: 1.0, smileLines: 0.8 },
    hair: { style: 'short', color: '#3a2416', grey: 0, vol: 1.3, hairline: 0.4 }, brows: '#2e1c10', beard: null,
    outfit: { kind: 'tee', top: '#3a8ff0', pants: '#40506e', shoes: '#ffffff' } };
  PRESETS.crewA = { ...PRESETS.mB, outfit: { kind: 'sweater', top: '#ff7a1a', pants: '#2c3450', shoes: '#3a2a1a' } };
  PRESETS.crewB = { ...PRESETS.wC, outfit: { kind: 'sweater', top: '#2ec4b6', pants: '#3a3040', shoes: '#3a2a1a' } };
  const H = {};
  for (const [k, seed] of [['you', 1], ['crewA', 31], ['crewB', 32]]) { H[k] = makeHuman(k, seed); scene.add(H[k].root); }
  const hat = (color, hard) => { const g = new THREE.Group(); const m = std(color, { roughness: hard ? 0.35 : 0.95 }); mesh(g, new THREE.SphereGeometry(0.13, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), m, [0, 0, 0]); if (hard) { mesh(g, new THREE.CylinderGeometry(0.165, 0.165, 0.014, 26), m, [0, 0.003, 0.025]); } else { mesh(g, new THREE.TorusGeometry(0.125, 0.03, 8, 24).rotateX(Math.PI / 2), m, [0, 0.01, 0]); mesh(g, new THREE.SphereGeometry(0.045, 10, 8), std('#ffffff', { roughness: 1 }), [0, 0.135, 0]); } g.position.set(0, 0.05, -0.005); return g; };
  H.crewA.head.add(hat('#ffd23f', true)); H.crewB.head.add(hat('#ff3b4e', false));
  const crouch = (Hm, k) => { const sc = Hm.P.height / 1.82; for (const s of ['L', 'R']) { Hm.legs[s].hp.rotation.x = -1.0 * k; Hm.legs[s].kn.rotation.x = 1.8 * k; Hm.legs[s].an.rotation.x = -0.8 * k; } Hm.hips.position.y -= (0.3 * k) / sc; };
  const pose = (k, t, o) => { const Hm = H[k]; Hm.update(t, o); Hm.root.visible = true; Hm.root.updateMatrixWorld(true); return Hm; };
  const headOf = (k) => H[k].head.getWorldPosition(v3());
  const EX = (list, t) => exprAt(list, t);

  // =====================================================================================================================
  // P. the tiny planet
  const PS = mk('P');
  const hemi = new THREE.HemisphereLight('#d8ecff', '#7a6a9a', 1.0); PS.add(hemi);
  const P_sun = sun(PS, '#fff2dc', 3.4, 22, 320);
  // the sky: a sphere that follows the camera; blue near the surface, deep space (with stars) further out or inside the cut-away
  const skyU = { up: { value: v3(0, 1, 0) }, alt: { value: 0 }, sun: { value: v3(0.4, 0.8, 0.5).normalize() } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2500, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 up, sun; uniform float alt; varying vec3 vDir;
      void main(){ vec3 d = normalize(vDir); float h = dot(d, up);
        vec3 day = mix(vec3(0.55, 0.8, 1.0), vec3(0.12, 0.42, 0.92), smoothstep(-0.05, 0.7, h));
        vec3 space = mix(vec3(0.05, 0.04, 0.16), vec3(0.12, 0.07, 0.3), 0.5 + 0.5 * d.y) + vec3(0.25, 0.08, 0.35) * pow(max(0.0, 1.0 - abs(d.y * 1.6 + 0.2)), 3.0) * 0.35;
        vec3 c = mix(day, space, alt);
        float s = max(dot(d, sun), 0.0); c += vec3(1.0, 0.7, 0.35) * pow(s, 12.0) * mix(0.5, 0.35, alt) + vec3(1.0, 0.92, 0.75) * pow(s, 900.0) * 5.0;
        gl_FragColor = vec4(c, 1.0); }`,
  }));
  sky.renderOrder = -10; noOcclude(sky); PS.add(sky);
  const stars = (() => { const q = mulberry(7), n = 2400, pos = new Float32Array(n * 3), colA = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const d = v3(q() * 2 - 1, q() * 2 - 1, q() * 2 - 1).normalize().multiplyScalar(2200); pos.set([d.x, d.y, d.z], i * 3); const c = new THREE.Color().setHSL(0.55 + q() * 0.2, 0.5, 0.75 + q() * 0.25); colA.set([c.r, c.g, c.b], i * 3); } const gm = new THREE.BufferGeometry(); gm.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gm.setAttribute('color', new THREE.BufferAttribute(colA, 3)); const p = new THREE.Points(gm, new THREE.PointsMaterial({ size: 3.2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, fog: false })); p.renderOrder = -9; noOcclude(p); return p; })();
  PS.add(stars);
  // the planet shell: a full cap at each pole (0-20 degrees) and the rest with the quarter (x > 0, z > 0) cut away
  const surf = surfaceTex();
  const shellMat = new THREE.MeshStandardMaterial({ map: surf, roughness: 0.75, metalness: 0.0 });
  const shellPiece = (phiLen, th0, thLen, ws, hs) => {
    const gm = new THREE.SphereGeometry(R, ws, hs, Math.PI, phiLen, th0, thLen);
    const p = gm.attributes.position, uv = gm.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      uv.setX(i, uv.getX(i) * phiLen / (2 * Math.PI));
      uv.setY(i, 1 - Math.acos(clamp(p.getY(i) / R, -1, 1)) / Math.PI);
      if (Math.abs(p.getY(i)) > CY) p.setY(i, Math.sign(p.getY(i)) * CY);
    }
    gm.computeVertexNormals(); return gm;
  };
  const planet = new THREE.Group(); PS.add(planet);
  const TH0 = Math.asin(TR / R);
  mesh(planet, shellPiece(2 * Math.PI, TH0, 20 * D2R - TH0, 160, 24), shellMat, [0, 0, 0], { cast: false });
  mesh(planet, shellPiece(2 * Math.PI, 160 * D2R, 20 * D2R - TH0, 160, 24), shellMat, [0, 0, 0], { cast: false });
  mesh(planet, shellPiece(1.5 * Math.PI, 20 * D2R, 140 * D2R, 140, 96), shellMat, [0, 0, 0], { cast: false });
  // the cut faces (z = 0 and x = 0 half planes) and the undersides of the two polar lids
  const LT = layerTex();
  const rockN = normalTex(256, bumpy(41, 700, 9), { strength: 2.4 }); rockN.repeat.set(0.3, 0.3);
  const faceMat = new THREE.MeshStandardMaterial({ map: LT.map, emissiveMap: LT.glow, emissive: '#ffffff', emissiveIntensity: 1.0, roughness: 0.9, normalMap: rockN, normalScale: new THREE.Vector2(0.7, 0.7), side: THREE.DoubleSide });
  const fs = new THREE.Shape(); fs.moveTo(TR, -YC); fs.lineTo(LR, -YC); fs.absarc(0, 0, R, -70 * D2R, 70 * D2R, false); fs.lineTo(TR, YC); fs.closePath();
  const faceGeo = new THREE.ShapeGeometry(fs, 96);
  const f1 = mesh(planet, faceGeo, faceMat, [0, 0, 0], { cast: false });                    // azimuth 0: the z = 0 plane, x > 0
  const f2 = mesh(planet, faceGeo, faceMat, [0, 0, 0], { cast: false }); f2.rotation.y = -Math.PI / 2; // azimuth 90: the x = 0 plane, z > 0
  const lidTex = P.texOf(512, 512, (g, w, h) => { g.fillStyle = '#8a6446'; g.fillRect(0, 0, w, h); const r = mulberry(8); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '200,160,110' : '60,40,30'},${r() * 0.3})`; g.fillRect(r() * w, r() * h, 3, 3); } });
  lidTex.wrapS = lidTex.wrapT = THREE.RepeatWrapping; lidTex.repeat.set(4, 4);
  const lidMat = new THREE.MeshStandardMaterial({ map: lidTex, roughness: 0.95, normalMap: rockN, side: THREE.DoubleSide });
  for (const s of [1, -1]) { const lg = new THREE.RingGeometry(TR, LR, 40, 1, 0, Math.PI / 2); lg.rotateX(Math.PI / 2); mesh(planet, lg, lidMat, [0, s * YC, 0], { cast: false }); }
  // the inner core glow (a soft sprite at the centre)
  const coreGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,250,220,0.95)'); gr.addColorStop(0.25, 'rgba(255,210,120,0.55)'); gr.addColorStop(0.6, 'rgba(255,140,40,0.18)'); gr.addColorStop(1, 'rgba(255,100,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  coreGlow.scale.set(12, 12, 1); coreGlow.position.set(4, 0, 4); noOcclude(coreGlow); planet.add(coreGlow);
  // the tunnel: open on the cut-away side, closed under the lids; lit rings every 3 m
  const tunTex = P.texOf(64, 512, (g, w, h) => { g.fillStyle = '#2a2e3a'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 64) { g.fillStyle = '#3a4050'; g.fillRect(0, y + 8, w, 46); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, y + 8, w, 3); } });
  const tunGlow = P.texOf(64, 512, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 64) { g.fillStyle = '#5ff0ff'; g.fillRect(0, y, w, 6); } });
  const tunLen = 2 * CY, rep = tunLen / 24;
  for (const t of [tunTex, tunGlow]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, rep); }
  const tunMat = new THREE.MeshStandardMaterial({ map: tunTex, emissiveMap: tunGlow, emissive: '#ffffff', emissiveIntensity: 1.6, roughness: 0.4, metalness: 0.5, side: THREE.DoubleSide });
  mesh(planet, new THREE.CylinderGeometry(TR, TR, 2 * YC, 48, 1, true, Math.PI / 2, 1.5 * Math.PI), tunMat, [0, 0, 0], { cast: false });
  for (const s of [1, -1]) mesh(planet, new THREE.CylinderGeometry(TR, TR, CY - YC + 0.05, 48, 1, true), tunMat, [0, s * (YC + CY) / 2, 0], { cast: false });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#2a3040', emissive: '#5ff0ff', emissiveIntensity: 2.2, roughness: 0.3, metalness: 0.6 });
  const rims = [1, -1].map((s) => { const m = mesh(planet, new THREE.TorusGeometry(TR + 0.12, 0.14, 12, 48).rotateX(Math.PI / 2), rimMat, [0, s * (CY + 0.02), 0], { cast: false }); return m; });
  // embers floating in the tunnel (they streak past as you fall)
  const NEM = 700, embers = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffcf7a', toneMapped: false }), NEM); noOcclude(embers); planet.add(embers);
  const EMB = []; { const q = mulberry(71); for (let i = 0; i < NEM; i++) { const a = (90 + q() * 270) * D2R, r = 0.3 + q() * 0.85; EMB.push(v3(r * Math.cos(a), (q() * 2 - 1) * (CY - 1), r * Math.sin(a))); embers.setColorAt(i, new THREE.Color(['#ffcf7a', '#ff8a3a', '#7ff6ff', '#ffffff'][i % 4])); } }
  const setEmbers = (sp) => { EMB.forEach((p, i) => { _M.compose(p, _Q.identity(), _S.set(1, 1 + sp * 0.5, 1)); embers.setMatrixAt(i, _M); }); embers.instanceMatrix.needsUpdate = true; };
  setEmbers(0);
  // trees, little houses and clouds on the planet (made up), kept off the cut-away and the caps
  {
    const q = mulberry(91), tr = [], hs = [];
    let guard = 0;
    while ((tr.length < 520 || hs.length < 46) && guard++ < 40000) {
      const d = v3(q() * 2 - 1, q() * 2 - 1, q() * 2 - 1); if (d.lengthSq() > 1 || d.lengthSq() < 0.05) continue; d.normalize();
      const lat = Math.asin(d.y) / D2R; if (Math.abs(lat) > 66) continue;
      if (inWedge(d.x, d.z, 10)) continue;
      if (landF(d.x, d.y, d.z) < LAND + 0.05) continue;
      if (tr.length < 520) tr.push(d); else if (Math.abs(lat) < 55) hs.push(d);
    }
    const up = v3(0, 1, 0), M = new THREE.Matrix4(), Qn = new THREE.Quaternion(), Qs = new THREE.Quaternion(), c = new THREE.Color();
    const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), tr.length);
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.22, 1, 6).translate(0, 0.5, 0), std('#6a4a34'), tr.length);
    tr.forEach((d, i) => { const s = 0.8 + q() * 0.9; Qn.setFromUnitVectors(up, d); Qs.setFromAxisAngle(up, q() * 6).premultiply(Qn); const base = d.clone().multiplyScalar(R - 0.1);
      M.compose(base.clone().addScaledVector(d, 1.9 * s), Qs, v3(1.2 * s, 1.5 * s, 1.2 * s)); crown.setMatrixAt(i, M); crown.setColorAt(i, c.set(['#3f9a3a', '#5cbf3a', '#2e8a4a', '#7acb3a', '#ff9ab8'][i % 9 === 0 ? 4 : i % 4]));
      M.compose(base, Qs, v3(s, 1.4 * s, s)); trunk.setMatrixAt(i, M); });
    crown.castShadow = true; planet.add(crown, trunk);
    const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const walls = new THREE.InstancedMesh(box, std('#ffffff', { roughness: 0.8 }), hs.length);
    const rg = new THREE.ConeGeometry(0.78, 0.6, 4).rotateY(Math.PI / 4).translate(0, 1.3, 0);
    const roofs = new THREE.InstancedMesh(rg, std('#ffffff', { roughness: 0.7 }), hs.length);
    hs.forEach((d, i) => { Qn.setFromUnitVectors(up, d); Qs.setFromAxisAngle(up, q() * 6).premultiply(Qn); const base = d.clone().multiplyScalar(R - 0.05), s = 1.5 + q() * 0.8;
      M.compose(base, Qs, v3(s, s, s)); walls.setMatrixAt(i, M); walls.setColorAt(i, c.set(PASTELS[i % PASTELS.length])); roofs.setMatrixAt(i, M); roofs.setColorAt(i, c.set(['#c0583a', '#5a6a8a', '#8a5aa0', '#e8452a'][i % 4])); });
    planet.add(walls, roofs);
    // puffy clouds on the far side of the planet
    const cm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading: true, emissive: '#c8d8ff', emissiveIntensity: 0.15 });
    for (let i = 0; i < 16; i++) {
      const a = (120 + q() * 220) * D2R, lat = (q() * 2 - 1) * 55 * D2R, d = v3(Math.cos(lat) * Math.cos(a), Math.sin(lat), Math.cos(lat) * Math.sin(a));
      const cg = new THREE.Group(); cg.position.copy(d).multiplyScalar(R + 9 + q() * 7); cg.quaternion.setFromUnitVectors(up, d); planet.add(cg);
      for (let k = 0; k < 6; k++) mesh(cg, new THREE.IcosahedronGeometry(2.2 + q() * 2.2, 1), cm, [(q() - 0.5) * 9, (q() - 0.5) * 1.6, (q() - 0.5) * 5], { cast: false });
    }
  }
  // the thin glow of air around the planet
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.05, 64, 32, Math.PI, 1.5 * Math.PI), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - max(dot(vN, vV), 0.0), 3.0); gl_FragColor = vec4(vec3(0.35, 0.7, 1.0) * f * 1.2, f); }',
  })); noOcclude(atmo); planet.add(atmo);

  // ---------------------------------------------------------------- your backyard on the north pole
  const yard = new THREE.Group(); yard.position.set(0, CY, 0); PS.add(yard);
  const gt = grassTex(); gt.repeat.set(10, 10);
  mesh(yard, new THREE.RingGeometry(TR + 0.25, CR - 0.15, 64, 4).rotateX(-Math.PI / 2), std(0xffffff, { map: gt, roughness: 0.95 }), [0, 0.02, 0], { cast: false });
  mesh(yard, new THREE.RingGeometry(TR, TR + 0.45, 48).rotateX(-Math.PI / 2), std('#6a4a30', { roughness: 1 }), [0, 0.03, 0], { cast: false });
  const house = makeMyHouse(); house.scale.setScalar(0.85); house.position.set(-1.0, 0, -9.0); yard.add(house);
  const yTree = makeLeafyTree(mulberry(5), 1.1, 0x4f9a30); yTree.position.set(-8.0, 0, -2.5); yard.add(yTree);
  const yTree2 = makeLeafyTree(mulberry(6), 0.9, 0x6aaa2a); yTree2.position.set(8.2, 0, -6.0); yard.add(yTree2);
  const mbox = makeMailbox(); mbox.position.set(6.8, 0, 3.8); mbox.rotation.y = -0.6; yard.add(mbox);
  yard.add(makeFlowers(220, (r) => { const a = r() * Math.PI * 2, d = 4.0 + r() * 1.2; return [-1 + Math.cos(a) * d * 1.4, -9 + 5.2 + Math.abs(Math.sin(a)) * 1.2]; }, { colors: [0xff4d6d, 0xffd23f, 0xff8c42, 0xffffff, 0xc77dff, 0x3a86ff], seed: 88 }).translateY(0.03));
  yard.add(makeFlowers(120, (r) => [-6 + r() * 3, 3 + r() * 3], { colors: [0xff4d6d, 0xffd23f, 0xffffff], seed: 21 }).translateY(0.03));
  for (const [x, z, s] of [[-5.5, -4.6, 1.0], [3.6, -4.4, 0.9], [-9.5, 2.0, 1.1], [9.6, 1.4, 1.0]]) { const b = makeBush(mulberry(x * 7 + z), s, 0x3f8a2a); b.position.set(x, 0, z); yard.add(b); }
  // a little fence arc behind the house
  { const wood = std('#ffffff', { roughness: 0.6 }); for (let k = 0; k < 34; k++) { const a = (200 + k * 4.2) * D2R, d = 13.2; const p = mesh(yard, new THREE.BoxGeometry(0.12, 1.0, 0.06), wood, [Math.cos(a) * d, 0.5, Math.sin(a) * d]); p.rotation.y = -a + Math.PI / 2; } }
  // the dirt pile and the shovel
  const PILE = v3(-2.6, 0, -0.75);
  const pile = mesh(yard, new THREE.SphereGeometry(0.9, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), std('#6a4a30', { roughness: 1, flatShading: true }), [PILE.x, 0, PILE.z]); pile.scale.set(1.0, 0.55, 0.85);
  const shovel = new THREE.Group(); yard.add(shovel);
  mesh(shovel, new THREE.CylinderGeometry(0.025, 0.025, 1.25, 8), std('#c8904a', { roughness: 0.6 }), [0, 0.62 + 0.18, 0]);
  mesh(shovel, new THREE.BoxGeometry(0.24, 0.03, 0.06), std('#2a2a30'), [0, 1.45 + 0.02, 0]);
  const blade = mesh(shovel, new THREE.BoxGeometry(0.24, 0.3, 0.02), std('#9aa4b0', { metalness: 0.8, roughness: 0.35 }), [0, 0.12, 0]);
  void blade;
  // dirt clumps flying off the shovel (the ending)
  const NDC = 30, clumps = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.07, 0), std('#6a4a30', { roughness: 1 }), NDC); noOcclude(clumps); yard.add(clumps);
  // the south island
  const isle = new THREE.Group(); isle.position.set(0, -CY, 0); isle.rotation.z = Math.PI; PS.add(isle);  // isle-local +y points away from the planet (world -y)
  { const st = sandTex(); st.repeat.set(5, 5);
    mesh(isle, new THREE.RingGeometry(TR + 0.25, 7.5, 64, 3).rotateX(-Math.PI / 2), std(0xffffff, { map: st, roughness: 1 }), [0, 0.03, 0], { cast: false });
    const q = mulberry(14); for (const [x, z, s] of [[-4.2, -2.4, 1.0], [-2.6, -4.6, 0.85], [4.6, -3.2, 0.95]]) { const p = makePalm(q, s); p.position.set(x, 0, z); isle.add(p); }
    for (const [x, z] of [[-5.2, 2.2], [2.8, -5.6]]) { const b = makeBush(q, 0.7, 0x4caa3a); b.position.set(x, 0, z); isle.add(b); }
    const ball = mesh(isle, new THREE.SphereGeometry(0.3, 20, 14), std('#ff3b4e', { roughness: 0.4 }), [3.6, 0.3, 2.8]); void ball;
    mesh(isle, new THREE.RingGeometry(7.5, 9.5, 64, 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#9ff4f0', roughness: 0.2, transparent: true, opacity: 0.6 }), [0, 0.02, 0], { cast: false }); }
  // you: a pivot at your middle (so the flip at the centre spins you around your belly), your feet hang 0.9 m below it
  const FALL = new THREE.Group(); PS.add(FALL);
  const youLight = new THREE.PointLight('#ffb070', 40, 16, 1.6); PS.add(youLight);
  // the little Sun for the comparison (n3), the tiny drill rig on the crust (n4, n7), the measuring line (n7)
  const sunBall = new THREE.Group(); PS.add(sunBall);
  { const st = P.texOf(512, 256, (g, w, h) => { g.fillStyle = '#ffb020'; g.fillRect(0, 0, w, h); const r = mulberry(3); for (let i = 0; i < 1600; i++) { const x = r() * w, y = r() * h, rr = 3 + r() * 9; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(255,${200 + r() * 55},${80 + r() * 100},0.8)`); gr.addColorStop(1, 'rgba(255,140,20,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); } });
    mesh(sunBall, new THREE.SphereGeometry(5, 40, 24), new THREE.MeshBasicMaterial({ map: st, color: '#ffffff', toneMapped: false }), [0, 0, 0], { cast: false });
    const sg = coreGlow.clone(); sg.material = coreGlow.material.clone(); sg.material.opacity = 0.7; sg.scale.set(19, 19, 1); sg.position.set(0, 0, 0); sunBall.add(sg); }
  noOcclude(sunBall);
  const PD_UP = v3(Math.sin(34 * D2R) * Math.cos(-3 * D2R), Math.cos(34 * D2R), Math.sin(34 * D2R) * Math.sin(-3 * D2R)).normalize();
  const PD = PD_UP.clone().multiplyScalar(R);
  const miniRig = makeDerrick(3.2, 0.9, 0.25, { bulbs: false }); miniRig.g.position.copy(PD); miniRig.g.quaternion.setFromUnitVectors(v3(0, 1, 0), PD_UP); PS.add(miniRig.g);
  { const shed = mesh(miniRig.g, new THREE.BoxGeometry(1.2, 0.6, 0.7), std('#4a7ab8', { roughness: 0.6 }), [1.1, 0.3, 0.3]); void shed; }
  const PDF = v3(Math.sin(34 * D2R) * R, Math.cos(34 * D2R) * R, 0);   // the same spot on the z = 0 cut face
  const ruler = new THREE.Group(); PS.add(ruler);
  { const d = PDF.clone().negate(), L = d.length();
    const line = mesh(ruler, new THREE.CylinderGeometry(0.28, 0.28, L, 10), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), [0, 0, 0], { cast: false });
    line.position.copy(PDF).multiplyScalar(0.5).add(v3(0, 0, 0.35)); line.quaternion.setFromUnitVectors(v3(0, 1, 0), d.clone().normalize());
    const tip = mesh(ruler, new THREE.SphereGeometry(0.75, 16, 12), new THREE.MeshBasicMaterial({ color: '#ff3b4e', toneMapped: false }), [PDF.x, PDF.y, 0.4], { cast: false });
    const ring = mesh(ruler, new THREE.TorusGeometry(3.0, 0.22, 10, 40), new THREE.MeshBasicMaterial({ color: '#ff3b4e', toneMapped: false }), [PDF.x, PDF.y, 0.4], { cast: false }); void tip; void ring;
    mesh(ruler, new THREE.SphereGeometry(0.75, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), [0, 0, 0.4], { cast: false }); }
  noOcclude(ruler);
  // the path preview in the hook: glowing dots down the tunnel to the far side
  const NDOT = 40, dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffe066', toneMapped: false }), NDOT); noOcclude(dots); PS.add(dots);
  // tags (P)
  const tag38 = makeTag('38 MIN', 1.4, { bg: '#3a86ff', px: 170 }); PS.add(tag38);
  const tagOther = makeTag('OTHER SIDE', 70, { bg: '#ff3b4e', px: 130 }); PS.add(tagOther);
  const tagClock = makeTag('0 MIN', 0.82, { bg: '#3a86ff', px: 150, sub: 'FALLING FOR' }); PS.add(tagClock);
  const tagSpeed = makeTag('0 KM/S', 0.82, { bg: '#ff3b4e', px: 150, sub: 'SPEED' }); PS.add(tagSpeed);
  const tagGrav = makeTag('GRAVITY', 1.0, { bg: '#8338ec', px: 150 }); PS.add(tagGrav);
  const arrow = new THREE.Group(); PS.add(arrow);
  { const am = new THREE.MeshBasicMaterial({ color: '#b38cff', toneMapped: false }); mesh(arrow, new THREE.CylinderGeometry(0.12, 0.12, 1.6, 10), am, [0, 0.8, 0], { cast: false }); mesh(arrow, new THREE.ConeGeometry(0.34, 0.7, 14), am, [0, 1.95, 0], { cast: false }); }
  noOcclude(arrow);
  const tag6000 = makeTag('~6,000 °C', 0.95, { bg: '#ff3b4e', px: 150, sub: 'THE CORE' }); PS.add(tag6000);
  const tagSun = makeTag("= SUN'S SURFACE", 18, { bg: '#ff8a2a', px: 110 }); PS.add(tagSun);
  const tagDeep = makeTag('HOW DEEP?', 1.3, { bg: '#8338ec', px: 150 }); PS.add(tagDeep);
  const tag02 = makeTag('0.2 %', 1.6, { bg: '#ff3b4e', px: 190, sub: 'OF THE WAY' }); PS.add(tag02);
  const tagRad = makeTag('6,371 KM', 42, { bg: '#1a1a2a', fg: '#ffffff', px: 150, sub: 'TO THE CENTRE' }); PS.add(tagRad);
  const tag12 = makeTag('12 KM', 14, { bg: '#ff3b4e', px: 170 }); PS.add(tag12);

  // =====================================================================================================================
  // K. the Arctic drill site: a floating cut-out block of ground
  const K = mk('K');
  const K_sunDir = v3(-0.6, 0.18, -0.75).normalize();
  const skyK = new THREE.Mesh(new THREE.SphereGeometry(1600, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#060c2a') }, mid: { value: new THREE.Color('#1e3a80') }, hor: { value: new THREE.Color('#ff7a5a') }, sun: { value: K_sunDir } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top, mid, hor, sun; varying vec3 vDir;
      void main(){ vec3 d = normalize(vDir); float y = d.y;
        vec3 c = mix(hor, mid, smoothstep(-0.1, 0.2, y)); c = mix(c, top, smoothstep(0.2, 0.8, y));
        c = mix(c, mid * 0.5, smoothstep(-0.05, -0.6, y));
        float s = max(dot(d, sun), 0.0); c += vec3(1.0, 0.55, 0.35) * pow(s, 6.0) * 0.45;
        gl_FragColor = vec4(c, 1.0); }`,
  }));
  skyK.renderOrder = -10; noOcclude(skyK); K.add(skyK);
  const kStars = stars.clone(); kStars.material = stars.material.clone(); kStars.material.opacity = 0.7; K.add(kStars);
  const K_hemi = new THREE.HemisphereLight('#8fb0ff', '#4a4a6a', 0.9); K.add(K_hemi);
  const K_moon = sun(K, '#b8ccff', 1.4, 40, 400); K_moon.position.copy(K_sunDir).multiplyScalar(160).add(v3(0, 60, 0));
  FOG.K = new THREE.Fog('#3a4f8a', 220, 1400);
  // the aurora: soft curtains of light
  const aurora = new THREE.Group(); K.add(aurora);
  const auroraMat = (c1, c2, ph) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { t: { value: 0 }, c1: { value: new THREE.Color(c1) }, c2: { value: new THREE.Color(c2) }, ph: { value: ph }, k: { value: 1 } },
    vertexShader: 'uniform float t, ph; varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; p.z += sin(p.x * 0.012 + t * 0.6 + ph) * 40.0 + sin(p.x * 0.031 - t * 0.4) * 14.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform float t, ph, k; uniform vec3 c1, c2; varying vec2 vUv; void main(){ float rays = 0.55 + 0.45 * sin(vUv.x * 160.0 + sin(vUv.x * 23.0 + t + ph) * 3.0); float a = smoothstep(0.0, 0.18, vUv.y) * pow(1.0 - vUv.y, 1.6) * rays * smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x); vec3 c = mix(c1, c2, vUv.y); gl_FragColor = vec4(c * a * 1.1 * k, a * k); }' });
  const AUR = [];
  for (const [x, z, w, h, ry, c1, c2, ph] of [[-80, -620, 1100, 260, 0.1, '#30ff9a', '#7a5aff', 0], [220, -520, 800, 200, -0.35, '#2affc8', '#ff5ad0', 2], [-300, -480, 700, 180, 0.4, '#5aff7a', '#3ac8ff', 4]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 80, 1), auroraMat(c1, c2, ph)); m.position.set(x, 90 + h / 2, z); m.rotation.y = ry; m.renderOrder = -8; noOcclude(m); aurora.add(m); AUR.push(m.material);
  }
  // the block of ground: snow on top, the cut faces show the rock
  const kst = snowTex(); kst.repeat.set(24, 24);
  const snowMat = std(0xffffff, { map: kst, roughness: 0.9 });
  mesh(K, new THREE.BoxGeometry(KW, 1, KZ), snowMat, [0, -0.5, -KZ / 2 - 0.02], { cast: false });
  const sideM = new THREE.MeshStandardMaterial({ map: strataTex(false), roughness: 0.95, emissive: '#ff6a2a', emissiveIntensity: 0.0 });
  const frontTex = strataTex(true);
  const frontM = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.95, normalMap: rockN, normalScale: new THREE.Vector2(0.5, 0.5) });
  rockN.wrapS = rockN.wrapT = THREE.RepeatWrapping;
  mesh(K, new THREE.PlaneGeometry(KW, KB), frontM, [0, -KB / 2, 0], { cast: false });
  for (const s of [-1, 1]) { const m = mesh(K, new THREE.PlaneGeometry(KZ, KB), sideM, [s * KW / 2, -KB / 2, -KZ / 2], { cast: false }); m.rotation.y = s * Math.PI / 2; }
  mesh(K, new THREE.PlaneGeometry(KW, KB), sideM, [0, -KB / 2, -KZ], { cast: false }).rotation.y = Math.PI;
  mesh(K, new THREE.PlaneGeometry(KW, KZ).rotateX(Math.PI / 2), std('#3a3040'), [0, -KB, -KZ / 2], { cast: false });
  // the borehole on the cut face (drawn as an x-ray line), the drill bit, the heat at the bottom
  const BHX = 0, BHZ = -4.5;
  const bore = mesh(K, new THREE.BoxGeometry(0.32, 1, 0.08), new THREE.MeshBasicMaterial({ color: '#ff8a3a' }), [0, 0, 0.06], { cast: false });
  const bit = new THREE.Group(); K.add(bit);
  mesh(bit, new THREE.ConeGeometry(0.6, 1.1, 16).rotateX(Math.PI), std('#e8e8f0', { metalness: 0.9, roughness: 0.25, emissive: '#ff8a3a', emissiveIntensity: 0.4 }), [0, -0.3, 0], { cast: false });
  const bitTeeth = mesh(bit, new THREE.TorusGeometry(0.5, 0.12, 6, 12).rotateX(Math.PI / 2), std('#ffd23f', { metalness: 0.8, roughness: 0.3 }), [0, 0.1, 0], { cast: false });
  void bitTeeth; bit.position.set(0, 0, 0.35); noOcclude(bit);
  const heat = new THREE.Sprite(coreGlow.material.clone()); heat.scale.set(26, 26, 1); noOcclude(heat); K.add(heat);
  // the 1970 site: the rig on its pad, the drill hall, floodlights, pipes, pines
  const site70 = new THREE.Group(); K.add(site70);
  const rig = makeDerrick(40, 8, 2.2); rig.g.position.set(BHX, 1.4, BHZ); site70.add(rig.g);
  mesh(site70, new THREE.BoxGeometry(18, 1.4, 9), std(0xffffff, { map: concTex(4), roughness: 0.9 }), [BHX - 3.5, 0.7, BHZ - 0.3]);
  const crewLight = new THREE.PointLight('#ffd6a0', 30, 9, 1.5); crewLight.position.set(-4.5, 4.2, 0.5); site70.add(crewLight);
  for (let k = 0; k < 6; k++) mesh(site70, new THREE.BoxGeometry(2.2, 0.22, 0.4), std('#b8b4ac'), [BHX - 5.2 - k * 0.0, 0.11 + k * 0.23, BHZ + 2.6 - k * 0.4]).rotation.y = 0;
  const kelly = mesh(site70, new THREE.CylinderGeometry(0.22, 0.22, 26, 8), new THREE.MeshStandardMaterial({ map: P.texOf(64, 64, (g) => { g.fillStyle = '#c8ccd4'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#3a3e48'; g.fillRect(0, 0, 18, 64); }), metalness: 0.8, roughness: 0.3 }), [BHX, 1.4 + 13, BHZ]);
  const table = mesh(site70, new THREE.CylinderGeometry(1.0, 1.0, 0.3, 24), std('#ff8a2a', { metalness: 0.5, roughness: 0.4 }), [BHX, 1.55, BHZ]);
  mesh(table, new THREE.BoxGeometry(0.6, 0.3, 0.3), std('#2a2a30'), [0.8, 0.2, 0]);
  { const hall = new THREE.Group(); hall.position.set(-6, 0, -20); site70.add(hall);
    const corr = P.texOf(256, 128, (g, w, h) => { g.fillStyle = '#5a7ab0'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(x, 0, 3, h); } });
    corr.wrapS = THREE.RepeatWrapping; corr.repeat.set(6, 1);
    mesh(hall, new THREE.BoxGeometry(32, 9, 11), std(0xffffff, { map: corr, roughness: 0.6, metalness: 0.3 }), [0, 4.5, 0]);
    mesh(hall, new THREE.BoxGeometry(33, 0.6, 12), std('#e8eef4', { roughness: 0.8 }), [0, 9.2, 0]);
    for (let k = 0; k < 9; k++) mesh(hall, new THREE.BoxGeometry(2.2, 1.2, 0.1), P.glowMat('#ffd890', 1.6), [-13 + k * 3.3, 5.6, 5.56], { cast: false });
    mesh(hall, new THREE.BoxGeometry(4, 5, 0.12), std('#ff7a1a'), [9, 2.5, 5.56]);
    mesh(hall, new THREE.CylinderGeometry(0.6, 0.7, 10, 14), std('#c8ccd4', { metalness: 0.5 }), [-12, 13, -2]); }
  const steam = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#e8eef8', roughness: 1, transparent: true, opacity: 0.75, depthWrite: false }), 12); noOcclude(steam); site70.add(steam);
  const flood = [];
  for (const [x, z] of [[9, -2], [-10, -6]]) { const g = new THREE.Group(); g.position.set(x, 0, z); site70.add(g); mesh(g, new THREE.CylinderGeometry(0.12, 0.16, 10, 8), std('#5a5e68', { metalness: 0.6 }), [0, 5, 0]); const l = mesh(g, new THREE.BoxGeometry(1.4, 0.7, 0.4), P.glowMat('#fff2c8', 3), [0, 10.2, 0], { cast: false }); l.lookAt(O.K.x + BHX, 1, O.K.z + BHZ); const pl = new THREE.PointLight('#ffe2b0', 70, 46, 1.4); pl.position.set(0, 9.5, 0); g.add(pl); flood.push(pl); }
  for (let k = 0; k < 14; k++) mesh(site70, new THREE.CylinderGeometry(0.18, 0.18, 9, 10).rotateZ(Math.PI / 2), std(['#c8ccd4', '#ff8a2a'][k % 2], { metalness: 0.6, roughness: 0.35 }), [9.5 + (k % 7) * 0.0, 0.3 + Math.floor(k / 7) * 0.38, -9 + (k % 7) * 0.38]);
  const pines = P.pineForest(240, (r) => { let x, z; do { x = (r() - 0.5) * (KW - 6); z = -6 - r() * (KZ - 10); } while (Math.abs(x) < 26 && z > -34); return [x, z]; }, { seed: 7, scale: [6, 12] });
  K.add(pines);
  // the ruins today: broken concrete, rusty pipes, and the sealed hole
  const ruins = new THREE.Group(); K.add(ruins);
  { const cm = std(0xffffff, { map: concTex(9), roughness: 0.95 }); const q = mulberry(44);
    for (let k = 0; k < 12; k++) { const x = -18 + k * 3.1, h = 1.5 + q() * 7; const w = mesh(ruins, new THREE.BoxGeometry(3.0, h, 0.5), cm, [x, h / 2, -20 + (q() - 0.5) * 1.2]); w.rotation.z = (q() - 0.5) * 0.08; }
    for (let k = 0; k < 7; k++) { const h = 1 + q() * 5; mesh(ruins, new THREE.BoxGeometry(0.5, h, 9), cm, [-19.5 + (k % 2) * 38, h / 2, -15 - k * 0.2]); }
    for (let k = 0; k < 9; k++) { const p = mesh(ruins, new THREE.CylinderGeometry(0.2, 0.2, 4 + q() * 5, 10), std(0xffffff, { map: rustTex(), roughness: 0.8 }), [-8 + q() * 16, 0.2, -10 - q() * 6]); p.rotation.set(Math.PI / 2, q() * 3, 0); }
    for (let k = 0; k < 30; k++) { const s = 0.3 + q() * 0.9; mesh(ruins, new THREE.DodecahedronGeometry(s, 0), cm, [-14 + q() * 28, s * 0.3, -6 - q() * 14]); }
    mesh(ruins, new THREE.BoxGeometry(2.4, 0.22, 2.4), cm, [BHX, 0.11, BHZ]); }
  const cap = new THREE.Group(); cap.position.set(BHX, 0.22, BHZ); ruins.add(cap);
  { const rm = std(0xffffff, { map: rustTex(), roughness: 0.75, metalness: 0.35 });
    mesh(cap, new THREE.CylinderGeometry(0.5, 0.52, 0.12, 40), rm, [0, 0.06, 0]);
    mesh(cap, new THREE.CylinderGeometry(0.36, 0.36, 0.06, 32), rm, [0, 0.15, 0]);
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; mesh(cap, new THREE.CylinderGeometry(0.035, 0.035, 0.07, 8), std('#5a3a2a', { metalness: 0.6, roughness: 0.6 }), [Math.cos(a) * 0.43, 0.14, Math.sin(a) * 0.43]); }
    mesh(cap, new THREE.TorusGeometry(0.36, 0.02, 6, 32).rotateX(Math.PI / 2), std('#6a4030'), [0, 0.18, 0]); }
  // tags (K)
  const tagYear = makeTag('1970', 2.6, { bg: '#ff8a2a', px: 190 }); K.add(tagYear);
  const tagDepth = makeTag('0.0 KM', 2.6, { bg: '#3a86ff', px: 160, sub: 'DOWN' }); K.add(tagDepth);
  const tag180 = makeTag('180 °C', 2.8, { bg: '#ff3b4e', px: 170 }); K.add(tag180);
  const tagSealed = makeTag('SEALED', 1.1, { bg: '#5a6a7a', px: 160 }); K.add(tagSealed);

  // =====================================================================================================================
  const _wp = (o) => o.getWorldPosition(v3());
  const scr = (cam, nx, ny, d) => cam.position.clone().add(v3(nx, ny, 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(d));
  const billboard = (m, cam, p, s = 1) => { m.visible = s > 0.002 && !window.__noTags;  // __noTags: clean thumbnail stills
   m.position.copy(p).sub(m.parent.getWorldPosition(v3())); m.scale.setScalar(Math.max(0.0001, s)); m.quaternion.copy(cam.quaternion); };
  const TAGS = [tag38, tagOther, tagClock, tagSpeed, tagGrav, tag6000, tagSun, tagDeep, tag02, tagRad, tag12, tagYear, tagDepth, tag180, tagSealed];
  const hideAll = () => { for (const k in H) H[k].root.visible = false; TAGS.forEach((o) => { o.visible = false; }); };

  // you: where your middle is, and your flip (0 = head up, 1 = head down)
  const S0 = v3(-1.25, CY, -1.65), YAW0 = 0.5;
  function youAt(t) {
    // returns { p (pivot, world), flip }
    if (t < 0.25) return { p: S0.clone().add(v3(0, 0.9, 0)), flip: 0 };
    if (t < T0F) { const u = (t - 0.25) / (T0F - 0.25); const e = smooth(u); return { p: v3(S0.x * (1 - e), CY + 0.9 + 2.4 * u * (1 - u), S0.z * (1 - e)), flip: 0 }; }
    if (t < TS) { const f = flipAt(t); return { p: v3(0, fallY(t) + 0.9 * Math.cos(Math.PI * f), 0), flip: f }; }
    const st = smooth(ramp(t, 14.05, 14.6));
    return { p: v3(1.5 * st, -CY - 0.9, 1.3 * st), flip: 1 };
  }
  const youC = (t) => youAt(t).p;

  // ---------------------------------------------------------------- per-set updates
  function updP(t, cam, c) {
    const loop = c !== undefined;
    const focus = [], fc = (name, p, root, a, b, need) => { const x = loop ? c : t; if (x >= a && x < b) focus.push([name, p, root || null, need]); };
    // the sky: day near the surface, space far out or inside the cut-away
    const d0 = cam.position.length();
    skyU.up.value.copy(cam.position).normalize();
    skyU.alt.value = d0 < R ? smooth(ramp(R - d0, 0, 10)) : smooth(ramp(d0 - R, 10, 110));
    stars.material.opacity = skyU.alt.value;
    // light comes from the camera's side of the planet (a sunny look wherever we are)
    const ld = cam.position.clone().normalize().add(v3(0.4, 0.3, 0.55)).normalize();
    skyU.sun.value.copy(ld);
    hemi.position.copy(cam.position).normalize();
    // the hole glows (dark while you are still digging it)
    const glow = loop ? smooth(ramp(c, -0.75, -0.1)) : 1;
    rimMat.emissiveIntensity = 0.1 + 2.1 * glow; tunMat.emissiveIntensity = 0.15 + 1.45 * glow;
    rims[1].visible = !loop;
    // the hook's path preview and the pin on the far side
    dots.visible = !loop && t > 2.7 && t < 5.2;
    if (dots.visible) { for (let i = 0; i < NDOT; i++) { const u = i / (NDOT - 1); const on = smooth(ramp(t, 2.8 + u * 0.7, 2.95 + u * 0.7)) * (1 - smooth(ramp(t, 4.8, 5.15))); _M.compose(_P.set(0, CY - 2 - u * (2 * CY - 4), 0), _Q.identity(), _S.setScalar(Math.max(0.0001, on * (1 + 0.25 * Math.sin(t * 8 + i))))); dots.setMatrixAt(i, _M); } dots.instanceMatrix.needsUpdate = true; }
    sunBall.visible = !loop && t > 18.0 && t < J1;
    if (sunBall.visible) { const s = pop(t, 18.3, 0.45); sunBall.position.set(7, 28, 12); sunBall.scale.setScalar(Math.max(0.001, s)); sunBall.rotation.y = t * 0.3; }
    ruler.visible = !loop && t > J2;
    if (ruler.visible) ruler.scale.setScalar(1);
    coreGlow.material.opacity = (0.4 + 0.06 * Math.sin(t * 3)) * smooth(ramp(cam.position.distanceTo(coreGlow.position), 12, 22));
    // you
    clumps.visible = false;
    let pivot, flip = 0;
    if (loop) {
      // the ending: you dig your own hole, plant the shovel in the pile and turn to the camera (frame 1 = the last frame)
      FALL.position.copy(S0).add(v3(0, 0.9, 0)); FALL.rotation.set(0, 0, 0); pivot = FALL.position.clone();
      const dig = c < -0.85, cyc = (c + 2.79) / 0.95, f = cyc - Math.floor(cyc);
      const yawDig = Math.atan2(-S0.x, -S0.z);
      const turn = smooth(ramp(c, -0.85, -0.35));
      const yaw = lerp(yawDig, YAW0, turn);
      const fwd = v3(Math.sin(yawDig), 0, Math.cos(yawDig)), right = v3(-Math.cos(yawDig), 0, Math.sin(yawDig));
      // the shovel: tip and handle direction through the dig cycle; planted in the pile at the end
      const base = S0.clone().sub(v3(0, CY, 0));
      let tip, dir;
      if (dig) {
        const k1 = smooth(ramp(f, 0, 0.35)), k2 = smooth(ramp(f, 0.35, 0.62)), k3 = smooth(ramp(f, 0.62, 0.95));
        const a = base.clone().addScaledVector(fwd, 0.75).add(v3(0, 0.35, 0)), b = base.clone().addScaledVector(fwd, 1.0).add(v3(0, -0.12, 0)), cc = base.clone().addScaledVector(fwd, 0.65).add(v3(0, 0.55, 0)), dd = base.clone().addScaledVector(right, 0.75).addScaledVector(fwd, 0.4).add(v3(0, 0.75, 0));
        tip = a.clone().lerp(b, k1).lerp(cc, k2).lerp(dd, k3).lerp(a, smooth(ramp(f, 0.95, 1)));
        dir = fwd.clone().multiplyScalar(-0.9).add(v3(0, 0.75, 0)).lerp(fwd.clone().multiplyScalar(-0.6).add(v3(0, 0.9, 0)), k2).addScaledVector(right, -0.35 * k3).normalize();
      } else {
        const plant = smooth(ramp(c, -0.85, -0.45));
        const a = base.clone().addScaledVector(right, 0.75).addScaledVector(fwd, 0.4).add(v3(0, 0.75, 0));
        tip = a.lerp(PILE.clone().add(v3(-0.1, 0.32, 0)), plant); dir = v3(0.18, 1, 0.1).normalize();
      }
      shovel.position.copy(tip); shovel.quaternion.setFromUnitVectors(v3(0, 1, 0), dir);
      const grip = (k) => yard.localToWorld(tip.clone().addScaledVector(dir, k));
      const Hy = pose('you', c, { pos: v3(0, -0.9, 0), yaw: dig ? yawDig : yaw, lean: dig ? 0.25 + 0.1 * Math.sin(f * 6.28) : 0, nod: dig ? 0.25 : 0,
        expr: EX([[-9, 'proud'], [-1.6, 'grin'], [-0.8, 'sly'], [-0.25, 'grin']], c), look: dig ? yard.localToWorld(base.clone().addScaledVector(fwd, 1.0)) : cam.position,
        arms: dig || c < -0.45 ? { R: { target: grip(1.2), grip: 0.85 }, L: { target: grip(0.72), grip: 0.85 } } : { R: { fk: [0.25, 0.15, 0.5], grip: 0.3 }, L: { fk: lerp(0, 1, smooth(ramp(c, -0.45, -0.15))) > 0 ? [1.0, 0.25, 0.2] : [0.25, 0.15, 0.5], grip: 0.2, point: 1 } } });
      if (H.you.root.parent !== FALL) FALL.add(H.you.root);
      Hy.root.updateMatrixWorld(true);
      // dirt flying to the pile
      clumps.visible = dig;
      if (dig) { const q = mulberry(3); for (let i = 0; i < NDC; i++) { const k = (i % 3) * 0.06; const u = (f - 0.72 - k) / 0.3; const s0 = base.clone().addScaledVector(right, 0.75).addScaledVector(fwd, 0.4).add(v3(0, 0.8, 0)); const p = u < 0 || u > 1 ? v3(0, -30, 0) : s0.clone().lerp(PILE.clone().add(v3((q() - 0.5) * 0.6, 0.4, (q() - 0.5) * 0.6)), u).add(v3(0, 1.0 * Math.sin(Math.PI * u), 0)); _M.compose(p, _Q.setFromEuler(_E.set(u * 5, u * 3, 0)), _S.setScalar(0.7 + q() * 0.8)); clumps.setMatrixAt(i, _M); } clumps.instanceMatrix.needsUpdate = true; }
      fc('you', headOf('you'), H.you.root, -2.8, 0.01);
      fc('hole', v3(0, CY, 0), null, -0.7, 0.01); fc('you (end)', headOf('you'), H.you.root, -0.7, 0.01);
    } else {
      // the story: frame 1 stance, the jump, the fall, the flip at the centre, out on the island
      const y = youAt(t); pivot = y.p; flip = y.flip;
      FALL.position.copy(pivot); FALL.rotation.set(Math.PI * flip, 0, 0);
      if (H.you.root.parent !== FALL) FALL.add(H.you.root);
      const yaw = t < 0.25 ? YAW0 : lerp(Math.PI / 4, 3 * Math.PI / 4, flip);
      const fall = t >= 0.25 && t < TS + 0.1;
      const land = t >= TS + 0.1;
      const Hy = pose('you', t, { pos: v3(0, -0.9, 0), yaw,
        expr: EX([[0, 'grin'], [0.3, 'grin'], [1.0, 'shock'], [5.6, 'grin'], [8.2, 'shock'], [9.9, 'grin'], [13.8, 'proud']], t), look: cam.position,
        arms: fall ? { L: { fk: [2.7, 0.5, 0.25], spread: 1 }, R: { fk: [2.7, 0.5, 0.25], spread: 1 } }
          : land ? { L: { fk: [2.2, 0.9, 0.2], spread: 1 }, R: { fk: [2.2, 0.9, 0.2], spread: 1 } }
            : { R: { fk: [0.25, 0.15, 0.5], grip: 0.3 }, L: { fk: [1.0, 0.25, 0.2], grip: 0.2, point: 1 } } });
      if (t > 0.06 && t < 0.25) crouch(Hy, smooth(ramp(t, 0.06, 0.22)));
      else if (t >= 0.25 && t < 0.8) crouch(Hy, 0.35 * Math.sin(Math.PI * ramp(t, 0.25, 0.8)));
      Hy.root.updateMatrixWorld(true);
      shovel.position.copy(PILE).add(v3(-0.1, 0.32, 0)); shovel.quaternion.setFromUnitVectors(v3(0, 1, 0), v3(0.18, 1, 0.1).normalize());
      // tags: the hook promise, the live clock and speed, gravity
      billboard(tag38, cam, scr(cam, 0, 0.3, 3.2), pop(t, 1.12, 0.3) * (1 - smooth(ramp(t, 2.3, 2.55))));
      billboard(tagOther, cam, v3(0, -CY - 14, 0), pop(t, 3.45, 0.3) * (1 - smooth(ramp(t, 4.7, 5.0))));
      if (t > 5.7 && t < 14.9) {
        const yy = fallY(t), mins = t >= TS ? 38 : Math.min(38, minutesAt(yy)), sp = t >= TS ? 0 : 8 * clamp(speedAt(t) / VMAX, 0, 1);
        const a = pop(t, 5.8, 0.3) * (1 - smooth(ramp(t, 14.6, 14.9)));
        tagClock.userData.draw(`${Math.floor(mins)} MIN`, { bg: '#3a86ff', px: 150, sub: 'FALLING FOR' });
        tagSpeed.userData.draw(`${sp.toFixed(1)} KM/S`, { bg: '#ff3b4e', px: 150, sub: 'SPEED' });
        const hit8 = 1 + 0.35 * Math.exp(-Math.max(0, t - 8.0) / 0.35) * (t > 7.95 ? 1 : 0) + 0.18 * Math.exp(-Math.max(0, t - TS) / 0.35) * (t > TS ? 1 : 0);
        billboard(tagClock, cam, scr(cam, -0.5, 0.66, 3.2), a * (t > TS ? hit8 : 1));
        billboard(tagSpeed, cam, scr(cam, 0.5, 0.66, 3.2), a * (t < TS ? hit8 : 1));
      }
      arrow.visible = t > 10.15 && t < 12.9;
      if (arrow.visible) { const s = pop(t, 10.24, 0.3) * (1 - smooth(ramp(t, 12.6, 12.9))); arrow.position.copy(pivot).add(v3(-0.6, 1.6, 0.6)); arrow.scale.setScalar(Math.max(0.001, s)); arrow.quaternion.identity(); billboard(tagGrav, cam, pivot.clone().add(v3(-0.6, 4.6, 0.6)), s * 1.6); }
      // speed: the embers stretch
      setEmbers(t < TS ? speedAt(t) / VMAX : 0);
      // the core, the little Sun, the tiny rig
      billboard(tag6000, cam, scr(cam, 0, -0.16, 3.2), pop(t, 16.75, 0.3) * (1 - smooth(ramp(t, 20.3, 20.6))));
      billboard(tagSun, cam, sunBall.position.clone().add(v3(0, 9, 0)), pop(t, 19.4, 0.3) * (1 - smooth(ramp(t, 20.3, 20.6))));
      billboard(tagDeep, cam, scr(cam, 0, 0.36, 3.2), pop(t, 21.15, 0.3) * (1 - smooth(ramp(t, 22.3, 22.55))));
      // n7: 12 km is a scratch
      if (t > J2) {
        billboard(tag12, cam, PDF.clone().add(v3(13, 9, 2)), pop(t, 31.75, 0.3) * (t < 34.3 ? 1 : 0));
        billboard(tagRad, cam, PDF.clone().multiplyScalar(0.45).add(v3(-14, 2, 4)), pop(t, 32.5, 0.3));
        billboard(tag02, cam, scr(cam, 0, 0.56, 3.2), pop(t, 32.08, 0.3));
      }
      fc('you', headOf('you'), H.you.root, 0, 1.4);
      fc('falling you', pivot.clone(), H.you.root, 5.7, 12.7);
      fc('you on the island', headOf('you'), H.you.root, 13.95, 14.75);
      fc('core', v3(0, 0, 0), null, 16.6, 18.3);
      fc('little sun', sunBall.position.clone(), sunBall, 19.0, 20.4);
      fc('tiny rig', PD.clone(), miniRig.g, 21.7, 22.4);
      fc('whole planet', v3(0, 0, 0), null, 3.6, 4.4);
      fc('ruler', PDF.clone().multiplyScalar(0.5), null, 32.8, 34.3);
    }
    youLight.visible = !loop && t > 1.4 && t < TS; if (youLight.visible) youLight.position.copy(pivot).add(v3(2.2, 0.5, 2.2));
    // sun + shadow box follow what we look at
    const tgt = loop || t < 2.4 ? v3(0, CY, -2) : t > TS - 0.2 && t < 15.2 ? v3(0, -CY, 0) : pivot;
    P_sun.target.position.copy(tgt); P_sun.position.copy(tgt).addScaledVector(ld, 120);
    return { focus };
  }

  // drill depth (m, on the cut face) and the year on the counter
  const depthAt = (t) => KD * (0.035 * smooth(ramp(t, 24.6, 25.6)) + 0.965 * smoother(ramp(t, 25.75, 27.6)));
  const yearAt = (t) => 1970 + Math.round(19 * smooth(ramp(t, 25.65, 26.9)));
  function updK(t, cam) {
    const focus = [], fc = (name, p, root, a, b, need) => { if (t >= a && t < b) focus.push([name, p, root || null, need]); };
    const now = t >= J3;   // today: the ruins
    site70.visible = !now; ruins.visible = now; aurora.visible = !now; kStars.visible = !now;
    skyK.material.uniforms.top.value.set(now ? '#6a86b8' : '#060c2a'); skyK.material.uniforms.mid.value.set(now ? '#a8bcd8' : '#1e3a80'); skyK.material.uniforms.hor.value.set(now ? '#eef2f6' : '#ff7a5a');
    K_hemi.intensity = now ? 1.5 : 0.55; K_hemi.color.set(now ? '#dfe8f4' : '#8fb0ff'); K_moon.intensity = now ? 1.8 : 1.4; K_moon.color.set(now ? '#f4f6fa' : '#b8ccff');
    FOG.K.color.set(now ? '#c8d4e4' : '#22346a');
    AUR.forEach((m) => { m.uniforms.t.value = t; });
    const dep = depthAt(t);
    bore.visible = bit.visible = !now && t > 24.55;
    if (bore.visible) { bore.scale.y = Math.max(0.01, dep); bore.position.set(0, -dep / 2, 0.06); bit.position.set(0, -dep, 0.4); bit.rotation.y = t < 31.03 ? t * 9 : 31.03 * 9; }
    heat.visible = !now && t > 28.6; if (heat.visible) { const k = smooth(ramp(t, 28.9, 29.9)); heat.position.set(0, -KD, 0.9); heat.scale.setScalar(3 + 5 * k); heat.material.opacity = 0.35 * k; }
    if (!now) {
      kelly.rotation.y = t < 31.03 ? t * 9 : 0; table.rotation.y = kelly.rotation.y;
      const q = mulberry(5); for (let i = 0; i < 12; i++) { const u = ((t * 0.18 + i / 12) % 1); _M.compose(_P.set(-12 + Math.sin(i) * 0.6 + u * 4, 18 + u * 14, -22 - u * 3), _Q.identity(), _S.setScalar(1.2 + u * 3.5 + q() * 0.5)); steam.setMatrixAt(i, _M); } steam.instanceMatrix.needsUpdate = true;
      // the crew: cheering when the drilling starts
      const cheer = t > 24.55 && t < 25.6;
      pose('crewA', t, { pos: k3(BHX - 5.8, 1.4, BHZ + 2.6), yaw: 0.3, expr: EX([[0, 'smile'], [24.55, 'grin'], [25.7, 'proud']], t), look: cheer ? cam.position : k3(BHX, 2.0, BHZ),
        arms: cheer ? { L: { fk: [2.7, 0.5, 0.2], spread: 1 }, R: { fk: [2.7, 0.5, 0.2], spread: 1 } } : { L: { fk: [0.3, 0.15, 0.5] }, R: { fk: [0.6, 0.2, 1.2], grip: 0.6 } } });
      pose('crewB', t, { pos: k3(BHX - 7.3, 1.4, BHZ + 1.6), yaw: 0.45, expr: EX([[0, 'neutral'], [24.6, 'grin']], t), look: cheer ? cam.position : k3(BHX, 1.8, BHZ),
        arms: cheer ? { L: { fk: [2.5, 0.4, 0.3], spread: 1 }, R: { fk: [1.6, 0.2, 0.2], spread: 1 } } : { L: { fk: [0.35, 0.15, 0.6] }, R: { fk: [0.6, 0.2, 1.3], grip: 0.6 } } });
      tagYear.userData.draw(String(yearAt(t)), { bg: '#ff8a2a', px: 190 });
      billboard(tagYear, cam, scr(cam, 0, 0.32, 9), pop(t, 22.75, 0.3) * (1 - smooth(ramp(t, 27.0, 27.3))) * (1 + 0.25 * Math.exp(-Math.max(0, t - 26.9) / 0.3) * (t > 26.9 ? 1 : 0)));
      tagDepth.userData.draw(`${(12.262 * dep / KD).toFixed(1)} KM`, { bg: '#3a86ff', px: 160, sub: 'DOWN' });
      billboard(tagDepth, cam, scr(cam, 0, 0.58, 9), pop(t, 25.9, 0.3) * (1 - smooth(ramp(t, 28.9, 29.2))) * (1 + 0.3 * Math.exp(-Math.max(0, t - 27.07) / 0.35) * (t > 27.07 ? 1 : 0)));
      billboard(tag180, cam, scr(cam, 0, 0.42, 9), pop(t, 29.41, 0.3));
      fc('rig', k3(BHX, 14, BHZ), site70, 22.9, 23.75);
      fc('crew', headOf('crewA'), H.crewA.root, 24.2, 24.95);
      fc('drill bit', bit.getWorldPosition(v3()), bit, 26.3, J2);
    } else {
      billboard(tagSealed, cam, scr(cam, 0, 0.4, 3.2), pop(t, 35.22, 0.3));
      fc('cap', k3(BHX, 0.3, BHZ), cap, 34.7, JE);
    }
    return { focus };
  }

  // ---------------------------------------------------------------- camera
  // keys [t, pos, look, fov, roll (deg)]; LK in loop time c (the end runs c = -2.79..0, then the hook's first keys)
  const C = (t) => youC(t);
  const yc = (x, y, z) => (t) => C(t).add(v3(x, y, z));
  const lookY = (dy = 0) => (t) => C(t).add(v3(0, dy, 0));
  const KEYS = [
    // ---- hook (P): frame 1, the jump, peer into the hole, whip out to the whole planet, push back in
    [0.0, v3(2.3, CY + 2.35, 5.3), v3(-0.8, CY + 0.4, -1.2), 50, 0],
    [0.55, v3(2.4, CY + 2.5, 5.4), v3(-0.3, CY + 1.0, -0.4), 52, -2],
    [1.3, v3(2.6, CY + 4.3, 3.9), lookY(0), 56, 3],
    [2.15, v3(1.7, CY + 3.4, 2.3), lookY(-0.3), 60, -2],
    [3.0, v3(120, 70, 125), v3(0, 14, 0), 54, 4],
    [3.8, v3(205, 58, 210), v3(0, 0, 0), 50, 0],
    [4.6, v3(150, 46, 155), v3(0, 18, 0), 48, -2],
    [5.35, yc(15, 3, 15), lookY(0), 50, 2],
    // ---- n1: the fall
    [5.95, yc(4.6, 1.0, 4.9), lookY(0.1), 52, 0],
    [6.9, yc(3.0, 1.8, 5.6), lookY(0.3), 52, -3],
    [7.95, yc(5.6, -0.8, 3.0), lookY(0), 55, 3],
    [8.85, yc(4.4, 0.2, 4.6), lookY(0), 58, 0],
    // ---- n2: the flip at the centre (the camera rolls with you), slow down, out on the island
    [9.75, yc(4.6, -0.4, 4.4), lookY(0), 58, 180],
    [10.6, yc(3.4, 0.8, 5.4), lookY(0), 54, 178],
    [11.7, yc(5.4, -0.6, 3.4), lookY(0), 52, 182],
    [12.55, yc(4.4, 0.2, 4.6), lookY(0), 50, 180],
    [13.15, v3(26, -50, 25), v3(0, -54, 0), 52, 180],
    [13.65, v3(12, -64.5, 14), v3(0.4, -CY - 0.6, 0.3), 50, 180],
    [14.05, v3(4.8, -CY - 2.4, 7.6), v3(0.4, -CY - 1.1, 0.3), 46, 180],
    [14.7, v3(5.6, -CY - 2.0, 8.8), v3(0.9, -CY - 1.0, 0.7), 46, 180],
    // ---- n3: back up into the cut-away to the core; the little Sun
    [15.45, v3(34, -CY - 6, 38), v3(0, -32, 0), 52, 160],
    [16.15, v3(52, -16, 55), v3(0, -2, 0), 52, 40],
    [16.75, v3(74, 10, 77), v3(0, 1, 0), 50, 0],
    [17.6, v3(68, 8, 71), v3(0, 1, 0), 48, -2],
    [18.5, v3(62, 12, 66), v3(2, 8, 4), 50, 2],
    [19.5, v3(66, 16, 70), v3(3, 10, 5), 50, 0],
    [20.35, v3(64, 17, 68), v3(3, 10, 5), 50, -1],
    // ---- n4: rise up the cut face to the tiny rig on the crust
    [21.1, v3(24, 30, 15), v3(26, 40, 0), 52, 2],
    [21.85, v3(37, 53, 9), v3(33.5, 50.4, -1.4), 46, 0],
    [J1 - 0.01, v3(35.4, 51.7, 4.6), v3(33.5, 50.5, -1.7), 40, -2],
    // ---- n5 (K): 1970, the rig and the crew; 19 years: down the cut face to 12 km
    [J1 + 0.01, k3(40, 24, 42), k3(0, 12, -6), 50, 4],
    [23.6, k3(15, 7, 17), k3(0, 7, -4), 50, 0],
    [24.6, k3(-4.4, 3.1, 3.6), k3(-6.4, 2.7, -2.4), 46, -2],
    [25.5, k3(1.8, 4.2, 6.5), k3(0, 0.4, -0.6), 48, 2],
    [26.2, k3(2.4, -5, 9.5), (t) => k3(0, -depthAt(t) - 3, 0), 52, -2],
    [26.95, (t) => k3(1.8, -depthAt(t) + 9, 11), (t) => k3(0, -depthAt(t) - 1.5, 0), 54, 2],
    [27.6, k3(1.6, -64, 11.5), k3(0, -71, 0), 52, 0],
    // ---- n6: 180 degrees, the drill stops
    [28.6, k3(2.4, -69.5, 9.5), k3(0, -71.5, 0), 48, -2],
    [29.5, k3(1.6, -70.5, 6.8), k3(0, -72, 0), 44, 2],
    [30.5, k3(-1.0, -71, 5.8), k3(0, -72, 0), 42, -1],
    [J2 - 0.01, k3(-1.6, -70.6, 5.4), k3(0, -72, 0), 42, 0],
    // ---- n7 (P): pull back from the tiny rig: 12 km is a scratch on the way to the centre
    [J2 + 0.01, v3(38, 53.5, 7), v3(33.5, 50.4, -1.4), 44, 2],
    [32.3, v3(62, 60, 58), v3(22, 32, 0), 50, 0],
    [33.2, v3(190, 62, 205), v3(4, 8, 0), 50, -2],
    [J3 - 0.01, v3(200, 66, 214), v3(4, 8, 0), 50, 0],
    // ---- n8 (K): the ruins today, the rusty cap
    [J3 + 0.01, k3(3.8, 1.7, BHZ + 3.8), k3(BHX, 0.3, BHZ), 46, 3],
    [35.4, k3(1.8, 1.05, BHZ + 2.1), k3(BHX, 0.25, BHZ), 40, 0],
    [36.2, k3(-1.3, 1.3, BHZ + 2.3), k3(BHX, 0.2, BHZ), 42, -2],
    [JE - 0.01, k3(-1.6, 1.9, BHZ + 2.6), k3(BHX, 0.2, BHZ), 44, 0],
  ];
  const LK = [
    // ---- the end (P): you dig your own hole, then the camera settles into frame 1
    [-2.79, v3(1.2, CY + 1.4, 3.2), v3(-1.0, CY + 0.95, -1.2), 44, 3],
    [-1.8, v3(1.9, CY + 1.55, 4.2), v3(-0.9, CY + 1.0, -1.1), 46, -2],
    [-0.8, v3(1.9, CY + 1.8, 4.6), v3(-0.8, CY + 0.55, -1.2), 48, 1],
    [0.0, v3(2.3, CY + 2.35, 5.3), v3(-0.8, CY + 0.4, -1.2), 50, 0],
    [0.55, v3(2.4, CY + 2.5, 5.4), v3(-0.3, CY + 1.0, -0.4), 52, -2],
  ];
  const val = (x, t) => (typeof x === 'function' ? x(t) : x);
  function segKeys(t) {
    let lo = -1, hi = 1e9;
    for (const j of SJ) { if (t < j.t) hi = Math.min(hi, j.t); else lo = Math.max(lo, j.t); }
    return KEYS.filter((k) => k[0] >= lo && k[0] < hi);
  }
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
    const ev = list.map((k) => { const p = val(k[1], t), l = val(k[2], t); return [k[0], [p.x, p.y, p.z], [l.x, l.y, l.z], [k[3], k[4] || 0, 0]]; });
    const fr = herm(ev, t, 3);
    return { pos: herm(ev, t, 1), look: herm(ev, t, 2), fov: fr.x, roll: fr.y * D2R };
  }
  // energy: a quick zoom punch (fov -8 %) on each hit
  const HITS = [0.3, 1.12, 2.58, 3.45, 5.79, 7.97, 9.3, 10.24, 12.78, 14.0, 15.41, 16.75, 19.45, 21.15, 22.73, 24.59, 25.63, 27.07, 29.41, 31.03, 32.06, 35.8];
  const LHITS = [-2.75, -1.8, -0.86];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const mode = (t) => (t >= JE ? 'end' : 'story');
  function camRaw(t) {
    if (mode(t) === 'story') { const c = camKeys(segKeys(t), t); c.fov *= 1 - 0.08 * punch(t, HITS); return c; }
    const lc = t - DUR; const c = camKeys(LK, lc); c.fov *= 1 - 0.08 * punch(lc, LHITS); return c;
  }
  const setOf = (t) => (t >= JE ? 'P' : t >= J3 ? 'K' : t >= J2 ? 'P' : t >= J1 ? 'K' : 'P');

  function update(t, camera) {
    const S = setOf(t);
    for (const k in SETS) SETS[k].visible = k === S;
    scene.fog = FOG[S];
    hideAll();
    camera.updateMatrixWorld(true);
    if (S === 'P') sky.position.copy(camera.position);
    const r = S === 'K' ? updK(t, camera) : updP(t, camera, mode(t) === 'end' ? t - DUR : undefined);
    return { subjects: [], focus: r.focus };
  }

  scene.updateMatrixWorld(true);
  return {
    scene, camRaw, update,
    exposure: (t) => (setOf(t) === 'K' ? (t >= J3 ? 0.9 : 0.85) : 0.88),
    bloom: [0.85, 0.35, 0.5], vignette: 0.26,
    title: { lines: ['WHAT IF YOU FELL', 'THROUGH THE EARTH?'], hi: ['FELL', 'EARTH?'], hold: 2.0, out: 0.4 },
    cta: { lines: ['WHAT SHOULD WE', 'TRY NEXT? 👇'], t0: 37.0, t1: DUR - 0.3 },
    hilite: new Set(['JUMP', '38', 'MINUTES', 'EARTH', 'FASTER', '8', 'KILOMETRES', 'CENTRE', 'GRAVITY', 'STOP', 'SURFACE', 'CATCH', 'CORE', '6,000', 'DEGREES', 'HOT', 'SUN', 'DEEP', 'DUG', '1970', 'SOVIET', '19', '12', '180', 'STOPPED', '0.2', 'PERCENT', 'RUSTY', 'CAP', 'DIG', 'YOURSELF']),
    grade: (t) => (setOf(t) === 'K' ? (t >= J3 ? { sat: 1.1, con: 1.05, gain: [1.0, 1.0, 1.02] } : { sat: 1.16, con: 1.06, gain: [0.99, 1.0, 1.04] }) : { sat: 1.2, con: 1.06, gain: [1.02, 1.0, 0.98] }),
  };
}
