// Ep 32 — Clean Zack D. Films-Craft Sets (Rule 29):
//   ZERO black UI banners, ZERO red CTA pills, ZERO dark sci-fi wireframe grids, ZERO sawtooth cut edges!
//   - Set 1 (Host Studio): Bright soft light-grey/white gradient backdrop (`#cfd7df -> #f2f5f8`)!
//   - Set 2 (3D Stomach): Bright sky-blue studio (`#4fa8d6 -> #dff4fc`) + real deep-crimson BodyParts3D stomach!
//   - Set 3 (Throat/Esophagus Cross-Section): Ringed teal trachea + FRONT-OPEN pink cutaway esophagus!
//   - Set 4 (Stomach Cutaway + Amber Acid): Sealed deep-crimson rugae cutaway + golden-amber acid pool!
//   - Set 5 (Intestines Overview): Real BodyParts3D intestines.glb cleanly lit against sky-blue!
//   - Set 6 (Smooth Muscular Peristalsis Tunnel): Thick-walled FRONT-OPEN pink gut tube squeezing gum + corn + seeds!
//   - Set 7 (Blockage): Many tiny gum wads + metallic coins jammed clearly inside FRONT-OPEN pink gut bend!
//   - Set 8 (Payoff): Unmistakable glossy white porcelain toilet (tank, lid, oval bowl, pedestal, tiled bathroom floor, clear blue water + ripples)!
import * as THREE from 'three';
import { clamp, smooth } from '../core.js';
import { makeSubsurfaceMat, makeParticleSim } from '../vfx9.js';
import { makeSkyStudioDome, loadOrganGLB, makeRealisticGum, makeStomachCutaway, makeCutawayTube } from './organs.js';

