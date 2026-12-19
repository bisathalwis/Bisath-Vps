// Episode 20 sets: a Sri Lankan house and garden (veranda, red floor, clay-tile roof, coconut palms, the boundary wall,
// the neighbour's house, a dog kennel), the bedroom (reused from episode 18 + a dog in the bed), and a giant exam hall.
// Poly Haven photo materials + procedural props. Units: metres. Each builder fills a group and returns its handles.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, mulberry, canvasTex, mesh, woodTex } from '../core.js';
import { fbm } from '../real.js';
import { phMat } from '../ph.js';
import { makeGrassField } from '../realworld.js';
import { makeTree, buildBedroom } from '../mq/sets.js';
import { noOcc, tube } from '../mq/props.js';

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
const ground = (m) => { m.userData.ground = true; return m; };
const box = (p, w, h, d, m, pos, o) => mesh(p, new THREE.BoxGeometry(w, h, d), m, pos, o);

// ---------------------------------------------------------------- small props
export function makeSlipper(s = 1, strap = '#2a62c8') {
  // a rubber flip-flop: a white foam sole with a blue top layer and a blue V strap
  const g = new THREE.Group();
  const sh = new THREE.Shape();
  const P = [[0, -0.135], [0.04, -0.128], [0.05, -0.09], [0.044, -0.03], [0.05, 0.04], [0.054, 0.09], [0.04, 0.128], [0, 0.138], [-0.04, 0.13], [-0.05, 0.09], [-0.044, 0.035], [-0.04, -0.03], [-0.046, -0.09], [-0.036, -0.128]];
  sh.moveTo(P[0][0], P[0][1]); for (let i = 1; i <= P.length; i++) { const a = P[i % P.length], b = P[(i + 1) % P.length]; sh.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
  const sole = new THREE.ExtrudeGeometry(sh, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: 6 }); sole.rotateX(-Math.PI / 2);
  mesh(g, sole, std('#f4f2ec', { roughness: 0.7 }), [0, 0, 0]);
  const top = new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: false, curveSegments: 6 }); top.rotateX(-Math.PI / 2);
  const blue = std(strap, { roughness: 0.55 });
  mesh(g, top, blue, [0, 0.02, 0]);
  const toe = v3(0, 0.024, -0.085);
  for (const sd of [-1, 1]) mesh(g, tube([toe, v3(sd * 0.022, 0.05, -0.035), v3(sd * 0.046, 0.024, 0.012)], [0.006, 0.007, 0.006], 8), blue);
  mesh(g, new THREE.SphereGeometry(0.008, 10, 8), blue, [toe.x, toe.y, toe.z]);
  g.scale.setScalar(s);
  return g;
}
export function makeResultSheet() {
  const tx = canvasTex(512, 700, (x, w, h) => {
    x.fillStyle = '#f6f4ee'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a2a2a'; x.font = '900 38px Inter'; x.textAlign = 'center'; x.fillText('EXAM RESULTS', w / 2, 70);
    x.fillStyle = '#9a9a9a'; for (let i = 0; i < 4; i++) x.fillRect(60, 110 + i * 26, 220 + (i % 2) * 120, 10);
    x.font = '700 30px Inter'; x.textAlign = 'left'; x.fillStyle = '#2a2a2a';
    ['SUBJECT 1', 'SUBJECT 2', 'SUBJECT 3'].forEach((s, i) => { x.fillText(s, 60, 290 + i * 120); x.strokeStyle = '#d0ccc0'; x.lineWidth = 2; x.beginPath(); x.moveTo(60, 312 + i * 120); x.lineTo(w - 60, 312 + i * 120); x.stroke(); });
    x.fillStyle = '#e0202a'; x.font = '900 110px Inter'; x.textAlign = 'center'; ['F', 'F', 'F'].forEach((f, i) => x.fillText(f, w - 120, 320 + i * 120));
    x.strokeStyle = '#e0202a'; x.lineWidth = 8; x.beginPath(); x.arc(w - 120, 600, 50, 0, 7); x.stroke();
  });
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(0.21, 0.29, 6, 8); { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.01 * Math.sin(p.getY(i) * 12)); geo.computeVertexNormals(); }
  mesh(g, geo, new THREE.MeshStandardMaterial({ map: tx, roughness: 0.8, side: THREE.DoubleSide }), [0, 0, 0], { cast: false });
  return g;
}
export function makeNewspaper() {
  // two pages hinged on the spine (local x = 0); the right page folds over onto the left
  const tx = (seed) => canvasTex(512, 640, (x, w, h) => {
    x.fillStyle = '#ece6d6'; x.fillRect(0, 0, w, h); const r = mulberry(seed);
    x.fillStyle = '#2a2a2a'; x.fillRect(30, 30, w - 60, 46);
    x.fillStyle = '#ece6d6'; x.font = '900 30px Inter'; x.fillText('DAILY NEWS', 48, 64);
    x.fillStyle = '#3a3a3a'; x.font = '900 34px Inter'; x.fillText(seed % 2 ? 'RESULTS OUT TODAY' : 'TOP RESULTS', 30, 130);
    for (let c = 0; c < 3; c++) for (let l = 0; l < 26; l++) { x.fillStyle = `rgba(60,60,60,${0.5 + 0.3 * r()})`; x.fillRect(30 + c * 155, 160 + l * 17, 130 - r() * 30, 6); }
    x.fillStyle = '#8a8478'; x.fillRect(30 + 155, 330, 290, 150);
  });
  const g = new THREE.Group(); const L = new THREE.Group(), R = new THREE.Group(); g.add(L, R);
  const pg = new THREE.PlaneGeometry(0.3, 0.42, 8, 8); pg.translate(-0.15, 0, 0);
  const m1 = new THREE.MeshStandardMaterial({ map: tx(1), roughness: 0.9, side: THREE.DoubleSide });
    mesh(L, pg, m1, [0, 0, 0], { cast: true });
  // the right page: its front faces the reader's side (+z) and its back is printed too (it shows once folded over)
  mesh(R, new THREE.PlaneGeometry(0.3, 0.42, 8, 8).translate(0.15, 0, 0), new THREE.MeshStandardMaterial({ map: tx(2), roughness: 0.9 }), [0, 0, -0.001], { cast: true });
  mesh(R, pg.clone().rotateY(Math.PI), new THREE.MeshStandardMaterial({ map: tx(3), roughness: 0.9 }), [0, 0, -0.002], { cast: true });
  return { g, L, R, fold: (k) => { R.rotation.y = -Math.PI * 0.97 * k; } };
}
export function makeBinoculars() {
  const g = new THREE.Group(); const m = std('#1a1a1c', { roughness: 0.45 }); const gl = std('#6a8ab8', { metalness: 0.6, roughness: 0.15 });
  for (const sd of [-1, 1]) { const c = mesh(g, new THREE.CylinderGeometry(0.024, 0.028, 0.12, 18), m, [sd * 0.035, 0, 0]); c.rotation.x = Math.PI / 2; const l = mesh(g, new THREE.CircleGeometry(0.022, 18), gl, [sd * 0.035, 0, 0.061]); void l; }
  box(g, 0.04, 0.02, 0.05, m, [0, 0, -0.01]);
  return g;
}
export function makeFrame() {
  // a framed result sheet: A A A in gold (the neighbour's son)
  const tx = canvasTex(512, 640, (x, w, h) => {
    x.fillStyle = '#fbf8ef'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c8a040'; x.lineWidth = 14; x.strokeRect(26, 26, w - 52, h - 52);
    x.fillStyle = '#3a3a3a'; x.font = '900 40px Inter'; x.textAlign = 'center'; x.fillText('EXAM RESULTS', w / 2, 110);
    x.fillStyle = '#c89a20'; x.font = '900 150px Inter'; ['A', 'A', 'A'].forEach((a, i) => x.fillText(a, w / 2 - 150 + i * 150, 340));
    x.fillStyle = '#c89a20'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 26 : 60; x.lineTo(w / 2 + Math.cos(a) * r, 500 + Math.sin(a) * r); } x.fill();
  });
  const g = new THREE.Group();
  box(g, 0.36, 0.44, 0.025, std('#6a3a1a', { roughness: 0.4, metalness: 0.1 }), [0, 0, 0]);
  const pic = mesh(g, new THREE.PlaneGeometry(0.3, 0.38), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6 }), [0, 0, 0.0135], { cast: false });
  pic.userData.noOcclude = true;   // an open plane lying on the box face: the closed box is the solid the contact check tests
  return g;
}
export function makeBag() {
  const g = new THREE.Group(); const m = std('#1e3a6a', { roughness: 0.7 });
  const b = new THREE.BoxGeometry(0.32, 0.4, 0.16, 6, 6, 4); { const p = b.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setZ(i, z * (1 - 0.3 * (y / 0.2) ** 2)); p.setX(i, x * (1 - 0.08 * (y / 0.2) ** 2)); } b.computeVertexNormals(); }
  mesh(g, b, m, [0, 0, 0]); box(g, 0.24, 0.14, 0.05, std('#2a4a8a'), [0, -0.08, 0.09]);
  mesh(g, new THREE.TorusGeometry(0.06, 0.012, 6, 16, Math.PI), std('#141414'), [0, 0.2, 0]);
  return g;
}
export function makePillow() {
  const g = new THREE.BoxGeometry(0.6, 0.15, 0.4, 14, 5, 10); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.3, z = p.getZ(i) / 0.2; const k = (1 - x * x * 0.5) * (1 - z * z * 0.5); p.setY(i, p.getY(i) * Math.max(0.15, k) * 1.2); } g.computeVertexNormals();
  const grp = new THREE.Group(); mesh(grp, g, phMat('rough_linen', 1, { color: '#f0f0f4' }), [0, 0, 0]); return grp;
}
export function makePlate() {
  // a steel plate of rice and curry (rice, dhal, a red curry, green mallum, a papadam)
  const g = new THREE.Group();
  mesh(g, new THREE.LatheGeometry([[0, 0], [0.12, 0], [0.135, 0.012], [0.14, 0.018]].map(([r, y]) => new THREE.Vector2(r, y)), 40), std('#c8ccd2', { metalness: 0.9, roughness: 0.25, side: THREE.DoubleSide }), [0, 0, 0]);
  const rg = new THREE.SphereGeometry(0.07, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2); { const p = rg.attributes.position; for (let i = 0; i < p.count; i++) { const v = v3(p.getX(i), p.getY(i), p.getZ(i)); v.multiplyScalar(1 + 0.05 * Math.sin(v.x * 300) * Math.sin(v.z * 290)); p.setXYZ(i, v.x, v.y * 0.7, v.z); } rg.computeVertexNormals(); }
  mesh(g, rg, std('#f6f2e6', { roughness: 0.9 }), [-0.02, 0.006, 0.0]);
  for (const [c, x, z, r] of [['#e0a830', 0.075, -0.035, 0.035], ['#a8341a', 0.07, 0.045, 0.033], ['#4a8a2a', -0.02, 0.08, 0.03]]) { const b = mesh(g, new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), std(c, { roughness: 0.35 }), [x, 0.006, z]); b.scale.y = 0.45; }
  const pp = mesh(g, new THREE.CircleGeometry(0.05, 24), std('#f0d890', { roughness: 0.7, side: THREE.DoubleSide }), [-0.07, 0.05, -0.05]); pp.rotation.set(-1.1, 0.3, 0);
  return g;
}
export function makeDog() {
  // a brown local dog asleep on its side, head on the pillow (only the head and front paws stick out of the duvet)
  const g = new THREE.Group(); const fur = new THREE.MeshPhysicalMaterial({ color: '#b07a44', roughness: 0.85, sheen: 1, sheenColor: new THREE.Color('#e0b080'), sheenRoughness: 0.6 });
  const light = std('#e8c89a', { roughness: 0.9 });
  const head = new THREE.Group(); g.add(head);
  const sk = mesh(head, new THREE.SphereGeometry(0.1, 32, 24), fur, [0, 0, 0]); sk.scale.set(1, 0.88, 1.1);
  const mz = mesh(head, new THREE.CapsuleGeometry(0.045, 0.12, 6, 16), light, [0, -0.03, 0.13]); mz.rotation.x = Math.PI / 2 - 0.12; mz.scale.set(1, 1, 0.8);
  mesh(head, new THREE.SphereGeometry(0.02, 14, 10), std('#141010', { roughness: 0.3 }), [0, -0.012, 0.225]).scale.set(1.2, 0.85, 0.8);
  mesh(head, new THREE.SphereGeometry(0.03, 12, 8), light, [0, 0.055, 0.075]).scale.set(1.4, 0.4, 1.2);   // a pale blaze
  for (const sd of [-1, 1]) {
    // floppy ears hanging down beside the head
    const e = mesh(head, new THREE.SphereGeometry(0.06, 16, 12), std('#7a4a26', { roughness: 0.9 }), [sd * 0.095, -0.025, -0.01]); e.scale.set(0.32, 1.25, 0.8); e.rotation.z = sd * 0.25;
    const eye = mesh(head, new THREE.TorusGeometry(0.014, 0.004, 6, 12, Math.PI), std('#1a1010'), [sd * 0.042, 0.03, 0.085]); eye.rotation.set(0.2, sd * 0.35, Math.PI);
    const paw = mesh(g, new THREE.CapsuleGeometry(0.03, 0.12, 6, 12), fur, [sd * 0.06 + 0.02, -0.08, 0.2]); paw.rotation.x = Math.PI / 2;
  }
  const body = mesh(g, new THREE.CapsuleGeometry(0.13, 0.36, 8, 16), fur, [0, -0.2, 0.45]); body.rotation.x = Math.PI / 2;
  return { g, head };
}
// an analogue wall clock (the hands are returned)
export function makeWallClock() {
  const g = new THREE.Group();
  const face = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#f8f6f0'; x.beginPath(); x.arc(w / 2, h / 2, w / 2, 0, 7); x.fill(); x.fillStyle = '#1a1a1a'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.save(); x.translate(w / 2 + Math.sin(a) * 104, h / 2 - Math.cos(a) * 104); x.rotate(a); x.fillRect(-3, -12, 6, i % 3 ? 14 : 24); x.restore(); } });
  mesh(g, new THREE.CylinderGeometry(0.17, 0.17, 0.04, 40).rotateX(Math.PI / 2), std('#5a3a22', { roughness: 0.4 }), [0, 0, 0]);
  mesh(g, new THREE.CircleGeometry(0.15, 40), new THREE.MeshStandardMaterial({ map: face, roughness: 0.6 }), [0, 0, 0.021], { cast: false });
  const hand = (len, wd, c) => { const p = new THREE.Group(); p.position.z = 0.026; g.add(p); box(p, wd, len, 0.004, std(c), [0, len / 2 - 0.015, 0], { cast: false }); return p; };
  const H = hand(0.08, 0.012, '#1a1a1a'), M = hand(0.12, 0.008, '#1a1a1a'), S = hand(0.13, 0.003, '#d0202a');
  mesh(g, new THREE.SphereGeometry(0.01, 10, 8), std('#1a1a1a'), [0, 0, 0.03]);
  return { g, H, M, S };
}
export function makeKennel() {
  // a big wooden kennel (big enough for you), opening to +z, a red roof
  const g = new THREE.Group(); const W = 1.5, D = 1.55, WH = 1.2, RH = 1.85;
  const wood = new THREE.MeshStandardMaterial({ map: woodTex('#9a6a3e', { planks: 6, seams: 5, seed: 7, dark: 0.55 }), roughness: 0.8, side: THREE.DoubleSide });
  box(g, W, 0.06, D, wood, [0, 0.03, 0]);
  box(g, 0.05, WH, D, wood, [-W / 2, WH / 2, 0]); box(g, 0.05, WH, D, wood, [W / 2, WH / 2, 0]); box(g, W, WH, 0.05, wood, [0, WH / 2, -D / 2]);
  // the front with an arched opening
  const fr = new THREE.Shape(); fr.moveTo(-W / 2, 0); fr.lineTo(W / 2, 0); fr.lineTo(W / 2, WH); fr.lineTo(0, RH); fr.lineTo(-W / 2, WH); fr.lineTo(-W / 2, 0);
  const hole = new THREE.Path(); hole.moveTo(-0.42, 0.04); hole.lineTo(0.42, 0.04); hole.lineTo(0.42, 0.95); hole.absarc(0, 0.95, 0.42, 0, Math.PI, false); hole.lineTo(-0.42, 0.04); fr.holes.push(hole);
  mesh(g, new THREE.ExtrudeGeometry(fr, { depth: 0.05, bevelEnabled: false, curveSegments: 16 }), wood, [0, 0, D / 2 - 0.05]);
  const back = new THREE.Shape(); back.moveTo(-W / 2, WH); back.lineTo(W / 2, WH); back.lineTo(0, RH); back.lineTo(-W / 2, WH);
  mesh(g, new THREE.ExtrudeGeometry(back, { depth: 0.05, bevelEnabled: false }), wood, [0, 0, -D / 2]);
  const roofM = std('#a8321e', { roughness: 0.55 }); const sl = Math.hypot(W / 2 + 0.12, RH - WH);
  for (const sd of [-1, 1]) { const r = box(g, sl, 0.05, D + 0.2, roofM, [sd * (W / 4 + 0.03), (WH + RH) / 2 + 0.03, 0]); r.rotation.z = -sd * Math.atan2(RH - WH, W / 2 + 0.06); }
  mesh(g, new THREE.CircleGeometry(0.55, 24, 0, Math.PI).rotateX(-Math.PI / 2), std('#5a2a2a', { roughness: 0.95 }), [0, 0.065, 0.1], { cast: false });   // an old blanket inside
  return { g, W, D, WH, RH };
}
function makeCoconutPalm(seed = 1, H = 8, lean = 0.25) {
  const r = mulberry(seed), g = new THREE.Group();
  const bark = phMat('palm_tree_bark', [1, 6]);
  const pts = []; for (let i = 0; i <= 6; i++) { const u = i / 6; pts.push(v3(Math.sin(u * 1.4) * lean * H * 0.35, u * H, 0)); }
  mesh(g, tube(pts, pts.map((_, i) => 0.17 - i * 0.012), 10), bark);
  const top = pts[pts.length - 1];
  const frondM = new THREE.MeshStandardMaterial({ color: '#4a7a2a', roughness: 0.6, side: THREE.DoubleSide });
  const frondTex = canvasTex(64, 512, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#5a8a30'; x.fillRect(w / 2 - 2, 0, 4, h); for (let i = 0; i < 60; i++) { const y = 8 + i * 8.3; const L = w / 2 * (1 - Math.abs(i / 60 - 0.45) * 1.2); x.strokeStyle = i % 2 ? '#4e7e2a' : '#62923a'; x.lineWidth = 3; for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(w / 2, y); x.lineTo(w / 2 + sd * L, y + 14); x.stroke(); } } });
  frondM.map = frondTex; frondM.alphaTest = 0.4; frondM.transparent = false; frondM.color.set('#ffffff');
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2 + r() * 0.3, L = 3.2 + r() * 0.8, droop = 0.5 + r() * 0.5;
    const fg = new THREE.PlaneGeometry(0.9, L, 1, 10); fg.translate(0, L / 2, 0); const p = fg.attributes.position;
    for (let k = 0; k < p.count; k++) { const y = p.getY(k), u = y / L; p.setZ(k, -droop * u * u * L * 0.55); p.setX(k, p.getX(k) * (0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, u + 0.1)))); }
    fg.computeVertexNormals();
    const f = mesh(g, fg, frondM, [top.x, top.y, top.z]); f.rotation.set(-1.1 + r() * 0.3, a, 0, 'YXZ'); noOcc(f);
  }
  for (let i = 0; i < 6; i++) { const a = i * 1.1; mesh(g, new THREE.SphereGeometry(0.12, 14, 10), std('#6a8a2a', { roughness: 0.5 }), [top.x + Math.cos(a) * 0.16, top.y - 0.25, top.z + Math.sin(a) * 0.16]); }
  return g;
}
function hibiscus(parent, pos, seed = 2) {
  const r = mulberry(seed); const g = new THREE.Group(); g.position.copy(pos); parent.add(g);
  const leafM = std('#2e6a24', { roughness: 0.55 }); const red = std('#d8202a', { roughness: 0.5, side: THREE.DoubleSide });
  for (let i = 0; i < 40; i++) { const p = v3((r() - 0.5) * 1.1, 0.2 + r() * 1.1, (r() - 0.5) * 1.0); const l = mesh(g, new THREE.SphereGeometry(0.09 + r() * 0.06, 8, 6), leafM, [p.x, p.y, p.z]); l.scale.set(1.3, 0.6, 1); l.rotation.set(r(), r() * 6, r()); }
  for (let i = 0; i < 9; i++) { const p = v3((r() - 0.5) * 1.0, 0.4 + r() * 0.9, 0.35 + r() * 0.2); const f = mesh(g, new THREE.ConeGeometry(0.07, 0.08, 5, 1, true), red, [p.x, p.y, p.z]); f.rotation.set(-1.4, 0, 0); }
  return g;
}

