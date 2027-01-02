// Episode 33 (`sinking-car`) — Hyper-Realistic Bridge, Turquoise River & Underwater World
// ALL Rule 30 Pillars:
//   - Real overcast morning sky dome + distant misty pine shoreline + wet concrete bridge guardrail & lamp
//   - Fresnel planar river reflection (`makePlanarReflector`) + dynamic rippling GLSL water surface
//   - Volumetric morning underwater god-rays (`makeVolumetricLight`)
//   - Particle simulations (`makeParticleSim`): giant splash burst, rising engine/door bubbles, cabin foam, surface burst
//   - GPU instancing (`makeGPUInstancedField`): distant pine trees, submerged bubbles, rain/spray droplets, riverbed stones
//   - Poly Haven CC0 PBR maps (`tile`, `oak`, `walnut`)
import * as THREE from 'three';
import { clamp, lerp, mulberry } from '../core.js';
import {
  makeChamferBoxGeo,
  makeAdvancedPBRMat,
  makePlanarReflector,
  makeVolumetricLight,
  makeParticleSim,
  makeGPUInstancedField,
  makeSubsurfaceMat,
} from '../vfx9.js';

const _tl = new THREE.TextureLoader();
function loadPBR(prefix, rx = 4, ry = 4) {
  const prep = (url, srgb) => {
    const t = _tl.load(url);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return {
    map: prep(`assets/real3d/${prefix}_col.jpg`, true),
    normalMap: prep(`assets/real3d/${prefix}_nrm.jpg`, false),
    roughnessMap: prep(`assets/real3d/${prefix}_rough.jpg`, false),
  };
}

/** Realistic bright-morning overcast sky dome (clean readable sky above + deep turquoise abyss below!) */
export function makeRiverSkyDome({ radius = 60 } = {}) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color('#3b6e94') },
      uMid: { value: new THREE.Color('#8eb7cc') },
      uHaze: { value: new THREE.Color('#dce8ee') },
      uAbyss: { value: new THREE.Color('#0c3846') },
    },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith, uMid, uHaze, uAbyss;
      varying vec3 vD;
      void main(){
        float y = vD.y;
        vec3 col;
        if (y >= 0.0) {
          float h = clamp(y, 0.0, 1.0);
          col = h < 0.35 ? mix(uHaze, uMid, h / 0.35) : mix(uMid, uZenith, (h - 0.35) / 0.65);
          // Soft morning sun glow peeking behind overcast clouds
          float sun = pow(max(0.0, dot(normalize(vD), normalize(vec3(0.45, 0.38, -0.8)))), 14.0);
          col += vec3(1.0, 0.96, 0.86) * sun * 0.42;
        } else {
          col = mix(vec3(0.14, 0.48, 0.56), uAbyss, clamp(-y * 2.2, 0.0, 1.0));
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 36, 24), mat);
  m.userData.noOcclude = true;
  m.userData.noMotionBlur = true;
  return m;
}

