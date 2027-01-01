// The film renderer (from episode 26): every frame is the average of many full passes, all blended on the graphics card.
// Each pass gets its own moment of the shutter, its own point on the lens, its own point on the sun and its own sub-pixel
// shift, so motion blur, lens blur, soft shadows, ambient occlusion and edges are real averages, not filters.
// Water is a separate layer: it bends and tints what is behind it and mirrors what is above it (lib/water.js).
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { WATER, WATER_GLSL } from './water.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const disc = (a, b) => { const r = Math.sqrt(a), t = b * Math.PI * 2; return [r * Math.cos(t), r * Math.sin(t)]; };
const quad = (fs, uniforms, o = {}) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, ...o }));

export function makeFilm(renderer, scene, camera, W, H, { mirrorScale = 0.5, ao = true } = {}) {
  renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false;
  const half = THREE.HalfFloatType, rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: half, ...o });
  const dt = new THREE.DepthTexture(W, H, THREE.FloatType); dt.format = THREE.DepthFormat;
  const A = rt(W, H, { depthTexture: dt }), B = rt(W, H, { depthBuffer: true }), M = rt(Math.round(W * mirrorScale), Math.round(H * mirrorScale)), ACC = rt(W, H, { type: THREE.FloatType, depthBuffer: false }), R1 = rt(W, H, { depthBuffer: false }), LDR = rt(W, H, { depthBuffer: false });
  const w2 = W >> 1, h2 = H >> 1, G = new GTAOPass(scene, camera, w2, h2); G.setGBuffer(dt, undefined); G.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.6, thickness: 1.2, scale: 1.0, samples: 8 });
  const uRot = { value: 0 }; G.gtaoMaterial.uniforms.uRot = uRot;
  G.gtaoMaterial.fragmentShader = G.gtaoMaterial.fragmentShader.replace('uniform vec2 resolution;', 'uniform vec2 resolution; uniform float uRot;').replace(/vec3 randomVec = noiseTexel\.xyz\s*(\*\s*2\.0\s*-\s*1\.0)?;/, (m) => m + ' randomVec.xy = mat2( cos(uRot), sin(uRot), -sin(uRot), cos(uRot) ) * randomVec.xy;');
  if (!/mat2\( cos\(uRot\)/.test(G.gtaoMaterial.fragmentShader)) throw new Error('GTAO shader changed: the per-pass rotation was not added');
  const depthGL = `uniform mat4 uPI, uCW; vec3 worldAt(vec2 uv, float d){ vec4 q = uPI * vec4(vec3(uv, d) * 2.0 - 1.0, 1.0); return (uCW * vec4(q.xyz / q.w, 1.0)).xyz; }`;
  const uPI = WATER.uPI, uCW = WATER.uCW, uSeed = { value: 0 };
  // ---- the solid world: occlusion, and (camera under water) the water itself with real light shafts
  const compose = quad(`uniform sampler2D tA, tD, tAO; uniform float uAO, uSeed; uniform vec3 uCam; varying vec2 vUv; ${depthGL} ${WATER_GLSL}
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed * 17.31) * 43758.5453); }
    void main(){ float d = texture2D(tD, vUv).x; vec4 c = texture2D(tA, vUv); if (any(isnan(c)) || any(isinf(c))) c = vec4(0.0); c.rgb = min(c.rgb, vec3(60.0));
      if (d < 1.0) c.rgb *= mix(1.0, texture2D(tAO, vUv).r, uAO);
      if (uUnder > 0.5) { vec3 P = worldAt(vUv, d), V = P - uCam; float L = length(V); V /= L; float top = uCam.y + V.y * L; if (top > uLevel) L = max(0.0, (uLevel - uCam.y) / max(V.y, 1e-4)); L = min(L, 26.0);
        vec3 s = vec3(0.0); const int N = 14; float st = L / float(N), j = hash(gl_FragCoord.xy);
        for (int i = 0; i < N; i++) { float x = (float(i) + j) * st; vec3 p = uCam + V * x; float dep = max(uLevel - p.y, 0.0); vec2 q = p.xz + uSun.xz / max(uSun.y, 0.2) * dep; float k = caustic(q * 0.55, uT * 0.75); k = mix(1.0, k * k * 1.6, 0.75); s += uShaft * k * exp(-uAbs * (dep * 0.9 + x)) * st; }
        float ph = 0.35 + 1.6 * pow(max(dot(V, uSun), 0.0), 5.0); vec3 T = exp(-uAbs * L * uClear); c.rgb = c.rgb * T + uScat * (1.0 - exp(-uAbs * L * 0.9)) + s * ph * uSunC; }
      gl_FragColor = c; gl_FragDepth = d; }`, { tA: { value: A.texture }, tD: { value: dt }, tAO: { value: G.gtaoRenderTarget.texture }, uAO: { value: ao ? 0.85 : 0 }, uSeed, uCam: { value: new THREE.Vector3() }, uPI, uCW, ...WATER }, { depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth });
  const add = quad('uniform sampler2D t; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb; if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0); c = clamp(c, 0.0, 40.0); float m = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c / (1.0 + 0.30 * m), 1.0); }', { t: { value: B.texture } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });
  const resolve = quad('uniform sampler2D t; uniform float n; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb / n; float m = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c / max(1.0 - 0.30 * m, 0.02), 1.0); }', { t: { value: ACC.texture }, n: { value: 1 } });
  const bloom = new UnrealBloomPass(new THREE.Vector2(w2, h2), 0.2, 0.6, 1.4);
  const FU = { t: { value: R1.texture }, uExp: { value: 1 }, uSeed, uGrain: { value: 0.018 }, uCA: { value: 0.0007 }, uSat: { value: 1.15 }, uCon: { value: 1.08 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uVig: { value: 0.20 }, uWobble: { value: 0 }, uT: WATER.uT, uDrops: { value: 0 } };
  const finish = quad(`uniform sampler2D t; uniform float uExp, uSeed, uGrain, uCA, uSat, uCon, uVig, uWobble, uT; uniform vec3 uTint; varying vec2 vUv;
    #include <common>
    #include <tonemapping_pars_fragment>
    float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed) * 43758.5453); }
    void main(){ vec2 uv = vUv + uWobble * vec2(sin(vUv.y * 21.0 + uT * 2.1), cos(vUv.x * 17.0 + uT * 1.7)) * 0.0016, c = uv - 0.5; vec3 k = vec3(texture2D(t, uv - c * uCA * 2.0).r, texture2D(t, uv).g, texture2D(t, uv + c * uCA * 2.0).b);
      k *= uTint; float d = length(c * vec2(0.5625, 1.0)); k *= 1.0 - uVig * smoothstep(0.22, 0.75, d);
      k = AgXToneMapping(k * uExp / max(toneMappingExposure, 1e-4)); k = sRGBTransferOETF(vec4(clamp(k, 0.0, 1.0), 1.0)).rgb; float l = dot(k, vec3(0.2126, 0.7152, 0.0722)); k = mix(vec3(l), k, uSat); k = (k - 0.42) * uCon + 0.42;
      k += (rnd(vUv * 971.0) + rnd(vUv * 613.0 + 0.3) - 1.0) * uGrain * (1.0 - 0.6 * l); gl_FragColor = vec4(clamp(k, 0.0, 1.0), 1.0); }`, FU);
  const mcam = new THREE.PerspectiveCamera(), P0 = new THREE.Matrix4(), pos0 = new THREE.Vector3(), rt3 = new THREE.Vector3(), up3 = new THREE.Vector3(), clip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)], sun0 = new THREE.Vector3(), a3 = new THREE.Vector3(), b3 = new THREE.Vector3();
  let n = 0;
  const timing = { passes: 0 };
  function begin() { n = 0; renderer.setRenderTarget(ACC); const c = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha(); renderer.setClearColor(0x000000, 0); renderer.autoClear = false; renderer.clear(true, false, false); renderer.setClearColor(c, a); }
  // one pass. idx: which pass (drives every jitter), focus and aperture in metres, sun: the light whose place on the sun's disc varies
  function pass(idx, { focus = 3, aperture = 0, sun = null, sunR = 0.02, water = true, mirror = true, under = false, jitter = true } = {}) {
    const i = idx + 1, [lx, ly] = jitter ? disc(halton(i, 2), halton(i, 3)) : [0, 0], jx = jitter ? halton(i, 5) - 0.5 : 0, jy = jitter ? halton(i, 7) - 0.5 : 0; uSeed.value = i; WATER.uPassSeed.value = i; WATER.uRes.value.set(W, H); uRot.value = i * 2.39996;
    camera.updateMatrixWorld(true); P0.copy(camera.projectionMatrix); pos0.copy(camera.position); rt3.setFromMatrixColumn(camera.matrixWorld, 0); up3.setFromMatrixColumn(camera.matrixWorld, 1);
    const e = camera.projectionMatrix.elements, dx = lx * aperture, dy = ly * aperture; camera.position.addScaledVector(rt3, dx).addScaledVector(up3, dy); e[8] += -e[0] * dx / focus + 2 * jx * 1.1 / W; e[9] += -e[5] * dy / focus + 2 * jy * 1.1 / H;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld(true);
    if (sun) { sun0.copy(sun.position); const [sx, sy] = jitter ? disc(halton(i, 11), halton(i, 13)) : [0, 0], D = sun.position.distanceTo(sun.target.position); a3.copy(sun.position).sub(sun.target.position).normalize(); b3.set(0, 0, 1).cross(a3).normalize(); sun.position.addScaledVector(b3, sx * D * sunR).addScaledVector(b3.cross(a3), sy * D * sunR); sun.updateMatrixWorld(true); }
    renderer.shadowMap.needsUpdate = true; camera.layers.set(0); renderer.autoClear = true;
    WATER.uUnder.value = under ? 1 : 0; WATER.tMirror.value = null; const hidden = []; scene.traverse((o) => { if (o.userData.aboveOnly && under && o.visible) { o.visible = false; hidden.push(o); } });
    if (water && mirror && !under) {   // what the water mirrors: the world seen from below its surface
      const L = WATER.uLevel.value, m = camera.matrixWorld.elements; mcam.matrixAutoUpdate = false; mcam.matrixWorldAutoUpdate = false; const S = new THREE.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * L, 0, 0, 1, 0, 0, 0, 0, 1); void m;
      // a reflected camera that keeps its handedness: flip the view's own up axis as well
      mcam.matrixWorld.multiplyMatrices(S, camera.matrixWorld).multiply(new THREE.Matrix4().makeScale(1, -1, 1)); mcam.matrixWorldInverse.copy(mcam.matrixWorld).invert(); mcam.projectionMatrix.copy(camera.projectionMatrix); mcam.projectionMatrix.elements[9] *= -1; mcam.projectionMatrixInverse.copy(mcam.projectionMatrix).invert(); mcam.layers.set(0);
      clip[0].constant = -L + 0.01; renderer.clippingPlanes = clip; WATER.uMirrorPass.value = 1; renderer.setRenderTarget(M); renderer.render(scene, mcam); renderer.clippingPlanes = []; WATER.uMirrorPass.value = 0; WATER.tMirror.value = M.texture; timing.passes++;
    }
    renderer.setRenderTarget(A); renderer.render(scene, camera); timing.passes++;
    renderer.autoClear = false; hidden.forEach((o) => { o.visible = true; });
    if (ao) { const u = G.gtaoMaterial.uniforms; u.cameraNear.value = camera.near; u.cameraFar.value = camera.far; u.cameraProjectionMatrix.value.copy(camera.projectionMatrix); u.cameraProjectionMatrixInverse.value.copy(camera.projectionMatrixInverse); u.cameraWorldMatrix.value.copy(camera.matrixWorld); G.renderPass(renderer, G.gtaoMaterial, G.gtaoRenderTarget, 0xffffff, 1.0); renderer.autoClear = false; }
    uPI.value.copy(camera.projectionMatrixInverse); uCW.value.copy(camera.matrixWorld); compose.material.uniforms.uCam.value.copy(camera.position);
    renderer.setRenderTarget(B); renderer.clear(true, true, false); compose.render(renderer);
    if (water) { WATER.tBack.value = A.texture; WATER.tDepth.value = dt; WATER.uPI.value.copy(camera.projectionMatrixInverse); WATER.uCW.value.copy(camera.matrixWorld); WATER.uRes.value.set(W, H); const bg = scene.background; scene.background = null; camera.layers.set(1); renderer.setRenderTarget(B); renderer.render(scene, camera); camera.layers.set(0); scene.background = bg; WATER.tBack.value = WATER.tDepth.value = null; }
    renderer.setRenderTarget(ACC); add.render(renderer); n++;
    camera.position.copy(pos0); camera.projectionMatrix.copy(P0); camera.projectionMatrixInverse.copy(P0).invert(); camera.updateMatrixWorld(true); if (sun) { sun.position.copy(sun0); sun.updateMatrixWorld(true); } WATER.tMirror.value = null;
  }
  // the average, optional per-object HDR velocity motion blur, then glow, film tone and a little grain, straight to the canvas
  function end({ exposure = 1, bloomP = [1.4, 0.2, 0.6], sat = 1.15, con = 1.08, tint = null, wobble = 0, seed = 0, vig = 0.2, velBlur = null } = {}) {
    resolve.material.uniforms.n.value = n; renderer.setRenderTarget(R1); resolve.render(renderer);
    const hdrRT = velBlur ? velBlur(R1) : R1;
    [bloom.threshold, bloom.strength, bloom.radius] = bloomP; if (bloom.strength > 0) bloom.render(renderer, LDR, hdrRT, 0, false);
    FU.t.value = hdrRT.texture;
    FU.uExp.value = exposure; FU.uSat.value = sat; FU.uCon.value = con; FU.uWobble.value = wobble; FU.uVig.value = vig; uSeed.value = seed; if (tint) FU.uTint.value.set(...tint); else FU.uTint.value.set(1, 1, 1); renderer.toneMappingExposure = 1; renderer.setRenderTarget(null); finish.render(renderer); renderer.autoClear = true;
  }
  return { begin, pass, end, timing, halton };
}
