// Set dressing: the props that make a place look lived-in and real (house rule: no empty sets).
// Everything static is merged per material (a "batch") so hundreds of props cost only a few draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, clamp, smooth, mesh, std, mulberry, canvasTex } from '../core.js';
import { surfaceMat, concreteMaps } from '../realworld.js';
import { phMat } from '../ph.js';
import { makeCar } from '../city.js';

// ---------------------------------------------------------------- batching
export class Batch {
  constructor() { this.parts = new Map(); this.M = new THREE.Matrix4(); this.stack = []; }
  push(x = 0, y = 0, z = 0, ry = 0, s = 1) { this.stack.push(this.M.clone()); this.M.multiply(new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), v3(s, s, s))); return this; }
  pop() { this.M = this.stack.pop(); return this; }
  geo(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const L = new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), v3(1, 1, 1));
    g.applyMatrix4(this.M.clone().multiply(L));
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(g);
    return this;
  }
  box(w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0) { return this.geo(new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz); }
  cyl(r1, r2, h, mat, x, y, z, seg = 12, rx = 0, ry = 0, rz = 0) { return this.geo(new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y, z, rx, ry, rz); }
  sph(r, mat, x, y, z, sx = 1, sy = 1, sz = 1) { const g = new THREE.SphereGeometry(r, 14, 10); g.scale(sx, sy, sz); return this.geo(g, mat, x, y, z); }
  plane(w, h, mat, x, y, z, rx = 0, ry = 0, rz = 0) { return this.geo(new THREE.PlaneGeometry(w, h), mat, x, y, z, rx, ry, rz); }
  build(parent, { cast = true, noOcclude = true } = {}) {
    const out = [];
    for (const [mat, list] of this.parts) {
      const m = new THREE.Mesh(mergeGeometries(list), mat);
      m.castShadow = cast && !mat.transparent; m.receiveShadow = true; m.userData.noOcclude = noOcclude; m.userData.dressing = true;
      parent.add(m); out.push(m);
    }
    this.parts.clear();
    return out;
  }
}

// ---------------------------------------------------------------- shared materials
const MAT = {};
function mats() {
  if (MAT.ok) return MAT;
  const s = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
  Object.assign(MAT, {
    ok: true,
    pole: s('#2c3a34', { roughness: 0.45, metalness: 0.6 }),
    steel: s('#8a8e92', { roughness: 0.35, metalness: 0.85 }),
    dark: s('#24272a', { roughness: 0.5, metalness: 0.5 }),
    black: s('#141516', { roughness: 0.4, metalness: 0.4 }),
    binG: s('#2e4a3a', { roughness: 0.5, metalness: 0.4 }),
    red: s('#a8281e', { roughness: 0.45, metalness: 0.2 }),
    yellow: s('#d8b020', { roughness: 0.5 }),
    wood: s('#6e4c2e', { roughness: 0.8 }),
    soil: s('#2e241a', { roughness: 1 }),
    conc: s('#9c9a94', { roughness: 0.9 }),
    white: s('#e8e6e0', { roughness: 0.5 }),
    rubber: s('#1a1a1a', { roughness: 0.9 }),
    blue: s('#2a4a7a', { roughness: 0.5, metalness: 0.3 }),
    orange: s('#d8742a', { roughness: 0.6 }),
    tank: s('#6a5038', { roughness: 0.85 }),
    lamp: new THREE.MeshStandardMaterial({ color: '#f4efe2', emissive: '#ffd9a0', emissiveIntensity: 0, roughness: 0.3 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#9ab0bc', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.32, depthWrite: false, envMapIntensity: 1.6 }),
    paint: new THREE.MeshStandardMaterial({ color: '#ecebe4', roughness: 0.7, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }),
    stain: new THREE.MeshStandardMaterial({ color: '#1c1c1e', roughness: 0.3, transparent: true, opacity: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }),
  });
  return MAT;
}

// an atlas of generic shop signs (plain words, no brands) and shop interiors
const SIGNS = ['CAFE', 'BAKERY', 'BOOKS', 'PHARMACY', 'FLOWERS', 'DELI', 'LAUNDRY', 'HARDWARE', 'PIZZA', 'MARKET', 'SHOES', 'BARBER', 'NOODLES', 'TOYS', 'OPTICIAN', 'GROCERY'];
const SIGNC = [['#1e3a2a', '#f4e8c8'], ['#6a1e1e', '#ffffff'], ['#1a2a4a', '#f0d890'], ['#ffffff', '#1a6a3a'], ['#3a1a3a', '#f8d8e8'], ['#e8d8b0', '#4a2a1a'], ['#2a6a8a', '#ffffff'], ['#2a2a2a', '#e8a830']];
let _signT = null, _shopT = null;
function signTex() {
  if (_signT) return _signT;
  _signT = canvasTex(1024, 1024, (g) => {
    for (let i = 0; i < 16; i++) {
      const [bg, fg] = SIGNC[i % SIGNC.length]; g.fillStyle = bg; g.fillRect(0, i * 64, 1024, 64);
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 4; g.strokeRect(2, i * 64 + 2, 1020, 60);
      g.fillStyle = fg; g.font = '800 40px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(SIGNS[i], 512, i * 64 + 34);
    }
  }, { srgb: true });
  return _signT;
}
function shopTex() {   // 4 rows of warm-lit shop interiors seen through glass: shelves, goods, a counter, hanging lamps
  if (_shopT) return _shopT;
  const r = mulberry(77);
  _shopT = canvasTex(1024, 1024, (g) => {
    for (let k = 0; k < 4; k++) {
      const y0 = k * 256;
      const gr = g.createLinearGradient(0, y0, 0, y0 + 256); gr.addColorStop(0, '#3a3026'); gr.addColorStop(0.5, '#6a5a44'); gr.addColorStop(1, '#2a221a');
      g.fillStyle = gr; g.fillRect(0, y0, 1024, 256);
      for (let s = 0; s < 6; s++) {       // shelves with goods
        const x = 20 + s * 170; g.fillStyle = '#2a2018'; g.fillRect(x, y0 + 40, 140, 190);
        for (let row = 0; row < 4; row++) { g.fillStyle = '#4a3a2a'; g.fillRect(x, y0 + 70 + row * 42, 140, 5); for (let i = 0; i < 9; i++) { g.fillStyle = `hsl(${Math.floor(r() * 360)},${30 + r() * 40}%,${35 + r() * 30}%)`; const h = 14 + r() * 20; g.fillRect(x + 4 + i * 15, y0 + 70 + row * 42 - h, 11, h); } }
      }
      g.fillStyle = '#1e1812'; g.fillRect(0, y0 + 200, 1024, 56);                 // counter / floor
      for (let i = 0; i < 5; i++) { const x = 100 + i * 200; const lg = g.createRadialGradient(x, y0 + 20, 2, x, y0 + 20, 90); lg.addColorStop(0, 'rgba(255,230,180,0.95)'); lg.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = lg; g.fillRect(x - 90, y0, 180, 120); }
    }
  }, { srgb: true });
  return _shopT;
}
const rowUV = (geo, row, rows) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, (rows - 1 - row + uv.getY(i)) / rows); return geo; };