/** Build the complete hyper-realistic River + Bridge + Underwater God-Ray World! */
export function makeRiverWorld() {
  const root = new THREE.Group();
  root.name = 'river_world';
  root.add(makeRiverSkyDome());

  // ---- High-Key Cinematic Lighting (Overcast Daylight + Turquoise Underwater Bounce!) ----
  const sun = new THREE.DirectionalLight(0xf0f6ff, 2.5);
  sun.position.set(12, 18, -14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -8; sun.shadow.camera.right = 8;
  sun.shadow.camera.top = 8; sun.shadow.camera.bottom = -8;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  const fill = new THREE.DirectionalLight(0x6dd5e8, 1.15);
  fill.position.set(-8, -4, 10);
  const rim = new THREE.DirectionalLight(0xdaf4ff, 1.45);
  rim.position.set(-6, 10, -10);
  const hemi = new THREE.HemisphereLight(0xd8eef7, 0x0f4d5e, 0.85);
  root.add(sun, fill, rim, hemi);

  // ---- Riverbed floor far below (y = -5.5) with GPU-instanced stones ----
  const riverbed = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    makeAdvancedPBRMat({ color: '#133138', roughness: 0.92, clearcoat: 0.0, microScale: 8 }),
  );
  riverbed.rotation.x = -Math.PI / 2; riverbed.position.y = -5.5;
  riverbed.userData.noOcclude = true;
  root.add(riverbed);

  const stoneGeo = new THREE.DodecahedronGeometry(0.28, 1); stoneGeo.scale(1.3, 0.55, 1.0);
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#27454d', roughness: 0.88 });
  const stones = makeGPUInstancedField({
    geometry: stoneGeo, material: stoneMat, count: 95, seed: 303, swayAmp: 0,
    placeFn: (i, r) => ({
      pos: [(r() - 0.5) * 24, -5.42, (r() - 0.5) * 24],
      rot: [r() * 0.4, r() * 6.28, r() * 0.4],
      scale: 0.5 + r() * 2.2,
    }),
  });
  stones.mesh.userData.noOcclude = true;
  root.add(stones.mesh);

  // ---- Dynamic River Water Surface (y = 0.0) + Fresnel Planar Reflection! ----
  const waterUniforms = { uTime: { value: 0 } };
  const waterMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: waterUniforms,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWPos;
      void main(){
        vUv = uv;
        vec3 p = position;
        float w = sin(p.x * 0.8 + uTime * 2.4) * 0.06
                + cos(p.y * 1.1 - uTime * 1.9) * 0.05
                + sin((p.x + p.y) * 2.2 + uTime * 3.5) * 0.025;
        p.z += w;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWPos;
      void main(){
        float d = length(vWPos.xz);
        float ring = smoothstep(0.18, 0.0, abs(fract(d * 0.35 - uTime * 0.45) - 0.5)) * smoothstep(7.5, 0.8, d);
        float shimmer = 0.5 + 0.5 * sin(vWPos.x * 2.4 + uTime * 2.8) * cos(vWPos.z * 2.1 - uTime * 2.1);
        vec3 deep = vec3(0.06, 0.34, 0.44);
        vec3 bright = vec3(0.46, 0.82, 0.90);
        vec3 col = mix(deep, bright, shimmer * 0.42 + ring * 0.65);
        // Crystal-clear sunlit Snell's window glow when viewing from underwater!
        if (cameraPosition.y < 0.0) {
          col = mix(vec3(0.08, 0.44, 0.56), vec3(0.68, 0.92, 1.0), smoothstep(14.0, 2.5, d) * 0.72);
          gl_FragColor = vec4(col, 0.34);
        } else {
          gl_FragColor = vec4(col, 0.54);
        }
      }
    `,
  });
  const waterSurface = new THREE.Mesh(new THREE.PlaneGeometry(75, 75, 64, 64), waterMat);
  waterSurface.rotation.x = -Math.PI / 2; waterSurface.position.y = 0.0;
  waterSurface.userData.noOcclude = true;
  root.add(waterSurface);

  // Stronger, crisper REAL Fresnel planar mirror reflection on river surface!
  const riverReflector = makePlanarReflector(new THREE.PlaneGeometry(46, 46), {
    texWidth: 540, texHeight: 960, color: '#3b7f92', reflectivity: 0.72, fresnelPower: 1.9, blurRadius: 1.1, opacity: 0.44,
  });
  riverReflector.mesh.rotation.x = -Math.PI / 2;
  riverReflector.mesh.position.y = 0.015;
  root.add(riverReflector.mesh);

  // ---- Set Dressing: Full Elevated Highway Bridge Deck, Yellow Lines, Piers, Broken Guardrail & Flying Smash Chunks ----
  const concMat = makeAdvancedPBRMat({ color: '#7c828a', roughness: 0.82, clearcoat: 0.06, microScale: 4 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: '#22262d', roughness: 0.62, metalness: 0.08 });
  const yellowLineMat = new THREE.MeshBasicMaterial({ color: '#f5c638' });
  const oakMat = makeAdvancedPBRMat({ ...loadPBR('oak', 3, 2), color: '#5d4736', roughness: 0.85, clearcoat: 0.05 });
  const railMat = makeAdvancedPBRMat({ color: '#d4dbe2', metalness: 0.90, roughness: 0.28, clearcoat: 0.25 });

  // Bridge sits at z = 6.2..14.0, road top at y = 4.08 so car literally DRIVES off it into the river!
  const bridgeDeck = new THREE.Mesh(makeChamferBoxGeo(44, 0.92, 7.8, { bevel: 0.09 }), concMat);
  bridgeDeck.position.set(0, 3.52, 10.1); bridgeDeck.userData.noOcclude = true;
  const roadTop = new THREE.Mesh(new THREE.PlaneGeometry(44, 7.2), asphaltMat);
  roadTop.rotation.x = -Math.PI / 2; roadTop.position.set(0, 4.05, 10.1);
  roadTop.userData.noOcclude = true;
  root.add(bridgeDeck, roadTop);

  // Dashed yellow highway center lines across the bridge deck (cleanly above asphalt, zero z-fight!)
  for (let lx = -18; lx <= 18; lx += 3.2) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.20), yellowLineMat);
    dash.rotation.x = -Math.PI / 2; dash.position.set(lx, 4.075, 10.1);
    root.add(dash);
  }
  // Support piers plunging down into the riverbed
  for (const px of [-10.5, 10.5]) {
    const pier = new THREE.Mesh(makeChamferBoxGeo(1.8, 9.6, 3.4, { bevel: 0.10 }), concMat);
    pier.position.set(px, -1.2, 10.1);
    pier.userData.noOcclude = true;
    root.add(pier);
  }

  // Double steel guardrails + breakable smash gap at x = 0, z = 6.25!
  for (const ry of [4.45, 4.92]) {
    const railL = new THREE.Mesh(makeChamferBoxGeo(19.5, 0.13, 0.12, { bevel: 0.02 }), railMat);
    railL.position.set(-12.2, ry, 6.25);
    const railR = new THREE.Mesh(makeChamferBoxGeo(19.5, 0.13, 0.12, { bevel: 0.02 }), railMat);
    railR.position.set(12.2, ry, 6.25);
    root.add(railL, railR);
  }
  // Steel smash-away guardrail chunks flying off into the air when the car crashes through at t = 0.38s!
  const smashRails = [];
  const sRnd = mulberry(909);
  for (let i = 0; i < 6; i++) {
    const ch = new THREE.Mesh(makeChamferBoxGeo(1.1 + sRnd() * 0.5, 0.14, 0.12, { bevel: 0.02 }), railMat);
    ch.userData.base = new THREE.Vector3(-1.4 + i * 0.55, 4.45 + (i % 2) * 0.44, 6.25);
    ch.userData.vel = new THREE.Vector3((sRnd() - 0.5) * 4.5, 1.4 + sRnd() * 2.8, -(4.0 + sRnd() * 3.8));
    ch.userData.rot = new THREE.Vector3((sRnd() - 0.5) * 10, (sRnd() - 0.5) * 10, (sRnd() - 0.5) * 10);
    ch.position.copy(ch.userData.base);
    root.add(ch);
    smashRails.push(ch);
  }
  // Vertical guardrail posts
  for (const px of [-2.4, 2.4, -5.8, 5.8, -9.2, 9.2]) {
    const post = new THREE.Mesh(makeChamferBoxGeo(0.14, 1.15, 0.14, { bevel: 0.015 }), railMat);
    post.position.set(px, 4.55, 6.25);
    root.add(post);
  }

  for (const lx of [-5.2, 5.2]) {
    const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.6, 12), railMat);
    lampPost.position.set(lx, 6.3, 6.55);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), new THREE.MeshBasicMaterial({ color: '#ffefc8' }));
    lampBulb.position.set(lx, 8.6, 6.55);
    const lp = new THREE.PointLight('#ffdfaa', 2.8, 16, 2);
    lp.position.set(lx, 8.3, 6.55);
    root.add(lampPost, lampBulb, lp);
  }

  // ---- Living River Ecosystem: Swaying Kelp / Ribbon Plants + Sunken Logs + School of 32 Swimming Fishes! ----
  const kelpGeo = new THREE.PlaneGeometry(0.16, 2.2, 2, 8);
  kelpGeo.translate(0, 1.1, 0);
  const kelpMat = new THREE.MeshStandardMaterial({ color: '#1f6a46', roughness: 0.72, side: THREE.DoubleSide });
  const kelpCount = 135;
  const kelpMesh = new THREE.InstancedMesh(kelpGeo, kelpMat, kelpCount);
  kelpMesh.userData.noOcclude = true;
  const kelpData = [];
  const kRnd = mulberry(717);
  for (let i = 0; i < kelpCount; i++) {
    const ang = kRnd() * Math.PI * 2;
    const rad = 1.6 + kRnd() * 8.5;
    kelpData.push({
      x: Math.cos(ang) * rad,
      z: Math.sin(ang) * rad - 0.5,
      h: 0.65 + kRnd() * 1.45,
      w: 0.7 + kRnd() * 0.9,
      ry: kRnd() * Math.PI * 2,
      ph: kRnd() * 6.28,
    });
  }
  root.add(kelpMesh);

  // Sunken mossy logs resting on riverbed
  for (const [lx, lz, ry, len] of [[-3.6, -2.8, 0.55, 3.8], [3.2, -3.4, -0.82, 4.2], [-2.2, 2.4, 1.15, 2.8]]) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, len, 9), oakMat);
    log.position.set(lx, -5.28, lz);
    log.rotation.set(Math.PI / 2, 0, ry);
    log.userData.noOcclude = true;
    root.add(log);
  }

  // Sculpted Swimming Silver-Blue River Fish School (32 animated fishes with wagging tails!)
  const fishGroup = new THREE.Group();
  const fishBodyGeo = new THREE.SphereGeometry(0.085, 10, 8); fishBodyGeo.scale(0.45, 0.72, 2.1);
  const fishTailGeo = new THREE.ConeGeometry(0.075, 0.16, 4); fishTailGeo.rotateX(Math.PI / 2); fishTailGeo.scale(0.28, 1.1, 1.0);
  const fishFinGeo = new THREE.ConeGeometry(0.042, 0.10, 4); fishFinGeo.scale(0.25, 1.0, 1.2);
  const fishMat = new THREE.MeshPhysicalMaterial({ color: '#9ed8f0', metalness: 0.58, roughness: 0.24, clearcoat: 0.85, sheen: 0.4, sheenColor: '#ffe0a8' });
  const fishes = [];
  const fRnd = mulberry(313);
  for (let i = 0; i < 32; i++) {
    const fg = new THREE.Group();
    const body = new THREE.Mesh(fishBodyGeo, fishMat);
    const tail = new THREE.Mesh(fishTailGeo, fishMat); tail.position.z = -0.20;
    const dorsal = new THREE.Mesh(fishFinGeo, fishMat); dorsal.position.set(0, 0.065, -0.02); dorsal.rotation.x = -0.4;
    fg.add(body, tail, dorsal);
    const sc = 0.65 + fRnd() * 1.15;
    fg.scale.setScalar(sc);
    fishes.push({
      g: fg, tail,
      rad: 2.3 + fRnd() * 3.8,
      y0: -0.65 - fRnd() * 2.8,
      spd: 0.45 + fRnd() * 0.55,
      ph: fRnd() * Math.PI * 2,
      dir: fRnd() > 0.35 ? 1 : -1,
    });
    fishGroup.add(fg);
  }
  root.add(fishGroup);

  const _fDum = new THREE.Object3D();

  // Multi-Tier Procedural Pine Trees along misty shoreline (GPU-instanced trunks + 3 foliage tiers!)
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.2, 7); trunkGeo.translate(0, 1.1, 0);
  const tier1Geo = new THREE.ConeGeometry(1.55, 2.8, 9); tier1Geo.translate(0, 2.6, 0);
  const tier2Geo = new THREE.ConeGeometry(1.20, 2.5, 9); tier2Geo.translate(0, 4.1, 0);
  const tier3Geo = new THREE.ConeGeometry(0.78, 2.1, 9); tier3Geo.translate(0, 5.4, 0);
  const makePineTierMat = (col) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.86, metalness: 0.0 });
  const pinePlaces = [];
  const pRnd = mulberry(424);
  for (let i = 0; i < 64; i++) {
    const ang = lerp(-2.7, 2.7, i / 63);
    const dist = 21 + pRnd() * 9;
    pinePlaces.push({ pos: [Math.sin(ang) * dist, -0.3, -Math.cos(ang) * dist - 6], scale: 0.85 + pRnd() * 1.1 });
  }
  const trunks = makeGPUInstancedField({ geometry: trunkGeo, material: oakMat, count: 64, seed: 424, swayAmp: 0.0, placeFn: (i) => pinePlaces[i] });
  const pines1 = makeGPUInstancedField({ geometry: tier1Geo, material: makePineTierMat('#1e3d33'), count: 64, seed: 424, swayAmp: 0.06, swayFreq: 0.7, placeFn: (i) => pinePlaces[i] });
  const pines2 = makeGPUInstancedField({ geometry: tier2Geo, material: makePineTierMat('#264c3f'), count: 64, seed: 424, swayAmp: 0.09, swayFreq: 0.7, placeFn: (i) => pinePlaces[i] });
  const pines3 = makeGPUInstancedField({ geometry: tier3Geo, material: makePineTierMat('#305c4d'), count: 64, seed: 424, swayAmp: 0.12, swayFreq: 0.7, placeFn: (i) => pinePlaces[i] });
  for (const pm of [trunks, pines1, pines2, pines3]) {
    pm.mesh.userData.noOcclude = true;
    root.add(pm.mesh);
  }

  // ---- Boosted Volumetric Sunlit Underwater God-Rays piercing right across the sinking sedan! ----
  const shafts = [
    makeVolumetricLight({ origin: [3.2, 1.5, -2.5], target: [-0.6, -4.6, -0.2], rTop: 0.55, rBot: 2.65, color: '#9cf4ff', density: 0.145, anisotropyG: 0.62 }),
    makeVolumetricLight({ origin: [-2.6, 1.2, -3.2], target: [0.4, -4.8, 0.2], rTop: 0.45, rBot: 2.25, color: '#dcfbff', density: 0.125, anisotropyG: 0.58 }),
    makeVolumetricLight({ origin: [0.2, 1.0, 1.4], target: [-0.8, -4.4, -0.6], rTop: 0.38, rBot: 1.95, color: '#7be8ff', density: 0.115, anisotropyG: 0.55 }),
    makeVolumetricLight({ origin: [1.4, 2.2, 0.5], target: [-0.5, -4.2, 0.0], rTop: 0.35, rBot: 1.75, color: '#ffeec6', density: 0.085, anisotropyG: 0.60 }),
  ];
  for (const sh of shafts) root.add(sh.mesh);

  // ---- 6 Active Particle Simulations (Splash, Engine Bubbles, Window Seep Jet, Glass Dust Burst, Swim Trail, Surface Splash) ----
  const railSparks = makeParticleSim({
    count: 220, origin: [0, 4.45, 6.25], burstTime: 0.38, lifeSpan: 0.72,
    speedRange: [2.8, 7.5], spreadCone: 1.15, emitRadius: 0.85,
    gravity: [0, -9.8, 0], drag: 0.35, turbulence: 0.12,
    sizeRange: [0.022, 0.055], colorStart: '#fff2aa', colorEnd: '#ff6a22', opacity: 0.96, additive: true, seed: 999,
  });
  const breathPuffs = makeParticleSim({
    count: 90, origin: [-0.38, 0.85, -0.14], burstTime: null, lifeSpan: 1.8,
    speedRange: [0.18, 0.55], spreadCone: 0.45, emitRadius: 0.06,
    gravity: [0, 0.95, 0], drag: 0.92, turbulence: 0.18,
    sizeRange: [0.012, 0.032], colorStart: '#f4feff', colorEnd: '#9ce8fa', opacity: 0.72, seed: 515,
  });
  const impactSplash = makeParticleSim({
    count: 420, origin: [0, 0.35, 1.45], burstTime: 0.88, lifeSpan: 1.65,
    speedRange: [2.4, 6.8], spreadCone: 1.25, emitRadius: 1.35,
    gravity: [0, -7.8, 0], drag: 0.62, turbulence: 0.28, bounceY: 0.0, restitution: 0.25,
    sizeRange: [0.025, 0.082], colorStart: '#ffffff', colorEnd: '#b8e8f8', opacity: 0.88, additive: false, seed: 111,
  });
  const engineBubbles = makeParticleSim({
    count: 220, origin: [0, -0.2, 1.4], burstTime: null, lifeSpan: 2.8,
    speedRange: [0.45, 1.45], spreadCone: 0.88, emitRadius: 0.88,
    gravity: [0, 1.35, 0], drag: 0.92, turbulence: 0.32,
    sizeRange: [0.014, 0.045], colorStart: '#e8fbff', colorEnd: '#7adcf5', opacity: 0.62, seed: 222,
  });
  const doorSeepJet = makeParticleSim({
    count: 180, origin: [-0.72, 0.45, 0.12], burstTime: null, lifeSpan: 1.2,
    speedRange: [0.8, 2.2], spreadCone: 0.52, emitRadius: 0.18,
    gravity: [0, -1.8, 0], drag: 0.78, turbulence: 0.35,
    sizeRange: [0.016, 0.044], colorStart: '#e2fbff', colorEnd: '#68cce8', opacity: 0.56, seed: 444,
  });
  const shatterDust = makeParticleSim({
    count: 280, origin: [-0.90, 0.92, -0.68], burstTime: 33.26, lifeSpan: 1.65,
    speedRange: [1.6, 5.2], spreadCone: 1.45, emitRadius: 0.38,
    gravity: [0, -3.2, 0], drag: 0.72, turbulence: 0.32,
    sizeRange: [0.018, 0.056], colorStart: '#ffffff', colorEnd: '#aeeeff', opacity: 0.90, additive: true, seed: 666,
  });
  const swimTrail = makeParticleSim({
    count: 200, origin: [-1.4, -0.8, -0.75], burstTime: null, lifeSpan: 2.0,
    speedRange: [0.35, 1.15], spreadCone: 0.78, emitRadius: 0.42,
    gravity: [0, 1.65, 0], drag: 0.86, turbulence: 0.30,
    sizeRange: [0.014, 0.040], colorStart: '#f2fdff', colorEnd: '#8ae4fa', opacity: 0.60, seed: 777,
  });
  const surfaceSplash = makeParticleSim({
    count: 260, origin: [-1.55, 0.05, -0.75], burstTime: 38.28, lifeSpan: 1.25,
    speedRange: [1.2, 4.1], spreadCone: 1.05, emitRadius: 0.62,
    gravity: [0, -6.8, 0], drag: 0.72, turbulence: 0.22, bounceY: 0.0, restitution: 0.28,
    sizeRange: [0.020, 0.062], colorStart: '#ffffff', colorEnd: '#a4e8fc', opacity: 0.86, additive: false, seed: 333,
  });
  root.add(railSparks.mesh, breathPuffs.mesh, impactSplash.mesh, engineBubbles.mesh, doorSeepJet.mesh, shatterDust.mesh, swimTrail.mesh, surfaceSplash.mesh);

  // GPU-instanced underwater bubbles + shimmering caustic silt motes!
  const bubGeo = new THREE.SphereGeometry(0.018, 8, 8);
  const bubMat = new THREE.MeshPhysicalMaterial({ color: '#e6faff', roughness: 0.06, transparent: true, opacity: 0.38, clearcoat: 1.0 });
  const envBubbles = makeGPUInstancedField({
    geometry: bubGeo, material: bubMat, count: 220, seed: 555, swayAmp: 0.16, swayFreq: 1.5,
    placeFn: (i, r) => ({ pos: [(r() - 0.5) * 9.5, -4.6 + r() * 4.4, (r() - 0.5) * 9.5], scale: 0.45 + r() * 1.5 }),
  });
  const moteGeo = new THREE.OctahedronGeometry(0.012, 0);
  const moteMat = new THREE.MeshBasicMaterial({ color: '#baf6ff', transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false });
  const siltMotes = makeGPUInstancedField({
    geometry: moteGeo, material: moteMat, count: 260, seed: 888, swayAmp: 0.22, swayFreq: 0.85,
    placeFn: (i, r) => ({ pos: [(r() - 0.5) * 10.5, -4.4 + r() * 4.2, (r() - 0.5) * 10.5], scale: 0.5 + r() * 1.4 }),
  });
  envBubbles.mesh.userData.noOcclude = true;
  siltMotes.mesh.userData.noOcclude = true;
  root.add(envBubbles.mesh, siltMotes.mesh);

  function update(t, carPos, hostMouthWorld = null) {
    waterUniforms.uTime.value = t;
    riverReflector.setTimeTag(t);
    pines1.update(t); pines2.update(t); pines3.update(t);
    envBubbles.update(t);
    siltMotes.update(t);
    for (const sh of shafts) sh.update(t);

    // Animate flying broken guardrail chunks smashing outward at t = 0.38s!
    for (const ch of smashRails) {
      if (t < 0.38) {
        ch.position.copy(ch.userData.base);
        ch.rotation.set(0, 0, 0);
      } else {
        const dt = t - 0.38;
        ch.position.set(
          ch.userData.base.x + ch.userData.vel.x * dt,
          Math.max(-5.2, ch.userData.base.y + ch.userData.vel.y * dt - 4.9 * dt * dt),
          ch.userData.base.z + ch.userData.vel.z * dt,
        );
        ch.rotation.set(ch.userData.rot.x * dt, ch.userData.rot.y * dt, ch.userData.rot.z * dt);
      }
    }

    // Swaying underwater kelp / ribbon grass stalks in river current!
    for (let i = 0; i < kelpCount; i++) {
      const k = kelpData[i];
      _fDum.position.set(k.x, -5.48, k.z);
      _fDum.rotation.set(
        Math.sin(t * 1.8 + k.ph) * 0.22,
        k.ry,
        Math.cos(t * 1.4 + k.ph) * 0.24,
      );
      _fDum.scale.set(k.w, k.h, k.w);
      _fDum.updateMatrix();
      kelpMesh.setMatrixAt(i, _fDum.matrix);
    }
    kelpMesh.instanceMatrix.needsUpdate = true;

    // Animated swimming river fish school — scatters fast on splash (0.88s) & glass shatter (33.26s)!
    const scatterS = (t >= 0.88 && t < 3.5) ? Math.exp(-(t - 0.88) * 1.2) : 0;
    const scatterG = (t >= 33.26 && t < 36.5) ? Math.exp(-(t - 33.26) * 1.1) : 0;
    const panicBoost = scatterS * 2.8 + scatterG * 3.4;
    for (const f of fishes) {
      const ang = f.ph + t * f.spd * f.dir * (1 + panicBoost * 0.45);
      const rad = f.rad + panicBoost * 2.4;
      const fx = Math.cos(ang) * rad;
      const fz = Math.sin(ang) * rad - 0.6;
      const fy = f.y0 + Math.sin(t * 1.6 + f.ph) * 0.28;
      const nx = Math.cos(ang + 0.08 * f.dir) * rad;
      const nz = Math.sin(ang + 0.08 * f.dir) * rad - 0.6;
      f.g.position.set(fx, fy, fz);
      f.g.lookAt(nx, fy + Math.cos(t * 1.6 + f.ph) * 0.06, nz);
      f.tail.rotation.y = Math.sin(t * (10.0 + panicBoost * 8.0) + f.ph) * 0.48;
    }

    railSparks.update(t);
    if (hostMouthWorld) breathPuffs.setOrigin(hostMouthWorld.x, hostMouthWorld.y, hostMouthWorld.z);
    breathPuffs.mesh.visible = t >= 13.8 && t < 38.2;
    breathPuffs.update(t);
    impactSplash.update(t);
    engineBubbles.setOrigin(carPos.x, carPos.y + 0.15, carPos.z + 1.1);
    engineBubbles.update(t);
    doorSeepJet.setOrigin(carPos.x - 0.72, carPos.y + 0.55, carPos.z + 0.12);
    doorSeepJet.mesh.visible = t >= 7.5 && t < 34.5;
    doorSeepJet.update(t);
    shatterDust.setOrigin(carPos.x - 0.90, carPos.y + 0.92, carPos.z - 0.68);
    shatterDust.update(t);
    swimTrail.setOrigin(-1.55 + Math.sin(t * 2.5) * 0.15, -1.25 + Math.sin(t * 1.8) * 0.25, -0.75);
    swimTrail.mesh.visible = t >= 34.4 && t < 41.5;
    swimTrail.update(t);
    surfaceSplash.update(t);
  }

  return { root, riverReflector, waterSurface, update };
}
