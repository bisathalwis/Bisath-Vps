// Set 4: Zack D.-Style Hyper-Real Macro Synovial Knuckle Joint Cutaway!
// Two sculpted ivory condyle bone heads capped with glossy blue-white hyaline cartilage,
// surrounded by a translucent cutaway synovial capsule filled with golden-cyan fluid & micro-bubbles.
// As the joint pulls apart (24.6 -> 27.6s), pressure plunges (+1.0 -> -2.5 ATM),
// and at 29.85s a glowing crystalline gas CAVITATION BUBBLE snaps into existence!
import * as THREE from 'three';
import { lerp, clamp, canvasTex, smooth } from '../core.js';
import { makeStudioDome, makeFresnelGlowMat, makeFlowArrow } from '../zack.js';
import { makeBonePBRMat, makeCartilageMat } from './xray.js';

function makePressureTex(atmStr, neg) {
  return canvasTex(460, 170, (g) => {
    g.clearRect(0, 0, 460, 170);
    g.fillStyle = 'rgba(8, 16, 28, 0.88)';
    g.beginPath(); g.roundRect(10, 10, 440, 150, 28); g.fill();
    g.lineWidth = 6; g.strokeStyle = neg ? '#48e8ff' : '#ffd166'; g.stroke();
    g.fillStyle = '#bfd8ea';
    g.font = '800 26px Inter';
    g.textAlign = 'center';
    g.fillText('SYNOVIAL PRESSURE', 230, 54);
    g.fillStyle = neg ? '#52f0ff' : '#ffcf5c';
    g.font = '900 66px Inter';
    g.fillText(atmStr, 230, 118);
  });
}

/** Sculpted anatomical bone head (shaft + flared condyle epiphysis + cartilage cap) */
function makeBoneEnd(isTop, boneMat, cartMat) {
  const g = new THREE.Group();
  const dir = isTop ? 1 : -1;

  // Slightly organic tapered shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 0.95, 24), boneMat);
  shaft.position.y = dir * 0.72;
  shaft.castShadow = true;

  // Double-condyle rounded knuckle head (distinctly anatomical, NOT a flat cylinder!)
  const condL = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18), boneMat);
  condL.scale.set(0.95, 0.78, 0.92); condL.position.set(-0.11, dir * 0.24, 0);
  const condR = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18), boneMat);
  condR.scale.set(0.95, 0.78, 0.92); condR.position.set(0.11, dir * 0.24, 0);
  const neck = new THREE.Mesh(new THREE.SphereGeometry(0.28, 22, 16), boneMat);
  neck.scale.set(1.05, 0.65, 0.88); neck.position.y = dir * 0.34;

  // Glossy blue-white hyaline cartilage cap facing the joint gap
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 28, 18, 0, Math.PI * 2, isTop ? Math.PI * 0.52 : 0, Math.PI * 0.48),
    cartMat
  );
  cap.scale.set(1.12, 0.55, 0.90);
  cap.position.y = dir * 0.14;

  g.add(shaft, condL, condR, neck, cap);
  return g;
}

