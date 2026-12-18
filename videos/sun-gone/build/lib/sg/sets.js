// New places for the Sun video. Same contract as lib/mg/sets.js: S[k] = { g, sky, update(t, st) -> { focus, actors } }.
//   FR  a frozen, airless plain (+1 million years): ice, a buried car, a dead tree, the frozen city far away, air-snow
//   MI  a deep mine tunnel (+1 month: the warmest place on Earth)
//   SH  a sealed, heated shelter (+1 year): grow lights, plant trays, bunks, a heater
//   SO  a solar farm (+1 hour: every panel makes zero)
// Pure functions of t (house rule §11: nothing flickers; lights fade).
import * as THREE from 'three';
import { v3, clamp, smooth, lerp, ramp, mesh, std, mulberry, canvasTex, noiseTex } from '../core.js';
import { surfaceMaps, surfaceMat, fieldMaps, concreteMaps, makeOldCar, bareTreeGeometry, barkMat, makeRock } from '../realworld.js';
import { fbm } from '../real.js';
import { makeHeightField } from '../eg/props.js';
import { makeBuilding } from '../city.js';
import { haloSprite } from '../mg/props.js';

const ease = (t, a, b) => smooth(ramp(t, a, b));
const at0 = (o) => { o.userData.noOcclude = true; return o; };

let _ice = null;
export function iceMaps(rep = 40) { return _ice || (_ice = surfaceMaps({ N: 512, rep, seed: 91, strength: 3, height: (x, y) => fbm(x / 26, y / 26, 5, 91), palette: (h, n) => [206 + 30 * n, 220 + 26 * n, 236 + 18 * n], rough: (h) => 0.35 + 0.4 * h })); }

// a wind turbine (tower, nacelle, three blades); spin(a) sets the rotor angle
export function makeTurbine(H = 40) {
  const g = new THREE.Group(); const white = std('#eef0f2', { roughness: 0.45 });
  mesh(g, new THREE.CylinderGeometry(0.9, 1.7, H, 24), white, [0, H / 2, 0]);
  const nac = mesh(g, new THREE.BoxGeometry(2.2, 2.2, 6), white, [0, H + 0.6, 0.6]); void nac;
  const rotor = new THREE.Group(); rotor.position.set(0, H + 0.6, 3.8); g.add(rotor);
  mesh(rotor, new THREE.SphereGeometry(1.1, 18, 12), white, [0, 0, 0]);
  for (let i = 0; i < 3; i++) { const b = new THREE.Group(); b.rotation.z = i * 2.094; rotor.add(b); const bl = mesh(b, new THREE.BoxGeometry(1.4, H * 0.62, 0.25), white, [0, H * 0.31 + 0.6, 0]); bl.geometry.translate(0, 0, 0); }
  g.userData.spin = (a) => { rotor.rotation.z = a; };
  return g;
}

// a burning barrel (the +1 month street): a drum, a flame that breathes slowly, a warm glow
export function makeFireBarrel(makeFlame) {
  const g = new THREE.Group();
  mesh(g, new THREE.CylinderGeometry(0.3, 0.3, 0.9, 20, 1, true), std('#3a2a22', { roughness: 0.8, metalness: 0.4, side: THREE.DoubleSide }), [0, 0.45, 0]);
  mesh(g, new THREE.CircleGeometry(0.29, 20).rotateX(-Math.PI / 2), std('#1a1210', { roughness: 1 }), [0, 0.75, 0], { cast: false });
  const f = makeFlame(0.9, 0.5); f.position.set(0, 1.6, 0); g.add(f);
  const L = new THREE.PointLight('#ff9a4a', 6, 9, 1.6); L.position.set(0, 1.4, 0); g.add(L);
  g.userData.update = (t, k = 1) => { const b = 1 + 0.1 * Math.sin(t * 2.1) + 0.06 * Math.sin(t * 3.7 + 1); f.scale.set(k * (0.9 + 0.1 * Math.sin(t * 1.7)), k * b, k); f.visible = k > 0.01; L.intensity = 6 * k * b; };
  return g;
}

