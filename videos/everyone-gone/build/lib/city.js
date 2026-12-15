// The long video's city kit: one realistic downtown crossing that can AGE from "today" (age 0) to "a forest with
// straight lines in it" (age 1). Everything aging-related reads one uniform-like number set by setCityAge(age, night).
//   age 0     : clean streets, lit windows, cars, traffic lights cycling
//   age ~0.15 : weeds in every crack (+1 year)
//   age ~0.45 : moss on walls, broken windows, small trees in the road, rusty cars (+10-50 years)
//   age 1     : trees taller than the cars, vines up the facades, the road gone green (+100 years)
import * as THREE from 'three';
import { v3, clamp, mulberry, mesh, std, canvasTex, smooth } from './core.js';
import { phMat } from './ph.js';
import { surfaceMaps, surfaceMat, concreteMaps, bareTreeGeometry, barkMat, pineGeometry, needleMat } from './realworld.js';
import { fbm } from './real.js';

// ---------------------------------------------------------------- facades
const _FT = new Map();
function facadeTex(seed, o = {}) { const k = `${seed}|${o.kind}`; if (!_FT.has(k)) _FT.set(k, facadeTex0(seed, o)); return _FT.get(k); }
function facadeTex0(seed, { cols = 4, rows = 4, wall = [168, 160, 150], frame = [70, 72, 76], kind = 'office' } = {}) {
  const W = 256, H = 256;
  const base = canvasTex(W, H, (g) => {
    const r = mulberry(seed);
    const img = g.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const n = fbm(x / 40, y / 40, 4, seed) - 0.5, d = fbm(x / 6, y / 6, 2, seed + 3) - 0.5;
      const streak = Math.max(0, fbm(x / 9, y / 140, 3, seed + 5) - 0.55) * 60;
      const i = (y * W + x) * 4;
      img.data[i] = wall[0] + n * 30 + d * 12 - streak; img.data[i + 1] = wall[1] + n * 28 + d * 12 - streak; img.data[i + 2] = wall[2] + n * 26 + d * 12 - streak * 0.9; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const cw = W / cols, rh = H / rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = i * cw + cw * 0.16, y = j * rh + rh * 0.2, w = cw * 0.68, h = rh * 0.6;
      g.fillStyle = `rgb(${frame.join(',')})`; g.fillRect(x - 3, y - 3, w + 6, h + 6);
      const sky = 60 + r() * 50;
      const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, `rgb(${sky + 40},${sky + 55},${sky + 70})`); gr.addColorStop(1, `rgb(${sky * 0.5},${sky * 0.55},${sky * 0.65})`);
      g.fillStyle = gr; g.fillRect(x, y, w, h);
      if (kind === 'office') { g.fillStyle = `rgba(${frame.join(',')},0.9)`; g.fillRect(x + w / 2 - 1.5, y, 3, h); }
      else { g.fillStyle = `rgba(${frame.join(',')},0.9)`; g.fillRect(x, y + h * 0.45, w, 3); g.fillStyle = 'rgba(230,220,200,0.35)'; g.fillRect(x + 2, y + 2, w * 0.3, h - 4); }
    }
  });
  // emissive: the same windows lit (warm/cool mix), a few dark
  const emis = canvasTex(W, H, (g) => {
    const r = mulberry(seed + 11);
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const cw = W / cols, rh = H / rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      if (r() < 0.35) continue;
      const warm = r() < 0.6;
      g.fillStyle = warm ? `rgb(255,${190 + r() * 40},${120 + r() * 50})` : `rgb(${200 + r() * 40},${220 + r() * 30},255)`;
      g.fillRect(i * cw + cw * 0.16, j * rh + rh * 0.2, cw * 0.68, rh * 0.6);
    }
  });
  // broken / grimy windows mask for the aged look
  const broken = canvasTex(W, H, (g) => {
    const r = mulberry(seed + 29);
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const cw = W / cols, rh = H / rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (r() < 0.4) { g.fillStyle = '#fff'; g.fillRect(i * cw + cw * 0.16, j * rh + rh * 0.2, cw * 0.68, rh * 0.6); }
  }, { srgb: false });
  return { base, emis, broken };
}

