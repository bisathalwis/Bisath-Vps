// Ultra-realistic world kit (standing user rule from episode 17: "make the world ultra realistic now on").
// Everything is procedural (no downloaded assets): a physical sky (Rayleigh/Mie) with image-based lighting from it,
// grounds with colour + normal + roughness maps, wind-blown instanced grass, bare winter trees and pines,
// clapboard houses, a 1920s sedan, a classroom, a planet with clouds and an atmosphere rim, a desert with ripples,
// mesas and rocks, a concrete launch pad, soft smoke and fire sprites.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, mulberry, clamp, smooth, mesh, std, woodTex } from './core.js';
import { fbm } from './real.js';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- texture helper: colour, normal and roughness from one height field
// palette(h, n, x, y) -> [r,g,b] (0..255); height(x, y) -> 0..1 (x, y in texels)
export function surfaceMaps({ N = 512, height, palette, rough = (h) => 0.85, strength = 4, rep = 1, seed = 1 }) {
  const hgt = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) hgt[y * N + x] = height(x, y);
  const col = canvasTex(N, N, (g) => {
    const img = g.createImageData(N, N);
    for (let i = 0; i < N * N; i++) { const x = i % N, y = (i / N) | 0; const c = palette(hgt[i], fbm(x / 2.3, y / 2.3, 2, seed + 40), x, y); img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0);
  });
  const nrm = canvasTex(N, N, (g) => {
    const img = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const hl = hgt[y * N + ((x + N - 1) % N)], hr = hgt[y * N + ((x + 1) % N)], hd = hgt[((y + N - 1) % N) * N + x], hu = hgt[((y + 1) % N) * N + x];
      const nx = (hl - hr) * strength, ny = (hd - hu) * strength, l = Math.hypot(nx, ny, 1), i = (y * N + x) * 4;
      img.data[i] = (nx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, { srgb: false });
  const rgh = canvasTex(N / 2, N / 2, (g) => {
    const M = N / 2, img = g.createImageData(M, M);
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const v = clamp(rough(hgt[y * 2 * N + x * 2]), 0, 1) * 255, i = (y * M + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0);
  }, { srgb: false });
  for (const t of [col, nrm, rgh]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; }
  return { map: col, normalMap: nrm, roughnessMap: rgh };
}
export function surfaceMat(maps, o = {}) {
  return new THREE.MeshStandardMaterial({ ...maps, roughness: 1, metalness: 0, normalScale: new THREE.Vector2(1, 1), ...o });
}
const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ---------------------------------------------------------------- physical sky + image-based lighting from it
export function physSky({ elev = 30, az = 180, turbidity = 6, rayleigh = 1.6, mie = 0.004, g = 0.8, size = 2400 } = {}) {
  const sky = new Sky(); sky.scale.setScalar(size);
  const u = sky.material.uniforms;
  u.turbidity.value = turbidity; u.rayleigh.value = rayleigh; u.mieCoefficient.value = mie; u.mieDirectionalG.value = g;
  const phi = THREE.MathUtils.degToRad(90 - elev), th = THREE.MathUtils.degToRad(az);
  const sun = new THREE.Vector3().setFromSphericalCoords(1, phi, th);
  u.sunPosition.value.copy(sun);
  sky.userData.noOcclude = true; sky.frustumCulled = false; sky.renderOrder = -10;
  sky.material.depthWrite = false;
  return { sky, sun };
}
export function envFromSky(renderer, sky, ground = 0x3a3428) {
  const s = new THREE.Scene();
  const c = new Sky(); c.material = sky.material; c.scale.setScalar(1000); s.add(c);
  const gnd = new THREE.Mesh(new THREE.CircleGeometry(900, 32), new THREE.MeshBasicMaterial({ color: ground }));
  gnd.rotation.x = -Math.PI / 2; gnd.position.y = -5; s.add(gnd);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.02, 0.1, 3000); pm.dispose();
  return rt.texture;
}
// the sun's own light colour at an elevation (warm and weak near the horizon)
export function sunColour(elev) { const k = smooth(clamp(elev / 25, 0, 1)); return new THREE.Color().setRGB(1.0, 0.55 + 0.4 * k, 0.32 + 0.6 * k); }

