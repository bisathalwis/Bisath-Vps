// S2: Bright clean Zack-style cyan studio stage with glowing EMERGENCY SWITCH + Ice-vs-Lava showdown props!
// S3: Modern minimalist cozy FRAMELESS GLASS SPA SHOWER ENCLOSURE (tiled niche, amber bottles, stone drain,
//     multi-nozzle rain head, SOFT translucent misty spray curtain + floor ripples, oak slats, warm LED cove!)
// S6: Fogged backlit LED bathroom mirror with real crisp canvas-animated clock (00:00 -> 20:00 fast-spin!)
import * as THREE from 'three';
import { lerp, clamp, canvasTex, mulberry } from '../core.js';
import { makeStudioDome, makeFresnelGlowMat } from '../zack.js';
import { makeVolumetricShaft, makeDustMotes, makeVaporPlume } from '../cinematic.js';
import { makeDropletGlassMat } from '../showerfx.js';

function loadPBR(loader, base, repX = 1, repY = 1) {
  const prep = (url, srgb) => {
    const tx = loader.load(url);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.repeat.set(repX, repY);
    tx.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tx.anisotropy = 4;
    return tx;
  };
  return {
    map: prep(`${base}_col.jpg`, true),
    normalMap: prep(`${base}_nrm.jpg`, false),
    roughnessMap: prep(`${base}_rough.jpg`, false),
  };
}

/** S2: Bright Zack-style studio stage with giant glowing EMERGENCY SWITCH + Ice/Lava showdown pillars */
export function makeEmergencyStage() {
  const root = new THREE.Group();
  root.name = 'emergency_stage';
  root.add(makeStudioDome({ radius: 28, mode: 'day', top: '#3aa8e8', mid: '#9ee0ff', bot: '#d4f2ff' }));

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(9, 48),
    new THREE.MeshStandardMaterial({ color: '#c4e4f4', roughness: 0.72 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.ground = true;
  floor.userData.room = true;
  root.add(floor);

  // Giant sculpted physical 3D EMERGENCY SWITCH box floating at chest height beside host!
  const swGrp = new THREE.Group();
  swGrp.position.set(0.62, 1.48, 0.16);
  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.62, 0.18),
    new THREE.MeshStandardMaterial({ color: '#1b1d22', metalness: 0.72, roughness: 0.28 }),
  );
  housing.castShadow = true;
  const labelTex = canvasTex(512, 160, (g, w, h) => {
    g.fillStyle = '#e03131'; g.beginPath(); g.roundRect(8, 8, w - 16, h - 16, 22); g.fill();
    g.fillStyle = '#ffffff'; g.font = '900 58px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('EMERGENCY', w / 2, h / 2 + 2);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.40, 0.125), new THREE.MeshBasicMaterial({ map: labelTex }));
  sign.position.set(0, 0.20, 0.092);
  const togglePiv = new THREE.Group();
  togglePiv.position.set(0, -0.05, 0.09);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.26, 20), new THREE.MeshStandardMaterial({ color: '#ff3b30', emissive: '#b01010', emissiveIntensity: 0.75, roughness: 0.25 }));
  handle.rotation.x = Math.PI / 2;
  handle.position.z = 0.11;
  togglePiv.add(handle);
  swGrp.add(housing, sign, togglePiv);
  root.add(swGrp);

  // Ice crystal pillar (left) & glowing lava rock pillar (right) for Team Ice vs Team Lava showdown!
  const iceMat = makeFresnelGlowMat({ baseColor: '#56d8ff', glowColor: '#d4faff', power: 2.0, glowStrength: 1.25, opacity: 0.85, roughness: 0.14, transparent: true });
  const iceGrp = new THREE.Group(); iceGrp.position.set(-1.12, 0.85, -0.25);
  const iceMain = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.7, 6), iceMat);
  const iceSub = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.0, 5), iceMat); iceSub.position.set(0.24, -0.35, 0.14); iceSub.rotation.z = -0.25;
  iceGrp.add(iceMain, iceSub);
  root.add(iceGrp);

  const lavaMat = makeFresnelGlowMat({ baseColor: '#2d2422', glowColor: '#ff5218', power: 1.6, glowStrength: 1.55, opacity: 1.0, roughness: 0.78 });
  const lavaGrp = new THREE.Group(); lavaGrp.position.set(1.12, 0.65, -0.25);
  const lavaRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), lavaMat);
  lavaRock.scale.set(0.95, 1.45, 0.90);
  lavaGrp.add(lavaRock);
  root.add(lavaGrp);

  const key = new THREE.DirectionalLight('#fff8f0', 2.8); key.position.set(2.8, 4.8, 3.6);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003;
  const rim = new THREE.DirectionalLight('#d0eeff', 1.8); rim.position.set(-3.0, 2.8, -2.5);
  const hemi = new THREE.HemisphereLight('#d6f0ff', '#7ca0b8', 0.62);
  root.add(key, rim, hemi);

  function update(t, { flipped = 0, showdown = false } = {}) {
    swGrp.visible = !showdown;
    iceGrp.visible = lavaGrp.visible = showdown;
    togglePiv.rotation.x = lerp(-0.55, 0.55, clamp(flipped, 0, 1));
    if (showdown) {
      iceGrp.rotation.y = Math.sin(t * 0.8) * 0.18;
      lavaGrp.rotation.y = -Math.sin(t * 0.7) * 0.18;
    }
  }
  return { root, update, grounds: [floor] };
}

