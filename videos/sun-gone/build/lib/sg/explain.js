// Explainer cutaways for the Sun video (the W set, one diagram per idea, each at its own x). Same contract as
// lib/mg/explain.js: { g, update(t, s) -> labels [[text, localPos, alpha, dx, dy]] }, s = shot state + s.t0 + s.lab(i).
// Pure functions of t (no per-frame randomness: house rule §11). Sizes and distances are not to scale; the tags say
// the real numbers.
import * as THREE from 'three';
import { v3, clamp, smooth, lerp, ramp, mesh, std, mulberry, canvasTex } from '../core.js';
import { makePlanet } from '../realworld.js';
import { makeMoonBall, haloSprite } from '../mg/props.js';

const NAMES = ['trip', 'walk', 'mass', 'grav', 'planets', 'voyager', 'ghost', 'spin', 'heat', 'bath', 'wind', 'leaf', 'thermo', 'cloud', 'chain', 'o2', 'mine', 'ocean', 'core', 'geo', 'sound', 'rogue', 'star', 'fuel'];
export const DX = Object.fromEntries(NAMES.map((k, i) => [k, i * 120]));

const ease = (t, a, b) => smooth(ramp(t, a, b));
const glowM = (c, k = 2) => new THREE.MeshStandardMaterial({ color: '#000', emissive: c, emissiveIntensity: k, roughness: 0.4, transparent: true });
const basic = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1, toneMapped: false });
const noOcc = (o) => { o.traverse((c) => { c.userData.noOcclude = true; }); return o; };
const blot = (c0, c1) => canvasTex(256, 256, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; x.fillRect(0, 0, w, h); });
function backdrop(parent, { w = 90, h = 50, z = -18, c0 = '#2a3446', c1 = '#0c0f16' } = {}) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: blot(c0, c1), depthWrite: false, fog: false })); m.position.set(0, 0, z); m.userData.noOcclude = true; parent.add(m); return m; }
function sky(parent, seed = 3, size = 0.16) {
  const r = mulberry(seed), n = 1600, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * 6.283, d = 70 + r() * 20, q = Math.sqrt(1 - u * u); pos.set([Math.cos(a) * q * d, u * d, Math.sin(a) * q * d], i * 3); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(gg, new THREE.PointsMaterial({ size, color: '#e8eeff', sizeAttenuation: true, toneMapped: false, transparent: true })); p.userData.noOcclude = true; parent.add(p); return p;
}
// the Sun: a glowing ball + halo; fade(k) dims both smoothly (k = 1 lit, 0 gone)
function sunBall(parent, r, pos) {
  const m = glowM('#ffd890', 3); const s = mesh(parent, new THREE.SphereGeometry(r, 40, 24), m, pos, { cast: false });
  const h = haloSprite('rgba(255,220,150,0.8)', 'rgba(255,200,120,0)'); h.position.set(...pos); h.scale.setScalar(r * 7); parent.add(h); noOcc(s);
  return { s, h, fade(k) { m.opacity = k; m.emissiveIntensity = 3 * k; h.material.opacity = k; s.visible = h.visible = k > 0.005; } };
}
function dotRing(parent, R, n = 140, color = '#8aa0c0', r = 0.03) { const im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 6, 4), basic(color), n); const M = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const a = i / n * 6.283; M.makeTranslation(Math.cos(a) * R, 0, Math.sin(a) * R); im.setMatrixAt(i, M); } im.userData.noOcclude = true; parent.add(im); return im; }
function trail(parent, n, color, o = 0.9) { const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const l = new THREE.Line(gg, new THREE.LineBasicMaterial({ color, transparent: true, opacity: o })); l.userData.noOcclude = true; l.frustumCulled = false; parent.add(l); return { l, set(fn, m = n) { const p = gg.attributes.position; for (let i = 0; i < n; i++) { const q = fn(Math.min(i, m - 1) / (n - 1)); p.setXYZ(i, q.x, q.y, q.z); } p.needsUpdate = true; gg.setDrawRange(0, m); } }; }
function arrow(parent, L, color, r = 0.05) { const g = new THREE.Group(); const m = glowM(color, 1.2); const sh = mesh(g, new THREE.CylinderGeometry(r, r, L - r * 5, 10), m, [(L - r * 5) / 2, 0, 0], { cast: false }); sh.rotation.z = Math.PI / 2; const hd = mesh(g, new THREE.ConeGeometry(r * 2.6, r * 5, 14), m, [L - r * 2.5, 0, 0], { cast: false }); hd.rotation.z = -Math.PI / 2; parent.add(g); noOcc(g); g.userData.m = m; g.userData.op = (o) => { m.opacity = o; g.visible = o > 0.01; }; return g; }
// a shell of light (a thin glowing ring in the diagram plane) of radius R
function lightRing(parent, color = '#fff0c0') { const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); const r = new THREE.Mesh(new THREE.RingGeometry(0.97, 1.0, 128).rotateX(-Math.PI / 2), m); r.userData.noOcclude = true; parent.add(r); return r; }
function darkPlanet(R, seed = 3) { const p = makePlanet(R, seed); const mats = []; p.traverse((o) => { if (o.material && o.material.color && !o.material.isShaderMaterial) mats.push([o.material, o.material.color.clone()]); }); p.userData.freeze = (k, dim = 0) => { for (const [m, c] of mats) { m.color.copy(c).lerp(new THREE.Color('#dfe8f2'), k).multiplyScalar(1 - dim); } }; return p; }
const ball = (parent, r, c, pos, k = 0.6) => mesh(parent, new THREE.SphereGeometry(r, 24, 16), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: 0.6, transparent: true }), pos, { cast: false });
function bar(parent, w, h, d, c, pos, k = 0.4) { const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: 0.5, transparent: true }); const o = mesh(parent, new THREE.BoxGeometry(w, h, d), m, pos, { cast: false }); return o; }

// ================================================================ 1. sunlight's trip: 150 million km in ~8 min 20 s; the last light keeps going after the Sun is gone
function tripDia() {
  const g = new THREE.Group(); sky(g, 5);
  const sun = sunBall(g, 1.6, [-8, 0, 0]);
  const earth = makePlanet(0.9, 3); earth.position.set(8, 0, 0); g.add(earth);
  const N = 5, beamM = glowM('#fff2c8', 2.4), pk = Array.from({ length: N }, () => { const m = mesh(g, new THREE.CylinderGeometry(0.07, 0.07, 1.4, 10), beamM, [0, 0, 0], { cast: false }); m.rotation.z = Math.PI / 2; m.userData.noOcclude = true; return m; });
  const path = trail(g, 2, '#6a7488', 0.5); path.set((u) => v3(lerp(-6.3, 7.1, u), 0, 0));
  const T = 5.0, EM = 1.1, x0 = -6.3, x1 = 7.1;   // one packet's trip, shown in 5 s (stands for 8 min 20 s)
  return { g, update(t, s) {
    earth.rotation.y = t * 0.05; const gone = s.gone ?? 1e9;
    sun.fade(1 - ease(t, gone, gone + 0.5));
    let lead = null, last = null;
    pk.forEach((m, i) => { const k0 = Math.floor((t - s.t0) / EM) - i, born = s.t0 + k0 * EM, age = t - born, on = k0 >= -3 && born < gone && age >= 0 && age <= T; m.visible = on; if (!on) return; m.position.set(lerp(x0, x1, age / T), 0, 0); if (!lead || age > lead.age) lead = { age, x: m.position.x }; if (!last || age < last.age) last = { age, x: m.position.x }; });
    const mins = lead ? lead.age / T * 500 : 500, clock = `${Math.floor(mins / 60)} MIN ${String(Math.floor(mins % 60)).padStart(2, '0')} S`;
    return [['150 MILLION KM', v3(0, 0.15, 0), s.lab(0), 0, -150], [clock, v3(lead ? lead.x : 0, 0.1, 0), s.lab(1), 0, 110], ['THE SUN WE SEE IS 8 MIN OLD', v3(-8, 1.6, 0), s.lab(2), 60, -120], ['THE LAST LIGHT', v3(last ? last.x : 0, 0.1, 0), s.lab(3), 0, -110]];
  } };
}

