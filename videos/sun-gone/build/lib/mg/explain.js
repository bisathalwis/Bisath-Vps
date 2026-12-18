// Explainer cutaways for the Moon video (the W set, one diagram per idea, each at its own x). Same contract as
// lib/eg/explain.js: { g, update(t, s) -> labels [[text, localPos, alpha, dx, dy]] }, s = shot state + s.t0 + s.lab(i).
// Pure functions of t (no per-frame randomness: house rule §11). Scales are exaggerated where the real ones would be
// invisible, and the shot's tags say so.
import * as THREE from 'three';
import { v3, clamp, smooth, lerp, ramp, mesh, std, mulberry, canvasTex, noiseTex } from '../core.js';
import { makePlanet } from '../realworld.js';
import { makeMoonBall, haloSprite } from './props.js';

export const DX = { light: 0, bary: 120, tides: 240, mix: 360, lions: 480, plank: 600, phases: 720, cues: 840, eclipse: 960, laser: 1080, shield: 1200, craters: 1320, ice: 1440, brake: 1560, fossil: 1680, seasons: 1800, gyro: 1920, mars: 2040, impact: 2160 };

const ease = (t, a, b) => smooth(ramp(t, a, b));
const glowM = (c, k = 2) => new THREE.MeshStandardMaterial({ color: '#000', emissive: c, emissiveIntensity: k, roughness: 0.4 });
const clear = (c, o = 0.35) => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, roughness: 0.15, side: THREE.DoubleSide });
const basic = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1, toneMapped: false });
const noOcc = (o) => { o.traverse((c) => { c.userData.noOcclude = true; }); return o; };
const blot = (c0, c1) => canvasTex(256, 256, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; x.fillRect(0, 0, w, h); });
function backdrop(parent, { w = 80, h = 46, z = -16, c0 = '#2a3446', c1 = '#0c0f16' } = {}) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: blot(c0, c1), depthWrite: false, fog: false })); m.position.set(0, 0, z); m.userData.noOcclude = true; parent.add(m); return m; }
function sky(parent, seed = 3) {   // a small star sphere sized for a diagram (points about 0.12 units at 70-90 units away)
  const r = mulberry(seed), n = 1600, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * 6.283, d = 70 + r() * 20, q = Math.sqrt(1 - u * u); pos.set([Math.cos(a) * q * d, u * d, Math.sin(a) * q * d], i * 3); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(gg, new THREE.PointsMaterial({ size: 0.16, color: '#e8eeff', sizeAttenuation: true, toneMapped: false })); p.userData.noOcclude = true; parent.add(p); return p;
}
const sunBall = (parent, r, pos) => { const s = mesh(parent, new THREE.SphereGeometry(r, 32, 20), glowM('#ffd890', 3), pos, { cast: false }); const h = haloSprite('rgba(255,220,150,0.8)', 'rgba(255,200,120,0)'); h.position.set(...pos); h.scale.setScalar(r * 7); parent.add(h); noOcc(s); return { s, h }; };
// a dashed ring of dots (an orbit path)
function dotRing(parent, R, n = 140, color = '#8aa0c0', r = 0.03) { const im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 6, 4), basic(color), n); const M = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const a = i / n * 6.283; M.makeTranslation(Math.cos(a) * R, 0, Math.sin(a) * R); im.setMatrixAt(i, M); } im.userData.noOcclude = true; parent.add(im); return im; }
// a line whose points are set every frame
function trail(parent, n, color, o = 0.9) { const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const l = new THREE.Line(gg, new THREE.LineBasicMaterial({ color, transparent: true, opacity: o })); l.userData.noOcclude = true; l.frustumCulled = false; parent.add(l); return { l, set(fn) { const p = gg.attributes.position; for (let i = 0; i < n; i++) { const q = fn(i / (n - 1)); p.setXYZ(i, q.x, q.y, q.z); } p.needsUpdate = true; } }; }
// an arrow (shaft + head) along +x, length L
function arrow(parent, L, color, r = 0.05) { const g = new THREE.Group(); const m = glowM(color, 1.2); m.transparent = true; const sh = mesh(g, new THREE.CylinderGeometry(r, r, L - r * 5, 10), m, [(L - r * 5) / 2, 0, 0], { cast: false }); sh.rotation.z = Math.PI / 2; const hd = mesh(g, new THREE.ConeGeometry(r * 2.6, r * 5, 14), m, [L - r * 2.5, 0, 0], { cast: false }); hd.rotation.z = -Math.PI / 2; parent.add(g); noOcc(g); g.userData.m = m; return g; }
// a Moon-phase icon (a sprite): ph 0 new, 0.5 full
function phaseSprite(ph) { const tex = canvasTex(128, 128, (x, w, h) => { const r = 54, c = w / 2; x.fillStyle = '#20242c'; x.beginPath(); x.arc(c, c, r, 0, 6.29); x.fill(); x.fillStyle = '#f2ecd6'; const k = Math.cos(ph * 6.283); x.beginPath(); if (ph < 0.5) { x.arc(c, c, r, -Math.PI / 2, Math.PI / 2); x.ellipse(c, c, r * Math.abs(k), r, 0, Math.PI / 2, -Math.PI / 2, k < 0); } else { x.arc(c, c, r, Math.PI / 2, -Math.PI / 2); x.ellipse(c, c, r * Math.abs(k), r, 0, -Math.PI / 2, Math.PI / 2, k < 0); } x.fill(); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); s.userData.noOcclude = true; s.userData.noDepth = true; return s; }

// ================================================================ 1. moonlight takes 1.3 s to reach Earth
function lightDia() {
  const g = new THREE.Group(); sky(g, 5);
  const earth = makePlanet(1.4, 3); earth.position.set(-6.5, 0, 0); g.add(earth);
  const moon = makeMoonBall(0.4, { glow: 0.15 }); moon.position.set(6.5, 0, 0); g.add(moon);
  const beamM = glowM('#fff2c8', 2.2); beamM.transparent = true;
  const N = 6, pk = Array.from({ length: N }, () => { const m = mesh(g, new THREE.CylinderGeometry(0.06, 0.06, 1.4, 10), beamM, [0, 0, 0], { cast: false }); m.rotation.z = Math.PI / 2; m.userData.noOcclude = true; return m; });
  const path = trail(g, 2, '#6a7488', 0.5); path.set((u) => v3(lerp(6.1, -5.1, u), 0, 0));
  const T = 1.3, x0 = 6.1, x1 = -5.1, EM = 0.42;   // each packet takes T seconds (real time); a new one every EM s
  return { g, update(t, s) {
    earth.rotation.y = t * 0.05; const cut = s.cut ?? 1e9;
    moon.material.opacity = 1 - ease(t, cut, cut + 0.5);
    let lead = null;
    pk.forEach((m, i) => { const k0 = Math.floor((t - s.t0) / EM) - i, born = s.t0 + k0 * EM, age = t - born, on = k0 >= 0 && born < cut && age >= 0 && age <= T; m.visible = on; if (!on) return; m.position.set(lerp(x0, x1, age / T), 0, 0); if (!lead || age > lead.age) lead = { age, x: m.position.x }; });
    const clock = lead ? (lead.age).toFixed(1) + ' S' : '1.3 S';
    return [['384,400 KM', v3(0, 0.15, 0), s.lab(0), 0, -150], [clock, v3(lead ? lead.x : 0, 0.1, 0), s.lab(1), 0, 110], ['THE MOON WE SEE IS 1.3 S OLD', v3(6.5, 0.4, 0), s.lab(2), -80, -130], ['LAST LIGHT', v3(lead ? lead.x : -5, 0.1, 0), s.lab(3), 0, -110]];
  } };
}

// ================================================================ 2. the balance point (barycentre): Earth makes a small loop; no Moon, no loop
function baryDia() {
  const g = new THREE.Group(); sky(g, 7);
  const RE = 1.6, D = 9, BC = 0.73 * RE;   // the balance point sits ~4,700 km from Earth's centre: 0.73 of Earth's radius
  const earth = makePlanet(RE, 3); g.add(earth);
  const moon = makeMoonBall(0.44, { glow: 0.1 }); g.add(moon);
  const cross = new THREE.Group(); g.add(cross); for (const a of [0.785, -0.785]) { const b = mesh(cross, new THREE.BoxGeometry(0.7, 0.08, 0.08), basic('#ff4a5a'), [0, 0, 0], { cast: false }); b.rotation.y = a; } noOcc(cross);
  const rod = trail(g, 2, '#c8d0e0', 0.35);
  const tr = trail(g, 260, '#ffd23a', 0.95);
  const W = 0.9, VX = 0.0;   // swing speed (rad/s); the pair drifts slowly along x so Earth's path shows its wiggle
  const st = (x, s) => { const gone = s.gone ?? 1e9, a = W * (Math.min(x, gone) - s.t0); const c = v3(-BC * Math.cos(a), 0, -BC * Math.sin(a)); const drift = v3((x - s.t0) * (s.drift ?? VX), 0, 0); if (x > gone) c.add(v3(BC * W * Math.sin(W * (gone - s.t0)), 0, -BC * W * Math.cos(W * (gone - s.t0))).multiplyScalar(x - gone)); return { e: c.add(drift), m: v3((D - BC) * Math.cos(a), 0, (D - BC) * Math.sin(a)).add(drift), b: drift.clone() }; };
  return { g, update(t, s) {
    const p = st(t, s); earth.position.copy(p.e); earth.rotation.y = t * 0.3; moon.position.copy(p.m); cross.position.copy(p.b).add(v3(0, RE + 0.25, 0));
    const fade = ease(t, s.gone ?? 1e9, (s.gone ?? 1e9) + 0.6); moon.material.opacity = 1 - fade; moon.visible = fade < 0.99;
    rod.set((u) => p.e.clone().lerp(p.m, u)); rod.l.material.opacity = 0.35 * (1 - fade);
    tr.set((u) => { const q = st(Math.max(s.t0, t - u * 7), s).e; return q.add(v3(0, RE + 0.05, 0)); });
    const pin = cross.position.clone();
    return [['BALANCE POINT', pin, s.lab(0), 70, -120], ['~4,700 KM FROM EARTH\'S CENTRE', pin, s.lab(1), -60, 140], ['EARTH\'S LITTLE LOOP', p.e.clone().add(v3(0, RE, 0)), s.lab(2), -140, -150], ['NO MOON: NO LOOP', p.e.clone().add(v3(0, RE, 0)), s.lab(3), 100, -150]];
  } };
}

// ================================================================ 3. tides: two bulges (Moon), smaller ones (Sun), spring tides when they line up
function tidesDia() {
  const g = new THREE.Group(); sky(g, 9);
  const R = 2.2, earth = makePlanet(R, 5); g.add(earth);
  const bulgeM = new THREE.MeshPhysicalMaterial({ color: '#3a8ad8', transparent: true, opacity: 0.5, roughness: 0.1, clearcoat: 1, depthWrite: false });
  const bulge = mesh(g, new THREE.SphereGeometry(R * 1.01, 64, 40), bulgeM, [0, 0, 0], { cast: false }); bulge.userData.noOcclude = true;
  const moon = makeMoonBall(0.5, { glow: 0.15 }); moon.position.set(9, 0, 0); g.add(moon);
  const sun = sunBall(g, 1.3, [-16, 0, 0]);
  const dot = mesh(g, new THREE.SphereGeometry(0.12, 14, 10), basic('#ffd23a'), [0, 0, 0], { cast: false }); dot.userData.noOcclude = true;
  // a tide gauge: a glass tube whose water follows the coast dot
  const gauge = new THREE.Group(); gauge.position.set(5.2, -1.6, 3.2); g.add(gauge); mesh(gauge, new THREE.CylinderGeometry(0.28, 0.28, 3, 20, 1, true), clear('#d8e4f0', 0.25), [0, 1.5, 0], { cast: false });
  const gw = mesh(gauge, new THREE.CylinderGeometry(0.25, 0.25, 1, 20), new THREE.MeshPhysicalMaterial({ color: '#3a8ad8', roughness: 0.1, clearcoat: 1 }), [0, 0.5, 0], { cast: false }); gw.geometry.translate(0, 0.5, 0); gw.position.y = 0; noOcc(gauge);
  const pullA = arrow(g, 1.4, '#ff6a5a'), pullB = arrow(g, 0.8, '#ff6a5a');
  return { g, update(t, s) {
    const spin = (t - s.t0) * (s.spin ?? 0.5), mk = s.mk ?? 1, sk = s.sk ?? 0, sa = s.sunAng ?? Math.PI / 2;
    earth.rotation.y = spin;
    moon.material.opacity = mk; moon.visible = mk > 0.01;
    const sp = v3(-Math.cos(sa) * 16, 0, Math.sin(sa) * 16); sun.s.position.copy(sp); sun.h.position.copy(sp); sun.s.visible = sun.h.visible = sk > 0.01; sun.h.material.opacity = sk;
    // the water shell: the Moon stretches it along x, the Sun along its own line (~46 % as much)
    const am = 0.42 * mk, as = 0.42 * 0.46 * sk;
    const pos = bulge.geometry.attributes.position, base = bulge.geometry.userData.base || (bulge.geometry.userData.base = pos.array.slice()), sd = sp.clone().normalize();
    for (let i = 0; i < pos.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2]; const n = v3(x, y, z).normalize(); const cm = n.x, cs = n.dot(sd); const h = R * 1.01 + am * (1.5 * cm * cm - 0.5) + as * (1.5 * cs * cs - 0.5) + 0.06; pos.setXYZ(i, n.x * h, n.y * h, n.z * h); }
    pos.needsUpdate = true; bulge.geometry.computeVertexNormals();
    const da = spin + 0.6, dn = v3(Math.cos(da), 0, -Math.sin(da)); const cm = dn.x, cs = dn.dot(sd); const level = am * (1.5 * cm * cm - 0.5) + as * (1.5 * cs * cs - 0.5);
    dot.position.copy(dn).multiplyScalar(R + 0.1 + Math.max(0, level));
    gw.scale.y = clamp(1.4 + level * 3.2, 0.05, 2.9); gauge.visible = (s.gauge ?? 0) > 0;
    pullA.position.set(R + 0.6, 0, 0); pullA.scale.setScalar(mk * (s.arrows ?? 0) + 1e-3); pullB.position.set(-R - 0.5, 0, 0); pullB.rotation.y = Math.PI; pullB.scale.setScalar(mk * (s.arrows ?? 0) + 1e-3);
    pullB.position.x = -R - 0.4; pullB.rotation.y = 0; pullB.position.x = -R - 1.2;
    return [['PULLS HARDER', v3(R + 1.2, 0.2, 0), s.lab(0), 40, -120], ['PULLS WEAKER', v3(-R - 0.8, 0.2, 0), s.lab(1), -40, -120], [level > 0.12 ? 'HIGH TIDE' : 'LOW TIDE', dot.position.clone(), s.lab(2), 0, -110], ['THE SUN: ~46% OF THE MOON\'S PULL', sp.clone().multiplyScalar(0.22), s.lab(3), 0, -140], ['SPRING TIDE: THEY PULL TOGETHER', v3(-R - 0.4, 0.4, 0), s.lab(4), -60, -150], ['TWO HIGH TIDES A DAY', gauge.position.clone().add(v3(0, 3.2, 0)), s.lab(5), 0, -70]];
  } };
}

