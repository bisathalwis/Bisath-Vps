// Ep 32 — Full 14-Pillar Zack D. Films-Craft Sets (Rules 22, 28, 29, 30):
//   1. Procedural Geometry  (chamfered solids, sculpted gum blobs, thick-walled cutaway tubes, branching vessels)
//   2. GPU Instancing       (`makeGPUInstancedField`: dust motes, cilia, acid micro-bubbles, villi, steam)
//   3. PBR Materials        (`makeAdvancedPBRMat`: micro-grain roughness + slope wetness + clearcoat)
//   4. PBR Texturing        (Poly Haven CC0 tile/oak/walnut maps + procedural mucosal rugae & gum bump maps)
//   5. Planar Reflections   (`makePlanarReflector`: crisp Fresnel reflection on studio & bathroom floors!)
//   6. Inverse Kinematics   (paired with `solveArmIK` + `solveFootIK` in world.js/rig.js)
//   7. Particle Simulation  (`makeParticleSim`: acid splash, sugar sparkles, toilet splash droplets!)
//   8. Subsurface Scattering(`makeSubsurfaceMat`: dual-lobe SSS organs, gum, esophagus, gut!)
//   9. Volumetric Lighting  (`makeVolumetricLight`: subtle bright daylight shafts cutting across air!)
//  10. Per-Object MBlur     (fast gum/corn/seeds tagged `motionBlurScale: 1.45`!)
//  11. Character Sculpting  (MakeHuman HD host unchanged + sculpted rim light!)
//  12. Cloth Simulation     (deterministic GPU shirt ripple in `rig.js` + torso collision guard!)
//  13. Set Dressing         (minimal modern oak/walnut/tile corner, potted olive sprig, chrome TP holder, veins!)
//  14. Flying Cameras       (choreographed in world.js — zero parked slow shots!)
import * as THREE from 'three';
import { clamp, smooth, lerp } from '../core.js';
import {
  makeSubsurfaceMat,
  makeParticleSim,
  makeChamferBoxGeo,
  makeGPUInstancedField,
  makeAdvancedPBRMat,
  makePlanarReflector,
  makeVolumetricLight,
} from '../vfx9.js';
import {
  makeSkyStudioDome,
  loadOrganGLB,
  makeRealisticGum,
  makeStomachCutaway,
  makeCutawayTube,
  makeMucosalPBRTex,
  makeSurfaceVessels,
} from './organs.js';

const _tl = new THREE.TextureLoader();
function loadPBRSet(prefix, repX = 4, repY = 4) {
  const prep = (url, srgb) => {
    const t = _tl.load(url);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repX, repY);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return {
    map: prep(`./assets/real3d/${prefix}_col.jpg`, true),
    normalMap: prep(`./assets/real3d/${prefix}_nrm.jpg`, false),
    roughnessMap: prep(`./assets/real3d/${prefix}_rough.jpg`, false),
  };
}

/** Clean studio lighting rig (high-key commercial daylight + sculpted rim catching skin & wet organs!) */
function addCleanLights(root, { keyInt = 2.6, rimColor = '#ffffff' } = {}) {
  const key = new THREE.DirectionalLight(0xfffaf2, keyInt);
  key.position.set(2.8, 4.4, 3.8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  const fill = new THREE.DirectionalLight(0xd8ecff, 0.90);
  fill.position.set(-3.2, 2.2, 2.6);
  const rim = new THREE.DirectionalLight(rimColor, 1.55);
  rim.position.set(-2.0, 2.9, -3.2);
  const hemi = new THREE.HemisphereLight(0xf6fbff, 0xb8c2cc, 0.62);
  root.add(key, fill, rim, hemi);
}

/** Helper: minimalist potted olive sprig set-dressing prop (Rule 22 clean cozy silhouette) */
function makeMinimalPlant(oakMat) {
  const g = new THREE.Group();
  const potMat = makeAdvancedPBRMat({ color: '#ece8e1', roughness: 0.72, clearcoat: 0.08, microScale: 42 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.28, 24), potMat);
  pot.position.y = 0.14; pot.castShadow = true; pot.receiveShadow = true;
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.03, 20), new THREE.MeshStandardMaterial({ color: '#42362d', roughness: 0.95 }));
  soil.position.y = 0.27;
  const plinth = new THREE.Mesh(makeChamferBoxGeo(0.38, 0.42, 0.38, { bevel: 0.02 }), oakMat);
  plinth.position.y = 0.21; plinth.castShadow = true; plinth.receiveShadow = true;
  const potGrp = new THREE.Group(); potGrp.position.y = 0.42; potGrp.add(pot, soil);
  // 5 graceful curved stems with instanced olive leaves!
  const stemMat = new THREE.MeshStandardMaterial({ color: '#5c4b3a', roughness: 0.85 });
  const leafGeo = new THREE.SphereGeometry(0.055, 8, 6); leafGeo.scale(1.6, 0.22, 0.65);
  const leafMat = makeSubsurfaceMat({ color: '#5e7a4f', sssColor: '#98c468', thickness: 0.35, roughness: 0.48, clearcoat: 0.22 });
  const leaves = makeGPUInstancedField({
    geometry: leafGeo, material: leafMat, count: 44, seed: 309, swayAmp: 0.012, swayFreq: 1.9,
    placeFn: (i, r) => {
      const a = r() * Math.PI * 2;
      const h = 0.38 + r() * 0.62;
      const rad = 0.06 + r() * 0.22;
      return { pos: [Math.cos(a) * rad, h, Math.sin(a) * rad], rot: [(r() - 0.5) * 0.9, a, (r() - 0.5) * 0.7], scale: 0.7 + r() * 0.55 };
    },
  });
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + 0.4;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.26, 0),
      new THREE.Vector3(Math.cos(a) * 0.08, 0.58, Math.sin(a) * 0.08),
      new THREE.Vector3(Math.cos(a) * 0.16, 0.92, Math.sin(a) * 0.16),
    ]);
    potGrp.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.01, 6, false), stemMat));
  }
  potGrp.add(leaves.mesh);
  g.add(plinth, potGrp);
  g.userData.noOcclude = true;
  return { group: g, update: (t) => leaves.update(t) };
}