// one material per facade kind; onBeforeCompile adds moss (bottom-up + random), dark broken windows and window lights
const CITY = { age: { value: 0 }, lights: { value: 1 }, lightCut: { value: 1 } };
export function setCityAge(age, lights = 1, cut = 1) { CITY.age.value = age; CITY.lights.value = lights; CITY.lightCut.value = cut; }
function agingMat(T) {
  for (const t of [T.base, T.emis, T.broken]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  const m = new THREE.MeshStandardMaterial({ map: T.base, emissiveMap: T.emis, emissive: '#ffffff', emissiveIntensity: 1, roughness: 0.82 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uAge = CITY.age; s.uniforms.uLights = CITY.lights; s.uniforms.uCut = CITY.lightCut; s.uniforms.uBroken = { value: T.broken };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed,1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; uniform float uAge, uLights, uCut; uniform sampler2D uBroken;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
      float fb(vec2 p){ return vn(p)*.5+vn(p*2.1)*.25+vn(p*4.3)*.125+vn(p*8.7)*.0625; }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      {
        float br = step(0.55, h21(floor(vMapUv * 4.0) * 1.7 + floor(vWP.xz * 0.53))) * smoothstep(0.25, 0.55, uAge);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03,0.03,0.035), br * 0.9);
        float n = fb(vWP.xz * 0.35 + vWP.y * 0.21);
        float moss = smoothstep(0.0, 1.0, uAge * 1.6 - vWP.y * 0.045 + (n - 0.5) * 1.1) * smoothstep(0.08, 0.4, uAge);
        vec3 mossC = mix(vec3(0.16,0.22,0.08), vec3(0.28,0.33,0.12), fb(vWP.xy * 3.0 + vWP.z));
        diffuseColor.rgb = mix(diffuseColor.rgb, mossC, clamp(moss, 0.0, 0.92));
        diffuseColor.rgb *= 1.0 - 0.25 * smoothstep(0.1, 0.8, uAge) * fb(vWP.xy * 0.8);
      }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float lit = uLights * step(h21(floor(vWP.xz / 30.0) + 3.7), uCut) * step(0.3, h21(floor(vMapUv * 4.0) + floor(vWP.xz * 0.37))) * (1.0 - smoothstep(0.02, 0.06, uAge));
        totalEmissiveRadiance *= lit * 1.6; }`);
  };
  return m;
}

const _MM = new Map();
function matOf(v, kind, wall) { const k = `${v}|${kind}`; if (!_MM.has(k)) _MM.set(k, agingMat(facadeTex(100 + v * 7 + (kind === 'office' ? 0 : 3), { kind, wall }))); return _MM.get(k); }
// ---------------------------------------------------------------- buildings
export function makeBuilding({ w = 14, d = 14, h = 40, seed = 1, kind = 'office', wall } = {}) {
  const g = new THREE.Group();
  const v = seed % 4;
  const M = matOf(v, kind, wall || (kind === 'office' ? [150 + v * 12, 150, 148] : [176, 150 + (v % 3) * 10, 128]));
  const roof = std('#4a4a4c', { roughness: 0.95 });
  // UVs in tiles: one tile = 4 window columns (2.4 m each) x 4 floors (3.4 m each)
  const geo = new THREE.BoxGeometry(w, h, d); { const uv = geo.attributes.uv; const su = [d, d, w, w, w, w], sv = [h, h, d, d, h, h]; for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * su[f] / 9.6, uv.getY(k) * sv[f] / 13.6); } }
  const box = mesh(g, geo, [M, M, roof, roof, M, M], [0, h / 2, 0]);
  box.userData.city = true;
  // a ground floor band (shop fronts) and a parapet
  mesh(g, new THREE.BoxGeometry(w + 0.3, 0.5, d + 0.3), std('#6a6662', { roughness: 0.9 }), [0, h + 0.25, 0]);
  mesh(g, new THREE.BoxGeometry(w + 0.08, 0.35, d + 0.08), std('#3a3634', { roughness: 0.7 }), [0, 4.2, 0]);
  return g;
}

// ---------------------------------------------------------------- streets
export function streetMaps(rep = 12) {
  return surfaceMaps({ N: 512, rep, seed: 41, strength: 3,
    height: (x, y) => 0.5 + (fbm(x / 20, y / 20, 4, 41) - 0.5) * 0.3 + (fbm(x / 3, y / 3, 2, 42) - 0.5) * 0.25 - Math.max(0, 0.02 - Math.abs(fbm(x / 60, y / 60, 4, 43) - 0.5)) * 18,
    palette: (h, n) => { const v = 58 + 40 * h + 10 * n; return [v, v, v + 3]; }, rough: (h) => 0.88 - 0.1 * h });
}
function markingsTex() {
  return canvasTex(1024, 1024, (g) => {
    g.clearRect(0, 0, 1024, 1024);
    g.fillStyle = 'rgba(235,232,220,0.92)';
    for (let i = 0; i < 9; i++) g.fillRect(140 + i * 85, 400, 46, 224);    // the zebra crossing (on the x road)
    g.fillStyle = 'rgba(232,196,64,0.9)'; g.fillRect(0, 508, 120, 8); g.fillRect(904, 508, 120, 8);   // centre lines
    g.fillRect(508, 0, 8, 120); g.fillRect(508, 904, 8, 120);
  }, { srgb: true });
}
// the crossing: two 14 m roads meeting at the origin, sidewalks with kerbs, four corner blocks of buildings
export function makeCrossing({ seed = 5 } = {}) {
  const g = new THREE.Group();
  const road = mesh(g, new THREE.PlaneGeometry(240, 240).rotateX(-Math.PI / 2), (phMat('asphalt_02', 90, { envMapIntensity: 0.6, color: '#b8b8b8' }) || surfaceMat(streetMaps(40), { envMapIntensity: 0.6 })), [0, 0, 0]);
  road.userData.ground = true; road.userData.city = true;
  const mk = mesh(g, new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: markingsTex(), transparent: true, roughness: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), [0, 0.004, 0], { cast: false });
  mk.renderOrder = 1;
  const swM = phMat('concrete_pavement', 40, { color: '#e2ded6' }) || surfaceMat(concreteMaps(10, false), { color: '#c8c4bc' });
  const kerb = std('#8a8680', { roughness: 0.85 });
  const r = mulberry(seed);
  const blocks = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cx = sx * 47, cz = sz * 47;
    const sw = mesh(g, new THREE.BoxGeometry(80, 0.15, 80), swM, [cx, 0.075, cz]); sw.userData.ground = true;
    mesh(g, new THREE.BoxGeometry(80.4, 0.16, 0.25), kerb, [cx, 0.08, cz - sz * 40]);
    mesh(g, new THREE.BoxGeometry(0.25, 0.16, 80.4), kerb, [cx - sx * 40, 0.08, cz]);
    // buildings set back 4 m from the kerb, filling the block
    let x0 = sx * 11.5;
    for (let k = 0; k < 4; k++) {
      const w = 10 + r() * 8, h = 18 + r() * 42, d = 14 + r() * 6;
      const b = makeBuilding({ w, d, h, seed: seed * 31 + blocks.length, kind: r() < 0.5 ? 'office' : 'flats' });
      b.position.set(x0 + sx * w / 2, 0.15, sz * (11.5 + d / 2)); g.add(b); blocks.push(b);
      x0 += sx * (w + 0.6);
    }
    let z0 = sz * 11.5 + sz * 20.5;
    for (let k = 0; k < 2; k++) {
      const w = 14 + r() * 4, h = 16 + r() * 36, d = 10 + r() * 8;
      const b = makeBuilding({ w, d, h, seed: seed * 53 + blocks.length, kind: r() < 0.5 ? 'office' : 'flats' });
      b.position.set(sx * (11.5 + w / 2), 0.15, z0 + sz * d / 2); g.add(b); blocks.push(b);
      z0 += sz * (d + 0.6);
    }
  }
  // far skyline (cheap boxes) so the streets don't end in nothing
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2, dd = 130 + r() * 90;
    const b = makeBuilding({ w: 16 + r() * 14, d: 16 + r() * 14, h: 30 + r() * 90, seed: 900 + i, kind: r() < 0.6 ? 'office' : 'flats' });
    b.position.set(Math.cos(a) * dd, 0, Math.sin(a) * dd);
    if (Math.abs(b.position.x) < 12 || Math.abs(b.position.z) < 12) continue;
    g.add(b);
  }
  return { g, blocks };
}

export function makeTrafficLight() {
  const g = new THREE.Group();
  const pole = std('#3a3c3e', { roughness: 0.5, metalness: 0.6 });
  mesh(g, new THREE.CylinderGeometry(0.07, 0.09, 4.2, 12), pole, [0, 2.1, 0]);
  mesh(g, new THREE.BoxGeometry(0.34, 1.0, 0.3), std('#22262a', { roughness: 0.5 }), [0, 3.9, 0.12]);
  const L = {};
  [['r', '#ff2a1a', 4.22], ['a', '#ffb020', 3.9], ['g', '#30ff70', 3.58]].forEach(([k, c, y]) => {
    L[k] = new THREE.MeshStandardMaterial({ color: '#111', emissive: c, emissiveIntensity: 0, roughness: 0.3 });
    mesh(g, new THREE.CircleGeometry(0.1, 20), L[k], [0, y, 0.275], { cast: false });
  });
  g.userData.set = (k, on = 1) => { for (const n of ['r', 'a', 'g']) L[n].emissiveIntensity = n === k ? 6 * on : 0; };
  return g;
}

// ---------------------------------------------------------------- a generic modern car (no badges)
export function makeCar({ paint = '#8a1c1c', seed = 1 } = {}) {
  const g = new THREE.Group();
  const body = new THREE.MeshPhysicalMaterial({ color: paint, roughness: 0.35, metalness: 0.6, clearcoat: 1, clearcoatRoughness: 0.08 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#1a2430', roughness: 0.05, metalness: 0.2, transmission: 0, opacity: 0.92, transparent: true });
  const tyre = std('#141414', { roughness: 0.9 }), rim = std('#b8bcc0', { roughness: 0.3, metalness: 0.9 });
  // side profile (x = length 4.4 m, y = height), extruded across the width 1.8 m, rounded with bevel
  const s = new THREE.Shape();
  s.moveTo(-2.2, 0.32); s.lineTo(2.15, 0.32); s.quadraticCurveTo(2.3, 0.36, 2.28, 0.62); s.lineTo(2.2, 0.8);
  s.quadraticCurveTo(1.6, 0.92, 0.95, 0.96); s.quadraticCurveTo(0.55, 1.42, -0.2, 1.44); s.lineTo(-1.25, 1.42);
  s.quadraticCurveTo(-1.85, 1.38, -2.15, 0.98); s.quadraticCurveTo(-2.28, 0.7, -2.2, 0.32);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 1.56, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 4, curveSegments: 16 }).translate(0, 0, -0.78);
  mesh(g, geo, body, [0, 0, 0]);
  // windows: a slightly inset glass band
  const w = new THREE.Shape();
  w.moveTo(0.88, 0.98); w.quadraticCurveTo(0.5, 1.36, -0.2, 1.37); w.lineTo(-1.2, 1.35); w.quadraticCurveTo(-1.7, 1.3, -1.95, 1.0); w.lineTo(0.88, 0.98);
  mesh(g, new THREE.ExtrudeGeometry(w, { depth: 1.74, bevelEnabled: false }).translate(0, 0, -0.87), glass, [0, 0.005, 0], { cast: false });
  for (const [x, z] of [[1.38, 0.82], [-1.38, 0.82], [1.38, -0.82], [-1.38, -0.82]]) {
    mesh(g, new THREE.CylinderGeometry(0.34, 0.34, 0.24, 28).rotateX(Math.PI / 2), tyre, [x, 0.34, z]);
    mesh(g, new THREE.CylinderGeometry(0.22, 0.22, 0.25, 20).rotateX(Math.PI / 2), rim, [x, 0.34, z]);
  }
  const lamp = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff6e0', emissiveIntensity: 0, roughness: 0.2 });
  const tail = new THREE.MeshStandardMaterial({ color: '#600', emissive: '#ff1010', emissiveIntensity: 0, roughness: 0.3 });
  mesh(g, new THREE.BoxGeometry(0.06, 0.12, 0.36), lamp, [2.3, 0.7, 0.6], { cast: false }); mesh(g, new THREE.BoxGeometry(0.06, 0.12, 0.36), lamp, [2.3, 0.7, -0.6], { cast: false });
  mesh(g, new THREE.BoxGeometry(0.06, 0.12, 0.4), tail, [-2.31, 0.85, 0.62], { cast: false }); mesh(g, new THREE.BoxGeometry(0.06, 0.12, 0.4), tail, [-2.31, 0.85, -0.62], { cast: false });
  g.userData.lights = (k) => { lamp.emissiveIntensity = 3 * k; tail.emissiveIntensity = 2 * k; };
  g.userData.paint = body;
  return g;
}

// ---------------------------------------------------------------- left-behind things
export function makeClothes(seed = 1, colors = ['#2a3a5a', '#c8c0b0', '#7a2a2a']) {
  const g = new THREE.Group(); const r = mulberry(seed);
  for (let i = 0; i < 3; i++) {
    const geo = new THREE.SphereGeometry(0.25, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k); p.setY(k, p.getY(k) * (0.18 + 0.12 * Math.sin(x * 17 + z * 9 + i))); p.setX(k, x * (1.3 + 0.2 * Math.sin(z * 8))); }
    geo.computeVertexNormals();
    const m = mesh(g, geo, new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.95 }), [(r() - 0.5) * 0.3, 0.0, (r() - 0.5) * 0.3]);
    m.rotation.y = r() * 6; m.scale.setScalar(0.7 + r() * 0.5);
  }
  // shoes
  for (const s of [-1, 1]) { const sh = mesh(g, new THREE.SphereGeometry(1, 16, 10).scale(0.05, 0.045, 0.13), std('#1e1a18', { roughness: 0.6 }), [s * 0.12 + 0.2, 0.045, 0.25]); sh.rotation.y = s * 0.3; }
  return g;
}
export function makeCup() {
  const g = new THREE.Group();
  mesh(g, new THREE.CylinderGeometry(0.045, 0.035, 0.12, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#f2eee6', roughness: 0.7, side: THREE.DoubleSide }), [0, 0.06, 0]);
  mesh(g, new THREE.CylinderGeometry(0.048, 0.048, 0.012, 24), std('#2a2420'), [0, 0.126, 0]);
  mesh(g, new THREE.CylinderGeometry(0.047, 0.042, 0.04, 24, 1, true), std('#8a5a3a', { roughness: 0.9 }), [0, 0.07, 0]);
  return g;
}
export function makePhoneProp() {
  const g = new THREE.Group();
  mesh(g, new THREE.BoxGeometry(0.075, 0.008, 0.155), std('#151618', { roughness: 0.25, metalness: 0.5 }), [0, 0.004, 0]);
  const scr = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#7ab0ff', emissiveIntensity: 0, roughness: 0.1 });
  mesh(g, new THREE.PlaneGeometry(0.068, 0.145).rotateX(-Math.PI / 2), scr, [0, 0.0085, 0], { cast: false });
  g.userData.screen = scr;
  return g;
}

// ---------------------------------------------------------------- nature taking the city back
// instanced weeds / grass tufts on the road and sidewalks: shown in proportion to age (each instance has a threshold)
export function makeOvergrowth({ n = 14000, half = 60, seed = 3, avoid = [] } = {}) {
  const g = new THREE.Group();
  const r = mulberry(seed);
  const blade = new THREE.PlaneGeometry(0.06, 0.5, 1, 4).translate(0, 0.25, 0);
  { const p = blade.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - y / 0.55)); p.setZ(i, y * y * 0.35); } }
  const tuft = new THREE.BufferGeometry();
  { const parts = []; for (let k = 0; k < 7; k++) { const b = blade.clone(); b.rotateY(k * 0.9); b.rotateX(0.2 * Math.sin(k * 3)); b.translate(Math.sin(k * 2.3) * 0.06, 0, Math.cos(k * 1.7) * 0.06); parts.push(b); } tuft.copy(mergeGeos(parts)); }
  const mat = new THREE.MeshStandardMaterial({ color: '#5f7a32', roughness: 0.9, side: THREE.DoubleSide });
  const IM = new THREE.InstancedMesh(tuft, mat, n);
  const TH = new Float32Array(n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = v3(), P = v3();
  const col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    // cluster along cracks: road centre lines, kerbs and random crack lines
    let x = (r() - 0.5) * 2 * half, z = (r() - 0.5) * 2 * half;
    const kind = r();
    if (kind < 0.35) { if (r() < 0.5) z = (r() < 0.5 ? -1 : 1) * (7 + (r() - 0.5) * 0.4); else x = (r() < 0.5 ? -1 : 1) * (7 + (r() - 0.5) * 0.4); }
    else if (kind < 0.55) { const cx = Math.round(x / 9) * 9; x = cx + (fbm(z / 4, cx, 2, seed) - 0.5) * 2; }
    if (avoid.some(([ax, az, ar]) => (x - ax) ** 2 + (z - az) ** 2 < ar * ar)) { TH[i] = 9; continue; }
    TH[i] = kind < 0.55 ? r() * 0.35 : 0.2 + r() * 0.8;   // cracks green first
    P.set(x, 0.15 * (Math.abs(x) > 7.2 && Math.abs(z) > 7.2 ? 1 : 0), z); Q.setFromAxisAngle(v3(0, 1, 0), r() * 6.28); S.setScalar(0.6 + r() * 0.9);
    M.compose(P, Q, S); IM.setMatrixAt(i, M);
    col.setHSL(0.2 + r() * 0.08, 0.35 + r() * 0.2, 0.22 + r() * 0.12); IM.setColorAt(i, col);
  }
  IM.userData.base = Array.from({ length: n }, (_, i) => { const m = new THREE.Matrix4(); IM.getMatrixAt(i, m); return m; });
  IM.userData.th = TH;
  IM.castShadow = false; IM.receiveShadow = true;
  g.add(IM);
  // trees: grow from cracks, scale with age
  const trees = [];
  const bark = barkMat(), leafM = new THREE.MeshStandardMaterial({ color: '#4a6a2a', roughness: 0.85 });
  for (let i = 0; i < 46; i++) {
    let x = (r() - 0.5) * 2 * half * 0.9, z = (r() - 0.5) * 2 * half * 0.9;
    if (r() < 0.5) z = (r() < 0.5 ? -1 : 1) * (2 + r() * 8); else x = (r() < 0.5 ? -1 : 1) * (2 + r() * 8);
    if (avoid.some(([ax, az, ar]) => (x - ax) ** 2 + (z - az) ** 2 < (ar + 1.5) ** 2)) continue;
    const t = new THREE.Group(); t.position.set(x, 0, z);
    if (r() < 0.65) {
      const tr = new THREE.Mesh(bareTreeGeometry(100 + i, 6 + r() * 4), bark); tr.castShadow = true; t.add(tr);
      const cr = new THREE.Group(); t.add(cr);
      for (let k = 0; k < 9; k++) { const bl = mesh(cr, new THREE.IcosahedronGeometry(1.4 + r() * 1.2, 1), leafM, [(r() - 0.5) * 3.2, 4.6 + r() * 3.5, (r() - 0.5) * 3.2]); bl.scale.y = 0.75; }
    } else { const pn = new THREE.Mesh(pineGeometry(200 + i, 7 + r() * 4), needleMat()); pn.castShadow = true; t.add(pn); }
    t.userData.th = 0.12 + r() * 0.5; t.userData.rot = r() * 6;
    t.rotation.y = t.userData.rot; g.add(t); trees.push(t);
  }
  g.userData.trees = trees;
  g.userData.update = (age) => {
    for (let i = 0; i < n; i++) {
      const k = clamp((age - TH[i]) / 0.15, 0, 1);
      M.copy(IM.userData.base[i]);
      if (k <= 0) M.scale(v3(0, 0, 0)); else M.scale(v3(k * 0.55, k * 0.45 * (1 + age * 0.9), k * 0.55));
      IM.setMatrixAt(i, M);
    }
    IM.instanceMatrix.needsUpdate = true;
    for (const t of trees) { const k = clamp((age - t.userData.th) / 0.45, 0, 1); t.visible = k > 0.01 && !t.userData.hide; t.scale.setScalar(0.08 + 0.92 * smooth(k)); }
  };
  return g;
}

function mergeGeos(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); const idx = [];
  let o = 0;
  for (const g of list) {
    const gi = g.index ? g.index.array : [...Array(g.attributes.position.count).keys()];
    pos.set(g.attributes.position.array, o * 3); g.computeVertexNormals(); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    for (const i of gi) idx.push(i + o); o += g.attributes.position.count;
  }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); m.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); m.setIndex(idx);
  return m;
}
export { mergeGeos };