// ---------------------------------------------------------------- street furniture (local frame: +z points to the road)
export function lampPost(B) { const M = mats(); B.cyl(0.13, 0.16, 0.5, M.pole, 0, 0.25, 0, 10).cyl(0.06, 0.08, 6.4, M.pole, 0, 3.4, 0, 10).box(0.08, 0.08, 1.4, M.pole, 0, 6.55, 0.62).box(0.34, 0.12, 0.62, M.pole, 0, 6.5, 1.3).box(0.28, 0.03, 0.54, M.lamp, 0, 6.43, 1.3); }
export function bin(B) { const M = mats(); B.cyl(0.27, 0.24, 0.9, M.binG, 0, 0.45, 0, 14).cyl(0.29, 0.29, 0.06, M.dark, 0, 0.92, 0, 14).cyl(0.03, 0.03, 0.9, M.dark, 0.3, 0.45, 0, 6); }
export function hydrant(B) { const M = mats(); B.cyl(0.13, 0.15, 0.55, M.red, 0, 0.28, 0, 12).sph(0.13, M.red, 0, 0.58, 0).cyl(0.05, 0.05, 0.36, M.red, 0, 0.38, 0, 8, 0, 0, Math.PI / 2).cyl(0.06, 0.06, 0.1, M.steel, 0, 0.71, 0, 6); }
export function bench(B) { const M = mats(); for (let i = 0; i < 3; i++) B.box(1.8, 0.04, 0.12, M.wood, 0, 0.46, -0.16 + i * 0.15); for (let i = 0; i < 2; i++) B.box(1.8, 0.1, 0.03, M.wood, 0, 0.62 + i * 0.14, -0.26, -0.15); for (const x of [-0.75, 0.75]) B.box(0.05, 0.46, 0.5, M.black, x, 0.23, 0).box(0.05, 0.4, 0.05, M.black, x, 0.66, -0.26); }
export function newsBoxes(B) { const M = mats(); [M.blue, M.red, M.yellow].forEach((m, i) => { B.box(0.48, 1.0, 0.42, m, -0.55 + i * 0.55, 0.5, 0).box(0.38, 0.3, 0.01, M.glass, -0.55 + i * 0.55, 0.82, 0.215); }); }
export function bikeRack(B, r) {
  const M = mats();
  for (let i = 0; i < 3; i++) B.geo(new THREE.TorusGeometry(0.36, 0.025, 6, 16, Math.PI), M.steel, -0.8 + i * 0.8, 0.02, 0);
  for (let i = 0; i < 2; i++) {   // a bicycle: two wheels, a frame, bars, a seat
    const x = -0.4 + i * 0.8, c = [M.red, M.blue, M.dark][Math.floor(r() * 3)];
    for (const z of [-0.52, 0.52]) B.geo(new THREE.TorusGeometry(0.33, 0.025, 6, 22), M.rubber, x, 0.35, z, 0, Math.PI / 2, 0);
    B.cyl(0.02, 0.02, 1.05, c, x, 0.52, 0, 6, Math.PI / 2 - 0.1).cyl(0.02, 0.02, 0.55, c, x, 0.55, -0.12, 6, 0.5).cyl(0.02, 0.02, 0.5, M.black, x, 0.88, 0.45, 6, 0, 0, Math.PI / 2).box(0.08, 0.04, 0.22, M.black, x, 0.85, -0.3);
  }
}
export function planter(B, r) { const M = mats(); B.box(1.4, 0.55, 0.6, M.conc, 0, 0.28, 0).box(1.3, 0.05, 0.5, M.soil, 0, 0.54, 0); const leaf = new THREE.MeshStandardMaterial({ color: '#4a6a2a', roughness: 0.9 }); MAT.leaf ||= leaf; for (let i = 0; i < 5; i++) B.sph(0.18 + r() * 0.08, MAT.leaf, -0.5 + i * 0.25, 0.68, (r() - 0.5) * 0.2, 1, 0.8, 1); }
export function busShelter(B) { const M = mats(); for (const x of [-1.6, 1.6]) for (const z of [-0.6, 0.6]) B.cyl(0.04, 0.04, 2.5, M.steel, x, 1.25, z, 8); B.box(3.6, 0.08, 1.6, M.dark, 0, 2.54, 0).box(3.2, 2.0, 0.02, M.glass, 0, 1.3, -0.6).box(0.02, 2.0, 1.1, M.glass, -1.6, 1.3, 0).box(2.4, 0.05, 0.35, M.wood, 0, 0.5, -0.38).box(1.0, 1.6, 0.06, M.white, 1.1, 1.3, -0.62); }
export function bollard(B) { const M = mats(); B.cyl(0.09, 0.1, 0.9, M.dark, 0, 0.45, 0, 10).cyl(0.1, 0.1, 0.06, M.yellow, 0, 0.8, 0, 10); }
export function meter(B) { const M = mats(); B.cyl(0.035, 0.035, 1.1, M.dark, 0, 0.55, 0, 8).box(0.2, 0.3, 0.14, M.steel, 0, 1.25, 0); }
export function streetSign(B, r) { const M = mats(); B.cyl(0.04, 0.04, 3, M.steel, 0, 1.5, 0, 8); if (r() < 0.5) B.geo(new THREE.CylinderGeometry(0.32, 0.32, 0.02, 8), M.red, 0, 2.6, 0.03, Math.PI / 2, 0, Math.PI / 8); else B.box(0.5, 0.5, 0.02, M.blue, 0, 2.6, 0.03); }

