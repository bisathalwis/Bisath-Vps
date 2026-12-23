// Small shared helpers for episode 25 (metres).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, mulberry, canvasTex } from '../core.js';
import { phMat } from '../ph.js';

export const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, metalness: 0, ...o });
export const box = (w, h, d, r = 0.008) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const cyl = (a, b, h, n = 28) => new THREE.CylinderGeometry(a, b, h, n);
export const brass = (o = {}) => phys('#d8a246', { metalness: 0.95, roughness: 0.27, ...o });
export const iron = (c = '#4a4e55', o = {}) => phys(c, { metalness: 0.75, roughness: 0.5, ...o });
export const steel = (o = {}) => phys('#c3cad1', { metalness: 0.95, roughness: 0.28, ...o });
export const glow = (c, k) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: 0.4 });
export const wood = (rep, color) => phMat('wood_floor', rep, { color, roughness: 0.7 });
export const ground = (m) => { m.userData.ground = true; return m; };
export const TAU = Math.PI * 2;

// many copies of one shape: list of [pos, quaternion, scale]
export function inst(parent, geo, mat, list, colors = null) {
  const m = new THREE.InstancedMesh(geo, mat, list.length), M = new THREE.Matrix4(); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  list.forEach(([p, q, s], i) => { M.compose(p, q || new THREE.Quaternion(), s || v3(1, 1, 1)); m.setMatrixAt(i, M); if (colors) m.setColorAt(i, new THREE.Color(colors[i])); }); parent.add(m); return m;
}
export const between = (a, b) => { const d = b.clone().sub(a), l = d.length(); return [a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.normalize()), v3(1, l, 1)]; };

