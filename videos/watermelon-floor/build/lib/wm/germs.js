// Episode 23 characters and props: Gary, the round germs, and the things they carry. All our own design.
// Local units: a germ is about 1.35 tall (body radius 0.5, centre at y = 0.80, feet on y = 0). Faces +z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, lerp, smooth, clamp, mulberry, mesh, canvasTex } from '../core.js';
import { fbm } from '../real.js';

const UP = v3(0, 1, 0);
export const CY = 0.80;
export const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, metalness: 0, ...o });
const cloth = (color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.92, sheen: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#fff'), 0.4), sheenRoughness: 0.6, side: THREE.DoubleSide, bumpMap: knit(), bumpScale: 1.2 });
let _knit = null;
function knit() {
  if (_knit) return _knit;
  _knit = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { g.fillStyle = '#c8c8c8'; g.beginPath(); g.ellipse(x + 4, y + 4, 2, 3.6, 0.4, 0, 7); g.fill(); g.fillStyle = '#4a4a4a'; g.fillRect(x, y, 1.4, 8); } }, { repeat: [10, 6], srgb: false });
  return _knit;
}

// a two-part limb between two points, elbow bent toward `bend`
function makeLimb(par, r, mat, handMat, handGeo) {
  const a = mesh(par, new THREE.CylinderGeometry(r, r, 1, 12), mat), b = mesh(par, new THREE.CylinderGeometry(r * 0.95, r, 1, 12), mat);
  const e = mesh(par, new THREE.SphereGeometry(r * 1.02, 12, 10), mat), s = mesh(par, new THREE.SphereGeometry(r * 1.05, 12, 10), mat);
  const h = new THREE.Group(); par.add(h); if (handGeo) handGeo(h, handMat);
  const seg = (m, p, q) => { const d = q.clone().sub(p), L = Math.max(1e-4, d.length()); m.position.copy(p).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UP, d.divideScalar(L)); m.scale.set(1, L, 1); };
  return { hand: h, set(p, q, bend) { const m = p.clone().lerp(q, 0.5).add(bend); seg(a, m, p); seg(b, m, q); e.position.copy(m); s.position.copy(p); h.position.copy(q); } };
}
const mitten = (side) => (h, mat) => {
  mesh(h, new THREE.SphereGeometry(0.098, 18, 14).scale(1, 1.05, 0.85), mat);
  for (let i = -1; i <= 1; i++) mesh(h, new THREE.CapsuleGeometry(0.034, 0.07, 4, 10), mat, [i * 0.052, 0.105, 0]).rotation.z = -i * 0.16;
  const t = mesh(h, new THREE.CapsuleGeometry(0.034, 0.055, 4, 10), mat, [-side * 0.10, 0.02, 0.02]); t.rotation.z = side * 0.9;
};
const boot = (h, mat) => { mesh(h, new THREE.SphereGeometry(1, 18, 12).scale(0.105, 0.075, 0.155), mat, [0, 0.075, 0.05]); };

function faceDraw(g, w, h, m) {     // the mouth, painted on a patch of the body
  g.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h * 0.5, mw = w * 0.17 * (m.wide ?? 1), sm = m.smile ?? 0, op = m.open ?? 0;
  const ly = cy - sm * h * 0.07;
  if (op > 0.03) {
    const d = h * 0.30 * op;
    const path = () => { g.beginPath(); if (m.round) g.ellipse(cx, cy + d * 0.2, mw * 0.6, d * 0.62, 0, 0, 7); else { g.moveTo(cx - mw, ly); g.quadraticCurveTo(cx, ly + sm * h * 0.05, cx + mw, ly); g.quadraticCurveTo(cx + mw * 0.6, cy + d, cx, cy + d); g.quadraticCurveTo(cx - mw * 0.6, cy + d, cx - mw, ly); } g.closePath(); };
    path(); g.fillStyle = '#3a0d18'; g.fill(); g.save(); path(); g.clip();
    g.fillStyle = '#e0586a'; g.beginPath(); g.ellipse(cx, cy + d * 0.98, mw * 0.55, d * 0.42, 0, 0, 7); g.fill();
    if (!m.round && !m.gum) { g.fillStyle = '#fffaf0'; g.fillRect(cx - mw * 0.26, ly - 4, mw * 0.24, d * 0.32 + 8); g.fillRect(cx + mw * 0.02, ly - 4, mw * 0.24, d * 0.26 + 8); }
    g.restore(); path(); g.lineWidth = w * 0.012; g.strokeStyle = 'rgba(40,8,16,0.8)'; g.stroke();
  } else {
    g.lineCap = 'round'; g.lineWidth = w * 0.022; g.strokeStyle = 'rgba(40,10,18,0.92)';
    g.beginPath(); g.moveTo(cx - mw, ly); g.quadraticCurveTo(cx + (m.skew ?? 0) * mw, cy + sm * h * 0.10, cx + mw, ly + (m.skew ?? 0) * h * 0.04); g.stroke();
  }
}

