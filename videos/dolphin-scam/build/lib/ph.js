// Photo-scanned materials and real sky photos (Poly Haven, CC0: polyhaven.com) for the CGI look. See assets/ph/SOURCES.md.
// Everything is preloaded before the world is built, so frames never render with a texture still loading.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

export const PH = {};
const MATS = ['sparse_grass', 'brown_mud_02', 'forest_ground_04', 'wood_floor', 'painted_plaster_wall', 'fabric_pattern_07', 'rough_linen', 'clay_plaster',
  'red_laterite_soil_stones', 'thatch_roof_angled', 'lichen_rock', 'bark_willow_02', 'palm_tree_bark', 'asphalt_02', 'concrete_pavement'];
const SKIES = { dusk: 'qwantani_dusk_2_puresky', dawn: 'qwantani_dawn_puresky', arctic: 'kloofendal_43d_clear_puresky', day: 'sky_day' };

export async function preloadPH(base = 'assets/ph/') {
  const L = new THREE.TextureLoader();
  await Promise.all(MATS.flatMap((n) => ['col', 'nrm', 'rough'].map(async (t) => {
    const tx = await L.loadAsync(`${base}${n}_${t}.jpg`);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8;
    if (t === 'col') tx.colorSpace = THREE.SRGBColorSpace;
    PH[`${n}_${t}`] = tx;
  })));
  await Promise.all(Object.entries(SKIES).map(async ([k, f]) => {
    const sky = await new RGBELoader().loadAsync(`${base}${f}.hdr`);
    sky.mapping = THREE.EquirectangularReflectionMapping;
    PH[`sky_${k}`] = sky;
  }));
}

// a photo material, tiled rep (or [ru, rv]) times over the mesh's UVs
export function phMat(name, rep, o = {}) {
  const [ru, rv] = Array.isArray(rep) ? rep : [rep, rep];
  const m = {};
  for (const [t, k] of [['col', 'map'], ['nrm', 'normalMap'], ['rough', 'roughnessMap']]) {
    const src = PH[`${name}_${t}`]; if (!src) throw new Error('missing photo texture ' + name);
    const tx = src.clone(); tx.repeat.set(ru, rv); tx.needsUpdate = true; m[k] = tx;
  }
  return new THREE.MeshStandardMaterial({ ...m, roughness: 1, metalness: 0, normalScale: new THREE.Vector2(1, 1), ...o });
}