// ================================================================ 2. the random walk: light made in the core bounces around for thousands of years
function walkDia() {
  const g = new THREE.Group(); backdrop(g, { c0: '#3a1a08', c1: '#0c0604' });
  const R = 5;
  const shell = mesh(g, new THREE.SphereGeometry(R, 64, 32, Math.PI * 0.5, Math.PI * 1.5), new THREE.MeshStandardMaterial({ color: '#ff9a3a', emissive: '#ff7a1a', emissiveIntensity: 1.4, roughness: 0.6, side: THREE.DoubleSide }), [0, 0, 0], { cast: false });
  // the cut face: hot layers (core white-yellow, then orange, then red)
  const face = canvasTex(512, 512, (x, w, h) => { const gr = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fffbe0'); gr.addColorStop(0.25, '#ffd860'); gr.addColorStop(0.7, '#ff8a20'); gr.addColorStop(0.97, '#c83a10'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
  for (const [ry, rz] of [[0, 0], [Math.PI / 2, 0]]) { const f = mesh(g, new THREE.CircleGeometry(R * 0.999, 64), new THREE.MeshBasicMaterial({ map: face, side: THREE.DoubleSide, toneMapped: false }), [0, 0, 0], { cast: false }); f.rotation.set(0, ry, rz); }
  noOcc(shell);
  // the zig-zag path of one bit of light (precomputed, stays inside the cut face plane z = 0+)
  const r = mulberry(31), pts = [v3(0, 0, 0.02)]; while (pts.length < 400) { const p = pts[pts.length - 1]; const a = r() * 6.283; const q = v3(p.x + Math.cos(a) * 0.35, p.y + Math.sin(a) * 0.35, 0.02); if (q.length() < R * 0.96) pts.push(q); if (q.length() > R * 0.93) break; }
  const L = trail(g, pts.length, '#ffffff', 0.95); const dot = ball(g, 0.12, '#ffffff', [0, 0, 0.05], 3);
  const out = arrow(g, 4.5, '#fff2c8', 0.08); out.rotation.z = 0.45;
  return { g, update(t, s) {
    shell.rotation.y = -0.6;
    const u = ease(t, s.t0 + 0.6, s.t0 + (s.dur ?? 6)), m = Math.max(2, Math.floor(u * pts.length));
    L.set((k) => pts[Math.min(pts.length - 1, Math.round(k * (pts.length - 1)))], m); const p = pts[m - 1]; dot.position.set(p.x, p.y, 0.06);
    const o = ease(t, s.t0 + (s.dur ?? 6), s.t0 + (s.dur ?? 6) + 0.6); out.position.copy(p).setZ(0.06); out.userData.op(o);
    return [['THE CORE', v3(0, 0, 0.1), s.lab(0), -160, -60], ['BOUNCES AROUND', p.clone(), s.lab(1), 140, -90], ['FINALLY OUT', p.clone(), s.lab(2), 140, 80]];
  } };
}

// ================================================================ 3. the mass: 1,000 blocks, 998 are the Sun
function massDia() {
  const g = new THREE.Group(); backdrop(g);
  const n = 10, sz = 0.42, gap = 0.08, im = new THREE.InstancedMesh(new THREE.BoxGeometry(sz, sz, sz), new THREE.MeshStandardMaterial({ roughness: 0.5, emissiveIntensity: 0.5 }), 1000);
  const M = new THREE.Matrix4(), col = new THREE.Color(); let i = 0;
  for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) { M.makeTranslation((x - 4.5) * (sz + gap), (y - 4.5) * (sz + gap), (z - 4.5) * (sz + gap)); im.setMatrixAt(i, M); col.set(i >= 998 ? '#4aa8ff' : '#ffc83a'); im.setColorAt(i, col); i++; }
  im.instanceColor.needsUpdate = true; im.material.vertexColors = false; g.add(im); noOcc(im);
  const pull = new THREE.Group(); g.add(pull); const b2 = [ball(pull, 0.2, '#4aa8ff', [0, 0, 0], 0.8), ball(pull, 0.2, '#4aa8ff', [0.5, 0, 0], 0.8)]; noOcc(pull);
  return { g, update(t, s) {
    im.rotation.y = 0.5 + t * 0.12; im.rotation.x = 0.25;
    // the last two blocks (planets, moons, everything else) slide out to the side
    const k = ease(t, s.split ?? 1e9, (s.split ?? 1e9) + 1);
    const Z = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const j of [998, 999]) { if (k > 0.5) im.setMatrixAt(j, Z); else { const y = 9, z = 9, x = j - 990; M.makeTranslation((x - 4.5) * (sz + gap), (y - 4.5) * (sz + gap), (z - 4.5) * (sz + gap)); im.setMatrixAt(j, M); } }
    im.instanceMatrix.needsUpdate = true; pull.visible = k > 0.5; pull.position.set(lerp(2.5, 5.4, k), 2.2, 0); b2.forEach((b) => { b.scale.setScalar(ease(k, 0.5, 1)); });
    return [['THE SUN: 99.8%', v3(-1.5, 2.5, 0), s.lab(0), -120, -100], ['EVERYTHING ELSE: 0.2%', v3(5.6, 2.2, 0), s.lab(1), 40, -100]];
  } };
}

// ================================================================ 4. gravity is late too: the dip in space flattens with a ripple at light speed; Earth keeps circling, then flies off straight
function gravDia() {
  const g = new THREE.Group(); sky(g, 9);
  const N = 70, S = 26, geo = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2);
  const sheet = new THREE.LineSegments(new THREE.WireframeGeometry(geo), new THREE.LineBasicMaterial({ color: '#4a7ab0', transparent: true, opacity: 0.55 })); sheet.userData.noOcclude = true; g.add(sheet);
  const base = geo.attributes.position.array.slice(), wp = sheet.geometry.attributes.position, wbase = wp.array.slice();
  const sun = sunBall(g, 1.1, [0, -0.2, 0]);
  const earth = makePlanet(0.45, 3); g.add(earth); const R = 7.5;
  const orbit = dotRing(g, R, 160, '#8aa0c0', 0.035);
  const ring = lightRing(g, '#ffe8a0');
  const path = trail(g, 60, '#9ad0ff', 0.8);
  const depth = (rr) => -2.6 / (1 + (rr / 2.2) ** 2);
  return { g, update(t, s) {
    const gone = s.gone ?? 1e9, reach = s.reach ?? 1e9;   // reach: when the ripple gets to Earth's orbit (stands for 8 min)
    sun.fade(1 - ease(t, gone, gone + 0.4));
    const v = R / Math.max(0.5, reach - gone), front = t > gone ? (t - gone) * v : -1;
    for (let i = 0; i < wp.count; i++) { const x = wbase[i * 3], z = wbase[i * 3 + 2], rr = Math.hypot(x, z); const flat = front > 0 ? smooth(clamp((front - rr) / 1.5 + 1, 0, 1)) : 0; const ripple = front > 0 ? 0.35 * Math.exp(-(((rr - front) / 0.7) ** 2)) * Math.sin((rr - front) * 5) : 0; wp.setY(i, depth(rr) * (1 - flat) + ripple); }
    wp.needsUpdate = true; void base;
    ring.visible = front > 0 && front < S; ring.scale.setScalar(Math.max(0.01, front)); ring.position.y = 0.05; ring.material.opacity = 0.8 * (1 - clamp(front / S, 0, 1));
    // Earth: circles (angular speed w) until the ripple arrives, then goes straight along its last direction
    const w = 0.42, a0 = s.a0 ?? 0, tt = t - s.t0, tr = Math.max(0, reach - s.t0);
    let p, dir;
    if (tt < tr) { const a = a0 + w * tt; p = v3(Math.cos(a) * R, 0, Math.sin(a) * R); dir = v3(-Math.sin(a), 0, Math.cos(a)); }
    else { const a = a0 + w * tr; dir = v3(-Math.sin(a), 0, Math.cos(a)); p = v3(Math.cos(a) * R, 0, Math.sin(a) * R).addScaledVector(dir, w * R * (tt - tr)); }
    p.y = depth(p.length()) * (tt < tr ? 1 : 1 - smooth(clamp(tt - tr, 0, 1))) + 0.45; earth.position.copy(p); earth.rotation.y = t * 0.3;
    orbit.material.opacity = 1 - ease(t, reach, reach + 1.5); orbit.material.transparent = true;
    path.l.visible = tt > tr; if (tt > tr) { const a = a0 + w * tr, q0 = v3(Math.cos(a) * R, 0.45, Math.sin(a) * R); path.set((u) => q0.clone().lerp(p, u)); }
    return [['GRAVITY: ALSO AT LIGHT SPEED', v3(front > 0 ? front * 0.7 : 3, 0.2, front > 0 ? front * 0.7 : 3), s.lab(0), 100, -120], ['STILL CIRCLING NOTHING', p.clone(), s.lab(1), 0, -110], ['A STRAIGHT LINE', p.clone(), s.lab(2), -40, -110], ['~30 KM/S', p.clone(), s.lab(3), 60, 100]];
  } };
}

