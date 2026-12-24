// Water (from episode 26): one surface shader for the pool (planar mirror) and the open sea (sky mirror), plus the light water
// lays on everything below it: moving caustics, and red light dying first with depth. The film renderer (film.js) feeds it the
// picture behind the surface and the mirrored picture above it.
import * as THREE from 'three';
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const U = (value) => ({ value });
const NRIP = 10, NSEA = 26;
export const WATER = {
  uLevel: U(-1000), uT: U(0), uSun: U(v3(0.3, 0.9, 0.2)), uSunC: U(v3(1, 1, 1)), uAbs: U(v3(0.42, 0.085, 0.055)), uScat: U(v3(0.02, 0.16, 0.18)), uShaft: U(v3(0.02, 0.05, 0.055)), uClear: U(1), uUnder: U(0), uCaus: U(1),
  uMirrorPass: U(0), uPassSeed: U(0), tMirror: U(null), tBack: U(null), tDepth: U(null), uPI: U(new THREE.Matrix4()), uCW: U(new THREE.Matrix4()), uRes: U(new THREE.Vector2(1080, 1920)),
  tEnv: U(null), uEnvK: U(1), uEnvRot: U(0), uChop: U(1), uRip: U(Array.from({ length: NRIP }, () => new THREE.Vector4(0, 0, -99, 0))), uFoam: U(0), uSwell: U(0), uEdge: U(1), uRain: U(0),
  uW: U(Array.from({ length: NSEA }, () => new THREE.Vector4())), uWp: U(Array.from({ length: NSEA }, () => new THREE.Vector2())), uSeaA: U(1), uBoat: U(new THREE.Matrix4().makeTranslation(0, -999, 0)),
};
// shared by every shader that needs to know about the water
export const WATER_GLSL = `
uniform float uLevel, uT, uClear, uUnder, uCaus; uniform vec3 uSun, uSunC, uAbs, uScat, uShaft;
float caustic(vec2 p, float t){ vec2 q = mod(p * 6.2831853, 6.2831853) - 250.0, i = q; float c = 1.0; for (int n = 0; n < 4; n++) { float s = t * (1.0 - 3.5 / float(n + 1)); i = q + vec2(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x)); c += 1.0 / length(vec2(q.x / (sin(i.x + s) / 0.005), q.y / (cos(i.y + s) / 0.005))); } c = 1.17 - pow(c / 4.0, 1.4); return pow(abs(c), 8.0) * 2.6; }
`;
// every solid material: sunlight through the surface (caustics, colour lost with depth) and a dark wet line at the edge
export function wet(m) {
  if (!(m.isMeshStandardMaterial) || m.userData.wet) return; m.userData.wet = true;
  const old = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m), k0 = key();
  m.onBeforeCompile = (sh, r) => {
    if (old) old.call(m, sh, r);
    for (const k of ['uLevel', 'uT', 'uClear', 'uUnder', 'uCaus', 'uSun', 'uSunC', 'uAbs', 'uScat', 'uShaft', 'uEdge', 'uRain']) sh.uniforms[k] = WATER[k];
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWet;').replace('#include <project_vertex>', '#include <project_vertex>\nvWet = (inverse(viewMatrix) * vec4(mvPosition.xyz, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWet; uniform float uEdge, uRain; ${WATER_GLSL}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat wetK = (1.0 - smoothstep(0.0, 0.10, vWet.y - uLevel + 0.03 * sin(vWet.x * 7.0 + vWet.z * 9.0))) * step(uLevel, vWet.y) * uEdge; wetK = max(wetK, uRain * step(uLevel, vWet.y)); diffuseColor.rgb *= 1.0 - 0.4 * wetK; roughnessFactor = mix(roughnessFactor, 0.12, wetK * 0.8);')
      .replace('#include <lights_fragment_begin>', 'float wDep = max(uLevel - vWet.y, 0.0); vec3 wetL = vec3(1.0), wetA = vec3(1.0); if (wDep > 0.0) { vec2 wq = vWet.xz + uSun.xz / max(uSun.y, 0.25) * 0.75 * wDep; float ck = mix(caustic(wq * 0.62, uT * 0.8), caustic(wq * 0.41 + 0.37, uT * 0.6), 0.45); wetL = mix(1.0, ck * 1.5 + 0.25, uCaus * smoothstep(0.0, 0.35, wDep)) * exp(-uAbs * wDep * 1.1); wetA = exp(-uAbs * wDep * 0.9); }\n' + THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= wetL;'))
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= wetA; reflectedLight.indirectSpecular *= wetA * (wDep > 0.0 ? 0.35 : 1.0);');
  };
  m.customProgramCacheKey = () => k0 + '|wet'; m.needsUpdate = true;
}
export const wetAll = (root) => root.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(wet); });

