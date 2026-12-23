// The rope cutter: a made-up travelling salesman. Top hat, huge curled moustache, plum tailcoat, mustard waistcoat.
import * as THREE from 'three';
import { v3, lerp, smooth, clamp, mesh, canvasTex, mulberry } from '../core.js';
import { phys, box, cyl, TAU } from './util.js';

export const SELLER_LOOK = { height: 1.84, skin: '#d9a184', hair: '#2a1710', beard: '#2a1710', brow: '#24130d', iris: '#3f6b4a', polo: '#5a1f3d', jeans: '#4b4a52', shoes: '#15110f', sole: '#2a1c14', lace: '#2a201c', glasses: false, stache: true, perky: true, under: '#5a3a2e', closed: true, buttons: '#e8b548', hairDensity: 520000 };
// the 1854 helper up on the beam: shirt sleeves and a cap
export const HELPER_LOOK = { height: 1.68, skin: '#c08a68', hair: '#4a2c18', beard: '#4a2c18', brow: '#3a2414', iris: '#4a3a2a', polo: '#d8cdb4', jeans: '#4a3b2c', shoes: '#241a12', sole: '#1c140e', lace: '#1c140e', glasses: false, stache: false, closed: true, hairDensity: 420000 };

const tag = (g) => { g.traverse((m) => { m.userData.noBody = true; m.frustumCulled = false; }); return g; };
export function topHat(felt = '#17131a', band = '#c8372e') {
  const g = new THREE.Group(); g.name = 'top hat'; const f = phys(felt, { roughness: 0.55, sheen: 0.9, sheenRoughness: 0.35, sheenColor: new THREE.Color('#7a6f8a') });
  const L = [[0.0, 0.205], [0.080, 0.205], [0.0985, 0.202], [0.102, 0.195], [0.0965, 0.15], [0.0905, 0.08], [0.0905, 0.02], [0.094, 0.006], [0.115, 0.001], [0.150, 0.003], [0.158, 0.006], [0.1585, 0.001], [0.150, -0.003], [0.112, -0.004], [0.0885, -0.002], [0.0885, 0.02]].map((q) => new THREE.Vector2(...q));
  const m = mesh(g, new THREE.LatheGeometry(L, 72, Math.PI), f); m.material.side = THREE.DoubleSide; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, p.getZ(i)); if (r > 0.105 && y < 0.05) p.setY(i, y + 0.030 * (x / 0.158) ** 2 * smooth((r - 0.1) / 0.06)); } p.needsUpdate = true; m.geometry.computeVertexNormals();
  mesh(g, new THREE.CylinderGeometry(0.0925, 0.0922, 0.036, 64, 1, true), phys(band, { roughness: 0.5, sheen: 0.7 }), [0, 0.030, 0]); g.scale.set(1.0, 1.12, 1.16); return g;
}
const hairBump = () => canvasTex(256, 64, (g, w, h) => { const r = mulberry(5); g.fillStyle = '#777'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${0.2 + 0.5 * r()})`; g.lineWidth = 0.6 + r() * 1.4; const y = r() * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (r() - 0.5) * 5); g.stroke(); } }, { repeat: [1, 3], srgb: false });
function curl(s, M) {                                          // one side of the moustache: thick by the lip, a full curl at the tip
  const P = [], R = [], uv = [], n = 60; for (let i = 0; i <= n; i++) { const u = i / n; let x, y, z; if (u < 0.55) { const k = u / 0.55; x = lerp(0.002, 0.062, k); y = -0.004 - 0.011 * Math.sin(k * Math.PI * 0.85); z = 0.012 - 0.030 * k * k; } else { const k = (u - 0.55) / 0.45, a = -Math.PI / 2 + k * TAU * 0.86, r = lerp(0.022, 0.009, k); const cx = 0.066 + 0.006 * k, cy = 0.0065; x = cx + Math.cos(a) * r; y = cy + Math.sin(a) * r; z = -0.018 - 0.004 * k; } P.push(v3(s * x, y, z)); R.push(Math.max(0.0012, 0.0115 * Math.pow(1 - u, 0.72) * smooth(0.45 + u * 5))); }
  const seg = 18, pos = [], ix = []; for (let i = 0; i <= n; i++) { const T = P[Math.min(n, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize(), A = v3(0, 0, 1).addScaledVector(T, -T.z).normalize(), B = T.clone().cross(A); for (let k = 0; k <= seg; k++) { const a = k / seg * TAU, rr = R[i] * (1 + 0.10 * Math.sin(a * 9 + i * 0.25)); const q = P[i].clone().addScaledVector(A, Math.cos(a) * rr * 0.8).addScaledVector(B, Math.sin(a) * rr * 1.1); pos.push(q.x, q.y, q.z); uv.push(i / n * 2, k / seg); } }
  for (let i = 0; i < n; i++) for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k; ix.push(a, a + 1, a + seg + 1, a + 1, a + seg + 2, a + seg + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, M); m.castShadow = true; return m;
}
export function dressSeller(H, scene) {
  const LM = H.LM, coat = phys('#5a1f3d', { roughness: 0.8, sheen: 0.7, sheenColor: new THREE.Color('#a05a80'), side: THREE.DoubleSide }), gold = phys('#e8b548', { metalness: 0.95, roughness: 0.25 }), white = phys('#f4efe4', { roughness: 0.75 });
  const hat = topHat(); hat.position.set(0, LM.eyY + 0.070, LM.lz - 0.103); hat.rotation.x = -0.09; H.headG.add(hat); H.hat = hat; tag(hat);
  const mo = new THREE.Group(); mo.name = 'moustache'; const mm = phys('#2c1810', { roughness: 0.5, bumpMap: hairBump(), bumpScale: 2.2, sheen: 0.8, sheenColor: new THREE.Color('#8a5a3a') }); mo.add(curl(-1, mm), curl(1, mm)); mo.position.set(0, LM.lt + 0.0075, LM.lz + 0.002); mo.scale.set(1.12, 1.12, 1.0); H.headG.add(mo); H.mo = mo; tag(mo);
  // waistcoat, shirt front, bow tie, lapels: laid on the shirt, carried by the chest bone
  const S = H.cloth.shirt, rc = new THREE.Raycaster(); S.computeBoundingSphere(); H.root.updateMatrixWorld(true); const front = (x, y) => { rc.set(v3(x, y, 0.8), v3(0, 0, -1)); const h = rc.intersectObject(S, false)[0]; return h ? h.point.z : 0.10; };
  const T = new THREE.Group(); scene.add(T); const k = H.P.height / 1.772, nY = 1.4958 * k + 0.026, bot = nY - 0.46;
  const patch = (x0, x1, y0, y1, dz, M, n = 14, m = 26) => { const P = [], I = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const v = j / m, y = lerp(y0, y1, v), x = lerp(x0(v), x1(v), i / n), e = Math.min(i, n - i) / n; P.push(x, y, front(x, y) + dz * (0.35 + 0.65 * smooth(e * 5))); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const o = mesh(T, g, M); o.material.side = THREE.DoubleSide; return o; };
  patch(() => -0.088, () => 0.088, nY - 0.075, bot, 0.007, phys('#e0a52c', { roughness: 0.7, sheen: 0.6, sheenColor: new THREE.Color('#fff0b0') }));
  patch((v) => -0.050 * (1 - v), (v) => 0.050 * (1 - v), nY - 0.050, nY - 0.20, 0.012, white, 10, 14);
  for (const s of [-1, 1]) patch((v) => s * lerp(0.050, 0.030, v) + s * 0.0, (v) => s * lerp(0.098, 0.105, Math.sin(Math.min(1, v * 1.4) * Math.PI * 0.5)) * (1 - 0.35 * v), nY - 0.052, nY - 0.30, 0.017, coat, 8, 18);
  for (let i = 0; i < 4; i++) { const y = nY - 0.235 - i * 0.055; mesh(T, new THREE.SphereGeometry(0.0085, 16, 12).scale(1, 1, 0.55), gold, [0, y, front(0, y) + 0.0085]); }
  { const y = nY - 0.048, z = front(0, nY - 0.075) + 0.020, red = phys('#c8372e', { roughness: 0.5, sheen: 0.8 }); mesh(T, box(0.020, 0.022, 0.018, 0.006), red, [0, y, z]); for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(0.0225, 0.0095, 0.046, 22, 4).rotateZ(-s * Math.PI / 2).scale(1, 1, 0.42); mesh(T, g, red, [s * 0.031, y, z - 0.002]).rotation.z = s * 0.08; } }
  T.updateMatrixWorld(true); { H.chest.updateWorldMatrix(true, false); const m = new THREE.Matrix4().copy(H.chest.matrixWorld).invert().multiply(T.matrixWorld); m.decompose(T.position, T.quaternion, T.scale); H.chest.add(T); } tag(T);
  // the tails of the coat: hang from the hips, open at the front
  { const n = 48, m = 12, P = [], I = [], hy = 0; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const v = j / m, a = lerp(1.28 + 0.25 * v, TAU - 1.28 - 0.25 * v, i / n), c = Math.cos(a), s = Math.sin(a), op = lerp(1, 0.35, v), b = 0.62 + (a - Math.PI) * 0; void b; const fr = Math.max(0, c); const rx = lerp(0.186, 0.200, v), rz = lerp(0.150, 0.185, v); const w = 0.006 * v * Math.sin(a * 11), y = hy + 0.045 - lerp(0.0, 0.54, v) * lerp(1, 0.62, fr) ; void op; P.push(s * (rx + w), y, c * (rz + w) + 0.004 - 0.03 * v * (c < 0 ? 1 : 0)); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; I.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const o = mesh(H.hips, g, coat); o.name = 'coat tails'; o.userData.noBody = true; o.frustumCulled = false; H.tails = o; }
  // white cuffs
  for (const s of ['L', 'R']) { const c = mesh(H.arms[s].wr, new THREE.CylinderGeometry(0.033, 0.036, 0.030, 28, 1, true).scale(1, 1, 0.82), white, [0, 0.022, 0]); c.material.side = THREE.DoubleSide; c.userData.noBody = true; }
  void clamp; void cyl; return H;
}
export function flatCap(H, color = '#5b4a38') {
  const m = phys(color, { roughness: 0.95, sheen: 0.4 }), c = new THREE.Group(); c.position.set(0, H.LM.eyY + 0.058, H.LM.lz - 0.100); c.rotation.x = -0.06; H.headG.add(c);
  mesh(c, new THREE.SphereGeometry(1, 40, 20, 0, TAU, 0, Math.PI * 0.52).scale(0.098, 0.062, 0.122), m, [0, 0.006, 0.004]); const b = mesh(c, new THREE.CylinderGeometry(0.075, 0.082, 0.007, 36, 1, false, -1.25, 2.5), m, [0, 0.002, 0.052]); b.rotation.x = 0.16; tag(c);
}
export function makeAxe() {
  const g = new THREE.Group(); g.name = 'axe'; const w = phys('#b9793f', { roughness: 0.55, clearcoat: 0.35 }), st = phys('#d9e0e6', { metalness: 0.95, roughness: 0.18 }), red = phys('#c9302a', { roughness: 0.4, clearcoat: 0.6, metalness: 0.3 });
  // the handle runs along +y from the hand (0) to the head (0.62); the blade points to +x
  const c = new THREE.CatmullRomCurve3([v3(0.012, -0.16, 0), v3(-0.004, -0.08, 0), v3(0.004, 0.12, 0), v3(0, 0.40, 0), v3(0, 0.665, 0)]); mesh(g, new THREE.TubeGeometry(c, 50, 0.0118, 14), w).scale.z = 0.8;
  mesh(g, new THREE.SphereGeometry(0.0175, 18, 12), w, [0.013, -0.165, 0]);
  const s = new THREE.Shape(); s.moveTo(-0.055, 0.038); s.lineTo(0.03, 0.040); s.quadraticCurveTo(0.09, 0.046, 0.135, 0.100); s.quadraticCurveTo(0.172, 0.0, 0.132, -0.110); s.quadraticCurveTo(0.085, -0.045, 0.03, -0.038); s.lineTo(-0.055, -0.036); s.closePath();
  const hg = new THREE.ExtrudeGeometry(s, { depth: 0.034, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2, curveSegments: 20 }); hg.translate(0, 0, -0.017); const p = hg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) * lerp(1, 0.05, smooth((x - 0.01) / 0.13))); } hg.computeVertexNormals(); const hd = mesh(g, hg, red, [0, 0.62, 0]); hd.name = 'axe head';
  const e = new THREE.Shape(); e.moveTo(0.108, 0.070); e.lineTo(0.138, 0.104); e.quadraticCurveTo(0.176, 0.0, 0.135, -0.114); e.lineTo(0.106, -0.070); e.quadraticCurveTo(0.135, 0.0, 0.108, 0.070); const eg = new THREE.ExtrudeGeometry(e, { depth: 0.0085, bevelEnabled: false, curveSegments: 20 }); eg.translate(0, 0, -0.00425); { const q = eg.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) * lerp(2.1, 0.25, smooth((q.getX(i) - 0.10) / 0.07))); } eg.computeVertexNormals(); mesh(g, eg, st, [0, 0.62, 0]);
  g.traverse((m) => { m.userData.noBody = true; }); return g;
}
