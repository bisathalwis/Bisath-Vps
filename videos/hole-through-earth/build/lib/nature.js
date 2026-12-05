// Scenery that makes the worlds colourful and real: grass, flowers, poppies, trees, palms, mud-brick houses, a tiled dome,
// clouds, and normal maps for ground surfaces. Everything is deterministic (seeded).
import * as THREE from 'three';
import { mulberry, canvasTex, std, mesh, noOcclude } from './core.js';

// ---------------------------------------------------------------- normal maps from a drawn height field
export function normalTex(size, drawHeight, { strength = 2.0, repeat = null } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); drawHeight(g, size, size);
  const src = g.getImageData(0, 0, size, size).data;
  const out = g.createImageData(size, size), o = out.data;
  const H = (x, y) => src[(((y + size) % size) * size + ((x + size) % size)) * 4] / 255;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
    o[i] = (-dx / l * 0.5 + 0.5) * 255; o[i + 1] = (dy / l * 0.5 + 0.5) * 255; o[i + 2] = (1 / l * 0.5 + 0.5) * 255; o[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (repeat) t.repeat.set(repeat[0], repeat[1]); t.anisotropy = 8;
  return t;
}
export const bumpy = (seed, blobs = 900, rmax = 10) => (g, w, h) => {
  const r = mulberry(seed); g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < blobs; i++) { const x = r() * w, y = r() * h, rr = 1 + r() * rmax; const gr = g.createRadialGradient(x, y, 0, x, y, rr); const v = r() > 0.5 ? 255 : 0; gr.addColorStop(0, `rgba(${v},${v},${v},0.35)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
};
export const ripples = (seed) => (g, w, h) => {
  const r = mulberry(seed); g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++) { const v = 128 + 70 * Math.sin(y * 0.19 + Math.sin(y * 0.031) * 3) ; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, w, 1); }
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() > 0.5 ? 255 : 0},0,0,0.1)`; g.fillRect(r() * w, r() * h, 3, 3); }
};

// ---------------------------------------------------------------- grass tufts (crossed alpha cards, instanced)
function bladeTex() {
  const r = mulberry(5);
  return canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const x = 10 + r() * (w - 20), top = h * (0.05 + r() * 0.45), bend = (r() - 0.5) * 50, wid = 3 + r() * 5;
      const gr = g.createLinearGradient(0, h, 0, top); gr.addColorStop(0, '#2e4a1c'); gr.addColorStop(1, r() > 0.3 ? '#9cc25a' : '#c9d27a');
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - wid, h); g.quadraticCurveTo(x + bend * 0.3, (h + top) / 2, x + bend, top); g.quadraticCurveTo(x + bend * 0.3 + wid * 0.3, (h + top) / 2, x + wid, h); g.fill();
    }
  });
}
let _blade = null;
export function makeGrass(n, place, { height = 0.32, width = 0.42, colors = [0xffffff], seed = 1 } = {}) {
  _blade = _blade || bladeTex();
  const a = new THREE.PlaneGeometry(width, height); a.translate(0, height / 2, 0);
  const b = a.clone().rotateY(Math.PI / 2), c = a.clone().rotateY(Math.PI / 4);
  const geo = mergeGeos([a, b, c]);
  const mat = new THREE.MeshStandardMaterial({ map: _blade, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9 });
  const im = new THREE.InstancedMesh(geo, mat, n);
  const q = mulberry(seed), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), col = new THREE.Color();
  let k = 0;
  for (let tries = 0; k < n && tries < n * 30; tries++) {
    const p = place(q); if (!p) continue;
    P.set(p[0], 0, p[1]); Q.setFromEuler(new THREE.Euler(0, q() * 6.28, 0)); const s = 0.6 + q() * 0.9; S.set(s, s * (0.7 + q() * 0.7), s);
    M.compose(P, Q, S); im.setMatrixAt(k, M); col.setHex(colors[Math.floor(q() * colors.length)]).offsetHSL(0, 0, (q() - 0.5) * 0.12); im.setColorAt(k, col); k++;
  }
  im.count = k; im.castShadow = false; im.receiveShadow = true; noOcclude(im);
  return im;
}
function mergeGeos(list) {
  const pos = [], nor = [], uv = [], idx = []; let off = 0;
  for (const g of list) {
    const gi = g.index ? g : g;
    pos.push(...gi.attributes.position.array); nor.push(...gi.attributes.normal.array); uv.push(...gi.attributes.uv.array);
    for (const i of gi.index.array) idx.push(i + off); off += gi.attributes.position.count;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  return geo;
}

// ---------------------------------------------------------------- flowers and poppies (instanced heads on short stems)
function petalTex(kind) {
  return canvasTex(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const n = kind === 'poppy' ? 4 : 6;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; g.save(); g.translate(64, 64); g.rotate(a); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(0, -30, kind === 'poppy' ? 30 : 16, 32, 0, 0, 7); g.fill(); g.restore(); }
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 60); gr.addColorStop(0, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = kind === 'poppy' ? '#1a1010' : '#f2c230'; g.beginPath(); g.arc(64, 64, kind === 'poppy' ? 13 : 11, 0, 7); g.fill();
  });
}
export function makeFlowers(n, place, { colors, kind = 'daisy', size = 0.09, stem = 0.28, seed = 3 } = {}) {
  const head = new THREE.CircleGeometry(size, 12).rotateX(-Math.PI / 2); head.translate(0, stem, 0);
  const st = new THREE.CylinderGeometry(0.006, 0.008, stem, 4); st.translate(0, stem / 2, 0);
  const hm = new THREE.InstancedMesh(head, new THREE.MeshStandardMaterial({ map: petalTex(kind), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6, emissive: 0x000000 }), n);
  const sm = new THREE.InstancedMesh(st, new THREE.MeshStandardMaterial({ color: 0x3f6a26, roughness: 0.9 }), n);
  const q = mulberry(seed), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), col = new THREE.Color();
  let k = 0;
  for (let tries = 0; k < n && tries < n * 30; tries++) {
    const p = place(q); if (!p) continue;
    P.set(p[0], 0, p[1]); Q.setFromEuler(new THREE.Euler((q() - 0.5) * 0.5, q() * 6.28, (q() - 0.5) * 0.5)); const s = 0.7 + q() * 0.6; S.set(s, s * (0.8 + q() * 0.6), s);
    M.compose(P, Q, S); hm.setMatrixAt(k, M); sm.setMatrixAt(k, M); col.setHex(colors[Math.floor(q() * colors.length)]); hm.setColorAt(k, col); k++;
  }
  hm.count = sm.count = k;
  for (const m of [hm, sm]) { m.castShadow = false; m.receiveShadow = true; noOcclude(m); }
  const grp = new THREE.Group(); grp.add(hm, sm); return grp;
}

