// Episode 18 sets (photo-scanned Poly Haven materials + detailed procedural props). Each builder fills a group in its own
// local space and returns the handles the world animates. Units: metres (the macro / explainer sets are scaled up).
import * as THREE from 'three';
import { v3, mulberry, canvasTex, mesh, clamp, smooth, woodTex } from '../core.js';
import { fbm } from '../real.js';
import { phMat } from '../ph.js';
import { surfaceMaps, surfaceMat, makeGrassField, smokePuff } from '../realworld.js';
import { makeMosquito, makeSwarm, makeSpark, makeLarva, makeFish, makeBird, makeOrchid, makePollinium, makeNet, makeClock, makeButton, noOcc, tube } from './props.js';

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
const ground = (m) => { m.userData.ground = true; return m; };
// a height-field ground (PlaneGeometry displaced by h(x, z)), photo material tiled rep times over size
function terrain(size, seg, h, mat) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, h(p.getX(i), p.getZ(i)));
  g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return ground(m);
}
// soft radial alpha (for decals that blend into the ground)
const radialAlpha = (inner = 0.6) => canvasTex(256, 256, (x, w, h) => { const gr = x.createRadialGradient(w / 2, h / 2, w * 0.5 * inner, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#000'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }, { srgb: false });

// ---------------------------------------------------------------- foliage: a leafy tree (bark trunk + branches + leaf-card clusters)
let _leafTex = null;
const leafTex = () => _leafTex || (_leafTex = canvasTex(256, 256, (x, w, h) => {
  x.clearRect(0, 0, w, h); const r = mulberry(12);
  for (let i = 0; i < 46; i++) { const cx = 20 + r() * (w - 40), cy = 20 + r() * (h - 40), a = r() * 6.28, L = 26 + r() * 22; x.save(); x.translate(cx, cy); x.rotate(a);
    const gr = x.createLinearGradient(-L, 0, L, 0); const c = [[52, 92, 34], [74, 116, 42], [96, 132, 52], [60, 100, 40]][i % 4]; gr.addColorStop(0, `rgb(${c[0] * 0.7},${c[1] * 0.7},${c[2] * 0.7})`); gr.addColorStop(1, `rgb(${c[0]},${c[1]},${c[2]})`);
    x.fillStyle = gr; x.beginPath(); x.moveTo(-L, 0); x.quadraticCurveTo(0, -L * 0.42, L, 0); x.quadraticCurveTo(0, L * 0.42, -L, 0); x.fill(); x.strokeStyle = 'rgba(30,50,20,0.5)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-L, 0); x.lineTo(L, 0); x.stroke(); x.restore(); }
}));
export function makeTree(seed = 1, H = 7, { tint = '#ffffff', leaves = 900 } = {}) {
  const r = mulberry(seed), g = new THREE.Group();
  const bark = phMat('bark_willow_02', [1, 3]);
  const trunkTop = v3((r() - 0.5) * 0.8, H * 0.55, (r() - 0.5) * 0.8);
  mesh(g, tube([v3(0, -0.2, 0), v3(0.05, H * 0.2, 0), trunkTop], [0.28 * H / 7, 0.22 * H / 7, 0.16 * H / 7], 12), bark);
  const ends = [];
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + r(), up = H * (0.55 + 0.35 * r()); const e = v3(Math.cos(a) * H * 0.3, up, Math.sin(a) * H * 0.3); const mid = trunkTop.clone().lerp(e, 0.5).add(v3(0, H * 0.06, 0)); mesh(g, tube([trunkTop, mid, e], [0.1 * H / 7, 0.06 * H / 7, 0.03 * H / 7], 8), bark); ends.push(e); }
  const geo = new THREE.PlaneGeometry(1.1, 1.1);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ map: leafTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75, color: tint }), leaves);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), c = new THREE.Color();
  for (let i = 0; i < leaves; i++) { const e = ends[i % ends.length]; const d = v3(r() - 0.5, (r() - 0.35) * 0.8, r() - 0.5).normalize().multiplyScalar(H * 0.28 * Math.cbrt(r())); const p = e.clone().add(d); E.set(r() * 6, r() * 6, r() * 6); Q.setFromEuler(E); const s = 0.6 + r() * 0.7; M4.compose(p, Q, v3(s, s, s)); im.setMatrixAt(i, M4); c.setHSL(0.24 + r() * 0.06, 0.45, 0.32 + 0.18 * r() + 0.1 * (d.y / H)); im.setColorAt(i, c); }
  im.castShadow = true; im.receiveShadow = true; noOcc(im); g.add(im);
  return g;
}
// reeds + cattails (instanced blades) around a point list
function reeds(parent, spots, seed = 3) {
  const r = mulberry(seed);
  const blade = new THREE.PlaneGeometry(0.03, 1, 1, 6); blade.translate(0, 0.5, 0); { const p = blade.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - y * 0.85)); p.setZ(i, 0.12 * y * y); } } blade.computeVertexNormals();
  const n = spots.length * 70; const im = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide, roughness: 0.65 }), n);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), c = new THREE.Color(); let k = 0;
  const heads = [];
  for (const [x, z, rad] of spots) for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * rad; E.set((r() - 0.5) * 0.3, r() * 6.28, (r() - 0.5) * 0.3); Q.setFromEuler(E); const h = 0.8 + r() * 1.1; M4.compose(v3(x + Math.cos(a) * d, -0.1, z + Math.sin(a) * d), Q, v3(1, h, 1)); im.setMatrixAt(k, M4); c.setHSL(0.17 + r() * 0.07, 0.4 + r() * 0.2, 0.22 + r() * 0.16); im.setColorAt(k, c); k++; if (r() < 0.12) heads.push([x + Math.cos(a) * d, h * 0.95, z + Math.sin(a) * d, r()]); }
  im.count = k; noOcc(im); im.castShadow = true; im.receiveShadow = true; parent.add(im);
  const brown = new THREE.MeshPhysicalMaterial({ color: '#5a3a22', roughness: 0.9, sheen: 0.6, sheenColor: new THREE.Color('#a07850') });
  for (const [x, y, z, q] of heads) { const st = mesh(parent, new THREE.CylinderGeometry(0.006, 0.008, y, 5), std('#6a7a3a'), [x, y / 2 - 0.1, z]); st.rotation.z = (q - 0.5) * 0.08; const hd = mesh(parent, new THREE.CapsuleGeometry(0.022, 0.16, 4, 10), brown, [x, y + 0.02, z]); void hd; noOcc(st); noOcc(hd); }
  return im;
}
// lily pads (a notched disc) + a few white flowers
function lilies(parent, spots, y, seed = 5) {
  const r = mulberry(seed);
  const padTex = canvasTex(256, 256, (x, w, h) => { const gr = x.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, '#5a8a32'); gr.addColorStop(1, '#2e5a1e'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(160,200,110,0.4)'; x.lineWidth = 2; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28; x.beginPath(); x.moveTo(w / 2, h / 2); x.lineTo(w / 2 + Math.cos(a) * w / 2, h / 2 + Math.sin(a) * h / 2); x.stroke(); } });
  const padM = new THREE.MeshPhysicalMaterial({ map: padTex, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  const petM = new THREE.MeshPhysicalMaterial({ color: '#fbf6f0', roughness: 0.35, sheen: 1, sheenColor: new THREE.Color('#ffe0f0'), transmission: 0.2, side: THREE.DoubleSide });
  for (const [x, z] of spots) { const s = 0.12 + r() * 0.14; const p = mesh(parent, new THREE.CircleGeometry(s, 40, 0.3, Math.PI * 2 - 0.3).rotateX(-Math.PI / 2), padM, [x, y + 0.004, z], { cast: false }); p.rotation.y = r() * 6.28; noOcc(p);
    if (r() < 0.25) { const f = new THREE.Group(); f.position.set(x + 0.03, y + 0.01, z); parent.add(f); for (let i = 0; i < 10; i++) { const pt = mesh(f, new THREE.SphereGeometry(0.035, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), petM, [0, 0, 0]); pt.scale.set(0.45, 1.2, 1.4); pt.position.set(Math.cos(i * 0.63) * 0.03, 0.02, Math.sin(i * 0.63) * 0.03); pt.rotation.set(0, -i * 0.63, 0.9 - (i % 2) * 0.3); } mesh(f, new THREE.SphereGeometry(0.015, 10, 8), std('#f0c030', { emissive: '#604000' }), [0, 0.03, 0]); noOcc(f); } }
}
// a rock with a photo material, slightly squashed and lumpy
function rock(parent, pos, s, seed, mat) {
  const g = new THREE.IcosahedronGeometry(s, 3); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = v3(p.getX(i), p.getY(i), p.getZ(i)); const k = 1 + 0.28 * (fbm(v.x * 2 / s + seed, v.z * 2 / s, 3, seed) - 0.5) + 0.12 * Math.sin(v.y * 6 / s + seed); v.multiplyScalar(k); v.y *= 0.62; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); const m = mesh(parent, g, mat, pos); m.rotation.y = seed; return m;
}

// ================================================================ P: the pond at dusk (+ the underwater world)
export function buildPond(G) {
  const POND = { cx: 0.6, cz: -5.6, rx: 5.2, rz: 3.6 };
  const inPond = (x, z) => ((x - POND.cx) / POND.rx) ** 2 + ((z - POND.cz) / POND.rz) ** 2;
  const H = (x, z) => { const q = inPond(x, z); const bowl = q < 1.25 ? -0.9 * smooth(clamp((1.25 - q) / 0.55, 0, 1)) : 0; return bowl + 0.25 * (fbm(x * 0.07, z * 0.07, 3, 4) - 0.5) * (q > 1.6 ? 1 : 0.2) + (z < -14 ? (-z - 14) * 0.08 : 0); };
  const WY = -0.08;
  G.add(terrain(160, 260, H, phMat('sparse_grass', 70)));
  // the shore: mud blending into the grass, and the pond bed
  const shore = new THREE.Mesh(new THREE.RingGeometry(0.62, 1.32, 96, 6).rotateX(-Math.PI / 2), phMat('brown_mud_02', 6, { transparent: true, alphaMap: canvasTex(256, 16, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#000'); gr.addColorStop(0.25, '#fff'); gr.addColorStop(0.6, '#fff'); gr.addColorStop(1, '#000'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }, { srgb: false }) }));
  { const p = shore.geometry.attributes.position, uv = shore.geometry.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), rr = Math.hypot(x, z); const X = POND.cx + x * POND.rx, Z = POND.cz + z * POND.rz; p.setXYZ(i, X, H(X, Z) + 0.012, Z); uv.setXY(i, (rr - 0.62) / 0.7, Math.atan2(z, x) / 6.28 * 12); } shore.geometry.computeVertexNormals(); }
  shore.receiveShadow = true; G.add(ground(shore));
  const bed = new THREE.Mesh(new THREE.CircleGeometry(1, 96, 0, Math.PI * 2).rotateX(-Math.PI / 2), phMat('brown_mud_02', 10));
  { const p = bed.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const X = POND.cx + p.getX(i) * POND.rx * 1.08, Z = POND.cz + p.getZ(i) * POND.rz * 1.08; p.setXYZ(i, X, H(X, Z) + 0.01, Z); } bed.geometry.computeVertexNormals(); }
  G.add(ground(bed));
  // the water: a reflective surface with moving ripple normals; and its underside (seen from under the water)
  const ripN = canvasTex(512, 512, (x, w, h) => { const img = x.createImageData(w, h); for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) { const f = (a, b) => fbm(a / 40, b / 40, 4, 9); const dx = f(xx + 1, y) - f(xx - 1, y), dy = f(xx, y + 1) - f(xx, y - 1); const i = (y * w + xx) * 4; img.data[i] = 128 + dx * 900; img.data[i + 1] = 128 + dy * 900; img.data[i + 2] = 255; img.data[i + 3] = 255; } x.putImageData(img, 0, 0); }, { repeat: [14, 10], srgb: false });
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#101a16', roughness: 0.06, metalness: 0.0, normalMap: ripN, normalScale: new THREE.Vector2(0.22, 0.22), clearcoat: 0.6, clearcoatRoughness: 0.05, transparent: true, opacity: 0.95, envMapIntensity: 0.45, ior: 1.33, specularIntensity: 1 }));
  water.scale.set(POND.rx * 1.06, 1, POND.rz * 1.06); water.position.set(POND.cx, WY, POND.cz); water.receiveShadow = true; G.add(water);
  const under = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#7fb8a8', transparent: true, opacity: 0.9, side: THREE.FrontSide, map: canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#9ad0c0'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const r2 = mulberry(i + 3)(); x.strokeStyle = `rgba(255,255,240,${0.15 + 0.2 * r2})`; x.lineWidth = 2; x.beginPath(); x.arc(mulberry(i)() * w, mulberry(i + 9)() * h, 6 + 20 * r2, 0, 7); x.stroke(); } }, { repeat: [10, 7] }), fog: true }));
  under.scale.copy(water.scale); under.position.set(POND.cx, WY - 0.004, POND.cz); noOcc(under); G.add(under);
  // underwater life near the dive spot: water plants, sticks, pebbles
  const WU = v3(2.6, WY, -3.9);
  const weedM = new THREE.MeshPhysicalMaterial({ color: '#4a7a30', roughness: 0.5, transmission: 0.3, side: THREE.DoubleSide });
  { const r = mulberry(77); for (let i = 0; i < 26; i++) { const x = WU.x - 1.2 + r() * 2.4, z = WU.z - 1.6 + r() * 1.2, y0 = H(x, z); const h2 = Math.min(-WY + y0 - 0.06, 0.25 + r() * 0.4); const pts = []; for (let k = 0; k <= 5; k++) pts.push(v3(x + 0.04 * Math.sin(k + i), y0 + h2 * k / 5, z + 0.04 * Math.cos(k * 1.3 + i))); const m = mesh(G, tube(pts, [0.008, 0.006, 0.004], 5), weedM); noOcc(m); for (let k = 1; k < 5; k++) { const l = mesh(G, new THREE.PlaneGeometry(0.06, 0.012), weedM, [pts[k].x, pts[k].y, pts[k].z], { cast: false }); l.rotation.set(r() * 3, r() * 3, r() * 3); noOcc(l); } } }
  { const r = mulberry(78); const pm = phMat('lichen_rock', 1, { color: '#a09a8a' }); for (let i = 0; i < 18; i++) { const x = WU.x - 1 + r() * 2, z = WU.z - 1.4 + r(); rock(G, [x, H(x, z) + 0.01, z], 0.03 + r() * 0.07, i + 40, pm); } }
  // larvae hanging under the surface (siphons up), and the fish
  const LARV = []; { const r = mulberry(81); for (let i = 0; i < 14; i++) { const L = makeLarva(0.0085, i + 1); L.g.position.set(WU.x + (r() - 0.5) * 0.36, WY - 0.004, WU.z + (r() - 0.5) * 0.3 + 0.05); L.g.rotation.set(0, r() * 6, 0.35 * (r() - 0.5)); G.add(L.g); LARV.push(L); } }
  const FISH = makeFish(0.095); G.add(FISH.g);
  // shore: reeds, lily pads, rocks, a little wooden jetty, a stump (for the button), a lantern on a post
  const ring = (a, k = 1.02) => [POND.cx + Math.cos(a) * POND.rx * k, POND.cz + Math.sin(a) * POND.rz * k];
  reeds(G, [[...ring(2.6, 1.0), 0.8], [...ring(3.3, 1.0), 0.6], [...ring(4.1, 1.0), 0.9], [...ring(4.9, 1.02), 0.7], [...ring(5.6, 1.0), 0.6], [...ring(0.6, 1.0), 0.5], [...ring(1.2, 1.02), 0.7], [-3.6, -2.6, 0.5], [4.4, -2.4, 0.45]], 3);
  const lp = []; { const r = mulberry(90); for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = 0.35 + 0.55 * r(); lp.push([POND.cx + Math.cos(a) * POND.rx * d, POND.cz + Math.sin(a) * POND.rz * d]); } }
  lilies(G, lp.filter(([x, z]) => Math.hypot(x - WU.x, z - WU.z) > 0.6), WY, 5);
  const rockM = phMat('lichen_rock', 1);
  { const r = mulberry(91); for (let i = 0; i < 22; i++) { const a = r() * 6.28; const [x, z] = ring(a, 1.08 + 0.2 * r()); if (Math.hypot(x, z) < 2.2) continue; rock(G, [x, H(x, z) - 0.02, z], 0.12 + r() * 0.3, i, rockM); } }
  const plankT = woodTex('#7a5a3e', { planks: 1, seams: 0, seed: 31, dark: 0.6 }); plankT.anisotropy = 8;
  const woodM = new THREE.MeshStandardMaterial({ map: plankT, roughness: 0.85 });
  const JT = new THREE.Group(); JT.position.set(-2.6, 0, -2.6); JT.rotation.y = 0.55; G.add(JT);
  for (let i = 0; i < 12; i++) { const b = mesh(JT, new THREE.BoxGeometry(1.2, 0.04, 0.17), woodM, [0, 0.12 + 0.004 * Math.sin(i), -i * 0.19]); b.rotation.z = 0.01 * Math.sin(i * 3); }
  for (const [x, z] of [[-0.55, 0], [0.55, 0], [-0.55, -1.1], [0.55, -1.1], [-0.55, -2.1], [0.55, -2.1]]) mesh(JT, new THREE.CylinderGeometry(0.06, 0.07, 1.4, 10), phMat('bark_willow_02', [1, 2]), [x, -0.5, z]);
  // the stump (the button sits on it at the end)
  const STUMP = v3(0.05, 0, 0.62);
  const stump = new THREE.Group(); stump.position.copy(STUMP); G.add(stump);
  mesh(stump, new THREE.CylinderGeometry(0.2, 0.26, 0.82, 24), phMat('bark_willow_02', [2, 1]), [0, 0.41, 0]);
  const ringsT = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#c89a68'; x.fillRect(0, 0, w, h); for (let k = 2; k < 128; k += 5 + (k % 3)) { x.strokeStyle = `rgba(90,60,30,${0.25 + 0.2 * Math.sin(k)})`; x.lineWidth = 2; x.beginPath(); x.ellipse(w / 2 + 3, h / 2 - 2, k, k * 0.96, 0, 0, 7); x.stroke(); } x.strokeStyle = 'rgba(60,40,20,0.6)'; x.lineWidth = 3; x.beginPath(); x.moveTo(w / 2, h / 2); x.lineTo(w * 0.9, h * 0.3); x.stroke(); });
  mesh(stump, new THREE.CircleGeometry(0.2, 32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: ringsT, roughness: 0.8 }), [0, 0.821, 0]);
  const BUTTON = makeButton(1); BUTTON.g.position.set(0, 0.822, 0); stump.add(BUTTON.g);
  // the lantern (a warm practical light) on a post by the host
  const LAN = new THREE.Group(); LAN.position.set(-1.05, 0, 0.2); G.add(LAN);
  mesh(LAN, new THREE.CylinderGeometry(0.035, 0.045, 1.25, 10), phMat('bark_willow_02', [1, 2]), [0, 0.62, 0]);
  mesh(LAN, new THREE.BoxGeometry(0.04, 0.04, 0.2), std('#2a2a2a', { metalness: 0.7, roughness: 0.4 }), [0, 1.22, 0.08]);
  const lamp = new THREE.Group(); lamp.position.set(0, 1.1, 0.17); LAN.add(lamp);
  mesh(lamp, new THREE.CylinderGeometry(0.06, 0.07, 0.02, 16), std('#1e1e1e', { metalness: 0.8, roughness: 0.35 }), [0, -0.09, 0]);
  mesh(lamp, new THREE.ConeGeometry(0.075, 0.05, 16), std('#1e1e1e', { metalness: 0.8, roughness: 0.35 }), [0, 0.1, 0]);
  mesh(lamp, new THREE.CylinderGeometry(0.055, 0.055, 0.16, 20, 1, true), new THREE.MeshPhysicalMaterial({ color: '#fff6e0', transmission: 0.9, roughness: 0.05, thickness: 0.01, transparent: true, opacity: 0.4, side: THREE.DoubleSide }), [0, 0, 0], { cast: false });
  const flame = mesh(lamp, new THREE.SphereGeometry(0.018, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffd28a', toneMapped: false }), [0, -0.02, 0], { cast: false }); flame.scale.set(1, 1.7, 1); noOcc(lamp);
  const lampL = new THREE.PointLight('#ffb460', 2.2, 7, 1.6); lampL.position.set(0, 1.1, 0.17); LAN.add(lampL);
  // trees and bushes around; a far treeline (dark silhouettes against the dusk)
  const TREES = [[-6.5, -9, 8, 1], [7.5, -10.5, 9, 2], [-9, -3, 7, 3], [9.5, -4.5, 7.5, 4], [-4, -14, 10, 5], [3, -16, 11, 6], [12, -14, 9, 7], [-12, -12, 8, 8]];
  for (const [x, z, h2, s] of TREES) { const t = makeTree(s, h2); t.position.set(x, H(x, z), z); t.rotation.y = s; G.add(t); }
  { const r = mulberry(55); const blob = new THREE.IcosahedronGeometry(1, 2); const bm = new THREE.MeshStandardMaterial({ color: '#1c2a18', roughness: 1, flatShading: false }); const n = 160, im = new THREE.InstancedMesh(blob, bm, n); const M4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const a = -1.9 - r() * 2.6 + Math.PI, d = 34 + r() * 30; const x = Math.cos(a) * d * 1.1, z = Math.sin(a) * d - 6; const s = 3 + r() * 5; M4.compose(v3(x, s * 0.7 + H(x, z), z), new THREE.Quaternion(), v3(s, s * (1.1 + r() * 0.6), s)); im.setMatrixAt(i, M4); } noOcc(im); G.add(im); }
  // grass blades around the host and the shore
  const grass = makeGrassField({ count: 70000, radius: 13, centre: v3(0, 0, -2), seed: 9, avoid: [[POND.cx, POND.cz, 4.9], [STUMP.x, STUMP.z, 0.32], [-1.05, 0.2, 0.12], [0, 0, 0.25]], hue: [0.2, 0.3], sat: [0.35, 0.55], lum: [0.18, 0.32], tall: 1.1 });
  { const p = new THREE.Matrix4(), q = v3(); for (let i = 0; i < grass.count; i++) { grass.getMatrixAt(i, p); q.setFromMatrixPosition(p); if (inPond(q.x, q.z) < 1.22) { p.makeScale(0, 0, 0); } else { p.elements[13] += H(q.x, q.z); } grass.setMatrixAt(i, p); } grass.instanceMatrix.needsUpdate = true; }
  G.add(grass);
  // the swarm over the water (a mating swarm, dancing); and new insects for later: dragonflies, moths, midges
  const SW = makeSwarm(320, 0.011); G.add(SW);
  const SPARK = Array.from({ length: 48 }, () => { const s = makeSpark(); G.add(s); return s; });
  const DRAG = Array.from({ length: 4 }, (_, i) => { const d = makeDragonfly(0.1, i); G.add(d.g); return d; });
  const MOTH = Array.from({ length: 3 }, (_, i) => { const m = makeMoth(0.06, i); G.add(m.g); return m; });
  const MIDGE = makeSwarm(160, 0.006, '#3a4030'); G.add(MIDGE);
  return { H, WY, POND, WU, LARV, FISH, SW, SPARK, DRAG, MOTH, MIDGE, BUTTON, STUMP, water, under, grass, lampL };
}
// a dragonfly: a long blue abdomen, big eyes, four clear wings that flick
export function makeDragonfly(L = 0.075, seed = 0) {
  const g = new THREE.Group();
  const blue = new THREE.MeshPhysicalMaterial({ color: ['#2a6ad0', '#2a9a6a', '#c84a2a', '#3a7ac0'][seed % 4], roughness: 0.25, metalness: 0.3, clearcoat: 1, iridescence: 0.5 });
  const dark = new THREE.MeshPhysicalMaterial({ color: '#1a1e24', roughness: 0.3, clearcoat: 1 });
  const ab = mesh(g, new THREE.CylinderGeometry(L * 0.04, L * 0.05, L * 0.75, 10), blue, [-L * 0.42, 0, 0]); ab.rotation.z = Math.PI / 2;
  const th = mesh(g, new THREE.SphereGeometry(L * 0.09, 14, 10), dark, [0, 0, 0]); th.scale.set(1.4, 1, 1);
  for (const z of [-1, 1]) mesh(g, new THREE.SphereGeometry(L * 0.07, 14, 10), blue, [L * 0.13, L * 0.02, z * L * 0.05]);
  const wm = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.28, side: THREE.DoubleSide, iridescence: 1, roughness: 0.1, depthWrite: false });
  const W = [];
  for (const [x, z] of [[L * 0.03, 1], [L * 0.03, -1], [-L * 0.1, 1], [-L * 0.1, -1]]) { const p = new THREE.Group(); p.position.set(x, L * 0.06, 0); g.add(p); const w = mesh(p, new THREE.PlaneGeometry(L * 0.18, L * 0.62).translate(0, L * 0.31, 0).rotateX(-Math.PI / 2), wm, [0, 0, 0], { cast: false }); if (z < 0) w.rotation.y = Math.PI; W.push([p, z]); }
  noOcc(g);
  return { g, flap(t, ph = 0) { for (const [p, z] of W) p.rotation.x = z * 0.35 * Math.sin(t * 32 + ph); } };
}
export function makeMoth(L = 0.04, seed = 0) {
  const g = new THREE.Group(); const wt = canvasTex(128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#b8a078'; x.beginPath(); x.moveTo(0, h / 2); x.quadraticCurveTo(w * 0.4, 0, w, h * 0.2); x.quadraticCurveTo(w * 0.8, h * 0.8, 0, h / 2); x.fill(); x.fillStyle = 'rgba(80,60,40,0.5)'; x.beginPath(); x.arc(w * 0.55, h * 0.35, 8, 0, 7); x.fill(); });
  const wm = new THREE.MeshStandardMaterial({ map: wt, transparent: true, side: THREE.DoubleSide, roughness: 0.9, alphaTest: 0.3 });
  mesh(g, new THREE.CapsuleGeometry(L * 0.08, L * 0.4, 4, 8).rotateZ(Math.PI / 2), std('#8a7458'), [0, 0, 0]);
  const W = []; for (const z of [-1, 1]) { const p = new THREE.Group(); g.add(p); const w = mesh(p, new THREE.PlaneGeometry(L * 0.7, L * 0.7).translate(0, L * 0.35, 0).rotateX(-Math.PI / 2), wm, [0, 0, 0], { cast: false }); if (z < 0) w.rotation.y = Math.PI; W.push([p, z]); }
  noOcc(g); return { g, flap(t, ph = 0) { for (const [p, z] of W) p.rotation.x = z * (0.3 + 0.7 * Math.sin(t * 22 + ph)); } };
}

// ================================================================ R: the bedroom at 3 a.m.
export function buildBedroom(G) {
  const W = 4.2, D = 4.6, HH = 2.6;
  G.add(ground(mesh(null, new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), phMat('wood_floor', [2, 2.2]), [0, 0, 0])));
  const wallM = phMat('painted_plaster_wall', [2, 1.3], { color: '#c8ccd8' });
  const back = mesh(G, new THREE.PlaneGeometry(W, HH), wallM, [0, HH / 2, -D / 2]);
  const left = mesh(G, new THREE.PlaneGeometry(D, HH), wallM, [-W / 2, HH / 2, 0]); left.rotation.y = Math.PI / 2;
  const right = mesh(G, new THREE.PlaneGeometry(D, HH), wallM, [W / 2, HH / 2, 0]); right.rotation.y = -Math.PI / 2;
  mesh(G, new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), std('#d8dae0'), [0, HH, 0]);
  void back;
  // window on the left wall (moonlight), with curtains
  const win = new THREE.Group(); win.position.set(-W / 2 + 0.01, 1.45, -0.6); win.rotation.y = Math.PI / 2; G.add(win);
  const night = canvasTex(512, 512, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a1430'); gr.addColorStop(1, '#22345a'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = '#e8eeff'; x.beginPath(); x.arc(w * 0.7, h * 0.25, 30, 0, 7); x.fill(); x.fillStyle = '#0c1020'; for (let i = 0; i < 9; i++) x.fillRect(i * 60 - 10, h * (0.72 + 0.05 * Math.sin(i * 2)), 54, h); });
  mesh(win, new THREE.PlaneGeometry(1.1, 1.2), new THREE.MeshBasicMaterial({ map: night, toneMapped: true }), [0, 0, -0.005], { cast: false });
  const frameM = std('#eceae4', { roughness: 0.5 });
  for (const [x, y, w, h] of [[0, 0.62, 1.22, 0.06], [0, -0.62, 1.22, 0.08], [-0.58, 0, 0.06, 1.3], [0.58, 0, 0.06, 1.3], [0, 0, 0.04, 1.2], [0, 0.05, 1.1, 0.04]]) mesh(win, new THREE.BoxGeometry(w, h, 0.06), frameM, [x, y, 0.02]);
  const curtM = phMat('rough_linen', [2, 3], { color: '#5a6a9a', side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const cg = new THREE.PlaneGeometry(0.5, 1.9, 24, 4); const p = cg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.04 * Math.sin(p.getX(i) * 40)); cg.computeVertexNormals(); mesh(win, cg, curtM, [s * 0.82, -0.12, 0.08]); }
  // the bed: frame, mattress, sheet, two pillows, the duvet over the legs
  const BED = v3(0, 0, -1.25);
  const bedG = new THREE.Group(); bedG.position.copy(BED); G.add(bedG);
  const oak = woodTex('#8a6240', { planks: 4, seams: 1, seed: 13, dark: 0.5 }); oak.anisotropy = 8; const oakM = new THREE.MeshStandardMaterial({ map: oak, roughness: 0.6 });
  mesh(bedG, new THREE.BoxGeometry(1.7, 0.28, 2.15), oakM, [0, 0.2, 0.0]);
  mesh(bedG, new THREE.BoxGeometry(1.75, 1.05, 0.08), oakM, [0, 0.52, -1.05]);
  const linen = phMat('rough_linen', [3, 3], { color: '#eef0f4' });
  const matt = mesh(bedG, new THREE.BoxGeometry(1.6, 0.22, 2.0, 8, 2, 8), linen, [0, 0.45, 0.02]); void matt;
  const pillowG = () => { const g = new THREE.BoxGeometry(0.66, 0.16, 0.42, 16, 6, 12); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.33, y = p.getY(i) / 0.08, z = p.getZ(i) / 0.21; const k = (1 - x * x * 0.5) * (1 - z * z * 0.5); p.setY(i, p.getY(i) * Math.max(0.15, k) * 1.2); } g.computeVertexNormals(); return g; };
  for (const x of [-0.38, 0.38]) { const pl = mesh(bedG, pillowG(), linen, [x, 0.62, -0.78]); pl.rotation.x = -0.5; }
  // duvet: a soft slab over the bed from the waist down, folded back at the top
  const duvM = phMat('fabric_pattern_07', [2, 2], { color: '#ffffff' });
  const dg = new THREE.BoxGeometry(1.68, 0.12, 1.45, 30, 2, 30); { const p = dg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i); const legs = 0.11 * (Math.exp(-(((x - 0.11) / 0.1) ** 2)) + Math.exp(-(((x + 0.11) / 0.1) ** 2))) * smooth(clamp((z + 0.72) / 0.3, 0, 1)) * (1 - smooth(clamp((z - 0.55) / 0.2, 0, 1))); const edge = -0.16 * smooth(clamp((Math.abs(x) - 0.62) / 0.22, 0, 1)); p.setY(i, y + legs + edge + 0.012 * Math.sin(x * 19 + z * 7)); } dg.computeVertexNormals(); }
  const duvet = mesh(bedG, dg, duvM, [0, 0.62, 0.3]); duvet.userData.noOcclude = true;
  // nightstand + the clock + a lamp (off) + a glass of water + a book
  const NS = v3(1.2, 0, -1.6);
  const ns = new THREE.Group(); ns.position.copy(NS); G.add(ns);
  mesh(ns, new THREE.BoxGeometry(0.5, 0.55, 0.42), oakM, [0, 0.275, 0]);
  mesh(ns, new THREE.BoxGeometry(0.44, 0.012, 0.01), std('#3a2a1a'), [0, 0.38, 0.212]);
  mesh(ns, new THREE.SphereGeometry(0.018, 10, 8), std('#c8a060', { metalness: 0.9, roughness: 0.3 }), [0, 0.3, 0.22]);
  const CLOCK = makeClock('3:00'); CLOCK.g.position.set(-0.06, 0.55, 0.06); CLOCK.g.rotation.y = -0.35; ns.add(CLOCK.g);
  mesh(ns, new THREE.CylinderGeometry(0.05, 0.07, 0.03, 20), std('#2a2a2e', { metalness: 0.6, roughness: 0.4 }), [0.14, 0.565, -0.08]);
  mesh(ns, new THREE.CylinderGeometry(0.008, 0.008, 0.3, 8), std('#2a2a2e', { metalness: 0.7, roughness: 0.3 }), [0.14, 0.72, -0.08]);
  mesh(ns, new THREE.CylinderGeometry(0.1, 0.15, 0.17, 24, 1, true), phMat('rough_linen', 1, { color: '#e8dcc4', side: THREE.DoubleSide }), [0.14, 0.9, -0.08]);
  mesh(ns, new THREE.CylinderGeometry(0.032, 0.028, 0.11, 20, 1, true), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transmission: 1, roughness: 0.02, thickness: 0.004, side: THREE.DoubleSide, transparent: true }), [0.17, 0.605, 0.1], { cast: false });
  mesh(ns, new THREE.CylinderGeometry(0.029, 0.026, 0.07, 20), new THREE.MeshPhysicalMaterial({ color: '#cfe4ff', transmission: 1, roughness: 0.02, thickness: 0.05, transparent: true }), [0.17, 0.585, 0.1], { cast: false });
  mesh(ns, new THREE.BoxGeometry(0.16, 0.03, 0.22), std('#7a2a2a'), [0.1, 0.565, 0.1]).rotation.y = 0.3;
  // a framed picture, a rug, a chair with clothes
  const pic = canvasTex(256, 320, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e8b070'); gr.addColorStop(1, '#3a5a7a'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = '#2a3a4a'; x.beginPath(); x.moveTo(0, h * 0.7); x.lineTo(w * 0.35, h * 0.45); x.lineTo(w * 0.6, h * 0.62); x.lineTo(w, h * 0.4); x.lineTo(w, h); x.lineTo(0, h); x.fill(); });
  mesh(G, new THREE.BoxGeometry(0.62, 0.78, 0.03), std('#2a2420'), [-1.1, 1.6, -D / 2 + 0.02]); mesh(G, new THREE.PlaneGeometry(0.54, 0.7), new THREE.MeshStandardMaterial({ map: pic, roughness: 0.5 }), [-1.1, 1.6, -D / 2 + 0.036], { cast: false });
  const rug = canvasTex(512, 256, (x, w, h) => { x.fillStyle = '#6a3a3a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d8c09a'; x.lineWidth = 8; x.strokeRect(20, 20, w - 40, h - 40); x.lineWidth = 3; x.strokeRect(40, 40, w - 80, h - 80); for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(w / 2, h / 2, 14 + i * 14, 0, 7); x.stroke(); } });
  mesh(G, new THREE.PlaneGeometry(1.8, 1.1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: rug, roughness: 0.95 }), [0, 0.004, 0.55], { cast: false });
  const CH = new THREE.Group(); CH.position.set(1.5, 0, 0.9); CH.rotation.y = -2.2; G.add(CH);
  mesh(CH, new THREE.BoxGeometry(0.44, 0.04, 0.42), oakM, [0, 0.45, 0]); mesh(CH, new THREE.BoxGeometry(0.44, 0.5, 0.04), oakM, [0, 0.72, -0.2]);
  for (const [x, z] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) mesh(CH, new THREE.BoxGeometry(0.035, 0.45, 0.035), oakM, [x, 0.225, z]);
  const cloth = new THREE.BoxGeometry(0.4, 0.05, 0.5, 10, 1, 10); { const p = cloth.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.03 * Math.sin(p.getX(i) * 18) - 0.12 * Math.max(0, p.getZ(i) - 0.15) * 4); } cloth.computeVertexNormals();
  mesh(CH, cloth, phMat('rough_linen', 1, { color: '#3a5a8a' }), [0, 0.5, 0.05]);
  const moonL = new THREE.SpotLight('#9ab4ff', 18, 9, 0.5, 0.6, 1.2); moonL.position.set(-W / 2 - 1.2, 2.2, -0.6); moonL.target.position.set(0, 0.6, -1.0); moonL.castShadow = true; moonL.shadow.mapSize.set(1024, 1024); moonL.shadow.bias = -0.0004; G.add(moonL, moonL.target);
  const clockL = new THREE.PointLight('#ff3020', 0.5, 1.4, 1.5); clockL.position.copy(NS).add(v3(-0.06, 0.62, 0.2)); G.add(clockL);
  return { BED, NS, CLOCK, duvet, mattTop: 0.56, moonL, clockL };
}

