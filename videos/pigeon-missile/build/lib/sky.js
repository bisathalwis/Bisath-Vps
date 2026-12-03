// The test flight (25.25 – 36.1 s): the pigeons' view, pecks, fins, the 2-of-3 vote, the target dead centre.
// The glide is integrated from a heading-error controller, so every fin deflection and bank follows the pecks.
import * as THREE from 'three';
import { v3, std, mesh, sph, glowTex, mulberry, noOcclude, WAVES_SEA, buoyancy, ramp, smooth, lerp, clamp } from './core.js';
import { addSky, aimSun, makeWater } from './world.js';
import { cloudTex as cloudTexL } from './core.js';
import { makePigeon, posePigeon, peckAt } from './rigs.js';
import { camAt } from './cam.js';
import { PG, drawShipPhoto } from './lab.js';

const T0 = 25.25, T1 = 36.1;
const SPEED = 46;                  // m/s glide speed (cartoon-slow so the camera can stay with it)
const SHIP = v3(0, 0, 0);
const START = v3(95, 125, 545);
const AIM = v3(0, 4, 0);           // aim point on the target's deck
const ERR0 = 0.16;                 // heading error at the start: the target sits left of the screen centre
const NOSE = -1.78;                // local x of the nose disk (missile flies toward local -x)

// ---------------------------------------------------------------- the flight: heading-error controller driven by pecks
const DT = 1 / 240;
const FLIGHT = [];
{
  let p = START.clone();
  const toAim = AIM.clone().sub(p); toAim.y = 0;
  let yaw = Math.atan2(toAim.x, toAim.z) - ERR0; // heading = atan2(dx, dz) of the travel direction; +err = target left
  let rate = 0;
  for (let t = T0 - 0.5; t <= T1 + 0.6; t += DT) {
    const dir = v3(Math.sin(yaw), 0, Math.cos(yaw));
    const want = AIM.clone().sub(p); want.y = 0;
    const err = Math.atan2(want.x, want.z) - yaw;
    const e = Math.atan2(Math.sin(err), Math.cos(err));
    // pecks only start steering at 27.9 s (the bird pecks left; the fins answer ~0.1 s later)
    const gain = t < 27.95 ? 0 : 1.6;
    const cmd = clamp(gain * e, -0.32, 0.32);
    rate += (cmd - rate) * Math.min(1, DT * 6);
    yaw += rate * DT;
    // glide slope: from 118 m down to deck height as the range closes
    const range = want.length();
    const y = 4 + (p.y - 4) * Math.max(0, 1 - (SPEED * DT) / Math.max(range, 1)) ;
    p = p.clone().add(dir.multiplyScalar(SPEED * DT));
    p.y = y;
    FLIGHT.push({ t, p, yaw, rate, err: e, cmd });
  }
}
function flightAt(t) {
  const i = clamp(Math.floor((t - (T0 - 0.5)) / DT), 0, FLIGHT.length - 2);
  const a = FLIGHT[i], b = FLIGHT[i + 1];
  const k = clamp((t - a.t) / DT, 0, 1);
  return { p: a.p.clone().lerp(b.p, k), yaw: a.yaw + (b.yaw - a.yaw) * k, rate: a.rate + (b.rate - a.rate) * k, err: a.err + (b.err - a.err) * k, cmd: a.cmd };
}

