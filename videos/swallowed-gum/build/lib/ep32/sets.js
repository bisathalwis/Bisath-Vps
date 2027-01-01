// Ep 32 Bespoke 3D Sets — Upgraded with ALL 9 VFX-9 Cinematic Rendering Techniques (Rule 28):
//   1. Procedural Geometry   (makeChamferBoxGeo walnut desk/legs/pack, makeOrganicLumenGeo folded mucosal tunnel, FBM gum)
//   2. GPU Instancing        (makeGPUInstancedField 220 swaying intestinal villi + walnut slats + air dust motes)
//   3. PBR Materials         (makeAdvancedPBRMat micro-grain + slope-wetness clearcoat on walnut, oak, steel & brass coins)
//   4. Planar Reflections    (makePlanarReflector real Fresnel mirror floors on Ghost Stomach, Blockage & Safe stages)
//   5. Inverse Kinematics    (paired with Two-Bone Arm IK + Foot IK in world.js — hand physically carries gum to mouth!)
//   6. Particle Simulation   (makeParticleSim acid splash droplet burst w/ gravity+drag+bounce + turbulent fizz bubbles)
//   7. Subsurface Scattering (makeSubsurfaceMat dual-lobe forward translucency on BodyParts3D stomach/intestines/gum/lumen)
//   8. Volumetric Lighting   (makeVolumetricLight 3D FBM raymarched sunbeam & clinical/caustic god-ray cones)
//   9. Per-Object Motion Blur(motionBlurScale tags on moving gum, coins, rings & IK arms for velocity G-buffer)
import * as THREE from 'three';
import { clamp, canvasTex, smooth } from '../core.js';
import { makeStudioDome, makeGhostShell, makeExplodeRig, makeStudioGrid, makeFresnelGlowMat } from '../zack.js';
import { makeDustMotes } from '../cinematic.js';
import {
  makeChamferBoxGeo,
  makeOrganicLumenGeo,
  makeGPUInstancedField,
  makeAdvancedPBRMat,
  makePlanarReflector,
  makeParticleSim,
  makeSubsurfaceMat,
  makeVolumetricLight,
} from '../vfx9.js';
import { loadOrganGLB, makeAcidFluidMat, makeGumWad } from './organs.js';

