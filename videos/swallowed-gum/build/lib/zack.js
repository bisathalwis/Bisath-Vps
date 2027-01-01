// Zack D. Films-inspired 3D animation, camera, shader & cutaway toolkit (pure functions of t).
// Built from direct visual study of Zack D. Films' top 4 Shorts (256M, 217M, 167M, 158M views)
// while keeping our OWN approved HD host, brand identity, modern cozy house sets (Rule 22),
// 11 cinematic words (Rule 21), and real ray-parity contact() collision checks (Rule 20).
// ZERO Math.random(), ZERO mutable frame state, every GLSL pow() clamped >= 0.0.
import * as THREE from 'three';
import { clamp, clamp01, lerp, smooth } from './core.js';

// ---------------------------------------------------------------- 1. Snappy easing & overshoot curves
export function easeOutBack(x, s = 1.70158) {
  const u = clamp01(x) - 1;
  return 1 + (s + 1) * u * u * u + s * u * u;
}

export function easeInOutBack(x, s = 1.525) {
  const u = clamp01(x) * 2;
  if (u < 1) return 0.5 * (u * u * ((s + 1) * u - s));
  const v = u - 2;
  return 0.5 * (v * v * ((s + 1) * v + s) + 2);
}

export const easeInExpo = (x) => { const u = clamp01(x); return u === 0 ? 0 : Math.pow(2, 10 * u - 10); };
export const easeOutExpo = (x) => { const u = clamp01(x); return u === 1 ? 1 : 1 - Math.pow(2, -10 * u); };

export function easeOutElastic(x, amp = 1.0, period = 0.35) {
  const u = clamp01(x);
  if (u === 0 || u === 1) return u;
  return amp * Math.pow(2, -10 * u) * Math.sin(((u - period / 4) * (2 * Math.PI)) / period) + 1;
}

export function springStep(t, t0, { freq = 6.5, decay = 7.5 } = {}) {
  if (t < t0) return 0;
  const d = t - t0;
  return 1 - Math.exp(-decay * d) * Math.cos(2 * Math.PI * freq * d);
}

/** Deterministic damped impact micro-shake across hit times [{t, amp} | number]. */
export function impactShake(t, hits = [], { amp = 0.045, decay = 9.5, freq = 42 } = {}) {
  let sx = 0, sy = 0, sz = 0;
  for (let i = 0; i < hits.length; i++) {
    const h = typeof hits[i] === 'number' ? { t: hits[i], amp } : { amp, ...hits[i] };
    const d = t - h.t;
    if (d < 0 || d > 1.2) continue;
    const env = Math.exp(-d * decay) * h.amp;
    sx += Math.sin(d * freq * 1.07 + i * 2.3) * env;
    sy += Math.cos(d * freq * 1.31 + i * 1.7) * env * 0.85;
    sz += Math.sin(d * freq * 0.89 + i * 3.1) * env * 0.4;
  }
  return new THREE.Vector3(sx, sy, sz);
}

// ---------------------------------------------------------------- 2. Dynamic camera choreography
/** 2-5 frame aggressive focal-length crash zoom with damped overshoot. */
export function crashZoom(t, t0, dur, fovFrom, fovTo, { overshoot = 0.14 } = {}) {
  if (t <= t0) return fovFrom;
  if (t >= t0 + dur) return fovTo;
  const u = (t - t0) / Math.max(1e-4, dur);
  const k = easeOutBack(u, 1.7 + overshoot * 12);
  return lerp(fovFrom, fovTo, k);
}

/** Smooth logarithmic macro-to-micro dive (exterior -> surface -> sub-mm cutaway). */
export function macroDive(t, t0, t1, outerPos, innerPos, outerLook, innerLook, { fovOuter = 48, fovInner = 34, curve = 2.0, roll = 0 } = {}) {
  const u = clamp01((t - t0) / Math.max(1e-4, t1 - t0));
  // Smooth start, fast logarithmic mid-dive, soft brake inside the subject
  const e = smooth(u);
  const logK = 1 - Math.pow(1 - e, curve);
  const pos = outerPos.clone().lerp(innerPos, logK);
  const look = outerLook.clone().lerp(innerLook, e);
  const fov = lerp(fovOuter, fovInner, e);
  return { pos, look, fov, roll: lerp(0, roll, Math.sin(u * Math.PI)) };
}

