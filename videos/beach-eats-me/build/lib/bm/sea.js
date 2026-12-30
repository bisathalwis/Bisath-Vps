// The low-tide sea: small breakers far out, a still edge on the sand, and one thin sheet of water that slides up over the beach.
// One surface. It meets the sand by real depth, so the edge is wherever the sand rises out of it.
import * as THREE from 'three';
import { WATER, WATER_GLSL } from '../water.js';
import { HAZE } from './sand.js';
export const SEA = { uFront: { value: -40 }, uTh: { value: 0.026 }, uStill: { value: -0.165 }, uBob: { value: 0 } };
const H = `uniform float uFront, uTh, uStill; uniform vec4 uRip[10];
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); } float fbm(vec2 p){ return vn(p) * 0.5 + vn(p * 2.03 + 7.1) * 0.27 + vn(p * 4.1 + 3.7) * 0.15 + vn(p * 8.3 + 1.3) * 0.08; }
float front(float x){ return uFront + 1.1 * (vn(vec2(x * 0.45 + 3.0, 2.0)) - 0.5) + 0.32 * (vn(vec2(x * 1.7, 9.0)) - 0.5) + 0.06 * vn(vec2(x * 7.0, 4.0)); }
float shoreY(float z){ return z < -3.0 ? -0.0125 * (-z - 3.0) : z > 3.0 ? 0.010 * (z - 3.0) : 0.0; }
float brk(vec2 p, out float crest){ float far = smoothstep(-24.0, -44.0, p.y), ph = p.y * 0.42 + uT * 0.95 + 2.2 * vn(vec2(p.x * 0.045, floor(0.0) + 1.0)) + 0.7 * vn(vec2(p.x * 0.16, uT * 0.08)); float f = fract(ph / 6.2831853), s = f < 0.72 ? f / 0.72 : (1.0 - f) / 0.28; s = s * s * (3.0 - 2.0 * s); float g = smoothstep(0.30, 0.62, vn(vec2(p.x * 0.05 + floor(ph / 6.2831853) * 7.3, 3.0))); crest = far * g * smoothstep(0.55, 0.95, s) * (1.0 - smoothstep(-70.0, -130.0, p.y)); return far * (0.10 + 0.42 * g) * s * mix(1.0, 0.5, smoothstep(-70.0, -200.0, p.y)); }
float surf(vec2 p){ float c, y = uStill + 0.012 * sin(p.x * 0.7 + p.y * 1.3 + uT * 1.1) * smoothstep(-15.0, -22.0, p.y) + brk(p, c); float z0 = front(p.x), d = z0 - p.y; float s = shoreY(p.y) + uTh * (0.35 + 0.65 * smoothstep(0.0, 1.6, d)) * smoothstep(-0.02, 0.05, d) - 0.05 * (1.0 - smoothstep(-0.03, 0.01, d)); return max(y, s); }
float rip(vec2 p){ float near = 1.0 - smoothstep(6.0, 26.0, -p.y), h = 0.0011 * sin(dot(p, vec2(9.0, 17.0)) - uT * 5.2 + 2.0 * vn(p * 1.3)) + 0.0009 * sin(dot(p, vec2(-13.0, 21.0)) - uT * 6.3) + 0.0022 * (fbm(p * vec2(3.0, 7.0) + vec2(0.0, -uT * 1.4)) - 0.5); h += (1.0 - near) * 0.018 * (fbm(p * vec2(0.9, 2.6) + vec2(uT * 0.2, uT * 0.5)) - 0.5);
  for (int i = 0; i < 10; i++) { vec4 q = uRip[i]; float a = uT - q.z; if (a < 0.0 || a > 5.0 || q.w == 0.0) continue; float r = distance(p, q.xy), f = r - 0.62 * a, w = 0.07 + 0.10 * a; h += q.w * sin(f * 38.0) * exp(-f * f / (w * w)) * exp(-a * 1.3) / (1.0 + 2.0 * r) * smoothstep(0.0, 0.06, a); } return h; }`;