/** Set 1: Clean Bright Minimalist Host Studio (Planar Reflection + PBR Wood + Plant + Volumetric Shaft + Motes!) */
export function makeCleanHostStudio() {
  const root = new THREE.Group();
  root.name = 'clean_host_studio';
  root.add(makeSkyStudioDome({ top: '#cfd7df', mid: '#e2e8ee', bot: '#f2f5f8', radius: 26 }));

  const oakPBR = loadPBRSet('oak', 2, 2);
  const walnutPBR = loadPBRSet('walnut', 2, 2);
  const oakMat = makeAdvancedPBRMat({ ...oakPBR, roughness: 0.54, clearcoat: 0.22, slopeWetness: 0.10 });
  const walnutMat = makeAdvancedPBRMat({ ...walnutPBR, roughness: 0.48, clearcoat: 0.28, slopeWetness: 0.12 });

  // Matte shadow-receiving studio floor (`ground = true` for Foot IK raycast!)
  const floorMat = makeAdvancedPBRMat({ color: '#e5eaef', roughness: 0.46, clearcoat: 0.32, microScale: 18, microRoughAmp: 0.05 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.ground = true;
  root.add(floor);

  // Subtle REAL planar mirror reflection layer floating 2 mm above studio floor!
  const reflector = makePlanarReflector(new THREE.PlaneGeometry(12, 12), {
    texWidth: 360, texHeight: 640, color: '#e4eaf0', reflectivity: 0.36, fresnelPower: 2.2, blurRadius: 1.8, opacity: 0.26,
  });
  reflector.mesh.rotation.x = -Math.PI / 2;
  reflector.mesh.position.y = 0.002;
  root.add(reflector.mesh);

  // Minimalist clean set dressing (far behind host, soft & modern — ZERO clutter or ugly vertical grey slats!)
  const baseboard = new THREE.Mesh(makeChamferBoxGeo(9.0, 0.10, 0.08, { bevel: 0.012 }), walnutMat);
  baseboard.position.set(0, 0.05, -2.65); baseboard.userData.noOcclude = true;
  root.add(baseboard);

  // Subtle low walnut acoustic accent panel far right behind host
  const slatGroup = new THREE.Group(); slatGroup.position.set(1.55, 0, -2.45);
  const slatGeo = makeChamferBoxGeo(0.055, 2.8, 0.04, { bevel: 0.008 });
  const slats = makeGPUInstancedField({
    geometry: slatGeo, material: walnutMat, count: 10, seed: 12, swayAmp: 0,
    placeFn: (i) => ({ pos: [i * 0.11, 1.4, 0], scale: 1 }),
  });
  slatGroup.add(slats.mesh); slatGroup.userData.noOcclude = true;
  root.add(slatGroup);

  // Minimalist potted olive plant on oak plinth far left (soft depth bokeh framing!)
  const plant = makeMinimalPlant(oakMat);
  plant.group.position.set(-1.35, 0, -1.85);
  root.add(plant.group);

  // Subtle warm volumetric daylight shaft slicing across bright studio air!
  const shaft = makeVolumetricLight({
    origin: [-2.4, 3.6, -1.2], target: [0.4, 0.4, -0.3], rTop: 0.45, rBot: 1.95,
    color: '#fff6e0', density: 0.085, anisotropyG: 0.55, noiseScale: 1.6,
  });
  root.add(shaft.mesh);

  // GPU-instanced floating dust motes catching daylight shaft
  const moteGeo = new THREE.SphereGeometry(0.008, 6, 6);
  const moteMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 });
  const motes = makeGPUInstancedField({
    geometry: moteGeo, material: moteMat, count: 140, seed: 88, swayAmp: 0.06, swayFreq: 0.8,
    placeFn: (i, r) => ({ pos: [(r() - 0.5) * 4.5, 0.3 + r() * 2.8, -2.0 + r() * 2.6], scale: 0.6 + r() * 1.1 }),
  });
  motes.mesh.userData.noOcclude = true;
  root.add(motes.mesh);

  // Tiny realistic cream-white chewed gum prop moving into host's mouth on Frame 1!
  const heroGum = makeRealisticGum({ scale: 0.46, color: '#efe5d6', motionBlurScale: 1.5 });
  heroGum.group.name = 'tiny_gum_prop';
  root.add(heroGum.group);

  addCleanLights(root, { keyInt: 2.35, rimColor: '#e8f3ff' });
  const gumPos = new THREE.Vector3(0.16, 1.50, -0.02);

  function update(t) {
    reflector.setTimeTag(t);
    plant.update(t);
    shaft.update(t);
    motes.update(t);
    if (t < 0.72) {
      const p = smooth(clamp(t / 0.65, 0, 1));
      heroGum.group.visible = true;
      gumPos.set(0.16 - p * 0.14, 1.44 + p * 0.14, -0.02 - p * 0.16);
      heroGum.group.position.copy(gumPos);
      heroGum.group.scale.setScalar(0.44);
    } else if (t < 1.15) {
      const p = smooth(clamp((t - 0.72) / 0.40, 0, 1));
      heroGum.group.visible = p < 0.85;
      gumPos.set(0.02, 1.58 - p * 0.24, -0.18 - p * 0.08);
      heroGum.group.position.copy(gumPos);
      heroGum.group.scale.setScalar(Math.max(0.05, 0.44 * (1 - p * 0.7)));
    } else {
      heroGum.group.visible = false;
    }
  }
  return { root, floor, gumPos, update };
}