function loadTex(tl, url, rx, ry, srgb = false) {
  const t = tl.load(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeBadgeTex(title, sub, accent) {
  return canvasTex(560, 150, (g) => {
    g.clearRect(0, 0, 560, 150);
    g.fillStyle = 'rgba(8, 12, 20, 0.88)';
    g.beginPath(); g.roundRect(10, 10, 540, 130, 28); g.fill();
    g.lineWidth = 6; g.strokeStyle = accent; g.stroke();
    g.fillStyle = accent; g.font = '900 42px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(title, 280, 56);
    g.fillStyle = '#eef4ff'; g.font = '700 26px Inter';
    g.fillText(sub, 280, 106);
  });
}

/** Set 1: Cozy modern minimalist walnut study/kitchen (Chamfered Procedural Geometry + Micro-PBR + Volumetric Sunbeam + GPU Dust) */
export function makeRoomSet() {
  const root = new THREE.Group();
  root.name = 'ep32_room';
  const tl = new THREE.TextureLoader();
  const wCol = loadTex(tl, './assets/real3d/walnut_col.jpg', 1.8, 1.0, true);
  const wNrm = loadTex(tl, './assets/real3d/walnut_nrm.jpg', 1.8, 1.0, false);
  const wRgh = loadTex(tl, './assets/real3d/walnut_rough.jpg', 1.8, 1.0, false);
  const oCol = loadTex(tl, './assets/real3d/oak_col.jpg', 4, 4, true);
  const oNrm = loadTex(tl, './assets/real3d/oak_nrm.jpg', 4, 4, false);
  const oRgh = loadTex(tl, './assets/real3d/oak_rough.jpg', 4, 4, false);

  // Advanced PBR materials with micro-grain + slope-masked top polish
  const walnutMat = makeAdvancedPBRMat({
    map: wCol, normalMap: wNrm, roughnessMap: wRgh,
    roughness: 0.40, metalness: 0.04, clearcoat: 0.38, clearcoatRoughness: 0.18,
    microScale: 28.0, microRoughAmp: 0.06, slopeWetness: 0.14,
  });
  const floorMat = makeAdvancedPBRMat({
    map: oCol, normalMap: oNrm, roughnessMap: oRgh,
    color: 0xccb8a0, roughness: 0.56, metalness: 0.02, clearcoat: 0.22,
    microScale: 22.0, microRoughAmp: 0.05, slopeWetness: 0.10,
  });
  const plaster = makeAdvancedPBRMat({
    color: 0xdad2c6, roughness: 0.90, metalness: 0.0, clearcoat: 0.0,
    microScale: 34.0, microRoughAmp: 0.08, slopeWetness: 0.0,
  });
  const steelMat = makeAdvancedPBRMat({
    color: 0x1a1c20, roughness: 0.28, metalness: 0.90, clearcoat: 0.30,
    microScale: 40.0, microRoughAmp: 0.04, slopeWetness: 0.08,
  });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.name = 'room_floor';
  floor.userData.ground = true;

  const wall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.6, 0.18), plaster);
  wall.position.set(0, 2.3, -2.2); wall.receiveShadow = true;

  // GPU-instanced chamfered vertical walnut slats
  const slatField = makeGPUInstancedField({
    geometry: makeChamferBoxGeo(0.056, 3.6, 0.046, { bevel: 0.008, segs: 2 }),
    material: walnutMat,
    count: 22,
    swayAmp: 0,
    placeFn: (i) => ({ pos: [-1.25 + i * 0.118, 1.8, -2.07] }),
  });
  slatField.mesh.castShadow = true;
  slatField.mesh.receiveShadow = true;

  // Floating glowing "7 YEARS?!" myth alarm plaque cleanly inside upper frame
  const alarm = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.23),
    new THREE.MeshBasicMaterial({ map: makeBadgeTex('7 YEARS?!', 'STOMACH MYTH', '#ff4f6a'), transparent: true }),
  );
  alarm.position.set(0.08, 1.98, -0.35);
  alarm.userData.noOcclude = true;

  const packMat = makeAdvancedPBRMat({ color: 0xff5fa2, roughness: 0.24, clearcoat: 0.65 });
  const gumPack = new THREE.Mesh(makeChamferBoxGeo(0.18, 0.034, 0.12, { bevel: 0.006, segs: 2 }), packMat);
  gumPack.position.set(0.45, 0.78, 0.65);
  gumPack.castShadow = true;

  // ACTED HERO GUM WAD: moves from IK-gripping right hand -> mouth -> throat!
  const heroGum = makeGumWad({ scale: 0.22, motionBlurScale: 1.45 });
  heroGum.group.name = 'hero_hook_gum';
  heroGum.group.traverse((o) => { o.userData.noOcclude = true; });

  const throatRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.09, 0.012, 12, 32),
    new THREE.MeshBasicMaterial({ color: 0xff70a6, transparent: true, opacity: 0.0, side: THREE.DoubleSide }),
  );
  throatRing.rotation.x = Math.PI / 2;
  throatRing.position.set(0, 1.48, -0.22);
  throatRing.userData.noOcclude = true;

  // Procedural chamfered walnut table & brushed steel legs
  const table = new THREE.Mesh(makeChamferBoxGeo(2.3, 0.064, 0.72, { bevel: 0.012, segs: 3 }), walnutMat);
  table.position.set(0, 0.73, 0.72); table.castShadow = true; table.receiveShadow = true;
  const legGeo = makeChamferBoxGeo(0.056, 0.70, 0.58, { bevel: 0.008, segs: 2 });
  const lL = new THREE.Mesh(legGeo, steelMat); lL.position.set(-1.0, 0.35, 0.72); lL.castShadow = true;
  const lR = new THREE.Mesh(legGeo, steelMat); lR.position.set(1.0, 0.35, 0.72); lR.castShadow = true;

  // Volumetric morning sunbeam slanting warmly across the study + GPU-instanced floating dust motes!
  const sunBeam = makeVolumetricLight({
    origin: [-2.1, 3.3, 0.6],
    target: [0.35, 0.75, 0.15],
    rTop: 0.34,
    rBot: 1.35,
    color: '#ffe2a8',
    density: 0.095,
    anisotropyG: 0.52,
    seed: 4.1,
  });
  const dust = makeDustMotes({ count: 260, size: [3.4, 2.2, 2.6], center: [0, 1.45, 0.1], lampPos: [-1.4, 2.4, 0.4], seed: 32 });

  const key = new THREE.DirectionalLight(0xffe6c4, 2.35);
  key.position.set(-2.5, 3.8, 3.2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  const rim = new THREE.DirectionalLight(0x88ccff, 0.95); rim.position.set(2.5, 2.2, -1.8);
  const hemi = new THREE.HemisphereLight(0xfff1dd, 0x5c4c40, 0.52);

  root.add(floor, wall, slatField.mesh, alarm, table, lL, lR, gumPack, heroGum.group, throatRing, sunBeam.mesh, dust.mesh, key, rim, hemi);

  const gumWorldPos = new THREE.Vector3(0.14, 1.48, -0.05);

  function update(t) {
    sunBeam.update(t);
    dust.update(t);

    const showAlarm = t >= 1.15 && t < 5.0;
    alarm.visible = showAlarm;
    if (showAlarm) {
      const pop = smooth(clamp((t - 1.15) / 0.22, 0, 1));
      alarm.scale.setScalar((0.6 + pop * 0.4) * (1 + Math.sin(t * 11) * 0.045));
    }

    if (t < 0.72) {
      const p = smooth(clamp(t / 0.65, 0, 1));
      heroGum.group.visible = true;
      // Mouth sits at y = 1.60, z = -0.22 when host stands at z = -0.35!
      gumWorldPos.set(0.18 * (1 - p), 1.48 + p * 0.12, -0.02 - p * 0.19);
      heroGum.group.position.copy(gumWorldPos);
      heroGum.group.scale.setScalar(0.18 + (1 - p) * 0.05);
      throatRing.material.opacity = 0;
    } else if (t < 1.25) {
      const p = smooth(clamp((t - 0.72) / 0.48, 0, 1));
      heroGum.group.visible = p < 0.92;
      gumWorldPos.set(0, 1.60 - p * 0.30, -0.21 - p * 0.09);
      heroGum.group.position.copy(gumWorldPos);
      heroGum.group.scale.setScalar(Math.max(0.03, 0.18 * (1 - p * 0.75)));
      throatRing.material.opacity = Math.sin(p * Math.PI) * 0.9;
      throatRing.position.y = 1.56 - p * 0.28;
    } else {
      heroGum.group.visible = false;
      throatRing.material.opacity = 0;
    }
  }
  return { root, floor, heroGum: heroGum.group, gumWorldPos, update };
}

