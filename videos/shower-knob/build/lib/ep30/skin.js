// S4: TRUE 4-layer anatomical skin cutaway (epidermis + tapered hair shafts + dermis + yellow fat globules)
//     with curved branching organic capillary tree (NO straight PVC pipes!), swinging microscopic valve "doors",
//     60 GPU-instanced RBCs, neural cyan impulse lightning & clean non-overlapping pressure arrows!
// S5: Dedicated striated bicep/skeletal muscle fiber bundle that visibly STRETCHES & DROOPS ("go floppy")
//     as shimmering warm amber heat waves peel upward!
import * as THREE from 'three';
import { lerp, clamp, mulberry, smooth, ramp } from '../core.js';
import { makeStudioDome, makeFresnelGlowMat, makeOrganicSSSMat, makeFlowArrow } from '../zack.js';
import { makeVaporPlume } from '../cinematic.js';

export function makeSkinCutaway() {
  const root = new THREE.Group();
  root.name = 'skin_cutaway';

  // Clean bio-medical studio backdrop (Zack D. clarity, lifted floor so zero dead black void)
  root.add(makeStudioDome({ radius: 26, mode: 'bio', top: '#0c1020', mid: '#2c1424', bot: '#120a18' }));

  const W = 3.2, D = 1.5;

  // LAYER 1: Epidermis (top curved peach/brown skin slab with subtle slope-masked frost/wetness!)
  const epiMat = makeOrganicSSSMat({ color: '#d89b7e', sssColor: '#ff6e52', sssStrength: 0.34, roughness: 0.52, clearcoat: 0.16 });
  const epiGeo = new THREE.BoxGeometry(W, 0.20, D, 24, 1, 12);
  const ep = epiGeo.attributes.position;
  for (let i = 0; i < ep.count; i++) {
    const x = ep.getX(i), z = ep.getZ(i);
    ep.setY(i, ep.getY(i) + Math.sin(x * 3.1) * 0.015 + Math.cos(z * 4.2) * 0.012);
  }
  epiGeo.computeVertexNormals();
  const epi = new THREE.Mesh(epiGeo, epiMat);
  epi.position.set(0, 0.78, 0);
  epi.receiveShadow = epi.castShadow = true;
  root.add(epi);

  // Subtle glowing cutaway border rim
  const rimLine = new THREE.Mesh(
    new THREE.BoxGeometry(W + 0.02, 0.018, 0.018),
    new THREE.MeshBasicMaterial({ color: '#ffd9c2', transparent: true, opacity: 0.55 }),
  );
  rimLine.position.set(0, 0.68, D / 2 + 0.008);
  root.add(rimLine);

  // 14 tapered dark hair shafts emerging out of the skin top + curving follicles inside!
  const r = mulberry(42);
  const hairMat = new THREE.MeshStandardMaterial({ color: '#1b1410', roughness: 0.62 });
  for (let i = 0; i < 14; i++) {
    const hx = -1.28 + i * 0.195 + (r() - 0.5) * 0.08;
    const hz = (r() - 0.5) * 0.92;
    const lean = (r() - 0.3) * 0.28;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.017, 0.58, 8), hairMat);
    shaft.position.set(hx + lean * 0.3, 1.05, hz);
    shaft.rotation.z = -lean;
    root.add(shaft);
    // Follicle bulb descending into dermis
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, 0.34, 8), hairMat);
    bulb.position.set(hx, 0.56, hz);
    root.add(bulb);
  }

  // LAYER 2: Translucent Dermis bed behind vessels (gives real depth instead of empty void!)
  const dermisMat = new THREE.MeshStandardMaterial({ color: '#9c4347', roughness: 0.64, transparent: true, opacity: 0.42 });
  const dermisBack = new THREE.Mesh(new THREE.BoxGeometry(W, 1.12, 0.52), dermisMat);
  dermisBack.position.set(0, 0.12, -0.46);
  root.add(dermisBack);

  // LAYER 3: Subcutaneous yellow adipose FAT globules (instanced sculpted cells at bottom!)
  const fatMat = makeOrganicSSSMat({ color: '#e8b94d', sssColor: '#ffcf54', sssStrength: 0.35, roughness: 0.44, clearcoat: 0.25 });
  const fatGeo = new THREE.SphereGeometry(0.11, 14, 10);
  const fatCount = 54;
  const fat = new THREE.InstancedMesh(fatGeo, fatMat, fatCount);
  const fd = new THREE.Object3D();
  for (let i = 0; i < fatCount; i++) {
    const x = -1.42 + (i % 18) * 0.168 + (r() - 0.5) * 0.06;
    const row = Math.floor(i / 18);
    const y = -0.62 - row * 0.13 + (r() - 0.5) * 0.05;
    const z = (r() - 0.5) * 1.08;
    fd.position.set(x, y, z);
    fd.scale.set(1.1 + r() * 0.45, 0.72 + r() * 0.25, 0.9 + r() * 0.35);
    fd.updateMatrix();
    fat.setMatrixAt(i, fd.matrix);
  }
  fat.instanceMatrix.needsUpdate = true;
  root.add(fat);

  // LAYER 4: CURVED, BRANCHING ORGANIC CAPILLARY TREE (zero rigid straight PVC pipes!)
  const makeVMat = () => makeFresnelGlowMat({
    baseColor: '#d92828', glowColor: '#ff967a', power: 2.2, glowStrength: 1.15,
    opacity: 0.72, roughness: 0.24, transparent: true, doubleSide: true,
  });
  const vMat = makeVMat();

  const mainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.65, -0.05, 0.12),
    new THREE.Vector3(-0.90, 0.08, 0.22),
    new THREE.Vector3(-0.15, -0.10, 0.18),
    new THREE.Vector3(0.65, 0.10, 0.24),
    new THREE.Vector3(1.65, -0.04, 0.10),
  ]);
  const branchA = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.88, 0.08, 0.22),
    new THREE.Vector3(-0.62, 0.34, 0.26),
    new THREE.Vector3(-0.34, 0.58, 0.22),
  ]);
  const branchB = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.05, -0.06, 0.18),
    new THREE.Vector3(0.18, 0.28, 0.25),
    new THREE.Vector3(0.42, 0.58, 0.20),
  ]);
  const branchC = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.75, 0.08, 0.24),
    new THREE.Vector3(0.95, 0.36, 0.22),
    new THREE.Vector3(1.18, 0.58, 0.18),
  ]);

  const vesselGrp = new THREE.Group();
  const mainMesh = new THREE.Mesh(new THREE.TubeGeometry(mainCurve, 64, 0.16, 22, false), vMat);
  const bMeshA = new THREE.Mesh(new THREE.TubeGeometry(branchA, 28, 0.072, 16, false), vMat);
  const bMeshB = new THREE.Mesh(new THREE.TubeGeometry(branchB, 28, 0.078, 16, false), vMat);
  const bMeshC = new THREE.Mesh(new THREE.TubeGeometry(branchC, 28, 0.070, 16, false), vMat);
  vesselGrp.add(mainMesh, bMeshA, bMeshB, bMeshC);
  root.add(vesselGrp);

  // MICROSCOPIC SWINGING "DOOR" VALVES (physically open WIDE on HOT, SLAM SHUT on COLD!)
  const doorMat = new THREE.MeshStandardMaterial({ color: '#ffd9b3', metalness: 0.25, roughness: 0.32 });
  const doorLPiv = new THREE.Group(); doorLPiv.position.set(-0.30, -0.02, 0.32);
  const doorRPiv = new THREE.Group(); doorRPiv.position.set(0.06, -0.02, 0.32);
  const leafL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.028), doorMat); leafL.position.x = 0.08;
  const leafR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.028), doorMat); leafR.position.x = -0.08;
  doorLPiv.add(leafL); doorRPiv.add(leafR);
  root.add(doorLPiv, doorRPiv);

  // 48 GPU-instanced RBCs riding STRICTLY along mainCurve + branches
  const rbcGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.016, 14);
  const rbcMat = makeOrganicSSSMat({ color: '#ea2a2a', sssColor: '#ff5240', sssStrength: 0.45, roughness: 0.22 });
  const rbcs = new THREE.InstancedMesh(rbcGeo, rbcMat, 48);
  root.add(rbcs);
  const cd = new THREE.Object3D();

  // Separate CLEAN arrow sets (ZERO mid-transition overlap glitch — hotArrows & coldArrows are NEVER visible simultaneously!)
  const hotArrows = [-0.72, -0.05, 0.62].map((x) => {
    const a = makeFlowArrow({ length: 0.30, radius: 0.018, color: '#ffcf8a', glow: 1.0 });
    a.group.position.set(x, 0.24, 0.46);
    root.add(a.group);
    return a;
  });
  const coldArrows = [-0.62, 0.20, 0.85].map((x) => {
    const a = makeFlowArrow({ length: 0.30, radius: 0.018, color: '#7de8ff', glow: 1.1 });
    a.group.rotation.z = Math.PI; // point DOWN into skin vessels squeezing shut!
    a.group.position.set(x, 0.56, 0.46);
    root.add(a.group);
    return a;
  });

  // Cyan neural bolt firing down from top on FREEZING COLD!
  const boltPts = [
    new THREE.Vector3(0.0, 1.55, 0.32),
    new THREE.Vector3(-0.12, 1.25, 0.32),
    new THREE.Vector3(0.08, 0.96, 0.32),
    new THREE.Vector3(-0.04, 0.62, 0.32),
  ];
  const boltMat = new THREE.MeshBasicMaterial({ color: '#8aeaff', transparent: true, opacity: 0 });
  const bolt = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(boltPts), 24, 0.022, 8, false), boltMat);
  root.add(bolt);

  // Soft heat/frost mist rising from skin surface
  const heatMist = makeVaporPlume({ origin: [0, 0.88, 0.1], count: 10, rise: 0.72, radius: 0.48, color: '#ffa466', opacity: 0.28, speed: 0.65 });
  root.add(heatMist.group);

  // Crisp 3-point lighting
  const key = new THREE.DirectionalLight('#fff2e4', 2.5); key.position.set(2.4, 3.6, 3.2);
  const rim = new THREE.DirectionalLight('#8acfff', 2.0); rim.position.set(-2.6, 2.2, -2.0);
  const hemi = new THREE.HemisphereLight('#c4a8d6', '#241418', 0.42);
  root.add(key, rim, hemi);

  const hotC = new THREE.Color('#df2e26');
  const coldC = new THREE.Color('#27b8ff');
  const hotG = new THREE.Color('#ff9674');
  const coldG = new THREE.Color('#80ecff');

  function update(t, camera, { cold = 0.0, brainFlash = 0.0, heat = 1.0 } = {}) {
    const k = clamp(cold, 0, 1);
    const sc = lerp(1.38, 0.56, k);
    mainMesh.scale.set(1, sc, sc);
    bMeshA.scale.set(1, sc, sc); bMeshB.scale.set(1, sc, sc); bMeshC.scale.set(1, sc, sc);

    vMat.color.copy(hotC).lerp(coldC, k);
    vMat.userData.fresnel.uGlowCol.value.copy(hotG).lerp(coldG, k);
    epiMat.color.set('#d89b7e').lerp(new THREE.Color('#a4cbe8'), k * 0.65);

    // Doors physically SWING OPEN (hot) or SLAM SHUT (cold)!
    const doorAng = lerp(1.22, 0.0, smooth(k));
    doorLPiv.rotation.y = -doorAng;
    doorRPiv.rotation.y = doorAng;
    doorMat.color.set('#ffd9b3').lerp(new THREE.Color('#9ceaff'), k);

    // STRICTLY mutually exclusive arrow visibility -> ZERO double-headed arrow glitch!
    const hotOn = k < 0.35 ? 1.0 : 0.0;
    const coldOn = k > 0.65 ? 1.0 : 0.0;
    hotArrows.forEach((a, i) => a.update(t, { active: hotOn, pulse: 0.1, travel: 0.06, speed: 3.0, phase: i }));
    coldArrows.forEach((a, i) => a.update(t, { active: coldOn, pulse: 0.1, travel: 0.06, speed: 4.5, phase: i }));

    bolt.visible = brainFlash > 0.02;
    boltMat.opacity = clamp(brainFlash, 0, 1) * 0.95;

    // RBCs flow strictly inside curves
    const spd = lerp(0.18, 0.52, k);
    for (let i = 0; i < 48; i++) {
      const curve = i < 30 ? mainCurve : i < 36 ? branchA : i < 42 ? branchB : branchC;
      const u = ((i * 0.17) + t * spd) % 1.0;
      const p = curve.getPointAt(u);
      cd.position.set(p.x, p.y * sc + (i % 3 - 1) * 0.02 * sc, p.z + (i % 2 - 0.5) * 0.03 * sc);
      cd.rotation.set(t * 2 + i, t * 1.4, Math.PI / 2);
      cd.scale.setScalar(lerp(1.0, 0.65, k));
      cd.updateMatrix();
      rbcs.setMatrixAt(i, cd.matrix);
    }
    rbcs.instanceMatrix.needsUpdate = true;

    heatMist.update(t, camera, clamp(heat, 0, 1) * (1 - k));
  }

  return { root, update };
}