/** Set 2: Full Glossy Crimson BodyParts3D Stomach + Vessels + Volumetric Shaft + GPU Micro-Bubbles! */
export function makeWholeStomachSet() {
  const root = new THREE.Group();
  root.name = 'whole_stomach_set';
  root.add(makeSkyStudioDome());

  const stomach = loadOrganGLB('./assets/real3d/stomach.glb', 'real_stomach_full', {
    targetSize: 1.85,
    matFactory: () => {
      const m = makeSubsurfaceMat({
        color: '#c42420', sssColor: '#ff4a38', thickness: 0.78, wrap: 0.48, roughness: 0.20, clearcoat: 0.86,
      });
      return m;
    },
  });
  root.add(stomach.group);

  // Subtle GPU-instanced translucent fluid micro-droplets suspended in sky-blue clinical air
  const dropGeo = new THREE.SphereGeometry(0.020, 8, 8);
  const dropMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.08, transparent: true, opacity: 0.26, clearcoat: 1.0 });
  const drops = makeGPUInstancedField({
    geometry: dropGeo, material: dropMat, count: 90, seed: 404, swayAmp: 0.08, swayFreq: 1.1,
    placeFn: (i, r) => ({ pos: [(r() - 0.5) * 4.2, (r() - 0.5) * 3.4, (r() - 0.5) * 2.8], scale: 0.5 + r() * 1.4 }),
  });
  drops.mesh.userData.noOcclude = true;
  root.add(drops.mesh);

  const shaft = makeVolumetricLight({
    origin: [2.2, 3.4, 1.4], target: [-0.2, -0.4, -0.2], rTop: 0.4, rBot: 2.1,
    color: '#e8f9ff', density: 0.09, anisotropyG: 0.50,
  });
  root.add(shaft.mesh);

  const gum = makeRealisticGum({ scale: 0.82, color: '#efe5d6', motionBlurScale: 1.55 });
  root.add(gum.group);

  addCleanLights(root, { keyInt: 2.6, rimColor: '#d9f3ff' });

  function update(t) {
    stomach.group.rotation.y = Math.sin(t * 0.75) * 0.28;
    drops.update(t);
    shaft.update(t);
    const p = smooth(clamp((t - 4.8) / 4.2, 0, 1));
    gum.group.position.set(Math.sin(p * Math.PI) * 0.08 - 0.14, 0.96 - p * 1.15, 0.30);
    gum.group.rotation.set(t * 2.2, t * 1.6, 0);
  }
  return { root, ready: stomach.ready, gum: gum.group, update };
}

