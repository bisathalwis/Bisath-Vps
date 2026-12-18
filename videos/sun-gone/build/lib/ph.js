// Photo-scanned materials and a real sky photo (Poly Haven, CC0: polyhaven.com) for the CGI look (long video, 15 Dec 2026).
// Everything is preloaded before the world is built, so frames never render with a texture still loading.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

export const PH = {};
const MATS = ['asphalt_02', 'concrete_pavement', 'concrete_floor_02'];

export async function preloadPH(base = 'assets/ph/') {
  const L = new THREE.TextureLoader();
  await Promise.all(MATS.flatMap((n) => ['col', 'nrm', 'rough'].map(async (t) => {
    const tx = await L.loadAsync(`${base}${n}_${t}.jpg`);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8;
    if (t === 'col') tx.colorSpace = THREE.SRGBColorSpace;
    PH[`${n}_${t}`] = tx;
  })));
  const sky = await new RGBELoader().loadAsync(`${base}sky_day.hdr`);
  sky.mapping = THREE.EquirectangularReflectionMapping;
  PH.sky_day = sky;
}

// a photo material, tiled rep (or [ru, rv]) times over the mesh's UVs
export function phMat(name, rep, o = {}) {
  const [ru, rv] = Array.isArray(rep) ? rep : [rep, rep];
  const m = {};
  for (const [t, k] of [['col', 'map'], ['nrm', 'normalMap'], ['rough', 'roughnessMap']]) {
    const src = PH[`${name}_${t}`]; if (!src) return null;
    const tx = src.clone(); tx.repeat.set(ru, rv); tx.needsUpdate = true; m[k] = tx;
  }
  return new THREE.MeshStandardMaterial({ ...m, roughness: 1, metalness: 0, normalScale: new THREE.Vector2(1, 1), ...o });
}