// ---------------------------------------------------------------- foliage trees
function leafTex(base, seed) {
  const r = mulberry(seed), c0 = new THREE.Color(base);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#' + c0.getHexString(); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) { const c = c0.clone().offsetHSL((r() - 0.5) * 0.04, (r() - 0.5) * 0.2, (r() - 0.5) * 0.26); g.fillStyle = '#' + c.getHexString(); g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 5, 2 + r() * 3, r() * 3, 0, 7); g.fill(); }
  });
}
function blobGeo(r, seed) {
  const geo = new THREE.IcosahedronGeometry(r, 3), p = geo.attributes.position, q = mulberry(seed);
  const ph = [q() * 6, q() * 6, q() * 6];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + 0.13 * Math.sin(x * 4 / r + ph[0]) * Math.sin(z * 4 / r + ph[1]) + 0.08 * Math.sin(y * 7 / r + ph[2]) + (q() - 0.5) * 0.06; p.setXYZ(i, x * k, y * k * 0.9, z * k); }
  geo.computeVertexNormals(); return geo;
}
const LEAFN = normalTexLazy();
function normalTexLazy() { let t = null; return () => (t = t || normalTex(256, bumpy(61, 1400, 7), { strength: 3.5 })); }
const leafMats = new Map();
function leafMat(color) {
  if (!leafMats.has(color)) leafMats.set(color, std(0xffffff, { map: leafTex(color, color & 255), normalMap: LEAFN(), normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.85 }));
  return leafMats.get(color);
}
export function makeTree(q, s = 1, color = 0x4a7a2c) {
  const T = new THREE.Group();
  const bark = std(0x5a4430, { roughness: 1 });
  mesh(T, new THREE.CylinderGeometry(0.14 * s, 0.3 * s, 3.4 * s, 10), bark, [0, 1.7 * s, 0]);
  for (let k = 0; k < 3; k++) { const br = mesh(T, new THREE.CylinderGeometry(0.05 * s, 0.11 * s, 1.6 * s, 7), bark, [(q() - 0.5) * 0.6 * s, 2.9 * s, (q() - 0.5) * 0.6 * s]); br.rotation.z = (q() - 0.5) * 1.4; br.rotation.x = (q() - 0.5) * 1.0; }
  const lm = leafMat(color);
  for (let i = 0; i < 9; i++) { const r = (0.9 + q() * 0.8) * s; mesh(T, blobGeo(r, Math.floor(q() * 1e6)), lm, [(q() - 0.5) * 2.4 * s, (3.4 + q() * 2.4) * s, (q() - 0.5) * 2.4 * s]); }
  return T;
}
export function makeBush(q, s = 1, color = 0x3f6e26) {
  const T = new THREE.Group(); const lm = leafMat(color);
  for (let i = 0; i < 4; i++) { const r = (0.45 + q() * 0.35) * s; mesh(T, blobGeo(r, Math.floor(q() * 1e6)), lm, [(q() - 0.5) * 1.2 * s, r * 0.7, (q() - 0.5) * 1.0 * s]); }
  return T;
}

