// "What If Every Man Disappeared?": our own look. Stylised 3D people and animals in vibrant, high-detail 3D sets, one flowing camera.
// Episode 5 of the "What if?" series (the sequel to episode 4). The host (the creator's own 3D character) is "you".
// S. your street: every man vanishes in a puff of sparkles... including you (5.0)
// W. the waiting room: an endless white room, plastic chairs, a ticket machine, "NOW SERVING", rows of confused men
// E. "down there" (dusk): an airport with grounded planes, a prison block with every cell open, a city that goes dark
// A. an aquarium tunnel: a zebra shark and her three striped pups (Leonie, 2016, stylised)
// D. a New Mexico desert: a rock of identical striped whiptail lizards (an all-female species)
// L. a lab: a white mouse from a single egg (2022), then her pups
// K. a jungle island: a Komodo dragon's nest; every hatchling gets a "BOY" tag
// No logos, no flags, no real people's likenesses. Everything is a pure function of t.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, lerp, smooth, ramp, mulberry, std, mesh, noOcclude, clamp, lerpAngle } from './core.js';
import { makeHuman, exprAt, PRESETS } from './human.js';
import { makeMailbox, makeLeafyTree, shingleTex, makeCar, PASTELS, makeBungalow, roadTex, concreteTex, skyDome, picket, pole, wire } from './town.js';
import { makeBush, makeFlowers, makePalm } from './nature.js';
import * as P from './props.js';


// ---------------------------------------------------------------- timeline (from events.json: your approved voice)
const J1 = 5.40, J2 = 8.90, J3 = 20.85, J4 = 24.95, J5 = 29.55, J6 = 33.88, J7 = 40.17, J8 = 44.55, J9 = 46.45;
const SJ = [{ t: J1, kind: 'white' }, { t: J2, kind: 'dark' }, { t: J3, kind: 'white' }, { t: J4, kind: 'dark' }, { t: J5, kind: 'white' },
  { t: J6, kind: 'dark' }, { t: J7, kind: 'white' }, { t: J8, kind: 'white' }, { t: J9, kind: 'white' }];
export const JOINS = [];
const O = { S: v3(0, 0, 0), W: v3(3000, 0, 0), E: v3(6000, 0, 0), A: v3(9000, 0, 0), D: v3(12000, 0, 0), L: v3(15000, 0, 0), K: v3(18000, 0, 0) };
const s3 = (x, y, z) => v3(x, y, z);
const at = (k) => (x, y, z) => v3(O[k].x + x, y, O[k].z + z);
const w3 = at('W'), e3 = at('E'), a3 = at('A'), d3 = at('D'), l3 = at('L'), k3 = at('K');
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
function makeMug() {
  const g = new THREE.Group();
  mesh(g, new THREE.CylinderGeometry(0.045, 0.04, 0.1, 20), std('#ffffff', { roughness: 0.35 }), [0, 0.05, 0]);
  mesh(g, new THREE.CylinderGeometry(0.0455, 0.0455, 0.025, 20, 1, true), std(CORAL, { roughness: 0.4 }), [0, 0.06, 0]);
  mesh(g, new THREE.CircleGeometry(0.04, 20).rotateX(-Math.PI / 2), std('#5a341c', { roughness: 0.2 }), [0, 0.092, 0], { cast: false });
  mesh(g, new THREE.TorusGeometry(0.025, 0.007, 8, 16), std('#ffffff', { roughness: 0.35 }), [0.05, 0.05, 0]);
  return g;
}
function makePaper() {
  const t = P.texOf(256, 192, (g, w, h) => { g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2a2a'; g.fillRect(14, 12, w - 28, 20); g.fillStyle = '#8a8a8a'; for (let y = 44; y < h - 10; y += 10) { g.fillRect(14, y, w / 2 - 22, 4); g.fillRect(w / 2 + 8, y, w / 2 - 22, 4); } g.fillStyle = '#c8b090'; g.fillRect(w / 2 + 8, 44, w / 2 - 22, 50); });
  return new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.42), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.9 }));
}
// ---------------------------------------------------------------- hospital pieces
const tileTex = (a, b, n = 8) => P.texOf(512, 512, (g, w, h) => { const s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); } g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); } });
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

