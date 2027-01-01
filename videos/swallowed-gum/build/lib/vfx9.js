// Studio VFX-9 Cinematic Rendering Suite (Rule 28):
//   1. Procedural Geometry   (chamfered architectural solids, FBM-displaced mucosal tubes & organic blobs)
//   2. GPU Instancing        (single-draw-call InstancedMesh fields with GPU vertex-shader wave/sway hooks)
//   3. PBR Materials         (micro-normal triplanar grain + slope-masked wetness + physical clearcoat/anisotropy)
//   4. Planar Reflections    (oblique near-plane clipped virtual mirror camera + Schlick Fresnel + 5-tap roughness blur)
//   5. Inverse Kinematics    (paired with Analytical Two-Bone Arm + Foot IK in lib/rig.js)
//   6. Particle Simulation   (closed-form GPU kinematics: velocity, gravity/buoyancy, drag, curl turbulence, bounce)
//   7. Subsurface Scattering (dual-lobe terminator wrap + thickness-aware forward backlighting transmission)
//   8. Volumetric Lighting   (8-step 3D FBM air-density raymarched god-rays with Henyey-Greenstein phase scattering)
//   9. Per-Object Motion Blur(per-mesh & per-bone SkinnedMesh velocity G-buffer + 13-tap depth-aware directional blur)
//
// Strict guarantees:
//   - 100% deterministic functions of time `t` (safe across parallel out-of-order Colab workers)
//   - ZERO Math.random(), ZERO NaN pow() calls (`pow(max(x, 0.0), p)` everywhere)
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { clamp, lerp, mulberry } from './core.js';

// ================================================================ 1. PROCEDURAL GEOMETRY

