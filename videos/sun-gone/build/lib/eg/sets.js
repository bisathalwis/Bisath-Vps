// The long video's places (sets). Each set: { g, sky, update(t, S) -> { focus: [[name, worldPos, root?]], actors: [] } }.
// S is the shot state (shot.st merged with lt = time since the shot started). Sets sit far apart; one is visible at a time.
import * as THREE from 'three';
import { v3, clamp, smooth, lerp, ramp, mesh, std, mulberry, canvasTex } from '../core.js';
import { surfaceMaps, surfaceMat, concreteMaps, sandMaps, pineGeometry, needleMat, barkMat, makePlanet, starfield } from '../realworld.js';
import { fbm, hillHeight, makeTerrain } from '../real.js';
import { setCityAge, makeBuilding, makeCrossing, makeTrafficLight, makeCar, makeClothes, makeCup, makePhoneProp, makeOvergrowth, mergeGeos } from '../city.js';
import { makeAnimal, makePigeon } from './animals.js';
import { dressCity, makeStationInterior, dressKitchen, dressHotel, dressControl, dressSuburb, dressPool } from './dress.js';
import { makeAirliner, cloudSea, makeControlRoom, makeHeightField, valleyHeight, makeWater, makeDam, makeCoolingTower, makePoolRoom, glow } from './props.js';
import { makeStation, makeGPSsat, makeProbe, makeRecord, makeLander, moonMaps, makeBootprint, makeSubway, makeKitchen, makeHotelRoom, makeRottingHouse, makePillarSection, makeIsland, makeIronTower, makeStatue, makeCoins, makeBridge, makePlasticBottle, makeGlassBottle, makePlate, makePyramid } from './props2.js';

// ---------------------------------------------------------------- a green forest (instanced pines + broadleaf trees)
let _leafGeo = null, _leafM = null;
function leafyGeometry() {
  if (_leafGeo) return _leafGeo;
  const parts = [new THREE.CylinderGeometry(0.12, 0.22, 5, 7).translate(0, 2.5, 0)];
  const r = mulberry(5);
  for (let k = 0; k < 7; k++) parts.push(new THREE.IcosahedronGeometry(1.5 + r() * 0.9, 1).scale(1, 0.8, 1).translate((r() - 0.5) * 2.6, 5 + r() * 2.6, (r() - 0.5) * 2.6));
  _leafGeo = mergeGeos(parts.map((p) => (p.index ? p.toNonIndexed() : p)));
  return _leafGeo;
}
export function forest(parent, pts, { seed = 3, pines = 0.4, scale = [0.7, 1.4], green = '#3e5e2c' } = {}) {
  const r = mulberry(seed);
  if (!_leafM) _leafM = new THREE.MeshStandardMaterial({ color: green, roughness: 0.9, flatShading: false });
  const pg = pineGeometry(seed + 1, 11), lg = leafyGeometry();
  const n = pts.length, A = new THREE.InstancedMesh(pg, needleMat(), n), B = new THREE.InstancedMesh(lg, _leafM, n);
  A.count = 0; B.count = 0;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), col = new THREE.Color();
  for (const [x, y, z] of pts) {
    const s = scale[0] + r() * (scale[1] - scale[0]); Q.setFromAxisAngle(v3(0, 1, 0), r() * 6.28); M.compose(v3(x, y - 0.2, z), Q, v3(s, s * (0.85 + r() * 0.3), s));
    if (r() < pines) A.setMatrixAt(A.count++, M); else { B.setMatrixAt(B.count, M); col.setHSL(0.24 + r() * 0.07, 0.3 + r() * 0.2, 0.22 + r() * 0.1); B.setColorAt(B.count++, col); }
  }
  for (const m of [A, B]) { m.castShadow = true; m.receiveShadow = true; m.userData.noOcclude = true; m.instanceMatrix.needsUpdate = true; parent.add(m); }
  if (B.instanceColor) B.instanceColor.needsUpdate = true;
  return [A, B];
}
const scatter = (n, fn, seed) => { const r = mulberry(seed), out = []; for (let i = 0; i < n * 4 && out.length < n; i++) { const p = fn(r); if (p) out.push(p); } return out; };