// ================================================================ M: the macro close-up (skin, amber light); X: the skin cross-section
export function skinMaps(rep = 4, seed = 21) {
  return surfaceMaps({ N: 512, rep, seed, strength: 3.5, height: (x, y) => { const pores = Math.max(0, 1 - Math.hypot(((x * 0.9 + fbm(x / 20, y / 20, 2, seed) * 30) % 26) - 13, ((y + fbm(y / 25, x / 25, 2, seed + 1) * 30) % 22) - 11) / 3.2) * 0.4; const creases = Math.pow(Math.abs(Math.sin((x + y * 0.5) / 512 * Math.PI * 10 + fbm(x / 60, y / 60, 3, seed) * 4)), 18) * 0.3; return 0.6 + fbm(x / 6, y / 6, 3, seed) * 0.25 - pores - creases; },
    palette: (h, n) => [168 + 36 * h + 8 * n, 108 + 26 * h + 6 * n, 78 + 20 * h + 5 * n], rough: (h) => 0.42 + 0.3 * (1 - h) });
}
export function buildMacro(G) {
  const skin = new THREE.MeshPhysicalMaterial({ ...skinMaps(3), roughness: 1, sheen: 0.4, sheenColor: new THREE.Color('#ffd0b0'), clearcoat: 0.25, clearcoatRoughness: 0.5 });
  const sg = new THREE.PlaneGeometry(16, 16, 80, 80); sg.rotateX(-Math.PI / 2); { const p = sg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const rr2 = Math.hypot(x, z); p.setY(i, (-0.0032 * rr2 * rr2 + 0.05 * (fbm(x * 0.4, z * 0.4, 3, 5) - fbm(0, 0, 3, 5))) * smooth(clamp((rr2 - 1.6) / 2, 0, 1))); } sg.computeVertexNormals(); }
  const S = mesh(G, sg, skin, [0, 0, 0]); ground(S);
  // fine arm hairs
  { const r = mulberry(9); const hm = new THREE.MeshStandardMaterial({ color: '#1e140e', roughness: 0.5 }); for (let i = 0; i < 70; i++) { const x = (r() - 0.5) * 8, z = (r() - 0.5) * 8; if (Math.hypot(x, z) < 1.2) continue; const L = 0.8 + r() * 1.2; const pts = [v3(x, 0, z), v3(x + L * 0.4, 0.12 * L, z + 0.1), v3(x + L, 0.08 * L, z + 0.25 * (r() - 0.5))]; const m = mesh(G, tube(pts, [0.012, 0.009, 0.004], 5), hm); noOcc(m); } }
  const MQ = makeMosquito({ male: false, s: 1, seed: 3 }); G.add(MQ.g);
  // amber bokeh in the dark background
  const bok = canvasTex(128, 128, (x, w, h) => { const gr = x.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,200,120,0.5)'); gr.addColorStop(0.85, 'rgba(255,180,90,0.7)'); gr.addColorStop(1, 'rgba(255,180,90,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
  { const r = mulberry(4); for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bok, transparent: true, depthWrite: false, opacity: 0.25 + 0.4 * r(), blending: THREE.AdditiveBlending, toneMapped: false })); s.position.set((r() - 0.5) * 30, 1 + r() * 9, -14 - r() * 10); s.scale.setScalar(1 + r() * 2.5); noOcc(s); s.userData.noDepth = true; G.add(s); } }
  return { MQ, S };
}
export function buildSkinCut(G) {
  // the block's front face (the cut): layers + a hole for the blood vessel; everything drawn in the cut sits a hair in front
  const Wd = 7, Hh = 3.4, VY = -1.35, VR = 0.42;
  const face = canvasTex(1024, 512, (x, w, h) => {
    const y0 = 0; const ep = h * 0.08;
    x.fillStyle = '#c98a70'; x.fillRect(0, y0, w, ep);                   // epidermis
    x.fillStyle = '#a86a58'; x.fillRect(0, y0, w, h * 0.012);            // the outer dead layer
    const gr = x.createLinearGradient(0, ep, 0, h); gr.addColorStop(0, '#e0907e'); gr.addColorStop(1, '#c86a66'); x.fillStyle = gr; x.fillRect(0, ep, w, h - ep);   // dermis
    const r = mulberry(5); x.strokeStyle = 'rgba(255,230,220,0.35)'; x.lineWidth = 2; for (let i = 0; i < 140; i++) { const yy = ep + r() * (h - ep), xx = r() * w; x.beginPath(); x.moveTo(xx, yy); x.bezierCurveTo(xx + 30, yy + 10 * (r() - 0.5), xx + 60, yy + 10 * (r() - 0.5), xx + 90 + 40 * r(), yy + 8 * (r() - 0.5)); x.stroke(); }    // collagen fibres
    x.strokeStyle = 'rgba(150,20,30,0.6)'; x.lineWidth = 3; for (let i = 0; i < 9; i++) { let xx = r() * w, yy = ep + 10; x.beginPath(); x.moveTo(xx, yy); for (let k = 0; k < 8; k++) { xx += (r() - 0.5) * 40; yy += 18 + r() * 14; x.lineTo(xx, yy); } x.stroke(); }   // capillaries
    x.fillStyle = 'rgba(255,255,255,0.0)';
    for (let i = 0; i < 24; i++) { x.fillStyle = `rgba(230,170,140,${0.3 + 0.3 * r()})`; x.beginPath(); x.arc(r() * w, ep * (0.3 + 0.6 * r()), 4 + 3 * r(), 0, 7); x.fill(); }  // cells in the epidermis
  });
  const sh = new THREE.Shape(); sh.moveTo(-Wd / 2, 0); sh.lineTo(Wd / 2, 0); sh.lineTo(Wd / 2, -Hh); sh.lineTo(-Wd / 2, -Hh); sh.closePath();
  const hole = new THREE.Path(); hole.absarc(0, VY, VR, 0, Math.PI * 2, true); sh.holes.push(hole);
  const fg = new THREE.ShapeGeometry(sh, 64); { const p = fg.attributes.position, uv = fg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + Wd / 2) / Wd, 1 + p.getY(i) / Hh); }
  const faceM = new THREE.MeshPhysicalMaterial({ map: face, roughness: 0.55, clearcoat: 0.4, sheen: 0.3, sheenColor: new THREE.Color('#ffd0c0') });
  mesh(G, fg, faceM, [0, 0, 0]);
  // the skin surface (top), receding
  const top = mesh(G, new THREE.PlaneGeometry(Wd, 6).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ ...skinMaps(2, 33), roughness: 1, sheen: 0.4, sheenColor: new THREE.Color('#ffd0b0'), clearcoat: 0.2 }), [0, 0, -3]); ground(top);
  // the vessel: a half tube (open toward the camera), glossy wall, red cells flowing along it
  const vw = mesh(G, new THREE.CylinderGeometry(VR, VR, Wd, 48, 1, true, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#b02030', roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide, sheen: 0.5, sheenColor: new THREE.Color('#ff8080') }), [0, VY, 0]);
  void vw;
  mesh(G, new THREE.RingGeometry(VR, VR + 0.05, 48), new THREE.MeshPhysicalMaterial({ color: '#d85a5a', roughness: 0.4 }), [0, VY, 0.004], { cast: false });
  const rbcG = new THREE.TorusGeometry(0.06, 0.035, 10, 20); { const p = rbcG.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * 0.7); } rbcG.computeVertexNormals();
  const RBC = new THREE.InstancedMesh(rbcG, new THREE.MeshPhysicalMaterial({ color: '#c01822', roughness: 0.3, clearcoat: 0.8, sheen: 0.6, sheenColor: new THREE.Color('#ff7070') }), 160); noOcc(RBC); G.add(RBC);
  const rr = mulberry(7); const RB = Array.from({ length: 160 }, () => [rr() * Wd, rr() * 6.28, Math.sqrt(rr()) * 0.85, rr() * 6, rr() * 6]);
  // the proboscis (a giant one, from a mosquito above the frame) and the parasites
  const probM = new THREE.MeshPhysicalMaterial({ color: '#1a1410', roughness: 0.4, sheen: 0.6, sheenColor: new THREE.Color('#8a7058'), clearcoat: 0.3 });
  const PB = new THREE.Group(); G.add(PB);
  mesh(PB, tube([v3(-1.4, 2.6, 0.06), v3(-0.6, 0.9, 0.06), v3(-0.18, -0.3, 0.06), v3(0.0, -1.05, 0.06)], [0.07, 0.06, 0.05, 0.02], 12), probM);
  const parM = new THREE.MeshPhysicalMaterial({ color: '#7a5ad8', emissive: '#4a2aa8', emissiveIntensity: 0.6, roughness: 0.3, clearcoat: 1 });
  const parG = tube([v3(-0.09, 0.02, 0), v3(-0.03, 0.035, 0), v3(0.03, 0.035, 0), v3(0.09, 0.02, 0)], [0.012, 0.018, 0.018, 0.01], 6);
  const PAR = Array.from({ length: 22 }, () => { const m = new THREE.Mesh(parG, parM); m.visible = false; noOcc(m); G.add(m); return m; });
  // a dark crimson backdrop
  const bd = mesh(G, new THREE.PlaneGeometry(60, 30), new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (x, w, h) => { const gr = x.createRadialGradient(w / 2, h * 0.4, 10, w / 2, h / 2, w * 0.7); gr.addColorStop(0, '#5a1a1e'); gr.addColorStop(1, '#12060a'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }), fog: false }), [0, 2, -9], { cast: false }); noOcc(bd);
  return { VY, VR, Wd, RBC, RB, PB, PAR, tip: v3(0.0, -1.05, 0.06) };
}

