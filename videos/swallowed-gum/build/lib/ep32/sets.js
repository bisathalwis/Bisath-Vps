// Ep 32 Bespoke 3D Sets using ALL 6 Rule 26 Cinematic Upgrades:
//   - makeGhostShell (real BodyParts3D stomach fades into glowing wireframe!)
//   - makeExplodeRig (rare blockage gum+coins cluster!)
//   - makeStudioGrid (dark clinical radial-fade coordinate floor!)
//   - makeAcidFluidMat (bubbling emerald-yellow GLSL gastric acid!)
//   - Poly Haven CC0 walnut + oak textures & study_1k.hdr!
import * as THREE from 'three';
import { clamp, canvasTex, smooth } from '../core.js';
import { makeStudioDome, makeGhostShell, makeExplodeRig, makeStudioGrid, makeFresnelGlowMat, makeOrganicSSSMat } from '../zack.js';
import { loadOrganGLB, makeAcidFluidMat, makeGumWad } from './organs.js';

function loadTex(tl, url, rx, ry, srgb = false) {
  const t = tl.load(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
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

/** Set 1: Cozy modern minimalist walnut study/kitchen (Rule 22) */
export function makeRoomSet() {
  const root = new THREE.Group();
  root.name = 'ep32_room';
  const tl = new THREE.TextureLoader();
  const wCol = loadTex(tl, './assets/real3d/walnut_col.jpg', 1.8, 1.0, true);
  const wNrm = loadTex(tl, './assets/real3d/walnut_nrm.jpg', 1.8, 1.0, false);
  const oCol = loadTex(tl, './assets/real3d/oak_col.jpg', 4, 4, true);

  const walnutMat = new THREE.MeshStandardMaterial({ map: wCol, normalMap: wNrm, roughness: 0.48 });
  const floorMat = new THREE.MeshStandardMaterial({ map: oCol, roughness: 0.62, color: 0xccb8a0 });
  const plaster = new THREE.MeshStandardMaterial({ color: 0xdad2c6, roughness: 0.92 });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.name = 'room_floor';
  const wall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.6, 0.18), plaster);
  wall.position.set(0, 2.3, -2.2); wall.receiveShadow = true;

  // Vertical walnut slats
  const slat = new THREE.InstancedMesh(new THREE.BoxGeometry(0.055, 3.6, 0.045), walnutMat, 22);
  const dm = new THREE.Object3D();
  for (let i = 0; i < 22; i++) { dm.position.set(-1.25 + i * 0.118, 1.8, -2.07); dm.updateMatrix(); slat.setMatrixAt(i, dm.matrix); }

  // Floating glowing "7 YEARS?!" myth alarm plaque cleanly inside upper frame
  const alarm = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.23),
    new THREE.MeshBasicMaterial({ map: makeBadgeTex('7 YEARS?!', 'STOMACH MYTH', '#ff4f6a'), transparent: true })
  );
  alarm.position.set(0.08, 1.98, -0.35);

  const packMat = new THREE.MeshStandardMaterial({ color: 0xff5fa2, roughness: 0.28 });
  const gumPack = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 0.12), packMat);
  gumPack.position.set(0.45, 0.78, 0.65);

  // ACTED HERO GUM WAD: moves from hand -> mouth -> throat -> stomach!
  const heroGum = makeGumWad({ scale: 0.22 });
  heroGum.group.name = 'hero_hook_gum';
  heroGum.group.traverse((o) => { o.userData.noOcclude = true; });

  // Glowing swallow path indicator down the chest during the throat dive (1.2 -> 4.7s)
  const throatRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.09, 0.012, 12, 32),
    new THREE.MeshBasicMaterial({ color: 0xff70a6, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
  );
  throatRing.rotation.x = Math.PI / 2;
  throatRing.position.set(0, 1.48, -0.22);

  const table = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.06, 0.72), walnutMat);
  table.position.set(0, 0.73, 0.72); table.castShadow = true; table.receiveShadow = true;
  const legGeo = new THREE.BoxGeometry(0.055, 0.70, 0.58);
  const legMat = new THREE.MeshStandardMaterial({ color: 0x1a1c20, metalness: 0.85, roughness: 0.34 });
  const lL = new THREE.Mesh(legGeo, legMat); lL.position.set(-1.0, 0.35, 0.72);
  const lR = new THREE.Mesh(legGeo, legMat); lR.position.set(1.0, 0.35, 0.72);

  const key = new THREE.DirectionalLight(0xffe6c4, 2.3); key.position.set(-2.5, 3.8, 3.2); key.castShadow = true;
  const rim = new THREE.DirectionalLight(0x88ccff, 0.9); rim.position.set(2.5, 2.2, -1.8);
  const hemi = new THREE.HemisphereLight(0xfff1dd, 0x5c4c40, 0.55);

  root.add(floor, wall, slat, alarm, table, lL, lR, gumPack, heroGum.group, throatRing, key, rim, hemi);

  function update(t) {
    // Alarm pops right when brain screams "seven years!" (t >= 1.15s)
    const showAlarm = t >= 1.15 && t < 5.0;
    alarm.visible = showAlarm;
    if (showAlarm) {
      const pop = smooth(clamp((t - 1.15) / 0.22, 0, 1));
      alarm.scale.setScalar((0.6 + pop * 0.4) * (1 + Math.sin(t * 11) * 0.045));
    }

    // Physical gum swallow animation (Frame 1 hand -> mouth -> gulp down throat!)
    if (t < 0.72) {
      // Realistic chewed gum wad flies cleanly into host's open mouth!
      const p = smooth(clamp(t / 0.65, 0, 1));
      heroGum.group.visible = true;
      heroGum.group.position.set(0.14 * (1 - p), 1.48 + p * 0.08, -0.05 - p * 0.14);
      heroGum.group.scale.setScalar(0.19 + (1 - p) * 0.05);
      throatRing.material.opacity = 0;
    } else if (t < 1.25) {
      // Swallowed straight inside mouth & down throat!
      const p = smooth(clamp((t - 0.72) / 0.48, 0, 1));
      heroGum.group.visible = p < 0.92;
      heroGum.group.position.set(0, 1.56 - p * 0.28, -0.19 - p * 0.10);
      heroGum.group.scale.setScalar(Math.max(0.03, 0.19 * (1 - p * 0.75)));
      throatRing.material.opacity = Math.sin(p * Math.PI) * 0.9;
      throatRing.position.y = 1.52 - p * 0.26;
    } else if (t >= 46.5 && t < 52.0) {
      // Outro: cheeky repeat prop gum held near chest/hand
      heroGum.group.visible = false;
      throatRing.material.opacity = 0;
    } else {
      heroGum.group.visible = false;
      throatRing.material.opacity = 0;
    }
  }
  return { root, floor, heroGum: heroGum.group, update };
}

