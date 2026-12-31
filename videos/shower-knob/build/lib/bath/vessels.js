// Macro inside-the-skin blood-vessel cutaway — Episode 30 (shower-knob), Zack D.-upgraded (Rule 23).
// Combines Rules 20, 21 & 23:
//   - Seamless bio studio gradient dome (makeStudioDome) + 3-point high-contrast rim lighting
//   - Fresnel edge-glow translucent vessels (makeFresnelGlowMat) with tapered closed end caps
//   - Wet glossy organic SSS dermis layer (makeOrganicSSSMat) above vessels
//   - Live animated VASODILATION (hot: wide 1.52x crimson!) <-> VASOCONSTRICTION (cold: slammed 0.48x icy cyan!)
//   - 8 crisp glowing 3D pressure/flow arrows (makeFlowArrow) showing outward dilation, inward clamp & heart sprint!
//   - Split-plumbing twist mode (left vessel HOT crimson + outward arrows, right vessel COLD cyan + clamp arrows!)
//   - 60 GPU-instanced red blood cells kept strictly INSIDE each tube at every dilation radius
import * as THREE from 'three';
import { lerp, clamp } from '../core.js';
import { makeVaporPlume } from './cinematic.js';
import { makeStudioDome, makeFresnelGlowMat, makeOrganicSSSMat, makeFlowArrow } from '../zack.js';