export const MOODS = {
  calm: { smile: 0.4, open: 0, lid: 0.86, brow: 0, ang: 0 },
  sly: { smile: 0.8, open: 0, skew: 0.35, lid: 0.62, brow: -0.1, ang: -0.35 },
  happy: { smile: 1, open: 0.7, lid: 1, brow: 0.6, ang: 0.1 },
  bliss: { smile: 1, open: 0.45, lid: 0.10, brow: 0.7, ang: 0.35 },
  shock: { smile: 0, open: 0.8, round: 1, lid: 1.15, brow: 1, ang: 0.35 },
  worry: { smile: -0.7, open: 0, lid: 1, brow: 0.6, ang: 0.7 },
  grim: { smile: -0.5, open: 0, lid: 0.55, brow: -0.4, ang: -0.6 },
  stare: { smile: -0.25, open: 0, lid: 0.72, brow: -0.15, ang: -0.2 },
  sick: { smile: -0.8, open: 0.25, gum: 1, lid: 0.5, brow: 0.5, ang: 0.9 },
};
const mixMood = (a, b, k) => { const o = {}; for (const q of ['smile', 'open', 'lid', 'brow', 'ang', 'skew', 'wide']) o[q] = lerp(a[q] ?? (q === 'wide' ? 1 : 0), b[q] ?? (q === 'wide' ? 1 : 0), k); o.round = (k > 0.5 ? b : a).round; o.gum = (k > 0.5 ? b : a).gum; return o; };
export function moodAt(list, t, fade = 0.16) { let i = 0; while (i + 1 < list.length && t >= list[i + 1][0]) i++; const b = MOODS[list[i][1]]; if (!i) return mixMood(b, b, 1); return mixMood(MOODS[list[i - 1][1]], b, smooth(clamp((t - list[i][0]) / fade, 0, 1))); }

let _bump = null;
const bodyBump = () => _bump || (_bump = canvasTex(256, 256, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 128 + 90 * (fbm(x / 13, y / 13, 4, 3) - 0.5) * 2; const i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }, { repeat: [3, 2], srgb: false }));
// the hood opening: an angle from a direction a little above straight ahead
const HD = v3(0, 0.12, 1).normalize();

export function makeHoodieShell(color, s = 1) {
  const g = new THREE.Group(); const m = cloth(color);
  const geo = new THREE.SphereGeometry(0.545, 72, 56), p = geo.attributes.position, idx = geo.index.array, keep = [], n = v3();
  const ang = (i) => { n.fromBufferAttribute(p, i).normalize(); return Math.acos(clamp(n.dot(HD), -1, 1)); };
  const A = 0.86; const an = new Float32Array(p.count); for (let i = 0; i < p.count; i++) an[i] = ang(i);
  for (let i = 0; i < idx.length; i += 3) if (an[idx[i]] > A && an[idx[i + 1]] > A && an[idx[i + 2]] > A) keep.push(idx[i], idx[i + 1], idx[i + 2]);
  for (let i = 0; i < p.count; i++) {      // the peak of the hood, a pull at the hem, soft folds
    n.fromBufferAttribute(p, i); const u = n.clone().normalize();
    const peak = smooth((u.y - 0.55) / 0.45) * smooth((0.35 - u.z) / 0.7), f = 0.010 * Math.sin(Math.atan2(u.x, u.z) * 9 + u.y * 5) * smooth((-0.1 - u.y) / 0.5);
    n.addScaledVector(u, peak * 0.10 + f); n.z -= peak * 0.07; p.setXYZ(i, n.x, n.y, n.z);
  }
  geo.setIndex(keep); geo.computeVertexNormals();
  mesh(g, geo, m);
  const ring = new THREE.TorusGeometry(0.548 * Math.sin(A + 0.02), 0.036, 14, 64); const r = mesh(g, ring, m); r.position.copy(HD).multiplyScalar(0.548 * Math.cos(A + 0.02)); r.quaternion.setFromUnitVectors(v3(0, 0, 1), HD);
  mesh(g, new THREE.TorusGeometry(0.30, 0.045, 10, 40).rotateX(Math.PI / 2), m, [0, -0.44, 0]);
  const sm = phys('#f4f1ea', { roughness: 0.8 });       // drawstrings
  for (const d of [-1, 1]) { const c = new THREE.CatmullRomCurve3([v3(d * 0.10, -0.33, 0.435), v3(d * 0.115, -0.38, 0.45), v3(d * 0.105, -0.46, 0.40)]); mesh(g, new THREE.TubeGeometry(c, 12, 0.011, 8), sm); mesh(g, new THREE.CapsuleGeometry(0.016, 0.03, 4, 8), sm, [d * 0.105, -0.475, 0.39]); }
  g.scale.setScalar(s); return g;
}