// ---------------------------------------------------------------- props
function makeWarship() {
  const g = new THREE.Group();
  const grey = std(0x8c959c, { roughness: 0.6, metalness: 0.2 }), dark = std(0x5c656c, { roughness: 0.6, metalness: 0.2 }), deck = std(0x6f6a5e, { roughness: 0.85 });
  const sh = new THREE.Shape();
  sh.moveTo(-26, -3.6); sh.lineTo(18, -3.6); sh.quadraticCurveTo(28, -2.2, 31, 0); sh.quadraticCurveTo(28, 2.2, 18, 3.6); sh.lineTo(-26, 3.6); sh.quadraticCurveTo(-28, 0, -26, -3.6);
  const hull = new THREE.ExtrudeGeometry(sh, { depth: 5.5, bevelEnabled: false });
  hull.rotateX(-Math.PI / 2); hull.translate(0, -2.2, 0);
  mesh(g, hull, grey);
  const dk = new THREE.ShapeGeometry(sh); dk.rotateX(-Math.PI / 2); dk.translate(0, 3.31, 0);
  mesh(g, dk, deck);
  mesh(g, new THREE.BoxGeometry(12, 3.2, 5), grey, [-2, 4.9, 0]);
  mesh(g, new THREE.BoxGeometry(5, 2.6, 4), grey, [0, 7.8, 0]);
  mesh(g, new THREE.BoxGeometry(3, 1.4, 4.4), dark, [1, 9.8, 0]);
  mesh(g, new THREE.CylinderGeometry(1.2, 1.4, 5, 16), dark, [-6, 8.5, 0]).rotation.z = 0.12;
  mesh(g, new THREE.CylinderGeometry(0.2, 0.25, 12, 8), dark, [1, 14, 0]);
  for (const [x, rot] of [[14, 0], [20, 0], [-18, Math.PI]]) {
    const tur = new THREE.Group(); tur.position.set(x, 3.9, 0); tur.rotation.y = rot; g.add(tur);
    mesh(tur, new THREE.CylinderGeometry(1.9, 2.1, 1.3, 20), grey);
    for (const z of [-0.45, 0.45]) mesh(tur, new THREE.CylinderGeometry(0.16, 0.2, 6, 10).rotateZ(Math.PI / 2), dark, [3.4, 0.2, z]);
  }
  return g;
}
function makeMissile() {
  const g = new THREE.Group();
  const alu = std(0xc3c8cf, { metalness: 0.65, roughness: 0.32, side: THREE.DoubleSide });
  const dark = std(0x4a5058, { metalness: 0.5, roughness: 0.4 });
  // nose: same profile as the lab cone (open top canopy so the camera can see the birds: a cartoon cut-away)
  const prof = [];
  for (let i = 0; i <= 24; i++) { const k = i / 24, y = k * 1.78; prof.push(new THREE.Vector2(Math.max(0.2, 0.66 * (1 - k * k * 0.72)), y)); }
  const lathe = new THREE.LatheGeometry(prof, 48, Math.PI * 0.88, Math.PI * 1.24); // open on top (phi = pi/2 is +y after the rotation)
  lathe.rotateZ(Math.PI / 2);
  mesh(g, lathe, alu);
  const glass = new THREE.LatheGeometry(prof, 24, Math.PI * 0.12, Math.PI * 0.76);
  glass.rotateZ(Math.PI / 2);
  noOcclude(mesh(g, glass, new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.12, roughness: 0.02, metalness: 0.3, depthWrite: false, side: THREE.DoubleSide }), [0, 0, 0], { cast: false, recv: false }));
  mesh(g, new THREE.CircleGeometry(0.19, 40).rotateY(-Math.PI / 2), std(0x2a2d31, { metalness: 0.4, roughness: 0.4 }), [NOSE - 0.001, 0, 0]);
  const lensM = new THREE.MeshStandardMaterial({ color: 0x1a2a3a, metalness: 0.2, roughness: 0.05, emissive: 0x3a6a9a, emissiveIntensity: 0.3 });
  for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + (i * 2 * Math.PI) / 3; mesh(g, sph(0.05, 0.45, 1, 1), lensM, [NOSE - 0.02, Math.sin(a) * 0.1, Math.cos(a) * 0.1], { cast: false }); }
  // body, wings, cruciform tail with moving elevons
  mesh(g, new THREE.CylinderGeometry(0.66, 0.6, 3.6, 40, 1, true).rotateZ(Math.PI / 2), alu, [1.8, 0, 0]);
  mesh(g, new THREE.CircleGeometry(0.6, 40).rotateY(Math.PI / 2), dark, [3.6, 0, 0]);
  const wingG = new THREE.BoxGeometry(1.1, 0.06, 4.6);
  mesh(g, wingG, alu, [1.5, -0.1, 0]);
  const fins = [];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const fin = new THREE.Group(); fin.position.set(3.2, 0, 0); fin.rotation.x = a; g.add(fin);
    mesh(fin, new THREE.BoxGeometry(0.7, 0.05, 1.1), alu, [0, 0, 1.1]);
    const flap = new THREE.Group(); flap.position.set(0.35, 0, 1.1); fin.add(flap);
    mesh(flap, new THREE.BoxGeometry(0.32, 0.045, 1.0), std(0xb53a2a, { roughness: 0.5 }), [0.16, 0, 0]);
    fins.push(flap);
  }
  mesh(g, new THREE.BoxGeometry(0.4, 0.02, 0.4), std(0xf2f2f2), [1.0, 0.661, 0.0], { cast: false }); // white star roundel base
  // inside the nose: shelf, partitions, three pigeons and their screens
  const shelfY = -0.22;
  mesh(g, new THREE.BoxGeometry(0.9, 0.025, 1.08), std(0x6a6f76, { metalness: 0.4, roughness: 0.5 }), [-0.45, shelfY, 0]);
  for (const z of [-0.165, 0.165]) mesh(g, new THREE.BoxGeometry(0.75, 0.42, 0.012), std(0x7c8189, { metalness: 0.4, roughness: 0.5 }), [-0.5, shelfY + 0.21, z]);
  const birds = [], screens = [];
  for (const z of [-0.33, 0, 0.33]) {
    const q = makePigeon();
    q.root.scale.setScalar(PG * 0.92);
    q.root.position.set(-0.28, shelfY + 0.013, z);
    q.root.rotation.y = -Math.PI / 2;
    q.shadow.visible = false;
    g.add(q.root);
    posePigeon(q, { peck: 1 });
    g.updateMatrixWorld(true);
    const tp = g.worldToLocal(q.head.localToWorld(v3(0, -0.008, 0.075)));
    const c = document.createElement('canvas'); c.width = 256; c.height = 192;
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const sc = mesh(g, new THREE.PlaneGeometry(0.22, 0.165), new THREE.MeshBasicMaterial({ map: tx, color: new THREE.Color(1.3, 1.3, 1.25) }), [tp.x - 0.004, tp.y + 0.005, z], { cast: false });
    sc.rotation.y = Math.PI / 2;
    mesh(g, new THREE.BoxGeometry(0.015, 0.2, 0.26), std(0x1a1a1a, { roughness: 0.4 }), [tp.x - 0.013, tp.y + 0.005, z]);
    birds.push(q); screens.push({ c, tx, key: '' });
  }
  const inner = new THREE.PointLight(0xcfe6ff, 1.0, 1.6, 2);
  inner.position.set(-0.75, 0.1, 0);
  g.add(inner);
  return { g, fins, birds, screens };
}

