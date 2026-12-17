// Explainer cutaways (user, 16 Dec 2026: "when explaining something do animations for them too ... pumping water,
// boiling water, what happens inside the reactors"). One studio set (W) holds a cross-section diagram per explanation,
// each at its own spot along x. Every diagram is a pure function of t: flows are integrals of their speed, so a pump
// that stops really slows down and the particles stay where they were. Labels are world points; world.js projects
// them and the overlay draws them as small tags with a leader dot.
import * as THREE from 'three';
import { v3, clamp, smooth, lerp, ramp, mesh, std, mulberry, canvasTex, woodTex } from '../core.js';
import { makePlanet } from '../realworld.js';
import { makeStation } from './props2.js';

export const DX = { dam: 0, reactor: 120, pool: 240, subway: 360, tower: 480, crack: 600, orbit: 720, roof: 840, patina: 960 };

const glowM = (c, k = 2) => new THREE.MeshStandardMaterial({ color: '#000', emissive: c, emissiveIntensity: k, roughness: 0.4 });
const clear = (c, o = 0.35) => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, roughness: 0.15, metalness: 0.1, side: THREE.DoubleSide });
const box = (p, w, h, d, m, x, y, z, o) => mesh(p, new THREE.BoxGeometry(w, h, d), m, [x, y, z], o);
const cyl = (p, r1, r2, h, m, x, y, z, seg = 24, o) => mesh(p, new THREE.CylinderGeometry(r1, r2, h, seg), m, [x, y, z], o);
const noOcc = (o) => { o.traverse((c) => { c.userData.noOcclude = true; }); return o; };
// the integral of a speed curve k(t) from t0 to t1 (a flow that slows down keeps its particles where they were)
export const integ = (k, t0, t1, n = 48) => { if (t1 <= t0) return 0; const h = (t1 - t0) / n; let s = 0; for (let i = 0; i < n; i++) s += k(t0 + (i + 0.5) * h); return s * h; };
const pathOf = (pts) => { const c = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) c.add(new THREE.LineCurve3(v3(...pts[i]), v3(...pts[i + 1]))); return c; };
const blot = (c0, c1) => canvasTex(256, 256, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; x.fillRect(0, 0, w, h); });
const PUFF = () => blot('rgba(255,255,255,0.8)', 'rgba(255,255,255,0)');

// particles moving along a path (a transparent pipe shows them); set(phase, alpha, colour)
function flow(parent, pts, n, color, r = 0.07) {
  const path = pathOf(pts), mat = glowM(color, 1.4); mat.transparent = true;
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 10, 8), mat, n); im.userData.noOcclude = true; im.castShadow = false; parent.add(im);
  const M = new THREE.Matrix4();
  return {
    path, im,
    set(phase, alpha = 1, col = null, jitter = 0) {
      im.visible = alpha > 0.01; mat.opacity = alpha; if (col) mat.emissive.set(col);
      for (let i = 0; i < n; i++) { const u = (((phase + i / n) % 1) + 1) % 1; const p = path.getPointAt(u); if (jitter) p.add(v3(Math.sin(i * 12.9) * jitter, Math.sin(i * 7.3) * jitter, 0)); M.makeTranslation(p.x, p.y, p.z); im.setMatrixAt(i, M); }
      im.instanceMatrix.needsUpdate = true;
    },
  };
}
// a see-through pipe along a polyline (so the flow inside reads)
function pipe(parent, pts, r = 0.16, color = '#c8d0d8') { const m = mesh(parent, new THREE.TubeGeometry(pathOf(pts), 64 * (pts.length - 1), r, 14, false), clear(color, 0.3), [0, 0, 0], { cast: false }); m.userData.noOcclude = true; return m; }
// rising bubbles / falling drops in a box region: pure function of a phase
function swarm(parent, n, color, r, seed) {
  const mat = glowM(color, 0.9); mat.transparent = true;
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 8, 6), mat, n); im.userData.noOcclude = true; im.castShadow = false; parent.add(im);
  const rnd = mulberry(seed), P = Array.from({ length: n }, () => [rnd(), rnd(), rnd(), 0.6 + rnd() * 0.8]);
  const M = new THREE.Matrix4();
  return {
    im, mat,
    // fn(u, a, b, c) -> [x, y, z] for u in 0..1 along the life of each particle
    set(phase, alpha, fn) {
      im.visible = alpha > 0.01; mat.opacity = alpha;
      P.forEach(([a, b, c, sp], i) => { const u = (((phase * sp + a) % 1) + 1) % 1; const [x, y, z] = fn(u, a, b, c); M.makeTranslation(x, y, z); im.setMatrixAt(i, M); });
      im.instanceMatrix.needsUpdate = true;
    },
  };
}
function puffs(parent, n, seed, color = '#f2f2f0') {
  const tex = PUFF(), r = mulberry(seed);
  const list = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, color })); s.userData = { noOcclude: true, noDepth: true, ph: r(), dx: r() - 0.5, dz: r() - 0.5 }; parent.add(s); return s; });
  // fn(u, s) sets position/scale; alpha scales the whole plume
  return (phase, alpha, fn) => list.forEach((s) => { const u = (phase + s.userData.ph) % 1; fn(u, s); s.material.opacity = alpha * Math.sin(u * Math.PI) * 0.8; s.visible = alpha > 0.01; });
}
// a soft gradient backdrop behind a diagram (studio look)
function backdrop(parent, w = 60, h = 34, z = -14, c0 = '#3a4250', c1 = '#121418') {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: blot(c0, c1), depthWrite: false, fog: false }));
  m.position.set(0, 0, z); m.userData.noOcclude = true; parent.add(m); return m;
}
const hatch = (base, line, seed = 1) => canvasTex(256, 256, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); const r = mulberry(seed); for (let i = 0; i < 900; i++) { x.fillStyle = r() < 0.5 ? line : 'rgba(255,255,255,0.08)'; x.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); } }, { repeat: [2, 2] });
const soil = (base, seed) => new THREE.MeshStandardMaterial({ map: hatch(base, 'rgba(0,0,0,0.25)', seed), roughness: 1 });