/** Set 2: REAL BodyParts3D Stomach + makeGhostShell wireframe peel transition! */
export function makeStomachGhostSet() {
  const root = new THREE.Group();
  root.name = 'stomach_ghost_set';
  root.add(makeStudioDome({ radius: 26, mode: 'dark', top: '#070e18', mid: '#122234', bot: '#04080f' }));
  root.add(makeStudioGrid({ size: 12, color: '#38dcff', opacity: 0.22, y: -0.95 }));

  const stomach = loadOrganGLB('./assets/real3d/stomach.glb', 'real_stomach', {
    targetSize: 1.72,
    matFactory: () => makeOrganicSSSMat({ color: '#d46872', sssColor: '#ff7060', sssStrength: 0.42, roughness: 0.32, clearcoat: 0.58 }),
  });
  root.add(stomach.group);

  let ghost = null;
  stomach.ready.then(() => {
    ghost = makeGhostShell(stomach.group, { wireColor: '#58f2ff', minOpacity: 0.14 });
  });

  const gum = makeGumWad({ scale: 0.95 });
  gum.group.position.set(0, 0.25, 0.05);
  root.add(gum.group);

  const badgeMyth = new THREE.Mesh(
    new THREE.PlaneGeometry(1.12, 0.30),
    new THREE.MeshBasicMaterial({ map: makeBadgeTex('MYTH: STUCK 7 YEARS', 'COMPLETELY FAKE!', '#ff5c72'), transparent: true })
  );
  badgeMyth.position.set(0, 1.15, 0.12);
  root.add(badgeMyth);

  const key = new THREE.DirectionalLight(0xffeedd, 2.5); key.position.set(2.5, 3.0, 3.2);
  const rim = new THREE.DirectionalLight(0x62e8ff, 1.6); rim.position.set(-2.5, 1.6, -2.0);
  const amb = new THREE.AmbientLight(0x1f3042, 0.72);
  root.add(key, rim, amb);

  function update(t) {
    stomach.group.rotation.y = Math.sin(t * 0.55) * 0.20;
    // Ghost-shell peel fades real stomach walls into glowing wireframe during "Relax... Follow down!"
    const gProg = smooth(clamp((t - 7.8) / 2.2, 0, 1));
    if (ghost) ghost.update(gProg);
    // Gum physically falls down the esophagus straight into the stomach chamber!
    const drop = smooth(clamp((t - 4.74) / 8.8, 0, 1));
    const gy = 0.82 - drop * 1.15;
    const gx = Math.sin(drop * Math.PI * 1.8) * 0.14;
    gum.group.position.set(gx, gy, 0.14);
    gum.group.rotation.set(t * 2.1, t * 1.2, t * 0.7);
  }
  return { root, ready: stomach.ready, gum: gum.group, update };
}