// ================================================================ 4. tides stir the deep ocean (a cross-section with slow overturning loops)
function mixDia() {
  const g = new THREE.Group(); backdrop(g, { c0: '#1a3a5a', c1: '#061424' });
  const sea = mesh(g, new THREE.PlaneGeometry(16, 7), new THREE.MeshBasicMaterial({ map: canvasTex(32, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a8ac0'); gr.addColorStop(0.3, '#1e5a8a'); gr.addColorStop(1, '#081e38'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }), depthWrite: false }), [0, 0, -0.5], { cast: false }); sea.userData.noOcclude = true;
  const floorG = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-8, -3.5), ...Array.from({ length: 33 }, (_, i) => new THREE.Vector2(-8 + i * 0.5, -3.1 + 0.35 * Math.sin(i * 0.9) + 0.2 * Math.sin(i * 2.3))), new THREE.Vector2(8, -3.5)]));
  mesh(g, floorG, std('#5a4a38', { roughness: 1 }), [0, 0, -0.3], { cast: false });
  const surf = mesh(g, new THREE.PlaneGeometry(16, 0.08), basic('#cfe8ff'), [0, 3.5, -0.2], { cast: false }); surf.userData.noOcclude = true;
  // two loops; particles are coloured by depth (warm near the top, cold at the bottom)
  const loops = [[-3.8, 0, 3.3, 2.6, 1], [3.8, 0, 3.3, 2.6, -1]];
  const N = 90, M = new THREE.Matrix4(), col = new THREE.Color(), warm = new THREE.Color('#ff7a4a'), cold = new THREE.Color('#5ac8ff');
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }), N * 2); im.userData.noOcclude = true; g.add(im);
  const tide = arrow(g, 3, '#ffffff', 0.07); tide.position.set(-1.5, 4.2, 0);
  return { g, update(t, s) {
    const k0 = s.speed0 ?? 1, k1 = s.speed1 ?? k0, slow = s.slowAt ?? 1e9;
    const ph = 0.06 * ((Math.min(t, slow) - s.t0) * k0 + Math.max(0, t - slow) * k1);
    loops.forEach(([cx, cy, rx, ry, dir], L) => { for (let i = 0; i < N; i++) { const a = dir * (ph * 6.283 + i / N * 6.283); const x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a); M.makeTranslation(x, y, 0.1); im.setMatrixAt(L * N + i, M); im.setColorAt(L * N + i, col.copy(cold).lerp(warm, clamp((y + ry) / (2 * ry), 0, 1))); } });
    im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
    tide.position.x = -1.5 + 0.6 * Math.sin((t - s.t0) * 0.8);
    return [['TIDES STIR THE WATER', v3(0, 4.3, 0), s.lab(0), 0, -60], ['WARM WATER MIXED DOWN', v3(-3.8 + 3.3, 0, 0), s.lab(1), 150, -40], ['COLD WATER UP', v3(-3.8 - 3.3, -0.3, 0), s.lab(2), -60, 90], ['HOW MUCH WOULD CHANGE? UNKNOWN', v3(3.8, 0, 0), s.lab(3), 0, -170]];
  } };
}