// ---------------------------------------------------------------- the crossing (city set C): sidewalks, shops, cars, rooftops
export function dressCity(g, X, { seed = 9, keepClear = [] } = {}) {
  const M = mats(); const r = mulberry(seed); const B = new Batch();
  const clear = (x, z, rad = 1.6) => keepClear.every(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) > cr + rad);
  const lampsAt = [];
  // the four corners x the two roads: strips of sidewalk 7..11.5 m from the road centre line
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const along of ['x', 'z']) {
    const P = (d, off) => (along === 'x' ? [sx * d, sz * off] : [sx * off, sz * d]);
    const face = along === 'x' ? (sz > 0 ? Math.PI : 0) : (sx > 0 ? -Math.PI / 2 : Math.PI / 2);   // local +z faces the road
    const put = (fn, d, off, rot = 0, ...a) => { const [x, z] = P(d, off); if (!clear(x, z)) return; B.push(x, 0.15, z, face + rot); fn(B, ...a); B.pop(); };
    for (let d = 16; d < 84; d += 16) { put(lampPost, d, 7.55); const [x, z] = P(d, 7.55); lampsAt.push([x, z]); put(bin, d + 1.6, 7.75); }
    for (let d = 20; d < 84; d += 8) if (d % 16 !== 0) { const [x, z] = P(d, 8.4); if (clear(x, z, 2)) { B.push(x, 0.15, z).box(1.3, 0.04, 1.3, M.soil, 0, 0.01, 0).box(1.34, 0.03, 0.06, M.dark, 0, 0.02, 0.65).box(1.34, 0.03, 0.06, M.dark, 0, 0.02, -0.65).pop(); TREES.push([x, 0.15, z, 0.85 + r() * 0.35]); } }
    put(hydrant, 26 + r() * 4, 7.5); put(bench, 30 + r() * 6, 10.7, Math.PI); put(newsBoxes, 38, 10.85, Math.PI); put(bikeRack, 48, 10.55, Math.PI, r);
    put(planter, 60, 10.8, Math.PI, r); put(planter, 63, 10.8, Math.PI, r); put(streetSign, 13.5, 7.6, 0, r);
    for (let d = 42; d < 80; d += 6) put(meter, d, 7.45);
    if ((sx + sz + (along === 'x' ? 1 : 0)) % 2 === 0) put(busShelter, 70, 9.9, Math.PI);
    // bollards at the corner
    for (let i = 0; i < 4; i++) put(bollard, 11.6 + i * 1.3, 7.35);
  }
  // road paint beyond the crossing: dashed centre lines, solid edge lines, plus manholes, patches and stains
  const dash = new THREE.PlaneGeometry(3, 0.14).rotateX(-Math.PI / 2), edge = new THREE.PlaneGeometry(70, 0.12).rotateX(-Math.PI / 2);
  for (const s of [-1, 1]) {
    for (let d = 22; d < 110; d += 6) { B.geo(dash, M.paint, s * d, 0.006, 0); B.geo(dash, M.paint, 0, 0.006, s * d, 0, Math.PI / 2, 0); }
    for (const e of [-6.6, 6.6]) { B.geo(edge, M.paint, s * 55, 0.006, e); B.geo(edge, M.paint, e, 0.006, s * 55, 0, Math.PI / 2, 0); }
  }
  for (let i = 0; i < 26; i++) { const along = r() < 0.5, d = (r() < 0.5 ? -1 : 1) * (14 + r() * 80), o = (r() - 0.5) * 11; const [x, z] = along ? [d, o] : [o, d]; B.geo(new THREE.CircleGeometry(0.35 + r() * 1.3, 10).rotateX(-Math.PI / 2), M.stain, x, 0.005, z, 0, r() * 6, 0); }
  for (const [x, z] of [[18, 2], [-24, -2.2], [2.5, 26], [-2, -33], [44, -1.5], [-3, 52]]) B.cyl(0.32, 0.32, 0.02, M.dark, x, 0.008, z, 18);
  // shop fronts + awnings + signs on the ground floor facing the road; fire escapes; rooftop clutter
  const shopM = new THREE.MeshStandardMaterial({ map: shopTex(), emissiveMap: shopTex(), emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.4 });
  const signM = new THREE.MeshStandardMaterial({ map: signTex(), roughness: 0.6 });
  const awnM = [['#2a5a3a', '#e8e0c8'], ['#8a2a2a', '#f0e8d8'], ['#2a3a6a', '#e8e4d8'], ['#c89a3a', '#f4ecd8']].map(([a, b]) => new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? a : b; x.fillRect(i * 8, 0, 8, 64); } }, { srgb: true }), roughness: 0.85, side: THREE.DoubleSide }));
  let si = Math.floor(r() * 16);
  for (const b of X.blocks) {
    const bb = new THREE.Box3().setFromObject(b); const c = bb.getCenter(v3()); const sz = bb.getSize(v3());
    const fronts = [];
    if (Math.abs(Math.abs(c.z) - sz.z / 2 - 11.5) < 0.8 && Math.abs(c.x) < 90) fronts.push(['z', Math.sign(c.z)]);
    if (Math.abs(Math.abs(c.x) - sz.x / 2 - 11.5) < 0.8 && Math.abs(c.z) < 90) fronts.push(['x', Math.sign(c.x)]);
    for (const [ax, sgn] of fronts) {
      const w = ax === 'z' ? sz.x : sz.z;
      const fx = ax === 'z' ? c.x : sgn * 11.5, fz = ax === 'z' ? sgn * 11.5 : c.z;
      const rot = ax === 'z' ? (sgn > 0 ? Math.PI : 0) : (sgn > 0 ? -Math.PI / 2 : Math.PI / 2);
      B.push(fx, 0.15, fz, rot);
      const n = Math.max(1, Math.floor(w / 6));
      for (let k = 0; k < n; k++) {
        const u = -w / 2 + (k + 0.5) * (w / n), sw = w / n - 0.5;
        B.geo(rowUV(new THREE.PlaneGeometry(sw, 3.1), (si + k) % 4, 4), shopM, u, 1.75, 0.04);
        B.box(sw, 3.1, 0.02, M.glass, u, 1.75, 0.08);
        for (const e of [-sw / 2, sw / 2]) B.box(0.12, 3.3, 0.14, M.black, u + e, 1.75, 0.08);
        B.box(sw, 0.3, 0.16, M.black, u, 0.3, 0.08);
        B.geo(rowUV(new THREE.PlaneGeometry(Math.min(sw - 0.2, 4.2), 0.55), (si + k) % 16, 16), signM, u, 3.85, 0.1);
        B.geo(new THREE.PlaneGeometry(sw, 1.3), awnM[(si + k) % 4], u, 3.25, 0.62, -1.0, 0, 0);
      }
      si += n;
      // a fire escape on tall flats (black steel landings + stairs every floor)
      if (sz.y > 24 && (si % 3 === 0)) { const u = (r() - 0.5) * (w - 6); for (let f = 2; f < Math.min(9, sz.y / 3.4 - 1); f++) { const y = f * 3.4 + 0.2; B.box(3.2, 0.06, 1.0, M.black, u, y, 0.55).box(3.2, 0.04, 0.03, M.black, u, y + 0.95, 1.05).box(0.04, 3.4, 0.04, M.black, u - 1.6, y - 1.7, 1.03).box(2.6, 0.05, 0.5, M.black, u + 0.2, y - 1.7, 0.6, 0, 0, 0.9); } }
      B.pop();
    }
    // rooftop: AC units, a water tank on legs, vents, an antenna
    const top = bb.max.y; const rr = mulberry(Math.floor(c.x * 13 + c.z * 7));
    B.push(c.x, top, c.z);
    for (let i = 0; i < 2 + Math.floor(rr() * 3); i++) B.box(1.2 + rr(), 0.9, 1.0, M.steel, (rr() - 0.5) * (sz.x - 3), 0.45, (rr() - 0.5) * (sz.z - 3));
    if (rr() < 0.55) { const x = (rr() - 0.5) * (sz.x - 5), z = (rr() - 0.5) * (sz.z - 5); for (const [a, b2] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) B.cyl(0.06, 0.06, 2.2, M.dark, x + a, 1.1, z + b2, 6); B.cyl(1.4, 1.4, 2.8, M.tank, x, 3.6, z, 16).geo(new THREE.ConeGeometry(1.5, 0.9, 16), M.dark, x, 5.45, z); }
    if (rr() < 0.4) B.cyl(0.03, 0.05, 5, M.steel, (rr() - 0.5) * 4, 2.5, (rr() - 0.5) * 4, 6);
    B.pop();
  }
  const meshes = B.build(g);
  // street trees (instanced, they grow as the city ages)
  const trunk = new THREE.CylinderGeometry(0.1, 0.16, 3.6, 8).translate(0, 1.8, 0);
  const crown = mergeGeometries([0, 1, 2, 3, 4].map((i) => { const q = new THREE.IcosahedronGeometry(1.1 + (i % 2) * 0.3, 1); q.translate(Math.cos(i * 1.3) * 0.8, 3.9 + (i % 3) * 0.5, Math.sin(i * 1.3) * 0.8); q.deleteAttribute('uv'); return q.toNonIndexed(); }));
  const TI = new THREE.InstancedMesh(trunk, new THREE.MeshStandardMaterial({ color: '#4a3a2c', roughness: 0.9 }), TREES.length);
  const CI = new THREE.InstancedMesh(crown, new THREE.MeshStandardMaterial({ color: '#557a34', roughness: 0.85 }), TREES.length);
  const col = new THREE.Color(); TREES.forEach((_, i) => { col.setHSL(0.23 + r() * 0.06, 0.38, 0.3 + r() * 0.08); CI.setColorAt(i, col); });
  for (const m of [TI, CI]) { m.castShadow = true; m.receiveShadow = true; m.userData.noOcclude = true; g.add(m); }
  const trees = TREES.splice(0);
  const setAge = (age, cam) => { const Mx = new THREE.Matrix4(); trees.forEach(([x, y, z, s], i) => { const k = (cam && Math.hypot(cam.x - x, cam.z - z) < 7 ? 0.0001 : 1) * s * (1 + 1.6 * smooth(clamp(age / 0.9, 0, 1))); Mx.compose(v3(x, y, z), new THREE.Quaternion(), v3(k, k, k)); TI.setMatrixAt(i, Mx); CI.setMatrixAt(i, Mx); }); TI.instanceMatrix.needsUpdate = CI.instanceMatrix.needsUpdate = true; if (CI.instanceColor) CI.instanceColor.needsUpdate = true; };
  setAge(0);
  // parked cars along both kerbs (left behind)
  const paints = ['#8a1c1c', '#1c2a4a', '#c8c8cc', '#2a2a2c', '#4a5a3a', '#d8d0b8', '#5a6a7a', '#7a4a1a', '#e8e8e4', '#3a3a4a'];
  const parked = [];
  for (const s of [-1, 1]) for (const along of ['x', 'z']) for (let i = 0; i < 6; i++) {
    if (r() < 0.25) continue;
    const d = 20 + i * 7 + r() * 1.5; const side = r() < 0.5 ? -1 : 1;
    const [x, z] = along === 'x' ? [s * d, side * 5.6] : [side * 5.6, s * d];
    if (!clear(x, z, 3)) continue;
    const c = makeCar({ paint: paints[Math.floor(r() * paints.length)], seed: 200 + parked.length }); c.position.set(x, 0, z);
    c.rotation.y = along === 'x' ? (side > 0 ? Math.PI : 0) : (side > 0 ? -Math.PI / 2 : Math.PI / 2); c.rotation.y += (r() - 0.5) * 0.05; g.add(c); parked.push(c);
  }
  return {
    meshes, parked,
    update(age, { night = 0, power = 1, cam = null } = {}) {
      setAge(age, cam);
      M.lamp.emissiveIntensity = night * power * (age < 0.05 ? 1 : 0) * 6;
      shopM.emissiveIntensity = (age < 0.05 ? 0.55 + night * 0.9 : 0.05) * power;
      M.glass.opacity = age < 0.3 ? 0.32 : 0.12;
      for (const c of parked) { c.visible = age < 0.9; c.userData.paint && (c.userData.paint.roughness = 0.35 + age); }
    },
  };
}
const TREES = [];