/** Clean studio lighting rig (high-key commercial daylight — crisp soft shadows, zero muddy darkness!) */
function addCleanLights(root, { keyInt = 2.6, rimColor = '#ffffff' } = {}) {
  const key = new THREE.DirectionalLight(0xfffaf2, keyInt);
  key.position.set(2.8, 4.2, 4.0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  const fill = new THREE.DirectionalLight(0xd8ecff, 0.95);
  fill.position.set(-3.2, 2.2, 2.6);
  const rim = new THREE.DirectionalLight(rimColor, 1.35);
  rim.position.set(-1.8, 2.8, -3.2);
  const hemi = new THREE.HemisphereLight(0xf6fbff, 0xb8c2cc, 0.65);
  root.add(key, fill, rim, hemi);
}

/** Set 1: Clean bright soft-grey/white Zack-style Host Studio */
export function makeCleanHostStudio() {
  const root = new THREE.Group();
  root.name = 'clean_host_studio';
  root.add(makeSkyStudioDome({ top: '#cfd7df', mid: '#e2e8ee', bot: '#f2f5f8', radius: 24 }));

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshStandardMaterial({ color: '#e6eaef', roughness: 0.78, metalness: 0.0 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.ground = true;
  root.add(floor);

  const heroGum = makeRealisticGum({ scale: 0.44, color: '#efe5d6' });
  heroGum.group.name = 'tiny_gum_prop';
  root.add(heroGum.group);

  addCleanLights(root, { keyInt: 2.35, rimColor: '#e8f3ff' });
  const gumPos = new THREE.Vector3(0.16, 1.50, -0.02);

  function update(t) {
    if (t < 0.72) {
      const p = smooth(clamp(t / 0.65, 0, 1));
      heroGum.group.visible = true;
      gumPos.set(0.16 - p * 0.14, 1.44 + p * 0.14, -0.02 - p * 0.16);
      heroGum.group.position.copy(gumPos);
      heroGum.group.scale.setScalar(0.42);
    } else if (t < 1.15) {
      const p = smooth(clamp((t - 0.72) / 0.40, 0, 1));
      heroGum.group.visible = p < 0.85;
      gumPos.set(0.02, 1.58 - p * 0.24, -0.18 - p * 0.08);
      heroGum.group.position.copy(gumPos);
      heroGum.group.scale.setScalar(Math.max(0.05, 0.42 * (1 - p * 0.7)));
    } else {
      heroGum.group.visible = false;
    }
  }
  return { root, floor, gumPos, update };
}

/** Set 2: Full Glossy Crimson BodyParts3D Stomach on Bright Sky-Blue Studio! */
export function makeWholeStomachSet() {
  const root = new THREE.Group();
  root.name = 'whole_stomach_set';
  root.add(makeSkyStudioDome());

  const stomach = loadOrganGLB('./assets/real3d/stomach.glb', 'real_stomach_full', {
    targetSize: 1.85,
    matFactory: () => makeSubsurfaceMat({
      color: '#c42420', sssColor: '#ff4a38', thickness: 0.76, wrap: 0.48, roughness: 0.22, clearcoat: 0.82,
    }),
  });
  root.add(stomach.group);

  const gum = makeRealisticGum({ scale: 0.80, color: '#efe5d6' });
  root.add(gum.group);

  addCleanLights(root, { keyInt: 2.6, rimColor: '#d9f3ff' });

  function update(t) {
    stomach.group.rotation.y = Math.sin(t * 0.55) * 0.26;
    const p = smooth(clamp((t - 4.8) / 4.2, 0, 1));
    gum.group.position.set(Math.sin(p * Math.PI) * 0.08 - 0.14, 0.92 - p * 1.12, 0.28);
    gum.group.rotation.set(t * 1.8, t * 1.2, 0);
  }
  return { root, ready: stomach.ready, gum: gum.group, update };
}

/** Set 3: Clean Color-Coded Throat/Esophagus Cross-Section (Teal Trachea + FRONT-OPEN Pink Esophagus!) */
export function makeEsophagusSet() {
  const root = new THREE.Group();
  root.name = 'esophagus_set';
  root.add(makeSkyStudioDome());

  const esoInnerMat = makeSubsurfaceMat({ color: '#b53447', sssColor: '#ff6e7f', thickness: 0.75, roughness: 0.20, clearcoat: 0.88, doubleSide: true });
  const esoOuterMat = makeSubsurfaceMat({ color: '#cf5062', sssColor: '#ff6e7f', thickness: 0.75, roughness: 0.26, clearcoat: 0.70, doubleSide: true });
  const rimMat = new THREE.MeshPhysicalMaterial({ color: '#f4c0c4', roughness: 0.32 });
  const trachMat = new THREE.MeshPhysicalMaterial({ color: '#2ea89b', roughness: 0.32, clearcoat: 0.45 });

  // Vertical curve open cleanly toward +Z!
  const esoCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.20, 1.55, 0),
    new THREE.Vector3(0.20, 0.50, 0),
    new THREE.Vector3(0.20, -0.50, 0),
    new THREE.Vector3(0.20, -1.55, 0),
  ]);
  const eso = makeCutawayTube(esoCurve, {
    tubularSegments: 48, arcSegments: 24, innerRadius: 0.24, thickness: 0.065,
    openHalfAngle: 0.98, innerMat: esoInnerMat, outerMat: esoOuterMat, rimMat,
  });
  root.add(eso.group);

  // Parallel color-coded tracheal airway (teal with cartilage rings)
  const trachea = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.20, 3.05, 28), trachMat);
  trachea.position.set(-0.46, 0, -0.04);
  root.add(trachea);
  for (let i = 0; i < 15; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.022, 10, 24), new THREE.MeshStandardMaterial({ color: '#7de0d4', roughness: 0.38 }));
    ring.rotation.x = Math.PI / 2; ring.position.set(-0.46, -1.32 + i * 0.19, -0.04);
    root.add(ring);
  }

  // Tiny gum visibly plunging straight down the open pink esophageal lumen!
  const gum = makeRealisticGum({ scale: 1.18, color: '#efe5d6' });
  root.add(gum.group);

  addCleanLights(root, { keyInt: 2.5, rimColor: '#d9f4ff' });

  function update(t) {
    const p = smooth(clamp((t - 12.1) / 1.9, 0, 1));
    gum.group.position.set(0.20, 0.85 - p * 1.70, 0.06);
    gum.group.rotation.set(t * 2.6, t * 1.8, 0);
  }
  return { root, gum: gum.group, update };
}