export function buildSets(ctx) {
  const { scene, O, PRE } = ctx;
  const S = {};
  const mk = (k, sky) => { const g = new THREE.Group(); g.position.copy(O[k]); scene.add(g); S[k] = { g, sky }; return g; };
  const W = (k, x, y, z) => O[k].clone().add(v3(x, y, z));

  // ================================================================ C: the city crossing (ages from today to forest)
  {
    const g = mk('C', 'day');
    const X = makeCrossing({ seed: 5 }); g.add(X.g);
    const lights = [[8.3, 8.3, -Math.PI / 4 * 3], [-8.3, -8.3, Math.PI / 4], [8.3, -8.3, -Math.PI / 4], [-8.3, 8.3, Math.PI / 4 * 3]].map(([x, z, y]) => { const L = makeTrafficLight(); L.position.set(x, 0.15, z); L.rotation.y = y; g.add(L); return L; });
    const over = makeOvergrowth({ n: 9000, half: 46, seed: 3, avoid: [[1.5, 2, 1.2]] }); g.add(over);
    // the crowd (frame 1): people crossing in every direction; generic presets only
    const presets = ['wA', 'mA', 'wB', 'mB', 'wC', 'mC', 'mA', 'wA', 'kid', 'mB'];
    const tops = ['#2a4a7a', '#7a2a2a', '#d8c8a0', '#2a2a2e', '#4a6a3a', '#c8c8cc', '#8a5a2a', '#e8e4dc', '#d8742a', '#3a3a5a'];
    const crowd = presets.map((p, i) => {
      const P = { ...PRE[p], outfit: { ...(PRE[p].outfit || {}), top: tops[i] } };
      const H = ctx.makeHuman(P, 40 + i); g.add(H.root);
      const r = mulberry(70 + i); const a = (i / presets.length) * 6.28 + r() * 0.4;
      const d = v3(Math.cos(a), 0, Math.sin(a)); const start = v3((r() - 0.5) * 12, 0, (r() - 0.5) * 9);
      if (start.distanceTo(v3(1.5, 0, 2)) < 2.2) start.add(v3(2.5, 0, -2.5));
      const clothes = makeClothes(i + 1, [tops[i], '#2a2e3a', '#1a1a1a']); g.add(clothes);
      const extra = i % 3 === 0 ? makeCup() : i % 3 === 1 ? makePhoneProp() : null; if (extra) g.add(extra);
      return { H, start, d, speed: 1.15 + r() * 0.35, clothes, extra, place: ctx.makePlacer(H), seed: 40 + i };
    });
    // no two people ever walk through each other: push a later walker sideways until every pair keeps 0.9 m apart
    for (let i = 0; i < crowd.length; i++) for (let tries = 0; tries < 24; tries++) {
      let bad = false;
      if (ctx.crowdBlocks) for (let ct = 0; ct <= ctx.TB + 0.05 && !bad; ct += 0.05) if (ctx.crowdBlocks(ct, crowd[i].start.clone().addScaledVector(crowd[i].d, crowd[i].speed * ct))) bad = true;
      for (let j = 0; j < i && !bad; j++) for (let ct = -1.6; ct <= ctx.TB + 0.05; ct += 0.05) {
        const pi = crowd[i].start.clone().addScaledVector(crowd[i].d, crowd[i].speed * ct), pj = crowd[j].start.clone().addScaledVector(crowd[j].d, crowd[j].speed * ct);
        if (pi.distanceTo(pj) < 0.9) { bad = true; break; }
      }
      if (!bad) break;
      crowd[i].start.add(v3(-crowd[i].d.z, 0, crowd[i].d.x).multiplyScalar(tries % 2 ? -0.5 * (tries + 1) : 0.5 * (tries + 1)));
    }
    // traffic (frame 1) and the long line of stopped cars on the avenue (+1 hour)
    const paints = ['#8a1c1c', '#1c2a4a', '#c8c8cc', '#2a2a2c', '#4a5a3a', '#d8d0b8', '#5a6a7a', '#7a4a1a'];
    const traffic = [[-60, -3.5, 1, 9], [34, -3.5, -1, 8], [-3.5, -40, 0, 7, 1]].map(([x, z, dx, v, alongZ], i) => { const c = makeCar({ paint: paints[i], seed: i }); g.add(c); return { c, x, z, v, alongZ, dx }; });
    const line = [];
    for (let i = 0; i < 26; i++) { const c = makeCar({ paint: paints[(i * 3) % 8], seed: 10 + i }); const lane = i % 2 ? 3.5 : -3.5; c.position.set(16 + Math.floor(i / 2) * 6.6 + (i % 2) * 2.2, 0, lane + (Math.sin(i * 7) * 0.4)); c.rotation.y = (lane > 0 ? 0 : Math.PI) + Math.sin(i * 3.3) * 0.12; g.add(c); line.push(c); }
    // the rooftop (night shots): a flat roof you stand on
    const roof = new THREE.Group(); roof.position.set(-26, 0, -30); g.add(roof);
    const RH = 34;
    const tower = makeBuilding({ w: 16, d: 16, h: RH, seed: 77, kind: 'flats' }); roof.add(tower);
    for (const b of X.blocks) { const bb = new THREE.Box3().setFromObject(b); if (bb.max.x > -38 && bb.min.x < -14 && bb.max.z > -42 && bb.min.z < -18) b.visible = false; }
    const deck = mesh(roof, new THREE.BoxGeometry(16.2, 0.2, 16.2), surfaceMat(concreteMaps(4, false), { color: '#7a7a78' }), [0, 0.15 + RH + 0.6, 0]); deck.userData.ground = true;
    for (const [x, z, w, d] of [[0, 8, 16, 0.2], [0, -8, 16, 0.2], [8, 0, 0.2, 16], [-8, 0, 0.2, 16]]) mesh(roof, new THREE.BoxGeometry(w, 1.0, d), std('#6a6662'), [x, RH + 1.2, z]);
    mesh(roof, new THREE.BoxGeometry(2.2, 1.6, 1.6), std('#8a8e90', { roughness: 0.5, metalness: 0.5 }), [-4, RH + 1.5, -4]);
    // the bench + phone (GPS), the cat car, a river (age 1), snow (the winter time-lapse)
    const bench = new THREE.Group(); bench.position.set(10.5, 0.15, 12); bench.rotation.y = -Math.PI / 2; g.add(bench);
    const wood = std('#6a4a2a', { roughness: 0.8 }); mesh(bench, new THREE.BoxGeometry(1.8, 0.05, 0.45), wood, [0, 0.45, 0]); mesh(bench, new THREE.BoxGeometry(1.8, 0.4, 0.05), wood, [0, 0.7, -0.22]); for (const x of [-0.8, 0.8]) mesh(bench, new THREE.BoxGeometry(0.06, 0.45, 0.45), std('#2a2a2a', { metalness: 0.7 }), [x, 0.225, 0]);
    const phone = makePhoneProp(); phone.position.set(0.3, 0.476, 0.05); phone.rotation.y = 0.3; bench.add(phone);
    const roller = makeCar({ paint: '#2a4a6a', seed: 55 }); roller.visible = false; g.add(roller);   // +1 hour: a driverless car rolls into the kerb, hazards flashing
    const catCar = makeCar({ paint: '#5a6a7a', seed: 99 }); catCar.position.set(-15, 0, -3.5); catCar.rotation.y = 0.15; g.add(catCar);
    const river = makeWater({ w: 230, d: 12.5, color: '#2a4a40', flow: [0.02, 0] }); river.position.set(0, 0.16, 0); g.add(river);
    const snow = mesh(g, new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f4f6fa', roughness: 0.8, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), [0, 0.17, 0], { cast: false }); snow.userData.noOcclude = true;
    // animals
    const deer = [0, 1].map((i) => { const a = makeAnimal('deer', 3 + i); g.add(a.root); return a; });
    const pack = ['lab', 'mutt', 'terrier', 'mutt'].map((k, i) => { const a = makeAnimal(k, 11 + i); g.add(a.root); return a; });
    const morph = makeAnimal('poodle', 21, { to: 'wolf' }); g.add(morph.root);
    const wolves = [0, 1, 2].map((i) => { const a = makeAnimal('wolf', 31 + i); g.add(a.root); return a; });
    const cat = makeAnimal('cat', 41); g.add(cat.root); const mouse = makeAnimal('mouse', 42); g.add(mouse.root);
    const pigeons = [0, 1].map((i) => { const p = makePigeon(i + 1); g.add(p.root); return p; });
    // a remote-control "flash" when people blink out
    const flashM = new THREE.SpriteMaterial({ map: canvasTex(64, 64, (x) => { const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(200,230,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const flashes = crowd.map(() => { const s = new THREE.Sprite(flashM); s.userData.noOcclude = true; s.userData.noDepth = true; g.add(s); return s; });
    let dress = null;
    const CLEAR = [[10.5, 12, 2.5], [9.7, 12.85, 1.5], [-15, -3.5, 3.5], [-12.9, -2.4, 1.5]];
    // props are placed once the camera path is known, so no prop ever sits where the camera flies (world.js calls this)
    S.C.dressUp = (camPts) => { dress = dressCity(g, X, { keepClear: CLEAR.concat(camPts) }); all.dress = dress; };
    const all = { X, lights, over, crowd, traffic, line, roof, RH, bench, phone, catCar, river, snow, deer, pack, morph, wolves, cat, mouse, pigeons, flashes };
    S.C.parts = all;
    S.C.roofY = 0.15 + RH + 0.7;
    S.C.update = (t, st) => {
      if (st.cam) for (const tr of over.userData.trees) { const w = tr.position; tr.userData.hide = Math.hypot(w.x - st.cam.x, w.z - st.cam.z) < 9; }
      const age = st.age ?? 0;
      setCityAge(age, st.lights ?? (st.tod === 'night' ? 1 : 0), st.cut ?? 1);
      over.userData.update(age);
      dress?.update(age, { night: st.night ?? (st.tod === 'night' ? 1 : 0), power: st.power ?? 1, cam: st.cam });
      const res = { focus: [], actors: [] };
      // crowd: ct = crowd clock (negative before the loop point), visible between reappear and the blink
      const ct = st.ct ?? -99, TB = ctx.TB;
      crowd.forEach((c, i) => {
        const on = ct > (st.back ?? -0.6) + i * 0.02 && ct < TB + i * 0.015;
        // the Sun video: at st.stop everyone slows to a halt (0.7 s) and looks up at the black sky
        const sp = st.stop ?? 1e9, sk = smooth(clamp((ct - sp - i * 0.07) / 0.7, 0, 1)), ce = ct < sp + i * 0.07 ? ct : sp + i * 0.07 + 0.35 * (1 - Math.exp(-(ct - sp - i * 0.07) / 0.35));
        const pos = c.start.clone().addScaledVector(c.d, c.speed * ce);
        c.H.root.visible = on;
        if (on) { const up = st.lookUp ? pos.clone().add(v3(c.d.x * 4 + Math.sin(i * 2.1) * 3, 1.6 + 9, c.d.z * 4 + Math.cos(i * 1.7) * 3)).add(O.C) : null; c.place(t, { hip: pos, yaw: Math.atan2(c.d.x, c.d.z), walk: 1 - sk, phase: (c.speed * ce) / (1.42 * c.H.P.height / 1.8), expr: sk > 0.3 && st.lookUp ? 'shock' : 'neutral', look: sk > 0.2 ? up : null }); res.actors.push([`person ${i}`, c.H.root, { air: false }]); }
        const fp = c.start.clone().addScaledVector(c.d, c.speed * TB);
        const gone = ct >= TB + i * 0.015 && !st.noClothes;
        c.clothes.visible = gone; c.clothes.position.copy(fp); c.clothes.rotation.y = i;
        if (c.extra) { c.extra.visible = gone; c.extra.position.copy(fp).add(v3(0.5, 0, 0.35)); c.extra.rotation.y = i * 2; }
        const fk = Math.exp(-Math.abs(ct - TB - i * 0.015) / 0.08) * (Math.abs(ct - TB) < 0.6 ? 1 : 0) + Math.exp(-Math.abs(ct - (st.back ?? -0.6) - i * 0.02) / 0.06) * (ct < 0 && ct > -1.5 ? 1 : 0);
        flashes[i].visible = fk > 0.02; flashes[i].position.copy(pos).add(v3(0, 1, 0)); flashes[i].scale.setScalar(2.4 * fk); flashes[i].material.opacity = fk;
      });
      // traffic: drives until the blink, then coasts to a stop (driverless)
      for (const k of traffic) {
        const tc = st.tct ?? ct, tt = Math.min(tc, TB) + (tc > TB ? 1.6 * (1 - Math.exp(-(tc - TB) / 1.6)) : 0);   // tct: the Sun video's own traffic clock (cars brake at noon)
        const d = k.v * tt; k.c.visible = st.traffic !== false && age < 0.05;
        if (k.alongZ) { k.c.position.set(k.x, 0, k.z + d); k.c.rotation.y = k.v > 0 ? -Math.PI / 2 : Math.PI / 2; } else { k.c.position.set(k.x + d, 0, k.z); k.c.rotation.y = k.v > 0 ? 0 : Math.PI; }
        k.c.userData.lights(st.night ?? (st.tod === 'night' ? 1 : 0));
      }
      for (const c of line) { c.visible = st.line !== false && age < 0.6; c.userData.paint.roughness = 0.35 + age; c.userData.paint.color.offsetHSL(0, 0, 0); }
      // traffic lights keep cycling for nobody (until the power goes)
      const cyc = (t % 12); for (const [i, L] of lights.entries()) { const c2 = (cyc + (i % 2) * 6) % 12; L.userData.set(c2 < 5 ? 'g' : c2 < 6.2 ? 'a' : 'r', (st.power ?? 1) * (age < 0.03 ? 1 : 0)); L.visible = age < 0.7; }
      river.visible = !!st.river; if (st.river) river.userData.flow(t);
      snow.material.opacity = st.snow ?? 0;
      // animals (positions in the shot state)
      const pose = (a, o, k) => { if (!o) { a.root.visible = false; return; } a.root.visible = true; a.root.position.set(o.x, o.y || 0, o.z); a.root.rotation.y = o.yaw || 0; a.root.scale.setScalar(o.s || 1); a.update(t, o); res.actors.push([k, a.root, { air: !!o.air }]); };
      deer.forEach((a, i) => pose(a, st.deer?.[i], `deer ${i}`));
      pack.forEach((a, i) => pose(a, st.pack?.[i], `dog ${i}`));
      pose(morph, st.morph, 'the poodle'); wolves.forEach((a, i) => pose(a, st.wolves?.[i], `wolf ${i}`));
      pose(cat, st.cat, 'the cat'); pose(mouse, st.mouse, 'the mouse');
      pigeons.forEach((p, i) => { const o = st.pigeons?.[i]; p.root.visible = !!o; if (o) { p.root.position.set(o.x, o.y, o.z); p.root.rotation.y = o.yaw || 0; p.update(t, o); } });
      phone.userData.screen.emissiveIntensity = st.phoneOn ?? 0;
      roller.visible = !!st.roller; if (st.roller) { const o = st.roller; roller.position.set(o.x, 0, o.z); roller.rotation.set(o.pitch || 0, o.yaw, 0); roller.userData.lights(o.hazard ? ((t * 1.5) % 1 < 0.5 ? 1 : 0) : 0); res.actors.push(['the rolling car', roller, {}]); }
      catCar.visible = age > 0.2; catCar.userData.paint.color.set('#5a6a7a').lerp(new THREE.Color('#5a4a3a'), clamp(age * 1.5, 0, 1));
      return res;
    };
  }

  // ================================================================ P: above the clouds (the airliner)
  {
    const g = mk('P', 'high');
    cloudSea(g, { n: 160, R: 700, y: -80 });
    // the sky at cruising altitude (CGI look): deep blue overhead, a pale haze band on the horizon, a warm glow toward the sun
    { const geo = new THREE.SphereGeometry(5200, 48, 24); const p = geo.attributes.position, col = new Float32Array(p.count * 3);
      const top = new THREE.Color('#0f3f8c'), mid = new THREE.Color('#4f8fd6'), hz = new THREE.Color('#dce9f6'), c = new THREE.Color();
      for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 5200, k = Math.max(0, y); if (k < 0.12) c.copy(hz).lerp(mid, k / 0.12); else c.copy(mid).lerp(top, Math.min(1, (k - 0.12) / 0.6)); col.set([c.r, c.g, c.b], i * 3); }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const dome = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
      dome.renderOrder = -10; dome.userData.noOcclude = true; dome.userData.noDepth = true; dome.frustumCulled = false; g.add(dome); S.P.ownSky = true; }
    const plane = makeAirliner(); g.add(plane);
    const sea = mesh(g, new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2a4a64', roughness: 0.25, metalness: 0.1 }), [0, -400, 0], { cast: false }); void sea;
    S.P.update = (t, st) => {
      const lt = st.lt, bank = smooth(ramp(lt, st.bankAt ?? 99, (st.bankAt ?? 99) + 3)), down = Math.max(0, lt - (st.bankAt ?? 99));
      plane.position.set(0, -down * down * 1.2, lt * 4);   // a slow "drift" (the camera flies with it)
      plane.rotation.set(0.08 * bank, 0, -0.42 * bank);
      return { focus: [['the plane', plane.getWorldPosition(v3()), plane]], actors: [] };
    };
    S.P.plane = plane;
  }

  // ================================================================ R: the control room
  { const g = mk('R', 'indoor'); const room = makeControlRoom(); g.add(room); dressControl(room); S.R.update = (t, st) => { room.userData.update(t, st.trip ?? 0); return { focus: [['the screens', W('R', 0, 2.2, -3.9)]], actors: [] }; }; }

  // ================================================================ D: the dam in a valley
  {
    const g = mk('D', 'day');
    g.add(makeHeightField((x, z) => valleyHeight(x, z) - 14, { size: 700, seg: 160, rep: 70 }));
    const dam = makeDam(); g.add(dam);
    const lake = makeWater({ w: 300, d: 600, color: '#2a4a50' }); lake.position.set(0, 44, -310); g.add(lake);
    const river = makeWater({ w: 34, d: 300, color: '#3a5a58', flow: [0, -0.3] }); river.position.set(0, -13.6, 170); g.add(river);
    forest(g, scatter(500, (r) => { const x = (r() - 0.5) * 600, z = (r() - 0.5) * 600; const y = valleyHeight(x, z) - 14; return Math.abs(x) > 26 && y > -12 ? [x, y, z] : null; }, 5), { seed: 5 });
    S.D.update = (t, st) => { dam.userData.update(t); river.userData.flow(t); return { focus: [['the dam', W('D', 0, 10, 6)]], actors: [] }; };
  }

  // ================================================================ N: the nuclear plant (outside) and its pool room (Q)
  {
    const g = mk('N', 'haze');
    const gr = makeHeightField((x, z) => (fbm(x * 0.01, z * 0.01, 3, 4) - 0.5) * 6 * smooth(clamp((Math.hypot(x, z) - 120) / 80, 0, 1)), { size: 1400, seg: 120, rep: 120 }); g.add(gr);
    const towers = [-70, 70].map((x) => { const tw = makeCoolingTower(120); tw.position.set(x, 0, -60); g.add(tw); return tw; });
    const conc = surfaceMat(concreteMaps(6, false), { color: '#c0beb6' });
    mesh(g, new THREE.CylinderGeometry(22, 22, 30, 40), conc, [0, 15, 40]); mesh(g, new THREE.SphereGeometry(22, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), conc, [0, 30, 40]);
    mesh(g, new THREE.BoxGeometry(70, 24, 30), conc, [60, 12, 50]);
    forest(g, scatter(300, (r) => { const a = r() * 6.28, d = 220 + r() * 300; return [Math.cos(a) * d, 0, Math.sin(a) * d]; }, 8), { seed: 8, pines: 0.6 });
    // the steam plume: soft sprites rising from both towers, thinning out (k 1 .. 0)
    const st0 = canvasTex(128, 128, (x) => { const g2 = x.createRadialGradient(64, 64, 0, 64, 64, 64); g2.addColorStop(0, 'rgba(255,255,255,0.75)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g2; x.fillRect(0, 0, 128, 128); });
    const puffs = []; const r = mulberry(3);
    for (const tw of towers) for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: st0, transparent: true, depthWrite: false, color: '#f4f4f2' })); s.userData = { noOcclude: true, noDepth: true, tw, ph: r(), dx: (r() - 0.5) * 30 }; g.add(s); puffs.push(s); }
    const rods = glow('#ff6a2a', 0);
    S.N.update = (t, st) => {
      const k = st.steam ?? 1;
      for (const s of puffs) { const u = (t * 0.05 + s.userData.ph) % 1; s.position.set(s.userData.tw.position.x + s.userData.dx * u + u * 40, 120 + u * 160, -60 + s.userData.dx * 0.4); s.scale.setScalar(50 + u * 120); s.material.opacity = k * 0.7 * Math.sin(u * Math.PI) * (u < 1 - k * 0.0 ? 1 : 0); }
      void rods;
      return { focus: [['the towers', W('N', -70, 70, -60)]], actors: [] };
    };
    const q = mk('Q', 'indoor'); const pool = makePoolRoom(); q.add(pool); dressPool(pool);
    S.Q.update = (t, st) => { pool.userData.update(t, st); return { focus: [['the pool', W('Q', 0, 0.2, -2)]], actors: [] }; };
  }

  // ================================================================ E: space around Earth (radio rings, the station, the GPS satellite, the bubble, the pale dot)
  {
    const g = mk('E', 'space');
    starfield(g, { n: 5000, r0: 2600, r1: 3000 });
    const earth = makePlanet(60, 3); g.add(earth);
    const sunL = glow('#fff6e0', 30); const sun = mesh(g, new THREE.SphereGeometry(20, 24, 16), sunL, [-2400, 300, -800], { cast: false }); sun.userData.noOcclude = true;
    // radio rings: thin transparent shells that grow outwards
    const ringM = new THREE.MeshBasicMaterial({ color: '#7ac8ff', transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, wireframe: false });
    const rings = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.004, 6, 128), ringM.clone()); m.rotation.x = Math.PI / 2 + (i % 3 - 1) * 0.5; m.rotation.y = i * 0.6; m.userData.noOcclude = true; g.add(m); rings.push(m); }
    const station = makeStation(); station.scale.setScalar(0.06); g.add(station);
    const sat = makeGPSsat(); sat.scale.setScalar(0.5); g.add(sat);
    // the bubble view (the Sun as a star; the radio bubble sweeping past star dots)
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshBasicMaterial({ color: '#4aa8ff', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); bubble.userData.noOcclude = true; g.add(bubble);
    const dots = []; { const r = mulberry(12); for (let i = 0; i < 90; i++) { const s = mesh(g, new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff4dc' }), [0, 0, 0], { cast: false }); const a = r() * 6.28, b = (r() - 0.5) * 2.4, d = 8 + r() * 92; s.position.set(Math.cos(a) * Math.cos(b) * d, Math.sin(b) * d * 0.5, Math.sin(a) * Math.cos(b) * d); s.userData.d = d; s.userData.noOcclude = true; dots.push(s); } }
    const BC = v3(0, 0, 9000);   // the bubble scene sits far from Earth
    const bub = new THREE.Group(); bub.position.copy(BC); g.add(bub); bub.add(bubble); dots.forEach((d) => bub.add(d));
    const star = mesh(bub, new THREE.SphereGeometry(1.2, 16, 12), glow('#fff2c0', 6), [0, 0, 0], { cast: false });
    void star;
    // a re-entry streak (seen from the ground; drawn in the city) handled in world.js
    S.E.update = (t, st) => {
      earth.rotation.y = t * 0.01; earth.userData.clouds.rotation.y = t * 0.004;
      const rk = st.rings ?? 0;
      rings.forEach((m, i) => { const u = ((st.lt * 0.25 + i / rings.length) % 1); m.visible = rk > 0; m.scale.setScalar(62 + u * 260); m.material.opacity = rk * 0.35 * (1 - u); });
      station.visible = !!st.station; if (st.station) { const a = st.lt * 0.02 + 0.3, R = 66 - (st.sink ?? 0) * st.lt * 0.08; station.position.set(Math.cos(a) * R, 8, Math.sin(a) * R); station.rotation.y = -a; }
      sat.visible = !!st.sat; if (st.sat) { const a = st.lt * 0.01 - 0.6; sat.position.set(Math.cos(a) * 140, 30, Math.sin(a) * 140); sat.rotation.y = -a + 1.2; }
      bubble.scale.setScalar(st.bubble ?? 1); dots.forEach((d) => { d.material.color.set(d.userData.d < (st.bubble ?? 0) ? '#8ad0ff' : '#fff4dc'); });
      const foc = st.focus === 'station' ? station.getWorldPosition(v3()) : st.focus === 'sat' ? sat.getWorldPosition(v3()) : st.focus === 'bubble' ? bub.getWorldPosition(v3()) : earth.getWorldPosition(v3());
      return { focus: [[st.focus || 'Earth', foc]], actors: [] };
    };
    S.E.BC = BC; S.E.station = station; S.E.sat = sat;
  }

  // ================================================================ U: the subway section; K: the kitchen; T: the hotel room
  { const g = mk('U', 'indoor'); const sub = makeStationInterior(); g.add(sub); S.U.update = (t, st) => { sub.userData.update(t, st); return { focus: [[st.fx != null && st.fx < -20 ? 'the pumps' : 'the flooded tracks', W('U', st.fx ?? -4, st.fx != null && st.fx < -20 ? 0.8 : Math.max(-0.6, sub.userData.waterY(st.level ?? 0.4) + 0.05), st.fx != null && st.fx < -20 ? 6.4 : 0)]], actors: [] }; }; }
  {
    const g = mk('K', 'indoor'); const kit = makeKitchen(); g.add(kit); dressKitchen(kit);
    const rat = makeAnimal('rat', 7); g.add(rat.root);
    const lamp = new THREE.PointLight('#fff2dc', 1.6, 8, 1.6); lamp.position.set(0, 2.5, 0.5); g.add(lamp);
    S.K.update = (t, st) => { kit.userData.update(t, st); const res = { focus: [], actors: [] }; rat.root.visible = !!st.rat; if (st.rat) { rat.root.position.set(st.rat.x, 0, st.rat.z); rat.root.rotation.y = st.rat.yaw || 0; rat.update(t, st.rat); res.actors.push(['the rat', rat.root, {}]); } return res; };
  }
  { const g = mk('T', 'indoor'); const room = makeHotelRoom(); g.add(room); dressHotel(room); S.T.update = () => ({ focus: [], actors: [] }); }

  // ================================================================ Y: Pripyat-like district (generic panel blocks, a fairground wheel), forest + wolf
  {
    const g = mk('Y', 'overcast');
    const gr = mesh(g, new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), surfaceMat(concreteMaps(40, false), { color: '#8a8a80' }), [0, 0, 0]); gr.userData.ground = true;
    const r = mulberry(19);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; const b = makeBuilding({ w: 40, d: 13, h: 27 + (i % 3) * 9, seed: 500 + i, kind: 'flats', wall: [196, 194, 186] }); b.position.set(Math.cos(a) * (55 + r() * 15), 0, Math.sin(a) * (55 + r() * 15)); b.rotation.y = -a + Math.PI / 2; g.add(b); }
    // the fairground wheel (rusting yellow cabins)
    const wheel = new THREE.Group(); wheel.position.set(18, 0, -30); g.add(wheel);
    const steel = new THREE.MeshStandardMaterial({ color: '#8a7a5a', roughness: 0.7, metalness: 0.5 });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(12, 0.25, 8, 64), steel); rim.position.y = 14; wheel.add(rim);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; const sp = mesh(wheel, new THREE.CylinderGeometry(0.08, 0.08, 12, 6), steel, [Math.cos(a) * 6, 14 + Math.sin(a) * 6, 0]); sp.rotation.z = a + Math.PI / 2; const cab = mesh(wheel, new THREE.CylinderGeometry(0.9, 0.9, 1.3, 12, 1, true), new THREE.MeshStandardMaterial({ color: '#c8a020', roughness: 0.8, metalness: 0.3, side: THREE.DoubleSide }), [Math.cos(a) * 12, 14 + Math.sin(a) * 12 - 1.2, 0]); void cab; }
    for (const s of [-1, 1]) { const leg = mesh(wheel, new THREE.CylinderGeometry(0.3, 0.4, 15, 8), steel, [s * 4, 7, 0]); leg.rotation.z = s * 0.27; }
    const over = makeOvergrowth({ n: 6000, half: 50, seed: 9 }); g.add(over);
    forest(g, scatter(260, (r2) => { const x = (r2() - 0.5) * 200, z = (r2() - 0.5) * 200; return Math.hypot(x, z) > 30 && Math.hypot(x - 18, z + 30) > 14 ? [x, 0, z] : null; }, 21), { seed: 21, pines: 0.25 });
    const trees = g.children.slice(-2);
    const wolf = makeAnimal('wolf', 51); g.add(wolf.root);
    S.Y.update = (t, st) => {
      const age = st.age ?? 0.3; setCityAge(age, 0, 1); over.userData.update(age);
      trees.forEach((m) => { m.visible = age > 0.5; m.scale.setScalar(smooth(clamp((age - 0.5) / 0.4, 0.05, 1))); });
      steel.color.set('#8a7a5a').lerp(new THREE.Color('#7a4a2a'), age);
      const res = { focus: [['the wheel', W('Y', 18, 14, -30)]], actors: [] };
      wolf.root.visible = !!st.wolf; if (st.wolf) { const d = 1.4 * st.lt; wolf.root.position.set(st.wolf.x + d * Math.sin(st.wolf.yaw), 0, st.wolf.z + d * Math.cos(st.wolf.yaw)); wolf.root.rotation.y = st.wolf.yaw; wolf.update(t, { walk: 1, phase: d / 1.3, look: Math.sin(t * 0.7) * 0.3 }); res.actors.push(['the wolf', wolf.root, {}]); res.focus = [['the wolf', wolf.root.getWorldPosition(v3()).add(v3(0, 0.6, 0)), wolf.root]]; }
      return res;
    };
  }

  // ================================================================ B: a suburban street (wooden houses rot)
  {
    const g = mk('B', 'day');
    const gr = mesh(g, new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), surfaceMat(surfaceMaps({ N: 256, rep: 60, seed: 9, strength: 3, height: (x, y) => fbm(x / 10, y / 10, 4, 9), palette: (h, n) => [70 + 30 * n, 100 + 40 * h, 46 + 20 * n], rough: () => 0.95 })), [0, 0, 0]); gr.userData.ground = true;
    const road = mesh(g, new THREE.PlaneGeometry(400, 8).rotateX(-Math.PI / 2), surfaceMat((() => { const m = surfaceMaps({ N: 256, rep: 1, seed: 33, strength: 2, height: (x, y) => fbm(x / 8, y / 8, 3, 33), palette: (h) => [70 + 30 * h, 70 + 30 * h, 72 + 30 * h], rough: () => 0.9 }); for (const tt of Object.values(m)) tt.repeat && tt.repeat.set(50, 1); return m; })()), [0, 0.02, 0]); road.userData.ground = true;
    const houses = []; const cols = ['#e8e2d4', '#c8d8e4', '#e8d4b4', '#d8e4c8'];
    for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1; const h = makeRottingHouse(i + 1, cols[i % 4]); h.position.set(-42 + Math.floor(i / 2) * 22, 0, s * 15); h.rotation.y = s > 0 ? Math.PI : 0; g.add(h); houses.push(h); }
    const over = makeOvergrowth({ n: 5000, half: 60, seed: 12 }); over.scale.set(1, 1, 0.12); g.add(over);
    const sub = dressSuburb(g, houses);
    forest(g, scatter(120, (r) => { const x = (r() - 0.5) * 300, z = (r() < 0.5 ? -1 : 1) * (34 + r() * 60); return [x, 0, z]; }, 31), { seed: 31 });
    S.B.update = (t, st) => { const age = st.age ?? 0; houses.forEach((h, i) => h.userData.update(clamp(age * (0.9 + 0.2 * ((i * 37) % 10) / 10), 0, 1))); over.userData.update(Math.min(1, age * 1.2)); sub.update(age); return { focus: [['the houses', W('B', 0, 3, 15)]], actors: [] }; };
  }

  // ================================================================ L: the pillar section (a dark studio)
  { const g = mk('L', 'studio'); const p = makePillarSection(); g.add(p); const fl = mesh(g, new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), std('#2a2a2c', { roughness: 0.9 }), [0, 0, 0]); fl.userData.ground = true; S.L.update = (t, st) => { p.userData.update(st.k ?? 0); return { focus: [['the pillar', W('L', 0, 2, 0)]], actors: [] }; }; }

  // ================================================================ I: the island in the sea
  {
    const g = mk('I', 'overcast');
    const sea = makeWater({ w: 3000, d: 3000, color: '#2a4450', flow: [0.004, 0.006] }); g.add(sea);
    const isl = makeIsland(makeBuilding); g.add(isl.g);
    S.I.update = (t, st) => { setCityAge(st.age ?? 0.6, 0, 1); sea.userData.flow(t); return { focus: [['the island', W('I', 0, 20, 0)]], actors: [] }; };
  }

  // ================================================================ F: the iron tower in a park (a city around it, slowly turning to forest)
  {
    const g = mk('F', 'day');
    const gr = mesh(g, new THREE.PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2), surfaceMat(surfaceMaps({ N: 256, rep: 200, seed: 15, strength: 3, height: (x, y) => fbm(x / 10, y / 10, 4, 15), palette: (h, n) => [74 + 30 * n, 104 + 34 * h, 50 + 16 * n], rough: () => 0.95 })), [0, 0, 0]); gr.userData.ground = true;
    const tower = makeIronTower(); g.add(tower);
    const r = mulberry(8);
    for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = 160 + r() * 450; const b = makeBuilding({ w: 18 + r() * 14, d: 16 + r() * 12, h: 18 + r() * 14, seed: 600 + i, kind: 'flats', wall: [214, 200, 172] }); b.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); g.add(b); }
    forest(g, scatter(260, (r2) => { const x = (r2() - 0.5) * 300, z = (r2() - 0.5) * 300; return Math.hypot(x, z) > 55 ? [x, 0, z] : null; }, 41), { seed: 41, pines: 0.1 });
    S.F.update = (t, st) => { tower.userData.update(st.rust ?? 0); setCityAge(st.age ?? 0, 0, 1); return { focus: [['the tower', W('F', 0, st.fy ?? 60, 0)]], actors: [] }; };
  }

  // ================================================================ S: the harbour statue (+ coins on a stone ledge)
  {
    const g = mk('S', 'dawn');
    const sea = makeWater({ w: 3000, d: 3000, color: '#3a5260', flow: [0.003, 0.004] }); g.add(sea);
    const isl = mesh(g, new THREE.CylinderGeometry(40, 46, 4, 40), surfaceMat(concreteMaps(8, false), { color: '#8a8a7a' }), [0, 1, 0]); isl.userData.ground = true;
    const statue = makeStatue(); statue.position.y = 3; g.add(statue);
    forest(g, scatter(500, (r) => { const a = -0.9 + r() * 1.8 - Math.PI / 2, d = 500 + r() * 500; return [Math.cos(a) * d, 0, Math.sin(a) * d]; }, 51), { seed: 51, scale: [2, 3.4] });
    const coins = makeCoins(); coins.position.set(32, 3.0, 18); coins.scale.setScalar(1); g.add(coins);
    S.S.update = (t, st) => { statue.userData.update(st.green ?? 1); sea.userData.flow(t); return { focus: [[st.coins ? 'the coins' : 'the statue', st.coins ? W('S', 32.02, 3.003, 18) : W('S', 0, st.fy ?? 40, 0)]], actors: [] }; };
  }

  // ================================================================ G: the bridge in fog
  { const g = mk('G', 'fog'); const sea = makeWater({ w: 3000, d: 3000, color: '#4a5a60', flow: [0.003, 0] }); g.add(sea); const br = makeBridge(); g.add(br); S.G.update = (t, st) => { br.userData.update(st.rust ?? 0, st.sag ?? 0); sea.userData.flow(t); return { focus: [['the bridge', W('G', 0, 20, 0)]], actors: [] }; }; }

  // ================================================================ M: the forest floor (bottles, a plate, roots) — you hold up the bottle here
  {
    const g = mk('M', 'forest');
    const soil = mesh(g, new THREE.PlaneGeometry(80, 80, 60, 60).rotateX(-Math.PI / 2), surfaceMat(surfaceMaps({ N: 512, rep: 20, seed: 81, strength: 6, height: (x, y) => fbm(x / 12, y / 12, 5, 81) + (fbm(x / 2, y / 2, 2, 82) > 0.7 ? 0.2 : 0), palette: (h, n) => (n > 0.62 ? [96 + 30 * h, 70 + 20 * h, 36] : [52 + 30 * h, 40 + 22 * h, 28 + 12 * n]), rough: () => 0.95 })), [0, 0, 0]); soil.userData.ground = true;
    forest(g, scatter(200, (r) => { const x = (r() - 0.5) * 160, z = (r() - 0.5) * 160; return Math.hypot(x, z) > 7 ? [x, 0, z] : null; }, 61), { seed: 61, pines: 0.3 });
    const bottle = makePlasticBottle(); bottle.position.set(0.4, 0.01, 0.6); bottle.rotation.set(Math.PI / 2, 0, 0.4); g.add(bottle);
    const glass = makeGlassBottle(); glass.position.set(-0.5, 0.03, 0.2); glass.rotation.set(Math.PI / 2 - 0.25, 0, 1.2); g.add(glass);
    const plate = makePlate(); plate.position.set(-0.1, 0.0, -0.4); plate.rotation.set(0.15, 0.5, 0); g.add(plate);
    const roots = new THREE.Group(); g.add(roots); { const bm = barkMat(); for (let i = 0; i < 6; i++) { const c = new THREE.CatmullRomCurve3([v3(-2 + i * 0.3, 0.02, -1.2), v3(-0.6 + i * 0.12, 0.08, -0.5), v3(0.3 + i * 0.1, 0.02, 0.2 - i * 0.1)]); mesh(roots, new THREE.TubeGeometry(c, 20, 0.03 + i * 0.006, 8), bm, [0, 0, 0]); } }
    const leavesM = new THREE.MeshStandardMaterial({ color: '#7a5a2a', roughness: 1, side: THREE.DoubleSide }); { const r = mulberry(4); for (let i = 0; i < 120; i++) { const l = mesh(g, new THREE.CircleGeometry(0.04 + r() * 0.03, 6).rotateX(-Math.PI / 2), leavesM, [(r() - 0.5) * 3, 0.004 + r() * 0.003, (r() - 0.5) * 3], { cast: false }); l.rotation.y = r() * 6; } }
    S.M.update = (t, st) => {
      bottle.userData.update(st.decay ?? 0); bottle.visible = st.bottle !== false; glass.visible = plate.visible = roots.visible = !!st.glass;
      return { focus: [[st.glass ? 'the glass bottle' : 'the bottle', st.glass ? W('M', -0.5, 0.05, 0.2) : W('M', 0.4, 0.05, 0.6)]], actors: [] };
    };
    S.M.bottle = bottle;
  }

  // ================================================================ Z: the pyramid in the desert at sunset
  {
    const g = mk('Z', 'sunset');
    const sm = sandMaps(120); const sand = mesh(g, new THREE.PlaneGeometry(3000, 3000, 80, 80).rotateX(-Math.PI / 2), surfaceMat(sm), [0, 0, 0]); sand.userData.ground = true;
    { const p = sand.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const d = Math.hypot(x, z); p.setY(i, d < 200 ? 0 : (fbm(x * 0.004, z * 0.004, 3, 2) - 0.4) * 40 * smooth((d - 200) / 400)); } sand.geometry.computeVertexNormals(); }
    const pyr = makePyramid(); g.add(pyr);
    const dustT = canvasTex(128, 64, (x) => { const g2 = x.createRadialGradient(64, 32, 0, 64, 32, 64); g2.addColorStop(0, 'rgba(230,190,140,0.35)'); g2.addColorStop(1, 'rgba(230,190,140,0)'); x.fillStyle = g2; x.fillRect(0, 0, 128, 64); });
    const dust = []; { const r = mulberry(6); for (let i = 0; i < 40; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustT, transparent: true, depthWrite: false })); s.userData = { noOcclude: true, noDepth: true, x: (r() - 0.5) * 400, z: 130 + r() * 200, ph: r() }; s.scale.set(40, 8, 1); g.add(s); dust.push(s); } }
    S.Z.update = (t) => { for (const s of dust) { const u = (t * 0.06 + s.userData.ph) % 1; s.position.set(s.userData.x + (u - 0.5) * 300, 2 + u * 3, s.userData.z); s.material.opacity = Math.sin(u * Math.PI); } return { focus: [['the pyramid', W('Z', 0, 50, 0)]], actors: [] }; };
  }

  // ================================================================ H: the hilltop over a green world (faint rectangles where cities were)
  {
    const g = mk('H', 'day');
    const terr = makeTerrain({ size: 1600, seg: 260, rep: 140 }); terr.userData.ground = true; g.add(terr);
    forest(g, scatter(2600, (r) => { const a = r() * 6.28, d = 26 + Math.pow(r(), 0.6) * 700; const x = Math.cos(a) * d, z = Math.sin(a) * d; const inGhost = Math.abs(x - 40) < 160 && z < -150 && z > -420 && (Math.abs(((x + 400) % 36) - 18) < 5 || Math.abs(((z + 400) % 36) - 18) < 5); return inGhost ? null : [x, hillHeight(x, z), z]; }, 71), { seed: 71, scale: [0.9, 1.7] });
    // ghost street grid: low green mounds in straight lines
    const mound = new THREE.MeshStandardMaterial({ color: '#4e6a34', roughness: 1 });
    for (let i = 0; i < 9; i++) for (let j = 0; j < 8; j++) { const x = -120 + 40 + i * 36, z = -420 + j * 36; const b = mesh(g, new THREE.BoxGeometry(24, 3 + ((i * 7 + j * 3) % 5), 24), mound, [x, hillHeight(x, z) + 0.6, z], { cast: false }); b.userData.noOcclude = true; }
    // v2 (dead-space fix): the last concrete ruins poking out of the ghost grid, where the +10,000 years camera flies low
    {
      const conc = surfaceMat(concreteMaps(3, false), { color: '#9a9a8c' }), moss = new THREE.MeshStandardMaterial({ color: '#4f6b2c', roughness: 1 });
      const r = mulberry(4410);
      const spots = [[6, -204, 13, 0.2], [58, -205, 18, -0.15], [40, -232, 9, 0.5], [70, -245, 22, 0.1], [22, -262, 15, -0.3], [52, -282, 26, 0.25], [84, -300, 12, -0.4], [34, -318, 19, 0.35], [66, -340, 14, 0]];
      for (const [x, z, hgt, yaw] of spots) {
        const base = hillHeight(x, z) - 1.5, w = 7 + r() * 5, d = 6 + r() * 4, piece = new THREE.Group(); piece.position.set(x, base, z); piece.rotation.y = yaw; g.add(piece);
        // a broken shell: 4 walls of uneven height, jagged tops from stacked shrinking blocks
        for (let s = 0; s < 4; s++) { const along = s % 2 === 0, L = along ? w : d, hh = hgt * (0.45 + r() * 0.55);
          const off = along ? [0, (s === 0 ? -1 : 1) * d / 2] : [(s === 1 ? -1 : 1) * w / 2, 0];
          for (let k = 0; k < 3; k++) { const seg = L * (1 - k * 0.28) * (0.7 + r() * 0.3), hk = hh * (k === 0 ? 0.7 : 0.18), y0 = k === 0 ? hk / 2 : hh * 0.7 + (k - 1) * hh * 0.18 + hk / 2;
            const b = mesh(piece, new THREE.BoxGeometry(along ? seg : 0.45, hk, along ? 0.45 : seg), conc, [off[0] + (along ? (r() - 0.5) * (L - seg) : 0), y0, off[1] + (along ? 0 : (r() - 0.5) * (L - seg))]); b.userData.noOcclude = true; }
          // window holes read as dark rows
          for (let fl = 1; fl < hh * 0.7 / 3.2; fl++) { const win = mesh(piece, new THREE.BoxGeometry(along ? L * 0.8 : 0.5, 0.9, along ? 0.5 : d * 0.8), std('#1c1d18', { roughness: 1 }), [off[0], fl * 3.2, off[1]], { cast: false }); win.userData.noOcclude = true; }
        }
        // moss and vines: a green skirt at the base and green caps on the wall tops
        const skirt = mesh(piece, new THREE.CylinderGeometry(Math.max(w, d) * 0.72, Math.max(w, d) * 0.9, 3.2, 10), moss, [0, 1.4, 0], { cast: false }); skirt.scale.z = d / w; skirt.userData.noOcclude = true;
        for (let k = 0; k < 3; k++) { const c = mesh(piece, new THREE.IcosahedronGeometry(1.4 + r() * 1.6, 2), moss, [(r() - 0.5) * w, hgt * (0.3 + r() * 0.4), (r() - 0.5) * d], { cast: false }); c.scale.y = 0.6; c.userData.noOcclude = true; }
        // a toppled column in the grass beside it
        const col = mesh(piece, new THREE.CylinderGeometry(0.55, 0.6, 5 + r() * 4, 10), conc, [w * 0.8, 1.4, d * 0.3]); col.rotation.set(Math.PI / 2 - 0.12, 0, 0.5 + r()); col.userData.noOcclude = true;
      }
    }
    const moon = mesh(g, new THREE.SphereGeometry(30, 32, 24), new THREE.MeshStandardMaterial({ ...moonMaps(), emissive: '#c8c8c0', emissiveIntensity: 0.35 }), [400, 900, -1500], { cast: false }); moon.userData.noOcclude = true;
    S.H.update = (t, st) => st.focus === 'none' ? { focus: [], actors: [] } : ({ focus: [[st.focus === 'moon' ? 'the Moon' : 'the hill', st.focus === 'moon' ? moon.getWorldPosition(v3()) : W('H', 0, hillHeight(0, 0) + 1.6, 0)]], actors: [] });
    S.H.top = hillHeight(0, 0); S.H.moon = moon;
  }

  // ================================================================ V: the Moon's surface (a bootprint and the lander), O2: the probe in deep space
  {
    const g = mk('V', 'moon');
    const mm = moonMaps(); const gr = mesh(g, new THREE.PlaneGeometry(600, 600, 100, 100).rotateX(-Math.PI / 2), surfaceMat(mm), [0, 0, 0]); gr.userData.ground = true; gr.receiveShadow = false;
    { const p = gr.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, (fbm(x * 0.01, z * 0.01, 4, 3) - 0.5) * 8 * smooth(clamp((Math.hypot(x, z) - 25) / 60, 0, 1))); } gr.geometry.computeVertexNormals(); }
    // no stars: on the sunlit Moon the ground is so bright that cameras never show them (true to the real photos)
    const bp = makeBootprint(); bp.position.set(0, 0.004, 0); bp.rotation.y = 0.3; g.add(bp);
    const bp2 = makeBootprint(); bp2.position.set(0.32, 0.004, -0.9); bp2.rotation.y = 0.35; g.add(bp2);
    const lander = makeLander(); lander.position.set(-9, 0, -16); g.add(lander);
    // a trail of bootprints from the lander out to the first print (left, right, left...), slightly wandering
    for (let n = 1; n <= 22; n++) { const u = n / 23, side = n % 2 ? 0.17 : -0.17, dx = -9 * u, dz = -16 * u - 0.9, yaw = Math.atan2(9, 16) + 0.08 * Math.sin(n * 1.7);
      const p2 = makeBootprint(); p2.position.set(0.32 + dx + side * Math.cos(yaw), 0.004, dz - side * Math.sin(yaw)); p2.rotation.y = yaw; g.add(p2); }
    const earth = makePlanet(60, 3); earth.position.set(400, 700, -1800); g.add(earth);
    S.V.update = (t, st) => ({ focus: [st.lt > 4 && st.lt < 30 && st.lander ? ['the lander', lander.getWorldPosition(v3()).add(v3(0, 1.6, 0))] : ['the bootprint', W('V', 0, 0.02, 0)]], actors: [] });
  }
  {
    const g = mk('X', 'space'); starfield(g, { n: 6000, r0: 2000, r1: 2400 });
    const probe = makeProbe(); g.add(probe);
    const rec = makeRecord(); rec.position.set(30, 0, 0); g.add(rec);
    const ripple = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.98, 1, 96), new THREE.MeshBasicMaterial({ color: '#ffe8a0', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.set(30, 0, 0.03); m.userData.noOcclude = true; g.add(m); ripple.push(m); }
    S.X.update = (t, st) => {
      probe.rotation.set(0.2, st.lt * 0.04, 0.1);
      ripple.forEach((m, i) => { const u = (st.lt * 0.35 + i / 4) % 1; m.scale.setScalar(0.15 + u * 0.85); m.material.opacity = (st.ripple ?? 0) * 0.5 * Math.sin(u * Math.PI); });
      return { focus: [[st.rec ? 'the record' : 'the probe', st.rec ? W('X', 30, 0, 0) : W('X', 0, 0.5, 0)]], actors: [] };
    };
  }
  return S;
}