// ---------------------------------------------------------------- a real subway station (platform, columns, a train, lights; water rises in the track bed)
export function makeStationInterior() {
  const g = new THREE.Group(); const M = mats(); const B = new Batch(); const r = mulberry(31);
  const tile = new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#e4e0d2'; x.fillRect(0, 0, w, h); for (let j = 0; j < 32; j++) for (let i = 0; i < 16; i++) { const v = 220 + Math.floor(Math.random() * 18); x.fillStyle = `rgb(${v},${v - 4},${v - 16})`; x.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30, 14); } x.fillStyle = '#2a5a6a'; x.fillRect(0, 300, w, 24); x.fillStyle = 'rgba(60,40,20,0.25)'; for (let i = 0; i < 30; i++) x.fillRect(Math.random() * w, 330 + Math.random() * 150, 3, 40 + Math.random() * 120); }, { srgb: true }), roughness: 0.35 });
  tile.map.wrapS = tile.map.wrapT = THREE.RepeatWrapping; tile.map.repeat.set(14, 1);
  const floorM = phMat('concrete_floor_02', [30, 3], { color: '#b0aca4' }) || surfaceMat(concreteMaps(10, false), { color: '#8a8882' });
  const ceil = std('#5a5c5e', { roughness: 0.9 });
  const L = 70;
  // platform (top y = 0), z 1.2 .. 7.2; track bed y = -1.3, z -2.6 .. 1.2; tiled walls at z -2.8 and 7.4; ceiling 4.4
  const plat = mesh(g, new THREE.BoxGeometry(L, 1.3, 6), floorM, [0, -0.65, 4.2]); plat.userData.ground = true;
  mesh(g, new THREE.BoxGeometry(L, 0.2, 4), std('#3a342c', { roughness: 1 }), [0, -1.4, -0.7]);
  mesh(g, new THREE.BoxGeometry(L, 6, 0.2), tile, [0, 1.6, -2.8]); mesh(g, new THREE.BoxGeometry(L, 6, 0.2), tile, [0, 1.6, 7.4]);
  mesh(g, new THREE.BoxGeometry(L, 0.2, 10.4), ceil, [0, 4.5, 2.3], { cast: false });
  for (const x of [-L / 2, L / 2]) mesh(g, new THREE.BoxGeometry(0.2, 6, 10.4), x < 0 ? std('#0a0a0c') : tile, [x, 1.6, 2.3]);
  B.box(L, 0.02, 0.6, M.yellow, 0, 0.005, 1.5);                                         // the yellow edge strip
  for (let i = 0; i < 46; i++) B.box(0.22, 0.12, 2.4, M.wood, -L / 2 + 1 + i * 1.5, -1.24, -0.7);   // sleepers
  for (const z of [-1.42, 0.02]) B.box(L, 0.14, 0.08, M.steel, 0, -1.12, z);              // rails
  B.box(L, 0.1, 0.25, M.dark, 0, -1.0, -2.35);                                            // third rail cover
  for (let x = -30; x <= 30; x += 6) { B.box(0.6, 4.4, 0.6, M.white, x, 2.2, 4.4).box(0.64, 0.4, 0.64, M.dark, x, 0.2, 4.4); }   // columns
  for (let x = -33; x <= 33; x += 3) for (const z of [2.2, 5.6]) B.box(1.3, 0.06, 0.18, M.lamp, x, 4.36, z).box(1.36, 0.1, 0.24, M.dark, x, 4.42, z);   // strip lights
  for (const x of [-21, -9, 3, 15]) { B.push(x, 0, 6.6, Math.PI); bench(B); B.pop(); B.push(x + 2.2, 0, 6.8); bin(B); B.pop(); }
  // posters on the walls (generic art: mountains, sea, a city at night), a clock, station signs, a map
  const art = canvasTex(1024, 512, (x) => { const P = [['#f4b860', '#e0603a', '#3a2a4a'], ['#8ad0e8', '#2a7aa0', '#e8e0c0'], ['#1a1a3a', '#e8c040', '#4a4a7a'], ['#c8e0a0', '#4a8a3a', '#f4f0e0']]; P.forEach((c, i) => { const ox = (i % 2) * 512, oy = Math.floor(i / 2) * 256; const gr = x.createLinearGradient(0, oy, 0, oy + 256); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[2]); x.fillStyle = gr; x.fillRect(ox, oy, 512, 256); x.fillStyle = c[1]; x.beginPath(); x.moveTo(ox, oy + 256); x.lineTo(ox + 150, oy + 90); x.lineTo(ox + 280, oy + 190); x.lineTo(ox + 400, oy + 60); x.lineTo(ox + 512, oy + 256); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 10; x.strokeRect(ox + 5, oy + 5, 502, 246); }); }, { srgb: true });
  const artM = new THREE.MeshStandardMaterial({ map: art, roughness: 0.5 });
  for (let i = 0; i < 10; i++) { const q = new THREE.PlaneGeometry(2.4, 1.2); const uv = q.attributes.uv; const k = i % 4; for (let j = 0; j < uv.count; j++) uv.setXY(j, (uv.getX(j) + (k % 2)) / 2, (uv.getY(j) + (1 - Math.floor(k / 2))) / 2); B.geo(q, artM, -27 + i * 6, 1.9, 7.28, 0, Math.PI, 0); B.geo(q, artM, -24 + i * 6, 1.2, -2.68); }
  const signM = new THREE.MeshStandardMaterial({ map: canvasTex(512, 128, (x, w, h) => { x.fillStyle = '#101214'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '900 64px Inter'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('CENTRAL', w / 2, h / 2 + 4); }, { srgb: true }), roughness: 0.5 });
  for (const x of [-25, -5, 15]) B.box(3.2, 0.8, 0.06, signM, x, 2.9, 7.25, 0, Math.PI, 0).box(3.2, 0.8, 0.06, signM, x + 4, 2.4, -2.66);
  B.cyl(0.32, 0.32, 0.08, M.white, 2, 3.4, 4.0, 20, Math.PI / 2).cyl(0.34, 0.34, 0.06, M.black, 2, 3.4, 3.98, 20, Math.PI / 2).box(0.04, 0.5, 0.04, M.dark, 2, 3.95, 4.4);
  // the stairs up to the street at the right end, turnstiles in front of them
  for (let i = 0; i < 16; i++) B.box(3.4, 0.18, 0.32, M.conc, 26 + i * 0.32, 0.09 + i * 0.18, 6.0);
  for (let i = 0; i < 4; i++) B.box(0.25, 1.0, 1.0, M.steel, 19 + i * 0.9, 0.5, 5.6).box(0.6, 0.04, 0.04, M.steel, 19.4 + i * 0.9, 0.85, 5.3);
  // litter on the platform: a newspaper, a cup, a backpack left behind
  B.plane(0.5, 0.35, M.white, -6, 0.006, 3.2, -Math.PI / 2, 0, 0.5).cyl(0.04, 0.03, 0.11, M.white, -12, 0.055, 2.6, 10).box(0.32, 0.42, 0.18, M.blue, 7, 0.21, 6.8);
  // the pump alcove at the left end: three pumps, pipes up the wall
  for (let i = 0; i < 3; i++) { const x = -30 + i * 2.4; B.cyl(0.55, 0.55, 1.2, new THREE.MeshStandardMaterial({ color: '#2a5a9a', roughness: 0.4, metalness: 0.5 }), x, 0.6, 6.4, 20).cyl(0.1, 0.1, 4.0, M.steel, x + 0.6, 2.4, 6.9, 10); }
  // a stopped train (left half): carriages with windows, doors, a lit interior
  const train = new THREE.Group(); train.position.set(-14, -1.0, -0.7); g.add(train);
  const body = new THREE.MeshStandardMaterial({ color: '#b8bcc0', roughness: 0.35, metalness: 0.7 });
  const winT = canvasTex(512, 64, (x, w, h) => { x.fillStyle = '#c0c4c8'; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { x.fillStyle = i % 3 === 1 ? '#3a4044' : '#f8eed4'; x.fillRect(10 + i * 63, 10, 52, 44); } }, { srgb: true });
  const winM = new THREE.MeshStandardMaterial({ map: winT, emissiveMap: winT, emissive: '#ffffff', emissiveIntensity: 0.25, roughness: 0.3, metalness: 0.4 });
  mesh(train, new THREE.BoxGeometry(36, 2.8, 2.7), [body, body, body, body, winM, winM], [0, 1.6, 0]);
  mesh(train, new THREE.BoxGeometry(36.2, 0.2, 2.6), M.dark, [0, 0.2, 0]); mesh(train, new THREE.BoxGeometry(36, 0.08, 2.72), std('#2a5a8a'), [0, 1.0, 0]);
  B.build(g);
  // water in the track bed: rises from the sleepers (0) up over the platform (1). It reads as WATER: teal, glossy,
  // with a current (foam streaks scrolling down the tunnel), water pouring down the stairs and through ceiling cracks,
  // splash rings where it lands, and litter riding the current (user, 15 Dec 2026: "station not flooding, we cant see that").
  const flowT = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#7a8e8a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const yy = Math.random() * h, xx = Math.random() * w, l = 30 + Math.random() * 160; x.strokeStyle = `rgba(235,245,240,${0.15 + Math.random() * 0.45})`; x.lineWidth = 1 + Math.random() * 3; x.beginPath(); x.moveTo(xx, yy); x.bezierCurveTo(xx + l * 0.3, yy + 4, xx + l * 0.6, yy - 4, xx + l, yy); x.stroke(); } }, { srgb: true });
  flowT.wrapS = flowT.wrapT = THREE.RepeatWrapping; flowT.repeat.set(9, 1.4);
  const waterM = new THREE.MeshPhysicalMaterial({ color: '#2f7c86', map: flowT, roughness: 0.06, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.9, depthWrite: false, emissive: '#0e3a40', emissiveIntensity: 0.35 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(L, 10.2, 140, 20).rotateX(-Math.PI / 2), waterM);
  water.position.set(0, -1.2, 2.3); water.userData.noOcclude = true; g.add(water);
  const wpos = water.geometry.attributes.position, wbase = Float32Array.from(wpos.array);
  // falling water: down the stairs (a sheet over the steps) and three ceiling leaks over the open tracks
  const fallT = canvasTex(128, 512, (x, w, h) => { x.fillStyle = 'rgba(200,230,232,0.25)'; x.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { const xx = Math.random() * w; x.fillStyle = `rgba(245,252,252,${0.3 + Math.random() * 0.6})`; x.fillRect(xx, Math.random() * h, 1 + Math.random() * 3, 40 + Math.random() * 160); } }, { srgb: true });
  fallT.wrapS = fallT.wrapT = THREE.RepeatWrapping;
  const fallM = new THREE.MeshBasicMaterial({ map: fallT, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
  const stairT = fallT.clone(); stairT.center.set(0.5, 0.5); stairT.rotation = Math.PI / 2; stairT.repeat.set(1, 2); stairT.needsUpdate = true;
  const stairFall = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 3.2).rotateX(-Math.PI / 2).rotateZ(Math.atan2(2.8, 5.1)), new THREE.MeshBasicMaterial({ map: stairT, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
  stairFall.position.set(28.55, 1.62, 6.0); stairFall.userData.noOcclude = true; g.add(stairFall);
  const leaks = [[7, 0.2], [13.5, -1.4], [20, 0.6]].map(([x, z]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1, 1, 1), fallM.clone()); m.material.map = fallT.clone(); m.material.map.needsUpdate = true; m.position.set(x, 0, z); m.userData.noOcclude = true; g.add(m);
    const m2 = m.clone(); m2.rotation.y = Math.PI / 2; g.add(m2); return [m, m2]; });
  const ringM = new THREE.MeshBasicMaterial({ color: '#eef8f6', transparent: true, depthWrite: false });
  const rings = []; for (const [x, z] of [[7, 0.2], [13.5, -1.4], [20, 0.6], [27, 4.6]]) for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40).rotateX(-Math.PI / 2), ringM.clone()); m.userData.c = [x, z, k / 3]; g.add(m); rings.push(m); }
  const leakHole = new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 1 }); for (const [x, z] of [[7, 0.2], [13.5, -1.4], [20, 0.6]]) mesh(g, new THREE.CircleGeometry(0.45, 12).rotateX(Math.PI / 2), leakHole, [x, 4.39, z]);
  // litter riding the current: cups, a bottle, newspaper sheets
  const cup = new THREE.Group(); mesh(cup, new THREE.CylinderGeometry(0.06, 0.045, 0.14, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#f2eee6', side: THREE.DoubleSide }), [0, 0.03, 0]); g.add(cup);
  const junk = []; const jr = mulberry(77);
  for (let i = 0; i < 12; i++) { const k = i % 3; const o = new THREE.Group();
    if (k === 0) mesh(o, new THREE.CylinderGeometry(0.06, 0.045, 0.14, 12).rotateX(Math.PI / 2), std(['#f2eee6', '#c83a2a', '#2a6ab0'][i % 3]), [0, 0.02, 0]);
    else if (k === 1) mesh(o, new THREE.CylinderGeometry(0.035, 0.035, 0.24, 10).rotateZ(Math.PI / 2), std('#9ad0c8', { transparent: true, opacity: 0.7, roughness: 0.1 }), [0, 0.02, 0]);
    else mesh(o, new THREE.PlaneGeometry(0.45, 0.32).rotateX(-Math.PI / 2), std('#e8e4d8'), [0, 0.01, 0]);
    o.userData.j = [jr() * L, -2.2 + jr() * 3.2, 0.5 + jr() * 0.6, jr() * 6]; g.add(o); junk.push(o); }
  const lights = [-24, -8, 8, 24].map((x) => { const p = new THREE.PointLight('#f4f0e4', 14, 22, 1.4); p.position.set(x, 3.6, 3.4); g.add(p); return p; });
  g.userData.update = (t, { level = 0, power = 1 }) => {
    const y = -1.2 + level * 1.55; water.position.y = y; water.visible = level > 0.001;
    // the current runs toward -x (down the tunnel); the surface swells a few cm
    flowT.offset.set(t * 0.35, Math.sin(t * 0.4) * 0.02);
    for (let i = 0; i < wpos.count; i++) { const bx = wbase[i * 3], bz = wbase[i * 3 + 2]; wpos.setY(i, wbase[i * 3 + 1] + 0.03 * Math.sin(bx * 1.3 + t * 3.1) + 0.02 * Math.sin(bz * 2.1 - t * 2.3 + bx * 0.4)); }
    wpos.needsUpdate = true; water.geometry.computeVertexNormals();
    const on = level > 0.05;
    stairT.offset.x = t * 1.6; stairFall.visible = on;
    for (const [a, b2] of leaks) { const top = 4.38, len = top - y; for (const m of [a, b2]) { m.visible = on; m.scale.set(1, len, 1); m.position.y = y + len / 2; m.material.map.offset.y = -t * 2.2; } }
    for (const m of rings) { const [x, z, ph] = m.userData.c; const u = (t * 0.9 + ph) % 1; m.visible = on; m.position.set(x, y + 0.01, z); m.scale.setScalar(0.25 + u * 1.1); m.material.opacity = 0.55 * (1 - u); }
    for (const o of junk) { const [x0, z, sp, ph] = o.userData.j; o.visible = on; const x = ((x0 - t * sp) % L + L) % L - L / 2; o.position.set(x, y + 0.02 + 0.015 * Math.sin(t * 2 + ph), z); o.rotation.y = t * 0.4 + ph; }
    const flick = power < 0.5 ? (Math.sin(t * 37) > 0.6 ? 0.4 : 1) : 1;
    M.lamp.emissiveIntensity = 3.2 * power * flick; lights.forEach((p) => { p.intensity = 14 * power * flick; });
    cup.visible = level > 0.6; cup.position.set(-6 + (t * 0.25) % 8, y + 0.01, 2.6); cup.rotation.y = t * 0.3;
  };
  g.userData.waterY = (level) => -1.2 + level * 1.55;
  g.userData.focusAt = (fx = 0) => v3(fx, -0.6, 0);
  return g;
}

// ---------------------------------------------------------------- kitchen extras (local frame of makeKitchen: back wall z -2, left wall x -4)
export function dressKitchen(g) {
  const M = mats(); const B = new Batch(); const r = mulberry(5);
  const cab = std('#5a6e7a', { roughness: 0.5 }), top = std('#d8d4cc', { roughness: 0.3 });
  const back = new THREE.MeshStandardMaterial({ map: canvasTex(256, 128, (x, w, h) => { x.fillStyle = '#9aa8a8'; x.fillRect(0, 0, w, h); x.fillStyle = '#f2f0ea'; for (let j = 0; j < 8; j++) for (let i = 0; i < 16; i++) x.fillRect(i * 16 + 1, j * 16 + 1, 14, 14); }, { srgb: true }), roughness: 0.25 });
  B.plane(3.6, 0.6, back, -1.4, 1.22, -1.94);                                     // tiled backsplash
  B.box(0.62, 0.9, 0.62, std('#2a2c2e', { metalness: 0.6, roughness: 0.3 }), 0.25, 0.45, -1.66);   // the oven
  for (const [x, z] of [[0.1, -1.8], [0.4, -1.8], [0.1, -1.52], [0.4, -1.52]]) B.cyl(0.09, 0.09, 0.015, M.black, x, 0.91, z, 16);
  B.box(0.5, 0.06, 0.02, M.steel, 0.25, 0.78, -1.34).box(0.45, 0.3, 0.02, std('#101214', { roughness: 0.1 }), 0.25, 0.45, -1.345);
  B.box(0.5, 0.3, 0.36, M.white, -2.7, 1.07, -1.75).box(0.32, 0.2, 0.01, std('#101214', { roughness: 0.1 }), -2.75, 1.07, -1.565);   // microwave
  B.cyl(0.08, 0.1, 0.22, M.steel, -0.7, 1.03, -1.8, 16).box(0.26, 0.18, 0.16, M.red, -2.2, 1.01, -1.82);                              // kettle, toaster
  B.box(0.35, 0.02, 0.25, M.wood, -0.5, 0.93, -1.55).box(0.14, 0.24, 0.12, M.wood, -0.95, 1.04, -1.85);                             // board, knife block
  for (let i = 0; i < 4; i++) B.cyl(0.11, 0.08, 0.02, M.white, -1.9 + i * 0.03, 1.0 + i * 0.02, -1.78, 18, Math.PI / 2 - 0.2);       // plates in the rack
  B.cyl(0.08, 0.06, 0.14, std('#b86a3a'), -3.1, 0.99, -1.8, 12).sph(0.12, new THREE.MeshStandardMaterial({ color: '#3a7a2a', roughness: 0.9 }), -3.1, 1.15, -1.8);   // a herb pot
  // the table with chairs, a fruit bowl, a mug; a rug; a bin; a wall clock; a window with daylight; a pendant lamp
  B.box(1.4, 0.05, 0.9, M.wood, -1.6, 0.76, 1.6); for (const [x, z] of [[-2.2, 1.25], [-1.0, 1.25], [-2.2, 1.95], [-1.0, 1.95]]) B.box(0.05, 0.74, 0.05, M.wood, x, 0.37, z);
  for (const [x, z, ry] of [[-1.6, 0.9, 0], [-1.6, 2.35, Math.PI], [-2.6, 1.6, Math.PI / 2]]) { B.push(x, 0, z, ry).box(0.44, 0.04, 0.42, M.wood, 0, 0.46, 0).box(0.44, 0.5, 0.04, M.wood, 0, 0.72, -0.2); for (const [a, b] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) B.box(0.035, 0.46, 0.035, M.wood, a, 0.23, b); B.pop(); }
  B.cyl(0.18, 0.1, 0.08, M.white, -1.5, 0.83, 1.6, 20); for (let i = 0; i < 5; i++) B.sph(0.05, [M.red, M.yellow, M.orange][i % 3], -1.55 + (r() - 0.5) * 0.16, 0.88, 1.6 + (r() - 0.5) * 0.16);
  B.cyl(0.04, 0.04, 0.1, M.blue, -1.95, 0.83, 1.45, 12);
  B.plane(2.2, 1.4, new THREE.MeshStandardMaterial({ color: '#7a3a2a', roughness: 1 }), -1.6, 0.005, 1.6, -Math.PI / 2);
  B.cyl(0.18, 0.16, 0.6, M.steel, 2.2, 0.3, -1.6, 16);
  B.cyl(0.18, 0.18, 0.03, M.white, 0.9, 2.2, -1.94, 24, Math.PI / 2).cyl(0.19, 0.19, 0.02, M.black, 0.9, 2.2, -1.955, 24, Math.PI / 2);
  B.box(0.02, 1.2, 1.4, M.white, -3.94, 1.6, 0.8).plane(1.3, 1.1, new THREE.MeshBasicMaterial({ color: '#cfe0ea' }), -3.92, 1.6, 0.8, 0, Math.PI / 2, 0).box(0.03, 0.05, 1.3, M.white, -3.92, 1.6, 0.8);
  B.cyl(0.006, 0.006, 0.8, M.black, -1.6, 2.4, 1.6, 4).cyl(0.06, 0.25, 0.2, M.dark, -1.6, 1.95, 1.6, 20);
  B.box(1.2, 0.02, 0.4, M.wood, 2.9, 1.6, -1.8).box(0.4, 0.5, 0.02, M.white, -3.8 + 0.1, 1.5, -1.0);
  // on the floor where the rat comes in: a knocked-over cereal box, spilled flakes, a pet bowl, a spoon
  B.box(0.2, 0.06, 0.3, M.orange, 0.75, 0.03, -0.85, 0, 0.6, 0); for (let i = 0; i < 40; i++) B.box(0.012, 0.004, 0.012, M.yellow, 0.4 + r() * 0.45, 0.002, -0.75 + r() * 0.35, 0, r() * 3, 0);
  B.cyl(0.09, 0.07, 0.05, M.red, -0.3, 0.025, -0.95, 16).box(0.14, 0.006, 0.02, M.steel, 0.15, 0.003, -0.4, 0, 0.8, 0);
  B.box(0.62, 0.1, 0.02, M.black, -1.4, 0.05, -1.34);
  B.build(g, { noOcclude: true });
}

// ---------------------------------------------------------------- hotel room extras (local frame of makeHotelRoom: back wall z -3, left wall x -5)
export function dressHotel(g) {
  const M = mats(); const B = new Batch();
  const wood = std('#4a3424', { roughness: 0.55 }), brass = std('#c8a868', { roughness: 0.35, metalness: 0.8 });
  B.box(0.5, 0.6, 0.45, wood, 1.7, 0.3, -2.3).cyl(0.07, 0.1, 0.35, brass, 1.7, 0.78, -2.3, 12).cyl(0.16, 0.22, 0.3, new THREE.MeshStandardMaterial({ color: '#fff0d0', emissive: '#ffd8a0', emissiveIntensity: 1.2, side: THREE.DoubleSide }), 1.7, 1.1, -2.3, 20);
  const curtain = new THREE.MeshStandardMaterial({ color: '#8a6a4a', roughness: 0.95, side: THREE.DoubleSide });
  for (const z of [-0.85, 1.85]) for (let i = 0; i < 6; i++) B.cyl(0.08, 0.08, 2.9, curtain, -4.88, 1.5, z + (i - 2.5) * 0.12, 8);
  B.cyl(0.02, 0.02, 3.4, brass, -4.86, 2.98, 0.5, 6, Math.PI / 2);
  B.box(1.4, 0.05, 0.6, wood, 3.4, 0.76, -2.6); for (const x of [2.8, 4.0]) B.box(0.05, 0.74, 0.55, wood, x, 0.37, -2.6);
  B.box(1.1, 0.65, 0.04, std('#0c0d0e', { roughness: 0.1 }), 3.4, 1.75, -2.93);
  B.push(3.2, 0, -1.8, Math.PI).box(0.48, 0.05, 0.46, std('#6a2a2a'), 0, 0.46, 0).box(0.48, 0.5, 0.05, std('#6a2a2a'), 0, 0.72, -0.21); for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) B.box(0.04, 0.46, 0.04, wood, a, 0.23, b); B.pop();
  B.box(0.5, 0.7, 0.28, std('#2a3a5a', { roughness: 0.6 }), 2.6, 0.36, 0.6, 0, 0.3, 0).box(0.25, 0.04, 0.04, M.dark, 2.6, 0.75, 0.6);
  const art = new THREE.MeshStandardMaterial({ map: canvasTex(256, 192, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e8c890'); gr.addColorStop(1, '#4a6a8a'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = '#2a3a2a'; x.beginPath(); x.moveTo(0, h); x.lineTo(90, 90); x.lineTo(160, 140); x.lineTo(w, 70); x.lineTo(w, h); x.fill(); x.strokeStyle = '#c8a868'; x.lineWidth = 14; x.strokeRect(0, 0, w, h); }, { srgb: true }), roughness: 0.5 });
  B.plane(1.2, 0.9, art, 0, 2.3, -2.94).plane(0.8, 0.6, art, -4.94, 1.9, -2.0, 0, Math.PI / 2, 0);
  B.box(0.8, 0.03, 0.5, std('#c8c8c8', { metalness: 0.7, roughness: 0.3 }), 1.3, 0.62, -0.25).cyl(0.04, 0.03, 0.1, M.white, 1.2, 0.68, -0.25, 12).cyl(0.1, 0.1, 0.02, M.white, 1.45, 0.64, -0.25, 16);
  B.plane(2.6, 1.6, new THREE.MeshStandardMaterial({ color: '#c8b088', roughness: 1 }), 0, 0.006, 0.4, -Math.PI / 2);
  for (const x of [-0.35, 0.35]) B.box(0.12, 0.05, 0.28, M.white, x * 0.6, 0.03, 0.3);
  B.box(0.08, 2.1, 0.9, std('#5a3a24'), 4.95, 1.05, 1.5);
  B.build(g);
}

// ---------------------------------------------------------------- control room extras (frame of makeControlRoom: screens at z -3.9)
export function dressControl(g) {
  const M = mats(); const B = new Batch(); const r = mulberry(3);
  for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) {
    const x = -4.5 + i * 3, z = 0.2 + k * 2.6;
    B.box(0.5, 0.02, 0.16, M.black, x - 0.2, 0.81, z + 0.1).box(0.1, 0.03, 0.06, M.black, x + 0.25, 0.81, z + 0.12);   // keyboard, mouse
    B.box(0.06, 0.1, 0.06, M.dark, x - 0.6, 0.85, z - 0.2).box(0.06, 0.1, 0.06, M.dark, x + 0.6, 0.85, z - 0.2);
    if (r() < 0.6) B.cyl(0.04, 0.035, 0.1, [M.white, M.red, M.blue][i % 3], x + 0.8, 0.85, z + 0.15, 12);                // a mug
    if (r() < 0.5) B.box(0.3, 0.01, 0.22, M.white, x - 0.9, 0.805, z + 0.2, 0, r(), 0);                                   // paper
    B.box(0.26, 0.14, 0.1, M.dark, x + 1.0, 0.87, z - 0.25).box(0.05, 0.02, 0.18, M.black, x + 1.0, 0.95, z - 0.25);       // phone
  }
  for (let i = 0; i < 6; i++) B.box(0.8, 2.0, 0.6, std('#4a5058', { roughness: 0.4, metalness: 0.5 }), 7.4, 1.0, -2.5 + i * 0.85).box(0.02, 1.6, 0.4, M.dark, 7.0, 1.1, -2.5 + i * 0.85);   // server racks
  for (let i = 0; i < 3; i++) B.box(0.6, 1.3, 0.5, std('#6a7078', { roughness: 0.5, metalness: 0.4 }), -7.4, 0.65, 3 + i * 0.65);   // filing cabinets
  B.box(3.0, 0.9, 0.02, M.white, -5.5, 1.8, -3.88).box(0.9, 1.2, 0.02, std('#3a6a3a'), 5.8, 2.6, -3.88);   // whiteboard, a framed plan
  for (let x = -6; x <= 6; x += 3) for (const z of [-1, 2, 5]) B.box(1.2, 0.04, 0.3, M.lamp, x, 4.08, z);
  B.cyl(0.25, 0.2, 0.9, M.steel, 6.6, 0.45, 6.5, 14).cyl(0.18, 0.15, 0.5, std('#c8d8e8', { transparent: true, opacity: 0.6 }), 6.6, 1.15, 6.5, 14);   // water cooler
  B.build(g);
  M.lamp.emissiveIntensity = Math.max(M.lamp.emissiveIntensity, 2.5);
}

// ---------------------------------------------------------------- suburb extras: fences, mailboxes, cars in drives, a swing, poles + wires
export function dressSuburb(g, houses) {
  const M = mats(); const B = new Batch(); const r = mulberry(12);
  const white = std('#f0eee6', { roughness: 0.7 });
  for (const h of houses) {
    const s = h.position.z > 0 ? 1 : -1, x = h.position.x;
    for (let i = 0; i < 18; i++) B.box(0.08, 0.9, 0.04, white, x - 6 + i * 0.7 * (i < 9 ? 1 : 1) + (i >= 9 ? 2.4 : 0), 0.45, s * 7.2);   // a picket fence with a gap for the path
    B.box(6.0, 0.06, 0.05, white, x - 3, 0.7, s * 7.2).box(6.0, 0.06, 0.05, white, x + 5.6, 0.7, s * 7.2);
    B.cyl(0.04, 0.04, 1.1, M.wood, x + 0.9, 0.55, s * 6.8, 6).box(0.22, 0.24, 0.45, [M.dark, M.red, M.blue][Math.floor(r() * 3)], x + 0.9, 1.2, s * 6.8);   // mailbox
    B.box(1.2, 0.02, 4.2, M.conc, x - 0.3, 0.012, s * 9.2);                                                   // the path
    B.cyl(0.3, 0.27, 1.0, [M.binG, M.dark][Math.floor(r() * 2)], x + 4.6, 0.5, s * 6.6, 12);                    // a wheelie bin
  }
  for (let i = 0; i < 8; i++) { const x = -52 + i * 14; B.cyl(0.12, 0.16, 9, M.wood, x, 4.5, 5.4, 8).box(1.6, 0.1, 0.1, M.wood, x, 8.6, 5.4); }
  const wireM = new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.6 });
  for (let i = 0; i < 7; i++) for (const dz of [-0.6, 0.6]) { const x0 = -52 + i * 14, x1 = x0 + 14; const c = new THREE.CatmullRomCurve3([v3(x0, 8.7, 5.4 + dz), v3((x0 + x1) / 2, 7.9, 5.4 + dz), v3(x1, 8.7, 5.4 + dz)]); B.geo(new THREE.TubeGeometry(c, 12, 0.015, 4), wireM); }
  // a swing set + a bicycle on a lawn
  B.push(-30, 0, -22); for (const x of [-1.2, 1.2]) { B.cyl(0.05, 0.05, 2.6, M.red, x, 1.25, -0.5, 6, 0.35).cyl(0.05, 0.05, 2.6, M.red, x, 1.25, 0.5, 6, -0.35); } B.cyl(0.05, 0.05, 2.6, M.red, 0, 2.45, 0, 6, 0, 0, Math.PI / 2); for (const x of [-0.5, 0.5]) B.box(0.5, 0.04, 0.2, M.dark, x, 0.5, 0).cyl(0.008, 0.008, 1.95, M.steel, x - 0.2, 1.48, 0, 4).cyl(0.008, 0.008, 1.95, M.steel, x + 0.2, 1.48, 0, 4); B.pop();
  B.push(-8, 0, 21, 1.2); bikeRack(B, r); B.pop();
  B.build(g);
  // cars left in the driveways
  const cars = []; [[-36, -9.2, 0], [-6, 9.2, Math.PI], [24, -9.2, 0.1]].forEach(([x, z, ry], i) => { const c = makeCar({ paint: ['#6a2a2a', '#d8d4c8', '#2a3a4a'][i], seed: 300 + i }); c.position.set(x, 0, z); c.rotation.y = ry + Math.PI / 2; g.add(c); cars.push(c); });
  return { update(age) { for (const c of cars) { c.visible = age < 0.95; if (c.userData.paint) c.userData.paint.color.lerp(new THREE.Color('#5a4a3a'), 0); } } };
}

