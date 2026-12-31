// Set 1 & Set 2: Modern, realistic, minimalistic, cozy American walnut study (Rule 22 + Poly Haven CC0 PBR)
// Includes: walnut desk, limewash walls, black-framed arched window with warm sunbeam,
// matte-black architectural desk lamp, ceramic mug, framed hand X-ray art,
// AND spinning brass flip-calendar (1950 -> 2010) for Dr. Unger's 60-year test!
import * as THREE from 'three';
import { lerp, clamp, canvasTex, smooth } from '../core.js';

function loadTiledTex(loader, url, rx, ry, srgb = false) {
  const t = loader.load(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeWallArtTex() {
  return canvasTex(512, 640, (g) => {
    g.fillStyle = '#07141f';
    g.fillRect(0, 0, 512, 640);
    // Subtle glowing stylized radiograph art on the study wall
    const grad = g.createRadialGradient(256, 320, 20, 256, 320, 260);
    grad.addColorStop(0, 'rgba(90, 215, 255, 0.28)');
    grad.addColorStop(1, 'rgba(7, 20, 31, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 640);
    g.strokeStyle = 'rgba(130, 235, 255, 0.78)';
    g.lineWidth = 10;
    g.lineCap = 'round';
    // Palm & 5 finger bone strokes
    for (let i = 0; i < 5; i++) {
      const ang = -0.52 + i * 0.26;
      const x0 = 256 + (i - 2) * 34;
      const y0 = 430;
      const x1 = x0 + Math.sin(ang) * (i === 0 ? 95 : 155 - Math.abs(i - 2) * 18);
      const y1 = y0 - Math.cos(ang) * (i === 0 ? 95 : 155 - Math.abs(i - 2) * 18);
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      g.fillStyle = '#d4faff';
      g.beginPath(); g.arc((x0 + x1) * 0.52, (y0 + y1) * 0.52, 8, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = 'rgba(200,245,255,0.65)';
    g.font = '700 22px Inter';
    g.textAlign = 'center';
    g.fillText('MCP JOINT · R-HAND', 256, 575);
  });
}

function makeYearCard(year) {
  return canvasTex(512, 320, (g) => {
    g.fillStyle = '#f6f1e7';
    g.fillRect(0, 0, 512, 320);
    g.fillStyle = '#1c1816';
    g.fillRect(0, 0, 512, 74);
    g.fillStyle = '#e7b863';
    g.font = '800 32px Inter';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('DAILY CRACK LOG', 256, 38);
    // center split crease
    g.fillStyle = 'rgba(0,0,0,0.12)';
    g.fillRect(0, 190, 512, 4);
    g.fillStyle = '#181412';
    g.font = '900 132px Inter';
    g.fillText(String(year), 256, 196);
    g.fillStyle = '#75665a';
    g.font = '700 26px Inter';
    g.fillText('LEFT HAND: 2x   ·   RIGHT: 0x', 256, 286);
  });
}

export function makeStudySet() {
  const root = new THREE.Group();
  root.name = 'study_set';
  const tl = new THREE.TextureLoader();

  // Poly Haven CC0 textures!
  const walnutCol = loadTiledTex(tl, './assets/real3d/walnut_col.jpg', 1.8, 1.0, true);
  const walnutNrm = loadTiledTex(tl, './assets/real3d/walnut_nrm.jpg', 1.8, 1.0, false);
  const walnutRgh = loadTiledTex(tl, './assets/real3d/walnut_rough.jpg', 1.8, 1.0, false);

  const oakCol = loadTiledTex(tl, './assets/real3d/oak_col.jpg', 4, 4, true);
  const oakNrm = loadTiledTex(tl, './assets/real3d/oak_nrm.jpg', 4, 4, false);
  const oakRgh = loadTiledTex(tl, './assets/real3d/oak_rough.jpg', 4, 4, false);

  const walnutMat = new THREE.MeshStandardMaterial({
    map: walnutCol, normalMap: walnutNrm, roughnessMap: walnutRgh,
    roughness: 0.48, metalness: 0.04, normalScale: new THREE.Vector2(0.8, 0.8),
  });
  const oakFloorMat = new THREE.MeshStandardMaterial({
    map: oakCol, normalMap: oakNrm, roughnessMap: oakRgh,
    roughness: 0.62, metalness: 0.02, color: 0xcab8a2,
  });
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xd9d1c5, roughness: 0.92, metalness: 0.0 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.34, metalness: 0.88 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xcfa452, roughness: 0.24, metalness: 0.92 });
  const ceramicMat = new THREE.MeshPhysicalMaterial({ color: 0xefe9df, roughness: 0.18, clearcoat: 0.72 });

  // Cozy floor (y = 0)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), oakFloorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.name = 'study_floor';
  root.add(floor);

  // Limewash greige walls (back wall at z = -2.2, left wall at x = -4.2, right wall at x = 4.2)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.0, 4.6, 0.18), plasterMat);
  backWall.position.set(0, 2.3, -2.2);
  backWall.receiveShadow = true;
  root.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.6, 9.0), plasterMat);
  leftWall.position.set(-4.2, 2.3, 1.5);
  leftWall.receiveShadow = true;
  root.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.6, 9.0), plasterMat);
  rightWall.position.set(4.2, 2.3, 1.5);
  rightWall.receiveShadow = true;
  root.add(rightWall);

  // Vertical walnut acoustic slats behind desk (Rule 22 cozy aesthetic!)
  const slatGeo = new THREE.BoxGeometry(0.055, 3.6, 0.045);
  const slatCount = 24;
  const slats = new THREE.InstancedMesh(slatGeo, walnutMat, slatCount);
  const dm = new THREE.Object3D();
  for (let i = 0; i < slatCount; i++) {
    dm.position.set(-1.35 + i * 0.115, 1.8, -2.07);
    dm.updateMatrix();
    slats.setMatrixAt(i, dm.matrix);
  }
  slats.castShadow = true;
  slats.receiveShadow = true;
  root.add(slats);

  // Warm recessed LED cove strip glowing softly behind slats
  const ledStrip = new THREE.Mesh(
    new THREE.BoxGeometry(2.85, 0.035, 0.02),
    new THREE.MeshBasicMaterial({ color: 0xffd194 })
  );
  ledStrip.position.set(-0.02, 3.55, -2.08);
  root.add(ledStrip);

  // Framed hand X-ray artwork on back wall right of slats
  const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.02, 0.045), darkMetal);
  frameOuter.position.set(2.05, 1.98, -2.08);
  frameOuter.castShadow = true;
  const frameArt = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.92),
    new THREE.MeshStandardMaterial({ map: makeWallArtTex(), roughness: 0.35, emissive: 0x0e2a3c, emissiveIntensity: 0.45 })
  );
  frameArt.position.set(2.05, 1.98, -2.054);
  root.add(frameOuter, frameArt);

  // Minimalist matte-black window frame on left wall with bright morning sky glow
  const winGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 2.2),
    new THREE.MeshBasicMaterial({ color: 0xfff0d4 })
  );
  winGlow.rotation.y = Math.PI / 2;
  winGlow.position.set(-4.09, 2.0, 0.25);
  winGlow.userData.noOcclude = true;
  root.add(winGlow);
  const winBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.26, 0.06), darkMetal);
  winBar.position.set(-4.07, 2.0, 0.25);
  const winSill = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 2.3), walnutMat);
  winSill.position.set(-4.04, 0.88, 0.25);
  root.add(winBar, winSill);

  // American walnut minimalist desk (placed cleanly in front of host so ZERO clipping!)
  // Top surface at y = 0.78, center z = 0.68, depth = 0.76 (occupies z = 0.30..1.06)
  // Host stands comfortably at z = -0.35 (clear gap from desk edge!)
  const desk = new THREE.Group();
  desk.name = 'walnut_desk';
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.065, 0.76), walnutMat);
  deskTop.position.set(0.05, 0.748, 0.68);
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  desk.add(deskTop);

  const legGeo = new THREE.BoxGeometry(0.055, 0.72, 0.62);
  const legL = new THREE.Mesh(legGeo, darkMetal);
  legL.position.set(-1.12, 0.36, 0.68);
  legL.castShadow = true;
  const legR = new THREE.Mesh(legGeo, darkMetal);
  legR.position.set(1.22, 0.36, 0.68);
  legR.castShadow = true;
  desk.add(legL, legR);
  root.add(desk);

  // Matte-black architectural desk lamp (left side of desk)
  const lamp = new THREE.Group();
  lamp.position.set(-0.92, 0.78, 0.62);
  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.028, 28), darkMetal);
  lBase.position.y = 0.014;
  const lArm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.48, 12), darkMetal);
  lArm1.position.set(0.08, 0.23, 0); lArm1.rotation.z = -0.32;
  const lArm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.38, 12), darkMetal);
  lArm2.position.set(0.28, 0.49, 0.02); lArm2.rotation.z = -1.05;
  const lShade = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.16, 24, 1, false), darkMetal);
  lShade.position.set(0.46, 0.50, 0.04); lShade.rotation.z = -0.45;
  const lBulb = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd796 }));
  lBulb.position.set(0.44, 0.43, 0.04);
  const lLight = new THREE.PointLight(0xffcb82, 2.4, 3.6, 1.8);
  lLight.position.set(0.44, 0.41, 0.04);
  lamp.add(lBase, lArm1, lArm2, lShade, lBulb, lLight);
  root.add(lamp);

  // Ceramic espresso mug on saucer (right edge of desk)
  const mug = new THREE.Group();
  mug.position.set(0.92, 0.78, 0.56);
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.068, 0.016, 24), ceramicMat);
  saucer.position.y = 0.008;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.088, 24), ceramicMat);
  cup.position.y = 0.056; cup.castShadow = true;
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.042, 20), new THREE.MeshStandardMaterial({ color: 0x2a1408, roughness: 0.12 }));
  coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.092;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.007, 10, 18, Math.PI * 1.1), ceramicMat);
  handle.position.set(0.050, 0.056, 0); handle.rotation.z = -Math.PI / 2;
  mug.add(saucer, cup, coffee, handle);
  root.add(mug);

  // Notebook & brass pen
  const notebook = new THREE.Mesh(
    new THREE.BoxGeometry(0.30, 0.024, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x2a313a, roughness: 0.85 })
  );
  notebook.position.set(-0.28, 0.792, 0.74);
  notebook.rotation.y = 0.14;
  notebook.castShadow = true;
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.18, 10), brassMat);
  pen.rotation.z = Math.PI / 2; pen.rotation.y = 0.42;
  pen.position.set(-0.16, 0.810, 0.76);
  root.add(notebook, pen);

  // Potted minimalist olive plant on right side behind desk
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.34, 24), ceramicMat);
  pot.position.set(1.75, 0.17, -1.1); pot.castShadow = true;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.92, 10), new THREE.MeshStandardMaterial({ color: 0x5c4636, roughness: 0.9 }));
  stem.position.set(1.75, 0.72, -1.1);
  root.add(pot, stem);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x586b4c, roughness: 0.72 });
  for (let i = 0; i < 14; i++) {
    const lf = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), leafMat);
    const a = i * 2.39996;
    const h = 0.95 + (i / 14) * 0.62;
    const r = 0.16 + (1 - i / 16) * 0.16;
    lf.scale.set(1.4, 0.35, 0.75);
    lf.position.set(1.75 + Math.cos(a) * r, h, -1.1 + Math.sin(a) * r);
    lf.rotation.set(0.25, a, 0.3);
    root.add(lf);
  }

  // SET 2 HERO PROP: Spinning brass desk flip-calendar (1950 -> 2010) on right-center desk!
  const calGroup = new THREE.Group();
  calGroup.name = 'flip_calendar';
  calGroup.position.set(0.42, 0.78, 0.72);
  calGroup.rotation.y = -0.22;
  const calBase = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.032, 0.19), walnutMat);
  calBase.position.y = 0.016; calBase.castShadow = true;
  const standL = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.28, 12), brassMat);
  standL.position.set(-0.18, 0.145, 0);
  const standR = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.28, 12), brassMat);
  standR.position.set(0.18, 0.145, 0);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.42, 12), brassMat);
  axle.rotation.z = Math.PI / 2; axle.position.set(0, 0.26, 0);
  const yearTextures = [1950, 1962, 1975, 1988, 1999, 2010].map((y) => makeYearCard(y));
  const cardMat = new THREE.MeshStandardMaterial({ map: yearTextures[0], roughness: 0.42 });
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.20, 0.012), cardMat);
  card.position.set(0, 0.155, 0.01);
  card.castShadow = true;
  const flapMat = new THREE.MeshStandardMaterial({ color: 0xf4eee2, roughness: 0.48 });
  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.10, 0.008), flapMat);
  flap.position.set(0, 0.24, 0.026);
  calGroup.add(calBase, standL, standR, axle, card, flap);
  root.add(calGroup);

  // Subtle floating dust motes catching morning window light (Rule 21 GPU instancing!)
  const moteGeo = new THREE.SphereGeometry(0.006, 6, 6);
  const moteMat = new THREE.MeshBasicMaterial({ color: 0xffe8c2, transparent: true, opacity: 0.45 });
  const moteCount = 48;
  const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
  const moteSeeds = Array.from({ length: moteCount }, (_, i) => [
    ((i * 73) % 100) / 100 * 3.6 - 1.8,
    0.85 + ((i * 41) % 100) / 100 * 1.9,
    ((i * 59) % 100) / 100 * 2.2 - 0.6,
    0.3 + ((i * 29) % 100) / 100 * 0.7,
  ]);
  root.add(motes);

  // Soft warm key light + morning window fill
  const key = new THREE.DirectionalLight(0xffe6c4, 2.35);
  key.position.set(-2.8, 3.8, 3.2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 14;
  key.shadow.camera.left = -3.2; key.shadow.camera.right = 3.2;
  key.shadow.camera.top = 3.2; key.shadow.camera.bottom = -1.2;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  const rim = new THREE.DirectionalLight(0xa8d4ff, 0.85);
  rim.position.set(2.8, 2.4, -1.6);
  const hemi = new THREE.HemisphereLight(0xfff1dd, 0x5c4c40, 0.55);
  root.add(key, rim, hemi);

  function update(t) {
    // Animate calendar flip cleanly during n1 (4.0 -> 9.4 s)
    const p = clamp((t - 4.3) / 4.4, 0, 1);
    const idx = Math.min(yearTextures.length - 1, Math.floor(p * yearTextures.length));
    cardMat.map = yearTextures[idx];
    const flipPhase = (p * yearTextures.length) % 1;
    if (t >= 4.3 && t <= 9.2) {
      flap.visible = true;
      flap.rotation.x = smooth(flipPhase) * Math.PI;
    } else {
      flap.visible = false;
    }

    // Drift dust motes smoothly
    for (let i = 0; i < moteCount; i++) {
      const [bx, by, bz, sp] = moteSeeds[i];
      dm.position.set(
        bx + Math.sin(t * sp + i) * 0.14,
        by + Math.cos(t * sp * 0.7 + i * 2) * 0.10,
        bz + Math.sin(t * sp * 0.5 + i * 3) * 0.08
      );
      dm.scale.setScalar(0.65 + 0.45 * Math.sin(t * 2 + i));
      dm.updateMatrix();
      motes.setMatrixAt(i, dm.matrix);
    }
    motes.instanceMatrix.needsUpdate = true;
  }

  return { root, calGroup, update };
}
