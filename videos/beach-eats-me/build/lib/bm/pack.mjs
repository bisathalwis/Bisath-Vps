// packs sand grains round the buried shoe once, offline: every machine then draws exactly the same grains
import fs from 'fs';
let s = 12345; const R = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const B = { x: [-0.36, 0.36], y: [-0.16, 0.50], z: [-0.30, 0.30] };            // metres round the ankle's floor point; +z = toes
export const CAPS = [[[0, 0.036, -0.045], [0, 0.034, 0.155], 0.049], [[0, 0.075, -0.030], [0, 0.066, 0.06], 0.046], [[0, 0.10, -0.012], [0, 0.62, -0.012], 0.066]];
const seg = (p, a, b) => { const d = b.map((v, i) => v - a[i]), q = p.map((v, i) => v - a[i]), u = Math.max(0, Math.min(1, (q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2))); return p.map((v, i) => v - a[i] - d[i] * u); };
const N = 7200, r = [], P = []; for (let i = 0; i < N; i++) { r.push(0.0125 + 0.0145 * Math.pow(R(), 1.6)); P.push([B.x[0] + R() * (B.x[1] - B.x[0]), B.y[0] + R() * (B.y[1] - B.y[0]), B.z[0] + R() * (B.z[1] - B.z[0])]); }
const C = 0.056, key = (a, b, c) => (a + 50) * 10000 + (b + 50) * 100 + c + 50;
for (let it = 0; it < 420; it++) { const G = new Map(); P.forEach((p, i) => { const k = key(Math.floor(p[0] / C), Math.floor(p[1] / C), Math.floor(p[2] / C)); (G.get(k) || G.set(k, []).get(k)).push(i); });
  for (let i = 0; i < N; i++) { const p = P[i]; p[1] -= it < 330 ? 0.0009 : 0; const a = Math.floor(p[0] / C), b = Math.floor(p[1] / C), c = Math.floor(p[2] / C);
    for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const j of G.get(key(a + x, b + y, c + z)) || []) { if (j <= i) continue; const q = P[j], dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], d = Math.hypot(dx, dy, dz) || 1e-6, m = (r[i] + r[j]) * 0.965 - d; if (m > 0) { const k = m * 0.42 / d; p[0] -= dx * k; p[1] -= dy * k; p[2] -= dz * k; q[0] += dx * k; q[1] += dy * k; q[2] += dz * k; } }
    for (const [u, v, w] of CAPS) { const n = seg(p, u, v), d = Math.hypot(...n) || 1e-6, m = w + r[i] * 0.96 - d; if (m > 0) for (let k = 0; k < 3; k++) p[k] += n[k] / d * m; }
    for (const [k, l] of [[0, B.x], [1, B.y], [2, B.z]]) { if (p[k] < l[0]) p[k] = l[0] + 0.002 * R(); if (p[k] > l[1] && k !== 1) p[k] = l[1] - 0.002 * R(); } } }
let ov = 0, n = 0; for (let i = 0; i < N; i += 5) for (let j = i + 1; j < N; j++) { const d = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1], P[i][2] - P[j][2]), m = r[i] + r[j] - d; if (m > 0.0035) { ov++; } n++; }
fs.writeFileSync('lib/bm/grains.json', JSON.stringify(P.map((p, i) => [...p, r[i]].map((v) => +v.toFixed(4))))); const top = Math.max(...P.map((p) => p[1])); console.log('grains', N, 'top', top.toFixed(3), 'deep overlaps', ov);
