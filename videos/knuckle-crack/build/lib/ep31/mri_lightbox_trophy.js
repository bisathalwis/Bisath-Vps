// Sets 5, 6 & 7 for Episode 31 (knuckle-crack):
// - Set 5: Real-Time 2015 MRI Scanner Room & live animated cavitation void screen (Kawchuk et al.)
// - Set 6: Hospital Backlit X-Ray Lightbox holding BOTH real BodyParts3D hands in X-Ray Fresnel GLSL!
// - Set 7: 2009 Ig Nobel Prize Walnut & Brass Trophy Stage ("Mother, you were wrong!")
import * as THREE from 'three';
import { clamp, canvasTex, smooth } from '../core.js';
import { makeStudioDome } from '../zack.js';
import { makeXRayBoneMat } from './xray.js';

/** Animated high-res 2015 MRI monitor drawing bone separation + dark cavitation void */
function makeMriCanvas() {
  const c = document.createElement('canvas');
  c.width = 768; c.height = 512;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  function draw(p) {
    g.fillStyle = '#05080d';
    g.fillRect(0, 0, 768, 512);
    // faint clinical grid
    g.strokeStyle = 'rgba(65, 195, 255, 0.14)';
    g.lineWidth = 2;
    for (let x = 0; x < 768; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
    for (let y = 0; y < 512; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(768, y); g.stroke(); }

    // grayscale soft-tissue silhouette
    const tg = g.createRadialGradient(384, 265, 30, 384, 265, 220);
    tg.addColorStop(0, '#5a626b');
    tg.addColorStop(0.55, '#2b3138');
    tg.addColorStop(1, '#06080c');
    g.fillStyle = tg;
    g.fillRect(150, 90, 468, 350);

    // MRI dark cortical bone silhouettes pulling apart
    const sep = smooth(clamp((p - 0.15) / 0.55, 0, 1)) * 38;
    g.fillStyle = '#0b0e12';
    g.beginPath(); g.roundRect(120 - sep, 215, 240, 100, 42); g.fill();
    g.beginPath(); g.roundRect(408 + sep, 215, 240, 100, 42); g.fill();
    g.strokeStyle = 'rgba(180,220,245,0.65)'; g.lineWidth = 4;
    g.beginPath(); g.roundRect(120 - sep, 215, 240, 100, 42); g.stroke();
    g.beginPath(); g.roundRect(408 + sep, 215, 240, 100, 42); g.stroke();

    // Dark cavitation void blooming right in the center gap!
    if (p > 0.38) {
      const bp = smooth(clamp((p - 0.38) / 0.25, 0, 1));
      g.fillStyle = '#020406';
      g.beginPath(); g.arc(384, 265, 10 + bp * 32, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#4ef5ff'; g.lineWidth = 5;
      g.beginPath(); g.arc(384, 265, 12 + bp * 34, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#6cf6ff';
      g.font = '800 22px Inter';
      g.textAlign = 'center';
      g.fillText('CAVITATION VOID', 384, 345);
    }

    // Sweeping vertical cyan scanline
    const sx = ((p * 2.1) % 1) * 768;
    g.fillStyle = 'rgba(92, 245, 255, 0.35)';
    g.fillRect(sx - 4, 0, 8, 512);

    // Header HUD
    g.fillStyle = 'rgba(6, 18, 28, 0.85)';
    g.fillRect(0, 0, 768, 62);
    g.fillStyle = '#62f2ff';
    g.font = '900 28px Inter';
    g.textAlign = 'left';
    g.fillText('REAL-TIME CINE MRI  ·  2015', 26, 40);
    g.textAlign = 'right';
    g.fillStyle = '#cfe8f5';
    g.font = '700 22px Inter';
    g.fillText('KAWCHUK ET AL.', 742, 40);
    tex.needsUpdate = true;
  }
  draw(0);
  return { tex, draw };
}

export function makeMriSet() {
  const root = new THREE.Group();
  root.name = 'mri_set';
  root.add(makeStudioDome({ radius: 26, mode: 'dark', top: '#050b14', mid: '#0e1d2e', bot: '#040810' }));

  const mri = makeMriCanvas();
  // Monitor housing
  const bezel = new THREE.Mesh(
    new THREE.BoxGeometry(1.74, 1.18, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x1a1f28, roughness: 0.3, metalness: 0.82 })
  );
  bezel.position.set(0, 0.14, -0.02);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.62, 1.08),
    new THREE.MeshBasicMaterial({ map: mri.tex })
  );
  screen.position.set(0, 0.14, 0.025);
  // Subtle curved MRI gantry ring framing behind the monitor
  const gantry = new THREE.Mesh(
    new THREE.TorusGeometry(1.65, 0.22, 20, 48),
    new THREE.MeshStandardMaterial({ color: 0xe6edf5, roughness: 0.28, metalness: 0.15 })
  );
  gantry.position.set(0, 0.10, -1.1);
  const gGlow = new THREE.Mesh(
    new THREE.TorusGeometry(1.43, 0.022, 10, 48),
    new THREE.MeshBasicMaterial({ color: 0x4ae8ff })
  );
  gGlow.position.set(0, 0.10, -0.96);

  root.add(bezel, screen, gantry, gGlow);
  root.add(new THREE.AmbientLight(0x88b4d8, 0.8));
  const rim = new THREE.DirectionalLight(0x7beeff, 1.4); rim.position.set(0, 2.5, 2.0);
  root.add(rim);

  function update(t) {
    const p = clamp((t - 31.4) / 2.6, 0, 1);
    mri.draw(p);
  }
  return { root, update };
}

