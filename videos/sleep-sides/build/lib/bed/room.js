// Warm, realistic night-time bedroom using local Poly Haven CC0 2K textures (already in assets/ph/).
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
  const wallPBR = loadPBR(loader, './assets/ph/painted_plaster_wall', 2.2, 1.3);
  const linenPBR = loadPBR(loader, './assets/ph/rough_linen', 2.2, 2.2);
  const blanketPBR = loadPBR(loader, './assets/ph/fabric_pattern_07', 2.8, 2.4);
  const framePBR = loadPBR(loader, './assets/bm/weathered_brown_planks', 1.6, 1.0);

  // Hardwood floor (flagged userData.ground)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshStandardMaterial({ ...floorPBR, color: '#8f7256', roughness: 0.58, metalness: 0.04 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.ground = true;
  floor.userData.room = true;
  root.add(floor);

  // Cozy woven bedside rug
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(2.65, 0.018, 2.35),
    new THREE.MeshStandardMaterial({ ...blanketPBR, color: '#455168', roughness: 0.96 }),
  );
  rug.position.set(0, 0.009, 0.25);
  rug.receiveShadow = true;
  rug.userData.noOcclude = true;
  root.add(rug);

  // Moody warm-slate plaster walls (lit cleanly so wood/plaster textures read warmly)
  const wallMat = new THREE.MeshStandardMaterial({ ...wallPBR, color: '#58647d', roughness: 0.88, side: THREE.DoubleSide });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.2), wallMat);
  backWall.position.set(0, 2.1, -1.42);
  backWall.receiveShadow = true;
  backWall.userData.room = true;
  root.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(8, 4.2), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-2.9, 2.1, 1.2);
  leftWall.receiveShadow = true;
  leftWall.userData.room = true;
  root.add(leftWall);

  // Window with starry indigo night sky glow on the left wall
  const winGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 1.55),
    new THREE.MeshBasicMaterial({ color: '#1b2e52' }),
  );
  winGlow.rotation.y = Math.PI / 2;
  winGlow.position.set(-2.87, 1.95, -0.15);
  winGlow.userData.noOcclude = true;
  root.add(winGlow);

  // Simple moonlight window mullions
  const mullionMat = new THREE.MeshStandardMaterial({ color: '#1f232c', roughness: 0.65 });
  const mV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.6, 0.05), mullionMat);
  mV.position.set(-2.84, 1.95, -0.15);
  const mH = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 1.45), mullionMat);
  mH.position.set(-2.84, 1.95, -0.15);
  mV.userData.noOcclude = mH.userData.noOcclude = true;
  root.add(mV, mH);

  // Bed frame + headboard
  const woodMat = new THREE.MeshStandardMaterial({ ...framePBR, color: '#8f6544', roughness: 0.68 });
  const bedBase = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.24, 2.18), woodMat);
  bedBase.position.set(0, 0.22, -0.05);
  bedBase.castShadow = bedBase.receiveShadow = true;
  bedBase.userData.noOcclude = true;
  root.add(bedBase);

  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.88, 1.15, 0.11), woodMat);
  headboard.position.set(0, 0.80, -1.16);
  headboard.castShadow = headboard.receiveShadow = true;
  headboard.userData.noOcclude = true;
  root.add(headboard);

  // Soft linen mattress (top surface at y = 0.56 m!)
  const matTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.68, 0.24, 2.08),
    new THREE.MeshStandardMaterial({ ...linenPBR, color: '#d8d4cc', roughness: 0.92 }),
  );
  matTop.position.set(0, 0.44, -0.05);
  matTop.castShadow = matTop.receiveShadow = true;
  matTop.userData.noOcclude = true;
  root.add(matTop);

  // Two soft pillows
  const pillowMat = new THREE.MeshStandardMaterial({ ...linenPBR, color: '#ede8df', roughness: 0.90 });
  for (const px of [-0.42, 0.42]) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 16), pillowMat);
    p.scale.set(1.22, 0.34, 0.82);
    p.position.set(px, 0.63, -0.82);
    p.castShadow = p.receiveShadow = true;
    p.userData.noOcclude = true;
    root.add(p);
  }

  // Soft folded duvet blanket covering lower bed (kept neatly below waist/chest for clear torso rolling)
  const duvet = new THREE.Mesh(
    new THREE.BoxGeometry(1.74, 0.16, 1.02),
    new THREE.MeshStandardMaterial({ ...blanketPBR, color: '#536785', roughness: 0.94 }),
  );
  duvet.position.set(0, 0.61, 0.52);
  duvet.castShadow = duvet.receiveShadow = true;
  duvet.userData.noOcclude = true;
  root.add(duvet);

  // Nightstand on right side (+X)
  const ns = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.56, 0.46), woodMat);
  ns.position.set(1.22, 0.28, -0.78);
  ns.castShadow = ns.receiveShadow = true;
  ns.userData.noOcclude = true;
  root.add(ns);

  // Warm bedside lamp
  const lampBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.11, 0.22, 20),
    new THREE.MeshStandardMaterial({ color: '#c9a15a', metalness: 0.72, roughness: 0.28 }),
  );
  lampBase.position.set(1.24, 0.67, -0.86);
  lampBase.userData.noOcclude = true;
  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.16, 0.22, 24, 1, true),
    new THREE.MeshStandardMaterial({
      color: '#ffdfaa',
      emissive: '#ffaa55',
      emissiveIntensity: 1.5,
      roughness: 0.85,
      side: THREE.DoubleSide,
    }),
  );
  lampShade.position.set(1.24, 0.88, -0.86);
  lampShade.userData.noOcclude = true;
  root.add(lampBase, lampShade);

  // Late-night pizza box prop on nightstand (storytelling detail!)
  const pizzaBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.045, 0.32),
    new THREE.MeshStandardMaterial({ color: '#d4b48c', roughness: 0.92 }),
  );
  pizzaBox.position.set(1.18, 0.585, -0.60);
  pizzaBox.rotation.y = 0.24;
  pizzaBox.castShadow = pizzaBox.receiveShadow = true;
  pizzaBox.userData.noOcclude = true;
  root.add(pizzaBox);

  // Phone with cool subtle screen glow next to pillow
  const phone = new THREE.Mesh(
    new THREE.BoxGeometry(0.075, 0.01, 0.155),
    new THREE.MeshStandardMaterial({ color: '#1a2232', emissive: '#6ea8ff', emissiveIntensity: 0.65, roughness: 0.22 }),
  );
  phone.position.set(0.58, 0.57, -0.58);
  phone.rotation.y = -0.35;
  phone.userData.noOcclude = true;
  root.add(phone);

  // Warm lamp practical point light + brighter moonlight key + cozy room bounce fill
  const lampLight = new THREE.PointLight('#ffbd72', 11.0, 7.5, 1.5);
  lampLight.position.set(1.18, 0.98, -0.78);
  lampLight.castShadow = true;
  lampLight.shadow.mapSize.set(1024, 1024);
  lampLight.shadow.bias = -0.0005;

  const moonKey = new THREE.DirectionalLight('#9bc2ff', 2.0);
  moonKey.position.set(-4.2, 3.6, 2.2);
  moonKey.castShadow = true;
  moonKey.shadow.mapSize.set(2048, 2048);
  moonKey.shadow.bias = -0.0003;

  const hemi = new THREE.HemisphereLight('#8fb2e8', '#7a563d', 1.15);
  const faceFill = new THREE.PointLight('#ffe0be', 5.8, 5.5, 1.4);
  faceFill.position.set(-0.25, 1.75, 0.35);

  root.add(lampLight, moonKey, hemi, faceFill);

  return { root, lampLight, moonKey };
}
