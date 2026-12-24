// Kelly's secret: a flat rock propped over a hollow at the foot of the boulder, stuffed with paper.
import * as THREE from 'three';
import { v3, mulberry } from '../core.js';
import { model } from './assets.js';
import { makePaper, PAGE, canvas } from './props.js';
import { STASH } from './pool.js';
export const PILE = v3(STASH.x + 0.02, STASH.y, STASH.z + 1.24);
export function buildStash(parent, scriptMap) {
  const G = new THREE.Group(); parent.add(G); const roof = model('rock_09', 7.6); roof.position.set(PILE.x + 0.04, PILE.y + 0.33, PILE.z - 0.42); roof.rotation.set(0.0, 1.45, 0.0); G.add(roof);
  for (const [x, z, s, a] of [[-0.52, -0.38, 2.4, 0.2], [0.56, -0.36, 2.5, 2.9]]) { const q = model('rock_07', s); q.position.set(PILE.x + x, PILE.y - 0.01, PILE.z + z); q.rotation.y = a; G.add(q); }
  const news = [1, 2, 3].map((k) => PAGE(k === 2 ? [2, 5, 6] : [6, 4, 6, 3], { title: k === 1 ? ['LUNCH MENU'] : k === 2 ? ['MAP'] : null, ts: 96, y: k === 3 ? 180 : 420, wet: true })), R = mulberry(31), sheets = [];
  for (let i = 0; i < 30; i++) { const s = 0.8 + 0.3 * R(), hero = i === 26, p = makePaper(0.21 * (hero ? 1 : s), 0.297 * (hero ? 1 : s), { map: hero ? scriptMap : news[i % 3], seed: i + 3, crease: 0.010 }); p.rotation.order = 'YXZ'; const u = i / 29; p.position.set(PILE.x + (R() - 0.5) * 0.52, PILE.y + 0.055 + 0.0062 * i, PILE.z + 0.04 + (R() - 0.35) * 0.30); p.rotation.set(-Math.PI / 2 + 0.05 + R() * 0.22, (R() - 0.5) * 1.5, 0); if (hero) { p.position.set(PILE.x + 0.13, PILE.y + 0.255, PILE.z + 0.30); p.rotation.set(-1.02, 0.22, 0); } p.userData.k = 0.4 + u; p.userData.ph = R() * 6; p.userData.c = (R() - 0.5) * 3; G.add(p); sheets.push(p); }
  // the sheet she tears: the same page twice, one without its corner and one that is only the corner
  const cutLine = (g, W, H, inv) => { const pts = [[W * 0.62, 0]]; for (let i = 1; i <= 14; i++) { const u = i / 14; pts.push([W * (0.62 + 0.38 * u) + Math.sin(i * 2.7) * 13, H * 0.27 * u + Math.sin(i * 4.1) * 15]); } g.globalCompositeOperation = inv ? 'destination-in' : 'destination-out'; g.fillStyle = '#000'; g.beginPath(); g.moveTo(...pts[0]); pts.slice(1).forEach((q) => g.lineTo(...q)); g.lineTo(W + 40, -40); g.lineTo(W * 0.62, -40); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over'; };
  const src = PAGE([5, 6, 4], { title: ['SEA LION', 'BINGO NIGHT'], ts: 104, y: 480, wet: true }).image, mk = (inv) => { const t = canvas(1024, 1448, (g, W, H) => { g.drawImage(src, 0, 0); cutLine(g, W, H, inv); }); const p = makePaper(0.21, 0.297, { map: t, seed: 60, crease: 0.006 }); p.material.alphaTest = 0.5; p.rotation.order = 'YXZ'; G.add(p); return p; };
  const big = mk(false), bit = mk(true); const stone = model('rock_07', 0.55); G.add(stone);
  return { G, roof, sheets, big, bit, stone, flutter(t) { for (const p of sheets) p.userData.shape({ curl: p.userData.c, wave: 0.0035 * p.userData.k, ph: t * 1.7 + p.userData.ph }); } };
}