/** S3: Modern minimalist cozy FRAMELESS GLASS SPA SHOWER ENCLOSURE */
export function makeSpaShower() {
  const root = new THREE.Group();
  root.name = 'spa_shower';
  const loader = new THREE.TextureLoader();
  const stonePBR = loadPBR(loader, './assets/real3d/tile', 3.4, 3.4);
  const wallPBR = loadPBR(loader, './assets/ph/painted_plaster_wall', 2.0, 1.5);
  const oakPBR = loadPBR(loader, './assets/real3d/oak', 1.4, 1.4);

  // Seamless continuous slate tile floor (userData.ground — NO ugly floating curb slab!)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 12),
    new THREE.MeshStandardMaterial({ ...stonePBR, color: '#585c63', roughness: 0.42, metalness: 0.06 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.ground = true;
  floor.userData.room = true;
  root.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ ...wallPBR, color: '#dfd6c8', roughness: 0.85, side: THREE.DoubleSide });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.6), wallMat);
  backWall.position.set(0, 2.3, -1.25); backWall.receiveShadow = true; backWall.userData.room = true;
  root.add(backWall);

  // Vertical white-oak slat accent panel
  const oakMat = new THREE.MeshStandardMaterial({ ...oakPBR, color: '#c49d72', roughness: 0.54 });
  const slats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.036, 2.8, 0.035), oakMat, 22);
  const sd = new THREE.Object3D();
  for (let i = 0; i < 22; i++) {
    sd.position.set(-1.60 + i * 0.072, 1.4, -1.21); sd.updateMatrix(); slats.setMatrixAt(i, sd.matrix);
  }
  slats.userData.noOcclude = true;
  root.add(slats);

  // Warm linear LED cove strip
  const led = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 2.6), new THREE.MeshBasicMaterial({ color: '#ffddb0' }));
  led.position.set(0.02, 1.4, -1.22); led.userData.noOcclude = true;
  const coveL = new THREE.PointLight('#ffd299', 5.5, 5.2, 1.6);
  coveL.position.set(0.02, 1.65, -0.95);
  root.add(led, coveL);

  // Recessed tiled shower wall niche with 2 sculpted amber glass soap bottles!
  const nicheBack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.04), new THREE.MeshStandardMaterial({ color: '#3b3733', roughness: 0.6 }));
  nicheBack.position.set(1.42, 1.42, -1.22); nicheBack.userData.noOcclude = true;
  const bottleMat = new THREE.MeshPhysicalMaterial({ color: '#9c5221', roughness: 0.14, clearcoat: 0.9, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 2; i++) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.16, 16), bottleMat);
    b.position.set(1.33 + i * 0.14, 1.33, -1.18); b.userData.noOcclude = true;
    root.add(b);
  }
  root.add(nicheBack);

  // Frameless glass partition panel with REAL sliding droplet & condensation GLSL shader!
  const matteBlack = new THREE.MeshStandardMaterial({ color: '#1b1d21', roughness: 0.32, metalness: 0.78 });
  const dropletFX = makeDropletGlassMat({ steamAmount: 0.48, opacity: 0.54, tint: '#dcf2ff' });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.45), dropletFX.material);
  glass.position.set(0.28, 1.24, -0.58); glass.rotation.y = Math.PI / 2; glass.userData.noOcclude = true;
  const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.028, 0.96), matteBlack);
  railTop.position.set(0.28, 2.46, -0.58); railTop.userData.noOcclude = true;
  root.add(glass, railTop);

  // Linear recessed stone drain bar on floor
  const drain = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.008, 0.065), matteBlack);
  drain.position.set(0.95, 0.004, -1.04); drain.userData.noOcclude = true;
  root.add(drain);

  // Matte-black multi-nozzle rain head + riser + synced dial LED!
  const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.34, 16), matteBlack); riser.position.set(0.95, 1.66, -1.18);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.026, 0.56), matteBlack); arm.position.set(0.95, 2.34, -0.90);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.024, 32), matteBlack); head.position.set(0.95, 2.32, -0.62);
  const dialRingMat = new THREE.MeshBasicMaterial({ color: '#ff4526' });
  const dialRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.012, 14, 48), dialRingMat);
  dialRing.position.set(0.95, 1.18, -1.14);
  const dialKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.075, 0.055, 28), matteBlack);
  dialKnob.rotation.x = Math.PI / 2; dialKnob.position.set(0.95, 1.18, -1.11);
  riser.userData.noOcclude = arm.userData.noOcclude = head.userData.noOcclude = dialRing.userData.noOcclude = dialKnob.userData.noOcclude = true;
  root.add(riser, arm, head, dialRing, dialKnob);

  // SOFT translucent misty spray (320 tiny thin droplets instead of thick opaque white sticks!)
  const dCount = 320;
  const dGeo = new THREE.CylinderGeometry(0.0020, 0.0020, 0.095, 5);
  const dMat = new THREE.MeshBasicMaterial({ color: '#e8f6ff', transparent: true, opacity: 0.26 });
  const drops = new THREE.InstancedMesh(dGeo, dMat, dCount);
  drops.userData.noOcclude = true;
  root.add(drops);
  const dd = new THREE.Object3D();

  // Thick warm steam billowing cleanly around shower + glowing 44°C floating tag when hot!
  const steam = makeVaporPlume({ origin: [0.95, 1.15, -0.62], count: 16, rise: 1.35, radius: 0.44, color: '#fff2e4', opacity: 0.34, speed: 0.58 });
  root.add(steam.group);

  const shaft = makeVolumetricShaft({ length: 2.5, rTop: 0.22, rBot: 0.90, color: '#ffd4a0', opacity: 0.08, seed: 4.1 });
  shaft.mesh.position.set(0.95, 2.30, -0.62);
  root.add(shaft.mesh);

  const dust = makeDustMotes({ count: 320, size: [3.6, 2.2, 2.6], center: [0.2, 1.3, -0.4], lampPos: [0.95, 1.4, -0.85], seed: 37 });
  root.add(dust.mesh);

  const key = new THREE.DirectionalLight('#ffe4bc', 2.4); key.position.set(-2.8, 3.6, 2.6);
  key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0002;
  const rim = new THREE.DirectionalLight('#b4dcff', 1.6); rim.position.set(2.4, 2.6, -2.0);
  const hemi = new THREE.HemisphereLight('#9ac0f0', '#4f3a2a', 0.38);
  root.add(key, rim, hemi);

  function update(t, camera, temp = 0.0) {
    const k = clamp(temp, 0, 1);
    const col = new THREE.Color('#ff4526').lerp(new THREE.Color('#2ec5ff'), k);
    dialRingMat.color.copy(col);
    dMat.color.set('#fff0df').lerp(new THREE.Color('#9beeff'), k);
    for (let i = 0; i < dCount; i++) {
      const a = (i * 2.3999) % (Math.PI * 2);
      const r = 0.02 + ((i * 53) % 100) * 0.0019;
      const y = 2.28 - (((t * lerp(2.8, 4.4, k) + i * 0.13) % 2.24));
      dd.position.set(0.95 + Math.cos(a) * r, y, -0.62 + Math.sin(a) * r);
      dd.updateMatrix();
      drops.setMatrixAt(i, dd.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
    steam.update(t, camera, lerp(1.35, 0.25, k));
    dropletFX.update(t, lerp(0.58, 0.18, k));
    shaft.update(t);
    dust.update(t);
  }
  return { root, update, grounds: [floor] };
}

/** S6: Fogged backlit LED bathroom mirror with real canvas-animated 00:00 -> 20:00 timer! */
export function makeMirrorClockSet() {
  const root = new THREE.Group();
  root.name = 'mirror_clock';
  const loader = new THREE.TextureLoader();
  const oakPBR = loadPBR(loader, './assets/bm/weathered_brown_planks', 1.2, 1.0);

  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 5.2),
    new THREE.MeshStandardMaterial({ color: '#d4cabd', roughness: 0.85 }),
  );
  backWall.position.z = -0.3;
  root.add(backWall);

  // White-oak floating vanity shelf below mirror
  const vanity = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, 0.72), new THREE.MeshStandardMaterial({ ...oakPBR, color: '#c49d72', roughness: 0.52 }));
  vanity.position.set(0, -1.08, -0.05);
  root.add(vanity);

  // Backlit LED halo mirror frame
  const halo = new THREE.Mesh(new THREE.CircleGeometry(0.94, 64), new THREE.MeshBasicMaterial({ color: '#ffddb0' }));
  halo.position.set(0, 0.15, -0.26);
  root.add(halo);

  // Dynamic fogged mirror canvas drawing animated analog clock + crisp 00:00 -> 20:00 readout!
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
  const cg = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const mirror = new THREE.Mesh(
    new THREE.CircleGeometry(0.86, 64),
    new THREE.MeshBasicMaterial({ map: tex }),
  );
  mirror.position.set(0, 0.15, -0.22);
  root.add(mirror);

  const steam = makeVaporPlume({ origin: [0, -0.82, 0.05], count: 14, rise: 1.85, radius: 0.65, color: '#fff3e6', opacity: 0.28, speed: 0.45 });
  root.add(steam.group);

  const key = new THREE.DirectionalLight('#fff2e0', 2.2); key.position.set(1.5, 2.5, 3.0);
  const hemi = new THREE.HemisphereLight('#d6d0c8', '#42362c', 0.55);
  root.add(key, hemi);

  function update(t, camera, { mins = 0 } = {}) {
    const m = clamp(mins, 0, 20);
    const w = 512, h = 512, cx = 256, cy = 256;
    const gr = cg.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#5a6470'); gr.addColorStop(1, '#3b424c');
    cg.fillStyle = gr; cg.fillRect(0, 0, w, h);

    // Subtle analog clock ring wiped clear through mirror steam
    cg.strokeStyle = 'rgba(255,255,255,0.42)'; cg.lineWidth = 10;
    cg.beginPath(); cg.arc(cx, cy, 198, 0, Math.PI * 2); cg.stroke();
    // Progress arc filling from 0 -> 20 minutes!
    cg.strokeStyle = '#ff922b'; cg.lineWidth = 16;
    cg.beginPath(); cg.arc(cx, cy, 198, -Math.PI / 2, -Math.PI / 2 + (m / 20) * Math.PI * 2); cg.stroke();

    // Fast-spinning clock hand (stops at outer arc ring so digits stay 100% clear!)
    const handAng = -Math.PI / 2 + (m / 20) * Math.PI * 2;
    cg.strokeStyle = '#ff922b'; cg.lineWidth = 10; cg.lineCap = 'round';
    cg.beginPath();
    cg.moveTo(cx + Math.cos(handAng) * 140, cy + Math.sin(handAng) * 140);
    cg.lineTo(cx + Math.cos(handAng) * 196, cy + Math.sin(handAng) * 196);
    cg.stroke();

    // Big crisp digital minutes counter with clean subtle dark backing!
    const mm = String(Math.floor(m)).padStart(2, '0');
    const ss = String(Math.floor((m % 1) * 60)).padStart(2, '0');
    cg.fillStyle = 'rgba(20,24,30,0.62)';
    cg.beginPath(); cg.roundRect(cx - 148, cy - 30, 296, 120, 24); cg.fill();
    cg.fillStyle = '#ffffff'; cg.font = '900 84px Inter, sans-serif'; cg.textAlign = 'center'; cg.textBaseline = 'middle';
    cg.fillText(`${mm}:${ss}`, cx, cy + 32);
    cg.fillStyle = '#ffd43b'; cg.font = '800 32px Inter, sans-serif';
    cg.fillText('SHOWER TIME', cx, cy - 92);
    tex.needsUpdate = true;

    steam.update(t, camera, 0.85);
  }
  return { root, update };
}