// ================================================================ 5. lions: a month of nights, attacks by Moon phase (after full Moon: dark early evenings)
function lionsDia() {
  const g = new THREE.Group(); backdrop(g, { c0: '#3a3428', c1: '#120f0a' });
  const N = 30, icons = [], bars = [];
  // relative attack rates by day of the lunar cycle (shape of Packer et al. 2011: 2–4x higher in the ~10 days after full Moon)
  const rate = (d) => d >= 15 && d <= 25 ? 0.75 + 0.25 * Math.sin((d - 15) / 10 * Math.PI) : d >= 5 && d < 15 ? 0.25 : 0.4;
  for (let d = 0; d < N; d++) { const x = -7.25 + d * 0.5; const s = phaseSprite((d / 29.5) % 1); s.position.set(x, 2.6, 0); s.scale.setScalar(0.42); g.add(s); icons.push(s);
    const b = mesh(g, new THREE.BoxGeometry(0.36, 1, 0.36), std(d >= 15 && d <= 25 ? '#e8503a' : '#c8a860', { roughness: 0.6 }), [x, -2.5, 0]); b.geometry.translate(0, 0.5, 0); bars.push([b, rate(d)]); }
  mesh(g, new THREE.BoxGeometry(15.4, 0.05, 0.4), std('#d8d0c0'), [0, -2.52, 0]);
  return { g, update(t, s) {
    bars.forEach(([b, r], d) => { const k = ease(t, (s.grow ?? s.t0) + d * 0.05, (s.grow ?? s.t0) + d * 0.05 + 0.6); b.scale.y = Math.max(0.001, r * 4.2 * k); });
    return [['FULL MOON', v3(0.25, 2.9, 0), s.lab(0), 0, -70], ['BRIGHT EVENINGS', v3(-3, -1.4, 0), s.lab(1), 0, -140], ['DARK EVENINGS: 2–4× MORE ATTACKS', v3(2.75, 1.0, 0), s.lab(2), 40, -150]];
  } };
}