export function makeGerm({ color = '#8fd14a', hoodie = null, helmet = null, stache = false, nubs = 12, seed = 1, eye = 1, limbs = true } = {}) {
  const r = mulberry(seed * 77 + 5), g = new THREE.Group(); g.name = 'germ';
  const B = new THREE.Group(); B.position.y = CY; g.add(B);
  const col = new THREE.Color(color);
  const skin = phys(color, { roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.35, sheen: 0.5, sheenColor: col.clone().lerp(new THREE.Color('#ffffff'), 0.55), sheenRoughness: 0.4, emissive: col.clone().multiplyScalar(0.10), bumpMap: bodyBump(), bumpScale: 1.4 });
  mesh(B, new THREE.SphereGeometry(0.5, 56, 42), skin);
  const nb = []; for (let i = 0; i < nubs; i++) { const u = v3(r() * 2 - 1, r() * 1.7 - 0.7, r() * 1.5 - 1).normalize(); if (u.z > 0.5) continue; if (hoodie) continue; const h = 0.06 + 0.05 * r(); const c = new THREE.CapsuleGeometry(0.026, h, 4, 10); c.translate(0, 0.5 + h * 0.3, 0); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, u)); nb.push(c); const k = new THREE.SphereGeometry(0.045, 12, 10); k.translate(u.x * (0.53 + h), u.y * (0.53 + h), u.z * (0.53 + h)); nb.push(k); }
  if (nb.length) mesh(B, mergeGeometries(nb), skin);
  if (hoodie) B.add(makeHoodieShell(hoodie));
  if (helmet) {
    const hm = phys(helmet, { roughness: 0.25, clearcoat: 1 }); mesh(B, new THREE.SphereGeometry(0.535, 40, 18, 0, 7, 0, 0.95), hm, [0, 0.02, -0.02]).rotation.x = -0.18;
    mesh(B, new THREE.TorusGeometry(0.44, 0.03, 10, 44).rotateX(Math.PI / 2 - 0.18), hm, [0, 0.32, -0.08]);
    const lm = mesh(B, new THREE.CylinderGeometry(0.06, 0.07, 0.06, 18).rotateX(Math.PI / 2), phys('#fff6cc', { emissive: '#ffe9a0', emissiveIntensity: 1.6 }), [0, 0.40, 0.385]); lm.rotation.x = -0.45;
  }
  // eyes: big, wet, with lids in the skin colour
  const white = phys('#ffffff', { roughness: 0.12, clearcoat: 1 }), dark = phys('#1a1018', { roughness: 0.08, clearcoat: 1 }), hl = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const E = []; for (const d of [-1, 1]) {
    const k = eye * (d > 0 ? 1 : 0.94), e = new THREE.Group(); e.position.set(d * 0.162, 0.135, 0.405); e.scale.setScalar(k); B.add(e);
    mesh(e, new THREE.SphereGeometry(0.142, 28, 22), white);
    const ball = new THREE.Group(); e.add(ball); mesh(ball, new THREE.SphereGeometry(0.078, 22, 16).scale(1, 1, 0.34), dark, [0, 0, 0.114]); mesh(ball, new THREE.SphereGeometry(0.021, 10, 8), hl, [0.028, 0.034, 0.134], { cast: false });
    const lid = mesh(e, new THREE.SphereGeometry(0.168, 32, 16, 0, 7, 0, Math.PI / 2), skin); lid.material = lid.material.clone(); lid.material.side = THREE.DoubleSide; lid.material.bumpMap = null;
    const br = mesh(B, new THREE.CapsuleGeometry(0.023, 0.13, 4, 10).rotateZ(Math.PI / 2), phys(stache ? '#4a2f1c' : col.clone().multiplyScalar(0.35), { roughness: 0.8 }), [d * 0.165, 0.33, 0.47]);
    E.push({ e, ball, lid, br, d });
  }
  const cv = document.createElement('canvas'); cv.width = 384; cv.height = 256; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const patch = new THREE.SphereGeometry(0.507, 30, 20, Math.PI / 2 - 0.8, 1.6, Math.PI / 2 - 0.05, 0.85);   // front of the sphere, below the eyes
  const mp = mesh(B, patch, new THREE.MeshPhysicalMaterial({ map: tx, transparent: true, roughness: 0.35, clearcoat: 0.6, depthWrite: false }), [0, 0, 0], { cast: false }); mp.userData.noOcclude = true;
  let key = '';
  if (stache) {      // the bad moustache: thin, droopy and not quite even
    const sm = phys('#4a2f1c', { roughness: 0.75, sheen: 0.4 }); const rr = mulberry(9), G = [];
    for (const d of [-1, 1]) for (let k = 0; k < 11; k++) { const o = k / 10; const c = new THREE.QuadraticBezierCurve3(v3(d * (0.006 + 0.03 * o), -0.055 - 0.018 * o, 0.522), v3(d * (0.09 + 0.05 * o), -0.030 - 0.05 * o - 0.012 * rr(), 0.525), v3(d * (0.175 + 0.035 * rr() - 0.04 * o), -0.12 - 0.075 * o - (d > 0 ? 0.03 : 0), 0.495)); G.push(new THREE.TubeGeometry(c, 10, 0.0075 * (1.2 - 0.4 * rr()), 6)); }
    mesh(B, mergeGeometries(G), sm);
  }
  const sleeve = hoodie ? cloth(hoodie) : skin, bootM = phys(hoodie ? '#5a3a26' : col.clone().multiplyScalar(0.55), { roughness: 0.6 });
  let L = null;
  if (limbs) L = { aL: makeLimb(g, 0.056, sleeve, skin, mitten(-1)), aR: makeLimb(g, 0.056, sleeve, skin, mitten(1)), lL: makeLimb(g, 0.058, skin, bootM, boot), lR: makeLimb(g, 0.058, skin, bootM, boot) };
  // st: { mood, look:[x,y], hL, hR (hand targets, local), rL, rR (hand roll), walk (phase, null = stand), bob, sq (squash), lean, roll, turn, air, sit }
  const api = { g, B, E, skin, L, set(t, st = {}) {
    const m = st.mood || MOODS.calm, wk = st.walk, ph = (wk || 0) * Math.PI * 2;
    const br = 0.008 * Math.sin(t * 2.1 + seed * 1.7), sq = (st.sq || 0) + br;
    const bob = (st.bob || 0) + (wk != null ? 0.045 * Math.abs(Math.sin(ph)) : 0) + (st.sit ? -0.14 : 0);
    B.position.set(0, CY + bob - sq * 0.5, 0); B.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
    B.rotation.set(st.lean || 0, st.turn || 0, (st.roll || 0) + (wk != null ? 0.07 * Math.sin(ph) : 0.012 * Math.sin(t * 1.3 + seed)));
    const [lx, ly] = st.look || [0.12 * Math.sin(t * 0.7 + seed), 0.05 * Math.sin(t * 0.9 + seed * 2)];
    const cyc = (t + seed * 1.37) % 3.3, bl = !st.noBlink && cyc < 0.14 ? Math.sin(cyc / 0.14 * Math.PI) : 0, lid = clamp((m.lid ?? 1) * (1 - bl), 0, 1.2);
    for (const q of E) { q.ball.rotation.set(-clamp(ly, -0.6, 0.6), clamp(lx, -0.7, 0.7), 0); q.lid.rotation.x = lerp(1.45, -1.0, clamp(lid, 0, 1)); q.br.position.y = 0.335 + 0.05 * (m.brow || 0); q.br.rotation.z = -q.d * 0.6 * (m.ang || 0); }
    const kk = [m.smile, m.open, m.skew, m.wide, m.round, m.gum].map((x) => (+(x || 0)).toFixed(2)).join();
    if (kk !== key) { key = kk; faceDraw(cv.getContext('2d'), 384, 256, m); tx.needsUpdate = true; }
    if (L) {
      B.updateMatrix(); const sh = (d) => v3(d * 0.50, -0.10, 0.10).applyMatrix4(B.matrix), hp = (d) => v3(d * 0.20, -0.43, 0).applyMatrix4(B.matrix);
      const sw = wk != null ? 0.16 * Math.sin(ph) : 0;
      const hL = st.hL || v3(-0.66, 0.46 + 0.01 * Math.sin(t * 2), 0.14 - sw), hR = st.hR || v3(0.66, 0.46 + 0.01 * Math.sin(t * 2 + 1), 0.14 + sw);
      L.aL.set(sh(-1), hL, v3(-0.09, -0.04, -0.05)); L.aR.set(sh(1), hR, v3(0.09, -0.04, -0.05));
      L.aL.hand.rotation.set(st.xL || 0, 0, st.rL ?? (hL.y < 0.7 ? Math.PI : 0.2)); L.aR.hand.rotation.set(st.xR || 0, 0, st.rR ?? (hR.y < 0.7 ? Math.PI : -0.2));
      const foot = (d) => { if (st.fL && d < 0) return st.fL; if (st.fR && d > 0) return st.fR; if (st.sit) return v3(d * 0.2, 0.0, 0.42); if (wk == null) return v3(d * 0.20, 0, 0.02); const p = ph + (d > 0 ? 0 : Math.PI); return v3(d * 0.19, Math.max(0, Math.sin(p)) * 0.13, 0.16 * Math.cos(p)); };
      for (const [l, d] of [[L.lL, -1], [L.lR, 1]]) { const f = foot(d); l.set(hp(d), f.clone().add(v3(0, 0.11, 0)), v3(d * 0.02, 0, 0.04)); l.hand.position.copy(f); l.hand.rotation.set(0, d * 0.12, 0); }
    }
  } };
  api.set(0); return api;
}
export const GARY = { color: '#9ad83c', hoodie: '#2458d8', stache: true, seed: 3, eye: 1.04 };
export const makeGary = () => { const q = makeGerm(GARY); q.g.name = 'Gary'; return q; };