// ---------------------------------------------------------------- date palm
function frondTex() {
  return canvasTex(128, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#6a7a30'; g.lineWidth = 5; g.beginPath(); g.moveTo(64, h); g.lineTo(64, 0); g.stroke();
    for (let y = 20; y < h; y += 9) { const L = 56 * Math.sin((y / h) * Math.PI) + 6; for (const s of [-1, 1]) { g.strokeStyle = y % 2 ? '#5f8a2a' : '#7aa23a'; g.lineWidth = 4; g.beginPath(); g.moveTo(64, y); g.lineTo(64 + s * L, y - 16); g.stroke(); } }
  });
}
let _frond = null;
export function makePalm(q, s = 1) {
  _frond = _frond || frondTex();
  const P = new THREE.Group();
  const trunkM = std(0xffffff, { map: canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#7a6046'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 14) { g.fillStyle = '#5a4430'; g.fillRect(0, y, w, 5); g.fillStyle = '#8f7456'; g.fillRect(0, y + 5, w, 3); } }), roughness: 1 });
  const H = (6 + q() * 3) * s, lean = (q() - 0.5) * 0.25;
  let top = new THREE.Vector3();
  for (let k = 0; k < 6; k++) { const y0 = (k / 6) * H, seg = H / 6; const m = mesh(P, new THREE.CylinderGeometry(0.2 * s, 0.24 * s, seg * 1.02, 9), trunkM, [lean * y0 * y0 * 0.04, y0 + seg / 2, 0]); m.rotation.z = -lean * y0 * 0.08; top.set(lean * H * H * 0.04, H, 0); }
  const fm = new THREE.MeshStandardMaterial({ map: _frond, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 });
  for (let i = 0; i < 14; i++) {
    const L = (2.4 + q() * 0.8) * s, geo = new THREE.PlaneGeometry(0.9 * s, L, 1, 8); geo.translate(0, L / 2, 0);
    const p = geo.attributes.position; for (let j = 0; j < p.count; j++) { const v = p.getY(j) / L; p.setZ(j, -v * v * L * 0.55); } geo.computeVertexNormals();
    const f = mesh(P, geo, fm, [top.x, top.y, top.z], { cast: true }); f.rotation.set(-0.5 - q() * 0.5, (i / 14) * Math.PI * 2 + q() * 0.3, 0, 'YXZ');
  }
  for (let k = 0; k < 3; k++) mesh(P, new THREE.SphereGeometry(0.16 * s, 8, 6), std(0xb0642a), [top.x + (q() - 0.5) * 0.4, top.y - 0.3, top.z + (q() - 0.5) * 0.4]);
  return P;
}

// ---------------------------------------------------------------- mud-brick village + a tiled dome
export function plasterTex(base, seed) {
  const r = mulberry(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,240,210' : '90,60,30'},${0.05 + r() * 0.07})`; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 40, 6 + r() * 20, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(0,0,0,${0.06 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); }
  });
}
export function makeHouse(q, { w = 5, d = 4, h = 3, base = '#c89a66', door = 0x2a6a9a } = {}) {
  const Hs = new THREE.Group();
  const m = std(0xffffff, { map: plasterTex(base, Math.floor(q() * 999)), roughness: 0.95 });
  mesh(Hs, new THREE.BoxGeometry(w, h, d), m, [0, h / 2, 0]);
  mesh(Hs, new THREE.BoxGeometry(w + 0.2, 0.35, d + 0.2), m, [0, h + 0.17, 0]);
  mesh(Hs, new THREE.BoxGeometry(0.9, 1.8, 0.06), std(door, { roughness: 0.6 }), [(q() - 0.5) * (w - 2), 0.9, d / 2 + 0.03], { cast: false });
  for (let k = 0; k < 2; k++) mesh(Hs, new THREE.BoxGeometry(0.6, 0.6, 0.06), std(0x2a2018), [(k ? 1 : -1) * w * 0.3, h * 0.62, d / 2 + 0.03], { cast: false });
  for (let k = 0; k < 4; k++) { const b = mesh(Hs, new THREE.CylinderGeometry(0.06, 0.06, 0.6, 6).rotateX(Math.PI / 2), std(0x6a4a2a), [-w / 2 + 0.5 + k * (w - 1) / 3, h - 0.25, d / 2 + 0.2]); void b; }
  return Hs;
}
function tileTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#1f8fa0'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { g.fillStyle = (x + y) % 64 ? '#2aa6b8' : '#178090'; g.beginPath(); g.arc(x + 16, y + 16, 11, 0, 7); g.fill(); g.fillStyle = '#e8d890'; g.beginPath(); g.arc(x + 16, y + 16, 4, 0, 7); g.fill(); }
  }, { repeat: [6, 3] });
}
export function makeDome(q) {
  const D = new THREE.Group();
  const wall = std(0xffffff, { map: plasterTex('#d2b48a', 77), roughness: 0.9 });
  mesh(D, new THREE.CylinderGeometry(6, 6.4, 7, 24), wall, [0, 3.5, 0]);
  mesh(D, new THREE.CylinderGeometry(5.2, 5.6, 2, 24), std(0xffffff, { map: tileTex(), roughness: 0.4 }), [0, 8, 0]);
  const dome = mesh(D, new THREE.SphereGeometry(5.3, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), std(0xffffff, { map: tileTex(), roughness: 0.25, metalness: 0.1 }), [0, 9, 0]); dome.scale.y = 1.25;
  mesh(D, new THREE.ConeGeometry(0.25, 1.4, 8), std(0xd8b850, { metalness: 0.8, roughness: 0.3 }), [0, 16.3, 0]);
  for (const s of [-1, 1]) { mesh(D, new THREE.CylinderGeometry(0.8, 0.9, 16, 14), wall, [s * 8.5, 8, 0]); mesh(D, new THREE.CylinderGeometry(1.0, 1.0, 1.4, 14), std(0xffffff, { map: tileTex(), roughness: 0.4 }), [s * 8.5, 13, 0]); mesh(D, new THREE.SphereGeometry(0.85, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0xffffff, { map: tileTex(), roughness: 0.3 }), [s * 8.5, 16, 0]); }
  void q;
  return D;
}

