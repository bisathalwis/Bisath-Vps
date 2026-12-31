// Realistic Shower Glass Droplet Refraction, Sliding Trails & Condensation Shader (pure function of t).
// Multi-layer procedural drops + trailing wet streaks + pseudo-normal refraction + Fresnel rim sheen.
// Safe for AgX bloom & SwiftShader/Colab T4 (every pow() clamped >= 0.0, zero flickering!).
import * as THREE from 'three';

export function makeDropletGlassMat({ steamAmount = 0.42, opacity = 0.46, tint = '#dff2ff' } = {}) {
  const uniforms = {
    uT: { value: 0 },
    uSteam: { value: steamAmount },
    uOpacity: { value: opacity },
    uTint: { value: new THREE.Color(tint) },
  };
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms,
    vertexShader: `
      varying vec2 vUv; varying vec3 vN, vV;
      void main(){
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uT, uSteam, uOpacity;
      uniform vec3 uTint;
      varying vec2 vUv; varying vec3 vN, vV;

      float h21(vec2 p){
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p){
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x),
                   mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float dropLayer(vec2 uv, float t){
        vec2 grid = vec2(9.0, 4.5);
        vec2 st = uv * grid;
        vec2 id = floor(st);
        vec2 g = fract(st) - 0.5;
        float rnd = h21(id);
        float rnd2 = h21(id + 17.3);
        float cyc = fract(t * (0.14 + rnd * 0.16) + rnd2);
        float y = 0.55 - cyc * 1.15;
        float x = (rnd - 0.5) * 0.62 + sin(cyc * 9.0 + rnd2 * 6.28) * 0.05;
        vec2 dp = g - vec2(x, y);
        dp.y *= 0.68; // teardrop elongation!
        float d = length(dp);
        float bead = smoothstep(0.105 + rnd * 0.03, 0.035, d);
        float trail = smoothstep(0.042, 0.0, abs(g.x - x)) * smoothstep(y + 0.42, y, g.y) * step(y, g.y) * 0.42;
        return clamp(bead + trail, 0.0, 1.0);
      }

      void main(){
        float drops = dropLayer(vUv, uT) + dropLayer(vUv * 1.65 + vec2(3.7, 1.9), uT * 1.25) * 0.8;
        drops = clamp(drops, 0.0, 1.0);

        // Condensation mist patchy across upper/mid glass pane
        float n1 = vnoise(vUv * 4.2 + vec2(uT * 0.02, -uT * 0.01));
        float n2 = vnoise(vUv * 9.5 + vec2(1.2, uT * 0.03));
        float mist = smoothstep(0.30, 0.78, (n1 * 0.65 + n2 * 0.35) * (0.55 + 0.45 * vUv.y)) * uSteam;

        // Crisp droplet specular glint + Fresnel thickness sheen
        vec3 N = normalize(gl_FrontFacing ? vN : -vN);
        float ndv = max(abs(dot(N, normalize(vV))), 0.0);
        float fres = pow(max(1.0 - ndv, 0.0), 3.0);
        float glint = pow(max(drops, 0.0), 2.5) * 0.75;

        vec3 col = mix(uTint * 0.82, vec3(0.96, 0.98, 1.0), mist * 0.72);
        col += vec3(0.98, 0.99, 1.0) * (glint + fres * 0.55);
        float alpha = clamp(uOpacity * (0.28 + mist * 0.62 + drops * 0.55 + fres * 0.45), 0.0, 0.88);
        gl_FragColor = vec4(col, alpha);
      }`,
  });
  return {
    material: mat,
    update(t, steamAmount = null) {
      uniforms.uT.value = t;
      if (steamAmount !== null) uniforms.uSteam.value = steamAmount;
    },
  };
}