const HEIGHT_POOL = `
uniform float uChop, uSwell; uniform vec4 uRip[${NRIP}];
float hgt(vec2 p){ float t = uT, h = 0.0; h += 0.0062 * sin(dot(p, vec2(2.1, 1.3)) + t * 1.9); h += 0.0050 * sin(dot(p, vec2(-1.7, 2.9)) + t * 2.3 + 1.0); h += 0.0034 * sin(dot(p, vec2(4.7, -3.1)) - t * 3.1 + 2.0); h += 0.0022 * sin(dot(p, vec2(-6.3, -5.2)) + t * 3.9); h += 0.0014 * sin(dot(p, vec2(9.1, 7.7)) - t * 4.7 + 0.7); h += 0.0009 * sin(dot(p, vec2(-14.0, 11.0)) + t * 6.1); h += 0.0006 * sin(dot(p, vec2(21.0, 17.0)) - t * 7.3 + 1.9); h *= uChop; h += uSwell * (0.30 * sin(dot(p, vec2(0.15, 0.86)) - t * 2.7) + 0.13 * sin(dot(p, vec2(0.9, 1.1)) - t * 3.4 + 1.3) + 0.07 * sin(dot(p, vec2(-1.7, 1.6)) - t * 4.2));
  for (int i = 0; i < ${NRIP}; i++) { vec4 q = uRip[i]; float a = t - q.z; if (a < 0.0 || a > 6.0 || q.w == 0.0) continue; float r = distance(p, q.xy), f = r - 1.35 * a, w = 0.16 + 0.22 * a; h += q.w * sin(f * 15.0) * exp(-f * f / (w * w)) * exp(-a * 0.95) / (1.0 + 1.2 * r) * smoothstep(0.0, 0.08, a); h += q.w * 0.8 * sin(r * 24.0 - a * 15.0) * exp(-r * 1.5) * exp(-a * 1.3) * smoothstep(0.0, 0.08, a); }
  return h; }
float foamAt(vec2 p){ float f = uSwell * smoothstep(0.10, 0.42, hgt(p)) * 0.8; for (int i = 0; i < ${NRIP}; i++) { vec4 q = uRip[i]; float a = uT - q.z; if (a < 0.0 || a > 5.0 || q.w < 0.02) continue; float r = distance(p, q.xy), R = 0.35 + 0.75 * (1.0 - exp(-a * 1.4)); f = max(f, (1.0 - smoothstep(R * 0.35, R, r)) * exp(-a * 0.75) * min(q.w * 14.0, 1.0)); } return f; }`;
const HEIGHT_SEA = `
uniform vec4 uW[${NSEA}]; uniform vec2 uWp[${NSEA}]; uniform float uSeaA, uChop;
void sea(vec2 p, out vec3 d, out vec3 n, out float J){ d = vec3(0.0); vec3 nx = vec3(0.0); float jx = 0.0; for (int i = 0; i < ${NSEA}; i++) { vec4 w = uW[i]; float th = dot(p, w.xy) * w.z - uWp[i].x * uT + uWp[i].y, s = sin(th), c = cos(th), a = w.w * uSeaA; d.y += a * s; d.xz -= w.xy * a * 0.85 * c; nx.xz += w.xy * w.z * a * c; jx += w.z * a * 0.85 * s; } n = normalize(vec3(-nx.x, 1.0 - jx * 0.5, -nx.z)); J = jx; }`;
const NOISE = `float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); } float fbm(vec2 p){ return vn(p) * 0.5 + vn(p * 2.03 + 7.1) * 0.27 + vn(p * 4.1 + 3.7) * 0.15 + vn(p * 8.3 + 1.3) * 0.08; }`;

