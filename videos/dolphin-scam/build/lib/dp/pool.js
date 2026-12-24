// The trainer's pool. x < 0 is the deck, x > 0 the water (level y = 0); z runs along the edge. Deck top = DECK.
import * as THREE from 'three';
import { v3, mulberry } from '../core.js';
import { dpMat, model, skyDome, uvMetres } from './assets.js';
import { box, phys, canvas } from './props.js';
import { poolSurface } from '../water.js';
export const DECK = 0.30, PX = 9, Z0 = -7.5, Z1 = 7, DEEP = -3.1;
export const STASH = v3(2.55, DEEP, -2.2);
const add = (p, g, m, x, y, z, name) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; if (name) q.name = name; p.add(q); return q; };
export function buildPool(parent) {
  const G = new THREE.Group(); parent.add(G); const R = mulberry(21);
  const deck = dpMat('concrete_floor_worn_001', { color: '#ffe6c4' }), plaster = dpMat('long_white_tiles', { color: '#a9dbe6' }), tile = dpMat('long_white_tiles', { color: '#6fc3d8' }), wall = dpMat('white_rough_plaster', { color: '#fff4e2' }), cope = dpMat('coast_sand_01', { color: '#fff3dc' }), sand = dpMat('coast_sand_01', { color: '#ffffff' }), wood = dpMat('weathered_planks', { color: '#e8cda6' });
  const slab = (w, h, d, m, x, y, z, rep, name, r = 0.01) => add(G, uvMetres(box(w, h, d, r), rep, [R(), R()]), m, x, y, z, name), DH = 0.5;
  // decks on all four sides, with a rounded coping stone along the water
  const near = slab(7, DH, 30, deck, -3.5 - 0.17, DECK - DH / 2, 0, 0.42, 'deck'), far = slab(PX + 0.36, DH, 6, deck, PX / 2, DECK - DH / 2, Z0 - 3 - 0.34, 0.42, 'deck'), right = slab(6, DH, 30, deck, PX + 3.34, DECK - DH / 2, 0, 0.42, 'deck'); [near, far, right].forEach((m) => { m.userData.ground = true; });
  for (let z = Z0 - 0.2; z < Z1; z += 0.62) { const c = slab(0.40, 0.085, 0.608, cope, -0.02 + 0.0, DECK - 0.0422, z + 0.31, 0.55, 'coping', 0.03); c.userData.ground = true; const c2 = slab(0.40, 0.085, 0.608, cope, PX + 0.14, DECK - 0.0422, z + 0.31, 0.55, 'coping', 0.03); c2.userData.ground = true; }
  for (let x = 0.2; x < PX; x += 0.62) slab(0.608, 0.085, 0.40, cope, x + 0.31, DECK - 0.0422, Z0 - 0.14, 0.55, 'coping', 0.03).userData.ground = true;
  // the basin: a band of tiles at the waterline, painted plaster below, sand drifted over the floor
  const H = -DEEP; for (const [w, d, x, z] of [[0.3, 16, -0.15 + 0.10, 0], [0.3, 16, PX + 0.15, 0], [PX, 0.3, PX / 2, Z0 - 0.15], [PX, 0.3, PX / 2, Z1 + 0.15]]) { slab(w, H - 0.02, d, plaster, x, DEEP + (H - 0.42) / 2 - 0.2, z, 0.62, 'poolWall'); slab(w + 0.012, 0.62, d + 0.012, tile, x, -0.08, z, 1.15, 'poolTiles', 0.004); }
  { const g = new THREE.PlaneGeometry(PX + 0.4, Z1 - Z0 + 0.4, 90, 130); g.rotateX(-Math.PI / 2); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) + PX / 2, z = P.getZ(i) + (Z0 + Z1) / 2; P.setXYZ(i, x, DEEP + 0.03 * Math.sin(x * 1.7 + z) + 0.022 * Math.sin(z * 2.9 - x) + 0.012 * Math.sin(x * 6.1 + z * 3.3), z); } g.computeVertexNormals(); const uv = g.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) * 0.5, P.getZ(i) * 0.5); const f = add(G, g, sand, 0, 0, 0, 'poolFloor'); f.userData.ground = true; }
  // rocks on the floor; the big one hides the stash
  const rock = model('namaqualand_boulder_04', 0.62); rock.name = 'stashRock'; rock.position.copy(STASH); G.add(rock);
  const rocks = [['rock_07', 3.6, 4.2, -3.6, 0.6], ['rock_09', 6.5, 4.1, -1.2, 2.0], ['rock_07', 2.6, 1.2, -4.1, 3.1], ['rock_09', 9, 5.4, -2.0, 4.4], ['rock_07', 4.6, 6.3, -4.6, 5.1]].map(([n, s, x, z, a]) => { const q = model(n, s); q.position.set(x, DEEP, z); q.rotation.y = a; G.add(q); return q; });
  // behind the pool: a low wall, plants, a bench, a lifebuoy on a post
  slab(26, 0.10, 0.10, wood, 4, DECK + 0.30, -12.95, 0.7, 'rail'); slab(26, 0.10, 0.10, wood, 4, DECK + 0.86, -12.95, 0.7, 'rail');
  const NB = 170, bg = uvMetres(box(0.138, 1.12, 0.024, 0.006, 2), 0.9), boards = new THREE.InstancedMesh(bg, wood, NB), B0 = []; boards.castShadow = boards.receiveShadow = true; boards.frustumCulled = false; boards.name = 'fence'; for (let i = 0; i < NB; i++) B0.push([-8.8 + i * 0.1505, DECK + 0.58 + (R() - 0.5) * 0.03, -12.88, (R() - 0.5) * 0.012, R()]); G.add(boards);
  for (let i = 0; i < NB; i++) { const k = 0.72 + 0.4 * R(); boards.setColorAt(i, new THREE.Color(k, k * 0.98, k * 0.95)); }
  const plants = []; for (const [x, z, s, a] of [[-2.0, -8.6, 1.5, 0.4], [1.1, -11.9, 1.9, 1.9], [3.0, -12.2, 1.6, 3.0], [-0.6, -12.0, 2.1, 5.0], [-2.7, -10.6, 1.8, 2.4], [5.1, -11.8, 1.9, 0.9]]) { const p = model('potted_plant_02', s); p.position.set(x, DECK, z); p.rotation.y = a; G.add(p); plants.push(p); }
  const post = slab(0.09, 1.5, 0.09, wood, -1.9, DECK + 0.75, -4.3, 0.8, 'post'); const buoy = model('lifebuoy', 0.8); buoy.position.set(-1.9, DECK + 1.12, -4.19); buoy.rotation.z = 2.5; G.add(buoy); void post;
  const bench = new THREE.Group(); for (let i = 0; i < 4; i++) { const q = add(bench, uvMetres(box(1.7, 0.035, 0.095, 0.008), 0.7, [R(), R()]), wood, 0, 0.44, -0.16 + i * 0.107, 'bench'); void q; } for (const x of [-0.7, 0.7]) for (const z of [-0.13, 0.13]) add(bench, uvMetres(box(0.07, 0.43, 0.07, 0.008), 0.7), wood, x, 0.215, z, 'bench'); bench.position.set(-2.6, DECK, -6.4); bench.rotation.y = 0.5; G.add(bench);
  const sign = new THREE.Group(); sign.position.set(-0.62, DECK, -1.75); G.add(sign); { const pl = add(sign, uvMetres(box(0.06, 1.30, 0.045, 0.006), 0.8), wood, 0, 0.65, 0, 'signPost'), bd = add(sign, box(0.70, 0.50, 0.022, 0.012), phys('#fdfcf6', { roughness: 0.4, clearcoat: 0.5 }), 0, 1.32, 0.035, 'sign'); void pl; const t = canvas(1120, 800, (g, W, H) => { g.fillStyle = '#fdfcf6'; g.fillRect(0, 0, W, H); g.fillStyle = '#0d7f8c'; g.fillRect(0, 0, W, 230); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 158px Inter'; g.fillText('THE DEAL', W / 2, 172); g.fillStyle = '#17252b'; g.font = '900 148px Inter'; g.fillText('1 TRASH', W / 2, 436); g.fillText('= 1 FISH', W / 2, 640); }); const f = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.48), phys('#ffffff', { map: t, roughness: 0.42, clearcoat: 0.45 })); f.position.set(0, 1.32, 0.0475); f.name = 'sign'; f.receiveShadow = true; sign.add(f); void bd; }
  const water = poolSurface(PX + 0.1, Z1 - Z0 + 0.1, 220); water.position.set(PX / 2, 0, (Z0 + Z1) / 2); G.add(water);
  const flood = poolSurface(40, 40, 200); flood.position.set(4, 0, -4); G.add(flood); flood.visible = false;
  const sky = skyDome('pool'), skyS = skyDome('storm'); G.add(sky, skyS);
  return { G, water, flood, boards, B0, skyS, sky, rock, rocks, plants, buoy, bench, post, sign };
}