// ================================================================ H: the house and garden
export function buildHouse(G) {
  const r = mulberry(5);
  // the yard: red laterite soil with grass patches
  const yard = new THREE.PlaneGeometry(60, 60, 120, 120); yard.rotateX(-Math.PI / 2);
  { const p = yard.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, Math.hypot(x, z - 4) < 9 ? 0 : 0.02 * fbm(x * 0.5, z * 0.5, 2, 3)); } yard.computeVertexNormals(); }
  G.add(ground(mesh(null, yard, phMat('red_laterite_soil_stones', 24), [0, 0, 0])));
  makeGrassField && G.add(makeGrassField({ count: 9000, radius: 9, centre: v3(-1, 0, 6), seed: 4, avoid: [[0.9, 3.6, 1.2], [-1.3, 5.0, 1.3], [0.3, 6.5, 2.2], [4.7, 4.1, 0.7], [1.07, 4.16, 0.7], [-0.4, 7.0, 0.8]], tall: 0.5 }));
  // the veranda: a raised slab with a polished red floor (a Sri Lankan classic), two steps at the front
  const VY = 0.3;
  const redF = new THREE.MeshPhysicalMaterial({ color: '#8a1e16', roughness: 0.18, clearcoat: 0.9, clearcoatRoughness: 0.12 });
  const plinth = phMat('clay_plaster', [6, 0.5], { color: '#e8dcc4' });
  box(G, 10.4, VY, 2.8, plinth, [0, VY / 2, 1.3]); const vf = box(G, 10.4, 0.01, 2.8, redF, [0, VY + 0.005, 1.3], { cast: false }); ground(vf);
  for (const [i, z] of [[0, 2.95], [1, 3.2]]) { const h = VY - (i + 1) * 0.1; const s = box(G, 1.8, h, 0.25, plinth, [0, h / 2, z]); void s; box(G, 1.8, 0.01, 0.25, redF, [0, h + 0.005, z], { cast: false }); }
  // the facade (z = 0) with the doorway (x = 0) and two barred windows
  const wallM = phMat('painted_plaster_wall', [0.3, 0.3], { color: '#f3e4c4' }); wallM.map = null;
  const fs = new THREE.Shape(); fs.moveTo(-5.2, 0); fs.lineTo(5.2, 0); fs.lineTo(5.2, 3.2); fs.lineTo(-5.2, 3.2); fs.lineTo(-5.2, 0);
  const holes = [[-0.55, 0, 0.55, 2.2], [-3.1, 0.95, -1.9, 2.3], [1.9, 0.95, 3.1, 2.3]];
  for (const [x0, y0, x1, y1] of holes) { const h = new THREE.Path(); h.moveTo(x0, y0 + 0.001); h.lineTo(x1, y0 + 0.001); h.lineTo(x1, y1); h.lineTo(x0, y1); h.lineTo(x0, y0 + 0.001); fs.holes.push(h); }
  const fac = mesh(G, new THREE.ExtrudeGeometry(fs, { depth: 0.22, bevelEnabled: false }), wallM, [0, VY, -0.22]); void fac;
  box(G, 10.4, 0.5, 0.01, std('#7a2a20', { roughness: 0.6 }), [0, VY + 0.25, 0.006], { cast: false });   // a maroon dado band
  // inside the doorway: a warm room (a sofa, a picture, a lamp)
  const room = new THREE.Group(); room.position.set(0, VY, -0.22); G.add(room);
  const inM = phMat('painted_plaster_wall', [2, 1], { color: '#e8c89a', side: THREE.BackSide });
  mesh(room, new THREE.BoxGeometry(4, 3.0, 3.4), inM, [0, 1.5, -1.7], { cast: false });
  box(room, 4, 0.01, 3.4, redF, [0, 0.005, -1.7], { cast: false });
  const sofa = new THREE.Group(); sofa.position.set(-1.0, 0, -3.0); room.add(sofa); const sm = phMat('fabric_pattern_07', [2, 1], { color: '#c88a5a' });
  box(sofa, 1.8, 0.42, 0.8, sm, [0, 0.21, 0]); box(sofa, 1.8, 0.5, 0.2, sm, [0, 0.62, -0.3]);
  box(room, 0.6, 0.45, 0.03, std('#3a2a1a'), [0.9, 1.7, -3.38]);
  const inL = new THREE.PointLight('#ffb870', 6, 6, 1.6); inL.position.set(0.3, 2.4, -1.6); room.add(inL);
  // the door leaf (open, swung in)
  const dw = new THREE.MeshStandardMaterial({ map: woodTex('#6a3a1e', { planks: 3, seams: 2, seed: 3, dark: 0.6 }), roughness: 0.6 });
  const leaf = box(room, 0.06, 2.15, 1.05, dw, [-0.52, 1.08, -0.55]); leaf.rotation.y = 0.15;
  // windows: dark glass, a wooden frame and the classic iron grill (bars + a diamond)
  for (const [x0, y0, x1, y1] of holes.slice(1)) {
    const cx = (x0 + x1) / 2, cy = VY + (y0 + y1) / 2, w = x1 - x0, h = y1 - y0;
    mesh(G, new THREE.PlaneGeometry(w, h), std('#1e2428', { roughness: 0.1, metalness: 0.5 }), [cx, cy, -0.16], { cast: false });
    const fm = std('#5a3a22', { roughness: 0.5 });
    for (const [dx, dy, ww, hh] of [[0, h / 2, w + 0.1, 0.07], [0, -h / 2, w + 0.14, 0.09], [-w / 2, 0, 0.07, h], [w / 2, 0, 0.07, h]]) box(G, ww, hh, 0.12, fm, [cx + dx, cy + dy, -0.04]);
    const iron = std('#26282a', { roughness: 0.45, metalness: 0.6 });
    for (let k = 1; k < 6; k++) mesh(G, new THREE.CylinderGeometry(0.008, 0.008, h, 6), iron, [x0 + k * w / 6, cy, -0.06]);
    mesh(G, new THREE.TorusGeometry(0.16, 0.008, 6, 4), iron, [cx, cy, -0.06]);
  }
  // pillars and the clay-tile roof over the veranda
  const pillarM = phMat('painted_plaster_wall', [1, 2], { color: '#fbf4e4' }); pillarM.map = null;
  for (const x of [-3.7, -1.3, 1.3, 3.7]) { mesh(G, new THREE.CylinderGeometry(0.11, 0.13, 2.6, 20), pillarM, [x, VY + 1.3, 2.45]); box(G, 0.34, 0.12, 0.34, pillarM, [x, VY + 0.06, 2.45]); box(G, 0.3, 0.1, 0.3, pillarM, [x, VY + 2.6, 2.45]); }
  const tileT = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#7a3420'; x.fillRect(0, 0, w, h); for (let row = 0; row < 8; row++) for (let c = 0; c < 8; c++) { const gx = c * 64 + (row % 2) * 32, gy = row * 64; const gr = x.createLinearGradient(gx, 0, gx + 64, 0); gr.addColorStop(0, '#6a2a18'); gr.addColorStop(0.5, '#c0603a'); gr.addColorStop(1, '#6a2a18'); x.fillStyle = gr; x.fillRect(gx + 2, gy, 60, 62); x.fillStyle = 'rgba(30,10,5,0.35)'; x.fillRect(gx, gy + 56, 64, 8); } }, { repeat: [10, 3] });
  const tileM = new THREE.MeshStandardMaterial({ map: tileT, roughness: 0.75, side: THREE.DoubleSide });
  const eaveY = VY + 2.72, ridgeY = VY + 4.9;
  const vr = box(G, 10.8, 0.06, 3.5, tileM, [0, (VY + 3.35 + eaveY) / 2 + 0.05, 1.45]); vr.rotation.x = Math.atan2(VY + 3.35 - eaveY, 3.2);
  box(G, 10.8, 0.18, 0.05, std('#f4efe4'), [0, eaveY - 0.02, 3.1]);   // the fascia board
  const mr = box(G, 10.8, 0.06, 4.0, tileM, [0, (VY + 3.3 + ridgeY) / 2, -1.9]); mr.rotation.x = -Math.atan2(ridgeY - VY - 3.3, 3.8);
  box(G, 10.6, 0.06, 0.06, std('#f4efe4'), [0, VY + 3.22, 0.0]);
  // the veranda: an armchair, a side table with a cup of tea, the wall clock, a calendar, potted plants, a bulb
  const TC = v3(3.15, VY, 1.0);
  const chair = new THREE.Group(); chair.position.copy(TC); chair.rotation.y = -0.64; G.add(chair);
  const teak = new THREE.MeshStandardMaterial({ map: woodTex('#6a3a1a', { planks: 3, seams: 1, seed: 11, dark: 0.55 }), roughness: 0.45 });
  box(chair, 0.66, 0.06, 0.6, teak, [0, 0.4, 0]);
  for (const [x, z] of [[-0.3, -0.26], [0.3, -0.26], [-0.3, 0.26], [0.3, 0.26]]) box(chair, 0.05, 0.4, 0.05, teak, [x, 0.2, z]);
  for (const sd of [-1, 1]) { box(chair, 0.07, 0.04, 0.66, teak, [sd * 0.33, 0.66, 0.02]); box(chair, 0.05, 0.26, 0.05, teak, [sd * 0.33, 0.53, 0.3]); }
  const back = box(chair, 0.66, 0.6, 0.05, teak, [0, 0.72, -0.3]); back.rotation.x = -0.2;
  box(chair, 0.6, 0.08, 0.54, phMat('fabric_pattern_07', 1, { color: '#3a6a8a' }), [0, 0.47, 0.02]);
  const tbl = new THREE.Group(); tbl.position.set(3.95, VY, 0.75); G.add(tbl); mesh(tbl, new THREE.CylinderGeometry(0.24, 0.24, 0.03, 24), teak, [0, 0.55, 0]); mesh(tbl, new THREE.CylinderGeometry(0.03, 0.04, 0.55, 10), teak, [0, 0.275, 0]);
  mesh(tbl, new THREE.CylinderGeometry(0.035, 0.03, 0.09, 16), new THREE.MeshPhysicalMaterial({ color: '#c07a3a', transmission: 0.5, roughness: 0.1, thickness: 0.05 }), [0.05, 0.61, 0.02]);
  const CLK = makeWallClock(); CLK.g.position.set(2.45, VY + 2.15, 0.03); G.add(CLK.g);
  const cal = canvasTex(256, 360, (x, w, h) => { x.fillStyle = '#fbfbf6'; x.fillRect(0, 0, w, h); x.fillStyle = '#c02a2a'; x.fillRect(0, 0, w, 150); x.fillStyle = '#fff'; x.font = '900 34px Inter'; x.textAlign = 'center'; x.fillText('DECEMBER', w / 2, 90); x.fillStyle = '#333'; x.font = '700 18px Inter'; for (let i = 0; i < 31; i++) x.fillText(String(i + 1), 22 + (i % 7) * 35, 182 + Math.floor(i / 7) * 36); });
  mesh(G, new THREE.PlaneGeometry(0.36, 0.5), new THREE.MeshStandardMaterial({ map: cal, roughness: 0.8 }), [-1.35, VY + 1.75, 0.012], { cast: false });
  for (const [x, z] of [[-4.6, 2.2], [4.6, 2.2], [-0.95, 2.6], [0.95, 2.6]]) { const pg = new THREE.Group(); pg.position.set(x, VY, z); G.add(pg); mesh(pg, new THREE.CylinderGeometry(0.16, 0.12, 0.3, 18), std('#a8502a', { roughness: 0.7 }), [0, 0.15, 0]); for (let i = 0; i < 9; i++) { const l = mesh(pg, new THREE.SphereGeometry(0.12, 10, 6), std('#2a6a22', { roughness: 0.5 }), [Math.cos(i) * 0.08, 0.42 + (i % 3) * 0.1, Math.sin(i) * 0.08]); l.scale.set(0.5, 1.2, 0.2); l.rotation.set(0.3 * Math.sin(i), i, 0.4 * Math.cos(i)); } }
  const BULB = new THREE.PointLight('#ffc888', 0, 9, 1.6); BULB.position.set(0, VY + 2.55, 1.2); G.add(BULB);
  const bulbM = new THREE.MeshStandardMaterial({ color: '#fff4d8', emissive: '#ffd890', emissiveIntensity: 0 }); mesh(G, new THREE.SphereGeometry(0.05, 14, 10), bulbM, [0, VY + 2.6, 1.2], { cast: false });
  // the garden: coconut palms, a hibiscus, a frangipani tree, the kennel
  const palm1 = makeCoconutPalm(3, 8.5, 0.35); palm1.position.set(-4.6, 0, 6.8); palm1.rotation.y = 0.6; G.add(palm1);
  const palm2 = makeCoconutPalm(8, 9.5, 0.2); palm2.position.set(4.4, 0, 9.5); palm2.rotation.y = 2.4; G.add(palm2);
  hibiscus(G, v3(-4.6, 0, 3.6), 3); hibiscus(G, v3(5.2, 0, 3.0), 6);
  const tr = makeTree(21, 6, { tint: '#dfe8c8', leaves: 700 }); tr.position.set(-7.5, 0, 11); G.add(tr);
  const KN = makeKennel(); const KP = v3(-1.4, 0, 5.0); KN.g.position.copy(KP); G.add(KN.g);
  // the boundary wall (x = 6.2) with the neighbour beyond: her house, her driveway
  const bw = phMat('painted_plaster_wall', [8, 0.8], { color: '#ece0c6' }); bw.map = null;
  const WX = 6.2, WTOP = 1.65;
  box(G, 0.22, WTOP, 16, bw, [WX, WTOP / 2, 3.5]); box(G, 0.3, 0.06, 16.1, std('#c8bca8'), [WX, WTOP + 0.03, 3.5]);
  box(G, 0.23, 0.3, 16, std('#5a6a3a', { roughness: 1 }), [WX, 0.15, 3.5]);   // damp, mossy foot
  const nb = new THREE.Group(); nb.position.set(11.5, 0, 1.0); G.add(nb);
  box(nb, 6, 3.2, 6, (() => { const m = phMat('painted_plaster_wall', [3, 1.5], { color: '#f2b48a' }); m.map = null; return m; })(), [0, 1.6, 0]);
  const nr = box(nb, 6.8, 0.08, 6.8, tileM, [0, 3.5, 0]); nr.rotation.z = 0.12;
  for (const z of [-1.5, 1.5]) { mesh(nb, new THREE.PlaneGeometry(1.0, 1.2), std('#28323c', { roughness: 0.15, metalness: 0.4 }), [-3.01, 1.7, z], { cast: false }).rotation.y = -Math.PI / 2; }
  mesh(G, new THREE.PlaneGeometry(3.2, 12).rotateX(-Math.PI / 2), phMat('concrete_pavement', [2, 6]), [7.35, 0.012, 4.5], { cast: false });
  // the front wall + gate, the lane, trees beyond
  box(G, 12.4, 1.2, 0.2, bw, [0, 0.6, 11.5]); for (const x of [-1.2, 1.2]) box(G, 0.4, 1.6, 0.4, bw, [x, 0.8, 11.5]);
  const gate = std('#2a3a2a', { metalness: 0.6, roughness: 0.4 }); for (let i = 0; i < 12; i++) mesh(G, new THREE.CylinderGeometry(0.012, 0.012, 1.3, 6), gate, [-1.0 + i * 0.18, 0.65, 11.5]);
  box(G, 2.0, 0.05, 0.05, gate, [0, 1.25, 11.5]);
  for (let i = 0; i < 6; i++) { const t2 = makeTree(30 + i, 6 + r() * 3, { tint: '#d8e8c0', leaves: 500 }); t2.position.set(-10 + i * 4 + r(), 0, 15 + r() * 4); G.add(t2); }
  return { VY, TC, CLK, KN, KP, WX, WTOP, BULB, bulbM, inL, chair, DOOR: v3(0, VY, 0.3) };
}