// ================================================================ V: a village house at dawn (a child asleep under a mosquito net)
export function buildVillage(G) {
  const R = 2.3, HH = 2.0;
  const fl = terrain(40, 60, (x, z) => (Math.hypot(x, z) < R ? 0 : 0.02 * fbm(x, z, 2, 3)), phMat('red_laterite_soil_stones', 18)); G.add(fl);
  // round wall with a doorway (the gap faces +z / the camera side) and a small window
  const wallM = phMat('clay_plaster', [6, 1.2], { color: '#e8c8a8', side: THREE.DoubleSide });
  const door = 0.62, win = [Math.PI * 1.12, 0.32];
  const wg = new THREE.CylinderGeometry(R, R, HH, 96, 8, true, Math.PI / 2 + door / 2, Math.PI * 2 - door); const wm = mesh(G, wg, wallM, [0, HH / 2, 0]); void wm;
  mesh(G, new THREE.CylinderGeometry(R + 0.12, R + 0.12, HH, 96, 1, true, Math.PI / 2 + door / 2, Math.PI * 2 - door), wallM, [0, HH / 2, 0]);
  void win;
  // thatched roof (a cone seen from inside), poles and rafters
  const roofM = phMat('thatch_roof_angled', [6, 3], { side: THREE.DoubleSide, color: '#d8c8a0' });
  mesh(G, new THREE.ConeGeometry(R + 0.6, 1.9, 64, 4, true), roofM, [0, HH + 0.95, 0]);
  const pole = phMat('bark_willow_02', [1, 2]);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const p0 = v3(Math.cos(a) * R * 0.98, HH, Math.sin(a) * R * 0.98), p1 = v3(0, HH + 1.85, 0); mesh(G, tube([p0, p0.clone().lerp(p1, 0.5), p1], [0.03, 0.028, 0.02], 6), pole); }
  mesh(G, new THREE.TorusGeometry(R * 0.98, 0.035, 8, 64).rotateX(Math.PI / 2), pole, [0, HH, 0]);
  // the bed (low wooden frame along the back wall), a woven mat mattress, a printed blanket over the child
  const BD = v3(0.2, 0, -1.25);
  const bed = new THREE.Group(); bed.position.copy(BD); bed.rotation.y = -0.08; G.add(bed);
  const wdM = new THREE.MeshStandardMaterial({ map: woodTex('#6a4a2e', { planks: 3, seams: 1, seed: 41, dark: 0.6 }), roughness: 0.8 });
  mesh(bed, new THREE.BoxGeometry(1.9, 0.08, 0.95), wdM, [0, 0.28, 0]);
  for (const [x, z] of [[-0.9, -0.42], [0.9, -0.42], [-0.9, 0.42], [0.9, 0.42]]) mesh(bed, new THREE.BoxGeometry(0.07, 0.3, 0.07), wdM, [x, 0.15, z]);
  const matM = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (x, w, h) => { for (let yy = 0; yy < h; yy += 8) for (let xx = 0; xx < w; xx += 8) { x.fillStyle = ((xx + yy) / 8) % 2 ? '#c8a868' : '#a88848'; x.fillRect(xx, yy, 8, 8); } }, { repeat: [4, 2] }), roughness: 0.9 });
  mesh(bed, new THREE.BoxGeometry(1.84, 0.1, 0.9, 10, 1, 6), matM, [0, 0.37, 0]);
  const print = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#d8a018'; x.fillRect(0, 0, w, h); for (let yy = 0; yy < h; yy += 64) for (let xx = 0; xx < w; xx += 64) { x.fillStyle = '#1a5a8a'; x.beginPath(); x.arc(xx + 32, yy + 32, 22, 0, 7); x.fill(); x.fillStyle = '#c83a1a'; x.beginPath(); x.arc(xx + 32, yy + 32, 11, 0, 7); x.fill(); x.strokeStyle = '#1a1a1a'; x.lineWidth = 3; x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx + 64, yy + 64); x.stroke(); } }, { repeat: [2, 2] });
  const blank = new THREE.BoxGeometry(1.2, 0.08, 0.86, 24, 2, 16); { const p = blank.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const body = 0.13 * Math.exp(-((z / 0.2) ** 2)) * smooth(clamp((x + 0.6) / 0.25, 0, 1)) + 0.05 * Math.exp(-(((z + 0.05) / 0.12) ** 2)) * Math.exp(-(((x - 0.05) / 0.2) ** 2)); const edge = -0.05 * smooth(clamp((Math.abs(z) - 0.36) / 0.08, 0, 1)); p.setY(i, p.getY(i) + body + edge + 0.008 * Math.sin(x * 25)); } blank.computeVertexNormals(); }
  mesh(bed, blank, new THREE.MeshStandardMaterial({ map: print, roughness: 0.85 }), [-0.2, 0.44, 0.0]);
  // the child's head on a pillow (back of the head: short dark curly hair), turned to the wall
  mesh(bed, new THREE.BoxGeometry(0.4, 0.09, 0.3, 8, 2, 8), phMat('rough_linen', 1, { color: '#f0e8dc' }), [0.66, 0.46, 0]);
  const hairN = canvasTex(256, 256, (x, w, h) => { x.fillStyle = 'rgb(128,128,255)'; x.fillRect(0, 0, w, h); const r = mulberry(3); for (let i = 0; i < 1800; i++) { const gx = r() * w, gy = r() * h; const gr = x.createRadialGradient(gx - 1, gy - 1, 0, gx, gy, 4); gr.addColorStop(0, 'rgb(90,90,255)'); gr.addColorStop(1, 'rgba(160,160,255,0)'); x.fillStyle = gr; x.fillRect(gx - 4, gy - 4, 8, 8); } }, { repeat: [4, 4], srgb: false });
  const head = mesh(bed, new THREE.SphereGeometry(0.1, 32, 24), new THREE.MeshPhysicalMaterial({ color: '#120c0a', normalMap: hairN, normalScale: new THREE.Vector2(1.5, 1.5), roughness: 0.6, sheen: 1, sheenColor: new THREE.Color('#5a4a40') }), [0.6, 0.56, 0.0]); head.scale.set(1, 0.95, 0.9);
  mesh(bed, new THREE.SphereGeometry(0.03, 12, 10), new THREE.MeshPhysicalMaterial({ color: '#4a2a1c', roughness: 0.5, sheen: 0.4 }), [0.6, 0.55, -0.095]);   // an ear
  // the net: hung from a ring under the roof, draped over the bed
  const net = makeNet({ top: 1.95, bottom: 0.34, rTop: 0.14, w: 1.75, d: 0.95 }); net.position.copy(BD); net.position.y = 0; net.rotation.y = -0.08; G.add(net);
  mesh(G, new THREE.TorusGeometry(0.14, 0.008, 6, 32).rotateX(Math.PI / 2), std('#d8d0c0'), [BD.x, 1.95, BD.z], { cast: false });
  mesh(G, new THREE.CylinderGeometry(0.004, 0.004, 1.0, 4), std('#8a7a6a'), [BD.x, 2.45, BD.z], { cast: false });
  // props: a clay water pot, a plastic basin, a stool, sandals, a hanging cloth, a jerrycan
  const clayM = phMat('clay_plaster', [2, 1], { color: '#b86a40' });
  const pot = mesh(G, new THREE.LatheGeometry([0, 0.1, 0.18, 0.2, 0.17, 0.1, 0.08, 0.09].map((r, i) => new THREE.Vector2(r, i * 0.06)), 32), clayM, [-1.5, 0, -0.6]); void pot;
  mesh(G, new THREE.LatheGeometry([0.12, 0.2, 0.24, 0.25].map((r, i) => new THREE.Vector2(r, i * 0.04)), 32), new THREE.MeshPhysicalMaterial({ color: '#2a7ac8', roughness: 0.35, clearcoat: 0.6, side: THREE.DoubleSide }), [-1.1, 0, 0.6]);
  const st = new THREE.Group(); st.position.set(1.4, 0, 0.3); G.add(st); mesh(st, new THREE.CylinderGeometry(0.17, 0.17, 0.04, 20), wdM, [0, 0.28, 0]); for (let i = 0; i < 3; i++) { const a = i * 2.09; const l = mesh(st, new THREE.CylinderGeometry(0.02, 0.025, 0.3, 6), wdM, [Math.cos(a) * 0.1, 0.14, Math.sin(a) * 0.1]); l.rotation.set(Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2); }
  for (const [x, z, a] of [[0.9, -0.45, 0.3], [1.02, -0.4, 0.15]]) { const s = mesh(G, new THREE.BoxGeometry(0.1, 0.015, 0.25), std('#1a1a1a', { roughness: 0.5 }), [x, 0.008, z]); s.rotation.y = a; }
  const can = mesh(G, new THREE.BoxGeometry(0.25, 0.36, 0.16), new THREE.MeshPhysicalMaterial({ color: '#e8c020', roughness: 0.4, clearcoat: 0.4 }), [-1.75, 0.18, 0.4]); can.rotation.y = 0.9;
  const clothG = new THREE.PlaneGeometry(0.7, 1.0, 16, 8); { const p = clothG.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.03 * Math.sin(p.getX(i) * 18)); } clothG.computeVertexNormals();
  const hang = mesh(G, clothG, new THREE.MeshStandardMaterial({ map: print, roughness: 0.85, side: THREE.DoubleSide, color: '#c8a0ff' }), [-1.6, 1.15, -1.45]); hang.rotation.y = 0.85;
  // outside the door: a banana plant and the dawn
  const leafM = new THREE.MeshPhysicalMaterial({ color: '#4a8a2a', roughness: 0.5, side: THREE.DoubleSide, sheen: 0.4 });
  for (let i = 0; i < 7; i++) { const a = i * 0.9; const lg = new THREE.PlaneGeometry(0.4, 1.6, 2, 8).translate(0, 0.8, 0); const p = lg.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k); p.setZ(k, 0.12 * y * y); p.setX(k, p.getX(k) * Math.sin(Math.PI * Math.min(1, y / 1.6 + 0.05))); } lg.computeVertexNormals(); const l = mesh(G, lg, leafM, [1.6, 1.3, 5.4]); l.rotation.set(0.6, a, 0); }
  mesh(G, new THREE.CylinderGeometry(0.09, 0.12, 1.4, 10), std('#6a7a3a'), [1.6, 0.7, 5.4]);
  // light shafts through the doorway (soft additive planes)
  const shaftT = canvasTex(64, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,200,140,0)'); gr.addColorStop(0.5, 'rgba(255,210,150,0.55)'); gr.addColorStop(1, 'rgba(255,200,140,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); const g2 = x.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(0.3, 'rgba(0,0,0,1)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); x.globalCompositeOperation = 'destination-in'; x.fillStyle = g2; x.fillRect(0, 0, w, h); });
  const SHAFT = []; for (let i = 0; i < 3; i++) { const s = mesh(G, new THREE.PlaneGeometry(0.5, 3.6), new THREE.MeshBasicMaterial({ map: shaftT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0.35 }), [0.2 + i * 0.25, 1.2, 1.2], { cast: false }); s.rotation.set(-0.85, 0.15 * i, 0.3); noOcc(s); s.userData.noDepth = true; SHAFT.push(s); }
  const sun = new THREE.DirectionalLight('#ffb070', 3.2); sun.position.set(1.2, 2.2, 7); sun.target.position.set(0.2, 0.2, -1.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0003; Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 20 }); G.add(sun, sun.target);
  return { BD, head, net, sun, SHAFT };
}

