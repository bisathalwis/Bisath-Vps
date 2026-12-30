// Wet beach sand at low tide: real ripples with water lying in the troughs, a mirror where it is wet, and one soft spot that
// wobbles like jelly and closes round whatever stands in it. The surface is one opaque sheet and the body passes through it, so
// there can never be a gap: the sheet dips at the skin and rises in a soft rim round it.
import * as THREE from 'three';
import { clamp, smooth, lerp } from '../core.js';
import { WATER } from '../water.js';
import { BM } from './assets.js';
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function vn(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); }
export const fbm = (x, y) => vn(x, y) * 0.55 + vn(x * 2.03 + 7.1, y * 2.03) * 0.28 + vn(x * 4.1 + 3.7, y * 4.1) * 0.17;
// ---- the big shape: flat round the soft spot, falling very gently to the sea (behind, -z), a little higher toward the dunes
export function macro(x, z) { const r = Math.hypot(x, z), far = smooth((r - 2.2) / 5); let y = 0; if (z < -3) y -= 0.0125 * (-z - 3); if (z > 3) y += 0.010 * (z - 3); return y + far * 0.05 * (fbm(x * 0.16 + 3, z * 0.22) - 0.5); }
const FOOT = [];   // footprints that lead to the spot: [x, z, dir, side]
for (let i = 0; i < 9; i++) { const u = i * 0.56; FOOT.push([0.62 + u * 0.80, 0.42 + u * 0.55 + 0.05 * Math.sin(i * 2.1), Math.atan2(-0.80, -0.55), i % 2 ? 1 : -1]); }
function prints(x, z) { let h = 0; for (const [fx, fz, a, s] of FOOT) { const dx = x - fx - s * 0.075 * Math.cos(a), dz = z - fz + s * 0.075 * Math.sin(a); if (dx * dx + dz * dz > 0.09) continue; const v = dx * Math.sin(a) + dz * Math.cos(a), u = dx * Math.cos(a) - dz * Math.sin(a), w = 0.047 + 0.010 * Math.sin(v * 16), q = Math.hypot(u / w, v / 0.145); h -= 0.016 * (1 - smooth((q - 0.72) / 0.36)) * (0.8 + 0.4 * smooth(Math.abs(v) / 0.12)); h += 0.0055 * Math.exp(-(((q - 1.22) / 0.20) ** 2)); } return h; }
// tidal ripples: crests across the beach, wavy, forked, steeper on the shore side
function ripple(x, z) { const wx = 0.16 * (fbm(x * 1.1 + 5, z * 0.7) - 0.5) + 0.05 * (vn(x * 5.3, z * 3.1) - 0.5), p = (z + wx + 0.035 * Math.sin(x * 2.3)) / 0.118, f = p - Math.floor(p), s = f < 0.62 ? smooth(f / 0.62) : 1 - smooth((f - 0.62) / 0.38), a = 0.55 + 0.9 * vn(x * 1.7 + 31, z * 1.3); return (s - 0.5) * 0.0135 * a; }
export const SOFT_R = 0.62;
export function makeSand(N = 440) {
  const n1 = N + 1, ax = new Float32Array(n1), map = (s) => { const a = Math.abs(s), t = Math.max(0, (a - 0.64) / 0.36); return Math.sign(s) * (3.0 * a + 2.2 * t * t + 520 * Math.pow(t, 6)); }; for (let i = 0; i < n1; i++) ax[i] = map(i / N * 2 - 1);
  const P = new Float32Array(n1 * n1 * 3), Nn = new Float32Array(n1 * n1 * 3), F = new Float32Array(n1 * n1), Y0 = new Float32Array(n1 * n1), LV = new Float32Array(n1 * n1), I = new Uint32Array(N * N * 6); let q = 0;
  for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) {
    const k = j * n1 + i, x = ax[i], z = ax[j], r = Math.hypot(x, z), m = macro(x, z), det = 1 - smooth((Math.max(Math.abs(x), Math.abs(z)) - 2.2) / 2.2), sf = smooth((r - 0.30) / 0.55);
    const y = m + det * (ripple(x, z) * sf + prints(x, z)) + (1 - det) * 0.002, lv = m - 0.0032 + 0.0075 * (fbm(x * 0.55 + 11, z * 0.75 + 4) - 0.5) * 2 - 0.004 * (1 - smooth((r - 0.4) / 0.6));   // the water table: puddles where the sand lies lower
    P[k * 3] = x; P[k * 3 + 2] = z; Y0[k] = y; LV[k] = lv; P[k * 3 + 1] = Math.max(y, lv); F[k] = det > 0 ? y - lv : lerp(0.004, y - lv, det);
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * n1 + i, b = a + 1, c = a + n1, d = c + 1; if ((i + j) & 1) { I[q++] = a; I[q++] = c; I[q++] = b; I[q++] = b; I[q++] = c; I[q++] = d; } else { I[q++] = a; I[q++] = c; I[q++] = d; I[q++] = a; I[q++] = d; I[q++] = b; } }
  const nrm = (i0, i1, j0, j1) => { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * n1 + i, il = Math.max(0, i - 1), ir = Math.min(N, i + 1), jl = Math.max(0, j - 1), jr = Math.min(N, j + 1), dx = (P[(j * n1 + ir) * 3 + 1] - P[(j * n1 + il) * 3 + 1]) / (ax[ir] - ax[il]), dz = (P[(jr * n1 + i) * 3 + 1] - P[(jl * n1 + i) * 3 + 1]) / (ax[jr] - ax[jl]), l = 1 / Math.sqrt(1 + dx * dx + dz * dz); Nn[k * 3] = -dx * l; Nn[k * 3 + 1] = l; Nn[k * 3 + 2] = -dz * l; } };
  nrm(0, N, 0, N); const g = new THREE.BufferGeometry(), pa = new THREE.BufferAttribute(P, 3), na = new THREE.BufferAttribute(Nn, 3), fa = new THREE.BufferAttribute(F, 1); g.setAttribute('position', pa); g.setAttribute('normal', na); g.setAttribute('aFilm', fa); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n1 * n1 * 2), 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2000); g.boundingBox = new THREE.Box3(new THREE.Vector3(-2000, -10, -2000), new THREE.Vector3(2000, 5, 2000));
  let lo = 0, hi = N; while (ax[lo] < -1.75) lo++; while (ax[hi] > 1.75) hi--;                 // only this square moves
  const mat = sandMat(), mesh = new THREE.Mesh(g, mat); mesh.name = 'sand'; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.userData.ground = true;
  // the moving part. st: { wob (m), bodies: [{x, z, a, b, yaw, dent, rim}], pocks: [[x, z, r, depth]] }
  const dyn = (x, z, st, t) => {
    const r = Math.hypot(x, z); let h = 0, near = 9;
    if (st.wob > 1e-5) { const th = Math.atan2(z, x), e = Math.exp(-r / 0.55) * (1 - smooth((r - 1.0) / 0.7)); h += st.wob * e * (Math.sin(r * 13.5 - t * 15.5) * 0.75 + 0.55 * Math.sin(r * 7.5 - t * 11.3 + 2 * th) + 0.35 * Math.sin(3 * th + t * 9.1) * smooth(r / 0.3)); }
    for (const b of st.bodies) { const c = Math.cos(b.yaw || 0), s = Math.sin(b.yaw || 0), dx = x - b.x, dz = z - b.z, u = (dx * c - dz * s) / b.a, v = (dx * s + dz * c) / b.b, q2 = Math.hypot(u, v), d = (q2 - 1) * (b.a + b.b) * 0.5; if (d > 0.7) continue; near = Math.min(near, d); h += -b.dent * (d < 0 ? 1 : Math.exp(-((d / 0.055) ** 1.25))) + b.rim * Math.exp(-(((d - 0.115) / 0.062) ** 2)) * (0.75 + 0.5 * vn(x * 9 + 3, z * 9)); }
    for (const p of st.pocks || []) { const d = Math.hypot(x - p[0], z - p[1]) / p[2]; if (d < 2.4) h += p[3] * (-(1 - smooth(d)) + 0.35 * Math.exp(-(((d - 1.25) / 0.32) ** 2))); }
    return [h * (1 - smooth((r - 1.35) / 0.35)), near];
  };
  mesh.userData.set = (st, t) => {
    const U = mat.userData.u; U.uSoft.value.set(0, 0, SOFT_R, st.liq);
    for (let j = lo; j <= hi; j++) for (let i = lo; i <= hi; i++) { const k = j * n1 + i, x = ax[i], z = ax[j]; if (x * x + z * z > 3.0) continue; const [h, near] = dyn(x, z, st, t), y = Y0[k] + h, lv = LV[k] + 0.3 * h; P[k * 3 + 1] = Math.max(y, lv); F[k] = Math.min(y - lv, near < 0.10 ? lerp(-0.001, 0.004, clamp(near / 0.10, 0, 1)) : 9) ; }
    nrm(lo, hi, lo, hi); pa.needsUpdate = na.needsUpdate = fa.needsUpdate = true;
  };
  mesh.userData.heightAt = (x, z, st, t) => { const f = (A, v) => { let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (A[m] <= v) a = m; else b = m; } return a; }; const i = f(ax, x), j = f(ax, z), u = (x - ax[i]) / (ax[i + 1] - ax[i]), v = (z - ax[j]) / (ax[j + 1] - ax[j]), at = (a, b) => P[(b * n1 + a) * 3 + 1]; return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v); };
  return mesh;
}
export const HAZE = { col: { value: new THREE.Color(0.74, 0.78, 0.82) }, k: { value: 0.0046 } };
export const SANDTONE = { value: new THREE.Color(2.22, 1.66, 1.12) };
export function sandGLSL() { return `
  uniform sampler2D sC, sN, sR, bC, bN, tMirror; uniform float uMirrorPass, uPassSeed, uMir; uniform vec4 uSoft; uniform vec3 uTone, uHaze, uSun; uniform float uHazeK; uniform vec2 uRes; varying vec3 vW; varying float vFilm;
  float sh21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float svn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sh21(i), sh21(i + vec2(1, 0)), f.x), mix(sh21(i + vec2(0, 1)), sh21(i + vec2(1, 1)), f.x), f.y); }`; }