// ---------------------------------------------------------------- build
export function buildSky(renderer) {
  const scene = new THREE.Scene();
  const L = addSky(scene, renderer, { elevation: 40, azimuth: 200, turbidity: 3, rayleigh: 1.3, fog: [0xc7dcea, 500, 2600] });
  // clouds far above and beyond the glide path (the missile must never fly through a sprite)
  {
    const r = mulberry(5);
    const tex = [1, 2, 3, 4].map((k) => cloudTexL(50 + k));
    for (let i = 0; i < 22; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex[i % 4], transparent: true, depthWrite: false, fog: false, opacity: 0.9 }));
      const a = -Math.PI * 0.9 + r() * Math.PI * 1.8, d = 1100 + r() * 900;
      sp.position.set(Math.sin(a) * d, 330 + r() * 220, -Math.cos(a) * d * 0.9 - 200);
      const sz = 260 + r() * 260; sp.scale.set(sz, sz * 0.4, 1);
      noOcclude(sp); scene.add(sp);
    }
  }
  const water = makeWater(WAVES_SEA, { flow: 0, size: 1500, segs: 380, deep: 0x0b3b54, shallow: 0x1d7a8c, hulls: [[SHIP.x, SHIP.z, 28, 3.8]] });
  water.material.uniforms.sunDir.value.copy(L.sun);
  water.material.uniforms.fogNear.value = 500; water.material.uniforms.fogFar.value = 2600;
  scene.add(water);
  const ship = makeWarship();
  ship.scale.setScalar(1.6); // cartoon-big so it reads at range
  scene.add(ship);
  const M = makeMissile();
  scene.add(M.g);

  // pecks: the middle bird pecks left of centre (27.6–28.4), the vote: left bird distracted, middle + right agree
  const PECKS = [
    [26.2, 32.3, 32.62, 32.94, 34.6, 35.3],                 // left (distracted 30.6–32.1)
    [26.0, 26.6, 27.6, 27.88, 28.16, 32.3, 32.62, 32.94, 34.5, 35.0, 35.5], // middle
    [26.4, 27.9, 28.3, 32.32, 32.64, 32.96, 34.8, 35.4],     // right
  ];

  function update(t) {
    water.material.uniforms.t.value = t;
    const b = buoyancy(WAVES_SEA, SHIP.x, SHIP.z, t, 0, { len: 50, beam: 7.2 });
    ship.position.set(SHIP.x, b.y - 0.4, SHIP.z);
    ship.rotation.set(b.roll * 0.4, 0.5, b.pitch * 0.4, 'YXZ');
    ship.updateMatrixWorld(true);
    const f = flightAt(t);
    // missile: local -x points along the travel direction; bank into the turn, a little pitch-down on the glide
    M.g.position.copy(f.p);
    M.g.rotation.set(0, f.yaw + Math.PI / 2, 0, 'YXZ');
    M.g.rotateX(-f.rate * 1.6);
    M.g.rotateZ(-0.08);
    M.g.updateMatrixWorld(true);
    // elevons answer the pecks ~0.1 s later; rudder pair yaws, elevator pair holds the glide
    const defl = clamp(f.rate * 2.2, -0.5, 0.5);
    M.fins.forEach((fl, i) => { fl.rotation.y = (i % 2 === 0 ? defl : 0.08 * Math.sin(t * 3)); });
    aimSun(L, f.p);
    // the screens show the real view: the target offset by the heading error
    const dx = clamp(-f.err / 0.6, -0.4, 0.4);
    M.screens.forEach((s, i) => { const k = (Math.round(dx * 200) / 200).toFixed(3); if (k === s.key) return; s.key = k; drawShipPhoto(s.c.getContext('2d'), 256, 192, { variant: 0, dx: +k, scale: 1 + 1.6 * ramp(t, 33, T1) }); s.tx.needsUpdate = true; });
    M.birds.forEach((q, i) => {
      const distracted = i === 0 ? smooth(ramp(t, 30.6, 30.9)) * (1 - smooth(ramp(t, 31.9, 32.2))) : 0;
      const pk = peckAt(PECKS[i], t);
      const left = i === 1 && t > 27.5 && t < 28.5 ? 0.35 : 0; // pecks at the left part of its screen
      q.root.updateMatrixWorld(true);
      posePigeon(q, { t: t + i, peck: pk * (1 - distracted), headYaw: left + distracted * 1.2, headPitch: -0.3 * distracted, lid: distracted > 0.5 ? 'open' : 'half', wing: distracted * (0.4 + 0.3 * Math.sin(t * 9)), preen: distracted * 0.6 });
    });

    // ------------------------------------------------ camera (keys in the missile's frame; it moves 46 m/s)
    const Lw = (x, y, z) => () => M.g.localToWorld(v3(x, y, z));
    const ahead = (d, dy = 0) => () => { const ff = flightAt(t); return ff.p.clone().add(v3(Math.sin(ff.yaw), 0, Math.cos(ff.yaw)).multiplyScalar(d)).add(v3(0, dy, 0)); };
    const target = () => AIM.clone().add(v3(0, 2, 0));
    // look points at a fixed short range: a 300 m look target next to a 1 m one makes the spline overshoot
    const toward = (pt, d = 14) => () => { const ff = flightAt(t); const p0 = ff.p; const q = (typeof pt === 'function' ? pt() : pt).clone().sub(p0).normalize().multiplyScalar(d); return p0.clone().add(q); };
    const cam = camAt([
      [T0, Lw(NOSE - 0.12, 0.02, 0), toward(ahead(300, -40)), 32],         // the pigeons' view: target left of centre
      [26.5, Lw(-1.2, 0.95, 0.0), toward(ahead(300, -45)), 38],
      [27.0, Lw(-1.0, 1.3, 0.45), Lw(-1.4, 0.0, 0.0), 44],
      [27.5, Lw(-0.55, 1.15, 0.75), Lw(-0.85, -0.05, 0.0), 46],     // looking down into the cockpit: the peck
      [28.5, Lw(2.6, 1.25, 1.7), Lw(3.35, 0.0, 0.3), 46],           // the fins answer
      [29.7, Lw(9, 3.2, 6.5), toward(ahead(60, -8), 6), 50],                    // back on target
      [30.9, Lw(-0.35, 1.25, 0.85), Lw(-0.75, -0.05, -0.2), 46],    // the distracted bird
      [32.4, Lw(-0.3, 1.3, -0.45), Lw(-0.78, -0.08, 0.1), 46],      // two out of three agree
      [33.8, Lw(6.5, 1.9, 0.2), toward(target, 8), 46],
      [35.0, Lw(-1.0, 0.85, 0.0), toward(target), 42],                       // dead centre
      [T1, Lw(NOSE - 0.3, 0.3, 0.0), toward(target), 38],
    ], t);
    const subjects = [];
    if (t > 27.3 && t < 27.8) subjects.push(['middle bird', M.birds[1].head.getWorldPosition(v3()), M.birds[1].root]);
    if (t > 30.9 && t < 31.9) subjects.push(['left bird', M.birds[0].head.getWorldPosition(v3()), M.birds[0].root]);
    if (t > 35.0) subjects.push(['target', target(), ship]);
    return { cam, subjects };
  }
  return { scene, update, bloom: [1.05, 0.3, 0.4], exposure: 0.62, vignette: 0.4, handheld: 0.5 };
}
