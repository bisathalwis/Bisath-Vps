// The episode's own scanned things (Poly Haven, CC0; see assets/dp/SOURCES.md): props, tiles, planks, skies. All loaded before the world is built.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export const DP = { tex: {}, sky: {}, bg: {}, model: {} };
const MATS = ['weathered_planks', 'concrete_floor_worn_001', 'coast_sand_01', 'long_white_tiles', 'white_rough_plaster', 'blue_painted_planks'];
const SKY = { pool: 'pool', storm: 'kloofendal_overcast_puresky', calm: 'kloppenheim_06_puresky' }, MODELS = ['metal_trash_can', 'namaqualand_boulder_04', 'rock_09', 'rock_07', 'wooden_bucket_01', 'lifebuoy', 'life_jacket', 'plastic_crate_03', 'potted_plant_02'];
export async function preloadDP(base = 'assets/dp/') {
  const L = new THREE.TextureLoader();
  await Promise.all([
    ...MATS.flatMap((n) => ['col', 'nrm', 'rough'].map(async (k) => { const t = await L.loadAsync(`${base}${n}_${k}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (k === 'col') t.colorSpace = THREE.SRGBColorSpace; DP.tex[`${n}_${k}`] = t; })),
    ...Object.entries(SKY).map(async ([k, f]) => { const s = await new RGBELoader().loadAsync(`${base}${f}.hdr`); s.mapping = THREE.EquirectangularReflectionMapping; s.generateMipmaps = true; s.minFilter = THREE.LinearMipmapLinearFilter; s.wrapS = THREE.RepeatWrapping; DP.sky[k] = s; const b = await L.loadAsync(`${base}${f}_bg.jpg`); b.colorSpace = THREE.SRGBColorSpace; b.anisotropy = 4; b.wrapS = THREE.RepeatWrapping; DP.bg[k] = b; }),
    ...MODELS.map(async (n) => { DP.model[n] = (await new GLTFLoader().loadAsync(`${base}models/${n}/${n}.gltf`)).scene; }),
  ]);
}
export function dpMat(name, o = {}) { const m = {}; for (const [t, k] of [['col', 'map'], ['nrm', 'normalMap'], ['rough', 'roughnessMap']]) { const s = DP.tex[`${name}_${t}`]; if (!s) throw new Error('missing ' + name); m[k] = s; } return new THREE.MeshStandardMaterial({ ...m, roughness: 1, metalness: 0, ...o }); }
export function model(n, scale = 1) { const g = DP.model[n].clone(true); g.name = n; g.scale.setScalar(scale); g.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.name = n; } }); return g; }
// texture coordinates in metres on any box-like shape: `rep` tiles per metre
export function uvMetres(g, rep = 0.5, off = [0, 0]) { const P = g.attributes.position, N = g.attributes.normal, u = []; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.abs(N.getX(i)), b = Math.abs(N.getY(i)), c = Math.abs(N.getZ(i)); const [s, t] = b > a && b > c ? [x, -z] : a > c ? [z, y] : [x, y]; u.push(s * rep + off[0], t * rep + off[1]); } g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return g; }
// the photographed surroundings, at infinity: the sharp photo, with its bright parts opened up again so it lights up like the real sky
export function skyDome(k, R = 700) {
  const m = new THREE.ShaderMaterial({ uniforms: { t: { value: DP.bg[k] }, gain: { value: 1 }, rot: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) }, blur: { value: 0 }, lift: { value: new THREE.Color(k === 'pool' ? 0.030 : 0, k === 'pool' ? 0.038 : 0, k === 'pool' ? 0.022 : 0) } }, side: THREE.BackSide, depthWrite: false, fog: false, clipping: true,
    vertexShader: `varying vec3 d; #include <clipping_planes_pars_vertex>
      void main(){ d = position; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); #include <clipping_planes_vertex>
        gl_Position = projectionMatrix * mvPosition; gl_Position.z = gl_Position.w * 0.999999; }`.replace(/; #include/g, ';\n#include'),
    fragmentShader: `uniform sampler2D t; uniform float gain, rot, blur; uniform vec3 tint, lift; varying vec3 d;
      void main(){ vec3 n = normalize(d); vec2 uv = vec2(atan(n.z, n.x) / 6.2831853 + 0.5 + rot, asin(clamp(n.y, -1.0, 1.0)) / 3.14159265 + 0.5); vec3 c = textureLod(t, uv, blur).rgb; c = c / (1.10 - 0.92 * c); c += lift * exp(-c * 14.0); gl_FragColor = vec4(c * gain * tint, 1.0); }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 32), m); s.name = 'sky'; s.renderOrder = -10; s.frustumCulled = false; s.userData.noOcclude = s.userData.aboveOnly = true; return s;
}
