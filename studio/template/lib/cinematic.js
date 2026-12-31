// Reusable movie-shot cinematography utilities implementing the 11 principles from davidmedia.de/free/train:
//   - PMREMGenerator IBL environment shader (every pow() clamped >= 0.0 so nothing ever goes NaN/black)
//   - Volumetric noise-modulated light shafts & practical lamp cones (tiny bloom, light in the air!)
//   - GPU-instanced dust motes & suspended particles animated strictly in the vertex shader (4 random seeds each)
//   - Procedural volumetric vapor/steam wisps (pure function of t — deterministic on every Colab frame!)
import * as THREE from 'three';

/**
 * Bake a matching twilight/bedroom IBL cube map through PMREMGenerator for scene.environment.
 * Matches cool blue moonlight from -X and warm amber practical lamp glow from +X.
 */
export function makeCinemaEnv(renderer, mode = 'bedroom') {
  const envScene = new THREE.Scene();
  const isOrgan = mode === 'organ';
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uCool: { value: new THREE.Color(isOrgan ? '#3a6eb5' : '#4a76bd') },
      uWarm: { value: new THREE.Color(isOrgan ? '#ff9148' : '#ffb05c') },
      uZenith: { value: new THREE.Color(isOrgan ? '#060c18' : '#091120') },
      uFloor: { value: new THREE.Color(isOrgan ? '#080e1a' : '#241812') },
    },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec3 uCool, uWarm, uZenith, uFloor;
      varying vec3 vD;
      void main(){
        vec3 d = normalize(vD);
        float up = max(d.y, 0.0);
        float dn = max(-d.y, 0.0);
        vec3 base = mix(mix(uFloor, vec3(0.08, 0.11, 0.18), 0.5), uZenith, pow(up, 0.65));
        base = mix(base, uFloor * 0.7, pow(dn, 0.8));
        // Cool moon key from (-0.82, 0.45, 0.32)
        float moon = pow(max(dot(d, normalize(vec3(-0.82, 0.45, 0.32))), 0.0), 10.0);
        // Warm lamp key from (+0.82, 0.18, -0.35)
        float lamp = pow(max(dot(d, normalize(vec3(0.82, 0.18, -0.35))), 0.0), 6.0);
        vec3 col = base + uCool * moon * 1.45 + uWarm * lamp * 1.65;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), mat));
  const pm = new THREE.PMREMGenerator(renderer);
  pm.compileEquirectangularShader();
  const rt = pm.fromScene(envScene, 0.035);
  pm.dispose();
  mat.dispose();
  return rt.texture;
}

/**
 * Soft volumetric light cone / moonlight shaft with moving air noise and smooth Fresnel edge falloff.
 */