function makeVerdictTex() {
  return canvasTex(768, 150, (g) => {
    g.clearRect(0, 0, 768, 150);
    g.fillStyle = 'rgba(8, 22, 18, 0.90)';
    g.beginPath(); g.roundRect(12, 10, 744, 130, 30); g.fill();
    g.lineWidth = 7; g.strokeStyle = '#3eff9e'; g.stroke();
    g.fillStyle = '#4bffa8';
    g.font = '900 44px Inter';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('ZERO EXTRA ARTHRITIS', 384, 58);
    g.fillStyle = '#e5fff2';
    g.font = '800 28px Inter';
    g.fillText('LEFT HAND  =  RIGHT HAND  (60 YRS)', 384, 108);
  });
}

export function makeLightboxSet(anatomy) {
  const root = new THREE.Group();
  root.name = 'lightbox_set';
  root.add(makeStudioDome({ radius: 26, mode: 'dark', top: '#040a12', mid: '#091826', bot: '#03060c' }));

  // Sleek illuminated hospital X-ray viewing panel behind the twin hands
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(2.12, 1.32, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x161a20, roughness: 0.35, metalness: 0.85 })
  );
  frame.position.set(0, 0.08, -0.34);
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.98, 1.18),
    new THREE.MeshBasicMaterial({ color: 0x071e2d })
  );
  panel.position.set(0, 0.08, -0.29);
  const divLine = new THREE.Mesh(
    new THREE.BoxGeometry(0.015, 1.12, 0.02),
    new THREE.MeshBasicMaterial({ color: 0x3ec8e8, transparent: true, opacity: 0.45 })
  );
  divLine.position.set(0, 0.08, -0.27);
  root.add(frame, panel, divLine);

  // Horizontal glowing emerald laser bar sweeping both X-ray hands
  const scanBar = new THREE.Mesh(
    new THREE.BoxGeometry(2.00, 0.020, 0.04),
    new THREE.MeshBasicMaterial({ color: 0x45ffa6, transparent: true, opacity: 0.92 })
  );
  scanBar.position.set(0, 0.08, 0.14);
  root.add(scanBar);

  const verdict = new THREE.Mesh(
    new THREE.PlaneGeometry(1.42, 0.28),
    new THREE.MeshBasicMaterial({ map: makeVerdictTex(), transparent: true, opacity: 0.0 })
  );
  verdict.position.set(0, 0.94, 0.06);
  root.add(verdict);

  const xrayMats = [];
  const leftHolder = new THREE.Group(); leftHolder.position.set(-0.52, 0.05, 0.0);
  const rightHolder = new THREE.Group(); rightHolder.position.set(0.52, 0.05, 0.0);
  root.add(leftHolder, rightHolder);

  anatomy.ready.then(() => {
    const lh = anatomy.spawn('left', () => {
      const m = makeXRayBoneMat({ baseColor: 0x062f48, glowColor: 0x7ef7ff, fresnelPower: 2.0, sssStrength: 1.0, opacity: 0.95 });
      xrayMats.push(m);
      return m;
    });
    lh.scale.setScalar(0.95);
    leftHolder.add(lh);

    const rh = anatomy.spawn('right', () => {
      const m = makeXRayBoneMat({ baseColor: 0x062f48, glowColor: 0x7ef7ff, fresnelPower: 2.0, sssStrength: 1.0, opacity: 0.95 });
      xrayMats.push(m);
      return m;
    });
    rh.scale.setScalar(0.95);
    rightHolder.add(rh);
  });

  function update(t) {
    // Laser comparison sweep between 35.4s -> 39.2s, then verdict stamp pops!
    const p = clamp((t - 35.4) / 3.4, 0, 1);
    const scanY = -0.45 + ((p * 2.0) % 1.0) * 1.02;
    scanBar.visible = t >= 35.2 && t <= 43.2;
    scanBar.position.y = scanY;
    for (const m of xrayMats) m.uniforms.uScanY.value = scanBar.visible ? scanY : -99.0;

    const vIn = smooth(clamp((t - 39.0) / 0.35, 0, 1));
    verdict.material.opacity = vIn;
    verdict.scale.setScalar(0.86 + vIn * 0.14);

    leftHolder.rotation.y = Math.sin(t * 0.65) * 0.14;
    rightHolder.rotation.y = -Math.sin(t * 0.65) * 0.14;
  }

  return { root, update };
}