// ================================================================ 1. the dam: water falls through the penstock and spins the turbine
function damDia() {
  const g = new THREE.Group(); backdrop(g);
  const conc = new THREE.MeshStandardMaterial({ map: hatch('#b8b4aa', 'rgba(60,60,60,0.35)', 3), roughness: 0.9 });
  const sh = new THREE.Shape([[0, -3], [6, -3], [1.6, 7], [0, 7]].map(([x, y]) => new THREE.Vector2(x, y)));
  const dam = mesh(g, new THREE.ExtrudeGeometry(sh, { depth: 4, bevelEnabled: false }).translate(0, 0, -4), conc, [-2, 0, 0]); void dam;
  const lake = mesh(g, new THREE.BoxGeometry(9, 9.2, 4), clear('#2f6fa8', 0.55), [-6.6, 1.4, -2], { cast: false }); lake.userData.noOcclude = true;
  box(g, 9.4, 0.4, 4.2, soil('#5a4a38', 4), -6.6, -3.2, -2);
  box(g, 10, 0.4, 4.2, soil('#5a4a38', 5), 9, -3.2, -2);
  const river = mesh(g, new THREE.BoxGeometry(8, 0.6, 4), clear('#3a7ab0', 0.55), [9, -2.7, -2], { cast: false }); river.userData.noOcclude = true;
  // the powerhouse (cut open) with the turbine wheel and the generator above it
  const ph = new THREE.Group(); ph.position.set(5.2, -1.6, -1.2); g.add(ph);
  box(ph, 3.2, 0.2, 2.4, std('#8a8a86'), 0, -1.3, 0); box(ph, 3.2, 4.6, 0.2, std('#9a9890'), 0, 1, -1.2); box(ph, 0.2, 4.6, 2.4, std('#9a9890'), 1.6, 1, 0);
  const wheel = new THREE.Group(); wheel.position.set(0, -0.2, 0.2); ph.add(wheel);
  cyl(wheel, 0.95, 0.95, 0.25, std('#6a7078', { metalness: 0.7, roughness: 0.35 }), 0, 0, 0, 32).rotation.x = Math.PI / 2;
  for (let i = 0; i < 10; i++) { const b = box(wheel, 0.18, 0.75, 0.3, std('#c8a050', { metalness: 0.8, roughness: 0.3 }), 0, 0, 0.05); b.position.set(Math.cos(i * 0.628) * 0.75, Math.sin(i * 0.628) * 0.75, 0.1); b.rotation.z = i * 0.628 + 0.5; }
  cyl(ph, 0.1, 0.1, 2.2, std('#9aa0a8', { metalness: 0.8 }), 0, 1.0, 0.2);
  const gen = cyl(ph, 0.85, 0.85, 1.1, std('#3a6a9a', { metalness: 0.5, roughness: 0.4 }), 0, 2.4, 0.2, 32);
  const coil = cyl(ph, 0.88, 0.88, 0.3, glowM('#ffcf5a', 0), 0, 2.4, 0.2, 32);
  // the penstock: intake low in the lake, down through the dam to the wheel; then out to the river
  const P1 = [[-2.4, 3.2, 0.1], [-0.2, 3.2, 0.1], [3.6, -1.2, 0.1], [5.2, -1.4, 0.1]], P2 = [[5.4, -2.0, 0.1], [6.6, -2.6, 0.1], [12, -2.6, 0.1]];
  pipe(g, P1, 0.32, '#d8e0e8');
  const f1 = flow(g, P1, 42, '#9ad8ff', 0.11), f2 = flow(g, P2, 30, '#9ad8ff', 0.1);
  // the power line: a pylon and pulses along the cable
  const pyl = new THREE.Group(); pyl.position.set(10, -3, -1.5); g.add(pyl);
  for (const s of [-1, 1]) { const l = box(pyl, 0.12, 7.4, 0.12, std('#7a7e84', { metalness: 0.6 }), s * 0.6, 3.7, 0); l.rotation.z = -s * 0.08; }
  box(pyl, 2.6, 0.12, 0.12, std('#7a7e84', { metalness: 0.6 }), 0, 6.4, 0);
  const C1 = [[6.2, 1.4, -1.0], [8.6, 3.6, -1.4], [11.0, 3.4, -1.5], [15, 3.2, -1.5]];
  pipe(g, C1, 0.03, '#202020');
  const f3 = flow(g, C1, 16, '#ffd25a', 0.1);
  return {
    g, update(t, s) {
      const k = (x) => 1; void k;
      const ph1 = (t - s.t0) * 0.32;
      f1.set(ph1, 1); f2.set(ph1 * 1.2, 1);
      wheel.rotation.z = -(t - s.t0) * 5.2;
      coil.material.emissiveIntensity = 1.2 + 0.6 * Math.sin(t * 18);
      f3.set((t - s.t0) * 0.5, smooth(ramp(s.lt, 0.5, 1.0)));
      void gen;
      return [['WATER FALLS', v3(0.8, 2.0, 0.2), s.lab(0), -40, -70], ['TURBINE SPINS', v3(5.2, -1.8, 0.4), s.lab(1), 0, 90], ['ELECTRICITY', v3(8.6, 3.6, -1.4), s.lab(2), 30, -60]];
    },
  };
}