/** Curved orbital arc keeping the hero centered with dynamic parallax and subtle roll. */
export function orbitReveal(t, t0, t1, center, {
  radius0 = 3.2, radius1 = 2.1, height0 = 1.45, height1 = 0.95,
  arc0 = -0.68, arc1 = 0.56, fov0 = 50, fov1 = 42, rollAmp = 0.025,
} = {}) {
  const u = clamp01((t - t0) / Math.max(1e-4, t1 - t0));
  const e = smooth(u);
  const ang = lerp(arc0, arc1, u);
  const rad = lerp(radius0, radius1, e);
  const h = lerp(height0, height1, Math.sin(u * Math.PI * 0.72));
  const pos = new THREE.Vector3(center.x + Math.sin(ang) * rad, center.y + h, center.z + Math.cos(ang) * rad);
  return { pos, look: center.clone(), fov: lerp(fov0, fov1, e), roll: Math.sin(u * Math.PI) * rollAmp };
}

/** Dramatic scale-jump pull-back payoff (e.g., skin -> room -> map -> globe). */
export function scalePullback(t, t0, t1, nearPos, farPos, nearLook, farLook, { fovNear = 36, fovFar = 54, curve = 2.1 } = {}) {
  const u = clamp01((t - t0) / Math.max(1e-4, t1 - t0));
  const e = Math.pow(smooth(u), curve);
  return {
    pos: nearPos.clone().lerp(farPos, e),
    look: nearLook.clone().lerp(farLook, smooth(u)),
    fov: lerp(fovNear, fovFar, smooth(u)),
    roll: 0,
  };
}

const evalVec = (v, t) => {
  const x = typeof v === 'function' ? v(t) : v;
  return x?.isVector3 ? x.clone() : new THREE.Vector3(x[0], x[1], x[2]);
};

/**
 * Pure, non-mutating Catmull-Rom spline camera through keys:
 *   [ [t, pos, look, fov = 46, roll = 0], ... ]
 * pos/look may be Vector3, [x,y,z], or (t) => Vector3.
 */
export function camSpline(keys, t, { tension = 0.5 } = {}) {
  const n = keys.length;
  if (!n) return { pos: new THREE.Vector3(0, 1.5, 3), look: new THREE.Vector3(0, 1.2, 0), fov: 46, roll: 0 };
  if (t <= keys[0][0]) return { pos: evalVec(keys[0][1], t), look: evalVec(keys[0][2], t), fov: keys[0][3] ?? 46, roll: keys[0][4] ?? 0 };
  if (t >= keys[n - 1][0]) return { pos: evalVec(keys[n - 1][1], t), look: evalVec(keys[n - 1][2], t), fov: keys[n - 1][3] ?? 46, roll: keys[n - 1][4] ?? 0 };
  let i = 0;
  while (i + 1 < n - 1 && keys[i + 1][0] < t) i++;
  const t0 = keys[i][0], t1 = keys[i + 1][0];
  const s = clamp01((t - t0) / Math.max(1e-4, t1 - t0)), s2 = s * s, s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
  const sampleV = (idx) => {
    const p0 = evalVec(keys[i][idx], t), p1 = evalVec(keys[i + 1][idx], t);
    const tan = (j) => {
      if (j === 0 || j === n - 1) return new THREE.Vector3();
      const a = keys[j - 1], b = keys[j + 1];
      return evalVec(b[idx], b[0]).sub(evalVec(a[idx], a[0])).multiplyScalar(tension / Math.max(1e-4, b[0] - a[0]));
    };
    const m0 = tan(i).multiplyScalar(t1 - t0), m1 = tan(i + 1).multiplyScalar(t1 - t0);
    return p0.multiplyScalar(h00).add(m0.multiplyScalar(h10)).add(p1.multiplyScalar(h01)).add(m1.multiplyScalar(h11));
  };
  const f0 = keys[i][3] ?? 46, f1 = keys[i + 1][3] ?? 46;
  const r0 = keys[i][4] ?? 0, r1 = keys[i + 1][4] ?? 0;
  return { pos: sampleV(1), look: sampleV(2), fov: lerp(f0, f1, smooth(s)), roll: lerp(r0, r1, smooth(s)) };
}

export const applyFocus = (camera, target, { minDist = 0.18 } = {}) =>
  camera && target ? Math.max(minDist, camera.position.distanceTo(target)) : 2.5;