// ================================================================ E: the leaf studio (female vs male)
export function leafMat(rep = 1) {
  const t = canvasTex(1024, 1024, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#2e5a1c'); gr.addColorStop(0.5, '#4a7e2c'); gr.addColorStop(1, '#2e5a1c'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(190,230,140,0.55)'; x.lineWidth = 10; x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.stroke(); x.lineWidth = 4; for (let i = 0; i < 14; i++) { const y = i * h / 13; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(w / 2, y); x.quadraticCurveTo(w / 2 + s * w * 0.2, y - 30, w / 2 + s * w * 0.48, y - 90); x.stroke(); } } x.lineWidth = 1.2; x.strokeStyle = 'rgba(160,210,110,0.3)'; const r = mulberry(4); for (let i = 0; i < 900; i++) { const a = r() * w, b = r() * h; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 12 * (r() - 0.5), b + 12 * (r() - 0.5)); x.stroke(); } }, { repeat: [rep, rep] });
  const n = canvasTex(512, 512, (x, w, h) => { x.fillStyle = 'rgb(128,128,255)'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgb(128,90,255)'; x.lineWidth = 6; x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.stroke(); x.lineWidth = 3; for (let i = 0; i < 14; i++) { const y = i * h / 13; for (const s of [-1, 1]) { x.strokeStyle = s > 0 ? 'rgb(100,128,255)' : 'rgb(156,128,255)'; x.beginPath(); x.moveTo(w / 2, y); x.quadraticCurveTo(w / 2 + s * w * 0.2, y - 15, w / 2 + s * w * 0.48, y - 45); x.stroke(); } } }, { repeat: [rep, rep], srgb: false });
  return new THREE.MeshPhysicalMaterial({ map: t, normalMap: n, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.25, sheen: 0.4, sheenColor: new THREE.Color('#c8f0a0') });
}
export function buildLeafStudio(G) {
  const lg = new THREE.PlaneGeometry(9, 9, 60, 60); lg.rotateX(-Math.PI / 2); { const p = lg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, -0.02 * x * x - 0.006 * z * z + 0.03 * Math.sin(z * 2)); } lg.computeVertexNormals(); }
  const leaf = mesh(G, lg, leafMat(1), [0, 0, 0]); leaf.rotation.y = Math.PI / 2 + 0.1; ground(leaf);
  const F = makeMosquito({ male: false, s: 1, seed: 5 }); F.g.position.set(-0.45, 0, 0.55); F.g.rotation.y = 0.35; G.add(F.g);
  const Mm = makeMosquito({ male: true, s: 0.92, seed: 6 }); Mm.g.position.set(0.45, 0, -0.75); Mm.g.rotation.y = Math.PI - 0.35; G.add(Mm.g);
  leaf.updateMatrixWorld(true);
  for (const q of [F, Mm]) { const rc = new THREE.Raycaster(v3(q.g.position.x, 3, q.g.position.z), v3(0, -1, 0)); const h = rc.intersectObject(leaf)[0]; if (h) q.g.position.y = h.point.y; }
  const EGGY = (x, z) => { const rc = new THREE.Raycaster(v3(x, 3, z), v3(0, -1, 0)); const h = rc.intersectObject(leaf)[0]; return h ? h.point.y : 0; };
  const drop = mesh(G, new THREE.SphereGeometry(0.05, 24, 16), new THREE.MeshPhysicalMaterial({ color: '#a00810', roughness: 0.05, clearcoat: 1, transmission: 0.3, thickness: 0.05 }), [0, 0, 0], { cast: false }); drop.visible = false;
  const eggM = new THREE.MeshPhysicalMaterial({ color: '#1a1614', roughness: 0.25, clearcoat: 1 });
  const EGGS = Array.from({ length: 14 }, (_, i) => { const ex = -0.62 + (i % 7) * 0.065 + 0.02 * Math.floor(i / 7), ez = 1.25 + Math.floor(i / 7) * 0.065; const e = mesh(G, new THREE.CapsuleGeometry(0.022, 0.07, 4, 10), eggM, [ex, EGGY(ex, ez) + 0.022, ez]); e.rotation.set(Math.PI / 2, 0.2, 0); e.visible = false; return e; });
  const bd = mesh(G, new THREE.PlaneGeometry(60, 30), new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (x, w, h) => { const gr = x.createRadialGradient(w / 2, h * 0.45, 10, w / 2, h / 2, w * 0.7); gr.addColorStop(0, '#24401c'); gr.addColorStop(1, '#060a06'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }), fog: false }), [0, 3, -10], { cast: false }); noOcc(bd);
  return { F, Mm, drop, EGGS };
}