// ================================================================ 6. zooplankton rise to the moonlit surface at night
function plankDia() {
  const g = new THREE.Group(); backdrop(g, { c0: '#0e2a48', c1: '#02060c' });
  mesh(g, new THREE.PlaneGeometry(14, 9), new THREE.MeshBasicMaterial({ map: canvasTex(32, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a4a7a'); gr.addColorStop(1, '#020a16'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }), depthWrite: false }), [0, 0, -0.6], { cast: false }).userData.noOcclude = true;
  const surf = mesh(g, new THREE.PlaneGeometry(14, 0.06), basic('#cfe8ff'), [0, 4.5, -0.3], { cast: false }); surf.userData.noOcclude = true;
  const mg = haloSprite('rgba(210,225,255,0.9)', 'rgba(210,225,255,0)'); mg.position.set(2.5, 6.2, -0.4); mg.scale.setScalar(5); g.add(mg);
  const moon = makeMoonBall(0.45, { glow: 1.2 }); moon.position.set(2.5, 6.2, -0.5); g.add(moon);
  const N = 700, r = mulberry(31), P = Array.from({ length: N }, () => [(r() - 0.5) * 12, r(), r() * 6.28, 0.6 + r() * 0.8]);
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshBasicMaterial({ color: '#b8f0ff', toneMapped: false }), N); im.userData.noOcclude = true; g.add(im); const M = new THREE.Matrix4();
  return { g, update(t, s) {
    const rise = ease(t, s.t0 + 0.4, s.t0 + 4.5), lost = ease(t, s.lostAt ?? 1e9, (s.lostAt ?? 1e9) + 2), mk = 1 - lost;
    moon.material.opacity = mk; mg.material.opacity = mk;
    P.forEach(([x, y0, ph, sp], i) => { const deep = -4 + y0 * 2.2, top = 3.4 + y0 * 0.9; const mill = -0.4 + y0 * 5; const y = lerp(lerp(deep, top, rise), mill, lost) + 0.12 * Math.sin(t * sp + ph); M.makeTranslation(x + 0.15 * Math.sin(t * 0.5 * sp + ph), y, 0); im.setMatrixAt(i, M); });
    im.instanceMatrix.needsUpdate = true;
    return [['ZOOPLANKTON', v3(-3, 3.6, 0), s.lab(0), -60, -100], ['RISE TO FEED AT NIGHT', v3(3, 2, 0), s.lab(1), 140, 40], ['ARCTIC WINTER: THEY FOLLOW THE MOONLIGHT', v3(2.5, 5.6, 0), s.lab(2), -120, 60]];
  } };
}

// ================================================================ 7. the Moon's phases: one cycle ~29.5 days, then they fade away one by one
function phasesDia() {
  const g = new THREE.Group(); backdrop(g, { c0: '#28304a', c1: '#0a0c14' });
  const earth = makePlanet(0.9, 4); g.add(earth);
  const sp = Array.from({ length: 8 }, (_, i) => { const s = phaseSprite(i / 8); const a = Math.PI / 2 - i / 8 * 6.283; s.position.set(Math.cos(a) * 3.6, Math.sin(a) * 3.6, 0); s.scale.setScalar(1.25); g.add(s); return s; });
  const ring = trail(g, 120, '#8a98b8', 0.5); ring.set((u) => v3(Math.cos(u * 6.283) * 3.6, Math.sin(u * 6.283) * 3.6, -0.05));
  return { g, update(t, s) {
    earth.rotation.y = t * 0.2;
    sp.forEach((x, i) => { const a = ease(t, s.t0 + 0.2 + i * 0.25, s.t0 + 0.6 + i * 0.25) * (1 - ease(t, (s.fade ?? 1e9) + i * 0.35, (s.fade ?? 1e9) + i * 0.35 + 0.5)); x.material.opacity = a; x.visible = a > 0.01; });
    return [['29.5 DAYS', v3(0, -1.4, 0), s.lab(0), 0, 40], ['NEW MOON', sp[0].position.clone(), s.lab(1), 0, -80], ['FULL MOON', sp[4].position.clone(), s.lab(2), 0, 80]];
  } };
}

// ================================================================ 8. coral spawning cues: moonlight + water temperature
function cuesDia() {
  const g = new THREE.Group(); backdrop(g, { c0: '#0e4a6a', c1: '#031420' });
  const coral = new THREE.Group(); g.add(coral); const cm = std('#e87aa0', { roughness: 0.7 });
  const br = (p, dir, len, rad, depth) => { const e = p.clone().addScaledVector(dir, len); const c = mesh(coral, new THREE.CylinderGeometry(rad * 0.7, rad, len, 8), cm, [(p.x + e.x) / 2, (p.y + e.y) / 2, (p.z + e.z) / 2]); c.quaternion.setFromUnitVectors(v3(0, 1, 0), dir); if (depth > 0) for (const k of [-1, 1]) br(e, dir.clone().add(v3(k * 0.5, 0.3, k * 0.2)).normalize(), len * 0.78, rad * 0.75, depth - 1); };
  br(v3(0, -2.4, 0), v3(0, 1, 0), 1.2, 0.22, 4);
  const moon = makeMoonBall(0.6, { glow: 1.1 }); moon.position.set(-5.2, 3, 0); g.add(moon);
  const th = new THREE.Group(); th.position.set(5.2, 1.4, 0); g.add(th); mesh(th, new THREE.CylinderGeometry(0.14, 0.14, 3, 16), clear('#e8eef4', 0.4), [0, 0, 0], { cast: false }); mesh(th, new THREE.SphereGeometry(0.3, 16, 12), glowM('#ff4a3a', 1.2), [0, -1.6, 0], { cast: false }); const merc = mesh(th, new THREE.CylinderGeometry(0.07, 0.07, 1, 10), glowM('#ff4a3a', 1.2), [0, -1.5, 0], { cast: false }); merc.geometry.translate(0, 0.5, 0); noOcc(th);
  const aL = arrow(g, 3.6, '#cfe0ff'), aR = arrow(g, 3.6, '#ff8a6a'); aL.position.set(-4.4, 2.3, 0); aL.rotation.z = -0.55; aR.position.set(4.6, 0.6, 0); aR.rotation.z = Math.PI + 0.25;
  const bund = Array.from({ length: 40 }, (_, i) => { const m = mesh(g, new THREE.SphereGeometry(0.06, 8, 6), glowM('#ff9ab8', 0.8), [0, 0, 0], { cast: false }); m.userData.noOcclude = true; return m; });
  return { g, update(t, s) {
    aL.scale.setScalar(ease(t, s.a0 ?? s.t0, (s.a0 ?? s.t0) + 0.5) + 1e-3); aR.scale.setScalar(ease(t, s.a1 ?? s.t0, (s.a1 ?? s.t0) + 0.5) + 1e-3);
    merc.scale.y = 1.3 + 0.6 * ease(t, s.a1 ?? s.t0, (s.a1 ?? s.t0) + 1.5);
    const sp = s.spawn ?? 1e9; bund.forEach((b, i) => { const a = t - sp - (i % 8) * 0.06; b.visible = a > 0; if (a > 0) b.position.set(0.9 * Math.sin(i * 2.4) * (0.6 + 0.3 * a), 1.6 + a * 0.9 + 0.3 * Math.sin(i * 1.7), 0.5 * Math.cos(i * 2.4)); });
    return [['MOONLIGHT', moon.position.clone(), s.lab(0), 0, -100], ['WATER TEMPERATURE', th.position.clone().add(v3(0, 1.5, 0)), s.lab(1), 0, -70], ['IN SYNC: SPAWN!', v3(0, 2.2, 0), s.lab(2), 0, -140]];
  } };
}

// ================================================================ 9. a total solar eclipse: Sun, Moon and Earth in a line, the shadow sweeps
function eclipseDia() {
  const g = new THREE.Group(); sky(g, 13);
  const sun = sunBall(g, 2.4, [-13, 0, 0]);
  const earth = makePlanet(1.8, 3); earth.position.set(6.5, 0, 0); g.add(earth);
  const moon = makeMoonBall(0.45); g.add(moon);
  const coneM = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.0, depthWrite: false });
  const cone = mesh(g, new THREE.ConeGeometry(0.42, 1, 24, 1, true), coneM, [0, 0, 0], { cast: false }); cone.rotation.z = Math.PI / 2; cone.userData.noOcclude = true;
  const spot = mesh(g, new THREE.CircleGeometry(0.22, 24), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.85, depthWrite: false }), [0, 0, 0], { cast: false }); spot.userData.noOcclude = true;
  return { g, update(t, s) {
    earth.rotation.y = t * 0.05; void sun;
    const u = ease(t, s.t0 + 0.3, s.t0 + 3.4), mz = lerp(3.2, -1.2, u), mx = 1.2; moon.position.set(mx, 0, mz);
    const al = clamp(1 - Math.abs(mz) / 0.7, 0, 1); coneM.opacity = 0.45 * al;
    const L = 6.5 - 1.8 - mx; cone.scale.set(1, L, 1); cone.position.set(mx + L / 2, 0, mz * 0.6);
    const n = v3(-1, 0, mz * 0.25).normalize(); spot.position.copy(earth.position).addScaledVector(n, 1.81); spot.lookAt(spot.position.clone().add(n)); spot.material.opacity = 0.85 * al; spot.visible = al > 0.01;
    return [['SUN', v3(-13, 2.6, 0), s.lab(0), 0, -60], ['MOON', moon.position.clone().add(v3(0, 0.5, 0)), s.lab(1), 0, -90], ['EARTH', v3(6.5, 1.9, 0), s.lab(2), 0, -60], ['TOTAL ECLIPSE HERE', spot.position.clone(), s.lab(3), 120, 110]];
  } };
}