/** Set 4: SIGNATURE ZACK D. FILMS STOMACH CROSS-SECTION (Sealed Crimson Rugae + Golden-Amber Acid!) */
export function makeAcidCutawaySet() {
  const root = new THREE.Group();
  root.name = 'acid_cutaway_set';
  root.add(makeSkyStudioDome());

  const cut = makeStomachCutaway();
  root.add(cut.group);

  const gum = makeRealisticGum({ scale: 1.15, color: '#f0e4d2' });
  root.add(gum.group);

  const sugarSim = makeParticleSim({
    count: 110,
    origin: [0.02, -0.45, 0.08],
    burstTime: null,
    lifeSpan: 1.7,
    speedRange: [0.16, 0.45],
    spreadCone: 1.1,
    emitRadius: 0.18,
    gravity: [0, 0.55, 0],
    drag: 1.1,
    turbulence: 0.16,
    sizeRange: [0.012, 0.028],
    colorStart: '#fff9c4',
    colorEnd: '#ffd454',
    opacity: 0.85,
    seed: 515,
  });
  root.add(sugarSim.mesh);

  const splashSim = makeParticleSim({
    count: 65,
    origin: [-0.08, -0.28, 0.09],
    burstTime: 14.85,
    lifeSpan: 0.95,
    speedRange: [0.45, 1.35],
    spreadCone: 0.95,
    emitRadius: 0.08,
    gravity: [0, -2.8, 0],
    drag: 1.0,
    turbulence: 0.08,
    sizeRange: [0.016, 0.036],
    colorStart: '#fff4a8',
    colorEnd: '#e6b83e',
    opacity: 0.92,
    seed: 616,
  });
  root.add(splashSim.mesh);

  addCleanLights(root, { keyInt: 2.55, rimColor: '#dcf4ff' });

  function update(t) {
    cut.update(t);
    splashSim.update(t);
    sugarSim.update(t);

    if (t < 14.85) {
      const p = clamp((t - 14.01) / 0.84, 0, 1);
      gum.group.position.set(-0.22 + p * 0.16, 0.95 - p * p * 1.32, 0.08);
    } else if (t < 22.3) {
      const dt = t - 14.85;
      const bounce = Math.exp(-dt * 2.6) * Math.sin(dt * 10) * 0.14;
      gum.group.position.set(-0.04 + Math.sin(t * 1.5) * 0.12, -0.50 + bounce + Math.sin(t * 2.4) * 0.04, 0.08);
    } else {
      const p = smooth(clamp((t - 22.3) / 3.2, 0, 1));
      gum.group.position.set(-0.04 + p * 0.90, -0.50 + p * 0.24 + Math.sin(t * 2.2) * 0.025, 0.12);
    }
    gum.group.rotation.set(Math.sin(t * 1.7) * 0.3, t * 0.8, 0);
    sugarSim.setOrigin(gum.group.position.x, gum.group.position.y, gum.group.position.z);
  }
  return { root, gum: gum.group, update };
}

/** Set 5: Real BodyParts3D Intestines Overview on Bright Sky-Blue Studio! */
export function makeIntestinesOverviewSet() {
  const root = new THREE.Group();
  root.name = 'intestines_overview_set';
  root.add(makeSkyStudioDome());

  const gut = loadOrganGLB('./assets/real3d/intestines.glb', 'real_intestines_full', {
    targetSize: 2.15,
    matFactory: (_, i) => makeSubsurfaceMat({
      color: i % 2 === 0 ? '#cc5468' : '#b83f54',
      sssColor: '#ff5268',
      thickness: 0.78,
      wrap: 0.48,
      roughness: 0.24,
      clearcoat: 0.78,
    }),
  });
  root.add(gut.group);
  addCleanLights(root, { keyInt: 2.55, rimColor: '#d9f3ff' });

  function update(t) {
    gut.group.rotation.y = Math.sin(t * 0.6) * 0.22;
  }
  return { root, ready: gut.ready, update };
}