// ================================================================ O: the orchid at sunrise
export function buildOrchid(G) {
  const gr = terrain(30, 40, (x, z) => 0.04 * fbm(x, z, 3, 8), phMat('forest_ground_04', 6)); G.add(gr);
  const OR = makeOrchid(1); OR.g.rotation.y = 1.746; G.add(OR.g); OR.g.updateMatrixWorld(true);
  const fl = OR.flowers[4]; fl.f.updateMatrixWorld(true);
  const MQ = makeMosquito({ male: true, s: 0.13, seed: 8 }); G.add(MQ.g);
  const POL = makePollinium(0.028); G.add(POL); POL.visible = false;
  // more orchids and grass, out of focus around it; bokeh discs far behind
  for (const [x, z, s] of [[-0.9, -1.4, 0.8], [1.1, -2.0, 0.9], [-1.8, -3.5, 1.1], [2.2, -4.0, 1.0]]) { const o = makeOrchid(s); o.g.position.set(x, 0, z); o.g.rotation.y = x; G.add(o.g); }
  G.add(makeGrassField({ count: 9000, radius: 4, centre: v3(0, 0, -1.5), seed: 21, avoid: [[0, 0, 0.25]], hue: [0.2, 0.28], sat: [0.4, 0.55], lum: [0.22, 0.36], tall: 3.2 }));
  const bok = canvasTex(128, 128, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,240,180,0.35)'); g.addColorStop(0.85, 'rgba(255,240,170,0.6)'); g.addColorStop(1, 'rgba(255,240,170,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  { const r = mulberry(14); for (let i = 0; i < 30; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bok, transparent: true, depthWrite: false, opacity: 0.2 + 0.4 * r(), blending: THREE.AdditiveBlending, toneMapped: false, color: r() > 0.5 ? '#fff4c0' : '#c8f0a0' })); s.position.set((r() - 0.5) * 18, 0.5 + r() * 6, -9 - r() * 8); s.scale.setScalar(0.6 + r() * 1.6); noOcc(s); s.userData.noDepth = true; G.add(s); } }
  for (const [x, z, h2, s] of [[-5, -12, 9, 11], [4, -14, 10, 12], [9, -10, 8, 13], [-10, -9, 9, 14]]) { const t = makeTree(s, h2); t.position.set(x, 0, z); G.add(t); }
  return { OR, fl, MQ, POL };
}

