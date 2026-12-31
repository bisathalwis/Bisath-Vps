// Set 3: Twin Anatomical Hand Stage (REAL BodyParts3D left & right skeletal hands!)
// LEFT hand: electric amber/gold glow, flexing & pulsing ("2x/DAY · 43,800+ CRACKS")
// RIGHT hand: calm surgical teal inside a frosted museum glass bell jar ("CONTROL · 0 CRACKS")
import * as THREE from 'three';
import { clamp, canvasTex, smooth } from '../core.js';
import { makeStudioDome, makeFresnelGlowMat } from '../zack.js';
import { makeBonePBRMat } from './xray.js';

function makeBadgeTex(title, sub, accent) {
  return canvasTex(512, 160, (g) => {
    g.clearRect(0, 0, 512, 160);
    g.fillStyle = 'rgba(10, 14, 22, 0.86)';
    g.beginPath(); g.roundRect(12, 12, 488, 136, 28); g.fill();
    g.lineWidth = 6; g.strokeStyle = accent; g.stroke();
    g.fillStyle = accent;
    g.font = '900 44px Inter';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(title, 256, 62);
    g.fillStyle = '#eef4ff';
    g.font = '700 28px Inter';
    g.fillText(sub, 256, 112);
  });
}

export function makeHandsStageSet(anatomy) {
  const root = new THREE.Group();
  root.name = 'hands_stage_set';
  root.add(makeStudioDome({ radius: 26, mode: 'dark', top: '#08101c', mid: '#142030', bot: '#06090f' }));

  const darkSlate = new THREE.MeshStandardMaterial({ color: 0x161b24, roughness: 0.34, metalness: 0.55 });
  const brassRing = new THREE.MeshStandardMaterial({ color: 0xd4a654, roughness: 0.24, metalness: 0.9 });
  const tealRing = new THREE.MeshStandardMaterial({ color: 0x45d6e6, roughness: 0.24, metalness: 0.82 });

  // Twin display plinths
  const plinthGeo = new THREE.CylinderGeometry(0.46, 0.52, 0.24, 36);
  const pLeft = new THREE.Mesh(plinthGeo, darkSlate); pLeft.position.set(-0.78, -0.56, 0); pLeft.receiveShadow = true;
  const pRight = new THREE.Mesh(plinthGeo, darkSlate); pRight.position.set(0.78, -0.56, 0); pRight.receiveShadow = true;
  const rLeft = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.014, 12, 48), brassRing);
  rLeft.rotation.x = Math.PI / 2; rLeft.position.set(-0.78, -0.44, 0);
  const rRight = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.014, 12, 48), tealRing);
  rRight.rotation.x = Math.PI / 2; rRight.position.set(0.78, -0.44, 0);
  root.add(pLeft, pRight, rLeft, rRight);

  // Subtle floor plane catching reflections
  const stageFloor = new THREE.Mesh(new THREE.CircleGeometry(9, 48), new THREE.MeshStandardMaterial({ color: 0x0b1018, roughness: 0.28, metalness: 0.45 }));
  stageFloor.rotation.x = -Math.PI / 2; stageFloor.position.y = -0.68; stageFloor.receiveShadow = true;
  root.add(stageFloor);

  // Translucent glass museum bell jar protecting RIGHT control hand!
  const jarMat = new THREE.MeshPhysicalMaterial({
    color: 0xb6efff, roughness: 0.08, metalness: 0.0,
    transparent: true, opacity: 0.22, clearcoat: 1.0, clearcoatRoughness: 0.04,
    side: THREE.DoubleSide, depthWrite: false,
  });
  const jarCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.88, 36, 1, true), jarMat);
  jarCyl.position.set(0.78, 0.0, 0);
  const jarDome = new THREE.Mesh(new THREE.SphereGeometry(0.41, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2), jarMat);
  jarDome.position.set(0.78, 0.44, 0);
  const jarRim = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.010, 10, 40), makeFresnelGlowMat({ baseColor: '#1a687c', glowColor: '#63ecff', power: 2.4, glowStrength: 1.2, opacity: 0.95 }));
  jarRim.rotation.x = Math.PI / 2; jarRim.position.set(0.78, -0.43, 0);
  root.add(jarCyl, jarDome, jarRim);

  // Shock rings bursting around LEFT knuckle on each crack beat!
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
  const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.21, 48), ringMat);
  shockRing.position.set(-0.78, 0.14, 0.16);
  root.add(shockRing);

  // Labels placed cleanly ABOVE hands (away from lower-center captions at 0.72 H!)
  const leftBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.27),
    new THREE.MeshBasicMaterial({ map: makeBadgeTex('LEFT · 2× / DAY', '43,800+ CRACKS · 60 YRS', '#ffb84a'), transparent: true })
  );
  leftBadge.position.set(-0.78, 0.78, 0.05);
  const rightBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.27),
    new THREE.MeshBasicMaterial({ map: makeBadgeTex('RIGHT · CONTROL', '0 CRACKS · 60 YRS', '#5ae8ff'), transparent: true })
  );
  rightBadge.position.set(0.78, 0.78, 0.05);
  root.add(leftBadge, rightBadge);

  // Holders populated with real BodyParts3D skeleton.glb hands once loaded
  const leftHolder = new THREE.Group(); leftHolder.position.set(-0.78, 0.08, 0);
  const rightHolder = new THREE.Group(); rightHolder.position.set(0.78, 0.08, 0);
  root.add(leftHolder, rightHolder);

  anatomy.ready.then(() => {
    const lh = anatomy.spawn('left', (nm) => makeBonePBRMat({
      color: nm.includes('phalanx') ? 0xf6e2be : 0xe8d0a8,
      roughness: 0.40,
      emissive: nm.includes('metacarpal') || nm.includes('proximal') ? 0xe08220 : 0x6c380a,
      emissiveIntensity: 0.42,
    }));
    lh.scale.setScalar(0.92);
    leftHolder.add(lh);

    const rh = anatomy.spawn('right', () => makeBonePBRMat({
      color: 0xdff0fa,
      roughness: 0.38,
      emissive: 0x2282a4,
      emissiveIntensity: 0.34,
    }));
    rh.scale.setScalar(0.84);
    rightHolder.add(rh);
  });

  // Dramatic dual-color studio lighting
  const keyL = new THREE.SpotLight(0xffbe66, 12.0, 7.0, 0.55, 0.6);
  keyL.position.set(-1.9, 2.4, 2.2); keyL.target.position.set(-0.78, 0.08, 0);
  const keyR = new THREE.SpotLight(0x7beeff, 11.0, 7.0, 0.55, 0.6);
  keyR.position.set(1.9, 2.4, 2.2); keyR.target.position.set(0.78, 0.08, 0);
  const rim = new THREE.DirectionalLight(0xcde2ff, 1.1);
  rim.position.set(0, 2.2, -2.5);
  const amb = new THREE.AmbientLight(0x1f2836, 0.65);
  root.add(keyL, keyL.target, keyR, keyR.target, rim, amb);

  function update(t) {
    // Rhythmic anatomical rotation so bones catch specular light
    leftHolder.rotation.y = Math.sin(t * 0.9) * 0.35;
    rightHolder.rotation.y = -Math.sin(t * 0.6) * 0.16;

    // Pulse crack shock ring on LEFT hand during n2 (11.45 & 12.90 s) and n4 (21.65 s)!
    let burst = 0;
    for (const hit of [11.45, 12.90, 21.65]) {
      const dt = t - hit;
      if (dt >= 0 && dt < 0.72) burst = Math.max(burst, 1 - dt / 0.72);
    }
    if (burst > 0.01) {
      const p = 1 - burst;
      shockRing.scale.setScalar(0.8 + p * 4.2);
      ringMat.opacity = burst * 0.92;
      leftHolder.position.y = 0.12 + Math.sin(p * Math.PI) * 0.055;
      leftHolder.rotation.x = Math.sin(p * Math.PI) * 0.16;
    } else {
      ringMat.opacity = 0;
      leftHolder.position.y = 0.12 + Math.sin(t * 1.4) * 0.012;
      leftHolder.rotation.x = 0;
    }
  }

  return { root, leftHolder, rightHolder, update };
}