// ================================================================ 10. laser ranging: a pulse to the reflectors and back; the Moon drifts ~3.8 cm a year
function laserDia() {
  const g = new THREE.Group(); sky(g, 17);
  const earth = makePlanet(1.5, 3); earth.position.set(-7, 0, 0); g.add(earth);
  const moon = makeMoonBall(0.45); g.add(moon);
  const pulse = mesh(g, new THREE.CylinderGeometry(0.05, 0.05, 1.1, 10), glowM('#3aff7a', 3), [0, 0, 0], { cast: false }); pulse.rotation.z = Math.PI / 2; pulse.userData.noOcclude = true;
  const beam = trail(g, 2, '#3aff7a', 0.35);
  const ruler = new THREE.Group(); g.add(ruler); const rm = mesh(ruler, new THREE.BoxGeometry(1, 0.06, 0.06), basic('#ffd23a'), [0.5, 0, 0], { cast: false }); for (const x of [0, 1]) mesh(ruler, new THREE.BoxGeometry(0.05, 0.35, 0.05), basic('#ffd23a'), [x, 0, 0], { cast: false }); noOcc(ruler);
  return { g, update(t, s) {
    earth.rotation.y = t * 0.08;
    const drift = 1.6 * ease(t, s.drift ?? 1e9, (s.drift ?? 1e9) + 3), mx = 6 + drift; moon.position.set(mx, 0, 0);
    const gone = ease(t, s.gone ?? 1e9, (s.gone ?? 1e9) + 0.8); moon.material.opacity = 1 - gone; moon.visible = gone < 0.99;
    // a pulse every 2.4 s: out to the Moon, back to Earth (or, with no Moon, on into space)
    const P = 2.4, a = ((t - s.t0) % P) / P, x0 = -5.4, x1 = mx - 0.45;
    let x; if (gone > 0.5) x = lerp(x0, x1 + 14, a); else x = a < 0.5 ? lerp(x0, x1, a / 0.5) : lerp(x1, x0, (a - 0.5) / 0.5);
    pulse.position.set(x, 0.0, 0); beam.set((u) => v3(lerp(x0, gone > 0.5 ? x1 + 14 : x1, u), 0, 0)); beam.l.material.opacity = 0.25;
    ruler.position.set(6, -0.9, 0); ruler.scale.set(Math.max(0.001, drift), 1, 1); ruler.visible = drift > 0.01;
    return [['LASER FROM EARTH', v3(-5.2, 0.2, 0), s.lab(0), 0, -110], ['APOLLO REFLECTORS', v3(mx - 0.4, 0.2, 0), s.lab(1), -60, -120], ['~3.8 CM A YEAR (EXAGGERATED)', v3(6 + drift / 2, -0.9, 0), s.lab(2), 0, 90], ['NOTHING TO BOUNCE OFF', v3(mx + 2, 0.1, 0), s.lab(3), 0, -110]];
  } };
}

// ================================================================ 11. the "shield" myth: a shield on the Moon swats rocks; really, almost all rocks miss the Moon
function shieldDia() {
  const g = new THREE.Group(); sky(g, 19);
  const earth = makePlanet(2, 3); earth.position.set(-5, 0, 0); g.add(earth);
  const moon = makeMoonBall(0.55); moon.position.set(3.2, 0.6, 1.2); g.add(moon);
  const halves = [0, 1].map((k) => { const h = mesh(g, new THREE.CylinderGeometry(0.75, 0.75, 0.08, 24, 1, false, k * Math.PI, Math.PI), std('#c8ccd4', { metalness: 0.8, roughness: 0.25 }), [0, 0, 0], { cast: false }); h.userData.noOcclude = true; return h; });
  const N = 60, r = mulberry(41), R = Array.from({ length: N }, (_, i) => ({ y: (r() - 0.5) * 6, z: (r() - 0.5) * 6, d: r() * 3, sp: 2.6 + r() * 1.6, hit: i === 7 }));
  const im = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.09, 0), std('#8a7a6a', { roughness: 1 }), N); im.userData.noOcclude = true; g.add(im); const M = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  const paths = trail(g, 2, '#ff8a6a', 0);
  return { g, update(t, s) {
    earth.rotation.y = t * 0.05;
    const cr = s.crack ?? 1e9, fall = Math.max(0, t - cr);
    halves.forEach((h, k) => { h.position.set(4.1, 0.6 - 0.9 * fall * fall * 0.5 * (fall > 0 ? 1 : 0), 1.2 + (k ? 1 : -1) * 0.12 * Math.min(1, fall * 3)); h.rotation.set(0, 0, Math.PI / 2 + (k ? 1 : -1) * 0.5 * Math.min(1, fall)); });
    const swat = (s.mode ?? 'myth') === 'myth';
    R.forEach((q, i) => { const a = ((t - s.t0) * 0.35 + q.d / 3) % 1; let p;
      if (swat) { const z0 = q.z * 0.15 + 1.2, y0 = q.y * 0.15 + 0.6; if (a < 0.5) p = v3(lerp(14, 4.2, a / 0.5), y0, z0); else p = v3(4.2 + (a - 0.5) * 8, y0 + (q.y > 0 ? 1 : -1) * (a - 0.5) * 10, z0 + (a - 0.5) * 4); if (i % 3) { M.copy(Z); im.setMatrixAt(i, Z); return; } }
      else if (q.hit) p = v3(lerp(14, 3.5, a), lerp(0.4, 0.6, a), lerp(1.6, 1.2, a));
      else p = v3(lerp(14, -3.2, a), lerp(q.y, q.y * 0.3, a), lerp(q.z, q.z * 0.3, a));
      M.makeTranslation(p.x, p.y, p.z); im.setMatrixAt(i, M); });
    im.instanceMatrix.needsUpdate = true; void paths;
    return [['THE MOON AS A SHIELD?', moon.position.clone().add(v3(0, 0.6, 0)), s.lab(0), 0, -120], ['TINY IN THE SKY', moon.position.clone(), s.lab(1), 80, -120], ['ALMOST ALL ROCKS MISS IT', v3(6, 1.5, 0), s.lab(2), 0, -150]];
  } };
}

// ================================================================ 12. craters: Earth's air burns rocks up; the airless Moon keeps every scar
function cratersDia() {
  const g = new THREE.Group(); sky(g, 23);
  // whole bodies, side by side: Earth (with its air) and the airless Moon
  const earth = makePlanet(4, 3); earth.position.set(-6, 0, 0); g.add(earth);
  const air = new THREE.Mesh(new THREE.SphereGeometry(4.45, 64, 32), new THREE.MeshBasicMaterial({ color: '#7ab0ff', transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending })); air.position.copy(earth.position); air.userData.noOcclude = true; g.add(air);
  const MC = v3(6, 0, 0), MR = 3;
  const moonG = new THREE.Mesh(new THREE.SphereGeometry(MR, 96, 64), new THREE.MeshStandardMaterial({ color: '#a8a49c', roughness: 1, map: noiseTex('#a09c94', 0.22, 12, 256, 8) })); moonG.position.copy(MC); g.add(moonG);
  const nrm = v3(-0.5, 0.6, 0.62).normalize(), hit = MC.clone().addScaledVector(nrm, MR + 0.01);
  const scar = mesh(g, new THREE.RingGeometry(0.22, 0.38, 28), new THREE.MeshStandardMaterial({ color: '#e0dcd4', roughness: 1, transparent: true, opacity: 0, side: THREE.DoubleSide }), [hit.x, hit.y, hit.z], { cast: false }); scar.lookAt(hit.clone().add(nrm)); scar.userData.noOcclude = true;
  const pit = mesh(g, new THREE.CircleGeometry(0.23, 24), new THREE.MeshStandardMaterial({ color: '#4a4844', roughness: 1, transparent: true, opacity: 0, side: THREE.DoubleSide }), [hit.x, hit.y, hit.z], { cast: false }); pit.position.addScaledVector(nrm, 0.005); pit.lookAt(hit.clone().add(nrm)); pit.userData.noOcclude = true;
  const rocks = [0, 1].map(() => { const r = mesh(g, new THREE.DodecahedronGeometry(0.16, 0), std('#6a5a4a'), [0, 0, 0], { cast: false }); r.userData.noOcclude = true; return r; });
  const fire = haloSprite('rgba(255,200,120,0.95)', 'rgba(255,120,40,0)'); g.add(fire);
  const burnAt = v3(-2.6, 3.3, 0.6), r1From = v3(11.5, 5.5, 2);
  return { g, update(t, s) {
    const a = ease(t, s.t0 + 0.3, s.t0 + 2.6), b = ease(t, s.t1 ?? s.t0 + 0.6, (s.t1 ?? s.t0 + 0.6) + 1.6);
    rocks[0].position.set(lerp(1, burnAt.x, a), lerp(7, burnAt.y, a), lerp(0.6, burnAt.z, a)); rocks[0].scale.setScalar(Math.max(0.001, 1 - ease(a, 0.6, 1))); fire.position.copy(rocks[0].position); fire.scale.setScalar(1.6 * ease(a, 0.45, 0.7) * (1 - ease(a, 0.92, 1))); fire.material.opacity = 1;
    rocks[1].position.lerpVectors(r1From, hit, b); rocks[1].visible = b < 0.999;
    scar.material.opacity = b > 0.999 ? 1 : 0; pit.material.opacity = b > 0.999 ? 1 : 0;
    return [['EARTH: AIR BURNS ROCKS UP', burnAt.clone(), s.lab(0), -60, -110], ['THE MOON: NO AIR', v3(6, 3.1, 0), s.lab(1), 0, -70], ['NO WEATHER: THE SCAR STAYS', hit.clone(), s.lab(2), 80, 110]];
  } };
}