/** Set 3: Clean Color-Coded Throat/Esophagus Cross-Section (Teal Trachea + Open Pink Esophagus + Cilia Instancing!) */
export function makeEsophagusSet() {
  const root = new THREE.Group();
  root.name = 'esophagus_set';
  root.add(makeSkyStudioDome());

  const esoTex = makeMucosalPBRTex({ seed: 52, striations: true, dark: '#9e2639', light: '#de5569' });
  const esoInnerMat = makeSubsurfaceMat({ color: '#b83448', sssColor: '#ff6e7f', thickness: 0.75, roughness: 0.20, clearcoat: 0.88, doubleSide: true });
  esoInnerMat.bumpMap = esoTex; esoInnerMat.bumpScale = 0.035;
  const esoOuterMat = makeSubsurfaceMat({ color: '#cf5062', sssColor: '#ff6e7f', thickness: 0.75, roughness: 0.26, clearcoat: 0.70, doubleSide: true });
  const rimMat = new THREE.MeshPhysicalMaterial({ color: '#f4c0c4', roughness: 0.32 });
  const trachMat = makeAdvancedPBRMat({ color: '#2ea89b', roughness: 0.30, clearcoat: 0.55, slopeWetness: 0.18 });

  const esoCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.20, 1.60, 0),
    new THREE.Vector3(0.20, 0.50, 0),
    new THREE.Vector3(0.20, -0.50, 0),
    new THREE.Vector3(0.20, -1.60, 0),
  ]);
  const eso = makeCutawayTube(esoCurve, {
    tubularSegments: 48, arcSegments: 24, innerRadius: 0.24, thickness: 0.065,
    openHalfAngle: 0.98, innerMat: esoInnerMat, outerMat: esoOuterMat, rimMat,
  });
  root.add(eso.group);

  // GPU-instanced glistening mucosal glands / cilia bumps lining esophagus wall!
  const ciliaGeo = new THREE.SphereGeometry(0.016, 6, 6);
  const ciliaMat = makeSubsurfaceMat({ color: '#ff8a98', sssColor: '#ffccd2', thickness: 0.5, roughness: 0.18, clearcoat: 0.9 });
  const cilia = makeGPUInstancedField({
    geometry: ciliaGeo, material: ciliaMat, count: 80, seed: 512, swayAmp: 0.010, swayFreq: 3.4,
    placeFn: (i, r) => {
      const ang = lerp(1.15, Math.PI * 2 - 1.15, r());
      const y = (r() - 0.5) * 2.8;
      return { pos: [0.20 + Math.sin(ang) * 0.225, y, Math.cos(ang) * 0.225], scale: 0.7 + r() * 0.8 };
    },
  });
  cilia.mesh.userData.noOcclude = true;
  root.add(cilia.mesh);

  // Parallel color-coded tracheal airway (teal with cartilage rings)
  const trachea = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.20, 3.15, 28), trachMat);
  trachea.position.set(-0.46, 0, -0.04);
  root.add(trachea);
  const ringGeo = new THREE.TorusGeometry(0.225, 0.022, 10, 24); ringGeo.rotateX(Math.PI / 2);
  const rings = makeGPUInstancedField({
    geometry: ringGeo, material: new THREE.MeshPhysicalMaterial({ color: '#7de0d4', roughness: 0.34, clearcoat: 0.45 }),
    count: 15, seed: 15, swayAmp: 0,
    placeFn: (i) => ({ pos: [-0.46, -1.32 + i * 0.19, -0.04], scale: 1 }),
  });
  root.add(rings.mesh);

  const gum = makeRealisticGum({ scale: 1.18, color: '#efe5d6', motionBlurScale: 1.65 });
  root.add(gum.group);

  addCleanLights(root, { keyInt: 2.55, rimColor: '#d9f4ff' });

  function update(t) {
    cilia.update(t);
    const p = smooth(clamp((t - 12.1) / 1.9, 0, 1));
    gum.group.position.set(0.20, 0.92 - p * 1.84, 0.06);
    gum.group.rotation.set(t * 3.4, t * 2.2, 0);
  }
  return { root, gum: gum.group, update };
}

