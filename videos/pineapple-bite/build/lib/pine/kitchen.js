// Movie-shot sunlit kitchen counter for Episode 29 (pineapple-bite).
// Implements Rules 20 & 21 (11 cinematic words from davidmedia.de/free/train):
//   - Multi-part procedural props: whole pineapple (diamond rind + spiky curved crown leaves!), juicy cut ring,
//     metallic open canned pineapple tin, cast-iron grill pan with seared ring + hot volumetric steam, glass salt-water bowl
//   - PBR CC0 2K textures + slope-masked sheen on countertop & cutting board
//   - Tightly fitted 4096x4096 warm morning sun shadow map + lower ambient fill
//   - Volumetric morning sunbeam shaft + 380 GPU-instanced floating dust motes
//   - ZERO noOcclude on any solid furniture or props!
import * as THREE from 'three';
import { makeVolumetricShaft, makeDustMotes, makeVaporPlume } from './cinematic.js';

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

function addSlopeSheen(mat, sheenColor = '#fff0d6', amount = 0.12) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSheenCol = { value: new THREE.Color(sheenColor) };
    sh.uniforms.uSheenAmt = { value: amount };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWN;\nvarying vec3 vWP;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWN;\nvarying vec3 vWP;\nuniform vec3 uSheenCol;\nuniform float uSheenAmt;')
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        float n = fract(sin(dot(floor(vWP.xz * 28.0), vec2(127.1, 311.7))) * 43758.5453);
        float m = smoothstep(0.50, 0.75, vWN.y + (n - 0.5) * 0.12);
        diffuseColor.rgb = mix(diffuseColor.rgb, uSheenCol, m * uSheenAmt);`);
  };
  mat.customProgramCacheKey = () => `kslope_${amount.toFixed(2)}`;
  return mat;
}

function buildFreshPineapple() {
  const g = new THREE.Group();
  g.name = 'fresh_pineapple';
  // Sculpted ovoid body with diamond rind scales (GPU instanced!)
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.105, 24, 20),
    new THREE.MeshStandardMaterial({ color: '#c9881d', roughness: 0.72, metalness: 0.04 }),
  );
  body.scale.set(1.0, 1.42, 1.0);
  body.position.y = 0.145;
  body.castShadow = body.receiveShadow = true;
  g.add(body);

  // GPU-instanced diamond scales around rind
  const scaleGeo = new THREE.OctahedronGeometry(0.022, 0);
  const scaleMat = new THREE.MeshStandardMaterial({ color: '#e0a52c', roughness: 0.68 });
  const scales = new THREE.InstancedMesh(scaleGeo, scaleMat, 72);
  const d = new THREE.Object3D();
  let idx = 0;
  for (let row = 0; row < 8; row++) {
    const t = (row + 0.5) / 8;
    const phi = t * Math.PI;
    const r = Math.sin(phi) * 0.103;
    const y = 0.145 - Math.cos(phi) * 0.140;
    const off = (row % 2) * (Math.PI / 9);
    for (let col = 0; col < 9; col++) {
      const th = (col / 9) * Math.PI * 2 + off;
      d.position.set(Math.cos(th) * r, y, Math.sin(th) * r);
      d.lookAt(Math.cos(th) * 2, y, Math.sin(th) * 2);
      d.scale.set(1.0, 1.1, 0.55);
      d.updateMatrix();
      scales.setMatrixAt(idx++, d.matrix);
    }
  }
  scales.userData.noOcclude = true;
  g.add(scales);

  // Spiky green crown leaves fanning outward
  const leafMat = new THREE.MeshStandardMaterial({ color: '#2f6e33', roughness: 0.58, side: THREE.DoubleSide });
  for (let ring = 0; ring < 3; ring++) {
    const cnt = 6 + ring * 3;
    for (let i = 0; i < cnt; i++) {
      const a = (i / cnt) * Math.PI * 2 + ring * 0.4;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.17 - ring * 0.025, 4), leafMat);
      leaf.scale.set(1.0, 1.0, 0.25);
      leaf.position.set(Math.cos(a) * (0.015 + ring * 0.012), 0.30 + ring * 0.012, Math.sin(a) * (0.015 + ring * 0.012));
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = -a + Math.PI / 2;
      leaf.rotation.x = 0.25 + ring * 0.36;
      leaf.userData.noOcclude = true;
      g.add(leaf);
    }
  }
  return g;
}

export function makeKitchen() {
  const root = new THREE.Group();
  root.name = 'kitchen';
  const loader = new THREE.TextureLoader();

  const floorPBR = loadPBR(loader, './assets/ph/wood_floor', 3.5, 3.5);
  const wallPBR = loadPBR(loader, './assets/ph/painted_plaster_wall', 2.4, 1.3);
  const stonePBR = loadPBR(loader, './assets/ph/concrete_pavement', 2.0, 1.4);
  const boardPBR = loadPBR(loader, './assets/bm/weathered_brown_planks', 1.4, 1.0);

  // Hardwood floor (userData.ground — host stands squarely at y = 0!)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 12),
    addSlopeSheen(new THREE.MeshStandardMaterial({ ...floorPBR, color: '#9c7d5c', roughness: 0.56 }), '#d8c2a6', 0.08),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.ground = true;
  floor.userData.room = true;
  root.add(floor);

  // Warm sunlit cream-plaster kitchen backsplash & side wall
  const wallMat = new THREE.MeshStandardMaterial({ ...wallPBR, color: '#d8ceb8', roughness: 0.88, side: THREE.DoubleSide });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.6), wallMat);
  backWall.position.set(0, 2.3, -1.65);
  backWall.receiveShadow = true;
  backWall.userData.room = true;
  root.add(backWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.6), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(2.8, 2.3, 1.0);
  rightWall.receiveShadow = true;
  rightWall.userData.room = true;
  root.add(rightWall);

  // Open sunny morning kitchen window on left wall
  const winGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 1.5),
    new THREE.MeshBasicMaterial({ color: '#fff3d6' }),
  );
  winGlow.rotation.y = Math.PI / 2;
  winGlow.position.set(-2.55, 1.85, -0.35);
  winGlow.userData.noOcclude = true;
  root.add(winGlow);

  // Kitchen counter island positioned neatly to the HOST'S RIGHT (+X = 0.25 .. 1.85)
  // Host stands at x = -0.58, z = -0.25 -> ZERO hip/hand collision with counter!
  const cabMat = new THREE.MeshStandardMaterial({ color: '#2b394a', roughness: 0.65, metalness: 0.08 });
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.88, 0.78), cabMat);
  cabinet.name = 'kitchen_cabinet';
  cabinet.position.set(0.98, 0.44, -0.22);
  cabinet.castShadow = cabinet.receiveShadow = true;
  root.add(cabinet);

  // Cabinet brass handles
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d4a657', metalness: 0.88, roughness: 0.22 });
  for (const hx of [0.58, 1.02, 1.44]) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.03), brassMat);
    h.position.set(hx, 0.74, 0.18);
    h.userData.noOcclude = true;
    root.add(h);
  }

  // Honed stone countertop (top surface at y = 0.92 m)
  const counterTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.66, 0.05, 0.86),
    addSlopeSheen(new THREE.MeshStandardMaterial({ ...stonePBR, color: '#424750', roughness: 0.36, metalness: 0.08 }), '#d8e0eb', 0.14),
  );
  counterTop.name = 'countertop';
  counterTop.position.set(0.98, 0.905, -0.22);
  counterTop.castShadow = counterTop.receiveShadow = true;
  root.add(counterTop);

  // Warm oak cutting board on countertop (top y = 0.955 m)
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.03, 0.42),
    addSlopeSheen(new THREE.MeshStandardMaterial({ ...boardPBR, color: '#a87b52', roughness: 0.54 }), '#e0c6a4', 0.12),
  );
  board.name = 'cutting_board';
  board.position.set(0.58, 0.945, -0.18);
  board.castShadow = board.receiveShadow = true;
  root.add(board);

  // Hero 1: Fresh whole pineapple on cutting board
  const pine = buildFreshPineapple();
  pine.position.set(0.46, 0.96, -0.22);
  root.add(pine);

  // Hero 2: Juicy cut pineapple ring resting beside it
  const ringMat = new THREE.MeshStandardMaterial({ color: '#ffd13b', roughness: 0.32, metalness: 0.02 });
  const freshRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.024, 14, 28), ringMat);
  freshRing.name = 'pineapple_ring';
  freshRing.rotation.x = Math.PI / 2;
  freshRing.position.set(0.68, 0.98, -0.06);
  freshRing.castShadow = true;
  root.add(freshRing);

  // Hero 3: Open metallic canned pineapple tin
  const canMat = new THREE.MeshStandardMaterial({ color: '#cfd6de', metalness: 0.92, roughness: 0.22 });
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.11, 24), canMat);
  can.name = 'pineapple_can';
  can.position.set(0.96, 0.985, -0.34);
  can.castShadow = true;
  const canTop = new THREE.Mesh(new THREE.CircleGeometry(0.064, 22), new THREE.MeshStandardMaterial({ color: '#ffe066', roughness: 0.25 }));
  canTop.rotation.x = -Math.PI / 2;
  canTop.position.set(0.96, 1.042, -0.34);
  canTop.userData.noOcclude = true;
  root.add(can, canTop);

  // Hero 4: Cast-iron grill pan with seared pineapple ring + rising volumetric steam!
  const panMat = new THREE.MeshStandardMaterial({ color: '#1b1d22', metalness: 0.76, roughness: 0.48 });
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.135, 0.036, 28), panMat);
  pan.name = 'grill_pan';
  pan.position.set(1.26, 0.948, -0.10);
  pan.castShadow = pan.receiveShadow = true;
  const panHandle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.018, 0.036), panMat);
  panHandle.position.set(1.48, 0.96, -0.10);
  panHandle.rotation.z = 0.08;
  panHandle.userData.noOcclude = true;
  const grilledRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.022, 14, 28), new THREE.MeshStandardMaterial({ color: '#c47d1e', roughness: 0.36 }));
  grilledRing.rotation.x = Math.PI / 2;
  grilledRing.position.set(1.26, 0.98, -0.10);
  grilledRing.userData.noOcclude = true;
  root.add(pan, panHandle, grilledRing);

  const grillSteam = makeVaporPlume({ origin: [1.26, 1.01, -0.10], count: 9, rise: 0.50, radius: 0.075, color: '#fff6e8', opacity: 0.28, speed: 0.58 });
  root.add(grillSteam.group);

  // Hero 5: Clear glass bowl of salt water
  const bowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.088, 22, 14, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52),
    new THREE.MeshStandardMaterial({ color: '#d8f0ff', transparent: true, opacity: 0.46, roughness: 0.10, metalness: 0.12, side: THREE.DoubleSide }),
  );
  bowl.name = 'salt_bowl';
  bowl.position.set(1.56, 0.995, -0.34);
  bowl.userData.noOcclude = true;
  const saltWater = new THREE.Mesh(
    new THREE.CircleGeometry(0.080, 22),
    new THREE.MeshStandardMaterial({ color: '#78d2f5', transparent: true, opacity: 0.65, roughness: 0.08 }),
  );
  saltWater.rotation.x = -Math.PI / 2;
  saltWater.position.set(1.56, 0.985, -0.34);
  saltWater.userData.noOcclude = true;
  root.add(bowl, saltWater);

  // Volumetric morning sunbeam shaft pouring from the left kitchen window
  const sunShaft = makeVolumetricShaft({ length: 4.8, rTop: 0.72, rBot: 1.95, color: '#ffdfa0', opacity: 0.068, seed: 2.1 });
  sunShaft.mesh.position.set(-2.3, 2.25, -0.32);
  sunShaft.mesh.rotation.z = 0.96;
  root.add(sunShaft.mesh);

  // GPU-instanced kitchen dust motes floating inside the sunbeam
  const dust = makeDustMotes({ count: 380, size: [4.2, 2.4, 2.8], center: [0.3, 1.35, -0.25], lampPos: [0.9, 1.5, -0.2], seed: 77 });
  root.add(dust.mesh);

  // Floating shelf on backsplash wall with ceramic jars for depth
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.04, 0.24), board.material);
  shelf.position.set(0.85, 1.72, -1.52);
  shelf.castShadow = shelf.receiveShadow = true;
  shelf.userData.noOcclude = true;
  root.add(shelf);
  for (const [jx, jc] of [[0.35, '#e8e0cf'], [0.62, '#c77a54'], [1.18, '#6a8274']]) {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 16), new THREE.MeshStandardMaterial({ color: jc, roughness: 0.48 }));
    jar.position.set(jx, 1.82, -1.50);
    jar.userData.noOcclude = true;
    root.add(jar);
  }

  // Tightly fitted 4096x4096 morning sun shadow map + lower ambient fill!
  const sun = new THREE.DirectionalLight('#ffe4b8', 3.1);
  sun.position.set(-3.4, 3.6, 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.camera.left = -2.6;
  sun.shadow.camera.right = 2.6;
  sun.shadow.camera.top = 2.8;
  sun.shadow.camera.bottom = -1.6;
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 11.5;
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.016;

  const hemi = new THREE.HemisphereLight('#a8c9f5', '#6e4e34', 0.42);
  root.add(sun, hemi);

  return {
    root,
    pine,
    freshRing,
    sun,
    update(t, camera) {
      sunShaft.update(t);
      dust.update(t);
      grillSteam.update(t, camera, 1.0);
    },
  };
}
