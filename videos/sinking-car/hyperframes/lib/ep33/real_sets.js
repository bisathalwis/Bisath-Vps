// Real Photorealistic Mountain River Valley Environment (Poly Haven CC0 HDRI + PBR textures!)
//   - HDRI sky & specular environment: assets/hdris/overcast_1k.hdr
//   - Displaced rocky mountains + grassy riverbanks: mountain_rock & grass PBR (col/nrm/rough)
//   - Wet cracked asphalt highway bridge + weathered concrete piers + breakable guardrail sparks
//   - Sandy pebble riverbed PBR + swaying ribbon kelp + 32 swimming silver-blue river fishes
//   - Natural emerald river surface + 540x960 Fresnel planar reflection + volumetric god-rays + 8 particle sims
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { clamp, lerp, mulberry } from '../core.js';
import {
  makeChamferBoxGeo,
  makePlanarReflector,
  makeVolumetricLight,
  makeParticleSim,
  makeGPUInstancedField,
} from '../vfx9.js';

const _tl = new THREE.TextureLoader();
function pbrSet(name, rx = 4, ry = 4) {
  const prep = (url, srgb) => {
    const t = _tl.load(url);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return {
    map: prep(`assets/real_pbr/${name}_col.jpg`, true),
    normalMap: prep(`assets/real_pbr/${name}_nrm.jpg`, false),
    roughnessMap: prep(`assets/real_pbr/${name}_rough.jpg`, false),
  };
}

/** Deterministic fBM noise for natural sculpted mountain ridges & riverbed dunes */
function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise2(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  return lerp(
    lerp(hash2(ix, iz), hash2(ix + 1, iz), ux),
    lerp(hash2(ix, iz + 1), hash2(ix + 1, iz + 1), ux),
    uz,
  );
}
function fbm(x, z) {
  return noise2(x, z) * 0.55 + noise2(x * 2.1, z * 2.1) * 0.28 + noise2(x * 4.3, z * 4.3) * 0.17;
}

export async function makeRealRiverWorld(renderer, scene) {
  const root = new THREE.Group();
  root.name = 'real_river_valley';

  // ---- 1. Real Photo-Captured Overcast Sky HDRI (background + crisp car reflections!) ----
  const rgbe = new RGBELoader();
  const hdrTex = await rgbe.loadAsync('assets/hdris/overcast_1k.hdr');
  hdrTex.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envMap = pmrem.fromEquirectangular(hdrTex).texture;
  scene.environment = envMap;
  scene.environmentIntensity = 0.88;
  scene.background = hdrTex;
  scene.backgroundBlurriness = 0.04;
  pmrem.dispose();

  // ---- 2. Cinematic Daylight Key + Cool River Fill + Soft Rim ----
  const sun = new THREE.DirectionalLight(0xf6f8ff, 2.8);
  sun.position.set(16, 28, -14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -16; sun.shadow.camera.right = 16;
  sun.shadow.camera.top = 16; sun.shadow.camera.bottom = -16;
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  const fill = new THREE.DirectionalLight(0x88c8d8, 1.1);
  fill.position.set(-14, 6, 12);
  const hemi = new THREE.HemisphereLight(0xdce8f0, 0x264442, 0.95);
  root.add(sun, fill, hemi);

  // ---- 3. Real Displaced Rocky Mountain Valley + Grassy Riverbanks + Sandy Pebble Riverbed ----
  const riverTex = pbrSet('riverbed', 12, 12);
  const rockTex = pbrSet('mountain_rock', 10, 10);
  const grassTex = pbrSet('grass', 14, 14);

  // Continuous terrain: deep river channel (|x| < 12) -> lush grassy banks (12..24) -> jagged rocky mountains (24..90)!
  const terrGeo = new THREE.PlaneGeometry(180, 180, 96, 96);
  terrGeo.rotateX(-Math.PI / 2);
  const pos = terrGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const n = fbm(x * 0.055, z * 0.055);
    const dChannel = Math.max(0, Math.abs(x) - 11.5);
    // Keep front/rear river channel open while towering mountains rise dramatically around the valley!
    const dist = Math.hypot(x * 0.85, (z + 22) * 0.55);
    let y = -5.4 + n * 0.65;
    if (dChannel > 0) {
      y += Math.pow(dChannel / 18.0, 1.55) * (6.5 + n * 16.0);
    }
    if (z < -26) {
      const bz = (-26 - z) / 28.0;
      y += Math.pow(bz, 1.45) * (10.0 + n * 24.0);
    }
    if (dist > 34) {
      y += Math.pow((dist - 34) / 38.0, 1.35) * (8.0 + n * 18.0);
    }
    pos.setY(i, y);
  }
  terrGeo.computeVertexNormals();
  // Vertex-color blend: riverbed sand -> lush bank grass -> grey mountain granite!
  const cols = new Float32Array(pos.count * 3);
  const cSand = new THREE.Color('#6a6354');
  const cGrass = new THREE.Color('#3b5632');
  const cRock = new THREE.Color('#5a5e63');
  const tmpC = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y < -0.6) tmpC.copy(cSand);
    else if (y < 4.5) tmpC.copy(cSand).lerp(cGrass, clamp((y + 0.6) / 4.2, 0, 1));
    else tmpC.copy(cGrass).lerp(cRock, clamp((y - 4.5) / 7.5, 0, 1));
    cols[i * 3] = tmpC.r; cols[i * 3 + 1] = tmpC.g; cols[i * 3 + 2] = tmpC.b;
  }
  terrGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    normalMap: rockTex.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: rockTex.roughnessMap,
    roughness: 0.92,
    metalness: 0.0,
  });
  const terrain = new THREE.Mesh(terrGeo, terrainMat);
  terrain.receiveShadow = true;
  terrain.userData.noOcclude = true;
  root.add(terrain);

  // Detailed sandy/pebble riverbed patch directly under the bridge & sinking car
  const bedPatch = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 42),
    new THREE.MeshStandardMaterial({ ...riverTex, roughness: 0.95 }),
  );
  bedPatch.rotation.x = -Math.PI / 2; bedPatch.position.y = -5.0;
  bedPatch.receiveShadow = true; bedPatch.userData.noOcclude = true;
  root.add(bedPatch);

  // Real jagged displaced mossy boulders sunk cleanly into riverbed & banks (ZERO sphere balls!)
  const boulderGeo = new THREE.DodecahedronGeometry(0.52, 1);
  const bPos = boulderGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const bx = bPos.getX(i), by = bPos.getY(i), bz = bPos.getZ(i);
    const n = 0.72 + fbm(bx * 2.4 + 3.1, bz * 2.4 + by * 1.9) * 0.56;
    bPos.setXYZ(i, bx * n * 1.35, by * n * 0.58, bz * n * 1.15);
  }
  boulderGeo.computeVertexNormals();
  const boulderMat = new THREE.MeshStandardMaterial({ ...rockTex, color: '#6b706a', roughness: 0.94, metalness: 0.0 });
  const boulders = makeGPUInstancedField({
    geometry: boulderGeo, material: boulderMat, count: 72, seed: 303, swayAmp: 0,
    placeFn: (i, r) => {
      const bank = i % 3 === 0;
      const side = r() > 0.5 ? 1 : -1;
      return {
        pos: bank ? [side * (11.5 + r() * 3.5), 0.12 + r() * 0.55, -18 + r() * 36] : [(r() - 0.5) * 18, -4.92, (r() - 0.5) * 20],
        rot: [r() * 0.35, r() * 6.28, r() * 0.35],
        scale: bank ? (1.1 + r() * 1.9) : (0.65 + r() * 1.25),
      };
    },
  });
  boulders.mesh.userData.noOcclude = true;
  root.add(boulders.mesh);

  // Lush riverbank grass tufts along shoreline edges!
  const grassBladeGeo = new THREE.PlaneGeometry(0.32, 0.72); grassBladeGeo.translate(0, 0.36, 0);
  const grassBladeMat = new THREE.MeshStandardMaterial({ ...grassTex, color: '#5c7c48', roughness: 0.88, side: THREE.DoubleSide });
  const bankGrass = makeGPUInstancedField({
    geometry: grassBladeGeo, material: grassBladeMat, count: 220, seed: 616, swayAmp: 0.08, swayFreq: 1.3,
    placeFn: (i, r) => {
      const side = r() > 0.5 ? 1 : -1;
      return {
        pos: [side * (12.0 + r() * 9.0), 0.25 + r() * 1.4, -24 + r() * 36],
        rot: [0, r() * Math.PI, 0],
        scale: 0.8 + r() * 1.5,
      };
    },
  });
  bankGrass.mesh.userData.noOcclude = true;
  root.add(bankGrass.mesh);

  // ---- 4. COMPLETE GROUNDED 180m Asphalt Highway Bridge anchored inside BOTH Mountain Banks! ----
  const concMat = new THREE.MeshStandardMaterial({ ...pbrSet('concrete', 18, 1), roughness: 0.85 });
  const asphaltMat = new THREE.MeshStandardMaterial({ ...pbrSet('asphalt', 36, 2), roughness: 0.58, metalness: 0.08 });
  const yellowMat = new THREE.MeshBasicMaterial({ color: '#f2c134' });
  const railMat = new THREE.MeshStandardMaterial({ color: '#cfd6dc', metalness: 0.88, roughness: 0.30 });

  const bridgeDeck = new THREE.Mesh(makeChamferBoxGeo(180, 0.92, 8.6, { bevel: 0.08 }), concMat);
  bridgeDeck.position.set(0, 3.52, 10.4); bridgeDeck.userData.noOcclude = true;
  const roadTop = new THREE.Mesh(new THREE.PlaneGeometry(180, 7.8), asphaltMat);
  roadTop.rotation.x = -Math.PI / 2; roadTop.position.set(0, 4.05, 10.4);
  roadTop.receiveShadow = true; roadTop.userData.noOcclude = true;
  root.add(bridgeDeck, roadTop);

  // Continuous dashed yellow highway center lines across the full 180 m span
  for (let lx = -84; lx <= 84; lx += 3.2) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.20), yellowMat);
    dash.rotation.x = -Math.PI / 2; dash.position.set(lx, 4.075, 10.4);
    root.add(dash);
  }
  // Massive concrete bridge piers & bank abutments anchored deep into mountains on both sides!
  for (const px of [-24, -12, 12, 24]) {
    const pier = new THREE.Mesh(makeChamferBoxGeo(2.4, 10.2, 4.2, { bevel: 0.12 }), concMat);
    pier.position.set(px, -1.4, 10.4); pier.userData.noOcclude = true;
    root.add(pier);
  }
  // Solid concrete embankment walls connecting bridge ends seamlessly into cliffs
  for (const sx of [-1, 1]) {
    const abut = new THREE.Mesh(makeChamferBoxGeo(48, 12, 10.5, { bevel: 0.2 }), concMat);
    abut.position.set(sx * 52, -1.8, 10.4); abut.userData.noOcclude = true;
    root.add(abut);
  }
  // Continuous guardrails along entire span (-90..+90) with broken smash gap at x = 0!
  for (const ry of [4.45, 4.92]) {
    const railL = new THREE.Mesh(makeChamferBoxGeo(86, 0.13, 0.12, { bevel: 0.02 }), railMat);
    railL.position.set(-45.5, ry, 6.25);
    const railR = new THREE.Mesh(makeChamferBoxGeo(86, 0.13, 0.12, { bevel: 0.02 }), railMat);
    railR.position.set(45.5, ry, 6.25);
    const railBack = new THREE.Mesh(makeChamferBoxGeo(180, 0.13, 0.12, { bevel: 0.02 }), railMat);
    railBack.position.set(0, ry, 14.55);
    root.add(railL, railR, railBack);
  }
  const smashRails = [];
  const sRnd = mulberry(909);
  for (let i = 0; i < 6; i++) {
    const ch = new THREE.Mesh(makeChamferBoxGeo(1.1 + sRnd() * 0.5, 0.14, 0.12, { bevel: 0.02 }), railMat);
    ch.userData.base = new THREE.Vector3(-1.4 + i * 0.55, 4.45 + (i % 2) * 0.44, 6.25);
    ch.userData.vel = new THREE.Vector3((sRnd() - 0.5) * 4.5, 1.4 + sRnd() * 2.8, -(4.6 + sRnd() * 4.2));
    ch.userData.rot = new THREE.Vector3((sRnd() - 0.5) * 12, (sRnd() - 0.5) * 12, (sRnd() - 0.5) * 12);
    ch.position.copy(ch.userData.base);
    ch.userData.motionBlurScale = 2.4;
    root.add(ch); smashRails.push(ch);
  }
  for (const lx of [-18, -6, 6, 18]) {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.6, 12), railMat);
    lamp.position.set(lx, 6.3, 6.55);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), new THREE.MeshBasicMaterial({ color: '#ffefc8' }));
    bulb.position.set(lx, 8.6, 6.55);
    const lp = new THREE.PointLight('#ffdfaa', 2.8, 16, 2);
    lp.position.set(lx, 8.3, 6.55);
    root.add(lamp, bulb, lp);
  }

  // ---- 5. Natural Emerald River Surface + Real Fresnel Planar Reflection ----
  const waterUniforms = { uTime: { value: 0 } };
  const waterMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: waterUniforms,
    vertexShader: `
      uniform float uTime; varying vec3 vWPos;
      void main(){
        vec3 p = position;
        p.z += sin(p.x * 0.65 + uTime * 2.1) * 0.055 + cos(p.y * 0.9 - uTime * 1.6) * 0.045;
        vec4 wp = modelMatrix * vec4(p, 1.0); vWPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime; varying vec3 vWPos;
      void main(){
        float d = length(vWPos.xz);
        float sh = 0.5 + 0.5 * sin(vWPos.x * 2.0 + uTime * 2.4) * cos(vWPos.z * 1.8 - uTime * 1.8);
        float ring = smoothstep(0.18, 0.0, abs(fract(d * 0.35 - uTime * 0.45) - 0.5)) * smoothstep(7.5, 0.8, d);
        vec3 deep = vec3(0.05, 0.21, 0.24);
        vec3 mid = vec3(0.12, 0.38, 0.42);
        vec3 col = mix(deep, mid, sh * 0.55 + ring * 0.45);
        gl_FragColor = vec4(col, cameraPosition.y < 0.0 ? 0.28 : 0.48);
      }
    `,
  });
  const waterSurface = new THREE.Mesh(new THREE.PlaneGeometry(110, 110, 72, 72), waterMat);
  waterSurface.rotation.x = -Math.PI / 2; waterSurface.position.y = -0.02;
  waterSurface.userData.noOcclude = true;
  root.add(waterSurface);

  // HIGH-CLARITY REAL Fresnel planar mirror reflection on the river surface!
  const riverReflector = makePlanarReflector(new THREE.PlaneGeometry(68, 72), {
    texWidth: 720, texHeight: 1280, color: '#2b555f', reflectivity: 0.90, fresnelPower: 1.6, blurRadius: 0.5, opacity: 0.68,
  });
  riverReflector.mesh.rotation.x = -Math.PI / 2; riverReflector.mesh.position.y = 0.02;
  root.add(riverReflector.mesh);

  // ---- 6. Living River Ecosystem: Swaying Kelp & 32 Sculpted Swimming Fishes ----
  // Tapered organic wavy river kelp / ribbon weeds (ZERO flat paper rectangles!)
  const kelpGeo = new THREE.PlaneGeometry(0.18, 2.2, 2, 10);
  kelpGeo.translate(0, 1.1, 0);
  const kp = kelpGeo.attributes.position;
  for (let i = 0; i < kp.count; i++) {
    const ky = clamp(kp.getY(i) / 2.2, 0.0, 1.0);
    const taper = Math.max(0.06, 1.0 - Math.pow(ky, 1.15) * 0.94);
    kp.setX(i, kp.getX(i) * taper + Math.sin(ky * 5.2) * 0.11 * ky);
    kp.setZ(i, Math.cos(ky * 4.4) * 0.08 * ky);
  }
  kelpGeo.computeVertexNormals();
  const kelpMat = new THREE.MeshStandardMaterial({ color: '#1b4e34', roughness: 0.78, side: THREE.DoubleSide });
  const kelpCount = 135;
  const kelpMesh = new THREE.InstancedMesh(kelpGeo, kelpMat, kelpCount);
  kelpMesh.userData.noOcclude = true;
  const kelpData = [];
  const kRnd = mulberry(717);
  for (let i = 0; i < kelpCount; i++) {
    const ang = kRnd() * Math.PI * 2, rad = 1.9 + kRnd() * 8.5;
    kelpData.push({ x: Math.cos(ang) * rad, z: Math.sin(ang) * rad - 0.5, h: 0.65 + kRnd() * 1.4, w: 0.7 + kRnd() * 0.85, ry: kRnd() * Math.PI * 2, ph: kRnd() * 6.28 });
  }
  root.add(kelpMesh);

  const fishGroup = new THREE.Group();
  const fishBodyGeo = new THREE.SphereGeometry(0.085, 10, 8); fishBodyGeo.scale(0.45, 0.72, 2.1);
  const fishTailGeo = new THREE.ConeGeometry(0.075, 0.16, 4); fishTailGeo.rotateX(Math.PI / 2); fishTailGeo.scale(0.28, 1.1, 1.0);
  const fishMat = new THREE.MeshPhysicalMaterial({ color: '#b4dceb', metalness: 0.62, roughness: 0.22, clearcoat: 0.85 });
  const fishes = [];
  const fRnd = mulberry(313);
  for (let i = 0; i < 32; i++) {
    const fg = new THREE.Group();
    const body = new THREE.Mesh(fishBodyGeo, fishMat);
    const tail = new THREE.Mesh(fishTailGeo, fishMat); tail.position.z = -0.20;
    fg.add(body, tail); fg.scale.setScalar(0.65 + fRnd() * 1.15);
    fishes.push({ g: fg, tail, rad: 2.3 + fRnd() * 3.8, y0: -0.75 - fRnd() * 2.8, spd: 0.45 + fRnd() * 0.55, ph: fRnd() * 6.28, dir: fRnd() > 0.35 ? 1 : -1 });
    fishGroup.add(fg);
  }
  root.add(fishGroup);
  const _dum = new THREE.Object3D();

  // ---- 7. Volumetric Underwater God-Rays ----
  const shafts = [
    makeVolumetricLight({ origin: [3.2, 1.5, -2.5], target: [-0.6, -4.6, -0.2], rTop: 0.55, rBot: 2.55, color: '#9ce6f5', density: 0.105, anisotropyG: 0.62 }),
    makeVolumetricLight({ origin: [-2.6, 1.2, -3.2], target: [0.4, -4.8, 0.2], rTop: 0.45, rBot: 2.2, color: '#d4f4ff', density: 0.095, anisotropyG: 0.58 }),
  ];
  for (const sh of shafts) root.add(sh.mesh);

  // ---- 8. Active Particle Simulations (Sparks, Splash, Bubbles, Seep, Shatter Dust, Breath, Swim, Surface) ----
  const railSparks = makeParticleSim({ count: 260, origin: [0, 4.45, 6.25], burstTime: 0.62, lifeSpan: 0.85, speedRange: [3.2, 8.2], spreadCone: 1.2, emitRadius: 0.9, gravity: [0, -9.8, 0], drag: 0.30, sizeRange: [0.026, 0.062], colorStart: '#fff2aa', colorEnd: '#ff6a22', opacity: 0.98, additive: true, seed: 999 });
  const impactSplash = makeParticleSim({ count: 460, origin: [0, 0.35, -0.8], burstTime: 1.52, lifeSpan: 1.85, speedRange: [2.8, 7.6], spreadCone: 1.25, emitRadius: 1.5, gravity: [0, -7.8, 0], drag: 0.58, bounceY: 0.0, restitution: 0.25, sizeRange: [0.030, 0.095], colorStart: '#ffffff', colorEnd: '#a8dbe8', opacity: 0.90, additive: false, seed: 111 });
  const engineBubbles = makeParticleSim({ count: 220, origin: [0, -0.2, 1.4], burstTime: null, lifeSpan: 2.8, speedRange: [0.45, 1.4], spreadCone: 0.88, emitRadius: 0.9, gravity: [0, 1.35, 0], drag: 0.92, sizeRange: [0.014, 0.042], colorStart: '#e8fbff', colorEnd: '#7adcf5', opacity: 0.62, seed: 222 });
  const doorSeepJet = makeParticleSim({ count: 160, origin: [-0.72, 0.45, 0.12], burstTime: null, lifeSpan: 1.2, speedRange: [0.7, 2.0], spreadCone: 0.52, emitRadius: 0.18, gravity: [0, -1.8, 0], drag: 0.78, sizeRange: [0.016, 0.042], colorStart: '#e2fbff', colorEnd: '#68cce8', opacity: 0.54, seed: 444 });
  const shatterDust = makeParticleSim({ count: 280, origin: [-0.90, 0.92, -0.35], burstTime: 33.26, lifeSpan: 1.65, speedRange: [1.6, 5.2], spreadCone: 1.45, emitRadius: 0.38, gravity: [0, -3.2, 0], drag: 0.72, sizeRange: [0.018, 0.056], colorStart: '#ffffff', colorEnd: '#aeeeff', opacity: 0.90, additive: true, seed: 666 });
  const breathPuffs = makeParticleSim({ count: 90, origin: [-0.38, 0.85, -0.14], burstTime: null, lifeSpan: 1.8, speedRange: [0.18, 0.55], spreadCone: 0.45, emitRadius: 0.06, gravity: [0, 0.95, 0], drag: 0.92, sizeRange: [0.012, 0.032], colorStart: '#f4feff', colorEnd: '#9ce8fa', opacity: 0.72, seed: 515 });
  const swimTrail = makeParticleSim({ count: 200, origin: [-1.4, -0.8, -0.75], burstTime: null, lifeSpan: 2.0, speedRange: [0.35, 1.15], spreadCone: 0.78, emitRadius: 0.42, gravity: [0, 1.65, 0], drag: 0.86, sizeRange: [0.014, 0.040], colorStart: '#f2fdff', colorEnd: '#8ae4fa', opacity: 0.60, seed: 777 });
  const surfaceSplash = makeParticleSim({ count: 260, origin: [-1.55, 0.05, -0.75], burstTime: 38.28, lifeSpan: 1.25, speedRange: [1.2, 4.1], spreadCone: 1.05, emitRadius: 0.62, gravity: [0, -6.8, 0], drag: 0.72, bounceY: 0.0, restitution: 0.28, sizeRange: [0.020, 0.062], colorStart: '#ffffff', colorEnd: '#a4e8fc', opacity: 0.86, additive: false, seed: 333 });
  root.add(railSparks.mesh, impactSplash.mesh, engineBubbles.mesh, doorSeepJet.mesh, shatterDust.mesh, breathPuffs.mesh, swimTrail.mesh, surfaceSplash.mesh);

  const bubGeo = new THREE.SphereGeometry(0.016, 8, 8);
  const bubMat = new THREE.MeshPhysicalMaterial({ color: '#e6faff', roughness: 0.06, transparent: true, opacity: 0.34, clearcoat: 1.0 });
  const envBubbles = makeGPUInstancedField({ geometry: bubGeo, material: bubMat, count: 180, seed: 555, swayAmp: 0.16, swayFreq: 1.5, placeFn: (i, r) => ({ pos: [(r() - 0.5) * 10, -4.6 + r() * 4.4, (r() - 0.5) * 10], scale: 0.45 + r() * 1.4 }) });
  envBubbles.mesh.userData.noOcclude = true;
  root.add(envBubbles.mesh);

  function update(t, carPos, hostMouthW = null) {
    waterUniforms.uTime.value = t;
    riverReflector.setTimeTag(t);
    bankGrass.update(t);
    envBubbles.update(t);
    for (const sh of shafts) sh.update(t);
    for (const ch of smashRails) {
      if (t < 0.62) { ch.position.copy(ch.userData.base); ch.rotation.set(0, 0, 0); }
      else {
        const dt = t - 0.62;
        ch.position.set(ch.userData.base.x + ch.userData.vel.x * dt, Math.max(-4.9, ch.userData.base.y + ch.userData.vel.y * dt - 4.9 * dt * dt), ch.userData.base.z + ch.userData.vel.z * dt);
        ch.rotation.set(ch.userData.rot.x * dt, ch.userData.rot.y * dt, ch.userData.rot.z * dt);
      }
    }
    for (let i = 0; i < kelpCount; i++) {
      const k = kelpData[i];
      _dum.position.set(k.x, -4.98, k.z);
      _dum.rotation.set(Math.sin(t * 1.8 + k.ph) * 0.22, k.ry, Math.cos(t * 1.4 + k.ph) * 0.24);
      _dum.scale.set(k.w, k.h, k.w); _dum.updateMatrix(); kelpMesh.setMatrixAt(i, _dum.matrix);
    }
    kelpMesh.instanceMatrix.needsUpdate = true;

    const scatterS = (t >= 1.52 && t < 4.2) ? Math.exp(-(t - 1.52) * 1.2) : 0;
    const scatterG = (t >= 33.26 && t < 36.5) ? Math.exp(-(t - 33.26) * 1.1) : 0;
    const panic = scatterS * 2.8 + scatterG * 3.4;
    for (const f of fishes) {
      const ang = f.ph + t * f.spd * f.dir * (1 + panic * 0.45);
      const rad = f.rad + panic * 2.4;
      const fx = Math.cos(ang) * rad, fz = Math.sin(ang) * rad - 0.6;
      const fy = f.y0 + Math.sin(t * 1.6 + f.ph) * 0.28;
      f.g.position.set(fx, fy, fz);
      f.g.lookAt(Math.cos(ang + 0.08 * f.dir) * rad, fy, Math.sin(ang + 0.08 * f.dir) * rad - 0.6);
      f.tail.rotation.y = Math.sin(t * (10 + panic * 8) + f.ph) * 0.48;
    }

    railSparks.update(t);
    impactSplash.update(t);
    engineBubbles.setOrigin(carPos.x, carPos.y + 0.15, carPos.z + 1.1);
    engineBubbles.update(t);
    doorSeepJet.setOrigin(carPos.x - 0.72, carPos.y + 0.55, carPos.z + 0.12);
    doorSeepJet.mesh.visible = t >= 7.5 && t < 34.5;
    doorSeepJet.update(t);
    shatterDust.setOrigin(carPos.x - 0.92, carPos.y + 0.78, carPos.z - 0.35);
    shatterDust.update(t);
    if (hostMouthW) breathPuffs.setOrigin(hostMouthW.x, hostMouthW.y, hostMouthW.z);
    breathPuffs.mesh.visible = t >= 13.8 && t < 38.2;
    breathPuffs.update(t);
    swimTrail.setOrigin(-1.55 + Math.sin(t * 2.5) * 0.15, -1.25 + Math.sin(t * 1.8) * 0.25, -0.75);
    swimTrail.mesh.visible = t >= 34.4 && t < 41.5;
    swimTrail.update(t);
    surfaceSplash.update(t);
  }

  return { root, riverReflector, waterSurface, update };
}