// ---------------------------------------------------------------- 3. Signature shaders & studio backdrops
const STUDIO_PALETTES = {
  day:   { top: '#43b7f0', mid: '#a8e4ff', bot: '#d9f4ff' }, // bright cyan medical/explainer stage
  bio:   { top: '#090612', mid: '#260d1c', bot: '#06040a' }, // dark burgundy anatomical stage
  dark:  { top: '#0a0f1a', mid: '#182436', bot: '#070a10' }, // slate studio stage
  space: { top: '#010205', mid: '#04060d', bot: '#010204' }, // deep orbital backdrop
};

/** Clean seamless gradient studio dome (matches Zack's visual clarity; no flat black voids). */
export function makeStudioDome({ radius = 32, mode = 'day', top = null, mid = null, bot = null } = {}) {
  const pal = STUDIO_PALETTES[mode] || STUDIO_PALETTES.day;
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(top || pal.top) },
      uMid: { value: new THREE.Color(mid || pal.mid) },
      uBot: { value: new THREE.Color(bot || pal.bot) },
    },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec3 uTop, uMid, uBot; varying vec3 vD;
      void main(){
        float h = vD.y;
        vec3 col = h > 0.0 ? mix(uMid, uTop, smoothstep(0.0, 0.72, h)) : mix(uMid, uBot, smoothstep(0.0, -0.68, h));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 36, 20), mat);
  m.userData.noOcclude = true;
  m.renderOrder = -10;
  m.name = 'studio_dome_' + mode;
  return m;
}

/**
 * Signature Fresnel / Layer-Weight inner edge-glow material (organs, X-ray shells, vessels, energy).
 * Every pow() clamped >= 0.0 to prevent NaN bloom squares.
 */
export function makeFresnelGlowMat({
  baseColor = '#c92a2a', glowColor = '#ff9d7a', power = 2.6,
  glowStrength = 1.1, opacity = 0.86, roughness = 0.28, metalness = 0.0,
  transparent = false, doubleSide = false,
} = {}) {
  const uniforms = {
    uGlowCol: { value: new THREE.Color(glowColor) },
    uGlowPow: { value: power },
    uGlowStr: { value: glowStrength },
  };
  const mat = new THREE.MeshPhysicalMaterial({
    color: baseColor,
    roughness,
    metalness,
    clearcoat: 0.35,
    clearcoatRoughness: 0.22,
    transparent: transparent || opacity < 0.99,
    opacity,
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
  });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uGlowCol = uniforms.uGlowCol;
    sh.uniforms.uGlowPow = uniforms.uGlowPow;
    sh.uniforms.uGlowStr = uniforms.uGlowStr;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFrN; varying vec3 vFrV;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vFrN = normalize(normalMatrix * normal);
        vFrV = normalize(-mvPosition.xyz);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uGlowCol; uniform float uGlowPow, uGlowStr;\nvarying vec3 vFrN; varying vec3 vFrV;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float fr = pow(max(1.0 - max(abs(dot(normalize(vFrN), normalize(vFrV))), 0.0), 0.0), max(uGlowPow, 0.25));
        totalEmissiveRadiance += uGlowCol * fr * uGlowStr;`);
  };
  mat.customProgramCacheKey = () => `zack_fresnel_${power}_${transparent ? 1 : 0}`;
  mat.userData.fresnel = uniforms;
  return mat;
}

/** Wet glossy organic / tissue material with wrap-around subsurface tint. */
export function makeOrganicSSSMat({
  color = '#d9957b', sssColor = '#ff5a3c', sssStrength = 0.38,
  roughness = 0.34, clearcoat = 0.45, clearcoatRoughness = 0.18, doubleSide = false,
} = {}) {
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    clearcoat,
    clearcoatRoughness,
    sheen: 0.18,
    sheenColor: new THREE.Color(sssColor),
    sheenRoughness: 0.55,
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
  });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSSSCol = { value: new THREE.Color(sssColor) };
    sh.uniforms.uSSSStr = { value: sssStrength };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSSSCol; uniform float uSSSStr;')
      .replace('#include <lights_physical_pars_fragment>',
        THREE.ShaderChunk.lights_physical_pars_fragment.replace(
          'vec3 irradiance = dotNL * directLight.color;',
          'float rawNL = dot(geometryNormal, directLight.direction); float wrapSSS = clamp((rawNL + 0.55) / 1.55, 0.0, 1.0) * (1.0 - clamp(rawNL, 0.0, 1.0)); vec3 irradiance = dotNL * directLight.color + uSSSCol * wrapSSS * uSSSStr * directLight.color;',
        ));
  };
  mat.customProgramCacheKey = () => `zack_sss_${sssStrength}`;
  return mat;
}

/**
 * Animated peel / cross-section cutaway modifier on any MeshStandard/PhysicalMaterial.
 * Returns { uniforms: { uSlice, uEdgeCol, uEdgeW } } so you smoothly reveal interiors!
 */
export function applyCutaway(mat, { axis = 'z', initial = 999, softEdge = 0.04, edgeColor = '#ffd088' } = {}) {
  const axIdx = axis === 'x' ? 'x' : axis === 'y' ? 'y' : 'z';
  const uniforms = {
    uSlice: { value: initial },
    uEdgeW: { value: softEdge },
    uEdgeCol: { value: new THREE.Color(edgeColor) },
  };
  mat.side = THREE.DoubleSide;
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(mat, sh, r);
    sh.uniforms.uSlice = uniforms.uSlice;
    sh.uniforms.uEdgeW = uniforms.uEdgeW;
    sh.uniforms.uEdgeCol = uniforms.uEdgeCol;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCutW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvCutW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uSlice, uEdgeW; uniform vec3 uEdgeCol;\nvarying vec3 vCutW;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float cutD = vCutW.${axIdx} - uSlice;
        if (cutD > 0.0) discard;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float cutRim = 1.0 - smoothstep(0.0, max(uEdgeW, 0.002), abs(cutD));
        totalEmissiveRadiance += uEdgeCol * cutRim * 1.4;`);
  };
  const prevKey = typeof mat.customProgramCacheKey === 'function' ? mat.customProgramCacheKey.bind(mat) : null;
  mat.customProgramCacheKey = () => (prevKey ? prevKey() : '') + `|cut_${axIdx}`;
  mat.needsUpdate = true;
  return uniforms;
}

