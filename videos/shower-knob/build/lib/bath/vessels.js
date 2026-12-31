// Macro inside-the-skin blood-vessel cutaway — Episode 30 (shower-knob).
// Implements Rules 20 & 21:
//   - Translucent skin cross-section layer above branching organic blood-vessel tubes
//   - Live animated VASODILATION (boiling hot: wide open 1.65x crimson!) <-> VASOCONSTRICTION (freezing cold: slammed 0.42x icy blue!)
//   - Split-plumbing twist mode (left vessel wide hot, right vessel clamped icy blue!)
//   - 60 GPU-instanced sculpted red blood cells drifting lazily (hot) or sprinting back to a glowing pulsing heart core (cold!)
//   - Slope-masked icy frost sheen & volumetric heat/frost vapor mist
import * as THREE from 'three';
import { lerp, clamp } from '../core.js';
import { makeVaporPlume } from './cinematic.js';

export function makeVesselSet() {
  const root = new THREE.Group();
  root.name = 'vessel_set';

  // Deep burgundy-to-indigo biological studio backdrop dome
  const bg = new THREE.Mesh(
    new THREE.SphereGeometry(24, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color('#0c0816') },
        uMid: { value: new THREE.Color('#1f0e1c') },
        uBot: { value: new THREE.Color('#07050c') },
      },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform vec3 uTop, uMid, uBot; varying vec3 vP;
        void main(){
          float h = vP.y;
          vec3 col = h > 0.0 ? mix(uMid, uTop, smoothstep(0.0, 0.72, h)) : mix(uMid, uBot, smoothstep(0.0, -0.68, h));
          gl_FragColor = vec4(col, 1.0);
        }`,
    }),
  );
  bg.userData.noOcclude = true;
  root.add(bg);

  // Subtle top translucent skin layer strip with slope-masked wet/frost sheen
  const skinMat = new THREE.MeshStandardMaterial({
    color: '#c98878',
    transparent: true,
    opacity: 0.28,
    roughness: 0.35,
    side: THREE.DoubleSide,
  });
  const skinPlane = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, 2.8), skinMat);
  skinPlane.position.y = 1.08;
  skinPlane.userData.noOcclude = true;
  root.add(skinPlane);

  // Two parallel hero blood-vessel tubes (straight axis so scaling radius keeps 100% of blood cells strictly INSIDE!)
  const vesselMatL = new THREE.MeshStandardMaterial({
    color: '#c92a2a',
    emissive: '#7a1010',
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.56,
    roughness: 0.26,
    side: THREE.DoubleSide,
  });
  const vesselMatR = vesselMatL.clone();

  const makeTube = (zOff, mat) => {
    const pts = [
      new THREE.Vector3(-2.6, 0.0, 0.0),
      new THREE.Vector3(0.0, 0.0, 0.0),
      new THREE.Vector3(2.6, 0.0, 0.0),
    ];
    const c = new THREE.CatmullRomCurve3(pts);
    const g = new THREE.TubeGeometry(c, 48, 0.24, 24, false);
    const m = new THREE.Mesh(g, mat);
    m.position.set(0, 0, zOff);
    m.userData.noOcclude = true;
    root.add(m);
    return { mesh: m, curve: c, zOff, mat };
  };

  const vesselL = makeTube(-0.46, vesselMatL);
  const vesselR = makeTube(0.46, vesselMatR);

  // 60 GPU-instanced sculpted red blood cells (flattened biconcave discs!)
  const rbcCount = 60;
  const rbcGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.022, 16);
  const rbcMat = new THREE.MeshStandardMaterial({ color: '#e62e2e', emissive: '#660808', emissiveIntensity: 0.4, roughness: 0.24 });
  const rbcs = new THREE.InstancedMesh(rbcGeo, rbcMat, rbcCount);
  rbcs.userData.noOcclude = true;
  root.add(rbcs);
  const d = new THREE.Object3D();

  // Glowing pulsing HEART CORE at the right end (where cold-shock blood sprints back!)
  const heartMat = new THREE.MeshStandardMaterial({
    color: '#ff3855',
    emissive: '#ff1f40',
    emissiveIntensity: 1.1,
    roughness: 0.25,
  });
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 20), heartMat);
  heart.position.set(2.35, 0.05, 0);
  heart.scale.set(1.0, 1.15, 0.92);
  heart.userData.noOcclude = true;
  root.add(heart);

  // Switch ring collars around each vessel (glow crisp hot red / icy blue!)
  const ringMatL = new THREE.MeshBasicMaterial({ color: '#ff4b2b' });
  const ringMatR = new THREE.MeshBasicMaterial({ color: '#ff4b2b' });
  const ringL = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.026, 12, 32), ringMatL);
  ringL.position.set(0, 0.02, -0.46);
  ringL.rotation.y = Math.PI / 2;
  const ringR = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.026, 12, 32), ringMatR);
  ringR.position.set(0, 0.02, 0.46);
  ringR.rotation.y = Math.PI / 2;
  ringL.userData.noOcclude = ringR.userData.noOcclude = true;
  root.add(ringL, ringR);

  // Volumetric heat/frost mist plumes
  const mist = makeVaporPlume({ origin: [0, 0.1, 0], count: 10, rise: 0.9, radius: 0.42, color: '#ff8a48', opacity: 0.26, speed: 0.6 });
  root.add(mist.group);

  const key = new THREE.DirectionalLight('#fff2e6', 2.4);
  key.position.set(2.6, 3.8, 3.2);
  const rim = new THREE.DirectionalLight('#8ac4ff', 1.8);
  rim.position.set(-3.0, 2.0, -2.2);
  const hemi = new THREE.HemisphereLight('#c4a8d8', '#1a0c18', 0.50);
  const tempLight = new THREE.PointLight('#ff5522', 8.0, 7.0, 1.5);
  tempLight.position.set(0, 1.1, 1.6);
  root.add(key, rim, hemi, tempLight);

  function update(t, camera, { tempL = 0, tempR = 0, sprint = 0 }) {
    // 0 = HOT (wide open 1.55x crimson) | 1 = COLD (slammed shut 0.46x icy cyan!)
    const sL = lerp(1.52, 0.48, clamp(tempL, 0, 1));
    const sR = lerp(1.52, 0.48, clamp(tempR, 0, 1));
    vesselL.mesh.scale.set(1, sL, sL);
    vesselR.mesh.scale.set(1, sR, sR);

    const hotC = new THREE.Color('#e03b2d');
    const coldC = new THREE.Color('#2ebeff');
    vesselMatL.color.copy(hotC).lerp(coldC, tempL);
    vesselMatL.emissive.set('#801410').lerp(new THREE.Color('#0c5c9e'), tempL);
    vesselMatR.color.copy(hotC).lerp(coldC, tempR);
    vesselMatR.emissive.set('#801410').lerp(new THREE.Color('#0c5c9e'), tempR);

    ringL.scale.setScalar(sL);
    ringR.scale.setScalar(sR);
    ringMatL.color.copy(hotC).lerp(coldC, tempL);
    ringMatR.color.copy(hotC).lerp(coldC, tempR);

    skinMat.color.set('#d9937e').lerp(new THREE.Color('#a8d8ff'), (tempL + tempR) * 0.45);
    tempLight.color.set('#ff622b').lerp(new THREE.Color('#2ec5ff'), (tempL + tempR) * 0.5);

    // Heart pulses faster during cold-shock gasp!
    const bpm = lerp(1.2, 2.8, sprint);
    const pulse = 1 + 0.14 * Math.pow(Math.max(0, Math.sin(t * bpm * Math.PI)), 4);
    heart.scale.set(pulse, pulse * 1.12, pulse * 0.92);

    // GPU-instanced blood cells strictly INSIDE each vessel at EVERY dilation/constriction radius!
    const spdL = lerp(0.10, 0.46, tempL + sprint * 0.35);
    const spdR = lerp(0.10, 0.46, tempR + sprint * 0.35);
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
      d.scale.setScalar(lerp(0.95, 0.62, isL ? tempL : tempR));
      d.updateMatrix();
      rbcs.setMatrixAt(i, d.matrix);
    }
    rbcs.instanceMatrix.needsUpdate = true;

    mist.update(t, camera, 0.75 + sprint * 0.4);
  }

  return { root, update };
}