export function waterMaterial(sea = false) {
  const m = new THREE.ShaderMaterial({ uniforms: { ...WATER }, side: THREE.DoubleSide, defines: sea ? { SEA: 1 } : {},
    vertexShader: `varying vec3 vP; varying vec2 vQ; varying vec4 vC; varying float vJ; uniform float uT; ${sea ? HEIGHT_SEA : HEIGHT_POOL}
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vQ = w.xz; vJ = 0.0; ${sea ? 'vec3 d, n; float J; sea(w.xz, d, n, J); vJ = J; w.xyz += d;' : 'w.y += hgt(w.xz);'} vP = w.xyz; gl_Position = vC = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vP; varying vec2 vQ; varying vec4 vC; varying float vJ; uniform sampler2D tMirror, tBack, tDepth, tEnv; uniform mat4 uPI, uCW; uniform vec2 uRes; uniform float uEnvK, uEnvRot, uFoam; uniform mat4 uBoat; ${WATER_GLSL} ${sea ? HEIGHT_SEA : HEIGHT_POOL} ${NOISE}
      vec3 worldAt(vec2 uv, float d){ vec4 q = uPI * vec4(vec3(uv, d) * 2.0 - 1.0, 1.0); return (uCW * vec4(q.xyz / q.w, 1.0)).xyz; }
      vec3 env(vec3 d, float lod){ d = normalize(d); float a = atan(d.z, d.x) / 6.2831853 + 0.5 + uEnvRot; return min(textureLod(tEnv, vec2(a, asin(clamp(d.y, -1.0, 1.0)) / 3.14159265 + 0.5), lod).rgb * uEnvK, vec3(14.0)); }
      float ggx(float nh, float a){ float a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0; return a2 / (3.14159 * d * d); }
      void main(){ vec2 uv = vC.xy / vC.w * 0.5 + 0.5; vec3 V = normalize(cameraPosition - vP), n; float dist = distance(cameraPosition, vP), foam = 0.0;
        #ifdef SEA
          { vec3 bq = (uBoat * vec4(vP, 1.0)).xyz; float bu = bq.z / 4.4 + 0.5; if (bu > 0.0 && bu < 1.0 && bq.y > -1.0 && bq.y < 1.0) { float hw = 0.82 * pow(max(0.0, 1.0 - pow(max(0.0, (bu - 0.30) / 0.70), 2.3)), 0.72) * (0.86 + 0.14 * smoothstep(0.0, 0.3, bu)); if (abs(bq.x) < hw * 0.93 - 0.02) discard; } }
        #endif
        #ifdef SEA
          vec3 dd; float J; sea(vQ, dd, n, J); float e = 0.05, dk = 1.0 / (1.0 + dist * 0.035); vec2 q = vQ * 2.6 + uT * vec2(0.5, 0.32), q2 = vQ * 5.3 - uT * vec2(0.42, 0.61);
          vec2 g = vec2(fbm(q + vec2(e, 0)) - fbm(q - vec2(e, 0)), fbm(q + vec2(0, e)) - fbm(q - vec2(0, e))) / (2.0 * e) * 0.10 + vec2(fbm(q2 + vec2(e, 0)) - fbm(q2 - vec2(e, 0)), fbm(q2 + vec2(0, e)) - fbm(q2 - vec2(0, e))) / (2.0 * e) * 0.07; n = normalize(n + vec3(-g.x, 0.0, -g.y) * dk * uChop);
          foam = smoothstep(0.62, 1.05, J * 1.25 + (fbm(vQ * vec2(0.9, 2.3) + uT * 0.05) - 0.5) * 1.1) * uFoam * smoothstep(0.42, 0.62, fbm(vQ * 5.1 - uT * 0.1)) * smoothstep(0.42, 0.86, 1.0 - 2.4 * abs(fbm(vQ * vec2(1.5, 3.1) + 3.7 + uT * 0.06) - 0.5)) * (0.4 + 0.9 * fbm(vQ * 11.0));
        #else
          float e = 0.012 + dist * 0.0012; n = normalize(vec3(hgt(vQ - vec2(e, 0)) - hgt(vQ + vec2(e, 0)), 2.0 * e, hgt(vQ - vec2(0, e)) - hgt(vQ + vec2(0, e))));
          foam = foamAt(vQ + 0.10 * vec2(vn(vQ * 5.0 + uT), vn(vQ * 5.0 - uT))); float fine = mix(fbm(vQ * vec2(7.0, 9.0) + uT * 0.4), fbm(vec2(vQ.x * 2.6 + vQ.y * 1.2, vQ.y * 13.0 - vQ.x * 4.0) + uT * 0.5) * (0.35 + 1.0 * fbm(vQ * 17.0 - uT * 0.3)), min(uSwell, 1.0)); foam = smoothstep(0.34, 0.80, foam * (0.15 + 1.55 * fine)) * (0.65 + 0.5 * fbm(vQ * 23.0));
        #endif
        vec3 col;
        if (uUnder > 0.5) {                                                  // from below: the sky through Snell's window, a mirror outside it
          vec3 I = -V, N = -n; float ci = dot(V, N); vec3 T = refract(I, N, 1.333); float F = 1.0;
          if (dot(T, T) > 0.0) { float ct = dot(-N, T), r0 = 0.02; F = r0 + (1.0 - r0) * pow(1.0 - max(ct, 0.0), 5.0); }
          vec3 deep = uScat * 1.15 + uShaft * 1.2 * uSunC; vec3 up = dot(T, T) > 0.0 ? env(T, 1.0) * 0.95 + uSunC * 9.0 * pow(max(dot(T, uSun), 0.0), 900.0) : vec3(0.0); col = mix(up, deep, F); vec3 tr = exp(-uAbs * dist * uClear); col = col * tr + uScat * (1.0 - exp(-uAbs * dist * 0.9));
        } else {
          if (dot(n, V) < 0.02) n = normalize(n + V * (0.04 - dot(n, V)));
          vec2 off = n.xz; vec3 vn_ = (viewMatrix * vec4(n - vec3(0, 1, 0), 0.0)).xyz; float d0 = texture2D(tDepth, uv).x; vec3 P0 = worldAt(uv, d0); float th0 = distance(P0, vP); vec2 ru = uv + vn_.xy * 0.22 * clamp(th0 / 0.6, 0.0, 1.0) / max(1.0, dist * 0.35); ru = clamp(ru, 0.001, 0.999);
          float d1 = texture2D(tDepth, ru).x; vec3 P1 = worldAt(ru, d1); if (P1.y > vP.y + 0.01 || distance(P1, cameraPosition) < dist) { ru = uv; P1 = P0; d1 = d0; } float th = d1 > 0.99999 ? 60.0 : distance(P1, vP);
          vec3 back = min(texture2D(tBack, ru).rgb, vec3(20.0)), tr = exp(-uAbs * th); float sunUp = max(uSun.y, 0.1);
          #ifdef SEA
            float sss = pow(max(dot(-V, uSun), 0.0), 3.0) * max(vP.y - uLevel, 0.0) * 0.55; vec3 body = back * tr + uScat * (1.0 - tr) * (0.85 + 0.3 * n.y) + uScat * vec3(0.7, 1.5, 1.2) * sss;
          #else
            vec3 body = back * tr + uScat * (1.0 - tr) * (0.6 + 0.5 * uSunC * sunUp);
          #endif
          float c = clamp(dot(n, V), 0.0, 1.0), F = 0.02 + 0.98 * pow(1.0 - c, 5.0); vec3 R = reflect(-V, n);
          #ifdef SEA
            if (R.y < 0.02) R.y = 0.02 + 0.3 * abs(R.y); vec3 rf = env(R, clamp(1.0 + dist * 0.01, 1.0, 4.0)); F = 0.02 + 0.98 * pow(1.0 - c, 5.0) / (1.0 + 0.6 * dk * uChop);
          #else
            vec2 mu = vec2(uv.x, 1.0 - uv.y) + vec2(vn_.x, -vn_.y) * vec2(0.32, 0.32) / max(1.0, dist * 0.30); vec3 rf = min(texture2D(tMirror, clamp(mu, 0.001, 0.999)).rgb, vec3(8.0));
          #endif
          vec3 Hh = normalize(V + uSun); float sp = ggx(max(dot(n, Hh), 0.0), 0.045) * 0.02 / max(4.0 * c, 0.4); col = mix(body, rf, F) + uSunC * min(sp, 24.0);
          col = mix(col, (uSunC * 0.30 * sunUp + uEnvK * 0.34) * vec3(0.95, 0.98, 1.0), foam * 0.88);
        }
        gl_FragColor = vec4(col, 1.0); }` });
  m.extensions = {}; return m;
}
export function setRipples(list, t) { const L = list.filter((r) => t >= r[2] && t - r[2] < 6).slice(-NRIP); WATER.uRip.value.forEach((v, i) => { const r = L[i]; if (r) v.set(...r); else v.set(0, 0, -99, 0); }); }
// the pool's surface; the height function below matches the shader's, so floating things ride it
export function poolSurface(w, d, seg = 130) { const g = new THREE.PlaneGeometry(w, d, Math.round(seg * Math.min(1, w / d)), Math.round(seg * Math.min(1, d / w))); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, waterMaterial(false)); m.layers.set(1); m.frustumCulled = false; m.userData.water = m.userData.noOcclude = true; return m; }
export function poolH(x, z, t) { const s = Math.sin, k = WATER.uChop.value; let h = (0.0062 * s(2.1 * x + 1.3 * z + t * 1.9) + 0.0050 * s(-1.7 * x + 2.9 * z + t * 2.3 + 1) + 0.0034 * s(4.7 * x - 3.1 * z - t * 3.1 + 2)) * k; return h; }