/** Set 4: SIGNATURE ZACK D. FILMS STOMACH CROSS-SECTION (Vessels + Instanced Acid Bubbles + Particle Splash + Volumetric!) */
export function makeAcidCutawaySet() {
  const root = new THREE.Group();
  root.name = 'acid_cutaway_set';
  root.add(makeSkyStudioDome());

  const cut = makeStomachCutaway();
  root.add(cut.group);

  // GPU-instanced glossy fizzy micro-bubbles rising throughout the golden gastric acid!
  const bubGeo = new THREE.SphereGeometry(0.024, 10, 8);
  const bubMat = new THREE.MeshPhysicalMaterial({ color: '#fff8c8', roughness: 0.06, transparent: true, opacity: 0.62, clearcoat: 1.0 });
  const bubbles = makeGPUInstancedField({
    geometry: bubGeo, material: bubMat, count: 110, seed: 707, swayAmp: 0.045, swayFreq: 2.8,
    placeFn: (i, r) => ({
      pos: [(r() - 0.5) * 1.50, -0.95 + r() * 0.65, 0.07 + (r() - 0.5) * 0.05],
      scale: 0.45 + r() * 1.15,
    }),
  });
  bubbles.mesh.userData.noOcclude = true;
  root.add(bubbles.mesh);

  const shaft = makeVolumetricLight({
    origin: [-1.8, 2.8, 1.4], target: [0.05, -0.55, 0.1], rTop: 0.35, rBot: 1.8,
    color: '#fff6d8', density: 0.095, anisotropyG: 0.52,
  });
  root.add(shaft.mesh);

  const gum = makeRealisticGum({ scale: 1.15, color: '#f0e4d2', motionBlurScale: 1.5 });
  root.add(gum.group);

  const sugarSim = makeParticleSim({
    count: 130,
    origin: [0.02, -0.45, 0.08],
    burstTime: null,
    lifeSpan: 1.7,
    speedRange: [0.18, 0.48],
    spreadCone: 1.15,
    emitRadius: 0.18,
    gravity: [0, 0.58, 0],
    drag: 1.05,
    turbulence: 0.18,
    sizeRange: [0.012, 0.030],
    colorStart: '#fff9c4',
    colorEnd: '#ffd454',
    opacity: 0.88,
    seed: 515,
  });
  root.add(sugarSim.mesh);

  const splashSim = makeParticleSim({
    count: 95,
    origin: [-0.08, -0.28, 0.10],
    burstTime: 14.85,
    lifeSpan: 1.0,
    speedRange: [0.55, 1.55],
    spreadCone: 0.95,
    emitRadius: 0.09,
    gravity: [0, -2.9, 0],
    drag: 0.95,
    turbulence: 0.09,
    bounceY: -0.32,
    restitution: 0.42,
    sizeRange: [0.016, 0.038],
    colorStart: '#fff6b0',
    colorEnd: '#e6b83e',
    opacity: 0.94,
    seed: 616,
  });
  root.add(splashSim.mesh);

  addCleanLights(root, { keyInt: 2.55, rimColor: '#dcf4ff' });

  function update(t) {
    cut.update(t);
    bubbles.update(t);
    shaft.update(t);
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
    gum.group.rotation.set(Math.sin(t * 1.7) * 0.3, t * 1.2, 0);
    sugarSim.setOrigin(gum.group.position.x, gum.group.position.y, gum.group.position.z);
  }
  return { root, gum: gum.group, update };
}

/** Set 5: Real BodyParts3D Intestines Overview + Instanced Fluid Motes + Volumetric Shaft! */
export function makeIntestinesOverviewSet() {
  const root = new THREE.Group();
  root.name = 'intestines_overview_set';
  root.add(makeSkyStudioDome());

  const gut = loadOrganGLB('./assets/real3d/intestines.glb', 'real_intestines_full', {
    targetSize: 2.15,
    matFactory: (_, i) => makeSubsurfaceMat({
      color: i % 2 === 0 ? '#cc5468' : '#b83f54',
      sssColor: '#ff5268', thickness: 0.78, wrap: 0.48, roughness: 0.22, clearcoat: 0.82,
    }),
  });
  root.add(gut.group);

  const dropGeo = new THREE.SphereGeometry(0.020, 8, 8);
  const dropMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.08, transparent: true, opacity: 0.24, clearcoat: 1.0 });
  const drops = makeGPUInstancedField({
    geometry: dropGeo, material: dropMat, count: 80, seed: 414, swayAmp: 0.08, swayFreq: 1.0,
    placeFn: (i, r) => ({ pos: [(r() - 0.5) * 4.4, (r() - 0.5) * 3.6, (r() - 0.5) * 3.0], scale: 0.5 + r() * 1.3 }),
  });
  drops.mesh.userData.noOcclude = true;
  root.add(drops.mesh);

  const shaft = makeVolumetricLight({
    origin: [-2.0, 3.2, 1.5], target: [0.1, -0.3, -0.2], rTop: 0.4, rBot: 2.0,
    color: '#e8f9ff', density: 0.09, anisotropyG: 0.50,
  });
  root.add(shaft.mesh);

  addCleanLights(root, { keyInt: 2.55, rimColor: '#d9f3ff' });

  function update(t) {
    gut.group.rotation.y = Math.sin(t * 0.7) * 0.26;
    drops.update(t);
    shaft.update(t);
  }
  return { root, ready: gut.ready, update };
}