/** Set 2: REAL BodyParts3D Stomach + Dual-Lobe SSS + Planar Mirror Floor + Volumetric Spot + makeGhostShell! */
export function makeStomachGhostSet() {
  const root = new THREE.Group();
  root.name = 'stomach_ghost_set';
  root.add(makeStudioDome({ radius: 26, mode: 'dark', top: '#070e18', mid: '#122234', bot: '#04080f' }));

  // Real Planar Mirror Floor + faint CAD coordinate grid floating 4mm above it!
  const mirrorFloor = makePlanarReflector(new THREE.PlaneGeometry(14, 14), {
    color: '#08111c', reflectivity: 0.76, fresnelPower: 1.8, blurRadius: 1.2,
  });
  mirrorFloor.mesh.rotation.x = -Math.PI / 2;
  mirrorFloor.mesh.position.y = -0.82;
  root.add(mirrorFloor.mesh);
  root.add(makeStudioGrid({ size: 12, color: '#38dcff', opacity: 0.22, y: -0.815 }));

  const stomach = loadOrganGLB('./assets/real3d/stomach.glb', 'real_stomach', {
    targetSize: 1.72,
    matFactory: () => makeSubsurfaceMat({
      color: '#d66874', sssColor: '#ff4232', thickness: 0.85, wrap: 0.55, roughness: 0.28, clearcoat: 0.65,
    }),
  });
  root.add(stomach.group);

  let ghost = null;
  stomach.ready.then(() => {
    ghost = makeGhostShell(stomach.group, { wireColor: '#58f2ff', minOpacity: 0.14 });
  });

  const gum = makeGumWad({ scale: 0.95, motionBlurScale: 1.4 });
  gum.group.position.set(0, 0.25, 0.05);
  root.add(gum.group);

  // Overhead clinical volumetric spotlight cone!
  const spotCone = makeVolumetricLight({
    origin: [0.0, 2.7, 0.2],
    target: [0.0, -0.9, 0.0],
    rTop: 0.26,
    rBot: 1.45,
    color: '#7beeff',
    density: 0.085,
    anisotropyG: 0.45,
    seed: 9.2,
  });
  root.add(spotCone.mesh);

  const badgeMyth = new THREE.Mesh(
    new THREE.PlaneGeometry(1.12, 0.30),
    new THREE.MeshBasicMaterial({ map: makeBadgeTex('MYTH: STUCK 7 YEARS', 'COMPLETELY FAKE!', '#ff5c72'), transparent: true }),
  );
  badgeMyth.position.set(0, 1.15, 0.12);
  badgeMyth.userData.noOcclude = true;
  root.add(badgeMyth);

  const key = new THREE.DirectionalLight(0xffeedd, 2.45); key.position.set(2.5, 3.0, 3.2);
  const rim = new THREE.DirectionalLight(0x62e8ff, 1.85); rim.position.set(-2.5, 1.6, -2.2);
  const amb = new THREE.AmbientLight(0x1f3042, 0.68);
  root.add(key, rim, amb);

  function update(t) {
    mirrorFloor.setTimeTag(t);
    spotCone.update(t);
    stomach.group.rotation.y = Math.sin(t * 0.55) * 0.20;
    const gProg = smooth(clamp((t - 7.8) / 2.2, 0, 1));
    if (ghost) ghost.update(gProg);
    const drop = smooth(clamp((t - 4.74) / 8.8, 0, 1));
    const gy = 0.82 - drop * 1.15;
    const gx = Math.sin(drop * Math.PI * 1.8) * 0.14;
    gum.group.position.set(gx, gy, 0.14);
    gum.group.rotation.set(t * 2.1, t * 1.2, t * 0.7);
  }
  return { root, ready: stomach.ready, gum: gum.group, update };
}