// ================================================================ 13. water ice in dark polar craters → water, air, rocket fuel
function iceDia() {
  const g = new THREE.Group(); backdrop(g, { c0: '#2a2e36', c1: '#08090c' });
  const bowlG = new THREE.LatheGeometry(Array.from({ length: 16 }, (_, i) => new THREE.Vector2(0.3 + i * 0.27, -1.2 + 1.2 * Math.pow(i / 15, 2) + (i > 12 ? (i - 12) * 0.12 : 0))), 48);
  mesh(g, bowlG, new THREE.MeshStandardMaterial({ color: '#5a5854', roughness: 1, side: THREE.DoubleSide }), [-3, -1.2, 0]);
  const fr = mulberry(51), frost = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.05, 0), new THREE.MeshStandardMaterial({ color: '#e8f4ff', emissive: '#9ac8ff', emissiveIntensity: 0.6, roughness: 0.1 }), 140); const M = new THREE.Matrix4();
  for (let i = 0; i < 140; i++) { const a = fr() * 6.28, d = fr() * 2.2; M.makeTranslation(-3 + Math.cos(a) * d, -2.35 + 0.45 * (d / 2.2) ** 2, Math.sin(a) * d); frost.setMatrixAt(i, M); } frost.userData.noOcclude = true; g.add(frost);
  const items = [];
  { const b = new THREE.Group(); mesh(b, new THREE.CylinderGeometry(0.28, 0.28, 0.9, 20), new THREE.MeshPhysicalMaterial({ color: '#7ac0ff', transmission: 0.5, roughness: 0.1, transparent: true, opacity: 0.8 }), [0, 0, 0], { cast: false }); mesh(b, new THREE.CylinderGeometry(0.12, 0.12, 0.18, 16), std('#2a6ad8'), [0, 0.54, 0], { cast: false }); items.push(b); }
  { const b = new THREE.Group(); mesh(b, new THREE.SphereGeometry(0.42, 24, 16), new THREE.MeshPhysicalMaterial({ color: '#dff0ff', transmission: 0.7, roughness: 0.05, transparent: true, opacity: 0.45, clearcoat: 1 }), [0, 0, 0], { cast: false }); items.push(b); }
  { const b = new THREE.Group(); mesh(b, new THREE.CylinderGeometry(0.25, 0.25, 1.2, 20), std('#e8e8e4', { metalness: 0.5 }), [0, 0, 0], { cast: false }); mesh(b, new THREE.ConeGeometry(0.25, 0.5, 20), std('#c83a2a'), [0, 0.85, 0], { cast: false }); for (let k = 0; k < 3; k++) { const f = mesh(b, new THREE.BoxGeometry(0.03, 0.35, 0.25), std('#c83a2a'), [0.25 * Math.cos(k * 2.09), -0.5, 0.25 * Math.sin(k * 2.09)], { cast: false }); f.rotation.y = -k * 2.09; } items.push(b); }
  items.forEach((b, i) => { b.position.set(4.6, 2.2 - i * 2.1, 0); g.add(b); noOcc(b); });
  const arrows = items.map((b, i) => { const a = arrow(g, 4.2 - Math.abs(i - 1) * 0.2, '#ffd23a'); a.position.set(-0.4, -1.2 + (1 - i) * 0.2, 0); a.rotation.z = Math.atan2(b.position.y + 1.2, 5); return a; });
  return { g, update(t, s) {
    items.forEach((b, i) => { const k = ease(t, (s.show ?? s.t0) + i * 0.5, (s.show ?? s.t0) + i * 0.5 + 0.4); b.scale.setScalar(k + 1e-3); arrows[i].scale.set(k + 1e-3, 1, 1); b.rotation.y = t * 0.6; });
    return [['WATER ICE IN DARK CRATERS', v3(-3, -2.2, 0), s.lab(0), 0, 120], ['DRINKING WATER', items[0].position.clone(), s.lab(1), 140, 0], ['AIR', items[1].position.clone(), s.lab(2), 100, 0], ['ROCKET FUEL', items[2].position.clone(), s.lab(3), 140, 0]];
  } };
}

// ================================================================ 14. the tidal brake: the bulge drags, days get longer; no Moon, the brake comes off
function brakeDia() {
  const g = new THREE.Group(); sky(g, 29);
  const R = 2.2, earth = makePlanet(R, 3); g.add(earth);
  const bulge = mesh(g, new THREE.SphereGeometry(R * 1.02, 48, 32), new THREE.MeshPhysicalMaterial({ color: '#3a8ad8', transparent: true, opacity: 0.4, roughness: 0.1, depthWrite: false }), [0, 0, 0], { cast: false }); bulge.scale.set(1.16, 0.98, 0.98); bulge.userData.noOcclude = true;
  const moon = makeMoonBall(0.5); moon.position.set(8.5, 0, 0); g.add(moon);
  // the "hand on the globe": a soft brake pad pressing on the top of the spinning Earth
  const hand = new THREE.Group(); g.add(hand); const skin = std('#e8c0a0', { roughness: 0.7 });
  mesh(hand, new THREE.BoxGeometry(0.9, 0.25, 0.7), skin, [0, 0, 0]); for (let k = 0; k < 4; k++) mesh(hand, new THREE.CapsuleGeometry(0.09, 0.42, 4, 8), skin, [-0.3 + k * 0.2, 0, 0.55]).rotation.x = Math.PI / 2; mesh(hand, new THREE.CapsuleGeometry(0.1, 0.3, 4, 8), skin, [0.55, 0, 0.15]).rotation.z = Math.PI / 2; noOcc(hand);
  const clock = new THREE.Group(); clock.position.set(0, R + 2.4, 0); g.add(clock);
  mesh(clock, new THREE.CylinderGeometry(0.9, 0.9, 0.1, 40), std('#f4f2ea'), [0, 0, 0], { cast: false }).rotation.x = Math.PI / 2; mesh(clock, new THREE.TorusGeometry(0.9, 0.06, 8, 40), std('#2a2a30', { metalness: 0.6 }), [0, 0, 0], { cast: false });
  for (let i = 0; i < 12; i++) mesh(clock, new THREE.BoxGeometry(0.05, 0.16, 0.02), std('#222'), [0.75 * Math.sin(i * 0.5236), 0.75 * Math.cos(i * 0.5236), 0.06], { cast: false }).rotation.z = -i * 0.5236;
  const hh = mesh(clock, new THREE.BoxGeometry(0.06, 0.6, 0.02), std('#c03a2a'), [0, 0, 0.08], { cast: false }); hh.geometry.translate(0, 0.27, 0); noOcc(clock);
  const ferns = Array.from({ length: 40 }, (_, i) => { const a = i * 2.39996, y = 1 - (i + 0.5) / 40 * 2, rr = Math.sqrt(1 - y * y); const n = v3(Math.cos(a) * rr, y, Math.sin(a) * rr); const f = mesh(earth, new THREE.ConeGeometry(0.08, 0.3, 6), std('#3a8a3a'), n.clone().multiplyScalar(R + 0.1).toArray(), { cast: false }); f.quaternion.setFromUnitVectors(v3(0, 1, 0), n); f.userData.noOcclude = true; return f; });
  return { g, update(t, s) {
    const lift = ease(t, s.lift ?? 1e9, (s.lift ?? 1e9) + 1.0), mf = ease(t, s.gone ?? 1e9, (s.gone ?? 1e9) + 0.8);
    earth.rotation.y = (t - s.t0) * (s.spin ?? 0.9); bulge.rotation.y = -0.35 * (1 - mf); bulge.scale.x = 1 + 0.16 * (1 - mf); moon.material.opacity = 1 - mf; moon.visible = mf < 0.99;
    hand.position.set(0.2, R + 0.13 + 1.6 * lift, 0); hand.rotation.set(0, 0.3, 0.1 * lift);
    const hrs = s.hours ?? 24; hh.rotation.z = -(t - s.t0) * 2.0;
    ferns.forEach((f) => { f.scale.setScalar(ease(t, s.ferns ?? 1e9, (s.ferns ?? 1e9) + 0.8) + 1e-3); });
    return [['THE MOON\'S TIDES: A BRAKE', hand.position.clone(), s.lab(0), 160, -60], ['DAYS GET LONGER', clock.position.clone().add(v3(0, 0.9, 0)), s.lab(1), 0, -70], [`A DAY: ~${hrs} HOURS`, clock.position.clone().add(v3(-0.9, 0, 0)), s.lab(2), -170, 0], ['BRAKE OFF', hand.position.clone(), s.lab(3), 140, -40], ['STILL ~24 HOURS', clock.position.clone().add(v3(-0.9, 0, 0)), s.lab(4), -170, 0]];
  } };
}