/** Set 6: Thick-Walled Glossy Curved Muscular Peristalsis Tunnel (ZERO sawtooth edges!) */
export function makeSmoothGutTunnelSet() {
  const root = new THREE.Group();
  root.name = 'smooth_gut_tunnel';
  root.add(makeSkyStudioDome());

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.15, 0.20, 0),
    new THREE.Vector3(-0.75, -0.14, 0.08),
    new THREE.Vector3(0.75, 0.14, -0.06),
    new THREE.Vector3(2.15, -0.16, 0),
  ]);

  const innerMat = makeSubsurfaceMat({
    color: '#b03247', sssColor: '#ff6e82', thickness: 0.78, roughness: 0.18, clearcoat: 0.90, doubleSide: true,
  });
  const outerMat = makeSubsurfaceMat({
    color: '#cf5064', sssColor: '#ff6e82', thickness: 0.78, roughness: 0.26, clearcoat: 0.72, doubleSide: true,
  });
  const rimMat = new THREE.MeshPhysicalMaterial({ color: '#f5c2c6', roughness: 0.30, clearcoat: 0.25 });

  const tube = makeCutawayTube(curve, {
    tubularSegments: 88, arcSegments: 26, innerRadius: 0.36, thickness: 0.075,
    openHalfAngle: 0.92, innerMat, outerMat, rimMat,
  });
  root.add(tube.group);

  const gum = makeRealisticGum({ scale: 1.05, color: '#efe5d6' });
  root.add(gum.group);

  const cornMat = new THREE.MeshPhysicalMaterial({ color: '#f2c12e', roughness: 0.26, clearcoat: 0.65 });
  const seedMat = new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.42 });
  const corn1 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), cornMat); corn1.scale.set(1.15, 0.82, 0.9);
  const corn2 = corn1.clone();
  const seed1 = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.095, 10), seedMat);
  const seed2 = seed1.clone();
  root.add(corn1, corn2, seed1, seed2);

  addCleanLights(root, { keyInt: 2.55, rimColor: '#dcf4ff' });
  const _pt = new THREE.Vector3();

  function update(t) {
    const u = smooth(clamp((t - 28.52) / 9.2, 0, 1));
    const gx = -1.60 + u * 3.20;
    const cu = clamp((gx + 2.15) / 4.3, 0.02, 0.98);
    curve.getPointAt(cu, _pt);
    gum.group.position.set(_pt.x, _pt.y, _pt.z + 0.04);
    gum.group.rotation.set(t * 1.9, t * 1.3, 0);

    const pC1 = curve.getPointAt(clamp(cu - 0.06, 0.01, 0.99));
    const pC2 = curve.getPointAt(clamp(cu + 0.06, 0.01, 0.99));
    const pS1 = curve.getPointAt(clamp(cu - 0.03, 0.01, 0.99));
    const pS2 = curve.getPointAt(clamp(cu + 0.09, 0.01, 0.99));
    corn1.position.set(pC1.x, pC1.y + 0.08, pC1.z + 0.06);
    corn2.position.set(pC2.x, pC2.y - 0.09, pC2.z + 0.08);
    seed1.position.set(pS1.x, pS1.y - 0.11, pS1.z + 0.09); seed1.rotation.z = t * 1.5;
    seed2.position.set(pS2.x, pS2.y + 0.06, pS2.z + 0.05); seed2.rotation.z = -t * 1.2;

    // REAL muscular peristalsis travelling pinch wave smoothly behind the gum!
    tube.applyScale((uu, cx) => {
      const dBehind = _pt.x - cx;
      return (dBehind > 0.08 && dBehind < 0.78)
        ? 1.0 - 0.34 * Math.sin(((dBehind - 0.08) / 0.70) * Math.PI)
        : 1.0;
    });
  }
  return { root, gum: gum.group, update };
}