// ================================================================ 2. the reactor core: control rods drop in, the chain reaction stops
function reactorDia() {
  const g = new THREE.Group(); backdrop(g, 60, 34, -14, '#2a3a4a');
  const steel = new THREE.MeshStandardMaterial({ color: '#7c838c', metalness: 0.75, roughness: 0.32, side: THREE.DoubleSide });
  const cutM = std('#d8d2c6', { roughness: 0.7 });
  const R = 2.6, HH = 8;
  mesh(g, new THREE.CylinderGeometry(R, R, HH, 48, 1, true, Math.PI / 2, Math.PI), steel, [0, 0, 0]);
  mesh(g, new THREE.SphereGeometry(R, 48, 16, Math.PI, Math.PI, Math.PI / 2, Math.PI / 2), steel, [0, -HH / 2, 0]);
  mesh(g, new THREE.SphereGeometry(R, 48, 16, Math.PI, Math.PI, 0, Math.PI / 2), steel, [0, HH / 2, 0]);
  // the cut edge of the thick vessel wall
  for (const s of [-1, 1]) box(g, 0.28, HH, 0.04, cutM, s * (R - 0.14), 0, 0.01);
  mesh(g, new THREE.RingGeometry(R - 0.28, R, 48, 1, 0, Math.PI), cutM, [0, HH / 2, 0.01]); mesh(g, new THREE.RingGeometry(R - 0.28, R, 48, 1, Math.PI, Math.PI), cutM, [0, -HH / 2, 0.01]);
  // the water inside
  const water = mesh(g, new THREE.CylinderGeometry(R - 0.3, R - 0.3, HH - 1.2, 40, 1, false, Math.PI / 2, Math.PI), clear('#3a8ad8', 0.32), [0, -0.6, 0], { cast: false }); water.userData.noOcclude = true;
  const wface = mesh(g, new THREE.PlaneGeometry(2 * (R - 0.3), HH - 1.2), clear('#3a8ad8', 0.18), [0, -0.6, 0.005], { cast: false }); wface.userData.noOcclude = true;
  // the fuel rods (glow with heat) and the control rods (dark, between them)
  const fuel = [], ctrl = [];
  for (let x = -1.65; x <= 1.66; x += 0.3) for (let z = -1.95; z <= -0.1; z += 0.32) { if (Math.hypot(x, z) < R - 0.55) fuel.push([x, z]); if (Math.hypot(x + 0.15, z + 0.16) < R - 0.6 && Math.abs((x + 0.15) * 10 % 6) < 0.5) ctrl.push([x + 0.15, z + 0.16]); }
  const fuelM = glowM('#ff7a2a', 2.2); fuelM.color.set('#5a3a2a');
  const FI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.075, 3.4, 10), fuelM, fuel.length); g.add(FI);
  const M = new THREE.Matrix4(); fuel.forEach(([x, z], i) => { M.makeTranslation(x, -1.6, z); FI.setMatrixAt(i, M); });
  const CI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.085, 0.085, 3.6, 10), std('#2a2c30', { metalness: 0.6, roughness: 0.4 }), ctrl.length); g.add(CI);
  // the drive mechanisms on top
  ctrl.forEach(([x, z]) => { cyl(g, 0.05, 0.05, 2.0, std('#9aa0a8', { metalness: 0.8 }), x, HH / 2 + 0.4, z, 8); });
  box(g, 4.2, 0.5, 2.2, std('#5a5e66', { metalness: 0.6 }), 0, HH / 2 + 1.5, -1.0);
  // the blue glow of the working core (Cherenkov light) and its light
  const blue = mesh(g, new THREE.CylinderGeometry(1.9, 1.9, 3.6, 32, 1, true, Math.PI / 2, Math.PI), new THREE.MeshBasicMaterial({ color: '#4ab0ff', transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), [0, -1.6, 0], { cast: false }); blue.userData.noOcclude = true;
  const L = new THREE.PointLight('#5ab8ff', 30, 12, 1.6); L.position.set(0, -1.2, 0.8); g.add(L);
  const bub = swarm(g, 60, '#cfe8ff', 0.05, 4);
  return {
    g, update(t, s) {
      const d = smooth(ramp(t, s.drop, s.drop + 0.45)), bounce = t > s.drop + 0.45 ? Math.exp(-(t - s.drop - 0.45) * 7) * Math.sin((t - s.drop - 0.45) * 22) * 0.06 : 0;
      const yC = lerp(2.0, -1.6, d) + bounce;
      ctrl.forEach(([x, z], i) => { M.makeTranslation(x, yC, z); CI.setMatrixAt(i, M); }); CI.instanceMatrix.needsUpdate = true;
      const heat = (x) => lerp(1, 0.18, smooth(ramp(x, s.drop + 0.2, s.drop + 1.6)));
      const h = heat(t);
      fuelM.emissiveIntensity = 0.5 + 2.2 * h; fuelM.emissive.set(h > 0.5 ? '#ff7a2a' : '#c84a1a');
      blue.material.opacity = 0.3 * smooth((h - 0.18) / 0.82); L.intensity = 30 * smooth((h - 0.18) / 0.82) + 2;
      const ph = integ(heat, s.t0, t) * 0.45;
      bub.set(ph, 0.85, (u, a, b) => { const x = (a - 0.5) * 3.2, z = -0.2 - b * 1.8; return [x, -0.1 + u * 3.2, z]; });
      return [['FUEL RODS', v3(-1.2, -2.4, -0.2), s.lab(0), -160, 40], ['CONTROL RODS', v3(0.6, 2.6 + (yC - 2.0) * 0.4, -0.6), s.lab(1), 150, -50], ['CHAIN REACTION STOPS', v3(0, -1.6, -0.6), s.lab(2), 0, 160]];
    },
  };
}

// ================================================================ 3. the spent-fuel pool: pumped cooling, diesel backup, then it boils off
function poolDia() {
  const g = new THREE.Group(); backdrop(g, 70, 40, -16);
  const conc = new THREE.MeshStandardMaterial({ map: hatch('#c4c0b6', 'rgba(70,70,70,0.3)', 7), roughness: 0.9 });
  box(g, 13.6, 9, 0.7, conc, 0, -0.5, -3.75); box(g, 13.6, 0.8, 4, conc, 0, -5.4, -2); for (const s of [-1, 1]) box(g, 0.8, 9.8, 4, conc, s * 6.4, -0.1, -2);
  box(g, 32, 0.4, 6, std('#6a6a66'), 2, -6.0, -2);
  // the water (level 1 -> boils down)
  const wm = clear('#3a8ad8', 0.45), water = mesh(g, new THREE.BoxGeometry(12, 1, 3.3), wm, [0, 0, -2.05], { cast: false }); water.userData.noOcclude = true;
  // the fuel racks at the bottom (still hot)
  const rackM = glowM('#ff8a3a', 0.4); rackM.color.set('#4a4a4a');
  const RK = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) RK.push(box(g, 0.75, 3.2, 1.2, rackM, -4.8 + i * 1.2, -3.4, -1.3 - j * 1.4));
  // the cooling loop: out at the top left, down through the pump and the heat exchanger, back in at the bottom
  const HOT = [[-6.0, 1.6, -1.2], [-9.2, 1.6, -1.2], [-9.2, -0.4, -1.2]], COLD = [[-9.2, -2.6, -1.2], [-9.2, -4.2, -1.2], [-6.0, -4.2, -1.2]];
  pipe(g, [...HOT, ...COLD], 0.22);
  const pump = new THREE.Group(); pump.position.set(-9.2, -0.4, -1.2); g.add(pump);
  cyl(pump, 0.55, 0.55, 0.7, std('#2f6fb0', { metalness: 0.4, roughness: 0.4 }), 0, 0, 0, 24).rotation.z = Math.PI / 2;
  const imp = new THREE.Group(); imp.position.set(0, 0, 0.56); pump.add(imp);
  for (let i = 0; i < 5; i++) { const b = box(imp, 0.08, 0.42, 0.05, std('#e8e8e8', { metalness: 0.6 }), 0, 0, 0); b.rotation.z = i * 1.2566; b.position.set(Math.sin(i * 1.2566) * 0.18, Math.cos(i * 1.2566) * 0.18, 0); }
  const hx = box(g, 1.2, 1.6, 1.0, std('#8a9098', { metalness: 0.6, roughness: 0.35 }), -9.2, -2.0, -1.2); void hx;
  const fHot = flow(g, HOT, 18, '#ff8a5a', 0.09), fCold = flow(g, COLD, 18, '#7ac8ff', 0.09);
  const conv = swarm(g, 46, '#ffb08a', 0.06, 9);    // warm water rising off the racks to the outlet
  const boil = swarm(g, 90, '#e8f4ff', 0.07, 11);   // bubbles once it boils
  // the diesel generator on the right, its exhaust, its fuel tank, and the cable to the pump
  const gen = new THREE.Group(); gen.position.set(9.6, -4.9, -1.6); g.add(gen);
  box(gen, 3.0, 1.6, 1.6, std('#e8b830', { roughness: 0.5 }), 0, 0.8, 0); box(gen, 3.1, 0.3, 1.7, std('#2a2a2a'), 0, 0.05, 0);
  const fly = new THREE.Group(); fly.position.set(-1.0, 0.9, 0.86); gen.add(fly);
  cyl(fly, 0.45, 0.45, 0.12, std('#3a3a3a', { metalness: 0.6 }), 0, 0, 0, 24).rotation.x = Math.PI / 2; box(fly, 0.8, 0.1, 0.14, std('#c8c8c8', { metalness: 0.7 }), 0, 0, 0.06);
  cyl(gen, 0.1, 0.1, 1.6, std('#5a5a5a', { metalness: 0.6 }), 1.0, 2.4, -0.3, 10);
  const smoke = puffs(g, 14, 5, '#8a8a88');
  const tank = cyl(g, 0.55, 0.55, 2.6, clear('#d8dce0', 0.3), 12.4, -4.5, -1.6, 24); tank.userData.noOcclude = true;
  const fuelL = cyl(g, 0.5, 0.5, 1, std('#c89a3a', { roughness: 0.4 }), 12.4, -5.8, -1.6, 24);
  const CAB = [[8.4, -3.4, -1.0], [8.4, 4.6, -1.0], [-9.2, 4.6, -1.0], [-9.2, 0.2, -1.0]];
  pipe(g, CAB, 0.035, '#1a1a1a'); const fC = flow(g, CAB, 22, '#ffd25a', 0.07);
  const steam = puffs(g, 22, 8);
  return {
    g, update(t, s) {
      // run: 1 while the diesel runs; fuel drains from s.drain0 to s.stop; then the pump spins down
      const fuelK = 1 - smooth(ramp(t, s.drain0, s.stop));
      const run = (x) => 1 - smooth(ramp(x, s.stop, s.stop + 0.9));
      const r = run(t), ph = integ(run, s.t0, t);
      fuelL.scale.y = Math.max(0.02, fuelK * 2.4); fuelL.position.y = -5.8 + fuelL.scale.y / 2;
      fly.rotation.z = -ph * 14; imp.rotation.z = -ph * 16;
      fHot.set(ph * 0.35, 0.3 + 0.7 * r); fCold.set(ph * 0.35, 0.3 + 0.7 * r); fC.set(ph * 0.6, r);
      smoke((t - s.t0) * 0.6, r, (u, sp) => { sp.position.set(10.6 + sp.userData.dx * 0.6 + u * 0.8, -1.6 + u * 3.2, -1.9); sp.scale.setScalar(0.5 + u * 1.6); });
      // after the stop: the water warms, boils, and the level falls
      const warm = smooth(ramp(t, s.stop + 0.6, s.boil)), boilK = smooth(ramp(t, s.boil - 0.6, s.boil + 0.5));
      const level = lerp(1, 0.52, smooth(ramp(t, s.boil, s.boil + 3.0)));
      const top = -5.0 + 8.4 * level; water.scale.y = top + 5.0; water.position.y = (top - 5.0) / 2;
      wm.color.set('#3a8ad8').lerp(new THREE.Color('#9a7aa8'), warm * 0.6);
      rackM.emissiveIntensity = 0.35 + 1.4 * warm + 1.2 * boilK * smooth(ramp(t, s.boil + 1.5, s.boil + 3));
      conv.set(integ(run, s.t0, t) * 0.3 + (t - s.t0) * 0.05, 0.75 * (1 - boilK), (u, a, b) => [-4.8 + a * 9.6, -1.8 + u * (top + 1.8), -1.3 - b * 1.4]);
      boil.set((t - s.t0) * 0.7, boilK, (u, a, b) => [-5.4 + a * 10.8, -1.8 + u * (top + 1.6), -0.6 - b * 2.8]);
      steam((t - s.t0) * 0.35, boilK, (u, sp) => { sp.position.set(sp.userData.dx * 11, top + 0.2 + u * 4.5, -2 + sp.userData.dz * 2); sp.scale.setScalar(1.2 + u * 3.2); });
      return [['USED FUEL: STILL HOT', v3(-2.4, -2.0, -1.3), s.lab(0), -40, -110], ['PUMP', v3(-9.2, -0.4, -0.6), s.lab(1), -10, -120], ['DIESEL GENERATOR', v3(9.6, -3.6, -0.8), s.lab(2), -40, -120],
        ['NO DIESEL = NO PUMP', v3(9.6, -3.6, -0.8), s.lab(3), -40, -120], ['BOILING OFF', v3(0, top + 0.6, -1.8), s.lab(4), 0, -110]];
    },
  };
}