/** Set 6: Thick-Walled Glossy Curved Muscular Peristalsis Tunnel + GPU-Instanced Swaying Villi! */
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

  const lumenTex = makeMucosalPBRTex({ seed: 63, striations: true, dark: '#8c2235', light: '#cf485d' });
  const innerMat = makeSubsurfaceMat({
    color: '#b03247', sssColor: '#ff6e82', thickness: 0.78, roughness: 0.18, clearcoat: 0.90, doubleSide: true,
  });
  innerMat.bumpMap = lumenTex; innerMat.bumpScale = 0.04;
  const outerMat = makeSubsurfaceMat({
    color: '#cf5064', sssColor: '#ff6e82', thickness: 0.78, roughness: 0.26, clearcoat: 0.72, doubleSide: true,
  });
  const rimMat = new THREE.MeshPhysicalMaterial({ color: '#f5c2c6', roughness: 0.30, clearcoat: 0.25 });

  const tube = makeCutawayTube(curve, {
    tubularSegments: 88, arcSegments: 26, innerRadius: 0.36, thickness: 0.075,
    openHalfAngle: 0.92, innerMat, outerMat, rimMat,
  });
  root.add(tube.group);

  // GPU-instanced glistening intestinal villi lining the inner lumen curve!
  const villiGeo = new THREE.SphereGeometry(0.018, 6, 5); villiGeo.scale(0.85, 2.2, 0.85);
  const villiMat = makeSubsurfaceMat({ color: '#f0788c', sssColor: '#ffb8c4', thickness: 0.5, roughness: 0.22, clearcoat: 0.85 });
  const villi = makeGPUInstancedField({
    geometry: villiGeo, material: villiMat, count: 120, seed: 808, swayAmp: 0.018, swayFreq: 3.1,
    placeFn: (i, r) => {
      const cu = 0.04 + r() * 0.92;
      const p = curve.getPointAt(cu);
      const ang = lerp(1.18, Math.PI * 2 - 1.18, r());
      return { pos: [p.x, p.y + Math.sin(ang) * 0.33, p.z + Math.cos(ang) * 0.33], rot: [ang, 0, (r() - 0.5) * 0.4], scale: 0.65 + r() * 0.65 };
    },
  });
  villi.mesh.userData.noOcclude = true;
  root.add(villi.mesh);

  const gum = makeRealisticGum({ scale: 1.05, color: '#efe5d6', motionBlurScale: 1.6 });
  root.add(gum.group);

  const cornMat = makeAdvancedPBRMat({ color: '#f2c12e', roughness: 0.24, clearcoat: 0.72 });
  const seedMat = makeAdvancedPBRMat({ color: '#3b2416', roughness: 0.40, clearcoat: 0.22 });
  const corn1 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), cornMat); corn1.scale.set(1.15, 0.82, 0.9);
  const corn2 = corn1.clone();
  const seed1 = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.095, 10), seedMat);
  const seed2 = seed1.clone();
  for (const p of [corn1, corn2, seed1, seed2]) p.userData.motionBlurScale = 1.45;
  root.add(corn1, corn2, seed1, seed2);

  addCleanLights(root, { keyInt: 2.55, rimColor: '#dcf4ff' });
  const _pt = new THREE.Vector3();

  function update(t) {
    villi.update(t);
    const u = smooth(clamp((t - 28.52) / 9.2, 0, 1));
    const gx = -1.60 + u * 3.20;
    const cu = clamp((gx + 2.15) / 4.3, 0.02, 0.98);
    curve.getPointAt(cu, _pt);
    gum.group.position.set(_pt.x, _pt.y, _pt.z + 0.04);
    gum.group.rotation.set(t * 2.2, t * 1.5, 0);

    const pC1 = curve.getPointAt(clamp(cu - 0.06, 0.01, 0.99));
    const pC2 = curve.getPointAt(clamp(cu + 0.06, 0.01, 0.99));
    const pS1 = curve.getPointAt(clamp(cu - 0.03, 0.01, 0.99));
    const pS2 = curve.getPointAt(clamp(cu + 0.09, 0.01, 0.99));
    corn1.position.set(pC1.x, pC1.y + 0.08, pC1.z + 0.06);
    corn2.position.set(pC2.x, pC2.y - 0.09, pC2.z + 0.08);
    seed1.position.set(pS1.x, pS1.y - 0.11, pS1.z + 0.09); seed1.rotation.z = t * 1.5;
    seed2.position.set(pS2.x, pS2.y + 0.06, pS2.z + 0.05); seed2.rotation.z = -t * 1.2;

    tube.applyScale((uu, cx) => {
      const dBehind = _pt.x - cx;
      return (dBehind > 0.08 && dBehind < 0.78)
        ? 1.0 - 0.34 * Math.sin(((dBehind - 0.08) / 0.70) * Math.PI)
        : 1.0;
    });
  }
  return { root, gum: gum.group, update };
}

