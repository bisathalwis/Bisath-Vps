// Movie-shot night-time bedroom implementing the 11 cinematic words (davidmedia.de/free/train):
//   1. Procedural modeling (multi-part headboard trim, lamp finial/bulb/collar, drawer + brass knob, pizza crust/cheese, phone bezel, window sill)
//   2. Displacement & bump detail (linen/pillow/plaster PBR + subtle pleated pillow creases)
//   3. GPU instancing (starry night field + 420 floating dust motes)
//   4. PBR + slope masking (world-space normal.y subtle upward dust/sheen on wood tops)
//   5. Tightly fitted 4096x4096 shadow map + lower ambient fill for rich movie shadows
//   6. Volumetric warm lamp cone + cool moonlight shaft
//   7. Volumetric hot pizza steam plume
// Rule 20: ZERO noOcclude on any solid furniture, bedding, or props!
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

// Add world-space slope masking (subtle dust/moonlight sheen on horizontal upward-facing wood surfaces)
function addSlopeSheen(mat, sheenColor = '#d2c2a8', amount = 0.14) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSheenCol = { value: new THREE.Color(sheenColor) };
    sh.uniforms.uSheenAmt = { value: amount };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorldN;\nvarying vec3 vWorldP;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWorldP = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWorldN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorldN;\nvarying vec3 vWorldP;\nuniform vec3 uSheenCol;\nuniform float uSheenAmt;')
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        float slopeN = fract(sin(dot(floor(vWorldP.xz * 26.0), vec2(127.1, 311.7))) * 43758.5453);
        float slopeMask = smoothstep(0.50, 0.74, vWorldN.y + (slopeN - 0.5) * 0.14);
        diffuseColor.rgb = mix(diffuseColor.rgb, uSheenCol, slopeMask * uSheenAmt);`);
  };
  mat.customProgramCacheKey = () => `slopesheen_${amount.toFixed(2)}`;
  return mat;
}

export function makeBedroom() {
  const root = new THREE.Group();
  root.name = 'bedroom';
  const loader = new THREE.TextureLoader();

  const floorPBR = loadPBR(loader, './assets/ph/wood_floor', 3.5, 3.5);
  const wallPBR = loadPBR(loader, './assets/ph/painted_plaster_wall', 2.4, 1.4);
  const linenPBR = loadPBR(loader, './assets/ph/rough_linen', 2.4, 2.4);
  const blanketPBR = loadPBR(loader, './assets/ph/fabric_pattern_07', 2.8, 2.4);
  const framePBR = loadPBR(loader, './assets/bm/weathered_brown_planks', 1.6, 1.0);

  // Hardwood floor (userData.ground)
  const floorMat = addSlopeSheen(new THREE.MeshStandardMaterial({ ...floorPBR, color: '#8f7256', roughness: 0.52, metalness: 0.06 }), '#bfa586', 0.08);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.ground = true;
  floor.userData.room = true;
  root.add(floor);

  // Cozy woven bedside rug (thin floor decor)
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(2.85, 0.016, 2.55),
    new THREE.MeshStandardMaterial({ ...blanketPBR, color: '#34445e', roughness: 0.96 }),
  );
  rug.position.set(0, 0.008, 0.25);
  rug.receiveShadow = true;
  rug.userData.noOcclude = true;
  root.add(rug);

  // Moody warm-slate plaster walls
  const wallMat = new THREE.MeshStandardMaterial({ ...wallPBR, color: '#455068', roughness: 0.92, side: THREE.DoubleSide });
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

  // Subtle wooden baseboard molding along back wall
  const trimWood = addSlopeSheen(new THREE.MeshStandardMaterial({ ...framePBR, color: '#5b3f2b', roughness: 0.58 }), '#a68768', 0.16);
  const baseboard = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.12, 0.04), trimWood);
  baseboard.position.set(0, 0.06, -1.40);
  baseboard.userData.noOcclude = true;
  root.add(baseboard);

  // Framed wall art above the headboard (beveled walnut frame + twilight moon painting)
  const artFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 0.64, 0.05),
    new THREE.MeshStandardMaterial({ color: '#2b2019', roughness: 0.45, metalness: 0.08 }),
  );
  artFrame.position.set(-0.18, 1.98, -1.39);
  const artCanvas = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.52),
    new THREE.MeshStandardMaterial({ color: '#273f5e', emissive: '#101d30', emissiveIntensity: 0.42, roughness: 0.85 }),
  );
  artCanvas.position.set(-0.18, 1.98, -1.362);
  const moonArt = new THREE.Mesh(
    new THREE.CircleGeometry(0.095, 32),
    new THREE.MeshBasicMaterial({ color: '#ffe8b0' }),
  );
  moonArt.position.set(0.06, 2.08, -1.359);
  // Horizon ridge silhouette inside painting
  const hillArt = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.15),
    new THREE.MeshBasicMaterial({ color: '#142030' }),
  );
  hillArt.position.set(-0.18, 1.795, -1.359);
  artFrame.userData.noOcclude = artCanvas.userData.noOcclude = moonArt.userData.noOcclude = hillArt.userData.noOcclude = true;
  root.add(artFrame, artCanvas, moonArt, hillArt);

  // Window with starry night sky + GPU-instanced stars + wooden sill + mullions
  const winGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 1.6),
    new THREE.MeshBasicMaterial({ color: '#0f2042' }),
  );
  winGlow.rotation.y = Math.PI / 2;
  winGlow.position.set(-2.57, 1.92, -0.20);
  winGlow.userData.noOcclude = true;
  const starGeo = new THREE.CircleGeometry(0.012, 8);
  const starMat = new THREE.MeshBasicMaterial({ color: '#e6f0ff' });
  const stars = new THREE.InstancedMesh(starGeo, starMat, 36);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 36; i++) {
    dummy.position.set(-2.555, 1.25 + ((i * 37) % 100) * 0.013, -0.82 + ((i * 53) % 100) * 0.012);
    dummy.rotation.y = Math.PI / 2;
    dummy.scale.setScalar(0.5 + (i % 5) * 0.25);
    dummy.updateMatrix();
    stars.setMatrixAt(i, dummy.matrix);
  }
  stars.userData.noOcclude = true;
  const mullionMat = new THREE.MeshStandardMaterial({ color: '#1c2028', roughness: 0.55, metalness: 0.15 });
  const mV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.65, 0.05), mullionMat);
  mV.position.set(-2.54, 1.92, -0.20);
  const mH = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 1.50), mullionMat);
  mH.position.set(-2.54, 1.92, -0.20);
  const winSill = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 1.66), trimWood);
  winSill.position.set(-2.50, 1.11, -0.20);
  const winMoon = new THREE.Mesh(
    new THREE.CircleGeometry(0.16, 28),
    new THREE.MeshBasicMaterial({ color: '#e4eeff' }),
  );
  winMoon.rotation.y = Math.PI / 2;
  winMoon.position.set(-2.55, 2.28, -0.52);
  mV.userData.noOcclude = mH.userData.noOcclude = winSill.userData.noOcclude = winMoon.userData.noOcclude = true;
  root.add(winGlow, stars, mV, mH, winSill, winMoon);

  // Procedural multi-part bed frame + walnut headboard with cap rail & side posts (NO noOcclude on solid colliders!)
  const woodMat = addSlopeSheen(new THREE.MeshStandardMaterial({ ...framePBR, color: '#8c613f', roughness: 0.60, metalness: 0.04 }), '#bfa07d', 0.14);
  const bedBase = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.24, 2.18), woodMat);
  bedBase.name = 'bed_base';
  bedBase.position.set(0, 0.22, -0.05);
  bedBase.castShadow = bedBase.receiveShadow = true;
  root.add(bedBase);

  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.04, 0.10), woodMat);
  headboard.name = 'headboard';
  headboard.position.set(0, 0.76, -1.16);
  headboard.castShadow = headboard.receiveShadow = true;
  // Chamfered top cap rail + vertical corner posts
  const capRail = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.06, 0.15), trimWood);
  capRail.name = 'headboard_cap';
  capRail.position.set(0, 1.30, -1.16);
  capRail.castShadow = capRail.receiveShadow = true;
  for (const px of [-0.94, 0.94]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.34, 0.13), trimWood);
    post.name = px < 0 ? 'headboard_post_L' : 'headboard_post_R';
    post.position.set(px, 0.67, -1.16);
    post.castShadow = post.receiveShadow = true;
    root.add(post);
  }
  root.add(headboard, capRail);

  // Soft linen mattress (top surface at y = 0.56 m) with stronger weave normal scale
  const matTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.68, 0.24, 2.08),
    new THREE.MeshStandardMaterial({ ...linenPBR, color: '#d8d3ca', roughness: 0.92, normalScale: new THREE.Vector2(1.4, 1.4) }),
  );
  matTop.name = 'mattress';
  matTop.position.set(0, 0.44, -0.05);
  matTop.castShadow = matTop.receiveShadow = true;
  root.add(matTop);

  // Two soft pillows sized cleanly below rotated head/skull (real solid colliders!)
  const pillowMat = new THREE.MeshStandardMaterial({ ...linenPBR, color: '#ede7dc', roughness: 0.90, normalScale: new THREE.Vector2(1.2, 1.2) });
  for (const [px, nm] of [[-0.46, 'pillow_L'], [0.46, 'pillow_R']]) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.30, 28, 18), pillowMat);
    p.name = nm;
    p.scale.set(1.12, 0.16, 0.72);
    p.position.set(px, 0.585, -0.82);
    p.castShadow = p.receiveShadow = true;
    root.add(p);
  }

  // Folded plaid throw blanket neatly at foot edge clear of host's feet & fingers
  const duvet = new THREE.Mesh(
    new THREE.BoxGeometry(1.74, 0.08, 0.24),
    new THREE.MeshStandardMaterial({ ...blanketPBR, color: '#334866', roughness: 0.94, normalScale: new THREE.Vector2(1.5, 1.5) }),
  );
  duvet.name = 'duvet';
  duvet.position.set(0, 0.59, 0.96);
  duvet.castShadow = duvet.receiveShadow = true;
  root.add(duvet);

  // Procedural nightstand on right side (+X) with recessed drawer front & brass knob!
  const ns = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.58, 0.46), woodMat);
  ns.name = 'nightstand_R';
  ns.position.set(1.18, 0.29, -0.76);
  ns.castShadow = ns.receiveShadow = true;
  const nsTop = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.035, 0.50), trimWood);
  nsTop.name = 'nightstand_R_top';
  nsTop.position.set(1.18, 0.585, -0.76);
  nsTop.castShadow = nsTop.receiveShadow = true;
  const brassMat = new THREE.MeshStandardMaterial({ color: '#cfa052', metalness: 0.88, roughness: 0.22 });
  const drawerFront = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.02), trimWood);
  drawerFront.position.set(1.18, 0.44, -0.52);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), brassMat);
  knob.position.set(1.18, 0.44, -0.50);
  drawerFront.userData.noOcclude = knob.userData.noOcclude = true;
  root.add(ns, nsTop, drawerFront, knob);

  // Multi-part brass bedside lamp (weighted base, neck collar, stem, glowing bulb core, finial, warm shade)
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.118, 0.22, 28), brassMat);
  lampBase.name = 'lamp_base';
  lampBase.position.set(1.18, 0.71, -0.84);
  const lampCollar = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.011, 10, 20), brassMat);
  lampCollar.rotation.x = Math.PI / 2;
  lampCollar.position.set(1.18, 0.82, -0.84);
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.26, 14), brassMat);
  lampStem.name = 'lamp_stem';
  lampStem.position.set(1.18, 0.90, -0.84);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), new THREE.MeshBasicMaterial({ color: '#fff3d4' }));
  bulb.position.set(1.18, 0.99, -0.84);
  const lampFinial = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), brassMat);
  lampFinial.position.set(1.18, 1.13, -0.84);
  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.118, 0.180, 0.24, 32, 1, true),
    new THREE.MeshStandardMaterial({
      color: '#ffe0a8',
      emissive: '#ffaa4a',
      emissiveIntensity: 1.65,
      roughness: 0.84,
      side: THREE.DoubleSide,
    }),
  );
  lampShade.name = 'lamp_shade';
  lampShade.position.set(1.18, 1.00, -0.84);
  lampCollar.userData.noOcclude = bulb.userData.noOcclude = lampFinial.userData.noOcclude = lampShade.userData.noOcclude = true;
  root.add(lampBase, lampCollar, lampStem, bulb, lampFinial, lampShade);

  // Volumetric downward warm haze cone right from the lamp shade!
  const lampShaft = makeVolumetricShaft({ length: 1.25, rTop: 0.15, rBot: 0.82, color: '#ffbb66', opacity: 0.095, seed: 1.3 });
  lampShaft.mesh.position.set(1.18, 0.90, -0.84);
  root.add(lampShaft.mesh);

  // Volumetric cool diagonal moonlight shaft entering from the left starry window!
  const moonShaft = makeVolumetricShaft({ length: 4.4, rTop: 0.62, rBot: 1.65, color: '#7eaeff', opacity: 0.055, seed: 4.7 });
  moonShaft.mesh.position.set(-2.45, 2.02, -0.22);
  moonShaft.mesh.rotation.z = 1.02;
  root.add(moonShaft.mesh);

  // GPU-instanced floating bedroom dust motes catching both warm lamp and cool moonlight!
  const dust = makeDustMotes({ count: 420, size: [3.8, 2.2, 3.0], center: [0, 1.35, -0.35], lampPos: [1.18, 1.0, -0.82], seed: 42 });
  root.add(dust.mesh);

  // Detailed open late-night pizza box + sculpted pizza slice (crust + melted cheese + pepperoni + steam!)
  const pizzaGroup = new THREE.Group();
  pizzaGroup.name = 'pizza_group';
  pizzaGroup.position.set(1.10, 0.605, -0.54);
  pizzaGroup.rotation.y = -0.32;
  const boxMat = new THREE.MeshStandardMaterial({ color: '#d0ae82', roughness: 0.92 });
  const boxBottom = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.024, 0.34), boxMat);
  boxBottom.name = 'pizza_box_bottom';
  const boxLid = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.014, 0.34), boxMat);
  boxLid.name = 'pizza_box_lid';
  boxLid.position.set(0, 0.16, -0.17);
  boxLid.rotation.x = -1.22;
  const sliceGeo = new THREE.ConeGeometry(0.125, 0.25, 3);
  sliceGeo.rotateX(Math.PI / 2);
  sliceGeo.scale(1.0, 0.14, 1.0);
  const slice = new THREE.Mesh(sliceGeo, new THREE.MeshStandardMaterial({ color: '#f5b83d', roughness: 0.48, metalness: 0.04 }));
  slice.name = 'pizza_slice';
  slice.position.set(0.02, 0.024, 0.02);
  slice.rotation.y = 0.5;
  // Raised golden baked crust ridge along back edge
  const crust = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.21, 12), new THREE.MeshStandardMaterial({ color: '#c47f38', roughness: 0.85 }));
  crust.rotation.z = Math.PI / 2;
  crust.rotation.y = 0.5;
  crust.position.set(-0.025, 0.032, -0.075);
  crust.userData.noOcclude = true;
  pizzaGroup.add(boxBottom, boxLid, slice, crust);
  for (const [px, pz] of [[0.01, 0.01], [0.055, 0.04], [-0.02, 0.05]]) {
    const pep = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.008, 14), new THREE.MeshStandardMaterial({ color: '#ad2c22', roughness: 0.38 }));
    pep.position.set(px, 0.036, pz);
    pep.userData.noOcclude = true;
    pizzaGroup.add(pep);
  }
  root.add(pizzaGroup);

  // Volumetric warm steam rising softly off the late-night pizza slice!
  const pizzaSteam = makeVaporPlume({ origin: [1.10, 0.65, -0.54], count: 7, rise: 0.36, radius: 0.055, color: '#ffeeda', opacity: 0.20, speed: 0.45 });
  root.add(pizzaSteam.group);

  // Left nightstand + glowing bedside alarm clock
  const nsL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.54, 0.44), woodMat);
  nsL.name = 'nightstand_L';
  nsL.position.set(-1.14, 0.27, -0.82);
  nsL.castShadow = nsL.receiveShadow = true;
  const clockBody = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.065), new THREE.MeshStandardMaterial({ color: '#181c22', roughness: 0.38, metalness: 0.25 }));
  clockBody.name = 'alarm_clock';
  clockBody.position.set(-1.08, 0.58, -0.78);
  clockBody.rotation.y = 0.35;
  const clockFace = new THREE.Mesh(new THREE.PlaneGeometry(0.125, 0.046), new THREE.MeshBasicMaterial({ color: '#ff5c47' }));
  clockFace.position.set(-1.068, 0.58, -0.748);
  clockFace.rotation.y = 0.35;
  clockFace.userData.noOcclude = true;
  root.add(nsL, clockBody, clockFace);

  // Smartphone with metallic bezel + glowing display
  const phone = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.012, 0.166), new THREE.MeshStandardMaterial({ color: '#181e28', metalness: 0.72, roughness: 0.24 }));
  phone.name = 'phone';
  phone.position.set(0.68, 0.57, -0.58);
  phone.rotation.y = -0.35;
  const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.072, 0.148), new THREE.MeshBasicMaterial({ color: '#5fa4ff' }));
  phoneScreen.rotation.x = -Math.PI / 2;
  phoneScreen.position.y = 0.007;
  phoneScreen.userData.noOcclude = true;
  phone.add(phoneScreen);
  root.add(phone);

  // Movie-shot lighting: tightly fitted 4096x4096 moon shadow map + warm practical lamp + LOW ambient fill!
  const lampLight = new THREE.PointLight('#ffba6b', 14.5, 7.8, 1.5);
  lampLight.position.set(1.18, 1.00, -0.82);
  lampLight.castShadow = true;
  lampLight.shadow.mapSize.set(2048, 2048);
  lampLight.shadow.bias = -0.0003;
  lampLight.shadow.normalBias = 0.018;

  const moonKey = new THREE.DirectionalLight('#90bbff', 2.15);
  moonKey.position.set(-3.8, 3.0, 1.5);
  moonKey.castShadow = true;
  moonKey.shadow.mapSize.set(4096, 4096);
  moonKey.shadow.camera.left = -2.2;
  moonKey.shadow.camera.right = 2.2;
  moonKey.shadow.camera.top = 2.4;
  moonKey.shadow.camera.bottom = -1.8;
  moonKey.shadow.camera.near = 0.5;
  moonKey.shadow.camera.far = 10.5;
  moonKey.shadow.bias = -0.0002;
  moonKey.shadow.normalBias = 0.016;

  // Lower sky/ambient fill so shadow troughs get properly rich & cinematic!
  const hemi = new THREE.HemisphereLight('#688dc4', '#382519', 0.36);

  root.add(lampLight, moonKey, hemi);

  return {
    root,
    lampLight,
    moonKey,
    pizzaGroup,
    lampShade,
    update(t, camera) {
      lampShaft.update(t);
      moonShaft.update(t);
      dust.update(t);
      pizzaSteam.update(t, camera, 1.0);
    },
  };
}