// ================================================================ 4. the subway under the water table: leaks, the sump pump, then the flood
function subwayDia() {
  const g = new THREE.Group(); backdrop(g, 70, 40, -16, '#3a4a5a');
  const W = 10, T = 4.5, B = -7.5, WT = 0.6, DEP = 4;
  const arch = (r, yb) => { const p = new THREE.Path(); p.moveTo(-r, -6.9); p.lineTo(-r, yb); p.absarc(0, yb, r, Math.PI, 0, true); p.lineTo(r, -6.9); p.lineTo(-r, -6.9); return p; };
  const shp = (y0, y1, hole) => { const s = new THREE.Shape(); s.moveTo(-W, y0); s.lineTo(W, y0); s.lineTo(W, y1); s.lineTo(-W, y1); s.lineTo(-W, y0); if (hole) s.holes.push(hole); return s; };
  const ext = (s, m) => mesh(g, new THREE.ExtrudeGeometry(s, { depth: DEP, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, -DEP), m, [0, 0, 0]);
  ext(shp(T - 0.5, T), std('#2a2a2c', { roughness: 0.9 }));                                  // asphalt
  ext(shp(WT, T - 0.5), soil('#b49a72', 2));                                                // dry soil
  const wet = ext(shp(B, WT, arch(3.6, -4.6)), soil('#5a5a58', 3)); void wet;               // wet soil below the water table
  const lin = new THREE.Shape(); lin.moveTo(-3.6, -6.9); lin.lineTo(-3.6, -4.6); lin.absarc(0, -4.6, 3.6, Math.PI, 0, true); lin.lineTo(3.6, -6.9); lin.lineTo(-3.6, -6.9); lin.holes.push(arch(3.1, -4.6));
  mesh(g, new THREE.ExtrudeGeometry(lin, { depth: DEP, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, -DEP), std('#a8a49a', { roughness: 0.8 }), [0, 0, 0]);
  box(g, 7.2, 0.6, DEP, std('#6a645a'), 0, -7.2, -DEP / 2);
  box(g, 6.2, 5.6, 0.2, std('#4a4c4e', { roughness: 0.9 }), 0, -4.2, -DEP + 0.1);
  for (const x of [-0.9, 0.9]) box(g, 0.12, 0.14, DEP, std('#9aa0a8', { metalness: 0.8 }), x, -6.8, -DEP / 2);
  const lampM = glowM('#fff2d0', 2.2); box(g, 0.25, 0.08, DEP - 0.2, lampM, 0, -1.15, -DEP / 2);
  const tl = new THREE.PointLight('#fff0d8', 12, 10, 1.5); tl.position.set(0, -2.0, -1.0); g.add(tl);
  // the water table line (a bright wavy band on the cut face)
  const wtl = mesh(g, new THREE.PlaneGeometry(2 * W, 0.12), new THREE.MeshBasicMaterial({ color: '#5ab8ff' }), [0, WT, 0.01], { cast: false }); wtl.userData.noOcclude = true;
  const wetTint = mesh(g, new THREE.PlaneGeometry(2 * W, WT - B), new THREE.MeshBasicMaterial({ color: '#3a7ac8', transparent: true, opacity: 0.0, depthWrite: false }), [0, (WT + B) / 2, 0.012], { cast: false }); wetTint.userData.noOcclude = true;
  // the street on top: blocks, a car, a tree
  const r = mulberry(4);
  for (let i = 0; i < 6; i++) { const h = 2 + r() * 4; box(g, 2.2, h, 3, std(['#b8a890', '#8a9aa8', '#c8b8a0'][i % 3], { roughness: 0.8 }), -8.5 + i * 3.4, T + h / 2, -2.6); }
  box(g, 1.6, 0.6, 0.8, std('#c83a3a', { roughness: 0.4 }), -2, T + 0.35, -0.8);
  const sun = mesh(g, new THREE.SphereGeometry(1.0, 24, 16), glowM('#ffd27a', 3), [7, T + 7, -6], { cast: false }); sun.userData.noOcclude = true;
  // seepage: water creeping through the wet soil to the tunnel, then dripping from the lining
  const seep = swarm(g, 60, '#7ac8ff', 0.06, 21), drip = swarm(g, 30, '#bfe4ff', 0.05, 22);
  // the sump and its pump (right of the track), the riser pipe up to the street drain
  const pumpG = new THREE.Group(); pumpG.position.set(2.3, -6.5, -0.8); g.add(pumpG);
  cyl(pumpG, 0.38, 0.38, 0.8, std('#2f6fb0', { metalness: 0.4 }), 0, 0, 0, 20);
  const imp = new THREE.Group(); imp.position.set(0, 0.0, 0.4); pumpG.add(imp);
  for (let i = 0; i < 4; i++) { const b = box(imp, 0.06, 0.34, 0.04, std('#e8e8e8'), 0, 0, 0); b.rotation.z = i * 0.785 * 2; }
  const RIS = [[2.3, -6.1, -0.8], [2.3, -2.8, -0.8], [6.2, -0.6, -0.8], [6.2, T - 0.2, -0.8], [9.5, T - 0.2, -0.8]];
  pipe(g, RIS, 0.16); const fR = flow(g, RIS, 40, '#7ac8ff', 0.09);
  const flood = mesh(g, new THREE.BoxGeometry(6.2, 1, DEP - 0.3), clear('#3a7ac0', 0.55), [0, -6.9, -DEP / 2], { cast: false }); flood.userData.noOcclude = true;
  return {
    g, update(t, s) {
      const run = (x) => 1 - smooth(ramp(x, s.off, s.off + 0.6)), on = run(t), ph = integ(run, s.t0, t);
      lampM.emissiveIntensity = 2.2 * (t < s.off ? 1 : t < s.off + 0.25 ? (Math.sin(t * 60) > 0 ? 1 : 0.2) : 0); tl.intensity = 12 * lampM.emissiveIntensity / 2.2;
      imp.rotation.z = -ph * 18; fR.set(ph * 0.3, 0.2 + 0.8 * on);
      wetTint.material.opacity = 0.18 * smooth(ramp(t, s.wt, s.wt + 0.5)) * (0.75 + 0.25 * Math.sin(t * 4));
      wtl.scale.y = 1 + 0.6 * smooth(ramp(t, s.wt, s.wt + 0.3)) * (1 - smooth(ramp(t, s.wt + 2.5, s.wt + 3.2)));
      sun.scale.setScalar(Math.max(0.001, smooth(ramp(t, s.sunny, s.sunny + 0.4))));
      const leak = smooth(ramp(t, s.leak, s.leak + 0.6));
      seep.set((t - s.t0) * 0.25, 0.9 * leak, (u, a, b) => { const ang = Math.PI * (0.1 + a * 0.8), R0 = 9.6 - b * 2, R1 = 3.7; const R = lerp(R0, R1, u); return [Math.cos(ang) * R * (a < 0.5 ? 1 : 1), Math.min(WT - 0.1, -4.6 + Math.sin(ang) * R), 0.03]; });
      drip.set((t - s.t0) * 0.8, leak, (u, a, b) => [-2.6 + a * 5.2, -1.4 - u * 5.0 * (0.4 + b * 0.6), -0.4 - b * 3.0]);
      const lev = 0.3 + 4.6 * smooth(ramp(t, s.flood0, s.flood1));
      flood.scale.y = lev; flood.position.y = -6.9 + lev / 2;
      return [['WATER TABLE', v3(-7.0, WT, 0), s.lab(0), 30, -70], ['WATER LEAKS IN', v3(-2.6, -2.2, 0), s.lab(1), -150, -40], ['PUMP', v3(2.3, -6.2, -0.4), s.lab(2), 110, -40], ['NO POWER', v3(0, -1.2, -1), s.lab(3), 0, -80]];
    },
  };
}

// ================================================================ 5. city water: a pump station pushes water up a riser into every floor
function towerDia() {
  const g = new THREE.Group(); backdrop(g, 80, 46, -18);
  box(g, 30, 0.4, 6, std('#5a5650'), 0, -0.2, -2); box(g, 30, 3.0, 6, soil('#7a6650', 6), 0, -1.9, -2);
  const MAIN = [[-13, -1.6, -0.6], [-7.6, -1.6, -0.6]], OUT = [[-6.4, -1.6, -0.6], [2.6, -1.6, -0.6], [2.6, -0.4, -0.6]];
  pipe(g, [...MAIN, [-7, -1.6, -0.6], ...OUT], 0.26);
  // the pump station (cut open)
  const ps = new THREE.Group(); ps.position.set(-7, 0, -1.4); g.add(ps);
  box(ps, 3.6, 3.4, 0.2, std('#b8b0a0'), 0, 1.7, -1.2); box(ps, 0.2, 3.4, 2.6, std('#b8b0a0'), -1.8, 1.7, 0); box(ps, 0.2, 3.4, 2.6, std('#b8b0a0'), 1.8, 1.7, 0); box(ps, 3.8, 0.25, 2.8, std('#8a2a2a'), 0, 3.5, 0);
  const pmp = new THREE.Group(); pmp.position.set(0, -1.6 + 0, 0.8); ps.add(pmp);
  cyl(pmp, 0.6, 0.6, 0.8, std('#2f6fb0', { metalness: 0.4 }), 0, 0, 0, 24).rotation.x = Math.PI / 2;
  const imp = new THREE.Group(); imp.position.set(0, 0, 0.42); pmp.add(imp);
  for (let i = 0; i < 5; i++) { const b = box(imp, 0.08, 0.48, 0.04, std('#e8e8e8'), 0, 0, 0); b.rotation.z = i * 1.2566; }
  cyl(ps, 0.4, 0.4, 0.9, std('#4a4a4a'), 0, 0.2, 0.8, 16);
  // a pressure gauge on the station wall
  const dial = new THREE.Group(); dial.position.set(0, 2.2, -1.05); ps.add(dial);
  cyl(dial, 0.55, 0.55, 0.08, std('#f4f2ec'), 0, 0, 0, 32).rotation.x = Math.PI / 2;
  const needle = box(dial, 0.05, 0.45, 0.02, std('#c82a2a'), 0, 0.2, 0.06); needle.geometry.translate(0, 0.0, 0); const nd = new THREE.Group(); nd.position.set(0, 0, 0.06); dial.add(nd); nd.add(needle); needle.position.set(0, 0.2, 0);
  // the building: six floors cut open, a riser up the left side, a tap and a sink on each floor
  const FL = 6, FH = 2.6, X0 = 2.6, X1 = 10;
  box(g, X1 - X0 + 0.6, FL * FH + 0.4, 0.3, std('#d8d0c0'), (X0 + X1) / 2, FL * FH / 2, -3.6);
  for (let i = 0; i <= FL; i++) box(g, X1 - X0 + 0.6, 0.3, 3.6, std('#a8a29a'), (X0 + X1) / 2, i * FH, -1.9);
  box(g, 0.3, FL * FH, 3.6, std('#c8c0b0'), X1 + 0.3, FL * FH / 2, -1.9);
  const RIS = [[2.6, -0.4, -0.6], [2.6, FL * FH - 1.2, -0.6]];
  pipe(g, RIS, 0.18);
  const col = mesh(g, new THREE.CylinderGeometry(0.15, 0.15, 1, 12), new THREE.MeshStandardMaterial({ color: '#4a9ae8', transparent: true, opacity: 0.8 }), [2.6, 0, -0.6], { cast: false }); col.userData.noOcclude = true;
  const fMain = flow(g, MAIN, 14, '#7ac8ff', 0.1), fOut = flow(g, OUT, 22, '#7ac8ff', 0.1), fRis = flow(g, RIS, 44, '#7ac8ff', 0.09);
  const streams = [], branches = [];
  for (let i = 0; i < FL; i++) {
    const y = i * FH + 1.5, B = [[2.6, y, -0.6], [7.6, y, -0.6], [7.6, y - 0.2, -0.6]];
    pipe(g, B, 0.08); branches.push(flow(g, B, 10, '#7ac8ff', 0.06));
    box(g, 1.2, 0.5, 0.8, std('#e8e8e8'), 7.6, i * FH + 0.95, -0.6); box(g, 0.9, 0.12, 0.6, std('#9ab0c0'), 7.6, i * FH + 1.15, -0.6);
    const st = mesh(g, new THREE.CylinderGeometry(0.035, 0.05, 0.35, 8), new THREE.MeshStandardMaterial({ color: '#8ad0ff', transparent: true, opacity: 0.9 }), [7.6, y - 0.4, -0.6], { cast: false }); st.userData.noOcclude = true; streams.push(st);
    // a window glow per flat
    box(g, 1.4, 1.1, 0.05, glowM('#ffe0a0', 0.6), 4.6, i * FH + 1.4, -3.4);
  }
  return {
    g, update(t, s) {
      const run = (x) => 1 - smooth(ramp(x, s.off, s.off + 0.7)), ph = integ(run, s.t0, t);
      const p = lerp(1, 0.0, smooth(ramp(t, s.off + 0.3, s.off + 2.6)));   // pressure: falls after the pumps stop
      imp.rotation.z = -ph * 16; nd.rotation.z = lerp(1.8, -0.2, p) - 1.0;
      fMain.set(ph * 0.4, 1); fOut.set(ph * 0.4, 0.25 + 0.75 * run(t));
      const hcol = p * (FL * FH - 0.2) + 0.2; col.scale.y = hcol + 0.4; col.position.y = -0.4 + (hcol + 0.4) / 2;
      fRis.set(ph * 0.3, run(t));
      for (let i = 0; i < FL; i++) { const has = clamp((hcol - (i * FH + 1.5)) / 0.8, 0, 1); streams[i].scale.set(1, Math.max(0.01, has), 1); streams[i].position.y = i * FH + 1.3 - 0.175 * has; streams[i].visible = has > 0.02; branches[i].set(ph * 0.5 + i * 0.1, has * run(t) * 0.9 + has * 0.1); }
      return [['PUMP STATION', v3(-7, 3.6, -0.6), s.lab(0), 0, -80], ['WATER PUSHED UP', v3(2.6, 8, -0.6), s.lab(1), -150, 0], ['PRESSURE', v3(-7, 2.2, -2.4), s.lab(2), -130, -40], ['TOP FLOORS RUN DRY FIRST', v3(7.6, FL * FH - 1.2, -0.6), s.lab(3), 0, -80]];
    },
  };
}

// ================================================================ 6. freeze-thaw: water in a crack freezes, swells, the crack grows, grass moves in
function crackDia() {
  const g = new THREE.Group(); backdrop(g, 30, 18, -6, '#4a5260');
  const asphaltT = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#3a3a3c'; x.fillRect(0, 0, w, h); const r = mulberry(5); for (let i = 0; i < 1400; i++) { const c = 60 + r() * 90; x.fillStyle = `rgb(${c},${c},${c - 6})`; x.beginPath(); x.arc(r() * w, r() * h, 0.6 + r() * 2.4, 0, 6.28); x.fill(); } }, { repeat: [2, 1] });
  const asph = new THREE.MeshStandardMaterial({ map: asphaltT, roughness: 0.92 });
  const half = (s) => { const sh = new THREE.Shape(s < 0 ? [[-2.6, 0], [-0.07, 0], [-0.02, -0.55], [-2.6, -0.55]].map(([x, y]) => new THREE.Vector2(x, y)) : [[2.6, 0], [0.07, 0], [0.02, -0.55], [2.6, -0.55]].map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ExtrudeGeometry(sh, { depth: 2.4, bevelEnabled: false }).translate(0, 0, -2.4); };
  const L = mesh(g, half(-1), asph, [0, 0, 0]), R = mesh(g, half(1), asph, [0, 0, 0]);
  box(g, 5.6, 0.7, 2.4, soil('#8a7a62', 9), 0, -0.9, -1.2);
  // the water/ice wedge in the gap (unit wedge: top width 1, depth 0.55)
  const wsh = new THREE.Shape([[-0.5, 0], [0.5, 0], [0, -0.55]].map(([x, y]) => new THREE.Vector2(x, y)));
  const wedgeM = new THREE.MeshStandardMaterial({ color: '#3a8ae0', transparent: true, opacity: 0.75, roughness: 0.1 });
  const wedge = mesh(g, new THREE.ExtrudeGeometry(wsh, { depth: 2.4, bevelEnabled: false }).translate(0, 0, -2.4), wedgeM, [0, 0, 0.001], { cast: false }); wedge.userData.noOcclude = true;
  const snow = [-1, 1].map((sx) => box(g, 2.5, 0.06, 2.4, std('#f4f8fc', { roughness: 0.6 }), sx * 1.35, 0.03, -1.2));
  const drops = swarm(g, 26, '#9ad8ff', 0.035, 31);
  // grass in the crack, roots under it
  const blades = []; const r = mulberry(8);
  for (let i = 0; i < 14; i++) { const b = mesh(g, new THREE.ConeGeometry(0.03, 1, 5).translate(0, 0.5, 0), std('#5a9a3a', { roughness: 0.8 }), [0, -0.05, -0.2 - r() * 2.0], { cast: false }); b.rotation.z = (r() - 0.5) * 0.5; b.userData.h = 0.4 + r() * 0.5; blades.push(b); }
  const roots = []; for (let i = 0; i < 6; i++) { const b = mesh(g, new THREE.CylinderGeometry(0.012, 0.02, 1, 5).translate(0, -0.5, 0), std('#c8b088'), [0, -0.5, -0.3 - i * 0.35], { cast: false }); b.rotation.z = (i % 2 ? 1 : -1) * (0.2 + i * 0.05); roots.push(b); }
  return {
    g, update(t, s) {
      const fill = smooth(ramp(t, s.water, s.water + 0.9));
      const ice = smooth(ramp(t, s.freeze, s.freeze + 0.5)), swell = smooth(ramp(t, s.swell, s.swell + 0.35));
      const cyc = smooth(ramp(t, s.bigger, s.bigger + 0.4)) - smooth(ramp(t, s.bigger + 0.5, s.bigger + 0.8)) * 0.0;
      const grow2 = smooth(ramp(t, s.bigger + 0.2, s.bigger + 0.6));
      const gap = 0.1 + 0.12 * swell + 0.16 * grow2;   // half-gap at the top
      L.position.x = -(gap - 0.07); R.position.x = gap - 0.07; L.rotation.z = (gap - 0.07) * 0.12; R.rotation.z = -(gap - 0.07) * 0.12;
      wedge.scale.set(2 * gap, Math.max(0.01, fill), 1); wedge.position.y = -0.55 * (1 - fill) + 0.04 * swell * (1 - smooth(ramp(t, s.bigger, s.bigger + 0.3)));
      const ic = ice * (1 - smooth(ramp(t, s.bigger + 1.4, s.bigger + 1.8)) * 0);
      wedgeM.color.set('#3a8ae0').lerp(new THREE.Color('#dff2ff'), ic); wedgeM.roughness = lerp(0.1, 0.35, ic); wedgeM.opacity = lerp(0.75, 0.92, ic);
      void cyc;
      snow.forEach((m) => { m.visible = ice > 0.02; m.scale.y = Math.max(0.01, ice * (1 - smooth(ramp(t, s.grass - 0.3, s.grass + 0.2)))); });
      drops.set((t - s.t0) * 1.4, smooth(ramp(t, s.water - 0.3, s.water)) * (1 - smooth(ramp(t, s.freeze - 0.2, s.freeze + 0.1))), (u, a, b) => [(a - 0.5) * 0.5 * (1 - u), 1.6 - u * 1.65, -0.3 - b * 1.8]);
      const gr = smooth(ramp(t, s.grass, s.grass + 0.8));
      blades.forEach((b) => { b.scale.set(1, Math.max(0.001, gr * b.userData.h * 1.6), 1); b.visible = gr > 0.01; });
      roots.forEach((b) => { b.scale.set(1, Math.max(0.001, gr * 0.7), 1); b.visible = gr > 0.01; });
      return [['WATER GETS IN', v3(0, -0.2, 0), s.lab(0), -170, -60], ['IT FREEZES', v3(0, -0.2, 0), s.lab(1), -170, -60], ['ICE TAKES ~9% MORE ROOM', v3(0, 0.0, 0), s.lab(2), 0, -120], ['THE CRACK GROWS', v3(gap, -0.3, 0), s.lab(3), 170, 40]];
    },
  };
}

// ================================================================ 7. the station's orbit: air drag pulls it down, boosts push it back; then no boosts
function orbitDia() {
  const g = new THREE.Group();
  const earth = makePlanet(5, 3); g.add(earth);
  const atm = mesh(g, new THREE.SphereGeometry(5.55, 48, 32), new THREE.MeshBasicMaterial({ color: '#5aa8ff', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide }), [0, 0, 0], { cast: false }); atm.userData.noOcclude = true;
  const atm2 = mesh(g, new THREE.SphereGeometry(5.25, 48, 32), new THREE.MeshBasicMaterial({ color: '#8ac8ff', transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }), [0, 0, 0], { cast: false }); atm2.userData.noOcclude = true;
  // the target orbit: a ring of dots
  const RO = 6.8; const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.025, 6, 4), new THREE.MeshBasicMaterial({ color: '#9ab0c8' }), 120); const M = new THREE.Matrix4();
  for (let i = 0; i < 120; i++) { const a = i / 120 * 6.283; M.makeTranslation(Math.cos(a) * RO, 0, Math.sin(a) * RO); dots.setMatrixAt(i, M); } dots.userData.noOcclude = true; g.add(dots);
  const st = makeStation(); st.scale.setScalar(0.011); g.add(st);
  const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: blot('rgba(255,220,140,1)', 'rgba(255,120,40,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); flame.userData.noOcclude = true; g.add(flame);
  const heat = new THREE.Sprite(new THREE.SpriteMaterial({ map: blot('rgba(255,170,90,1)', 'rgba(255,80,20,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); heat.userData.noOcclude = true; g.add(heat);
  const N = 240, trailG = new THREE.BufferGeometry(); trailG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const trail = new THREE.Line(trailG, new THREE.LineBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.85 })); trail.userData.noOcclude = true; g.add(trail);
  return {
    g, earth,
    update(t, s) {
      earth.rotation.y = t * 0.03;
      // radius: sinks a little (exaggerated), a boost at each s.boosts time puts it back; after s.last no more boosts, it spirals in
      const rad = (x) => { let last = s.t0 - 0.2; for (const b of s.boosts) if (x >= b) last = b; const sinceB = x - last; let r = RO - 0.22 * Math.min(1, sinceB / 2.2) * (sinceB / 2.2); if (x > s.last) r -= 0.35 * (x - s.last) ** 2; return Math.max(5.05, r); };
      const ang = (x) => (x - s.t0) * 0.55 + 0.4;
      const P = (x) => { const r = rad(x), a = ang(x); return v3(Math.cos(a) * r, 0, Math.sin(a) * r); };
      const p = P(t); st.position.copy(p); st.rotation.y = -ang(t) + Math.PI / 2;
      const pa = trailG.attributes.position; for (let i = 0; i < N; i++) { const q = P(Math.max(s.t0, t - (i / N) * 5)); pa.setXYZ(i, q.x, q.y, q.z); } pa.needsUpdate = true;
      let bk = 0; for (const b of s.boosts) bk = Math.max(bk, t > b - 0.05 && t < b + 0.7 ? Math.sin(clamp((t - b + 0.05) / 0.75, 0, 1) * Math.PI) : 0);
      flame.position.copy(p).add(v3(-Math.sin(ang(t)), 0, Math.cos(ang(t))).multiplyScalar(-0.35)); flame.scale.setScalar(0.6 * bk + 0.001); flame.material.opacity = bk;
      const hk = clamp((5.6 - rad(t)) / 0.5, 0, 1); heat.position.copy(p); heat.scale.setScalar(0.2 + 1.2 * hk); heat.material.opacity = hk;
      return [['AIR DRAG PULLS IT DOWN', p.clone(), s.lab(0), 60, -90], ['BOOST!', p.clone(), s.lab(1), 60, -90], ['NO MORE BOOSTS', p.clone(), s.lab(2), 60, -90], ['BURNS UP', p.clone(), s.lab(3), 60, -90]];
    },
  };
}

// ================================================================ 8. a leaking roof: drips land on a rafter and it rots from the inside
function roofDia() {
  const g = new THREE.Group(); backdrop(g, 40, 24, -10, '#4a5058');
  const wood = new THREE.MeshStandardMaterial({ map: woodTex('#b08a5a', { planks: 1, seams: 0, grain: 1.2, seed: 4 }), roughness: 0.75 });
  const shM = std('#4a4c52', { roughness: 0.85 }), boardM = std('#9a7a52', { roughness: 0.9 });
  const pitch = 0.62, span = 4.2, D = 3;
  const sides = [];
  for (const s of [-1, 1]) {
    const side = new THREE.Group(); side.position.set(0, 2.6, 0); side.rotation.z = -s * pitch; g.add(side); sides.push(side);
    for (let k = 0; k < 4; k++) box(side, span, 0.36, 0.14, wood, s * span / 2, -0.18, -0.15 - k * 0.8);   // rafters
    box(side, span + 0.1, 0.06, D, boardM, s * span / 2, 0.03, -D / 2);                                  // boards
    for (let i = 0; i < 9; i++) for (let k = 0; k < 6; k++) { if (s < 0 && i === 3 && k === 0) continue; box(side, 0.5, 0.05, 0.48, shM, s * (0.3 + i * 0.47), 0.1 + (i % 2) * 0.01, -0.25 - k * 0.5); }
  }
  box(g, 7.6, 0.24, 0.2, wood, 0, 0.0, -0.2);                        // the ceiling joist
  box(g, 7.6, 0.08, D, std('#e8e4dc'), 0, -0.16, -D / 2);             // the ceiling
  // the leak: a gap in the shingles on the left slope above the front rafter
  const hole = sides[0].localToWorld(v3(-(0.3 + 3 * 0.47), 0.1, -0.25)); g.worldToLocal(hole);
  const hitL = v3(-(0.3 + 3 * 0.47), 0.0, -0.15); const hit = sides[0].localToWorld(hitL.clone()); g.worldToLocal(hit);
  const rain = swarm(g, 60, '#cfe4ff', 0.025, 41), drip = swarm(g, 10, '#9ad8ff', 0.04, 42);
  // rot: a dark stain on the outside, and a dark core spreading inside the beam (seen on the cut face)
  const rotTex = canvasTex(256, 128, (x, w, h) => { const r = mulberry(3); const gr = x.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(40,24,12,0.95)'); gr.addColorStop(0.7, 'rgba(60,40,20,0.7)'); gr.addColorStop(1, 'rgba(60,40,20,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); for (let i = 0; i < 120; i++) { x.fillStyle = `rgba(${200 + r() * 40},${210 + r() * 30},${200},${0.25 * r()})`; x.fillRect(r() * w, h * 0.3 + r() * h * 0.4, 2, 2); } });
  const rot = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.32), new THREE.MeshBasicMaterial({ map: rotTex, transparent: true, depthWrite: false })); rot.userData.noOcclude = true;
  sides[0].add(rot); rot.position.set(hitL.x, -0.18, -0.15 + 0.071);
  const wet = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.14), new THREE.MeshBasicMaterial({ color: '#4a3220', transparent: true, opacity: 0, depthWrite: false })); wet.rotation.x = -Math.PI / 2; wet.userData.noOcclude = true; sides[0].add(wet); wet.position.set(hitL.x, 0.001, -0.15);
  return {
    g, update(t, s) {
      rain.set((t - s.t0) * 1.6, 0.7, (u, a, b) => [(a - 0.5) * 12, 7 - u * 6, -b * 3.2]);
      const leak = smooth(ramp(t, s.leak, s.leak + 0.4));
      drip.set((t - s.t0) * 1.3, leak, (u, a) => [hole.x + (a - 0.5) * 0.05, hole.y - u * (hole.y - hit.y - 0.05), hole.z]);
      const wk = smooth(ramp(t, s.wet, s.wet + 1.2)); wet.material.opacity = 0.7 * wk; wet.scale.set(0.4 + wk, 1, 1);
      const rk = smooth(ramp(t, s.rot, s.rot + 1.6)); rot.scale.set(Math.max(0.01, 0.3 + rk * 1.6), Math.max(0.01, rk), 1); rot.material.opacity = rk;
      sides[0].rotation.z = pitch + 0.03 * rk;
      return [['ONE LEAK', hole.clone(), s.lab(0), -40, -90], ['WET WOOD', hit.clone(), s.lab(1), -160, 40], ['ROTS FROM THE INSIDE', hit.clone().add(v3(0, -0.2, 0.1)), s.lab(2), -60, 120]];
    },
  };
}