// the crowd: two instanced meshes (coloured bodies, white eyes with pupils) sharing one set of matrices
export function makeCrowd(n, { seed = 5, cols = ['#ff8f6b', '#ffb84d', '#c77dff', '#ff6f91', '#6fd6c9', '#f7d154', '#b08cff'] } = {}) {
  const r = mulberry(seed), vc = (geo, c) => { const k = new THREE.Color(c), a = new Float32Array(geo.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = k.r; a[i + 1] = k.g; a[i + 2] = k.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; };
  const parts = [new THREE.SphereGeometry(0.5, 20, 14)];
  for (const d of [-1, 1]) { const a = new THREE.CapsuleGeometry(0.07, 0.24, 3, 7); a.rotateZ(d * 0.5); a.translate(d * 0.52, -0.14, 0.12); parts.push(a); }
  const body = mergeGeometries(parts);
  const ep = []; for (const d of [-1, 1]) { ep.push(vc(new THREE.SphereGeometry(0.145, 12, 9).translate(d * 0.162, 0.13, 0.41), '#ffffff')); ep.push(vc(new THREE.SphereGeometry(0.075, 9, 7).translate(d * 0.155, 0.12, 0.525), '#120a12')); }
  ep.push(vc(new THREE.CapsuleGeometry(0.014, 0.16, 3, 6).rotateZ(Math.PI / 2).translate(0, -0.10, 0.495), '#3a0d18'));
  const eg = mergeGeometries(ep);
  const bm = new THREE.InstancedMesh(body, phys('#ffffff', { roughness: 0.42, clearcoat: 0.4, sheen: 0.4 }), n), em = new THREE.InstancedMesh(eg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15 }), n);
  bm.frustumCulled = em.frustumCulled = false; bm.castShadow = bm.receiveShadow = true;
  const c = new THREE.Color(); for (let i = 0; i < n; i++) { c.set(cols[Math.floor(r() * cols.length)]).offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.10); bm.setColorAt(i, c); }
  const g = new THREE.Group(); g.add(bm, em); return { g, bm, em, n, set(i, m) { bm.setMatrixAt(i, m); em.setMatrixAt(i, m); }, done() { bm.instanceMatrix.needsUpdate = em.instanceMatrix.needsUpdate = true; } };
}