// ================================================================ 5. the solar system comes apart: each planet flies off on its own straight line
function planetsDia() {
  const g = new THREE.Group(); sky(g, 11);
  const P = [[1.2, '#a8a29a', 0.13], [2.0, '#e8c890', 0.2], [2.9, null, 0.22], [3.8, '#c8603a', 0.16], [6.0, '#d8b08a', 0.6], [8.0, '#e8d4a0', 0.5], [9.6, '#9ad8e0', 0.32], [11, '#4a6ad8', 0.3]];
  const pl = P.map(([R, c, r], i) => { const o = c ? ball(g, r, c, [R, 0, 0], 0.25) : makePlanet(r, 3); if (!c) g.add(o); dotRing(g, R, 90 + i * 20, '#5a6a88', 0.025); return { o, R, a0: i * 0.83 + 0.4, w: 1.4 / Math.pow(R, 1.5) }; });
  const ringS = mesh(g, new THREE.RingGeometry(0.7, 1.1, 48).rotateX(-Math.PI / 2 + 0.4), basic('#d8c8a0', 0.7), [0, 0, 0], { cast: false }); ringS.userData.noOcclude = true;
  const sun = sunBall(g, 0.6, [0, 0, 0]);
  const trails = pl.map(() => trail(g, 2, '#9ab0d0', 0.6));
  return { g, update(t, s) {
    const go = s.go ?? 1e9; sun.fade(1 - ease(t, go - 2, go - 1.6));
    pl.forEach((q, i) => { const tg = go + q.R * 0.12, tt = t - s.t0, tr = tg - s.t0; let p; const a = q.a0 + q.w * Math.min(tt, tr); if (tt < tr) p = v3(Math.cos(a) * q.R, 0, Math.sin(a) * q.R); else { const d = v3(-Math.sin(a), 0, Math.cos(a)); p = v3(Math.cos(a) * q.R, 0, Math.sin(a) * q.R).addScaledVector(d, q.w * q.R * (tt - tr) * 1.6); }
      q.o.position.copy(p); if (i === 5) ringS.position.copy(p); trails[i].l.visible = tt > tr; if (tt > tr) { const p0 = v3(Math.cos(a) * q.R, 0, Math.sin(a) * q.R); trails[i].set((u) => p0.clone().lerp(p, u)); } });
    return [['EARTH', pl[2].o.position.clone(), s.lab(0), 0, -90], ['JUPITER', pl[4].o.position.clone(), s.lab(1), 0, -90], ['EACH ITS OWN WAY', pl[6].o.position.clone(), s.lab(2), 0, 100]];
  } };
}

// ================================================================ 6. Earth (~30 km/s) vs Voyager 1 (~17 km/s): Earth pulls ahead
function voyagerDia() {
  const g = new THREE.Group(); sky(g, 13);
  const earth = makePlanet(0.7, 3); g.add(earth);
  const voy = new THREE.Group(); g.add(voy); { const m = std('#d8d8d8', { metalness: 0.6, roughness: 0.3 }); const dish = mesh(voy, new THREE.SphereGeometry(0.5, 24, 12, 0, 6.283, 0, 0.9), m, [0, 0, 0], { cast: false }); dish.rotation.z = Math.PI / 2; mesh(voy, new THREE.BoxGeometry(0.3, 0.3, 0.3), std('#8a7a5a', { metalness: 0.5 }), [-0.3, 0, 0], { cast: false }); const boom = mesh(voy, new THREE.CylinderGeometry(0.02, 0.02, 1.6, 6), m, [-0.6, 0.4, 0], { cast: false }); boom.rotation.z = 0.9; }
  const lanes = [trail(g, 2, '#6aa0ff', 0.6), trail(g, 2, '#c8c8c8', 0.5)];
  return { g, update(t, s) {
    const u = t - s.t0, xe = -8 + 2.2 * u, xv = -8 + 1.25 * u;
    earth.position.set(xe, 1.2, 0); earth.rotation.y = t * 0.4; voy.position.set(xv, -1.2, 0);
    lanes[0].set((k) => v3(lerp(-9, xe, k), 1.2, 0)); lanes[1].set((k) => v3(lerp(-9, xv, k), -1.2, 0));
    return [['EARTH ~30 KM/S', v3(xe, 1.9, 0), s.lab(0), 0, -90], ['VOYAGER 1 ~17 KM/S', v3(xv, -1.2, 0), s.lab(1), 0, 100]];
  } };
}

// ================================================================ 7. ghost planets: the Sun's last light reaches Jupiter and Saturn, then bounces back to us
function ghostDia() {
  const g = new THREE.Group(); sky(g, 15);
  const sun = sunBall(g, 0.6, [0, 0, 0]);
  const E = v3(2, 0, 1), J = v3(-5.5, 0, -2), Sa = v3(9, 0, -5);
  const earth = makePlanet(0.3, 3); earth.position.copy(E); g.add(earth);
  const jup = ball(g, 0.6, '#d8b08a', J.toArray(), 0.9), sat = ball(g, 0.5, '#e8d4a0', Sa.toArray(), 0.9);
  const satR = mesh(g, new THREE.RingGeometry(0.65, 1.0, 48).rotateX(-Math.PI / 2 + 0.4), basic('#e8d4a0', 0.8), Sa.toArray(), { cast: false }); satR.userData.noOcclude = true;
  const legs = [[v3(), J], [J, E], [v3(), Sa], [Sa, E]].map(([a, b]) => ({ a, b, l: trail(g, 2, '#ffe8a0', 0.25), p: ball(g, 0.09, '#fff2c8', [0, 0, 0], 3) }));
  for (const L of legs) L.l.set((u) => L.a.clone().lerp(L.b, u));
  return { g, update(t, s) {
    const gone = s.gone ?? s.t0; sun.fade(0);
    // light speed in the diagram: Jupiter's round trip ends at s.jEnd, Saturn's at s.sEnd (both in screen time)
    const run = (L0, L1, t0, t1) => { const d0 = L0.a.distanceTo(L0.b), d1 = L1.a.distanceTo(L1.b), T = t1 - t0, u = clamp((t - t0) / T, 0, 1) * (d0 + d1); for (const [L, x] of [[L0, u], [L1, u - d0]]) { const k = x / L.a.distanceTo(L.b); L.p.visible = k > 0 && k < 1; if (L.p.visible) L.p.position.copy(L.a).lerp(L.b, k); } return u; };
    run(legs[0], legs[1], gone, s.jEnd ?? gone + 4); run(legs[2], legs[3], gone, s.sEnd ?? gone + 8);
    const jl = 1 - ease(t, (s.jEnd ?? 1e9) - 0.2, (s.jEnd ?? 1e9) + 0.6), sl = 1 - ease(t, (s.sEnd ?? 1e9) - 0.2, (s.sEnd ?? 1e9) + 0.6);
    jup.material.emissiveIntensity = 0.05 + 0.85 * jl; sat.material.emissiveIntensity = 0.05 + 0.85 * sl; satR.material.opacity = 0.15 + 0.65 * sl;
    return [['JUPITER: ~1.5 H', J.clone(), s.lab(0), -40, -110], ['SATURN: ~2.5 H', Sa.clone(), s.lab(1), 0, -110], ['EARTH', E.clone(), s.lab(2), 0, 100], ['THE SUN (GONE)', v3(), s.lab(3), 0, 100]];
  } };
}