// ================================================================ A: the Arctic tundra in summer
export function buildTundra(G) {
  const H = (x, z) => 0.5 * (fbm(x * 0.05, z * 0.05, 4, 2) - 0.5) + 0.15 * (fbm(x * 0.3, z * 0.3, 3, 3) - 0.5) + (z < -60 ? (-z - 60) * 0.12 * (0.6 + fbm(x * 0.02, 1, 2, 4)) : 0);
  const tex = phMat('forest_ground_04', 60, { color: '#b8b090' }); G.add(terrain(240, 220, H, tex));
  // ponds (melt-water) reflecting the sky
  const pondM = new THREE.MeshPhysicalMaterial({ color: '#4a6a7a', roughness: 0.03, clearcoat: 1, envMapIntensity: 1.3 });
  for (const [x, z, rx, rz] of [[-3, -8, 4, 2.2], [6, -14, 6, 3], [-12, -20, 7, 3.5], [2, -30, 9, 4]]) { const p = mesh(G, new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), pondM, [x, H(x, z) + 0.02, z], { cast: false }); p.scale.set(rx, 1, rz); }
  // lichen rocks, low shrubs (dwarf willow / birch), cotton grass
  const rockM = phMat('lichen_rock', 1);
  { const r = mulberry(61); for (let i = 0; i < 60; i++) { const x = (r() - 0.5) * 50, z = -2 - r() * 45; rock(G, [x, H(x, z) - 0.05, z], 0.15 + r() * 0.55, i + 100, rockM); } }
  const shrubM = new THREE.MeshStandardMaterial({ map: leafTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, color: '#c8b070' });
  { const r = mulberry(62), n = 2600, im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.5, 0.5), shrubM, n), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), c = new THREE.Color(); for (let i = 0; i < n; i++) { const x = (r() - 0.5) * 60, z = 4 - r() * 55; E.set(r() * 3, r() * 3, r() * 3); Q.setFromEuler(E); M4.compose(v3(x, H(x, z) + 0.12 * r(), z), Q, v3(1, 1, 1).multiplyScalar(0.5 + r())); im.setMatrixAt(i, M4); c.setHSL(0.08 + 0.18 * r(), 0.5, 0.3 + 0.15 * r()); im.setColorAt(i, c); } noOcc(im); G.add(im); }
  const cotton = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 1, sheen: 1, sheenColor: new THREE.Color('#ffffff'), transmission: 0.2 });
  { const r = mulberry(63); const n = 900; const st = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.003, 0.004, 0.45, 4).translate(0, 0.225, 0), std('#7a7a3a'), n); const hd = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.018, 2), cotton, n); const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(); for (let i = 0; i < n; i++) { const cl = Math.floor(i / 30), cr = mulberry(cl + 5); const cx = (cr() - 0.5) * 30, cz = 2 - cr() * 26; const x = cx + (r() - 0.5) * 1.6, z = cz + (r() - 0.5) * 1.6, y = H(x, z); E.set((r() - 0.5) * 0.25, 0, (r() - 0.5) * 0.25); Q.setFromEuler(E); const h2 = 0.7 + r() * 0.6; M4.compose(v3(x, y, z), Q, v3(1, h2, 1)); st.setMatrixAt(i, M4); M4.compose(v3(x, y + 0.45 * h2, z), Q, v3(1, 1.25, 1).multiplyScalar(0.8 + 0.5 * r())); hd.setMatrixAt(i, M4); } noOcc(st); noOcc(hd); G.add(st, hd); }
  // distant hills with snow patches
  const hillM = new THREE.MeshStandardMaterial({ ...surfaceMaps({ N: 256, rep: 3, seed: 71, strength: 3, height: (x, y) => fbm(x / 30, y / 30, 4, 71), palette: (h, n) => (h > 0.62 ? [236, 240, 244] : [96 + 40 * h + 8 * n, 92 + 30 * h + 8 * n, 70 + 20 * h + 5 * n]), rough: () => 0.9 }), roughness: 1 });
  for (const [x, z, s] of [[-80, -150, 60], [10, -170, 80], [90, -140, 55], [160, -120, 50], [-160, -120, 55]]) { const g = new THREE.SphereGeometry(1, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = v3(p.getX(i), p.getY(i), p.getZ(i)); p.setY(i, v.y * (0.35 + 0.15 * fbm(v.x * 3 + x, v.z * 3, 3, 9))); } g.computeVertexNormals(); const m = mesh(G, g, hillM, [x, -2, z], { cast: false }); m.scale.set(s * 1.6, s * 0.9, s); noOcc(m); }
  // the swarm (thousands) as instances + a soft dark haze; the birds
  const SW = makeSwarm(5000, 0.022); G.add(SW);
  const hazeT = canvasTex(256, 256, (x, w, h) => { const img = x.createImageData(w, h); for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) { const dx = xx / w - 0.5, dy = y / h - 0.5, rr = Math.hypot(dx, dy) * 2; const n = fbm(xx / 16, y / 16, 4, 31); const a = clamp((1 - rr) * 1.3 - 0.2 + (n - 0.5), 0, 1); const i = (y * w + xx) * 4; img.data[i] = 20; img.data[i + 1] = 18; img.data[i + 2] = 16; img.data[i + 3] = a * a * 255; } x.putImageData(img, 0, 0); });
  const HAZE = Array.from({ length: 10 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: hazeT, transparent: true, depthWrite: false, opacity: 0.35 })); noOcc(s); s.userData.noDepth = true; s.userData.i = i; G.add(s); return s; });
  const BIRDS = Array.from({ length: 6 }, (_, i) => { const b = makeBird(0.2); G.add(b.g); return b; });
  return { H, SW, HAZE, BIRDS };
}