// ---------------------------------------------------------------- grounds
// a March farm field in New England: dry straw, early green, bare earth, the last patches of old snow
export function fieldMaps(rep = 40) {
  return surfaceMaps({ N: 512, rep, seed: 3, strength: 5,
    height: (x, y) => fbm(x / 48, y / 48, 5, 3) * 0.7 + fbm(x / 6, y / 6, 3, 9) * 0.3,
    palette: (h, n, x, y) => {
      const straw = [138 + 30 * n, 120 + 22 * n, 78 + 14 * n], green = [70 + 26 * n, 86 + 30 * n, 44 + 12 * n], earth = [74 + 20 * n, 60 + 14 * n, 44 + 10 * n];
      const gk = smooth(clamp((fbm(x / 90, y / 90, 3, 21) - 0.45) * 5, 0, 1));
      let c = mixc(straw, green, gk * 0.7);
      c = mixc(c, earth, smooth(clamp((0.38 - h) * 7, 0, 1)) * 0.8);
      const snow = smooth(clamp((fbm(x / 70, y / 70, 4, 33) - 0.66) * 14, 0, 1));
      return mixc(c, [222 + 14 * n, 226 + 14 * n, 232 + 12 * n], snow);
    },
    rough: (h) => 0.82 + 0.15 * h });
}
export function sandMaps(rep = 30) {
  return surfaceMaps({ N: 512, rep, seed: 8, strength: 9,
    height: (x, y) => { const w = Math.sin((y + fbm(x / 40, y / 40, 3, 4) * 60) / 7.5) * 0.5 + 0.5; return w * 0.35 + fbm(x / 30, y / 30, 4, 5) * 0.45 + fbm(x, y, 2, 6) * 0.2; },
    palette: (h, n) => mixc([176 + 20 * n, 136 + 16 * n, 96 + 12 * n], [214 + 18 * n, 178 + 16 * n, 132 + 12 * n], h),
    rough: () => 0.95 });
}
export function scrubMaps(rep = 30) {
  return surfaceMaps({ N: 512, rep, seed: 14, strength: 4,
    height: (x, y) => fbm(x / 40, y / 40, 5, 14) * 0.7 + fbm(x / 5, y / 5, 3, 15) * 0.3,
    palette: (h, n, x, y) => mixc([150 + 20 * n, 140 + 18 * n, 108 + 12 * n], [82 + 20 * n, 96 + 22 * n, 58 + 12 * n], smooth(clamp((fbm(x / 60, y / 60, 3, 16) - 0.4) * 4, 0, 1)) * 0.8),
    rough: () => 0.9 });
}
export function concreteMaps(rep = 6, scorch = true) {
  return surfaceMaps({ N: 512, rep, seed: 22, strength: 2.5,
    height: (x, y) => fbm(x / 20, y / 20, 5, 22) * 0.8 + fbm(x * 1.3, y * 1.3, 2, 23) * 0.2 - ((x % 128 < 2 || y % 128 < 2) ? 0.35 : 0),
    palette: (h, n, x, y) => { let c = [150 + 34 * h + 12 * n, 146 + 32 * h + 12 * n, 138 + 30 * h + 10 * n]; if (scorch) { const s = smooth(clamp((fbm(x / 80, y / 80, 4, 25) - 0.5) * 3, 0, 1)); c = mixc(c, [48, 44, 40], s * 0.6); } if (x % 128 < 2 || y % 128 < 2) c = mixc(c, [70, 66, 60], 0.7); return c; },
    rough: (h) => 0.75 + 0.2 * h });
}