// ================================================================ 8. Earth still spins: 24 hours, all of it night
function spinDia() {
  const g = new THREE.Group(); sky(g, 17);
  const earth = darkPlanet(3, 3); g.add(earth); earth.userData.freeze(0, 0.55);
  const lights = new THREE.Group(); earth.add(lights); { const r = mulberry(4); for (let i = 0; i < 90; i++) { const la = (r() - 0.5) * 2.2, lo = r() * 6.283; const p = v3(Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)).multiplyScalar(3.02); ball(lights, 0.035, '#ffc878', p.toArray(), 3); } }
  const clockR = dotRing(g, 4.2, 120, '#8aa0c0', 0.04); clockR.rotation.x = Math.PI / 2;
  const hand = arrow(g, 4.0, '#ffd23a', 0.06);
  return { g, update(t, s) {
    const u = (t - s.t0) / 5.5; earth.rotation.y = u * 6.283; hand.rotation.z = Math.PI / 2 - u * 6.283;
    const hrs = Math.floor((u * 24) % 24);
    return [[`${String(hrs).padStart(2, '0')}:00, STILL DARK`, v3(0, 4.4, 0), s.lab(0), 0, -80], ['CITY LIGHTS', v3(1.5, 1.5, 2.4), s.lab(1), 120, 60]];
  } };
}

// ================================================================ 9. heat leaks out into space; nothing comes in
function heatDia() {
  const g = new THREE.Group(); sky(g, 19);
  const earth = darkPlanet(2.4, 3); g.add(earth); earth.userData.freeze(0, 0.35);
  const outs = Array.from({ length: 14 }, (_, i) => { const a = arrow(g, 1.6, '#ff5a3a', 0.07); const th = i / 14 * 6.283; a.userData.th = th; return a; });
  const ins = Array.from({ length: 5 }, (_, i) => { const a = arrow(g, 2.2, '#ffe080', 0.08); a.position.set(-9, (i - 2) * 1.1, 0); return a; });
  return { g, update(t, s) {
    earth.rotation.y = t * 0.1; earth.userData.freeze(ease(t, s.t0 + 1, s.t0 + 6) * 0.35, 0.35);
    outs.forEach((a, i) => { const th = a.userData.th, u = ((t - s.t0) * 0.5 + i * 0.37) % 1; const r = 2.6 + u * 2.4; a.position.set(Math.cos(th) * r, Math.sin(th) * r, 0); a.rotation.z = th; a.userData.op(Math.sin(u * Math.PI) * 0.9); });
    ins.forEach((a) => a.userData.op(0.06));
    return [['HEAT OUT', v3(3.4, 3.4, 0), s.lab(0), 100, -60], ['NOTHING COMING IN', v3(-8, 0, 0), s.lab(1), 0, -130]];
  } };
}

// ================================================================ 10. land and air cool fast; the ocean holds its heat (a hot bath)
function bathDia() {
  const g = new THREE.Group(); backdrop(g, { c0: '#2a3240', c1: '#0c0f16' });
  const ground = bar(g, 4, 1.6, 3, '#8a6a4a', [-3.5, -1, 0], 0.2), air = bar(g, 4, 2.4, 3, '#b8d8ff', [-3.5, 1, 0], 0.15); air.material.opacity = 0.35;
  const tub = new THREE.Group(); tub.position.set(3.5, -1, 0); g.add(tub);
  { const m = std('#f4f4f2', { roughness: 0.3 }); mesh(tub, new THREE.BoxGeometry(4.4, 0.25, 3), m, [0, -0.9, 0]); for (const [x, z, w, d] of [[-2.1, 0, 0.2, 3], [2.1, 0, 0.2, 3], [0, -1.4, 4.4, 0.2], [0, 1.4, 4.4, 0.2]]) mesh(tub, new THREE.BoxGeometry(w, 2, d), m, [x, 0, z]); }
  const water = bar(tub, 4, 1.5, 2.6, '#3a8ac8', [0, -0.1, 0], 0.3);
  const steam = Array.from({ length: 6 }, (_, i) => { const s = haloSprite('rgba(255,255,255,0.35)', 'rgba(255,255,255,0)'); s.userData.ph = i / 6; tub.add(s); return s; });
  const C1 = new THREE.Color('#ff6a3a'), C2 = new THREE.Color('#5aa8ff');
  return { g, update(t, s) {
    const u = t - s.t0, fast = ease(u, 0.5, 3.5), slow = ease(u, 0.5, 30);
    ground.material.emissive.copy(C1).lerp(C2, fast); air.material.emissive.copy(C1).lerp(C2, fast);
    water.material.emissive.set('#3a8ac8').lerp(C1, 0.5 * (1 - slow));
    steam.forEach((sp) => { const k = ((t * 0.25) + sp.userData.ph) % 1; sp.position.set((sp.userData.ph - 0.5) * 3, 0.8 + k * 2.2, 0); sp.scale.setScalar(1 + k * 1.4); sp.material.opacity = Math.sin(k * Math.PI) * 0.7; });
    return [['LAND + AIR: COOL FAST', v3(-3.5, 2.3, 0), s.lab(0), 0, -90], ['OCEANS: STAY WARM LONGER', v3(3.5, 0.8, 0), s.lab(1), 0, -120]];
  } };
}

// ================================================================ 11. the wind engine: a warm equator, cold poles, air rising and rushing in
function windDia() {
  const g = new THREE.Group(); sky(g, 21);
  const earth = darkPlanet(3, 3); g.add(earth); earth.userData.freeze(0, 0.2);
  const band = mesh(g, new THREE.TorusGeometry(3.05, 0.25, 12, 96), glowM('#ff6a2a', 1.2), [0, 0, 0], { cast: false }); band.rotation.x = Math.PI / 2;
  const caps = [1, -1].map((y) => { const c = mesh(g, new THREE.SphereGeometry(3.06, 48, 12, 0, 6.283, y > 0 ? 0 : Math.PI - 0.55, 0.55), glowM('#6ab8ff', 0.9), [0, 0, 0], { cast: false }); return c; });
  noOcc(band); caps.forEach(noOcc);
  // two loops of moving dots (one each side): up at the equator, over to the pole, down, back along the ground
  const loopPts = (side) => (u) => { const a = u * 6.283; const lat = (0.5 + 0.5 * Math.cos(a)) * 1.2 * side, r = 3.6 + 0.9 * Math.sin(a) * (Math.sin(a) > 0 ? 1 : 0.2); return v3(Math.cos(lat) * r * 1.0, Math.sin(lat) * r, 1.2); };
  const dots = [1, -1].flatMap((side) => Array.from({ length: 16 }, (_, i) => ({ f: loopPts(side), ph: i / 16, o: ball(g, 0.1, '#ffffff', [0, 0, 0], 1.5) })));
  return { g, update(t, s) {
    earth.rotation.y = t * 0.05; const k = 1 - ease(t, s.off ?? 1e9, (s.off ?? 1e9) + 2.5);
    band.material.opacity = 0.15 + 0.85 * k; band.material.emissiveIntensity = 1.2 * k;
    const sp = (s.speed ?? 0.25) * (0.15 + 0.85 * k);
    dots.forEach((d) => { const u = (d.ph + (t - s.t0) * sp) % 1; d.o.position.copy(d.f(u)); d.o.material.opacity = k; d.o.visible = k > 0.02; });
    return [['SUN-WARMED EQUATOR', v3(3.1, 0, 0.5), s.lab(0), 160, 40], ['WARM AIR RISES', v3(4.2, 0.6, 1.2), s.lab(1), 150, -90], ['COLD AIR RUSHES IN', v3(-3.3, 1.8, 1.2), s.lab(2), -150, -60], ['NO SUN, NO ENGINE', v3(0, 3.4, 0), s.lab(3), 0, -100]];
  } };
}