function makePlaqueTex() {
  return canvasTex(512, 220, (g) => {
    g.fillStyle = '#1b140d';
    g.fillRect(0, 0, 512, 220);
    g.lineWidth = 8; g.strokeStyle = '#e5b95c';
    g.strokeRect(10, 10, 492, 200);
    g.fillStyle = '#f4c868';
    g.font = '900 44px Inter';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('2009 IG NOBEL', 256, 76);
    g.fillStyle = '#fff5e0';
    g.font = '800 30px Inter';
    g.fillText('MEDICINE PRIZE', 256, 130);
    g.fillStyle = '#ffd580';
    g.font = '700 24px Inter';
    g.fillText('"MOTHER, YOU WERE WRONG!"', 256, 178);
  });
}

export function makeTrophySet() {
  const root = new THREE.Group();
  root.name = 'trophy_set';
  root.add(makeStudioDome({ radius: 26, mode: 'dark', top: '#140e06', mid: '#2c1e0c', bot: '#0c0804' }));

  const gold = new THREE.MeshStandardMaterial({ color: 0xf4c24d, roughness: 0.16, metalness: 0.96 });
  const walnut = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.42, metalness: 0.05 });

  // Stepped pedestal
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.55, 36), walnut);
  ped.position.y = -0.45; ped.receiveShadow = true;
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.016, 12, 48), gold);
  trim.rotation.x = Math.PI / 2; trim.position.y = -0.175;
  root.add(ped, trim);

  // Sculpted golden trophy cup
  const cup = new THREE.Group();
  cup.name = 'ignobel_trophy';
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.12, 28), walnut);
  base.position.y = -0.11;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.072, 0.28, 24), gold);
  stem.position.y = 0.08;
  const bowlPts = [
    new THREE.Vector2(0.04, 0.0),
    new THREE.Vector2(0.18, 0.08),
    new THREE.Vector2(0.24, 0.24),
    new THREE.Vector2(0.26, 0.36),
    new THREE.Vector2(0.22, 0.36),
  ];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 36), gold);
  bowl.position.y = 0.20; bowl.castShadow = true;
  const handleL = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.016, 10, 24, Math.PI * 1.15), gold);
  handleL.position.set(-0.24, 0.42, 0); handleL.rotation.z = Math.PI * 0.45;
  const handleR = handleL.clone();
  handleR.position.x = 0.24; handleR.rotation.z = -Math.PI * 0.45;
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), new THREE.MeshBasicMaterial({ color: 0xffe48e }));
  star.position.y = 0.68;
  cup.add(base, stem, bowl, handleL, handleR, star);
  root.add(cup);

  // Floating brass plaque cleanly above trophy
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.16, 0.50),
    new THREE.MeshBasicMaterial({ map: makePlaqueTex() })
  );
  plaque.position.set(0, 1.06, -0.05);
  root.add(plaque);

  // Gold celebratory instanced confetti/sparkles
  const spGeo = new THREE.BoxGeometry(0.028, 0.018, 0.004);
  const spMat = new THREE.MeshBasicMaterial({ color: 0xffd568 });
  const spCount = 56;
  const sparkles = new THREE.InstancedMesh(spGeo, spMat, spCount);
  const dm = new THREE.Object3D();
  const seeds = Array.from({ length: spCount }, (_, i) => [
    (((i * 71) % 100) / 100 - 0.5) * 2.2,
    (((i * 43) % 100) / 100) * 2.2 - 0.4,
    (((i * 59) % 100) / 100 - 0.5) * 1.5,
    0.5 + ((i * 29) % 100) / 100 * 1.2,
  ]);
  root.add(sparkles);

  const spot = new THREE.SpotLight(0xffcf78, 18.0, 9.0, 0.52, 0.6);
  spot.position.set(0.8, 3.2, 2.4); spot.target = cup;
  const rim = new THREE.DirectionalLight(0xffdf9e, 1.4); rim.position.set(-2.2, 1.8, -1.8);
  const amb = new THREE.AmbientLight(0x3a2a14, 0.65);
  root.add(spot, rim, amb);

  function update(t) {
    cup.rotation.y = (t - 43.4) * 0.65;
    star.rotation.y = -t * 2.4;
    star.position.y = 0.68 + Math.sin(t * 3.5) * 0.03;
    for (let i = 0; i < spCount; i++) {
      const [bx, by, bz, sp] = seeds[i];
      dm.position.set(bx + Math.sin(t * sp + i) * 0.12, by + ((t * sp * 0.25) % 1.4) - 0.3, bz);
      dm.rotation.set(t * sp * 2.2, t * sp * 1.7, i);
      dm.updateMatrix();
      sparkles.setMatrixAt(i, dm.matrix);
    }
    sparkles.instanceMatrix.needsUpdate = true;
  }

  return { root, cup, update };
}