/** Set 3: Macro Bubbling GLSL Acid Bath + GPU Particle Splash & Buoyant Sugar Fizz + Volumetric Caustic Beam! */
export function makeAcidBathSet() {
  const root = new THREE.Group();
  root.name = 'acid_bath_set';
  root.add(makeStudioDome({ radius: 26, mode: 'bio', top: '#08180a', mid: '#143010', bot: '#040c05' }));

  const acidMat = makeAcidFluidMat();
  const acidPool = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.55, 0.68, 64, 10), acidMat);
  acidPool.position.y = -0.58;
  acidPool.userData.noOcclude = true;
  root.add(acidPool);

  const gum = makeGumWad({ scale: 1.55, shield: true, motionBlurScale: 1.45 });
  gum.group.position.y = 0.08;
  root.add(gum.group);

  // GPU Particle Simulation #1: Physical Splash Burst at t = 14.90s (gravity + fluid drag + surface bounce!)
  const splashSim = makeParticleSim({
    count: 260,
    origin: [0, -0.08, 0.12],
    burstTime: 14.90,
    lifeSpan: 1.55,
    speedRange: [1.35, 3.10],
    spreadCone: 1.15,
    emitRadius: 0.22,
    gravity: [0, -3.2, 0],
    drag: 1.05,
    turbulence: 0.18,
    bounceY: -0.20,
    restitution: 0.52,
    sizeRange: [0.042, 0.092],
    colorStart: '#f4ff9e',
    colorEnd: '#98ff38',
    opacity: 0.96,
    seed: 303,
  });
  root.add(splashSim.mesh);

  // GPU Particle Simulation #2: Continuous Buoyant Sugar & Flavor Effervescent Fizz (positive upward buoyancy + vortex curl!)
  const fizzSim = makeParticleSim({
    count: 280,
    origin: [0, 0.05, 0.08],
    burstTime: null,
    lifeSpan: 2.2,
    speedRange: [0.35, 0.95],
    spreadCone: 1.40,
    emitRadius: 0.48,
    gravity: [0, 1.05, 0], // upward buoyancy!
    drag: 0.90,
    turbulence: 0.34,
    bounceY: -999,
    sizeRange: [0.028, 0.064],
    colorStart: '#ffe975',
    colorEnd: '#66f7ff',
    opacity: 0.92,
    seed: 404,
  });
  root.add(fizzSim.mesh);

  // Volumetric emerald caustic beam cutting through the acid mist
  const acidBeam = makeVolumetricLight({
    origin: [-0.4, 2.6, 0.3],
    target: [0.0, -0.5, 0.0],
    rTop: 0.28,
    rBot: 1.40,
    color: '#b8ff54',
    density: 0.09,
    anisotropyG: 0.50,
    seed: 12.4,
  });
  root.add(acidBeam.mesh);

  const splashMat = new THREE.MeshBasicMaterial({ color: 0xd9ff6b, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
  const splashRing = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.26, 44), splashMat);
  splashRing.rotation.x = -Math.PI / 2;
  splashRing.position.set(0, -0.22, 0);
  splashRing.userData.noOcclude = true;
  root.add(splashRing);

  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.22, 0.32),
    new THREE.MeshBasicMaterial({ map: makeBadgeTex('RUBBER BASE: IMMUNE', 'SUGAR MELTS · BASE STAYS', '#9ce835'), transparent: true }),
  );
  badge.position.set(0, 1.05, 0.1);
  badge.userData.noOcclude = true;
  root.add(badge);

  const key = new THREE.DirectionalLight(0xeef5d8, 2.25); key.position.set(2.0, 3.0, 2.5);
  const greenRim = new THREE.PointLight(0x9ce835, 6.4, 4.8, 1.6); greenRim.position.set(0, -0.1, 0.6);
  const backRim = new THREE.DirectionalLight(0x88ff44, 1.6); backRim.position.set(-1.8, 1.4, -2.4);
  const amb = new THREE.AmbientLight(0x1f3616, 0.70);
  root.add(key, greenRim, backRim, amb);

  function update(t) {
    acidMat.uniforms.uTime.value = t;
    splashSim.update(t);
    fizzSim.update(t);
    acidBeam.update(t);

    if (t < 14.9) {
      const p = clamp((t - 14.01) / 0.89, 0, 1);
      gum.group.position.set(0, 0.92 - p * p * 1.12, 0);
    } else {
      const dt = t - 14.9;
      const bounce = Math.exp(-dt * 2.2) * Math.sin(dt * 12) * 0.26;
      gum.group.position.set(0, 0.04 + bounce + Math.sin(t * 3.2) * 0.07, 0);
    }
    gum.group.rotation.set(Math.sin(t * 2.0) * 0.35, t * 1.1, Math.cos(t * 1.6) * 0.25);
    fizzSim.setOrigin(gum.group.position.x, gum.group.position.y, gum.group.position.z);

    const sdt = t - 14.9;
    if (sdt >= 0 && sdt < 1.1) {
      const sp = sdt / 1.1;
      splashRing.scale.setScalar(0.8 + sp * 4.5);
      splashMat.opacity = (1 - sp) * 0.92;
    } else {
      splashMat.opacity = 0;
    }

    const sh = smooth(clamp((t - 18.7) / 0.5, 0, 1));
    if (gum.shieldMesh) gum.shieldMesh.material.opacity = sh * (0.28 + 0.12 * Math.sin(t * 11));
  }
  return { root, gum: gum.group, update };
}