/** S5: Striated muscle fiber bundle that visibly STRETCHES & DROOPS ("your muscles go floppy") as heat rises out! */
export function makeMuscleSet() {
  const root = new THREE.Group();
  root.name = 'muscle_set';
  root.add(makeStudioDome({ radius: 24, mode: 'bio', top: '#180d14', mid: '#3a1a1c', bot: '#12080c' }));

  const fiberMat = makeOrganicSSSMat({ color: '#c43b3b', sssColor: '#ff7050', sssStrength: 0.42, roughness: 0.34, clearcoat: 0.38 });
  const tendonMat = new THREE.MeshStandardMaterial({ color: '#e6dccf', roughness: 0.56 });

  // Bone anchor bars left/right
  const boneL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.35, 16), tendonMat);
  boneL.position.set(-1.35, 0, 0);
  const boneR = boneL.clone(); boneR.position.x = 1.35;
  root.add(boneL, boneR);

  // 11 sculpted striated muscle fiber strands curving between bones — droop visibly when `floppy` rises!
  const fibers = [];
  for (let i = 0; i < 11; i++) {
    const fy = -0.32 + (i % 5) * 0.16;
    const fz = (Math.floor(i / 5) - 1) * 0.18;
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.32, fy * 0.5, fz * 0.5),
      new THREE.Vector3(0, fy, fz),
      new THREE.Vector3(1.32, fy * 0.5, fz * 0.5),
    ]), 28, 0.088, 14, false);
    const m = new THREE.Mesh(geo, fiberMat);
    root.add(m);
    fibers.push({ m, fy, fz });
  }

  // Rising glowing amber heat arrows peeling upward off the relaxed muscle!
  const heatArrows = [-0.75, 0.0, 0.75].map((x) => {
    const a = makeFlowArrow({ length: 0.45, radius: 0.022, color: '#ffb866', glow: 1.1 });
    a.group.position.set(x, 0.45, 0.25);
    root.add(a.group);
    return a;
  });

  const mist = makeVaporPlume({ origin: [0, 0.35, 0], count: 12, rise: 1.15, radius: 0.55, color: '#ff9e55', opacity: 0.32, speed: 0.72 });
  root.add(mist.group);

  const key = new THREE.DirectionalLight('#fff0de', 2.6); key.position.set(2.2, 3.2, 3.0);
  const rim = new THREE.DirectionalLight('#ff9a68', 1.8); rim.position.set(-2.5, 1.8, -1.8);
  const hemi = new THREE.HemisphereLight('#ffd8c0', '#2b1214', 0.42);
  root.add(key, rim, hemi);

  function update(t, camera, { floppy = 0.0 } = {}) {
    const k = clamp(floppy, 0, 1);
    const wobble = Math.sin(t * 4.2) * 0.04 * k;
    fibers.forEach(({ m, fy, fz }, i) => {
      // Physically sag/droop downward and elongate slightly when relaxed ("floppy"!)
      m.position.y = -k * (0.28 + (i % 3) * 0.08) + wobble * Math.cos(i);
      m.scale.set(1.0 + k * 0.04, 1.0 - k * 0.16, 1.0 + k * 0.08);
      m.rotation.x = k * 0.15 * Math.sin(t * 3 + i);
      void fy; void fz;
    });
    heatArrows.forEach((a, i) => a.update(t, { active: 0.35 + k * 0.65, pulse: 0.12, travel: 0.10, speed: 2.8, phase: i * 1.1 }));
    mist.update(t, camera, 0.4 + k * 0.9);
  }

  return { root, update };
}