// ---------------------------------------------------------------- 4. Explainer arrows, soft-body props & stage lights
/** Crisp glowing 3D directional arrow (force / fluid / pressure diagrams — Zack signature). */
export function makeFlowArrow({ length = 0.55, radius = 0.022, color = '#ffffff', glow = 0.85 } = {}) {
  const grp = new THREE.Group();
  grp.userData.noOcclude = true;
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1 + glow * 0.4), transparent: true, opacity: 0.95 });
  const shaftLen = Math.max(0.05, length * 0.68);
  const headLen = length - shaftLen;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, shaftLen, 14), mat);
  shaft.position.y = shaftLen * 0.5;
  const head = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.35, headLen, 18), mat);
  head.position.y = shaftLen + headLen * 0.5;
  shaft.userData.noOcclude = head.userData.noOcclude = true;
  grp.add(shaft, head);
  grp.userData.mat = mat;
  return {
    group: grp,
    update(t, { active = 1, pulse = 0.08, travel = 0.06, speed = 3.2, phase = 0 } = {}) {
      grp.visible = active > 0.02;
      if (!grp.visible) return;
      const w = Math.sin(t * speed + phase);
      mat.opacity = clamp01(active) * (0.78 + 0.22 * w);
      shaft.position.y = shaftLen * 0.5 + w * travel * 0.5;
      head.position.y = shaftLen + headLen * 0.5 + w * travel * 0.5;
      const sc = 1 + w * pulse;
      grp.scale.set(sc, 1, sc);
    },
  };
}

/** Anatomical smooth vessel/tube with closed Fresnel walls and traveling pressure wave pulse. */
export function makePulseTube(curve, { radius = 0.14, color = '#d92f2f', glowColor = '#ff9b85', radial = 24, tubular = 56 } = {}) {
  const geo = new THREE.TubeGeometry(curve, tubular, radius, radial, false);
  const mat = makeFresnelGlowMat({ baseColor: color, glowColor, power: 2.3, glowStrength: 0.95, opacity: 0.72, transparent: true, doubleSide: true });
  const basePos = Float32Array.from(geo.attributes.position.array);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.noOcclude = true;
  const baseC = new THREE.Color(color);
  const tmpC = new THREE.Color();
  return {
    mesh,
    mat,
    update(t, { scale = 1, pulseAmp = 0.12, pulseSpeed = 2.2, colorLerp = 0, coldColor = '#2ebeff' } = {}) {
      mesh.scale.set(scale, scale, scale);
      mat.color.copy(baseC).lerp(tmpC.set(coldColor), clamp01(colorLerp));
      mat.userData.fresnel.uGlowCol.value.set(glowColor).lerp(tmpC.set('#80e5ff'), clamp01(colorLerp));
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const ring = Math.floor(i / (radial + 1)) / tubular;
        const bulge = 1 + pulseAmp * Math.pow(Math.max(0, Math.sin((ring * 2.5 - t * pulseSpeed) * Math.PI * 2)), 4);
        const bx = basePos[i * 3], by = basePos[i * 3 + 1], bz = basePos[i * 3 + 2];
        const cPt = curve.getPointAt(clamp01(ring));
        p.setXYZ(i, cPt.x + (bx - cPt.x) * bulge, cPt.y + (by - cPt.y) * bulge, cPt.z + (bz - cPt.z) * bulge);
      }
      p.needsUpdate = true;
    },
  };
}