/** Set 3: Macro Bubbling GLSL Acid Bath & Unmeltable Rubber Base Shield! */
export function makeAcidBathSet() {
  const root = new THREE.Group();
  root.name = 'acid_bath_set';
  root.add(makeStudioDome({ radius: 26, mode: 'bio', top: '#08180a', mid: '#143010', bot: '#040c05' }));

  const acidMat = makeAcidFluidMat();
  const acidPlane = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.35, 0.65, 48, 8), acidMat);
  acidPlane.position.y = -0.58;
  root.add(acidPlane);

  const gum = makeGumWad({ scale: 1.55, shield: true });
  gum.group.position.y = 0.08;
  root.add(gum.group);

  // Sugar & flavor crystals dissolving upward into sparkles!
  const sGeo = new THREE.OctahedronGeometry(0.036, 0);
  const sMat = new THREE.MeshBasicMaterial({ color: 0xffe46b, transparent: true, opacity: 0.9 });
  const sCount = 38;
  const sugar = new THREE.InstancedMesh(sGeo, sMat, sCount);
  const dm = new THREE.Object3D();
  const seeds = Array.from({ length: sCount }, (_, i) => [
    ((i * 47) % 100) / 100 * Math.PI * 2,
    0.22 + ((i * 31) % 100) / 100 * 0.55,
    0.5 + ((i * 23) % 100) / 100 * 0.9,
  ]);
  root.add(sugar);

  // Radial acid splash ring bursting when gum hits the stomach acid at 14.9s!
  const splashMat = new THREE.MeshBasicMaterial({ color: 0xd9ff6b, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
  const splashRing = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.26, 40), splashMat);
  splashRing.rotation.x = -Math.PI / 2;
  splashRing.position.set(0, -0.22, 0);
  root.add(splashRing);

  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.22, 0.32),
    new THREE.MeshBasicMaterial({ map: makeBadgeTex('RUBBER BASE: IMMUNE', 'SUGAR MELTS · BASE STAYS', '#9ce835'), transparent: true })
  );
  badge.position.set(0, 1.05, 0.1);
  root.add(badge);

  const key = new THREE.DirectionalLight(0xeef5d8, 2.2); key.position.set(2.0, 3.0, 2.5);
  const greenRim = new THREE.PointLight(0x9ce835, 6.0, 4.5, 1.6); greenRim.position.set(0, -0.1, 0.6);
  const amb = new THREE.AmbientLight(0x1f3616, 0.72);
  root.add(key, greenRim, amb);

  function update(t) {
    acidMat.uniforms.uTime.value = t;
    // Gum PHYSICALLY PLUNGES into the acid at 14.0 -> 14.9s, splashes, then bobs!
    if (t < 14.9) {
      const p = clamp((t - 14.01) / 0.89, 0, 1);
      gum.group.position.set(0, 0.92 - p * p * 1.12, 0);
    } else {
      const dt = t - 14.9;
      const bounce = Math.exp(-dt * 2.2) * Math.sin(dt * 12) * 0.26;
      gum.group.position.set(0, 0.04 + bounce + Math.sin(t * 3.2) * 0.07, 0);
    }
    gum.group.rotation.set(Math.sin(t * 2.0) * 0.35, t * 1.1, Math.cos(t * 1.6) * 0.25);

    // Acid splash ring bursts right at 14.9s impact!
    const sdt = t - 14.9;
    if (sdt >= 0 && sdt < 1.1) {
      const sp = sdt / 1.1;
      splashRing.scale.setScalar(0.8 + sp * 4.5);
      splashMat.opacity = (1 - sp) * 0.92;
    } else {
      splashMat.opacity = 0;
    }

    // Shield pulses cyan starting when acid can't touch the rubber base (~18.8s)!
    const sh = smooth(clamp((t - 18.7) / 0.5, 0, 1));
    if (gum.shieldMesh) gum.shieldMesh.material.opacity = sh * (0.28 + 0.12 * Math.sin(t * 11));

    // Sugar crystals strip away & float off during n3 (14.2 -> 18.8s)
    const diss = clamp((t - 14.4) / 4.2, 0, 1);
    for (let i = 0; i < sCount; i++) {
      const [ang, rad, sp] = seeds[i];
      const r = rad + diss * 0.85;
      dm.position.set(Math.cos(ang + t * sp * 0.5) * r, 0.08 + diss * (0.55 + sp * 0.5) + Math.sin(t * 3 + i) * 0.04, Math.sin(ang + t * sp * 0.5) * r);
      dm.rotation.set(t * sp * 2, t * sp, i);
      dm.scale.setScalar(Math.max(0.01, (1 - diss * 0.75)));
      dm.updateMatrix();
      sugar.setMatrixAt(i, dm.matrix);
    }
    sugar.instanceMatrix.needsUpdate = true;
  }
  return { root, gum: gum.group, update };
}

