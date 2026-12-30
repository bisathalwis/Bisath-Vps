// Under the sand: every grain is a boulder. Quartz, honey, rose and dark mineral, packed round the buried shoe (grains.json).
// k = 1: locked tight as packed; k = 0: floating apart in water ("soup"). Grains can never enter the shoe or the leg.
import * as THREE from 'three';
import { v3, mulberry, clamp, smooth, lerp } from '../core.js';
const CAPS = [[[0, 0.036, -0.045], [0, 0.034, 0.155], 0.049], [[0, 0.075, -0.030], [0, 0.066, 0.06], 0.046], [[0, 0.10, -0.012], [0, 0.62, -0.012], 0.066]];
function shape(seed, det) {   // a worn grain: a ball, flattened by a few planes, softly pitted
  const g = new THREE.IcosahedronGeometry(1, det), P = g.attributes.position, R = mulberry(seed), pl = Array.from({ length: 9 }, () => { const n = v3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(); return [n, 0.70 + 0.26 * R()]; }), sc = [0.90 + 0.22 * R(), 0.86 + 0.18 * R(), 0.90 + 0.22 * R()], v = v3(), f = Array.from({ length: 5 }, () => [v3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(7), R() * 6]);
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); let r = 1; for (const [n, d] of pl) { const c = v.dot(n); if (c > 0.02) { const q = d / c; r = q < r + 0.10 ? Math.min(r, q) * 0.8 + 0.2 * (-Math.log(Math.exp(-14 * r) + Math.exp(-14 * q)) / 14) : r; } } for (const [w, p] of f) r += 0.010 * Math.sin(v.dot(w) + p); P.setXYZ(i, v.x * r * sc[0], v.y * r * sc[1], v.z * r * sc[2]); }
  const m = new Map(), key = (i) => `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`; g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < P.count; i++) { const k = key(i), q = m.get(k) || m.set(k, v3()).get(k); q.x += N.getX(i); q.y += N.getY(i); q.z += N.getZ(i); } for (let i = 0; i < P.count; i++) { const q = m.get(key(i)).clone().normalize(); N.setXYZ(i, q.x, q.y, q.z); } return g;
}
function grainMat() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.46, clearcoat: 0.28, clearcoatRoughness: 0.28, envMapIntensity: 1.05 });
  m.onBeforeCompile = (sh) => {   // light goes into the grain and comes out the far side, warmer; crystalline micro-pits; milky quartz veins; crevice AO
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG, vGN; varying float vId;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = position; vGN = normalize(normal); vId = float(gl_InstanceID);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vG, vGN; varying float vId; float g3(vec3 p){ p = fract(p * vec3(0.1031, 0.1130, 0.1377)); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); } float gn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(g3(i), g3(i + vec3(1,0,0)), f.x), mix(g3(i + vec3(0,1,0)), g3(i + vec3(1,1,0)), f.x), f.y), mix(mix(g3(i + vec3(0,0,1)), g3(i + vec3(1,0,1)), f.x), mix(g3(i + vec3(0,1,1)), g3(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 gp = vG * 2.4 + vId * 1.73; float vein = gn(gp) * 0.55 + gn(gp * 3.3) * 0.30 + gn(gp * 7.1) * 0.15; float strata = gn(vG * vec3(1.8, 9.0, 1.8) + vId * 0.9); diffuseColor.rgb *= mix(0.54, 1.18, vein) * mix(0.82, 1.10, strata); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.94, 0.90, 0.80), 0.32 * smoothstep(0.60, 0.80, vein)); float speck = smoothstep(0.86, 0.96, gn(vG * 34.0 + vId * 2.1)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.12, 0.09, 0.07), speck * 0.42); float pit = gn(vG * 28.0 + vId);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness * mix(0.68, 1.65, pit), 0.24, 0.92);')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + 0.22 * (vec3(gn(vG * 26.0 + vId), gn(vG * 26.0 + 9.0 + vId), gn(vG * 26.0 + 21.0 + vId)) - 0.5) + 0.14 * (vec3(gn(vG * 7.5 + vId), gn(vG * 7.5 + 3.0 + vId), gn(vG * 7.5 + 11.0 + vId)) - 0.5));')
      .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', 'float bk = clamp( ( -dot( geometryNormal, directLight.direction ) + 0.40 ) / 1.40, 0.0, 1.0 ); float wrap = clamp( ( dot( geometryNormal, directLight.direction ) + 0.28 ) / 1.28, 0.0, 1.0 ); vec3 warm = material.diffuseColor * vec3( 1.32, 0.94, 0.56 ); reflectedLight.directDiffuse += directLight.color * ( mix( dotNL, wrap, 0.28 ) * BRDF_Lambert( material.diffuseColor ) + bk * bk * warm * 0.28 );'));
  }; m.customProgramCacheKey = () => 'grain2'; return m;
}
function underwaterDome() {
  const uT = { value: 0 };
  const m = new THREE.ShaderMaterial({
    uniforms: { uT },
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vD; uniform float uT;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        float up = clamp(vD.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 deep = vec3(0.012, 0.032, 0.036), mid = vec3(0.032, 0.088, 0.098), top = vec3(0.14, 0.28, 0.26);
        vec3 c = mix(deep, mid, smoothstep(0.05, 0.55, up));
        c = mix(c, top, smoothstep(0.48, 0.96, up));
        // Dramatic sunlit golden-aqua caustic light shafts drifting through the turbid water
        float shaft = n(vec2(vD.x * 5.2 + vD.z * 3.1, uT * 0.08)) * 0.6 + n(vec2(vD.x * 11.0 - vD.z * 6.5, -uT * 0.11 + 2.0)) * 0.4;
        float ray = pow(smoothstep(0.32, 0.86, shaft), 2.2) * smoothstep(0.22, 0.82, up);
        c += vec3(0.26, 0.34, 0.24) * ray * 0.85;
        gl_FragColor = vec4(c, 1.0);
      }`
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(14, 32, 20), m);
  s.name = 'underwater_dome'; s.renderOrder = -10; s.userData.noOcclude = s.userData.noDepth = true; s.userData.uT = uT;
  return s;
}
export async function loadGrains() { return (await fetch('./lib/bm/grains.json')).json(); }
export function makeGrains(data) {
  const G = new THREE.Group(), dome = underwaterDome(); G.add(dome);
  const K = 4, mat = grainMat(), R = mulberry(77), hues = [['#ecd6ab', 30], ['#dcb277', 26], ['#f4ead4', 14], ['#c98a55', 10], ['#c79a80', 7], ['#8f6b49', 6], ['#3b322c', 4], ['#a9b08e', 3]], tot = hues.reduce((s, h) => s + h[1], 0), cN = [];
  const list = data.filter((g) => g[2] < 0.135 + 0.05 * Math.sin(g[0] * 14 + 1) + 0.05 * Math.sin(g[1] * 17) && !(g[2] > 0.02 && Math.abs(g[0]) < 0.075 && g[1] > 0.062 && g[1] < 0.20)).map((g) => ({ p: v3(g[0], g[1], g[2]), r: g[3], a: R(), b: R(), c: R(), d: R(), h: R() }));
  const near = (g) => g.p.z > -0.12; const sets = []; for (let k = 0; k < K; k++) for (const hi of [1, 0]) sets.push({ k, hi, L: [] }); list.forEach((g, i) => sets[(i % K) * 2 + (near(g) ? 0 : 1)].L.push(g));
  for (const s of sets) { const m = new THREE.InstancedMesh(shape(11 + s.k * 7, s.hi ? 6 : 3), mat, Math.max(1, s.L.length)); m.count = s.L.length; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.noOcclude = true; m.name = 'grains'; const c = new THREE.Color(); s.L.forEach((g, i) => { let q = g.h * tot, j = 0; while (q > hues[j][1]) q -= hues[j++][1]; c.set(hues[j][0]).multiplyScalar(0.80 + 0.35 * g.a); m.setColorAt(i, c); }); s.m = m; G.add(m); } void cN;
  // silt and bubbles hanging in the water
  const silt = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: '#d8c49a', roughness: 0.8 }), 900), bub = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshPhysicalMaterial({ color: '#dff4ff', roughness: 0.04, transparent: true, opacity: 0.30, envMapIntensity: 3, depthWrite: false }), 160); for (const m of [silt, bub]) { m.frustumCulled = false; m.userData.noOcclude = m.userData.noDepth = true; G.add(m); }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), S = v3(), P = v3(), n = v3(), a = v3(), d = v3(), S0 = Array.from({ length: 900 }, () => [R(), R(), R(), R()]);
  const out = (p, r, foot, inv) => { P.copy(p).applyMatrix4(inv); for (const [u, w, rad] of CAPS) { a.fromArray(u); d.fromArray(w).sub(a); const f = clamp(n.copy(P).sub(a).dot(d) / d.lengthSq(), 0, 1); n.copy(P).sub(a).addScaledVector(d, -f); const l = n.length() || 1e-6, m = rad + r * 0.98 - l; if (m > 0) P.addScaledVector(n, m / l); } return p.copy(P).applyMatrix4(foot); };
  const p = v3(), inv = new THREE.Matrix4();
  // st: { base: matrix the pack was made round (rest foot), foot: matrix of the foot now, loose(g, t) 0..1, t, flow }
  G.userData.set = (st) => {
    const { t, base, foot } = st; inv.copy(foot).invert(); dome.userData.uT.value = t;
    for (const s of sets) { s.L.forEach((g, i) => { const k = st.loose(g), sw = 0.5 + 0.5 * g.b; p.copy(g.p); if (k > 0.0005) { const ex = 0.34 * k; p.x += (g.p.x) * ex + 0.030 * k * Math.sin(t * (0.9 + g.a) + g.b * 6.28) * sw; p.y += (g.p.y + 0.10) * ex * 0.75 + k * 0.05 * g.c + 0.026 * k * Math.sin(t * (0.8 + g.c) + g.a * 6.28); p.z += (g.p.z - 0.04) * ex * 0.6 + 0.022 * k * Math.cos(t * (0.7 + g.b) + g.c * 6.28); }
      p.applyMatrix4(base); if (p.distanceToSquared(st.fp) < 0.55) out(p, g.r, foot, inv); e.set(g.a * 6.28 + k * t * (g.b - 0.5) * 2.2, g.b * 6.28 + k * t * (g.c - 0.5) * 2.2, g.c * 6.28); q.setFromEuler(e); S.setScalar(g.r * 1.035); M.compose(p, q, S); s.m.setMatrixAt(i, M); }); s.m.instanceMatrix.needsUpdate = true; }
    S0.forEach(([x, y, z, w], i) => { const vy = st.rain ? -0.10 : 0.008; p.set(-0.42 + 0.84 * x, ((y * 0.75 + t * vy * (0.5 + w)) % 0.75 + 0.75) % 0.75 - 0.18, -0.10 + 0.42 * z).add(v3(0.012 * Math.sin(t * 1.3 + w * 9), 0, 0.012 * Math.cos(t * 1.1 + w * 7))); p.applyMatrix4(base); S.setScalar(0.0007 + 0.0016 * w * w); M.compose(p, q, S); silt.setMatrixAt(i, M); }); silt.instanceMatrix.needsUpdate = true;
    let c = 0; for (let i = 0; i < 160; i++) { const [x, y, z, w] = S0[i], f = st.bub || 0; if (w > f) continue; const u = ((t * (0.16 + 0.22 * w) + y) % 1 + 1) % 1; p.set((x - 0.5) * 0.30 + 0.012 * Math.sin(t * 7 + w * 20), lerp(0.02, 0.55, u), 0.07 + 0.08 * z).applyMatrix4(base); S.setScalar((0.0022 + 0.0065 * z * z) * smooth(u * 8)); M.compose(p, q, S); bub.setMatrixAt(c++, M); } bub.count = c; bub.visible = c > 0; bub.instanceMatrix.needsUpdate = true;
  }; return G;
}
