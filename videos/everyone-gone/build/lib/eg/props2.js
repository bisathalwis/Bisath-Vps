// More props: space hardware (generic), the subway section, the kitchen, the hotel room, a suburban house that rots,
// the concrete-pillar section, the island, the iron tower, the copper statue, the suspension bridge, bottles, the pyramid.
import * as THREE from 'three';
import { v3, clamp, mesh, std, mulberry, canvasTex, noiseTex, smooth, lerp } from '../core.js';
import { surfaceMaps, concreteMaps, surfaceMat, sandMaps, makeFarmhouse } from '../realworld.js';
import { fbm } from '../real.js';
import { glow } from './props.js';

const metal = (c, r = 0.35, m = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const gold = () => new THREE.MeshStandardMaterial({ color: '#d8a838', roughness: 0.25, metalness: 1 });
const panelTex = (c1, c2) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); g.strokeStyle = c2; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } });
const box = (p, w, h, d, m, pos, o) => mesh(p, new THREE.BoxGeometry(w, h, d), m, pos, o);
const cyl = (p, r1, r2, h, m, pos, seg = 16) => mesh(p, new THREE.CylinderGeometry(r1, r2, h, seg), m, pos);

// ---------------------------------------------------------------- space hardware (generic models)
export function makeStation() {   // a long truss with solar wings and modules
  const g = new THREE.Group();
  const truss = metal('#c8ccd2', 0.4, 0.7), white = std('#e8e8e4', { roughness: 0.5 }), cells = new THREE.MeshStandardMaterial({ map: panelTex('#2a3a7a', '#c0a050'), roughness: 0.3, metalness: 0.6, side: THREE.DoubleSide });
  box(g, 60, 1.6, 1.6, truss, [0, 0, 0]);
  for (const x of [-22, -14, 14, 22]) for (const s of [-1, 1]) { const p = box(g, 4.4, 0.05, 30, cells, [x, 0, s * 16.5]); void p; }
  for (const [x, z, L] of [[0, 4, 14], [0, -4, 10], [3, 9, 7], [-3, 12, 6]]) mesh(g, new THREE.CylinderGeometry(2.1, 2.1, L, 24).rotateX(Math.PI / 2), white, [x, -2.2, z]);
  for (const x of [-6, 6]) box(g, 8, 0.05, 3, metal('#e0e0e0', 0.6, 0.2), [x, 3, 0]);
  return g;
}
export function makeGPSsat() {
  const g = new THREE.Group();
  box(g, 1.8, 1.8, 2.2, gold(), [0, 0, 0]);
  const cells = new THREE.MeshStandardMaterial({ map: panelTex('#20306a', '#8a7a50'), roughness: 0.3, metalness: 0.6, side: THREE.DoubleSide });
  for (const s of [-1, 1]) { cyl(g, 0.06, 0.06, 2, metal('#aaa'), [s * 1.9, 0, 0]).rotation.z = Math.PI / 2; box(g, 5, 0.04, 1.9, cells, [s * 5.3, 0, 0]); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; cyl(g, 0.05, 0.08, 0.5, metal('#ddd'), [Math.cos(a) * 0.5, -1.2, Math.sin(a) * 0.5]); }
  return g;
}
export function makeProbe() {   // a probe with a big dish, booms and a golden disc
  const g = new THREE.Group();
  const dish = new THREE.Mesh(new THREE.SphereGeometry(2.4, 40, 16, 0, Math.PI * 2, 0, 0.55), std('#eeeeea', { roughness: 0.4, side: THREE.DoubleSide })); dish.rotation.x = Math.PI; dish.position.y = 2.6; g.add(dish);
  cyl(g, 0.05, 0.05, 1.4, metal('#ccc'), [0, 1.6, 0]);
  const bus = mesh(g, new THREE.CylinderGeometry(1.0, 1.0, 0.6, 10), metal('#b8b8b0', 0.4, 0.8), [0, 0.2, 0]);
  void bus;
  box(g, 0.06, 0.06, 6, metal('#bbb'), [0, 0.2, 3.6]); box(g, 0.06, 0.06, 4, metal('#bbb'), [-2.6, 0.2, -1.4]).rotation.y = 1;
  for (let i = 0; i < 3; i++) cyl(g, 0.22, 0.22, 0.8, metal('#888'), [1.8, -0.2 + i * 0.05, -1.6 - i * 0.9]);
  const rec = mesh(g, new THREE.CylinderGeometry(0.33, 0.33, 0.02, 48), gold(), [0, 0.2, 1.01]); rec.rotation.x = Math.PI / 2;
  g.userData.record = rec;
  return g;
}
// the golden record, big, for the close-up: grooves + simple etched diagrams (our own drawing)
export function makeRecord() {
  const tex = canvasTex(1024, 1024, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w / 2); gr.addColorStop(0, '#f4d27a'); gr.addColorStop(1, '#b88a2a'); g.fillStyle = gr; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, 7); g.fill();
    g.strokeStyle = 'rgba(90,60,10,0.25)'; for (let r = 120; r < 500; r += 3) { g.lineWidth = 1; g.beginPath(); g.arc(w / 2, h / 2, r, 0, 7); g.stroke(); }
    g.strokeStyle = 'rgba(70,45,5,0.85)'; g.lineWidth = 4;
    g.beginPath(); g.arc(w / 2, h / 2, 60, 0, 7); g.stroke();
    for (let k = 0; k < 14; k++) { const a = k / 14 * 6.28; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 140, h / 2 + Math.sin(a) * 140); g.lineTo(w / 2 + Math.cos(a) * (200 + (k % 3) * 60), h / 2 + Math.sin(a) * (200 + (k % 3) * 60)); g.stroke(); }
  });
  const g = new THREE.Group();
  const d = mesh(g, new THREE.CylinderGeometry(1, 1, 0.03, 96), [new THREE.MeshStandardMaterial({ color: '#c8a040', metalness: 1, roughness: 0.3 }), new THREE.MeshStandardMaterial({ map: tex, metalness: 1, roughness: 0.22 }), new THREE.MeshStandardMaterial({ color: '#b08830', metalness: 1, roughness: 0.3 })], [0, 0, 0]);
  d.rotation.x = Math.PI / 2;
  return g;
}
export function makeLander() {   // the descent stage: a gold-foil octagon on four legs (generic)
  const g = new THREE.Group();
  const foil = new THREE.MeshStandardMaterial({ map: noiseTex('#c8a048', 0.35, 4, 256, 60), metalness: 0.9, roughness: 0.35 });
  mesh(g, new THREE.CylinderGeometry(2.1, 2.1, 1.6, 8), foil, [0, 1.6, 0]);
  const leg = metal('#c0c0b8', 0.4, 0.8);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; const fx = Math.cos(a) * 3.6, fz = Math.sin(a) * 3.6; const st = v3(Math.cos(a) * 1.8, 1.8, Math.sin(a) * 1.8), en = v3(fx, 0.12, fz); const d = en.clone().sub(st); const b = mesh(g, new THREE.CylinderGeometry(0.07, 0.07, d.length(), 8), leg, [0, 0, 0]); b.position.copy(st).add(en).multiplyScalar(0.5); b.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); mesh(g, new THREE.CylinderGeometry(0.45, 0.5, 0.12, 20), leg, [fx, 0.06, fz]); }
  return g;
}
export function moonMaps() { return surfaceMaps({ N: 512, rep: 24, seed: 88, strength: 1.6, height: (x, y) => { let h = fbm(x / 26, y / 26, 5, 88); for (let k = 0; k < 3; k++) { const cx = ((k * 173) % 512), cy = ((k * 311) % 512), d = Math.hypot(x - cx, y - cy) / (20 + k * 12); h += d < 1 ? -0.3 * (1 - d * d) : d < 1.3 ? 0.15 * (1.3 - d) : 0; } return h; }, palette: (h, n) => { const v = 104 + 50 * h + 14 * n; return [v, v, v * 0.98]; }, rough: () => 0.97 }); }
export function makeBootprint() {   // ridged sole tread pressed into dust (a decal with a normal map)
  const T = surfaceMaps({ N: 256, rep: 1, seed: 5, strength: 9, height: (x, y) => { const u = (x - 128) / 60, v = (y - 128) / 118; const inS = (u * u) / (1 - 0.35 * (v > 0.2 ? 1 : 0)) + v * v < 1 && !(v > 0.15 && v < 0.32 && Math.abs(u) > 0.7); return inS ? 0.25 + ((Math.floor(y / 9) % 2) ? 0.12 : 0) : 0.6 + fbm(x / 9, y / 9, 2, 5) * 0.2; }, palette: (h) => { const v = 70 + 90 * h; return [v, v, v]; }, rough: () => 1 });
  return new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.68).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ ...T, transparent: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
}