// a breath puff (a soft sprite); placed in front of the mouth while it fades
export function makeBreath() { const s = haloSprite('rgba(235,240,250,0.55)', 'rgba(235,240,250,0)'); s.material.blending = THREE.NormalBlending; return s; }

export function buildSunSets(ctx) {
  const { scene, O } = ctx;
  const S = {};
  const mk = (k, sky) => { const g = new THREE.Group(); g.position.copy(O[k]); scene.add(g); S[k] = { g, sky }; return g; };
  const W = (k, x, y, z) => O[k].clone().add(v3(x, y, z));

  // ================================================================ FR: the frozen, airless plain
  {
    const g = mk('FR', 'frozen');
    const fy = (x, z) => 0.7 * fbm(x * 0.03, z * 0.03, 4, 93) + 0.25 * fbm(x * 0.2, z * 0.2, 2, 94) * smooth(clamp((Math.hypot(x, z) - 3) / 6, 0, 1));
    const ground = makeHeightField(fy, { size: 900, seg: 240, maps: iceMaps(80), rep: 80 }); g.add(ground);
    // the frozen city far away: dark towers capped with frost
    const r = mulberry(17);
    for (let i = 0; i < 22; i++) { const a = -0.7 + r() * 1.4, d = 160 + r() * 120, b = makeBuilding({ w: 12 + r() * 10, d: 12 + r() * 10, h: 20 + r() * 60, seed: 200 + i, kind: i % 3 ? 'office' : 'flats' }); b.position.set(Math.sin(a) * d, -1, -Math.cos(a) * d); b.rotation.y = r() * 3; b.traverse((o) => { if (o.material && o.material.color) { o.material = o.material.clone(); if (o.material.emissive) { o.material.emissive.set('#000000'); o.material.emissiveIntensity = 0; } o.material.color.multiplyScalar(0.55).lerp(new THREE.Color('#c8d4e4'), 0.35); if (o.material.emissive) o.material.emissiveIntensity = 0; } }); g.add(b); }
    // a car buried to the doors, a dead tree, rocks
    const car = makeOldCar({ paint: '#3a4a5a', seed: 3 }); car.position.set(4.5, fy(4.5, -6) - 0.45, -6); car.rotation.set(0.04, 0.7, 0.03); g.add(car);
    car.traverse((o) => { if (o.material && o.material.color && !o.material.transparent) { o.material = o.material.clone(); o.material.color.lerp(new THREE.Color('#dfe8f2'), 0.45); } });
    const drift = mesh(g, new THREE.SphereGeometry(2.6, 32, 16).scale(1.6, 0.35, 1), surfaceMat(iceMaps(4)), [4.5, fy(4.5, -6) - 0.2, -6]); drift.userData.ground = true;
    const tree = new THREE.Mesh(bareTreeGeometry(11, 6), barkMat()); tree.position.set(-5, fy(-5, -9) - 0.1, -9); tree.castShadow = true; g.add(tree);
    for (let i = 0; i < 18; i++) { const x = (r() - 0.5) * 60, z = -4 - r() * 50; if (Math.abs(x) < 3 && z > -10) continue; const o = makeRock(0.3 + r() * 0.7, 300 + i); o.position.set(x, fy(x, z) - 0.15, z); o.traverse((q) => { if (q.material && q.material.color) { q.material = q.material.clone(); q.material.color.lerp(new THREE.Color('#e4ecf6'), 0.55); } }); g.add(o); }
    // air-snow: flakes falling slowly (each flake on its own fixed loop; no randomness per frame)
    const n = 2600, pos = new Float32Array(n * 3), seed = []; for (let i = 0; i < n; i++) seed.push([(r() - 0.5) * 60, r() * 18, (r() - 0.5) * 60 - 10, r()]);
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const flakeM = new THREE.PointsMaterial({ size: 0.07, color: '#eef4ff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
    const flakes = new THREE.Points(fg, flakeM); flakes.frustumCulled = false; at0(flakes); g.add(flakes);
    // a faint planet-rim glow on the horizon (nothing else lights this world)
    S.FR.update = (t, st) => {
      const fk = st.flakes ?? 0; flakes.visible = fk > 0.01; flakeM.opacity = fk;
      if (flakes.visible) { const p = fg.attributes.position; for (let i = 0; i < n; i++) { const [x, y, z, ph] = seed[i]; const yy = ((y - t * 0.45 - ph * 18) % 18 + 18) % 18; p.setXYZ(i, x + 0.3 * Math.sin(t * 0.3 + ph * 6), yy, z); } p.needsUpdate = true; }
      return { focus: st.focus === 'car' ? [['the buried car', W('FR', 4.5, 0.8, -6)]] : st.focus === 'tree' ? [['the tree', W('FR', -5, 2.5, -9)]] : [], actors: [] };
    };
    S.FR.groundY = fy;
  }

  // ================================================================ MI: the mine tunnel, about 4 km down
  {
    const g = mk('MI', 'indoor');
    const rockM = surfaceMaps({ N: 512, rep: 1, seed: 95, strength: 7, height: (x, y) => fbm(x / 18, y / 18, 5, 95), palette: (h, n) => [84 + 50 * h + 10 * n, 70 + 36 * h + 8 * n, 58 + 26 * h], rough: () => 0.9 });
    for (const k of ['map', 'normalMap', 'roughnessMap']) if (rockM[k]) { rockM[k] = rockM[k].clone(); rockM[k].repeat.set(6, 2); rockM[k].wrapS = rockM[k].wrapT = THREE.RepeatWrapping; rockM[k].needsUpdate = true; }
    const tunnel = mesh(g, new THREE.CylinderGeometry(2.6, 2.6, 60, 40, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), surfaceMat(rockM, { side: THREE.DoubleSide }), [0, 1.0, -20]); void tunnel;   // an arch over the floor
    const fl = mesh(g, new THREE.PlaneGeometry(5.4, 60).rotateX(-Math.PI / 2), surfaceMat(concreteMaps(12, false), { color: '#6a625a' }), [0, 0, -20]); fl.userData.ground = true;
    // rails, sleepers
    const steel = std('#8a8e94', { metalness: 0.8, roughness: 0.35 });
    for (const x of [-0.55, 0.55]) mesh(g, new THREE.BoxGeometry(0.07, 0.1, 60), steel, [x, 0.08, -20]);
    for (let i = 0; i < 60; i++) mesh(g, new THREE.BoxGeometry(1.6, 0.07, 0.22), std('#4a3a2a', { roughness: 1 }), [0, 0.035, 9 - i * 1.0]);
    // the cooling duct (miners need air-conditioning down here)
    const duct = mesh(g, new THREE.CylinderGeometry(0.42, 0.42, 60, 24).rotateX(Math.PI / 2), std('#d8c040', { roughness: 0.6 }), [-1.3, 2.7, -20]); void duct;
    for (let i = 0; i < 12; i++) mesh(g, new THREE.TorusGeometry(0.44, 0.04, 8, 24), steel, [-1.3, 2.7, 8 - i * 5]);
    // lamps along the roof (warm, steady)
    const lamps = []; for (let i = 0; i < 7; i++) { const z = 6 - i * 7; mesh(g, new THREE.BoxGeometry(0.25, 0.12, 0.8), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffe0a8', emissiveIntensity: 3 }), [0.6, 3.3, z], { cast: false }); const L = new THREE.PointLight('#ffd8a0', 14, 10, 1.6); L.position.set(0.6, 3.0, z); g.add(L); lamps.push(L); }
    // crates, a mine cart, a thermometer board on the wall
    const cart = new THREE.Group(); cart.position.set(0, 0.1, -9); g.add(cart); mesh(cart, new THREE.BoxGeometry(1.2, 0.8, 1.8), std('#6a5a4a', { metalness: 0.5, roughness: 0.6 }), [0, 0.6, 0]); for (const [x, z] of [[-0.5, -0.6], [0.5, -0.6], [-0.5, 0.6], [0.5, 0.6]]) mesh(cart, new THREE.CylinderGeometry(0.15, 0.15, 0.08, 12).rotateZ(Math.PI / 2), std('#222'), [x, 0.15, z]);
    for (const [x, z, s] of [[1.7, -3, 0.6], [1.75, -3.8, 0.5], [1.6, -14, 0.7]]) mesh(g, new THREE.BoxGeometry(s * 1.3, s, s), std('#7a5a3a', { roughness: 0.9 }), [x, s / 2, z]);
    const board = mesh(g, new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshStandardMaterial({ map: canvasTex(180, 120, (x, w, h) => { x.fillStyle = '#f4f2ec'; x.fillRect(0, 0, w, h); x.fillStyle = '#c0302a'; x.font = '900 52px Inter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('+28°C', w / 2, h / 2 + 4); }), roughness: 0.6 }), [2.15, 1.6, -2.2], { cast: false }); board.rotation.y = -Math.PI / 2 + 0.25;
    S.MI.update = () => ({ focus: [], actors: [] });
  }

  // ================================================================ SH: the sealed, heated shelter
  {
    const g = mk('SH', 'indoor');
    const conc = surfaceMat(concreteMaps(6, false), { color: '#a8a49c' });
    const fl = mesh(g, new THREE.PlaneGeometry(14, 10).rotateX(-Math.PI / 2), surfaceMat(concreteMaps(8, false), { color: '#8a8680' }), [0, 0, 0]); fl.userData.ground = true;
    mesh(g, new THREE.BoxGeometry(14, 3.4, 0.3), conc, [0, 1.7, -5]); mesh(g, new THREE.BoxGeometry(0.3, 3.4, 10), conc, [-7, 1.7, 0]); mesh(g, new THREE.BoxGeometry(0.3, 3.4, 10), conc, [7, 1.7, 0]);
    mesh(g, new THREE.BoxGeometry(14, 0.3, 10), std('#6a6862'), [0, 3.5, 0], { cast: false });
    // a round, sealed hatch door
    const hatch = mesh(g, new THREE.CylinderGeometry(0.95, 0.95, 0.2, 32).rotateX(Math.PI / 2), std('#5a6a5a', { metalness: 0.6, roughness: 0.4 }), [4.6, 1.3, -4.82]); void hatch;
    mesh(g, new THREE.TorusGeometry(0.5, 0.05, 8, 24), std('#c8c8c8', { metalness: 0.8, roughness: 0.3 }), [4.6, 1.3, -4.68]);
    // grow beds under pink-violet grow lights
    const growM = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#d070ff', emissiveIntensity: 2.6 });
    const leafM = std('#3a9a3a', { roughness: 0.6 }); const r = mulberry(5);
    for (let b = 0; b < 3; b++) { const z = -3.6 + b * 1.6, x = -3.2; mesh(g, new THREE.BoxGeometry(5, 0.4, 0.9), std('#5a4a3a'), [x, 0.6, z]); mesh(g, new THREE.BoxGeometry(4.8, 0.06, 0.8), std('#2a1e16', { roughness: 1 }), [x, 0.82, z]);
      for (let i = 0; i < 16; i++) { const p = mesh(g, new THREE.SphereGeometry(0.12 + r() * 0.06, 10, 8).scale(1, 0.8, 1), leafM, [x - 2.2 + i * 0.29, 0.92, z + (r() - 0.5) * 0.4]); void p; }
      mesh(g, new THREE.BoxGeometry(4.6, 0.06, 0.25), growM, [x, 2.3, z], { cast: false }); const L = new THREE.PointLight('#d890ff', 5, 4, 1.6); L.position.set(x, 2.1, z); g.add(L); }
    // bunks along the right wall, a heater with an orange glow, a table
    for (const z of [-3.2, -0.8]) { const bk = new THREE.Group(); bk.position.set(5.8, 0, z); g.add(bk); const m = std('#6a7078', { metalness: 0.6, roughness: 0.4 }); for (const [x, zz] of [[-0.45, -1], [0.45, -1], [-0.45, 1], [0.45, 1]]) mesh(bk, new THREE.BoxGeometry(0.06, 2.2, 0.06), m, [x, 1.1, zz]); for (const y of [0.5, 1.6]) { mesh(bk, new THREE.BoxGeometry(1, 0.12, 2.1), m, [0, y, 0]); mesh(bk, new THREE.BoxGeometry(0.92, 0.14, 2), std('#3a5a8a'), [0, y + 0.13, 0]); } }
    const heater = new THREE.Group(); heater.position.set(1.4, 0, -4.6); g.add(heater); mesh(heater, new THREE.BoxGeometry(1.4, 1.0, 0.4), std('#d8d4cc', { metalness: 0.4 }), [0, 0.5, 0]); for (let i = 0; i < 5; i++) mesh(heater, new THREE.BoxGeometry(1.1, 0.05, 0.05), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ff5a1a', emissiveIntensity: 2.4 }), [0, 0.3 + i * 0.12, 0.22], { cast: false });
    const hL = new THREE.PointLight('#ff8a3a', 4, 5, 1.6); hL.position.set(1.4, 0.8, -3.8); g.add(hL);
    mesh(g, new THREE.BoxGeometry(1.6, 0.06, 0.9), std('#7a5a3a'), [1.2, 0.75, 0.6]); for (const [x, z] of [[0.5, 0.25], [1.9, 0.25], [0.5, 0.95], [1.9, 0.95]]) mesh(g, new THREE.BoxGeometry(0.06, 0.75, 0.06), std('#3a3a3a'), [x, 0.375, z]);
    const lamp = new THREE.PointLight('#fff2dc', 10, 12, 1.4); lamp.position.set(0, 3.1, 0); g.add(lamp);
    mesh(g, new THREE.BoxGeometry(1.4, 0.08, 0.3), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff4e0', emissiveIntensity: 2.5 }), [0, 3.33, 0], { cast: false });
    S.SH.update = () => ({ focus: [], actors: [] });
  }

  // ================================================================ SO: a solar farm in a dark field
  {
    const g = mk('SO', 'night');
    const ground = mesh(g, new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), surfaceMat(fieldMaps(140)), [0, 0, 0]); ground.userData.ground = true;
    const cellT = canvasTex(256, 128, (x, w, h) => { x.fillStyle = '#0c1a3a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#8a9ab8'; x.lineWidth = 2; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * w / 8, 0); x.lineTo(i * w / 8, h); x.stroke(); } for (let j = 0; j <= 4; j++) { x.beginPath(); x.moveTo(0, j * h / 4); x.lineTo(w, j * h / 4); x.stroke(); } });
    const panelM = new THREE.MeshPhysicalMaterial({ map: cellT, roughness: 0.15, metalness: 0.3, clearcoat: 1 });
    const legM = std('#9aa0a8', { metalness: 0.7, roughness: 0.4 });
    const geo = new THREE.BoxGeometry(2, 0.05, 1);
    for (let row = 0; row < 9; row++) for (let i = 0; i < 16; i++) { const x = -24 + i * 2.15, z = -4 - row * 4.2; const p = mesh(g, geo, panelM, [x, 1.1, z], { cast: row < 3 }); p.rotation.x = -0.55; if (i % 2 === 0) { mesh(g, new THREE.BoxGeometry(0.08, 1.1, 0.08), legM, [x, 0.55, z + 0.2], { cast: false }); } }
    // the meter box (its screen reads 0 W; the tag in world.js says it)
    const box = mesh(g, new THREE.BoxGeometry(0.8, 1.2, 0.4), std('#d8dcdf', { roughness: 0.5 }), [2.4, 0.6, -1.4]); void box;
    const screen = mesh(g, new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshStandardMaterial({ map: canvasTex(200, 100, (x, w, h) => { x.fillStyle = '#0a1a0a'; x.fillRect(0, 0, w, h); x.fillStyle = '#5aff7a'; x.font = '700 60px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('0 W', w / 2, h / 2 + 3); }), emissive: '#ffffff', emissiveMap: null, emissiveIntensity: 0 }), [2.4, 0.85, -1.19], { cast: false });
    screen.material.emissiveMap = screen.material.map; screen.material.emissiveIntensity = 1.6;
    S.SO.update = (t, st) => ({ focus: st.focus === 'meter' ? [['the meter', W('SO', 2.4, 0.85, -1.2)]] : [['the panels', W('SO', -6, 1.1, -10)]], actors: [] });
  }

  void lerp; void noiseTex;
  return S;
}
