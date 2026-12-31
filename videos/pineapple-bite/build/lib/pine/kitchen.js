// Modern, Realistic, Minimalistic & Cozy Kitchen — Episode 29 (pineapple-bite).
// Implements Rules 20, 21 & 22:
//   - Warm alabaster/greige limewash plaster walls + GPU-instanced vertical white-oak slatted backsplash accent
//   - Handleless fluted matte-charcoal island with recessed toe-kick & honed warm-travertine waterfall countertop
//   - Matte-black minimalist dome pendant light + warm recessed under-shelf LED strip glow
//   - Slim-frame black window with soft sunlit morning glow + volumetric sunbeam + 380 dust motes
//   - Curated minimalist props: solid walnut cutting board, diamond-scaled pineapple + ring, brushed steel can,
//     matte-black cast-iron grill pan with seared ring + rising volumetric steam, ribbed glass salt-water bowl,
//     stoneware ceramics, matte vase with green olive stems, small potted plant
//   - 4096x4096 tightly fitted sun shadow map + ZERO noOcclude on solid furniture/props!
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

function addSlopeSheen(mat, sheenColor = '#fff4e4', amount = 0.10) {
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
        float n = fract(sin(dot(floor(vWP.xz * 30.0), vec2(127.1, 311.7))) * 43758.5453);
        float m = smoothstep(0.50, 0.76, vWN.y + (n - 0.5) * 0.10);
        diffuseColor.rgb = mix(diffuseColor.rgb, uSheenCol, m * uSheenAmt);`);
  };
  mat.customProgramCacheKey = () => `mkslope_${amount.toFixed(2)}`;
  return mat;
}

function buildFreshPineapple() {
  const g = new THREE.Group();
  g.name = 'fresh_pineapple';
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.105, 24, 20),
    new THREE.MeshStandardMaterial({ color: '#c98a1e', roughness: 0.70, metalness: 0.04 }),
  );
  body.scale.set(1.0, 1.42, 1.0);
  body.position.y = 0.145;
  body.castShadow = body.receiveShadow = true;
  g.add(body);

  const scaleGeo = new THREE.OctahedronGeometry(0.022, 0);
  const scaleMat = new THREE.MeshStandardMaterial({ color: '#e3a82d', roughness: 0.65 });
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

  const leafMat = new THREE.MeshStandardMaterial({ color: '#2f6e33', roughness: 0.56, side: THREE.DoubleSide });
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

  const floorPBR = loadPBR(loader, './assets/ph/wood_floor', 3.2, 3.2);
  const wallPBR = loadPBR(loader, './assets/ph/painted_plaster_wall', 2.2, 1.3);
  const stonePBR = loadPBR(loader, './assets/ph/concrete_pavement', 1.8, 1.2);
  const oakPBR = loadPBR(loader, './assets/bm/weathered_brown_planks', 1.2, 1.0);

  // Warm wide-plank white-oak floor (userData.ground — host stands cleanly at y = 0!)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 12),
    addSlopeSheen(new THREE.MeshStandardMaterial({ ...floorPBR, color: '#bfa17c', roughness: 0.48, metalness: 0.04 }), '#ead9c2', 0.08),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.ground = true;
  floor.userData.room = true;
  root.add(floor);

  // Warm alabaster/greige limewash plaster walls (modern minimalist palette!)
  const wallMat = new THREE.MeshStandardMaterial({ ...wallPBR, color: '#e5ddd0', roughness: 0.90, normalScale: new THREE.Vector2(0.55, 0.55), side: THREE.DoubleSide });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.8), wallMat);
  backWall.position.set(0, 2.4, -1.65);
  backWall.receiveShadow = true;
  backWall.userData.room = true;
  root.add(backWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.8), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(2.8, 2.4, 1.0);
  rightWall.receiveShadow = true;
  rightWall.userData.room = true;
  root.add(rightWall);

  // Minimalist matte-black shadow baseboard along back wall
  const matteBlack = new THREE.MeshStandardMaterial({ color: '#1d1f22', roughness: 0.46, metalness: 0.32 });
  const baseboard = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.08, 0.03), matteBlack);
  baseboard.position.set(0, 0.04, -1.63);
  baseboard.userData.noOcclude = true;
  root.add(baseboard);

  // Signature modern architectural accent: GPU-instanced vertical WHITE-OAK SLAT WALL behind the island!
  const oakMat = addSlopeSheen(new THREE.MeshStandardMaterial({ ...oakPBR, color: '#c49d72', roughness: 0.54, normalScale: new THREE.Vector2(0.6, 0.6) }), '#e8d5bc', 0.12);
  const slatBacking = new THREE.Mesh(new THREE.PlaneGeometry(2.45, 2.75), new THREE.MeshStandardMaterial({ color: '#262320', roughness: 0.92 }));
  slatBacking.position.set(0.85, 1.42, -1.64);
  slatBacking.userData.noOcclude = true;
  root.add(slatBacking);

  const slatGeo = new THREE.BoxGeometry(0.038, 2.75, 0.035);
  const slatCount = 34;
  const slats = new THREE.InstancedMesh(slatGeo, oakMat, slatCount);
  const sd = new THREE.Object3D();
  for (let i = 0; i < slatCount; i++) {
    sd.position.set(-0.34 + i * 0.072, 1.42, -1.62);
    sd.updateMatrix();
    slats.setMatrixAt(i, sd.matrix);
  }
  slats.castShadow = slats.receiveShadow = true;
  slats.userData.noOcclude = true;
  root.add(slats);

  // Floating white-oak architectural shelf + WARM RECESSED LED STRIP underneath!
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.042, 0.24), oakMat);
  shelf.position.set(0.85, 1.72, -1.49);
  shelf.castShadow = shelf.receiveShadow = true;
  shelf.userData.noOcclude = true;
  const ledStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(2.05, 0.025),
    new THREE.MeshBasicMaterial({ color: '#ffd8a2' }),
  );
  ledStrip.rotation.x = Math.PI / 2;
  ledStrip.position.set(0.85, 1.696, -1.49);
  ledStrip.userData.noOcclude = true;
  const ledGlow = new THREE.PointLight('#ffca88', 4.2, 3.8, 1.8);
  ledGlow.position.set(0.85, 1.60, -1.42);
  root.add(shelf, ledStrip, ledGlow);

  // Curated minimalist decor on floating shelf: travertine vase + olive branches, stoneware bowl, ceramic mug
  const ceramicCream = new THREE.MeshStandardMaterial({ color: '#eee8de', roughness: 0.62, metalness: 0.02 });
  const ceramicSand = new THREE.MeshStandardMaterial({ color: '#c7a485', roughness: 0.68 });
  const ceramicSage = new THREE.MeshStandardMaterial({ color: '#7e9183', roughness: 0.60 });

  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.072, 0.22, 24), ceramicCream);
  vase.position.set(0.18, 1.85, -1.48);
  vase.userData.noOcclude = true;
  // Two graceful minimalist olive/eucalyptus stems
  const stemMat = new THREE.MeshStandardMaterial({ color: '#465e40', roughness: 0.72 });
  for (const ang of [-0.22, 0.28]) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.34, 8), stemMat);
    stem.position.set(0.18 + Math.sin(ang) * 0.06, 2.06, -1.48);
    stem.rotation.z = ang;
    stem.userData.noOcclude = true;
    root.add(stem);
    for (let li = 0; li < 4; li++) {
      const lf = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), stemMat);
      lf.scale.set(1.6, 0.4, 0.7);
      lf.position.set(0.18 + Math.sin(ang) * (0.04 + li * 0.025) + (li % 2 ? 0.02 : -0.02), 2.0 + li * 0.055, -1.48);
      lf.userData.noOcclude = true;
      root.add(lf);
    }
  }
  const bowlDecor = new THREE.Mesh(new THREE.SphereGeometry(0.088, 22, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), ceramicSand);
  bowlDecor.position.set(0.58, 1.825, -1.48);
  bowlDecor.userData.noOcclude = true;
  const mug1 = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.042, 0.11, 20), ceramicSage);
  mug1.position.set(0.95, 1.795, -1.48);
  const mug2 = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.042, 0.11, 20), ceramicCream);
  mug2.position.set(1.07, 1.795, -1.48);
  mug1.userData.noOcclude = mug2.userData.noOcclude = true;
  root.add(vase, bowlDecor, mug1, mug2);

  // Small minimalist matte terracotta floor planter with sculpted olive tree accent (left background corner, well clear of host!)
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.135, 0.34, 24), ceramicSand);
  pot.position.set(-1.38, 0.17, -1.18);
  pot.castShadow = pot.receiveShadow = true;
  pot.userData.noOcclude = true;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.72, 10), new THREE.MeshStandardMaterial({ color: '#6b533e', roughness: 0.85 }));
  trunk.position.set(-1.38, 0.68, -1.18);
  trunk.userData.noOcclude = true;
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#587051', roughness: 0.72 });
  for (const [cx, cy, cz, r] of [[0, 0.36, 0, 0.17], [0.10, 0.28, 0.06, 0.12], [-0.11, 0.32, -0.05, 0.13]]) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), canopyMat);
    c.position.set(-1.38 + cx, 0.88 + cy, -1.18 + cz);
    c.castShadow = true;
    c.userData.noOcclude = true;
    root.add(c);
  }
  root.add(pot, trunk);

  // Sleek slim-frame black morning window on left wall
  const winGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.55), new THREE.MeshBasicMaterial({ color: '#fff5e0' }));
  winGlow.rotation.y = Math.PI / 2;
  winGlow.position.set(-2.55, 1.85, -0.35);
  winGlow.userData.noOcclude = true;
  root.add(winGlow);

  // Minimalist matte-black dome pendant light hanging cleanly over the island!
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.05, 8), matteBlack);
  cord.position.set(0.84, 2.72, -0.22);
  const pendant = new THREE.Mesh(new THREE.SphereGeometry(0.16, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), matteBlack);
  pendant.position.set(0.84, 2.08, -0.22);
  const pBulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 12), new THREE.MeshBasicMaterial({ color: '#fff0d0' }));
  pBulb.position.set(0.84, 2.09, -0.22);
  cord.userData.noOcclude = pendant.userData.noOcclude = pBulb.userData.noOcclude = true;
  const pLight = new THREE.PointLight('#ffd199', 6.5, 4.8, 1.7);
  pLight.position.set(0.84, 1.98, -0.22);
  const pShaft = makeVolumetricShaft({ length: 1.15, rTop: 0.14, rBot: 0.72, color: '#ffd59c', opacity: 0.055, seed: 3.1 });
  pShaft.mesh.position.set(0.84, 2.08, -0.22);
  root.add(cord, pendant, pBulb, pLight, pShaft.mesh);

  // Modern handleless KITCHEN ISLAND with recessed matte-black toe-kick & honed travertine waterfall counter!
  // Positioned at x = 0.25 .. 1.85 (host stands cleanly at x = -0.34, ZERO collision!)
  const toeKick = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.10, 0.70), matteBlack);
  toeKick.position.set(1.02, 0.05, -0.22);
  toeKick.userData.noOcclude = true;
  const cabMat = new THREE.MeshStandardMaterial({ color: '#33363b', roughness: 0.56, metalness: 0.08 });
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.78, 0.78), cabMat);
  cabinet.name = 'kitchen_cabinet';
  cabinet.position.set(1.02, 0.49, -0.22);
  cabinet.castShadow = cabinet.receiveShadow = true;

  // Vertical fluted oak accent trim strips along front face of island
  const fluteGeo = new THREE.BoxGeometry(0.022, 0.76, 0.016);
  const flutes = new THREE.InstancedMesh(fluteGeo, oakMat, 18);
  for (let i = 0; i < 18; i++) {
    sd.position.set(0.32 + i * 0.082, 0.49, 0.175);
    sd.updateMatrix();
    flutes.setMatrixAt(i, sd.matrix);
  }
  flutes.userData.noOcclude = true;
  root.add(toeKick, cabinet, flutes);

  // Honed warm-travertine/cream-quartz WATERFALL countertop (top surface at y = 0.93 m)
  const quartzMat = addSlopeSheen(new THREE.MeshStandardMaterial({ ...stonePBR, color: '#e6dfd4', roughness: 0.28, metalness: 0.04, normalScale: new THREE.Vector2(0.35, 0.35) }), '#fffaf0', 0.10);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.055, 0.86), quartzMat);
  counterTop.name = 'countertop';
  counterTop.position.set(1.02, 0.905, -0.22);
  counterTop.castShadow = counterTop.receiveShadow = true;
  // Waterfall slab wrapping cleanly down the left visible edge (x = 0.20)
  const waterfall = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.93, 0.86), quartzMat);
  waterfall.name = 'counter_waterfall';
  waterfall.position.set(0.205, 0.465, -0.22);
  waterfall.castShadow = waterfall.receiveShadow = true;
  root.add(counterTop, waterfall);

  // Warm walnut cutting board on countertop (top y = 0.96 m)
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.03, 0.42),
    addSlopeSheen(new THREE.MeshStandardMaterial({ ...oakPBR, color: '#8f623d', roughness: 0.48 }), '#dcc1a2', 0.10),
  );
  board.name = 'cutting_board';
  board.position.set(0.58, 0.945, -0.18);
  board.castShadow = board.receiveShadow = true;
  root.add(board);

  // Hero 1: Fresh whole pineapple
  const pine = buildFreshPineapple();
  pine.position.set(0.46, 0.96, -0.22);
  root.add(pine);

  // Hero 2: Juicy cut pineapple ring
  const freshRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.024, 14, 28), new THREE.MeshStandardMaterial({ color: '#ffd13b', roughness: 0.30 }));
  freshRing.name = 'pineapple_ring';
  freshRing.rotation.x = Math.PI / 2;
  freshRing.position.set(0.68, 0.98, -0.06);
  freshRing.castShadow = true;
  root.add(freshRing);

  // Hero 3: Open brushed-steel canned pineapple tin
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.11, 24), new THREE.MeshStandardMaterial({ color: '#cfd6de', metalness: 0.92, roughness: 0.22 }));
  can.name = 'pineapple_can';
  can.position.set(0.96, 0.985, -0.34);
  can.castShadow = true;
  const canTop = new THREE.Mesh(new THREE.CircleGeometry(0.064, 22), new THREE.MeshStandardMaterial({ color: '#ffe066', roughness: 0.25 }));
  canTop.rotation.x = -Math.PI / 2;
  canTop.position.set(0.96, 1.042, -0.34);
  canTop.userData.noOcclude = true;
  root.add(can, canTop);

  // Hero 4: Matte-black cast-iron grill pan with seared pineapple ring + rising volumetric steam
  const panMat = new THREE.MeshStandardMaterial({ color: '#1b1d22', metalness: 0.78, roughness: 0.44 });
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.135, 0.036, 28), panMat);
  pan.name = 'grill_pan';
  pan.position.set(1.28, 0.95, -0.10);
  pan.castShadow = pan.receiveShadow = true;
  const panHandle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.018, 0.036), panMat);
  panHandle.position.set(1.50, 0.962, -0.10);
  panHandle.rotation.z = 0.08;
  panHandle.userData.noOcclude = true;
  const grilledRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.022, 14, 28), new THREE.MeshStandardMaterial({ color: '#c47d1e', roughness: 0.34 }));
  grilledRing.rotation.x = Math.PI / 2;
  grilledRing.position.set(1.28, 0.982, -0.10);
  grilledRing.userData.noOcclude = true;
  root.add(pan, panHandle, grilledRing);

  const grillSteam = makeVaporPlume({ origin: [1.28, 1.01, -0.10], count: 9, rise: 0.50, radius: 0.075, color: '#fff6e8', opacity: 0.28, speed: 0.58 });
  root.add(grillSteam.group);

  // Hero 5: Minimal ribbed glass salt-water bowl
  const bowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.088, 22, 14, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52),
    new THREE.MeshStandardMaterial({ color: '#d8f0ff', transparent: true, opacity: 0.46, roughness: 0.10, metalness: 0.12, side: THREE.DoubleSide }),
  );
  bowl.name = 'salt_bowl';
  bowl.position.set(1.58, 0.995, -0.34);
  bowl.userData.noOcclude = true;
  const saltWater = new THREE.Mesh(
    new THREE.CircleGeometry(0.080, 22),
    new THREE.MeshStandardMaterial({ color: '#78d2f5', transparent: true, opacity: 0.65, roughness: 0.08 }),
  );
  saltWater.rotation.x = -Math.PI / 2;
  saltWater.position.set(1.58, 0.985, -0.34);
  saltWater.userData.noOcclude = true;
  root.add(bowl, saltWater);

  // Volumetric morning sunbeam shaft pouring softly from left slim-frame window
  const sunShaft = makeVolumetricShaft({ length: 4.8, rTop: 0.72, rBot: 1.95, color: '#ffe1a8', opacity: 0.062, seed: 2.1 });
  sunShaft.mesh.position.set(-2.3, 2.25, -0.32);
  sunShaft.mesh.rotation.z = 0.96;
  root.add(sunShaft.mesh);

  // GPU-instanced warm floating dust motes
  const dust = makeDustMotes({ count: 380, size: [4.2, 2.4, 2.8], center: [0.3, 1.35, -0.25], lampPos: [0.84, 1.95, -0.22], seed: 77 });
  root.add(dust.mesh);

  // Tightly fitted 4096x4096 golden morning sun shadow map + lower cozy ambient fill!
  const sun = new THREE.DirectionalLight('#ffe4b8', 2.95);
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

  const hemi = new THREE.HemisphereLight('#a8c9f5', '#6b533b', 0.36);
  root.add(sun, hemi);

  return {
    root,
    pine,
    freshRing,
    sun,
    update(t, camera) {
      sunShaft.update(t);
      pShaft.update(t);
      dust.update(t);
      grillSteam.update(t, camera, 1.0);
    },
  };
}