// ================================================================ 12. a leaf makes sugar from sunlight; a tree trunk keeps a store of it
function leafDia() {
  const g = new THREE.Group(); backdrop(g, { c0: '#1e3a24', c1: '#080e0a' });
  const leafT = canvasTex(256, 384, (x, w, h) => { x.fillStyle = 'rgba(0,0,0,0)'; x.fillRect(0, 0, w, h); x.fillStyle = '#3a9a3a'; x.beginPath(); x.moveTo(w / 2, 10); x.bezierCurveTo(w, h * 0.3, w * 0.9, h * 0.8, w / 2, h - 10); x.bezierCurveTo(w * 0.1, h * 0.8, 0, h * 0.3, w / 2, 10); x.fill(); x.strokeStyle = '#2a6a2a'; x.lineWidth = 6; x.beginPath(); x.moveTo(w / 2, 20); x.lineTo(w / 2, h - 20); x.stroke(); for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(w / 2, i * h / 7); x.lineTo(w * 0.2, i * h / 7 + 40); x.moveTo(w / 2, i * h / 7); x.lineTo(w * 0.8, i * h / 7 + 40); x.stroke(); } });
  const leafM = new THREE.MeshStandardMaterial({ map: leafT, transparent: true, side: THREE.DoubleSide, roughness: 0.6, emissive: '#2a7a2a', emissiveIntensity: 0.4, emissiveMap: leafT });
  const leaf = mesh(g, new THREE.PlaneGeometry(3.2, 4.8), leafM, [-3.5, 0.5, 0], { cast: false }); leaf.rotation.z = -0.4;
  const rays = [0, 1, 2].map((i) => { const a = arrow(g, 3, '#ffe060', 0.08); a.position.set(-7.5 + i * 0.6, 4.5 - i * 0.2, 0.2); a.rotation.z = -0.8; return a; });
  const sug = Array.from({ length: 8 }, (_, i) => { const c = bar(g, 0.35, 0.35, 0.35, '#f4f0e8', [0, 0, 0], 0.6); c.userData.i = i; return c; });
  // the trunk with its store (a cutaway gauge that drains slowly)
  const trunk = mesh(g, new THREE.CylinderGeometry(1.1, 1.3, 6, 24), std('#6a4a2e', { roughness: 0.9 }), [4.5, -0.5, -0.6], { cast: false });
  const store = bar(g, 1.4, 4, 0.3, '#f0d890', [4.5, -1.5, 0.6], 0.5);
  return { g, update(t, s) {
    const dark = ease(t, s.dark ?? 1e9, (s.dark ?? 1e9) + 0.6);
    rays.forEach((a) => a.userData.op(1 - dark)); leafM.emissiveIntensity = 0.4 * (1 - dark) + 0.05;
    leafM.color.set('#ffffff').lerp(new THREE.Color('#8a7a4a'), ease(t, (s.wilt ?? 1e9), (s.wilt ?? 1e9) + 2));
    sug.forEach((c) => { const u = ((t - s.t0) * 0.35 + c.userData.i / 8) % 1, made = t < (s.dark ?? 1e9) || u < 0; c.visible = made; c.position.set(-1.2 + u * 2.4, -1.2 - u * 0.4, 0.4); c.rotation.set(u * 3, u * 2, 0); });
    const st = ease(t, s.store ?? 1e9, (s.store ?? 1e9) + 0.6); trunk.visible = store.visible = st > 0.01; trunk.scale.setScalar(Math.max(0.01, st)); const lvl = 1 - 0.3 * ease(t, (s.store ?? 1e9) + 1, (s.store ?? 1e9) + 5); store.scale.set(Math.max(0.01, st), lvl, 1); store.position.y = -2.5 + 2 * lvl;
    return [['SUNLIGHT', v3(-6.5, 3.6, 0.2), s.lab(0), -60, -80], ['SUGAR (FOOD)', v3(0, -1.5, 0.4), s.lab(1), 60, 100], ['STORED FOOD', v3(4.5, -0.5, 0.6), s.lab(2), 140, -60]];
  } };
}

// ================================================================ 13. the thermometer: the planet's average surface temperature (estimates)
function thermoDia() {
  const g = new THREE.Group(); backdrop(g, { c0: '#20283a', c1: '#080a10' });
  const tube = mesh(g, new THREE.CylinderGeometry(0.45, 0.45, 9, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.25, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }), [0, 0.5, 0], { cast: false }); noOcc(tube);
  const bulb = ball(g, 0.9, '#ff3a2a', [0, -4.6, 0], 0.8);
  const fluidM = new THREE.MeshStandardMaterial({ color: '#ff3a2a', emissive: '#ff3a2a', emissiveIntensity: 0.8 }); const fluid = mesh(g, new THREE.CylinderGeometry(0.3, 0.3, 1, 20), fluidM, [0, 0, 0], { cast: false });
  const ticks = [15, 0, -18, -40, -73, -100].map((c) => { const y = 4.5 + (c - 15) * 0.07; const k = mesh(g, new THREE.BoxGeometry(0.9, 0.05, 0.05), basic('#ffffff', 0.8), [0.9, y, 0], { cast: false }); return [c, y, k]; });
  const yOf = (c) => 4.5 + (c - 15) * 0.07;
  return { g, update(t, s) {
    const c0 = s.c0 ?? 15, c1 = s.c1 ?? -18, c = lerp(c0, c1, ease(t, s.t0 + 0.4, s.t0 + (s.dur ?? 3)));
    const top = yOf(c), bot = -4.2; fluid.scale.y = top - bot; fluid.position.y = (top + bot) / 2;
    const col = new THREE.Color('#ff3a2a').lerp(new THREE.Color('#4aa8ff'), clamp((15 - c) / 60, 0, 1)); fluidM.color.copy(col); fluidM.emissive.copy(col); bulb.material.color.copy(col); bulb.material.emissive.copy(col);
    const L = [[`${Math.round(c)}°C`, v3(0, top, 0), s.lab(0), -170, 0]];
    for (const [cc, y] of ticks) L.push([cc === 15 ? 'TODAY ~15°C' : `${cc}°C`, v3(1.3, y, 0), cc === c1 ? s.lab(1) : 0, 120, 0]);
    return L;
  } };
}

// ================================================================ 14. the water cycle: sunshine lifts water into clouds; no Sun, no new clouds
function cloudDia() {
  const g = new THREE.Group(); backdrop(g, { c0: '#203048', c1: '#080a10' });
  const sea = bar(g, 16, 0.6, 5, '#2a6aa8', [0, -3, 0], 0.25);
  const sun = sunBall(g, 0.9, [-6, 4, -1]);
  const vap = Array.from({ length: 18 }, (_, i) => ({ ph: i / 18, x: -6 + (i % 6) * 2.2, o: ball(g, 0.08, '#cfe8ff', [0, 0, 0], 1) }));
  const cloud = new THREE.Group(); g.add(cloud); const cm = []; for (let i = 0; i < 9; i++) { const m = new THREE.MeshStandardMaterial({ color: '#f4f6fa', roughness: 1, transparent: true }); cm.push(m); mesh(cloud, new THREE.SphereGeometry(0.9 + (i % 3) * 0.25, 18, 12), m, [(i - 4) * 0.9, Math.sin(i * 2) * 0.35, Math.cos(i * 3) * 0.4], { cast: false }); } cloud.position.set(2.5, 3, 0);
  return { g, update(t, s) {
    const off = ease(t, s.off ?? 1e9, (s.off ?? 1e9) + 0.6); sun.fade(1 - off);
    vap.forEach((v) => { const u = ((t - s.t0) * 0.3 + v.ph) % 1; v.o.position.set(v.x + u * 1.5, -2.6 + u * 5, 0.5); v.o.material.opacity = (1 - off) * Math.sin(u * Math.PI); v.o.visible = off < 0.98; });
    const thin = ease(t, (s.off ?? 1e9) + 0.5, (s.off ?? 1e9) + 4); cm.forEach((m) => { m.opacity = 1 - 0.85 * thin; }); cloud.scale.setScalar(1 - 0.4 * thin);
    return [['WATER RISES (EVAPORATES)', v3(-3, 0, 0.5), s.lab(0), -80, -90], ['NO SUN: ALMOST NONE', v3(-3, -1.5, 0.5), s.lab(1), -80, 110], ['NO NEW CLOUDS', v3(2.5, 3, 0), s.lab(2), 80, -100]];
  } };
}