/** Procedural soft-body tissue swell/inflammation mound driven cleanly by `amount` (0..1). */
export function makeSwellingBump(radius = 0.22, { color = '#e86a5c', sssColor = '#ff2818' } = {}) {
  const geo = new THREE.SphereGeometry(radius, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const mat = makeOrganicSSSMat({ color, sssColor, sssStrength: 0.52, roughness: 0.28, clearcoat: 0.6 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.noOcclude = true;
  const calmC = new THREE.Color('#d9957b');
  const hotC = new THREE.Color(color);
  return {
    mesh,
    update(amount = 0, t = 0) {
      const a = clamp01(amount);
      const throb = a * 0.04 * Math.sin(t * 6.5);
      mesh.scale.set(1 + a * 0.35 + throb, 0.05 + a * 0.95 + throb * 1.4, 1 + a * 0.35 + throb);
      mat.color.copy(calmC).lerp(hotC, a);
    },
  };
}

/**
 * Clean 3-point high-contrast studio lighting rig (Rule 21 4096 shadows + strong rim separation).
 * mode: 'studio' (bright clinical cyan/daylight) | 'macro' (dramatic dark medical cutaway)
 */
export function makeStageLights(parent, { mode = 'studio', shadowSize = 4096, extent = 4.5 } = {}) {
  const isMacro = mode === 'macro';
  const key = new THREE.DirectionalLight(isMacro ? '#fff0e0' : '#fff8f0', isMacro ? 2.6 : 2.9);
  key.position.set(3.2, 5.2, 3.8);
  key.castShadow = true;
  key.shadow.mapSize.set(shadowSize, shadowSize);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 16;
  key.shadow.camera.left = -extent;
  key.shadow.camera.right = extent;
  key.shadow.camera.top = extent;
  key.shadow.camera.bottom = -extent;
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.018;

  const rim = new THREE.DirectionalLight(isMacro ? '#6cc6ff' : '#d2eeff', isMacro ? 2.1 : 1.7);
  rim.position.set(-3.4, 2.8, -2.8);

  const hemi = new THREE.HemisphereLight(isMacro ? '#7a9ec8' : '#d8f0ff', isMacro ? '#1c0f18' : '#6c6862', isMacro ? 0.35 : 0.62);
  parent.add(key, rim, hemi);
  return { key, rim, hemi };
}

// ---------------------------------------------------------------- 5. Rule 26: 30-Video Cinematic 3D Benchmark Upgrades
// Distilled from Zack D. Films, Matt Rittman, Jared Owen, Animagraffs, fern, Blender Studio, TAIKO & Pixar.

/**
 * Ghost / Wireframe Shell Peel (Animagraffs / Jared Owen):
 * Smoothly fades an outer opaque mesh/group into a crisp translucent wireframe silhouette (progress 0..1)
 * so internal anatomy/mechanics are revealed with zero hard cut.
 */
export function makeGhostShell(target, { wireColor = '#66e4ff', minOpacity = 0.08 } = {}) {
  const entries = [];
  target.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (entries.some((e) => e.m === m)) continue;
      entries.push({ m, baseOp: m.opacity ?? 1, baseTrans: !!m.transparent, baseDW: m.depthWrite !== false });
    }
    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(o.geometry, 24),
      new THREE.LineBasicMaterial({ color: wireColor, transparent: true, opacity: 0.0, depthWrite: false }),
    );
    wire.userData.noOcclude = true;
    o.add(wire);
    entries.push({ wire });
  });
  return {
    update(progress = 0) {
      const p = clamp01(progress);
      for (const e of entries) {
        if (e.wire) {
          e.wire.material.opacity = p * 0.72;
          e.wire.visible = p > 0.02;
        } else {
          e.m.transparent = e.baseTrans || p > 0.01;
          e.m.opacity = lerp(e.baseOp, minOpacity, p);
          e.m.depthWrite = p < 0.05 ? e.baseDW : false;
        }
      }
    },
  };
}