// ---------------------------------------------------------------- the subway: a cut-away section under the street
export function makeSubway() {
  const g = new THREE.Group();
  const soil = surfaceMat(surfaceMaps({ N: 256, rep: 4, seed: 31, strength: 4, height: (x, y) => fbm(x / 16, y / 16, 4, 31), palette: (h, n) => [92 + 40 * h, 70 + 30 * h, 50 + 20 * n], rough: () => 1 }));
  const tile = new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#e6e2d6'; x.fillRect(0, 0, w, h); x.strokeStyle = '#a8a498'; x.lineWidth = 3; for (let i = 0; i <= 16; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, h); x.moveTo(0, i * 16 * 2); x.lineTo(w, i * 32); x.stroke(); } x.fillStyle = 'rgba(90,70,40,0.25)'; for (let i = 0; i < 40; i++) x.fillRect(Math.random() * w, 0, 6, Math.random() * h); }, { repeat: [6, 2] }), roughness: 0.4 });
  const conc = surfaceMat(concreteMaps(6, false), { color: '#9a9890' });
  // the soil block with the tunnel cut out: built as slabs around the tunnel (seen from the open side, +z)
  box(g, 60, 14, 4, soil, [0, -7, -6]);                // back wall of earth
  box(g, 60, 3, 10, soil, [0, -15.5, -1]);             // under
  box(g, 60, 0.6, 10, conc, [0, -0.3, -1]);            // street slab
  const road = box(g, 60, 0.05, 10, std('#2a2a2c', { roughness: 0.9 }), [0, 0.02, -1]); road.userData.ground = true;
  box(g, 60, 0.3, 8, conc, [0, -6.3, -1]);             // platform slab
  box(g, 60, 6, 0.3, tile, [0, -3.3, -4.9]);           // tiled wall
  const sign = canvasTex(512, 128, (x, w, h) => { x.fillStyle = '#111'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '900 70px Inter'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('UPTOWN', w / 2, h / 2 + 4); });
  mesh(g, new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.5 }), [-4, -2.4, -4.7], { cast: false });
  // tracks below the platform
  box(g, 60, 3, 4, conc, [0, -12.6, -3]);
  for (const z of [-2.2, -1.0]) box(g, 60, 0.15, 0.08, metal('#8a8a8a', 0.3, 0.9), [0, -10.0, z]);
  for (let i = 0; i < 40; i++) box(g, 0.25, 0.12, 2, std('#3a2e24'), [-30 + i * 1.5, -10.1, -1.6]);
  // stairs from the street down to the platform
  for (let i = 0; i < 14; i++) box(g, 3, 0.2, 0.4, conc, [10 + i * 0.4, -0.4 - i * 0.42, 1.6]);
  // a pump room on the left (pumps on a floor)
  const pumps = [];
  for (let i = 0; i < 3; i++) { const p = new THREE.Group(); p.position.set(-24 + i * 2.6, -6.15, -2.5); g.add(p); cyl(p, 0.6, 0.6, 1.4, std('#2a5a9a', { roughness: 0.4, metalness: 0.5 }), [0, 0.7, 0], 20); cyl(p, 0.12, 0.12, 6, metal('#888'), [0.7, 3.5, 0]); pumps.push(p); }
  // water: rises with level 0..1 (from the track bed to above the platform), sheets on the walls (seepage)
  const water = new THREE.Mesh(new THREE.BoxGeometry(59.8, 1, 9.6), new THREE.MeshPhysicalMaterial({ color: '#4a6a5e', roughness: 0.06, transparent: true, opacity: 0.72, clearcoat: 1, depthWrite: false }));
  water.userData.noOcclude = true; g.add(water);
  const seep = canvasTex(128, 512, (x, w, h) => { x.clearRect(0, 0, w, h); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(160,190,200,${0.2 + Math.random() * 0.3})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 30 + Math.random() * 120); } }, { repeat: [20, 1] });
  const seepM = mesh(g, new THREE.PlaneGeometry(60, 6), new THREE.MeshStandardMaterial({ map: seep, transparent: true, roughness: 0.1, depthWrite: false }), [0, -3.3, -4.7], { cast: false }); seepM.userData.noOcclude = true;
  const cup = new THREE.Group(); mesh(cup, new THREE.CylinderGeometry(0.06, 0.045, 0.14, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#f2eee6', side: THREE.DoubleSide }), [0, 0.03, 0]); g.add(cup);
  g.userData.update = (t, { level = 0, pump = 1 }) => {
    const y0 = -10.2, y1 = -4.2, y = lerp(y0, y1, level);
    water.visible = level > 0.001; water.scale.y = y - (-14); water.position.y = (-14 + y) / 2;
    seep.offset.y = -t * 0.4; seepM.material.opacity = 0.6;
    pumps.forEach((p, i) => { p.position.y = -6.15 + pump * 0.01 * Math.sin(t * 60 + i); });
    cup.visible = level > 0.75; cup.position.set(-6 + t * 0.25 % 8, y + 0.01, 0.5); cup.rotation.y = t * 0.3;
  };
  return g;
}

// ---------------------------------------------------------------- a small apartment kitchen (tap, sink, fridge)
export function makeKitchen() {
  const g = new THREE.Group();
  const fl = mesh(g, new THREE.PlaneGeometry(8, 6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (x, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#d8d2c4' : '#a8a292'; x.fillRect(i * 32, j * 32, 32, 32); } }, { repeat: [4, 3] }), roughness: 0.5 }), [0, 0, 0]); fl.userData.ground = true;
  const wall = std('#e8dcc4', { roughness: 0.9 });
  box(g, 8, 2.8, 0.1, wall, [0, 1.4, -2]); box(g, 0.1, 2.8, 6, wall, [-4, 1.4, 1]);
  const cab = std('#5a6e7a', { roughness: 0.5 }), top = std('#d8d4cc', { roughness: 0.3 });
  box(g, 3.6, 0.88, 0.62, cab, [-1.4, 0.44, -1.66]); box(g, 3.64, 0.04, 0.66, top, [-1.4, 0.9, -1.66]);
  box(g, 0.7, 0.14, 0.45, metal('#c8ccd0', 0.25, 0.9), [-1.6, 0.85, -1.66]);   // sink (inset)
  const tap = new THREE.Group(); tap.position.set(-1.6, 0.92, -1.9); g.add(tap);
  cyl(tap, 0.02, 0.02, 0.3, metal('#d8dcdf', 0.15, 1), [0, 0.15, 0]); const sp = cyl(tap, 0.016, 0.016, 0.2, metal('#d8dcdf', 0.15, 1), [0, 0.3, 0.1]); sp.rotation.x = Math.PI / 2;
  const handle = cyl(tap, 0.012, 0.012, 0.12, metal('#d8dcdf', 0.15, 1), [0.06, 0.26, 0]); handle.rotation.z = Math.PI / 2;
  const drip = mesh(g, new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshPhysicalMaterial({ color: '#cfe', roughness: 0, transmission: 0.5, transparent: true, opacity: 0.7 }), [-1.6, 0.9, -1.8], { cast: false });
  box(g, 3.6, 0.7, 0.35, cab, [-1.4, 2.1, -1.8]);
  // the fridge (door hinged on the left)
  const fr = new THREE.Group(); fr.position.set(1.4, 0, -1.6); g.add(fr);
  const white = new THREE.MeshPhysicalMaterial({ color: '#ececea', roughness: 0.3, clearcoat: 0.5 });
  box(fr, 0.8, 1.85, 0.7, white, [0, 0.925, 0]);
  const inner = box(fr, 0.7, 1.7, 0.05, std('#f4f6f2'), [0, 0.93, 0.31], { cast: false }); void inner;
  for (let i = 0; i < 3; i++) box(fr, 0.68, 0.02, 0.5, std('#e0e8ec', { roughness: 0.2 }), [0, 0.5 + i * 0.4, 0.05]);
  const food = [['#6a8a3a', -0.15, 0.56], ['#8a5a3a', 0.12, 0.96], ['#5a6a2a', -0.05, 1.36]].map(([c, x, y]) => mesh(fr, new THREE.SphereGeometry(0.09, 12, 8), std(c, { roughness: 1 }), [x, y, 0.1]));
  const door = new THREE.Group(); door.position.set(-0.4, 0, 0.36); fr.add(door);
  box(door, 0.8, 1.85, 0.06, white, [0.4, 0.925, 0.03]); box(door, 0.03, 0.5, 0.04, metal('#ccc'), [0.72, 1.15, 0.08]);
  const flies = []; for (let i = 0; i < 10; i++) { const f = mesh(g, new THREE.SphereGeometry(0.006, 6, 4), std('#111'), [0, 0, 0], { cast: false }); f.userData.noOcclude = true; flies.push(f); }
  const light = new THREE.PointLight('#e8f4ff', 0, 3, 1.5); light.position.set(1.4, 1.2, -1.1); g.add(light);
  g.userData.update = (t, { open = 0, tapOn = 0, dripK = 0, rot = 0 }) => {
    door.rotation.y = -open * 1.8; light.intensity = open * 1.1;
    handle.rotation.y = tapOn * 1.2;
    drip.visible = dripK > 0; drip.position.y = 0.9 - ((t * 0.9) % 1) * 0.06 * dripK;
    for (const f of food) f.material.color.set(rot > 0.5 ? '#3a4a2a' : f.material.color);
    flies.forEach((f, i) => { f.visible = rot > 0.3; f.position.set(1.4 + 0.3 * Math.sin(t * 3 + i * 2.1), 1.1 + 0.4 * Math.sin(t * 2.3 + i), -1.0 + 0.25 * Math.cos(t * 4 + i)); });
  };
  return g;
}

// ---------------------------------------------------------------- a fancy hotel room (the nap gag)
export function makeHotelRoom() {
  const g = new THREE.Group();
  const fl = mesh(g, new THREE.PlaneGeometry(10, 8).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: noiseTex('#7a2a2a', 0.18, 3, 256, 20), roughness: 1 }), [0, 0, 0]); fl.userData.ground = true;
  const wall = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#e8dcc0'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(180,150,90,0.35)'; x.lineWidth = 3; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 32 + 16, 0); x.lineTo(i * 32 + 16, h); x.stroke(); } }, { repeat: [4, 1] }), roughness: 0.8 });
  box(g, 10, 3.4, 0.1, wall, [0, 1.7, -3]); box(g, 0.1, 3.4, 8, wall, [-5, 1.7, 1]);
  const bed = new THREE.Group(); g.add(bed);
  box(bed, 2.4, 0.45, 2.3, std('#4a3424', { roughness: 0.6 }), [0, 0.225, -1.65]);
  const sheet = new THREE.MeshPhysicalMaterial({ color: '#f6f4ee', roughness: 0.9, sheen: 0.6, sheenColor: new THREE.Color('#ffffff') });
  const mat = mesh(bed, new THREE.BoxGeometry(2.3, 0.28, 2.2, 12, 2, 12), sheet, [0, 0.59, -1.65]); mat.userData.seat = true;
  box(bed, 2.6, 1.4, 0.12, std('#c8a868', { roughness: 0.5, metalness: 0.3 }), [0, 0.95, -2.84]);
  for (const x of [-0.55, 0.55]) { const p = mesh(bed, new THREE.SphereGeometry(0.3, 20, 12), sheet, [x, 0.84, -2.45]); p.scale.set(1.3, 0.45, 0.7); }
  const throwM = std('#8a1a2a', { roughness: 0.8 }); box(bed, 2.32, 0.03, 0.5, throwM, [0, 0.745, -0.85]);
  // a lamp + window light
  const lamp = new THREE.PointLight('#ffd8a0', 6, 6, 1.6); lamp.position.set(-1.7, 1.2, -2.3); g.add(lamp);
  mesh(g, new THREE.CylinderGeometry(0.16, 0.22, 0.3, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#fff0d0', emissive: '#ffd8a0', emissiveIntensity: 1.5, side: THREE.DoubleSide }), [-1.7, 1.1, -2.3], { cast: false });
  box(g, 0.5, 0.6, 0.45, std('#4a3424'), [-1.7, 0.3, -2.3]);
  mesh(g, new THREE.PlaneGeometry(2.4, 2.2), new THREE.MeshBasicMaterial({ color: '#cfe4ff' }), [-4.94, 1.8, 0.5], { cast: false }).rotation.y = Math.PI / 2;
  return g;
}

// ---------------------------------------------------------------- a suburban wooden house that rots with age (0 tidy .. 1 a pile of beams and moss)
export function makeRottingHouse(seed = 1, base = '#e8e2d4') {
  const g = new THREE.Group();
  const h = makeFarmhouse({ w: 9, d: 7, h: 3.2, base, seed }).g; g.add(h);
  const mossM = new THREE.MeshStandardMaterial({ color: '#4a5a2a', roughness: 1 });
  const moss = []; const r = mulberry(seed);
  for (let i = 0; i < 26; i++) { const m = mesh(g, new THREE.IcosahedronGeometry(0.5 + r() * 0.7, 1), mossM, [(r() - 0.5) * 9, r() * 3.6, (r() - 0.5) * 7]); m.scale.y = 0.5; m.userData.th = r(); moss.push(m); }
  const beams = []; const wood = std('#5a4a38', { roughness: 0.95 });
  for (let i = 0; i < 18; i++) { const b = mesh(g, new THREE.BoxGeometry(0.18, 0.18, 3 + r() * 4), wood, [(r() - 0.5) * 8, 0.12 + r() * 0.6, (r() - 0.5) * 6]); b.rotation.set(r() * 0.4, r() * 3, r() * 0.3); beams.push(b); }
  const tree = new THREE.Group(); g.add(tree); cyl(tree, 0.12, 0.25, 6, std('#4a3a2a'), [0, 3, 0]); for (let k = 0; k < 6; k++) { const c = mesh(tree, new THREE.IcosahedronGeometry(1.3, 1), new THREE.MeshStandardMaterial({ color: '#3e6a2a', roughness: 0.9 }), [(r() - 0.5) * 2.4, 5.5 + r() * 1.6, (r() - 0.5) * 2.4]); c.scale.y = 0.8; }
  g.userData.update = (age) => {
    const sag = smooth(clamp((age - 0.35) / 0.35, 0, 1)), fall = smooth(clamp((age - 0.62) / 0.3, 0, 1));
    h.scale.y = 1 - 0.85 * fall; h.rotation.z = 0.06 * sag * (seed % 2 ? 1 : -1); h.position.y = -0.05 * fall;
    h.visible = fall < 0.98;
    for (const m of moss) { const k = clamp((age - m.userData.th * 0.6) / 0.3, 0, 1); m.visible = k > 0.02; m.scale.set(k, k * 0.5, k); m.position.y = Math.min(m.position.y, 3.6 * (1 - 0.8 * fall)); }
    for (const b of beams) b.visible = fall > 0.4;
    tree.visible = age > 0.4; tree.scale.setScalar(0.2 + 0.8 * smooth(clamp((age - 0.4) / 0.5, 0, 1)));
  };
  return g;
}

// ---------------------------------------------------------------- a concrete pillar, cut in half: steel bars rust, the concrete splits
export function makePillarSection() {
  const g = new THREE.Group();
  const C = surfaceMaps({ N: 512, rep: 1, seed: 52, strength: 5, height: (x, y) => fbm(x / 14, y / 14, 4, 52) + (fbm(x / 3, y / 3, 2, 53) > 0.72 ? 0.3 : 0), palette: (h, n) => { const v = 150 + 50 * h + 20 * n; return [v, v * 0.98, v * 0.94]; }, rough: () => 0.95 });
  const concM = new THREE.MeshStandardMaterial({ ...C, roughness: 1 });
  const capM = concM.clone();
  // a square pillar 1.2 m wide: the front half removed (the cut face shows aggregate)
  box(g, 1.2, 4, 0.6, concM, [0, 2, -0.3]);
  const cut = mesh(g, new THREE.PlaneGeometry(1.2, 4), capM, [0, 2, 0.001], { cast: false }); void cut;
  const steel = new THREE.MeshStandardMaterial({ color: '#6a6e72', roughness: 0.35, metalness: 0.9 });
  const bars = [-0.42, -0.14, 0.14, 0.42].map((x) => { const b = cyl(g, 0.028, 0.028, 4, steel, [x, 2, 0.02], 12); return b; });
  const rust = new THREE.MeshStandardMaterial({ color: '#8a3a14', roughness: 1 });
  const halos = bars.map((b) => mesh(g, new THREE.CylinderGeometry(0.03, 0.03, 4, 12), rust, [b.position.x, 2, 0.022], { cast: false }));
  const crack = mesh(g, new THREE.PlaneGeometry(0.06, 4), new THREE.MeshBasicMaterial({ color: '#141210' }), [0.28, 2, 0.004], { cast: false });
  g.userData.update = (k) => {
    const rk = smooth(clamp(k / 0.6, 0, 1)), ck = smooth(clamp((k - 0.5) / 0.5, 0, 1));
    halos.forEach((h) => { h.scale.set(1 + rk * 1.6, 1, 1 + rk * 1.6); });
    steel.color.set('#6a6e72').lerp(new THREE.Color('#7a3a1a'), rk);
    crack.scale.set(0.1 + ck * 1.2, ck, 1); crack.visible = ck > 0.01;
  };
  return g;
}

// ---------------------------------------------------------------- the island: a rocky outcrop packed with concrete blocks, a sea wall
export function makeIsland(makeBuilding) {
  const g = new THREE.Group();
  const rock = surfaceMat(surfaceMaps({ N: 256, rep: 6, seed: 71, strength: 5, height: (x, y) => fbm(x / 10, y / 10, 5, 71), palette: (h, n) => [70 + 50 * h, 66 + 46 * h, 60 + 40 * n], rough: () => 0.95 }));
  const base = new THREE.Mesh(new THREE.CylinderGeometry(70, 82, 14, 40, 4), rock); base.scale.set(1, 1, 0.42); base.position.y = 2; g.add(base);
  box(g, 150, 6, 4, surfaceMat(concreteMaps(10, false), { color: '#8a8880' }), [0, 6, 33]);    // the sea wall (front)
  const r = mulberry(44); const blocks = [];
  for (let i = 0; i < 30; i++) { const w = 8 + r() * 12, d = 7 + r() * 8, h = 10 + r() * 22; const b = makeBuilding({ w, d, h, seed: 300 + i, kind: 'flats', wall: [120, 118, 112] }); b.position.set((r() - 0.5) * 120, 9, (r() - 0.5) * 40); g.add(b); blocks.push(b); }
  return { g, blocks };
}

// ---------------------------------------------------------------- the iron tower (a tall, generic tapering lattice) with rust and one bending beam
export function makeIronTower() {
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: '#6a5a46', roughness: 0.55, metalness: 0.6 });
  const H = 150, foot = 30;
  const half = (y) => foot * Math.pow(1 - y / H, 1.9) + 1.4;
  const bars = [];
  const bar = (a, b, r) => { const d = b.clone().sub(a), L = d.length(); const c = new THREE.Mesh(new THREE.BoxGeometry(r, L, r), paint); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); c.castShadow = true; c.receiveShadow = true; g.add(c); bars.push(c); return c; };
  const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const P = (y, sx, sz, inset = 0) => v3(sx * (half(y) - inset), y, sz * (half(y) - inset));
  let y = 0; const st = [];
  while (y < H) { st.push(y); y += y < 50 ? 6 : 8; } st.push(H);
  for (let i = 0; i < st.length - 1; i++) {
    const a = st[i], b = st[i + 1];
    for (const [sx, sz] of C) { bar(P(a, sx, sz), P(b, sx, sz), Math.max(0.35, 1.6 * (1 - a / H))); bar(P(a, sx, sz, 1.4), P(b, sx, sz, 1.4), Math.max(0.2, 0.9 * (1 - a / H))); }
    for (let k = 0; k < 4; k++) { const [ax, az] = C[k], [bx, bz] = C[(k + 1) % 4]; bar(P(b, ax, az), P(b, bx, bz), 0.35); bar(P(a, ax, az), P(b, bx, bz), 0.22); bar(P(a, bx, bz), P(b, ax, az), 0.22); }
  }
  // the platforms + the arches between the legs at the first level
  for (const yy of [57, 115]) box(g, half(yy) * 2 + 4, 2.4, half(yy) * 2 + 4, paint, [0, yy, 0]);
  for (const s of [-1, 1]) { const arc = new THREE.Mesh(new THREE.TorusGeometry(18, 0.9, 8, 32, Math.PI), paint); arc.position.set(0, 38, s * (half(38) + 0.5)); arc.scale.y = 0.9; g.add(arc); }
  mesh(g, new THREE.CylinderGeometry(0.6, 1.4, 14, 12), paint, [0, H + 7, 0]);
  const bend = bar(P(20, 1, 1, 0.7), P(28, -1, 1, 0.7), 0.5); bend.userData.base = bend.quaternion.clone();
  g.userData.update = (k) => {   // k: 0 painted .. 1 heavily rusted, one beam bent
    paint.color.set('#6a5a46').lerp(new THREE.Color('#7a3416'), smooth(k)); paint.roughness = 0.55 + 0.4 * k; paint.metalness = 0.6 - 0.45 * k;
    bend.quaternion.copy(bend.userData.base).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 0, 1), 0.35 * smooth(clamp((k - 0.6) / 0.4, 0, 1))));
  };
  return g;
}