// ================================================================ 9. copper and its green patina: a thin shield that rain can't get through
function patinaDia() {
  const g = new THREE.Group(); backdrop(g, 24, 14, -5, '#3a5250');
  const cu = new THREE.MeshStandardMaterial({ color: '#d0794a', metalness: 1, roughness: 0.22 });
  box(g, 4.6, 0.5, 2.6, cu, 0, -0.25, -1.3);
  const pat = box(g, 4.6, 0.1, 2.6, new THREE.MeshStandardMaterial({ color: '#5aae94', roughness: 0.75 }), 0, 0.05, -1.3);
  const drops = swarm(g, 40, '#bfe4ff', 0.04, 51);
  return {
    g, update(t, s) {
      const k = smooth(ramp(t, s.coat, s.coat + 0.9)); pat.scale.y = Math.max(0.01, k); pat.position.y = 0.05 * k;
      const top = 0.1 * k + 0.0;
      // drops fall, hit the top and bounce off sideways
      drops.set((t - s.t0) * 0.9, 0.9, (u, a, b) => { const x0 = (a - 0.5) * 4.0, z = -0.2 - b * 2.2; if (u < 0.6) return [x0, 2.4 - (u / 0.6) * (2.4 - top - 0.04), z]; const v = (u - 0.6) / 0.4; return [x0 + (a < 0.5 ? -1 : 1) * v * 0.9, top + 0.04 + Math.sin(v * Math.PI) * 0.35, z]; });
      return [['COPPER SKIN (~2.4 MM)', v3(-1.4, -0.25, 0), s.lab(0), -60, 110], ['GREEN PATINA = A SHIELD', v3(0.8, 0.08, 0), s.lab(1), 60, -110], ['COPPER UNDER IT: ALMOST UNTOUCHED', v3(1.2, -0.3, 0), s.lab(2), 60, 120]];
    },
  };
}

export function buildExplain(parent) {
  const D = { dam: damDia(), reactor: reactorDia(), pool: poolDia(), subway: subwayDia(), tower: towerDia(), crack: crackDia(), orbit: orbitDia(), roof: roofDia(), patina: patinaDia() };
  for (const k in D) { D[k].g.position.set(DX[k], 0, 0); parent.add(D[k].g); }
  noOcc; // (labels and particles are already excluded from the occlusion check)
  return D;
}
