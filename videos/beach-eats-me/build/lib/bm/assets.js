// This episode's scanned things (Poly Haven, CC0; see assets/bm/SOURCES.md): beach sand, sky, hat, shell, pebbles, covered car.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export const BM = { tex: {}, sky: null, bg: null, model: {} };
const TEX = [['bm', 'aerial_beach_01'], ['bm', 'damp_beach_sand_02'], ['dp', 'weathered_planks']];
const MOD = [['bm', 'fishermans_hat'], ['bm', 'lambis_shell'], ['bm', 'covered_car'], ['bm', 'namaqualand_stones_01'], ['dp', 'namaqualand_boulder_04']];
export async function preloadBM(base = 'assets/') {
  const L = new THREE.TextureLoader();
  await Promise.all([
    ...TEX.flatMap(([d, n]) => ['col', 'nrm', 'rough'].map(async (k) => { const t = await L.loadAsync(`${base}${d}/${n}_${k}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (k === 'col') t.colorSpace = THREE.SRGBColorSpace; BM.tex[`${n}_${k}`] = t; })),
    (async () => { const s = await new RGBELoader().setDataType(THREE.FloatType).loadAsync(`${base}bm/table_mountain_2_puresky.hdr`), a = s.image.data; for (let i = 0; i < a.length; i++) if (a[i] > 22) a[i] = 22;   // the sun itself is our own lamp
      s.mapping = THREE.EquirectangularReflectionMapping; BM.sky = s; })(),
    (async () => { const b = await L.loadAsync(`${base}bm/table_mountain_2_puresky_bg.jpg`); b.colorSpace = THREE.SRGBColorSpace; b.anisotropy = 4; b.wrapS = THREE.RepeatWrapping; BM.bg = b; })(),
    ...MOD.map(async ([d, n]) => { BM.model[n] = (await new GLTFLoader().loadAsync(`${base}${d}/models/${n}/${n}.gltf`)).scene; }),
  ]);
}
export function bmMat(name, o = {}) { const m = {}; for (const [t, k] of [['col', 'map'], ['nrm', 'normalMap'], ['rough', 'roughnessMap']]) m[k] = BM.tex[`${name}_${t}`]; return new THREE.MeshStandardMaterial({ ...m, roughness: 1, metalness: 0, ...o }); }
export function model(n, scale = 1) { const g = BM.model[n].clone(true); g.name = n; g.scale.setScalar(scale); g.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.name = n; } }); return g; }
export function skyDome(R = 700) {
  const m = new THREE.ShaderMaterial({ uniforms: { t: { value: BM.bg }, gain: { value: 1 }, rot: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) } }, side: THREE.BackSide, depthWrite: false, fog: false, clipping: true,
    vertexShader: 'varying vec3 d;\n#include <clipping_planes_pars_vertex>\nvoid main(){ d = position; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);\n#include <clipping_planes_vertex>\n gl_Position = projectionMatrix * mvPosition; gl_Position.z = gl_Position.w * 0.999999; }',
    fragmentShader: `uniform sampler2D t; uniform float gain, rot; uniform vec3 tint; varying vec3 d;
      void main(){ vec3 n = normalize(d); vec2 uv = vec2(atan(n.z, n.x) / 6.2831853 + 0.5 + rot, asin(clamp(max(n.y, 0.004), -1.0, 1.0)) / 3.14159265 + 0.5); vec3 c = textureLod(t, uv, 0.0).rgb; c = c / (1.10 - 0.86 * c); gl_FragColor = vec4(c * gain * tint, 1.0); }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 32), m); s.name = 'sky'; s.renderOrder = -10; s.frustumCulled = false; s.userData.noOcclude = s.userData.aboveOnly = true; return s;
}