// ---------------------------------------------------------------- spent-fuel pool room extras (frame of makePoolRoom: pool centre (0, -2), walls z -9, x +-15)
export function dressPool(g) {
  const M = mats(); const B = new Batch();
  const rail = std('#d8b020', { roughness: 0.5, metalness: 0.4 });
  for (const [x0, z0, x1, z1] of [[-6.3, -6.3, 6.3, -6.3], [-6.3, 2.3, 6.3, 2.3], [-6.3, -6.3, -6.3, 2.3], [6.3, -6.3, 6.3, 2.3]]) {
    const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(z1 - z0, x1 - x0);
    for (const y of [0.55, 1.05]) B.box(L, 0.05, 0.05, rail, (x0 + x1) / 2, y, (z0 + z1) / 2, 0, -ry, 0);
    for (let i = 0; i <= Math.floor(L / 1.5); i++) { const k = i / Math.floor(L / 1.5); B.box(0.06, 1.1, 0.06, rail, x0 + (x1 - x0) * k, 0.55, z0 + (z1 - z0) * k); }
  }
  B.box(26, 0.7, 0.9, std('#c8a020', { roughness: 0.5, metalness: 0.5 }), 0, 8.5, -2).box(0.9, 0.9, 13, M.dark, -13, 8.0, 3).box(0.9, 0.9, 13, M.dark, 13, 8.0, 3);   // the crane bridge on rails
  B.box(1.4, 0.9, 1.2, M.dark, 2, 7.8, -2).cyl(0.02, 0.02, 6, M.steel, 2, 4.6, -2, 4).box(0.5, 0.5, 0.5, M.yellow, 2, 1.6, -2);
  for (let i = 0; i < 4; i++) B.cyl(0.18, 0.18, 30, M.steel, 0, 9.6 - i * 0.6, -8.6, 10, 0, 0, Math.PI / 2);                     // pipes on the back wall
  for (let i = 0; i < 6; i++) B.box(0.5, 1.9, 0.5, std('#5a6a7a', { metalness: 0.4, roughness: 0.5 }), -14.5 + 0.3, 0.95, 6 + i * 0.55);   // lockers
  B.box(2.4, 1.0, 0.8, std('#4a5058', { roughness: 0.5 }), -9, 0.5, 6.5).box(2.3, 0.5, 0.05, std('#101820', { roughness: 0.2 }), -9, 1.15, 6.2, -0.4);   // a console
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) B.cyl(0.3, 0.3, 0.9, [M.blue, M.orange, M.red][(i + j) % 3], 11 + i * 0.65, 0.45 + j * 0.9, 7.5, 16);   // fuel drums
  B.plane(30, 0.3, new THREE.MeshStandardMaterial({ map: canvasTex(256, 16, (x) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#1a1a1a' : '#e8c020'; x.beginPath(); x.moveTo(i * 16, 16); x.lineTo(i * 16 + 8, 0); x.lineTo(i * 16 + 16, 0); x.lineTo(i * 16 + 8, 16); x.fill(); } }, { srgb: true }), roughness: 0.6 }), 0, 0.15, -8.78);
  for (let x = -12; x <= 12; x += 6) B.box(2.0, 0.1, 0.4, M.lamp, x, 11.8, 0);
  for (let i = 0; i < 12; i++) B.box(0.06, 0.06, 1.6, M.steel, 14.6, 0.4 + i * 0.3, 0).box(0.06, 3.6, 0.06, M.steel, 14.6, 1.8, -0.8);   // a wall ladder
  B.build(g);
}