// ================================================================ L: the sunny street (a release box)
export function buildStreet(G) {
  G.add(ground(mesh(null, new THREE.PlaneGeometry(120, 9).rotateX(-Math.PI / 2), phMat('asphalt_02', [20, 1.5]), [0, 0, -4.5])));
  G.add(ground(mesh(null, new THREE.PlaneGeometry(120, 2.6).rotateX(-Math.PI / 2), phMat('concrete_pavement', [40, 1]), [0, 0.12, 1.3])));
  G.add(ground(mesh(null, new THREE.PlaneGeometry(120, 2.6).rotateX(-Math.PI / 2), phMat('concrete_pavement', [40, 1]), [0, 0.12, -10.3])));
  mesh(G, new THREE.BoxGeometry(120, 0.14, 0.18), std('#c8c4bc'), [0, 0.06, 0.0]); mesh(G, new THREE.BoxGeometry(120, 0.14, 0.18), std('#c8c4bc'), [0, 0.06, -9.0]);
  for (let x = -40; x < 40; x += 3) mesh(G, new THREE.PlaneGeometry(1.4, 0.12).rotateX(-Math.PI / 2), std('#e8d070', { roughness: 0.6 }), [x, 0.005, -4.5], { cast: false });
  G.add(ground(mesh(null, new THREE.PlaneGeometry(120, 30).rotateX(-Math.PI / 2), phMat('sparse_grass', [40, 10]), [0, 0.1, 17])));
  G.add(ground(mesh(null, new THREE.PlaneGeometry(120, 30).rotateX(-Math.PI / 2), phMat('sparse_grass', [40, 10]), [0, 0.1, -26])));
  // houses across the street: pastel plaster, white trim, porches, hip roofs
  const roofT = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#5a5a5e'; x.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(0, y, w, 2); for (let xx = (y / 16 % 2) * 12; xx < w; xx += 24) x.fillRect(xx, y, 2, 16); } }, { repeat: [4, 2] });
  const roofM = new THREE.MeshStandardMaterial({ map: roofT, roughness: 0.85 });
  const cols = ['#f2d6c8', '#cfe6e0', '#f4ecc4', '#d8dcf0', '#f0cfd8'];
  for (let i = 0; i < 6; i++) {
    const h = new THREE.Group(); h.position.set(-21 + i * 8.5, 0.12, -16.5); G.add(h);
    const wm = phMat('painted_plaster_wall', [2, 1], { color: cols[i % 5] });
    mesh(h, new THREE.BoxGeometry(6.4, 3.2, 6), wm, [0, 1.6 + 0.3, 0]);
    mesh(h, new THREE.BoxGeometry(6.6, 0.6, 6.2), std('#f4f4f0'), [0, 0.3, 0]);
    const rf = mesh(h, new THREE.ConeGeometry(5.0, 1.8, 4, 1), roofM, [0, 4.4, 0]); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 0.9);
    for (const x of [-1.8, 1.8]) { mesh(h, new THREE.BoxGeometry(1.2, 1.3, 0.08), new THREE.MeshPhysicalMaterial({ color: '#2a3a4a', roughness: 0.05, metalness: 0.3, clearcoat: 1 }), [x, 2.0, 3.01]); mesh(h, new THREE.BoxGeometry(1.4, 1.5, 0.05), std('#ffffff'), [x, 2.0, 2.99]); }
    mesh(h, new THREE.BoxGeometry(1.0, 2.1, 0.08), std(['#2a5a8a', '#8a2a2a', '#2a6a4a'][i % 3], { roughness: 0.5 }), [0, 1.35, 3.02]);
    mesh(h, new THREE.BoxGeometry(6.4, 0.12, 1.6), std('#f4f4f0'), [0, 3.1, 3.7]); for (const x of [-3, -1, 1, 3]) mesh(h, new THREE.CylinderGeometry(0.07, 0.07, 2.9, 10), std('#ffffff'), [x * 0.98, 1.6, 4.4]);
    for (let k = 0; k < 13; k++) mesh(h, new THREE.BoxGeometry(0.08, 0.8, 0.03), std('#f4f4f0'), [-3.2 + k * 0.53, 0.4, 6.2]);
  }
  // palms (photo bark trunks, drooping fronds)
  const frondT = canvasTex(128, 512, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = '#5a7a2a'; x.lineWidth = 5; x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.stroke(); for (let y = 10; y < h; y += 9) { const L = w * 0.48 * Math.sin(Math.PI * y / h); for (const s of [-1, 1]) { const gr = x.createLinearGradient(w / 2, 0, w / 2 + s * L, 0); gr.addColorStop(0, '#4a7a22'); gr.addColorStop(1, '#8ab04a'); x.strokeStyle = gr; x.lineWidth = 4; x.beginPath(); x.moveTo(w / 2, y); x.lineTo(w / 2 + s * L, y + 22); x.stroke(); } } });
  const frondM = new THREE.MeshStandardMaterial({ map: frondT, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7 });
  const palm = (x, z, H2, seed) => { const g = new THREE.Group(); g.position.set(x, 0.1, z); G.add(g); const r = mulberry(seed); const top = v3(0.6 * (r() - 0.5), H2, 0.6 * (r() - 0.5)); mesh(g, tube([v3(0, 0, 0), v3(0.2, H2 * 0.5, 0.1), top], [0.24, 0.18, 0.15], 12), phMat('palm_tree_bark', [1, 6])); for (let i = 0; i < 12; i++) { const fg = new THREE.PlaneGeometry(0.7, 3.2, 1, 10).translate(0, 1.6, 0); const p = fg.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k) / 3.2; p.setZ(k, -1.6 * y * y); } fg.computeVertexNormals(); const f = mesh(g, fg, frondM, [top.x, top.y, top.z]); f.rotation.set(-0.5 - 0.5 * r(), i * 0.52 + r() * 0.2, 0, 'YXZ'); f.rotation.order = 'YXZ'; } return g; };
  for (const [x, z, h2, s] of [[-6, -11.5, 7.5, 1], [5, -11.8, 8.5, 2], [14, -11.2, 7, 3], [-15, -11.6, 8, 4], [-2.5, 3.6, 7.5, 5], [9, 3.4, 8, 6]]) palm(x, z, h2, s);
  // hedges
  { const r = mulberry(41); const hm = new THREE.MeshStandardMaterial({ map: leafTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 }); const n = 2200, im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.6, 0.6), hm, n), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(); for (let i = 0; i < n; i++) { const x = -28 + r() * 56, z = -12.6 + r() * 0.8, y = 0.2 + r() * 1.0; E.set(r() * 3, r() * 3, r() * 3); Q.setFromEuler(E); M4.compose(v3(x, y, z), Q, v3(1, 1, 1)); im.setMatrixAt(i, M4); } noOcc(im); G.add(im); }
  // a utility pole + wires
  mesh(G, new THREE.CylinderGeometry(0.13, 0.16, 9, 12), phMat('bark_willow_02', [1, 4], { color: '#8a7a6a' }), [11, 4.5, -10.8]); mesh(G, new THREE.BoxGeometry(2.2, 0.12, 0.12), std('#5a4a3a'), [11, 8.4, -10.8]);
  for (const dz of [-0.8, 0.8]) { const w = mesh(G, tube([v3(-40, 8.3, -10.8 + dz * 0.1), v3(-15, 7.6, -10.8 + dz * 0.1), v3(11 + dz, 8.4, -10.8), v3(40, 7.7, -10.8)], [0.012, 0.012, 0.012, 0.012], 4), std('#1a1a1a')); noOcc(w); }
  // the release box on a folding table at the kerb: a clear box with a hinged mesh lid
  const BOX = new THREE.Group(); BOX.position.set(0.4, 0.12, 1.15); G.add(BOX);
  const tbl = std('#3a3c40', { roughness: 0.4, metalness: 0.6 });
  mesh(BOX, new THREE.BoxGeometry(0.9, 0.03, 0.6), phMat('wood_floor', [1, 1]), [0, 0.72, 0]); for (const [x, z] of [[-0.4, -0.25], [0.4, -0.25], [-0.4, 0.25], [0.4, 0.25]]) mesh(BOX, new THREE.CylinderGeometry(0.015, 0.015, 0.72, 8), tbl, [x, 0.36, z]);
  const acr = new THREE.MeshPhysicalMaterial({ color: '#dfeaf0', roughness: 0.08, transparent: true, opacity: 0.22, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
  const bx = mesh(BOX, new THREE.BoxGeometry(0.42, 0.3, 0.32), acr, [0, 0.885, 0], { cast: false }); bx.userData.noOcclude = true;
  mesh(BOX, new THREE.BoxGeometry(0.44, 0.03, 0.34), std('#ffffff', { roughness: 0.4 }), [0, 0.75, 0]);
  const label = canvasTex(256, 96, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#1a3a6a'; x.font = '900 30px Inter'; x.textAlign = 'center'; x.fillText('LAB-BRED MALES', w / 2, 40); x.font = '700 22px Inter'; x.fillText('RELEASE HERE  ↑', w / 2, 74); });
  mesh(BOX, new THREE.PlaneGeometry(0.3, 0.11), new THREE.MeshStandardMaterial({ map: label, roughness: 0.5 }), [0, 0.86, 0.1615], { cast: false });
  const LID = new THREE.Group(); LID.position.set(0, 1.035, -0.16); BOX.add(LID);
  const meshT = canvasTex(128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(40,40,40,0.9)'; x.lineWidth = 1; for (let i = 0; i < w; i += 4) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } }, { repeat: [3, 3] });
  for (const [w2, d2, x2, z2] of [[0.44, 0.03, 0, 0.015], [0.44, 0.03, 0, 0.325], [0.03, 0.34, -0.205, 0.17], [0.03, 0.34, 0.205, 0.17]]) mesh(LID, new THREE.BoxGeometry(w2, 0.02, d2), std('#2a2c30', { roughness: 0.4, metalness: 0.5 }), [x2, 0, z2]);
  mesh(LID, new THREE.PlaneGeometry(0.36, 0.26).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: meshT, transparent: true, side: THREE.DoubleSide }), [0, 0.011, 0.16], { cast: false });
  const SW = makeSwarm(260, 0.02); G.add(SW);
  return { BOX, LID, SW, boxTop: v3(0.4, 0.12 + 1.03, 1.15) };
}
export { makeMosquito };