/** Set 4: Real BodyParts3D Intestines + Procedural Folded Mucosal Lumen + 220 GPU-Instanced Villi + SSS! */
export function makePeristalsisSet() {
  const root = new THREE.Group();
  root.name = 'peristalsis_set';
  root.add(makeStudioDome({ radius: 26, mode: 'bio', top: '#180c14', mid: '#301424', bot: '#0c050a' }));
  root.add(makeStudioGrid({ size: 12, color: '#ff70a6', opacity: 0.18, y: -1.1 }));

  const intestines = loadOrganGLB('./assets/real3d/intestines.glb', 'real_intestines', {
    targetSize: 2.05,
    matFactory: (_, idx) => makeSubsurfaceMat({
      color: idx % 2 === 0 ? '#d86d80' : '#c65a6e',
      sssColor: '#ff425c',
      thickness: 0.85,
      wrap: 0.55,
      roughness: 0.28,
      clearcoat: 0.62,
    }),
  });
  intestines.group.position.set(0, -0.02, -0.58);
  root.add(intestines.group);

  // Procedural FBM-displaced mucosal lumen cutaway cradle behind the peristalsis wave!
  const lumenGeo = makeOrganicLumenGeo({ length: 3.1, radius: 0.50, folds: 10, foldAmp: 0.042 });
  const lumenMat = makeSubsurfaceMat({
    color: '#b84862', sssColor: '#ff647f', thickness: 0.80, roughness: 0.26, clearcoat: 0.72, doubleSide: true,
  });
  const lumen = new THREE.Mesh(lumenGeo, lumenMat);
  lumen.position.set(0, -0.15, 0.56);
  root.add(lumen);

  // GPU-Instanced 220 swaying intestinal mucosal villi lining the cutaway tunnel (1 draw call!)
  const villiMat = makeSubsurfaceMat({ color: '#e57b93', sssColor: '#ffa3b8', thickness: 0.9, roughness: 0.30, clearcoat: 0.6 });
  const villiField = makeGPUInstancedField({
    geometry: new THREE.CapsuleGeometry(0.013, 0.055, 4, 8),
    material: villiMat,
    count: 220,
    swayAmp: 0.016,
    swayFreq: 3.1,
    placeFn: (i, rnd) => {
      const x = -1.42 + (i / 220) * 2.84 + (rnd() - 0.5) * 0.04;
      const ang = Math.PI * (0.55 + rnd() * 1.15); // line back & bottom interior wall
      const r = 0.44 + (rnd() - 0.5) * 0.03;
      const y = -0.15 + Math.cos(ang) * r;
      const z = 0.56 + Math.sin(ang) * r;
      return {
        pos: [x, y, z],
        rot: [0, 0, -ang + Math.PI],
        scale: 0.75 + rnd() * 0.5,
      };
    },
  });
  root.add(villiField.mesh);

  // Foreground translucent peristalsis muscle wave rings
  const rings = [];
  const ringMat = makeFresnelGlowMat({ baseColor: '#a83e5b', glowColor: '#ff8fb0', power: 2.0, glowStrength: 0.9, opacity: 0.58 });
  for (let i = 0; i < 7; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.048, 16, 36), ringMat);
    r.position.set(-1.35 + i * 0.45, -0.15, 0.62);
    r.rotation.y = Math.PI / 2;
    r.userData.motionBlurScale = 1.25;
    root.add(r);
    rings.push(r);
  }

  const gum = makeGumWad({ scale: 0.85, motionBlurScale: 1.45 });
  gum.group.position.set(-1.1, -0.15, 0.62);
  root.add(gum.group);

  const cornMat = makeAdvancedPBRMat({ color: 0xffd23f, roughness: 0.28, clearcoat: 0.55 });
  const seedMat = makeAdvancedPBRMat({ color: 0x3b2a1a, roughness: 0.42, clearcoat: 0.35 });
  const corn1 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), cornMat); corn1.scale.set(1.1, 0.8, 0.9);
  const corn2 = corn1.clone();
  const seed1 = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 10), seedMat);
  for (const m of [corn1, corn2, seed1]) m.userData.motionBlurScale = 1.35;
  root.add(corn1, corn2, seed1);

  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.24, 0.32),
    new THREE.MeshBasicMaterial({ map: makeBadgeTex('PERISTALSIS WAVES', 'OUT IN 1–3 DAYS', '#ff7fb2'), transparent: true }),
  );
  badge.position.set(0, 1.12, 0.25);
  badge.userData.noOcclude = true;
  root.add(badge);

  const key = new THREE.DirectionalLight(0xffeedd, 2.4); key.position.set(2.0, 3.0, 3.5);
  const rim = new THREE.DirectionalLight(0xff7fb2, 1.8); rim.position.set(-2.5, 1.5, -2.0);
  const amb = new THREE.AmbientLight(0x2d1822, 0.70);
  root.add(key, rim, amb);

  function update(t) {
    villiField.update(t);
    intestines.group.rotation.y = Math.sin(t * 0.45) * 0.18;
    const waveP = clamp((t - 28.4) / 8.8, 0, 1);
    const gx = -1.25 + waveP * 2.5;
    gum.group.position.set(gx, -0.15, 0.62);
    gum.group.rotation.set(t * 2.2, t * 1.4, 0);
    corn1.position.set(gx - 0.32, -0.06, 0.74);
    corn2.position.set(gx + 0.30, -0.24, 0.56);
    seed1.position.set(gx - 0.18, -0.26, 0.72);
    seed1.rotation.z = t * 1.6;

    rings.forEach((r) => {
      const dist = Math.abs(r.position.x - gx);
      const sq = dist < 0.45 ? 0.76 + (dist / 0.45) * 0.24 : 1.05;
      r.scale.set(sq, sq, 1.0);
    });
  }
  return { root, ready: intestines.ready, gum: gum.group, update };
}