// ---------------------------------------------------------------- grass: instanced blades that bend in the wind
export function makeGrassField({ count = 40000, radius = 14, centre = v3(), seed = 9, avoid = [], hue = [0.12, 0.2], sat = [0.25, 0.42], lum = [0.22, 0.38], tall = 1 } = {}) {
  const blade = new THREE.PlaneGeometry(0.02, 0.26, 1, 4); blade.translate(0, 0.13, 0);
  const bp = blade.attributes.position;
  for (let i = 0; i < bp.count; i++) { const y = bp.getY(i) / 0.26; bp.setX(i, bp.getX(i) * (1 - y * 0.9)); bp.setZ(i, 0.05 * y * y); }
  blade.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, side: THREE.DoubleSide, envMapIntensity: 0.5 });
  const uTime = { value: 0 };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float k = position.y / 0.26;
        float sway = sin(uTime * 1.7 + wp.x * 0.6 + wp.z * 0.35) * 0.55 + sin(uTime * 3.3 + wp.x * 1.7) * 0.2;
        transformed.x += sway * 0.05 * k * k; transformed.z += (0.03 + sway * 0.02) * k * k;`);
  };
  const inst = new THREE.InstancedMesh(blade, mat, count);
  const r = mulberry(seed), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = v3(), ps = v3(), c = new THREE.Color();
  let n = 0;
  for (let i = 0; i < count * 4 && n < count; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * radius, x = centre.x + Math.cos(a) * d, z = centre.z + Math.sin(a) * d;
    if (avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar)) continue;
    const patch = fbm(x * 0.35, z * 0.35, 3, 2);
    if (r() > 0.25 + patch * 1.0) continue;
    ps.set(x, -0.01, z);
    e.set((r() - 0.5) * 0.6, r() * Math.PI * 2, (r() - 0.5) * 0.6); q.setFromEuler(e);
    sc.set(0.8 + r() * 0.8, (0.45 + r() * 0.8 + patch * 0.5) * tall, 1);
    m4.compose(ps, q, sc); inst.setMatrixAt(n, m4);
    c.setHSL(hue[0] + r() * (hue[1] - hue[0]), sat[0] + r() * (sat[1] - sat[0]), lum[0] + r() * (lum[1] - lum[0]) * (0.6 + patch * 0.6)); inst.setColorAt(n, c);
    n++;
  }
  inst.count = n; inst.receiveShadow = true; inst.castShadow = false;
  inst.instanceMatrix.needsUpdate = true; inst.instanceColor.needsUpdate = true;
  inst.userData.noOcclude = true; inst.userData.uTime = uTime; inst.frustumCulled = false;
  return inst;
}

// ---------------------------------------------------------------- bark + trees
let _bark = null;
export function barkMat() {
  if (_bark) return _bark;
  const m = surfaceMaps({ N: 256, rep: 1, seed: 51, strength: 7,
    height: (x, y) => fbm(x / 3, y / 26, 4, 51) * 0.8 + fbm(x / 1.2, y / 4, 2, 52) * 0.2,
    palette: (h, n) => mixc([46 + 10 * n, 40 + 8 * n, 34 + 6 * n], [104 + 16 * n, 96 + 14 * n, 86 + 12 * n], h),
    rough: () => 0.95 });
  m.map.repeat.set(2, 4); m.normalMap.repeat.set(2, 4); m.roughnessMap.repeat.set(2, 4);
  _bark = surfaceMat(m); return _bark;
}
// a bare late-winter deciduous tree: recursive tapered branches merged into one mesh
export function bareTreeGeometry(seed = 1, H = 7) {
  const r = mulberry(seed), geos = [];
  const up = v3(0, 1, 0);
  function branch(p, dir, len, rad, depth) {
    const seg = new THREE.CylinderGeometry(rad * 0.62, rad, len, depth > 2 ? 6 : 4, 1, true);
    seg.translate(0, len / 2, 0);
    seg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir));
    seg.translate(p.x, p.y, p.z); geos.push(seg);
    const end = p.clone().addScaledVector(dir, len);
    if (depth <= 0 || rad < 0.012) return;
    const kids = depth > 3 ? 2 + (r() > 0.5 ? 1 : 0) : 2 + (r() > 0.3 ? 1 : 0);
    for (let k = 0; k < kids; k++) {
      const d = dir.clone().applyAxisAngle(v3(1, 0, 0), (r() - 0.5) * 1.1).applyAxisAngle(v3(0, 0, 1), (r() - 0.5) * 1.1).applyAxisAngle(up, r() * 6.28);
      d.y = Math.max(d.y, 0.15); d.normalize();
      branch(end, d, len * (0.62 + r() * 0.2), rad * 0.62, depth - 1);
    }
    if (depth > 3) branch(end, dir.clone().applyAxisAngle(v3(1, 0, 0), (r() - 0.5) * 0.3).normalize(), len * 0.75, rad * 0.7, depth - 1);
  }
  branch(v3(0, -0.2, 0), v3((r() - 0.5) * 0.1, 1, (r() - 0.5) * 0.1).normalize(), H * 0.36, H * 0.032, 6);
  return mergeGeometries(geos.map((g) => g.toNonIndexed()));
}
export function pineGeometry(seed = 1, H = 9) {
  const r = mulberry(seed), geos = [];
  const trunk = new THREE.CylinderGeometry(0.06 * H / 9, 0.16 * H / 9, H * 0.9, 6); trunk.translate(0, H * 0.45, 0); geos.push(trunk.toNonIndexed());
  const layers = 16;
  for (let i = 0; i < layers; i++) {
    const k = i / (layers - 1), rad = (1 - k) * H * 0.2 + 0.12, h = H * 0.15;
    const c = new THREE.ConeGeometry(rad, h, 28, 4, true);
    const p = c.attributes.position;
    for (let j = 0; j < p.count; j++) { const y = p.getY(j), a = Math.atan2(p.getZ(j), p.getX(j)), low = (h / 2 - y) / h; const s = 1 + low * (0.22 * Math.sin(a * 7 + i * 1.3) + 0.12 * Math.sin(a * 17 + i) + (r() - 0.5) * 0.3); p.setX(j, p.getX(j) * s); p.setZ(j, p.getZ(j) * s); p.setY(j, y - low * low * 0.25 * r()); }
    c.translate(0, H * 0.2 + k * H * 0.75, 0); geos.push(c.toNonIndexed());
  }
  const g = mergeGeometries(geos.map((x) => { x.deleteAttribute('uv'); return x; })); g.computeVertexNormals(); return g;
}
let _needle = null;
export function needleMat() {
  if (_needle) return _needle;
  const m = surfaceMaps({ N: 256, rep: 1, seed: 61, strength: 10,
    height: (x, y) => fbm(x / 1.5, y / 1.5, 3, 61),
    palette: (h, n) => mixc([18, 30, 20], [46 + 12 * n, 64 + 14 * n, 40 + 8 * n], h),
    rough: () => 0.9 });
  _needle = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, normalMap: m.normalMap, vertexColors: false, side: THREE.DoubleSide });
  _needle.color.set('#2c3e2a'); return _needle;
}
// a treeline: instanced copies of a few tree shapes placed on an arc
export function treeline(parent, { n = 60, a0 = -1.3, a1 = 1.3, d0 = 34, d1 = 48, centre = v3(), seed = 17, pines = 0.35 } = {}) {
  const r = mulberry(seed);
  const shapes = [0, 1, 2].map((i) => bareTreeGeometry(seed * 7 + i, 7 + i));
  const pg = pineGeometry(seed + 3, 10);
  const bark = barkMat(), nd = needleMat();
  const counts = [0, 0, 0, 0], pos = [];
  for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (i / n) + (r() - 0.5) * 0.03, d = d0 + r() * (d1 - d0); const kind = r() < pines ? 3 : Math.floor(r() * 3); counts[kind]++; pos.push([kind, centre.x + Math.sin(a) * d, centre.z - Math.cos(a) * d, 0.8 + r() * 0.6, r() * 6.28]); }
  const meshes = [0, 1, 2, 3].map((k) => { const im = new THREE.InstancedMesh(k < 3 ? shapes[k] : pg, k < 3 ? bark : nd, Math.max(1, counts[k])); im.count = 0; im.castShadow = false; im.receiveShadow = true; im.userData.noOcclude = true; parent.add(im); return im; });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (const [k, x, z, s, y] of pos) { q.setFromAxisAngle(v3(0, 1, 0), y); m4.compose(v3(x, 0, z), q, v3(s, s, s)); meshes[k].setMatrixAt(meshes[k].count++, m4); }
  meshes.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  return meshes;
}

// ---------------------------------------------------------------- a New England clapboard farmhouse
function clapMaps(base, seed) {
  const c = new THREE.Color(base); const B = [c.r * 255, c.g * 255, c.b * 255];
  return surfaceMaps({ N: 256, rep: 1, seed, strength: 6,
    height: (x, y) => ((y % 16) / 16) * 0.8 + fbm(x / 8, y / 2, 2, seed) * 0.2,
    palette: (h, n) => { const k = 0.82 + 0.18 * h + 0.06 * (n - 0.5); return [B[0] * k, B[1] * k, B[2] * k]; },
    rough: () => 0.7 });
}
function shingleMaps(seed) {
  return surfaceMaps({ N: 256, rep: 1, seed, strength: 7,
    height: (x, y) => { const row = Math.floor(y / 18), off = row % 2 ? 12 : 0; const gx = (x + off) % 24; return (gx < 1.5 ? 0.2 : 1) * (0.5 + 0.5 * ((y % 18) / 18)) * (0.8 + 0.2 * fbm(Math.floor((x + off) / 24), row, 1, seed)); },
    palette: (h, n) => { const k = 0.45 + 0.55 * h; return [58 * k + 10 * n, 54 * k + 10 * n, 52 * k + 10 * n]; },
    rough: () => 0.9 });
}
export function makeFarmhouse({ w = 6.5, d = 5, h = 4.2, base = '#e8e2d4', trim = '#f4f2ec', seed = 3 } = {}) {
  const g = new THREE.Group();
  const cm = clapMaps(base, seed); for (const t of Object.values(cm)) t.repeat.set(w / 2.2, h / 2.2);
  const wall = surfaceMat(cm);
  mesh(g, new THREE.BoxGeometry(w, h, d), wall, [0, h / 2, 0]);
  // gable roof (a prism) with shingles
  const sm = shingleMaps(seed + 1); for (const t of Object.values(sm)) t.repeat.set(w / 1.6, 2.2);
  const roofM = surfaceMat(sm);
  const rh = d * 0.42, sl = Math.hypot(d / 2 + 0.3, rh);
  for (const s of [-1, 1]) { const p = mesh(g, new THREE.BoxGeometry(w + 0.5, 0.08, sl), roofM, [0, h + rh / 2, s * (d / 4 + 0.075)]); p.rotation.x = s * Math.atan2(rh, d / 2 + 0.3); }
  const gab = new THREE.Shape(); gab.moveTo(-d / 2, 0); gab.lineTo(d / 2, 0); gab.lineTo(0, rh); gab.closePath();
  for (const s of [-1, 1]) { const gm = mesh(g, new THREE.ShapeGeometry(gab), wall, [s * w / 2 * 1.0005, h, 0]); gm.rotation.y = s * Math.PI / 2; }
  mesh(g, new THREE.BoxGeometry(0.6, 1.6, 0.6), surfaceMat(surfaceMaps({ N: 128, rep: 1, seed: seed + 5, strength: 5, height: (x, y) => ((y % 12 < 2) || (((x + (Math.floor(y / 12) % 2) * 12) % 24) < 2)) ? 0 : 0.9, palette: (hh, n) => hh < 0.5 ? [150, 146, 140] : [128 + 30 * n, 58 + 14 * n, 44 + 10 * n] })), [w * 0.28, h + rh * 0.7, -d * 0.12]);
  // windows: white trim, dark glass, warm interior that can light up
  const trimM = std(trim, { roughness: 0.6 });
  const win = new THREE.MeshPhysicalMaterial({ color: '#1a1e24', roughness: 0.08, metalness: 0, emissive: '#ffb860', emissiveIntensity: 0, clearcoat: 1 });
  const wins = [];
  for (const x of [-w * 0.32, -w * 0.12, w * 0.12, w * 0.32]) for (const y of [h * 0.3, h * 0.72]) {
    if (y < h * 0.5 && Math.abs(x) < w * 0.2) continue;
    mesh(g, new THREE.BoxGeometry(0.82, 1.12, 0.06), trimM, [x, y, d / 2 + 0.02]);
    wins.push(mesh(g, new THREE.BoxGeometry(0.66, 0.96, 0.05), win, [x, y, d / 2 + 0.03], { cast: false }));
    mesh(g, new THREE.BoxGeometry(0.66, 0.035, 0.06), trimM, [x, y, d / 2 + 0.05]);
    mesh(g, new THREE.BoxGeometry(0.035, 0.96, 0.06), trimM, [x, y, d / 2 + 0.05]);
  }
  mesh(g, new THREE.BoxGeometry(1.0, 2.1, 0.08), std('#3a2a20', { roughness: 0.6 }), [0, 1.05, d / 2 + 0.03]);
  mesh(g, new THREE.BoxGeometry(1.2, 0.08, 0.1), trimM, [0, 2.15, d / 2 + 0.05]);
  mesh(g, new THREE.BoxGeometry(2.4, 0.18, 1.4), std('#8a8478', { roughness: 0.95 }), [0, 0.09, d / 2 + 0.7]);
  for (const x of [-w / 2, w / 2]) mesh(g, new THREE.BoxGeometry(0.12, h, 0.12), trimM, [x, h / 2, d / 2 + 0.02]);
  return { g, win, wins };
}

// ---------------------------------------------------------------- a generic late-1920s sedan (no badge, no maker's shape)
export function makeOldCar({ paint = '#15171c', seed = 1 } = {}) {
  const g = new THREE.Group();
  const P = new THREE.MeshPhysicalMaterial({ color: paint, roughness: 0.32, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#d8dade', metalness: 1, roughness: 0.15 });
  const rub = new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.85 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#2a3036', roughness: 0.05, metalness: 0, transmission: 0, clearcoat: 1, opacity: 0.85, transparent: true });
  mesh(g, new THREE.BoxGeometry(2.0, 0.42, 1.36), P, [0.25, 0.78, 0]);        // body
  mesh(g, new THREE.BoxGeometry(1.25, 0.72, 1.3), P, [0.55, 1.35, 0]);        // cabin
  mesh(g, new THREE.BoxGeometry(1.32, 0.06, 1.38), P, [0.55, 1.73, 0]);       // roof edge
  mesh(g, new THREE.BoxGeometry(0.9, 0.52, 1.0), P, [-1.15, 0.86, 0]);        // bonnet
  mesh(g, new THREE.BoxGeometry(0.08, 0.62, 0.86), chrome, [-1.62, 0.9, 0]); // radiator shell
  mesh(g, new THREE.BoxGeometry(0.06, 0.5, 0.74), std('#2a2c30', { metalness: 0.6, roughness: 0.4 }), [-1.66, 0.9, 0]);
  for (const s of [-1, 1]) {
    for (const x of [0.05, 0.75]) mesh(g, new THREE.BoxGeometry(0.58, 0.46, 0.02), glass, [x + 0.15, 1.38, s * 0.655], { cast: false });
    mesh(g, new THREE.BoxGeometry(2.9, 0.04, 0.26), rub, [-0.1, 0.42, s * 0.8]);    // running boards
    for (const x of [-1.2, 1.1]) { const f = mesh(g, new THREE.CylinderGeometry(0.44, 0.44, 0.3, 20, 1, true, 0, Math.PI), P, [x, 0.42, s * 0.72]); f.rotation.set(Math.PI / 2, 0, Math.PI / 2); f.material = P; }
    for (const x of [-1.2, 1.1]) {
      const wg = new THREE.Group(); wg.position.set(x, 0.38, s * 0.72); g.add(wg);
      mesh(wg, new THREE.TorusGeometry(0.3, 0.08, 10, 24), rub, [0, 0, 0]);
      mesh(wg, new THREE.CylinderGeometry(0.08, 0.08, 0.1, 12).rotateX(Math.PI / 2), chrome, [0, 0, 0]);
      for (let k = 0; k < 10; k++) { const sp = mesh(wg, new THREE.CylinderGeometry(0.008, 0.008, 0.46, 4), std('#d8d4c8'), [0, 0, 0]); sp.rotation.z = k * Math.PI / 10; }
    }
    const hl = mesh(g, new THREE.CylinderGeometry(0.1, 0.1, 0.12, 16).rotateZ(Math.PI / 2), chrome, [-1.6, 1.2, s * 0.42]);
    mesh(hl, new THREE.CircleGeometry(0.085, 16).rotateY(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#fff6d8', emissive: '#fff2c8', emissiveIntensity: 0.6 }), [-0.065, 0, 0], { cast: false });
  }
  mesh(g, new THREE.BoxGeometry(0.04, 0.4, 1.2), glass, [-0.08, 1.4, 0], { cast: false }); // windscreen
  mesh(g, new THREE.BoxGeometry(0.1, 0.08, 1.5), chrome, [-1.72, 0.48, 0]);             // bumper
  return g;
}

// ---------------------------------------------------------------- wooden letter blocks (the "high school" gag)
export function letterBlock(ch, seed = 1) {
  const wood = woodTex('#c89a5a', { planks: 1, seams: 0, seed, w: 256, h: 256, dark: 0 });
  const face = canvasTex(256, 256, (g, w, h) => { g.drawImage(wood.image, 0, 0, w, h); g.strokeStyle = 'rgba(60,30,10,0.35)'; g.lineWidth = 14; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = ['#8a2a22', '#24486a', '#2e5a2e'][seed % 3]; g.font = '900 170px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, w / 2, h / 2 + 10); });
  const side = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.6 }), f = new THREE.MeshStandardMaterial({ map: face, roughness: 0.55 });
  return new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), [side, side, side, side, f, f]);
}

// ---------------------------------------------------------------- smoke and fire sprites
let _smoke = null, _fire = null;
export function smokeTex() {
  if (_smoke) return _smoke;
  _smoke = canvasTex(256, 256, (g, w, h) => {
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (x - w / 2) / (w / 2), dy = (y - h / 2) / (h / 2), rr = Math.hypot(dx, dy);
      const n = fbm(x / 22, y / 22, 5, 77);
      const a = clamp((1 - rr) * 1.6 - 0.25 + (n - 0.5) * 1.1, 0, 1);
      const v = 200 + 55 * n, i = (y * w + x) * 4;
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = a * a * 255;
    }
    g.putImageData(img, 0, 0);
  });
  return _smoke;
}
export function fireTex() {
  if (_fire) return _fire;
  _fire = canvasTex(128, 256, (g, w, h) => {
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = (x - w / 2) / (w / 2), v = y / h;                 // v: 0 at the nozzle, 1 at the tip
      const width = 0.5 * (1 - v) + 0.06;
      const n = fbm(x / 9, y / 14, 4, 88);
      const core = clamp(1 - Math.abs(u) / width + (n - 0.5) * 0.6, 0, 1) * clamp(1.2 - v, 0, 1);
      const i = (y * w + x) * 4, k = core;
      img.data[i] = 255; img.data[i + 1] = 120 + 135 * smooth(k); img.data[i + 2] = 40 + 200 * Math.pow(k, 3); img.data[i + 3] = clamp(k * 1.4, 0, 1) * 255;
    }
    g.putImageData(img, 0, 0);
  });
  return _fire;
}
// a soft smoke puff (a camera-facing sprite, lit tint)
export function smokePuff(color = '#d8d4cc', opacity = 0.75) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex(), color, transparent: true, opacity, depthWrite: false }));
  s.userData.noOcclude = true; s.userData.noDepth = true; s.castShadow = false; return s;
}
// a flame: two crossed fire planes + a hot glow sprite
export function makeFlame(len = 0.4, width = 0.12) {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ map: fireTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  for (let k = 0; k < 2; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(width, len), m); p.position.y = -len / 2; p.rotation.y = k * Math.PI / 2; p.rotation.z = Math.PI; p.userData.noOcclude = true; p.userData.noDepth = true; g.add(p); }
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,230,170,1)'); gr.addColorStop(0.3, 'rgba(255,160,60,0.5)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  gl.scale.setScalar(width * 3.2); gl.position.y = -width * 0.4; gl.userData.noOcclude = true; gl.userData.noDepth = true; g.add(gl);
  return g;
}

// ---------------------------------------------------------------- space: stars, a planet with clouds and an atmosphere rim
export function starfield(parent, { n = 5000, r0 = 400, r1 = 600, seed = 71 } = {}) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), r = mulberry(seed), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const u = r() * 2 - 1, a = r() * 6.283, d = r0 + r() * (r1 - r0), band = Math.exp(-((u * 3.2 + Math.sin(a) * 0.6) ** 2));
    const uu = r() < 0.45 ? u * 0.18 + Math.sin(a) * 0.12 : u;   // denser along a galactic band
    pos[i * 3] = Math.sqrt(1 - uu * uu) * Math.cos(a) * d; pos[i * 3 + 1] = uu * d; pos[i * 3 + 2] = Math.sqrt(1 - uu * uu) * Math.sin(a) * d;
    const b = Math.pow(r(), 3) * 1.6 + 0.15 + band * 0.1; c.setHSL(r() < 0.3 ? 0.08 : r() < 0.5 ? 0.6 : 0.12, r() * 0.35, 0.5); col[i * 3] = c.r * b; col[i * 3 + 1] = c.g * b; col[i * 3 + 2] = c.b * b;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.3, sizeAttenuation: true, vertexColors: true, toneMapped: false }));
  p.userData.noOcclude = true; parent.add(p);
  // a faint milky band
  const band = canvasTex(1024, 512, (gg, w, h) => { const img = gg.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = Math.exp(-(((y / h - 0.5 - 0.06 * Math.sin(x / w * 6.28)) * 7) ** 2)) * (0.4 + 0.6 * fbm(x / 40, y / 40, 5, 9)); const i = (y * w + x) * 4; img.data[i] = 120 * v; img.data[i + 1] = 110 * v; img.data[i + 2] = 130 * v; img.data[i + 3] = 255; } gg.putImageData(img, 0, 0); });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(r1 + 50, 48, 24), new THREE.MeshBasicMaterial({ map: band, side: THREE.BackSide, depthWrite: false, toneMapped: false }));
  dome.rotation.set(0.5, 0.2, 0.9); dome.renderOrder = -10; dome.userData.noOcclude = true; parent.add(dome);
  return p;
}
export function makePlanet(R = 14, seed = 3) {
  const g = new THREE.Group();
  const surf = canvasTex(1024, 512, (gg, w, h) => {
    const img = gg.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const lat = (y / h - 0.5) * Math.PI, lon = (x / w) * Math.PI * 2;
      const px = Math.cos(lat) * Math.cos(lon), py = Math.sin(lat), pz = Math.cos(lat) * Math.sin(lon);
      const e = fbm(px * 2.2 + 5, pz * 2.2 + py * 1.3 + 5, 6, seed);   // a made-up world: no real continents
      const land = e > 0.53, ice = Math.abs(py) > 0.88;
      let c = land ? mixc([88, 104, 60], [150, 128, 92], clamp((e - 0.53) * 6, 0, 1)) : mixc([10, 34, 72], [22, 64, 110], clamp(e * 1.6, 0, 1));
      if (ice) c = [230, 236, 242];
      const i = (y * w + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
    }
    gg.putImageData(img, 0, 0);
  });
  const clouds = canvasTex(1024, 512, (gg, w, h) => {
    const img = gg.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = fbm(x / 60, y / 30, 6, seed + 9); const a = smooth(clamp((n - 0.5) * 3.2, 0, 1)); const i = (y * w + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = a * 235; }
    gg.putImageData(img, 0, 0);
  });
  mesh(g, new THREE.SphereGeometry(R, 96, 64), new THREE.MeshStandardMaterial({ map: surf, roughness: 0.75, metalness: 0 }), [0, 0, 0], { cast: false });
  const cl = mesh(g, new THREE.SphereGeometry(R * 1.008, 96, 64), new THREE.MeshStandardMaterial({ map: clouds, transparent: true, roughness: 1, depthWrite: false }), [0, 0, 0], { cast: false });
  const atm = new THREE.Mesh(new THREE.SphereGeometry(R * 1.06, 64, 48), new THREE.ShaderMaterial({
    transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { sun: { value: v3(1, 0.4, 0.6).normalize() } },
    vertexShader: 'varying vec3 vN; varying vec3 vW; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform vec3 sun; varying vec3 vN; varying vec3 vW; void main(){ vec3 V = normalize(cameraPosition - vW); float f = pow(1.0 - abs(dot(V, -vN)), 3.0); float lit = clamp(dot(-vN, sun) * 0.8 + 0.4, 0.0, 1.0); gl_FragColor = vec4(vec3(0.35, 0.6, 1.0) * f * lit * 1.6, f * lit); }',
  }));
  atm.userData.noOcclude = true; g.add(atm);
  g.userData.clouds = cl; g.userData.atm = atm;
  return g;
}

// ---------------------------------------------------------------- desert: displaced mesas with rock strata, rocks, scrub
function strataMaps(seed) {
  return surfaceMaps({ N: 256, rep: 1, seed, strength: 6,
    height: (x, y) => fbm(x / 30, y / 4, 4, seed) * 0.7 + fbm(x / 4, y / 4, 2, seed + 1) * 0.3,
    palette: (h, n, x, y) => { const band = Math.sin(y / 9 + fbm(x / 50, y / 50, 2, seed) * 6) * 0.5 + 0.5; return mixc([132 + 20 * n, 70 + 14 * n, 46 + 10 * n], [196 + 18 * n, 132 + 16 * n, 88 + 12 * n], band * 0.7 + h * 0.3); },
    rough: () => 0.95 });
}
export function makeMesa(w = 12, h = 10, seed = 1) {
  const geo = new THREE.CylinderGeometry(w * 0.82, w * 1.15, h, 28, 10);
  const p = geo.attributes.position, r = mulberry(seed);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
    const k = 1 + (fbm(a * 3 + seed, y * 0.2, 4, seed) - 0.5) * 0.35 + (Math.floor((y / h + 0.5) * 5) % 2 ? 0.03 : 0);
    if (Math.abs(y) < h / 2 - 0.01) { p.setX(i, x * k); p.setZ(i, z * k); }
    else if (y > 0) p.setY(i, y + (r() - 0.5) * 0.2);
  }
  geo.computeVertexNormals();
  const m = strataMaps(seed + 30); m.map.repeat.set(4, 2); m.normalMap.repeat.set(4, 2); m.roughnessMap.repeat.set(4, 2);
  const me = new THREE.Mesh(geo, surfaceMat(m)); me.position.y = h / 2 - 0.3; me.castShadow = false; me.receiveShadow = true; me.userData.noOcclude = true;
  return me;
}
let _rockM = null;
export function makeRock(s = 0.4, seed = 1) {
  const geo = new THREE.IcosahedronGeometry(s, 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = v3(p.getX(i), p.getY(i), p.getZ(i)); const k = 1 + (fbm(v.x * 3 + seed, v.z * 3 + v.y * 2, 3, seed) - 0.5) * 0.7; v.multiplyScalar(k); v.y *= 0.62; p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  if (!_rockM) _rockM = surfaceMat(strataMaps(90));
  const m = new THREE.Mesh(geo, _rockM); m.castShadow = true; m.receiveShadow = true; return m;
}
export function makeScrub(s = 0.5, seed = 1) {
  const geos = [], r = mulberry(seed);
  for (let i = 0; i < 9; i++) { const b = new THREE.IcosahedronGeometry(s * (0.25 + r() * 0.2), 1); const p = b.attributes.position; for (let j = 0; j < p.count; j++) { const k = 1 + (r() - 0.5) * 0.5; p.setXYZ(j, p.getX(j) * k, p.getY(j) * k, p.getZ(j) * k); } b.translate((r() - 0.5) * s, s * (0.2 + r() * 0.35), (r() - 0.5) * s); geos.push(b.toNonIndexed()); }
  const g = mergeGeometries(geos); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#5a6438', roughness: 0.95, flatShading: true }));
  m.castShadow = true; return m;
}
// a steel lattice tower (angle iron + diagonal bracing)
export function latticeTower({ h = 18, w = 1.6, color = '#7a7e84', step = 1.5, member = 0.07, top = 0.7 } = {}) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, metalness: 0.65, roughness: 0.45 });
  const corner = (y, sx, sz) => { const k = 1 - (1 - top) * (y / h); return v3(sx * w / 2 * k, y, sz * w / 2 * k); };
  const bar = (a, b, r = member) => { const d = b.clone().sub(a), L = d.length(); const c = new THREE.Mesh(new THREE.BoxGeometry(r, L, r), m); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); c.castShadow = true; g.add(c); };
  const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [sx, sz] of C) bar(corner(0, sx, sz), corner(h, sx, sz), member * 1.3);
  for (let y = 0; y < h - 0.01; y += step) {
    const y2 = Math.min(h, y + step);
    for (let k = 0; k < 4; k++) { const [ax, az] = C[k], [bx, bz] = C[(k + 1) % 4]; bar(corner(y2, ax, az), corner(y2, bx, bz)); bar(corner(y, ax, az), corner(y2, bx, bz), member * 0.7); }
  }
  return g;
}

// ---------------------------------------------------------------- a 1920s classroom (the balloon demo)
export function makeClassroom() {
  const g = new THREE.Group();
  const floor = woodTex('#8a6238', { planks: 10, seams: 4, seed: 12, w: 1024, h: 1024, dark: 0.45 });
  floor.wrapS = floor.wrapT = THREE.RepeatWrapping; floor.repeat.set(4, 4); floor.anisotropy = 8;
  const fl = mesh(g, new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: floor, roughness: 0.45, metalness: 0 }), [0, 0, 0]);
  fl.userData.ground = true;
  const plaster = surfaceMaps({ N: 256, rep: 1, seed: 33, strength: 2, height: (x, y) => fbm(x / 10, y / 10, 4, 33), palette: (h, n) => [214 + 12 * h + 6 * n, 206 + 12 * h + 6 * n, 186 + 10 * h + 6 * n], rough: () => 0.9 });
  for (const t of Object.values(plaster)) t.repeat.set(5, 2);
  const wallM = surfaceMat(plaster);
  mesh(g, new THREE.PlaneGeometry(14, 4.6), wallM, [2, 2.3, -2.2]);
  const wain = woodTex('#5e4026', { planks: 1, seams: 10, seed: 13, w: 1024, h: 256, dark: 0.5 }); wain.wrapS = THREE.RepeatWrapping; wain.repeat.set(3, 1);
  mesh(g, new THREE.BoxGeometry(14, 1.0, 0.04), new THREE.MeshStandardMaterial({ map: wain, roughness: 0.5 }), [2, 0.5, -2.18]);
  mesh(g, new THREE.BoxGeometry(14, 0.06, 0.08), std('#4a3220', { roughness: 0.5 }), [2, 1.02, -2.16]);
  // the chalkboard: a balloon, arrows and "ACTION = REACTION" in chalk
  const board = canvasTex(1024, 512, (c, w, h) => {
    c.fillStyle = '#1f2a24'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(220,230,220,${Math.random() * 0.05})`; c.fillRect(Math.random() * w, Math.random() * h, 40 + Math.random() * 160, 6 + Math.random() * 20); }
    c.strokeStyle = 'rgba(236,240,232,0.85)'; c.fillStyle = 'rgba(236,240,232,0.85)'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.ellipse(560, 230, 120, 90, 0, 0, 7); c.stroke(); c.beginPath(); c.moveTo(440, 230); c.lineTo(410, 215); c.lineTo(410, 245); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(380, 230); c.lineTo(180, 230); c.moveTo(210, 205); c.lineTo(180, 230); c.lineTo(210, 255); c.stroke();
    c.beginPath(); c.moveTo(700, 230); c.lineTo(880, 230); c.moveTo(850, 205); c.lineTo(880, 230); c.lineTo(850, 255); c.stroke();
    c.font = 'italic 54px Georgia, serif'; c.textAlign = 'center'; c.fillText('action = reaction', 512, 430);
  });
  mesh(g, new THREE.BoxGeometry(3.6, 1.5, 0.05), std('#4a3220', { roughness: 0.5 }), [1.6, 1.95, -2.17]);
  mesh(g, new THREE.PlaneGeometry(3.4, 1.32), new THREE.MeshStandardMaterial({ map: board, roughness: 0.92 }), [1.6, 1.95, -2.14], { cast: false });
  mesh(g, new THREE.BoxGeometry(3.6, 0.05, 0.12), std('#4a3220', { roughness: 0.5 }), [1.6, 1.18, -2.1]);
  // a tall window (bright daylight) to the right
  const winM = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e8f2ff', emissiveIntensity: 1.6, toneMapped: true });
  mesh(g, new THREE.PlaneGeometry(1.5, 2.4), winM, [5.4, 2.0, -2.15], { cast: false });
  for (const x of [4.65, 5.4, 6.15]) mesh(g, new THREE.BoxGeometry(0.06, 2.5, 0.06), std('#e8e4da'), [x, 2.0, -2.12]);
  for (const y of [0.8, 2.0, 3.2]) mesh(g, new THREE.BoxGeometry(1.56, 0.06, 0.06), std('#e8e4da'), [5.4, y, -2.12]);
  // a teacher's desk
  const deskW = woodTex('#6a4a2c', { planks: 4, seams: 0, seed: 15 });
  const dm = new THREE.MeshStandardMaterial({ map: deskW, roughness: 0.5 });
  mesh(g, new THREE.BoxGeometry(1.6, 0.06, 0.8), dm, [3.2, 0.76, -1.2]);
  mesh(g, new THREE.BoxGeometry(1.5, 0.7, 0.04), dm, [3.2, 0.38, -1.55]);
  for (const x of [2.45, 3.95]) mesh(g, new THREE.BoxGeometry(0.06, 0.74, 0.7), dm, [x, 0.37, -1.2]);
  return { g, winM };
}

// ---------------------------------------------------------------- a big plain white three-stage rocket (no flags, no logos), with panel lines
export function rocketSkin() {
  return surfaceMaps({ N: 512, rep: 1, seed: 44, strength: 3,
    height: (x, y) => ((x % 64 < 1.5) || (y % 96 < 1.5) ? 0.2 : 1) - fbm(x / 8, y / 8, 2, 44) * 0.03,
    palette: (h, n) => { const k = 0.9 + 0.08 * h + 0.04 * (n - 0.5); return [240 * k, 240 * k, 236 * k]; },
    rough: (h) => 0.38 + (1 - h) * 0.4 });
}