export function makeSea(N = 300) {
  const n1 = N + 1, ax = [], az = [], P = [], I = []; for (let i = 0; i < n1; i++) { const s = i / N * 2 - 1, a = Math.abs(s), t = Math.max(0, (a - 0.55) / 0.45); ax.push(Math.sign(s) * (6.5 * a + 10 * t * t + 640 * Math.pow(t, 5))); const u = i / N; az.push(6 - (u < 0.5 ? 26 * u : 13 + 60 * (u - 0.5) + 900 * Math.pow((u - 0.5) * 2, 4))); }
  for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) P.push(ax[i], 0, az[j]); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * n1 + i, b = a + 1, c = a + n1, d = c + 1; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ uniforms: { ...WATER, ...SEA, uHaze: HAZE.col, uHazeK: HAZE.k }, side: THREE.DoubleSide,
    vertexShader: `uniform float uT; varying vec3 vP; varying vec4 vC; ${H} void main(){ vec4 w = modelMatrix * vec4(position, 1.0); w.y = surf(w.xz) + rip(w.xz); vP = w.xyz; gl_Position = vC = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vP; varying vec4 vC; uniform sampler2D tMirror, tBack, tDepth; uniform mat4 uPI, uCW; uniform vec2 uRes; uniform vec3 uHaze; uniform float uHazeK; ${WATER_GLSL} ${H}
      vec3 worldAt(vec2 uv, float d){ vec4 q = uPI * vec4(vec3(uv, d) * 2.0 - 1.0, 1.0); return (uCW * vec4(q.xyz / q.w, 1.0)).xyz; }
      void main(){ vec2 uv = vC.xy / vC.w * 0.5 + 0.5, p = vP.xz; vec3 V = normalize(cameraPosition - vP); float dist = distance(cameraPosition, vP), e = 0.006 + dist * 0.0016, cr; brk(p, cr);
        float hx = surf(p + vec2(e, 0)) + rip(p + vec2(e, 0)) - surf(p - vec2(e, 0)) - rip(p - vec2(e, 0)), hz = surf(p + vec2(0, e)) + rip(p + vec2(0, e)) - surf(p - vec2(0, e)) - rip(p - vec2(0, e)); vec3 n = normalize(vec3(-hx, 2.0 * e, -hz)); if (dot(n, V) < 0.02) n = normalize(n + V * (0.04 - dot(n, V)));
        vec3 vn_ = (viewMatrix * vec4(n - vec3(0, 1, 0), 0.0)).xyz; float d0 = texture2D(tDepth, uv).x; vec3 P0 = worldAt(uv, d0); float th0 = distance(P0, vP), vt = max(vP.y - P0.y, 0.0); vec2 ru = clamp(uv + vn_.xy * 0.20 * clamp(th0 / 0.35, 0.0, 1.0) / max(1.0, dist * 0.35), 0.001, 0.999);
        float d1 = texture2D(tDepth, ru).x; vec3 P1 = worldAt(ru, d1); if (P1.y > vP.y + 0.004 || distance(P1, cameraPosition) < dist) { ru = uv; P1 = P0; d1 = d0; } float th = d1 > 0.99999 ? 40.0 : distance(P1, vP);
        vec3 back = min(texture2D(tBack, ru).rgb, vec3(20.0)), tr = exp(-uAbs * th);
        // Emerald-turquoise shallow subsurface scattering backlit by the golden sun
        float sss = pow(max(dot(-V, uSun), 0.0), 3.0) * smoothstep(0.0, 0.06, vt) * 0.55 + (1.0 - smoothstep(0.0, 0.25, vt)) * 0.16;
        vec3 body = back * tr + uScat * (1.0 - tr) * (0.55 + 0.55 * uSunC * uSun.y) + vec3(0.03, 0.22, 0.24) * sss * (0.4 + 0.6 * uSunC);
        body *= mix(1.0, 0.86, smoothstep(0.0, 0.015, vt));
        float c = clamp(dot(n, V), 0.0, 1.0), F = 0.02 + 0.98 * pow(1.0 - c, 5.0); vec3 rf = min(texture2D(tMirror, clamp(vec2(uv.x, 1.0 - uv.y) + vec2(vn_.x, -vn_.y) * vec2(0.36, 0.36) / max(1.0, dist * 0.22), 0.002, 0.998)).rgb, vec3(9.0));
        vec3 Hh = normalize(V + uSun); float nh = max(dot(n, Hh), 0.0), a2 = 0.0014, dd = nh * nh * (a2 - 1.0) + 1.0, sp = a2 / (3.14159 * dd * dd) * 0.03 / max(4.0 * c, 0.35);
        vec3 col = mix(body, rf, F * smoothstep(0.0, 0.005, vt)) + uSunC * min(sp, 18.0) * smoothstep(0.0, 0.004, vt);
        // Feathered aerated bubble-lace whitewater foam (domain-warped, smooth meniscus — zero jagged steps!)
        vec2 fw = p + 0.08 * vec2(fbm(p * 3.8 + uT * 0.15) - 0.5, fbm(p * 4.1 - uT * 0.18) - 0.5);
        float z0 = front(p.x) + 0.09 * (fbm(vec2(p.x * 5.2, uT * 0.15)) - 0.5), d = z0 - p.y;
        float lace = fbm(fw * 16.0 + vec2(0.0, uT * 0.22)), lace2 = fbm(fw * 34.0 - vec2(uT * 0.14, 0.0));
        float cell = abs(fbm(fw * 6.5 + vec2(uT * 0.09, -uT * 0.32)) - 0.5) * 2.0;
        float cellFine = abs(fbm(fw * 15.0 - vec2(uT * 0.06, uT * 0.20)) - 0.5) * 2.0;
        float rim = smoothstep(-0.08, 0.06, d) * (1.0 - smoothstep(0.05, 0.28, d + 0.22 * (lace - 0.5))) * smoothstep(0.26, 0.72, lace * 0.65 + lace2 * 0.35);
        float trail = (1.0 - smoothstep(0.08, 2.8, d)) * smoothstep(0.04, 0.28, d) * (1.0 - smoothstep(0.03, 0.16, cell)) * (0.45 + 0.55 * (1.0 - smoothstep(0.04, 0.22, cellFine)));
        float on = smoothstep(uStill - 0.004, uStill + 0.014, vP.y - rip(p));
        float edge = (1.0 - smoothstep(0.002, 0.034, vt)) * smoothstep(0.38, 0.66, lace * 0.62 + lace2 * 0.38) * (1.0 - on) * 0.85;
        float wash = (1.0 - on) * (1.0 - smoothstep(0.015, 0.34, vt)) * (1.0 - smoothstep(0.02, 0.11, cell)) * 0.62;
        float f = max(max(rim * 0.90, trail * 0.82) * on, max(edge, wash));
        f = max(f, cr * (0.38 + 1.15 * fbm(p * vec2(0.85, 2.5) + uT * 0.6)));
        float bub = 0.76 + 0.38 * vn(fw * 140.0) * smoothstep(6.0, 0.9, dist) + 0.16 * lace2;
        vec3 foamCol = (uSunC * 0.42 * max(uSun.y, 0.25) * 2.0 + 0.48) * vec3(1.0, 0.99, 0.98) * bub;
        col = mix(col, foamCol, clamp(f, 0.0, 0.92));
        col = mix(col, uHaze, 1.0 - exp(-max(dist - 12.0, 0.0) * uHazeK * 0.82));
        gl_FragColor = vec4(col, 1.0); }` });
  const o = new THREE.Mesh(g, m); o.name = 'sea'; o.layers.set(1); o.frustumCulled = false; o.userData.water = o.userData.noOcclude = true; return o;
}