/** Set 5: Rare Blockage Warning (Procedural Folded Lumen + Planar Mirror Floor + Advanced PBR Coins + makeExplodeRig!) */
export function makeBlockageSet() {
  const root = new THREE.Group();
  root.name = 'blockage_set';
  root.add(makeStudioDome({ radius: 26, mode: 'dark', top: '#1c080a', mid: '#3a1014', bot: '#0c0405' }));

  const mirrorFloor = makePlanarReflector(new THREE.PlaneGeometry(14, 14), {
    color: '#140608', reflectivity: 0.46, fresnelPower: 2.6, blurRadius: 1.6,
  });
  mirrorFloor.mesh.rotation.x = -Math.PI / 2;
  mirrorFloor.mesh.position.y = -0.91;
  root.add(mirrorFloor.mesh);
  root.add(makeStudioGrid({ size: 12, color: '#ff4f5a', opacity: 0.20, y: -0.905 }));

  const pipe = new THREE.Mesh(
    makeOrganicLumenGeo({ length: 2.0, radius: 0.66, folds: 7, foldAmp: 0.036 }),
    makeSubsurfaceMat({ color: '#c84858', sssColor: '#ff3048', thickness: 0.8, roughness: 0.30, doubleSide: true }),
  );
  root.add(pipe);

  const parts = [];
  const coinMat = makeAdvancedPBRMat({ color: 0xf4c542, metalness: 0.95, roughness: 0.18, clearcoat: 0.45 });
  for (let i = 0; i < 16; i++) {
    const isCoin = i % 3 === 0;
    const obj = isCoin
      ? new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.026, 24), coinMat)
      : makeGumWad({ scale: 0.72, motionBlurScale: 1.45 }).group;
    obj.userData.motionBlurScale = 1.45;
    obj.position.set(((i % 4) - 1.5) * 0.22, ((Math.floor(i / 4)) - 1.5) * 0.16, Math.sin(i * 1.7) * 0.16);
    obj.rotation.set(i * 0.7, i * 1.1, i * 0.4);
    root.add(obj);
    parts.push({ obj, dir: new THREE.Vector3(Math.cos(i * 1.3), Math.sin(i * 1.9), Math.cos(i * 0.8)), dist: 0.38 });
  }
  const explode = makeExplodeRig(parts, { stagger: 0.02 });

  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.26, 0.32),
    new THREE.MeshBasicMaterial({ map: makeBadgeTex('RARE BLOCKAGE', 'HABITUAL OVER-SWALLOWING', '#ff5260'), transparent: true }),
  );
  badge.position.set(0, 1.05, 0.15);
  badge.userData.noOcclude = true;
  root.add(badge);

  const key = new THREE.DirectionalLight(0xffcfb8, 2.6); key.position.set(2.0, 2.5, 3.0);
  const red = new THREE.PointLight(0xff3848, 8.0, 5.0, 1.6); red.position.set(0, 0.3, 1.0);
  root.add(key, red, new THREE.AmbientLight(0x3a1014, 0.7));

  function update(t) {
    mirrorFloor.setTimeTag(t);
    const p = smooth(clamp((t - 38.2) / 1.4, 0, 1)) * (1 - smooth(clamp((t - 41.2) / 1.2, 0, 1)));
    explode.update(p);
  }
  return { root, update };
}