// ---------------------------------------------------------------- the copper statue (our own robed figure with a torch) on a pedestal
export function makeStatue() {
  const g = new THREE.Group();
  const cu = new THREE.MeshStandardMaterial({ color: '#b8643a', roughness: 0.4, metalness: 0.85 });
  const ped = surfaceMat(concreteMaps(4, false), { color: '#b0a890' });
  box(g, 14, 8, 14, ped, [0, 4, 0]); box(g, 10, 18, 10, ped, [0, 17, 0]); box(g, 11.5, 1.2, 11.5, ped, [0, 26.6, 0]);
  const fig = new THREE.Group(); fig.position.y = 27.2; g.add(fig);
  const robe = new THREE.LatheGeometry([[3.2, 0], [3.0, 3], [2.6, 8], [2.2, 13], [2.6, 16], [2.2, 18.5], [1.2, 19.5], [0, 19.6]].map(([r, y]) => new THREE.Vector2(r, y)), 40);
  { const p = robe.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i); const a = Math.atan2(z, x); const k = 1 + 0.06 * Math.sin(a * 14 + y * 0.3); p.setX(i, x * k); p.setZ(i, z * k); } robe.computeVertexNormals(); }
  mesh(fig, robe, cu);
  mesh(fig, new THREE.CylinderGeometry(0.9, 1.1, 1.8, 20), cu, [0, 20.4, 0]);
  const head = mesh(fig, new THREE.SphereGeometry(1.7, 32, 24), cu, [0, 22.6, 0]); head.scale.set(0.9, 1.1, 0.95);
  for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.4; const sp = mesh(fig, new THREE.ConeGeometry(0.32, 2.8, 8), cu, [Math.sin(a) * 1.7, 24.4 + Math.cos(a) * 0.4, Math.cos(a) * 0.5]); sp.rotation.z = -a * 0.8; }
  const arm = new THREE.Group(); arm.position.set(2.0, 18.4, 0); fig.add(arm); arm.rotation.z = 0.25;
  mesh(arm, new THREE.CylinderGeometry(0.75, 0.95, 9, 16), cu, [0, 4.5, 0]);
  mesh(arm, new THREE.CylinderGeometry(0.55, 0.4, 3, 16), cu, [0, 10, 0]); mesh(arm, new THREE.CylinderGeometry(1.4, 0.6, 1.4, 20), cu, [0, 11.8, 0]);
  const flame = mesh(arm, new THREE.ConeGeometry(1.1, 2.8, 16), new THREE.MeshStandardMaterial({ color: '#d8a838', roughness: 0.25, metalness: 1 }), [0, 13.8, 0]); void flame;
  const tab = mesh(fig, new THREE.BoxGeometry(2.4, 3.6, 0.7), cu, [-2.6, 13, 1.2]); tab.rotation.z = 0.3;
  g.userData.update = (k) => { cu.color.set('#b8643a').lerp(new THREE.Color('#5aa58a'), smooth(k)); cu.metalness = 0.85 - 0.75 * k; cu.roughness = 0.4 + 0.45 * k; };
  return g;
}
// coins + a copper sheet (for the "two coins thick" close-up)
export function makeCoins() {
  const g = new THREE.Group();
  const coin = new THREE.MeshStandardMaterial({ color: '#c8a060', roughness: 0.3, metalness: 1 });
  for (let i = 0; i < 2; i++) mesh(g, new THREE.CylinderGeometry(0.012, 0.012, 0.0012, 40), coin, [0, 0.0006 + i * 0.0012, 0]);
  box(g, 0.05, 0.0024, 0.04, new THREE.MeshStandardMaterial({ color: '#c06a3a', roughness: 0.35, metalness: 0.95 }), [0.04, 0.0012, 0]);
  return g;
}

