// "What If Every Woman Disappeared?": our own look. Stylised 3D people in vibrant, high-detail 3D sets, one flowing camera.
// Episode 4 of the "What if?" series, the first with the host (the creator's own 3D character) as "you".
// S. your street (the mint-and-coral house): every woman vanishes in a puff of sparkles; you, the coffee, the pizza
// H. a hospital: the empty nurses' station, the lone nurse, the family group chat, the empty nursery, the birth counter;
//    at the end of the corridor a lab: a lamb asleep in a clear fluid bag (the real 2017 "biobag" experiment, stylised)
// I. a snowy island (our own made-up island and town, no real buildings, no flags): the 1975 day off, the square full
//    of women, an office full of kids, a shop with no sausages, the stamp (1976) and the ballot box (1980)
//   0.00 S hook = the loop frame: you with your coffee, your neighbours; POOF (1.32): every woman vanishes
//   6.59 S "more pizza for you, right?"; 8.25 WRONG                                               -> [white 8.86]
//   8.86 H the empty nurses' station, the lone nurse, 9 in 10; the group chat; no more babies; 363,000 -> 0;
//  18.10 H down the corridor into the lab: the lamb in the bag; four weeks; "Impossible, right?"   -> [white 24.62]
//  24.62 I through the clouds: Iceland; true story; for one day; dive into the town: 24 Oct 1975; 90 %; 25,000;
//  34.55 I the office full of kids; the shop: sausages sold out; the stamp: equal rights 1976; the ballot box, 1980
//                                                                                                     -> [white 43.55]
//  43.55 S back on your street today: you text "thank you"; the women are back; the camera settles into frame 1
// No logos, no flags, no real people's likenesses. Everything is a pure function of t.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { v3, lerp, smooth, ramp, mulberry, std, mesh, noOcclude, clamp, lerpAngle } from './core.js';
import { makeHuman, exprAt, PRESETS } from './human.js';
import { makeMailbox, makeLeafyTree, shingleTex, makeCar, PASTELS, makeBungalow, roadTex, concreteTex, skyDome, picket, pole, wire } from './town.js';
import { makeBush, makeFlowers } from './nature.js';
import * as P from './props.js';