// red-brown bricks, 1 tile = 1.92 m wide, 1.2 m high
function brick(kind) {
  return canvasTex(1536, 960, (g, w, h) => {
    const r = mulberry(7), bw = 192, bh = 60, bump = kind === 'b'; g.fillStyle = bump ? '#3a3a3a' : '#8a7c70'; g.fillRect(0, 0, w, h);
    for (let y = 0, k = 0; y < h; y += bh, k++) for (let x = -bw; x < w + bw; x += bw) {
      const X = x + (k % 2 ? bw / 2 : 0), id = ((Math.round(X / bw * 2) % 16) + 16) % 16 + k * 16, q = mulberry(id * 71 + 5), a = q(), b = q(), c = q();
      if (bump) { g.fillStyle = `rgb(${150 + a * 70},${150 + a * 70},${150 + a * 70})`; } else { const L = 0.62 + 0.5 * a; g.fillStyle = b > 0.93 ? `rgb(${70 * L},${52 * L},${48 * L})` : `rgb(${(168 + 24 * c) * L},${(84 + 18 * c) * L},${(58 + 14 * c) * L})`; }
      g.beginPath(); g.roundRect(X + 5, y + 5, bw - 10, bh - 10, 5); g.fill();
      if (!bump) for (let i = 0; i < 22; i++) { g.fillStyle = `rgba(${q() > 0.5 ? '255,220,190' : '20,10,6'},${q() * 0.13})`; g.fillRect(X + 6 + q() * (bw - 20), y + 6 + q() * (bh - 16), 2 + q() * 16, 1 + q() * 3); }
    }
    for (let i = 0; i < 5000; i++) { g.fillStyle = bump ? `rgba(0,0,0,${r() * 0.25})` : `rgba(18,12,8,${r() * 0.14})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
  }, { srgb: kind !== 'b' });
}
let BC = null, BB = null;
export function brickMat(w, h, color = '#ffffff') {
  BC = BC || brick('c'); BB = BB || brick('b'); const c = BC.clone(), b = BB.clone(); for (const x of [c, b]) { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(w / 1.92, h / 1.2); x.anisotropy = 8; x.needsUpdate = true; }
  return new THREE.MeshStandardMaterial({ map: c, bumpMap: b, bumpScale: 3.2, roughness: 0.92, color });
}

// ---- wire rope: a tube with twisted strands whose centre line can change every frame
let RT = null, RB = null;
function strandTex(b) { return canvasTex(256, 256, (g, w, h) => { g.fillStyle = b ? '#222' : '#5d6167'; g.fillRect(0, 0, w, h); for (let i = -4; i < 9; i++) { const x = i * 64; const q = g.createLinearGradient(x, 0, x + 45, 45); q.addColorStop(0, b ? '#111' : '#3b3e43'); q.addColorStop(0.5, b ? '#fff' : '#eef2f5'); q.addColorStop(1, b ? '#111' : '#3b3e43'); g.strokeStyle = b ? '#ddd' : '#c9ced4'; g.lineWidth = 34; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 256, 256); g.stroke(); g.strokeStyle = b ? '#fff' : '#f4f7fa'; g.lineWidth = 10; g.beginPath(); g.moveTo(x + 6, 0); g.lineTo(x + 262, 256); g.stroke(); g.strokeStyle = b ? '#666' : '#8b9198'; g.lineWidth = 2; for (const o of [-10, -4, 12]) { g.beginPath(); g.moveTo(x + o, 0); g.lineTo(x + 256 + o, 256); g.stroke(); } } }, { repeat: [1, 1], srgb: !b }); }
export function ropeMat() { RT = RT || strandTex(false); RB = RB || strandTex(true); return new THREE.MeshPhysicalMaterial({ map: RT, bumpMap: RB, bumpScale: 2.5, metalness: 0.75, roughness: 0.36 }); }
export function makeRope(r = 0.017, rings = 90, mat = ropeMat()) {
  const seg = 12, P = new Float32Array((rings + 1) * (seg + 1) * 3 + 6 * (seg + 1) * 0), N = new Float32Array(P.length), U = new Float32Array((rings + 1) * (seg + 1) * 2), I = [];
  for (let i = 0; i < rings; i++) for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k; I.push(a, a + 1, a + seg + 1, a + 1, a + seg + 2, a + seg + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.name = 'rope'; m.userData.noOcclude = true; const G = new THREE.Group(); G.add(m); G.name = 'rope';
  const cut = new THREE.MeshPhysicalMaterial({ color: '#f3f6f8', metalness: 0.9, roughness: 0.22 }), caps = [0, 1].map(() => { const c = new THREE.Group(), cg = new THREE.CircleGeometry(r * 1.02, 20); const d = new THREE.Mesh(cg, phys('#33363b', { metalness: 0.8, side: THREE.DoubleSide })); c.add(d); for (let i = 0; i < 7; i++) { const a = i / 6 * TAU, q = new THREE.Mesh(new THREE.CircleGeometry(r * 0.31, 14), cut); q.position.set(i === 6 ? 0 : Math.cos(a) * r * 0.65, i === 6 ? 0 : Math.sin(a) * r * 0.65, 0.0006); c.add(q); } G.add(c); return c; });
  const T = v3(), A = v3(), B = v3(), pts = Array.from({ length: rings + 1 }, () => v3());
  // set(P(u), showStartCap, showEndCap)
  G.userData.set = (fn, c0 = false, c1 = false) => {
    let L = 0; for (let i = 0; i <= rings; i++) { fn(i / rings, pts[i]); }
    A.set(1, 0, 0);
    for (let i = 0; i <= rings; i++) {
      T.copy(pts[Math.min(rings, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); if (i) L += pts[i].distanceTo(pts[i - 1]); A.addScaledVector(T, -A.dot(T)).normalize(); B.crossVectors(T, A);
      for (let k = 0; k <= seg; k++) { const a = k / seg * TAU, c = Math.cos(a), s = Math.sin(a), j = i * (seg + 1) + k; const nx = A.x * c + B.x * s, ny = A.y * c + B.y * s, nz = A.z * c + B.z * s; P[j * 3] = pts[i].x + nx * r; P[j * 3 + 1] = pts[i].y + ny * r; P[j * 3 + 2] = pts[i].z + nz * r; N[j * 3] = nx; N[j * 3 + 1] = ny; N[j * 3 + 2] = nz; U[j * 2] = k / seg * 2; U[j * 2 + 1] = L / (r * 7); }
      if (i === 0 || i === rings) { const e = i ? 1 : 0, c = caps[e]; c.visible = e ? c1 : c0; c.position.copy(pts[i]).addScaledVector(T, e ? 0.001 : -0.001); c.quaternion.setFromUnitVectors(v3(0, 0, 1), T.clone().multiplyScalar(e ? 1 : -1)); }
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.uv.needsUpdate = true; g.computeBoundingBox();
  };
  G.userData.pts = pts; return G;
}