// ================================================================ R: the bedroom (episode 18's, by moonlight) + the dog in your bed
export function buildRoom(G) {
  const R = buildBedroom(G);
  const DOG = makeDog(); DOG.g.position.copy(R.BED).add(v3(-0.32, 0.74, -0.7)); DOG.g.rotation.set(0, 0.15, 0.25); G.add(DOG.g);
  return { ...R, DOG };
}

// ================================================================ X: the exam hall (rows of desks, students in white uniforms)
export function buildHall(G) {
  const r = mulberry(31);
  const NX = 18, NZ = 44, SX = 1.55, SZ = 1.45;   // 792 desks; a centre aisle
  const W = NX * SX + 6, D = NZ * SZ + 10;
  G.add(ground(mesh(null, new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), phMat('concrete_pavement', [W / 3, D / 3], { color: '#d8d0c0' }), [0, 0, -D / 2 + 4])));
  const wallM = phMat('painted_plaster_wall', [8, 2], { color: '#f0ead8' });
  for (const sd of [-1, 1]) { const w = mesh(G, new THREE.PlaneGeometry(D, 9), wallM, [sd * W / 2, 4.5, -D / 2 + 4]); w.rotation.y = -sd * Math.PI / 2; }
  mesh(G, new THREE.PlaneGeometry(W, 9), wallM, [0, 4.5, -D + 4]);
  mesh(G, new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), std('#e8e4d8'), [0, 9, -D / 2 + 4], { cast: false });
  // tall windows of daylight down both walls
  const winM = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#f4f8ff', emissiveIntensity: 1.6 });
  for (let i = 0; i < 14; i++) for (const sd of [-1, 1]) { const w = mesh(G, new THREE.PlaneGeometry(2.2, 4.2), winM, [sd * (W / 2 - 0.02), 4.6, 2 - i * 5.2], { cast: false }); w.rotation.y = -sd * Math.PI / 2; }
  // ceiling fans
  const FANS = []; const fm = std('#f4f4f0', { roughness: 0.5 });
  for (let i = 0; i < 9; i++) for (const x of [-7, 0, 7]) { const f = new THREE.Group(); f.position.set(x, 8.2, -2 - i * 7); G.add(f); mesh(f, new THREE.CylinderGeometry(0.01, 0.01, 0.8, 6), fm, [0, 0.4, 0]); mesh(f, new THREE.CylinderGeometry(0.1, 0.12, 0.12, 14), fm, [0, 0, 0]); for (let k = 0; k < 3; k++) { const b = box(f, 0.6, 0.01, 0.1, fm, [Math.cos(k * 2.09) * 0.38, -0.02, Math.sin(k * 2.09) * 0.38]); b.rotation.y = -k * 2.09; } FANS.push(f); }
  // instanced desks + chairs + students (white shirts, dark hair), and a glow tile under each desk
  const deskG = mergeGeometries([new THREE.BoxGeometry(0.8, 0.04, 0.55).translate(0, 0.74, 0), ...[[-0.36, -0.24], [0.36, -0.24], [-0.36, 0.24], [0.36, 0.24]].map(([x, z]) => new THREE.BoxGeometry(0.035, 0.74, 0.035).translate(x, 0.37, z))]);
  const chairG = mergeGeometries([new THREE.BoxGeometry(0.42, 0.03, 0.4).translate(0, 0.45, 0.45), new THREE.BoxGeometry(0.42, 0.42, 0.03).translate(0, 0.68, 0.65), ...[[-0.18, 0.28], [0.18, 0.28], [-0.18, 0.62], [0.18, 0.62]].map(([x, z]) => new THREE.BoxGeometry(0.03, 0.45, 0.03).translate(x, 0.225, z))]);
  const paperG = new THREE.PlaneGeometry(0.21, 0.29).rotateX(-Math.PI / 2).translate(0, 0.765, 0.05);
  // one student = shirt + head + hair, merged with vertex colours (white shirt, brown skin, black hair), head bowed over the paper
  const vcol = (geo, c) => { const col = new THREE.Color(c), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.toArray(a, i * 3); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; };
  const nonIdx = (g2) => (g2.index ? g2.toNonIndexed() : g2);
  const bow = (g2) => g2.translate(0, -1.2, -0.4).rotateX(-0.32).translate(0, 1.2, 0.4);
  const torsoG = mergeGeometries([
    vcol(nonIdx(new THREE.CapsuleGeometry(0.17, 0.3, 6, 14).scale(1.15, 1, 0.8).translate(0, 0.9, 0.42)), '#f4f4f2'),
    vcol(nonIdx(bow(new THREE.SphereGeometry(0.105, 18, 14).translate(0, 1.34, 0.38))), '#8a5a3c'),
    vcol(nonIdx(bow(new THREE.SphereGeometry(0.112, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(0, 1.355, 0.395))), '#141010'),
  ].map((g2) => { g2.deleteAttribute('uv'); return g2; }));
  const armG = mergeGeometries([new THREE.CapsuleGeometry(0.045, 0.32, 4, 8).rotateX(-1.1).translate(-0.2, 0.86, 0.2), new THREE.CapsuleGeometry(0.045, 0.32, 4, 8).rotateX(-1.1).translate(0.2, 0.86, 0.2)]);
  const legG = mergeGeometries([new THREE.CapsuleGeometry(0.06, 0.34, 4, 8).rotateX(Math.PI / 2).translate(-0.1, 0.52, 0.22), new THREE.CapsuleGeometry(0.06, 0.34, 4, 8).rotateX(Math.PI / 2).translate(0.1, 0.52, 0.22), new THREE.CapsuleGeometry(0.05, 0.36, 4, 8).translate(-0.1, 0.24, 0.02), new THREE.CapsuleGeometry(0.05, 0.36, 4, 8).translate(0.1, 0.24, 0.02)]);
  const glowG = new THREE.PlaneGeometry(1.45, 1.4).rotateX(-Math.PI / 2).translate(0, 0.02, 0.2);
  const deskM = new THREE.MeshStandardMaterial({ map: woodTex('#9a6a3a', { planks: 2, seams: 1, seed: 5, dark: 0.4 }), roughness: 0.6 });
  const POS = [];
  for (let iz = 0; iz < NZ; iz++) for (let ix = 0; ix < NX; ix++) { const x = (ix - (NX - 1) / 2) * SX + (ix >= NX / 2 ? 0.9 : -0.9), z = -2.2 - iz * SZ; POS.push([x, z, r(), r(), r()]); }
  const N = POS.length; const IM = (geo, mat) => { const im = new THREE.InstancedMesh(geo, mat, N); im.castShadow = true; im.receiveShadow = true; G.add(im); return im; };
  const desks = IM(deskG, deskM), chairs = IM(chairG, std('#3a4a5a', { roughness: 0.5, metalness: 0.3 })), papers = IM(paperG, new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }));
  const torsos = IM(torsoG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }));
  const arms = IM(armG, std('#f8f8f6', { roughness: 0.8 })), legs = IM(legG, std('#2a3448', { roughness: 0.8 }));
  const glow = new THREE.InstancedMesh(glowG, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }), N); G.add(glow); glow.renderOrder = 2;
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color();
  POS.forEach(([x, z, a, b, c], i) => {
    E.set(0, (a - 0.5) * 0.08, 0); Q.setFromEuler(E); M4.compose(v3(x, 0, z), Q, v3(1, 1, 1));
    for (const im of [desks, chairs, papers, torsos, arms, legs, glow]) im.setMatrixAt(i, M4);
    glow.setColorAt(i, C.setRGB(0, 0, 0)); papers.setColorAt(i, C.setRGB(0.9, 0.9, 0.88));
  });
  // which desks: ~35.7 % did not qualify; of the rest ~26 % get a state university seat
  const FAIL = POS.map((p) => p[2] < 0.357), SEAT = POS.map((p, i) => !FAIL[i] && p[3] < 0.26);
  function state(red, green, cull, gold) {
    for (let i = 0; i < N; i++) {
      if (FAIL[i]) C.setRGB(0.95 * red, 0.08 * red, 0.06 * red);
      else if (SEAT[i]) C.setRGB(lerp3(0.1, 1.0, gold) * green, lerp3(0.85, 0.75, gold) * green, lerp3(0.3, 0.1, gold) * green);
      else C.setRGB(0.1 * green * (1 - cull), 0.85 * green * (1 - cull), 0.3 * green * (1 - cull));
      glow.setColorAt(i, C);
      const any = Math.max(red, green); papers.setColorAt(i, (FAIL[i] ? red > 0 : green > 0) ? C.clone().multiplyScalar(1.6).lerp(new THREE.Color(0.9, 0.9, 0.88), FAIL[i] ? 1 - red : (1 - green)) : new THREE.Color(0.9, 0.9, 0.88)); void any;
    }
    glow.instanceColor.needsUpdate = true; papers.instanceColor.needsUpdate = true;
  }
  const lerp3 = (a, b, k) => a + (b - a) * k;
  return { POS, FANS, state, W, D };
}