// ---------------------------------------------------------------- props
export function makeSuitcase() {     // about 0.62 wide, handle on top, sits on y = 0
  const g = new THREE.Group(); g.name = 'suitcase';
  const lea = phys('#a4512a', { roughness: 0.55, clearcoat: 0.3 }), dk = phys('#5e2c16', { roughness: 0.6 }), br = phys('#e0b34a', { roughness: 0.25, metalness: 0.9 });
  const rb = (w, h, d, r) => { const s = new THREE.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); const e = new THREE.ExtrudeGeometry(s, { depth: d - 0.03, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 3 }); e.translate(0, 0, -d / 2 + 0.015); return e; };
  mesh(g, rb(0.62, 0.42, 0.24, 0.06), lea, [0, 0.225, 0]);
  for (const x of [-0.18, 0.18]) { mesh(g, new THREE.BoxGeometry(0.045, 0.456, 0.256), dk, [x, 0.226, 0]); mesh(g, new THREE.BoxGeometry(0.06, 0.05, 0.02), br, [x, 0.34, 0.135]); }
  mesh(g, new THREE.TorusGeometry(0.075, 0.018, 10, 24, Math.PI), dk, [0, 0.448, 0]);
  const st = [['#ff4f64', -0.02, 0.27, 0.1], ['#ffd23a', 0.05, 0.12, -0.2], ['#38c0a4', -0.255, 0.16, 0.3]];
  st.forEach(([c, x, y, a]) => { const k = mesh(g, new THREE.CylinderGeometry(0.052, 0.052, 0.006, 24).rotateX(Math.PI / 2), phys(c, { roughness: 0.6 }), [x, y, 0.123], { cast: false }); k.rotation.z = a; });
  return g;
}
export function makeUmbrella(c1 = '#ff8a1f', c2 = '#fff3dc') {   // grip at the origin, canopy above; open(k) 0..1
  const g = new THREE.Group(); g.name = 'umbrella'; const pole = phys('#3a2a22', { roughness: 0.5 });
  mesh(g, new THREE.CylinderGeometry(0.018, 0.018, 1.0, 10), pole, [0, 0.42, 0]); mesh(g, new THREE.TorusGeometry(0.06, 0.02, 10, 20, Math.PI).rotateX(Math.PI), pole, [0.06, -0.08, 0]);
  const top = new THREE.Group(); top.position.y = 0.94; g.add(top); const N = 10, gores = [];
  for (let i = 0; i < N; i++) { const ge = new THREE.SphereGeometry(0.72, 7, 12, (i / N) * Math.PI * 2, Math.PI * 2 / N, 0, 1.12); const p = ge.attributes.position; for (let k = 0; k < p.count; k++) { const u = p.getX(k), y = p.getY(k), z = p.getZ(k), a = Math.atan2(z, -u), f = ((a / (Math.PI * 2 / N)) % 1 + 1) % 1; const rr = Math.hypot(u, z) / 0.72; p.setY(k, y - 0.72 + 0.05 * Math.sin(f * Math.PI) * rr * rr); } ge.computeVertexNormals(); gores.push(mesh(top, ge, phys(i % 2 ? c1 : c2, { roughness: 0.6, side: THREE.DoubleSide, sheen: 0.4 }))); }
  mesh(top, new THREE.SphereGeometry(0.028, 10, 8), pole, [0, 0.03, 0]);
  return { g, top, open(k) { const o = lerp(0.13, 1, k); top.scale.set(o, lerp(1.75, 1, k), o); } };
}
export function makeStopwatch() {    // stands about 1.5 tall on y = 0; show(k) with k = tenths 0..8
  const g = new THREE.Group(); g.name = 'stopwatch'; const st = phys('#d8dde2', { roughness: 0.18, metalness: 0.95 }), rd = phys('#ff3b4e', { roughness: 0.3, clearcoat: 1 });
  mesh(g, new THREE.CylinderGeometry(0.66, 0.66, 0.2, 64).rotateX(Math.PI / 2), st, [0, 0.68, 0]); mesh(g, new THREE.TorusGeometry(0.62, 0.055, 16, 72), st, [0, 0.68, 0.10]);
  mesh(g, new THREE.CylinderGeometry(0.075, 0.075, 0.16, 20), st, [0, 1.40, 0]); mesh(g, new THREE.CylinderGeometry(0.13, 0.13, 0.13, 28), rd, [0, 1.52, 0]);
  for (const d of [-1, 1]) { const b = mesh(g, new THREE.CylinderGeometry(0.06, 0.06, 0.2, 18), rd, [d * 0.52, 1.20, 0]); b.rotation.z = -d * 0.75; }
  const tex = []; for (let i = 0; i <= 8; i++) tex.push(canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#fbfaf4'; c.fillRect(0, 0, w, h); c.translate(w / 2, h / 2); for (let k = 0; k < 60; k++) { c.save(); c.rotate(k / 60 * Math.PI * 2); c.fillStyle = k % 5 ? '#8a9098' : '#20242a'; c.fillRect(-(k % 5 ? 2 : 5), -236, k % 5 ? 4 : 10, k % 5 ? 16 : 30); c.restore(); }
    c.fillStyle = 'rgba(255,59,78,0.22)'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 196, -Math.PI / 2, -Math.PI / 2 + i / 10 * Math.PI * 2); c.closePath(); c.fill();
    c.fillStyle = '#17191e'; c.font = '900 176px Inter'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`0.${i}`, 0, 8); c.font = '900 40px Inter'; c.fillStyle = '#ff3b4e'; c.fillText('SEC', 0, 116); }));
  const f = mesh(g, new THREE.CircleGeometry(0.60, 64), new THREE.MeshPhysicalMaterial({ map: tex[0], roughness: 0.3, clearcoat: 1 }), [0, 0.68, 0.103], { cast: false });
  return { g, show(k) { f.material.map = tex[clamp(Math.floor(k), 0, 8)]; } };
}
export function makeGummy(color = '#ffb01f') {       // a plain gummy sweet in a little animal shape, 1.7 tall
  const g = new THREE.Group(); g.name = 'gummy'; const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.4, emissive: color, emissiveIntensity: 0.30, transparent: false });
  const s = (x, y, z, rx, ry, rz) => mesh(g, new THREE.SphereGeometry(1, 36, 26).scale(rx, ry, rz), m, [x, y, z]);
  s(0, 0.62, 0, 0.50, 0.58, 0.40); s(0, 1.28, 0.03, 0.40, 0.37, 0.35); s(0, 1.20, 0.33, 0.16, 0.12, 0.12);
  for (const d of [-1, 1]) { s(d * 0.27, 1.60, 0, 0.14, 0.14, 0.10); s(d * 0.40, 0.80, 0.24, 0.14, 0.13, 0.24); s(d * 0.28, 0.19, 0.27, 0.19, 0.18, 0.30); s(d * 0.13, 1.36, 0.335, 0.035, 0.035, 0.03); }
  return g;
}
export function makeSandwich() { const g = new THREE.Group(); g.name = 'sandwich'; const tri = (h, c, o = {}) => { const s = new THREE.Shape(); s.moveTo(-0.24, -0.12); s.lineTo(0.24, -0.12); s.lineTo(0, 0.24); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.016, bevelThickness: 0.01, bevelSegments: 2 }); e.rotateX(-Math.PI / 2); return new THREE.Mesh(e, phys(c, { roughness: 0.85, ...o })); };
  [[0.045, '#f0d6a4', 0], [0.012, '#6cc04a', 0.065], [0.016, '#ffcf3a', 0.095], [0.016, '#f0707a', 0.125], [0.045, '#f0d6a4', 0.16]].forEach(([h, c, y]) => { const m = tri(h, c); m.position.y = y; m.castShadow = true; g.add(m); }); return g; }