// ---------------------------------------------------------------- a suspension bridge: towers, cables, hangers, a deck that can sag
export function makeBridge() {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: '#8a8e90', roughness: 0.45, metalness: 0.7 });
  const conc = surfaceMat(concreteMaps(4, false), { color: '#9a968c' });
  const S = 240, TH = 90;
  for (const x of [-S / 2, S / 2]) for (const z of [-9, 9]) box(g, 4, TH, 4, conc, [x, TH / 2 - 10, z]);
  for (const x of [-S / 2, S / 2]) box(g, 4, 3, 22, conc, [x, TH - 14, 0]);
  const deck = new THREE.Group(); g.add(deck);
  const segs = [];
  for (let i = 0; i < 40; i++) { const x = -S / 2 - 30 + i * (S + 60) / 40; const s = box(deck, (S + 60) / 40 + 0.1, 2.4, 18, steel, [x, 18, 0]); segs.push(s); }
  const cableM = new THREE.MeshStandardMaterial({ color: '#7a7a78', roughness: 0.5, metalness: 0.6 });
  const cables = [];
  for (const z of [-9, 9]) { const pts = []; for (let i = 0; i <= 40; i++) { const x = -S / 2 + i * S / 40; const u = (x / (S / 2)); pts.push(v3(x, TH - 12 - (1 - u * u) * 48, z)); } const c = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.6, 8), cableM); c.castShadow = true; g.add(c); cables.push(c);
    for (let i = 1; i < 40; i++) { const x = -S / 2 + i * S / 40, u = x / (S / 2), y = TH - 12 - (1 - u * u) * 48; mesh(g, new THREE.CylinderGeometry(0.1, 0.1, y - 19, 6), cableM, [x, (y + 19) / 2, z]); } }
  g.userData.update = (rust, sag) => {
    cableM.color.set('#7a7a78').lerp(new THREE.Color('#9a4a1e'), rust); steel.color.set('#8a8e90').lerp(new THREE.Color('#8a4a28'), rust * 0.8);
    segs.forEach((s, i) => { const u = (i - 19.5) / 20; const k = Math.max(0, 1 - Math.abs(u) * 1.6); s.position.y = 18 - sag * 22 * k * k; s.rotation.z = sag * 0.25 * Math.sign(u) * k; });
  };
  return g;
}