// ================================================================ 15. fossil corals: daily growth lines, ~400 in a year
function fossilDia() {
  const g = new THREE.Group(); backdrop(g, { c0: '#4a3e30', c1: '#141008' });
  const lines = canvasTex(1024, 128, (x, w, h) => { x.fillStyle = '#d8c8a8'; x.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { const xx = i / 400 * w; x.fillStyle = i % 30 < 15 ? 'rgba(90,70,50,0.55)' : 'rgba(110,90,60,0.35)'; x.fillRect(xx, 0, 1.2, h); } });
  const body = mesh(g, new THREE.CylinderGeometry(1.2, 1.5, 6, 40, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#c8b48e', roughness: 1 }), [0, 0, 0]); body.rotation.z = Math.PI / 2;
  const cut = mesh(g, new THREE.PlaneGeometry(6, 2.6), new THREE.MeshStandardMaterial({ map: lines, roughness: 0.9 }), [0, 0, 0.01], { cast: false });
  const bar = mesh(g, new THREE.PlaneGeometry(0.06, 2.8), basic('#ffd23a', 0.9), [0, 0, 0.05], { cast: false }); bar.userData.noOcclude = true; void body; void cut;
  return { g, update(t, s) {
    const u = ease(t, s.count ?? s.t0, (s.count ?? s.t0) + 4.5); bar.position.x = -3 + 6 * u; bar.visible = u > 0 && u < 1;
    const n = Math.round(400 * u);
    return [['FOSSIL CORAL, ~400 MILLION YEARS OLD', v3(0, 1.4, 0), s.lab(0), 0, -110], [`${n} DAILY LINES`, v3(-3 + 6 * u, -1.3, 0), s.lab(1), 0, 90], ['~400 DAYS IN A YEAR', v3(0, 0, 0), s.lab(2), 0, -60]];
  } };
}

// ================================================================ 16. seasons: Earth's tilt (23.4°) around the Sun
function seasonsDia() {
  const g = new THREE.Group(); sky(g, 31);
  const sun = sunBall(g, 1.3, [0, 0, 0]); const L = new THREE.PointLight('#fff4e0', 400, 0, 2); g.add(L); void sun;
  const RO = 6.2, ring = dotRing(g, RO, 160, '#6a7a98', 0.025); void ring;
  const tilt = 23.4 * Math.PI / 180, piv = new THREE.Group(); g.add(piv); piv.rotation.z = tilt;
  const earth = makePlanet(0.9, 3); piv.add(earth);
  mesh(piv, new THREE.CylinderGeometry(0.02, 0.02, 3, 8), basic('#ffffff'), [0, 0, 0], { cast: false }).userData.noOcclude = true;
  const up = trail(g, 2, '#ffd23a', 0.8);
  return { g, update(t, s) {
    const a = (s.a0 ?? 0) + (t - s.t0) * (s.orbit ?? 0.35); const p = v3(Math.cos(a) * RO, 0, Math.sin(a) * RO); piv.position.copy(p); earth.rotation.y = t * 1.5;
    up.set((u) => p.clone().add(v3(0, -1.6 + 3.2 * u, 0)));
    const north = Math.cos(a) < 0 ? 'NORTH: SUMMER' : 'NORTH: WINTER';
    return [['TILT: 23.4°', p.clone().add(v3(0.6, 1.4, 0)), s.lab(0), 80, -60], [north, p.clone().add(v3(0, 0.8, 0)), s.lab(1), -80, -120]];
  } };
}

// ================================================================ 17. the gyroscope: with the Moon's weight the tilt barely wobbles; without, it swings wider (slowly)
function gyroDia() {
  const g = new THREE.Group(); backdrop(g, { c0: '#2e3440', c1: '#0c0e12' });
  const base = new THREE.Group(); g.add(base); const met = std('#b8bcc4', { metalness: 0.8, roughness: 0.25 });
  mesh(base, new THREE.CylinderGeometry(1.1, 1.3, 0.25, 40), std('#2a2c30', { metalness: 0.5 }), [0, -2.6, 0]); mesh(base, new THREE.CylinderGeometry(0.06, 0.06, 1.2, 10), met, [0, -2.0, 0]);
  const tiltG = new THREE.Group(); tiltG.position.set(0, -1.4, 0); g.add(tiltG);
  const axle = new THREE.Group(); tiltG.add(axle);
  mesh(axle, new THREE.CylinderGeometry(0.04, 0.04, 4.2, 10), met, [0, 1.6, 0]);
  const wheel = new THREE.Group(); wheel.position.set(0, 2.2, 0); axle.add(wheel);
  mesh(wheel, new THREE.CylinderGeometry(1.0, 1.0, 0.18, 48), new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (x, w, h) => { for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#3a6ad8' : '#e8ecf4'; x.beginPath(); x.moveTo(w / 2, h / 2); x.arc(w / 2, h / 2, w / 2, i / 12 * 6.283, (i + 1) / 12 * 6.283); x.fill(); } }), metalness: 0.3, roughness: 0.4 }), [0, 0, 0]);
  const moonArm = new THREE.Group(); moonArm.position.set(0, 2.2, 0); axle.add(moonArm);
  const mw = makeMoonBall(0.32); mw.position.set(1.9, 0, 0); moonArm.add(mw); mesh(moonArm, new THREE.CylinderGeometry(0.02, 0.02, 1.9, 6), met, [0.95, 0, 0]).rotation.z = Math.PI / 2;
  const vert = trail(g, 2, '#ffffff', 0.25); vert.set((u) => v3(0, -1.4 + u * 4.5, 0));
  return { g, update(t, s) {
    const gone = ease(t, s.gone ?? 1e9, (s.gone ?? 1e9) + 1.0), grow = ease(t, s.wild ?? 1e9, (s.wild ?? 1e9) + 6);
    const amp = lerp(1.2, 15, grow) * Math.PI / 180, mid = lerp(23.3, 25, grow) * Math.PI / 180, ph = (t - s.t0) * 0.9;
    const tl = mid + amp * Math.sin(ph * 0.5); tiltG.rotation.set(0, (t - s.t0) * 0.25, tl);
    wheel.rotation.y = (t - s.t0) * 9; moonArm.rotation.y = (t - s.t0) * 0.6;
    mw.material.opacity = 1 - gone; mw.visible = gone < 0.99; moonArm.children[1].visible = gone < 0.5;
    const deg = Math.round(tl * 180 / Math.PI);
    return [[`TILT: ${deg}°`, v3(0, 2.4, 0), s.lab(0), 160, -40], ['THE MOON KEEPS IT STEADY: 22–24.5°', mw.getWorldPosition(v3()).sub(g.getWorldPosition(v3())), s.lab(1), 0, -110], ['ONE STUDY: ~10–40°', v3(0, 2.4, 0), s.lab(2), -170, -90]];
  } };
}

// ================================================================ 18. Earth vs Mars: Mars (no big moon) rocks between ~15° and 45°
function marsDia() {
  const g = new THREE.Group(); sky(g, 37);
  const mk = (R, seed, x, col) => { const p = new THREE.Group(); p.position.set(x, 0, 0); g.add(p); const pl = makePlanet(R, seed); if (col) pl.traverse((c) => { if (c.isMesh && c.material.map && !c.material.transparent) { c.material = new THREE.MeshStandardMaterial({ color: col, roughness: 0.9, map: c.material.map }); } }); p.add(pl); if (col) pl.children[1].visible = false; mesh(p, new THREE.CylinderGeometry(0.025, 0.025, R * 3.2, 8), basic('#ffffff'), [0, 0, 0], { cast: false }).userData.noOcclude = true; return { p, pl }; };
  const E = mk(1.5, 3, -4.2, null), M = mk(1.0, 9, 4.2, '#d8794a');
  return { g, update(t, s) {
    const ph = (t - s.t0) * 0.7; E.p.rotation.z = (23.3 + 1.2 * Math.sin(ph)) * Math.PI / 180; M.p.rotation.z = (30 + 15 * Math.sin(ph * 0.8)) * Math.PI / 180;
    E.pl.rotation.y = t * 0.6; M.pl.rotation.y = t * 0.55;
    const md = Math.round(30 + 15 * Math.sin(ph * 0.8));
    return [['EARTH: 22–24.5°', v3(-4.2, 2.2, 0), s.lab(0), 0, -70], [`MARS: ${md}°`, v3(4.2, 1.6, 0), s.lab(1), 0, -90], ['MARS: ~15–45° IN 10 MILLION YEARS', v3(4.2, -1.2, 0), s.lab(2), 0, 110]];
  } };
}

// ================================================================ 19. the giant impact: a Mars-sized planet hits the young Earth; the debris ring becomes the Moon
function impactDia() {
  const g = new THREE.Group(); sky(g, 43);
  const lavaT = canvasTex(512, 256, (x, w, h) => { const r = mulberry(61); x.fillStyle = '#2a1a14'; x.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { x.strokeStyle = `rgba(255,${100 + r() * 80 | 0},30,${0.3 + 0.5 * r()})`; x.lineWidth = 1 + r() * 3; x.beginPath(); let px = r() * w, py = r() * h; x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (r() - 0.5) * 40; py += (r() - 0.5) * 20; x.lineTo(px, py); } x.stroke(); } });
  const earth = mesh(g, new THREE.SphereGeometry(2, 64, 40), new THREE.MeshStandardMaterial({ map: lavaT, emissive: '#ffffff', emissiveMap: lavaT, emissiveIntensity: 0.9, roughness: 0.8 }), [0, 0, 0], { cast: false });
  const theia = mesh(g, new THREE.SphereGeometry(1.05, 48, 32), new THREE.MeshStandardMaterial({ color: '#8a7a6a', roughness: 0.9, emissive: '#3a1a08', emissiveIntensity: 0.4 }), [0, 0, 0], { cast: false }); theia.userData.noOcclude = true;
  const flash = haloSprite('rgba(255,220,160,1)', 'rgba(255,140,60,0)'); g.add(flash);
  const N = 2400, r = mulberry(71), P = Array.from({ length: N }, () => [r() * 6.283, 3.2 + r() * 2.2, (r() - 0.5) * 0.35, r()]);
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 5, 4), new THREE.MeshBasicMaterial({ color: '#ffb070', toneMapped: false }), N); im.userData.noOcclude = true; g.add(im); const M = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  const moon = makeMoonBall(0.55, { glow: 0 }); g.add(moon); const mm = moon.material; const hot = new THREE.Color('#ff7a2a');
  const MP = v3(4.2, 0.2, 1.2);
  return { g, update(t, s) {
    earth.rotation.y = t * 0.15;
    const hit = s.hit ?? 1e9, ap = ease(t, s.t0, hit), u = t - hit;
    theia.position.set(lerp(9, 2.6, ap), lerp(1.8, 0.5, ap), lerp(-2, 0, ap)); theia.visible = u < 0.25; theia.scale.setScalar(1 - clamp(u / 0.25, 0, 1) * 0.6);
    flash.position.set(2, 0.4, 0); flash.scale.setScalar(u > 0 ? 9 * Math.sin(clamp(u / 1.6, 0, 1) * Math.PI) : 0.001); flash.material.opacity = 1;
    const cl = ease(t, s.clump ?? 1e9, (s.clump ?? 1e9) + 2.2);
    P.forEach(([a0, rad, y, d], i) => { if (u < 0) { im.setMatrixAt(i, Z); return; } const k = clamp(u / 1.4, 0, 1); const a = a0 + u * (0.5 / Math.sqrt(rad)); let p = v3(2 + (Math.cos(a) * rad - 2) * k, 0.4 + y * k, Math.sin(a) * rad * k); p = p.lerp(MP.clone().add(v3((d - 0.5) * 0.4, (d - 0.5) * 0.3, (d - 0.5) * 0.4)), cl); M.makeTranslation(p.x, p.y, p.z); im.setMatrixAt(i, M); });
    im.instanceMatrix.needsUpdate = true; im.visible = cl < 0.98;
    moon.position.copy(MP); moon.visible = cl > 0.5; moon.scale.setScalar(ease(cl, 0.5, 1) + 1e-3); const cool = ease(t, (s.clump ?? 1e9) + 2.2, (s.clump ?? 1e9) + 5); mm.emissive.copy(hot); mm.emissiveIntensity = 1.6 * (1 - cool); mm.emissiveMap = null;
    return [['THE YOUNG EARTH', v3(-1.2, 2, 0), s.lab(0), -60, -100], ['A MARS-SIZED PLANET', theia.position.clone(), s.lab(1), 40, -110], ['A RING OF DEBRIS', v3(-3.6, 0.4, 2), s.lab(2), -40, 100], ['THE MOON', MP.clone(), s.lab(3), 60, -100]];
  } };
}

export function buildMoonExplain(parent) {
  const D = { light: lightDia(), bary: baryDia(), tides: tidesDia(), mix: mixDia(), lions: lionsDia(), plank: plankDia(), phases: phasesDia(), cues: cuesDia(), eclipse: eclipseDia(), laser: laserDia(), shield: shieldDia(), craters: cratersDia(), ice: iceDia(), brake: brakeDia(), fossil: fossilDia(), seasons: seasonsDia(), gyro: gyroDia(), mars: marsDia(), impact: impactDia() };
  for (const k in D) { D[k].g.position.set(DX[k], 0, 0); parent.add(D[k].g); }
  return D;
}