function sandMat() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.82, specularIntensity: 0.65 }), T = BM.tex, u = { sC: { value: T.damp_beach_sand_02_col }, sN: { value: T.damp_beach_sand_02_nrm }, sR: { value: T.damp_beach_sand_02_rough }, bC: { value: T.aerial_beach_01_col }, bN: { value: T.aerial_beach_01_nrm }, tMirror: WATER.tMirror, uMirrorPass: WATER.uMirrorPass, uPassSeed: WATER.uPassSeed, uRes: WATER.uRes, uSun: WATER.uSun, uSoft: { value: new THREE.Vector4(0, 0, SOFT_R, 0) }, uTone: SANDTONE, uHaze: HAZE.col, uHazeK: HAZE.k, uMir: { value: 1 } };
  m.userData.u = u; m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aFilm; varying vec3 vW; varying float vFilm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xyz; vFilm = aFilm;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${sandGLSL()}\nfloat gFilm, gLiq, gDist, gGr, gDamp;`)
      .replace('#include <map_fragment>', `
        gDist = distance(cameraPosition, vW); float rS = distance(vW.xz, uSoft.xy); gLiq = uSoft.w * (1.0 - smoothstep(uSoft.z * 0.42, uSoft.z * 1.18, rS + 0.11 * (svn(vW.xz * 7.0) - 0.5)));
        float edge = 0.0014 * (svn(vW.xz * 38.0) + svn(vW.xz * 90.0) - 1.0); gFilm = 1.0 - smoothstep(-0.0008, 0.0010, vFilm + edge);
        float farPud = smoothstep(0.50, 0.62, svn(vW.xz * vec2(0.22, 0.75)) * 0.62 + svn(vW.xz * vec2(0.9, 3.1) + 5.0) * 0.38); gFilm = mix(farPud, gFilm, smoothstep(3.6, 2.0, max(abs(vW.x), abs(vW.z))));
        vec3 c1 = texture2D(sC, vW.xz * 0.55).rgb, c2 = texture2D(sC, vW.zx * 1.37 + 0.31).rgb, cb = texture2D(bC, vW.xz * 0.125).rgb; gGr = svn(vW.xz * 680.0) * 0.55 + svn(vW.xz * 1650.0) * 0.45;
        vec3 sc = mix(c1, c2, 0.44); sc = mix(vec3(dot(sc, vec3(0.333))) * vec3(1.08, 1.0, 0.85), sc, 0.78); sc *= uTone * (0.64 + 0.58 * cb.r / 0.34);
        // Mineral grain variety + shell flecks
        float nearGr = smoothstep(3.0, 0.45, gDist);
        sc *= mix(1.0, 0.68 + 0.64 * gGr, nearGr);
        float shellFleck = smoothstep(0.87, 0.985, svn(vW.xz * 880.0 + 9.0));
        sc = mix(sc, vec3(0.96, 0.89, 0.76), 0.28 * shellFleck * nearGr);
        sc = mix(sc, vec3(0.08, 0.06, 0.045), 0.36 * smoothstep(0.88, 0.99, svn(vW.xz * 540.0 + 77.0)) * nearGr);
        // Deeper capillary-fringe wetness darkening (internal light trapping in water-filled pores)
        float damp = max(max(gFilm, gLiq), 1.0 - smoothstep(0.0, 0.0085, vFilm));
        gDamp = damp;
        sc *= mix(1.0, 0.54, damp);
        // Slight cool-olive tint inside liquefied quicksand spot for visual readability
        sc = mix(sc, sc * vec3(0.92, 0.90, 0.86), gLiq * 0.35);
        diffuseColor.rgb = sc;`)
      .replace('#include <roughnessmap_fragment>', 'float srMap = texture2D(sR, vW.xz * 0.55).g; float roughnessFactor = mix(mix(0.68 + 0.22 * srMap, 0.34 + 0.12 * srMap, damp), 0.11, max(gFilm, 0.88 * gLiq));')
      .replace('#include <normal_fragment_maps>', `
        { vec3 a = texture2D(sN, vW.xz * 0.55).xyz * 2.0 - 1.0, b = texture2D(sN, vW.zx * 1.37 + 0.31).xyz * 2.0 - 1.0, f = texture2D(bN, vW.xz * 0.125).xyz * 2.0 - 1.0; float dK = (1.0 - gFilm) * (1.0 - 0.72 * gLiq);
          vec2 e = vec2(0.0010, 0.0); float g0 = svn(vW.xz * 680.0); vec2 gr = vec2(svn((vW.xz + e.xy) * 680.0) - g0, svn((vW.xz + e.yx) * 680.0) - g0) * 0.75 * smoothstep(2.8, 0.45, gDist);
          vec2 s = (a.xy * vec2(1.0, -1.0) * 0.65 + vec2(-b.y, b.x) * 0.42) * dK + f.xy * vec2(1.0, -1.0) * smoothstep(2.4, 4.8, gDist) * 1.2 * (1.0 - gFilm) - gr * dK;
          normal = normalize(normal + (viewMatrix * vec4(s.x, 0.0, s.y, 0.0)).xyz); }`)
      .replace('#include <opaque_fragment>', `
        // Quartz/mica microfacet glitter on dry & damp ripple crests (time-stable, zero flicker!)
        { vec3 Vw = normalize(cameraPosition - vW);
          vec2 flkUV = floor(vW.xz * 340.0);
          float fid = sh21(flkUV), fid2 = sh21(flkUV + 31.7);
          vec3 fn = normalize(vec3((fid - 0.5) * 0.55, 1.0, (fid2 - 0.5) * 0.55));
          vec3 Hq = normalize(Vw + normalize(uSun));
          float spkMask = smoothstep(0.945, 0.995, fid) * (1.0 - gFilm * 0.85) * smoothstep(6.0, 0.6, gDist);
          float glint = pow(max(dot(fn, Hq), 0.0), 140.0) * spkMask * 3.8;
          outgoingLight += vec3(1.0, 0.88, 0.68) * glint;
        }
        if (uMirrorPass < 0.5) { vec2 uv = gl_FragCoord.xy / uRes; vec3 Vv = normalize(vViewPosition), up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); vec3 nn = normalize(mix(normal, up, 0.42 * gFilm)); float c = clamp(dot(nn, Vv), 0.02, 1.0), Fr = 0.025 + 0.975 * pow(1.0 - c, 4.6); float wetR = max(gFilm, 0.82 * gLiq), sheen = mix(0.28, 1.0, wetR) * mix(0.55, 1.0, gDamp);
          float a1 = sh21(gl_FragCoord.xy * 0.731 + uPassSeed * 3.17), a2 = sh21(gl_FragCoord.yx * 0.917 + uPassSeed * 5.71); float ro = mix(0.14, 0.009, wetR); vec2 off = (nn - up).xy * vec2(0.42, 0.42) / max(1.0, gDist * 0.35) + (vec2(a1, a2) - 0.5) * ro * vec2(0.5, 1.0);
          vec3 rf = min(texture2D(tMirror, clamp(vec2(uv.x, 1.0 - uv.y) + vec2(off.x, -off.y), 0.002, 0.998)).rgb, vec3(6.5)); outgoingLight = mix(outgoingLight, rf, clamp(Fr * sheen * uMir * 1.28, 0.0, 0.94)); }
        outgoingLight = mix(outgoingLight, uHaze, 1.0 - exp(-max(gDist - 12.0, 0.0) * uHazeK));
        #include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'beachsand2'; return m;
}
