// The Moon video's own places (sets). Same contract as lib/eg/sets.js: { g, sky, update(t, S) -> { focus, actors, labels } }.
// Every animation is a pure function of t and the shot state S (house rule §11: nothing changes at random per frame;
// lights fade, they never blink). The Moon in the sky is drawn by world.js (one sky Moon shared by all night sets).
import * as THREE from 'three';
import { v3, clamp, smooth, lerp, ramp, mesh, std, mulberry, canvasTex, noiseTex } from '../core.js';
import { surfaceMaps, surfaceMat, sandMaps, scrubMaps, fieldMaps, concreteMaps, makeGrassField, makeFarmhouse, makeRock, makeMesa, makeScrub, makeFlame, smokePuff } from '../realworld.js';
import { fbm } from '../real.js';
import { makeAnimal } from '../eg/animals.js';
import { makeHeightField, makeWater, glow } from '../eg/props.js';
import { makeLander, moonMaps, makeBootprint } from '../eg/props2.js';
import { cityBlocks } from '../props.js';
import { makeHatchling, makeCrab, makeShorebird, makeOwl, makeBeetle, makeDungBall, makeAcacia, makeBoat, makeCart, makeLantern, makeGlasses, makeCalendar, makeCostume, coralGarden, makeFishSchool, haloSprite } from './props.js';

const ease = (t, a, b) => smooth(ramp(t, a, b));
const at0 = (o) => { o.userData.noOcclude = true; return o; };

// ---------------------------------------------------------------- small props only these sets use
// a phone held in the hand: a map with a steady pin (GPS) and a torch on the back
export function makeMapPhone() {
  const g = new THREE.Group();
  mesh(g, new THREE.BoxGeometry(0.075, 0.155, 0.009), std('#16181c', { roughness: 0.3, metalness: 0.4 }), [0, 0, 0], { cast: false });
  const tex = canvasTex(300, 620, (x, w, h) => {
    x.fillStyle = '#e8eef0'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#ffffff'; x.lineWidth = 22; for (const [a, b, c, d] of [[0, 180, w, 260], [90, 0, 140, h], [0, 470, w, 400], [220, 0, 190, h]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
    x.fillStyle = '#b8dca8'; x.fillRect(160, 300, 110, 120); x.fillStyle = '#a8cce8'; x.fillRect(0, 520, w, 100);
    x.fillStyle = '#e0403a'; x.beginPath(); x.arc(150, 300, 30, Math.PI, 0); x.lineTo(150, 360); x.closePath(); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(150, 300, 11, 0, 6.29); x.fill();
    x.fillStyle = 'rgba(40,120,255,0.25)'; x.beginPath(); x.arc(150, 352, 34, 0, 6.29); x.fill(); x.fillStyle = '#2a7aff'; x.beginPath(); x.arc(150, 352, 10, 0, 6.29); x.fill();
  });
  const scr = mesh(g, new THREE.PlaneGeometry(0.068, 0.142), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 1.2 }), [0, 0, 0.0047], { cast: false });
  const torch = mesh(g, new THREE.CircleGeometry(0.005, 12), new THREE.MeshBasicMaterial({ color: '#ffffff' }), [0.022, 0.06, -0.0047], { cast: false }); torch.rotation.y = Math.PI;
  const spot = new THREE.SpotLight('#fff4e0', 0, 14, 0.45, 0.6, 1.4); spot.position.set(0.022, 0.06, -0.01); g.add(spot); const tg = new THREE.Object3D(); tg.position.set(0.022, 0.06, -1); g.add(tg); spot.target = tg;
  g.userData.set = (screen, light) => { scr.material.emissiveIntensity = 1.2 * screen; torch.material.color.setScalar(0.2 + 0.8 * light); spot.intensity = 14 * light; };
  return g;
}
// a big puffy winter coat, held by its collar (its hook point is the local origin)
export function makeCoat() {
  // a winter parka held by its collar: a flat quilted body, two hanging sleeves, a fur-trimmed hood
  const g = new THREE.Group(); const m = new THREE.MeshPhysicalMaterial({ color: '#3e5a44', roughness: 0.7, sheen: 0.6, sheenColor: new THREE.Color('#8aa890'), map: canvasTex(64, 128, (x, w, h) => { x.fillStyle = '#3e5a44'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,0.28)'; for (let i = 1; i < 8; i++) x.fillRect(0, i * 16, w, 2); x.fillStyle = 'rgba(220,220,210,0.8)'; x.fillRect(w / 2 - 1, 0, 2, h); }) });
  const bodyG = new THREE.BoxGeometry(0.5, 0.72, 0.1, 6, 8, 2); { const p = bodyG.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 0.86 + 0.14 * (0.36 - y) / 0.72; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * (1 + 0.5 * Math.cos(p.getX(i) * 5))); } bodyG.computeVertexNormals(); }
  mesh(g, bodyG, m, [0, -0.43, 0]);
  for (const sx of [-1, 1]) { const sl = mesh(g, new THREE.CylinderGeometry(0.055, 0.07, 0.62, 12), m, [sx * 0.29, -0.4, 0]); sl.rotation.z = sx * 0.08; }
  const hood = mesh(g, new THREE.SphereGeometry(0.14, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), m, [0, -0.05, -0.05]); hood.scale.set(1.2, 0.7, 0.8); hood.rotation.x = Math.PI;
  mesh(g, new THREE.TorusGeometry(0.12, 0.035, 8, 20), std('#d8d0c0', { roughness: 1 }), [0, -0.07, 0.0]).rotation.x = Math.PI / 2;
  return g;
}
// a laser reflector: a grey panel of small prisms on legs
function makeReflector() {
  const g = new THREE.Group(); const al = std('#b8b8b4', { metalness: 0.8, roughness: 0.35 });
  const p = mesh(g, new THREE.BoxGeometry(0.46, 0.04, 0.46), al, [0, 0.32, 0]); p.rotation.x = -0.5;
  const cells = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 6), new THREE.MeshPhysicalMaterial({ color: '#cfe0ff', metalness: 0.2, roughness: 0.05, clearcoat: 1 }), 100); const M = new THREE.Matrix4();
  for (let i = 0; i < 100; i++) { M.makeTranslation(-0.2 + (i % 10) * 0.044, 0.025, -0.2 + Math.floor(i / 10) * 0.044); cells.setMatrixAt(i, M); } p.add(cells);
  for (const [x, z] of [[-0.2, -0.15], [0.2, -0.15], [-0.2, 0.15], [0.2, 0.15]]) mesh(g, new THREE.CylinderGeometry(0.012, 0.012, 0.32, 6), al, [x, 0.16, z]);
  return g;
}
// a small four-wheeled rover (generic) and a plain flagpole (no flag design: a pale cloth)
function makeRover() {
  const g = new THREE.Group(); const fr = std('#c8c4b8', { metalness: 0.5, roughness: 0.5 }), tyre = std('#8a8478', { roughness: 0.9 });
  mesh(g, new THREE.BoxGeometry(1.3, 0.12, 2.6), fr, [0, 0.62, 0]);
  for (const [x, z] of [[-0.75, -0.95], [0.75, -0.95], [-0.75, 0.95], [0.75, 0.95]]) mesh(g, new THREE.CylinderGeometry(0.4, 0.4, 0.22, 20), tyre, [x, 0.4, z]).rotation.z = Math.PI / 2;
  for (const x of [-0.35, 0.35]) mesh(g, new THREE.BoxGeometry(0.45, 0.05, 0.5), std('#3a3a3a'), [x, 0.8, 0.3]);
  const dish = mesh(g, new THREE.SphereGeometry(0.4, 18, 8, 0, 6.29, 0, 0.9), std('#e8e8e4', { side: THREE.DoubleSide, metalness: 0.4 }), [0, 1.6, -1.0]); dish.rotation.x = -0.6;
  mesh(g, new THREE.CylinderGeometry(0.02, 0.02, 1.0, 6), fr, [0, 1.1, -1.0]);
  return g;
}
function makeFlagpole() {
  const g = new THREE.Group(); const m = std('#d8d8d4', { metalness: 0.7, roughness: 0.3 });
  mesh(g, new THREE.CylinderGeometry(0.02, 0.02, 2.4, 8), m, [0, 1.2, 0]); mesh(g, new THREE.CylinderGeometry(0.012, 0.012, 1.0, 6), m, [0.5, 2.3, 0]).rotation.z = Math.PI / 2;
  const cloth = new THREE.PlaneGeometry(0.98, 0.62, 12, 6); const p = cloth.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.03 * Math.sin(p.getX(i) * 9));
  mesh(g, cloth, std('#e8e4da', { side: THREE.DoubleSide, roughness: 0.8 }), [0.5, 1.98, 0]);
  return g;
}