/** Set 7: Rare Blockage — Realistic Jammed Gum Wads + Shiny Coins INSIDE FRONT-OPEN Pink Gut Bend! */
export function makeCleanBlockageSet() {
  const root = new THREE.Group();
  root.name = 'clean_blockage_set';
  root.add(makeSkyStudioDome({ top: '#3c5468', mid: '#638099', bot: '#c5d6e2' }));

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.35, 0.12, 0),
    new THREE.Vector3(-0.45, -0.04, 0),
    new THREE.Vector3(0.45, 0.04, 0),
    new THREE.Vector3(1.35, -0.10, 0),
  ]);
  const innerMat = makeSubsurfaceMat({ color: '#9c283c', sssColor: '#ff4256', thickness: 0.8, roughness: 0.18, clearcoat: 0.85, doubleSide: true });
  const outerMat = makeSubsurfaceMat({ color: '#c44558', sssColor: '#ff4256', thickness: 0.8, roughness: 0.25, clearcoat: 0.72, doubleSide: true });
  const rimMat = new THREE.MeshPhysicalMaterial({ color: '#f2b8bc', roughness: 0.30 });

  const tube = makeCutawayTube(curve, {
    tubularSegments: 64, arcSegments: 26, innerRadius: 0.44, thickness: 0.08,
    openHalfAngle: 1.05, innerMat, outerMat, rimMat,
  });
  root.add(tube.group);

  // Jammed wad of chewed cream/pink gum + gleaming metallic gold coins right in open view!
  const cluster = new THREE.Group();
  const coinMat = new THREE.MeshStandardMaterial({ color: '#efc246', metalness: 0.94, roughness: 0.18 });
  for (let i = 0; i < 18; i++) {
    const isCoin = i % 4 === 0;
    const obj = isCoin
      ? new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.022, 24), coinMat)
      : makeRealisticGum({ scale: 1.40 + (i % 3) * 0.22, color: i % 2 ? '#efe5d6' : '#f2c4cf' }).group;
    obj.position.set(((i % 5) - 2) * 0.145, ((Math.floor(i / 5)) - 1.35) * 0.13, Math.sin(i * 2.1) * 0.10 + 0.06);
    obj.rotation.set(i * 0.65 + (isCoin ? 1.15 : 0), i * 1.15, i * 0.35);
    cluster.add(obj);
  }
  root.add(cluster);

  addCleanLights(root, { keyInt: 2.55, rimColor: '#ffeedd' });

  function update(t) {
    const p = 1 + Math.sin(t * 7.5) * 0.032;
    cluster.scale.set(p, p, p);
  }
  return { root, update };
}