// ---------------------------------------------------------------- forest-floor things: a plastic bottle (new .. faded and broken up), a glass bottle, a plate
export function makePlasticBottle() {
  const g = new THREE.Group();
  const pts = [[0, 0], [0.034, 0.002], [0.036, 0.02], [0.033, 0.1], [0.036, 0.16], [0.03, 0.2], [0.014, 0.23], [0.013, 0.25], [0, 0.25]].map(([r, y]) => new THREE.Vector2(r, y));
  const pm = new THREE.MeshPhysicalMaterial({ color: '#c8e8ff', roughness: 0.08, transmission: 0.6, thickness: 0.002, transparent: true, opacity: 0.75, clearcoat: 1 });
  const body = mesh(g, new THREE.LatheGeometry(pts, 28), pm, [0, 0, 0]);
  mesh(g, new THREE.CylinderGeometry(0.016, 0.016, 0.02, 20), std('#2a6ac8', { roughness: 0.4 }), [0, 0.255, 0]);
  const lab = mesh(g, new THREE.CylinderGeometry(0.0365, 0.0365, 0.06, 28, 1, true), new THREE.MeshStandardMaterial({ color: '#e8f0f4', roughness: 0.6, side: THREE.DoubleSide }), [0, 0.12, 0]);
  const bits = []; const r = mulberry(4);
  for (let i = 0; i < 40; i++) { const b = mesh(g, new THREE.PlaneGeometry(0.008 + r() * 0.012, 0.006 + r() * 0.01), new THREE.MeshStandardMaterial({ color: '#d8dcd0', roughness: 0.8, side: THREE.DoubleSide }), [(r() - 0.5) * 0.25, 0.002 + r() * 0.01, (r() - 0.5) * 0.12], { cast: false }); b.rotation.set(-Math.PI / 2 + (r() - 0.5) * 0.6, r() * 6, 0); bits.push(b); }
  g.userData.update = (k) => {   // 0 like new .. 1 faded, cracked into small pieces
    const whole = k < 0.75; body.visible = lab.visible = whole;
    pm.color.set('#c8e8ff').lerp(new THREE.Color('#e8e4d4'), smooth(k)); pm.transmission = 0.6 * (1 - k); pm.roughness = 0.08 + 0.7 * k;
    lab.material.color.set('#e8f0f4').lerp(new THREE.Color('#cfcfc4'), k);
    bits.forEach((b) => { b.visible = !whole; });
  };
  return g;
}
export function makeGlassBottle() {
  const pts = [[0, 0], [0.035, 0.003], [0.037, 0.16], [0.03, 0.2], [0.013, 0.24], [0.013, 0.29], [0, 0.29]].map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.Mesh(new THREE.LatheGeometry(pts, 28), new THREE.MeshPhysicalMaterial({ color: '#4a8a5a', roughness: 0.15, metalness: 0, transmission: 0.4, transparent: true, opacity: 0.85, clearcoat: 1 }));
}
export function makePlate() {
  const g = new THREE.Group();
  const m = new THREE.MeshPhysicalMaterial({ color: '#f2f0ea', roughness: 0.2, clearcoat: 0.8 });
  const a = mesh(g, new THREE.CylinderGeometry(0.12, 0.08, 0.02, 32, 1, false, 0, Math.PI * 1.2), m, [0, 0.01, 0]);
  const b = mesh(g, new THREE.CylinderGeometry(0.12, 0.08, 0.02, 32, 1, false, Math.PI * 1.25, Math.PI * 0.7), m, [0.03, 0.01, 0.02]); b.rotation.z = 0.1; void a;
  return g;
}

// ---------------------------------------------------------------- the pyramid (a weathered stepped stone surface)
export function makePyramid() {
  const B = 230, H = 140, n = 60;
  const T = surfaceMaps({ N: 512, rep: 1, seed: 66, strength: 6, height: (x, y) => ((y % 8.5) < 1.2 ? 0 : 0.5) + fbm(x / 10, y / 10, 3, 66) * 0.4, palette: (h, nn) => [196 + 30 * h + 12 * nn, 160 + 26 * h + 10 * nn, 108 + 20 * h], rough: () => 0.95 });
  for (const t of [T.map, T.normalMap, T.roughnessMap]) t.repeat.set(10, n / 8);
  const geo = new THREE.ConeGeometry(B / Math.SQRT2, H, 4, n); geo.rotateY(Math.PI / 4);
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + H / 2; const k = 1 + (fbm(p.getX(i) * 0.05, p.getZ(i) * 0.05 + y * 0.05, 3, 6) - 0.5) * 0.03; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, surfaceMat(T)); m.position.y = H / 2; m.castShadow = true; m.receiveShadow = true;
  return m;
}