export function makeCup() { const g = new THREE.Group(); g.name = 'cup'; mesh(g, new THREE.CylinderGeometry(0.13, 0.10, 0.26, 28, 1, true), phys('#7a4fd0', { roughness: 0.3, side: THREE.DoubleSide, clearcoat: 1 }), [0, 0.13, 0]); mesh(g, new THREE.CylinderGeometry(0.10, 0.10, 0.02, 28), phys('#7a4fd0'), [0, 0.01, 0]);
  mesh(g, new THREE.CylinderGeometry(0.121, 0.121, 0.01, 28), phys('#a8ff3a', { emissive: '#8cff2a', emissiveIntensity: 0.9 }), [0, 0.22, 0]); mesh(g, new THREE.TorusGeometry(0.132, 0.012, 8, 32).rotateX(Math.PI / 2), phys('#9a72e8'), [0, 0.26, 0]);
  const bm = phys('#c8ff6a', { emissive: '#a8ff3a', emissiveIntensity: 0.6, transparent: true, opacity: 0.85 }), bub = []; const r = mulberry(4); for (let i = 0; i < 16; i++) { const b = mesh(g, new THREE.SphereGeometry(0.018 + 0.022 * r(), 10, 8), bm); bub.push([b, r() * 6.28, 0.03 + 0.08 * r(), r(), 0.6 + 0.6 * r()]); }
  return { g, fizz(t) { for (const [b, a, d, p, f] of bub) { const u = (t * f + p) % 1; b.position.set(Math.cos(a + u) * d, 0.24 + u * 0.32, Math.sin(a + u) * d); b.scale.setScalar(Math.max(0.01, Math.sin(u * Math.PI))); } } }; }