export function makeVolumetricShaft({ length = 3.2, rTop = 0.18, rBot = 1.25, color = '#ffbe70', opacity = 0.085, seed = 1.0 }) {
  const geo = new THREE.CylinderGeometry(rTop, rBot, length, 32, 1, true);
  // Shift geometry so origin is at the top emitter (y=0) extending downward (-Y)
  geo.translate(0, -length / 2, 0);
  const uniforms = {
    uT: { value: 0 },
    uColor: { value: new THREE.Color(color) },
    uOpacity: { value: opacity },
    uSeed: { value: seed },
  };
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms,
    vertexShader: `
      varying vec2 vUv; varying vec3 vN, vW;
      void main(){
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vW = wp.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uT, uOpacity, uSeed;
      uniform vec3 uColor;
      varying vec2 vUv; varying vec3 vN, vW;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main(){
        vec3 N = normalize(gl_FrontFacing ? vN : -vN);
        vec3 V = normalize(cameraPosition - vW);
        // Hide hard cylinder edges with smooth view-angle Fresnel
        float edge = pow(max(abs(dot(N, V)), 0.0), 1.9);
        // Soft distance decay down the cone (vUv.y = 1 at emitter, 0 at far end)
        float distFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.86, vUv.y) * pow(max(vUv.y, 0.0), 0.75);
        // Moving air dust/haze streaks + subtle dither jitter to prevent banding
        float n = 0.65 + 0.35 * noise(vec2(vUv.x * 8.0 + uT * 0.08 + uSeed, vUv.y * 5.0 - uT * 0.14));
        float jit = (hash(gl_FragCoord.xy + uT) - 0.5) * 0.04;
        float a = max(0.0, edge * distFade * n * uOpacity + jit * uOpacity);
        gl_FragColor = vec4(uColor, a);
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.noOcclude = true;
  mesh.renderOrder = 5;
  return {
    mesh,
    update(t) { uniforms.uT.value = t; },
  };
}

/**
 * GPU-instanced floating dust motes animated entirely in the vertex shader using 4 random seeds per mote.
 * Brightens automatically near the warm bedside lamp (+X) and cool moonlight window (-X).
 */
export function makeDustMotes({ count = 420, size = [3.6, 2.2, 3.0], center = [0, 1.35, -0.35], lampPos = [1.18, 1.0, -0.82], seed = 42 }) {
  const geo = new THREE.PlaneGeometry(0.012, 0.012);
  const inst = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4);
  let s = seed >>> 0;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < count; i++) {
    inst.setXYZW(i, rnd(), rnd(), rnd(), rnd());
  }
  geo.setAttribute('aSeed', inst);

  const uniforms = {
    uT: { value: 0 },
    uSize: { value: new THREE.Vector3(...size) },
    uCenter: { value: new THREE.Vector3(...center) },
    uLamp: { value: new THREE.Vector3(...lampPos) },
  };
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms,
    vertexShader: `
      attribute vec4 aSeed;
      uniform float uT;
      uniform vec3 uSize, uCenter, uLamp;
      varying float vBright; varying vec2 vUv; varying vec3 vCol;
      void main(){
        vUv = uv;
        vec3 base = (aSeed.xyz - 0.5) * uSize;
        // Slow dreamy air drift (deterministic pure function of uT!)
        vec3 drift = vec3(
          sin(uT * (0.28 + aSeed.w * 0.25) + aSeed.y * 6.283) * 0.14,
          mod(base.y + uT * (0.03 + aSeed.w * 0.04), uSize.y) - uSize.y * 0.5 - base.y,
          cos(uT * (0.22 + aSeed.x * 0.30) + aSeed.z * 6.283) * 0.12
        );
        vec3 wp = uCenter + base + drift;
        float dLamp = length(wp - uLamp);
        float glowLamp = exp(-dLamp * 1.15);
        float glowMoon = smoothstep(0.6, -2.2, wp.x) * 0.55;
        vCol = mix(vec3(0.62, 0.78, 1.0), vec3(1.0, 0.78, 0.45), clamp(glowLamp * 1.8, 0.0, 1.0));
        vBright = (0.14 + glowLamp * 1.15 + glowMoon * 0.55) * (0.55 + 0.45 * sin(uT * 2.2 + aSeed.w * 12.0));
        vec4 mv = viewMatrix * vec4(wp, 1.0);
        float sc = 0.65 + aSeed.w * 1.15;
        mv.xy += position.xy * sc;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying float vBright; varying vec2 vUv; varying vec3 vCol;
      void main(){
        float r = length(vUv - 0.5) * 2.0;
        float a = smoothstep(1.0, 0.0, r);
        a = a * a * vBright;
        gl_FragColor = vec4(vCol, a * 0.52);
      }`,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  mesh.userData.noOcclude = true;
  mesh.renderOrder = 6;
  return {
    mesh,
    update(t) { uniforms.uT.value = t; },
  };
}

/**
 * Deterministic multi-puff soft volumetric vapor/steam plume (pizza steam or fiery acid reflux mist).
 */
export function makeVaporPlume({ origin = [0, 0, 0], count = 9, rise = 0.42, radius = 0.06, color = '#fff0d8', opacity = 0.24, speed = 0.55 }) {
  const grp = new THREE.Group();
  grp.position.set(...origin);
  grp.userData.noOcclude = true;
  const geo = new THREE.PlaneGeometry(1, 1);
  const puffs = [];
  for (let i = 0; i < count; i++) {
    const uniforms = {
      uColor: { value: new THREE.Color(color) },
      uAlpha: { value: 0 },
      uPhase: { value: i * 1.37 },
    };
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform vec3 uColor; uniform float uAlpha, uPhase; varying vec2 vUv;
        void main(){
          vec2 p = vUv - 0.5;
          float r = length(p) * 2.0;
          float wisp = 0.8 + 0.2 * sin(p.x * 12.0 + uPhase) * cos(p.y * 10.0 - uPhase);
          float a = smoothstep(1.0, 0.05, r * wisp);
          gl_FragColor = vec4(uColor, a * a * uAlpha);
        }`,
    });
    const m = new THREE.Mesh(geo, mat);
    m.userData.noOcclude = true;
    m.renderOrder = 6;
    grp.add(m);
    puffs.push({ m, uniforms, off: i / count });
  }
  return {
    group: grp,
    update(t, camera, strength = 1.0) {
      for (let i = 0; i < puffs.length; i++) {
        const pf = puffs[i];
        const life = (t * speed + pf.off) % 1.0;
        pf.m.position.set(
          Math.sin(life * 5.2 + i * 2.1) * radius * 0.65,
          life * rise,
          Math.cos(life * 4.4 + i * 1.7) * radius * 0.45,
        );
        const s = radius * (1.2 + life * 2.6);
        pf.m.scale.setScalar(s);
        if (camera) pf.m.quaternion.copy(camera.quaternion);
        pf.uniforms.uAlpha.value = Math.sin(life * Math.PI) * opacity * strength;
      }
    },
  };
}