// ---------------------------------------------------------------- episode 5 pieces (all our own designs)
// a long body made of segments along +z (head first); wave(t) makes it swim / slither
function segBody(g, n, len, radius, matOf, { yS = 1, xS = 1 } = {}) {
  const segs = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), r = radius(u);
    const s = mesh(g, new THREE.SphereGeometry(1, 20, 14).rotateX(Math.PI / 2).scale(r * xS, r * yS, (len / n) * 0.95), matOf(i, u), [0, 0, len / 2 - u * len], { cast: true });
    segs.push({ m: s, z: len / 2 - u * len, u });
  }
  return segs;
}
function waveSegs(segs, t, { amp = 0.12, freq = 2.2, k = 5, pow = 1.6, axis = 'x' } = {}) {
  for (const s of segs) { const o = amp * Math.pow(s.u, pow) * Math.sin(t * freq * 2 * Math.PI - s.u * k); s.m.position[axis] = o; s.m.rotation.y = axis === 'x' ? -o * 1.2 : 0; }
}
const spotTex = (base, spot, seed, n = 70) => P.texOf(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); const r = mulberry(seed); for (let i = 0; i < n; i++) { g.fillStyle = spot; g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 7, 3 + r() * 6, r() * 3, 0, 7); g.fill(); } });
// the zebra shark (adult: tan with dark spots; pup: dark with pale stripes), our own stylised design
function makeShark(pup = false) {
  const g = new THREE.Group(), L = pup ? 0.62 : 2.4, R = pup ? 0.06 : 0.26;
  const skin = new THREE.MeshStandardMaterial({ color: 0xffffff, map: spotTex('#e8c98a', '#4a3524', pup ? 3 : 7, 90), roughness: 0.55 });
  const dark = std('#3a2c22', { roughness: 0.6 }), pale = std('#f2dc9a', { roughness: 0.6 });
  const matOf = pup ? (i) => (i % 2 ? pale : dark) : () => skin;
  const prof = (u) => R * (u < 0.15 ? 0.55 + 3 * u : u < 0.45 ? 1 : 1 - 0.85 * (u - 0.45) / 0.55);
  const segs = segBody(g, 12, L, prof, matOf, { yS: 0.78, xS: 1.0 });
  // the long tail fin (zebra sharks' is almost as long as the body)
  const tail = new THREE.Group(); tail.position.z = -L / 2; g.add(tail);
  mesh(tail, new THREE.SphereGeometry(1, 14, 10).scale(R * 0.16, R * 0.75, L * 0.42).translate(0, R * 0.1, -L * 0.38), pup ? dark : skin, [0, 0, 0]);
  segs.push({ m: tail, z: -L / 2, u: 1.25 });
  const r0 = prof(0);
  for (const s of [-1, 1]) { const f = mesh(segs[3].m, new THREE.SphereGeometry(1, 12, 8).scale(R * 1.1, R * 0.08, R * 0.6), pup ? dark : skin, [s * R * 1.25, -R * 0.4, 0]); f.rotation.z = s * -0.3; }
  for (const [i, h] of [[5, 0.9], [7, 0.55]]) mesh(segs[i].m, new THREE.SphereGeometry(1, 12, 8).scale(R * 0.07, R * h, R * 0.7).translate(0, R * 0.6 + R * h * 0.55, -R * 0.2), pup ? pale : skin, [0, 0, 0]);
  for (const s of [-1, 1]) mesh(segs[0].m, new THREE.SphereGeometry(R * 0.07, 10, 8), std('#101014', { roughness: 0.2 }), [s * r0 * 0.8, r0 * 0.35, L / 30], { cast: false });
  g.userData = { segs, swim: (t, sp = 1) => waveSegs(segs, t, { amp: pup ? 0.05 : 0.22, freq: pup ? 1.6 * sp : 0.75 * sp, k: 4.5, pow: 1.5 }) };
  return g;
}
// lizards: whiptail (striped, blue-green tail), Komodo (big, grey-brown, forked tongue), hatchlings (speckled)
const stripeTex = (base, stripe, n = 7) => P.texOf(256, 128, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.fillStyle = stripe; for (let i = 0; i < n; i++) g.fillRect((i / n) * w + w / n * 0.35, 0, w / n * 0.22, h); });
function makeLizard({ size = 0.28, body = '#4a3424', stripe = '#f2dc7a', tail = '#5aa8b8', belly = null, kind = 'whip', seed = 1, girth = 1 } = {}) {
  const g = new THREE.Group(), L = size, R = size * 0.09 * girth;
  const bm = kind === 'whip' ? new THREE.MeshStandardMaterial({ color: 0xffffff, map: stripeTex(body, stripe), roughness: 0.55 })
    : kind === 'komodo' ? new THREE.MeshStandardMaterial({ color: 0xffffff, map: spotTex(body, stripe, seed, 260), roughness: 0.85 })
    : new THREE.MeshStandardMaterial({ color: 0xffffff, map: spotTex(body, stripe, seed, 120), roughness: 0.6 });
  const tm = tail ? std(tail, { roughness: 0.5 }) : bm;
  const inner = new THREE.Group(); inner.position.y = R * 1.35; g.add(inner);
  const bodyG = new THREE.Group(); inner.add(bodyG);
  const prof = (u) => R * (u < 0.1 ? 0.7 + 3 * u : u < 0.38 ? 1 : Math.max(0.12, 1 - 1.2 * (u - 0.38)));
  const segs = segBody(bodyG, 16, L * 2.2, prof, (i, u) => (u > 0.45 ? tm : bm), { yS: kind === 'komodo' ? 0.75 : 0.6, xS: 1.0 });
  bodyG.position.z = -L * 0.4;
  const head = new THREE.Group(); head.position.set(0, R * 0.25, L * 1.1 - L * 0.4 + R * 1.2); inner.add(head);
  mesh(head, new THREE.SphereGeometry(1, 18, 12).scale(R * 0.95, R * 0.62, R * 1.8), bm, [0, 0, R * 0.6]);
  for (const s of [-1, 1]) { mesh(head, new THREE.SphereGeometry(R * 0.2, 10, 8), std('#ffd86a', { roughness: 0.2 }), [s * R * 0.62, R * 0.25, R * 0.9], { cast: false }); mesh(head, new THREE.SphereGeometry(R * 0.12, 8, 6), std('#0a0a0a'), [s * R * 0.72, R * 0.27, R * 0.95], { cast: false }); }
  let tongue = null;
  if (kind === 'komodo') { tongue = new THREE.Group(); tongue.position.set(0, -R * 0.15, R * 2.2); head.add(tongue); for (const s of [-1, 1]) { const tm2 = mesh(tongue, new THREE.CylinderGeometry(R * 0.04, R * 0.05, R * 0.9, 6).rotateX(Math.PI / 2), std('#f2c040', { roughness: 0.4 }), [s * R * 0.08, 0, R * 0.45], { cast: false }); tm2.rotation.y = s * 0.25; } }
  const legs = [];
  for (const [zf, s] of [[0.62, -1], [0.62, 1], [0.0, -1], [0.0, 1]]) {
    const hip = new THREE.Group(); hip.position.set(s * R * 0.8, -R * 0.1, L * zf - L * 0.4 + L * 0.1); inner.add(hip);
    mesh(hip, new THREE.CapsuleGeometry(R * 0.36, R * 1.2, 4, 8).rotateZ(Math.PI / 2), bm, [s * R * 0.8, 0, 0]);
    const knee = new THREE.Group(); knee.position.set(s * R * 1.55, 0, 0); hip.add(knee);
    mesh(knee, new THREE.CapsuleGeometry(R * 0.3, R * 0.8, 4, 8), bm, [0, -R * 0.6, R * 0.1]);
    mesh(knee, new THREE.SphereGeometry(1, 10, 6).scale(R * 0.6, R * 0.16, R * 0.75), bm, [s * R * 0.2, -R * 1.15, R * 0.4]);
    legs.push({ hip, s, front: zf > 0.3 });
  }
  if (belly) g.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
  g.userData = { segs, head, tongue, legs, R,
    pose: (t, { walk = 0, phase = 0, flick = 0, lift = 0 } = {}) => {
      waveSegs(segs, t, { amp: R * (walk ? 1.4 : 0.6), freq: walk ? 1.4 : 0.35, k: 4, pow: 1.2 });
      for (const l of legs) { const ph = phase * 2 * Math.PI + (l.front === (l.s > 0) ? 0 : Math.PI); l.hip.rotation.y = walk * 0.5 * Math.sin(ph) * l.s; l.hip.rotation.z = -l.s * (0.15 + lift * 0.45); }
      head.rotation.x = -lift * 0.35; head.rotation.y = 0.15 * Math.sin(t * 0.9 + phase);
      if (tongue) { tongue.scale.z = Math.max(0.001, flick); tongue.visible = flick > 0.02; }
    } };
  return g;
}
// a white mouse (adult) and a pink pup
function makeMouse(pup = false) {
  const g = new THREE.Group(), fur = std(pup ? '#ffb8c4' : '#fbfbf6', { roughness: 0.95 }), pink = std('#ff9fb4', { roughness: 0.6 });
  const s = pup ? 0.45 : 1;
  mesh(g, new THREE.SphereGeometry(1, 20, 14).scale(0.05 * s, 0.045 * s, 0.08 * s), fur, [0, 0.045 * s, 0]);
  const head = new THREE.Group(); head.position.set(0, 0.06 * s, 0.075 * s); g.add(head);
  mesh(head, new THREE.SphereGeometry(1, 16, 12).scale(0.035 * s, 0.032 * s, 0.045 * s), fur, [0, 0, 0.01 * s]);
  mesh(head, new THREE.SphereGeometry(0.008 * s, 8, 6), pink, [0, 0, 0.055 * s], { cast: false });
  if (!pup) for (const k of [-1, 1]) { mesh(head, new THREE.CircleGeometry(0.022, 16), pink, [k * 0.024, 0.03, -0.005], { cast: false }).rotation.y = k * 0.4; mesh(head, new THREE.SphereGeometry(0.006, 8, 6), std('#c0203a', { roughness: 0.1 }), [k * 0.022, 0.012, 0.03], { cast: false }); }
  if (!pup) mesh(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0, 0.03, -0.075), v3(0.03, 0.015, -0.13), v3(-0.02, 0.008, -0.19), v3(0.04, 0.006, -0.24)]), 16, 0.004, 6), pink, [0, 0, 0], { cast: false });
  g.userData = { head };
  return g;
}
// a leathery egg that cracks open (k 0..1); the cap flips off
function makeEgg(r = 0.1) {
  const g = new THREE.Group(), m = std('#f4efe2', { roughness: 0.9 });
  mesh(g, new THREE.SphereGeometry(r, 18, 12, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58).scale(0.8, 1.15, 0.8), m, [0, r * 1.1, 0]);
  const cap = new THREE.Group(); cap.position.set(r * 0.5, r * 1.35, 0); g.add(cap);
  mesh(cap, new THREE.SphereGeometry(r, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.42).scale(0.8, 1.15, 0.8), m, [-r * 0.5, -r * 0.25, 0]);
  g.userData = { crack: (k) => { cap.rotation.z = -1.9 * smooth(k); cap.position.y = r * 1.35 + 0.06 * Math.sin(Math.PI * k); } };
  return g;
}
// a plane: white with a made-up teal stripe; no airline, no logo
function makePlane(seed = 1) {
  const g = new THREE.Group(), white = std('#f6f8fb', { roughness: 0.35, metalness: 0.15 }), stripe = std(['#2ec4b6', '#ff8a2a', '#8338ec'][seed % 3], { roughness: 0.4 }), grey = std('#9aa4b2', { roughness: 0.4, metalness: 0.5 });
  const win = P.texOf(1024, 64, (c, w, h) => { c.fillStyle = '#f6f8fb'; c.fillRect(0, 0, w, h); c.fillStyle = '#1e2a3c'; for (let x = 40; x < w - 40; x += 22) { c.beginPath(); c.roundRect ? c.roundRect(x, 18, 11, 24, 5) : c.rect(x, 18, 11, 24); c.fill(); } });
  const L = 30, R = 2.0;
  mesh(g, new THREE.CylinderGeometry(R, R, L * 0.7, 28, 1, true).rotateX(Math.PI / 2), white, [0, 3.4, 0]);
  for (const s of [-1, 1]) { const ws = mesh(g, new THREE.PlaneGeometry(L * 0.66, 0.5), std(0xffffff, { map: win, roughness: 0.35 }), [s * (R + 0.012), 3.75, 0], { cast: false }); ws.rotation.y = s * Math.PI / 2; }
  mesh(g, new THREE.SphereGeometry(R, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 1.9), white, [0, 3.4, L * 0.35]);
  mesh(g, new THREE.CylinderGeometry(R, R * 0.25, L * 0.3, 28, 1, true).rotateX(-Math.PI / 2), white, [0, 3.4 + R * 0.35, -L * 0.5]).position.y = 3.4 + 0.5;
  mesh(g, new THREE.BoxGeometry(R * 2.02, 0.5, L * 0.7), stripe, [0, 3.4 - R * 0.55, 0], { cast: false }).scale.set(1, 1, 1);
  // cockpit windows (empty)
  for (const s of [-1, 1]) { const cw = mesh(g, new THREE.BoxGeometry(0.85, 0.4, 0.1), std('#142030', { roughness: 0.1, metalness: 0.4 }), [s * 0.6, 4.8, L * 0.35 + 2.3], { cast: false }); cw.rotation.set(-0.75, s * 0.4, 0); }
  for (const s of [-1, 1]) {
    const wg = new THREE.Group(); wg.position.set(s * R, 2.8, 1.0); wg.rotation.y = s * 0.45; g.add(wg);
    mesh(wg, new THREE.BoxGeometry(14, 0.35, 3.6).translate(s * 7, 0, 0), white, [0, 0, 0]);
    const en = mesh(g, new THREE.CylinderGeometry(0.85, 0.75, 3.2, 20).rotateX(Math.PI / 2), grey, [s * 5.2, 1.8, 3.2]);
    mesh(g, new THREE.CircleGeometry(0.72, 20), std('#2a2e36'), [s * 5.2, 1.8, 4.82], { cast: false }); void en;
    const hs = mesh(g, new THREE.BoxGeometry(5, 0.25, 1.8).translate(s * 2.5, 0, 0), white, [s * 0.8, 4.0, -L * 0.55]); hs.rotation.y = s * 0.4;
  }
  const fin = mesh(g, new THREE.BoxGeometry(0.3, 5.5, 3.6), stripe, [0, 6.6, -L * 0.56]); fin.rotation.x = -0.45;
  for (const [x, z] of [[0, L * 0.3], [-2.2, 0.5], [2.2, 0.5]]) { mesh(g, new THREE.CylinderGeometry(0.08, 0.08, 1.6, 8), grey, [x, 0.9, z]); mesh(g, new THREE.CylinderGeometry(0.38, 0.38, 0.32, 16).rotateZ(Math.PI / 2), std('#1a1a1e'), [x, 0.38, z]); }
  return g;
}
// the departures board: every row flips to CANCELLED (k 0..1)
function boardTex() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 640;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const rows = [['18:05', 'LONDON', 3], ['18:20', 'TOKYO', 7], ['18:35', 'PARIS', 2], ['18:50', 'DUBAI', 9], ['19:05', 'NEW YORK', 5], ['19:20', 'SYDNEY', 11], ['19:35', 'MUMBAI', 4]];
  let key = '';
  tex.userData = { draw: (k) => { const n = Math.round(clamp(k, 0, 1) * rows.length * 2); if (n === key) return; key = n; const g = c.getContext('2d');
    g.fillStyle = '#0c1020'; g.fillRect(0, 0, 1024, 640); g.fillStyle = '#ffd23f'; g.font = P.FONT(64); g.textAlign = 'left'; g.fillText('DEPARTURES', 40, 78);
    g.font = P.FONT(30, 800); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillText('TIME', 40, 128); g.fillText('TO', 210, 128); g.fillText('STATUS', 680, 128);
    rows.forEach(([tm, to, code], i) => { const y = 182 + i * 66; g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(30, y - 44, 964, 58); g.font = P.FONT(42, 900); g.fillStyle = '#ffffff'; g.fillText(tm, 40, y); g.fillText(to, 210, y);
      g.font = P.FONT(28, 800); g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillText('GATE ' + code, 520, y); const st = n > i * 2 + 1 ? 2 : n > i * 2 ? 1 : 0;
      g.font = P.FONT(40, 900); g.fillStyle = st === 2 ? '#ff3b4e' : st ? '#ffb020' : '#6effb0'; g.fillText(st === 2 ? 'CANCELLED' : st ? '- - - - -' : 'ON TIME', 680, y); });
    tex.needsUpdate = true; } };
  return tex;
}
// a row of linked plastic bucket seats on a beam (seat top at 0.40 m)
const SEAT_Y = 0.40;
function makeSeatRow(n, colors, seed = 1) {
  const g = new THREE.Group(), steel = std('#c8ccd4', { metalness: 0.7, roughness: 0.3 }), q = mulberry(seed);
  mesh(g, new THREE.BoxGeometry(n * 0.62 + 0.2, 0.06, 0.08), steel, [0, 0.3, -0.05]);
  for (const x of [-(n * 0.62) / 2 + 0.1, (n * 0.62) / 2 - 0.1]) { mesh(g, new THREE.BoxGeometry(0.06, 0.3, 0.06), steel, [x, 0.15, -0.05]); mesh(g, new THREE.BoxGeometry(0.06, 0.03, 0.5), steel, [x, 0.015, -0.05]); }
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.62, m = std(colors[(i + Math.floor(q() * 3)) % colors.length], { roughness: 0.35 });
    mesh(g, new RoundedBoxGeometry(0.52, 0.06, 0.46, 2, 0.025), m, [x, SEAT_Y - 0.03, 0.02]);
    const b = mesh(g, new RoundedBoxGeometry(0.52, 0.5, 0.05, 2, 0.025), m, [x, SEAT_Y + 0.24, -0.22]); b.rotation.x = -0.12; }
  return g;
}
function makeTicketMachine() {
  const g = new THREE.Group(), red = std('#ff3b4e', { roughness: 0.4 });
  mesh(g, new RoundedBoxGeometry(0.5, 1.25, 0.4, 3, 0.06), red, [0, 0.625, 0]);
  mesh(g, new THREE.BoxGeometry(0.36, 0.22, 0.02), P.basic({ map: P.signTex('TAKE A', { w: 512, h: 256, bg: '#ffffff', fg: '#ff3b4e', px: 120 }) }), [0, 1.0, 0.205], { cast: false });
  mesh(g, new THREE.BoxGeometry(0.2, 0.04, 0.06), std('#1a1a1e'), [0, 0.72, 0.21]);
  const tk = mesh(g, new THREE.PlaneGeometry(0.09, 0.14), std('#ffffff', { roughness: 0.9, side: THREE.DoubleSide }), [0, 0.66, 0.235], { cast: false }); tk.rotation.x = 0.4;
  return g;
}
function makeLadder(h = 4.2) {
  const g = new THREE.Group(), m = std('#c8ccd4', { metalness: 0.6, roughness: 0.35 });
  for (const x of [-0.22, 0.22]) mesh(g, new THREE.BoxGeometry(0.05, h, 0.08), m, [x, h / 2, 0]);
  for (let y = 0.3; y < h; y += 0.3) mesh(g, new THREE.CylinderGeometry(0.018, 0.018, 0.44, 8).rotateZ(Math.PI / 2), m, [0, y, 0]);
  return g;
}
function makeToolbelt() {
  const g = new THREE.Group(), lea = std('#8a5a2a', { roughness: 0.8 });
  mesh(g, new THREE.TorusGeometry(0.17, 0.025, 6, 24).scale(1, 1, 0.75).rotateX(Math.PI / 2), lea, [0, 0, 0]);
  for (const [a, c] of [[0.4, '#ff3b4e'], [-0.4, '#ffd23f'], [Math.PI, '#3a86ff']]) { const p = mesh(g, new THREE.BoxGeometry(0.1, 0.14, 0.05), lea, [Math.sin(a) * 0.17, -0.07, Math.cos(a) * 0.13]); p.rotation.y = a; mesh(g, new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6), std(c, { roughness: 0.4 }), [Math.sin(a) * 0.17, 0.02, Math.cos(a) * 0.13]); }
  return g;
}
function makeHardHat() {
  const g = new THREE.Group(), m = std('#ffc21a', { roughness: 0.35 });
  mesh(g, new THREE.SphereGeometry(0.15, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.85, 1.12), m, [0, 0, 0]);
  mesh(g, new THREE.CylinderGeometry(0.2, 0.2, 0.015, 24).scale(1, 1, 1.15), m, [0, 0.004, 0.02]);
  return g;
}
function makeMopBucket() {
  const g = new THREE.Group(), y = std('#ffd23f', { roughness: 0.45 });
  mesh(g, new RoundedBoxGeometry(0.5, 0.36, 0.38, 2, 0.04), y, [0, 0.28, 0]);
  mesh(g, new THREE.BoxGeometry(0.46, 0.02, 0.34), std('#6aa8c8', { roughness: 0.1 }), [0, 0.44, 0], { cast: false });
  for (const [x, z] of [[-0.2, -0.15], [0.2, -0.15], [-0.2, 0.15], [0.2, 0.15]]) mesh(g, new THREE.SphereGeometry(0.045, 10, 8), std('#2a2a2e'), [x, 0.05, z]);
  const mop = mesh(g, new THREE.CylinderGeometry(0.015, 0.015, 1.3, 8), std('#c89a62'), [0.08, 0.95, 0.05]); mop.rotation.z = -0.25;
  return g;
}
// "NOW SERVING" screen (number drawn as text, with a red "ding" flash)
function servingTex() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; let key = '';
  tex.userData = { draw: (num, flash = 0, sub = '') => { const k = num + '|' + flash.toFixed(2) + sub; if (k === key) return; key = k; const g = c.getContext('2d');
    g.fillStyle = '#10142a'; g.fillRect(0, 0, 1024, 512); g.fillStyle = 'rgba(255,255,255,0.8)'; g.font = P.FONT(76, 900); g.textAlign = 'center'; g.fillText('NOW SERVING', 512, 120);
    g.fillStyle = flash > 0 ? `rgb(255,${Math.round(210 - 150 * flash)},${Math.round(70 - 30 * flash)})` : '#ff4a5a'; let px = 230; g.font = P.FONT(px, 900); while (g.measureText(num).width > 940) { px -= 10; g.font = P.FONT(px, 900); } g.fillText(num, 512, 380);
    if (sub) { g.fillStyle = '#6effb0'; g.font = P.FONT(54, 900); g.fillText(sub, 512, 470); }
    tex.needsUpdate = true; } };
  return tex;
}
// a pilot icon for the "19 IN 20" card: cap + jacket
function pilotIcon(g, x, y, s, col, k) {
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = 1 - k;
  g.fillStyle = col; g.beginPath(); g.arc(0, -46, 20, 0, 7); g.fill();
  g.beginPath(); g.moveTo(-30, 40); g.quadraticCurveTo(-32, -14, 0, -18); g.quadraticCurveTo(32, -14, 30, 40); g.closePath(); g.fill();
  g.fillStyle = '#1a2a4a'; g.beginPath(); g.ellipse(0, -66, 26, 9, 0, 0, 7); g.fill(); g.fillRect(-19, -78, 38, 12); g.fillStyle = '#ffd23f'; g.fillRect(-5, -76, 10, 7);
  g.globalAlpha = 1;
  if (k > 0 && k < 1) { for (let i = 0; i < 9; i++) { const a = i * 0.7, d = 20 + 60 * k; g.fillStyle = ['#ffd23f', '#ff8fb1', '#9fe8ff'][i % 3]; g.globalAlpha = 1 - k; g.beginPath(); g.arc(Math.cos(a) * d, -10 + Math.sin(a) * d, 7 * (1 - k) + 2, 0, 7); g.fill(); } g.globalAlpha = 1; }
  g.restore();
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
    mJog: W('mB', { outfit: { kind: 'tee', top: '#ff8a2a', pants: '#2a2e44', shoes: '#ffffff' } }),
    wGran: W('wA', { skin: '#e8c2a4', age: 0.6, hair: { style: 'bob', color: '#dcd8d2', grey: 0.9, vol: 1.1, tail: 'bun' }, outfit: { kind: 'sweater', top: '#8a6ad8', shirt: '#fff4e8', pants: '#e8d0c0', shoes: '#5a3a2a', skirt: '#5a4a8a' } }),
    wMail: W('wB', { hair: { tail: 'long' }, outfit: { kind: 'tee', top: '#ffd23f', pants: '#3a3a5a', shoes: '#f0f0f0', skirt: '#3a86ff' } }),
    pilot: W('mA', { skin: '#c98e6a', hair: { color: '#2a1e16' }, outfit: { kind: 'suit', top: '#1e2a4a', shirt: '#ffffff', pattern: '#ffd23f', pants: '#1e2a4a', shoes: '#141414' } }),
    sparky: W('mC', { skin: '#f0c8a8', beard: { style: 'full', color: '#8a4a22' }, hair: { color: '#8a4a22' }, outfit: { kind: 'tee', top: '#ffd21a', pants: '#3a4a6a', shoes: '#5a3a1a' } }),
    inmate: W('mB', { skin: '#a8714e', outfit: { kind: 'tee', top: '#ff7a1a', pants: '#ff7a1a', shoes: '#ffffff' } }),
    gramps: W('mA', { age: 0.7, skin: '#f0d0b8', hair: { color: '#e8e4de', grey: 1, vol: 0.5 }, outfit: { kind: 'sweater', top: '#3a8a6a', shirt: '#fff', pants: '#8a7a6a', shoes: '#3a2a1a' } }),
    boy: W('kid', { skin: '#a8714e', eye: '#2a1a10', hair: { color: '#1e1410' }, outfit: { kind: 'tee', top: '#3a86ff', pants: '#2a2e44', shoes: '#ff3b4e' } }),
    suit2: W('mC', { skin: '#7a4e34', beard: null, hair: { color: '#120c08', vol: 0.4 }, outfit: { kind: 'blazer', top: '#8a3a5a', shirt: '#f4f4f8', stripe: '#f4f4f8', pants: '#2a2a3a', shoes: '#141414' } }),
    chef: W('mA', { skin: '#e8b898', hair: { color: '#6a3a1a' }, outfit: { kind: 'tee', top: '#ffffff', pants: '#2a2a2e', shoes: '#141414' } }),
    sci: W('wC', { skin: '#c98e6a', hair: { color: '#2a1a12', tail: 'bun' }, outfit: { kind: 'blazer', top: '#f6f8fb', shirt: '#8ad0ff', stripe: '#8ad0ff', pants: '#3a3e5a', shoes: '#ffffff' } }),
    wVis: W('wB', { hair: { tail: 'pony' }, outfit: { kind: 'sweater', top: '#ff5fa2', shirt: '#fff', pants: '#2a3450', shoes: '#ffffff' } }),
    girl: W('kid', { skin: '#f6d6c0', hair: { style: 'bob', color: '#e8c27a', tail: 'pony' }, outfit: { kind: 'tee', top: '#2ec4b6', pants: '#8338ec', shoes: '#ffd23f', skirt: '#ffd23f' } }),
  });
  const H = {
    you: makeHuman('host', 1),
    mJog: makeHuman('mJog', 11), mNews: makeHuman('mA', 15), mNext: makeHuman('mC', 16), wGran: makeHuman('wGran', 14), wMail: makeHuman('wMail', 12),
    pilot: makeHuman('pilot', 31), sparky: makeHuman('sparky', 32), inmate: makeHuman('inmate', 33), gramps: makeHuman('gramps', 34), boy: makeHuman('boy', 35), suit2: makeHuman('suit2', 36), chef: makeHuman('chef', 37),
    sci: makeHuman('sci', 41), wVis: makeHuman('wVis', 42), girl: makeHuman('girl', 43),
  };
  const HOME = { wGran: 'S', wMail: 'S', pilot: 'W', sparky: 'W', inmate: 'W', gramps: 'W', boy: 'W', suit2: 'W', chef: 'W', sci: 'L', wVis: 'A', girl: 'A' };
  const pose = (k, t, o) => { const Hm = H[k]; Hm.update(t, o); Hm.root.visible = true; Hm.root.updateMatrixWorld(true); return Hm; };
  const headOf = (k) => H[k].head.getWorldPosition(v3());
  const handOf = (k, s) => H[k].arms[s].hand.root.localToWorld(v3(0, -0.07, 0));
  const EX = (list, t) => exprAt(list, t);
  const LOC = (base, yaw, set) => (x, y, z) => v3(x, y, z).applyAxisAngle(UP, yaw).add(base).add(O[set]);

  // ---------------------------------------------------------------- sparkles: the "poof"
  function makeSparkles(parent, n) {
    const im = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.035, 0), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.95, depthWrite: false }), n);
    const q = mulberry(n * 7 + 3), c = new THREE.Color(), D = [];
    for (let i = 0; i < n; i++) { const d = v3(q() * 2 - 1, q() * 1.6 - 0.4, q() * 2 - 1).normalize(); D.push([d, 0.9 + q() * 1.8, q() * 6, 0.6 + q() * 0.8]); im.setColorAt(i, c.set(['#ffe27a', '#9fd8ff', '#a8ffcf', '#ffffff', '#c9b0ff'][i % 5]).multiplyScalar(0.92)); }
    noOcclude(im); im.frustumCulled = false; parent.add(im);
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
  const vanishK = (t, tv) => { const u = (t - tv) / 0.16; if (u <= 0) return [1, 1]; if (u >= 1) return [0, 0]; return u < 0.35 ? [1 - 0.15 * (u / 0.35), 1 + 0.18 * (u / 0.35)] : [(1 - (u - 0.35) / 0.65) * 0.85, (1 - (u - 0.35) / 0.65) * 1.18]; };
  const appearK = (c, tb) => { const u = (c - tb) / 0.3; if (u <= 0) return [0, 0]; if (u >= 1) return [1, 1]; const k = pop(c, tb, 0.3); return [k, k * (1 + 0.1 * Math.sin(u * Math.PI))]; };
  const setScale = (Hm, k) => { Hm.root.scale.set(Math.max(0.0001, k[0]), Math.max(0.0001, k[1]), Math.max(0.0001, k[0])); Hm.root.visible = k[1] > 0.001; };

  // ---------------------------------------------------------------- screen tags and cards
  const scr = (cam, nx, ny, d) => cam.position.clone().add(v3(nx, ny, 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(d));
  const billboard = (m, cam, p, s = 1) => { m.visible = s > 0.002; m.position.copy(p).sub(m.parent.getWorldPosition(v3())); m.scale.setScalar(Math.max(0.0001, s)); m.quaternion.copy(cam.quaternion); };
  const TAGS = [];
  const T = (set, ...a) => { const m = makeTag(...a); SETS[set].add(m); TAGS.push(m); return m; };
  const C = (set, ...a) => { const m = makeCard(...a); SETS[set].add(m); TAGS.push(m); return m; };
  // a tag that pops in at t0 and out at t1, pinned to a screen spot (ny) or to a world point (wp)
  const showTag = (tag, cam, t, t0, t1, ny = 0.36, s = 1, nx = 0) => { if (t < t0 - 0.01 || t > t1 + 0.25) return; billboard(tag, cam, scr(cam, nx, ny, 3.2), s * pop(t, t0, 0.25) * (1 - smooth(ramp(t, t1, t1 + 0.2)))); };
  const pinTag = (tag, cam, wp, t, t0, t1, s = 1) => { if (t < t0 - 0.01 || t > t1 + 0.25) return; const d = cam.position.distanceTo(wp); billboard(tag, cam, wp, s * (d / 3.2) * pop(t, t0, 0.25) * (1 - smooth(ramp(t, t1, t1 + 0.2)))); };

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
  const mug = makeMug(); SS.add(mug);
  const paper = makePaper(); SS.add(paper);
  const sparkS = makeSparkles(SS, 4 * 46);
  // where everyone stands (set-local); the men vanish on "vanished!" (forward) and come back at the end (loop time)
  const YOU_S = v3(0.35, 0.14, 0.55), YAW_S = 0.12;
  const T_VAN = 1.46, T_ME = 5.0;
  const MEN = { mJog: { tv: 1.46, tb: -0.62 }, mNext: { p: v3(-0.95, 0.14, 0.75), yaw: 1.25, tv: 1.56, tb: -0.56 }, mNews: { p: v3(1.75, 0.14, 0.05), yaw: -1.2, tv: 1.66, tb: -0.5 } };
  const jogAt = (x) => v3(x, 0.14, -0.62), jogX = (t) => -2.0 + 2.4 * t;
  const tagBillion = T('S', '≈4 BILLION', 1.15, { bg: '#3a86ff', px: 150, sub: 'MEN + BOYS' });
  const tagGone = T('S', 'GONE. POOF.', 1.05, { bg: '#ff3b4e', px: 140 });
  const tagMe = T('S', 'INCLUDING ME?!', 1.1, { bg: '#8338ec', px: 120 });

  function updS(t, cam, c) {
    const loop = c !== undefined, x = loop ? c : t;
    const focus = [], fc = (name, p, root, a, b, need) => { if (x >= a && x < b) focus.push([name, p, root || null, need]); };
    if (H.you.root.parent !== SS) SS.add(H.you.root);
    for (const k of ['mJog', 'mNext', 'mNews']) if (H[k].root.parent !== SS) SS.add(H[k].root);
    const L = LOC(YOU_S, YAW_S, 'S');
    if (paper.parent !== SS) SS.add(paper);
    paper.visible = false;
    // the men: vanish forward, come back at the end
    let si = 0;
    for (const k of ['mJog', 'mNext', 'mNews']) {
      const m = MEN[k], kk = loop ? appearK(c, m.tb) : vanishK(t, m.tv);
      let p = m.p, yaw = m.yaw, o = {};
      if (k === 'mJog') { p = jogAt(jogX(x)); yaw = Math.PI / 2; const ph = jogX(x) / 1.7; o = { walk: 1.25, phase: ph, arms: { L: { fk: [0.6 * Math.sin(ph * Math.PI * 2), 0.15, 1.5], grip: 0.6 }, R: { fk: [-0.6 * Math.sin(ph * Math.PI * 2), 0.15, 1.5], grip: 0.6 } }, lean: 0.12, expr: EX([[0, 'smile']], x) }; }
      else if (k === 'mNext') o = { arms: { L: { fk: [0.5, 0.2, 1.2], grip: 0.2 }, R: { fk: [0.12, 0.12, 0.3], grip: 0.3 } }, expr: EX([[0, 'grin']], x), talk: 0.4 * Math.max(0, Math.sin(x * 7)), look: L(0, 1.6, 0) };
      else { const Lm = LOC(p, yaw, 'S'), hold = Lm(0, 1.2, 0.42); o = { arms: { L: { target: hold.clone().add(Lm(-0.22, 0, 0).sub(Lm(0, 0, 0))), grip: 0.8 }, R: { target: hold.clone().add(Lm(0.22, 0, 0).sub(Lm(0, 0, 0))), grip: 0.8 } }, look: hold, expr: EX([[0, 'neutral']], x) };
        if (kk[1] > 0.01) { paper.visible = true; paper.position.copy(hold).sub(O.S); paper.rotation.set(-0.25, yaw + Math.PI, 0); } }
      const Hm = pose(k, x, { pos: p, yaw, look: o.look || cam.position, ...o });
      setScale(Hm, kk);
      const age = loop ? (m.tb + 0.3) - c : t - m.tv;
      sparkS.userData.place(si, 46, p.clone().add(v3(0, 1.0, 0)).add(O.S).sub(O.S), loop ? (age > 0 && age < 0.75 ? 0.75 - age + 0.02 : 0) : age); si += 46;
    }
    // the newspaper flies up when its reader vanishes
    if (!loop && t > MEN.mNews.tv + 0.08) { const u = t - MEN.mNews.tv - 0.08, p0 = LOC(MEN.mNews.p, MEN.mNews.yaw, 'S')(0, 1.2, 0.42).sub(O.S); paper.visible = true; paper.position.set(p0.x + 0.5 * u, p0.y + 1.6 * u - 0.6 * u * u, p0.z + 0.3 * u); paper.rotation.set(-0.25 + u * 3, MEN.mNews.yaw + Math.PI + u * 2, u * 1.5); }
    // the women stay: shocked
    { const shk = loop ? 0 : smooth(ramp(t, 1.6, 2.0));
      pose('wGran', x, { pos: v3(-2.0, 0, -1.9), yaw: 0.9 - 0.4 * shk, look: cam.position, expr: EX([[0, 'smile'], [1.6, 'shock']], loop ? 0 : t), arms: shk > 0.05 ? { L: { fk: [0.9 * shk, 0.9 * shk, 0.6], spread: 1 }, R: { fk: [0.9 * shk, 0.9 * shk, 0.6], spread: 1 } } : { L: { fk: [0.12, 0.12, 0.3], grip: 0.3 }, R: { fk: [0.7, 0.25, 0.4], grip: 0.9 } } });
      pose('wMail', x, { pos: v3(3.6, 0, -2.4), yaw: -0.5 + 0.3 * shk, look: cam.position, expr: EX([[0, 'smile'], [1.75, 'shock']], loop ? 0 : t), arms: { L: { fk: [0.3 + 1.0 * shk, 0.3, 1.4 * shk + 0.3], grip: 0.3 }, R: { fk: [0.3 + 1.0 * shk, 0.3, 1.4 * shk + 0.3], grip: 0.3 } } }); }
    // you
    let arms, expr, yaw = YAW_S, look = cam.position, lean = 0;
    const chest = L(0.17, 1.18, 0.3), mouth = L(0.06, 1.48, 0.2);
    let kYou = [1, 1];
    if (!loop) {
      const sip = t < T_VAN ? 0.65 * smooth(ramp(t, 0.15, 1.3)) : 0.65 * (1 - smooth(ramp(t, 2.6, 3.4)));
      let R = { target: chest.clone().lerp(mouth, sip), grip: 0.85 }, Lr = { fk: [0.15, 0.12, 0.35], grip: 0.3 };
      if (t > 2.4 && t < 4.3) { const k = Math.sin(Math.PI * ramp(t, 2.5, 4.2)); Lr = { fk: [0.5 + 0.5 * k, 0.6 * k, 0.9], grip: 0.1, spread: 1 }; }
      if (t > 4.4) { const k = smooth(ramp(t, 4.4, 4.75)); Lr = { target: L(-0.08, 1.05, 0.38).lerp(L(-0.02, 1.15, 0.42), k), grip: 0.05, spread: 1 }; look = t < 4.85 ? L(0, 1.05, 0.45) : cam.position; }
      arms = { R, L: Lr };
      expr = EX([[0, 'smile'], [1.5, 'shock'], [3.0, 'worried'], [4.45, 'worried'], [4.85, 'shock']], t);
      yaw = YAW_S + (t > 1.6 && t < 4.2 ? -0.5 * Math.sin(Math.PI * ramp(t, 1.6, 4.2)) : 0);
      if (t > 1.6 && t < 4.0) look = L(-3, 1.4, 2);
      kYou = vanishK(t, T_ME);
    } else {
      arms = { R: { target: chest, grip: 0.85 }, L: { fk: [0.15, 0.12, 0.35], grip: 0.3 } };
      expr = EX([[-3, 'shock'], [-0.45, 'smile']], c);
      kYou = appearK(c, J9 - DUR + 0.02);
    }
    const Hy = pose('you', x, { pos: YOU_S, yaw, lean, look, expr, arms });
    setScale(Hy, kYou);
    { const age = loop ? (J9 - DUR + 0.32) - c : t - T_ME; sparkS.userData.place(si, 46, YOU_S.clone().add(v3(0, 1.0, 0)), loop ? (age > 0 && age < 0.75 ? 0.75 - age + 0.02 : 0) : age); }
    // your mug: in your hand; when you vanish it hangs in the air for a beat, then drops (pure function of t)
    if (kYou[1] > 0.02 || (!loop && t < T_ME)) { const rh = handOf('you', 'R').sub(O.S); mug.position.copy(rh).add(v3(0, -0.04, 0)); mug.rotation.set(0, yaw + Math.PI, 0); }
    else if (!loop) { const u = Math.max(0, t - T_ME - 0.22), p0 = chest.clone().sub(O.S).add(v3(0, -0.11, 0)); mug.position.set(p0.x, Math.max(0.15, p0.y - 4.9 * u * u), p0.z); mug.rotation.set(Math.min(1.4, u * 5), yaw + Math.PI, 0); }
    mug.visible = loop ? kYou[1] > 0.02 : true;
    if (!window.__noTags && !loop) {
      showTag(tagBillion, cam, t, 2.92, 4.1, 0.34, 1.0);
      showTag(tagGone, cam, t, 4.21, 4.62, 0.36, 0.95);
      showTag(tagMe, cam, t, 4.72, J1, 0.4, 0.9);
    }
    if (!loop) {
      fc('you', headOf('you'), Hy.root, 0, 1.45);
      fc('the men', headOf('mNext'), H.mNext.root, 0.9, 1.5);
      fc('the empty street', L(-2.0, 1.0, 1.0), null, 2.3, 3.6);
      fc('your face', headOf('you'), Hy.root, 3.9, 4.95);
      fc('your mug', mug.getWorldPosition(v3()), mug, 5.2, J1);
    } else fc('you', headOf('you'), Hy.root, -0.35, 0.01);
    S_sun.target.position.set(0, 0, -1); S_sun.position.copy(S_sunDir).multiplyScalar(60);
    return { focus };
  }


  // =====================================================================================================================
  // W. the waiting room: endless, white, calm. Rows of linked seats face the "NOW SERVING" screen.
  const WS = mk('W');
  SKY.W = new THREE.Mesh(new THREE.SphereGeometry(300, 16, 8), new THREE.MeshBasicMaterial({ color: '#eef2f8', side: THREE.BackSide, fog: false })); SKY.W.renderOrder = -10; noOcclude(SKY.W); WS.add(SKY.W);
  FOG.W = new THREE.Fog('#eef2f8', 12, 46);
  WS.add(new THREE.HemisphereLight('#ffffff', '#c8d0e0', 1.35));
  const W_sun = sun(WS, '#fff8ee', 1.6, 12, 60); W_sun.position.set(6, 14, 10); W_sun.target.position.set(0, 0, -2);
  { const ft = tileTex('#f4f6fa', '#e8ecf4', 8); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(30, 30);
    mesh(WS, new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), std(0xffffff, { map: ft, roughness: 0.18, metalness: 0.05 }), [0, 0, 0], { cast: false }); }
  // rows of seats (front rows full of men; the rest fade into the white)
  const SEATC = ['#ff6f61', '#3a86ff', '#ffd23f', '#2ec4b6', '#8338ec', '#ff8fb1'];
  const ROWZ = [0, -1.7, -3.4, -5.1, -6.8, -8.5, -10.2, -11.9, -13.6, -15.3];
  ROWZ.forEach((z, r) => { for (const sx of [-1, 1]) { const row = makeSeatRow(8, SEATC, r * 2 + (sx > 0 ? 1 : 0)); row.position.set(sx * (0.6 + 2.48), 0, z); WS.add(row); } });
  const seatX = (side, i) => side * (0.6 + 0.31 + i * 0.62);
  const SEAT = (side, i, r) => v3(seatX(side, i), 0, ROWZ[r] - 0.04);
  // far rows: simple seated silhouettes (instanced), so the line never ends
  { const n = 96, q = mulberry(9), im = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.2, 0.5, 4, 10), std('#c8d0e0', { roughness: 0.8 }), n), hm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 14, 10), std('#d8dde8', { roughness: 0.8 }), n); let k = 0;
    for (let r = 3; r < ROWZ.length; r++) for (const sx of [-1, 1]) for (let i = 0; i < 8; i++) { if (q() < 0.5 || k >= n) continue; const x = seatX(sx, i), z = ROWZ[r];
      im.setMatrixAt(k, new THREE.Matrix4().makeTranslation(x, 0.82, z - 0.08)); hm.setMatrixAt(k, new THREE.Matrix4().makeTranslation(x, 1.32, z - 0.04)); k++; }
    im.count = hm.count = k; WS.add(im, hm); }
  // the screen
  const servT = servingTex(); servT.userData.draw('1');
  { const sg = new THREE.Group(); sg.position.set(0, 3.1, 5.2); sg.rotation.y = Math.PI; WS.add(sg);
    mesh(sg, new RoundedBoxGeometry(3.5, 1.9, 0.18, 3, 0.06), std('#1a1e2e', { roughness: 0.4 }), [0, 0, 0]);
    mesh(sg, new THREE.PlaneGeometry(3.3, 1.65), new THREE.MeshBasicMaterial({ map: servT, toneMapped: false }), [0, 0, 0.095], { cast: false });
    for (const x of [-1.2, 1.2]) mesh(sg, new THREE.CylinderGeometry(0.02, 0.02, 3.0, 6), std('#c8ccd4', { metalness: 0.7 }), [x, 2.4, 0]); }
  const servPos = w3(0, 3.1, 5.2);
  // the ticket machine, a water cooler, plants, a clock with no hands
  const tm = makeTicketMachine(); tm.position.set(-3.6, 0, 3.0); tm.rotation.y = Math.PI * 0.85; WS.add(tm);
  { const wc = new THREE.Group(); wc.position.set(4.6, 0, 2.6); WS.add(wc); mesh(wc, new RoundedBoxGeometry(0.4, 1.0, 0.4, 2, 0.04), std('#ffffff', { roughness: 0.4 }), [0, 0.5, 0]); mesh(wc, new THREE.CylinderGeometry(0.17, 0.17, 0.45, 20), new THREE.MeshStandardMaterial({ color: '#8ad0ff', transparent: true, opacity: 0.7, roughness: 0.05 }), [0, 1.24, 0]); }
  for (const [x, z, s] of [[-6.2, 1.5, 1.0], [6.3, 0.5, 1.1], [-6.0, -4.0, 0.9]]) { const pg = new THREE.Group(); pg.position.set(x, 0, z); WS.add(pg); mesh(pg, new THREE.CylinderGeometry(0.28, 0.22, 0.5, 16), std('#ffffff', { roughness: 0.5 }), [0, 0.25, 0]); const b = makeBush(mulberry(Math.round(x * 3)), 0.55 * s, 0x3fae5a); b.position.y = 0.45; pg.add(b); }
  { const ck = new THREE.Group(); ck.position.set(-2.6, 3.0, 5.15); ck.rotation.y = Math.PI; WS.add(ck); mesh(ck, new THREE.CylinderGeometry(0.4, 0.4, 0.06, 32).rotateX(Math.PI / 2), std('#ffffff'), [0, 0, 0]); mesh(ck, new THREE.TorusGeometry(0.4, 0.03, 8, 32), std('#ff6f61'), [0, 0, 0]); mesh(ck, new THREE.CircleGeometry(0.03, 12), std('#1a1a1e'), [0, 0, -0.035], { cast: false }).rotation.y = Math.PI; }
  // your ticket (in your hand) and the men's tickets
  const ticketTex = P.texOf(256, 384, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff3b4e'; g.fillRect(0, 0, w, 70); g.fillStyle = '#fff'; g.font = P.FONT(40); g.textAlign = 'center'; g.fillText('TICKET', w / 2, 50); g.fillStyle = '#1a1a2a'; g.font = P.FONT(44, 900); g.fillText('4,000,', w / 2, 170); g.fillText('000,001', w / 2, 230); g.font = P.FONT(24, 800); g.fillStyle = '#8a8a9a'; g.fillText('PLEASE WAIT', w / 2, 320); });
  const ticket = mesh(WS, new THREE.PlaneGeometry(0.11, 0.165), std(0xffffff, { map: ticketTex, roughness: 0.9, side: THREE.DoubleSide }), [0, 0, 0], { cast: false });
  const sparkW = makeSparkles(WS, 46);
  // who sits where (row r, side, seat i): you are front row, right block, seat 1
  const YOU_W = SEAT(1, 1, 0);
  const WMEN = { mNews: [1, 0, 0], sparky: [1, 2, 0], gramps: [1, 3, 0], mNext: [-1, 0, 0], pilot: [-1, 2, 0], inmate: [-1, 1, 1], mJog: [1, 1, 1], boy: [1, 4, 1], suit2: [-1, 3, 1], chef: [1, 2, 2] };
  const tagTicket = C('W', 1.0, 760, 520, (g, Wc, Hc, s) => { darkPanel(g, Wc, Hc); g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = P.FONT(46, 900); g.textAlign = 'center'; g.fillText('YOUR TICKET', Wc / 2, 120); g.fillStyle = '#ffd23f'; g.font = P.FONT(96, 900); g.fillText('4,000,000,001', Wc / 2, 260); g.fillStyle = '#ff8fa0'; g.font = P.FONT(44, 900); g.fillText('NOW SERVING: ' + s.n, Wc / 2, 380); });
  const tagRoom = T('W', 'THE WAITING ROOM', 1.15, { bg: '#2ec4b6', px: 110 });
  const tagDown = T('W', 'DOWN THERE?', 1.0, { bg: '#ff8a2a', px: 120 });
  const tagBabies = T('W', 'BABIES?', 1.0, { bg: '#ff8fb1', px: 160 });
  const tagImp = T('W', 'IMPOSSIBLE?', 1.05, { bg: '#8338ec', px: 140 });
  const tagWrong = T('W', 'WRONG!', 1.1, { bg: '#ff2a3a', px: 190 });
  const tagPlanB = T('W', 'NATURE’S PLAN B', 1.1, { bg: '#2ec4b6', px: 120 });
  const tagHug = T('W', 'HUG YOUR DAD!', 1.1, { bg: '#ff6f61', px: 120 });
  // the NOW SERVING number: it ticks slowly; at the end it jumps to your number
  const servingAt = (t) => (t < 44.62 ? String(1 + Math.floor(Math.max(0, t - 5.4) / 6)) : '4,000,000,001');

  function updW(t, cam) {
    const focus = [], fc = (name, p, root, a, b, need) => { if (t >= a && t < b) focus.push([name, p, root || null, need]); };
    for (const k of ['you', 'mJog', 'mNext', 'mNews']) if (H[k].root.parent !== WS) WS.add(H[k].root);
    const ding = t > 44.62 ? Math.exp(-(t - 44.62) / 0.35) * (0.5 + 0.5 * Math.cos((t - 44.62) * 30)) : 0;
    const planB = t > 23.55 && t < 25; servT.userData.draw(planB ? 'PLAN B' : servingAt(t), Math.max(0, ding), planB ? 'NATURE HAS ONE' : '');
    // the men: seated, bored; they react with you
    const shrug = t > 22.0 && t < 22.75 ? Math.sin(Math.PI * ramp(t, 22.0, 22.75)) : 0;
    for (const k in WMEN) {
      const [sd, i, r] = WMEN[k], p = SEAT(sd, i, r), Lm = LOC(p, 0, 'W');
      let arms = { L: { target: Lm(-0.12, 0.62, 0.3), grip: 0.4 }, R: { target: Lm(0.12, 0.62, 0.3), grip: 0.4 } }, look = servPos, expr = 'neutral';
      if (k === 'mNews') { arms = { L: { target: Lm(-0.2, 0.95, 0.38), grip: 0.8 }, R: { target: Lm(0.2, 0.95, 0.38), grip: 0.8 } }; look = Lm(0, 0.95, 0.4); }
      if (k === 'mNext' || k === 'gramps') look = t > 7.2 && t < 8.1 ? cam.position : servPos;
      if (k === 'boy') { look = cam.position; expr = 'grin'; }
      if (k === 'pilot' || k === 'sparky') expr = 'worried';
      if (shrug > 0 && k !== 'mNews') arms = { L: { fk: [0.4 + 0.6 * shrug, 0.4 + 0.7 * shrug, 0.9], grip: 0.1, spread: 1 }, R: { fk: [0.4 + 0.6 * shrug, 0.4 + 0.7 * shrug, 0.9], grip: 0.1, spread: 1 } };
      const Hm = pose(k, t + i, { pos: p, yaw: 0, sit: 0.39, spread: 0.12 + 0.05 * i, look, expr: EX([[0, expr], [22.8, t > 22.8 && t < 23.8 ? 'shock' : expr]], t), arms });
      setScale(Hm, [1, 1]);
    }
    if (H.mNews.root.visible) { const Lm = LOC(SEAT(1, 0, 0), 0, 'W'); paper.parent !== WS && WS.add(paper); paper.visible = true; paper.position.copy(Lm(0, 0.98, 0.42)).sub(O.W); paper.rotation.set(-0.35, Math.PI, 0); }
    // you: sit, relax, thumbs up, deadpan; point down; shrug; WRONG; at the end jump up and POOF
    const L = LOC(YOU_W, 0, 'W');
    let arms = { L: { target: L(-0.12, 0.62, 0.3), grip: 0.4 }, R: { target: L(0.1, 0.66, 0.32), grip: 0.6 } }, look = cam.position, sit = 0.39, lean = 0, pos = YOU_W.clone(), yaw = 0;
    let expr = EX([[5.3, 'shock'], [5.5, 'smile'], [6.05, 'grin'], [7.1, 'neutral'], [8.1, 'sly'], [20.8, 'worried'], [21.95, 'sly'], [22.75, 'grin'], [23.5, 'proud'], [44.55, 'shock'], [44.95, 'grin'], [45.9, 'sly']], t);
    if (t < 8.9) {
      if (t < 6.0) { const k = smooth(ramp(t, 5.5, 5.85)); arms = { L: { target: L(-0.12, 0.62, 0.3).lerp(L(-0.2, 1.62, -0.12), k), grip: 0.5 }, R: { target: L(0.1, 0.66, 0.32).lerp(L(0.2, 1.62, -0.12), k), grip: 0.5 } }; lean = -0.12 * k; }
      else if (t < 7.1) { const k = smooth(ramp(t, 6.0, 6.25)); arms = { L: { target: L(-0.2, 1.62, -0.12), grip: 0.5 }, R: { target: L(0.2, 1.62, -0.12).lerp(L(0.25, 1.3, 0.45), k), grip: 1.0 } }; lean = -0.12; }
      else if (t < 8.05) { look = t < 7.6 ? L(-2, 1.2, -2) : cam.position; }
      else { const k = smooth(ramp(t, 8.05, 8.3)); arms = { L: { target: L(-0.12, 0.62, 0.3), grip: 0.4 }, R: { target: L(0.1, 0.66, 0.32).lerp(L(0.32, 0.5, 0.75), k), grip: 1.0 } }; look = L(0.4, 0, 1.6); lean = 0.15 * k; }
    } else if (t < 25) {
      if (t > 21.1 && t < 21.95) { const k = Math.sin(Math.PI * ramp(t, 21.1, 21.95)); arms = { L: { target: L(-0.12, 0.62, 0.3).lerp(L(-0.15, 1.1, 0.45), k), grip: 0.2, spread: 0.5 }, R: { target: L(0.1, 0.66, 0.32).lerp(L(0.15, 1.1, 0.45), k), grip: 0.2, spread: 0.5 } }; }
      if (shrug > 0) arms = { L: { fk: [0.4 + 0.6 * shrug, 0.4 + 0.7 * shrug, 0.9], grip: 0.1, spread: 1 }, R: { fk: [0.4 + 0.6 * shrug, 0.4 + 0.7 * shrug, 0.9], grip: 0.1, spread: 1 } };
      if (t > 22.75 && t < 23.6) { const k = Math.sin(Math.PI * ramp(t, 22.75, 23.6)); arms = { R: { target: L(0.1, 0.66, 0.32), grip: 0.6 }, L: { target: L(-0.12, 0.62, 0.3).lerp(L(-0.24, 1.45, 0.45), k), grip: 1.0 } }; }
      if (t > 23.6) { look = servPos; const k = smooth(ramp(t, 23.6, 23.9)); arms = { L: { target: L(-0.12, 0.62, 0.3), grip: 0.4 }, R: { target: L(0.1, 0.66, 0.32).lerp(L(0.25, 1.75, 0.55), k), grip: 1.0 } }; }
    } else {
      // the end: your number! you jump up, wave, POOF
      const up = smooth(ramp(t, 44.85, 45.1));
      if (up > 0.5) { sit = 0; pos = YOU_W.clone().add(v3(0, 0, 0.25)); }
      if (t > 45.2) { const k = Math.sin((t - 45.2) * 9); arms = { L: { fk: [0.15, 0.12, 0.35], grip: 0.3 }, R: { fk: [1.4, 0.9 + 0.35 * k, 1.2], grip: 0.1, spread: 1 } }; }
      else if (t > 44.62) { const k = smooth(ramp(t, 44.62, 44.85)); arms = { L: { target: L(-0.12, 0.62, 0.3).lerp(L(-0.3, 1.5, 0.3), k), grip: 0.1, spread: 1 }, R: { target: L(0.1, 0.66, 0.32).lerp(L(0.3, 1.5, 0.3), k), grip: 0.1, spread: 1 } }; look = servPos; }
    }
    const Hy = pose('you', t, { pos, yaw, sit, spread: 0.15, lean, look, expr, arms });
    const tv = 46.15; setScale(Hy, t > 44 ? vanishK(t, tv) : [1, 1]);
    sparkW.userData.place(0, 46, pos.clone().add(v3(0, 1.0, 0)), t > 44 ? t - tv : 0);
    // your ticket, in your left hand (until you jump up)
    ticket.visible = Hy.root.visible && Hy.root.scale.y > 0.3;
    if (ticket.visible) { const lh = handOf('you', 'L').sub(O.W); ticket.position.copy(lh).add(v3(0, 0.07, 0.02)); ticket.lookAt(cam.position.clone().sub(O.W)); }
    if (!window.__noTags) {
      if (t > 5.9 && t < 7.4) { tagTicket.userData.draw({ n: servingAt(t) }); billboard(tagTicket, cam, scr(cam, 0, 0.36, 3.2), 0.55 * pop(t, 6.0, 0.3) * (1 - smooth(ramp(t, 7.1, 7.35)))); }
      showTag(tagRoom, cam, t, 7.45, 8.05, 0.38, 0.9);
      showTag(tagDown, cam, t, 8.27, 8.85, 0.38, 0.9);
      showTag(tagBabies, cam, t, 21.12, 21.9, 0.38, 0.9);
      showTag(tagImp, cam, t, 22.0, 22.7, 0.38, 0.9);
      showTag(tagWrong, cam, t, 22.8, 23.5, 0.36, 1.0);
      showTag(tagPlanB, cam, t, 23.6, 24.9, 0.38, 0.95);
      showTag(tagHug, cam, t, 45.13, 45.9, 0.38, 0.95);
    }
    fc('you', headOf('you'), Hy.root, J1, 7.2);
    fc('the room', w3(0.5, 0.9, -2.5), null, 7.55, 7.95);
    fc('you', headOf('you'), Hy.root, J3, 23.2);
    fc('the screen', w3(0, 3.1, 4.98), null, 24.05, J4 - 0.05);
    fc('you', headOf('you'), Hy.root, J8, 46.1);
    W_sun.position.set(6, 14, 10); W_sun.target.position.set(0, 0, -2);
    return { focus };
  }


  // =====================================================================================================================
  // E. "down there", at dusk: the airport (0,0), the prison block (PR), the city (CT). One landscape, one flight.
  const ES = mk('E');
  const E_sunDir = v3(-0.7, 0.16, 0.45).normalize();
  SKY.E = skyDome('#232a6e', '#b45aa0', '#ffae6a', E_sunDir); noOcclude(SKY.E); ES.add(SKY.E);
  FOG.E = new THREE.Fog('#c87a9a', 140, 520);
  const E_hemi = new THREE.HemisphereLight('#c8b8ff', '#5a4a6a', 1.0); ES.add(E_hemi);
  const E_sun = sun(ES, '#ffc08a', 2.6, 40, 320);
  const PR = v3(70, 0, -30), CT = v3(150, 0, -10), POLE = v3(154, 0, -2);
  { const gt = grassTex('#4a7a3a', 5); gt.repeat.set(120, 120); mesh(ES, new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), std(0xffffff, { map: gt, roughness: 0.95 }), [60, -0.05, 0], { cast: false }); }
  // the airport: apron, taxi lines, terminal, three planes, the stairs (a pilot's cap left on the top step), the board
  { const at2 = concTex(11); at2.wrapS = at2.wrapT = THREE.RepeatWrapping; at2.repeat.set(30, 24); mesh(ES, new THREE.PlaneGeometry(150, 120).rotateX(-Math.PI / 2), std(0xffffff, { map: at2, roughness: 0.85 }), [0, 0.0, -10], { cast: false });
    for (const x of [-34, 0, 34]) mesh(ES, new THREE.PlaneGeometry(0.4, 60).rotateX(-Math.PI / 2), std('#ffd23f', { roughness: 0.6 }), [x, 0.01, 0], { cast: false });
    mesh(ES, new THREE.PlaneGeometry(150, 0.4).rotateX(-Math.PI / 2), std('#ffd23f', { roughness: 0.6 }), [0, 0.01, 24], { cast: false });
    const term = mesh(ES, new THREE.BoxGeometry(130, 12, 14), [std('#d8dce8'), std('#d8dce8'), std('#e8ecf4'), std('#d8dce8'), new THREE.MeshStandardMaterial({ color: 0xffffff, map: (() => { const t = P.windowTex(7, { lit: 0.8, warm: 0.8, cols: 26, rows: 3, wall: '#4a5a7a' }); t.wrapS = THREE.RepeatWrapping; t.repeat.set(4, 1); return t; })(), emissive: 0xffffff, emissiveMap: (() => { const t = P.windowTex(7, { lit: 0.8, warm: 0.8, cols: 26, rows: 3, wall: '#4a5a7a' }); t.wrapS = THREE.RepeatWrapping; t.repeat.set(4, 1); return t; })(), emissiveIntensity: 0.9 }), std('#d8dce8')], [0, 6, -42]); void term;
    mesh(ES, new THREE.BoxGeometry(8, 30, 8), std('#e8ecf4'), [48, 15, -36]); mesh(ES, new THREE.CylinderGeometry(7, 5, 5, 8), new THREE.MeshStandardMaterial({ color: '#8ad0ff', emissive: '#4a8aaa', emissiveIntensity: 0.6, roughness: 0.1 }), [48, 32.5, -36]); }
  const planes = [[0, 0, 0, 0], [-34, 0, -6, 0.25], [34, 0, -6, -0.25]].map(([x, y, z, yaw], i) => { const p = makePlane(i); p.position.set(x, y, z); p.rotation.y = yaw; ES.add(p); return p; });
  void planes;
  { const st = new THREE.Group(); st.position.set(-3.4, 0, 8.6); ES.add(st); const w = std('#f2f2f2', { roughness: 0.5 }), y = std('#ffd23f', { roughness: 0.5 });
    mesh(st, new THREE.BoxGeometry(2.2, 1.0, 4.4), y, [0, 0.9, -2.5]); for (let k = 0; k < 8; k++) mesh(st, new THREE.BoxGeometry(1.2, 0.08, 0.4), w, [0, 0.6 + k * 0.3, 0.8 - k * 0.35]);
    for (const s of [-1, 1]) { const r = mesh(st, new THREE.BoxGeometry(0.06, 0.06, 3.4), w, [s * 0.62, 2.1, -0.4]); r.rotation.x = 0.7; }
    const cap = new THREE.Group(); cap.position.set(0, 2.78, -1.65); st.add(cap); mesh(cap, new THREE.CylinderGeometry(0.16, 0.14, 0.09, 20), std('#1a2a4a', { roughness: 0.5 }), [0, 0.05, 0]); mesh(cap, new THREE.CylinderGeometry(0.11, 0.11, 0.012, 20).scale(1, 1, 0.7), std('#141414', { roughness: 0.3 }), [0, 0.005, 0.1]); mesh(cap, new THREE.BoxGeometry(0.06, 0.03, 0.01), std('#ffd23f', { metalness: 0.7 }), [0, 0.07, 0.15]); }
  const boardT = boardTex(); boardT.userData.draw(0);
  const bd = new THREE.Group();
  { bd.position.set(9, 0, 16); bd.rotation.y = -0.55; ES.add(bd); mesh(bd, new THREE.BoxGeometry(0.4, 4.2, 0.4), std('#3a3e4a', { metalness: 0.5 }), [0, 2.1, -0.15]);
    mesh(bd, new THREE.BoxGeometry(6.4, 4.1, 0.3), std('#1a1e2e'), [0, 5.9, 0]); mesh(bd, new THREE.PlaneGeometry(6.2, 3.875), new THREE.MeshBasicMaterial({ map: boardT, toneMapped: false }), [0, 5.9, 0.16], { cast: false }); }
  const BOARD = e3(9, 5.9, 16);
  // runway lights
  { const g = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 8, 6), P.glowMat('#8ad0ff', 3), 60); for (let i = 0; i < 60; i++) g.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-75 + (i % 30) * 5, 0.1, i < 30 ? 30 : 34)); ES.add(g); }
  const pilotCard = C('E', 1.3, 1024, 880, (g, Wc, Hc, s) => {
    darkPanel(g, Wc, Hc); g.fillStyle = '#ffffff'; g.font = P.FONT(62, 900); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('AIRLINE PILOTS', Wc / 2, 100);
    for (let i = 0; i < 20; i++) { const r = Math.floor(i / 5), c = i % 5; pilotIcon(g, 180 + c * 166, 240 + r * 150, 1.0, i === 13 ? '#ff8fb1' : '#6ab0ff', i === 13 ? 0 : s.k); }
    if (s.lab > 0) { g.globalAlpha = s.lab; g.fillStyle = '#ffd23f'; g.font = P.FONT(64, 900); g.fillText('19 IN 20 ARE MEN', Wc / 2, Hc - 80); g.globalAlpha = 1; }
  });
  const tagGround = T('E', 'ALL FLIGHTS: CANCELLED', 1.15, { bg: '#ff3b4e', px: 96 });

  // the prison block (cutaway, no roof): a corridor along x, 6 cells each side, every door swings open
  const PS = new THREE.Group(); PS.position.copy(PR); ES.add(PS);
  const cellDoors = [];
  { const wallM2 = std('#cfd8e6', { roughness: 0.8 }), floorM = std(0xffffff, { map: (() => { const t = tileTex('#a8b4c8', '#b8c4d6', 8); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 2.5); return t; })(), roughness: 0.3 }), steel = std('#7a8498', { metalness: 0.7, roughness: 0.35 });
    const CWX = 3.6, N = 6, X0 = -CWX * N / 2, CHH = 3.0;
    mesh(PS, new THREE.PlaneGeometry(CWX * N + 4, 10.4).rotateX(-Math.PI / 2), floorM, [0, 0.02, 0], { cast: false });
    for (const s of [-1, 1]) {
      mesh(PS, new THREE.BoxGeometry(CWX * N + 0.3, CHH, 0.2), wallM2, [0, CHH / 2, s * 5.1]);
      for (let i = 0; i <= N; i++) mesh(PS, new THREE.BoxGeometry(0.2, CHH, 4.0), wallM2, [X0 + i * CWX, CHH / 2, s * 3.1]);
      mesh(PS, new THREE.BoxGeometry(CWX * N + 0.3, 0.25, 0.2), std('#ff8a2a', { roughness: 0.5 }), [0, CHH + 0.12, s * 1.1]);
      for (let i = 0; i < N; i++) {
        const cx = X0 + (i + 0.5) * CWX;
        const bed = new THREE.Group(); bed.position.set(cx - 0.9, 0, s * 4.3); PS.add(bed); mesh(bed, new THREE.BoxGeometry(1.8, 0.45, 0.9), steel, [0, 0.25, 0]); mesh(bed, new THREE.BoxGeometry(1.75, 0.16, 0.85), std(['#ff8a2a', '#3a86ff', '#2ec4b6'][i % 3], { roughness: 0.9 }), [0, 0.55, 0]); mesh(bed, new THREE.BoxGeometry(0.4, 0.12, 0.6), std('#ffffff', { roughness: 0.9 }), [0.6, 0.67, 0]);
        mesh(PS, new THREE.BoxGeometry(0.4, 0.3, 0.35), std('#e8ecf4', { metalness: 0.5, roughness: 0.2 }), [cx + 1.2, 0.85, s * 4.8]);
        const dp = new THREE.Group(); dp.position.set(cx - CWX / 2 + 0.12, 0, s * 1.12); PS.add(dp);
        for (let b = 0; b < 12; b++) mesh(dp, new THREE.CylinderGeometry(0.025, 0.025, 2.6, 6), steel, [0.15 + b * 0.28, 1.3, 0], { cast: false });
        for (const y of [0.1, 1.3, 2.55]) mesh(dp, new THREE.BoxGeometry(3.3, 0.08, 0.06), steel, [1.68, y, 0]);
        mesh(PS, new THREE.BoxGeometry(0.1, 0.35, CWX * 0 + 0.08), steel, [cx - CWX / 2 + 0.12, 2.75, s * 1.12]);
        cellDoors.push({ g: dp, s, i });
      }
    }
    for (let x = X0; x <= -X0; x += CWX) mesh(PS, new THREE.BoxGeometry(0.15, 0.15, 10.4), steel, [x, CHH + 0.4, 0]);
    for (let x = X0 + CWX / 2; x < -X0; x += CWX) mesh(PS, new THREE.BoxGeometry(1.2, 0.06, 0.5), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff4d8', emissiveIntensity: 1.4 }), [x, CHH + 0.3, 0], { cast: false });
    // the yard wall and towers
    const yw = std('#b8bcc8', { roughness: 0.9 });
    for (const s of [-1, 1]) { mesh(PS, new THREE.BoxGeometry(44, 5, 0.6), yw, [0, 2.5, s * 16]); mesh(PS, new THREE.BoxGeometry(0.6, 5, 32), yw, [s * 22, 2.5, 0]); }
    for (const [x, z] of [[-22, -16], [22, -16], [-22, 16], [22, 16]]) { mesh(PS, new THREE.CylinderGeometry(1.4, 1.6, 9, 12), yw, [x, 4.5, z]); mesh(PS, new THREE.ConeGeometry(2.0, 2.0, 12), std('#5a6a8a'), [x, 10, z]); }
  }
  const bucket = makeMopBucket(); PS.add(bucket);
  const tagPrison = T('E', '~94% OF PRISONERS', 1.15, { bg: '#ff8a2a', px: 120, sub: 'ARE MEN' });
  const tagEmpty = T('E', 'EMPTY.', 1.0, { bg: '#ff3b4e', px: 170 });
  const tagNight = T('E', 'OVERNIGHT', 1.0, { bg: '#3a3a8a', px: 140 });

  // the city: blocks of lit windows that go dark block by block; the street with the pole, the ladder, the toolbelt
  const city = P.cityBlocks(70, (r) => { let x, z; do { x = (r() - 0.5) * 130; z = -14 - r() * 80; } while (Math.abs(x - 4) < 9 && z > -22); return [x, z]; }, { seed: 6, lit: 0.75, warm: 0.6, h: [10, 52], w: [8, 15], wall: '#3a3f5e' });
  city.position.copy(CT); ES.add(city);
  const blockMats = []; city.children.forEach((b) => { if (Array.isArray(b.material)) { const d = Math.hypot(b.position.x - 4, b.position.z + 14); blockMats.push({ m: b.material[0], d }); } });
  const dMax = Math.max(...blockMats.map((b) => b.d));
  { const rt = roadTex(); rt.wrapS = rt.wrapT = THREE.RepeatWrapping; rt.repeat.set(20, 1); mesh(ES, new THREE.PlaneGeometry(200, 9).rotateX(-Math.PI / 2), std(0xffffff, { map: rt, roughness: 0.9 }), [CT.x, 0.01, CT.z + 2], { cast: false });
    mesh(ES, new THREE.PlaneGeometry(200, 3).rotateX(-Math.PI / 2), std(0xffffff, { map: concreteTex(), roughness: 0.9 }), [CT.x, 0.02, CT.z + 8], { cast: false });
    mesh(ES, new THREE.PlaneGeometry(200, 3).rotateX(-Math.PI / 2), std(0xffffff, { map: concreteTex(), roughness: 0.9 }), [CT.x, 0.02, CT.z - 4], { cast: false }); }
  const lamps = [];
  for (let i = 0; i < 10; i++) { const x = CT.x - 45 + i * 10 + 5; mesh(ES, new THREE.CylinderGeometry(0.08, 0.1, 6, 8), std('#4a4e5a', { metalness: 0.5 }), [x, 3, CT.z + 7.2]); const m = P.glowMat('#ffd8a0', 3); mesh(ES, new THREE.SphereGeometry(0.28, 12, 8), m, [x, 6.1, CT.z + 6.9], { cast: false }); lamps.push(m); }
  { const pl = pole(POLE.x, POLE.z); ES.add(pl); }
  const ladder = makeLadder(4.6); ladder.position.copy(POLE).add(v3(0, 0, 0.95)); ladder.rotation.x = -0.2; ES.add(ladder);
  const belt = makeToolbelt(); belt.position.copy(POLE).add(v3(0, 2.1, 0.62)); belt.rotation.set(0.3, 0, 0.15); ES.add(belt);
  const hat = makeHardHat(); hat.position.copy(POLE).add(v3(0.7, 0.02, 1.6)); hat.rotation.set(0.25, 0.6, 0.3); ES.add(hat);
  { const van = makeCar('#f4f4f4'); van.position.copy(POLE).add(v3(-6, 0, 1.2)); van.rotation.y = Math.PI / 2; ES.add(van); }
  const spark = mesh(ES, new THREE.SphereGeometry(0.09, 10, 8), P.glowMat('#bfe8ff', 6), [POLE.x + 0.6, 6.6, POLE.z + 0.4], { cast: false });
  { const wpts = [v3(POLE.x + 0.9, 8.4, POLE.z), v3(POLE.x + 0.9, 7.6, POLE.z + 0.2), v3(POLE.x + 0.6, 6.6, POLE.z + 0.4)]; mesh(ES, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wpts), 16, 0.02, 6), std('#1a1a1e'), [0, 0, 0], { cast: false }); }
  const tagPower = T('E', 'POWER CUT', 1.0, { bg: '#1a1e3a', px: 150 });
  const tagSpark = T('E', '97 IN 100 ELECTRICIANS', 1.2, { bg: '#ffb020', px: 100, sub: 'ARE MEN (IN THE US)' });
  const tagGone2 = T('E', 'GONE.', 0.9, { bg: '#ff3b4e', px: 170 });
  const T_DARK0 = 16.25, T_DARK1 = 17.6;

  function updE(t, cam) {
    const focus = [], fc = (name, p, root, a, b, need) => { if (t >= a && t < b) focus.push([name, p, root || null, need]); };
    boardT.userData.draw(smooth(ramp(t, 9.7, 12.4)));
    // the cell doors swing open one after another on "empty"
    for (const d of cellDoors) d.g.rotation.y = -d.s * 1.55 * smooth(ramp(t, 14.5 + d.i * 0.07 + (d.s > 0 ? 0.03 : 0), 14.95 + d.i * 0.07));
    { const u = ramp(t, 14.9, 16.1); bucket.position.set(-9 + 15 * u, 0, 0.2 + 0.25 * Math.sin(u * 6)); bucket.rotation.y = 0.2 * Math.sin(u * 5); }
    // power cut: block by block, from the street outwards
    const cut = (d) => smooth(ramp(t, T_DARK0 + (d / dMax) * (T_DARK1 - T_DARK0 - 0.2), T_DARK0 + (d / dMax) * (T_DARK1 - T_DARK0 - 0.2) + 0.2));
    for (const b of blockMats) b.m.emissiveIntensity = 1.1 * (1 - 0.97 * cut(b.d));
    const lampOff = cut(0); for (const m of lamps) m.emissiveIntensity = 3 * (1 - lampOff);
    E_hemi.intensity = 1.0 - 0.25 * smooth(ramp(t, T_DARK0, T_DARK1));
    spark.visible = t > 17.8 && ((t * 13.7) % 1) < 0.35; spark.scale.setScalar(0.6 + ((t * 31) % 1));
    if (!window.__noTags) {
      if (t > 10.3 && t < 12.85) { pilotCard.userData.draw({ k: +smooth(ramp(t, 10.53, 11.05)).toFixed(2), lab: +smooth(ramp(t, 11.1, 11.4)).toFixed(2) }); billboard(pilotCard, cam, scr(cam, 0, 0.3, 3.2), 0.74 * pop(t, 10.35, 0.3) * (1 - smooth(ramp(t, 12.55, 12.8)))); }
      showTag(tagGround, cam, t, 9.73, 10.3, 0.38, 0.9);
      showTag(tagPrison, cam, t, 14.0, 14.8, 0.36, 1.0);
      showTag(tagEmpty, cam, t, 14.82, 15.5, 0.38, 0.9);
      showTag(tagNight, cam, t, 15.57, 16.0, 0.38, 0.85);
      showTag(tagPower, cam, t, 16.32, 17.4, 0.38, 0.9);
      showTag(tagSpark, cam, t, 18.02, 20.4, 0.34, 1.0);
      showTag(tagGone2, cam, t, 20.56, J3, 0.38, 0.9);
    }
    fc('the planes', e3(0, 4, 4), planes[0], J2 + 0.2, 10.3);
    fc('the empty cockpit', e3(0, 4.8, 12.9), planes[0], 10.4, 11.85);
    fc('the board', BOARD, bd, 12.15, 12.5);
    fc('the cells', PR.clone().add(O.E).add(v3(0, 0.3, 0)), PS, 13.4, 15.0);
    fc('the bucket', bucket.getWorldPosition(v3()).add(v3(0, 0.3, 0)), PS, 15.3, 15.42);
    fc('the city', CT.clone().add(O.E).add(v3(4, 10, -18)), null, 16.5, 17.6);
    fc('the ladder', POLE.clone().add(O.E).add(v3(0, 2.1, 0.7)), null, 18.6, 20.8);
    E_sun.target.position.copy(cam.position).sub(O.E).setY(0); E_sun.position.copy(E_sun.target.position).addScaledVector(E_sunDir, 150);
    return { focus };
  }


  // =====================================================================================================================
  // A. the aquarium tunnel: blue water all round, corals, fish; a zebra shark glides over the glass, then her 3 pups
  const AS = mk('A');
  SKY.A = skyDome('#063a6a', '#0a6a9a', '#1a8ab8', v3(0, 1, 0)); noOcclude(SKY.A); AS.add(SKY.A);
  FOG.A = new THREE.Fog('#0b5f8e', 7, 40);
  AS.add(new THREE.HemisphereLight('#9fe8ff', '#1a4a6a', 1.3));
  const A_sun = sun(AS, '#d8f6ff', 2.0, 18, 80); A_sun.position.set(4, 30, 6); A_sun.target.position.set(0, 0, -6);
  const TR = 2.4, TZ0 = 8, TZ1 = -24;
  { const st = sandTex(); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(14, 14); mesh(AS, new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), std('#ffffff', { map: st, roughness: 0.95, color: '#d8e8d8' }), [0, -0.45, -8], { cast: false });
    const glass = new THREE.MeshStandardMaterial({ color: '#cfefff', transparent: true, opacity: 0.1, roughness: 0.02, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
    const tube = mesh(AS, new THREE.CylinderGeometry(TR, TR, TZ0 - TZ1, 40, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), glass, [0, 0, (TZ0 + TZ1) / 2], { cast: false }); noOcclude(tube); tube.renderOrder = 4;
    for (let z = TZ0; z >= TZ1; z -= 3) noOcclude(mesh(AS, new THREE.TorusGeometry(TR, 0.05, 6, 40, Math.PI), std('#c8d4e0', { metalness: 0.7, roughness: 0.3 }), [0, 0, z], { cast: false }));
    mesh(AS, new THREE.PlaneGeometry(TR * 2, TZ0 - TZ1).rotateX(-Math.PI / 2), std('#1e2a5a', { roughness: 0.9 }), [0, 0.01, (TZ0 + TZ1) / 2], { cast: false });
    for (const s of [-1, 1]) mesh(AS, new THREE.PlaneGeometry(0.06, TZ0 - TZ1).rotateX(-Math.PI / 2), P.glowMat('#4af0ff', 2), [s * (TR - 0.3), 0.02, (TZ0 + TZ1) / 2], { cast: false });
    // corals and rocks along both sides
    const q = mulberry(55), cols = ['#ff5f7a', '#ffb020', '#c77dff', '#ff8a2a', '#2ec4b6', '#ffd23f', '#ff4da6'];
    for (let i = 0; i < 70; i++) { const s = q() < 0.5 ? -1 : 1, x = s * (TR + 0.6 + q() * 9), z = TZ0 - q() * (TZ0 - TZ1 + 10), c = cols[i % cols.length], k = q();
      if (k < 0.35) { for (let j = 0; j < 5; j++) { const b = mesh(AS, new THREE.CylinderGeometry(0.03, 0.07, 0.5 + q() * 0.7, 6), std(c, { roughness: 0.6 }), [x + (q() - 0.5) * 0.5, -0.2, z + (q() - 0.5) * 0.5]); b.rotation.set((q() - 0.5) * 0.8, 0, (q() - 0.5) * 0.8); } }
      else if (k < 0.65) mesh(AS, new THREE.SphereGeometry(0.25 + q() * 0.4, 14, 10).scale(1, 0.7, 1), new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true }), [x, -0.35, z]);
      else mesh(AS, new THREE.DodecahedronGeometry(0.5 + q() * 0.9, 0), std('#5a6a7a', { roughness: 0.95 }), [x, -0.3, z]); }
    for (let i = 0; i < 26; i++) { const s = q() < 0.5 ? -1 : 1, h = 2 + q() * 3, kelp = mesh(AS, new THREE.PlaneGeometry(0.25, h, 1, 8), std('#3aa86a', { side: THREE.DoubleSide, roughness: 0.7 }), [s * (TR + 2 + q() * 8), h / 2 - 0.4, TZ0 - q() * 36], { cast: false }); kelp.rotation.y = q() * 3; } }
  // fish schools (instanced), circling
  const fishN = 140, fishIM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6).scale(0.05, 0.09, 0.16), new THREE.MeshStandardMaterial({ roughness: 0.4 }), fishN);
  { const q = mulberry(77), c = new THREE.Color(); fishIM.userData.F = Array.from({ length: fishN }, (_, i) => { fishIM.setColorAt(i, c.set(['#ffd23f', '#3a86ff', '#ff8a2a', '#ffffff', '#2ec4b6'][Math.floor(i / 28)])); return [q() * 6.28, 3 + q() * 4, 1.2 + q() * 2.5, -6 - q() * 14 - Math.floor(i / 28) * 2, 0.3 + q() * 0.4, (q() < 0.5 ? -1 : 1)]; }); AS.add(fishIM); }
  const shark = makeShark(false); AS.add(shark);
  const pups = [0, 1, 2].map(() => { const p = makeShark(true); AS.add(p); return p; });
  const sharkAt = (t) => v3(-0.6 + 0.5 * Math.sin(t * 0.7), 3.35 + 0.2 * Math.sin(t * 1.1), -16 + 3.1 * (t - J4));
  const PUPOFF = [v3(-0.9, -0.15, -1.3), v3(0.8, 0.05, -1.7), v3(-0.1, -0.35, -2.2)];
  const tagLeonie = T('A', 'LEONIE', 0.9, { bg: '#2ec4b6', px: 160 });
  const tag2016 = T('A', 'TRUE STORY: 2016', 1.1, { bg: '#ff8a2a', px: 120 });
  const tagPups = T('A', '+3 PUPS!', 0.95, { bg: '#ff8fb1', px: 150 });
  const tagNoDad = T('A', '0 DADS', 1.0, { bg: '#ff3b4e', px: 170, sub: 'NO MALE AT ALL' });
  function updA(t, cam) {
    const focus = [], fc = (name, p, root, a, b, need) => { if (t >= a && t < b) focus.push([name, p, root || null, need]); };
    const sp = sharkAt(t); shark.position.copy(sp); shark.rotation.set(0.04, 0.15 * Math.cos(t * 0.7), 0); shark.userData.swim(t);
    pups.forEach((p, i) => { const k = pop(t, 27.75 + i * 0.12, 0.35); p.visible = k > 0.01; p.scale.setScalar(Math.max(0.001, k)); p.position.copy(sp).add(PUPOFF[i]).add(v3(0.15 * Math.sin(t * 2 + i), 0.1 * Math.sin(t * 1.7 + i * 2), 0)); p.rotation.y = 0.1 * Math.sin(t + i); p.userData.swim(t + i * 0.3, 1.4); });
    { const F = fishIM.userData.F; for (let i = 0; i < fishN; i++) { const [a0, r, y, z, w, d] = F[i], a = a0 + d * w * t; _M.compose(_P.set(Math.cos(a) * r * 2.4, y + 0.3 * Math.sin(a * 3), z + Math.sin(a) * r), _Q.setFromEuler(_E.set(0, a * d + (d > 0 ? 0 : Math.PI), 0)), _S.set(1, 1, 1)); fishIM.setMatrixAt(i, _M); } fishIM.instanceMatrix.needsUpdate = true; }
    // two visitors in the tunnel, looking up
    const look = sp.clone().add(O.A);
    pose('wVis', t, { pos: v3(0.75, 0, -1.4), yaw: Math.PI + 0.3, look, expr: EX([[0, 'smile'], [27.7, 'grin']], t), arms: { L: { fk: [0.12, 0.12, 0.3], grip: 0.3 }, R: { target: v3(0.95, 1.9, -2.0).add(O.A), grip: 1.0 } } });
    pose('girl', t, { pos: v3(-0.55, 0, -1.9), yaw: Math.PI - 0.2, look, expr: EX([[0, 'shock'], [27.8, 'grin']], t), arms: { L: { fk: [1.2, 0.5, 1.0], grip: 0.1, spread: 1 }, R: { fk: [1.2, 0.5, 1.0], grip: 0.1, spread: 1 } } });
    if (!window.__noTags) {
      showTag(tag2016, cam, t, 25.51, 26.5, 0.38, 0.9);
      pinTag(tagLeonie, cam, sp.clone().add(O.A).add(v3(0, 0.75, 0)), t, 27.15, 28.0, 0.9);
      showTag(tagPups, cam, t, 28.03, 28.7, 0.38, 0.9);
      showTag(tagNoDad, cam, t, 28.76, J5, 0.36, 1.0);
    }
    fc('the shark', sp.clone().add(O.A).add(v3(0, 0, 0.6)), shark, 26.4, 29.25);
    fc('the pups', pups[1].getWorldPosition(v3()), pups[1], 28.1, 28.95);
    A_sun.position.set(4, 30, 6); A_sun.target.position.set(0, 0, -6);
    return { focus };
  }

  // =====================================================================================================================
  // D. a New Mexico desert at golden hour: a sandstone rock, six identical striped whiptails sunbathing
  const DS = mk('D');
  const D_sunDir = v3(0.75, 0.22, 0.55).normalize();
  SKY.D = skyDome('#3a6ad8', '#f2a86a', '#ffd8a0', D_sunDir); noOcclude(SKY.D); DS.add(SKY.D);
  FOG.D = new THREE.Fog('#f2c08a', 40, 300);
  DS.add(new THREE.HemisphereLight('#ffe8c8', '#a8603a', 1.1));
  const D_sun = sun(DS, '#ffd0a0', 3.2, 6, 60);
  { const st = sandTex(); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(40, 40); mesh(DS, new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), std('#ffffff', { map: st, color: '#f0b880', roughness: 0.95 }), [0, 0, 0], { cast: false });
    const q = mulberry(23), layer = P.texOf(256, 512, (g, w, h) => { for (let y = 0; y < h; y += 16) { g.fillStyle = ['#c8603a', '#d8784a', '#b8502a', '#e8905a'][Math.floor(y / 16) % 4]; g.fillRect(0, y, w, 16); } });
    for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3 + q() * 0.1, r = 70 + q() * 60, w = 20 + q() * 40, h = 12 + q() * 22; mesh(DS, new THREE.BoxGeometry(w, h, 14), std(0xffffff, { map: layer, roughness: 0.95 }), [Math.sin(a) * r, h / 2, -Math.cos(a) * r]).rotation.y = -a; }
    for (let i = 0; i < 40; i++) { const x = (q() - 0.5) * 30, z = -2 - q() * 26; if (Math.abs(x) < 2.5 && z > -4) continue; const b = makeBush(mulberry(i + 90), 0.3 + q() * 0.35, [0x6a7a3a, 0x7a8a42, 0x5a6a30][i % 3]); b.position.set(x, 0, z); DS.add(b); }
    for (let i = 0; i < 6; i++) { const y = new THREE.Group(); y.position.set((q() - 0.5) * 16, 0, -4 - q() * 12); DS.add(y); for (let j = 0; j < 14; j++) { const c = mesh(y, new THREE.ConeGeometry(0.04, 0.8, 4), std('#5a8a3a', { roughness: 0.7 }), [0, 0.35, 0]); c.rotation.set(Math.cos(j) * 0.7, j, Math.sin(j) * 0.7); } }
    for (let i = 0; i < 18; i++) mesh(DS, new THREE.DodecahedronGeometry(0.15 + q() * 0.4, 0), std('#c8784a', { roughness: 0.95 }), [(q() - 0.5) * 14, 0.05, 1 - q() * 14]); }
  const ROCK = v3(0, 0, 0);
  mesh(DS, new RoundedBoxGeometry(2.6, 0.55, 1.7, 4, 0.22), new THREE.MeshStandardMaterial({ color: '#d8885a', roughness: 0.95, flatShading: true }), [0, 0.22, 0]);
  const LZ = [[-0.85, 0.2, 0.3], [-0.4, -0.25, -0.1], [0.05, 0.25, 0.2], [0.5, -0.2, 0.0], [0.9, 0.15, 0.25], [0.25, 0.4, -0.5]].map(([x, z, yaw], i) => { const l = makeLizard({ size: 0.24, seed: i }); l.position.set(x, 0.5, z); l.rotation.y = Math.PI * 0.1 + yaw; DS.add(l); return l; });
  const tagNM = T('D', 'NEW MEXICO', 1.0, { bg: '#ff8a2a', px: 150 });
  const tagWhip = T('D', 'ALL FEMALE', 1.05, { bg: '#ff5fa2', px: 160, sub: 'A WHOLE SPECIES' });
  const tagZeroM = T('D', '0 MALES', 1.0, { bg: '#3a86ff', px: 170 });
  const tagNone = T('D', 'NONE.', 1.0, { bg: '#ff3b4e', px: 180 });
  function updD(t, cam) {
    const focus = [], fc = (name, p, root, a, b, need) => { if (t >= a && t < b) focus.push([name, p, root || null, need]); };
    LZ.forEach((l, i) => l.userData.pose(t + i * 0.7, { lift: t > 33.5 ? Math.max(0, Math.sin((t - 33.5) * 9 + i * 0.3)) : 0.15 * Math.max(0, Math.sin(t * 2.2 + i)), phase: i * 0.2 }));
    if (!window.__noTags) {
      showTag(tagNM, cam, t, 30.06, 30.9, 0.38, 0.9);
      showTag(tagWhip, cam, t, 31.62, 32.5, 0.36, 1.0);
      showTag(tagZeroM, cam, t, 32.72, 33.45, 0.38, 0.9);
      showTag(tagNone, cam, t, 33.56, J6, 0.38, 0.95);
    }
    fc('the lizards', d3(0, 0.6, 0.1), null, J5 + 0.2, J6 - 0.05);
    fc('a lizard', LZ[2].getWorldPosition(v3()).add(v3(0, 0.03, 0)), LZ[2], 31.0, 32.6);
    D_sun.target.position.set(0, 0, 0); D_sun.position.copy(D_sunDir).multiplyScalar(40);
    return { focus };
  }


  // =====================================================================================================================
  // L. a bright lab (2022): a white mouse in a clear box; the screen shows the single egg; she grows up; then her pups
  const LS = mk('L');
  SKY.L = new THREE.Mesh(new THREE.SphereGeometry(300, 16, 8), new THREE.MeshBasicMaterial({ color: '#e8e4fa', side: THREE.BackSide, fog: false })); SKY.L.renderOrder = -10; noOcclude(SKY.L); LS.add(SKY.L);
  FOG.L = null;
  LS.add(new THREE.HemisphereLight('#ffffff', '#b8b0d8', 1.15));
  const L_key = sun(LS, '#fff4e8', 1.8, 5, 30); L_key.position.set(2.5, 6, 4); L_key.target.position.set(0, 0.9, 0);
  { mesh(LS, new THREE.PlaneGeometry(12, 12).rotateX(-Math.PI / 2), std(0xffffff, { map: (() => { const t = tileTex('#b8c8e8', '#c8d6f0', 8); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t; })(), roughness: 0.3 }), [0, 0, -1], { cast: false });
    mesh(LS, new THREE.BoxGeometry(12, 3.4, 0.15), std('#b8a8f0', { roughness: 0.85 }), [0, 1.7, -5]); for (const s of [-1, 1]) mesh(LS, new THREE.BoxGeometry(0.15, 3.4, 12), std('#9fe0d0', { roughness: 0.85 }), [s * 5, 1.7, -1]);
    mesh(LS, new THREE.BoxGeometry(2.6, 0.06, 1.0), std('#2a3a5a', { roughness: 0.3 }), [0, 0.92, 0]); mesh(LS, new THREE.BoxGeometry(2.5, 0.88, 0.9), std('#ffffff', { roughness: 0.5 }), [0, 0.44, 0]);
    const sh = P.makeShelf(4, 1.4, 12, { color: '#ffffff' }); sh.position.set(0, 1.4, -4.85); LS.add(sh);
    const q = mulberry(5), gl = (c) => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.75, roughness: 0.1, emissive: c, emissiveIntensity: 0.2 });
    for (let i = 0; i < 9; i++) { const h = 0.1 + q() * 0.2; mesh(LS, new THREE.CylinderGeometry(0.035 + q() * 0.03, 0.045, h, 12), gl(['#3a86ff', '#ff5fa2', '#2ec4b6', '#ffd23f', '#8338ec'][i % 5]), [-1.2 + i * 0.12 + (i > 4 ? 1.4 : 0), 0.95 + h / 2, -0.32 + q() * 0.1], { cast: false }); }
    // the microscope
    const ms = new THREE.Group(); ms.position.set(-0.85, 0.95, 0.05); ms.rotation.y = 0.5; LS.add(ms); const mw = std('#f4f6fa', { roughness: 0.4 }), mk2 = std('#2a2e3a', { roughness: 0.4 });
    mesh(ms, new THREE.BoxGeometry(0.22, 0.04, 0.26), mw, [0, 0.02, 0]); mesh(ms, new THREE.BoxGeometry(0.06, 0.32, 0.06), mw, [0, 0.18, -0.09]); const tb = mesh(ms, new THREE.CylinderGeometry(0.03, 0.035, 0.24, 12), mk2, [0, 0.3, -0.02]); tb.rotation.x = 0.4; mesh(ms, new THREE.BoxGeometry(0.14, 0.02, 0.12), mk2, [0, 0.14, 0.02]); }
  // the clear box with bedding; the mouse; the nest; the pups
  const BOX = v3(0.15, 0.95, 0.05);
  { const acr = new THREE.MeshStandardMaterial({ color: '#e8f6ff', transparent: true, opacity: 0.18, roughness: 0.03, depthWrite: false, side: THREE.DoubleSide });
    const bx = mesh(LS, new THREE.BoxGeometry(0.7, 0.32, 0.46), acr, [BOX.x, BOX.y + 0.16, BOX.z], { cast: false }); noOcclude(bx); bx.renderOrder = 3;
    mesh(LS, new THREE.BoxGeometry(0.68, 0.04, 0.44), std('#f2d68a', { roughness: 1 }), [BOX.x, BOX.y + 0.02, BOX.z], { cast: false });
    const sh2 = P.texOf(128, 128, (g, w, h) => { g.fillStyle = '#f2d68a'; g.fillRect(0, 0, w, h); const r = mulberry(4); for (let i = 0; i < 300; i++) { g.fillStyle = r() > 0.5 ? '#e8c070' : '#fff0b8'; g.fillRect(r() * w, r() * h, 6, 2); } });
    mesh(LS, new THREE.SphereGeometry(0.11, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.2, 0.4, 1), std(0xffffff, { map: sh2, roughness: 1 }), [BOX.x + 0.18, BOX.y + 0.04, BOX.z - 0.05], { cast: false }); }
  const mouse = makeMouse(false); mouse.position.set(BOX.x - 0.12, BOX.y + 0.04, BOX.z + 0.02); mouse.rotation.y = 0.9; LS.add(mouse);
  const mpups = [0, 1, 2, 3, 4].map((i) => { const p = makeMouse(true); p.position.set(BOX.x + 0.13 + (i % 3) * 0.045, BOX.y + 0.075, BOX.z - 0.09 + Math.floor(i / 3) * 0.06); p.rotation.y = i * 1.3; LS.add(p); return p; });
  // the screen: the single egg
  const eggScr = document.createElement('canvas'); eggScr.width = 512; eggScr.height = 384; const eggT = new THREE.CanvasTexture(eggScr); eggT.colorSpace = THREE.SRGBColorSpace; let eggKey = '';
  const drawEgg = (k) => { const kk = k.toFixed(2); if (kk === eggKey) return; eggKey = kk; const g = eggScr.getContext('2d'); g.fillStyle = '#10142a'; g.fillRect(0, 0, 512, 384);
    const gr = g.createRadialGradient(256, 200, 10, 256, 200, 150); gr.addColorStop(0, '#ffe0f0'); gr.addColorStop(0.7, '#ffb8d8'); gr.addColorStop(1, '#ff8fb1'); g.fillStyle = gr; g.globalAlpha = 0.4 + 0.6 * k; g.beginPath(); g.arc(256, 200, 120 + 20 * k, 0, 7); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#c84a8a'; g.beginPath(); g.arc(236, 190, 34, 0, 7); g.fill(); g.globalAlpha = 1;
    eggT.needsUpdate = true; };
  drawEgg(0);
  { const mon = new THREE.Group(); mon.position.set(0.95, 0.95, -0.25); mon.rotation.y = -0.45; LS.add(mon); mesh(mon, new THREE.BoxGeometry(0.62, 0.48, 0.04), std('#1a1a20'), [0, 0.38, 0]); mesh(mon, new THREE.PlaneGeometry(0.58, 0.435), new THREE.MeshBasicMaterial({ map: eggT, toneMapped: false }), [0, 0.38, 0.021], { cast: false }); mesh(mon, new THREE.BoxGeometry(0.06, 0.16, 0.06), std('#1a1a20'), [0, 0.08, -0.02]); }
  const EGGSCR = l3(0.95, 1.33, -0.25);
  const tag2022 = T('L', '2022', 0.85, { bg: '#8338ec', px: 190, sub: 'A REAL EXPERIMENT' });
  const tagGene = T('L', 'GENE-EDITED IN A LAB', 1.1, { bg: '#2a3a5a', px: 96 });
  const tagEgg = T('L', '1 EGG. NO DAD.', 1.05, { bg: '#ff5fa2', px: 120 });
  const tagGrew = T('L', 'SHE GREW UP!', 1.0, { bg: '#2ec4b6', px: 130 });
  const tagBabies2 = T('L', '+ BABIES!', 0.95, { bg: '#ff8a2a', px: 160 });
  function updL(t, cam) {
    const focus = [], fc = (name, p, root, a, b, need) => { if (t >= a && t < b) focus.push([name, p, root || null, need]); };
    const g = 0.5 + 0.5 * smooth(ramp(t, 38.25, 38.95)); mouse.scale.setScalar(g); mouse.userData.head.rotation.y = 0.3 * Math.sin(t * 3); mouse.userData.head.rotation.x = 0.15 * Math.sin(t * 5.3);
    mouse.position.x = BOX.x - 0.12 + 0.04 * Math.sin(t * 0.8);
    mpups.forEach((p, i) => { const k = pop(t, 39.65 + i * 0.08, 0.3); p.visible = k > 0.01; p.scale.setScalar(Math.max(0.001, k)); });
    drawEgg(smooth(ramp(t, 36.9, 37.4)));
    pose('sci', t, { pos: v3(0.25, 0, -0.95), yaw: 0.15, look: t > 36.5 && t < 37.8 ? EGGSCR : BOX.clone().add(O.L), expr: EX([[0, 'smile'], [38.3, 'grin'], [39.7, 'shock'], [39.95, 'grin']], t), lean: 0.12,
      arms: { L: { target: l3(-0.05, 1.0, -0.42), grip: 0.3 }, R: { target: t > 36.5 && t < 37.8 ? l3(0.6, 1.2, -0.3) : l3(0.45, 1.0, -0.42), grip: 0.6 } } });
    if (!window.__noTags) {
      showTag(tag2022, cam, t, 34.38, 35.4, 0.36, 0.95);
      showTag(tagGene, cam, t, 35.58, 36.85, 0.38, 0.9);
      showTag(tagEgg, cam, t, 37.28, 38.15, 0.38, 0.9);
      showTag(tagGrew, cam, t, 38.25, 39.5, 0.38, 0.9);
      showTag(tagBabies2, cam, t, 39.65, J7, 0.38, 0.9);
    }
    fc('the scientist', headOf('sci'), H.sci.root, J6 + 0.2, 35.5);
    fc('the mouse', mouse.getWorldPosition(v3()).add(v3(0, 0.05, 0)), mouse, 35.9, 36.5);
    fc('the egg', EGGSCR, null, 37.0, 37.6);
    fc('the mouse', mouse.getWorldPosition(v3()).add(v3(0, 0.05, 0)), mouse, 38.1, 39.1);
    fc('the pups', mpups[1].getWorldPosition(v3()), mpups[1], 39.8, J7 - 0.05);
    L_key.position.set(2.5, 6, 4); L_key.target.position.set(0, 0.9, 0);
    return { focus };
  }

  // =====================================================================================================================
  // K. a jungle island: a Komodo dragon by her nest; the eggs hatch; every baby gets a "BOY" tag
  const KS = mk('K');
  const K_sunDir = v3(0.5, 0.55, 0.65).normalize();
  SKY.K = skyDome('#2a7ae0', '#8ad4ff', '#fff0c8', K_sunDir); noOcclude(SKY.K); KS.add(SKY.K);
  FOG.K = new THREE.Fog('#cfeaff', 50, 260);
  KS.add(new THREE.HemisphereLight('#e8f6ff', '#8a7a4a', 1.1));
  const K_sun = sun(KS, '#fff2d8', 3.2, 8, 80);
  { const st = sandTex(); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(30, 30); mesh(KS, new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), std(0xffffff, { map: st, roughness: 0.95 }), [0, 0, 0], { cast: false });
    mesh(KS, new THREE.PlaneGeometry(600, 300).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#1aa8c8', roughness: 0.15, metalness: 0.2 }), [0, 0.05, 160], { cast: false });
    const gt = grassTex('#4a9a3a', 31); gt.repeat.set(30, 30); mesh(KS, new THREE.PlaneGeometry(300, 140).rotateX(-Math.PI / 2), std(0xffffff, { map: gt, roughness: 0.95 }), [0, 0.02, -78], { cast: false });
    const q = mulberry(61);
    for (let i = 0; i < 22; i++) { const p = makePalm(mulberry(i + 3), 0.9 + q() * 0.6); p.position.set((q() - 0.5) * 50, 0, -8 - q() * 26); KS.add(p); }
    for (let i = 0; i < 30; i++) { const b = makeBush(mulberry(i + 30), 0.6 + q() * 0.8, [0x2f8a36, 0x3f9a2a, 0x2a7a46][i % 3]); b.position.set((q() - 0.5) * 40, 0, -6 - q() * 20); KS.add(b); }
    for (let i = 0; i < 6; i++) { const h = 30 + q() * 40; mesh(KS, new THREE.ConeGeometry(30 + q() * 20, h, 9), std(['#3a8a3a', '#4a9a4a', '#2f7a46'][i % 3], { roughness: 0.95, flatShading: true }), [-120 + i * 48 + q() * 10, h / 2, -110 - q() * 40]); } }
  const NEST = v3(0, 0, 0);
  mesh(KS, new THREE.SphereGeometry(1.0, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.3, 0.28, 1.1), std('#e8c890', { roughness: 1 }), [0, 0, 0], { cast: false });
  const EGGP = [[-0.45, 0.2], [-0.05, 0.42], [0.38, 0.22], [0.42, -0.2], [0.0, -0.32], [-0.4, -0.15]];
  const eggs = EGGP.map(([x, z], i) => { const e = makeEgg(0.075); e.position.set(x, 0.17 + (0.24 - Math.hypot(x, z) * 0.25) * 0.4, z); e.rotation.y = i; KS.add(e); return e; });
  const komodo = makeLizard({ size: 1.05, kind: 'komodo', body: '#7a6a58', stripe: '#5a4a3a', tail: null, girth: 2.1, seed: 9 }); komodo.position.set(2.6, 0.0, -1.3); komodo.rotation.y = -1.107; KS.add(komodo);
  const babies = EGGP.map(([x, z], i) => { const b = makeLizard({ size: 0.26, kind: 'hatch', body: '#3a3420', stripe: '#ffd23f', tail: null, girth: 1.5, seed: 30 + i }); KS.add(b); return { b, x, z, i }; });
  const boyTags = babies.map((_, i) => T('K', 'BOY', 0.6, { bg: '#3a86ff', px: 190 }));
  const tagTwist = T('K', 'THE TWIST', 1.0, { bg: '#8338ec', px: 150 });
  const tagKomodo = T('K', 'KOMODO DRAGON', 1.05, { bg: '#2ec4b6', px: 120 });
  const tagNoDad2 = T('K', 'NO DAD NEEDED', 1.0, { bg: '#ff8a2a', px: 120 });
  const tagBoys = T('K', '100% BOYS', 1.1, { bg: '#3a86ff', px: 160 });
  function updK(t, cam) {
    const focus = [], fc = (name, p, root, a, b, need) => { if (t >= a && t < b) focus.push([name, p, root || null, need]); };
    komodo.userData.pose(t, { flick: Math.max(0, Math.sin((t - 40.2) * 3.2)) ** 3, lift: 0.25 });
    eggs.forEach((e, i) => e.userData.crack(ramp(t, 42.7 + i * 0.09, 43.05 + i * 0.09)));
    babies.forEach(({ b, x, z, i }) => { const k = pop(t, 42.95 + i * 0.09, 0.3), u = smooth(ramp(t, 43.1 + i * 0.09, 44.4)); b.visible = k > 0.01; b.scale.setScalar(Math.max(0.001, k));
      const dir = v3(x * 0.5, 0, 1).normalize(); b.position.set(x + dir.x * 0.75 * u, 0.2 - 0.12 * u + (0.24 - Math.hypot(x, z) * 0.25) * 0.4 * (1 - u), z + dir.z * 0.45 * u); b.rotation.y = Math.atan2(dir.x, dir.z); b.userData.pose(t + i, { walk: u > 0 && u < 1 ? 1 : 0, phase: t * 2 + i, lift: 0.2 }); });
    if (!window.__noTags) {
      showTag(tagTwist, cam, t, 40.68, 41.5, 0.38, 0.9);
      showTag(tagKomodo, cam, t, 41.86, 42.4, 0.38, 0.9);
      showTag(tagNoDad2, cam, t, 42.43, 43.15, 0.38, 0.9);
      babies.forEach(({ b }, i) => pinTag(boyTags[i], cam, b.getWorldPosition(v3()).add(v3(0, 0.22, 0)), t, 43.26 + i * 0.1, 43.95, 0.8));
      showTag(tagBoys, cam, t, 43.96, J8, 0.38, 1.0);
    }
    fc('the dragon', komodo.userData.head.getWorldPosition(v3()), komodo, J7 + 0.2, 42.0);
    fc('the eggs', k3(0, 0.42, 0), null, 42.5, 43.2);
    fc('the babies', k3(0.1, 0.25, 0.3), null, 43.3, J8 - 0.05);
    K_sun.target.position.set(0, 0, 0); K_sun.position.copy(K_sunDir).multiplyScalar(40);
    return { focus };
  }


  // =====================================================================================================================
  const hideAll = () => { for (const k in H) H[k].root.visible = false; TAGS.forEach((o) => { o.visible = false; }); };
  for (const k in HOME) SETS[HOME[k]].add(H[k].root);

  // ---------------------------------------------------------------- camera
  // keys [t, pos, look, fov, roll (deg)]
  const KEYS = [
    // ---- S: your street; the men POOF; the empty street; "Including me!" and you POOF too
    [0.0, s3(1.25, 1.55, 7.4), s3(0.0, 1.05, 0.0), 50, 0],
    [0.7, s3(1.05, 1.5, 6.8), s3(0.05, 1.08, 0.1), 49, -1],
    [1.5, s3(0.55, 1.6, 6.7), s3(0.2, 1.2, 0.0), 54, 0],
    [2.35, s3(-2.6, 2.4, 8.6), s3(0.0, 1.0, -0.8), 54, -3],
    [3.4, s3(-4.0, 2.7, 6.8), s3(0.6, 1.0, -1.2), 54, 2],
    [4.3, s3(2.2, 1.75, 3.9), s3(0.3, 1.45, 0.5), 44, 0],
    [4.95, s3(1.6, 1.68, 2.9), s3(0.35, 1.32, 0.55), 42, 0],
    [J1 - 0.01, s3(1.35, 1.6, 2.5), s3(0.4, 1.12, 0.55), 42, -2],
    // ---- W: the waiting room; relax; fine; reveal the rows; "But down there?" dive at the floor
    [J1 + 0.01, w3(2.3, 1.45, 1.9), w3(1.5, 1.2, -0.05), 46, 2],
    [6.1, w3(2.0, 1.4, 1.7), w3(1.5, 1.25, 0.0), 44, 0],
    [7.0, w3(1.2, 1.6, 2.3), w3(1.3, 1.15, -0.3), 48, -1],
    [7.65, w3(0.4, 3.2, 4.4), w3(0.2, 0.7, -3.0), 58, 0],
    [8.15, w3(1.0, 2.6, 2.8), w3(1.6, 0.9, 0.3), 54, 2],
    [J2 - 0.01, w3(1.9, 1.25, 1.7), w3(2.1, 0.0, 1.0), 58, 0],
    // ---- E: down there at dusk: the airport; the empty cockpit; the board
    [J2 + 0.01, e3(30, 60, 75), e3(0, 2, 2), 56, 3],
    [9.75, e3(16, 22, 48), e3(0, 3, 6), 54, 0],
    [10.4, e3(7, 6.5, 28), e3(0, 4.0, 11), 50, -1],
    [11.4, e3(5.5, 5.4, 25.5), e3(0.5, 4.3, 13), 48, 1],
    [12.2, e3(2.5, 6.0, 27.5), e3(6.5, 5.2, 15.5), 50, 0],
    [12.6, e3(4, 9, 26), e3(30, 4, 0), 56, -2],
    // ---- the prison: over the cutaway block; doors swing open; down the corridor
    [13.15, e3(50, 26, -6), e3(70, 0.5, -30), 56, -3],
    [14.0, e3(64, 12, -21), e3(70, 0.6, -30), 52, 0],
    [14.85, e3(64.5, 7.5, -25.5), e3(70, 0.8, -30.3), 50, 1],
    [15.5, e3(64.0, 5.6, -27.8), e3(69.5, 0.5, -30), 50, 0],
    // ---- the city: lights go out block by block; down to the pole and the ladder
    [16.1, e3(72, 14, -24), e3(120, 12, -20), 56, 2],
    [16.6, e3(108, 26, 18), e3(150, 14, -34), 54, 0],
    [17.5, e3(128, 22, 24), e3(152, 12, -30), 52, -1],
    [18.15, e3(146, 9, 20), e3(154, 3, -1), 52, 0],
    [18.8, e3(150.8, 3.2, 9.5), e3(154, 2.4, -1.3), 50, 1],
    [19.8, e3(157.6, 2.7, 8.2), e3(154, 2.0, -1.2), 48, 0],
    [J3 - 0.01, e3(158.5, 3.4, 6.2), e3(154, 2.8, -1.5), 50, -1],
    // ---- W again: babies? impossible? WRONG. Into the screen: PLAN B
    [J3 + 0.01, w3(2.6, 1.5, 2.2), w3(1.5, 1.2, -0.05), 48, -2],
    [21.9, w3(2.1, 1.4, 1.75), w3(1.5, 1.25, 0.0), 44, 0],
    [22.8, w3(1.8, 1.4, 1.15), w3(1.5, 1.25, 0.0), 40, 0],
    [23.2, w3(2.5, 1.5, 0.6), w3(1.5, 1.25, 0.05), 44, 0],
    [23.6, w3(2.65, 1.75, -0.45), w3(1.15, 1.6, 0.0), 47, 0],
    [24.05, w3(2.4, 2.0, -1.4), w3(0.0, 2.4, 3.0), 50, 1],
    [24.4, w3(0.6, 2.4, -0.6), w3(0.0, 3.0, 5.2), 56, 0],
    [J4 - 0.01, w3(0.2, 2.7, 1.2), w3(0.0, 3.05, 5.2), 52, 0],
    // ---- A: the aquarium tunnel; the shark glides over; her pups
    [J4 + 0.01, a3(0.3, 1.4, 3.5), a3(-0.3, 2.6, -8), 52, 0],
    [26.4, a3(0.1, 1.5, 2.2), a3(-0.5, 3.0, -7.5), 52, 1],
    [27.7, a3(-0.2, 1.6, 1.2), a3(-0.6, 3.2, -5.2), 50, 0],
    [28.7, a3(-0.4, 1.6, 0.6), a3(-0.4, 3.3, -6.0), 50, -1],
    [J5 - 0.01, a3(-0.6, 1.7, 0.1), a3(-0.5, 3.4, -5.0), 52, 0],
    // ---- D: the desert rock of whiptails
    [J5 + 0.01, d3(1.9, 1.3, 3.2), d3(0, 0.55, 0), 40, 2],
    [30.9, d3(0.9, 0.95, 2.0), d3(0, 0.55, 0), 38, 0],
    [31.7, d3(0.35, 0.8, 1.0), d3(0.05, 0.55, 0.2), 34, -1],
    [32.7, d3(-0.6, 0.85, 1.3), d3(0.1, 0.55, 0.1), 38, 0],
    [33.5, d3(-1.0, 1.2, 2.4), d3(0, 0.55, 0), 44, 1],
    [J6 - 0.01, d3(-0.8, 1.6, 3.4), d3(0, 0.5, 0), 50, 0],
    // ---- L: the lab; the mouse; the egg; she grows up; her pups
    [J6 + 0.01, l3(-0.6, 1.75, 2.6), l3(0.2, 1.3, -0.5), 46, 2],
    [35.4, l3(-0.3, 1.5, 1.9), l3(0.2, 1.15, -0.3), 44, 0],
    [36.3, l3(-0.05, 1.25, 0.95), l3(0.05, 1.02, 0.05), 38, 0],
    [37.3, l3(0.05, 1.45, 1.35), l3(0.8, 1.42, -0.2), 46, -1],
    [38.2, l3(0.0, 1.3, 0.9), l3(0.0, 1.03, 0.06), 38, 0],
    [39.6, l3(0.2, 1.32, 0.95), l3(0.2, 1.02, 0.0), 42, 1],
    [J7 - 0.01, l3(0.4, 1.6, 1.2), l3(0.2, 1.0, -0.05), 42, 0],
    // ---- K: the Komodo island; the eggs hatch; BOY, BOY, BOY
    [J7 + 0.01, k3(5.5, 2.2, 4.5), k3(1.4, 0.5, -0.6), 48, 2],
    [41.5, k3(3.9, 1.3, 2.4), k3(2.0, 0.45, -1.0), 44, 0],
    [42.4, k3(2.4, 1.3, 1.9), k3(0.6, 0.3, -0.2), 44, -1],
    [43.0, k3(1.0, 0.75, 1.9), k3(0, 0.2, 0), 46, 0],
    [43.7, k3(0.4, 1.15, 2.3), k3(0.05, 0.1, 0.65), 52, 1],
    [J8 - 0.01, k3(0.25, 1.25, 2.7), k3(0.0, 0.1, 0.85), 54, 0],
    // ---- W: NOW SERVING: your number; you jump up, wave, POOF
    [J8 + 0.01, w3(2.0, 1.5, 2.0), w3(1.5, 1.3, 0.0), 48, -2],
    [45.0, w3(1.0, 2.0, 2.4), w3(1.2, 1.6, 0.3), 50, 0],
    [45.7, w3(2.2, 1.7, 2.1), w3(1.53, 1.5, 0.2), 46, 1],
    [J9 - 0.01, w3(2.0, 1.65, 1.6), w3(1.53, 1.2, 0.2), 44, 0],
  ];
  const LK = [
    // ---- the end (S): you POOF back home, coffee in hand; the camera settles into frame 1
    [J9 - DUR, s3(0.2, 1.65, 4.2), s3(0.3, 1.25, 0.45), 46, 2],
    [-0.3, s3(0.95, 1.57, 6.5), s3(0.05, 1.08, 0.1), 49, 0],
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
  // energy: a quick zoom punch on each hit, a shake on the impacts
  const HITS = [1.46, 2.92, 4.21, 5.0, 6.07, 8.61, 9.73, 10.53, 13.12, 14.0, 14.82, 15.57, 16.32, 18.02, 20.56, 21.12, 22.8, 24.53, 25.51, 26.59, 27.71, 28.76, 31.62, 32.72, 33.56, 34.38, 36.34, 37.28, 38.25, 39.65, 40.68, 41.86, 43.26, 43.96, 45.5];
  const LHITS = [J9 - DUR + 0.05];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const shake = (t) => { const k = Math.max(...[[1.46, 0.18], [5.0, 0.15], [14.82, 0.15], [22.8, 0.15], [43.96, 0.15]].map(([a, d]) => (t > a ? Math.exp(-(t - a) / d) : 0))); return v3(Math.sin(t * 91) * 0.05 * k, Math.sin(t * 77 + 1) * 0.04 * k, 0); };
  const setOf = (t) => (t < J1 ? 'S' : t < J2 ? 'W' : t < J3 ? 'E' : t < J4 ? 'W' : t < J5 ? 'A' : t < J6 ? 'D' : t < J7 ? 'L' : t < J8 ? 'K' : t < J9 ? 'W' : 'S');
  function camRaw(t) {
    if (t < J9) { const c = camKeys(segKeys(t), t); c.fov *= 1 - 0.08 * punch(t, HITS); c.pos.add(shake(t)); return c; }
    const lc = t - DUR; const c = camKeys(LK, lc); c.fov *= 1 - 0.08 * punch(lc, LHITS); return c;
  }

  function update(t, camera) {
    const S = setOf(t);
    for (const k in SETS) SETS[k].visible = k === S;
    scene.fog = FOG[S] || null;
    hideAll();
    camera.updateMatrixWorld(true);
    SKY[S].position.copy(camera.position).sub(O[S]);
    const r = S === 'W' ? updW(t, camera) : S === 'E' ? updE(t, camera) : S === 'A' ? updA(t, camera) : S === 'D' ? updD(t, camera) : S === 'L' ? updL(t, camera) : S === 'K' ? updK(t, camera) : updS(t, camera, t >= J9 ? t - DUR : undefined);
    return { subjects: [], focus: r.focus };
  }

  scene.updateMatrixWorld(true);
  const EXPO = { S: 0.9, W: 0.74, E: 1.0, A: 0.95, D: 0.88, L: 0.82, K: 0.9 };
  const BLOOM = { W: [0.97, 0.15, 0.4], E: [0.8, 0.45, 0.5], A: [0.85, 0.35, 0.6], L: [0.95, 0.2, 0.4] };
  const GRADE = { S: { sat: 1.2, con: 1.06, gain: [1.03, 1.0, 0.97] }, W: { sat: 1.1, con: 1.04, gain: [0.99, 1.0, 1.02] }, E: { sat: 1.2, con: 1.08, gain: [1.02, 0.98, 1.02] }, A: { sat: 1.15, con: 1.05, gain: [0.96, 1.0, 1.04] },
    D: { sat: 1.18, con: 1.06, gain: [1.04, 1.0, 0.95] }, L: { sat: 1.12, con: 1.04, gain: [1.0, 1.0, 1.02] }, K: { sat: 1.2, con: 1.06, gain: [1.01, 1.0, 0.98] } };
  return {
    scene, camRaw, update,
    exposure: (t) => EXPO[setOf(t)],
    bloom: (t) => (setOf(t) === 'E' && t > 12.9 && t < 16.0 ? [0.95, 0.2, 0.4] : BLOOM[setOf(t)] || [0.88, 0.3, 0.5]), vignette: 0.24,
    title: { lines: ['WHAT IF EVERY', 'MAN DISAPPEARED?'], hi: ['MAN', 'DISAPPEARED?'], hold: 2.0, out: 0.4 },
    cta: { lines: ['WHAT SHOULD WE', 'TRY NEXT? 👇'], t0: 45.3, t1: DUR - 0.3 },
    hilite: new Set(['MAN', 'EARTH', 'VANISHED', 'FOUR', 'BILLION', 'GONE', 'ME', 'RELAX', 'FINE', 'WAITING', 'ROOM', 'DOWN', 'PLANES', 'STOP', '19', '20', 'PILOTS', 'MEN', 'PRISONS', '94', 'EMPTY', 'OVERNIGHT', 'POWER', 'CUT', 'AMERICA', '97', '100', 'ELECTRICIANS', 'BABIES', 'IMPOSSIBLE', 'WRONG', 'NATURE', 'PLAN', 'B', '2016', 'SHARK', 'LEONIE', 'MALE', 'MEXICO', 'LIZARD', 'MALES', 'NONE', '2022', 'MOUSE', 'SINGLE', 'EGG', 'GREW', 'TWIST', 'KOMODO', 'DRAGON', 'BOYS', 'HUG', 'DAD', 'TOMORROW']),
    grade: (t) => GRADE[setOf(t)],
  };
}