export function buildMoonSets(ctx) {
  const { scene, O, PRE } = ctx;
  const S = {};
  const mk = (k, sky) => { const g = new THREE.Group(); g.position.copy(O[k]); scene.add(g); S[k] = { g, sky }; return g; };
  const W = (k, x, y, z) => O[k].clone().add(v3(x, y, z));
  const scatter = (n, fn, seed) => { const r = mulberry(seed), out = []; for (let i = 0; i < n * 3 && out.length < n; i++) { const p = fn(r); if (p) out.push(p); } return out; };

  // ================================================================ BE: the night beach (frame 1, the hatchlings, the loop)
  {
    const g = mk('BE', 'night');
    const by = (x, z) => (z > -4 ? 0.06 * fbm(x * 0.05, z * 0.05, 3, 21) + Math.max(0, z - 16) * 0.16 * smooth(clamp((z - 16) / 6, 0, 1)) : (z + 4) * 0.065 + 0.06 * fbm(x * 0.05, z * 0.05, 3, 21));
    const sand = makeHeightField((x, z) => Math.max(-3, by(x, z)), { size: 420, seg: 220, maps: sandMaps(70), rep: 70 }); sand.userData.ground = true; g.add(sand);
    // wet sand: a darker, glossy band near the water line
    const wet = mesh(g, new THREE.PlaneGeometry(420, 7).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#2a2418', roughness: 0.25, transparent: true, opacity: 0.5, clearcoat: 0.6, depthWrite: false }), [0, 0, 0], { cast: false }); at0(wet);
    { const p = wet.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) - 10.5; p.setZ(i, z); p.setY(i, by(p.getX(i), z) + 0.012); } }
    const sea = makeWater({ w: 1200, d: 900, color: '#0c2232', rough: 0.06, flow: [0.004, 0.01] }); sea.position.set(0, -0.62, -462); g.add(sea);
    // the swash: a soft foam line that slides up and back (slow sine, never a jump)
    const foamTex = canvasTex(512, 64, (x, w, h) => { const r = mulberry(5); x.clearRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const y = h * (0.35 + 0.3 * r()) + 6 * Math.sin(i); x.fillStyle = `rgba(255,255,255,${0.15 + 0.3 * r()})`; x.fillRect(r() * w, y, 3 + 8 * r(), 2 + 3 * r()); } }, { repeat: [12, 1] });
    const foams = [0, 1, 2].map((i) => { const f = mesh(g, new THREE.PlaneGeometry(420, 1.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, depthWrite: false, color: '#dfe8f0' }), [0, 0, 0], { cast: false }); at0(f); f.userData.i = i; return f; });
    // rocks, driftwood, a lifeguard tower, dune grass
    const rk = scatter(26, (r) => { const x = (r() - 0.5) * 80, z = -2 + r() * 22; return Math.hypot(x, z) < 6 || Math.hypot(x - 2.5, z + 1.5) < 4 ? null : [x, z, 0.2 + r() * 0.6]; }, 31);
    rk.forEach(([x, z, s], i) => { const o = makeRock(s, 40 + i); o.position.set(x, by(x, z) - s * 0.25, z); g.add(o); });
    const drift = std('#7a6a58', { roughness: 1, map: noiseTex('#7a6a58', 0.3, 3, 128, 20) });
    for (const [x, z, a, L] of [[-6, 4, 0.4, 3.2], [7, 7, -0.9, 2.4], [-14, 9, 1.2, 4.0]]) { const o = mesh(g, new THREE.CylinderGeometry(0.12, 0.16, L, 9), drift, [x, by(x, z) + 0.1, z]); o.rotation.set(0, a, Math.PI / 2); }
    { const tw = new THREE.Group(); tw.position.set(-16, by(-16, 12), 12); tw.rotation.y = 0.5; g.add(tw); const w = std('#d8d0c0', { roughness: 0.8 });
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(tw, new THREE.BoxGeometry(0.15, 2.4, 0.15), w, [x, 1.2, z]);
      mesh(tw, new THREE.BoxGeometry(2.4, 1.4, 2.4), std('#e8e4dc', { roughness: 0.6 }), [0, 3.1, 0]); mesh(tw, new THREE.BoxGeometry(2.8, 0.12, 2.8), std('#b03a2a'), [0, 3.85, 0]);
      for (let i = 0; i < 5; i++) mesh(tw, new THREE.BoxGeometry(0.6, 0.05, 0.12), w, [0, 0.3 + i * 0.45, 1.6 + i * 0.12]); }
    const grass = makeGrassField({ count: 9000, radius: 26, centre: v3(0, 0, 30), seed: 12, hue: [0.14, 0.2], sat: [0.25, 0.4], lum: [0.2, 0.32], avoid: [] });
    { const M = new THREE.Matrix4(), p = v3(), q = new THREE.Quaternion(), s = v3(); for (let i = 0; i < grass.count; i++) { grass.getMatrixAt(i, M); M.decompose(p, q, s); if (p.z < 17) s.setScalar(0); p.y = by(p.x, p.z); M.compose(p, q, s); grass.setMatrixAt(i, M); } grass.instanceMatrix.needsUpdate = true; }
    g.add(grass);
    // the town along the beach: plain blocks with warm lit windows (the light trap)
    const town = cityBlocks(16, (r) => [120 + r() * 220, 6 + r() * 70], { seed: 9, lit: 0.8, warm: 0.85, h: [10, 34], w: [10, 20], wall: '#20222a' }); g.add(town);
    const glowT = haloSprite('rgba(255,190,120,0.5)', 'rgba(255,190,120,0)'); glowT.position.set(210, 20, 40); glowT.scale.set(420, 90, 1); g.add(glowT);
    // the nest and the hatchlings
    const NEST = v3(2.6, 0, -1.6), NH = 26, sea0 = v3(0, 0, -1), lure0 = v3(1, 0, 0.12).normalize();
    const nest = mesh(g, new THREE.CircleGeometry(0.35, 24).rotateX(-Math.PI / 2), std('#6a5a44', { roughness: 1 }), [NEST.x, by(NEST.x, NEST.z) + 0.006, NEST.z], { cast: false }); at0(nest);
    const hr = mulberry(77);
    const H = Array.from({ length: NH }, (_, i) => { const o = makeHatchling(); g.add(o); return { o, d: i * 0.09 + hr() * 0.5, j: (hr() - 0.5) * 0.7, sp: 0.1 + hr() * 0.05, s: v3((hr() - 0.5) * 0.4, 0, (hr() - 0.5) * 0.3) }; });
    const hatchPos = (h, i, st) => {
      const age = (st.hatch ?? -1) - h.d; if (age < 0) return null;
      const lured = i / NH < (st.lure ?? 0), fixed = lured && st.fix !== undefined && i % 3 !== 2;
      const dirSea = sea0.clone().applyAxisAngle(v3(0, 1, 0), h.j), dirL = lure0.clone().applyAxisAngle(v3(0, 1, 0), h.j * 0.4);
      const dir0 = lured ? dirL : dirSea, s0 = Math.max(0, age - 0.5) * h.sp;
      let p = NEST.clone().add(h.s).addScaledVector(dir0, s0), yaw = Math.atan2(dir0.x, dir0.z), ph = s0 / 0.045;
      if (fixed && st.fixAge > 0) { const tf = st.fixAge - i * 0.04; if (tf > 0) { const k = ease(tf, 0, 0.8); const back = Math.max(0, tf - 0.8) * h.sp; const dk = dir0.clone().lerp(dirSea, k).normalize(); p = NEST.clone().add(h.s).addScaledVector(dir0, Math.max(0, age - 0.5 - tf) * h.sp).addScaledVector(dirSea, back); yaw = Math.atan2(dk.x, dk.z); ph += back / 0.045; } }
      return { p, yaw, ph, up: ease(age, 0, 0.5) };
    };
    S.BE.update = (t, st) => {
      sea.userData.flow(t);
      foams.forEach((f, i) => { const u = t * 0.16 + i / 3, sw = Math.sin(u * 6.283); f.position.set(0, 0, 0); const z = -13.2 - i * 1.6 + 1.1 * sw; f.position.z = z; f.position.y = Math.max(-0.6, by(0, z)) + 0.02; f.material.opacity = 0.5 * (0.6 + 0.4 * Math.cos(u * 6.283)) * (1 - i * 0.25); });
      const res = { focus: [], actors: [], labels: [] };
      H.forEach((h, i) => { const q = hatchPos(h, i, st); h.o.visible = !!q; if (!q) return; h.o.position.set(q.p.x, by(q.p.x, q.p.z) - 0.03 * (1 - q.up), q.p.z); h.o.rotation.y = yaw0(q.yaw); h.o.userData.crawl(q.ph); });
      function yaw0(y) { return y; }
      if (st.hatch !== undefined) res.focus.push(['the hatchlings', W('BE', NEST.x + (st.lure ? 0.5 : 0), 0.05, NEST.z - 0.4)]);
      return res;
    };
    S.BE.groundY = (x, z) => by(x, z); S.BE.NEST = NEST;
  }

  // ================================================================ HA: the harbour at dawn (the tide that doesn't come in)
  {
    const g = mk('HA', 'dawn');
    const conc = surfaceMat(concreteMaps(8, false), { color: '#a8a49a' });
    mesh(g, new THREE.BoxGeometry(160, 6, 30), conc, [0, -3, 15]);                        // the quay: deck at y 0, wall face at z 0
    const wallFace = mesh(g, new THREE.PlaneGeometry(160, 6), new THREE.MeshStandardMaterial({ map: noiseTex('#5a5a50', 0.2, 4, 256, 80), roughness: 0.95 }), [0, -3, 0.01], { cast: false }); wallFace.userData.ground = true;
    // weed and wet marks on the wall up to the old high-water line
    mesh(g, new THREE.PlaneGeometry(160, 2.2), new THREE.MeshStandardMaterial({ color: '#2a3a20', roughness: 1, transparent: true, opacity: 0.7 }), [0, -4.9, 0.02], { cast: false });
    const MUDY = -3.6;
    const mudG = new THREE.PlaneGeometry(400, 300, 160, 120).rotateX(-Math.PI / 2); { const p = mudG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) - 150; p.setZ(i, z); p.setY(i, MUDY + 0.25 * fbm(x * 0.06, z * 0.06, 4, 8) + Math.max(0, -z - 30) * -0.02); } mudG.computeVertexNormals(); }
    const mud = mesh(g, mudG, new THREE.MeshPhysicalMaterial({ map: noiseTex('#3a3024', 0.18, 6, 256, 60), roughness: 0.62, clearcoat: 0.12, clearcoatRoughness: 0.5 }), [0, 0, 0]); mud.userData.ground = true;
    const mudAt = (x, z) => MUDY + 0.25 * fbm(x * 0.06, z * 0.06, 4, 8) + Math.max(0, -z - 30) * -0.02;
    const water = makeWater({ w: 600, d: 500, color: '#2a4248', rough: 0.07, flow: [0.003, 0.006] }); water.position.set(0, -1, -250); g.add(water);
    // the tide board on the wall: metres 0 to 4
    const board = mesh(g, new THREE.PlaneGeometry(0.45, 4.2), new THREE.MeshStandardMaterial({ roughness: 0.7, map: canvasTex(90, 840, (x, w, h) => { x.fillStyle = '#f4f2ea'; x.fillRect(0, 0, w, h); x.fillStyle = '#14141a'; for (let i = 0; i <= 40; i++) { const y = h - i * (h / 42) - 10; x.fillRect(0, y, i % 5 === 0 ? w * 0.6 : w * 0.3, 4); if (i % 10 === 0) { x.font = '900 34px Inter'; x.fillText(String(i / 10), w * 0.62, y + 12); } } }) }), [3, MUDY + 2.15, 0.03], { cast: false });
    void board;
    // boats on their moorings
    const boats = [[-8, -5, 0.15, '#e8e4da'], [-1, -7.5, -0.1, '#3a6a8a'], [6.5, -5.5, 0.08, '#e8d8a0'], [13, -9, -0.2, '#a83a2a'], [-17, -10, 0.3, '#f2f0ea']].map(([x, z, yaw, c], i) => { const b = makeBoat(i + 2, c); b.position.set(x, 0, z); b.rotation.y = yaw; b.scale.setScalar(0.85); g.add(b); return { b, x, z, yaw }; });
    const ropeM = new THREE.LineBasicMaterial({ color: '#c8b890' });
    const ropes = boats.map((B) => { const gg = new THREE.BufferGeometry().setFromPoints([v3(), v3(), v3()]); const l = new THREE.Line(gg, ropeM); at0(l); g.add(l); return l; });
    // bollards, lamps, houses, crates
    for (let x = -30; x <= 30; x += 7.5) { mesh(g, new THREE.CylinderGeometry(0.16, 0.2, 0.55, 12), std('#2a2a2c', { metalness: 0.5, roughness: 0.4 }), [x, 0.27, 0.6]); }
    for (const x of [-20, 0, 20]) { mesh(g, new THREE.CylinderGeometry(0.06, 0.08, 4.2, 8), std('#2a2e34', { metalness: 0.6 }), [x, 2.1, 3]); mesh(g, new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffd8a0', emissiveIntensity: 0.6 }), [x, 4.3, 3], { cast: false }); }
    ['#e8d8b0', '#b8d0e0', '#f0c8a8', '#d8e0c8', '#f4f0e8', '#c8b0c8'].forEach((c, i) => { const h = makeFarmhouse({ w: 6, d: 5, h: 5 + (i % 3), base: c, seed: 20 + i }).g; h.position.set(-32 + i * 12.5, 0, 22); g.add(h); });
    const crateM = new THREE.MeshStandardMaterial({ map: noiseTex('#6a5038', 0.25, 3, 128, 10), roughness: 0.9 });
    for (const [x, z, s] of [[11, 2.4, 0.8], [11.9, 2.5, 0.7], [11.4, 2.6, 0.6], [-9, 3, 0.9]]) mesh(g, new THREE.BoxGeometry(s, s, s), crateM, [x, s / 2 + (x === 11.4 ? 0.8 : 0), z]);
    // the rock pool and its crab, a shorebird on the mud
    const POOL = v3(-14, 0, -6.5);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, o = makeRock(0.35 + 0.15 * Math.sin(i * 3), 90 + i); o.position.set(POOL.x + Math.cos(a) * 1.5, mudAt(POOL.x, POOL.z) - 0.05, POOL.z + Math.sin(a) * 1.1); g.add(o); }
    const pool = mesh(g, new THREE.CircleGeometry(1.35, 28).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#2a4a50', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.85 }), [POOL.x, mudAt(POOL.x, POOL.z) + 0.12, POOL.z], { cast: false }); pool.scale.z = 0.75; at0(pool);
    const crab = makeCrab(); g.add(crab); const bird = makeShorebird(); g.add(bird);
    // the tidal barrage far out: a plain concrete wall with turbine bays
    const BZ = -230, bar = new THREE.Group(); bar.position.set(0, 0, BZ); g.add(bar);
    mesh(bar, new THREE.BoxGeometry(320, 14, 10), conc, [0, -2, 0]);
    const rotors = []; for (let i = 0; i < 8; i++) { const x = -70 + i * 20; mesh(bar, new THREE.BoxGeometry(12, 8, 10.4), std('#1a1e22'), [x, -4, 0], { cast: false }); const r = new THREE.Group(); r.position.set(x, -4.2, 5.6); bar.add(r); for (let k = 0; k < 3; k++) { const bl = mesh(r, new THREE.BoxGeometry(0.8, 3.4, 0.2), std('#c8ccd0', { metalness: 0.7, roughness: 0.3 }), [0, 1.7, 0]); bl.geometry.translate(0, 0, 0); const p = new THREE.Group(); p.rotation.z = k * 2.094; p.add(bl); r.add(p); } mesh(r, new THREE.SphereGeometry(0.7, 12, 8), std('#e0c040'), [0, 0, 0]); rotors.push(r); }
    for (let i = 0; i < 6; i++) mesh(bar, new THREE.BoxGeometry(3, 4, 3), std('#d8d4c8'), [-60 + i * 24, 7, 0]);
    const foam = mesh(g, new THREE.PlaneGeometry(170, 26).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(512, 128, (x, w, h) => { const r = mulberry(8); for (let i = 0; i < 1600; i++) { x.fillStyle = `rgba(255,255,255,${0.2 + 0.4 * r()})`; x.fillRect(r() * w, r() * h, 4 + 10 * r(), 2 + 4 * r()); } }), transparent: true, depthWrite: false }), [0, 0, BZ + 18], { cast: false }); at0(foam);
    S.HA.update = (t, st) => {
      const tide = st.tide ?? -2.5; water.position.y = tide; water.userData.flow(t);
      boats.forEach(({ b, x, z, yaw }, i) => { const floatY = tide - 0.35, bed = mudAt(x, z) - 0.05, gr = floatY < bed ? 1 : 0, k = clamp((bed - floatY) / 0.4, 0, 1); b.position.y = Math.max(bed, floatY + 0.03 * Math.sin(t * 0.9 + i)); b.rotation.set(0.01 * Math.sin(t * 0.7 + i) * (1 - k), yaw, (0.14 * (i % 2 ? 1 : -1)) * k + 0.015 * Math.sin(t * 0.8 + i * 2) * (1 - k)); void gr;
        b.updateMatrixWorld(); const bow = v3(0, 1.2, 2.6).applyMatrix4(b.matrixWorld).sub(O.HA), top = v3(x + 1, 0.4, 0.5); const mid = bow.clone().lerp(top, 0.5); mid.y = Math.min(bow.y, top.y) - 0.6; ropes[i].geometry.setFromPoints([bow, mid, top]); });
      // the crab waits at the pool edge, then sidesteps; the bird walks the uncovered mud and pecks
      const cx = POOL.x + 1.75 + 0.25 * ease(st.lt ?? 0, 1.5, 3), cz = POOL.z + 0.95; crab.position.set(cx, mudAt(cx, cz) + 0.02, cz); crab.rotation.y = 0.5; crab.userData.walk(ease(st.lt ?? 0, 1.5, 3) * 3);
      const bx = POOL.x + 4 + 0.45 * (st.lt ?? 0), bz = POOL.z + 1.2; bird.position.set(bx, mudAt(bx, bz), bz); bird.rotation.y = Math.PI / 2; const pk = Math.max(0, Math.sin((st.lt ?? 0) * 2.1)) ** 4; bird.userData.step((st.lt ?? 0) * 1.4, pk);
      const ang = st.spinA ?? t * 0.6; rotors.forEach((r, i) => { r.rotation.z = ang + i; }); foam.material.opacity = 0.7 * (st.flow ?? 1);
      const f = st.focus === 'pool' ? ['the crab', W('HA', cx, mudAt(cx, cz) + 0.05, cz)] : st.focus === 'barrage' ? ['the barrage', W('HA', 0, -3, BZ)] : st.focus === 'board' ? ['the tide board', W('HA', 3, tide, 0)] : null;
      return { focus: f ? [f] : [], actors: [['the crab', crab, {}], ['the bird', bird, {}]] };
    };
    S.HA.mudAt = mudAt; S.HA.POOL = POOL;
  }

  // ================================================================ SA: the savanna at night (no Moon): campfire, lions, zebras, owl, dung beetle
  {
    const g = mk('SA', 'night');
    const ground = mesh(g, new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), surfaceMat(scrubMaps(120)), [0, 0, 0]); ground.userData.ground = true;
    const FIRE = v3(-1.3, 0, 1.4), BEET = v3(2.4, 0, 3.2);
    g.add(makeGrassField({ count: 52000, radius: 42, centre: v3(0, 0, -6), seed: 41, hue: [0.1, 0.14], sat: [0.3, 0.45], lum: [0.28, 0.42], tall: 2.2, avoid: [[0, 0, 2.2], [FIRE.x, FIRE.z, 2], [BEET.x + 0.5, BEET.z, 1.8], [-5.5, -3.5, 1.2]] }));
    for (const [x, z, s, sd] of [[-5.5, -3.5, 1.0, 3], [26, -40, 1.4, 4], [-42, -60, 1.6, 5], [60, -90, 1.3, 6], [-80, -30, 1.5, 7], [12, -120, 1.8, 8], [-24, 30, 1.2, 9]]) { const a = makeAcacia(sd, s); a.position.set(x, 0, z); g.add(a); }
    for (let i = 0; i < 18; i++) { const r = mulberry(60 + i); const x = (r() - 0.5) * 200, z = -30 - r() * 200; const o = makeScrub(0.8 + r(), 50 + i); o.position.set(x, 0, z); g.add(o); }
    // the campfire: stones, logs, a flame that sways slowly, a steady warm light
    const stone = std('#5a5650', { roughness: 0.9 }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; const o = makeRock(0.16, 200 + i); o.position.set(FIRE.x + Math.cos(a) * 0.55, 0, FIRE.z + Math.sin(a) * 0.55); g.add(o); } void stone;
    const logM = std('#3a2a1c', { roughness: 1 }); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28 + 0.3; const l = mesh(g, new THREE.CylinderGeometry(0.06, 0.07, 0.8, 8), logM, [FIRE.x + Math.cos(a) * 0.18, 0.12, FIRE.z + Math.sin(a) * 0.18]); l.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1); }
    const embers = mesh(g, new THREE.SphereGeometry(0.28, 16, 8), glow('#ff6a20', 2.5), [FIRE.x, 0.02, FIRE.z], { cast: false }); embers.scale.y = 0.25; at0(embers);
    const flame = makeFlame(0.55, 0.22); flame.position.set(FIRE.x, 0.08, FIRE.z); g.add(flame); at0(flame);
    const fireL = new THREE.PointLight('#ff9a50', 14, 22, 1.6); fireL.position.set(FIRE.x, 0.6, FIRE.z); fireL.castShadow = false; g.add(fireL);
    // lions in the grass (eyes catch the firelight), zebras further out, an owl in the near acacia, the dung beetle
    const lions = [[-7, -10, 0.5], [-3.5, -12, 0.2], [1.5, -11, -0.3]].map(([x, z, yaw], i) => { const a = makeAnimal('lion', 70 + i); a.root.position.set(x, 0, z); a.root.rotation.y = yaw; g.add(a.root); const eyes = [-1, 1].map(() => { const s = haloSprite('rgba(220,255,140,0.95)', 'rgba(200,255,120,0)'); g.add(s); return s; }); return { a, x, z, yaw, eyes }; });
    const zebras = [[10, -22, -1.4], [13, -25, -1.1], [16, -21, -1.6], [8.5, -27, -0.9]].map(([x, z, yaw], i) => { const a = makeAnimal('zebra', 80 + i); a.root.position.set(x, 0, z); a.root.rotation.y = yaw; g.add(a.root); return { a, x, z, yaw }; });
    const SNAG = v3(-3.4, 0, -2.0); { const sn = mesh(g, new THREE.CylinderGeometry(0.07, 0.13, 2.3, 9), std('#4a3a2c', { roughness: 1 }), [SNAG.x, 1.15, SNAG.z]); sn.rotation.z = 0.05; const br = mesh(g, new THREE.CylinderGeometry(0.03, 0.05, 0.8, 7), std('#4a3a2c', { roughness: 1 }), [SNAG.x - 0.22, 1.9, SNAG.z]); br.rotation.z = 0.9; }
    const owl = makeOwl(); owl.position.set(SNAG.x + 0.05, 2.3, SNAG.z); owl.rotation.y = 0.45; g.add(owl);
    const beetle = makeBeetle(); g.add(beetle); const ball = makeDungBall(0.024); g.add(ball);
    const arrowM = new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const arrow = new THREE.Group(); g.add(arrow); at0(arrow);
    { const sh = mesh(arrow, new THREE.CylinderGeometry(0.004, 0.004, 0.6, 6), arrowM, [0, 0, 0], { cast: false }); sh.rotation.z = Math.PI / 2; const hd = mesh(arrow, new THREE.ConeGeometry(0.014, 0.04, 8), arrowM, [0.32, 0, 0], { cast: false }); hd.rotation.z = -Math.PI / 2; at0(sh); at0(hd); }
    const beetPath = (lt, wob) => { const s = 0.06 * lt; return v3(BEET.x + s, 0, BEET.z + wob * (0.05 * Math.sin(lt * 1.3) + 0.03 * Math.sin(lt * 2.9 + 1) + 0.02 * lt * Math.sin(lt * 0.7))); };
    S.SA.update = (t, st) => {
      const lt = st.lt ?? 0;
      flame.scale.set(1 + 0.05 * Math.sin(t * 2.1), 1 + 0.07 * Math.sin(t * 1.7 + 1), 1); if (flame.userData.update) flame.userData.update(t);
      fireL.intensity = 14 * (1 + 0.04 * Math.sin(t * 1.3));   // a slow breathing glow, never a flicker
      const res = { focus: [], actors: [] };
      lions.forEach(({ a, eyes }, i) => { a.update(t, { walk: 0, look: 0.15 * Math.sin(t * 0.4 + i), headDown: 0.18 }); a.root.updateMatrixWorld(true); const P = a.P; const fwd = v3(0, 0, 1).applyQuaternion(a.root.quaternion);
        eyes.forEach((s, k) => { const side = v3(1, 0, 0).applyQuaternion(a.root.quaternion).multiplyScalar((k ? 1 : -1) * 0.07); s.position.copy(a.root.position).addScaledVector(fwd, P.L * 0.62 + P.hd * 0.9).add(side).add(v3(0, P.H * 0.92, 0)); s.scale.setScalar(0.06 * (st.eyes ?? 1)); s.material.opacity = st.eyes ?? 1; }); res.actors.push([`lion ${i}`, a.root, {}]); });
      zebras.forEach(({ a, x, z, yaw }, i) => { const sh = (st.uneasy ?? 0) * 0.25 * Math.sin(t * 0.9 + i * 1.7); a.root.position.set(x + sh * Math.sin(yaw), 0, z + sh * Math.cos(yaw)); a.update(t, { walk: (st.uneasy ?? 0) * 0.25, phase: t * 0.4 + i, look: (st.uneasy ?? 0) * 0.5 * Math.sin(t * 0.7 + i), headDown: 0.1 }); res.actors.push([`zebra ${i}`, a.root, {}]); });
      if (owl.userData.head) owl.userData.head.rotation.y = st.owlTurn ?? 0;
      // the beetle: on its ball, pushing backwards along the path (straight with moonlight, wobbly without)
      const wob = st.wobble ?? 0, p = beetPath(lt, wob), p2 = beetPath(lt + 0.05, wob), dir = p2.clone().sub(p).normalize();
      ball.position.set(p.x, 0.024, p.z); ball.rotation.z = -lt * 0.06 / 0.024;
      beetle.position.copy(p).addScaledVector(dir, -0.04); beetle.rotation.y = Math.atan2(dir.x, dir.z) + Math.PI; if (beetle.userData.roll) beetle.userData.roll(lt * 2.2);
      arrow.position.set(BEET.x + 0.25, 0.32, BEET.z); arrowM.opacity = 0.7 * (st.arrow ?? 0);
      if (st.focus === 'beetle') res.focus.push(['the dung beetle', W('SA', p.x, 0.03, p.z)]);
      else if (st.focus === 'owl') res.focus.push(['the owl', owl.getWorldPosition(v3()).add(v3(0, 0.15, 0))]);
      else if (st.focus === 'lions') res.focus.push(['the lions', W('SA', -3.5, 0.9, -12)]);
      else if (st.focus === 'zebras') res.focus.push(['the zebras', W('SA', 12, 1.2, -24)]);
      res.actors.push(['the beetle', beetle, {}]);
      return res;
    };
    S.SA.FIRE = FIRE; S.SA.BEET = BEET;
  }

  // ================================================================ FI: a farm field at dusk (harvest Moon, the lantern); later the seasons swing
  {
    const g = mk('FI', 'sunset');
    const ground = mesh(g, new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), surfaceMat(fieldMaps(140)), [0, 0, 0]); ground.userData.ground = true;
    const wheat = makeGrassField({ count: 60000, radius: 40, centre: v3(0, 0, -14), seed: 51, hue: [0.11, 0.14], sat: [0.45, 0.6], lum: [0.4, 0.55], tall: 3.2, avoid: [[0, 0, 3.2], [2.6, -1.2, 2.4], [-14, -20, 6]] }); g.add(wheat);
    const house = makeFarmhouse({ w: 8, d: 6, h: 5, base: '#e8dcc4', seed: 9 }).g; house.position.set(-14, 0, -20); house.rotation.y = 0.4; g.add(house);
    const winL = new THREE.PointLight('#ffc070', 0, 14, 1.6); winL.position.set(-12, 2.2, -16.5); g.add(winL);
    const cart = makeCart(); cart.position.set(2.6, 0, -1.2); cart.rotation.y = -0.5; g.add(cart);
    const lantern = makeLantern(); lantern.position.set(1.9, 1.24, -0.3); g.add(lantern);
    const lampL = new THREE.PointLight('#ffb060', 0, 10, 1.6); lampL.position.set(1.9, 1.4, -0.3); g.add(lampL);
    for (let i = 0; i < 14; i++) { const x = -40 + i * 6.5; mesh(g, new THREE.CylinderGeometry(0.06, 0.07, 1.3, 6), std('#6a5038'), [x, 0.65, 8]); }
    mesh(g, new THREE.BoxGeometry(86, 0.08, 0.06), std('#6a5038'), [-0.5, 1.1, 8]); mesh(g, new THREE.BoxGeometry(86, 0.08, 0.06), std('#6a5038'), [-0.5, 0.6, 8]);
    // the seasons: a cracked, sun-baked crust and a snow cover (both fade in smoothly)
    const crack = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#c8a878'; x.fillRect(0, 0, w, h); const r = mulberry(4); x.strokeStyle = 'rgba(70,50,30,0.8)'; x.lineWidth = 2.5; for (let i = 0; i < 60; i++) { let px = r() * w, py = r() * h; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (r() - 0.5) * 80; py += (r() - 0.5) * 80; x.lineTo(px, py); } x.stroke(); } }, { repeat: [30, 30] });
    const dry = mesh(g, new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: crack, roughness: 1, transparent: true, opacity: 0, depthWrite: false }), [0, 0.015, 0], { cast: false }); at0(dry);
    const snow = mesh(g, new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f4f8ff', roughness: 0.85, transparent: true, opacity: 0, map: noiseTex('#f4f8ff', 0.05, 3, 256, 30) }), [0, 0.03, 0], { cast: false }); at0(snow);
    const roofSnow = mesh(house, new THREE.BoxGeometry(9, 0.15, 7), new THREE.MeshStandardMaterial({ color: '#f4f8ff', roughness: 0.9, transparent: true, opacity: 0 }), [0, 6.3, 0], { cast: false });
    const wc = wheat.material.color;
    S.FI.update = (t, st) => {
      const lamp = st.lamp ?? 0; lampL.intensity = 4 * lamp; lantern.userData.flame.material.opacity = lamp; lantern.userData.flame.scale.set(0.7, 1.6 * (0.3 + 0.7 * lamp), 0.7); winL.intensity = 3 * (st.window ?? 0);
      const sn = st.snow ?? 0, dr = st.dry ?? 0; snow.material.opacity = sn; roofSnow.material.opacity = sn; dry.material.opacity = 0.85 * dr;
      wheat.scale.y = 1 - 0.85 * sn - 0.25 * dr; wc.setRGB(1, 1, 1).lerp(new THREE.Color('#e0c890'), dr);
      if (wheat.userData.uTime) wheat.userData.uTime.value = t;
      return { focus: st.focus === 'lantern' ? [['the lantern', lantern.getWorldPosition(v3()).add(v3(0, 0.15, 0))]] : st.focus === 'field' ? [['the field', W('FI', 0, 0.5, -10)]] : [], actors: [] };
    };
  }

  // ================================================================ RE: the reef at night, underwater (coral spawning)
  {
    const g = mk('RE', 'reef');
    const floor = mesh(g, new THREE.PlaneGeometry(200, 200, 80, 80).rotateX(-Math.PI / 2), surfaceMat(sandMaps(40), { color: '#a8b8b0' }), [0, 0, 0]); floor.userData.ground = true;
    { const p = floor.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.4 * fbm(p.getX(i) * 0.08, p.getZ(i) * 0.08, 3, 5) - 0.2); floor.geometry.computeVertexNormals(); }
    const tips = coralGarden(g, { n: 120, R: 16, seed: 5, avoid: [[0, 6, 2.5]] });
    const fish = makeFishSchool(g, { n: 48, seed: 3, centre: v3(-1, 2.6, -2), R: 4 });
    const loner = makeFishSchool(g, { n: 1, seed: 9, centre: v3(0.5, 1.3, 1.5), R: 2.2 });
    // spawn bundles: each coral tip lets go of pink bundles that drift up (all together, or scattered over weeks)
    const NB = 1800, bundM = new THREE.MeshStandardMaterial({ color: '#ff9ab8', emissive: '#ff6a9a', emissiveIntensity: 0.35, roughness: 0.4 });
    const bund = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 8, 6), bundM, NB); bund.castShadow = false; g.add(bund); at0(bund);
    const br = mulberry(17), B = Array.from({ length: NB }, (_, i) => ({ tip: tips[i % tips.length], d: br(), sc: br(), ph: br() * 6.28, dx: (br() - 0.5) * 0.3, dz: (br() - 0.5) * 0.3, keep: br() }));
    // plankton: tiny pale specks drifting
    const NP = 1400, plank = new THREE.InstancedMesh(new THREE.SphereGeometry(0.008, 4, 3), new THREE.MeshBasicMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.55 }), NP); g.add(plank); at0(plank);
    const pr = mulberry(23), PP = Array.from({ length: NP }, () => [(pr() - 0.5) * 16, pr() * 9, (pr() - 0.5) * 16, pr() * 6.28]);
    const surf = mesh(g, new THREE.PlaneGeometry(300, 300).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#3a7aa0', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }), [0, 14, 0], { cast: false }); at0(surf);
    const shaft = haloSprite('rgba(170,210,255,0.35)', 'rgba(170,210,255,0)'); shaft.position.set(4, 12, -10); shaft.scale.set(40, 22, 1); g.add(shaft);
    const M = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
    S.RE.update = (t, st) => {
      fish(t); loner(t * 0.6);
      const mode = st.spawn || 'none', s0 = st.s0 ?? 0;
      for (let i = 0; i < NB; i++) { const b = B[i]; let rt;
        if (mode === 'sync') rt = s0 + b.d * 1.4; else if (mode === 'scatter') rt = b.keep < 0.12 ? s0 + b.d * 14 - 2 : 1e9; else rt = 1e9;
        const a = t - rt; if (a < 0 || a > 40) { bund.setMatrixAt(i, Z); continue; }
        const y = b.tip.y + 0.32 * a, s = 0.6 + 0.6 * b.sc;
        M.makeScale(s, s, s).setPosition(b.tip.x + b.dx * Math.min(1, a) + 0.08 * Math.sin(t * 0.7 + b.ph), y, b.tip.z + b.dz * Math.min(1, a) + 0.08 * Math.cos(t * 0.6 + b.ph)); bund.setMatrixAt(i, M); }
      bund.instanceMatrix.needsUpdate = true;
      PP.forEach(([x, y, z, ph], i) => { M.makeTranslation(x + 0.3 * Math.sin(t * 0.2 + ph), (y + t * 0.05) % 9, z + 0.3 * Math.cos(t * 0.17 + ph)); plank.setMatrixAt(i, M); }); plank.instanceMatrix.needsUpdate = true;
      return { focus: st.focus === 'loner' ? [['the fish', W('RE', 0.5, 1.3, 1.5)]] : [['the reef', W('RE', 0, 0.6, 0)]], actors: [] };
    };
  }

  // ================================================================ EC: the eclipse hill (people with eclipse glasses; at night: the blood-Moon sky)
  {
    const g = mk('EC', 'haze');
    const hy0 = (x, z) => 3.5 * Math.exp(-(x * x + z * z) / 900) + 1.2 * fbm(x * 0.02, z * 0.02, 4, 33), H00 = hy0(0, 0); const hy = (x, z) => hy0(x, z) - H00;   // the hilltop (where the people stand) at y 0
    const hill = makeHeightField(hy, { size: 900, seg: 220, maps: fieldMaps(120), rep: 120 }); hill.userData.ground = true; g.add(hill);
    const gr = makeGrassField({ count: 30000, radius: 26, centre: v3(0, 0, 0), seed: 61, hue: [0.2, 0.28], sat: [0.35, 0.5], lum: [0.26, 0.4], avoid: [] });
    { const Mx = new THREE.Matrix4(), p = v3(), q = new THREE.Quaternion(), s = v3(); for (let i = 0; i < gr.count; i++) { gr.getMatrixAt(i, Mx); Mx.decompose(p, q, s); p.y = hy(p.x, p.z); Mx.compose(p, q, s); gr.setMatrixAt(i, Mx); } gr.instanceMatrix.needsUpdate = true; } g.add(gr);
    for (let i = 0; i < 40; i++) { const r = mulberry(300 + i), a = r() * 6.28, d = 60 + r() * 200; const tr = makeAcacia(400 + i, 1.2); tr.position.set(Math.cos(a) * d, hy(Math.cos(a) * d, Math.sin(a) * d), Math.sin(a) * d); g.add(tr); }
    // a picnic blanket, a cool box, a tripod
    mesh(g, new THREE.PlaneGeometry(2, 1.5).rotateX(-Math.PI / 2), std('#c84a3a', { roughness: 1, map: canvasTex(64, 64, (x, w, h) => { x.fillStyle = '#c84a3a'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 8; i++) { x.fillRect(i * 8, 0, 3, h); x.fillRect(0, i * 8, w, 3); } }) }), [2.6, hy(2.6, 1.8) + 0.02, 1.8], { cast: false });
    mesh(g, new THREE.BoxGeometry(0.5, 0.35, 0.35), std('#2a6ab0', { roughness: 0.5 }), [3.3, hy(3.3, 2.3) + 0.18, 2.3]);
    { const tp = new THREE.Group(); tp.position.set(-2.4, hy(-2.4, 1.4), 1.4); g.add(tp); for (let k = 0; k < 3; k++) { const l = mesh(tp, new THREE.CylinderGeometry(0.012, 0.012, 1.4, 6), std('#1a1a1a'), [0.18 * Math.cos(k * 2.09), 0.68, 0.18 * Math.sin(k * 2.09)]); l.rotation.set(0.25 * Math.sin(k * 2.09), 0, -0.25 * Math.cos(k * 2.09)); } mesh(tp, new THREE.BoxGeometry(0.16, 0.1, 0.22), std('#111'), [0, 1.42, 0]); }
    // the people (generic presets only), each with eclipse glasses on; person 0 takes theirs off
    const P = [['wA', -1.2, -0.6, '#4a7aa8'], ['mB', 0.4, -1.4, '#c8b088'], ['kid', 1.3, -0.4, '#e86a3a'], ['wC', -2.6, 0.2, '#3a6a4a'], ['mC', 2.4, 0.5, '#8a3a5a'], ['wB', -0.2, 0.8, '#e8e0d0']];
    const people = P.map(([pr, x, z, top], i) => { const H = ctx.makeHuman({ ...PRE[pr], outfit: { ...(PRE[pr].outfit || {}), top } }, 120 + i); g.add(H.root); H.seed = 120 + i; const gl = makeGlasses(); return { H, x, z, gl, place: ctx.makePlacer(H) }; });
    const REST = [0.06, 0.12, 0.3, 0], UP = { L: { fk: [1.05, -0.32, 2.45, 0], grip: 0.6 }, R: { fk: REST, grip: 0.3 } }, DN = { L: { fk: [0.35, 0.05, 0.6, 0], grip: 0.6 }, R: { fk: REST, grip: 0.3 } };
    const bl = (a, b, k) => ({ L: { fk: a.L.fk.map((v, i) => lerp(v, b.L.fk[i], k)), grip: 0.6 }, R: a.R });
    S.EC.update = (t, st) => {
      const res = { focus: [], actors: [] }; const sun = st.sunDir || v3(0, 0.5, -1);
      people.forEach((p, i) => { const yaw = Math.atan2(sun.x, sun.z) + (i - 2.5) * 0.06; const off = i === 0 ? (st.lower ?? 0) : 0;
        p.place(t, { hip: v3(p.x, 0, p.z), floor: hy(p.x, p.z),   // local: the people live inside the EC group
        yaw, expr: off > 0.5 ? 'deadpan' : 'neutral', look: (st.night ? v3(0, 40, -100) : sun.clone().multiplyScalar(80)).add(O.EC).add(v3(p.x, 1.6, p.z)), arms: i === 0 ? bl(UP, DN, off) : undefined, energy: 0.6 });
        p.H.root.updateMatrixWorld(true);
        if (i === 0) { p.H.arms.L.hand.root.add(p.gl); p.gl.position.set(0, -0.06, 0.05); p.gl.rotation.set(0, 0, 0); }
        else { p.H.head.add(p.gl); p.gl.position.set(0, 0.02, 0.105); p.gl.rotation.set(0, 0, 0); }
        p.gl.visible = !st.night; res.actors.push([`person ${i}`, p.H.root, { air: false }]); });
      if (st.focus === 'people') res.focus.push(['the people', people[0].H.head.getWorldPosition(v3())]);
      return res;
    };
    S.EC.groundY = hy;
  }

  // ================================================================ HG: the hangar with a lunar lander (light banks fade out one at a time)
  {
    const g = mk('HG', 'indoor');
    const fl = mesh(g, new THREE.PlaneGeometry(60, 50).rotateX(-Math.PI / 2), surfaceMat(concreteMaps(10, false), { color: '#9a9a96' }), [0, 0, 0]); fl.userData.ground = true;
    const wallM = new THREE.MeshStandardMaterial({ color: '#c8ccd0', roughness: 0.7, map: canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#c8ccd0'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 16; i++) x.fillRect(i * 16, 0, 2, h); }, { repeat: [8, 2] }) });
    mesh(g, new THREE.BoxGeometry(60, 18, 0.3), wallM, [0, 9, -18]); mesh(g, new THREE.BoxGeometry(0.3, 18, 50), wallM, [-24, 9, 0]); mesh(g, new THREE.BoxGeometry(0.3, 18, 50), wallM, [24, 9, 0]);
    mesh(g, new THREE.BoxGeometry(60, 0.3, 50), std('#2a2c30'), [0, 18, 0], { cast: false });
    for (let i = 0; i < 6; i++) mesh(g, new THREE.BoxGeometry(60, 0.5, 0.5), std('#3a3e44', { metalness: 0.6 }), [0, 17.3, -15 + i * 6], { cast: false });
    // floor markings and kit
    for (const [x, z, w, d] of [[0, -6, 16, 0.15], [0, 6, 16, 0.15], [-8, 0, 0.15, 12], [8, 0, 0.15, 12]]) mesh(g, new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), std('#e8c020', { roughness: 0.6 }), [x, 0.01, z], { cast: false });
    const lander = makeLander(); lander.scale.setScalar(1.6); lander.position.set(0, 0, -3); g.add(lander);
    const crateM = std('#4a5a6a', { roughness: 0.6, metalness: 0.3 });
    for (const [x, z, s] of [[-14, -10, 1.6], [-12.2, -10.4, 1.2], [-13.2, -8.6, 1.0], [15, 6, 1.5], [16.5, 7.2, 1.1]]) mesh(g, new THREE.BoxGeometry(s * 1.4, s, s), crateM, [x, s / 2, z]);
    { const lad = new THREE.Group(); lad.position.set(4.6, 0, -2.4); lad.rotation.y = -0.6; g.add(lad); const m = std('#d0d4d8', { metalness: 0.7, roughness: 0.3 }); for (const x of [-0.3, 0.3]) mesh(lad, new THREE.BoxGeometry(0.06, 3.2, 0.06), m, [x, 1.6, 0]).rotation.x = -0.2; for (let i = 0; i < 8; i++) mesh(lad, new THREE.BoxGeometry(0.6, 0.04, 0.06), m, [0, 0.3 + i * 0.38, 0.06 + i * 0.075]); }
    { const cartM = std('#c03a2a', { roughness: 0.5 }); mesh(g, new THREE.BoxGeometry(1.1, 0.9, 0.6), cartM, [-4.8, 0.55, 1.6]); for (const [x, z] of [[-5.25, 1.35], [-4.35, 1.35], [-5.25, 1.85], [-4.35, 1.85]]) mesh(g, new THREE.SphereGeometry(0.06, 8, 6), std('#111'), [x, 0.06, z]); }
    // six light banks: a row of panels and a light each; bank i fades as S.off passes i (a slow single fade, no blinking)
    const banks = []; for (let i = 0; i < 6; i++) { const z = -15 + i * 6; const m = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#f4f8ff', emissiveIntensity: 2.2 }); for (let k = -2; k <= 2; k++) mesh(g, new THREE.BoxGeometry(3, 0.12, 1.0), m, [k * 9, 16.9, z], { cast: false }); const L = new THREE.PointLight('#f4f8ff', 120, 40, 1.4); L.position.set(0, 15, z); L.castShadow = false; g.add(L); banks.push([m, L]); }
    S.HG.update = (t, st) => {
      const off = st.off ?? 0; banks.forEach(([m, L], i) => { const k = 1 - ease(off - (5 - i), 0, 1); m.emissiveIntensity = 2.2 * k; L.intensity = 120 * k; });
      return { focus: st.focus === 'lander' ? [['the lander', W('HG', 0, 3, -3)]] : [], actors: [], light: 0.25 + 0.75 * (1 - ease(off, 0, 6)) };
    };
  }

  // ================================================================ HM: a hallway at home (the calendar, the costume on its hook)
  {
    const g = mk('HM', 'indoor');
    const fl = mesh(g, new THREE.PlaneGeometry(8, 6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: noiseTex('#8a6a4a', 0.12, 2, 256, 10), roughness: 0.6 }), [0, 0, 0]); fl.userData.ground = true;
    const wall = new THREE.MeshStandardMaterial({ color: '#dfe6e2', roughness: 0.9 });
    mesh(g, new THREE.BoxGeometry(8, 3, 0.1), wall, [0, 1.5, -2.05]); mesh(g, new THREE.BoxGeometry(0.1, 3, 6), wall, [-3, 1.5, 0.9]);
    mesh(g, new THREE.BoxGeometry(8, 0.12, 0.04), std('#f4f2ec'), [0, 0.06, -1.99]);
    const cal = makeCalendar(); cal.position.set(0.7, 1.55, -1.99); g.add(cal);
    mesh(g, new THREE.BoxGeometry(1.2, 0.05, 0.08), std('#6a4a2e'), [-1.3, 1.85, -1.96]);
    const cos = makeCostume(); cos.position.set(-1.55, 1.8, -2.0); g.add(cos);
    for (const x of [-1.0, -0.75]) { const h2 = mesh(g, new THREE.SphereGeometry(0.03, 8, 6), std('#c8b070', { metalness: 0.7 }), [x, 1.82, -1.92]); void h2; }
    mesh(g, new THREE.BoxGeometry(1.2, 0.45, 0.4), std('#7a5a3a', { roughness: 0.7 }), [-1.4, 0.23, -1.75]);
    // a window with the dark night outside, a framed landscape, a ceiling lamp
    mesh(g, new THREE.PlaneGeometry(1.4, 1.2), new THREE.MeshBasicMaterial({ color: '#0c1830' }), [-2.94, 1.6, 0.6], { cast: false }).rotation.y = Math.PI / 2;
    mesh(g, new THREE.BoxGeometry(0.05, 1.3, 1.5), std('#f4f2ec'), [-2.97, 1.6, 0.6]);
    mesh(g, new THREE.PlaneGeometry(0.7, 0.5), new THREE.MeshStandardMaterial({ map: canvasTex(140, 100, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f0b070'); gr.addColorStop(1, '#4a6a8a'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = '#2a3a2a'; x.beginPath(); x.moveTo(0, h); x.lineTo(40, 55); x.lineTo(80, 75); x.lineTo(140, 45); x.lineTo(140, h); x.fill(); }) }), [1.9, 1.6, -1.99], { cast: false });
    const lamp = new THREE.PointLight('#fff0d8', 6, 8, 1.5); lamp.position.set(0, 2.7, -0.4); g.add(lamp);
    S.HM.update = (t, st) => { cal.userData.setIcons(st.icons ?? 1); return { focus: st.focus === 'calendar' ? [['the calendar', W('HM', 0.7, 1.55, -1.99)]] : st.focus === 'costume' ? [['the costume', W('HM', -1.55, 1.4, -1.9)]] : [], actors: [] }; };
  }

  // ================================================================ DS: a hot desert (the coat comes off)
  {
    const g = mk('DS', 'haze');
    const dy = (x, z) => 1.8 * Math.sin(x * 0.05 + 0.6 * Math.sin(z * 0.03)) * smooth(clamp((Math.hypot(x, z) - 8) / 20, 0, 1)) + 0.5 * fbm(x * 0.02, z * 0.02, 4, 71);
    const dune = makeHeightField(dy, { size: 900, seg: 220, maps: sandMaps(100), rep: 100 }); dune.userData.ground = true; g.add(dune);
    for (const [x, z, w, h, s] of [[-120, -260, 50, 40, 1], [80, -320, 70, 55, 2], [220, -200, 40, 30, 3]]) { const m = makeMesa(w, h, s); m.position.set(x, dy(x, z) - 2, z); g.add(m); }
    for (let i = 0; i < 14; i++) { const r = mulberry(500 + i); const x = (r() - 0.5) * 60, z = -6 - r() * 40; const o = makeScrub(0.5 + r() * 0.5, 500 + i); o.position.set(x, dy(x, z), z); g.add(o); }
    S.DS.update = () => ({ focus: [], actors: [] }); S.DS.groundY = dy;
  }

  // ================================================================ PR: the young Earth (a steaming sea, dark rock, huge tides under a close new Moon)
  {
    const g = mk('PR', 'primal');
    const ry = (x, z) => (z > -6 ? 0.6 * fbm(x * 0.08, z * 0.08, 4, 81) + Math.max(0, z - 4) * 0.12 : (z + 6) * 0.22 + 0.6 * fbm(x * 0.08, z * 0.08, 4, 81));
    const rock = makeHeightField((x, z) => Math.max(-6, ry(x, z)), { size: 500, seg: 200, maps: surfaceMaps({ N: 512, rep: 60, seed: 82, strength: 6, height: (x, y) => fbm(x / 20, y / 20, 5, 82), palette: (h) => [30 + 30 * h, 28 + 26 * h, 30 + 24 * h], rough: () => 0.8 }), rep: 60 }); rock.userData.ground = true; g.add(rock);
    const sea = makeWater({ w: 1400, d: 900, color: '#3a3a30', rough: 0.1, flow: [0.01, 0.02] }); sea.position.set(0, -2, -460); g.add(sea);
    for (const [x, z, h, r] of [[-160, -40, 60, 50], [140, 60, 80, 70], [-60, 120, 50, 40]]) { const v = mesh(g, new THREE.ConeGeometry(r, h, 18, 1, true), std('#1a1614', { roughness: 1 }), [x, h / 2 - 4, z]); void v; const lava = mesh(g, new THREE.SphereGeometry(r * 0.18, 12, 8), glow('#ff5a10', 4), [x, h - 4, z], { cast: false }); at0(lava); }
    const steam = []; for (let i = 0; i < 26; i++) { const s = smokePuff('#d8d0c8', 0.5); const r = mulberry(600 + i); s.userData.base = v3((r() - 0.5) * 160, 0, -20 - r() * 120); s.userData.ph = r(); g.add(s); at0(s); steam.push(s); }
    S.PR.update = (t, st) => {
      const tide = -2 + 1.8 * Math.sin((st.lt ?? 0) * 0.5 - 0.6); sea.position.y = tide; sea.userData.flow(t);
      steam.forEach((s) => { const u = (t * 0.05 + s.userData.ph) % 1; s.position.copy(s.userData.base).add(v3(0, tide + u * 30, 0)); s.scale.setScalar(10 + 30 * u); s.material.opacity = 0.35 * Math.sin(u * Math.PI); });
      return { focus: [], actors: [] };
    };
  }

  // ================================================================ extra pieces for the reused Moon surface (V): a reflector, a rover, a flagpole
  S.extraV = (Vg) => { const rf = makeReflector(); rf.position.set(2.2, 0, -1.6); rf.rotation.y = -0.5; Vg.add(rf); const ro = makeRover(); ro.position.set(-4.5, 0, -7.5); ro.rotation.y = 0.8; Vg.add(ro); const fp = makeFlagpole(); fp.position.set(-2.2, 0, -10.5); Vg.add(fp); return { rf, ro, fp }; };
  void lerp; void makeBootprint; void moonMaps;
  return S;
}