/** Set 4: Real BodyParts3D Intestines + Peristalsis Wave Tunnel pushing gum beside corn & seeds! */
export function makePeristalsisSet() {
  const root = new THREE.Group();
  root.name = 'peristalsis_set';
  root.add(makeStudioDome({ radius: 26, mode: 'bio', top: '#180c14', mid: '#301424', bot: '#0c050a' }));
  root.add(makeStudioGrid({ size: 12, color: '#ff70a6', opacity: 0.18, y: -1.1 }));

  const intestines = loadOrganGLB('./assets/real3d/intestines.glb', 'real_intestines', {
    targetSize: 2.05,
    matFactory: (_, idx) => makeOrganicSSSMat({
      color: idx % 2 === 0 ? '#d86d80' : '#c65a6e',
      sssColor: '#ff6e7f',
      sssStrength: 0.45,
      roughness: 0.30,
      clearcoat: 0.55,
    }),
  });
  intestines.group.position.set(0, -0.02, -0.55);
  root.add(intestines.group);

  // Foreground translucent peristalsis muscle rings squeezing gum + corn kernels + seeds!
  const rings = [];
  const ringMat = makeFresnelGlowMat({ baseColor: '#a83e5b', glowColor: '#ff8fb0', power: 2.0, glowStrength: 0.9, opacity: 0.62 });
  for (let i = 0; i < 7; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 16, 36), ringMat);
    r.position.set(-1.35 + i * 0.45, -0.15, 0.62);
    r.rotation.y = Math.PI / 2;
    root.add(r);
    rings.push(r);
  }

  const gum = makeGumWad({ scale: 0.85 });
  gum.group.position.set(-1.1, -0.15, 0.62);
  root.add(gum.group);

  // Corn kernels & seeds traveling smoothly right beside the gum!
  const cornMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.32 });
  const seedMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1a, roughness: 0.5 });
  const corn1 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), cornMat); corn1.scale.set(1.1, 0.8, 0.9);
  const corn2 = corn1.clone();
  const seed1 = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 10), seedMat);
  root.add(corn1, corn2, seed1);

  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.24, 0.32),
    new THREE.MeshBasicMaterial({ map: makeBadgeTex('PERISTALSIS WAVES', 'OUT IN 1–3 DAYS', '#ff7fb2'), transparent: true })
  );
  badge.position.set(0, 1.12, 0.25);
  root.add(badge);

  const key = new THREE.DirectionalLight(0xffeedd, 2.4); key.position.set(2.0, 3.0, 3.5);
  const rim = new THREE.DirectionalLight(0xff7fb2, 1.6); rim.position.set(-2.5, 1.5, -1.8);
  const amb = new THREE.AmbientLight(0x2d1822, 0.72);
  root.add(key, rim, amb);

  function update(t) {
    intestines.group.rotation.y = Math.sin(t * 0.45) * 0.18;
    const waveP = clamp((t - 28.4) / 8.8, 0, 1);
    const gx = -1.25 + waveP * 2.5;
    gum.group.position.set(gx, -0.15, 0.62);
    gum.group.rotation.set(t * 2.2, t * 1.4, 0);
    corn1.position.set(gx - 0.32, -0.06, 0.74);
    corn2.position.set(gx + 0.30, -0.24, 0.56);
    seed1.position.set(gx - 0.18, -0.26, 0.72);
    seed1.rotation.z = t * 1.6;

    // Rhythmic squeezing peristalsis ring pulse traveling left -> right!
    rings.forEach((r, i) => {
      const dist = Math.abs(r.position.x - gx);
      const sq = dist < 0.45 ? 0.76 + (dist / 0.45) * 0.24 : 1.05;
      r.scale.set(sq, sq, 1.0);
    });
  }
  return { root, ready: intestines.ready, gum: gum.group, update };
}