export function makeVesselSet() {
  const root = new THREE.Group();
  root.name = 'vessel_set';

  // Seamless dark burgundy-to-indigo biological studio backdrop dome (rich lifted floor so zero dead black void!)
  root.add(makeStudioDome({ radius: 24, mode: 'bio', top: '#0e0a1a', mid: '#2d1224', bot: '#120b1e' }));

  // Wet glossy translucent dermis cross-section strip (subtle organic SSS sheen, glare-free!)
  const skinMat = makeOrganicSSSMat({
    color: '#c98672',
    sssColor: '#ff5238',
    sssStrength: 0.36,
    roughness: 0.56,
    clearcoat: 0.14,
    doubleSide: true,
  });
  skinMat.transparent = true;
  skinMat.opacity = 0.28;
  const skinPlane = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, 2.8), skinMat);
  skinPlane.position.y = 1.24;
  skinPlane.userData.noOcclude = true;
  root.add(skinPlane);

  // Subtle dermal glow strip marking the cross-section cut edge facing the camera
  const cutEdge = new THREE.Mesh(
    new THREE.BoxGeometry(5.62, 0.020, 0.020),
    new THREE.MeshBasicMaterial({ color: '#ffccb3', transparent: true, opacity: 0.50 }),
  );
  cutEdge.position.set(0, 1.17, 1.41);
  cutEdge.userData.noOcclude = true;
  root.add(cutEdge);

  // Two parallel hero blood-vessel tubes using signature Fresnel edge-glow shader!
  // Straight axis ensures scaling (1, s, s) keeps 100% of RBCs strictly INSIDE!
  const makeVesselMat = () => makeFresnelGlowMat({
    baseColor: '#c92a2a',
    glowColor: '#ff8e6e',
    power: 2.2,
    glowStrength: 1.25,
    opacity: 0.60,
    roughness: 0.24,
    transparent: true,
    doubleSide: true,
  });
  const vesselMatL = makeVesselMat();
  const vesselMatR = makeVesselMat();

  const makeTube = (zOff, mat) => {
    const pts = [
      new THREE.Vector3(-2.6, 0.0, 0.0),
      new THREE.Vector3(0.0, 0.0, 0.0),
      new THREE.Vector3(2.6, 0.0, 0.0),
    ];
    const c = new THREE.CatmullRomCurve3(pts);
    const grp = new THREE.Group();
    grp.position.set(0, 0, zOff);
    const body = new THREE.Mesh(new THREE.TubeGeometry(c, 52, 0.24, 26, false), mat);
    // Smooth tapered closed end caps (Rule 20: zero raw hollow tube ends!)
    const capGeo = new THREE.SphereGeometry(0.24, 20, 14);
    const capL = new THREE.Mesh(capGeo, mat);
    capL.position.set(-2.6, 0, 0); capL.scale.set(0.35, 1, 1);
    const capR = new THREE.Mesh(capGeo, mat);
    capR.position.set(2.6, 0, 0); capR.scale.set(0.35, 1, 1);
    body.userData.noOcclude = capL.userData.noOcclude = capR.userData.noOcclude = true;
    grp.add(body, capL, capR);
    root.add(grp);
    return { mesh: grp, curve: c, zOff, mat };
  };

  const vesselL = makeTube(-0.48, vesselMatL);
  const vesselR = makeTube(0.48, vesselMatR);

  // 60 GPU-instanced sculpted red blood cells (biconcave-style discs!)
  const rbcCount = 60;
  const rbcGeo = new THREE.CylinderGeometry(0.056, 0.056, 0.022, 18);
  const rbcMat = makeOrganicSSSMat({ color: '#e62a2a', sssColor: '#ff4838', sssStrength: 0.45, roughness: 0.22, clearcoat: 0.65 });
  const rbcs = new THREE.InstancedMesh(rbcGeo, rbcMat, rbcCount);
  rbcs.userData.noOcclude = true;
  root.add(rbcs);
  const d = new THREE.Object3D();

  // Glowing pulsing HEART CORE (Fresnel edge-glow shell!) at the right end
  const heartMat = makeFresnelGlowMat({
    baseColor: '#d91f42',
    glowColor: '#ff8a9e',
    power: 2.0,
    glowStrength: 1.45,
    opacity: 0.96,
    roughness: 0.22,
  });
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.34, 28, 22), heartMat);
  heart.position.set(2.38, 0.05, 0);
  heart.scale.set(1.0, 1.15, 0.92);
  heart.userData.noOcclude = true;
  root.add(heart);

  // Switch ring collars around each vessel (crisp glowing hot red <-> icy cyan!)
  const ringMatL = new THREE.MeshBasicMaterial({ color: '#ff4b2b' });
  const ringMatR = new THREE.MeshBasicMaterial({ color: '#ff4b2b' });
  const ringL = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.026, 12, 32), ringMatL);
  ringL.position.set(0, 0.02, -0.48); ringL.rotation.y = Math.PI / 2;
  const ringR = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.026, 12, 32), ringMatR);
  ringR.position.set(0, 0.02, 0.48); ringR.rotation.y = Math.PI / 2;
  ringL.userData.noOcclude = ringR.userData.noOcclude = true;
  root.add(ringL, ringR);

  // Signature Zack D. glowing 3D directional PRESSURE & FLOW ARROWS!
  // Pair per vessel (top & bottom radial arrows flip OUTWARD on hot, INWARD on cold!)
  const makePair = (xPos, zOff) => {
    const up = makeFlowArrow({ length: 0.28, radius: 0.018, color: '#ffffff', glow: 1.0 });
    const dn = makeFlowArrow({ length: 0.28, radius: 0.018, color: '#ffffff', glow: 1.0 });
    up.group.position.set(xPos, 0.42, zOff);
    dn.group.position.set(xPos, -0.42, zOff);
    dn.group.rotation.z = Math.PI;
    root.add(up.group, dn.group);
    return { up, dn, xPos, zOff };
  };
  const arrowsL = [makePair(-0.78, -0.48), makePair(0.72, -0.48)];
  const arrowsR = [makePair(-0.78, 0.48), makePair(0.72, 0.48)];

  // Horizontal sprint arrows rushing into the heart core during cold shock!
  const sprintArrows = [0, 1].map((idx) => {
    const a = makeFlowArrow({ length: 0.42, radius: 0.022, color: '#8aeaff', glow: 1.3 });
    a.group.rotation.z = -Math.PI / 2; // point +X toward the heart!
    a.group.position.set(0.95 + idx * 0.55, 0.62, 0.0);
    root.add(a.group);
    return a;
  });

  // Volumetric heat/frost mist plumes
  const mist = makeVaporPlume({ origin: [0, 0.1, 0], count: 10, rise: 0.9, radius: 0.42, color: '#ff8a48', opacity: 0.25, speed: 0.6 });
  root.add(mist.group);

  // High-contrast 3-point macro studio lighting (strong cool rim separation!)
  const key = new THREE.DirectionalLight('#fff2e6', 2.6);
  key.position.set(2.6, 3.8, 3.2);
  const rim = new THREE.DirectionalLight('#7ac8ff', 2.3);
  rim.position.set(-3.2, 2.2, -2.5);
  const hemi = new THREE.HemisphereLight('#b29cd8', '#140814', 0.38);
  const tempLight = new THREE.PointLight('#ff5522', 8.0, 7.5, 1.5);
  tempLight.position.set(0, 1.1, 1.6);
  root.add(key, rim, hemi, tempLight);

  const hotC = new THREE.Color('#e03b2d');
  const coldC = new THREE.Color('#2ebeff');
  const hotGlow = new THREE.Color('#ff9878');
  const coldGlow = new THREE.Color('#7ee8ff');

  function update(t, camera, { tempL = 0, tempR = 0, sprint = 0 }) {
    const cL = clamp(tempL, 0, 1);
    const cR = clamp(tempR, 0, 1);
    const sL = lerp(1.52, 0.48, cL);
    const sR = lerp(1.52, 0.48, cR);
    vesselL.mesh.scale.set(1, sL, sL);
    vesselR.mesh.scale.set(1, sR, sR);

    vesselMatL.color.copy(hotC).lerp(coldC, cL);
    vesselMatL.userData.fresnel.uGlowCol.value.copy(hotGlow).lerp(coldGlow, cL);
    vesselMatR.color.copy(hotC).lerp(coldC, cR);
    vesselMatR.userData.fresnel.uGlowCol.value.copy(hotGlow).lerp(coldGlow, cR);

    ringL.scale.setScalar(sL);
    ringR.scale.setScalar(sR);
    ringMatL.color.copy(hotC).lerp(coldC, cL);
    ringMatR.color.copy(hotC).lerp(coldC, cR);

    skinMat.color.set('#d9937e').lerp(new THREE.Color('#a4d8ff'), (cL + cR) * 0.45);
    tempLight.color.set('#ff622b').lerp(new THREE.Color('#2ec5ff'), (cL + cR) * 0.5);

    // Update radial pressure arrows: HOT = point OUT (expanding!), COLD = point IN (clamping shut!)
    const updatePairs = (pairs, tempVal) => {
      const rSurf = lerp(0.42, 0.19, tempVal);
      const isCold = tempVal > 0.5;
      const arrCol = isCold ? '#9eefff' : '#ffcf99';
      pairs.forEach((p, idx) => {
        p.up.group.position.set(p.xPos, rSurf + (isCold ? 0.36 : 0.04), p.zOff);
        p.up.group.rotation.z = isCold ? Math.PI : 0;
        p.dn.group.position.set(p.xPos, -(rSurf + (isCold ? 0.36 : 0.04)), p.zOff);
        p.dn.group.rotation.z = isCold ? 0 : Math.PI;
        p.up.group.userData.mat.color.set(arrCol);
        p.dn.group.userData.mat.color.set(arrCol);
        p.up.update(t, { active: 0.92, pulse: 0.10, travel: 0.075, speed: isCold ? 4.4 : 2.6, phase: idx * 1.2 });
        p.dn.update(t, { active: 0.92, pulse: 0.10, travel: 0.075, speed: isCold ? 4.4 : 2.6, phase: idx * 1.2 });
      });
    };
    updatePairs(arrowsL, cL);
    updatePairs(arrowsR, cR);

    sprintArrows.forEach((a, i) => {
      a.group.position.x = 0.72 + ((t * 1.4 + i * 0.5) % 1.0) * 1.25;
      a.update(t, { active: sprint, pulse: 0.12, travel: 0.05, speed: 5.0, phase: i });
    });

    // Heart pulses harder & faster during cold-shock sprint!
    const bpm = lerp(1.2, 2.9, sprint);
    const pulse = 1 + 0.16 * Math.pow(Math.max(0, Math.sin(t * bpm * Math.PI)), 4);
    heart.scale.set(pulse, pulse * 1.12, pulse * 0.92);
    heartMat.userData.fresnel.uGlowStr.value = lerp(1.25, 2.1, sprint);

    // 60 GPU-instanced RBCs strictly INSIDE each tube at EVERY radius
    const spdL = lerp(0.10, 0.46, cL + sprint * 0.35);
    const spdR = lerp(0.10, 0.46, cR + sprint * 0.35);
    for (let i = 0; i < rbcCount; i++) {
      const isL = i < rbcCount / 2;
      const idx = isL ? i : i - rbcCount / 2;
      const v = isL ? vesselL : vesselR;
      const s = isL ? sL : sR;
      const spd = isL ? spdL : spdR;
      const u = (idx / (rbcCount / 2) + t * spd) % 1.0;
      const p = v.curve.getPointAt(u);
      const radMax = 0.08 * s;
      d.position.set(p.x, Math.sin(t * 3 + i) * radMax * 0.45, v.zOff + Math.cos(t * 2.5 + i) * radMax * 0.45);
      d.rotation.set(t * 1.4 + i, t * 2.1, Math.PI / 2);
      d.scale.setScalar(lerp(0.95, 0.62, isL ? cL : cR));
      d.updateMatrix();
      rbcs.setMatrixAt(i, d.matrix);
    }
    rbcs.instanceMatrix.needsUpdate = true;

    mist.update(t, camera, 0.72 + sprint * 0.45);
  }

  return { root, update };
}