/** Set 6: Safe Verdict — Planar Mirror Floor + Volumetric Emerald Cone + SSS Gum! */
export function makeSafeSet() {
  const root = new THREE.Group();
  root.name = 'safe_set';
  root.add(makeStudioDome({ radius: 26, mode: 'dark', top: '#041a16', mid: '#0a362c', bot: '#03100d' }));

  const mirrorFloor = makePlanarReflector(new THREE.PlaneGeometry(14, 14), {
    color: '#041511', reflectivity: 0.78, fresnelPower: 1.7, blurRadius: 1.2,
  });
  mirrorFloor.mesh.rotation.x = -Math.PI / 2;
  mirrorFloor.mesh.position.y = -0.62;
  root.add(mirrorFloor.mesh);
  root.add(makeStudioGrid({ size: 12, color: '#3effa8', opacity: 0.24, y: -0.615 }));

  const gum = makeGumWad({ scale: 1.45, motionBlurScale: 1.3 });
  root.add(gum.group);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.028, 16, 48),
    new THREE.MeshBasicMaterial({ color: 0x42ffaa }),
  );
  ring.userData.motionBlurScale = 1.2;
  root.add(ring);

  const safeBeam = makeVolumetricLight({
    origin: [0, 2.5, 0.1],
    target: [0, -0.78, 0],
    rTop: 0.24,
    rBot: 1.25,
    color: '#5effb8',
    density: 0.09,
    anisotropyG: 0.48,
    seed: 17.3,
  });
  root.add(safeBeam.mesh);

  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.22, 0.32),
    new THREE.MeshBasicMaterial({ map: makeBadgeTex('1 PIECE = HARMLESS ✓', 'OUT IN 1–3 DAYS', '#42ffaa'), transparent: true }),
  );
  badge.position.set(0, 1.02, 0.1);
  badge.userData.noOcclude = true;
  root.add(badge);

  const key = new THREE.DirectionalLight(0xeafff6, 2.4); key.position.set(2.0, 3.0, 3.0);
  const rim = new THREE.DirectionalLight(0x42ffaa, 1.9); rim.position.set(-2.0, 1.5, -2.0);
  root.add(key, rim, new THREE.AmbientLight(0x14382c, 0.72));

  function update(t) {
    mirrorFloor.setTimeTag(t);
    safeBeam.update(t);
    gum.group.rotation.y = (t - 43.6) * 1.1;
    gum.group.position.y = Math.sin(t * 2.4) * 0.08;
    ring.rotation.y = -t * 0.9;
  }
  return { root, update };
}
