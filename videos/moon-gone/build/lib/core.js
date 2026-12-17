// Shared math, physics helpers, procedural textures and PBR materials.
import * as THREE from 'three';

export const G = 9.8; // gravity, m/s^2 (1 world unit = 1 m)
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const clamp01 = (x) => clamp(x, 0, 1);
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const smoother = (x) => { x = clamp01(x); return x * x * x * (x * (x * 6 - 15) + 10); };
export const ramp = (t, a, b) => clamp01((t - a) / (b - a));
export const lerpV = (a, b, k) => a.clone().lerp(b, k);
export function lerpAngle(a, b, k) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
}
export function mulberry(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------------------------------------------------------------- physics
// Projectile from A (at t0) to B (at t0+T) under gravity. Returns position at time t.
export function ballistic(A, B, t0, T, t, g = G) {
  const s = clamp01((t - t0) / T);
  const tt = s * T;
  const vy = (B.y - A.y + 0.5 * g * T * T) / T;
  return v3(lerp(A.x, B.x, s), A.y + vy * tt - 0.5 * g * tt * tt, lerp(A.z, B.z, s));
}
// Flight time for a hop that peaks `apex` metres above the higher end point.
export function hopTime(A, B, apex = 0.25, g = G) {
  const top = Math.max(A.y, B.y) + apex;
  return Math.sqrt((2 * (top - A.y)) / g) + Math.sqrt((2 * (top - B.y)) / g);
}
// Free fall time from height h.
export const fallTime = (h, g = G) => Math.sqrt((2 * Math.max(0, h)) / g);
// Damped oscillation after an impulse at t0 (for squash, jiggle, wobble).
export function ring(t, t0, freq = 6, decay = 7) {
  if (t < t0) return 0;
  const d = t - t0;
  return Math.exp(-d * decay) * Math.sin(2 * Math.PI * freq * d);
}
// Squash factor on landing: >0 means squashed.
export function landSquash(t, tLand, amt = 0.22) {
  if (t < tLand) return 0;
  const d = t - tLand;
  return amt * Math.exp(-d * 9) * Math.cos(2 * Math.PI * 4 * d);
}

// ---------------------------------------------------------------- polyline paths
export class Path {
  constructor(points) {
    this.p = points.map((q) => (q.isVector3 ? q.clone() : V(q)));
    this.cum = [0];
    for (let i = 1; i < this.p.length; i++) this.cum.push(this.cum[i - 1] + this.p[i].distanceTo(this.p[i - 1]));
    this.length = this.cum[this.cum.length - 1];
  }
  at(s) {
    s = clamp(s, 0, this.length);
    let i = 1;
    while (i < this.cum.length - 1 && this.cum[i] < s) i++;
    const seg = this.cum[i] - this.cum[i - 1] || 1;
    return lerpV(this.p[i - 1], this.p[i], (s - this.cum[i - 1]) / seg);
  }
  dir(s) {
    const a = this.at(Math.max(0, s - 0.05)), b = this.at(Math.min(this.length, s + 0.05));
    const d = b.sub(a);
    d.y = 0;
    return d.lengthSq() < 1e-9 ? v3(1, 0, 0) : d.normalize();
  }
  yaw(s) { const d = this.dir(s); return Math.atan2(d.x, d.z); }
}
// distance travelled along a path of length L between t0 and t1 with ease-in/out of `ease` seconds
export function travel(t, t0, t1, L, ease = 0.35) {
  if (t <= t0) return 0;
  if (t >= t1) return L;
  const T = t1 - t0;
  const e = Math.min(ease, T / 2);
  const vmax = L / (T - e); // trapezoid profile
  const d = t - t0;
  if (d < e) return 0.5 * (vmax / e) * d * d;
  if (d > T - e) { const r = T - d; return L - 0.5 * (vmax / e) * r * r; }
  return 0.5 * vmax * e + vmax * (d - e);
}

// Time-parameterised Hermite (Catmull-Rom tangents) through camera keys => C1 continuous, never a cut.
export function hermite(keys, t, idx) {
  const n = keys.length;
  if (t <= keys[0][0]) return V(keys[0][idx]);
  if (t >= keys[n - 1][0]) return V(keys[n - 1][idx]);
  let i = 0;
  while (keys[i + 1][0] < t) i++;
  const t0 = keys[i][0], t1 = keys[i + 1][0];
  const p0 = V(keys[i][idx]), p1 = V(keys[i + 1][idx]);
  const tan = (j) => {
    if (j === 0 || j === n - 1) return v3();
    const a = keys[j - 1], b = keys[j + 1];
    return V(b[idx]).sub(V(a[idx])).divideScalar(b[0] - a[0]);
  };
  const m0 = tan(i).multiplyScalar(t1 - t0), m1 = tan(i + 1).multiplyScalar(t1 - t0);
  const s = (t - t0) / (t1 - t0), s2 = s * s, s3 = s2 * s;
  return p0.multiplyScalar(2 * s3 - 3 * s2 + 1).add(m0.multiplyScalar(s3 - 2 * s2 + s)).add(p1.multiplyScalar(-2 * s3 + 3 * s2)).add(m1.multiplyScalar(s3 - s2));
}

// ---------------------------------------------------------------- ocean waves (shared by shader + buoyancy)
// [dirX, dirZ, amplitude, wavelength, speed]
export const WAVES_SEA = [[1, 0.25, 0.32, 38, 7.2], [0.7, -0.7, 0.18, 21, 5.4], [0.2, 1, 0.12, 13, 4.3], [-0.4, 0.9, 0.07, 7.5, 3.3], [0.95, 0.3, 0.05, 4.2, 2.5]];
export const WAVES_HARBOUR = [[1, 0.3, 0.06, 18, 5.0], [0.3, 1, 0.04, 9, 3.6], [-0.6, 0.8, 0.025, 4.5, 2.6]];
export function waveHeight(waves, x, z, t, flow = 0) {
  let h = 0;
  const xx = x + flow * t;
  for (const [dx, dz, A, L, c] of waves) {
    const l = Math.hypot(dx, dz);
    const k = (2 * Math.PI) / L;
    h += A * Math.sin(k * ((dx / l) * xx + (dz / l) * z) - k * c * t);
  }
  return h;
}
export function waveGLSL(waves) {
  const lines = waves.map(([dx, dz, A, L, c]) => {
    const l = Math.hypot(dx, dz);
    const k = (2 * Math.PI) / L;
    return `  { vec2 d = vec2(${(dx / l).toFixed(5)}, ${(dz / l).toFixed(5)}); float ph = ${k.toFixed(5)} * dot(d, p) - ${(k * c).toFixed(5)} * t; h += ${A.toFixed(4)} * sin(ph); g += ${(A * k).toFixed(5)} * cos(ph) * d; }`;
  });
  return `vec3 waves(vec2 p, float t){ float h = 0.0; vec2 g = vec2(0.0);\n${lines.join('\n')}\n  return vec3(h, g); }`;
}
// Ship floating on the waves: heave, pitch and roll from hull sample points (analytic => deterministic per frame).
export function buoyancy(waves, cx, cz, t, flow, { len = 14, beam = 5.2, heel = 0, draftOffset = 0 } = {}) {
  const h = (dx, dz) => waveHeight(waves, cx + dx, cz + dz, t, flow);
  const bow = (h(len / 2, 0) + h(len / 2 - 2, 0)) / 2, stern = (h(-len / 2, 0) + h(-len / 2 + 2, 0)) / 2;
  const port = (h(0, -beam / 2) + h(2, -beam / 2) + h(-2, -beam / 2)) / 3, star = (h(0, beam / 2) + h(2, beam / 2) + h(-2, beam / 2)) / 3;
  const heave = (bow + stern + port + star + h(0, 0)) / 5;
  return { y: heave + draftOffset, pitch: Math.atan2(bow - stern, len) * 0.85, roll: Math.atan2(port - star, beam) * 0.8 + heel };
}

// ---------------------------------------------------------------- textures
export function canvasTex(w, h, draw, { repeat = null, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  return t;
}
const hex = (c) => '#' + new THREE.Color(c).getHexString();
// Wood planks with grain, knots and seams.
export function woodTex(base, { planks = 8, seams = 3, grain = 1, seed = 1, w = 512, h = 512, dark = 0.5 } = {}) {
  const r = mulberry(seed);
  return canvasTex(w, h, (g) => {
    const ph = h / planks;
    const col = new THREE.Color(base);
    for (let i = 0; i < planks; i++) {
      const c = col.clone().offsetHSL((r() - 0.5) * 0.02, (r() - 0.5) * 0.08, (r() - 0.5) * 0.08);
      g.fillStyle = hex(c);
      g.fillRect(0, i * ph, w, ph);
      g.globalAlpha = 0.18 * grain;
      for (let k = 0; k < 26; k++) {
        g.strokeStyle = r() > 0.5 ? '#000' : '#fff';
        g.lineWidth = 0.6 + r() * 1.4;
        g.beginPath();
        const y0 = i * ph + r() * ph;
        g.moveTo(0, y0);
        for (let x = 0; x <= w; x += 32) g.lineTo(x, y0 + Math.sin(x / (40 + r() * 60) + r() * 6) * 2.5);
        g.stroke();
      }
      g.globalAlpha = 1;
      if (r() < 0.5) {
        const kx = r() * w, ky = i * ph + ph * (0.3 + r() * 0.4);
        g.fillStyle = 'rgba(40,20,8,0.55)';
        g.beginPath(); g.ellipse(kx, ky, 6 + r() * 6, 3 + r() * 2, 0, 0, 7); g.fill();
      }
      g.fillStyle = `rgba(20,10,4,${dark})`;
      g.fillRect(0, i * ph, w, 2.5);
      for (let s = 0; s < seams; s++) {
        const x = ((i * 0.37 + s / seams + r() * 0.1) % 1) * w;
        g.fillRect(x, i * ph, 2.5, ph);
        g.fillStyle = 'rgba(30,30,30,0.7)';
        g.fillRect(x - 7, i * ph + ph * 0.3, 3, 3); g.fillRect(x + 6, i * ph + ph * 0.3, 3, 3);
        g.fillRect(x - 7, i * ph + ph * 0.65, 3, 3); g.fillRect(x + 6, i * ph + ph * 0.65, 3, 3);
        g.fillStyle = `rgba(20,10,4,${dark})`;
      }
    }
  });
}
export function noiseTex(base, amt = 0.08, seed = 2, size = 256, blot = 0) {
  const r = mulberry(seed);
  return canvasTex(size, size, (g, w, h) => {
    g.fillStyle = hex(base); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) {
      g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${amt * r()})` : `rgba(0,0,0,${amt * r()})`;
      const s = 1 + r() * 3;
      g.fillRect(r() * w, r() * h, s, s);
    }
    for (let i = 0; i < blot; i++) {
      g.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.06})`;
      g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 30, 8 + r() * 20, r() * 3, 0, 7); g.fill();
    }
  });
}
export function clothTex(base, seed = 3, seamsX = 6) {
  const r = mulberry(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = hex(base); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${0.03 * r()})`; g.fillRect(r() * w, r() * h, 2, 1); }
    g.strokeStyle = 'rgba(90,70,40,0.35)'; g.lineWidth = 2;
    for (let i = 1; i < seamsX; i++) { g.beginPath(); g.moveTo((i * w) / seamsX, 0); g.lineTo((i * w) / seamsX, h); g.stroke(); }
    g.strokeStyle = 'rgba(90,70,40,0.5)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
    for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(60,50,30,${0.04 + r() * 0.04})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 60, 10 + r() * 40, r() * 3, 0, 7); g.fill(); }
  });
}
export function glowTex(color) {
  return canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
export function cloudTex(seed) {
  const r = mulberry(seed);
  return canvasTex(512, 256, (g, w, h) => {
    for (let i = 0; i < 70; i++) {
      const x = w * (0.15 + r() * 0.7), y = h * (0.35 + r() * 0.4), rad = 30 + r() * 70;
      const gr = g.createRadialGradient(x, y - rad * 0.3, 0, x, y, rad);
      const shade = 225 + Math.floor((1 - y / h) * 30);
      gr.addColorStop(0, `rgba(${shade},${shade},${shade + 3},0.55)`);
      gr.addColorStop(0.6, `rgba(${shade - 25},${shade - 22},${shade - 15},0.25)`);
      gr.addColorStop(1, 'rgba(200,205,215,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }
  });
}

// ---------------------------------------------------------------- materials
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });
export function mesh(parent, geo, mat, pos = [0, 0, 0], { cast = true, recv = true, name = null } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.castShadow = cast; m.receiveShadow = recv;
  if (name) m.name = name;
  if (parent) parent.add(m);
  return m;
}
export const sph = (r, sx = 1, sy = 1, sz = 1, ws = 24, hs = 18) => { const g = new THREE.SphereGeometry(r, ws, hs); g.scale(sx, sy, sz); return g; };
export const limbGeo = (r, len, r2 = r) => {
  const g = new THREE.CylinderGeometry(r2, r, len, 14, 1);
  g.translate(0, -len / 2, 0);
  return g;
};
// mark objects that must not count as camera occluders (fx, glows, particles)
export const noOcclude = (o) => { o.traverse((c) => { c.userData.noOcclude = true; }); return o; };