/** Rounded / chamfered architectural block (zero CG razor edges — catches realistic specular highlights). */
export function makeChamferBoxGeo(w = 1, h = 1, d = 1, { bevel = 0.018, segs = 3 } = {}) {
  const b = Math.min(bevel, w * 0.25, h * 0.25, d * 0.25);
  const iw = Math.max(1e-4, w - 2 * b), ih = Math.max(1e-4, h - 2 * b), id = Math.max(1e-4, d - 2 * b);
  const sh = new THREE.Shape();
  const hw = iw * 0.5, hh = ih * 0.5;
  sh.moveTo(-hw, -hh - b);
  sh.lineTo(hw, -hh - b);
  sh.absarc(hw, -hh, b, -Math.PI * 0.5, 0, false);
  sh.lineTo(hw + b, hh);
  sh.absarc(hw, hh, b, 0, Math.PI * 0.5, false);
  sh.lineTo(-hw, hh + b);
  sh.absarc(-hw, hh, b, Math.PI * 0.5, Math.PI, false);
  sh.lineTo(-hw - b, -hh);
  sh.absarc(-hw, -hh, b, Math.PI, Math.PI * 1.5, false);
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: id,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: Math.max(1, segs),
    curveSegments: Math.max(2, segs * 2),
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/** Deterministic 3D trigonometric FBM noise for procedural organic displacement. */
function fbm3(x, y, z, seed = 7) {
  let v = 0, amp = 0.5, fx = x + seed * 1.7, fy = y + seed * 2.3, fz = z + seed * 3.1;
  for (let o = 0; o < 4; o++) {
    v += amp * (Math.sin(fx * 2.1 + Math.cos(fy * 1.9)) * Math.cos(fz * 2.0 + Math.sin(fx * 1.7)));
    fx *= 2.07; fy *= 2.11; fz *= 2.03; amp *= 0.5;
  }
  return v;
}

/** Sculpted multi-lobe organic blob / chewed bubblegum with micro-dimpled procedural FBM surface. */
export function makeSculptedBlobGeo({ radius = 0.18, widthSegs = 44, heightSegs = 32, squash = [1.22, 0.82, 0.96], amp = 0.024, seed = 13 } = {}) {
  const geo = new THREE.SphereGeometry(radius, widthSegs, heightSegs);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = v.clone().normalize();
    const d = fbm3(n.x * 2.4, n.y * 2.4, n.z * 2.4, seed) * amp
            + fbm3(n.x * 6.5, n.y * 6.5, n.z * 6.5, seed + 5) * (amp * 0.28);
    v.addScaledVector(n, d);
    v.set(v.x * squash[0], v.y * squash[1], v.z * squash[2]);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Procedural cutaway intestinal / mucosal peristalsis lumen tunnel with circular anatomical folds
 * (plicae circulares) and organic FBM wall ridges — replaces primitive cylinders/toruses!
 */
export function makeOrganicLumenGeo({
  length = 3.2, radius = 0.52, tubularSegs = 96, radialSegs = 40,
  arcStart = Math.PI * 0.42, arcLength = Math.PI * 1.36, folds = 11, foldAmp = 0.048, seed = 19,
} = {}) {
  const geo = new THREE.CylinderGeometry(radius, radius, length, radialSegs, tubularSegs, true, arcStart, arcLength);
  geo.rotateZ(Math.PI * 0.5); // orient along X axis (-length/2 .. +length/2)
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const u = (v.x / length) + 0.5;
    const ang = Math.atan2(v.z, v.y);
    const ringFold = Math.sin(u * Math.PI * 2 * folds) * foldAmp;
    const organic = fbm3(v.x * 2.2, v.y * 2.8, v.z * 2.8, seed) * 0.022;
    const r = Math.max(0.12, Math.hypot(v.y, v.z) + ringFold + organic);
    const bendY = Math.sin(u * Math.PI) * 0.06;
    pos.setXYZ(i, v.x, Math.cos(ang) * r + bendY, Math.sin(ang) * r);
  }
  geo.computeVertexNormals();
  return geo;
}

// ================================================================ 2. GPU INSTANCING

/**
 * Single-draw-call GPU Instanced Field with deterministic per-instance vec4 `aInstSeed`
 * and optional GPU vertex-shader sway/ripple animation (`swayAmp`, `swayFreq`).
 */
export function makeGPUInstancedField({
  geometry, material, count = 128, seed = 77,
  placeFn, // (i, rnd) => { pos:[x,y,z], rot:[rx,ry,rz], scale:[sx,sy,sz] | number }
  swayAmp = 0.018, swayFreq = 2.4,
} = {}) {
  const rnd = mulberry(seed);
  const g = geometry.clone();
  const seeds = new Float32Array(count * 4);
  const mesh = new THREE.InstancedMesh(g, material, count);
  const dm = new THREE.Object3D();

  for (let i = 0; i < count; i++) {
    seeds[i * 4 + 0] = rnd();
    seeds[i * 4 + 1] = rnd();
    seeds[i * 4 + 2] = rnd();
    seeds[i * 4 + 3] = rnd();
    const spec = placeFn(i, rnd);
    dm.position.set(...(spec.pos || [0, 0, 0]));
    dm.rotation.set(...(spec.rot || [0, 0, 0]));
    const sc = spec.scale ?? 1;
    if (Array.isArray(sc)) dm.scale.set(...sc);
    else dm.scale.setScalar(sc);
    dm.updateMatrix();
    mesh.setMatrixAt(i, dm.matrix);
  }
  g.setAttribute('aInstSeed', new THREE.InstancedBufferAttribute(seeds, 4));
  mesh.instanceMatrix.needsUpdate = true;

  const uTime = { value: 0 };
  if (swayAmp > 0 && !material.isShaderMaterial) {
    const prev = material.onBeforeCompile;
    material.onBeforeCompile = (sh, r) => {
      if (prev) prev.call(material, sh, r);
      sh.uniforms.uInstTime = uTime;
      sh.uniforms.uSwayAmp = { value: swayAmp };
      sh.uniforms.uSwayFreq = { value: swayFreq };
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 aInstSeed;\nuniform float uInstTime, uSwayAmp, uSwayFreq;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float swPh = uInstTime * (uSwayFreq * (0.75 + aInstSeed.w * 0.6)) + aInstSeed.x * 6.2831;
          transformed.x += sin(swPh) * uSwayAmp * clamp(position.y + 0.5, 0.0, 2.0);
          transformed.z += cos(swPh * 0.87 + aInstSeed.y * 3.14) * uSwayAmp * clamp(position.y + 0.5, 0.0, 2.0);`);
    };
    const prevKey = typeof material.customProgramCacheKey === 'function' ? material.customProgramCacheKey.bind(material) : null;
    material.customProgramCacheKey = () => (prevKey ? prevKey() : '') + `|gpu_inst_${swayAmp.toFixed(3)}`;
    material.needsUpdate = true;
  }

  return {
    mesh,
    update(t) { uTime.value = t; },
  };
}

// ================================================================ 3. ADVANCED PBR MATERIALS

/**
 * Rich physically-based material with procedural 3D micro-grain roughness variation + slope-masked top sheen.
 */
export function makeAdvancedPBRMat({
  color = 0xffffff, map = null, normalMap = null, roughnessMap = null,
  roughness = 0.42, metalness = 0.04, clearcoat = 0.24, clearcoatRoughness = 0.22,
  sheen = 0.0, sheenColor = 0xffffff, ior = 1.5, envMapIntensity = 1.1,
  microScale = 26.0, microRoughAmp = 0.08, slopeWetness = 0.16, normalScale = 0.85,
} = {}) {
  const mat = new THREE.MeshPhysicalMaterial({
    color, map, normalMap, roughnessMap,
    roughness, metalness, clearcoat, clearcoatRoughness,
    sheen, sheenColor: new THREE.Color(sheenColor), ior, envMapIntensity,
    normalScale: new THREE.Vector2(normalScale, normalScale),
  });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uMicroScale = { value: microScale };
    sh.uniforms.uMicroAmp = { value: microRoughAmp };
    sh.uniforms.uSlopeWet = { value: slopeWetness };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPbrWPos;\nvarying vec3 vPbrWNorm;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vPbrWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vPbrWNorm = normalize(mat3(modelMatrix) * objectNormal);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uMicroScale, uMicroAmp, uSlopeWet;\nvarying vec3 vPbrWPos;\nvarying vec3 vPbrWNorm;')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float mGrain = sin(vPbrWPos.x * uMicroScale) * cos(vPbrWPos.z * uMicroScale * 1.13) * sin(vPbrWPos.y * uMicroScale * 0.77);
        float topMask = smoothstep(0.50, 0.82, vPbrWNorm.y);
        roughnessFactor = clamp(roughnessFactor + mGrain * uMicroAmp - topMask * uSlopeWet, 0.04, 1.0);`);
  };
  mat.customProgramCacheKey = () => `adv_pbr_${microScale}_${slopeWetness}`;
  return mat;
}

// ================================================================ 4. PLANAR REFLECTIONS

/**
 * Custom Roughness-Aware Fresnel Planar Reflector compatible with `film.js` multi-pass HDR pipeline.
 * Renders an oblique-clipped mirror view once per distinct time `t` (cached across DOF jitter passes!)
 * and blends it over a polished dark architectural/studio surface with Schlick Fresnel falloff.
 */
export function makePlanarReflector(geometry, {
  texWidth = 540, texHeight = 960, color = '#0c131d', reflectivity = 0.46,
  fresnelPower = 2.8, blurRadius = 1.6, clipBias = 0.003, opacity = 0.96,
} = {}) {
  const rt = new THREE.WebGLRenderTarget(texWidth, texHeight, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
  });

  const reflectorPlane = new THREE.Plane();
  const normal = new THREE.Vector3();
  const reflectorWorldPos = new THREE.Vector3();
  const cameraWorldPos = new THREE.Vector3();
  const rotMat = new THREE.Matrix4();
  const lookAtPos = new THREE.Vector3(0, 0, -1);
  const clipPlane = new THREE.Vector4();
  const view = new THREE.Vector3();
  const target = new THREE.Vector3();
  const q = new THREE.Vector4();
  const textureMatrix = new THREE.Matrix4();
  const virtualCamera = new THREE.PerspectiveCamera();

  const uniforms = {
    tDiffuse: { value: rt.texture },
    uTexMat: { value: textureMatrix },
    uBaseCol: { value: new THREE.Color(color) },
    uRefl: { value: reflectivity },
    uFresPow: { value: fresnelPower },
    uBlurStep: { value: new THREE.Vector2(blurRadius / texWidth, blurRadius / texHeight) },
    uOpacity: { value: opacity },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: opacity < 0.999,
    vertexShader: /* glsl */ `
      uniform mat4 uTexMat;
      varying vec4 vProjUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNorm;
      void main() {
        vProjUv = uTexMat * vec4(position, 1.0);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNorm = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform vec3 uBaseCol;
      uniform float uRefl, uFresPow, uOpacity;
      uniform vec2 uBlurStep;
      varying vec4 vProjUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNorm;
      vec3 safeSample(vec2 uv) {
        vec3 c = texture2D(tDiffuse, clamp(uv, 0.002, 0.998)).rgb;
        if (any(isnan(c)) || any(isinf(c))) return vec3(0.0);
        return min(c, vec3(25.0));
      }
      void main() {
        vec2 uv = vProjUv.xy / max(vProjUv.w, 1e-4);
        // 5-tap cross blur simulating subtle polished floor micro-roughness
        vec3 refl = safeSample(uv) * 0.40
                  + safeSample(uv + vec2(uBlurStep.x, 0.0)) * 0.15
                  + safeSample(uv - vec2(uBlurStep.x, 0.0)) * 0.15
                  + safeSample(uv + vec2(0.0, uBlurStep.y)) * 0.15
                  + safeSample(uv - vec2(0.0, uBlurStep.y)) * 0.15;
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 N = normalize(vWorldNorm);
        float fres = pow(clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0), max(uFresPow, 0.25));
        float w = clamp(uRefl * (0.28 + 0.72 * fres), 0.0, 0.92);
        // Radial vignette so distant horizon blends cleanly into studio dome
        float distFade = 1.0 - smoothstep(1.8, 6.5, length(vWorldPos.xz - cameraPosition.xz * 0.15));
        vec3 col = mix(uBaseCol, refl, w * distFade);
        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });

  const mesh = new THREE.Mesh(geometry, mat);
  mesh.name = 'planar_reflector';
  mesh.userData.noOcclude = true;
  mesh.userData.ground = true;

  let lastSig = '';
  mesh.onBeforeRender = (renderer, scene, camera) => {
    if (mesh.userData._inReflect) return;
    reflectorWorldPos.setFromMatrixPosition(mesh.matrixWorld);
    cameraWorldPos.setFromMatrixPosition(camera.matrixWorld);
    rotMat.extractRotation(mesh.matrixWorld);
    normal.set(0, 0, 1).applyMatrix4(rotMat); // PlaneGeometry local normal is +Z

    view.subVectors(reflectorWorldPos, cameraWorldPos);
    if (view.dot(normal) > 0) return; // camera behind mirror plane

    view.reflect(normal).negate();
    view.add(reflectorWorldPos);

    rotMat.extractRotation(camera.matrixWorld);
    lookAtPos.set(0, 0, -1).applyMatrix4(rotMat).add(cameraWorldPos);
    target.subVectors(reflectorWorldPos, lookAtPos);
    target.reflect(normal).negate().add(reflectorWorldPos);

    virtualCamera.position.copy(view);
    virtualCamera.up.set(0, 1, 0).applyMatrix4(rotMat).reflect(normal);
    virtualCamera.lookAt(target);
    virtualCamera.near = camera.near;
    virtualCamera.far = camera.far;
    virtualCamera.updateMatrixWorld();
    virtualCamera.projectionMatrix.copy(camera.projectionMatrix);

    // Update projection UV matrix every pass so jittered main camera samples exact reflected texels
    textureMatrix.set(
      0.5, 0.0, 0.0, 0.5,
      0.0, 0.5, 0.0, 0.5,
      0.0, 0.0, 0.5, 0.5,
      0.0, 0.0, 0.0, 1.0,
    );
    textureMatrix.multiply(virtualCamera.projectionMatrix);
    textureMatrix.multiply(virtualCamera.matrixWorldInverse);
    textureMatrix.multiply(mesh.matrixWorld);

    // Reuse cached reflection texture across sub-pixel/DOF jitter passes at the same shutter instant!
    const sig = `${mesh.userData._timeTag ?? ''}|${Math.round(cameraWorldPos.x * 40)},${Math.round(cameraWorldPos.y * 40)},${Math.round(cameraWorldPos.z * 40)}`;
    if (sig === lastSig) return;
    lastSig = sig;

    // Lengyel oblique near-plane clipping so geometry below floor never leaks
    reflectorPlane.setFromNormalAndCoplanarPoint(normal, reflectorWorldPos);
    reflectorPlane.applyMatrix4(virtualCamera.matrixWorldInverse);
    clipPlane.set(reflectorPlane.normal.x, reflectorPlane.normal.y, reflectorPlane.normal.z, reflectorPlane.constant);
    const pm = virtualCamera.projectionMatrix;
    const pe = pm.elements;
    q.x = (Math.sign(clipPlane.x) + pe[8]) / pe[0];
    q.y = (Math.sign(clipPlane.y) + pe[9]) / pe[5];
    q.z = -1.0;
    q.w = (1.0 + pe[10]) / pe[14];
    clipPlane.multiplyScalar(2.0 / clipPlane.dot(q));
    pe[2] = clipPlane.x;
    pe[6] = clipPlane.y;
    pe[10] = clipPlane.z + 1.0 - clipBias;
    pe[14] = clipPlane.w;

    // Save & restore full renderer state for film.js compatibility
    const prevTarget = renderer.getRenderTarget();
    const prevAutoClear = renderer.autoClear;
    const prevClipping = renderer.clippingPlanes;
    const prevXr = renderer.xr.enabled;

    mesh.userData._inReflect = true;
    mesh.visible = false;
    renderer.xr.enabled = false;
    renderer.clippingPlanes = [];
    renderer.setRenderTarget(rt);
    renderer.autoClear = true;
    renderer.clear(true, true, false);
    renderer.render(scene, virtualCamera);

    mesh.visible = true;
    mesh.userData._inReflect = false;
    renderer.xr.enabled = prevXr;
    renderer.clippingPlanes = prevClipping;
    renderer.autoClear = prevAutoClear;
    renderer.setRenderTarget(prevTarget);
  };

  return {
    mesh,
    setTimeTag(t) { mesh.userData._timeTag = t.toFixed(4); },
  };
}

// ================================================================ 6. PARTICLE SIMULATION

/**
 * Deterministic GPU Vertex-Shader Particle Physics Simulation:
 * Closed-form integration of initial velocity + gravity/buoyancy + exponential fluid drag
 * + 3D curl-like turbulence + elastic surface bounce (`bounceY`), evaluated strictly from `t`!
 */
export function makeParticleSim({
  count = 280, origin = [0, 0, 0], burstTime = null, lifeSpan = 1.8,
  speedRange = [0.45, 1.55], spreadCone = 0.9, emitRadius = 0.12,
  gravity = [0, -2.4, 0], drag = 1.25, turbulence = 0.22,
  bounceY = -999.0, restitution = 0.45,
  sizeRange = [0.014, 0.036], colorStart = '#e8ff85', colorEnd = '#56f0ff',
  opacity = 0.90, additive = true, seed = 202,
} = {}) {
  const rnd = mulberry(seed);
  const geo = new THREE.PlaneGeometry(1, 1);
  const aPos0 = new Float32Array(count * 3);
  const aVel0 = new Float32Array(count * 3);
  const aMeta = new Float32Array(count * 4); // x: phase/delay, y: invLife, z: size, w: randSeed

  for (let i = 0; i < count; i++) {
    const th = rnd() * Math.PI * 2;
    const rr = Math.sqrt(rnd()) * emitRadius;
    aPos0[i * 3 + 0] = Math.cos(th) * rr;
    aPos0[i * 3 + 1] = (rnd() - 0.5) * emitRadius * 0.5;
    aPos0[i * 3 + 2] = Math.sin(th) * rr;

    const phi = rnd() * Math.PI * 2;
    const tilt = rnd() * spreadCone;
    const spd = lerp(speedRange[0], speedRange[1], rnd());
    aVel0[i * 3 + 0] = Math.cos(phi) * Math.sin(tilt) * spd;
    aVel0[i * 3 + 1] = Math.cos(tilt) * spd;
    aVel0[i * 3 + 2] = Math.sin(phi) * Math.sin(tilt) * spd;

    aMeta[i * 4 + 0] = burstTime !== null ? rnd() * 0.16 : rnd() * lifeSpan;
    aMeta[i * 4 + 1] = lifeSpan * lerp(0.75, 1.25, rnd());
    aMeta[i * 4 + 2] = lerp(sizeRange[0], sizeRange[1], rnd());
    aMeta[i * 4 + 3] = rnd();
  }

  geo.setAttribute('aPos0', new THREE.InstancedBufferAttribute(aPos0, 3));
  geo.setAttribute('aVel0', new THREE.InstancedBufferAttribute(aVel0, 3));
  geo.setAttribute('aMeta', new THREE.InstancedBufferAttribute(aMeta, 4));

  const uniforms = {
    uT: { value: 0 },
    uOrigin: { value: new THREE.Vector3(...origin) },
    uBurst: { value: burstTime !== null ? burstTime : -1e5 },
    uIsBurst: { value: burstTime !== null ? 1.0 : 0.0 },
    uGrav: { value: new THREE.Vector3(...gravity) },
    uDrag: { value: Math.max(0.05, drag) },
    uTurb: { value: turbulence },
    uBounceY: { value: bounceY },
    uRest: { value: restitution },
    uColA: { value: new THREE.Color(colorStart) },
    uColB: { value: new THREE.Color(colorEnd) },
    uOpacity: { value: opacity },
  };

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec3 aPos0;
      attribute vec3 aVel0;
      attribute vec4 aMeta;
      uniform float uT, uBurst, uIsBurst, uDrag, uTurb, uBounceY, uRest;
      uniform vec3 uOrigin, uGrav;
      varying float vAgeN;
      varying float vAlive;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        float life = aMeta.y;
        float age = uIsBurst > 0.5 ? (uT - uBurst - aMeta.x) : mod(max(0.0, uT) + aMeta.x, life);
        vAlive = (age >= 0.0 && age <= life) ? 1.0 : 0.0;
        float tau = clamp(age, 0.0, life);
        vAgeN = tau / max(life, 1e-4);

        // Exact analytical kinematics under linear fluid drag k + constant gravity g
        float k = uDrag;
        float ek = (1.0 - exp(-k * tau)) / k;
        vec3 disp = aVel0 * ek + uGrav * ((tau / k) - (ek / k));

        // Deterministic curl-inspired 3D vortex turbulence
        float ph = aMeta.w * 19.7 + tau * 3.4;
        vec3 turb = vec3(
          sin(ph + aPos0.y * 9.0),
          cos(ph * 0.8 + aPos0.x * 9.0) * 0.5,
          cos(ph * 1.1 + aPos0.z * 9.0)
        ) * uTurb * smoothstep(0.0, 0.35, vAgeN);

        vec3 lp = uOrigin + aPos0 + disp + turb;
        // Analytical specular surface bounce in local set coordinates!
        if (lp.y < uBounceY) {
          lp.y = uBounceY + abs(uBounceY - lp.y) * uRest;
        }
        vec4 wp = modelMatrix * vec4(lp, 1.0);

        vec4 mv = viewMatrix * wp;
        float sc = aMeta.z * sin(clamp(vAgeN, 0.0, 1.0) * 3.14159) * vAlive;
        mv.xy += position.xy * sc;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColA, uColB;
      uniform float uOpacity;
      varying float vAgeN;
      varying float vAlive;
      varying vec2 vUv;
      void main() {
        if (vAlive < 0.5) discard;
        vec2 p = (vUv - 0.5) * 2.0;
        float r2 = dot(p, p);
        if (r2 > 1.0) discard;
        // Pseudo-3D lit glossy droplet / crystal core
        float nz = sqrt(max(0.0, 1.0 - r2));
        float spec = pow(max(0.0, dot(normalize(vec3(p, nz)), normalize(vec3(-0.35, 0.55, 0.75)))), 8.0);
        vec3 col = mix(uColA, uColB, vAgeN) + vec3(0.45) * spec;
        float a = smoothstep(1.0, 0.08, sqrt(r2)) * uOpacity * (1.0 - vAgeN * 0.35);
        gl_FragColor = vec4(col, a);
      }
    `,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  mesh.userData.noOcclude = true;
  mesh.renderOrder = 6;
  return {
    mesh,
    setOrigin(x, y, z) { uniforms.uOrigin.value.set(x, y, z); },
    update(t) { uniforms.uT.value = t; },
  };
}

// ================================================================ 7. SUBSURFACE SCATTERING

/**
 * Dual-Lobe Subsurface Scattering Material (Barré-Brisebois / Frostbite forward translucency + diffuse terminator wrap).
 * Ideal for living organs, skin, cartilage, mucosal tissue, and translucent bubblegum!
 */
export function makeSubsurfaceMat({
  color = '#df6876', sssColor = '#ff3828', thickness = 0.78,
  wrap = 0.52, distortion = 0.24, power = 3.2, transScale = 1.25,
  roughness = 0.26, clearcoat = 0.65, clearcoatRoughness = 0.14, doubleSide = false,
} = {}) {
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness: 0.0,
    clearcoat,
    clearcoatRoughness,
    sheen: 0.22,
    sheenColor: new THREE.Color(sssColor),
    sheenRoughness: 0.48,
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
  });

  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSSSCol = { value: new THREE.Color(sssColor) };
    sh.uniforms.uSSSWrap = { value: wrap };
    sh.uniforms.uSSSThick = { value: thickness };
    sh.uniforms.uSSSDist = { value: distortion };
    sh.uniforms.uSSSPow = { value: power };
    sh.uniforms.uSSSScale = { value: transScale };

    const lightsChunk = THREE.ShaderChunk.lights_physical_pars_fragment.replace(
      'vec3 irradiance = dotNL * directLight.color;',
      `float rawNL = dot(geometryNormal, directLight.direction);
       float wrapTerm = clamp((rawNL + uSSSWrap) / (1.0 + uSSSWrap), 0.0, 1.0) * (1.0 - clamp(rawNL, 0.0, 1.0));
       vec3 transHalf = normalize(directLight.direction + geometryNormal * uSSSDist);
       float backDot = max(0.0, dot(geometryViewDir, -transHalf));
       float forwardTrans = pow(backDot, max(uSSSPow, 0.5)) * uSSSScale * uSSSThick;
       vec3 irradiance = dotNL * directLight.color + uSSSCol * (wrapTerm * 0.58 + forwardTrans * 0.52) * directLight.color;`,
    );

    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSSSCol;\nuniform float uSSSWrap, uSSSThick, uSSSDist, uSSSPow, uSSSScale;')
      .replace('#include <lights_physical_pars_fragment>', lightsChunk);
  };
  mat.customProgramCacheKey = () => `vfx9_sss_${wrap.toFixed(2)}_${power.toFixed(1)}`;
  return mat;
}