export function makeJointCutawaySet() {
  const root = new THREE.Group();
  root.name = 'joint_cutaway_set';
  root.add(makeStudioDome({ radius: 26, mode: 'bio', top: '#051526', mid: '#0b2b42', bot: '#040e1a' }));

  const boneMat = makeBonePBRMat({ color: 0xeee2cc, roughness: 0.42 });
  const cartMat = makeCartilageMat();

  const boneTop = makeBoneEnd(true, boneMat, cartMat);
  const boneBot = makeBoneEnd(false, boneMat, cartMat);
  root.add(boneTop, boneBot);

  // Translucent cutaway fibrous synovial capsule (open toward camera so we see clearly INSIDE!)
  const capMat = new THREE.MeshPhysicalMaterial({
    color: 0xff8ea3, roughness: 0.32, metalness: 0.0,
    transparent: true, opacity: 0.34, clearcoat: 0.6,
    side: THREE.DoubleSide, depthWrite: false,
  });
  const capsule = new THREE.Mesh(
    new THREE.CylinderGeometry(0.50, 0.50, 0.88, 32, 1, true, Math.PI * 0.58, Math.PI * 1.84),
    capMat
  );
  root.add(capsule);

  // Glowing inner rim along cutaway edge
  const rimMat = makeFresnelGlowMat({ baseColor: '#125068', glowColor: '#52dcff', power: 2.2, glowStrength: 0.95, opacity: 0.95 });
  const rimTop = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.012, 10, 42, Math.PI * 1.84), rimMat);
  rimTop.rotation.x = Math.PI / 2; rimTop.rotation.z = Math.PI * 0.58; rimTop.position.y = 0.44;
  const rimBot = rimTop.clone(); rimBot.position.y = -0.44;
  root.add(rimTop, rimBot);

  // Refractive synovial fluid cylinder faintly filling the joint space
  const fluidMat = new THREE.MeshPhysicalMaterial({
    color: 0x52cfff, roughness: 0.08, transparent: true, opacity: 0.22,
    clearcoat: 1.0, depthWrite: false,
  });
  const fluid = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.44, 28), fluidMat);
  root.add(fluid);

  // Instanced microscopic gas molecules swirling inside the synovial fluid
  const microGeo = new THREE.SphereGeometry(0.016, 10, 8);
  const microMat = new THREE.MeshBasicMaterial({ color: 0xaaf4ff, transparent: true, opacity: 0.72 });
  const mCount = 46;
  const micro = new THREE.InstancedMesh(microGeo, microMat, mCount);
  const mSeeds = Array.from({ length: mCount }, (_, i) => [
    ((i * 37) % 100) / 100 * Math.PI * 2,
    0.10 + ((i * 53) % 100) / 100 * 0.28,
    (((i * 67) % 100) / 100 - 0.5) * 0.22,
  ]);
  const dm = new THREE.Object3D();
  root.add(micro);

  // HERO: Crystalline gas CAVITATION BUBBLE snapping into existence at t = 29.85 s!
  const bubbleMat = new THREE.MeshPhysicalMaterial({
    color: 0xdffbff, roughness: 0.04, metalness: 0.0,
    clearcoat: 1.0, clearcoatRoughness: 0.02,
    emissive: 0x4ae8ff, emissiveIntensity: 0.95,
    transparent: true, opacity: 0.94,
  });
  const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.16, 36, 28), bubbleMat);
  bubble.scale.setScalar(0.001);
  root.add(bubble);

  // Shockwave halo ring bursting radially when the bubble snaps!
  const waveMat = new THREE.MeshBasicMaterial({ color: 0x7df7ff, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
  const wave = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.19, 48), waveMat);
  root.add(wave);

  // Glowing pull-apart force arrows on top & bottom bones
  const arrowUpObj = makeFlowArrow({ color: '#ff9f43', length: 0.42, radius: 0.032 });
  const arrowUp = arrowUpObj.group;
  arrowUp.position.set(0.46, 0.54, 0.12);
  arrowUp.rotation.z = 0; // pointing +Y
  const arrowDownObj = makeFlowArrow({ color: '#ff9f43', length: 0.42, radius: 0.032 });
  const arrowDown = arrowDownObj.group;
  arrowDown.position.set(0.46, -0.54, 0.12);
  arrowDown.rotation.z = Math.PI; // pointing -Y
  root.add(arrowUp, arrowDown);

  // Floating dynamic Pressure Gauge plaque cleanly centered ABOVE the joint
  const pTexHi = makePressureTex('+1.0 ATM', false);
  const pTexMid = makePressureTex('-0.8 ATM', true);
  const pTexLo = makePressureTex('-2.5 ATM', true);
  const pMat = new THREE.MeshBasicMaterial({ map: pTexHi, transparent: true });
  const pSign = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.31), pMat);
  pSign.position.set(0, 1.02, 0.22);
  root.add(pSign);

  // Lighting tailored for glossy wet cartilage & glowing cyan bubble
  const key = new THREE.DirectionalLight(0xeef8ff, 2.2); key.position.set(2.2, 3.0, 3.2);
  const rim = new THREE.DirectionalLight(0x52dcff, 1.8); rim.position.set(-2.4, 1.2, -2.0);
  const bubbleLight = new THREE.PointLight(0x52f2ff, 0.0, 3.0, 1.6);
  const amb = new THREE.AmbientLight(0x163145, 0.72);
  root.add(key, rim, bubbleLight, amb);

  function update(t) {
    // Pull apart between 24.4s and 27.6s; hold stretched until 31.6s!
    const pull = smooth(clamp((t - 24.5) / 2.6, 0, 1));
    const snap = clamp((t - 29.85) / 0.22, 0, 1);
    const snapBounce = snap > 0 ? 1 + Math.sin(Math.min(1, (t - 29.85) / 0.45) * Math.PI) * 0.28 : 0;

    const gap = 0.04 + pull * 0.24;
    boneTop.position.y = gap;
    boneBot.position.y = -gap;
    fluid.scale.y = 0.65 + pull * 1.15;
    capsule.scale.y = 0.88 + pull * 0.34;

    // Pressure readout updates cleanly
    if (pull < 0.25) pMat.map = pTexHi;
    else if (pull < 0.68) pMat.map = pTexMid;
    else pMat.map = pTexLo;

    // Arrows pulse while pulling apart
    const showArrows = pull > 0.05 && t < 31.6;
    arrowUp.visible = showArrows;
    arrowDown.visible = showArrows;
    if (showArrows) {
      arrowUp.position.y = 0.56 + pull * 0.14 + Math.sin(t * 7) * 0.02;
      arrowDown.position.y = -0.56 - pull * 0.14 - Math.sin(t * 7) * 0.02;
    }

    // Cavitation bubble snaps into existence!
    if (t >= 29.85) {
      const wob = 1 + Math.sin(t * 22) * 0.06 * Math.exp(-(t - 29.85) * 2.2);
      bubble.scale.setScalar(Math.max(0.01, snapBounce * wob * 1.05));
      bubbleLight.intensity = 7.5 * Math.min(1, (t - 29.85) * 8);
      const wdt = t - 29.85;
      if (wdt < 0.85) {
        const wp = wdt / 0.85;
        wave.scale.setScalar(0.8 + wp * 4.8);
        waveMat.opacity = (1 - wp) * 0.95;
      } else {
        waveMat.opacity = 0;
      }
    } else {
      bubble.scale.setScalar(0.001);
      bubbleLight.intensity = 0;
      waveMat.opacity = 0;
    }

    // Micro gas bubbles swirl & converge slightly toward center as pressure drops
    for (let i = 0; i < mCount; i++) {
      const [ang, rad, yy] = mSeeds[i];
      const r = rad * (1 - pull * 0.35);
      dm.position.set(
        Math.cos(ang + t * (1.2 + pull * 2.2)) * r,
        yy * (0.7 + pull * 1.1) + Math.sin(t * 3 + i) * 0.025,
        Math.sin(ang + t * (1.2 + pull * 2.2)) * r
      );
      dm.scale.setScalar(t >= 29.85 ? 0.55 : 0.85 + pull * 0.45);
      dm.updateMatrix();
      micro.setMatrixAt(i, dm.matrix);
    }
    micro.instanceMatrix.needsUpdate = true;
  }

  return { root, bubble, update };
}