/**
 * Exploded-View Assembly Convergence (Matt Rittman / Animagraffs):
 * Records each part's rest position and explodes/reassembles it along custom radial offsets with staggered overshoot.
 * parts: Array<{ obj: THREE.Object3D, dir: THREE.Vector3, dist?: number }>
 */
export function makeExplodeRig(parts, { stagger = 0.08 } = {}) {
  const items = parts.map((p, i) => ({
    obj: p.obj,
    rest: p.obj.position.clone(),
    dir: p.dir.clone().normalize(),
    dist: p.dist ?? 0.45,
    delay: i * stagger,
  }));
  return {
    update(progress = 0) {
      for (const it of items) {
        const u = clamp01((progress - it.delay) / Math.max(0.25, 1 - it.delay));
        const s = u < 1 ? (1 - Math.pow(1 - u, 3)) : 1;
        it.obj.position.copy(it.rest).addScaledVector(it.dir, it.dist * s);
      }
    },
  };
}

/**
 * Organic Handheld Camera Micro-Drift (Blender Studio / Ian Hubert / Pixar):
 * Pure-t multi-frequency breathing & micro-roll so no camera shot ever feels like a dead tripod.
 */
export function handheldDrift(t, { ampPos = 0.014, ampRoll = 0.0045, speed = 1.0 } = {}) {
  const s = t * speed;
  return {
    pos: new THREE.Vector3(
      (Math.sin(s * 1.17) * 0.6 + Math.sin(s * 2.41 + 1.3) * 0.4) * ampPos,
      (Math.cos(s * 0.89 + 0.5) * 0.65 + Math.sin(s * 1.93) * 0.35) * ampPos,
      (Math.sin(s * 0.73 + 2.1) * 0.5) * ampPos,
    ),
    roll: (Math.sin(s * 0.83) * 0.65 + Math.cos(s * 1.71) * 0.35) * ampRoll,
  };
}

/** Cinematic Rack Focus Pull (Pixar / Matt Rittman): smooth foreground <-> background DoF shift. */
export function rackFocus(t, t0, dur, distNear, distFar) {
  const u = clamp01((t - t0) / Math.max(dur, 1e-4));
  const s = u * u * (3 - 2 * u);
  return lerp(distNear, distFar, s);
}

/**
 * Radial-Fade Clinical / CAD Studio Coordinate Grid Floor (Jared Owen / Animagraffs):
 * Grounds floating mechanical & anatomical cutaways in 3D space without harsh rectangular edges.
 */
export function makeStudioGrid({ size = 14, color = '#2bd4ff', opacity = 0.24, y = -0.72 } = {}) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uRadius: { value: size * 0.46 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vXZ;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vXZ = position.xz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vXZ;
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uRadius;
      void main() {
        vec2 g = abs(fract(vXZ * 2.0 - 0.5) - 0.5) / fwidth(vXZ * 2.0);
        float line = 1.0 - min(min(g.x, g.y), 1.0);
        float dist = length(vXZ);
        float fade = 1.0 - smoothstep(uRadius * 0.25, uRadius, dist);
        float a = line * fade * uOpacity;
        if (a < 0.005) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.userData.noOcclude = true;
  return mesh;
}

/**
 * Color-Script Mood Interpolator (Blender Studio / TAIKO Studios):
 * Smoothly interpolates narrative color/lighting palettes across story acts.
 * keys: Array<{ t, keyCol, rimCol, sat, exposure }>
 */
export function lerpColorScript(t, keys) {
  if (!keys || !keys.length) return { keyCol: new THREE.Color('#fff4e6'), rimCol: new THREE.Color('#88ccff'), sat: 1.15, exposure: 1.06 };
  let a = keys[0], b = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (t >= keys[i].t && t <= keys[i + 1].t) { a = keys[i]; b = keys[i + 1]; break; }
  }
  const u = a === b ? 0 : clamp01((t - a.t) / Math.max(b.t - a.t, 1e-4));
  const s = u * u * (3 - 2 * u);
  return {
    keyCol: new THREE.Color(a.keyCol).lerp(new THREE.Color(b.keyCol), s),
    rimCol: new THREE.Color(a.rimCol).lerp(new THREE.Color(b.rimCol), s),
    sat: lerp(a.sat ?? 1.15, b.sat ?? 1.15, s),
    exposure: lerp(a.exposure ?? 1.06, b.exposure ?? 1.06, s),
  };
}