// ================================================================ 15. the food chain: plankton → small fish → bigger fish; links go out one at a time
function chainDia() {
  const g = new THREE.Group(); backdrop(g, { c0: '#0a3a5a', c1: '#020a12' });
  const fish = (L, c) => { const f = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.3, emissive: c, emissiveIntensity: 0.25, transparent: true }); mesh(f, new THREE.SphereGeometry(L * 0.5, 20, 12).scale(1, 0.45, 0.25), m, [0, 0, 0], { cast: false }); const tl = mesh(f, new THREE.ConeGeometry(L * 0.22, L * 0.35, 4), m, [-L * 0.6, 0, 0], { cast: false }); tl.rotation.z = Math.PI / 2; f.userData.m = m; g.add(f); return f; };
  const pl = Array.from({ length: 40 }, (_, i) => { const r = mulberry(80 + i); const o = ball(g, 0.06, '#7aff9a', [-7 + r() * 2.5, -1.5 + r() * 3, r() - 0.5], 1.4); o.userData.b = o.position.clone(); return o; });
  const small = [0, 1, 2].map((i) => { const f = fish(0.9, '#c8d8e0'); f.position.set(-1, 1 - i * 1, 0); return f; });
  const big = fish(2.6, '#5a7a8a'); big.position.set(5.5, 0, 0);
  const links = [arrow(g, 2.2, '#ffffff', 0.06), arrow(g, 2.4, '#ffffff', 0.06)]; links[0].position.set(-4.2, 0, 0.4); links[1].position.set(1.2, 0, 0.4);
  const sunA = arrow(g, 2.4, '#ffe060', 0.07); sunA.position.set(-6, 4.4, 0.4); sunA.rotation.z = -Math.PI / 2;
  return { g, update(t, s) {
    const f = s.fade ?? 1e9, k0 = 1 - ease(t, f, f + 0.8), k1 = 1 - ease(t, f + 1.6, f + 2.4), k2 = 1 - ease(t, f + 3.2, f + 4);
    sunA.userData.op(s.noSun ? 0.06 : 1);
    pl.forEach((o, i) => { o.position.copy(o.userData.b).add(v3(Math.sin(t + i) * 0.1, Math.cos(t * 0.8 + i) * 0.1, 0)); o.material.opacity = k0; o.material.emissiveIntensity = 1.4 * k0; });
    small.forEach((sf, i) => { sf.position.x = -1 + Math.sin(t * 0.8 + i) * 0.3; sf.userData.m.opacity = 0.25 + 0.75 * k1; });
    big.position.x = 5.5 + Math.sin(t * 0.5) * 0.3; big.userData.m.opacity = 0.25 + 0.75 * k2;
    links[0].userData.op(k0); links[1].userData.op(k1);
    return [['PLANKTON (NEED SUNLIGHT)', v3(-5.7, 1.6, 0), s.lab(0), -40, -110], ['FISH', v3(-1, 1, 0), s.lab(1), 0, -90], ['BIGGER FISH', v3(5.5, 0.8, 0), s.lab(2), 0, -100]];
  } };
}

// ================================================================ 16. the air: a big store of oxygen that lasts thousands of years
function o2Dia() {
  const g = new THREE.Group(); sky(g, 23);
  const earth = darkPlanet(2.6, 3); g.add(earth); earth.userData.freeze(0.4, 0.2);
  const shell = mesh(g, new THREE.SphereGeometry(3.6, 48, 32), new THREE.MeshStandardMaterial({ color: '#6ab8ff', transparent: true, opacity: 0.12, depthWrite: false, roughness: 0.2 }), [0, 0, 0], { cast: false }); noOcc(shell);
  const r = mulberry(7), mol = Array.from({ length: 160 }, () => { const u = r() * 2 - 1, a = r() * 6.283, d = 2.75 + r() * 0.75, q = Math.sqrt(1 - u * u); const p = v3(Math.cos(a) * q * d, u * d, Math.sin(a) * q * d); const o = new THREE.Group(); ball(o, 0.07, '#ff5a5a', [-0.06, 0, 0], 0.8); ball(o, 0.07, '#ff5a5a', [0.06, 0, 0], 0.8); o.position.copy(p); g.add(o); noOcc(o); return o; });
  const gauge = bar(g, 0.5, 4, 0.5, '#ff5a5a', [5.2, 0, 0], 0.6), frame = mesh(g, new THREE.BoxGeometry(0.7, 4.2, 0.4), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.2 }), [5.2, 0, 0], { cast: false });
  return { g, update(t, s) {
    earth.rotation.y = t * 0.05; mol.forEach((o, i) => { o.rotation.set(t * 0.5 + i, t * 0.3, 0); });
    const lvl = 1 - 0.01 * ease(t, s.t0, s.t0 + 8); gauge.scale.y = lvl; gauge.position.y = -2 + 2 * lvl; void frame;
    return [['OXYGEN: ~21% OF THE AIR', v3(2.4, 2.4, 0), s.lab(0), 60, -100], ['LASTS THOUSANDS OF YEARS', v3(5.2, 2, 0), s.lab(1), 0, -100]];
  } };
}

