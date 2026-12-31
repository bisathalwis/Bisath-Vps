// Warm, cinematic night-time bedroom using local Poly Haven CC0 2K textures (assets/ph/).
// Dressed so the camera sweeps past REAL storytelling props: brass bedside lamp, wooden nightstand,
// open late-night pizza box with a slice, glowing phone, starry window, framed art, rug, hardwood floor.
import * as THREE from 'three';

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

export function makeBedroom() {
  const root = new THREE.Group();
  root.name = 'bedroom';
  const loader = new THREE.TextureLoader();

  const floorPBR = loadPBR(loader, './assets/ph/wood_floor', 3.5, 3.5);
  const wallPBR = loadPBR(loader, './assets/ph/painted_plaster_wall', 2.4, 1.4);
  const linenPBR = loadPBR(loader, './assets/ph/rough_linen', 2.2, 2.2);
  const blanketPBR = loadPBR(loader, './assets/ph/fabric_pattern_07', 2.8, 2.4);
  const framePBR = loadPBR(loader, './assets/bm/weathered_brown_planks', 1.6, 1.0);

  // Hardwood floor (userData.ground)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 12),
    new THREE.MeshStandardMaterial({ ...floorPBR, color: '#8f7256', roughness: 0.56, metalness: 0.04 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.ground = true;
  floor.userData.room = true;
  root.add(floor);

  // Cozy woven bedside rug
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(2.85, 0.018, 2.55),
    new THREE.MeshStandardMaterial({ ...blanketPBR, color: '#3b4a63', roughness: 0.96 }),
  );
  rug.position.set(0, 0.009, 0.25);
  rug.receiveShadow = true;
  rug.userData.noOcclude = true;
  root.add(rug);

  // Moody warm-slate plaster walls
  const wallMat = new THREE.MeshStandardMaterial({ ...wallPBR, color: '#4c5770', roughness: 0.90, side: THREE.DoubleSide });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.6), wallMat);
  backWall.position.set(0, 2.3, -1.42);
  backWall.receiveShadow = true;
  backWall.userData.room = true;
  root.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.6), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-2.6, 2.3, 1.2);
  leftWall.receiveShadow = true;
  leftWall.userData.room = true;
  root.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.6), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(2.8, 2.3, 1.2);
  rightWall.receiveShadow = true;
  rightWall.userData.room = true;
  root.add(rightWall);

  // Framed wall art above the headboard (adds depth & scale!)
  const artFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.62, 0.04),
    new THREE.MeshStandardMaterial({ color: '#2b241f', roughness: 0.55 }),
  );
  artFrame.position.set(-0.18, 1.98, -1.39);
  const artCanvas = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 0.52),
    new THREE.MeshStandardMaterial({ color: '#334d6e', emissive: '#142338', emissiveIntensity: 0.35, roughness: 0.85 }),
  );
  artCanvas.position.set(-0.18, 1.98, -1.365);
  // Minimal moon circle inside painting
  const moonArt = new THREE.Mesh(
    new THREE.CircleGeometry(0.095, 28),
    new THREE.MeshBasicMaterial({ color: '#ffe5a8' }),
  );
  moonArt.position.set(0.06, 2.08, -1.362);
  artFrame.userData.noOcclude = artCanvas.userData.noOcclude = moonArt.userData.noOcclude = true;
  root.add(artFrame, artCanvas, moonArt);

  // Window with starry night sky glow on the left wall
  const winGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 1.6),
    new THREE.MeshBasicMaterial({ color: '#162c56' }),
  );
  winGlow.rotation.y = Math.PI / 2;
  winGlow.position.set(-2.57, 1.92, -0.20);
  winGlow.userData.noOcclude = true;
  const mullionMat = new THREE.MeshStandardMaterial({ color: '#1f232c', roughness: 0.65 });
  const mV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.65, 0.05), mullionMat);
  mV.position.set(-2.54, 1.92, -0.20);
  const mH = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 1.50), mullionMat);
  mH.position.set(-2.54, 1.92, -0.20);
  // Window moon glow disc visible from right-side angles
  const winMoon = new THREE.Mesh(
    new THREE.CircleGeometry(0.16, 24),
    new THREE.MeshBasicMaterial({ color: '#dbe8ff' }),
  );
  winMoon.rotation.y = Math.PI / 2;
  winMoon.position.set(-2.55, 2.28, -0.52);
  mV.userData.noOcclude = mH.userData.noOcclude = winMoon.userData.noOcclude = true;
  root.add(winGlow, mV, mH, winMoon);

  // Bed frame + rich walnut headboard (REAL solid colliders — NO noOcclude!)
  const woodMat = new THREE.MeshStandardMaterial({ ...framePBR, color: '#8f6544', roughness: 0.66 });
  const bedBase = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.24, 2.18), woodMat);
  bedBase.name = 'bed_base';
  bedBase.position.set(0, 0.22, -0.05);
  bedBase.castShadow = bedBase.receiveShadow = true;
  root.add(bedBase);

  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.88, 1.08, 0.11), woodMat);
  headboard.name = 'headboard';
  headboard.position.set(0, 0.78, -1.16);
  headboard.castShadow = headboard.receiveShadow = true;
  root.add(headboard);

  // Soft linen mattress (top surface at y = 0.56 m)
  const matTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.68, 0.24, 2.08),
    new THREE.MeshStandardMaterial({ ...linenPBR, color: '#dcd8d0', roughness: 0.92 }),
  );
  matTop.name = 'mattress';
  matTop.position.set(0, 0.44, -0.05);
  matTop.castShadow = matTop.receiveShadow = true;
  root.add(matTop);

  // Two soft pillows placed cleanly under/beside the head (real solid colliders!)
  // Top surface sits comfortably below the rotated skull so he rests ON them without sinking.
  const pillowMat = new THREE.MeshStandardMaterial({ ...linenPBR, color: '#f2ede4', roughness: 0.90 });
  const pillows = [];
  for (const [px, nm] of [[-0.46, 'pillow_L'], [0.46, 'pillow_R']]) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.30, 24, 16), pillowMat);
    p.name = nm;
    p.scale.set(1.12, 0.16, 0.72);
    p.position.set(px, 0.585, -0.82);
    p.castShadow = p.receiveShadow = true;
    root.add(p);
    pillows.push(p);
  }

  // Folded plaid throw blanket draped neatly on the RIGHT/FOOT side corner of the bed —
  // completely CLEAR of the host's legs, calves, feet & fingers! (Wait: also add a soft flat fitted sheet visual.)
  const duvet = new THREE.Mesh(
    new THREE.BoxGeometry(1.74, 0.08, 0.24),
    new THREE.MeshStandardMaterial({ ...blanketPBR, color: '#3b4f6e', roughness: 0.94 }),
  );
  duvet.name = 'duvet';
  duvet.position.set(0, 0.59, 0.96); // neatly rolled/folded at the foot edge past his heels
  duvet.castShadow = duvet.receiveShadow = true;
  root.add(duvet);

  // Nightstand on right side (+X) — real solid collider!
  const ns = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.58, 0.46), woodMat);
  ns.name = 'nightstand_R';
  ns.position.set(1.18, 0.29, -0.76);
  ns.castShadow = ns.receiveShadow = true;
  root.add(ns);

  // Warm glowing brass bedside lamp (hero storytelling light!)
  const lampBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.115, 0.24, 24),
    new THREE.MeshStandardMaterial({ color: '#cfa35a', metalness: 0.78, roughness: 0.24 }),
  );
  lampBase.name = 'lamp_base';
  lampBase.position.set(1.18, 0.70, -0.84);
  const lampStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.26, 12),
    new THREE.MeshStandardMaterial({ color: '#cfa35a', metalness: 0.82, roughness: 0.22 }),
  );
  lampStem.name = 'lamp_stem';
  lampStem.position.set(1.18, 0.85, -0.84);
  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.175, 0.23, 28, 1, true),
    new THREE.MeshStandardMaterial({
      color: '#ffe0aa',
      emissive: '#ffaa4a',
      emissiveIntensity: 1.9,
      roughness: 0.82,
      side: THREE.DoubleSide,
    }),
  );
  lampShade.name = 'lamp_shade';
  lampShade.position.set(1.18, 0.99, -0.84);
  lampShade.userData.noOcclude = true; // hollow open-ended shade
  root.add(lampBase, lampStem, lampShade);

  // Open late-night pizza box + cheesy triangular slice on the nightstand!
  const pizzaGroup = new THREE.Group();
  pizzaGroup.name = 'pizza_group';
  pizzaGroup.position.set(1.10, 0.59, -0.54);
  pizzaGroup.rotation.y = -0.32;
  const boxBottom = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.025, 0.34),
    new THREE.MeshStandardMaterial({ color: '#d4b287', roughness: 0.92 }),
  );
  const boxLid = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.016, 0.34),
    new THREE.MeshStandardMaterial({ color: '#cfa97b', roughness: 0.92 }),
  );
  boxLid.position.set(0, 0.16, -0.17);
  boxLid.rotation.x = -1.22;
  // Slice of pizza (crust + cheese + pepperoni!)
  const sliceGeo = new THREE.ConeGeometry(0.12, 0.24, 3);
  sliceGeo.rotateX(Math.PI / 2);
  sliceGeo.scale(1.0, 0.14, 1.0);
  const slice = new THREE.Mesh(
    sliceGeo,
    new THREE.MeshStandardMaterial({ color: '#f5b942', roughness: 0.65 }),
  );
  slice.position.set(0.02, 0.024, 0.02);
  slice.rotation.y = 0.5;
  for (const [px, pz] of [[0.01, 0.0], [0.05, 0.04], [-0.02, 0.05]]) {
    const pep = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.008, 12),
      new THREE.MeshStandardMaterial({ color: '#b53428', roughness: 0.55 }),
    );
    pep.position.set(px, 0.036, pz);
    pep.userData.noOcclude = true;
    pizzaGroup.add(pep);
  }
  boxBottom.name = 'pizza_box_bottom';
  boxLid.name = 'pizza_box_lid';
  slice.name = 'pizza_slice';
  pizzaGroup.add(boxBottom, boxLid, slice);
  root.add(pizzaGroup);

  // Digital bedside alarm clock glowing "2:47" amber-red on left side nightstand
  const nsL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.54, 0.44), woodMat);
  nsL.name = 'nightstand_L';
  nsL.position.set(-1.14, 0.27, -0.82);
  nsL.castShadow = nsL.receiveShadow = true;
  const clockBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.075, 0.065),
    new THREE.MeshStandardMaterial({ color: '#1a1e24', roughness: 0.42 }),
  );
  clockBody.name = 'alarm_clock';
  clockBody.position.set(-1.08, 0.58, -0.78);
  clockBody.rotation.y = 0.35;
  const clockFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.125, 0.046),
    new THREE.MeshBasicMaterial({ color: '#ff5c47' }),
  );
  clockFace.position.set(-1.068, 0.58, -0.748);
  clockFace.rotation.y = 0.35;
  clockFace.userData.noOcclude = true;
  root.add(nsL, clockBody, clockFace);

  // Smartphone with cool screen glow resting near right pillow
  const phone = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.012, 0.16),
    new THREE.MeshStandardMaterial({ color: '#151c29', emissive: '#5ca0ff', emissiveIntensity: 0.9, roughness: 0.20 }),
  );
  phone.name = 'phone';
  phone.position.set(0.68, 0.57, -0.58);
  phone.rotation.y = -0.35;
  root.add(phone);

  // Balanced cinematic lighting: warm lamp key + cool moonlight rim + SOFT distant bounce (keeps dark polo rich black!)
  const lampLight = new THREE.PointLight('#ffba6b', 12.5, 8.0, 1.45);
  lampLight.position.set(1.16, 1.06, -0.82);
  lampLight.castShadow = true;
  lampLight.shadow.mapSize.set(1024, 1024);
  lampLight.shadow.bias = -0.0005;

  const moonKey = new THREE.DirectionalLight('#8eb8ff', 1.9);
  moonKey.position.set(-4.0, 3.2, 1.6);
  moonKey.castShadow = true;
  moonKey.shadow.mapSize.set(2048, 2048);
  moonKey.shadow.bias = -0.0003;

  const hemi = new THREE.HemisphereLight('#7ba0d6', '#573c28', 0.72);
  // Subtle distant rim light on face ONLY — never parked right above his shirt!
  const faceRim = new THREE.PointLight('#ffd6ad', 2.4, 6.0, 1.6);
  faceRim.position.set(0.85, 2.05, -0.25);

  root.add(lampLight, moonKey, hemi, faceRim);

  return { root, lampLight, moonKey, pizzaGroup, lampShade };
}