/** Set 8: SIGNATURE ZACK D. FILMS PAYOFF — Unmistakable Glossy White Porcelain Toilet Bowl! */
export function makeToiletPayoffSet() {
  const root = new THREE.Group();
  root.name = 'toilet_payoff_set';
  root.add(makeSkyStudioDome({ top: '#cfd8df', mid: '#e4eaee', bot: '#f2f5f7', radius: 24 }));

  // Clean subtle tiled bathroom floor
  const tileTex = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#dde3e8'; ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#c4cdd6'; ctx.lineWidth = 5;
    for (let i = 0; i <= 512; i += 128) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.38, metalness: 0.0 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.78;
  floor.receiveShadow = true;
  root.add(floor);

  const porcelain = new THREE.MeshPhysicalMaterial({
    color: '#f8fafc', roughness: 0.08, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.04,
  });
  const rimTrim = new THREE.MeshPhysicalMaterial({
    color: '#edf2f6', roughness: 0.14, clearcoat: 0.85,
  });
  const chrome = new THREE.MeshStandardMaterial({ color: '#d8dee4', metalness: 0.96, roughness: 0.14 });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: '#9adbf7', roughness: 0.04, transparent: true, opacity: 0.62, clearcoat: 1.0,
  });

  // Clean single-surface ceramic toilet bowl (zero self-intersection/dark shadow crease!)
  const outerBowlPts = [
    new THREE.Vector2(0.01, -0.78),
    new THREE.Vector2(0.32, -0.78),
    new THREE.Vector2(0.28, -0.45),
    new THREE.Vector2(0.42, -0.18),
    new THREE.Vector2(0.50, 0.06),
    new THREE.Vector2(0.52, 0.16),
    new THREE.Vector2(0.46, 0.16),
    new THREE.Vector2(0.41, -0.04),
    new THREE.Vector2(0.32, -0.32),
    new THREE.Vector2(0.18, -0.54),
    new THREE.Vector2(0.01, -0.56),
  ];
  const bowlGeo = new THREE.LatheGeometry(outerBowlPts, 56);
  bowlGeo.computeVertexNormals();
  const bowl = new THREE.Mesh(bowlGeo, porcelain);
  bowl.scale.set(0.86, 1.0, 1.12);
  bowl.castShadow = true; bowl.receiveShadow = true;
  root.add(bowl);

  // Sculpted seat rim torus
  const seat = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.052, 16, 48), rimTrim);
  seat.rotation.x = Math.PI / 2;
  seat.scale.set(0.92, 1.16, 0.72);
  seat.position.set(0, 0.19, 0.02);
  seat.castShadow = true; seat.receiveShadow = true;
  root.add(seat);

  // Rounded rear porcelain tank + flat top lid + chrome flush handle!
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.78, 0.34), porcelain);
  tank.position.set(0, 0.38, -0.62);
  tank.castShadow = true; tank.receiveShadow = true;
  root.add(tank);

  const tankLid = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.075, 0.38), porcelain);
  tankLid.position.set(0, 0.79, -0.62);
  tankLid.castShadow = true;
  root.add(tankLid);

  const flushHandle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.032, 0.045), chrome);
  flushHandle.position.set(-0.34, 0.65, -0.43);
  root.add(flushHandle);

  // Clean raised oval lid tucked neatly against tank front
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.40, 0.036, 40), rimTrim);
  lid.scale.set(0.92, 1.0, 1.06);
  lid.position.set(0, 0.56, -0.41);
  lid.rotation.x = Math.PI * 0.44;
  lid.castShadow = true;
  root.add(lid);

  // Clear light-blue water pool + animated white ripple rings
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.39, 44), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.scale.set(0.86, 1.12, 1.0);
  water.position.y = -0.14;
  root.add(water);

  const ripMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.0, side: THREE.DoubleSide });
  const rip = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.09, 36), ripMat);
  rip.rotation.x = -Math.PI / 2; rip.position.y = -0.13;
  root.add(rip);

  const gum = makeRealisticGum({ scale: 1.05, color: '#efe5d6' });
  root.add(gum.group);

  addCleanLights(root, { keyInt: 2.35, rimColor: '#eaf6ff' });

  function update(t) {
    if (t < 44.35) {
      const p = clamp((t - 43.69) / 0.66, 0, 1);
      gum.group.position.set(0, 0.68 - p * p * 0.80, 0.08);
    } else {
      const dt = t - 44.35;
      gum.group.position.set(0, -0.12 + Math.sin(dt * 4) * 0.012, 0.08);
      const rp = Math.min(1, dt / 1.2);
      rip.scale.setScalar(0.8 + rp * 2.8);
      ripMat.opacity = (1 - rp) * 0.88;
    }
    gum.group.rotation.set(t * 0.4, t * 0.6, 0);
  }
  return { root, update };
}