// ================================================================ 17. the mine: the deeper you go, the hotter the rock (about 4 km, ~60°C)
function mineDia() {
  const g = new THREE.Group(); backdrop(g, { c0: '#20242a', c1: '#08090b' });
  const cross = canvasTex(256, 512, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5a6a7a'); gr.addColorStop(0.08, '#6a5a4a'); gr.addColorStop(0.5, '#8a4a2a'); gr.addColorStop(1, '#d8501a'); x.fillStyle = gr; x.fillRect(0, 0, w, h); const r = mulberry(3); x.globalAlpha = 0.18; for (let i = 0; i < 40; i++) { x.fillStyle = r() > 0.5 ? '#000' : '#fff'; x.fillRect(0, r() * h, w, 1 + r() * 4); } });
  const block = mesh(g, new THREE.BoxGeometry(12, 10, 3), new THREE.MeshStandardMaterial({ map: cross, roughness: 0.9, emissive: '#ffffff', emissiveMap: cross, emissiveIntensity: 0.35 }), [0, -1, -1.5], { cast: false });
  const snow = bar(g, 12.1, 0.25, 3.1, '#f4f8ff', [0, 4.1, -1.5], 0.4);
  const shaft = bar(g, 0.4, 9, 0.2, '#14161a', [-2, -0.6, 0.05], 0);
  const cage = bar(g, 0.6, 0.5, 0.3, '#ffd23a', [-2, 3.6, 0.2], 0.8);
  for (let i = 0; i < 4; i++) bar(g, 3, 0.25, 0.2, '#14161a', [-0.4 - (i % 2) * 3.2 + 1.6, -5 + i * 0.05, 0.05], 0); void block;
  return { g, update(t, s) {
    const u = ease(t, s.t0 + 0.8, s.t0 + (s.dur ?? 5)); cage.position.y = lerp(3.6, -4.8, u);
    const km = (u * 4).toFixed(1), c = Math.round(lerp(-30, 60, u));
    return [['THE FROZEN SURFACE', v3(3, 4.2, 0), s.lab(0), 80, -80], [`${km} KM DOWN: ROCK ${c > 0 ? '+' : ''}${c}°C`, v3(-2, cage.position.y, 0.3), s.lab(1), 260, 0]];
  } };
}

// ================================================================ 18. the ocean: a lid of ice on top, liquid water below; a submarine; the vents at the bottom
function oceanDia() {
  const g = new THREE.Group(); backdrop(g, { c0: '#0a3050', c1: '#020810' });
  const water = bar(g, 16, 9, 3, '#1a5a8a', [0, -1, -1.6], 0.2); water.material.opacity = 0.9;
  const ice = bar(g, 16.1, 1, 3.1, '#e8f4ff', [0, 3.5, -1.55], 0.35);
  const floor = bar(g, 16.2, 0.8, 3.2, '#2a2420', [0, -5.8, -1.5], 0.05);
  const sub = new THREE.Group(); g.add(sub); { const m = std('#2a2e34', { metalness: 0.5, roughness: 0.4 }); mesh(sub, new THREE.CapsuleGeometry(0.4, 2.4, 8, 16), m, [0, 0, 0], { cast: false }).rotation.z = Math.PI / 2; mesh(sub, new THREE.BoxGeometry(0.6, 0.55, 0.2), m, [0.3, 0.5, 0], { cast: false }); }
  const vent = new THREE.Group(); vent.position.set(4.5, -5.4, -0.3); g.add(vent); mesh(vent, new THREE.ConeGeometry(0.6, 1.8, 12), std('#3a2e26', { roughness: 1 }), [0, 0.6, 0], { cast: false });
  const plume = Array.from({ length: 10 }, (_, i) => { const s = haloSprite('rgba(255,140,60,0.55)', 'rgba(255,140,60,0)'); s.userData.ph = i / 10; vent.add(s); return s; });
  const mic = Array.from({ length: 40 }, (_, i) => { const r = mulberry(200 + i); return ball(vent, 0.05, '#7affc8', [(r() - 0.5) * 2.4, r() * 0.6, (r() - 0.5) * 0.8], 2); });
  const fish = Array.from({ length: 7 }, (_, i) => { const f = bar(g, 0.35, 0.14, 0.08, '#c8d8e0', [0, 0, 0], 0.3); f.userData.i = i; return f; });
  return { g, update(t, s) {
    const th = lerp(s.ice0 ?? 0.15, s.ice1 ?? 0.15, ease(t, s.t0 + 0.3, s.t0 + 3)); ice.scale.y = th; ice.position.y = 4 - th / 2;
    sub.visible = !!s.sub; sub.position.set(-8 + ((t - s.t0) * 0.9) % 16, 1.6, 0);
    vent.visible = !!s.vent; plume.forEach((p) => { const u = (t * 0.2 + p.userData.ph) % 1; p.position.set(0, 1.5 + u * 2.5, 0); p.scale.setScalar(0.6 + u * 1.4); p.material.opacity = Math.sin(u * Math.PI) * 0.8; });
    mic.forEach((m, i) => { m.material.emissiveIntensity = 1.5 + 0.5 * Math.sin(t * 1.5 + i); });
    const ff = 1 - ease(t, s.fishOut ?? 1e9, (s.fishOut ?? 1e9) + 3);
    fish.forEach((f) => { const i = f.userData.i; f.position.set(-5 + ((t * 0.5 + i * 1.7) % 10), -1.5 + Math.sin(i * 2) * 1.2, 0); f.material.opacity = ff; f.visible = !!s.fish && ff > 0.02; });
    return [['ICE LID', v3(-4, 4 - th / 2, 0), s.lab(0), -60, -90], ['LIQUID WATER', v3(-3, -1.5, 0), s.lab(1), -80, 60], ['MAKES ITS OWN AIR + WATER', sub.position.clone(), s.lab(2), 0, -90], ['MICROBES: EARTH\'S HEAT + CHEMICALS', v3(4.5, -4.8, 0), s.lab(3), -80, -110]];
  } };
}

// ================================================================ 19. Earth's own heat: a cutaway to the hot core
function coreDia() {
  const g = new THREE.Group(); sky(g, 25);
  const R = 3.4, E = new THREE.Group(); E.rotation.y = 3 * Math.PI / 4; g.add(E);
  // a frozen Earth with a wedge cut out (phi 1.5π..2π), turned so the open wedge faces the camera (+z)
  const ice = canvasTex(512, 256, (x, w, h) => { const r = mulberry(5); x.fillStyle = '#dfe8f2'; x.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(120,140,170,${0.05 + 0.12 * r()})`; x.beginPath(); x.arc(r() * w, r() * h, 4 + r() * 22, 0, 6.29); x.fill(); } });
  mesh(E, new THREE.SphereGeometry(R, 72, 40, 0, Math.PI * 1.5), new THREE.MeshStandardMaterial({ map: ice, roughness: 0.7, side: THREE.DoubleSide }), [0, 0, 0], { cast: false });
  const cutM = (c, k) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, side: THREE.DoubleSide, roughness: 0.6 });
  const layers = [[R * 0.998, '#6a4a32', 0.15], [R * 0.85, '#c8501a', 0.7], [R * 0.55, '#ff8a2a', 1.3], [R * 0.3, '#fff0a0', 2.2]];
  const cut = new THREE.Group(); E.add(cut);
  layers.forEach(([r, c, k], i) => { const a = mesh(cut, new THREE.CircleGeometry(r, 64, Math.PI / 2, Math.PI), cutM(c, k), [0, 0, 0.002 * i], { cast: false }); const b = mesh(cut, new THREE.CircleGeometry(r, 64, Math.PI / 2, Math.PI), cutM(c, k), [0.002 * i, 0, 0], { cast: false }); b.rotation.y = -Math.PI / 2; void a; });
  noOcc(cut);
  return { g, update(t, s) {
    E.rotation.y = 3 * Math.PI / 4 + 0.15 * Math.sin((t - s.t0) * 0.3);
    return [['FROZEN SURFACE', v3(-R * 0.6, R * 0.75, 0), s.lab(0), -80, -90], ['HOT INSIDE (CORE ~5,000°C)', v3(0, 0, 0.5), s.lab(1), 160, 90]];
  } };
}

// ================================================================ 20. geothermal heat: hot water from underground warms a house (Iceland)
function geoDia() {
  const g = new THREE.Group(); backdrop(g, { c0: '#20283a', c1: '#06080c' });
  const ground = mesh(g, new THREE.BoxGeometry(14, 6, 3), new THREE.MeshStandardMaterial({ map: canvasTex(64, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5a5048'); gr.addColorStop(1, '#c8401a'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }), roughness: 0.9 }), [0, -3.5, -1.5], { cast: false });
  bar(g, 14.1, 0.2, 3.1, '#f4f8ff', [0, -0.45, -1.5], 0.3);
  const house = new THREE.Group(); house.position.set(1.5, -0.35, -1); g.add(house); { mesh(house, new THREE.BoxGeometry(3, 2, 2.4), std('#d8d0c0'), [0, 1, 0]); const roof = mesh(house, new THREE.ConeGeometry(2.4, 1.4, 4), std('#7a3a2a'), [0, 2.7, 0]); roof.rotation.y = Math.PI / 4; }
  const win = bar(house, 0.8, 0.7, 0.05, '#ffb050', [0, 1.1, 1.22], 0);
  const pipe = new THREE.CatmullRomCurve3([v3(1.5, 0.2, -0.2), v3(1.5, -1, 0.2), v3(0.5, -2.5, 0.2), v3(-1.5, -5.6, 0.2)]);
  const pm = mesh(g, new THREE.TubeGeometry(pipe, 40, 0.14, 10), std('#8a8e94', { metalness: 0.6, roughness: 0.4 }), [0, 0, 0], { cast: false }); void pm;
  const drops = Array.from({ length: 10 }, (_, i) => ({ ph: i / 10, o: ball(g, 0.13, '#ff7a3a', [0, 0, 0], 1.6) }));
  return { g, update(t, s) {
    void ground; const on = ease(t, s.t0 + 0.5, s.t0 + 1.5); win.material.emissiveIntensity = 1.6 * on;
    drops.forEach((d) => { const u = ((t - s.t0) * 0.25 + d.ph) % 1; d.o.position.copy(pipe.getPoint(1 - u)).add(v3(0, 0, 0.25)); d.o.visible = on > 0.1; });
    return [['HOT WATER FROM UNDERGROUND', v3(0.5, -2.5, 0.4), s.lab(0), -200, 40], ['ICELAND: ~9 IN 10 HOMES', v3(1.5, 2.2, -1), s.lab(1), 60, -100]];
  } };
}

// ================================================================ 21. sound needs air: rings from a speaker; take the air away and they stop
function soundDia() {
  const g = new THREE.Group(); backdrop(g, { c0: '#2a3240', c1: '#0a0c10' });
  const spk = new THREE.Group(); spk.position.set(-5, 0, 0); g.add(spk); mesh(spk, new THREE.BoxGeometry(1.6, 2.4, 1.4), std('#1a1c20'), [0, 0, 0]); const cone = mesh(spk, new THREE.CircleGeometry(0.55, 24), std('#4a4e56', { metalness: 0.4 }), [0.81, 0.2, 0], { cast: false }); cone.rotation.y = Math.PI / 2;
  const rings = Array.from({ length: 6 }, (_, i) => { const m = new THREE.MeshBasicMaterial({ color: '#9ad0ff', transparent: true, side: THREE.DoubleSide, depthWrite: false }); const r = mesh(g, new THREE.TorusGeometry(1, 0.04, 6, 64, Math.PI * 0.6), m, [0, 0, 0], { cast: false }); r.rotation.z = -Math.PI * 0.3; r.userData.ph = i / 6; return r; });
  const air = Array.from({ length: 120 }, (_, i) => { const r = mulberry(300 + i); return ball(g, 0.05, '#cfe8ff', [-3.5 + r() * 10, -3 + r() * 6, (r() - 0.5) * 2], 0.8); });
  return { g, update(t, s) {
    const off = ease(t, s.off ?? 1e9, (s.off ?? 1e9) + 1.2);
    air.forEach((a, i) => { a.material.opacity = 1 - off; a.visible = off < 0.98; a.position.x += 0; a.scale.setScalar(1 + 0.3 * Math.sin(t * 4 - a.position.x * 2) * (1 - off)); });
    rings.forEach((r) => { const u = ((t - s.t0) * 0.5 + r.userData.ph) % 1; r.position.set(-4.2, 0.2, 0); r.scale.setScalar(0.8 + u * 7); r.material.opacity = (1 - u) * (1 - off); r.visible = off < 0.98; });
    return [['SOUND TRAVELS THROUGH AIR', v3(0, 2, 0), s.lab(0), 0, -100], ['NO AIR, NO SOUND', v3(0, 0, 0), s.lab(1), 0, -100]];
  } };
}

// ================================================================ 22. rogue planets: a spiral galaxy, and dark worlds drifting with no star
function rogueDia() {
  const g = new THREE.Group();
  const r = mulberry(41), n = 9000, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const arm = i % 2, d = Math.pow(r(), 0.6) * 9, a = d * 0.55 + arm * Math.PI + (r() - 0.5) * 0.7; pos.set([Math.cos(a) * d + (r() - 0.5) * 0.5, (r() - 0.5) * 0.4 * (1 - d / 10), Math.sin(a) * d + (r() - 0.5) * 0.5], i * 3); c.set(d < 2 ? '#ffe8c0' : r() > 0.7 ? '#cfe0ff' : '#fff4e8'); col.set([c.r, c.g, c.b], i * 3); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const gal = new THREE.Points(gg, new THREE.PointsMaterial({ size: 0.06, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); gal.userData.noOcclude = true; g.add(gal);
  const core = haloSprite('rgba(255,230,190,0.9)', 'rgba(255,200,150,0)'); core.scale.setScalar(6); g.add(core); sky(g, 43, 0.12);
  const rogues = Array.from({ length: 60 }, (_, i) => { const q = mulberry(500 + i); const a = q() * 6.283, d = 1.5 + q() * 8; const o = ball(g, 0.09, '#ff6a5a', [Math.cos(a) * d, (q() - 0.5) * 0.6, Math.sin(a) * d], 1.4); o.userData.d = q(); return o; });
  return { g, update(t, s) {
    gal.rotation.y = t * 0.02; const u = ease(t, s.show ?? 1e9, (s.show ?? 1e9) + 2.5);
    rogues.forEach((o) => { o.visible = o.userData.d < u; });
    return [['OUR GALAXY', v3(0, 0.5, 0), s.lab(0), 0, -150], ['ROGUE PLANETS: MAYBE BILLIONS', v3(5, 0, 3), s.lab(1), 120, -80]];
  } };
}

// ================================================================ 23. the nearest star: 4.2 light-years; at 30 km/s that's ~42,000 years — and we're not even heading that way
function starDia() {
  const g = new THREE.Group(); sky(g, 45);
  const earth = makePlanet(0.35, 3); g.add(earth);
  const star = sunBall(g, 0.5, [9, 0, 0]); star.s.material.emissive.set('#ffcf9a');
  const ruler = trail(g, 2, '#ffd23a', 0.8); ruler.set((u) => v3(lerp(-9, 9, u), -0.9, 0));
  const path = trail(g, 2, '#9ad0ff', 0.7);
  return { g, update(t, s) {
    const u = ease(t, s.t0 + 0.5, s.t0 + (s.dur ?? 4)), miss = ease(t, s.miss ?? 1e9, (s.miss ?? 1e9) + 2);
    const end = v3(9, 0, 0).lerp(v3(7, 0, 5.5), miss), p = v3(-9, 0, 0).lerp(end, u * (1 - miss * 0.0)); earth.position.copy(p); earth.rotation.y = t;
    path.set((k) => v3(-9, 0, 0).lerp(p, k));
    const yrs = Math.round(u * 42) * 1000;
    return [['NEAREST STAR: ~4.2 LIGHT-YEARS', v3(9, 0.5, 0), s.lab(0), -60, -110], [`${yrs.toLocaleString('en-US')} YEARS`, p.clone(), s.lab(1), 0, 100], ['NOT EVEN HEADING THAT WAY', p.clone(), s.lab(2), 0, -100]];
  } };
}

// ================================================================ 24. the Sun's fuel: about halfway through, ~5 billion years left
function fuelDia() {
  const g = new THREE.Group(); sky(g, 47);
  const sun = sunBall(g, 3, [-2, 0, 0]);
  const frame = mesh(g, new THREE.BoxGeometry(1.2, 6.2, 0.6), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.18 }), [4.5, 0, 0], { cast: false }); noOcc(frame);
  const lvl = bar(g, 0.9, 6, 0.4, '#ffd23a', [4.5, 0, 0], 0.9);
  return { g, update(t, s) {
    sun.fade(1); sun.s.rotation.y = t * 0.1;
    const k = lerp(1, 0.5, ease(t, s.t0 + 0.4, s.t0 + 2)); lvl.scale.y = k; lvl.position.y = -3 + 3 * k;
    return [['THE SUN\'S FUEL: ~HALF LEFT', v3(4.5, 3.1, 0), s.lab(0), 0, -80], ['~5 BILLION YEARS', v3(4.5, 0, 0), s.lab(1), 140, 0]];
  } };
}

export function buildSunExplain(parent) {
  const F = { trip: tripDia, walk: walkDia, mass: massDia, grav: gravDia, planets: planetsDia, voyager: voyagerDia, ghost: ghostDia, spin: spinDia, heat: heatDia, bath: bathDia, wind: windDia, leaf: leafDia, thermo: thermoDia, cloud: cloudDia, chain: chainDia, o2: o2Dia, mine: mineDia, ocean: oceanDia, core: coreDia, geo: geoDia, sound: soundDia, rogue: rogueDia, star: starDia, fuel: fuelDia };
  const D = {}; for (const k of NAMES) { D[k] = F[k](); D[k].g.position.set(DX[k], 0, 0); parent.add(D[k].g); }
  void makeMoonBall;
  return D;
}