// ---------------------------------------------------------------- timeline
const J1 = 8.86, J2 = 24.62, J3 = 43.55;
const SJ = [{ t: J1, kind: 'white' }, { t: J2, kind: 'white' }, { t: J3, kind: 'white' }];
export const JOINS = [];
const O = { S: v3(0, 0, 0), H: v3(3000, 0, 0), I: v3(8000, 0, 0) };
const s3 = (x, y, z) => v3(x, y, z);
const h3 = (x, y, z) => v3(O.H.x + x, y, O.H.z + z);
const i3 = (x, y, z) => v3(O.I.x + x, y, O.I.z + z);
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
const MINTH = '#8fe3c8', CORAL = '#ff6f61';
const D2R = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);
const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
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
  g.font = P.FONT(px); const tw = g.measureText(text).width; if (tw > w - 110) { px = Math.floor(px * (w - 110) / tw); g.font = P.FONT(px); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg;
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

function pillAt(g, x, y, w, h, r) { g.save(); g.translate(x, y - h / 2); pill(g, w, h, r); g.restore(); }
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


// ---------------------------------------------------------------- screen cards (billboards with a canvas we redraw)
function makeCard(width, W, Hc, drawFn) {
  const c = document.createElement('canvas'); c.width = W; c.height = Hc;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, width * Hc / W), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
  m.renderOrder = 6; noOcclude(m); m.visible = false;
  let key = '';
  m.userData.draw = (state) => { const k2 = JSON.stringify(state); if (k2 === key) return; key = k2; const g = c.getContext('2d'); g.clearRect(0, 0, W, Hc); drawFn(g, W, Hc, state); tex.needsUpdate = true; };
  return m;
}
function darkPanel(g, W, Hc, r = 46) {
  g.save(); g.translate(12, 16); pill(g, W - 24, Hc - 32, r); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fill(); g.restore();
  pill(g, W - 24, Hc - 32, r); g.fillStyle = 'rgba(26,30,60,0.94)'; g.fill(); g.lineWidth = 10; g.strokeStyle = '#ffffff'; g.stroke();
}
function heart(g, x, y, s, col) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0.35); g.bezierCurveTo(-0.9, -0.25, -0.45, -0.95, 0, -0.45); g.bezierCurveTo(0.45, -0.95, 0.9, -0.25, 0, 0.35); g.fill(); g.restore();
}
// a little nurse icon (scrubs + cap): on = coloured, poof = 0..1 fades it into sparkles
function nurseIcon(g, x, y, s, col, k) {
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = 1 - k;
  g.fillStyle = col; g.beginPath(); g.arc(0, -46, 20, 0, 7); g.fill();
  g.beginPath(); g.moveTo(-30, 40); g.quadraticCurveTo(-32, -14, 0, -18); g.quadraticCurveTo(32, -14, 30, 40); g.closePath(); g.fill();
  g.fillStyle = '#ffffff'; g.fillRect(-12, -72, 24, 10); g.fillStyle = '#ff3b4e'; g.fillRect(-3, -71, 6, 8); g.fillRect(-6, -68, 12, 3);
  g.globalAlpha = 1;
  if (k > 0 && k < 1) { for (let i = 0; i < 9; i++) { const a = i * 0.7, d = 20 + 60 * k; g.fillStyle = ['#ffd23f', '#ff8fb1', '#9fe8ff'][i % 3]; g.globalAlpha = 1 - k; g.beginPath(); g.arc(Math.cos(a) * d, -10 + Math.sin(a) * d, 7 * (1 - k) + 2, 0, 7); g.fill(); } g.globalAlpha = 1; }
  g.restore();
}
// the family group chat on your phone (H) and the "thank you" text (S, the end)
function phoneDraw(g, W, Hc, s) {
  g.save(); g.translate(14, 18); pill(g, W - 28, Hc - 36, 70); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fill(); g.restore();
  pill(g, W - 28, Hc - 36, 70); g.fillStyle = '#15161c'; g.fill();
  g.save(); g.translate(26, 26); pill(g, W - 80, Hc - 88, 52); g.fillStyle = '#f4f6fb'; g.fill(); g.clip();
  g.fillStyle = '#3a86ff'; g.fillRect(0, 0, W, 150);
  g.fillStyle = '#ffffff'; g.font = P.FONT(56, 900); g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText(s.title, 40, 76); if (s.heartT) heart(g, 40 + g.measureText(s.title).width + 42, 84, 34, '#ff5f8a');
  g.font = P.FONT(34, 700); g.fillStyle = 'rgba(255,255,255,0.85)'; g.textAlign = 'right'; g.fillText(s.status, W - 120, 78);
  let y = 230;
  for (const b of s.bubbles) {
    if (b.a <= 0) { y += 120; continue; }
    g.globalAlpha = b.a; g.font = P.FONT(44, b.sys ? 700 : 800);
    const tw = g.measureText(b.text).width + (b.heart ? 70 : 0), bw = Math.min(W - 200, tw + 70), bx = b.me ? W - 120 - bw : 40;
    if (!b.sys) { g.fillStyle = b.me ? '#3a86ff' : '#ffffff'; pill(g, bw, 96, 40); g.save(); g.translate(bx, y); pill(g, bw, 96, 40); g.fillStyle = b.me ? '#3a86ff' : '#ffffff'; g.fill(); if (!b.me) { g.lineWidth = 3; g.strokeStyle = '#d8dce8'; g.stroke(); } g.restore(); }
    if (b.who && !b.sys) { g.font = P.FONT(28, 800); g.fillStyle = '#8a90a8'; g.textAlign = 'left'; g.fillText(b.who, bx + 10, y - 22); g.font = P.FONT(44, 800); }
    g.textAlign = b.sys ? 'center' : 'left'; g.fillStyle = b.sys ? '#9aa0b8' : b.me ? '#ffffff' : '#1a1c28';
    g.fillText(b.text, b.sys ? (W - 80) / 2 : bx + 35, y + 50);
    if (b.heart) heart(g, bx + 35 + g.measureText(b.text).width + 38, y + 56, 30, b.me ? '#ffffff' : '#ff5f8a');
    g.globalAlpha = 1; y += 140;
  }
  if (s.typing !== undefined) { g.font = P.FONT(40, 800); g.fillStyle = '#ff3b4e'; g.textAlign = 'center'; g.fillText(s.typing, (W - 80) / 2, Hc - 190); }
  g.restore();
}
// the pizza on the lid-open box (S)
const pizzaTex = () => P.texOf(512, 512, (g, w, h) => {
  g.fillStyle = '#e8c48a'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#d99a4a'; g.beginPath(); g.arc(w / 2, h / 2, 236, 0, 7); g.fill();
  g.fillStyle = '#e8402a'; g.beginPath(); g.arc(w / 2, h / 2, 206, 0, 7); g.fill();
  const r = mulberry(3);
  g.fillStyle = '#ffe08a'; for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(w / 2 + (r() - 0.5) * 330, h / 2 + (r() - 0.5) * 330, 30 + r() * 30, 16 + r() * 14, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = r() * 160; g.fillStyle = '#b8202a'; g.beginPath(); g.arc(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, 22, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.arc(w / 2 + Math.cos(a) * d + 4, h / 2 + Math.sin(a) * d + 4, 22, 0, 7); g.fill(); }
  for (let i = 0; i < 18; i++) { g.fillStyle = '#2f8a3a'; g.beginPath(); g.ellipse(w / 2 + (r() - 0.5) * 320, h / 2 + (r() - 0.5) * 320, 12, 7, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(120,60,20,0.5)'; g.lineWidth = 4; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; g.beginPath(); g.moveTo(w / 2 - Math.cos(a) * 236, h / 2 - Math.sin(a) * 236); g.lineTo(w / 2 + Math.cos(a) * 236, h / 2 + Math.sin(a) * 236); g.stroke(); }
});
function makePizzaBox() {
  const g = new THREE.Group(), card = std('#f2e6cc', { roughness: 0.85 });
  mesh(g, new THREE.BoxGeometry(0.46, 0.05, 0.46), card, [0, 0.025, 0]);
  mesh(g, new THREE.PlaneGeometry(0.43, 0.43).rotateX(-Math.PI / 2), std(0xffffff, { map: pizzaTex(), roughness: 0.6 }), [0, 0.052, 0], { cast: false });
  const lid = new THREE.Group(); lid.position.set(0, 0.05, -0.23); lid.rotation.x = -1.9; g.add(lid);
  const lt = P.texOf(256, 256, (c, w, h) => { c.fillStyle = '#f2e6cc'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff3b4e'; c.beginPath(); c.arc(w / 2, h / 2, 70, 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.font = P.FONT(64); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('XL', w / 2, h / 2 + 4); });
  mesh(lid, new THREE.BoxGeometry(0.46, 0.012, 0.46).translate(0, 0, 0.23), [card, card, std(0xffffff, { map: lt }), card, card, card], [0, 0, 0]);
  return g;
}
function makeMug() {
  const g = new THREE.Group();
  mesh(g, new THREE.CylinderGeometry(0.045, 0.04, 0.1, 20), std('#ffffff', { roughness: 0.35 }), [0, 0.05, 0]);
  mesh(g, new THREE.CylinderGeometry(0.0455, 0.0455, 0.025, 20, 1, true), std(CORAL, { roughness: 0.4 }), [0, 0.06, 0]);
  mesh(g, new THREE.CircleGeometry(0.04, 20).rotateX(-Math.PI / 2), std('#5a341c', { roughness: 0.2 }), [0, 0.092, 0], { cast: false });
  mesh(g, new THREE.TorusGeometry(0.025, 0.007, 8, 16), std('#ffffff', { roughness: 0.35 }), [0.05, 0.05, 0]);
  return g;
}
function makeCan() {
  const g = new THREE.Group(), m = std('#2ec4b6', { roughness: 0.4, metalness: 0.3 });
  mesh(g, new THREE.CylinderGeometry(0.11, 0.12, 0.22, 18), m, [0, 0.11, 0]);
  const sp = mesh(g, new THREE.CylinderGeometry(0.012, 0.02, 0.3, 8), m, [0.17, 0.2, 0]); sp.rotation.z = -1.0;
  mesh(g, new THREE.TorusGeometry(0.08, 0.012, 6, 16, Math.PI), m, [0, 0.22, 0]);
  return g;
}
function makePaper() {
  const t = P.texOf(256, 192, (g, w, h) => { g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2a2a'; g.fillRect(14, 12, w - 28, 20); g.fillStyle = '#8a8a8a'; for (let y = 44; y < h - 10; y += 10) { g.fillRect(14, y, w / 2 - 22, 4); g.fillRect(w / 2 + 8, y, w / 2 - 22, 4); } g.fillStyle = '#c8b090'; g.fillRect(w / 2 + 8, 44, w / 2 - 22, 50); });
  return new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.42), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.9 }));
}
// ---------------------------------------------------------------- hospital pieces
const tileTex = (a, b, n = 8) => P.texOf(512, 512, (g, w, h) => { const s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); } g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); } });
function makeBassinet(color) {
  const g = new THREE.Group();
  mesh(g, new THREE.BoxGeometry(0.62, 0.05, 0.42), std('#d8dde6', { metalness: 0.5, roughness: 0.4 }), [0, 0.5, 0]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(g, new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), std('#c8ccd4', { metalness: 0.6, roughness: 0.3 }), [sx * 0.27, 0.25, sz * 0.17]);
  const tub = new THREE.MeshStandardMaterial({ color: '#e8f6ff', transparent: true, opacity: 0.45, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide });
  mesh(g, new THREE.BoxGeometry(0.6, 0.26, 0.4), tub, [0, 0.66, 0], { cast: false });
  mesh(g, new THREE.BoxGeometry(0.5, 0.04, 0.32), std(color, { roughness: 0.95 }), [0, 0.56, 0]);
  mesh(g, new THREE.BoxGeometry(0.2, 0.06, 0.26), std('#ffffff', { roughness: 0.95 }), [-0.17, 0.6, 0]);
  return g;
}
// the lamb, curled up asleep (our own stylised design)
function makeLamb() {
  const g = new THREE.Group(), wool = new THREE.MeshStandardMaterial({ color: '#fbf4ea', roughness: 1, flatShading: true }), face = std('#3a3030', { roughness: 0.7 });
  const q = mulberry(17);
  const body = new THREE.Group(); g.add(body);
  for (let i = 0; i < 16; i++) { const a = q() * 6.28, b = q() * 3.14; mesh(body, new THREE.IcosahedronGeometry(0.075 + q() * 0.035, 1), wool, [Math.cos(a) * Math.sin(b) * 0.17, Math.cos(b) * 0.08, Math.sin(a) * Math.sin(b) * 0.1], { cast: false }); }
  mesh(body, new THREE.SphereGeometry(0.16, 20, 14).scale(1.35, 0.8, 0.9), wool, [0, 0, 0], { cast: false });
  const head = new THREE.Group(); head.position.set(0.2, 0.03, 0.05); head.rotation.set(0, -0.5, -0.35); g.add(head);
  mesh(head, new THREE.SphereGeometry(0.07, 18, 12).scale(1.35, 0.95, 0.95), face, [0.03, 0, 0], { cast: false });
  mesh(head, new THREE.IcosahedronGeometry(0.06, 1), wool, [-0.03, 0.05, 0], { cast: false });
  for (const s of [-1, 1]) {
    const ear = mesh(head, new THREE.SphereGeometry(0.035, 10, 8).scale(1.6, 0.35, 0.8), face, [-0.01, 0.025, s * 0.065], { cast: false }); ear.rotation.y = s * 0.6; ear.rotation.z = -0.3;
    const lid = mesh(head, new THREE.TorusGeometry(0.012, 0.003, 4, 10, Math.PI), std('#fbf4ea'), [0.065, 0.02, s * 0.035], { cast: false }); lid.rotation.set(0, s * 0.9, Math.PI);
  }
  mesh(head, new THREE.SphereGeometry(0.012, 8, 6), std('#ff8fa0'), [0.12, -0.01, 0], { cast: false });
  for (const [x, z] of [[0.1, 0.08], [0.1, -0.06], [-0.12, 0.08], [-0.12, -0.06]]) { const l = mesh(g, new THREE.CapsuleGeometry(0.025, 0.12, 4, 8), face, [x, -0.08, z], { cast: false }); l.rotation.z = Math.PI / 2; }
  g.userData.body = body; g.userData.head = head;
  return g;
}
function monitorTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 320;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  let key = '';
  tex.userData = { draw: (t) => { const k = Math.round(t * 15); if (k === key) return; key = k; const g = c.getContext('2d'); g.fillStyle = '#0c1a24'; g.fillRect(0, 0, 512, 320);
    g.strokeStyle = 'rgba(80,200,160,0.15)'; g.lineWidth = 1; for (let x = 0; x < 512; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 320); g.stroke(); }
    g.strokeStyle = '#4af0a0'; g.lineWidth = 6; g.beginPath(); for (let x = 0; x < 512; x += 4) { const ph = ((x / 512) * 3 + k / 15 * 1.6) % 1; const y = 160 - (ph > 0.42 && ph < 0.46 ? 110 * Math.sin((ph - 0.42) / 0.04 * Math.PI) : ph > 0.46 && ph < 0.5 ? -40 * Math.sin((ph - 0.46) / 0.04 * Math.PI) : 6 * Math.sin(ph * 30)); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    g.fillStyle = '#4af0a0'; g.font = P.FONT(54); g.textAlign = 'right'; g.fillText('150', 490, 70); g.font = P.FONT(24, 800); g.fillText('BPM', 490, 100);
    tex.needsUpdate = true; } };
  return tex;
}
// ---------------------------------------------------------------- 1975 town pieces
const cobbleTex = () => P.texOf(512, 512, (g, w, h) => { g.fillStyle = '#8a8478'; g.fillRect(0, 0, w, h); const r = mulberry(31); for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -16 : 0; x < w; x += 32) { const v = 150 + r() * 50; g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; g.beginPath(); g.roundRect ? g.roundRect(x + 2, y + 2, 28, 28, 7) : g.rect(x + 2, y + 2, 28, 28); g.fill(); } for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(r() * w, r() * h, 3, 2); } });
function makeTypewriter() {
  const g = new THREE.Group();
  mesh(g, new THREE.BoxGeometry(0.42, 0.12, 0.34), std('#2e7a6a', { roughness: 0.4, metalness: 0.2 }), [0, 0.06, 0]);
  mesh(g, new THREE.BoxGeometry(0.46, 0.06, 0.08), std('#1a1a1e', { roughness: 0.5 }), [0, 0.15, -0.12]);
  mesh(g, new THREE.PlaneGeometry(0.22, 0.28), std('#ffffff', { roughness: 0.9, side: THREE.DoubleSide }), [0, 0.3, -0.12], { cast: false }).rotation.x = -0.2;
  const k = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 10), std('#f4f0e6'), 36); let i = 0;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) { k.setMatrixAt(i++, new THREE.Matrix4().makeTranslation(-0.165 + c * 0.03, 0.125, 0.05 + r * 0.035)); }
  g.add(k); return g;
}
function makeCabinet() {
  const g = new THREE.Group(), m = std('#8a9aa0', { roughness: 0.45, metalness: 0.5 });
  mesh(g, new THREE.BoxGeometry(0.5, 1.2, 0.6), m, [0, 0.6, 0]);
  for (let k = 0; k < 3; k++) { mesh(g, new THREE.BoxGeometry(0.46, 0.34, 0.02), std('#9aaab0', { roughness: 0.4, metalness: 0.5 }), [0, 0.22 + k * 0.38, 0.31]); mesh(g, new THREE.BoxGeometry(0.14, 0.03, 0.03), std('#d8dce0', { metalness: 0.9, roughness: 0.2 }), [0, 0.3 + k * 0.38, 0.33]); }
  return g;
}
function calendarTex() {
  return P.texOf(256, 320, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8402a'; g.fillRect(0, 0, w, 84); g.fillStyle = '#ffffff'; g.font = P.FONT(40); g.textAlign = 'center'; g.fillText('OCT 1975', w / 2, 56);
    g.font = P.FONT(20, 800); g.fillStyle = '#333'; for (let d = 1; d <= 31; d++) { const c = (d + 1) % 7, r = Math.floor((d + 1) / 7); const x = 22 + c * 35, y = 120 + r * 40; g.fillText(String(d), x, y); if (d === 24) { g.strokeStyle = '#e8402a'; g.lineWidth = 4; g.beginPath(); g.arc(x, y - 7, 17, 0, 7); g.stroke(); } } });
}
// crayon scribbles that appear on the wall over time (0..1)
function crayonTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 384;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const q = mulberry(5), strokes = [];
  const cols = ['#ff3b4e', '#3a86ff', '#ffd23f', '#2ec4b6', '#8338ec', '#ff8a2a'];
  // a sun, a house, a stick family, a heart, loops
  strokes.push({ col: cols[2], pts: Array.from({ length: 30 }, (_, i) => [420 + 40 * Math.cos(i / 29 * 6.6), 80 + 40 * Math.sin(i / 29 * 6.6)]) });
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; strokes.push({ col: cols[2], pts: [[420 + 50 * Math.cos(a), 80 + 50 * Math.sin(a)], [420 + 80 * Math.cos(a), 80 + 80 * Math.sin(a)]] }); }
  strokes.push({ col: cols[0], pts: [[60, 330], [60, 210], [130, 150], [200, 210], [200, 330], [60, 330]] });
  strokes.push({ col: cols[1], pts: [[110, 330], [110, 270], [150, 270], [150, 330]] });
  for (let k = 0; k < 3; k++) { const x = 250 + k * 60, s = k === 2 ? 0.6 : 1; strokes.push({ col: cols[3 + k], pts: [[x, 330], [x + 15 * s, 290], [x + 30 * s, 330]] }); strokes.push({ col: cols[3 + k], pts: [[x + 15 * s, 290], [x + 15 * s, 250 + (1 - s) * 40]] }); strokes.push({ col: cols[3 + k], pts: Array.from({ length: 14 }, (_, i) => [x + 15 * s + 14 * s * Math.cos(i / 13 * 6.4), 236 + (1 - s) * 40 + 14 * s * Math.sin(i / 13 * 6.4)]) }); }
  for (let k = 0; k < 5; k++) strokes.push({ col: cols[k % 6], pts: Array.from({ length: 24 }, (_, i) => [40 + k * 70 + i * 3 + 20 * Math.sin(i * 0.9), 60 + k * 14 + 22 * Math.cos(i * 0.9) + q() * 4]) });
  const total = strokes.reduce((a, s) => a + s.pts.length, 0);
  let key = -1;
  tex.userData = { draw: (k) => { const n = Math.round(clamp(k, 0, 1) * total); if (n === key) return; key = n; const g = c.getContext('2d'); g.clearRect(0, 0, 512, 384); let left = n; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 9;
    for (const s of strokes) { if (left <= 1) break; g.strokeStyle = s.col; g.beginPath(); const m = Math.min(s.pts.length, left); s.pts.slice(0, m).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); left -= m; }
    tex.needsUpdate = true; } };
  return tex;
}
function soldTex() {
  return P.texOf(256, 160, (g, w, h) => { g.fillStyle = '#fffdf2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8402a'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#e8402a'; g.font = P.FONT(50); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SOLD', w / 2, 54); g.fillText('OUT!', w / 2, 112); });
}
// the law (1976): our own made-up document, stamped
function lawTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 680;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  let key = '';
  tex.userData = { draw: (st) => { const k = st.toFixed(2); if (k === key) return; key = k; const g = c.getContext('2d');
    g.fillStyle = '#fbf6e6'; g.fillRect(0, 0, 512, 680); g.strokeStyle = '#c8b890'; g.lineWidth = 10; g.strokeRect(16, 16, 480, 648);
    g.fillStyle = '#2a2a3a'; g.textAlign = 'center'; g.font = P.FONT(56); g.fillText('EQUAL', 256, 120); g.fillText('RIGHTS', 256, 184); g.font = P.FONT(40, 800); g.fillText('LAW', 256, 236);
    g.fillStyle = '#9a9488'; for (let y = 290; y < 600; y += 30) g.fillRect(60, y, 392 - ((y / 30) % 3) * 40, 9);
    if (st > 0) { g.save(); g.translate(300, 470); g.rotate(-0.22); g.globalAlpha = Math.min(1, st * 1.4); g.strokeStyle = '#e02a3a'; g.lineWidth = 12; g.beginPath(); g.roundRect ? g.roundRect(-150, -80, 300, 160, 20) : g.rect(-150, -80, 300, 160); g.stroke(); g.fillStyle = '#e02a3a'; g.font = P.FONT(60); g.fillText('PASSED', 0, -6); g.font = P.FONT(48); g.fillText('1976', 0, 54); g.restore(); }
    tex.needsUpdate = true; } };
  return tex;
}
function makeColumn(h) {
  const g = new THREE.Group(), m = std('#f2ede2', { roughness: 0.7 });
  mesh(g, new THREE.CylinderGeometry(0.42, 0.48, h, 20), m, [0, h / 2, 0]);
  mesh(g, new THREE.BoxGeometry(1.1, 0.25, 1.1), m, [0, 0.12, 0]); mesh(g, new THREE.BoxGeometry(1.1, 0.25, 1.1), m, [0, h - 0.12, 0]);
  return g;
}

export function buildWorld(renderer, EVENTS) {
  const DUR = EVENTS.scene_end;
  JOINS.length = 0; JOINS.push(...SJ);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35;
  const SETS = {}, FOG = {}, SKY = {};
  const mk = (k) => { const g = new THREE.Group(); g.position.copy(O[k]); g.visible = false; scene.add(g); SETS[k] = g; return g; };
  const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _S = v3(), _P = v3(), _E = new THREE.Euler();

  // ---------------------------------------------------------------- the cast (all made up, except "you" = the host)
  const W = (base, o) => ({ ...PRESETS[base], ...o, hair: { ...PRESETS[base].hair, ...(o.hair || {}) }, outfit: { ...PRESETS[base].outfit, ...(o.outfit || {}) } });
  Object.assign(PRESETS, {
    wJog: W('wA', { hair: { tail: 'pony', color: '#8a4a22' }, outfit: { kind: 'tee', top: '#ff5f8a', pants: '#2a2e44', shoes: '#ffffff' } }),
    wMail: W('wB', { hair: { tail: 'long' }, outfit: { kind: 'tee', top: '#ffd23f', pants: '#3a3a5a', shoes: '#f0f0f0', skirt: '#3a86ff' } }),
    wWater: W('wC', { hair: { tail: 'bun' }, outfit: { kind: 'sweater', top: '#2ec4b6', shirt: '#ffffff', pants: '#f2d6c4', shoes: '#c0392b', skirt: '#ff8a2a' } }),
    wGran: W('wA', { skin: '#e8c2a4', age: 0.6, hair: { style: 'bob', color: '#dcd8d2', grey: 0.9, vol: 1.1, tail: 'bun' }, outfit: { kind: 'sweater', top: '#8a6ad8', shirt: '#fff4e8', pants: '#e8d0c0', shoes: '#5a3a2a', skirt: '#5a4a8a' } }),
    nurse: W('mB', { outfit: { kind: 'tee', top: '#2ec4b6', pants: '#2a8a90', shoes: '#ffffff' } }),
    kidB: W('kid', { skin: '#a8714e', eye: '#2a1a10', hair: { style: 'bob', color: '#1e1410', tail: 'pony' }, outfit: { kind: 'tee', top: '#ff5fa2', pants: '#3a4a8a', shoes: '#ffd23f', skirt: '#ffd23f' } }),
    kidC: W('kid', { skin: '#f6d6c0', hair: { color: '#e8c27a' }, outfit: { kind: 'sweater', top: '#3a86ff', shirt: '#ffffff', pants: '#8a5a3a', shoes: '#2a2a2a' } }),
    keeper: W('mC', { outfit: { kind: 'tee', top: '#f4f4f4', pants: '#4a4a5a', shoes: '#3a2a1a' } }),
    w75a: W('wB', { hair: { tail: 'long', color: '#3a2416' }, outfit: { kind: 'sweater', top: '#e8743a', shirt: '#fff4e0', pants: '#5a3a2a', shoes: '#3a2a1a', skirt: '#8a4a2a' } }),
    w75b: W('wC', { hair: { tail: 'pony', color: '#c8902a' }, outfit: { kind: 'sweater', top: '#2e8a6a', shirt: '#f4f0e0', pants: '#3a3a4a', shoes: '#2a1a10' } }),
    w75c: W('wA', { hair: { tail: 'long', color: '#5a2a16' }, outfit: { kind: 'sweater', top: '#d84a6a', shirt: '#fff', pants: '#2a2a3a', shoes: '#1a1a1a', skirt: '#3a3a5a' } }),
    w75d: W('wA', { skin: '#f0d0b8', age: 0.5, hair: { style: 'bob', color: '#b8b0a8', grey: 0.6, tail: 'bun' }, outfit: { kind: 'sweater', top: '#c8a02a', shirt: '#fff', pants: '#4a3a2a', shoes: '#2a1a10', skirt: '#6a4a2a' } }),
    w75e: W('wB', { hair: { tail: 'pony' }, outfit: { kind: 'sweater', top: '#6a4ad8', shirt: '#fff', pants: '#2a2a3a', shoes: '#1a1a1a' } }),
    w75f: W('wC', { hair: { tail: 'long', color: '#e8d08a' }, outfit: { kind: 'sweater', top: '#3a86ff', shirt: '#fff', pants: '#e8dcc8', shoes: '#5a3a2a', skirt: '#2a5aa8' } }),
  });
  const H = {
    you: makeHuman('host', 1),
    wJog: makeHuman('wJog', 11), wMail: makeHuman('wMail', 12), wWater: makeHuman('wWater', 13), wGran: makeHuman('wGran', 14),
    mNews: makeHuman('mA', 15), mNext: makeHuman('mC', 16),
    nurse: makeHuman('nurse', 17),
    kidA: makeHuman('kid', 18), kidB: makeHuman('kidB', 19), kidC: makeHuman('kidC', 20), dad2: makeHuman('mC', 21),
    keeper: makeHuman('keeper', 22), shopper: makeHuman('mA', 23),
    w75a: makeHuman('w75a', 24), w75b: makeHuman('w75b', 25), w75c: makeHuman('w75c', 26), w75d: makeHuman('w75d', 27), w75e: makeHuman('w75e', 28), w75f: makeHuman('w75f', 29),
  };
  const HOME = { wJog: 'S', wMail: 'S', wWater: 'S', wGran: 'S', mNews: 'S', mNext: 'S', nurse: 'H', kidA: 'I', kidB: 'I', kidC: 'I', dad2: 'I', keeper: 'I', shopper: 'I', w75a: 'I', w75b: 'I', w75c: 'I', w75d: 'I', w75e: 'I', w75f: 'I' };
  const pose = (k, t, o) => { const Hm = H[k]; Hm.update(t, o); Hm.root.visible = true; Hm.root.updateMatrixWorld(true); return Hm; };
  const headOf = (k) => H[k].head.getWorldPosition(v3());
  const handOf = (k, s) => H[k].arms[s].hand.root.localToWorld(v3(0, -0.07, 0));
  const EX = (list, t) => exprAt(list, t);
  // a point in a character's own frame (x = its +x side, z = forward) -> world
  const LOC = (base, yaw, set) => (x, y, z) => v3(x, y, z).applyAxisAngle(UP, yaw).add(base).add(O[set]);

  // ---------------------------------------------------------------- sparkles: the "poof" (instanced, additive-free bright pastels)
  function makeSparkles(parent, n) {
    const im = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.035, 0), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.95, depthWrite: false }), n);
    const q = mulberry(n * 7 + 3), c = new THREE.Color(), D = [];
    for (let i = 0; i < n; i++) { const d = v3(q() * 2 - 1, q() * 1.6 - 0.4, q() * 2 - 1).normalize(); D.push([d, 0.9 + q() * 1.8, q() * 6, 0.6 + q() * 0.8]); im.setColorAt(i, c.set(['#ffe27a', '#ff9ec0', '#a8e8ff', '#ffffff', '#c9b0ff'][i % 5]).multiplyScalar(0.92)); }
    noOcclude(im); im.frustumCulled = false; parent.add(im);
    // set(i0, count, centre (parent-local), age 0..0.8)
    im.userData.place = (i0, cnt, cen, age) => {
      for (let i = i0; i < i0 + cnt; i++) {
        const [d, sp, ph, sz] = D[i];
        if (age <= 0 || age >= 0.8) { _M.makeScale(0, 0, 0); im.setMatrixAt(i, _M); continue; }
        const e = 1 - Math.pow(1 - age / 0.8, 2);
        _P.copy(cen).addScaledVector(d, sp * 0.75 * e).add(v3(0, -0.5 * age * age + 0.15 * Math.sin(age * 9 + ph), 0));
        const s = sz * (age < 0.08 ? age / 0.08 : 1 - smooth(ramp(age, 0.35, 0.8)));
        _M.compose(_P, _Q.setFromEuler(_E.set(ph + age * 8, ph * 2 + age * 6, 0)), _S.setScalar(Math.max(0.0001, s))); im.setMatrixAt(i, _M);
      }
      im.instanceMatrix.needsUpdate = true;
    };
    return im;
  }
  // vanish (forward) / reappear (end): scale of a person, with a little squash-and-stretch
  const vanishK = (t, tv) => { const u = (t - tv) / 0.16; if (u <= 0) return [1, 1]; if (u >= 1) return [0, 0]; return u < 0.35 ? [1 - 0.15 * (u / 0.35), 1 + 0.18 * (u / 0.35)] : [(1 - (u - 0.35) / 0.65) * 0.85, (1 - (u - 0.35) / 0.65) * 1.18]; };
  const appearK = (c, tb) => { const u = (c - tb) / 0.3; if (u <= 0) return [0, 0]; if (u >= 1) return [1, 1]; const k = pop(c, tb, 0.3); return [k, k * (1 + 0.1 * Math.sin(u * Math.PI))]; };
  const setScale = (Hm, k) => { Hm.root.scale.set(Math.max(0.0001, k[0]), Math.max(0.0001, k[1]), Math.max(0.0001, k[0])); Hm.root.visible = k[1] > 0.001; };

  // ---------------------------------------------------------------- screen tags and cards
  const scr = (cam, nx, ny, d) => cam.position.clone().add(v3(nx, ny, 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(d));
  const billboard = (m, cam, p, s = 1) => { m.visible = s > 0.002; m.position.copy(p).sub(m.parent.getWorldPosition(v3())); m.scale.setScalar(Math.max(0.0001, s)); m.quaternion.copy(cam.quaternion); };
  const TAGS = [];
  const T = (set, ...a) => { const m = makeTag(...a); SETS[set].add(m); TAGS.push(m); return m; };
  const C = (set, ...a) => { const m = makeCard(...a); SETS[set].add(m); TAGS.push(m); return m; };

  // =====================================================================================================================
  // S. your street (golden morning light): the mint-and-coral house, the neighbours
  const SS = mk('S');
  const S_sunDir = v3(0.55, 0.42, 0.72).normalize();
  SKY.S = skyDome('#2f7ae0', '#8ac4f2', '#ffd9a8', S_sunDir); noOcclude(SKY.S); SS.add(SKY.S);
  FOG.S = new THREE.Fog('#f4d8b0', 60, 260);
  SS.add(new THREE.HemisphereLight('#cfe6ff', '#9a8a6a', 1.05));
  const S_sun = sun(SS, '#fff0d8', 3.3, 16, 140); S_sun.position.copy(S_sunDir).multiplyScalar(60); S_sun.target.position.set(0, 0, -1);
  { const gt = grassTex('#74c450', 22); gt.repeat.set(60, 60); mesh(SS, new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), std(0xffffff, { map: gt, roughness: 0.95 }), [0, -0.02, 0], { cast: false }); }
  mesh(SS, new THREE.PlaneGeometry(240, 8).rotateX(-Math.PI / 2), std(0xffffff, { map: roadTex(), roughness: 0.92 }), [0, 0.0, 6], { cast: false });
  for (const z of [1.85, 10.15]) mesh(SS, new THREE.BoxGeometry(240, 0.16, 0.3), std('#cfc8bc', { roughness: 0.9 }), [0, 0.08, z]);
  for (const z of [0.5, 11.5]) mesh(SS, new THREE.BoxGeometry(240, 0.14, 2.4), std(0xffffff, { map: concreteTex(), roughness: 0.9 }), [0, 0.07, z], { cast: false });
  const myHouse = makeMyHouse(); myHouse.scale.setScalar(0.85); myHouse.position.set(0, 0, -9.0); SS.add(myHouse);
  mesh(SS, new THREE.PlaneGeometry(1.6, 3.6).rotateX(-Math.PI / 2), std(0xffffff, { map: concTex(5), roughness: 0.9 }), [0, 0.03, -2.6], { cast: false });
  { const q = mulberry(41);
    [[-13, 3, '#4e5a6a'], [13, 5, '#7a3e36'], [-25, 1, '#5a6a4a'], [25, 6, '#6a4e44'], [-37, 2, '#4e5a6a'], [37, 0, '#7a3e36']].forEach(([x, ci, roof], i) => {
      const b = makeBungalow(q, { w: 7.5, d: 6, h: 3.0, color: PASTELS[ci], roof, door: ['#c0392b', '#2a6a9a', '#f2c230', '#2a8a6a'][i % 4] }); b.position.set(x, 0, -9.5); SS.add(b); });
    for (const [x0, x1] of [[-40, -1.0], [1.0, 40]]) { const F = picket(x1 - x0, '#ffffff'); F.position.set(x0, 0.05, -1.3); SS.add(F); }
    for (const [x, z, s, c, sd] of [[-6.6, -3.6, 1.05, 0x4f9a30, 5], [7.2, -3.4, 0.95, 0x6aaa2a, 6], [-19, -3.2, 1.0, 0x5aa036, 8], [19.5, -3.4, 1.1, 0x4f9a30, 9], [-31, -3.0, 1.0, 0x6aaa2a, 4], [31, -3.2, 1.0, 0x5aa036, 3]]) { const tr = makeLeafyTree(mulberry(sd), s, c); tr.position.set(x, 0, z); SS.add(tr); }
    for (let i = 0; i < 14; i++) { const x = -34 + i * 5.2 + q(); if (Math.abs(x) < 2) continue; const b = makeBush(mulberry(i + 50), 0.7 + q() * 0.4, [0x3f8a36, 0x4f9a2a, 0x2f7a46][i % 3]); b.position.set(x, 0.05, -2.3 - q() * 0.8); SS.add(b); }
    SS.add(makeFlowers(500, (r) => [(r() - 0.5) * 70, -1.7 - r() * 1.3], { colors: [0xff4d6d, 0xffd23f, 0xff8c42, 0xffffff, 0xc77dff], seed: 7 }).translateY(0.03));
    for (let i = 0; i < 8; i++) { const tr = makeLeafyTree(mulberry(70 + i), 1.1 + q() * 0.3, [0x4f9a30, 0x6aaa2a][i % 2]); tr.position.set(-42 + i * 12 + q() * 3, 0, 14.5 + q() * 2); SS.add(tr); }
    const poles = [-30, -6, 18, 42].map((x) => pole(x, 1.25)); poles.forEach((p) => SS.add(p));
    for (let i = 0; i < poles.length - 1; i++) for (const k of [-0.9, 0.3, 0.9]) SS.add(wire(v3(poles[i].position.x + k, 8.6, 1.25), v3(poles[i + 1].position.x + k, 8.6, 1.25), 0.9));
  }
  { const c1 = makeCar('#ffb020'); c1.position.set(-8.5, 0, 3.2); SS.add(c1); const c2 = makeCar('#2a9d8f'); c2.position.set(10, 0, 3.2); c2.rotation.y = Math.PI; SS.add(c2); }
  const mbox = makeMailbox(); mbox.position.set(2.75, 0, -0.55); mbox.rotation.y = -Math.PI / 2; SS.add(mbox);
  // props in hands
  const mug = makeMug(); SS.add(mug);
  const pizza = makePizzaBox(); SS.add(pizza);
  const can = makeCan(); SS.add(can);
  const paper = makePaper(); SS.add(paper);
  const phoneS = P.makePhone(P.texOf(64, 128, (g, w, h) => { g.fillStyle = '#3a86ff'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.fillRect(6, 30, 40, 12); g.fillRect(18, 60, 40, 12); })); SS.add(phoneS.g);
  const sparkS = makeSparkles(SS, 4 * 46);
  // where the neighbours stand (set-local), and when each one vanishes (forward) / comes back (the end, loop time)
  const YOU_S = v3(0.35, 0.14, 0.55), YAW_S = 0.12;
  const NB = {
    wJog: { tv: 0.62, tb: 44.05 - 0 },
    wMail: { p: v3(2.2, 0.14, -0.5), yaw: Math.PI / 2, tv: 0.95, tb: 44.3 },
    wWater: { p: v3(-2.0, 0, -1.9), yaw: 0.9, tv: 0.80, tb: 44.55 },
    wGran: { p: v3(-0.95, 0.14, 0.75), yaw: 1.25, tv: 1.15, tb: 44.8 },
  };
  const jogAt = (x) => v3(x, 0.14, 1.45);
  const jogX = (t) => -3.6 + 2.6 * t;          // t in frame time (negative = before frame 1, i.e. the end of the video)
  const T_PIZZA = 6.95, T_DROP = 8.3;

  // tags (S)
  const tagBillion = T('S', '≈4 BILLION', 1.15, { bg: '#ff3b4e', px: 150, sub: 'GONE. POOF.' });
  const tagLife = T('S', '1 LIFETIME LEFT', 1.15, { bg: '#8338ec', px: 120 });
  const tagPizza = T('S', 'MORE PIZZA!', 1.1, { bg: '#ff8a2a', px: 140 });
  const tagWrong = T('S', 'WRONG!', 1.1, { bg: '#ff2a3a', px: 190 });
  const phoneEnd = C('S', 1.15, 760, 1040, phoneDraw);

  // =====================================================================================================================
  // H. the hospital: a long bright corridor; nurses' station (left alcove), nursery window (right), the lab at the end
  const HS = mk('H');
  HS.add(new THREE.HemisphereLight('#f4fbff', '#b8c4d0', 1.25));
  { const k = new THREE.DirectionalLight('#ffffff', 1.4); k.position.set(2, 8, 4); HS.add(k, k.target); }
  FOG.H = null;
  SKY.H = new THREE.Mesh(new THREE.SphereGeometry(300, 16, 8), new THREE.MeshBasicMaterial({ color: '#dfeaf2', side: THREE.BackSide, fog: false })); SKY.H.renderOrder = -10; noOcclude(SKY.H); HS.add(SKY.H);
  const wallM = std('#cdeee4', { roughness: 0.8 }), stripeM = std('#7fd6c4', { roughness: 0.6 }), railM = std('#c8d0d8', { metalness: 0.6, roughness: 0.3 });
  const floorT = tileTex('#cfe9e3', '#e6f4f1', 10); floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(2, 9);
  const CZ0 = 6, CZ1 = -12, CW = 2.2, CH = 3.2;
  mesh(HS, new THREE.PlaneGeometry(2 * CW, CZ0 - CZ1).rotateX(-Math.PI / 2), std(0xffffff, { map: floorT, roughness: 0.25, metalness: 0.05 }), [0, 0, (CZ0 + CZ1) / 2], { cast: false });
  mesh(HS, new THREE.PlaneGeometry(2 * CW, CZ0 - CZ1).rotateX(Math.PI / 2), std('#ffffff', { roughness: 0.9 }), [0, CH, (CZ0 + CZ1) / 2], { cast: false });
  // walls with openings: left alcove z [-4, 0] (the station), right window z [-4.5, -1.5] (the nursery)
  const wallSeg = (x, z0, z1, y0 = 0, y1 = CH, mat = wallM) => mesh(HS, new THREE.BoxGeometry(0.12, y1 - y0, z0 - z1), mat, [x, (y0 + y1) / 2, (z0 + z1) / 2]);
  wallSeg(-CW - 0.06, CZ0, 0); wallSeg(-CW - 0.06, -4, CZ1); wallSeg(-CW - 0.06, 0, -4, 2.6, CH);
  wallSeg(CW + 0.06, CZ0, -1.5); wallSeg(CW + 0.06, -4.5, CZ1); wallSeg(CW + 0.06, -1.5, -4.5, 0, 0.9); wallSeg(CW + 0.06, -1.5, -4.5, 2.45, CH);
  for (const s of [-1, 1]) for (const [z0, z1] of (s < 0 ? [[CZ0, 0], [-4, CZ1]] : [[CZ0, -1.5], [-4.5, CZ1]])) { mesh(HS, new THREE.BoxGeometry(0.03, 0.18, z0 - z1), stripeM, [s * (CW - 0.01), 1.0, (z0 + z1) / 2], { cast: false }); mesh(HS, new THREE.CylinderGeometry(0.03, 0.03, z0 - z1, 8).rotateX(Math.PI / 2), railM, [s * (CW - 0.08), 0.95, (z0 + z1) / 2]); }
  // the window into the nursery: frame + glass
  mesh(HS, new THREE.BoxGeometry(0.03, 1.55, 3.0), new THREE.MeshStandardMaterial({ color: '#dff4ff', transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false }), [CW + 0.05, 1.675, -3.0], { cast: false }).name = 'glass';
  for (const z of [-1.5, -3.0, -4.5]) mesh(HS, new THREE.BoxGeometry(0.14, 1.55, 0.08), std('#ffffff'), [CW + 0.05, 1.675, z]);
  for (const y of [0.9, 2.45]) mesh(HS, new THREE.BoxGeometry(0.16, 0.08, 3.08), std('#ffffff'), [CW + 0.05, y, -3.0]);
  // ceiling light panels
  const panM = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fffaf0', emissiveIntensity: 1.1 });
  for (let z = CZ0 - 1.5; z > CZ1; z -= 3) mesh(HS, new THREE.BoxGeometry(1.2, 0.04, 0.6), panM, [0, CH - 0.02, z], { cast: false });
  // doors along the corridor (closed), with round windows
  for (const [x, z] of [[-CW, 3.5], [CW, 3.0], [-CW, -7.5], [CW, -8.0]]) { const s = Math.sign(x); mesh(HS, new THREE.BoxGeometry(0.06, 2.2, 1.1), std('#5aa8d8', { roughness: 0.5 }), [x - s * 0.02, 1.1, z]); mesh(HS, new THREE.CircleGeometry(0.16, 20).rotateY(-s * Math.PI / 2), std('#cfeaff', { roughness: 0.1, metalness: 0.3 }), [x - s * 0.06, 1.6, z], { cast: false }); }
  // corridor bits: a wheelchair-ish chair, an IV stand, a bed
  { const iv = new THREE.Group(); iv.position.set(1.7, 0, 2.2); HS.add(iv); mesh(iv, new THREE.CylinderGeometry(0.015, 0.015, 1.9, 8), railM, [0, 0.95, 0]); mesh(iv, new THREE.BoxGeometry(0.12, 0.2, 0.05), new THREE.MeshStandardMaterial({ color: '#dff6ff', transparent: true, opacity: 0.7 }), [0.05, 1.75, 0]); for (let k = 0; k < 5; k++) mesh(iv, new THREE.BoxGeometry(0.3, 0.02, 0.03), railM, [0, 0.03, 0]).rotation.y = k * 1.26;
    const bed = new THREE.Group(); bed.position.set(-1.55, 0, -9.5); HS.add(bed); mesh(bed, new THREE.BoxGeometry(0.95, 0.12, 2.0), std('#ffffff'), [0, 0.62, 0]); mesh(bed, new THREE.BoxGeometry(0.9, 0.12, 1.9), std('#9fd8f0', { roughness: 0.9 }), [0, 0.74, 0]); mesh(bed, new THREE.BoxGeometry(0.95, 0.5, 0.06), railM, [0, 0.85, -1.0]); for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(bed, new THREE.CylinderGeometry(0.02, 0.02, 0.56, 6), railM, [sx * 0.42, 0.28, sz * 0.9]); }
  // the nurses' station alcove (x -6..-2.2, z -4..0): counter, monitors, empty chairs, call lights
  mesh(HS, new THREE.PlaneGeometry(3.8, 4).rotateX(-Math.PI / 2), std(0xffffff, { map: floorT, roughness: 0.3 }), [-4.1, 0.001, -2], { cast: false });
  mesh(HS, new THREE.BoxGeometry(0.12, CH, 4), std('#f4e8d8', { roughness: 0.8 }), [-6.0, CH / 2, -2]);
  for (const z of [0, -4]) mesh(HS, new THREE.BoxGeometry(3.8, CH, 0.12), wallM, [-4.1, CH / 2, z]);
  mesh(HS, new THREE.PlaneGeometry(3.8, 4).rotateX(Math.PI / 2), std('#ffffff'), [-4.1, CH, -2], { cast: false });
  mesh(HS, new THREE.BoxGeometry(0.6, 1.1, 3.6), std('#7fd6c4', { roughness: 0.5 }), [-2.7, 0.55, -2]);
  mesh(HS, new THREE.BoxGeometry(0.75, 0.05, 3.7), std('#ffffff', { roughness: 0.3 }), [-2.7, 1.12, -2]);
  const stChairs = [];
  for (const z of [-0.9, -2.0, -3.1]) { const ch = P.makeChair('#3a86ff'); ch.position.set(-3.8, 0, z); ch.rotation.y = Math.PI / 2; HS.add(ch); stChairs.push(ch);
    const mon = new THREE.Group(); mon.position.set(-3.1, 0.75, z); mon.rotation.y = Math.PI / 2; HS.add(mon); mesh(mon, new THREE.BoxGeometry(0.5, 0.32, 0.03), std('#1a1a20'), [0, 0.35, 0]); mesh(mon, new THREE.PlaneGeometry(0.46, 0.28), new THREE.MeshBasicMaterial({ color: '#2a5a8a' }), [0, 0.35, 0.017], { cast: false }); mesh(mon, new THREE.BoxGeometry(0.06, 0.2, 0.06), std('#1a1a20'), [0, 0.1, -0.03]); }
  const shelf = P.makeShelf(2.6, 2.0, 7, { color: '#f0f0f4' }); shelf.position.set(-5.75, 0, -2); shelf.rotation.y = Math.PI / 2; HS.add(shelf);
  // the call-light board over the station: lights blink, nobody answers
  const callLights = [];
  { const board = new THREE.Group(); board.position.set(-2.25, 2.85, -2); HS.add(board); mesh(board, new THREE.BoxGeometry(0.06, 0.34, 3.0), std('#2a2e3a'), [0, 0, 0]);
    for (let i = 0; i < 10; i++) { const m = new THREE.MeshBasicMaterial({ color: '#552222', toneMapped: false }); mesh(board, new THREE.CircleGeometry(0.075, 16).rotateY(Math.PI / 2), m, [0.035, 0, -1.35 + i * 0.3], { cast: false }); callLights.push(m); } }
  // the nursery (x 2.2..8, z -6..0): pastel room, 12 empty bassinets, a star mobile
  mesh(HS, new THREE.PlaneGeometry(5.8, 6).rotateX(-Math.PI / 2), std('#fde6ef', { roughness: 0.8 }), [5.1, 0.001, -3], { cast: false });
  mesh(HS, new THREE.BoxGeometry(0.12, CH, 6), std('#fff3d6', { roughness: 0.9 }), [8.0, CH / 2, -3]);
  for (const z of [0, -6]) mesh(HS, new THREE.BoxGeometry(5.8, CH, 0.12), std('#e6f4ff', { roughness: 0.9 }), [5.1, CH / 2, z]);
  mesh(HS, new THREE.PlaneGeometry(5.8, 6).rotateX(Math.PI / 2), std('#ffffff'), [5.1, CH, -3], { cast: false });
  { const pl = new THREE.PointLight('#fff0e0', 14, 9, 1.6); pl.position.set(5, 2.6, -3); HS.add(pl); }
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const b = makeBassinet(['#ffc6d9', '#bfe3ff', '#fff1a8', '#c9f0d8'][(r + c) % 4]); b.position.set(3.3 + r * 1.45, 0, -0.9 - c * 1.35); b.rotation.y = Math.PI / 2; HS.add(b); }
  const mobile = new THREE.Group(); mobile.position.set(5.0, 2.7, -3.0); HS.add(mobile);
  for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28; mesh(mobile, new THREE.OctahedronGeometry(0.09, 0), std(['#ffd23f', '#ff8fb1', '#9fe8ff', '#c9b0ff', '#b9e48f'][k], { roughness: 0.5 }), [Math.cos(a) * 0.4, -0.35, Math.sin(a) * 0.4]); }
  // the birth counter over the window
  const birthC = document.createElement('canvas'); birthC.width = 1024; birthC.height = 300;
  const birthT = new THREE.CanvasTexture(birthC); birthT.colorSpace = THREE.SRGBColorSpace; let birthKey = '';
  const drawBirths = (n, red) => { const k = n + '|' + red; if (k === birthKey) return; birthKey = k; const g = birthC.getContext('2d'); g.fillStyle = '#10142a'; g.fillRect(0, 0, 1024, 300);
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = P.FONT(54, 900); g.textAlign = 'center'; g.fillText('BABIES BORN PER DAY', 512, 74);
    g.fillStyle = red ? '#ff4a5a' : '#6effb0'; g.font = P.FONT(170, 900); g.fillText(n.toLocaleString('en-US'), 512, 250); birthT.needsUpdate = true; };
  drawBirths(360000, false);
  { const bd = new THREE.Group(); bd.position.set(CW - 0.02, 2.82, -3.0); HS.add(bd); mesh(bd, new THREE.BoxGeometry(0.08, 0.66, 2.3), std('#2a2e3a'), [0.04, 0, 0]);
    mesh(bd, new THREE.PlaneGeometry(2.2, 0.62).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: birthT, toneMapped: false, color: '#e8e8e8' }), [-0.005, 0, 0], { cast: false }); }
  // the lab (z -12..-24): sliding doors, benches, glassware, the bag with the lamb, monitor, whiteboard
  const doorL = mesh(HS, new THREE.BoxGeometry(1.2, 2.4, 0.08), new THREE.MeshStandardMaterial({ color: '#cfeaff', transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.2 }), [-0.6, 1.2, CZ1], { cast: false });
  const doorR = mesh(HS, new THREE.BoxGeometry(1.2, 2.4, 0.08), new THREE.MeshStandardMaterial({ color: '#cfeaff', transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.2 }), [0.6, 1.2, CZ1], { cast: false });
  noOcclude(doorL); noOcclude(doorR);
  for (const x of [-1.7, 1.7]) mesh(HS, new THREE.BoxGeometry(1.0, CH, 0.12), wallM, [x, CH / 2, CZ1]);
  mesh(HS, new THREE.BoxGeometry(2.4, CH - 2.4, 0.12), wallM, [0, 2.4 + (CH - 2.4) / 2, CZ1]);
  for (const x of [-CW - 1.4, CW + 1.4]) mesh(HS, new THREE.BoxGeometry(2.8, CH, 0.12), wallM, [x, CH / 2, CZ1]);
  const LZ0 = CZ1, LZ1 = -24, LW = 5;
  mesh(HS, new THREE.PlaneGeometry(2 * LW, LZ0 - LZ1).rotateX(-Math.PI / 2), std('#7f93b8', { roughness: 0.35, metalness: 0.05 }), [0, 0.001, (LZ0 + LZ1) / 2], { cast: false });
  mesh(HS, new THREE.PlaneGeometry(2 * LW, LZ0 - LZ1).rotateX(Math.PI / 2), std('#ffffff'), [0, CH + 0.3, (LZ0 + LZ1) / 2], { cast: false });
  for (const s of [-1, 1]) mesh(HS, new THREE.BoxGeometry(0.12, CH + 0.3, LZ0 - LZ1), std('#a9c4f0', { roughness: 0.85 }), [s * LW, (CH + 0.3) / 2, (LZ0 + LZ1) / 2]);
  mesh(HS, new THREE.BoxGeometry(2 * LW, CH + 0.3, 0.12), std('#9cb8ea', { roughness: 0.85 }), [0, (CH + 0.3) / 2, LZ1]);
  for (let z = LZ0 - 2; z > LZ1; z -= 3.2) mesh(HS, new THREE.BoxGeometry(1.6, 0.04, 0.6), panM, [0, CH + 0.28, z], { cast: false });
  { const q = mulberry(81), gl = (c) => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.75, roughness: 0.1, emissive: c, emissiveIntensity: 0.25 });
    for (const s of [-1, 1]) { mesh(HS, new THREE.BoxGeometry(0.9, 0.92, 9), std('#ffffff', { roughness: 0.5 }), [s * (LW - 0.5), 0.46, -18]); mesh(HS, new THREE.BoxGeometry(0.95, 0.05, 9.1), std('#2a3a5a', { roughness: 0.3 }), [s * (LW - 0.5), 0.94, -18]);
      for (let i = 0; i < 16; i++) { const h = 0.12 + q() * 0.25, x = s * (LW - 0.35 - q() * 0.5), z = -14 + i * -0.55 - q() * 0.2; mesh(HS, new THREE.CylinderGeometry(0.04 + q() * 0.03, 0.05, h, 12), gl(['#3a86ff', '#ff5fa2', '#2ec4b6', '#ffd23f', '#8338ec'][i % 5]), [x, 0.97 + h / 2, z], { cast: false }); }
      const sh = P.makeShelf(8, 1.2, 9 + s, { color: '#ffffff' }); sh.position.set(s * (LW - 0.25), 1.6, -18); sh.rotation.y = -s * Math.PI / 2; HS.add(sh); } }
  // the whiteboard: "PLAN B" with a doodle of the lamb in the bag (our own drawing)
  { const wt = P.texOf(1024, 512, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a3a8a'; g.font = P.FONT(130); g.textAlign = 'left'; g.fillText('PLAN B', 60, 160);
      g.strokeStyle = '#1a3a8a'; g.lineWidth = 8; g.beginPath(); g.ellipse(720, 300, 200, 140, 0, 0, 7); g.stroke(); g.strokeStyle = '#3a3a3a'; g.beginPath(); for (let i = 0; i < 9; i++) g.arc(680 + Math.cos(i) * 60, 300 + Math.sin(i) * 34, 30, 0, 7); g.stroke(); g.fillStyle = '#3a3a3a'; g.beginPath(); g.ellipse(790, 290, 34, 24, 0, 0, 7); g.fill();
      g.strokeStyle = '#e8402a'; g.lineWidth = 7; g.beginPath(); g.moveTo(60, 300); g.lineTo(420, 300); g.moveTo(60, 380); g.lineTo(360, 380); g.stroke(); g.fillStyle = '#e8402a'; g.font = P.FONT(60); g.fillText('???', 60, 470); });
    mesh(HS, new THREE.PlaneGeometry(3.2, 1.6), std(0xffffff, { map: wt, roughness: 0.4 }), [0, 1.9, LZ1 + 0.07], { cast: false }); }
  // the bag on its stand, the lamb inside, tubes to a machine
  const BAG = v3(0, 1.28, -17.4);
  mesh(HS, new THREE.BoxGeometry(1.4, 0.9, 0.9), std('#f4f6fa', { roughness: 0.4 }), [BAG.x, 0.45, BAG.z]);
  mesh(HS, new THREE.BoxGeometry(1.45, 0.05, 0.95), std('#3a86ff', { roughness: 0.4 }), [BAG.x, 0.92, BAG.z]);
  const bagLight = new THREE.PointLight('#ffd0c0', 1.3, 3.0, 1.6); bagLight.position.copy(BAG).add(v3(0, 0.1, 0.4)); HS.add(bagLight);
  const lamb = makeLamb(); lamb.position.copy(BAG).add(v3(0, -0.02, 0)); lamb.rotation.y = 0.2; HS.add(lamb);
  const fluid = mesh(HS, new THREE.SphereGeometry(1, 36, 24).scale(0.46, 0.3, 0.32), new THREE.MeshStandardMaterial({ color: '#ffd8c8', transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false, emissive: '#ffb8a0', emissiveIntensity: 0.03 }), [BAG.x, BAG.y, BAG.z], { cast: false });
  const bagSkin = mesh(HS, new THREE.SphereGeometry(1, 36, 24).scale(0.5, 0.33, 0.35), new THREE.MeshStandardMaterial({ color: '#f4fbff', transparent: true, opacity: 0.16, roughness: 0.02, metalness: 0.1, depthWrite: false }), [BAG.x, BAG.y, BAG.z], { cast: false });
  noOcclude(fluid); noOcclude(bagSkin); fluid.renderOrder = 2; bagSkin.renderOrder = 3;
  noOcclude(mesh(HS, new THREE.TorusGeometry(0.335, 0.012, 8, 48).rotateY(Math.PI / 2).scale(1, 1, 1.05), std('#c8d0d8', { metalness: 0.6, roughness: 0.3 }), [BAG.x, BAG.y, BAG.z], { cast: false }));
  { const pts = [BAG.clone().add(v3(-0.48, 0.02, 0)), BAG.clone().add(v3(-0.8, 0.1, 0)), BAG.clone().add(v3(-1.2, -0.1, -0.2)), v3(-1.7, 1.05, -17.9)];
    for (const [dz, col] of [[0, '#ff5f7a'], [0.08, '#3a86ff']]) mesh(HS, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => p.clone().add(v3(0, 0, dz)))), 40, 0.014, 6), std(col, { roughness: 0.4 }), [0, 0, 0], { cast: false }); }
  const ecg = monitorTex();
  { const cart = new THREE.Group(); cart.position.set(-1.85, 0, -17.9); cart.rotation.y = 0.5; HS.add(cart); mesh(cart, new THREE.BoxGeometry(0.6, 1.0, 0.5), std('#dfe6ee', { roughness: 0.4 }), [0, 0.5, 0]);
    mesh(cart, new THREE.BoxGeometry(0.62, 0.42, 0.05), std('#1a1a20'), [0, 1.35, 0]); mesh(cart, new THREE.PlaneGeometry(0.56, 0.36), new THREE.MeshBasicMaterial({ map: ecg, toneMapped: false, color: '#e0e0e0' }), [0, 1.35, 0.027], { cast: false }); }
  // the lone nurse's clipboard pile
  const clip = new THREE.Group(); HS.add(clip);
  for (let k = 0; k < 3; k++) { mesh(clip, new THREE.BoxGeometry(0.24, 0.32, 0.015), std(['#8a5a2a', '#3a86ff', '#ff8a2a'][k], { roughness: 0.6 }), [0, k * 0.02, -k * 0.02]).rotation.z = (k - 1) * 0.2; }
  const phoneH = P.makePhone(P.texOf(64, 128, (g, w, h) => { g.fillStyle = '#3a86ff'; g.fillRect(0, 0, w, 30); g.fillStyle = '#f4f6fb'; g.fillRect(0, 30, w, h); })); HS.add(phoneH.g);
  // tags and cards (H)
  const nurseCard = C('H', 1.25, 1024, 700, (g, Wc, Hc, s) => {
    darkPanel(g, Wc, Hc); g.fillStyle = '#ffffff'; g.font = P.FONT(64, 900); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NURSES ON EARTH', Wc / 2, 110);
    for (let i = 0; i < 10; i++) { const r = Math.floor(i / 5), c = i % 5; nurseIcon(g, 170 + c * 170, 290 + r * 190, 1.25, i === 9 ? '#2ec4b6' : '#ff8fb1', i < 9 ? s.k : 0); }
    if (s.lab > 0) { g.globalAlpha = s.lab; g.fillStyle = '#ffd23f'; g.font = P.FONT(60, 900); g.fillText('~9 IN 10 ARE WOMEN', Wc / 2, Hc - 90); g.globalAlpha = 1; }
  });
  const chatCard = C('H', 1.0, 760, 1040, phoneDraw);
  const tagPlanB = T('H', 'PLAN B?', 1.0, { bg: '#3a86ff', px: 160 });
  const tagReal = T('H', 'REAL!', 1.0, { bg: '#ff3b4e', px: 170, sub: '2017 EXPERIMENT' });
  const tagWeeks = T('H', '4 WEEKS', 1.05, { bg: '#8338ec', px: 160, sub: 'THE RECORD' });
  const tagImp = T('H', 'IMPOSSIBLE?', 1.1, { bg: '#3a86ff', px: 130 });
  const tagCrick = T('H', '*crickets*', 0.95, { bg: '#5a6a8a', px: 130 });

  // =====================================================================================================================
  // I. a snowy island (made up) and its little town, 24 October 1975
  const IS = mk('I');
  const I_sunDir = v3(-0.5, 0.32, 0.8).normalize();
  SKY.I = skyDome('#3a78d8', '#9cc8f0', '#ffe0c0', I_sunDir); noOcclude(SKY.I); IS.add(SKY.I);
  FOG.I = new THREE.Fog('#cfe0f0', 300, 2600);
  IS.add(new THREE.HemisphereLight('#dceeff', '#8a8070', 1.15));
  const I_sun = sun(IS, '#fff0dc', 3.0, 40, 300); I_sun.position.copy(I_sunDir).multiplyScalar(150); I_sun.target.position.set(0, 0, -6);
  // the sea and the island: a displaced disc; the town sits on the flat middle (y = 0 within ~120 m)
  mesh(IS, new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), std('#1e5a9a', { roughness: 0.25, metalness: 0.2, emissive: '#0a2a4a', emissiveIntensity: 0.25 }), [0, -2.5, 0], { cast: false });
  {
    const N = 220, Rr = 640, gm = new THREE.PlaneGeometry(2 * Rr, 2 * Rr, N, N).rotateX(-Math.PI / 2), p = gm.attributes.position, col = [];
    const q = mulberry(9), bumps = Array.from({ length: 26 }, () => [(q() - 0.5) * 1000, (q() - 0.5) * 1000 - 120, 50 + q() * 130, 25 + q() * 95]);
    const coast = (x, z) => { const a = Math.atan2(z, x), r = Math.hypot(x, z); return r / (430 + 70 * Math.sin(a * 3 + 1) + 40 * Math.sin(a * 7 + 2) + 25 * Math.sin(a * 13)); };
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), k = coast(x, z), town = Math.hypot(x, z + 10);
      let h = 0; for (const [bx, bz, br, bh] of bumps) { const d = Math.hypot(x - bx, z - bz) / br; h += bh * Math.exp(-d * d); }
      h *= smooth(ramp(town, 110, 260));
      h += 6 * smooth(ramp(town, 60, 200)) * (0.5 + 0.5 * Math.sin(x * 0.05) * Math.cos(z * 0.04));
      h = k > 1 ? -2.5 - (k - 1) * 40 : h * smooth(ramp(1 - k, 0, 0.12)) - 0.6 * smooth(ramp(k, 0.9, 1));
      p.setY(i, h - (town < 70 ? 0.05 : 0));
      const snow = smooth(ramp(h, 14, 40)), sand = k > 0.94 ? 1 : 0;
      c.set('#7f8a6a').lerp(new THREE.Color('#9a9480'), smooth(ramp(h, 2, 12))).lerp(new THREE.Color('#f6faff'), snow);
      if (sand) c.set('#3a3a40');
      col.push(c.r, c.g, c.b);
    }
    gm.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); gm.computeVertexNormals();
    mesh(IS, gm, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: false }), [0, 0, 0], { cast: false });
  }
  // the town: an instanced sprawl of little houses with coloured roofs around the square
  {
    const q = mulberry(77), box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), rg = new THREE.ConeGeometry(0.75, 0.55, 4).rotateY(Math.PI / 4).translate(0, 1.27, 0);
    const pts = [];
    for (let gx = -150; gx <= 150; gx += 11) for (let gz = -160; gz <= 140; gz += 11) {
      const x = gx + (q() - 0.5) * 3, z = gz + (q() - 0.5) * 3;
      if (x > -32 && x < 30 && z > -46 && z < 26) continue;          // the square and its buildings
      if (Math.hypot(x, z + 10) > 140 + q() * 25) continue;
      pts.push([x, z]);
    }
    const walls = new THREE.InstancedMesh(box, std('#ffffff', { roughness: 0.8 }), pts.length), roofs = new THREE.InstancedMesh(rg, std('#ffffff', { roughness: 0.6 }), pts.length), c = new THREE.Color();
    pts.forEach(([x, z], i) => { const s = 5 + q() * 2.5, hh = 4 + q() * 4; _M.compose(_P.set(x, 0, z), _Q.setFromAxisAngle(UP, Math.round(q() * 4) * Math.PI / 2 + (q() - 0.5) * 0.1), _S.set(s, hh, s * (0.8 + q() * 0.5))); walls.setMatrixAt(i, _M); roofs.setMatrixAt(i, _M);
      walls.setColorAt(i, c.set(['#f4f0e8', '#ffe08a', '#9ccff5', '#ffc98a', '#ff9f8f', '#e8f4ff', '#b9e48f'][i % 7])); roofs.setColorAt(i, c.set(['#d83a2a', '#2a6ab8', '#2e8a5a', '#d83a2a', '#3a3a4a', '#e8a02a'][i % 6])); });
    walls.castShadow = roofs.castShadow = true; IS.add(walls, roofs);
  }
  // the square: cobbles, lamps, a fountain-less open space; buildings on three sides
  { const ct = cobbleTex(); ct.repeat.set(16, 16); mesh(IS, new THREE.PlaneGeometry(64, 74).rotateX(-Math.PI / 2), std(0xffffff, { map: ct, roughness: 0.9 }), [-1, 0.02, -10], { cast: false }); }
  { const st = snowTex(); st.repeat.set(4, 4); for (const [x, z, w, d] of [[-29, 18, 8, 10], [26, 16, 10, 12], [24, -40, 12, 10]]) mesh(IS, new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), std(0xffffff, { map: st, roughness: 1 }), [x, 0.04, z], { cast: false }); }
  for (const [x, z] of [[-12, 12], [12, 12], [-12, -16], [12, -16], [0, 14]]) { const l = new THREE.Group(); l.position.set(x, 0, z); IS.add(l); mesh(l, new THREE.CylinderGeometry(0.07, 0.1, 4, 8), std('#2a2a2e', { metalness: 0.5 }), [0, 2, 0]); mesh(l, new THREE.SphereGeometry(0.28, 14, 10), std('#fff4d8', { emissive: '#ffd890', emissiveIntensity: 0.8 }), [0, 4.1, 0]); }
  // façades around the square (our own designs): a row on the right, a row behind the crowd
  { const q = mulberry(57);
    const facade = (x, z, w, h, col, roof, rotY) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; IS.add(g);
      mesh(g, new THREE.BoxGeometry(w, h, 8), std(col, { roughness: 0.85 }), [0, h / 2, -4]);
      const rf = mesh(g, new THREE.ConeGeometry(Math.max(w, 8) * 0.72, 2.6, 4).rotateY(Math.PI / 4).scale(w / Math.max(w, 8), 1, 8 / Math.max(w, 8)), std(roof, { roughness: 0.6 }), [0, h + 1.3, -4]); void rf;
      const glass = std('#ffe6b0', { emissive: '#ffc870', emissiveIntensity: 0.35, roughness: 0.2 });
      for (let fy = 1.6; fy < h - 0.8; fy += 2.6) for (let fx = -w / 2 + 1.2; fx < w / 2 - 0.6; fx += 1.8) { mesh(g, new THREE.BoxGeometry(1.0, 1.3, 0.1), std('#ffffff'), [fx, fy, 0.02]); mesh(g, new THREE.BoxGeometry(0.8, 1.1, 0.06), glass, [fx, fy, 0.06], { cast: false }); }
      return g; };
    [[22, 10], [22, -2], [22, -14]].forEach(([x, z], i) => facade(x, z, 11, 8 + i * 1.5, ['#ffd9a0', '#9ccff5', '#ff9f8f'][i], ['#2a6ab8', '#d83a2a', '#2e8a5a'][i], -Math.PI / 2));
    [[-14, 22], [0, 22], [14, 22]].forEach(([x, z], i) => facade(x, z, 13, 9 + q() * 3, ['#b9e48f', '#ffe08a', '#c7b3f0'][i], ['#d83a2a', '#3a3a4a', '#2a6ab8'][i], Math.PI));
  }
  // the civic building (made up): steps, columns, a pediment; on the landing a table with the law and a table with the ballot box
  const STEP = 0.4, LAND_Y = 1.2, LZ = -22.6;
  { const stone = std('#e8e2d4', { roughness: 0.8 });
    for (let k = 0; k < 3; k++) mesh(IS, new THREE.BoxGeometry(26 - k * 0.6, STEP, 3.6 - k * 1.0 + 6), stone, [0, STEP / 2 + k * STEP, -24.4 - k * 0.5]);
    mesh(IS, new THREE.BoxGeometry(26, 11, 12), std('#f4efe4', { roughness: 0.85 }), [0, LAND_Y + 5.5, -31.5]);
    for (let k = 0; k < 6; k++) { const c = makeColumn(7.4); c.position.set(-9 + k * 3.6, LAND_Y, -24.8); IS.add(c); }
    mesh(IS, new THREE.BoxGeometry(24, 0.9, 2.4), stone, [0, LAND_Y + 7.85, -25.2]);
    const tri = new THREE.Shape(); tri.moveTo(-12.5, 0); tri.lineTo(12.5, 0); tri.lineTo(0, 3.4); tri.closePath();
    mesh(IS, new THREE.ExtrudeGeometry(tri, { depth: 2.6, bevelEnabled: false }), stone, [0, LAND_Y + 8.3, -26.6]);
    mesh(IS, new THREE.BoxGeometry(3.2, 5, 0.3), std('#6a3a2a', { roughness: 0.6 }), [0, LAND_Y + 2.5, -25.4]);
    for (const x of [-7.2, 7.2]) { mesh(IS, new THREE.BoxGeometry(2.0, 2.6, 0.2), std('#ffe6b0', { emissive: '#ffc870', emissiveIntensity: 0.3 }), [x, LAND_Y + 3.0, -25.42], { cast: false }); }
  }
  const tableAt = (x) => { const g = new THREE.Group(); g.position.set(x, LAND_Y, LZ); IS.add(g); mesh(g, new THREE.BoxGeometry(1.8, 0.06, 1.1), std('#7a4a2a', { roughness: 0.5 }), [0, 0.8, 0]); for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(g, new THREE.BoxGeometry(0.07, 0.8, 0.07), std('#5a341c'), [sx * 0.8, 0.4, sz * 0.48]); mesh(g, new THREE.BoxGeometry(1.84, 0.02, 1.14), std('#2e6a4a', { roughness: 0.9 }), [0, 0.835, 0]); return g; };
  const lawTable = tableAt(-2.6), ballotTable = tableAt(2.6);
  const lawT = lawTex(); lawT.userData.draw(0);
  const lawDoc = mesh(lawTable, new THREE.PlaneGeometry(0.75, 1.0).rotateX(-Math.PI / 2), std(0xffffff, { map: lawT, roughness: 0.9 }), [0, 0.85, 0], { cast: false }); lawDoc.rotation.y = 0.0;
  const stamp = new THREE.Group(); lawTable.add(stamp);
  mesh(stamp, new THREE.BoxGeometry(0.5, 0.12, 0.3), std('#c8302a', { roughness: 0.6 }), [0, 0.06, 0]);
  mesh(stamp, new THREE.BoxGeometry(0.46, 0.12, 0.26), std('#7a4a2a', { roughness: 0.5 }), [0, 0.18, 0]);
  mesh(stamp, new THREE.CylinderGeometry(0.06, 0.07, 0.32, 14), std('#7a4a2a', { roughness: 0.5 }), [0, 0.4, 0]);
  mesh(stamp, new THREE.SphereGeometry(0.11, 16, 12), std('#e8c060', { roughness: 0.3, metalness: 0.4 }), [0, 0.6, 0]);
  const ballotBox = new THREE.Group(); ballotBox.position.set(0, 0.84, 0); ballotTable.add(ballotBox);
  mesh(ballotBox, new THREE.BoxGeometry(0.7, 0.6, 0.55), std('#b8783a', { roughness: 0.5 }), [0, 0.3, 0]);
  mesh(ballotBox, new THREE.BoxGeometry(0.74, 0.05, 0.59), std('#8a5426', { roughness: 0.5 }), [0, 0.61, 0]);
  mesh(ballotBox, new THREE.BoxGeometry(0.36, 0.02, 0.05), std('#1a1a1a'), [0, 0.64, 0]);
  { const bt = P.texOf(256, 256, (g, w, h) => { g.fillStyle = '#b8783a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = 12; g.strokeRect(40, 40, w - 80, h - 80); g.beginPath(); g.moveTo(80, 130); g.lineTo(115, 170); g.lineTo(180, 90); g.stroke(); });
    mesh(ballotBox, new THREE.PlaneGeometry(0.4, 0.4), std(0xffffff, { map: bt }), [0, 0.3, 0.28], { cast: false }); }
  const ballots = [];
  for (let k = 0; k < 6; k++) { const b = mesh(ballotBox, new THREE.PlaneGeometry(0.16, 0.22), std('#ffffff', { side: THREE.DoubleSide, roughness: 0.9 }), [0, 0, 0], { cast: false }); ballots.push(b); }
  // the office and the shop: one building on the left of the square, its ground floor open to the square (cutaway)
  const OX0 = -24, OX1 = -16.5;
  { const wall = std('#ffc98a', { roughness: 0.85 }), inside = std('#fff4e0', { roughness: 0.9 });
    mesh(IS, new THREE.BoxGeometry(OX1 - OX0, 3.0, 0.2), inside, [(OX0 + OX1) / 2, 1.5, 10]);
    mesh(IS, new THREE.BoxGeometry(OX1 - OX0, 3.0, 0.2), inside, [(OX0 + OX1) / 2, 1.5, 0.9]);
    mesh(IS, new THREE.BoxGeometry(OX1 - OX0, 3.0, 0.2), std('#e8f4ff', { roughness: 0.9 }), [(OX0 + OX1) / 2, 1.5, -0.1]);
    mesh(IS, new THREE.BoxGeometry(OX1 - OX0, 3.0, 0.2), std('#e8f4ff', { roughness: 0.9 }), [(OX0 + OX1) / 2, 1.5, -10]);
    mesh(IS, new THREE.BoxGeometry(0.2, 3.0, 20), inside, [OX0, 1.5, 0]);
    mesh(IS, new THREE.BoxGeometry(OX1 - OX0 + 0.4, 9, 20.4), wall, [(OX0 + OX1) / 2 - 0.2, 3.0 + 4.5, 0]);
    mesh(IS, new THREE.BoxGeometry(0.4, 0.5, 20.4), std('#ffffff'), [OX1 + 0.05, 3.1, 0]);
    const glass = std('#ffe6b0', { emissive: '#ffc870', emissiveIntensity: 0.3, roughness: 0.2 });
    for (let fy = 4.6; fy < 11; fy += 2.8) for (let fz = -8.5; fz < 9; fz += 2.2) { mesh(IS, new THREE.BoxGeometry(0.1, 1.3, 1.0), std('#ffffff'), [OX1 + 0.21, fy, fz]); mesh(IS, new THREE.BoxGeometry(0.06, 1.1, 0.8), glass, [OX1 + 0.25, fy, fz], { cast: false }); }
    mesh(IS, new THREE.ConeGeometry(15, 3.2, 4).rotateY(Math.PI / 4).scale(0.55, 1, 1.0), std('#2a6ab8', { roughness: 0.6 }), [(OX0 + OX1) / 2 - 0.2, 12 + 1.6, 0]);
    const lt1 = new THREE.PointLight('#fff0d8', 10, 9, 1.6); lt1.position.set(-20, 2.7, 5.5); IS.add(lt1);
    const lt2 = new THREE.PointLight('#fff0d8', 9, 9, 1.6); lt2.position.set(-20, 2.7, -5); IS.add(lt2);
    // shop signboards over the openings (no brand: just pictures)
    const sign = (z, draw) => mesh(IS, new THREE.PlaneGeometry(4, 0.8).rotateY(Math.PI / 2), std(0xffffff, { map: P.texOf(512, 102, draw), roughness: 0.6 }), [OX1 + 0.27, 3.1, z], { cast: false });
    sign(5.5, (g, w, h) => { g.fillStyle = '#2e6a4a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.font = P.FONT(64); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('OFFICE', w / 2, h / 2 + 3); });
    sign(-5, (g, w, h) => { g.fillStyle = '#c0392b'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.font = P.FONT(64); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SHOP', w / 2, h / 2 + 3); });
  }
  // the office (z 1..10): two desks, a typewriter, crayons, sweets, a filing cabinet, a calendar, the crayon wall
  mesh(IS, new THREE.PlaneGeometry(OX1 - OX0, 9.1).rotateX(-Math.PI / 2), std(0xffffff, { map: (() => { const t = tileTex('#b8783a', '#a0652e', 6); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 5); return t; })(), roughness: 0.7 }), [(OX0 + OX1) / 2, 0.02, 5.45], { cast: false });
  mesh(IS, new THREE.PlaneGeometry(OX1 - OX0, 9.8).rotateX(-Math.PI / 2), std(0xffffff, { map: (() => { const t = tileTex('#e8eef2', '#c9d6dc', 6); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 5); return t; })(), roughness: 0.5 }), [(OX0 + OX1) / 2, 0.02, -5.05], { cast: false });
  const deskA = P.makeDesk(1.6, 0.8, '#b8783a'); deskA.position.set(-18.9, 0, 5.4); deskA.rotation.y = Math.PI / 2; IS.add(deskA);
  const deskB = P.makeDesk(1.6, 0.8, '#b8783a'); deskB.position.set(-21.0, 0, 6.3); deskB.rotation.y = Math.PI / 2; IS.add(deskB);
  const tw = makeTypewriter(); tw.position.set(-18.95, 0.77, 5.5); tw.rotation.y = Math.PI / 2; IS.add(tw);
  const tw2 = makeTypewriter(); tw2.position.set(-21.05, 0.77, 6.3); tw2.rotation.y = Math.PI / 2; IS.add(tw2);
  { const q = mulberry(23); for (let i = 0; i < 9; i++) { const cr = mesh(IS, new THREE.CylinderGeometry(0.008, 0.008, 0.1, 6), std(['#ff3b4e', '#3a86ff', '#ffd23f', '#2ec4b6', '#8338ec', '#ff8a2a'][i % 6]), [-18.7 + (q() - 0.5) * 0.4, 0.78, 4.7 + (q() - 0.5) * 0.5], { cast: false }); cr.rotation.set(Math.PI / 2, 0, q() * 3); }
    const jar = new THREE.Group(); jar.position.set(-19.1, 0.77, 6.25); IS.add(jar); mesh(jar, new THREE.CylinderGeometry(0.1, 0.1, 0.22, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#e8f8ff', transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide }), [0, 0.11, 0], { cast: false }); mesh(jar, new THREE.CylinderGeometry(0.105, 0.105, 0.03, 16), std('#ff3b4e'), [0, 0.235, 0]);
    for (let i = 0; i < 22; i++) mesh(jar, new THREE.SphereGeometry(0.022, 8, 6), std(['#ff3b4e', '#ffd23f', '#2ec4b6', '#ff8fb1', '#8338ec'][i % 5], { roughness: 0.3 }), [(q() - 0.5) * 0.13, 0.03 + q() * 0.14, (q() - 0.5) * 0.13], { cast: false });
    const sheets = mesh(IS, new THREE.PlaneGeometry(0.5, 0.36).rotateX(-Math.PI / 2), std(0xffffff, { map: P.texOf(256, 192, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#9a9488'; for (let y = 20; y < h; y += 14) g.fillRect(14, y, w - 40, 4); g.lineWidth = 7; g.lineCap = 'round'; [['#ff3b4e', 0], ['#3a86ff', 1], ['#2ec4b6', 2]].forEach(([c, k]) => { g.strokeStyle = c; g.beginPath(); for (let i = 0; i < 20; i++) g.lineTo(40 + i * 9, 60 + k * 40 + 18 * Math.sin(i * 1.3 + k)); g.stroke(); }); }), roughness: 0.9 }), [-18.75, 0.775, 4.75], { cast: false }); void sheets; }
  const cab = makeCabinet(); cab.position.set(-23.3, 0, 6.9); cab.rotation.y = Math.PI / 2; IS.add(cab);
  mesh(IS, new THREE.PlaneGeometry(0.5, 0.62).rotateY(Math.PI / 2), std(0xffffff, { map: calendarTex(), roughness: 0.8 }), [OX0 + 0.12, 1.85, 8.4], { cast: false });
  { const clk = new THREE.Group(); clk.position.set(OX0 + 0.12, 2.45, 3.7); clk.rotation.y = Math.PI / 2; IS.add(clk); mesh(clk, new THREE.CylinderGeometry(0.22, 0.22, 0.05, 28).rotateX(Math.PI / 2), std('#ffffff'), [0, 0, 0]); mesh(clk, new THREE.BoxGeometry(0.02, 0.15, 0.01), std('#1a1a1a'), [0, 0.06, 0.03]); mesh(clk, new THREE.BoxGeometry(0.11, 0.02, 0.01), std('#1a1a1a'), [-0.05, 0, 0.03]); }
  const crayT = crayonTex(); crayT.userData.draw(0);
  mesh(IS, new THREE.PlaneGeometry(1.8, 1.35).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ map: crayT, transparent: true, roughness: 0.9 }), [OX0 + 0.13, 1.0, 4.9], { cast: false });
  // the shop (z -10..0): counter, shelves, the chilled case with trays; the sausage tray is empty
  { const sh1 = P.makeShelf(8, 2.3, 31, { color: '#8a5a2a' }); sh1.position.set(OX0 + 0.3, 0, -5); sh1.rotation.y = Math.PI / 2; IS.add(sh1);
    mesh(IS, new THREE.BoxGeometry(0.8, 1.0, 4.2), std('#8a5a2a', { roughness: 0.6 }), [-22.2, 0.5, -5.4]);
    const caseG = new THREE.Group(); caseG.position.set(-19.6, 0, -6.4); IS.add(caseG);
    mesh(caseG, new THREE.BoxGeometry(1.0, 0.85, 3.0), std('#e8e8ee', { roughness: 0.4, metalness: 0.3 }), [0, 0.425, 0]);
    mesh(caseG, new THREE.BoxGeometry(1.0, 0.04, 3.0), std('#c8ccd4', { metalness: 0.6, roughness: 0.3 }), [0, 0.87, 0]);
    const glassC = new THREE.MeshStandardMaterial({ color: '#e8f8ff', transparent: true, opacity: 0.2, roughness: 0.05, depthWrite: false });
    const gl = mesh(caseG, new THREE.BoxGeometry(0.04, 0.4, 3.0), glassC, [0.42, 1.1, 0], { cast: false }); gl.rotation.z = 0.35; noOcclude(gl);
    const tray = (z, fill, col) => { mesh(caseG, new THREE.BoxGeometry(0.6, 0.05, 0.8), std('#ffffff', { metalness: 0.5, roughness: 0.3 }), [0, 0.92, z]); if (fill) { const q = mulberry(Math.round(z * 10 + 50)); for (let i = 0; i < 10; i++) mesh(caseG, new THREE.SphereGeometry(0.06, 10, 8).scale(1.6, 0.6, 1), std(col, { roughness: 0.5 }), [(q() - 0.5) * 0.4, 0.97, z + (q() - 0.5) * 0.6], { cast: false }); } };
    tray(-1.0, true, '#ffd23f'); tray(0, false); tray(1.0, true, '#ff9f8f');
    const card = mesh(caseG, new THREE.PlaneGeometry(0.34, 0.21).rotateY(Math.PI / 2), std(0xffffff, { map: soldTex(), roughness: 0.8 }), [0.05, 1.07, 0], { cast: false }); card.rotation.z = -0.2;
    mesh(caseG, new THREE.BoxGeometry(0.02, 0.14, 0.02), std('#c8ccd4'), [0.0, 0.98, 0]);
  }
  // the crowd: thousands of little made-up people filling the square, all facing the steps
  const CROWD = [];
  { const q = mulberry(97);
    for (let gz = -16.5; gz < 13; gz += 0.62) for (let gx = -14; gx < 15; gx += 0.6) {
      const x = gx + (q() - 0.5) * 0.4, z = gz + (q() - 0.5) * 0.4;
      if (x < -10.5 && z > -11 && z < 12) continue;                       // a clear lane to the office and the shop
      if (z < -14.6 && Math.abs(x) < 7.5) continue;                       // the front row (full characters) stands here
      if (q() < 0.06) continue;
      CROWD.push([x, z, 0.92 + q() * 0.14, q() * 6.28, Math.floor(q() * 8), Math.floor(q() * 6), q() < 0.12]);
    }
  }
  const NC = CROWD.length;
  const cBody = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.2, 0.75, 4, 10).translate(0, 0.62, 0), std('#ffffff', { roughness: 0.85 }), NC);
  const cHead = new THREE.InstancedMesh(new THREE.SphereGeometry(0.135, 12, 10).translate(0, 1.38, 0), std('#ffffff', { roughness: 0.7 }), NC);
  const cHair = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62).scale(1, 1.05, 1.1).translate(0, 1.42, -0.02), std('#ffffff', { roughness: 0.8 }), NC);
  const cTail = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.1, 0.32, 4, 8).translate(0, 1.18, -0.1), std('#ffffff', { roughness: 0.8 }), NC);
  const NSG = CROWD.filter((c) => c[6]).length;
  const cSign = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.4, 0.03).translate(0, 2.25, 0), std('#ffffff', { roughness: 0.7 }), NSG);
  const cStick = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 5).translate(0, 1.75, 0), std('#7a5a3a'), NSG);
  { const c = new THREE.Color(); const COATS = ['#e8743a', '#c8a02a', '#2e8a6a', '#d84a6a', '#6a4ad8', '#3a86ff', '#8a4a2a', '#ff5fa2'], SKINS = ['#f2c9ae', '#e8b898', '#d8a882', '#a8714e', '#f6d6c0', '#c98e6a'], HAIRS = ['#3a2416', '#c8902a', '#1e1612', '#7a4a2a', '#e8d08a', '#b8b0a8', '#5a2a16', '#8a5a2a'];
    let s = 0; CROWD.forEach(([, , , , ci, si, sg], i) => { cBody.setColorAt(i, c.set(COATS[ci])); cHead.setColorAt(i, c.set(SKINS[si])); cHair.setColorAt(i, c.set(HAIRS[(ci + si) % 8])); cTail.setColorAt(i, c.set(HAIRS[(ci + si) % 8])); if (sg) cSign.setColorAt(s++, c.set(['#ffffff', '#ffd23f', '#ff8fb1', '#9fe8ff'][i % 4])); }); }
  for (const m of [cBody, cHead, cHair, cTail, cSign, cStick]) { m.castShadow = true; IS.add(m); }
  const placeCrowd = (t) => {
    const cheer = smooth(ramp(t, 42.85, 43.05)); let s = 0;
    CROWD.forEach(([x, z, sc, ph, , , sg], i) => {
      const jump = cheer * Math.max(0, Math.sin(t * 9 + ph * 3)) * 0.28, sway = 0.05 * Math.sin(t * 1.7 + ph);
      _M.compose(_P.set(x, jump, z), _Q.setFromEuler(_E.set(0, Math.PI + 0.25 * Math.sin(ph * 5), sway)), _S.setScalar(sc));
      cBody.setMatrixAt(i, _M); cHead.setMatrixAt(i, _M); cHair.setMatrixAt(i, _M); cTail.setMatrixAt(i, _M);
      if (sg) { const wav = 0.15 * Math.sin(t * 3 + ph) + cheer * 0.2 * Math.sin(t * 12 + ph); _M.compose(_P.set(x, jump, z), _Q.setFromEuler(_E.set(0, Math.PI, wav)), _S.setScalar(sc)); cSign.setMatrixAt(s, _M); cStick.setMatrixAt(s, _M); s++; }
    });
    for (const m of [cBody, cHead, cHair, cTail, cSign, cStick]) m.instanceMatrix.needsUpdate = true;
  };
  placeCrowd(30);
  // the front row: full characters with placards
  const FRONT = [['w75a', -5.4, -15.4], ['w75b', -3.3, -15.7], ['w75c', -1.1, -15.4], ['w75d', 1.1, -15.7], ['w75e', 3.3, -15.4], ['w75f', 5.4, -15.7]];
  const placards = FRONT.map(([, x, z], i) => { const g = new THREE.Group(); IS.add(g); mesh(g, new THREE.CylinderGeometry(0.018, 0.018, 1.0, 6), std('#7a5a3a'), [0, 0.5, 0]); const sgn = mesh(g, new THREE.BoxGeometry(0.62, 0.44, 0.03), std(['#ffd23f', '#ffffff', '#ff8fb1', '#9fe8ff', '#ffffff', '#ffd23f'][i], { roughness: 0.7 }), [0, 1.15, 0]); void sgn; void x; void z; return g; });
  // confetti for 1980
  const NCF = 360;
  const confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.09, 0.06), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }), NCF); noOcclude(confetti); confetti.frustumCulled = false; IS.add(confetti);
  const CF = []; { const q = mulberry(66), c = new THREE.Color(); for (let i = 0; i < NCF; i++) { CF.push([(q() - 0.5) * 9, (q() - 0.5) * 7, 3 + q() * 4, q() * 6.28, 0.7 + q() * 0.6]); confetti.setColorAt(i, c.set(['#ff3b4e', '#ffd23f', '#3a86ff', '#2ec4b6', '#ff8fb1', '#8338ec', '#ffffff'][i % 7])); } }
  // the drifting clouds the camera dives through
  const cloudsI = new THREE.Group(); IS.add(cloudsI);
  { const cm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading: true, emissive: '#dfe8ff', emissiveIntensity: 0.25 }); const q = mulberry(44);
    for (let i = 0; i < 34; i++) { const cg = new THREE.Group(); cg.position.set((q() - 0.5) * 700, 230 + q() * 70, (q() - 0.5) * 700 + 150); cloudsI.add(cg); for (let k = 0; k < 6; k++) mesh(cg, new THREE.IcosahedronGeometry(18 + q() * 22, 1), cm, [(q() - 0.5) * 70, (q() - 0.5) * 14, (q() - 0.5) * 40], { cast: false }); } }
  noOcclude(cloudsI);
  // tags and cards (I)
  const tagIce = T('I', 'ICELAND', 140, { bg: '#3a86ff', px: 170 });
  const tagTrue = T('I', 'TRUE STORY', 1.15, { bg: '#ff3b4e', px: 150 });
  const tagOneDay = T('I', 'FOR ONE DAY', 1.1, { bg: '#8338ec', px: 140 });
  const tagOct = T('I', '24 OCT 1975', 1.15, { bg: '#ff8a2a', px: 140 });
  const tag90 = T('I', '~90%', 1.0, { bg: '#ff3b4e', px: 190, sub: 'OF ALL WOMEN' });
  const tag25 = T('I', '25,000', 1.05, { bg: '#3a86ff', px: 180, sub: 'IN ONE SQUARE' });
  const listCard = C('I', 1.15, 1024, 640, (g, Wc, Hc, s) => {
    darkPanel(g, Wc, Hc); g.textBaseline = 'middle';
    ['NO JOBS', 'NO COOKING', 'NO CHILDCARE'].forEach((txt, i) => { const a = s.k[i]; if (a <= 0) return; g.globalAlpha = Math.min(1, a); const y = 140 + i * 175;
      g.fillStyle = '#ff3b4e'; g.beginPath(); g.arc(150, y, 58, 0, 7); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(125, y - 25); g.lineTo(175, y + 25); g.moveTo(175, y - 25); g.lineTo(125, y + 25); g.stroke();
      g.fillStyle = '#ffffff'; g.font = P.FONT(84, 900); g.textAlign = 'left'; g.fillText(txt, 245, y + 4); g.globalAlpha = 1; });
  });
  const tagKids = T('I', 'SWEETS + CRAYONS', 1.15, { bg: '#ff5fa2', px: 110 });
  const tagSold = T('I', 'SAUSAGES', 0.75, { bg: '#e8402a', px: 150, sub: 'SOLD OUT!' });
  const tagLaw = T('I', 'EQUAL RIGHTS', 1.15, { bg: '#2e8a5a', px: 140, sub: 'THE LAW, 1976' });
  const tag1980 = T('I', '1980', 1.1, { bg: '#ffb020', px: 190, sub: 'FIRST ELECTED WOMAN PRESIDENT' });

  // =====================================================================================================================
  const hideAll = () => { for (const k in H) H[k].root.visible = false; TAGS.forEach((o) => { o.visible = false; }); };
  for (const k in HOME) SETS[HOME[k]].add(H[k].root);
  const placeYou = (set) => { if (H.you.root.parent !== SETS[set]) SETS[set].add(H.you.root); };
  const R_ = (k) => ({ R: { fk: [0.12, 0.12, 0.3], grip: 0.3 }, L: { fk: [0.12, 0.12, 0.3], grip: 0.3 }, ...k });
  const putAt = (obj, setK, w, yaw = 0) => { obj.position.copy(w).sub(O[setK]); obj.rotation.set(0, yaw, 0); };

  // ---------------------------------------------------------------- S: your street
  function updS(t, cam, c) {
    const loop = c !== undefined, x = loop ? c : t;
    const focus = [], fc = (name, p, root, a, b, need) => { if (x >= a && x < b) focus.push([name, p, root || null, need]); };
    placeYou('S');
    const L = LOC(YOU_S, YAW_S, 'S');
    // the neighbours: frame time x (negative near the end); vanish forward, come back at the end
    const kOf = (k) => (loop ? appearK(c, NB[k].tb - DUR) : vanishK(t, NB[k].tv));
    let si = 0;
    for (const k of ['wJog', 'wMail', 'wWater', 'wGran']) {
      const nb = NB[k], kk = kOf(k);
      let p = nb.p, yaw = nb.yaw, o = {};
      if (k === 'wJog') { p = jogAt(jogX(x)); yaw = Math.PI / 2; o = { walk: 1.25, phase: jogX(x) / 1.7, arms: { L: { fk: [0.6 * Math.sin(jogX(x) / 1.7 * Math.PI * 2), 0.15, 1.5], grip: 0.6 }, R: { fk: [-0.6 * Math.sin(jogX(x) / 1.7 * Math.PI * 2), 0.15, 1.5], grip: 0.6 } }, lean: 0.12, expr: EX([[0, 'smile']], x) }; }
      else if (k === 'wMail') o = { arms: R_({ L: { target: mbox.getWorldPosition(v3()).add(v3(0, 1.02, 0.0)), grip: 0.6 } }), expr: EX([[0, 'smile']], x) };
      else if (k === 'wWater') o = { arms: R_({ R: { fk: [0.7, 0.25, 0.4], grip: 0.9 } }), lean: 0.08, expr: EX([[0, 'smile']], x) };
      else o = { arms: R_({ L: { fk: [0.5, 0.2, 1.2], grip: 0.2 } }), expr: EX([[0, 'grin']], x), talk: 0.4 * Math.max(0, Math.sin(x * 7)), look: L(0, 1.6, 0) };
      const Hm = pose(k, x, { pos: p, yaw, look: o.look || cam.position, ...o });
      setScale(Hm, kk);
      const cen = p.clone().add(v3(0, 1.0, 0));
      const age = loop ? (nb.tb - DUR + 0.3) - c : t - nb.tv;
      sparkS.userData.place(si, 46, cen, loop ? (age > 0 && age < 0.75 ? 0.75 - age + 0.02 : 0) : age); si += 46;
      if (k === 'wWater') { const on = kk[1] > 0.01; if (on || loop) { const hp = handOf('wWater', 'R').sub(O.S); can.position.copy(hp).add(v3(0, -0.2, 0)); can.rotation.set(0, 0.9 + Math.PI / 2, -0.4); can.visible = kk[1] > 0.01; }
        else { const u = smooth(ramp(t, nb.tv, nb.tv + 0.45)); can.visible = true; can.position.set(-1.75, lerp(0.75, 0, u * u), -1.7); can.rotation.set(0, 0.9 + Math.PI / 2, -0.4 - u * 1.2); } }
    }
    // the men: reading, then shocked
    { const shk = loop ? 0 : smooth(ramp(t, 1.4, 1.8));
      const mp = v3(4.0, 0, -2.2), my = -0.5;
      const Lm = LOC(mp, my, 'S');
      const hold = Lm(0, 1.2 - 0.25 * shk, 0.42);
      const Hm = pose('mNews', x, { pos: mp, yaw: my + 0.5 * shk, look: shk > 0.5 ? cam.position : hold, expr: EX([[0, 'neutral'], [1.45, 'shock']], loop ? 0 : t),
        arms: { L: { target: hold.clone().add(v3(0, 0, 0).add(Lm(-0.22, 0, 0).sub(Lm(0, 0, 0)))), grip: 0.8 }, R: { target: hold.clone().add(Lm(0.22, 0, 0).sub(Lm(0, 0, 0))), grip: 0.8 } } });
      void Hm; paper.position.copy(hold).sub(O.S); paper.rotation.set(-0.25 - 0.6 * shk, my + Math.PI, 0);
      pose('mNext', x, { pos: v3(-3.2, 0.14, -0.2), yaw: 1.1 - 0.6 * shk, look: cam.position, expr: EX([[0, 'smile'], [1.35, 'shock']], loop ? 0 : t),
        arms: shk > 0.05 ? { L: { fk: [0.9 * shk, 0.9 * shk, 0.6], spread: 1 }, R: { fk: [0.9 * shk, 0.9 * shk, 0.6], spread: 1 } } : R_({}) }); }
    // you
    let arms, expr, yaw = YAW_S, lean = 0, look = cam.position;
    const chest = L(0.17, 1.18, 0.3), mouth = L(0.06, 1.48, 0.2);
    if (!loop) {
      const sip = t < 1.32 ? 0.65 * smooth(ramp(t, 0.15, 1.3)) : 0.65 * (1 - smooth(ramp(t, 2.6, 3.4)));
      const R = { target: chest.clone().lerp(mouth, sip), grip: 0.85 };
      let Lr = { fk: [0.15, 0.12, 0.35], grip: 0.3 };
      if (t > T_PIZZA - 0.3 && t < T_DROP + 0.05) { const k = smooth(ramp(t, T_PIZZA - 0.3, T_PIZZA + 0.1)); Lr = { target: L(-0.2, 0.9, 0.25).lerp(L(-0.3, 0.98, 0.38), k), grip: 0.1, spread: 0.6 }; }
      else if (t > 2.4 && t < 6.3) { const k = Math.sin(Math.PI * ramp(t, 2.5, 6.2)); Lr = { fk: [0.5 + 0.5 * k, 0.6 * k, 0.9], grip: 0.1, spread: 1 }; }
      arms = { R, L: Lr };
      expr = EX([[0, 'smile'], [1.3, 'shock'], [3.2, 'worried'], [6.55, 'sly'], [7.1, 'grin'], [8.2, 'shock']], t);
      yaw = YAW_S + (t > 1.5 && t < 4.2 ? -0.5 * Math.sin(Math.PI * ramp(t, 1.5, 4.2)) : 0);
      if (t > 1.5 && t < 4.0) look = L(-3, 1.4, 2);
    } else {
      const ph = smooth(ramp(c, J3 - DUR, J3 - DUR + 0.35)) * (1 - smooth(ramp(c, -0.75, -0.2)));
      arms = { R: { target: chest, grip: 0.85 }, L: ph > 0.01 ? { target: L(-0.15, 1.0, 0.22).lerp(L(-0.06, 1.3, 0.36), ph), grip: 0.7 } : { fk: [0.15, 0.12, 0.35], grip: 0.3 } };
      expr = EX([[-3, 'smile'], [-1.6, 'proud'], [-0.7, 'smile']], c);
      if (ph > 0.5 && c < -1.2) look = L(-0.06, 1.3, 0.36);
    }
    const Hy = pose('you', x, { pos: YOU_S, yaw, lean, look, expr, arms });
    // the mug in your right hand
    const rh = handOf('you', 'R').sub(O.S); mug.position.copy(rh).add(v3(0, -0.04, 0)); mug.rotation.set(0, yaw + Math.PI, 0);
    // the pizza on your left palm, then it drops
    pizza.visible = !loop && t > T_PIZZA - 0.05 && t < J1;
    if (pizza.visible) { const k = pop(t, T_PIZZA, 0.3), lh = handOf('you', 'L').sub(O.S);
      if (t < T_DROP) { pizza.position.copy(lh).add(v3(0, 0.03, 0)); pizza.rotation.set(0, yaw, 0); pizza.scale.setScalar(Math.max(0.001, k)); }
      else { const u = t - T_DROP, p0 = L(-0.3, 1.0, 0.38).sub(O.S); pizza.position.set(p0.x, Math.max(0.15, p0.y - 4.9 * u * u), p0.z + 0.4 * u); pizza.rotation.set(Math.min(2.6, u * 7), yaw, 0.3 * u); } }
    // your phone at the end
    phoneS.g.visible = loop && c < -0.35;
    if (phoneS.g.visible) { const lh = handOf('you', 'L').sub(O.S); phoneS.g.position.copy(lh).add(v3(0, 0.07, 0)); phoneS.g.lookAt(headOf('you').sub(O.S)); phoneS.g.scale.setScalar(Math.max(0.001, 1 - smooth(ramp(c, -0.75, -0.4)))); }
    // tags
    if (!window.__noTags) {
      if (!loop) {
        billboard(tagBillion, cam, scr(cam, 0, 0.34, 3.2), pop(t, 2.24, 0.3) * (1 - smooth(ramp(t, 4.0, 4.2))));
        billboard(tagLife, cam, scr(cam, 0, 0.36, 3.2), pop(t, 5.13, 0.3) * (1 - smooth(ramp(t, 6.4, 6.6))));
        billboard(tagPizza, cam, scr(cam, 0, 0.41, 3.2), pop(t, 7.32, 0.25) * (1 - smooth(ramp(t, 8.1, 8.25))));
        billboard(tagWrong, cam, scr(cam, 0, 0.36, 3.2), pop(t, 8.25, 0.2));
      } else {
        const sent = c > 44.7 - DUR;
        phoneEnd.userData.draw({ title: 'Mum', heartT: true, status: 'online', bubbles: [{ text: 'morning love', who: 'Mum', a: 1, heart: true }, { text: 'thank you', me: true, a: sent ? 1 : 0, heart: true }], typing: c > 44.95 - DUR ? 'Mum is typing...' : undefined });
        billboard(phoneEnd, cam, scr(cam, 0.0, 0.42, 3.2), 0.45 * pop(c, 43.75 - DUR, 0.3) * (1 - smooth(ramp(c, 45.3 - DUR, 45.55 - DUR))));
      }
    }
    // focus
    if (!loop) {
      fc('you', headOf('you'), Hy.root, 0, 1.3);
      fc('the women', H.wGran.head.getWorldPosition(v3()), H.wGran.root, 0, 1.0);
      fc('the empty street', L(-2.0, 1.0, 1.0), null, 2.3, 3.6);
      fc('your face', headOf('you'), Hy.root, 4.6, 6.4);
      fc('the pizza', pizza.getWorldPosition(v3()), pizza, 7.2, 7.68);
      fc('WRONG', headOf('you'), Hy.root, 8.3, J1);
    } else {
      fc('you + phone', headOf('you'), Hy.root, J3 - DUR + 0.3, -1.4);
      fc('you', headOf('you'), Hy.root, -1.2, 0.01);
    }
    S_sun.target.position.set(0, 0, -1); S_sun.position.copy(S_sunDir).multiplyScalar(60);
    return { focus };
  }

  // ---------------------------------------------------------------- H: the hospital and the lab
  const YOU_H = v3(0.15, 0, -1.4), WIN = v3(1.78, 0, -2.95), LABP = v3(0.66, 0, -16.75);
  function youH(t) {
    if (t < 14.36) return { p: YOU_H.clone(), yaw: t < 11.45 ? -1.35 : lerpAngle(-1.35, 0.2, smooth(ramp(t, 11.45, 11.95))), walk: 0 };
    if (t < 15.0) { const u = ramp(t, 14.36, 15.0); return { p: YOU_H.clone().lerp(WIN, smooth(u)), yaw: lerpAngle(0.2, Math.PI / 2, smooth(ramp(t, 14.36, 14.7))), walk: 1, phase: (t - 14.36) * 1.6 }; }
    if (t < 17.95) return { p: WIN.clone(), yaw: Math.PI / 2, walk: 0 };
    return { p: LABP.clone(), yaw: t < 23.45 ? yawTo(LABP, BAG) : lerpAngle(yawTo(LABP, BAG), 0.35, smooth(ramp(t, 23.45, 23.9))), walk: 0 };
  }
  function updH(t, cam) {
    const focus = [], fc = (name, p, root, a, b, need) => { if (t >= a && t < b) focus.push([name, p, root || null, need]); };
    placeYou('H');
    // call lights blink; chairs drift
    callLights.forEach((m, i) => { const on = ((t * 2.3 + i * 0.37) % 1) < 0.5; m.color.set(on ? (i % 3 ? '#ff4040' : '#ffb020') : '#3a1818'); });
    stChairs.forEach((ch, i) => { ch.rotation.y = Math.PI / 2 + 0.6 * Math.sin(t * 0.7 + i * 2); });
    mobile.rotation.y = t * 0.6;
    // the nurse runs past with clipboards
    const nz = -10 + 4.6 * (t - 9.3);
    const nOn = t > 9.0 && nz < 7;
    if (nOn) { const zz = Math.max(-10, nz), ph = (zz + 10) / 1.5; const Hn = pose('nurse', t, { pos: v3(-1.05, 0, zz), yaw: 0, walk: t > 9.3 ? 1.3 : 0, phase: ph, lean: 0.15, expr: EX([[0, 'worried']], t), look: cam.position,
        arms: { L: { fk: [1.1, 0.25, 1.6], grip: 0.9 }, R: { fk: [0.6 * Math.sin(ph * Math.PI * 2), 0.15, 1.4], grip: 0.6 } } });
      clip.visible = true; clip.position.copy(handOf('nurse', 'L').sub(O.H)).add(v3(0, 0.08, 0.05)); clip.rotation.set(-0.3, 0, 0); void Hn; } else clip.visible = false;
    // you
    const y = youH(t), L = LOC(y.p, y.yaw, 'H');
    let arms = R_({}), expr, look = cam.position, lean = 0;
    expr = EX([[8.8, 'shock'], [9.6, 'worried'], [11.2, 'shock'], [12.3, 'smile'], [12.75, 'worried'], [13.25, 'sad'], [14.3, 'worried'], [15.0, 'sad'], [17.4, 'shock'], [18.6, 'shock'], [20.0, 'grin'], [21.2, 'shock'], [22.5, 'grin'], [23.4, 'sly']], t);
    if (t < 11.45) look = h3(-3.0, 1.2, -2.0);
    const phoneOn = t > 11.9 && t < 14.4;
    if (phoneOn) { const k = smooth(ramp(t, 11.9, 12.2)) * (1 - smooth(ramp(t, 14.1, 14.4))); arms = R_({ L: { target: L(-0.15, 1.0, 0.22).lerp(L(-0.05, 1.32, 0.34), k), grip: 0.7 } }); if (t < 13.1) look = L(-0.05, 1.32, 0.34); }
    if (t >= 15.0 && t < 17.95) { arms = { L: { target: h3(2.12, 1.45, WIN.z + 0.3), grip: 0.1, spread: 0.8 }, R: { target: h3(2.12, 1.45, WIN.z - 0.3), grip: 0.1, spread: 0.8 } }; look = t > 16.4 && t < 17.9 ? h3(2.2, 2.85, -3.0) : h3(3.6, 0.8, -3.0); lean = 0.12; }
    if (t >= 17.95) { lean = t < 23.45 ? 0.28 : 0; look = t < 23.45 ? BAG.clone().add(O.H) : cam.position;
      arms = t < 23.45 ? { L: { target: L(-0.1, 1.1, 0.42), grip: 0.2 }, R: { target: L(0.12, 1.12, 0.42), grip: 0.2 } } : { L: { fk: [0.9, 0.8, 0.8], grip: 0.1 }, R: { fk: [0.9, 0.8, 0.8], grip: 0.1 } };
      if (t > 23.45) { const k = Math.sin(Math.PI * ramp(t, 23.5, 24.45)); arms = { L: { fk: [0.4 + 0.6 * k, 0.4 + 0.7 * k, 0.9], grip: 0.1, spread: 1 }, R: { fk: [0.4 + 0.6 * k, 0.4 + 0.7 * k, 0.9], grip: 0.1, spread: 1 } }; } }
    const Hy = pose('you', t, { pos: y.p, yaw: y.yaw, walk: y.walk, phase: y.phase || 0, lean, look, expr, arms });
    phoneH.g.visible = phoneOn;
    if (phoneOn) { phoneH.g.position.copy(handOf('you', 'L').sub(O.H)).add(v3(0, 0.07, 0)); phoneH.g.lookAt(headOf('you').sub(O.H)); }
    // the birth counter: 363,000 ... then it rolls down to zero
    { const u = smooth(ramp(t, 16.75, 17.42)); drawBirths(Math.round(360000 * (1 - u) / 1000) * 1000, u >= 1); }
    // the lab: doors slide, the lamb breathes
    const od = smooth(ramp(t, 18.05, 18.55)); doorL.position.x = -0.6 - 1.15 * od; doorR.position.x = 0.6 + 1.15 * od;
    const br = 1 + 0.04 * Math.sin(t * 2.4); lamb.userData.body.scale.set(br, br, br); lamb.userData.head.rotation.z = -0.35 + 0.05 * Math.sin(t * 1.2);
    fluid.scale.set(0.46 * (1 + 0.01 * Math.sin(t * 2.4)), 0.3, 0.32);
    ecg.userData.draw(t);
    // cards and tags
    if (!window.__noTags) {
      if (t > 9.7 && t < 12.1) { nurseCard.userData.draw({ k: +smooth(ramp(t, 10.26, 10.8)).toFixed(2), lab: +smooth(ramp(t, 10.9, 11.2)).toFixed(2) }); billboard(nurseCard, cam, scr(cam, 0, 0.36, 3.2), 0.72 * pop(t, 9.75, 0.3) * (1 - smooth(ramp(t, 11.75, 12.0)))); }
      if (t > 12.0 && t < 14.3) {
        const left = t > 12.68, me = t > 13.0;
        chatCard.userData.draw({ title: 'FAMILY', heartT: true, status: t > 13.26 ? '0 online' : '4 online', bubbles: [
          { text: left ? 'Mum left' : 'dinner at 7?', who: 'Mum', a: 1, sys: left }, { text: left ? 'Sis left' : 'bring cake!!', who: 'Sis', a: 1, sys: left },
          { text: left ? 'Gran left' : 'love you all', who: 'Gran', a: 1, sys: left, heart: !left }, { text: 'hello??', me: true, a: me ? 1 : 0 }], typing: t > 13.26 ? '0 typing...' : undefined });
        billboard(chatCard, cam, scr(cam, 0, 0.42, 3.2), 0.45 * pop(t, 12.05, 0.3) * (1 - smooth(ramp(t, 14.05, 14.3))));
      }
      billboard(tagCrick, cam, scr(cam, 0.0, -0.05, 3.2), pop(t, 13.85, 0.25) * (1 - smooth(ramp(t, 14.1, 14.3))) * (t < 14.3 ? 1 : 0));
      billboard(tagPlanB, cam, scr(cam, 0, 0.36, 3.2), pop(t, 18.65, 0.25) * (1 - smooth(ramp(t, 19.5, 19.7))));
      billboard(tagReal, cam, scr(cam, 0, 0.36, 3.2), pop(t, 19.96, 0.25) * (1 - smooth(ramp(t, 21.6, 21.85))));
      billboard(tagWeeks, cam, scr(cam, 0, 0.36, 3.2), pop(t, 22.5, 0.25) * (1 - smooth(ramp(t, 23.3, 23.45))));
      billboard(tagImp, cam, scr(cam, 0, 0.36, 3.2), pop(t, 23.5, 0.25) * (t < J2 ? 1 : 0));
    }
    // focus
    fc('the empty station', h3(-3.4, 1.3, -2.0), null, 9.3, 9.9);
    fc('the lone nurse', H.nurse.head.getWorldPosition(v3()), H.nurse.root, 10.25, 11.0);
    fc('you + phone', headOf('you'), Hy.root, 12.1, 14.2);
    fc('the empty nursery', h3(3.4, 1.25, -4.1), null, 15.4, 16.25);
    fc('the birth counter', h3(2.15, 2.82, -3.0), null, 16.6, 17.75);
    fc('the lamb', BAG.clone().add(O.H), lamb, 19.8, 22.9);
    fc('you', headOf('you'), Hy.root, 23.5, 24.4);
    return { focus };
  }

  // ---------------------------------------------------------------- I: the island, 1975
  const YOU_I = v3(-18.15, 0, 5.45);
  function updI(t, cam) {
    const focus = [], fc = (name, p, root, a, b, need) => { if (t >= a && t < b) focus.push([name, p, root || null, need]); };
    placeYou('I');
    cloudsI.position.x = (t - 25) * 6;
    placeCrowd(t);
    const cheer = smooth(ramp(t, 42.85, 43.05));
    // the front row: placards up, cheering at the end
    FRONT.forEach(([k, x, z], i) => {
      const L = LOC(v3(x, 0, z), Math.PI, 'I'), up = cheer * Math.max(0, Math.sin(t * 9 + i)) * 0.15;
      const hand = L(0.2, 1.75 + 0.12 * Math.sin(t * 3 + i) + up, 0.25);
      const Hm = pose(k, t, { pos: v3(x, up, z), yaw: t < 34 ? Math.PI + (i - 2.5) * 0.06 : Math.PI, look: cam.position, expr: EX([[0, i % 2 ? 'smile' : 'proud'], [42.85, 'grin']], t), talk: t > 30 && t < 34 ? 0.5 * Math.max(0, Math.sin(t * 8 + i)) : 0,
        arms: { R: { target: hand, grip: 0.9 }, L: cheer > 0.1 ? { fk: [2.6, 0.4, 0.3], grip: 0.1, spread: 1 } : { fk: [0.15, 0.12, 0.35], grip: 0.3 } } });
      void Hm; const hp = handOf(k, 'R').sub(O.I); placards[i].position.copy(hp).add(v3(0, -0.45, 0)); placards[i].rotation.set(0, Math.PI, 0.1 * Math.sin(t * 3 + i));
    });
    // the office: you at the typewriter, kids everywhere
    const L = LOC(YOU_I, -Math.PI / 2 + Math.PI, 'I');   // you face +x (toward the square)
    const ty = (s) => L(s * 0.14, 0.86 + 0.02 * Math.max(0, Math.sin(t * 14 + s)), 0.42);
    const Hy = pose('you', t, { pos: YOU_I, yaw: Math.PI / 2, look: t > 35.6 && t < 36.4 ? headOf('kidA') : cam.position, lean: 0.1,
      expr: EX([[24, 'worried'], [34.5, 'grin'], [35.6, 'shock'], [36.4, 'worried']], t), arms: { L: { target: ty(-1), grip: 0.4 }, R: { target: ty(1), grip: 0.4 } } });
    // kid A draws on your papers; kid B stands on the cabinet with a lollipop; kid C draws on the wall; the other dad
    { const kp = v3(-18.55, 0, 4.8), Lk = LOC(kp, Math.PI / 2 + 0.6, 'I');
      pose('kidA', t, { pos: kp, yaw: Math.PI / 2 + 0.6, look: cam.position, expr: EX([[0, 'grin']], t), arms: { R: { target: i3(-18.85 + 0.06 * Math.sin(t * 11), 0.8, 4.95 + 0.05 * Math.cos(t * 9)), grip: 0.8 }, L: { fk: [0.3, 0.2, 0.6], grip: 0.3 } } }); void Lk;
      const cb = v3(-23.3, 1.2, 6.9);
      pose('kidB', t, { pos: cb, yaw: Math.PI / 2, look: cam.position, expr: EX([[0, 'grin']], t), arms: { R: { fk: [2.4 + 0.3 * Math.sin(t * 7), 0.3, 0.4], grip: 0.9 }, L: { fk: [0.6, 0.5, 0.5], grip: 0.2, spread: 1 } } });
      const kc = v3(-23.35, 0, 4.4);
      pose('kidC', t, { pos: kc, yaw: -Math.PI / 2, look: i3(-24, 1.2, 4.9), expr: EX([[0, 'smile']], t), arms: { L: { target: i3(-23.86, 0.95 + 0.25 * Math.sin(t * 5), 4.95 + 0.3 * Math.cos(t * 4)), grip: 0.8 }, R: { fk: [0.2, 0.15, 0.4], grip: 0.3 } } });
      crayT.userData.draw(ramp(t, 34.6, 37.2));
      pose('dad2', t, { pos: v3(-21.75, 0, 6.25), yaw: Math.PI / 2, look: cam.position, expr: EX([[0, 'annoyed'], [36.5, 'shock']], t), arms: { L: { fk: [0.9, 0.2, 1.4], grip: 0.6 }, R: { fk: [2.6, 0.2, 0.6], grip: 0.6 } } });
      pose('keeper', t, { pos: v3(-22.9, 0, -5.4), yaw: Math.PI / 2, look: cam.position, expr: EX([[0, 'worried'], [37.9, 'sad']], t),
        arms: t > 37.6 ? { L: { fk: [0.5, 0.9, 1.2], grip: 0.1, spread: 1 }, R: { fk: [0.5, 0.9, 1.2], grip: 0.1, spread: 1 } } : R_({}) });
      pose('shopper', t, { pos: v3(-18.4, 0, -7.45), yaw: -0.93, look: t < 37.8 ? i3(-19.6, 0.95, -6.4) : cam.position, expr: EX([[0, 'worried'], [37.95, 'shock']], t), arms: R_({ L: { fk: [0.2, 0.2, 1.4], grip: 0.9 } }) });
    }
    // the stamp (1976) and the ballots (1980)
    { const down = 40.68, u0 = ramp(t, down - 0.32, down), up = smooth(ramp(t, down + 0.18, down + 0.55));
      const yS = t < down ? lerp(0.95, 0.0, u0 * u0) : up * 0.95;
      stamp.position.set(0.1, 0.86 + yS, 0.05); stamp.rotation.set(0, -0.2, 0);
      lawT.userData.draw(t >= down ? 1 : 0);
      ballots.forEach((b, i) => { const t0 = 41.35 + i * 0.22, u = ramp(t, t0, t0 + 0.55); b.visible = t > t0 && u < 1; b.position.set(0.05 * Math.sin(i * 2), 0.66 + 1.4 * (1 - u * u) - 0.02, 0); b.rotation.set(0.2 * Math.sin(t * 5 + i), i, 0.1); });
      confetti.visible = t > 42.85;
      if (confetti.visible) { const a = t - 42.85; CF.forEach(([x, z, vy, ph, s], i) => { _M.compose(_P.set(x * (0.5 + a) * 0.6 + 0.4 * Math.sin(a * 3 + ph), 3.2 + vy * a - 2.2 * a * a + 0.1 * Math.sin(a * 9 + ph), -21.5 + z * (0.4 + a) * 0.5), _Q.setFromEuler(_E.set(a * 9 + ph, a * 7 + ph, a * 5)), _S.setScalar(s)); confetti.setMatrixAt(i, _M); }); confetti.instanceMatrix.needsUpdate = true; } }
    // tags
    if (!window.__noTags) {
      billboard(tagIce, cam, i3(0, 95, -40), pop(t, 25.87, 0.35) * (1 - smooth(ramp(t, 26.45, 26.68))));
      billboard(tagTrue, cam, scr(cam, 0, 0.36, 3.2), pop(t, 26.73, 0.25) * (1 - smooth(ramp(t, 27.35, 27.5))));
      billboard(tagOneDay, cam, scr(cam, 0, 0.36, 3.2), pop(t, 27.5, 0.25) * (1 - smooth(ramp(t, 28.0, 28.1))));
      billboard(tagOct, cam, scr(cam, 0, 0.36, 3.2), pop(t, 28.12, 0.25) * (1 - smooth(ramp(t, 29.6, 29.85))));
      billboard(tag90, cam, scr(cam, 0, 0.36, 3.2), pop(t, 29.85, 0.25) * (1 - smooth(ramp(t, 31.0, 31.15))));
      billboard(tag25, cam, scr(cam, 0, 0.36, 3.2), pop(t, 31.15, 0.25) * (1 - smooth(ramp(t, 32.0, 32.15))));
      if (t > 32.1 && t < 34.6) { listCard.userData.draw({ k: [32.19, 33.07, 33.81].map((a) => +smooth(ramp(t, a, a + 0.2)).toFixed(2)) }); billboard(listCard, cam, scr(cam, 0, 0.33, 3.2), 0.8 * pop(t, 32.15, 0.25) * (1 - smooth(ramp(t, 34.35, 34.55)))); }
      billboard(tagKids, cam, scr(cam, 0, 0.36, 3.2), pop(t, 36.11, 0.25) * (1 - smooth(ramp(t, 37.0, 37.2))));
      billboard(tagSold, cam, i3(-19.5, 1.75, -6.4), pop(t, 37.96, 0.25) * (t < 38.75 ? 1 : 1 - smooth(ramp(t, 38.75, 39.0))));
      billboard(tagLaw, cam, scr(cam, 0, 0.36, 3.2), pop(t, 40.7, 0.25) * (1 - smooth(ramp(t, 41.35, 41.5))));
      billboard(tag1980, cam, scr(cam, 0, 0.36, 3.2), pop(t, 42.9, 0.25));
    }
    // focus
    fc('the island', i3(0, 40, -20), null, 25.9, 27.4);
    fc('the town', i3(0, 1.5, -8), null, 28.4, 29.7);
    fc('the crowd', i3(0, 1.4, -5), null, 29.9, 30.25);
    fc('the front row', H.w75c.head.getWorldPosition(v3()), H.w75c.root, 31.45, 32.0);
    fc('you at work', headOf('you'), Hy.root, 34.9, 35.65);
    fc('the kids', headOf('kidB'), H.kidB.root, 35.9, 36.4);
    fc('the crayon wall', i3(-23.9, 1.0, 4.9), null, 36.6, 36.95);
    fc('the empty sausage tray', i3(-19.6, 0.95, -6.4), null, 37.6, 38.3);
    fc('the law', lawTable.localToWorld(v3(0, 0.86, 0)), lawTable, 40.2, 41.1);
    fc('the ballot box', ballotTable.localToWorld(v3(0, 1.2, 0)), ballotTable, 41.7, 43.4);
    I_sun.target.position.copy(cam.position).sub(O.I).setY(0).lerp(v3(0, 0, -6), 0.5); I_sun.position.copy(I_sun.target.position).addScaledVector(I_sunDir, 150);
    return { focus };
  }

  // ---------------------------------------------------------------- camera
  // keys [t, pos, look, fov, roll (deg)]
  const youHead = (set) => (t) => { const p = set === 'S' ? YOU_S : set === 'H' ? youH(t).p : YOU_I; return v3(p.x, 1.58, p.z).add(O[set]); };
  const KEYS = [
    // ---- S hook: you, your coffee, the neighbours; POOF; the empty street; one lifetime left; pizza; WRONG
    [0.0, s3(1.25, 1.55, 7.4), s3(0.0, 1.05, 0.0), 50, 0],
    [0.7, s3(1.05, 1.5, 6.8), s3(0.05, 1.08, 0.1), 49, -1],
    [1.32, s3(0.95, 1.5, 6.1), s3(0.15, 1.15, 0.2), 47, 0],
    [2.25, s3(-2.6, 2.4, 8.6), s3(0.0, 1.0, -0.8), 54, -3],
    [3.4, s3(-4.0, 2.7, 6.8), s3(0.6, 1.0, -1.2), 54, 2],
    [4.5, s3(2.4, 1.75, 4.1), s3(0.3, 1.45, 0.5), 44, 0],
    [5.9, s3(1.75, 1.7, 3.3), s3(0.35, 1.5, 0.55), 40, -1],
    [6.7, s3(1.5, 1.55, 3.5), s3(0.2, 1.3, 0.6), 44, 1],
    [7.4, s3(1.0, 1.55, 3.9), s3(0.1, 1.3, 0.6), 44, 0],
    [8.25, s3(0.6, 1.62, 2.6), s3(0.35, 1.68, 0.55), 40, 0],
    [J1 - 0.01, s3(0.55, 1.66, 2.05), s3(0.35, 1.72, 0.55), 36, -2],
    // ---- H: the empty station; the lone nurse; you and your phone
    [J1 + 0.01, h3(1.5, 1.75, 4.2), h3(-1.2, 1.2, -2.0), 54, 2],
    [9.8, h3(1.1, 1.6, 2.4), h3(-2.6, 1.25, -2.0), 52, 0],
    [10.6, h3(-0.2, 1.5, 2.4), h3(-1.0, 1.3, -4.5), 54, -2],
    [11.45, h3(1.4, 1.6, 0.9), h3(0.0, 1.7, -1.4), 50, 0],
    [12.2, h3(0.95, 1.6, 0.8), h3(0.12, 1.68, -1.4), 46, 1],
    [13.26, h3(0.7, 1.62, 0.25), h3(0.15, 1.66, -1.4), 42, 0],
    [14.25, h3(0.55, 1.62, -0.05), h3(0.15, 1.66, -1.4), 38, 0],
    // ---- no more babies: the nursery window, the counter
    [14.85, h3(-0.6, 1.75, 0.2), h3(1.7, 1.5, -2.9), 50, -2],
    [15.6, h3(-2.6, 1.8, -1.6), h3(2.2, 1.6, -3.0), 50, 0],
    [16.6, h3(-3.8, 2.05, -2.8), h3(2.2, 2.25, -3.0), 48, 0],
    [17.42, h3(-4.2, 2.2, -3.0), h3(2.2, 2.45, -3.0), 46, 0],
    [17.7, h3(-4.0, 2.15, -3.3), h3(2.2, 2.4, -3.1), 47, 0],
    [18.15, h3(-1.9, 2.0, -3.45), h3(-0.2, 1.7, -9), 50, 1],
    [18.45, h3(-0.9, 1.8, -5.0), h3(0.0, 1.6, -11), 52, 2],
    // ---- the lab: down the corridor, through the doors; the lamb in the bag
    [18.8, h3(0.1, 1.7, -9.4), h3(0.0, 1.35, -17), 52, 0],
    [19.7, h3(1.7, 1.6, -14.2), h3(0.1, 1.3, -17.3), 46, -2],
    [20.9, h3(-0.9, 1.45, -16.1), h3(0.0, 1.28, -17.4), 40, 0],
    [22.5, h3(-0.45, 1.75, -15.1), h3(0.2, 1.3, -17.2), 46, 2],
    [23.45, h3(0.15, 1.7, -13.9), h3(0.6, 1.45, -16.6), 46, 0],
    [24.25, h3(0.2, 2.2, -12.9), h3(0.6, 1.4, -16.6), 54, -2],
    [J2 - 0.01, h3(0.2, 2.75, -12.2), h3(0.6, 1.6, -16.6), 60, 0],
    // ---- I: down through the clouds; the island; dive into the town
    [J2 + 0.01, i3(-40, 430, 640), i3(0, 120, 0), 58, 4],
    [25.4, i3(-20, 300, 560), i3(0, 20, -30), 56, 2],
    [25.9, i3(10, 220, 520), i3(0, 0, -60), 54, 0],
    [26.8, i3(30, 170, 430), i3(0, 0, -40), 52, -2],
    [27.6, i3(30, 120, 300), i3(0, 0, -20), 52, 0],
    [28.4, i3(16, 60, 150), i3(0, 0, -10), 54, 2],
    [29.2, i3(6, 22, 52), i3(0, 0, -8), 56, 0],
    [29.85, i3(0, 12, 18), i3(0, 1.2, -6), 56, -2],
    [30.5, i3(9, 7, -6), i3(0, 1.2, -13), 54, 0],
    [31.15, i3(3.5, 5.6, -20.5), i3(-0.6, 1.0, -13.6), 50, 2],
    [32.2, i3(-1.5, 6.0, -19.8), i3(-2.0, 1.0, -13.8), 50, 0],
    [33.4, i3(-7.0, 6.5, -14.5), i3(-10, 1.2, -1), 52, -2],
    // ---- the office full of kids
    [34.55, i3(-12.6, 2.5, 6.4), i3(-19.5, 1.3, 5.8), 52, 0],
    [35.4, i3(-15.3, 1.75, 5.9), i3(-18.6, 1.3, 5.2), 46, 0],
    [36.1, i3(-15.9, 2.4, 6.8), i3(-22.6, 1.5, 6.6), 48, 2],
    [36.6, i3(-17.0, 1.9, 3.6), i3(-23.4, 1.2, 4.7), 48, 0],
    [36.95, i3(-17.3, 1.85, 3.4), i3(-23.4, 1.15, 4.75), 46, 0],
    // ---- the shop: sausages sold out
    [37.25, i3(-15.4, 1.95, 0.4), i3(-19.6, 1.0, -5.5), 50, -2],
    [37.7, i3(-16.0, 1.85, -3.8), i3(-19.6, 1.0, -6.2), 46, -1],
    [38.15, i3(-17.3, 1.75, -5.2), i3(-19.6, 1.0, -6.4), 42, 0],
    [38.7, i3(-15.8, 2.6, -5.6), i3(-17, 1.6, -9), 50, 2],
    // ---- the law, 1976; the ballot box, 1980
    [39.5, i3(-7.0, 4.5, -13.0), i3(-2.6, 2.3, -22.6), 52, 0],
    [40.3, i3(-3.6, 3.6, -18.4), i3(-2.6, 2.05, -22.6), 46, 0],
    [40.9, i3(-3.2, 3.4, -19.0), i3(-2.55, 2.05, -22.6), 44, 0],
    [41.6, i3(0.6, 3.5, -18.6), i3(1.6, 2.2, -22.6), 48, -2],
    [42.4, i3(2.0, 3.2, -18.9), i3(2.6, 2.35, -22.6), 44, 0],
    [42.95, i3(2.6, 3.8, -16.8), i3(2.2, 2.6, -22.6), 52, 2],
    [J3 - 0.01, i3(3.4, 5.0, -13.4), i3(1.6, 3.0, -22.6), 58, 0],
  ];
  const LK = [
    // ---- the end (S): you text "thank you"; the women come back; the camera settles into frame 1
    [J3 - DUR, s3(-1.0, 1.62, 3.4), s3(0.25, 1.86, 0.6), 46, 3],
    [-1.25, s3(0.1, 1.6, 4.9), s3(0.1, 1.5, 0.3), 48, 0],
    [-0.4, s3(1.0, 1.56, 6.7), s3(0.0, 1.07, 0.05), 50, 0],
    [0.0, s3(1.25, 1.55, 7.4), s3(0.0, 1.05, 0.0), 50, 0],
    [0.7, s3(1.05, 1.5, 6.8), s3(0.05, 1.08, 0.1), 49, -1],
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
  void youHead;
  // energy: a quick zoom punch on each hit, a shake on the impacts
  const HITS = [1.32, 2.24, 5.13, 7.32, 8.25, 9.26, 10.26, 12.68, 13.26, 13.76, 14.68, 15.4, 17.42, 18.65, 19.96, 21.15, 22.5, 23.5, 25.87, 26.73, 27.5, 28.12, 29.85, 31.15, 32.19, 33.07, 33.81, 34.57, 36.11, 36.55, 37.96, 40.68, 42.9];
  const LHITS = [44.7 - DUR, 45.12 - DUR];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const shake = (t) => { const k = Math.max(...[[1.32, 0.18], [40.68, 0.28], [42.9, 0.2], [8.25, 0.15]].map(([a, d]) => (t > a ? Math.exp(-(t - a) / d) : 0))); return v3(Math.sin(t * 91) * 0.05 * k, Math.sin(t * 77 + 1) * 0.04 * k, 0); };
  const setOf = (t) => (t < J1 ? 'S' : t < J2 ? 'H' : t < J3 ? 'I' : 'S');
  function camRaw(t) {
    if (t < J3) { const c = camKeys(segKeys(t), t); c.fov *= 1 - 0.08 * punch(t, HITS); c.pos.add(shake(t)); return c; }
    const lc = t - DUR; const c = camKeys(LK, lc); c.fov *= 1 - 0.08 * punch(lc, LHITS); return c;
  }

  function update(t, camera) {
    const S = setOf(t);
    for (const k in SETS) SETS[k].visible = k === S;
    scene.fog = FOG[S] || null;
    hideAll();
    camera.updateMatrixWorld(true);
    SKY[S].position.copy(camera.position).sub(O[S]);
    const r = S === 'H' ? updH(t, camera) : S === 'I' ? updI(t, camera) : updS(t, camera, t >= J3 ? t - DUR : undefined);
    return { subjects: [], focus: r.focus };
  }

  scene.updateMatrixWorld(true);
  return {
    scene, camRaw, update,
    exposure: (t) => (setOf(t) === 'H' ? 0.8 : 0.9),
    bloom: (t) => (setOf(t) === 'H' ? [0.97, 0.18, 0.4] : [0.88, 0.3, 0.5]), vignette: 0.24,
    title: { lines: ['WHAT IF EVERY', 'WOMAN DISAPPEARED?'], hi: ['WOMAN', 'DISAPPEARED?'], hold: 2.0, out: 0.4 },
    cta: { lines: ['WHAT SHOULD WE', 'TRY NEXT? 👇'], t0: 44.0, t1: DUR - 0.3 },
    hilite: new Set(['WOMAN', 'EARTH', 'VANISHED', 'FOUR', 'BILLION', 'GONE', 'ONE', 'LIFETIME', 'PIZZA', 'WRONG', 'HOSPITALS', 'NINE', 'TEN', 'NURSES', 'FAMILY', 'DEAD', 'SILENT', 'BABIES', '360000', 'ZERO', 'BACKUP', 'LAMB', 'PLASTIC', 'BAG', 'WEEKS', 'IMPOSSIBLE', 'TWIST', 'ICELAND', 'TRIED', 'DAY', '1975', '90', 'WOMEN', 'STOPPED', 'JOBS', 'COOKING', 'CHILDCARE', 'DADS', 'KIDS', 'SWEETS', 'CRAYONS', 'SAUSAGES', 'EQUAL', 'RIGHTS', 'LAW', 'FIRST', 'PRESIDENT', 'MUM', 'THANK', 'TOMORROW']),
    grade: (t) => (setOf(t) === 'H' ? { sat: 1.12, con: 1.05, gain: [0.99, 1.0, 1.02] } : setOf(t) === 'I' ? { sat: 1.15, con: 1.06, gain: [1.0, 1.0, 1.02] } : { sat: 1.2, con: 1.06, gain: [1.03, 1.0, 0.97] }),
  };
}
