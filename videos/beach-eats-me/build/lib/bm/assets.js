// This episode's scanned things (Poly Haven, CC0; see assets/bm/SOURCES.md): beach sand, sky, hat, shell, pebbles, covered car.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export const BM = { tex: {}, sky: null, bg: null, model: {} };
const TEX = [
  ['bm', 'aerial_beach_01'],
  ['bm', 'damp_beach_sand_02'],
  ['bm', 'coast_sand_rocks_02'],
  ['bm', 'rock_face_03'],
  ['bm', 'weathered_brown_planks'],
  ['dp', 'weathered_planks'],
  ['ph', 'fabric_pattern_07'],
];
const MOD = [['bm', 'fishermans_hat'], ['bm', 'lambis_shell'], ['bm', 'covered_car'], ['bm', 'namaqualand_stones_01'], ['dp', 'namaqualand_boulder_04']];
export async function preloadBM(base = 'assets/') {
  const L = new THREE.TextureLoader();
  await Promise.all([
    ...TEX.flatMap(([d, n]) => ['col', 'nrm', 'rough'].map(async (k) => { const t = await L.loadAsync(`${base}${d}/${n}_${k}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (k === 'col') t.colorSpace = THREE.SRGBColorSpace; BM.tex[`${n}_${k}`] = t; })),
    (async () => { const s = await new RGBELoader().setDataType(THREE.FloatType).loadAsync(`${base}bm/qwantani_late_afternoon_puresky.hdr`), a = s.image.data; for (let i = 0; i < a.length; i++) if (a[i] > 26) a[i] = 26;   // the sun itself is our own lamp
      s.mapping = THREE.EquirectangularReflectionMapping; BM.sky = s; })(),
    (async () => { const b = await L.loadAsync(`${base}bm/qwantani_late_afternoon_puresky_bg.jpg`); b.colorSpace = THREE.SRGBColorSpace; b.anisotropy = 4; b.wrapS = THREE.RepeatWrapping; BM.bg = b; })(),
    ...MOD.map(async ([d, n]) => { BM.model[n] = (await new GLTFLoader().loadAsync(`${base}${d}/models/${n}/${n}.gltf`)).scene; }),
  ]);
}
export function bmMat(name, o = {}) { const m = {}; for (const [t, k] of [['col', 'map'], ['nrm', 'normalMap'], ['rough', 'roughnessMap']]) m[k] = BM.tex[`${name}_${t}`]; return new THREE.MeshStandardMaterial({ ...m, roughness: 1, metalness: 0, ...o }); }
export function model(n, scale = 1) { const g = BM.model[n].clone(true); g.name = n; g.scale.setScalar(scale); g.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.name = n; } }); return g; }
export function skyDome(R = 700) {
  const m = new THREE.ShaderMaterial({
    uniforms: {
      t: { value: BM.bg },
      gain: { value: 1 },
      rot: { value: 0 },
      tint: { value: new THREE.Color(1, 1, 1) },
      uT: { value: 0 },
      uSun: { value: new THREE.Vector3(0.54, 0.44, 0.72).normalize() },
    },
    side: THREE.BackSide, depthWrite: false, fog: false, clipping: true,
    vertexShader: 'varying vec3 d;\n#include <clipping_planes_pars_vertex>\nvoid main(){ d = position; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);\n#include <clipping_planes_vertex>\n gl_Position = projectionMatrix * mvPosition; gl_Position.z = gl_Position.w * 0.999999; }',
    fragmentShader: `uniform sampler2D t; uniform float gain, rot, uT; uniform vec3 tint, uSun; varying vec3 d;
      float ch(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float cn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(ch(i), ch(i + vec2(1, 0)), f.x), mix(ch(i + vec2(0, 1)), ch(i + vec2(1, 1)), f.x), f.y); }
      float cfbm(vec2 p){ float v = 0.0, a = 0.52; for (int i = 0; i < 4; i++) { v += a * cn(p); p = p * 2.07 + vec2(17.1, 9.3); a *= 0.5; } return v; }
      void main(){
        vec3 n = normalize(d);
        vec2 uv = vec2(atan(n.z, n.x) / 6.2831853 + 0.5 + rot, asin(clamp(max(n.y, 0.004), -1.0, 1.0)) / 3.14159265 + 0.5);
        vec3 c = textureLod(t, uv, 0.0).rgb;
        c = c / (1.06 - 0.78 * min(c, vec3(1.15)));
        // Warm golden horizon Rayleigh/Mie scattering band
        float hz = exp(-max(n.y, 0.0) * 7.2), sunDot = max(dot(n, normalize(uSun)), 0.0);
        c = mix(c, c * vec3(1.04, 1.01, 0.96) + vec3(0.32, 0.21, 0.11) * (0.35 + 0.65 * pow(sunDot, 3.0)), hz * 0.58);
        c += vec3(1.0, 0.80, 0.52) * pow(sunDot, 10.0) * 0.28 + vec3(1.4, 1.15, 0.78) * pow(sunDot, 220.0) * 0.85;
        // Soft sunlit coastal cumulus & wispy cirrus clouds (smooth drift, zero flicker)
        if (n.y > 0.015) {
          vec2 cp = n.xz / (n.y + 0.16);
          float drift = uT * 0.006;
          float cirrus = smoothstep(0.46, 0.82, cfbm(cp * vec2(0.85, 1.9) + vec2(drift, 2.3)));
          float cum = smoothstep(0.54, 0.78, cfbm(cp * 0.62 + vec2(drift * 0.6 + 5.1, -1.7))) * smoothstep(0.03, 0.20, n.y) * (1.0 - smoothstep(0.55, 0.92, n.y));
          float lit = smoothstep(0.32, 0.78, cfbm(cp * 0.62 + uSun.xz * 0.14 + vec2(drift * 0.6 + 5.1, -1.7)));
          vec3 cloudCol = mix(vec3(0.60, 0.68, 0.79), vec3(1.25, 1.05, 0.82), 0.35 + 0.65 * (1.0 - lit * 0.55) * (0.35 + 0.65 * pow(sunDot, 1.5)));
          c = mix(c, cloudCol * (0.92 + 0.25 * hz), clamp(cirrus * 0.28 * smoothstep(0.02, 0.18, n.y) + cum * 0.62, 0.0, 0.78));
        }
        gl_FragColor = vec4(c * gain * tint, 1.0);
      }`
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 32), m); s.name = 'sky'; s.renderOrder = -10; s.frustumCulled = false; s.userData.noOcclude = s.userData.aboveOnly = true; return s;
}