// a real-size watermelon slice: a sector lying in the xy plane, tip at the origin, rind at +y. r in metres.
export function makeSlice(r = 0.17, th = 0.024, half = 0.62, bitten = false) {
  const g = new THREE.Group(); g.name = 'slice';
  const sec = (r0, r1) => { const s = new THREE.Shape(); const a0 = Math.PI / 2 - half, a1 = Math.PI / 2 + half; if (r0 < 1e-4) s.moveTo(0, 0); else s.absarc(0, 0, r0, a1, a0, true); if (r0 < 1e-4) s.lineTo(Math.cos(a0) * r1, Math.sin(a0) * r1); s.absarc(0, 0, r1, a0, a1, false); s.closePath(); if (bitten && r0 < 1e-4) { const q = new THREE.Shape(); const b = r1 * 0.42; q.moveTo(Math.cos(a0) * b, Math.sin(a0) * b); q.absarc(0, 0, r1, a0, a1, false); q.lineTo(Math.cos(a1) * b, Math.sin(a1) * b); for (let k = 1; k <= 3; k++) { const u = lerp(a1, a0, k / 3), m = lerp(a1, a0, (k - 0.5) / 3); q.quadraticCurveTo(Math.cos(m) * b * 1.45, Math.sin(m) * b * 1.45, Math.cos(u) * b, Math.sin(u) * b); } return q; } return s; };
  const ex = (s) => { const e = new THREE.ExtrudeGeometry(s, { depth: th - 0.004, bevelEnabled: true, bevelSize: 0.0016, bevelThickness: 0.002, bevelSegments: 3, curveSegments: 40 }); e.translate(0, 0, -th / 2 + 0.002); return e; };
  const tex = canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = '#e8243a'; c.fillRect(0, 0, w, h); const q = mulberry(12); for (let i = 0; i < 9000; i++) { const x = q() * w, y = q() * h, l = 6 + q() * 26, a = Math.atan2(h - y, x - w / 2); c.strokeStyle = q() > 0.5 ? `rgba(255,120,120,${0.05 + 0.12 * q()})` : `rgba(150,0,24,${0.04 + 0.10 * q()})`; c.lineWidth = 1 + 2 * q(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y - Math.sin(a) * l); c.stroke(); } const gr = c.createRadialGradient(w / 2, h, h * 0.6, w / 2, h, h); gr.addColorStop(0, 'rgba(255,90,100,0)'); gr.addColorStop(1, 'rgba(255,170,160,0.55)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1 / (2 * r), 1 / r); tex.offset.set(0.5, 0);
  const flesh = phys('#ffffff', { map: tex, roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.2, emissive: '#5a0610', emissiveIntensity: 0.35 });
  mesh(g, ex(sec(0, r * 0.86)), flesh); mesh(g, ex(sec(r * 0.862, r * 0.93)), phys('#eef2c8', { roughness: 0.4, clearcoat: 0.4 })); mesh(g, ex(sec(r * 0.931, r)), phys('#1f7a34', { roughness: 0.3, clearcoat: 0.8 }));
  const sd = phys('#1a0f0c', { roughness: 0.2, clearcoat: 1 }), q = mulberry(5);
  for (const rr of [0.5, 0.66, 0.76]) for (let k = 0; k < Math.round(rr * 9); k++) { const a = Math.PI / 2 + lerp(-half * 0.82, half * 0.82, (k + 0.3 + 0.4 * q()) / Math.round(rr * 9)), d = r * (rr + 0.03 * (q() - 0.5)); for (const f of [-1, 1]) { const m = mesh(g, new THREE.SphereGeometry(1, 12, 8).scale(r * 0.017, r * 0.030, 0.0022), sd, [Math.cos(a) * d, Math.sin(a) * d, f * th * 0.5]); m.rotation.z = a - Math.PI / 2; } }
  return g;
}