/** Set 5: Rare Blockage Warning using makeExplodeRig (dozens of gum wads + coins!) */
export function makeBlockageSet() {
  const root = new THREE.Group();
  root.name = 'blockage_set';
  root.add(makeStudioDome({ radius: 26, mode: 'dark', top: '#1c080a', mid: '#3a1014', bot: '#0c0405' }));
  root.add(makeStudioGrid({ size: 12, color: '#ff4f5a', opacity: 0.22, y: -0.9 }));

  const pipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 1.9, 32, 1, true, Math.PI * 0.65, Math.PI * 1.7),
    new THREE.MeshPhysicalMaterial({ color: 0xff6b78, roughness: 0.35, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
  );
  pipe.rotation.z = Math.PI / 2;
  root.add(pipe);

  const parts = [];
  const coinMat = new THREE.MeshStandardMaterial({ color: 0xf4c542, metalness: 0.94, roughness: 0.22 });
  for (let i = 0; i < 16; i++) {
    const isCoin = i % 3 === 0;
    const obj = isCoin
      ? new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.025, 22), coinMat)
      : makeGumWad({ scale: 0.72 }).group;
    obj.position.set(((i % 4) - 1.5) * 0.22, ((Math.floor(i / 4)) - 1.5) * 0.16, Math.sin(i * 1.7) * 0.16);
    obj.rotation.set(i * 0.7, i * 1.1, i * 0.4);
    root.add(obj);
    parts.push({ obj, dir: new THREE.Vector3(Math.cos(i * 1.3), Math.sin(i * 1.9), Math.cos(i * 0.8)), dist: 0.36 });
  }
  const explode = makeExplodeRig(parts, { stagger: 0.02 });

  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.26, 0.32),
    new THREE.MeshBasicMaterial({ map: makeBadgeTex('RARE BLOCKAGE', 'HABITUAL OVER-SWALLOWING', '#ff5260'), transparent: true })
  );
  badge.position.set(0, 1.05, 0.15);
  root.add(badge);

  const key = new THREE.DirectionalLight(0xffcfb8, 2.6); key.position.set(2.0, 2.5, 3.0);
  const red = new THREE.PointLight(0xff3848, 8.0, 5.0, 1.6); red.position.set(0, 0.3, 1.0);
  root.add(key, red, new THREE.AmbientLight(0x3a1014, 0.7));

  function update(t) {
    // Cluster explodes apart briefly as narrator explains, then snaps tight!
    const p = smooth(clamp((t - 38.2) / 1.4, 0, 1)) * (1 - smooth(clamp((t - 41.2) / 1.2, 0, 1)));
    explode.update(p);
  }
  return { root, update };
}

/** Set 6: Safe Verdict — 1 Single Piece = Totally Harmless! */
export function makeSafeSet() {
  const root = new THREE.Group();
  root.name = 'safe_set';
  root.add(makeStudioDome({ radius: 26, mode: 'dark', top: '#041a16', mid: '#0a362c', bot: '#03100d' }));
  root.add(makeStudioGrid({ size: 12, color: '#3effa8', opacity: 0.24, y: -0.78 }));

  const gum = makeGumWad({ scale: 1.45 });
  root.add(gum.group);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.028, 16, 48),
    new THREE.MeshBasicMaterial({ color: 0x42ffaa })
  );
  root.add(ring);

  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.22, 0.32),
    new THREE.MeshBasicMaterial({ map: makeBadgeTex('1 PIECE = HARMLESS ✓', 'OUT IN 1–3 DAYS', '#42ffaa'), transparent: true })
  );
  badge.position.set(0, 1.02, 0.1);
  root.add(badge);

  const key = new THREE.DirectionalLight(0xeafff6, 2.4); key.position.set(2.0, 3.0, 3.0);
  const rim = new THREE.DirectionalLight(0x42ffaa, 1.8); rim.position.set(-2.0, 1.5, -2.0);
  root.add(key, rim, new THREE.AmbientLight(0x14382c, 0.72));

  function update(t) {
    gum.group.rotation.y = (t - 43.6) * 1.1;
    gum.group.position.y = Math.sin(t * 2.4) * 0.08;
    ring.rotation.y = -t * 0.9;
  }
  return { root, update };
}