// ---------------------------------------------------------------- clouds: big soft cards far away
function cloudCard(seed) {
  const r = mulberry(seed);
  return canvasTex(512, 256, (g, w, h) => {
    for (let i = 0; i < 90; i++) {
      const x = w * (0.12 + r() * 0.76), y = h * (0.4 + r() * 0.35) - Math.sin(((x / w) - 0.12) / 0.76 * Math.PI) * h * 0.18, rad = 24 + r() * 60;
      const gr = g.createRadialGradient(x, y - rad * 0.35, 0, x, y, rad);
      gr.addColorStop(0, 'rgba(255,255,255,0.7)'); gr.addColorStop(0.55, 'rgba(236,238,244,0.35)'); gr.addColorStop(1, 'rgba(200,206,220,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }
    const sh = g.createLinearGradient(0, 0, 0, h); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(120,130,150,0.35)');
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = sh; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
  });
}
export function makeClouds(n, seed = 7) {
  const grp = new THREE.Group(), q = mulberry(seed), mats = [];
  const texs = [0, 1, 2, 3].map((k) => cloudCard(seed * 10 + k));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + q() * 0.3, d = 1100 + q() * 700, y = 160 + q() * 340;
    const mat = new THREE.MeshBasicMaterial({ map: texs[i % 4], transparent: true, depthWrite: false, fog: false, opacity: 0.85 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), mat);
    const s = 260 + q() * 320; m.scale.set(s, s, 1); m.position.set(Math.cos(a) * d, y, Math.sin(a) * d); m.lookAt(0, y * 0.6, 0);
    m.renderOrder = -1; noOcclude(m); grp.add(m); mats.push(mat);
  }
  grp.userData.mats = mats;
  return grp;
}