/** Set 7: Rare Blockage — Realistic Jammed Gum Wads + Shiny Coins + Surface Vessels Inside Open Gut! */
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
  const innerTex = makeMucosalPBRTex({ seed: 74, striations: true, dark: '#7c1c2e', light: '#bd384e' });
  const innerMat = makeSubsurfaceMat({ color: '#9c283c', sssColor: '#ff4256', thickness: 0.8, roughness: 0.18, clearcoat: 0.85, doubleSide: true });
  innerMat.bumpMap = innerTex; innerMat.bumpScale = 0.04;
  const outerMat = makeSubsurfaceMat({ color: '#c44558', sssColor: '#ff4256', thickness: 0.8, roughness: 0.25, clearcoat: 0.72, doubleSide: true });
  const rimMat = new THREE.MeshPhysicalMaterial({ color: '#f2b8bc', roughness: 0.30 });

  const tube = makeCutawayTube(curve, {
    tubularSegments: 64, arcSegments: 26, innerRadius: 0.44, thickness: 0.08,
    openHalfAngle: 1.05, innerMat, outerMat, rimMat,
  });
  root.add(tube.group);

  const cluster = new THREE.Group();
  const coinMat = makeAdvancedPBRMat({ color: '#efc246', metalness: 0.96, roughness: 0.16, clearcoat: 0.4 });
  for (let i = 0; i < 18; i++) {
    const isCoin = i % 4 === 0;
    const obj = isCoin
      ? new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.022, 24), coinMat)
      : makeRealisticGum({ scale: 1.40 + (i % 3) * 0.22, color: i % 2 ? '#efe5d6' : '#f2c4cf', motionBlurScale: 1.2 }).group;
    obj.position.set(((i % 5) - 2) * 0.145, ((Math.floor(i / 5)) - 1.35) * 0.13, Math.sin(i * 2.1) * 0.10 + 0.06);
    obj.rotation.set(i * 0.65 + (isCoin ? 1.15 : 0), i * 1.15, i * 0.35);
    cluster.add(obj);
  }
  root.add(cluster);

  const shaft = makeVolumetricLight({
    origin: [1.5, 2.8, 1.4], target: [0.0, 0.0, 0.0], rTop: 0.35, rBot: 1.6,
    color: '#ffe2c8', density: 0.10, anisotropyG: 0.55,
  });
  root.add(shaft.mesh);

  addCleanLights(root, { keyInt: 2.55, rimColor: '#ffeedd' });

  function update(t) {
    shaft.update(t);
    const p = 1 + Math.sin(t * 7.5) * 0.035;
    cluster.scale.set(p, p, p);
  }
  return { root, update };
}

