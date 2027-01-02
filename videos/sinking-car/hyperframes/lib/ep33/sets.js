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

  // Subtle REAL Fresnel planar mirror reflection on top of river surface!
  const riverReflector = makePlanarReflector(new THREE.PlaneGeometry(42, 42), {
    texWidth: 360, texHeight: 640, color: '#2b6778', reflectivity: 0.48, fresnelPower: 2.2, blurRadius: 1.5, opacity: 0.28,
  });
  riverReflector.mesh.rotation.x = -Math.PI / 2;
  riverReflector.mesh.position.y = 0.015;
  root.add(riverReflector.mesh);

  // ---- Set Dressing: Concrete Bridge Span, Guardrail & Streetlamp (behind car at z = +8.5!) ----
  const concMat = makeAdvancedPBRMat({ ...loadPBR('tile', 6, 1), color: '#8f9499', roughness: 0.78, clearcoat: 0.14 });
  const railMat = makeAdvancedPBRMat({ color: '#cfd6dc', metalness: 0.88, roughness: 0.34, clearcoat: 0.2 });
  const bridgeDeck = new THREE.Mesh(makeChamferBoxGeo(38, 0.9, 5.2, { bevel: 0.08 }), concMat);
  bridgeDeck.position.set(0, 3.6, 8.8); bridgeDeck.userData.noOcclude = true;
  root.add(bridgeDeck);

  // Broken guardrail gap where car plunged straight through!
  const railL = new THREE.Mesh(makeChamferBoxGeo(14, 0.14, 0.12, { bevel: 0.02 }), railMat);
  railL.position.set(-10.5, 4.45, 6.35);
  const railR = new THREE.Mesh(makeChamferBoxGeo(14, 0.14, 0.12, { bevel: 0.02 }), railMat);
  railR.position.set(10.5, 4.45, 6.35);
  const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.6, 12), railMat);
  lampPost.position.set(-4.5, 6.2, 6.5);
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), new THREE.MeshBasicMaterial({ color: '#fff3d4' }));
  lampBulb.position.set(-4.5, 8.5, 6.5);
  root.add(railL, railR, lampPost, lampBulb);

  // Distant Misty Pine Shoreline Ring (GPU instanced!)
  const pineGeo = new THREE.ConeGeometry(1.4, 5.5, 8); pineGeo.translate(0, 2.75, 0);
  const pineMat = makeSubsurfaceMat({ color: '#213831', sssColor: '#436e55', thickness: 0.4, roughness: 0.88, clearcoat: 0.0 });
  const pines = makeGPUInstancedField({
    geometry: pineGeo, material: pineMat, count: 68, seed: 424, swayAmp: 0.08, swayFreq: 0.7,
    placeFn: (i, r) => {
      const ang = lerp(-2.6, 2.6, i / 67);
      const dist = 22 + r() * 8;
      return { pos: [Math.sin(ang) * dist, -0.3, -Math.cos(ang) * dist - 6], scale: 0.8 + r() * 1.1 };
    },
  });
  pines.mesh.userData.noOcclude = true;
  root.add(pines.mesh);

  // ---- Dramatic Volumetric Sunlit Underwater God-Rays piercing down cleanly across the sinking sedan! ----
  const shafts = [
    makeVolumetricLight({ origin: [2.8, 1.2, -2.5], target: [-0.6, -4.6, -0.2], rTop: 0.45, rBot: 2.35, color: '#9cf0ff', density: 0.068, anisotropyG: 0.58 }),
    makeVolumetricLight({ origin: [-2.4, 1.0, -3.2], target: [0.4, -4.8, 0.2], rTop: 0.35, rBot: 2.05, color: '#d8fbff', density: 0.055, anisotropyG: 0.55 }),
    makeVolumetricLight({ origin: [0.2, 0.8, 1.4], target: [-0.8, -4.4, -0.6], rTop: 0.30, rBot: 1.75, color: '#7be4ff', density: 0.048, anisotropyG: 0.52 }),
  ];
  for (const sh of shafts) root.add(sh.mesh);

  // ---- Particle Simulations (Crisp Realistic Spray, Bubbles & Surface Splash — NO giant snow dots!) ----
  const impactSplash = makeParticleSim({
    count: 320, origin: [0, 0.35, 1.45], burstTime: 0.74, lifeSpan: 1.45,
    speedRange: [2.0, 5.8], spreadCone: 1.15, emitRadius: 1.15,
    gravity: [0, -7.8, 0], drag: 0.65, turbulence: 0.25, bounceY: 0.0, restitution: 0.25,
    sizeRange: [0.025, 0.075], colorStart: '#ffffff', colorEnd: '#b8e8f8', opacity: 0.85, additive: false, seed: 111,
  });
  const engineBubbles = makeParticleSim({
    count: 190, origin: [0, -0.2, 1.4], burstTime: null, lifeSpan: 2.6,
    speedRange: [0.4, 1.35], spreadCone: 0.85, emitRadius: 0.85,
    gravity: [0, 1.25, 0], drag: 0.95, turbulence: 0.28,
    sizeRange: [0.014, 0.042], colorStart: '#e8fbff', colorEnd: '#7adcf5', opacity: 0.58, seed: 222,
  });
  const surfaceSplash = makeParticleSim({
    count: 200, origin: [-1.55, 0.05, -0.75], burstTime: 38.28, lifeSpan: 1.15,
    speedRange: [1.1, 3.6], spreadCone: 0.95, emitRadius: 0.55,
    gravity: [0, -6.8, 0], drag: 0.75, turbulence: 0.18, bounceY: 0.0, restitution: 0.28,
    sizeRange: [0.020, 0.058], colorStart: '#ffffff', colorEnd: '#a4e8fc', opacity: 0.82, additive: false, seed: 333,
  });
  root.add(impactSplash.mesh, engineBubbles.mesh, surfaceSplash.mesh);

  // GPU-instanced underwater bubbles surrounding entire river volume!
  const bubGeo = new THREE.SphereGeometry(0.018, 8, 8);
  const bubMat = new THREE.MeshPhysicalMaterial({ color: '#e6faff', roughness: 0.06, transparent: true, opacity: 0.34, clearcoat: 1.0 });
  const envBubbles = makeGPUInstancedField({
    geometry: bubGeo, material: bubMat, count: 160, seed: 555, swayAmp: 0.14, swayFreq: 1.4,
    placeFn: (i, r) => ({ pos: [(r() - 0.5) * 9.0, -4.6 + r() * 4.4, (r() - 0.5) * 9.0], scale: 0.45 + r() * 1.4 }),
  });
  envBubbles.mesh.userData.noOcclude = true;
  root.add(envBubbles.mesh);

  function update(t, carPos) {
    waterUniforms.uTime.value = t;
    riverReflector.setTimeTag(t);
    pines.update(t);
    envBubbles.update(t);
    for (const sh of shafts) sh.update(t);
    impactSplash.update(t);
    engineBubbles.setOrigin(carPos.x, carPos.y + 0.15, carPos.z + 1.1);
    engineBubbles.update(t);
    surfaceSplash.update(t);
  }

  return { root, riverReflector, waterSurface, update };
}