// ================================================================ 8. VOLUMETRIC LIGHTING

/**
 * 8-Step Raymarched 3D FBM Volumetric God-Ray / Light Cone with Henyey-Greenstein Anisotropic Phase Scattering.
 */
export function makeVolumetricLight({
  origin = [0, 2.8, 0], target = [0, 0, 0], rTop = 0.20, rBot = 1.35,
  color = '#ffe2a8', density = 0.11, anisotropyG = 0.48, noiseScale = 2.1, seed = 3.7,
} = {}) {
  const p0 = new THREE.Vector3(...origin);
  const p1 = new THREE.Vector3(...target);
  const dir = p1.clone().sub(p0);
  const len = Math.max(0.2, dir.length());
  dir.normalize();

  const geo = new THREE.CylinderGeometry(rTop, rBot, len, 36, 1, true);
  geo.translate(0, -len * 0.5, 0);

  const uniforms = {
    uT: { value: 0 },
    uCol: { value: new THREE.Color(color) },
    uDens: { value: density },
    uG: { value: clamp(anisotropyG, -0.85, 0.85) },
    uLightDir: { value: dir.clone().negate() }, // direction TOWARD light emitter
    uNScale: { value: noiseScale },
    uSeed: { value: seed },
  };

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWPos;
      varying vec3 vWNorm;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWPos = wp.xyz;
        vWNorm = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uT, uDens, uG, uNScale, uSeed;
      uniform vec3 uCol, uLightDir;
      varying vec2 vUv;
      varying vec3 vWPos;
      varying vec3 vWNorm;
      float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float noise3(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float n000 = h3(i), n100 = h3(i + vec3(1,0,0)), n010 = h3(i + vec3(0,1,0)), n110 = h3(i + vec3(1,1,0));
        float n001 = h3(i + vec3(0,0,1)), n101 = h3(i + vec3(1,0,1)), n011 = h3(i + vec3(0,1,1)), n111 = h3(i + vec3(1,1,1));
        return mix(mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
                   mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y), f.z);
      }
      void main() {
        vec3 V = normalize(cameraPosition - vWPos);
        vec3 N = normalize(gl_FrontFacing ? vWNorm : -vWNorm);
        float edgeSoft = pow(max(abs(dot(N, V)), 0.0), 1.85);
        float axialFade = smoothstep(0.0, 0.32, vUv.y) * smoothstep(1.0, 0.85, vUv.y) * pow(max(vUv.y, 0.0), 0.65);

        // Henyey-Greenstein anisotropic forward scattering phase
        float cosTh = clamp(dot(-V, normalize(uLightDir)), -1.0, 1.0);
        float g2 = uG * uG;
        float denom = max(0.08, 1.0 + g2 - 2.0 * uG * cosTh);
        float phase = (1.0 - g2) / (3.5 * pow(denom, 1.5));

        // 6-step internal raymarch across animated 3D air/dust FBM volume
        float jitter = h3(vec3(gl_FragCoord.xy * 0.17, uSeed)) * 0.16;
        float acc = 0.0;
        vec3 drift = vec3(uT * 0.07, -uT * 0.11, uT * 0.05);
        for (int s = 0; s < 6; s++) {
          float f = (float(s) + jitter) / 6.0;
          vec3 sp = (vWPos - V * (f * 0.45)) * uNScale + drift + uSeed;
          float d = 0.55 * noise3(sp) + 0.30 * noise3(sp * 2.13) + 0.15 * noise3(sp * 4.27);
          acc += d;
        }
        acc /= 6.0;
        float alpha = clamp(edgeSoft * axialFade * acc * uDens * (0.65 + 0.65 * phase), 0.0, 0.65);
        gl_FragColor = vec4(uCol * (0.85 + 0.35 * phase), alpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(p0);
  // Cylinder default extends along -Y; rotate -Y to align with `dir`
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
  mesh.userData.noOcclude = true;
  mesh.renderOrder = 5;
  return {
    mesh,
    update(t) { uniforms.uT.value = t; },
  };
}

// ================================================================ 9. PER-OBJECT MOTION BLUR

/**
 * True Per-Object Screen-Space Velocity G-Buffer + 13-Tap Depth-Aware Directional Reconstruction Pass.
 * Captures exact per-mesh (`matrixWorld`) AND per-bone (`SkinnedMesh` bone texture!) 3D motion vectors
 * between `tPrev` (clamped safely inside `segOf(t)` so portal cuts NEVER smear!) and `t`,
 * delivering silky per-object motion blur controlled per mesh via `obj.userData.motionBlurScale` (default 1.0).
 */
export function makePerObjectMotionBlur(renderer, W, H) {
  const velRT = new THREE.WebGLRenderTarget(W, H, {
    type: THREE.HalfFloatType,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: true,
  });
  const outRT = new THREE.WebGLRenderTarget(W, H, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
  });

  const prevVP = new THREE.Matrix4();
  const currVP = new THREE.Matrix4();
  const matCache = new WeakMap();

  function getVelMat(mesh) {
    const isSkinned = !!mesh.isSkinnedMesh;
    const isInst = !!mesh.isInstancedMesh;
    let entry = matCache.get(mesh);
    if (entry) return entry;

    const uniforms = {
      uPrevVP: { value: prevVP },
      uCurrVP: { value: currVP },
      uPrevModel: { value: new THREE.Matrix4() },
      uBlurScale: { value: 1.0 },
      uHasPrevSkin: { value: 0.0 },
      uPrevBoneTex: { value: null },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: /* glsl */ `
        uniform mat4 uPrevVP, uCurrVP, uPrevModel;
        uniform float uHasPrevSkin;
        ${isSkinned ? `
          uniform sampler2D uPrevBoneTex;
          mat4 getPrevBoneMat(const in float i) {
            int size = textureSize(uPrevBoneTex, 0).x;
            int j = int(i) * 4;
            int x = j % size;
            int y = j / size;
            vec4 v1 = texelFetch(uPrevBoneTex, ivec2(x, y), 0);
            vec4 v2 = texelFetch(uPrevBoneTex, ivec2(x + 1, y), 0);
            vec4 v3 = texelFetch(uPrevBoneTex, ivec2(x + 2, y), 0);
            vec4 v4 = texelFetch(uPrevBoneTex, ivec2(x + 3, y), 0);
            return mat4(v1, v2, v3, v4);
          }
        ` : ''}
        #include <common>
        #include <skinning_pars_vertex>
        varying vec4 vClipCurr;
        varying vec4 vClipPrev;
        varying float vLinDepth;
        void main() {
          vec3 transformed = vec3(position);
          vec3 prevPos = vec3(position);
          #ifdef USE_SKINNING
            mat4 boneMatX = getBoneMatrix(skinIndex.x);
            mat4 boneMatY = getBoneMatrix(skinIndex.y);
            mat4 boneMatZ = getBoneMatrix(skinIndex.z);
            mat4 boneMatW = getBoneMatrix(skinIndex.w);
            vec4 skinVertex = bindMatrix * vec4(transformed, 1.0);
            vec4 skinned = vec4(0.0);
            skinned += boneMatX * skinVertex * skinWeight.x;
            skinned += boneMatY * skinVertex * skinWeight.y;
            skinned += boneMatZ * skinVertex * skinWeight.z;
            skinned += boneMatW * skinVertex * skinWeight.w;
            transformed = (bindMatrixInverse * skinned).xyz;

            if (uHasPrevSkin > 0.5) {
              vec4 pSkinned = vec4(0.0);
              pSkinned += getPrevBoneMat(skinIndex.x) * skinVertex * skinWeight.x;
              pSkinned += getPrevBoneMat(skinIndex.y) * skinVertex * skinWeight.y;
              pSkinned += getPrevBoneMat(skinIndex.z) * skinVertex * skinWeight.z;
              pSkinned += getPrevBoneMat(skinIndex.w) * skinVertex * skinWeight.w;
              prevPos = (bindMatrixInverse * pSkinned).xyz;
            } else {
              prevPos = transformed;
            }
          #endif

          mat4 currM = modelMatrix;
          mat4 prevM = uPrevModel;
          ${isInst ? 'currM = modelMatrix * instanceMatrix; prevM = uPrevModel * instanceMatrix;' : ''}
          vec4 wpCurr = currM * vec4(transformed, 1.0);
          vec4 wpPrev = prevM * vec4(prevPos, 1.0);
          vClipCurr = uCurrVP * wpCurr;
          vClipPrev = uPrevVP * wpPrev;
          vec4 mv = viewMatrix * wpCurr;
          vLinDepth = -mv.z;
          gl_Position = vClipCurr;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uBlurScale;
        varying vec4 vClipCurr;
        varying vec4 vClipPrev;
        varying float vLinDepth;
        void main() {
          vec2 ndcCurr = vClipCurr.xy / max(abs(vClipCurr.w), 1e-4);
          vec2 ndcPrev = vClipPrev.xy / max(abs(vClipPrev.w), 1e-4);
          // Screen UV velocity (clamped safely to prevent extreme smear artifacts)
          vec2 vel = (ndcCurr - ndcPrev) * 0.5 * uBlurScale;
          float len = length(vel);
          if (len > 0.038) vel *= 0.038 / len;
          if (any(isnan(vel)) || any(isinf(vel))) vel = vec2(0.0);
          gl_FragColor = vec4(vel, max(0.01, vLinDepth), 1.0);
        }
      `,
    });
    entry = { mat, uniforms };
    matCache.set(mesh, entry);
    return entry;
  }

  const blurUniforms = {
    tColor: { value: null },
    tVel: { value: velRT.texture },
    uStrength: { value: 1.0 },
  };

  const blurQuad = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: blurUniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D tColor;
      uniform sampler2D tVel;
      uniform float uStrength;
      varying vec2 vUv;
      void main() {
        vec4 centerC = texture2D(tColor, vUv);
        vec4 vData = texture2D(tVel, vUv);
        vec2 vel = vData.xy * uStrength;
        float centerDepth = vData.z;
        float speed = length(vel);
        if (speed < 0.00045 || vData.w < 0.5) {
          gl_FragColor = centerC;
          return;
        }
        vec3 acc = centerC.rgb * 1.2;
        float wSum = 1.2;
        const int TAPS = 12;
        for (int i = 0; i < TAPS; i++) {
          float f = (float(i) / float(TAPS - 1)) - 0.5;
          vec2 suv = clamp(vUv + vel * f, 0.001, 0.999);
          vec4 sv = texture2D(tVel, suv);
          vec3 sc = texture2D(tColor, suv).rgb;
          if (any(isnan(sc)) || any(isinf(sc))) continue;
          // Depth-aware & moving-sample weight (McGuire reconstruction prevents background bleeding onto sharp foreground)
          float fg = smoothstep(-0.35, 0.15, centerDepth - sv.z);
          float sampleMoving = smoothstep(0.0003, 0.004, length(sv.xy));
          float w = mix(fg, 1.0, sampleMoving) * (1.0 - abs(f) * 0.45);
          acc += sc * w;
          wSum += w;
        }
        gl_FragColor = vec4(acc / max(wSum, 1e-4), centerC.a);
      }
    `,
  }));

  function eligible(o) {
    if (!o.isMesh || o.userData.noMotionBlur || o.userData.noOcclude) return false;
    for (let p = o; p; p = p.parent) if (!p.visible) return false;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!m || m.depthWrite === false || (m.transparent && m.opacity < 0.45)) return false;
    return true;
  }

  /** Step 1: Call after `stage(tPrev)` to snapshot exact previous world & bone transforms. */
  function snapshotPrev(scene, camera) {
    camera.updateMatrixWorld(true);
    prevVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
      if (!eligible(o)) return;
      if (!o.userData._prevMW) o.userData._prevMW = new THREE.Matrix4();
      o.userData._prevMW.copy(o.matrixWorld);
      o.userData._hasPrev = true;
      if (o.isSkinnedMesh && o.skeleton) {
        o.skeleton.update();
        const src = o.skeleton.boneTexture;
        if (src && src.image?.data) {
          const arr = src.image.data;
          if (!o.userData._prevBoneData || o.userData._prevBoneData.length !== arr.length) {
            o.userData._prevBoneData = new Float32Array(arr.length);
            const tex = new THREE.DataTexture(o.userData._prevBoneData, src.image.width, src.image.height, THREE.RGBAFormat, THREE.FloatType);
            tex.needsUpdate = true;
            o.userData._prevBoneTex = tex;
          }
          o.userData._prevBoneData.set(arr);
          o.userData._prevBoneTex.needsUpdate = true;
        }
      }
    });
  }

  /** Step 2: Call after `stage(tCurr)` to render per-object screen-space velocity buffer. */
  function captureVelocity(scene, camera) {
    camera.updateMatrixWorld(true);
    currVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    scene.updateMatrixWorld(true);

    const swapped = [];
    const hidden = [];
    scene.traverse((o) => {
      if (!o.isMesh) return;
      if (!eligible(o) || !o.userData._hasPrev) {
        if (o.visible) { o.visible = false; hidden.push(o); }
        return;
      }
      const { mat, uniforms } = getVelMat(o);
      uniforms.uPrevModel.value.copy(o.userData._prevMW);
      uniforms.uBlurScale.value = o.userData.motionBlurScale ?? 1.0;
      if (o.isSkinnedMesh && o.userData._prevBoneTex) {
        uniforms.uHasPrevSkin.value = 1.0;
        uniforms.uPrevBoneTex.value = o.userData._prevBoneTex;
      } else {
        uniforms.uHasPrevSkin.value = 0.0;
      }
      swapped.push([o, o.material]);
      o.material = mat;
    });

    const prevTarget = renderer.getRenderTarget();
    const prevClearC = renderer.getClearColor(new THREE.Color());
    const prevClearA = renderer.getClearAlpha();
    const prevAuto = renderer.autoClear;
    const prevBg = scene.background;

    scene.background = null;
    renderer.setRenderTarget(velRT);
    renderer.setClearColor(0x000000, 0);
    renderer.autoClear = true;
    renderer.clear(true, true, false);
    renderer.render(scene, camera);

    for (const [o, origM] of swapped) o.material = origM;
    for (const o of hidden) o.visible = true;
    scene.background = prevBg;
    renderer.setClearColor(prevClearC, prevClearA);
    renderer.autoClear = prevAuto;
    renderer.setRenderTarget(prevTarget);
    return velRT.texture;
  }

  /** Step 3: Apply directional per-object velocity blur onto an HDR render target (`srcRT` -> `outRT`). */
  function applyBlurRT(srcRT, strength = 0.85) {
    blurUniforms.tColor.value = srcRT.texture ?? srcRT;
    blurUniforms.uStrength.value = strength;
    const prevTarget = renderer.getRenderTarget();
    renderer.setRenderTarget(outRT);
    blurQuad.render(renderer);
    renderer.setRenderTarget(prevTarget);
    return outRT;
  }

  return { snapshotPrev, captureVelocity, applyBlurRT, velRT, outRT };
}