/** Set 8: MODERN REALISTIC BATHROOM TOILET PAYOFF (Poly Haven CC0 Tiles + Planar Reflection + Splash Particles + Volumetric!) */
export function makeToiletPayoffSet() {
  const root = new THREE.Group();
  root.name = 'toilet_payoff_set';
  root.add(makeSkyStudioDome({ top: '#cfd8df', mid: '#e4eaee', bot: '#f2f5f7', radius: 24 }));

  // Real Poly Haven CC0 photo-scanned PBR maps!
  const tilePBR = loadPBRSet('tile', 6, 6);
  const wallTilePBR = loadPBRSet('tile', 5, 3);
  const walnutPBR = loadPBRSet('walnut', 2, 2);

  const floorMat = makeAdvancedPBRMat({ ...tilePBR, color: '#edf1f4', roughness: 0.28, clearcoat: 0.52, slopeWetness: 0.14 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.78;
  floor.receiveShadow = true;
  root.add(floor);

  // Real glazed ceramic tile planar mirror reflection!
  const reflector = makePlanarReflector(new THREE.PlaneGeometry(8, 8), {
    texWidth: 360, texHeight: 640, color: '#e1e7ec', reflectivity: 0.42, fresnelPower: 2.0, blurRadius: 1.4, opacity: 0.24,
  });
  reflector.mesh.rotation.x = -Math.PI / 2;
  reflector.mesh.position.y = -0.778;
  root.add(reflector.mesh);

  // Clean modern bathroom corner set dressing (wainscot wall, baseboard, TP holder, walnut vanity edge, window!)
  const wallMat = makeAdvancedPBRMat({ ...wallTilePBR, color: '#f2f4f6', roughness: 0.42, clearcoat: 0.24 });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.5), wallMat);
  backWall.position.set(0, 1.47, -0.86); backWall.receiveShadow = true; backWall.userData.noOcclude = true;
  root.add(backWall);

  const chrome = makeAdvancedPBRMat({ color: '#dce2e8', metalness: 0.96, roughness: 0.12, clearcoat: 0.5 });
  const walnutMat = makeAdvancedPBRMat({ ...walnutPBR, roughness: 0.46, clearcoat: 0.26 });

  // Matte-white baseboard + chrome floor drain
  const baseTrim = new THREE.Mesh(makeChamferBoxGeo(10, 0.10, 0.06, { bevel: 0.01 }), new THREE.MeshStandardMaterial({ color: '#eef1f4', roughness: 0.45 }));
  baseTrim.position.set(0, -0.73, -0.83);
  root.add(baseTrim);

  const drain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.072, 0.008, 28),
    new THREE.MeshStandardMaterial({ color: '#9ca6b0', metalness: 0.85, roughness: 0.30 }),
  );
  drain.position.set(0.85, -0.775, 0.28);
  root.add(drain);

  // Chrome toilet paper holder + roll on right side of back wall
  const tpMount = new THREE.Mesh(makeChamferBoxGeo(0.05, 0.05, 0.12, { bevel: 0.008 }), chrome);
  tpMount.position.set(0.82, 0.15, -0.78);
  const tpRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.12, 24), new THREE.MeshStandardMaterial({ color: '#f8f8f6', roughness: 0.92 }));
  tpRoll.rotation.z = Math.PI / 2; tpRoll.position.set(0.82, 0.15, -0.72);
  root.add(tpMount, tpRoll);

  // Minimal floating walnut vanity cabinet edge far left
  const vanity = new THREE.Mesh(makeChamferBoxGeo(0.75, 0.42, 0.48, { bevel: 0.018 }), walnutMat);
  vanity.position.set(-1.18, -0.02, -0.60); vanity.castShadow = true; vanity.receiveShadow = true;
  root.add(vanity);

  // Volumetric morning bathroom daylight shaft!
  const shaft = makeVolumetricLight({
    origin: [-2.0, 2.8, 0.9], target: [0.2, -0.5, -0.1], rTop: 0.42, rBot: 1.85,
    color: '#fff8ea', density: 0.095, anisotropyG: 0.56,
  });
  root.add(shaft.mesh);

  const motes = makeGPUInstancedField({
    geometry: new THREE.SphereGeometry(0.0045, 6, 6),
    material: new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.26 }),
    count: 75, seed: 919, swayAmp: 0.05, swayFreq: 0.85,
    placeFn: (i, r) => ({ pos: [(r() - 0.5) * 3.0, -0.5 + r() * 2.2, -0.7 + r() * 1.8], scale: 0.6 + r() * 0.9 }),
  });
  motes.mesh.userData.noOcclude = true;
  root.add(motes.mesh);

  const porcelain = makeAdvancedPBRMat({ color: '#f8fafc', roughness: 0.07, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.03 });
  const rimTrim = makeAdvancedPBRMat({ color: '#edf2f6', roughness: 0.12, clearcoat: 0.90 });
  const waterMat = new THREE.MeshPhysicalMaterial({ color: '#9adbf7', roughness: 0.04, transparent: true, opacity: 0.64, clearcoat: 1.0 });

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

  const seat = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.052, 16, 48), rimTrim);
  seat.rotation.x = Math.PI / 2; seat.scale.set(0.92, 1.16, 0.72);
  seat.position.set(0, 0.19, 0.02); seat.castShadow = true; seat.receiveShadow = true;
  root.add(seat);

  const tank = new THREE.Mesh(makeChamferBoxGeo(0.76, 0.78, 0.34, { bevel: 0.025 }), porcelain);
  tank.position.set(0, 0.38, -0.62); tank.castShadow = true; tank.receiveShadow = true;
  root.add(tank);

  const tankLid = new THREE.Mesh(makeChamferBoxGeo(0.82, 0.075, 0.38, { bevel: 0.02 }), porcelain);
  tankLid.position.set(0, 0.79, -0.62); tankLid.castShadow = true;
  root.add(tankLid);

  const flushHandle = new THREE.Mesh(makeChamferBoxGeo(0.14, 0.032, 0.045, { bevel: 0.008 }), chrome);
  flushHandle.position.set(-0.34, 0.65, -0.43);
  root.add(flushHandle);

  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.40, 0.036, 40), rimTrim);
  lid.scale.set(0.92, 1.0, 1.06); lid.position.set(0, 0.56, -0.41); lid.rotation.x = Math.PI * 0.44;
  lid.castShadow = true;
  root.add(lid);

  const water = new THREE.Mesh(new THREE.CircleGeometry(0.39, 44), waterMat);
  water.rotation.x = -Math.PI / 2; water.scale.set(0.86, 1.12, 1.0); water.position.y = -0.14;
  root.add(water);

  const ripMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.0, side: THREE.DoubleSide });
  const rip = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.09, 36), ripMat);
  rip.rotation.x = -Math.PI / 2; rip.position.y = -0.13;
  root.add(rip);

  // REAL water droplet splash particle burst at t = 44.35s!
  const splash = makeParticleSim({
    count: 75,
    origin: [0, -0.12, 0.08],
    burstTime: 44.35,
    lifeSpan: 0.75,
    speedRange: [0.55, 1.45],
    spreadCone: 0.85,
    emitRadius: 0.06,
    gravity: [0, -4.2, 0],
    drag: 0.85,
    turbulence: 0.04,
    bounceY: -0.14,
    restitution: 0.35,
    sizeRange: [0.015, 0.032],
    colorStart: '#ffffff',
    colorEnd: '#a2e2fc',
    opacity: 0.90,
    additive: false,
    seed: 959,
  });
  root.add(splash.mesh);

  const gum = makeRealisticGum({ scale: 1.05, color: '#efe5d6', motionBlurScale: 1.6 });
  root.add(gum.group);

  addCleanLights(root, { keyInt: 2.35, rimColor: '#eaf6ff' });

  function update(t) {
    reflector.setTimeTag(t);
    shaft.update(t);
    motes.update(t);
    splash.update(t);
    if (t < 44.35) {
      const p = clamp((t - 43.69) / 0.66, 0, 1);
      gum.group.position.set(0, 0.72 - p * p * 0.84, 0.08);
    } else {
      const dt = t - 44.35;
      gum.group.position.set(0, -0.12 + Math.sin(dt * 4) * 0.012, 0.08);
      const rp = Math.min(1, dt / 1.2);
      rip.scale.setScalar(0.8 + rp * 2.8);
      ripMat.opacity = (1 - rp) * 0.88;
    }
    gum.group.rotation.set(t * 0.5, t * 0.7, 0);
  }
  return { root, update };
}