// ---- the open sea: a wind sea built from many waves; dir in radians, L wavelengths, A = height of the biggest
export function setSea({ dir = 0.6, spread = 1.1, Lmin = 0.7, Lmax = 26, A = 0.42, seed = 3, steep = 1 }) {
  let q = seed * 7919 + 1; const r = () => { q = (q * 16807) % 2147483647; return q / 2147483647; };
  for (let i = 0; i < NSEA; i++) { const f = i / (NSEA - 1), L = Lmax * Math.pow(Lmin / Lmax, f) * (0.88 + 0.24 * r()), k = 2 * Math.PI / L, a = A * Math.pow(L / Lmax, 1.05) * (0.45 + 0.75 * r()) * 0.52 * steep, th = dir + (r() - 0.5) * spread * (1 + f); WATER.uW.value[i].set(Math.cos(th), Math.sin(th), k, a); WATER.uWp.value[i].set(Math.sqrt(9.81 * k), r() * 6.283); }
}
export function seaDisp(x, z, t, A = WATER.uSeaA.value) { let dx = 0, dy = 0, dz = 0; for (let i = 0; i < NSEA; i++) { const w = WATER.uW.value[i], p = WATER.uWp.value[i], th = (x * w.x + z * w.y) * w.z - p.x * t + p.y, a = w.w * A; dy += a * Math.sin(th); dx -= w.x * a * 0.85 * Math.cos(th); dz -= w.y * a * 0.85 * Math.cos(th); } return [dx, dy, dz]; }
export function seaH(x, z, t) { let qx = x, qz = z, d = [0, 0, 0]; for (let i = 0; i < 4; i++) { d = seaDisp(qx, qz, t); qx = x - d[0]; qz = z - d[2]; } return seaDisp(qx, qz, t)[1]; }
export function seaMesh(R = 900, rings = 300, segs = 420) {
  const P = [], I = []; for (let i = 0; i <= rings; i++) { const u = i / rings, r = 0.004 + 34.2 * u + (R - 34) * Math.pow(u, 6); for (let j = 0; j < segs; j++) { const a = (j / segs) * Math.PI * 2 + (i & 1) * Math.PI / segs; P.push(r * Math.cos(a), 0, r * Math.sin(a)); } }
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) { const a = i * segs + j, b = i * segs + (j + 1) % segs, c = a + segs, d = b + segs; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = new THREE.Mesh(g, waterMaterial(true)); m.layers.set(1); m.frustumCulled = false; m.userData.water = m.userData.noOcclude = true; return m;
}
