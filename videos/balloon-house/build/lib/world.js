// "How Many Balloons to Lift a House?": our own look. Stylised 3D people in vibrant, high-detail 3D sets, one flowing camera.
// A. your street, a sunny pastel suburb: your mint-and-coral house (our own design), the balloon cloud, the town, a 20-storey tower
// B. a desert airfield at dawn, 2011: a made-up crew (no channel shown), a tiny one-room house and ~300 weather balloons
//   0.00 A hook = the loop frame: the balloon cloud is tearing your house loose; rush up the strings      -> [white 6.38]
//   6.46 A one balloon lifts two sheets of paper; 10.58 the x-ray house and the giant scale; 15.53 the cloud pours out
//  19.01 A the 75 m cloud beside the 20-storey tower                                                        -> [white 24.62]
//  24.70 A 19 years of blowing up balloons on the porch; 29.01 lift-off, the useless wheel, the church spire -> [dark 34.64]
//  34.73 B the 2011 crew, the tiny house; 40.81 300 weather balloons, up to 10,000 ft                       -> [white 46.10]
//  46.18 A the street party under the cloud; the camera rises into frame 1 (the last frame IS frame 1)
// No logos, no real people, no film looks. Everything is a pure function of t.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, lerp, smooth, smoother, ramp, mulberry, std, mesh, noOcclude, clamp, canvasTex } from './core.js';
import { makeHuman, EXPR, exprAt, PRESETS } from './human.js';
import { makeBungalow, makeMailbox, makeCar, makeLeafyTree, skyDome, concreteTex, roadTex, picket, shingleTex, PASTELS } from './town.js';
import { makeBush, makeFlowers, makeClouds } from './nature.js';
import * as P from './props.js';

// ---------------------------------------------------------------- timeline
const JH = 6.38, J5 = 24.62, J7 = 34.64, J9 = 46.1;
const SJ = [{ t: JH, kind: 'white' }, { t: J5, kind: 'white' }, { t: J7, kind: 'dark', pre: 0.25, post: 0.35 }, { t: J9, kind: 'white' }];
export const JOINS = [];
const O = { A: v3(0, 0, 0), B: v3(4000, 0, 0) };
const at = (k) => (x, y, z) => v3(O[k].x + x, y, O[k].z + z);
const a3 = at('A'), b3 = at('B');
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
const bez = (p0, p1, p2, p3, u) => { const a = 1 - u; return p0.clone().multiplyScalar(a * a * a).add(p1.clone().multiplyScalar(3 * a * a * u)).add(p2.clone().multiplyScalar(3 * a * u * u)).add(p3.clone().multiplyScalar(u * u * u)); };
const PAL = ['#ff3b4e', '#ff8a2a', '#ffd23f', '#4cd964', '#2ec4b6', '#3a86ff', '#8338ec', '#ff5fa2', '#ffffff', '#ff6f61'];
const MINTH = '#8fe3c8', CORAL = '#ff6f61';

function sun(g, dir, color, k, box = 30, far = 260) {
  const s = new THREE.DirectionalLight(color, k); s.position.copy(dir).normalize().multiplyScalar(far * 0.45); s.castShadow = true;
  s.shadow.mapSize.set(4096, 4096); Object.assign(s.shadow.camera, { left: -box, right: box, top: box, bottom: -box, near: 1, far });
  s.shadow.bias = -0.0003; s.shadow.normalBias = 0.02; g.add(s, s.target); return s;
}
// ---------------------------------------------------------------- pop-in tags (billboards: they face the camera)
function pill(g, w, h, r) { g.beginPath(); g.moveTo(r, 0); g.lineTo(w - r, 0); g.quadraticCurveTo(w, 0, w, r); g.lineTo(w, h - r); g.quadraticCurveTo(w, h, w - r, h); g.lineTo(r, h); g.quadraticCurveTo(0, h, 0, h - r); g.lineTo(0, r); g.quadraticCurveTo(0, 0, r, 0); g.closePath(); }
function tagDraw(g, w, h, text, { bg = CORAL, fg = '#ffffff', px = 150, sub = null } = {}) {
  g.clearRect(0, 0, w, h);
  g.save(); g.translate(10, 14); pill(g, w - 20, h - 28, (h - 28) / 2); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fill(); g.restore();
  pill(g, w - 20, h - 28, (h - 28) / 2); g.fillStyle = bg; g.fill(); g.lineWidth = 12; g.strokeStyle = '#ffffff'; g.stroke();
  g.font = P.FONT(px); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg;
  g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,0.25)'; g.strokeText(text, (w - 20) / 2, (h - 28) / 2 + (sub ? -22 : 4)); g.fillText(text, (w - 20) / 2, (h - 28) / 2 + (sub ? -22 : 4));
  if (sub) { g.font = P.FONT(Math.round(px * 0.38), 800); g.fillText(sub, (w - 20) / 2, (h - 28) / 2 + px * 0.5); }
}
function makeTag(text, width, opts = {}, w = 1024, h = 300) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const draw = (txt, o = opts) => { tagDraw(c.getContext('2d'), w, h, txt, o); tex.needsUpdate = true; };
  draw(text);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, (width * h) / w), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
  m.renderOrder = 6; noOcclude(m); m.visible = false; m.userData.draw = draw; return m;
}
// ---------------------------------------------------------------- textures
const brickTex = (base, mortar, seed) => P.texOf(512, 512, (g, w, h) => {
  g.fillStyle = mortar; g.fillRect(0, 0, w, h); const r = mulberry(seed), bh = 32, bw = 96;
  for (let y = 0, row = 0; y < h; y += bh, row++) for (let x = row % 2 ? -bw / 2 : 0; x < w; x += bw) {
    const c = new THREE.Color(base).offsetHSL((r() - 0.5) * 0.015, (r() - 0.5) * 0.06, (r() - 0.5) * 0.07);
    g.fillStyle = '#' + c.getHexString(); g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + 3, y + 3, bw - 6, 4);
  }
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.06})`; g.fillRect(r() * w, r() * h, 2, 2); }
});
const sandTex = () => P.texOf(512, 512, (g, w, h) => {
  g.fillStyle = '#e8b47a'; g.fillRect(0, 0, w, h); const r = mulberry(17);
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(${r() > 0.5 ? '255,236,200' : '170,110,60'},0.25)`; g.lineWidth = 3 + r() * 5; g.beginPath(); const y = r() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.03 + i) * 8); g.stroke(); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,240,210' : '140,90,50'},${r() * 0.18})`; g.fillRect(r() * w, r() * h, 2, 2); }
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(110,130,60,${0.5 + r() * 0.3})`; g.beginPath(); g.arc(r() * w, r() * h, 3 + r() * 6, 0, 7); g.fill(); }
});

// ---------------------------------------------------------------- your house: our own design (mint painted brick, coral roof)
const HW = 9, HD = 7, F0 = 0.5, WH = 6.2, EAVE = F0 + WH, RH = 3.0, RIDGE = EAVE + RH, DECK = 0.6;
function makeMyHouse() {
  const g = new THREE.Group();
  const bt = brickTex(MINTH, '#e6faf2', 4);
  const wm = (rx, ry) => { const t = bt.clone(); t.repeat.set(rx, ry); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, roughness: 0.85 }); };
  const fm = wm(2.8, 1.9), sm = wm(2.2, 1.9), bm = wm(2.8, 1.9), gm = wm(0.31, 0.31);
  const trim = std('#ffffff', { roughness: 0.5 }), coral = std(CORAL, { roughness: 0.6 });
  mesh(g, new THREE.BoxGeometry(HW + 0.3, F0, HD + 0.3), std('#9a8f86', { roughness: 0.95 }), [0, F0 / 2, 0]);
  const shell = [];
  shell.push(mesh(g, new THREE.BoxGeometry(HW, WH, 0.25), fm, [0, F0 + WH / 2, HD / 2 - 0.125]));
  shell.push(mesh(g, new THREE.BoxGeometry(HW, WH, 0.25), bm, [0, F0 + WH / 2, -HD / 2 + 0.125]));
  for (const s of [-1, 1]) shell.push(mesh(g, new THREE.BoxGeometry(0.25, WH, HD - 0.5), sm, [s * (HW / 2 - 0.125), F0 + WH / 2, 0]));
  for (const s of [-1, 1]) for (const z of [-1, 1]) mesh(g, new THREE.BoxGeometry(0.3, WH, 0.3), trim, [s * HW / 2, F0 + WH / 2, z * HD / 2]);
  mesh(g, new THREE.BoxGeometry(HW + 0.2, 0.22, HD + 0.2), trim, [0, EAVE - 0.05, 0]);
  mesh(g, new THREE.BoxGeometry(HW + 0.1, 0.16, 0.1), trim, [0, F0 + 3.2, HD / 2 + 0.05]);
  // gable prism (ridge along x) + overhanging roof slabs
  const tri = new THREE.Shape(); tri.moveTo(-HD / 2, 0); tri.lineTo(HD / 2, 0); tri.lineTo(0, RH); tri.closePath();
  const pg = new THREE.ExtrudeGeometry(tri, { depth: HW, bevelEnabled: false }); pg.translate(0, 0, -HW / 2); pg.rotateY(Math.PI / 2);
  shell.push(mesh(g, pg, gm, [0, EAVE, 0]));
  const rt = shingleTex(CORAL, 11); rt.repeat.set(5, 3);
  const roofM = new THREE.MeshStandardMaterial({ color: 0xffffff, map: rt, roughness: 0.8 });
  const a = Math.atan2(RH, HD / 2), Ls = Math.hypot(HD / 2, RH) + 0.75;
  const roofs = [];
  for (const s of [-1, 1]) {
    const sl = mesh(g, new THREE.BoxGeometry(HW + 1.0, 0.2, Ls), roofM, [0, RIDGE - Math.sin(a) * (Ls / 2 - 0.05) + Math.cos(a) * 0.1, s * (Math.cos(a) * (Ls / 2 - 0.05) + Math.sin(a) * 0.1)]);
    sl.rotation.x = s * a; roofs.push(sl);
  }
  mesh(g, new THREE.BoxGeometry(HW + 1.1, 0.22, 0.32), coral, [0, RIDGE + 0.15, 0]);
  // dormer with a round window
  const dz = HD / 2 - 0.35;
  shell.push(mesh(g, new THREE.BoxGeometry(2.4, 1.9, 2.8), fm, [0, EAVE + 0.95, dz - 1.4]));
  const dtri = new THREE.Shape(); dtri.moveTo(-1.45, 0); dtri.lineTo(1.45, 0); dtri.lineTo(0, 1.1); dtri.closePath();
  const dg = new THREE.ExtrudeGeometry(dtri, { depth: 3.2, bevelEnabled: false }); dg.translate(0, 0, -3.2);
  roofs.push(mesh(g, dg, [trim, roofM], [0, EAVE + 1.9, dz + 0.25]));
  const glass = new THREE.MeshStandardMaterial({ color: '#bfe6ff', roughness: 0.06, metalness: 0.35, emissive: '#fff4d8', emissiveIntensity: 0.18 });
  mesh(g, new THREE.CircleGeometry(0.55, 32), glass, [0, EAVE + 0.95, dz + 0.02], { cast: false });
  mesh(g, new THREE.TorusGeometry(0.58, 0.07, 10, 32), trim, [0, EAVE + 0.95, dz + 0.03]);
  // chimney
  const cb = brickTex('#e4573f', '#f6d0c4', 9); cb.repeat.set(0.5, 1.2);
  mesh(g, new THREE.BoxGeometry(1.0, 3.6, 1.0), new THREE.MeshStandardMaterial({ color: 0xffffff, map: cb, roughness: 0.9 }), [2.9, RIDGE - 0.4, -1.7]);
  mesh(g, new THREE.BoxGeometry(1.25, 0.22, 1.25), trim, [2.9, RIDGE + 1.45, -1.7]);
  // windows (front), shutters, flower boxes, door
  const wins = [];
  const win = (x, y, w, h, box) => {
    mesh(g, new THREE.BoxGeometry(w + 0.26, h + 0.26, 0.12), trim, [x, y, HD / 2 + 0.04]);
    mesh(g, new THREE.BoxGeometry(w, h, 0.05), glass, [x, y, HD / 2 + 0.09], { cast: false });
    mesh(g, new THREE.BoxGeometry(0.07, h, 0.08), trim, [x, y, HD / 2 + 0.11]); mesh(g, new THREE.BoxGeometry(w, 0.07, 0.08), trim, [x, y, HD / 2 + 0.11]);
    for (const s of [-1, 1]) mesh(g, new THREE.BoxGeometry(0.42, h + 0.1, 0.06), coral, [x + s * (w / 2 + 0.36), y, HD / 2 + 0.06]);
    if (box) { mesh(g, new THREE.BoxGeometry(w + 0.2, 0.28, 0.34), std('#ffffff'), [x, y - h / 2 - 0.25, HD / 2 + 0.2]); g.add(makeFlowers(16, (r) => [x + (r() - 0.5) * w, HD / 2 + 0.2 + (r() - 0.5) * 0.15], { colors: [0xff4d6d, 0xffd23f, 0xff8c42, 0xffffff, 0xc77dff], size: 0.07, stem: 0.12, seed: Math.round(x * 10 + y) }).translateY(y - h / 2 - 0.12)); }
    wins.push(v3(x, y, HD / 2 + 0.3));
  };
  win(-2.9, F0 + 1.7, 1.5, 1.6, true); win(2.9, F0 + 1.7, 1.5, 1.6, true);
  win(-2.9, F0 + 4.6, 1.3, 1.5, false); win(0, F0 + 4.6, 1.3, 1.5, false); win(2.9, F0 + 4.6, 1.3, 1.5, false);
  mesh(g, new THREE.BoxGeometry(1.5, 2.6, 0.1), trim, [0, F0 + 1.25, HD / 2 + 0.03]);
  mesh(g, new THREE.BoxGeometry(1.2, 2.35, 0.08), std('#ffc93c', { roughness: 0.45 }), [0, F0 + 1.17, HD / 2 + 0.07]);
  mesh(g, new THREE.CircleGeometry(0.26, 24), glass, [0, F0 + 1.85, HD / 2 + 0.12], { cast: false });
  mesh(g, new THREE.SphereGeometry(0.06, 10, 8), std('#e8c060', { metalness: 0.8, roughness: 0.3 }), [0.42, F0 + 1.1, HD / 2 + 0.14]);
  wins.push(v3(0, F0 + 1.3, HD / 2 + 0.3));
  // porch: deck, posts, rail, steps, roof; a ship's wheel on the rail, a bench, an easel calendar
  const pz = HD / 2 + 1.15, wood = std('#f4efe6', { roughness: 0.7 });
  mesh(g, new THREE.BoxGeometry(7.6, 0.2, 2.3), std('#c9a27a', { roughness: 0.8 }), [0, DECK - 0.1, pz]);
  mesh(g, new THREE.BoxGeometry(7.6, DECK - 0.2, 2.3), std('#9a8f86'), [0, (DECK - 0.2) / 2, pz]);
  for (const x of [-3.7, -1.0, 1.0, 3.7]) mesh(g, new THREE.BoxGeometry(0.2, 2.9, 0.2), wood, [x, DECK + 1.45, pz + 1.05]);
  const pr = mesh(g, new THREE.BoxGeometry(8.0, 0.16, 2.7), roofM, [0, DECK + 3.0, pz + 0.1]); pr.rotation.x = 0.16; roofs.push(pr);
  for (const [x0, x1] of [[-3.7, -1.0], [1.0, 3.7]]) {
    mesh(g, new THREE.BoxGeometry(x1 - x0, 0.1, 0.12), wood, [(x0 + x1) / 2, DECK + 0.95, pz + 1.05]);
    for (let x = x0 + 0.2; x < x1 - 0.1; x += 0.22) mesh(g, new THREE.BoxGeometry(0.05, 0.85, 0.05), wood, [x, DECK + 0.45, pz + 1.05], { cast: false });
  }
  for (const s of [-1, 1]) { mesh(g, new THREE.BoxGeometry(0.1, 0.95, 2.3), wood, [s * 3.75, DECK + 0.48, pz]); }
  for (let k = 0; k < 3; k++) mesh(g, new THREE.BoxGeometry(1.9, 0.2, 0.32), std('#c9a27a'), [0, 0.1 + k * 0.17, pz + 1.3 + (2 - k) * 0.3]);
  const wheel = new THREE.Group(); const wood2 = std('#8a5a32', { roughness: 0.55 }), brass = std('#e0b050', { metalness: 0.8, roughness: 0.3 });
  mesh(wheel, new THREE.TorusGeometry(0.42, 0.035, 10, 32), wood2, [0, 0, 0]);
  for (let k = 0; k < 8; k++) { const a2 = (k / 8) * Math.PI * 2; const sp = mesh(wheel, new THREE.CylinderGeometry(0.022, 0.022, 1.12, 8), wood2, [0, 0, 0]); sp.rotation.z = a2; const hd = mesh(wheel, new THREE.CylinderGeometry(0.03, 0.035, 0.14, 8), wood2, [Math.sin(-a2) * 0.6, Math.cos(a2) * 0.6, 0]); hd.rotation.z = a2; }
  mesh(wheel, new THREE.CylinderGeometry(0.09, 0.09, 0.12, 16).rotateX(Math.PI / 2), brass, [0, 0, 0]);
  const wheelP = new THREE.Group(); wheelP.position.set(2.6, DECK + 1.25, pz + 0.92); g.add(wheelP); wheelP.add(wheel);
  mesh(g, new THREE.BoxGeometry(0.12, 1.25, 0.12), wood2, [2.6, DECK + 0.62, pz + 1.0]);
  const bench = new THREE.Group(); bench.position.set(-1.75, DECK, HD / 2 + 0.45); g.add(bench);
  mesh(bench, new THREE.BoxGeometry(1.3, 0.08, 0.5), std('#ffd23f', { roughness: 0.6 }), [0, 0.45, 0]);
  mesh(bench, new THREE.BoxGeometry(1.3, 0.5, 0.06), std('#ffd23f', { roughness: 0.6 }), [0, 0.75, -0.24]);
  for (const x of [-0.58, 0.58]) for (const z of [-0.2, 0.2]) mesh(bench, new THREE.BoxGeometry(0.06, 0.45, 0.06), wood2, [x, 0.22, z]);
  // x-ray interior (only visible through the x-ray)
  const inside = new THREE.Group(); inside.visible = false; g.add(inside);
  mesh(inside, new THREE.BoxGeometry(HW - 0.4, 0.18, HD - 0.4), std('#c9a27a'), [0, F0 + 3.1, 0]);
  const fridge = new THREE.Group(); fridge.position.set(-3.1, F0, -1.2); inside.add(fridge);
  mesh(fridge, new RoundedBoxGeometry(1.0, 2.0, 0.85, 3, 0.08), std('#f4f8fa', { roughness: 0.3 }), [0, 1.0, 0]);
  mesh(fridge, new THREE.BoxGeometry(0.06, 0.6, 0.06), std('#9aa0a8', { metalness: 0.8 }), [0.36, 1.3, 0.45]);
  mesh(fridge, new THREE.BoxGeometry(0.98, 0.03, 0.02), std('#c8d0d8'), [0, 1.35, 0.43]);
  const sofa = P.makeSofa('#ff8a5a'); sofa.position.set(1.8, F0, -2.2); inside.add(sofa);
  const bath = new THREE.Group(); bath.position.set(2.6, F0 + 3.2, -1.3); inside.add(bath);
  mesh(bath, new RoundedBoxGeometry(1.9, 0.72, 0.9, 4, 0.3), std('#ffffff', { roughness: 0.2 }), [0, 0.5, 0]);
  mesh(bath, new THREE.BoxGeometry(1.6, 0.05, 0.62), std('#9fe0ff', { roughness: 0.05, metalness: 0.2 }), [0, 0.78, 0]);
  for (const x of [-0.75, 0.75]) for (const z of [-0.3, 0.3]) mesh(bath, new THREE.SphereGeometry(0.08, 8, 6), brass, [x, 0.1, z]);
  const bed = new THREE.Group(); bed.position.set(-2.4, F0 + 3.2, -1.2); inside.add(bed);
  mesh(bed, new THREE.BoxGeometry(1.8, 0.5, 2.2), std('#7ab8ff'), [0, 0.3, 0]); mesh(bed, new THREE.BoxGeometry(1.5, 0.2, 0.5), std('#ffffff'), [0, 0.65, -0.75]);
  // the ring on the ridge where every balloon string is tied
  mesh(g, new THREE.TorusGeometry(0.35, 0.07, 10, 24), std('#d8dde2', { metalness: 0.8, roughness: 0.3 }), [0, RIDGE + 0.55, 0]).rotation.x = Math.PI / 2;
  mesh(g, new THREE.CylinderGeometry(0.06, 0.06, 0.5, 8), std('#d8dde2', { metalness: 0.8 }), [0, RIDGE + 0.32, 0]);
  return { g, shell, roofs, roofM, wallMats: [fm, sm, bm, gm], inside, fridge, sofa, bath, bed, wins, wheel, bench, anchor: v3(0, RIDGE + 0.55, 0) };
}

// ---------------------------------------------------------------- the balloon cloud (75 m across), made of lobes
const CLOBES = [[0, 0, 0, 30], [22, 4, 4, 17], [-21, 6, -3, 18], [3, 9, 21, 16], [-4, 7, -22, 17], [14, -8, -14, 15], [-13, -7, 14, 15], [0, 20, 0, 19]];
const CBOT = 30; // the cloud's bottom sits 30 m below its centre
function balloonGeo(ws = 12, hs = 9) {
  const g = new THREE.SphereGeometry(1, ws, hs); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = y < 0 ? 1 - 0.32 * y * y : 1; p.setXYZ(i, p.getX(i) * k, y * 1.14, p.getZ(i) * k); }
  g.computeVertexNormals(); return g;
}
function makeCloud(n = 15000) {
  const q = mulberry(42), slots = [];
  const A = CLOBES.reduce((s, l) => s + l[3] * l[3], 0);
  for (const [li, l] of CLOBES.entries()) {
    const c = v3(l[0], l[1], l[2]), r = l[3], m = Math.round((n * r * r) / A * 1.25);
    for (let k = 0; k < m; k++) {
      const d = v3(q() * 2 - 1, q() * 2 - 1, q() * 2 - 1); if (d.lengthSq() > 1 || d.lengthSq() < 0.01) { k--; continue; } d.normalize();
      const p = c.clone().addScaledVector(d, r);
      if (CLOBES.some((o, j) => j !== li && p.distanceTo(v3(o[0], o[1], o[2])) < o[3] - 0.5)) continue;
      slots.push({ p: p.addScaledVector(d, (q() - 0.3) * 0.7), d, s: 0.62 + q() * 0.22, col: PAL[Math.floor(q() * PAL.length)], rx: (q() - 0.5) * 0.6, rz: (q() - 0.5) * 0.6 });
    }
  }
  const grp = new THREE.Group();
  const im = new THREE.InstancedMesh(balloonGeo(10, 8), new THREE.MeshStandardMaterial({ roughness: 0.26, metalness: 0.0, envMapIntensity: 1.4 }), slots.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = v3(), col = new THREE.Color();
  slots.forEach((s, i) => { Q.setFromEuler(E.set(s.rx, 0, s.rz)); M.compose(v3(s.p.x, s.p.y + CBOT, s.p.z), Q, S.setScalar(s.s)); im.setMatrixAt(i, M); im.setColorAt(i, col.set(s.col)); });
  im.castShadow = false; im.receiveShadow = false; grp.add(im);
  // a dotted core so no gaps show through
  const coreTex = P.texOf(512, 256, (g, w, h) => { g.fillStyle = '#ff9a8a'; g.fillRect(0, 0, w, h); const r = mulberry(3); for (let i = 0; i < 1600; i++) { g.fillStyle = PAL[Math.floor(r() * PAL.length)]; g.beginPath(); g.arc(r() * w, r() * h, 4 + r() * 5, 0, 7); g.fill(); } });
  const coreM = new THREE.MeshStandardMaterial({ map: coreTex, roughness: 0.5 });
  for (const l of CLOBES) { const m = mesh(grp, new THREE.SphereGeometry(l[3] - 0.45, 28, 18), coreM, [l[0], l[1] + CBOT, l[2]], { cast: false, recv: false }); m.userData.core = true; }
  // the lowest balloons get the strings
  const low = slots.map((s, i) => [s, i]).filter(([s]) => s.p.y < -16).sort((x, y) => x[0].p.y - y[0].p.y).slice(0, 900);
  const sq = mulberry(5), tie = []; for (let k = 0; k < 220; k++) tie.push(low[Math.floor(sq() * low.length)][0].p.clone().add(v3(0, CBOT - 0.75, 0)));
  return { grp, im, slots, tie };
}

export function buildWorld(renderer, EVENTS) {
  const DUR = EVENTS.scene_end;
  JOINS.length = 0; JOINS.push(...SJ);
  const mode = (t) => (t < JH ? 'hook' : t >= J9 ? 'end' : 'story');
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35;
  const SETS = {}, FOG = {};
  const mk = (k) => { const g = new THREE.Group(); g.position.copy(O[k]); g.visible = false; scene.add(g); SETS[k] = g; return g; };

  // ---------------------------------------------------------------- people (made up: "you", friends, the 2011 crew)
  PRESETS.you = { height: 1.78, build: 1.0, skin: '#d9a07e', eye: '#4a3020',
    face: { long: 1.1, width: 0.96, jaw: 0.85, chin: 0.9, cheek: 0.95, brow: 0.9, nose: { len: 1.0, width: 1.05, tip: 1.05, bridge: 0.95 }, lips: 1.0, ears: 1.0, smileLines: 0.8 },
    hair: { style: 'short', color: '#3a2416', grey: 0, vol: 1.3, hairline: 0.4 }, brows: '#2e1c10', beard: null,
    outfit: { kind: 'tee', top: '#3a8ff0', pants: '#40506e', shoes: '#ffffff' } };
  PRESETS.crewA = { ...PRESETS.mA, outfit: { kind: 'tee', top: '#ff8a1f', pants: '#3a4a6a', shoes: '#5a3a22' } };
  PRESETS.crewB = { ...PRESETS.wB, outfit: { kind: 'tee', top: '#d8f03a', pants: '#2c3450', shoes: '#5a3a22' } };
  PRESETS.crewC = { ...PRESETS.mC, outfit: { kind: 'tee', top: '#ff8a1f', pants: '#5a4a3a', shoes: '#3a2a1a' } };
  const H = {};
  for (const [k, seed] of [['you', 1], ['wA', 5], ['mA', 8], ['kid', 11], ['wB', 6], ['crewA', 21], ['crewB', 22], ['crewC', 23]]) { H[k] = makeHuman(k, seed); scene.add(H[k].root); }
  const hardHat = (color) => { const g = new THREE.Group(); const m = std(color, { roughness: 0.35 }); mesh(g, new THREE.SphereGeometry(0.13, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), m, [0, 0, 0]); mesh(g, new THREE.CylinderGeometry(0.165, 0.165, 0.014, 26), m, [0, 0.003, 0.025]); mesh(g, new THREE.BoxGeometry(0.035, 0.03, 0.25), m, [0, 0.122, 0]); g.position.set(0, 0.05, -0.005); return g; };
  [['crewA', '#ffd23f'], ['crewB', '#ffffff'], ['crewC', '#ff8a1f']].forEach(([k, c]) => H[k].head.add(hardHat(c)));
  // your beard (it grows for 19 years)
  const beardTex = P.texOf(64, 256, (g, w, h) => { g.fillStyle = '#3a2416'; g.fillRect(0, 0, w, h); const r = mulberry(9); for (let i = 0; i < 400; i++) { g.strokeStyle = `rgba(${r() > 0.5 ? '80,52,34' : '20,10,5'},0.35)`; g.lineWidth = 2 + 2 * r(); g.beginPath(); const x = r() * w; g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 6, h); g.stroke(); } });
  const bpts = []; for (let k = 0; k <= 12; k++) { const u = k / 12; bpts.push(new THREE.Vector2(0.095 * (1 - 0.7 * Math.pow(u, 1.6)) * (0.75 + 0.25 * Math.sin(Math.min(u * 6, Math.PI / 2))) + 0.004, -u)); }
  const beard = new THREE.Mesh(new THREE.LatheGeometry(bpts, 20), new THREE.MeshStandardMaterial({ map: beardTex, roughness: 0.95 }));
  // a full jaw beard, built by the human kit on a bearded twin of "you", then moved onto your head
  const youB = makeHuman({ ...PRESETS.you, beard: { style: 'full', color: '#3a2416' } }, 1);
  const jaw = youB.head.getObjectByName('beard');
  youB.head.remove(jaw); H.you.head.add(jaw); jaw.visible = false;
  // the long part hangs from the chin of that jaw beard
  const jp = jaw.geometry.attributes.position, jb = new THREE.Box3().setFromBufferAttribute(jp);
  let chinZ = -1, jawW = 0; for (let i = 0; i < jp.count; i++) { const y = jp.getY(i); if (y < jb.min.y + 0.03) chinZ = Math.max(chinZ, jp.getZ(i)); if (y < jb.min.y + 0.06) jawW = Math.max(jawW, Math.abs(jp.getX(i))); }
  beard.scale.set(Math.max(0.6, jawW * 0.85 / 0.095), 0.02, 0.6); beard.position.copy(jaw.position).add(v3(0, jb.min.y + 0.05, chinZ - 0.045)); beard.rotation.x = -0.32; beard.visible = false; H.you.head.add(beard);
  const sit = (Hm, seatY = 0.45) => { const sc = Hm.P.height / 1.82; for (const s of ['L', 'R']) { Hm.legs[s].hp.rotation.x = -1.5; Hm.legs[s].kn.rotation.x = 1.5; Hm.legs[s].an.rotation.x = 0; } Hm.hips.position.y = (seatY + 0.07) / sc; };
  const kneel = (Hm) => { const sc = Hm.P.height / 1.82; Hm.legs.L.hp.rotation.x = -1.4; Hm.legs.L.kn.rotation.x = 1.45; Hm.legs.R.hp.rotation.x = 0.1; Hm.legs.R.kn.rotation.x = 1.55; Hm.hips.position.y = 0.5 / sc; };
  const pose = (k, t, o, seat) => { const Hm = H[k]; Hm.update(t, o); Hm.root.visible = true; if (seat) sit(Hm, seat); Hm.root.updateMatrixWorld(true); return Hm; };
  const handPos = (Hm, side, off = [0, -0.075, 0.02]) => Hm.arms[side].hand.root.localToWorld(v3(...off));
  const headOf = (k) => H[k].head.getWorldPosition(v3());
  const EX = (list, t) => exprAt(list, t);

  // =====================================================================================================================
  // A. your street
  const A = mk('A');
  const A_sunDir = v3(0.55, 0.62, 0.56).normalize();
  const A_dome = skyDome('#2a6ee0', '#86c0f5', '#ffe6b8', A_sunDir); A_dome.scale.setScalar(2.2); A.add(A_dome);
  A.add(new THREE.HemisphereLight('#bcdcff', '#8a9a5a', 0.85));
  const A_sun = sun(A, A_sunDir, '#fff0d8', 3.6, 45, 320);
  FOG.A = new THREE.Fog('#dfeefa', 260, 1500);
  // ground: lawns with a road grid (40 m blocks), our street at z = 14
  const groundTex = P.texOf(512, 512, (g, w, h) => {
    g.fillStyle = '#78c04a'; g.fillRect(0, 0, w, h); const r = mulberry(12);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '160,220,100' : '40,90,30'},${r() * 0.16})`; g.fillRect(r() * w, r() * h, 3, 3); }
    const rd = 39, sw = 13; g.fillStyle = '#d8d2c6'; g.fillRect(0, 0, rd + sw, h); g.fillRect(w - rd - sw, 0, rd + sw, h); g.fillRect(0, 0, w, rd + sw); g.fillRect(0, h - rd - sw, w, rd + sw);
    g.fillStyle = '#56565e'; g.fillRect(0, 0, rd, h); g.fillRect(w - rd, 0, rd, h); g.fillRect(0, 0, w, rd); g.fillRect(0, h - rd, w, rd);
    g.fillStyle = '#f2f2ea'; for (let y = 60; y < h - 60; y += 48) { g.fillRect(0, y, 3, 24); g.fillRect(w - 3, y, 3, 24); g.fillRect(y, 0, 24, 3); g.fillRect(y, h - 3, 24, 3); }
  });
  groundTex.repeat.set(100, 100); groundTex.offset.set(0, -0.15); groundTex.anisotropy = 16;
  mesh(A, new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), std(0xffffff, { map: groundTex, roughness: 0.95 }), [0, -0.03, 0], { cast: false });
  // our street: road, curbs, sidewalks, the lawn in front of every near house
  mesh(A, new THREE.PlaneGeometry(160, 6).rotateX(-Math.PI / 2), std(0xffffff, { map: roadTex(), roughness: 0.9 }), [0, 0.01, 14], { cast: false });
  for (const z of [10.85, 17.15]) mesh(A, new THREE.BoxGeometry(160, 0.16, 0.3), std('#cfc8bc'), [0, 0.08, z]);
  for (const z of [9.9, 18.1]) mesh(A, new THREE.BoxGeometry(160, 0.12, 1.6), std(0xffffff, { map: concreteTex(), roughness: 0.9 }), [0, 0.06, z], { cast: false });
  mesh(A, new THREE.BoxGeometry(160, 0.06, 30), std('#7cc24a', { roughness: 0.95 }), [0, 0.03, -6]);
  mesh(A, new THREE.BoxGeometry(160, 0.06, 22), std('#7cc24a', { roughness: 0.95 }), [0, 0.03, 30]);
  const rA = mulberry(31);
  // your house + everything tied to it: HG (moves: hop, lift-off, drift) > HP (sway pivot at the ring) > house
  const HG = new THREE.Group(); A.add(HG);
  const HP = new THREE.Group(); HG.add(HP);
  const house = makeMyHouse(); HP.add(house.g);
  const ANCH = house.anchor; HP.position.copy(ANCH); house.g.position.copy(ANCH).negate();
  const CY = 65; // cloud centre above the house base
  const cloud = makeCloud(15000); HG.add(cloud.grp);
  const cloudRoot = new THREE.Group(); HG.add(cloudRoot); cloudRoot.position.set(0, CY - CBOT, 0); cloudRoot.add(cloud.grp); cloud.grp.position.set(0, 0, 0);
  // strings: ring -> the lowest balloons
  const NS = cloud.tie.length, strGeo = new THREE.BufferGeometry(); strGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NS * 6), 3));
  const strings = new THREE.LineSegments(strGeo, new THREE.LineBasicMaterial({ color: '#fbfbf4', transparent: true, opacity: 0.85 })); strings.frustumCulled = false; HG.add(strings);
  function setStrings(sc, sway) {
    const p = strGeo.attributes.position; const a = ANCH.clone();
    cloud.tie.forEach((q, i) => {
      const e = q.clone().multiplyScalar(sc).add(cloudRoot.position);
      const s0 = a.clone().add(v3(Math.sin(i * 2.4) * 0.12, 0, Math.cos(i * 2.4) * 0.12));
      p.setXYZ(i * 2, s0.x, s0.y, s0.z); p.setXYZ(i * 2 + 1, e.x + sway * 0, e.y, e.z);
    });
    p.needsUpdate = true;
  }
  // the stream of balloons pouring out of the windows (while the cloud fills)
  const NST = 360, streamIM = new THREE.InstancedMesh(balloonGeo(10, 8), new THREE.MeshStandardMaterial({ roughness: 0.26, envMapIntensity: 1.4 }), NST); noOcclude(streamIM); HG.add(streamIM);
  const STR = []; { const q = mulberry(66); for (let i = 0; i < NST; i++) { STR.push({ w: i % house.wins.length, off: q() * 1.3, dx: (q() - 0.5) * 30, dz: (q() - 0.5) * 30, ph: q() * 6, s: 0.55 + q() * 0.2 }); streamIM.setColorAt(i, new THREE.Color(PAL[i % PAL.length])); } }
  const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _S = v3(), _P = v3(), _E = new THREE.Euler();
  function setStream(t, sc) {
    STR.forEach((s, i) => {
      const per = 1.3, base = t - 15.55 - s.off; const on = t > 15.55 + s.off && t < 18.95;
      if (!on) { _M.compose(_P.set(0, -50, 0), _Q.identity(), _S.setScalar(0.0001)); streamIM.setMatrixAt(i, _M); return; }
      const u = (base % per) / per;
      const w0 = house.wins[s.w], wp = w0.clone().add(v3(0, 0, 0.4));
      const top = v3(s.dx * sc, CY - CBOT + 4 * sc, s.dz * sc);
      const p = bez(wp, wp.clone().add(v3(s.dx * 0.15, 2, 6)), top.clone().add(v3(0, -10, 6)), top, smooth(u));
      p.x += Math.sin(t * 3 + s.ph) * 0.3;
      _M.compose(p, _Q.setFromEuler(_E.set(Math.sin(t * 4 + s.ph) * 0.3, 0, Math.cos(t * 3 + s.ph) * 0.3)), _S.setScalar(s.s * Math.min(1, u * 6))); streamIM.setMatrixAt(i, _M);
    });
    streamIM.instanceMatrix.needsUpdate = true;
  }
  // the giant bathroom scale (13 x 13 m) with a digital readout
  const SCH = 1.2;
  const scale = new THREE.Group(); A.add(scale);
  mesh(scale, new RoundedBoxGeometry(14, SCH, 13.6, 4, 0.4), std('#ffffff', { roughness: 0.35 }), [0, SCH / 2, 0.4]);
  mesh(scale, new THREE.BoxGeometry(14.2, 0.18, 13.8), std(CORAL, { roughness: 0.5 }), [0, 0.12, 0.4]);
  mesh(scale, new RoundedBoxGeometry(7.4, 0.95, 0.2, 3, 0.08), std('#2a2a34', { roughness: 0.3 }), [0, SCH / 2 + 0.02, 7.2]);
  const rdC = document.createElement('canvas'); rdC.width = 1024; rdC.height = 128; const rdT = new THREE.CanvasTexture(rdC); rdT.colorSpace = THREE.SRGBColorSpace;
  let rdKey = '';
  const drawReadout = (txt) => { if (txt === rdKey) return; rdKey = txt; const g = rdC.getContext('2d'); g.fillStyle = '#a8f0c8'; g.fillRect(0, 0, 1024, 128); g.fillStyle = 'rgba(0,0,0,0.06)'; for (let x = 0; x < 1024; x += 6) g.fillRect(x, 0, 2, 128); g.font = P.FONT(96); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1a3a2e'; g.fillText(txt, 512, 68); rdT.needsUpdate = true; };
  drawReadout('0 TONNES');
  const readout = mesh(scale, new THREE.PlaneGeometry(7.0, 0.875), new THREE.MeshBasicMaterial({ map: rdT, toneMapped: false }), [0, SCH / 2 + 0.02, 7.32], { cast: false });
  const dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.6, 1), new THREE.MeshStandardMaterial({ color: '#efe6d6', transparent: true, opacity: 0.55, roughness: 1, depthWrite: false }), 40); noOcclude(dust); A.add(dust);
  const DU = []; { const q = mulberry(8); for (let i = 0; i < 40; i++) { const a2 = (i / 40) * Math.PI * 2; DU.push({ d: v3(Math.cos(a2), 0, Math.sin(a2)), v: 2 + q() * 3, s: 0.6 + q() * 0.8 }); } }
  // your lot: fence, mailbox, flower beds, a tree, the car, the dirt hole when the house tears loose
  const hole = mesh(A, new THREE.PlaneGeometry(HW + 0.6, HD + 0.6).rotateX(-Math.PI / 2), std('#6a4a30', { roughness: 1 }), [0, 0.07, 0], { cast: false });
  A.add(makeFlowers(260, (r) => [(r() - 0.5) * 12, 22 + r() * 7], { colors: [0xff4d6d, 0xffd23f, 0xff8c42, 0xffffff, 0xc77dff, 0x3a86ff], seed: 88 }).translateY(0.05));
  const mbox = makeMailbox(); mbox.position.set(-7.0, 0.05, 10.2); A.add(mbox);
  for (const x of [-6.5, 6.8]) A.add(makeFlowers(70, (r) => [x + (r() - 0.5) * 3, 7.4 + (r() - 0.5) * 1.4], { colors: [0xff4d6d, 0xffd23f, 0xff8c42, 0xffffff, 0xc77dff], seed: Math.round(x * 7 + 40) }).translateY(0.05));
  const yourTree = makeLeafyTree(rA, 1.15, 0x4f9a30); yourTree.position.set(-9.2, 0, 4.5); A.add(yourTree);
  const car = makeCar('#ffd23f', 3); car.position.set(9.6, 0, 6.5); car.rotation.y = 0; A.add(car);
  mesh(A, new THREE.BoxGeometry(3.2, 0.08, 12), std(0xffffff, { map: concreteTex(), roughness: 0.9 }), [9.6, 0.05, 4.5], { cast: false });
  // neighbours (near) and the town (instanced)
  const nb = [];
  [[-17, 0], [17, 0], [-33, 0], [33, 0], [16, 1], [-16, 1], [36, 1], [-36, 1]].forEach(([x, s], i) => {
    const b = makeBungalow(rA, { w: 7 + rA() * 1.4, d: 6, h: 2.9 + rA() * 0.5, color: PASTELS[(i + 3) % PASTELS.length], trim: '#ffffff', roof: ['#5a6a8a', '#7a3e36', '#4e7a5a', '#8a5aa0'][i % 4], door: ['#2a6a9a', '#c0392b', '#2a8a6a', '#f2c230'][i % 4] });
    b.position.set(x, 0, s ? 26.5 : -1.0); if (s) b.rotation.y = Math.PI; A.add(b); nb.push(b);
    const tr = makeLeafyTree(rA, 0.9 + rA() * 0.3, [0x4f9a30, 0x6aaa2a, 0x3f8a40][i % 3]); tr.position.set(x + 5.6, 0, s ? 22 : 4); A.add(tr);
    const f = picket(7.5, '#ffffff'); f.position.set(x - 3.75, 0.05, s ? 19.2 : 9.0); A.add(f);
  });
  const c2 = makeCar('#2ec4b6', 5); c2.position.set(-24, 0, 12.2); c2.rotation.y = Math.PI / 2; A.add(c2);
  const c3 = makeCar('#ff5fa2', 7); c3.position.set(24, 0, 15.8); c3.rotation.y = -Math.PI / 2; A.add(c3);
  // special places: the church (on the drift path) and the 20-storey tower
  const CH = v3(36, 0, 52), TW = v3(-92, 0, -48);
  const busy = (x, z) => (Math.abs(x) < 46 && z > -14 && z < 50) || Math.hypot(x - CH.x, z - CH.z) < 24 || Math.hypot(x - TW.x, z - TW.z) < 26;
  {
    const wallTex = P.texOf(256, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a7090'; for (const x of [40, 170]) { g.fillRect(x, 34, 46, 46); } g.fillStyle = '#ffffff'; for (const x of [40, 170]) { g.fillRect(x + 21, 34, 4, 46); g.fillRect(x, 55, 46, 4); } g.fillStyle = '#8a5a3a'; g.fillRect(112, 56, 32, 72); });
    const list = [];
    for (let bx = -540; bx <= 540; bx += 40) for (let bz = -546; bz <= 546; bz += 40) {
      const x0 = bx + 20, z0 = bz + 14; // block corner (roads at x = 20 + 40k, z = 14 + 40k)
      for (const [ox, oz, f] of [[10, 9, 0], [27, 9, 0], [10, 31, 1], [27, 31, 1]]) {
        const x = x0 + ox, z = z0 + oz; if (busy(x, z) || Math.hypot(x, z) > 560) continue; list.push([x, z, f]);
      }
    }
    const N = list.length, box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
    const wallIM = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.85 }), N);
    const tri = new THREE.Shape(); tri.moveTo(-0.5, 0); tri.lineTo(0.5, 0); tri.lineTo(0, 0.55); tri.closePath();
    const rg = new THREE.ExtrudeGeometry(tri, { depth: 1, bevelEnabled: false }); rg.translate(0, 0, -0.5);
    const roofIM = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ roughness: 0.8 }), N);
    const q = mulberry(77), col = new THREE.Color(), RC = ['#7a3e36', '#5a6a8a', '#4e7a5a', '#8a5aa0', '#c0583a', '#3e5a7a'];
    list.forEach(([x, z, f], i) => {
      const w = 7 + q() * 3, d = 6 + q() * 2, h = 3 + q() * (q() < 0.3 ? 3.2 : 0.6);
      _M.compose(_P.set(x, 0, z), _Q.setFromEuler(_E.set(0, f ? Math.PI : 0, 0)), _S.set(w, h, d)); wallIM.setMatrixAt(i, _M); wallIM.setColorAt(i, col.set(PASTELS[Math.floor(q() * PASTELS.length)]));
      _M.compose(_P.set(x, h, z), _Q.setFromEuler(_E.set(0, Math.PI / 2, 0)), _S.set(d + 0.6, 3.2, w + 0.6)); roofIM.setMatrixAt(i, _M); roofIM.setColorAt(i, col.set(RC[Math.floor(q() * RC.length)]));
    });
    wallIM.castShadow = roofIM.castShadow = true; wallIM.receiveShadow = roofIM.receiveShadow = true; A.add(wallIM, roofIM);
    // street trees (instanced canopies + trunks)
    const tl = []; for (let bx = -540; bx <= 540; bx += 40) for (let bz = -546; bz <= 546; bz += 40) for (const [ox, oz] of [[4, 4], [36, 4], [4, 36], [36, 36], [20, 20]]) { const x = bx + 20 + ox, z = bz + 14 + oz; if (!busy(x, z) && Math.hypot(x, z) < 560 && q() < 0.8) tl.push([x + (q() - 0.5) * 3, z + (q() - 0.5) * 3, 0.8 + q() * 0.7]); }
    const can = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), tl.length);
    const tru = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.2, 1, 6).translate(0, 0.5, 0), std('#6a4e38', { roughness: 1 }), tl.length);
    tl.forEach(([x, z, s], i) => { _M.compose(_P.set(x, 4.2 * s, z), _Q.identity(), _S.set(2.6 * s, 2.3 * s, 2.6 * s)); can.setMatrixAt(i, _M); can.setColorAt(i, col.set(['#4f9a30', '#6aaa2a', '#3f8a40', '#7ab83a'][i % 4])); _M.compose(_P.set(x, 0, z), _Q.identity(), _S.set(s, 2.6 * s, s)); tru.setMatrixAt(i, _M); });
    can.castShadow = true; A.add(can, tru);
  }
  // the church (white, coral spire) where the house swings past
  const church = new THREE.Group(); church.position.copy(CH); A.add(church);
  { const wm2 = std('#fbf6ee', { roughness: 0.8 }), rm2 = std('#c84a3a', { roughness: 0.7 });
    mesh(church, new THREE.BoxGeometry(11, 9, 20), wm2, [0, 4.5, 4]);
    const tri = new THREE.Shape(); tri.moveTo(-6.2, 0); tri.lineTo(6.2, 0); tri.lineTo(0, 5.5); tri.closePath();
    const cg = new THREE.ExtrudeGeometry(tri, { depth: 21, bevelEnabled: false }); cg.translate(0, 0, -10.5); mesh(church, cg, [wm2, rm2], [0, 9, 4]);
    mesh(church, new THREE.BoxGeometry(5.2, 20, 5.2), wm2, [0, 10, -8]);
    mesh(church, new THREE.BoxGeometry(5.8, 0.5, 5.8), std('#ffffff'), [0, 20.2, -8]);
    for (const s of [-1, 1]) for (const z of [-1, 1]) mesh(church, new THREE.BoxGeometry(0.4, 3.2, 0.4), wm2, [s * 2.3, 22, -8 + z * 2.3]);
    mesh(church, new THREE.BoxGeometry(5.2, 0.4, 5.2), std('#ffffff'), [0, 23.7, -8]);
    mesh(church, new THREE.ConeGeometry(3.0, 13, 8), rm2, [0, 30.4, -8]);
    mesh(church, new THREE.SphereGeometry(0.35, 12, 8), std('#ffd23f', { metalness: 0.8, roughness: 0.3 }), [0, 37.1, -8]);
    mesh(church, new THREE.CircleGeometry(1.1, 24), std('#ff8ac0', { emissive: '#ff6aa0', emissiveIntensity: 0.4 }), [0, 14, -5.38]);
    for (const z of [0, 4, 8, 12]) for (const s of [-1, 1]) mesh(church, new THREE.BoxGeometry(0.1, 3.2, 1.3), std('#9fd0ff', { emissive: '#6aa0ff', emissiveIntensity: 0.3 }), [s * 5.52, 5, z]);
    mesh(church, new THREE.BoxGeometry(2.2, 3.6, 0.1), std('#8a4a22'), [0, 1.8, -10.62]);
  }
  const SPIRE = CH.clone().add(v3(0, 37.1, -8));
  // birds on the spire: they scatter as the house swings past
  const NB = 34, birds = new THREE.InstancedMesh((() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0.25, -0.5, 0.08, -0.05, 0, 0, -0.2, 0, 0, 0.25, 0.5, 0.08, -0.05, 0, 0, -0.2]), 3)); g.computeVertexNormals(); return g; })(), new THREE.MeshStandardMaterial({ color: '#2a2a34', side: THREE.DoubleSide, roughness: 0.8 }), NB); noOcclude(birds); A.add(birds);
  const BI = []; { const q = mulberry(13); for (let i = 0; i < NB; i++) BI.push({ p: SPIRE.clone().add(v3((q() - 0.5) * 9, -14 + q() * 6 - (i % 3) * 2, (q() - 0.5) * 9)), v: v3((q() - 0.5) * 2, 0.4 + q() * 0.6, (q() - 0.5) * 2).normalize().multiplyScalar(9 + q() * 6), ph: q() * 6, d: q() * 0.4 }); }
  // the 20-storey tower (about 62 m)
  const tower = new THREE.Group(); tower.position.copy(TW); A.add(tower);
  { const tt = P.texOf(512, 1024, (g, w, h) => { g.fillStyle = '#f4f2ee'; g.fillRect(0, 0, w, h); const rows = 20, cols = 6, rh = h / rows, cw = w / cols; for (let r = 0; r < rows; r++) { g.fillStyle = r % 5 === 0 ? CORAL : '#dcd8d0'; g.fillRect(0, r * rh, w, 5); for (let c = 0; c < cols; c++) { const gr = g.createLinearGradient(0, r * rh, 0, (r + 1) * rh); gr.addColorStop(0, '#7ad0e8'); gr.addColorStop(1, '#2a8aa8'); g.fillStyle = gr; g.fillRect(c * cw + 8, r * rh + 12, cw - 16, rh - 20); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(c * cw + 8, r * rh + 12, 10, rh - 20); } } });
    const tm = new THREE.MeshStandardMaterial({ map: tt, roughness: 0.35, metalness: 0.15 });
    mesh(tower, new THREE.BoxGeometry(20, 62, 20), tm, [0, 31, 0]);
    mesh(tower, new THREE.BoxGeometry(21, 1.2, 21), std('#ffffff'), [0, 62.6, 0]);
    mesh(tower, new THREE.BoxGeometry(6, 3, 6), std('#dcd8d0'), [3, 64.6, -3]);
    mesh(tower, new THREE.CylinderGeometry(1.6, 1.6, 3, 16), std(CORAL), [-5, 64.6, 4]);
    mesh(tower, new THREE.BoxGeometry(22, 4, 22), std('#e8e4dc'), [0, 2, 0]);
  }
  // distant hills + clouds
  const hillA = std('#8ab85a', { roughness: 1 });
  for (let i = 0; i < 16; i++) { const a2 = (i / 16) * Math.PI * 2, d = 900 + rA() * 200; const h = mesh(A, new THREE.SphereGeometry(160 + rA() * 120, 24, 12), hillA, [Math.cos(a2) * d, -60, Math.sin(a2) * d], { cast: false }); h.scale.y = 0.5; }
  const A_clouds = makeClouds(26, 21); A_clouds.scale.setScalar(1.6); A.add(A_clouds);
  // tags
  const tag10g = makeTag('10 g', 0.9, { bg: '#ff3b4e', px: 170 }); A.add(tag10g);
  const tagBricks = makeTag('BRICKS', 2.7, { bg: '#ff8a2a', px: 150 }); A.add(tagBricks);
  const tagRoof = makeTag('ROOF', 2.3, { bg: CORAL, px: 160 }); A.add(tagRoof);
  const tagFridge = makeTag('FRIDGE', 2.6, { bg: '#3a86ff', px: 150 }); A.add(tagFridge);
  const tagBath = makeTag('BATHTUB', 2.9, { bg: '#2ec4b6', px: 140 }); A.add(tagBath);
  const tagCount = makeTag('0', 22, { bg: '#8338ec', px: 170, sub: 'BALLOONS' }); A.add(tagCount);
  const tag20 = makeTag('20 STOREYS', 46, { bg: '#2ec4b6', px: 130 }); A.add(tag20);
  const tag19 = makeTag('19 YEARS', 1.5, { bg: '#ff3b4e', px: 150 }); A.add(tag19);
  // the 75 m measuring tape
  const tape = new THREE.Group(); A.add(tape); tape.visible = false;
  { const tt = P.texOf(4096, 128, (g, w, h) => { g.fillStyle = '#ffd23f'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1a1a'; for (let k = 0; k <= 75; k++) { const x = 30 + (k / 75) * (w - 60); g.fillRect(x - 2, 0, 4, k % 5 ? 30 : 56); } g.fillStyle = '#e8402a'; g.fillRect(0, 0, 30, h); g.fillRect(w - 30, 0, 30, h); });
    mesh(tape, new THREE.PlaneGeometry(76, 2.2), new THREE.MeshBasicMaterial({ map: tt, toneMapped: false, side: THREE.DoubleSide }), [0, 0, 0], { cast: false });
    const lab = makeTag('75 m', 26, { bg: '#1a1a1a', fg: '#ffd23f', px: 190 }); lab.visible = true; lab.position.set(0, 4.6, 0.2); tape.add(lab); }
  noOcclude(tape);
  // the one balloon + two sheets of paper (n1), and the balloon you blow up on the porch (n5)
  const red = new THREE.Group(); A.add(red);
  const redB = mesh(red, balloonGeo(24, 18), new THREE.MeshStandardMaterial({ color: '#ff2a3a', roughness: 0.22, envMapIntensity: 1.5 }), [0, 0, 0]); redB.scale.setScalar(0.17);
  const redS = new THREE.Line(new THREE.BufferGeometry().setFromPoints([v3(0, -0.2, 0), v3(0, -1.1, 0)]), new THREE.LineBasicMaterial({ color: '#ffffff' })); red.add(redS);
  const paper = new THREE.Group(); red.add(paper); paper.position.set(0, -1.15, 0);
  for (const k of [0, 1]) { const sh = mesh(paper, new THREE.PlaneGeometry(0.21, 0.297), std('#ffffff', { side: THREE.DoubleSide, roughness: 0.9, map: P.texOf(64, 90, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8d0e0'; for (let y = 14; y < h; y += 8) g.fillRect(6, y, w - 12, 1); }) }), [k * 0.03, -0.15, k * 0.01]); sh.rotation.z = k * 0.15; }
  const puff = mesh(A, balloonGeo(16, 12), new THREE.MeshStandardMaterial({ color: '#ffd23f', roughness: 0.25, envMapIntensity: 1.4 }), [0, 0, 0]); puff.visible = false;
  const pileIM = new THREE.InstancedMesh(balloonGeo(12, 9), new THREE.MeshStandardMaterial({ roughness: 0.25, envMapIntensity: 1.4 }), 24); noOcclude(pileIM); HP.add(pileIM);
  const PI = []; { const q = mulberry(19); for (let i = 0; i < 24; i++) { PI.push(v3(-0.35 + (q() - 0.5) * 0.9 + (i > 12 ? 0.5 : 0), DECK + 0.22 + (i % 3) * 0.25 + (q() * 0.1), HD / 2 + 0.5 + (q() - 0.5) * 0.9).sub(ANCH)); pileIM.setColorAt(i, new THREE.Color(PAL[i % PAL.length])); } }
  // the flip calendar on the porch
  const calC = document.createElement('canvas'); calC.width = 256; calC.height = 320; const calT = new THREE.CanvasTexture(calC); calT.colorSpace = THREE.SRGBColorSpace; let calY = 0;
  const drawCal = (y) => { if (y === calY) return; calY = y; const g = calC.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 320); g.fillStyle = '#ff3b4e'; g.fillRect(0, 0, 256, 92); g.font = P.FONT(70); g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(String(y), 128, 72); g.fillStyle = '#d8dce4'; for (let k = 0; k < 30; k++) g.fillRect(14 + (k % 6) * 39, 112 + Math.floor(k / 6) * 40, 32, 30); calT.needsUpdate = true; };
  drawCal(2026);
  const cal = new THREE.Group(); cal.position.set(-3.2, DECK, HD / 2 + 1.0).sub(ANCH); HP.add(cal); cal.rotation.y = 0.35;
  { const wd = std('#8a5a32'); for (const s of [-1, 1]) { const l = mesh(cal, new THREE.BoxGeometry(0.06, 1.7, 0.06), wd, [s * 0.35, 0.82, 0.12]); l.rotation.x = -0.12; } const bl = mesh(cal, new THREE.BoxGeometry(0.06, 1.7, 0.06), wd, [0, 0.82, -0.28]); bl.rotation.x = 0.25;
    mesh(cal, new THREE.BoxGeometry(0.86, 1.06, 0.04), std('#3a3a44'), [0, 1.3, 0.2]); mesh(cal, new THREE.PlaneGeometry(0.8, 1.0), std(0xffffff, { map: calT, roughness: 0.8 }), [0, 1.3, 0.225]); }
  const pages = []; for (let k = 0; k < 10; k++) { const pgm = mesh(HP, new THREE.PlaneGeometry(0.8, 1.0), std('#ffffff', { side: THREE.DoubleSide, roughness: 0.9, map: calT }), [0, 0, 0], { cast: false }); noOcclude(pgm); pages.push(pgm); }
  // the street party (hook + ending): bunting, a table, a cake, poppers, confetti
  const party = new THREE.Group(); A.add(party);
  mesh(party, new THREE.BoxGeometry(2.6, 0.08, 1.1), std('#ffffff', { roughness: 0.7 }), [2.8, 0.78, 7.6]);
  for (const x of [1.6, 4.0]) for (const z of [7.15, 8.05]) mesh(party, new THREE.CylinderGeometry(0.04, 0.04, 0.78, 8), std('#c8c8c8'), [x, 0.39, z]);
  mesh(party, new THREE.CylinderGeometry(0.26, 0.28, 0.24, 24), std('#ff8ac0', { roughness: 0.6 }), [2.6, 0.94, 7.6]); mesh(party, new THREE.CylinderGeometry(0.18, 0.2, 0.16, 24), std('#ffffff', { roughness: 0.6 }), [2.6, 1.14, 7.6]);
  for (let k = 0; k < 4; k++) mesh(party, new THREE.CylinderGeometry(0.06, 0.05, 0.12, 12), std(PAL[k + 2]), [1.8 + k * 0.55, 0.88, 7.95]);
  const bunt = (a2, b2, n2) => { for (let k = 0; k < n2; k++) { const u = (k + 0.5) / n2; const p = a2.clone().lerp(b2, u); p.y -= Math.sin(u * Math.PI) * 0.6; const f = mesh(party, new THREE.ConeGeometry(0.16, 0.36, 3), std(PAL[k % PAL.length], { roughness: 0.7 }), [p.x, p.y - 0.18, p.z], { cast: false }); f.rotation.x = Math.PI; f.rotation.y = Math.atan2(b2.x - a2.x, b2.z - a2.z); } };
  bunt(v3(-3.7, DECK + 2.8, HD / 2 + 2.2), v3(-4.6, 2.2, 9.0), 9); bunt(v3(3.7, DECK + 2.8, HD / 2 + 2.2), v3(5.5, 2.2, 9.0), 9);
  for (const x of [-4.6, 5.5]) mesh(party, new THREE.CylinderGeometry(0.05, 0.05, 2.3, 8), std('#ffffff'), [x, 1.15, 9.0]);
  const poppers = [0, 1].map(() => { const g = new THREE.Group(); const c = mesh(g, new THREE.ConeGeometry(0.06, 0.26, 16), std('#ffd23f', { roughness: 0.4 }), [0, 0.13, 0]); c.rotation.x = Math.PI; mesh(g, new THREE.TorusGeometry(0.06, 0.012, 6, 16).rotateX(Math.PI / 2), std('#ff3b4e'), [0, 0.26, 0]); scene.add(g); return g; });
  const NC = 900, confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.06, 0.1), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6, emissive: '#222222' }), NC); noOcclude(confetti); A.add(confetti);
  const CF = []; { const q = mulberry(23); for (let i = 0; i < NC; i++) { CF.push({ b: i % 2, v: v3((q() - 0.5) * 3.2, 4 + q() * 4.5, (q() - 0.5) * 3.2), w: v3(q() * 9, q() * 9, q() * 9), ph: q() * 6, dr: 0.5 + q() * 0.6 }); confetti.setColorAt(i, new THREE.Color(PAL[i % PAL.length])); } }
  // where the poppers fire (loop time c): kid at "fly." (c = -3.55), you at "party." (c = -0.81)
  const BURST = [[-3.55, a3(4.25, 1.25, 8.3)], [-0.81, a3(0.9, 1.6, 8.1)]];
  function setConfetti(c) {
    CF.forEach((f, i) => {
      const [c0, p0] = BURST[f.b]; const u = c - c0;
      if (u < 0 || u > 11) { _M.compose(_P.set(0, -40, 0), _Q.identity(), _S.setScalar(0.0001)); confetti.setMatrixAt(i, _M); return; }
      const up = Math.min(u, 0.55), k = 1 - Math.exp(-up * 3.2);
      const p = p0.clone().addScaledVector(f.v, k / 3.2 * 1.6); const fall = Math.max(0, u - 0.4) * f.dr;
      p.y = Math.max(0.06, p.y - fall); p.x += Math.sin(u * 2.2 + f.ph) * 0.35 * Math.min(1, u); p.z += Math.cos(u * 1.7 + f.ph) * 0.3 * Math.min(1, u);
      _M.compose(p, _Q.setFromEuler(_E.set(f.w.x * u, f.w.y * u, f.w.z * u)), _S.setScalar(p.y <= 0.07 ? 0.8 : 1)); confetti.setMatrixAt(i, _M);
    });
    confetti.instanceMatrix.needsUpdate = true;
  }
  // dirt clumps falling off the base as the house tears loose (hook)
  const NDC = 50, clumps = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.22, 0), std('#6a4a30', { roughness: 1 }), NDC); noOcclude(clumps); A.add(clumps);
  const DC = []; { const q = mulberry(29); for (let i = 0; i < NDC; i++) DC.push({ x: (q() - 0.5) * HW, z: (q() - 0.5) * HD, t0: 0.6 + q() * 4.5, s: 0.5 + q() * 1.2 }); }

  // =====================================================================================================================
  // B. desert airfield at dawn, 2011
  const B = mk('B');
  const B_sunDir = v3(-0.8, 0.22, -0.45).normalize();
  const B_dome = skyDome('#3a5fb8', '#f2a6c4', '#ffb46a', B_sunDir); B_dome.scale.setScalar(6); B.add(B_dome);
  const B_hemi = new THREE.HemisphereLight('#ffd0e0', '#b07a50', 0.8); B.add(B_hemi);
  const B_sun = sun(B, B_sunDir, '#ffb070', 3.8, 34, 300);
  FOG.B = new THREE.Fog('#f6c8a8', 300, 4200);
  const st = sandTex(); st.repeat.set(1600, 1600); st.anisotropy = 16;
  mesh(B, new THREE.PlaneGeometry(14000, 14000).rotateX(-Math.PI / 2), std(0xffffff, { map: st, roughness: 1 }), [0, 0, 0], { cast: false });
  mesh(B, new THREE.PlaneGeometry(900, 26).rotateX(-Math.PI / 2), std(0xffffff, { map: P.texOf(1024, 64, (g, w, h) => { g.fillStyle = '#6a6a70'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2f2ea'; for (let x = 0; x < w; x += 64) g.fillRect(x, h / 2 - 2, 34, 4); g.fillRect(0, 4, w, 3); g.fillRect(0, h - 7, w, 3); }), roughness: 0.9 }), [0, 0.02, -34], { cast: false }).material.map.repeat.set(10, 1);
  const rB = mulberry(51);
  // mesas
  const mesaM = std('#c8643a', { roughness: 1, map: P.texOf(256, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 10) { g.fillStyle = `rgba(${120 + (y % 30)},60,30,0.18)`; g.fillRect(0, y, w, 5); } }) });
  for (let i = 0; i < 14; i++) { const a2 = -0.6 + (i / 14) * 4.4, d = 900 + rB() * 1500; const r2 = 60 + rB() * 160, h2 = 60 + rB() * 140; const m = mesh(B, new THREE.CylinderGeometry(r2 * 0.8, r2, h2, 10), mesaM, [Math.cos(a2) * d, h2 / 2, Math.sin(a2) * d], { cast: false }); m.rotation.y = rB(); }
  // hangar, truck with helium bottles, cones, a light tower
  const hang = new THREE.Group(); hang.position.set(48, 0, -66); B.add(hang);
  { const hg = new THREE.CylinderGeometry(14, 14, 36, 24, 1, true, 0, Math.PI); hg.rotateZ(Math.PI / 2); hg.rotateY(Math.PI / 2); mesh(hang, hg, std('#dcdcd4', { side: THREE.DoubleSide, roughness: 0.6, metalness: 0.3 }), [0, 0, 0]);
    mesh(hang, new THREE.CircleGeometry(14, 24, 0, Math.PI), std('#b8b8b0', { side: THREE.DoubleSide }), [0, 0, -18]); }
  const truck = new THREE.Group(); truck.position.set(-12, 0, -4); truck.rotation.y = 0.5; B.add(truck);
  { mesh(truck, new RoundedBoxGeometry(2.4, 2.2, 2.2, 3, 0.2), std('#ffffff', { roughness: 0.4 }), [0, 1.6, 3.2]); mesh(truck, new THREE.BoxGeometry(2.3, 0.9, 0.05), std('#6ab0e0', { roughness: 0.1, metalness: 0.4 }), [0, 2.1, 4.31]);
    mesh(truck, new THREE.BoxGeometry(2.5, 0.3, 6), std('#3a3a40'), [0, 0.75, -0.6]);
    for (const x of [-1.1, 1.1]) for (const z of [3.0, -2.6]) mesh(truck, new THREE.CylinderGeometry(0.45, 0.45, 0.3, 16).rotateZ(Math.PI / 2), std('#1a1a1a'), [x, 0.45, z]);
    for (let k = 0; k < 12; k++) mesh(truck, new THREE.CylinderGeometry(0.2, 0.2, 1.7, 14), std(['#3a9a5a', '#9aa0a8'][k % 2], { metalness: 0.5, roughness: 0.35 }), [-0.9 + (k % 4) * 0.6, 1.8, -2.6 + Math.floor(k / 4) * 0.8]); }
  for (let k = 0; k < 8; k++) mesh(B, new THREE.ConeGeometry(0.18, 0.55, 12), std('#ff6a1a'), [-14 + k * 4, 0.27, -21]);
  // the tiny super-light house (one room) + its roof frame
  const BH = new THREE.Group(); B.add(BH);
  { const w = 4.6, d = 4.0, h = 2.8; const ym = std('#ffe7a0', { roughness: 0.8, map: P.texOf(256, 256, (g, ww, hh) => { g.fillStyle = '#fff'; g.fillRect(0, 0, ww, hh); for (let y = 0; y < hh; y += 22) { g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, y, ww, 3); } }) });
    mesh(BH, new THREE.BoxGeometry(w, h, d), ym, [0, h / 2 + 0.2, 0]); mesh(BH, new THREE.BoxGeometry(w + 0.2, 0.2, d + 0.2), std('#ffffff'), [0, 0.1, 0]);
    const tri = new THREE.Shape(); tri.moveTo(-d / 2 - 0.4, 0); tri.lineTo(d / 2 + 0.4, 0); tri.lineTo(0, 1.6); tri.closePath();
    const rg = new THREE.ExtrudeGeometry(tri, { depth: w + 0.5, bevelEnabled: false }); rg.translate(0, 0, -(w + 0.5) / 2); rg.rotateY(Math.PI / 2);
    mesh(BH, rg, [std('#ffffff'), std('#4a9ae8', { roughness: 0.6 })], [0, h + 0.2, 0]);
    mesh(BH, new THREE.BoxGeometry(0.95, 1.9, 0.08), std('#e8402a'), [0, 1.15, d / 2 + 0.04]);
    for (const x of [-1.5, 1.5]) { mesh(BH, new THREE.BoxGeometry(0.9, 0.9, 0.08), std('#ffffff'), [x, 1.7, d / 2 + 0.03]); mesh(BH, new THREE.BoxGeometry(0.75, 0.75, 0.06), std('#9fd8ff', { roughness: 0.1, emissive: '#ffe0b0', emissiveIntensity: 0.2 }), [x, 1.7, d / 2 + 0.06]); }
    const metal = std('#b8bec6', { metalness: 0.8, roughness: 0.35 });
    for (const x of [-2.2, 2.2]) for (const z of [-1.9, 1.9]) { const b = mesh(BH, new THREE.CylinderGeometry(0.05, 0.05, 2.8, 8), metal, [x * 0.55, 4.6 + 0.6, z * 0.55]); b.rotation.set(z * 0.18, 0, -x * 0.12); }
    mesh(BH, new THREE.TorusGeometry(0.5, 0.08, 10, 24).rotateX(Math.PI / 2), metal, [0, 6.4, 0]); }
  const BRING = v3(0, 6.4, 0);
  // ~300 weather balloons above it
  const WB = []; { const q = mulberry(91); for (let i = 0; i < 300; i++) { const d = v3(q() * 2 - 1, q() * 2 - 1, q() * 2 - 1); if (d.lengthSq() > 1) { i--; continue; } const r = Math.cbrt(q()); WB.push({ p: v3(d.x * 11 * r, 24 + d.y * 9 * r, d.z * 11 * r), s: 1.25 + q() * 0.4, col: ['#ffffff', '#ffffff', '#ffd6e6', '#d6e4ff', '#e6ffd6', '#fff2c0', '#e8d6ff'][i % 7] }); } }
  const wbIM = new THREE.InstancedMesh(balloonGeo(16, 12), new THREE.MeshStandardMaterial({ roughness: 0.3, envMapIntensity: 1.3, transparent: true, opacity: 0.95 }), WB.length); BH.add(wbIM);
  WB.forEach((b, i) => { _M.compose(b.p, _Q.identity(), _S.setScalar(b.s)); wbIM.setMatrixAt(i, _M); wbIM.setColorAt(i, new THREE.Color(b.col)); });
  { const pts = []; const q = mulberry(4); for (let k = 0; k < 70; k++) { const b = WB[Math.floor(q() * WB.length)]; pts.push(BRING.clone(), b.p.clone().add(v3(0, -b.s * 1.1, 0))); } BH.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#f8f4ea' }))); }
  // tie-down ropes to stakes (released at "It floated")
  const STAKES = [v3(-3.6, 0, 3.2), v3(3.8, 0, 3.0), v3(-3.6, 0, -3.2), v3(3.6, 0, -3.4)], CORN = [v3(-2.3, 0.4, 2.0), v3(2.3, 0.4, 2.0), v3(-2.3, 0.4, -2.0), v3(2.3, 0.4, -2.0)];
  const ropeGeo = new THREE.BufferGeometry(); ropeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(24), 3));
  const ropes = new THREE.LineSegments(ropeGeo, new THREE.LineBasicMaterial({ color: '#c8a060' })); ropes.frustumCulled = false; B.add(ropes);
  for (const s of STAKES) mesh(B, new THREE.CylinderGeometry(0.05, 0.03, 0.5, 8), std('#9aa0a8', { metalness: 0.7 }), [s.x, 0.2, s.z]);
  // the crew's camera (generic) and a light
  const tvcam = P.makeFilmCamera(); tvcam.g.position.set(7.2, 0, 9.5); tvcam.g.rotation.y = -2.5; B.add(tvcam.g);
  const lightS = P.makeLightStand('#fff2d0', 4).g; lightS.position.set(-7, 0, 7); lightS.rotation.y = 2.4; B.add(lightS);
  // cloud layer the house floats through (n8)
  const cloudLayer = new THREE.Group(); B.add(cloudLayer);
  { const texs = [0, 1, 2].map((k) => P.texOf(256, 128, (g, w, h) => { const r = mulberry(70 + k); for (let i = 0; i < 26; i++) { const x = 30 + r() * (w - 60), y = 40 + r() * 50, rr = 18 + r() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.6, 'rgba(255,244,236,0.6)'); gr.addColorStop(1, 'rgba(255,240,230,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); } }));
    const q = mulberry(17); for (let i = 0; i < 90; i++) { const a2 = q() * Math.PI * 2, d = 25 + q() * 420, y = 230 + q() * 130; const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: texs[i % 3], transparent: true, depthWrite: false, fog: false, color: '#fff2ec' })); const s = 60 + q() * 90; m.scale.set(s, s * 0.5, 1); m.position.set(Math.cos(a2) * d, y, Math.sin(a2) * d); noOcclude(m); cloudLayer.add(m); } }
  const altC = document.createElement('canvas'); altC.width = 512; altC.height = 512; const altT = new THREE.CanvasTexture(altC); altT.colorSpace = THREE.SRGBColorSpace; let altKey = -1;
  const drawAlt = (ft) => { const k = Math.round(ft / 50); if (k === altKey) return; altKey = k; const g = altC.getContext('2d'); g.clearRect(0, 0, 512, 512);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(266, 272, 236, 0, 7); g.fill(); g.fillStyle = '#1e2430'; g.beginPath(); g.arc(256, 256, 236, 0, 7); g.fill(); g.lineWidth = 16; g.strokeStyle = '#ffffff'; g.stroke();
    g.strokeStyle = '#ffffff'; g.fillStyle = '#ffffff'; g.font = P.FONT(40); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let k2 = 0; k2 < 10; k2++) { const a2 = (k2 / 10) * Math.PI * 2 - Math.PI / 2; g.lineWidth = 7; g.beginPath(); g.moveTo(256 + Math.cos(a2) * 190, 256 + Math.sin(a2) * 190); g.lineTo(256 + Math.cos(a2) * 222, 256 + Math.sin(a2) * 222); g.stroke(); g.fillText(String(k2), 256 + Math.cos(a2) * 158, 256 + Math.sin(a2) * 158); }
    g.font = P.FONT(30); g.fillStyle = '#ffd23f'; g.fillText('ALTITUDE', 256, 176);
    g.fillStyle = '#ffd23f'; g.fillRect(146, 300, 220, 62); g.fillStyle = '#1e2430'; g.font = P.FONT(46); g.fillText(Math.round(ft).toLocaleString('en-US'), 256, 333);
    g.fillStyle = '#ffffff'; g.font = P.FONT(28); g.fillText('FEET', 256, 392);
    const a3_ = (ft / 1000) * (Math.PI * 2 / 10) - Math.PI / 2; g.strokeStyle = '#ff3b4e'; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + Math.cos(a3_) * 176, 256 + Math.sin(a3_) * 176); g.stroke(); g.fillStyle = '#ff3b4e'; g.beginPath(); g.arc(256, 256, 18, 0, 7); g.fill();
    altT.needsUpdate = true; };
  drawAlt(0);
  const alti = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: altT, transparent: true, depthWrite: false, toneMapped: false })); alti.renderOrder = 6; noOcclude(alti); alti.visible = false; B.add(alti);
  const tag300 = makeTag('~300', 9, { bg: '#3a86ff', px: 160, sub: 'WEATHER BALLOONS' }); B.add(tag300);
  const tag2011 = makeTag('2011', 7, { bg: '#ff8a2a', px: 190 }); B.add(tag2011);

  // =====================================================================================================================
  // state as a function of time
  const liftOff = (t) => ramp(t, 29.95, J7);                          // n6 lift-off progress
  const riseB = (t) => (t < 43.85 ? 0 : 900 * Math.pow(ramp(t, 43.85, 46.2), 2.1));  // n8 altitude (m)
  function rigAt(t, c) {
    // where the house group is (A-local) and how it sways: { pos, sway, onScale }
    if (c !== undefined) { const lift = c <= 0 ? 0 : 2.2 * smooth(ramp(c, 0.15, 4.6)) + 0.08 * Math.sin(c * 9) * ramp(c, 0, 0.5) * (1 - ramp(c, 4, 5)); return { pos: v3(0, lift, 0), sway: c > 0 ? 0.02 * Math.sin(c * 2.2) * smooth(ramp(c, 0.5, 2)) : 0, onScale: false }; }
    const hop = t > 13.5 && t < 14.12 ? Math.sin(Math.PI * ramp(t, 13.5, 14.12)) * 3.2 : 0;
    const onScale = t >= 13.82 && t < J7, base = onScale ? SCH : t >= 13.5 && t < 13.82 ? SCH * smooth(ramp(t, 13.5, 13.8)) : 0;
    const u = liftOff(t), e = 1 - Math.pow(1 - u, 2), d = Math.pow(u, 1.6);
    const gust = smooth(ramp(t, 32.3, 33.4));
    const pos = v3(38 * d + 6 * gust, base + hop + 46 * e, 50 * d + 4 * gust);
    const sway = t > 29.95 ? 0.05 * Math.sin((t - 29.95) * 2.4) + 0.12 * Math.sin((t - 32.3) * 3.1) * gust * (1 - ramp(t, 33.8, 34.6) * 0.5) : 0;
    return { pos, sway, onScale };
  }
  const cloudScale = (t) => (t < 15.75 ? 0 : t < 18.6 ? Math.max(0.015, smoother(ramp(t, 15.75, 18.6))) : 1);
  const xrayAt = (t) => (t < 10.8 ? 0 : t < 15.0 ? smooth(ramp(t, 10.8, 11.3)) : 1 - smooth(ramp(t, 15.0, 15.45)));
  const _wp = (o) => o.getWorldPosition(v3());
  const scr = (cam, nx, ny, d) => cam.position.clone().add(v3(nx, ny, 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(d));
  const billboard = (m, cam, p, s = 1, roll = true) => { m.visible = s > 0.002 && !window.__noTags; m.position.copy(p).sub(m.parent.getWorldPosition(v3())); m.scale.setScalar(Math.max(0.0001, s)); if (roll) m.quaternion.copy(cam.quaternion); else { m.rotation.set(0, Math.atan2(cam.position.x - p.x, cam.position.z - p.z), 0); } };
  const hideAll = () => {
    for (const k in H) H[k].root.visible = false;
    [tag10g, tagBricks, tagRoof, tagFridge, tagBath, tagCount, tag20, tag19, tape, red, puff, alti, tag300, tag2011, ...poppers].forEach((o) => { o.visible = false; });
  };

  function updA(t, cam, c) {
    const loop = c !== undefined;
    const rig = rigAt(t, c);
    HG.position.copy(rig.pos); HP.rotation.set(0, 0, rig.sway);
    scale.visible = !loop && t >= 13.3 && t < J7 + 1;
    if (scale.visible) { scale.position.y = t < 13.82 ? -SCH - 0.2 + (SCH + 0.2) * smooth(ramp(t, 13.3, 13.75)) : 0; }
    HG.updateMatrixWorld(true); scale.updateMatrixWorld(true);
    hole.visible = loop || t >= 29.95;
    party.visible = loop;
    // the cloud
    const sc = loop ? 1 : cloudScale(t);
    cloudRoot.visible = sc > 0.001; cloudRoot.scale.setScalar(Math.max(0.001, sc));
    strings.visible = sc > 0.001; if (strings.visible) setStrings(sc, rig.sway);
    streamIM.visible = !loop && t > 15.5 && t < 19.0; if (streamIM.visible) setStream(t, sc);
    // the x-ray
    const xr = loop ? 0 : xrayAt(t);
    house.inside.visible = xr > 0.01;
    const flash = (t0) => (t > t0 ? Math.exp(-(t - t0) / 0.35) * smooth(ramp(t, t0, t0 + 0.06)) : 0);
    const fb = flash(11.4), fr = flash(12.32);
    house.wallMats.forEach((m) => { const tr = xr > 0.01; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = 1 - 0.82 * xr; m.depthWrite = !tr; m.color.set('#ffffff').lerp(new THREE.Color('#9fe8ff'), xr); m.emissive.set('#3ad0ff').multiplyScalar(0.55 * xr).add(new THREE.Color('#ff7a2a').multiplyScalar(1.2 * fb)); });
    { const m = house.roofM, tr = xr > 0.01; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = 1 - 0.72 * xr; m.depthWrite = !tr; m.emissive.set('#ff5a3a').multiplyScalar(1.3 * fr).add(new THREE.Color('#3ad0ff').multiplyScalar(0.3 * xr)); }
    house.fridge.scale.setScalar(1 + 0.25 * Math.sin(Math.PI * clamp((t - 12.58) / 0.3, 0, 1)));
    house.bath.scale.setScalar(1 + 0.25 * Math.sin(Math.PI * clamp((t - 13.04) / 0.3, 0, 1)));
    // readout
    if (scale.visible) { const up = ramp(t, 14.05, 14.5), down = smooth(ramp(t, 16.0, 18.6)); const v = t < 14.05 ? 0 : Math.round(100 * smooth(up) * (1 - down)); drawReadout(t >= 29.95 ? '0 TONNES' : (t < 14.05 ? '0' : '~' + v) + ' TONNES'); }
    // dust when the house lands on the scale
    { const u = t - 14.08; dust.visible = !loop && u > 0 && u < 1.6; if (dust.visible) { DU.forEach((d, i) => { const r = 7.4 + d.v * (1 - Math.exp(-u * 2.5)); _M.compose(_P.set(d.d.x * r, 0.6 + u * 0.5, d.d.z * r + 0.4), _Q.identity(), _S.setScalar(d.s * (0.4 + u) * (1 - u / 1.6))); dust.setMatrixAt(i, _M); }); dust.instanceMatrix.needsUpdate = true; } }
    // dirt clumps (hook)
    clumps.visible = loop && c > 0;
    if (clumps.visible) { DC.forEach((d, i) => { const u = c - d.t0; const y0 = rig.pos.y + 0.05; const y = u < 0 ? y0 : Math.max(0.1, y0 - 4.9 * u * u); _M.compose(_P.set(d.x, u < 0 ? (y0 > 0.3 ? y0 : -5) : y, d.z), _Q.setFromEuler(_E.set(u * 3, u * 2, 0)), _S.setScalar(d.s * (y0 > 0.3 ? 1 : 0.0001))); clumps.setMatrixAt(i, _M); }); clumps.instanceMatrix.needsUpdate = true; }
    // confetti (end + hook)
    confetti.visible = loop; if (loop) setConfetti(c);
    // birds (n6)
    { const u0 = t - 33.25; birds.visible = !loop && t > 29 && t < J7; if (birds.visible) { BI.forEach((b, i) => { const u = u0 - b.d; const p = u < 0 ? b.p : b.p.clone().addScaledVector(b.v, u).add(v3(0, 1.5 * u * u, 0)); const flap = u < 0 ? 0.1 : Math.sin(t * 26 + b.ph) * 0.9; _M.compose(p, _Q.setFromEuler(_E.set(0, Math.atan2(b.v.x, b.v.z), flap)), _S.setScalar(u < 0 ? 0.9 : 1.1)); birds.setMatrixAt(i, _M); }); birds.instanceMatrix.needsUpdate = true; } }
    // the wheel spins uselessly
    house.wheel.rotation.z = t > 30.6 && !loop ? (t - 30.6) * 2.4 + 0.9 * Math.sin((t - 30.6) * 5) : 0;
    // ---------------------------------------------------------------- people
    const focus = [], fc = (name, p, root, a, b, need) => { if ((loop ? c : t) >= a && (loop ? c : t) < b) focus.push([name, p, root || null, need]); };
    beard.visible = false; jaw.visible = false; pileIM.visible = false; pages.forEach((p) => { p.visible = false; }); cal.visible = !loop && t >= J5;
    if (H.you.root.parent !== scene) scene.add(H.you.root);
    if (loop) {
      // the party: you + friends on the front lawn; everyone looks up as the house tears loose
      const up = c > 0.2, cam0 = cam.position;
      const lookUp = a3(0, 30, 0);
      const pop2 = c > -0.95 && c < -0.6 ? smooth(ramp(c, -0.95, -0.82)) : c >= -0.6 ? 1 : 0;
      const Hy = pose('you', 300 + c, { pos: a3(0.9, 0, 8.6), yaw: Math.PI + 0.25, expr: EX([[-9, 'grin'], [0.1, 'shock'], [1.4, 'grin']], c), look: up ? lookUp : c > -1.2 ? a3(0.9, 3, 4) : a3(2.6, 1.2, 7.6), tilt: 0,
        arms: { R: { target: a3(0.9 - 0.1, 1.45 + 0.5 * pop2 + (up ? 0.5 : 0), 8.25), grip: 0.85 }, L: { fk: up ? [2.6, 0.4, 0.3] : [0.3, 0.15, 0.6], grip: up ? 0.1 : 0.3, spread: up ? 1 : 0 } } });
      poppers[1].visible = true; poppers[1].position.copy(handPos(Hy, 'R', [0, -0.06, 0.03])); poppers[1].rotation.set(-0.5 - 0.6 * pop2, 0.25, 0);
      const kidPop = c > -3.8 ? 1 : 0;
      const Hk = pose('kid', 300 + c, { pos: a3(4.3, 0, 8.7), yaw: Math.PI - 0.3, expr: EX([[-9, 'grin'], [0.2, 'shock']], c), look: up ? lookUp : cam0,
        arms: { R: { target: a3(4.25, 1.05 + 0.25 * kidPop, 8.35), grip: 0.85 }, L: { fk: [0.4, 0.2, 0.6], grip: 0.3 } } });
      poppers[0].visible = true; poppers[0].position.copy(handPos(Hk, 'R', [0, -0.06, 0.03])); poppers[0].rotation.set(-0.3 - 0.4 * kidPop, -0.3, 0);
      pose('wA', 300 + c, { pos: a3(2.0, 0, 6.6), yaw: 0.4, expr: EX([[-9, 'smile'], [-3.5, 'grin'], [0.2, 'shock']], c), look: up ? lookUp : a3(4.3, 1.2, 8.7), arms: { L: { fk: up ? [2.4, 0.3, 0.4] : [0.2, 0.1, 0.4], spread: up ? 1 : 0 }, R: { fk: up ? [2.4, 0.3, 0.4] : [0.6, 0.1, 1.2], grip: 0.5, spread: up ? 1 : 0 } } });
      pose('mA', 300 + c, { pos: a3(3.9, 0, 6.5), yaw: -0.5, expr: EX([[-9, 'grin'], [0.25, 'shock']], c), look: up ? lookUp : a3(2.6, 1.0, 7.6), arms: { L: { fk: [0.3, 0.1, 0.5] }, R: { fk: up ? [2.0, 0.2, 0.6] : [0.5, 0.1, 1.3], grip: 0.6 } } });
      pose('wB', 300 + c, { pos: a3(-1.0, 0, 7.4), yaw: 0.9, expr: EX([[-9, 'smile'], [0.2, 'shock']], c), look: up ? lookUp : a3(0.9, 1.6, 8.6), arms: { L: { fk: [0.2, 0.1, 0.4] }, R: { fk: up ? [2.4, 0.2, 0.4] : [0.2, 0.1, 0.4], spread: up ? 1 : 0 } } });
      fc('house', HG.localToWorld(v3(0, 4.5, 3.5)), house.g, -0.5, 3.0);
      fc('party', headOf('you'), H.you.root, -4.9, -4.2); fc('kid popper', poppers[0].position.clone(), poppers[0], -3.9, -3.6);
      fc('cloud', HG.localToWorld(v3(0, CY - 27, 0)), cloud.grp, -0.3, 4.0);
      fc('strings', HG.localToWorld(v3(0, 24, 0)), null, 3.6, 5.6);
      return { focus };
    }
    if (t < 10.58) {
      // n1: one balloon lifts two sheets of paper
      const rel = ramp(t, 8.32, 10.6), fly = rel > 0;
      const handT = a3(4.35, 1.42, 9.05);
      const rise = 1.6 * Math.pow(rel, 1.25) * 2.6;
      const flyP = handT.clone().add(v3(0.05 * Math.sin(t * 2), 1.15 + 0.15 + rise, 0.08 * Math.sin(t * 1.4)));
      const Hy = pose('you', t, { pos: a3(4.6, 0, 8.6), yaw: 0.15, expr: EX([[0, 'smile'], [8.3, 'grin'], [9.4, 'proud']], t), look: fly ? flyP : cam.position,
        arms: { R: { target: fly ? handT.clone().add(v3(0.4, 0.3, 0.2)) : handT, grip: fly ? 0.1 : 0.75, spread: fly ? 0.8 : 0 }, L: { fk: [0.3, 0.15, 0.8], grip: 0.3 } } });
      const hp = handPos(Hy, 'R', [0, -0.07, 0.02]);
      red.visible = true;
      red.position.copy(fly ? flyP : hp.clone().add(v3(0, 1.15 + 0.15, 0)));
      red.rotation.set(0.05 * Math.sin(t * 1.8), 0, 0.06 * Math.sin(t * 1.3));
      paper.rotation.y = fly ? t * 1.2 : 0.3;
      billboard(tag10g, cam, red.position.clone().add(v3(0.55, -0.85, 0.1)), pop(t, 8.4, 0.3) * (t < 10.5 ? 1 : 0));
      fc('balloon', red.position.clone(), red, 6.6, 10.45);
      fc('paper', red.localToWorld(v3(0, -1.3, 0)), red, 8.0, 10.45);
      fc('you', headOf('you'), H.you.root, 6.6, 8.3);
    } else if (t < J5) {
      // n2..n4: the x-ray, the scale, the cloud, the tower
      const tags = [[tagBricks, house.g.localToWorld(v3(-2.2, F0 + 5.3, HD / 2 + 2.6)), 11.4], [tagRoof, house.g.localToWorld(v3(1.9, RIDGE + 0.6, HD / 2 + 1.2)), 12.32], [tagFridge, house.g.localToWorld(v3(-2.2, F0 + 2.9, HD / 2 + 2.8)), 12.58], [tagBath, house.g.localToWorld(v3(2.1, F0 + 4.2, HD / 2 + 2.6)), 13.04]];
      tags.forEach(([m, p, t0]) => billboard(m, cam, p, pop(t, t0, 0.25) * (1 - smooth(ramp(t, 13.62, 13.85)))));
      const cs = cloudScale(t);
      if (t > 15.9 && t < 19.4) { const n = Math.round(cs * 1e7); tagCount.userData.draw(n.toLocaleString('en-US'), { bg: '#8338ec', px: 170, sub: 'BALLOONS' }); billboard(tagCount, cam, scr(cam, 0, 0.27, 40), pop(t, 15.95, 0.3) * (1 - smooth(ramp(t, 19.1, 19.4)))); }
      // the 75 m tape and the tower tag (n4)
      const cc = HG.localToWorld(v3(0, CY, 0)), toCam = cam.position.clone().sub(cc).setY(0).normalize();
      if (t > 20.5) { const drop = smooth(ramp(t, 20.62, 21.0)); const front = cc.clone().addScaledVector(toCam, 40); front.y += 70 * (1 - drop); const dd = cam.position.distanceTo(front), d0 = cam.position.distanceTo(cc); tape.visible = true; tape.position.copy(front); tape.scale.setScalar(Math.max(0.001, dd / d0)); tape.rotation.set(0, Math.atan2(toCam.x, toCam.z), 0); tape.children[1].quaternion.identity(); }
      billboard(tag20, cam, TW.clone().add(v3(0, 78, 0)), pop(t, 23.25, 0.3));
      fc('house', house.g.localToWorld(v3(0, 4.5, 3.5)), house.g, 10.9, 15.4);
      fc('fridge', _wp(house.fridge).add(v3(0, 1, 0)), house.fridge, 12.6, 13.0);
      fc('bathtub', _wp(house.bath), house.bath, 13.1, 13.5);
      fc('readout', _wp(readout), readout, 14.1, 14.85);
      fc('cloud', HG.localToWorld(v3(0, CY - 14 + 14 * cs, 0)), cloud.grp, 17.6, 20.6);
      fc('tape', tape.position.clone(), tape, 21.0, 22.7);
      fc('tower top', TW.clone().add(v3(0, 60, 0)), tower, 22.8, 24.5);
      fc('cloud side', HG.localToWorld(v3(-38, CY, 0)), cloud.grp, 21.0, 24.5);
    } else if (t < J7) {
      // n5 + n6: on the porch of the house, then the flight. You live inside the house group (you move with it).
      HP.add(H.you.root);
      const L = (x, y, z) => v3(x, y, z).sub(ANCH);  // house-local -> HP-local
      const stand = smooth(ramp(t, 30.0, 30.95));
      const benchP = L(-1.75, DECK, HD / 2 + 0.55), wheelP = L(2.6, DECK, HD / 2 + 1.42);
      const blow = t < 29.2;
      const pos = benchP.clone().lerp(wheelP, stand);
      const wheelW = (dx, dy) => house.g.localToWorld(v3(2.6 + dx, DECK + 1.25 + dy, HD / 2 + 0.95));
      const crank = (t - 30.6) * 2.4;
      if (blow) pose('you', t, { pos, yaw: 0.0, nod: -0.1 }, 0.45);  // place the head first, so the hands find it this frame
      const Hy = pose('you', t, { pos, yaw: 0.0, walk: stand > 0.02 && stand < 0.98 ? 1 : 0, phase: stand * 1.5,
        expr: EX([[0, 'neutral'], [26.4, 'worried'], [27.7, 'shock'], [28.4, 'sad'], [29.95, 'shock'], [31.0, 'worried'], [32.4, 'shock']], t),
        look: blow ? cam.position : t < 31.6 ? HG.localToWorld(v3(0, CY - 20, 0)) : cam.position, nod: blow ? -0.1 : 0,
        arms: blow ? { R: { target: headOf('you').add(v3(0.03, -0.1, 0.12)), grip: 0.7 }, L: { target: headOf('you').add(v3(-0.03, -0.1, 0.12)), grip: 0.7 } }
          : stand < 0.6 ? { L: { fk: [0.4, 0.3, 0.6], grip: 0.3 }, R: { fk: [0.4, 0.3, 0.6], grip: 0.3 } }
            : { R: { target: wheelW(Math.cos(crank) * 0.45, Math.sin(crank) * 0.45), grip: 0.8 }, L: { target: wheelW(-Math.cos(crank) * 0.45, -Math.sin(crank) * 0.45), grip: 0.8 } } }, stand < 0.05 ? 0.45 : 0);
      // the beard grows for 19 years and stays
      const bg = smooth(ramp(t, 25.2, 28.0)); jaw.visible = t > 25.5; beard.visible = bg > 0.04; beard.scale.y = 0.02 + 0.42 * bg;
      // blowing up balloon after balloon (n5)
      if (blow) {
        const k = (t - 24.7) * 1.25, f = k - Math.floor(k);
        puff.visible = true; const hp = headOf('you'); const fwd = v3(0, 0, 1).applyQuaternion(Hy.head.getWorldQuaternion(new THREE.Quaternion()));
        const s = 0.05 + 0.26 * smooth(f / 0.85); puff.scale.setScalar(s); puff.position.copy(hp).addScaledVector(fwd, 0.14 + s * 1.05).add(v3(0, -0.06, 0)); puff.material.color.set(PAL[Math.floor(k) % PAL.length]);
      }
      pileIM.visible = true; const nPile = t < 24.7 ? 1 : Math.min(24, 1 + Math.floor((t - 24.7) * 1.25 * 1.6));
      PI.forEach((p, i) => { _M.compose(p, _Q.identity(), _S.setScalar(i < nPile ? 0.3 : 0.0001)); pileIM.setMatrixAt(i, _M); }); pileIM.instanceMatrix.needsUpdate = true;
      // the calendar flips through 19 years
      const yr = 2026 + Math.floor(19 * smooth(ramp(t, 25.6, 27.75))); drawCal(yr);
      pages.forEach((pg, i) => { const t0 = 25.6 + i * 0.22, u = t - t0; if (u < 0 || u > 1.4 || t > 28.4) return; pg.visible = true; const base = v3(-3.2, DECK + 1.3, HD / 2 + 1.22).sub(ANCH); pg.position.copy(base).add(v3(-0.3 - u * 1.4, u * 1.2 - u * u * 0.8, u * 1.4)); pg.rotation.set(u * 3, -0.35 + u * 4, u * 2); });
      billboard(tag19, cam, scr(cam, 0.08, 0.22, 4), pop(t, 27.68, 0.3) * (1 - smooth(ramp(t, 28.9, 29.2))));
      fc('you', headOf('you'), H.you.root, 24.9, 29.6);
      fc('calendar', _wp(cal).add(v3(0, 1.3, 0)), cal, 26.4, 27.9);
      fc('house', house.g.localToWorld(v3(0, 4.5, 3.5)), house.g, 30.2, 31.3);
      fc('wheel', _wp(house.wheel), house.wheel, 31.5, 32.3);
      fc('spire', SPIRE.clone(), church, 33.2, 34.3);
    }
    return { focus };
  }

  function updB(t, cam) {
    const y = riseB(t);
    BH.position.set(0, y, 0); BH.updateMatrixWorld(true);
    const released = t > 43.85;
    // ropes: house corners -> stakes (they drop when released)
    const rp = ropeGeo.attributes.position;
    CORN.forEach((cn, i) => { const a2 = cn.clone().add(v3(0, y, 0)); const s = STAKES[i]; const b2 = released ? a2.clone().lerp(s, 0.25).setY(Math.max(0, y - 0.5)) : s.clone().add(v3(0, 0.25, 0)); rp.setXYZ(i * 2, a2.x, a2.y, a2.z); rp.setXYZ(i * 2 + 1, b2.x, b2.y, b2.z); });
    rp.needsUpdate = true; ropes.visible = !released || y < 30;
    const focus = [], fc = (name, p, root, a, b, need) => { if (t >= a && t < b) focus.push([name, p, root || null, need]); };
    // the crew: tying the stakes, holding a line, filming
    const tie = Math.sin(t * 7) * 0.06;
    const Ha = pose('crewA', t, { pos: b3(-3.95, 0, 3.75), yaw: 2.4, expr: EX([[0, 'smile'], [43.9, 'shock']], t), look: released ? b3(0, y + 4, 0) : b3(-3.6, 0.3, 3.2), nod: released ? -0.4 : 0.35,
      arms: released ? { L: { fk: [2.3, 0.3, 0.3], spread: 1 }, R: { fk: [2.3, 0.3, 0.3], spread: 1 } } : { L: { target: b3(-3.62 + tie, 0.32, 3.25), grip: 0.8 }, R: { target: b3(-3.55 - tie, 0.36, 3.15), grip: 0.8 } } });
    if (!released) kneel(Ha);
    pose('crewB', t, { pos: b3(4.4, 0, 3.7), yaw: -2.2, expr: EX([[0, 'proud'], [43.9, 'grin']], t), look: released ? b3(0, y + 4, 0) : b3(0, 18, 0),
      arms: released ? { L: { fk: [2.4, 0.3, 0.3], spread: 1 }, R: { fk: [2.4, 0.3, 0.3], spread: 1 } } : { L: { target: b3(4.1, 1.35, 3.3), grip: 0.85 }, R: { target: b3(4.0, 1.0, 3.25), grip: 0.85 } } });
    pose('crewC', t, { pos: b3(7.0, 0, 10.2), yaw: -2.5, expr: EX([[0, 'neutral'], [43.9, 'grin']], t), look: released ? b3(0, y + 4, 0) : b3(0, 2, 0),
      arms: { R: { target: b3(7.0, 1.5, 9.75), grip: 0.6 }, L: { fk: [0.6, 0.1, 1.1], grip: 0.4 } } });
    tvcam.body.rotation.set(released ? -0.6 * smooth(ramp(t, 43.9, 44.6)) : 0, 0, 0);
    // tags + the altimeter
    billboard(tag2011, cam, scr(cam, 0, 0.3, 22), pop(t, 34.95, 0.3) * (1 - smooth(ramp(t, 37.0, 37.3))));
    billboard(tag300, cam, scr(cam, 0, 0.3, 26), pop(t, 41.27, 0.3) * (1 - smooth(ramp(t, 43.4, 43.7))));
    const ft = 10000 * clamp(y / 372, 0, 1);
    if (t > 43.9) { drawAlt(ft); alti.visible = true; const pp = scr(cam, 0.42, 0.22, 16); alti.position.copy(pp).sub(O.B); alti.quaternion.copy(cam.quaternion); alti.scale.setScalar(3.4 * pop(t, 43.95, 0.3)); }
    fc('crew', headOf('crewA'), H.crewA.root, 36.3, 38.2);
    fc('tiny house', b3(0, 2.0 + y, 2.0), BH, 38.5, 40.3);
    fc('weather balloons', b3(0, 22 + y, 0), BH, 41.3, 43.3);
    fc('rising house', b3(0, 2 + y, 2), BH, 43.9, 46.0);
    fc('altimeter', alti.getWorldPosition(v3()), alti, 44.3, 46.0);
    return { focus };
  }

  // ---------------------------------------------------------------- camera
  // keys [t, pos, look, fov, roll (deg)]; LK in loop time c (the end runs c = -5.09..0, the hook c = 0..6.38)
  const HB = (t) => rigAt(t).pos; // house base (A-local) during the story
  const hb = (t, x, y, z) => HB(t).add(v3(x, y, z));
  const bh = (t, x, y, z) => b3(x, riseB(t) + y, z);
  const LK = [
    // ---- the end: the party on the front lawn, then a pull-back reveal down the street to frame 1
    [-5.09, a3(3.4, 1.9, 17.5), a3(2.0, 1.4, 7.6), 50, 4],
    [-3.9, a3(4.6, 1.7, 16.5), a3(2.6, 1.45, 7.8), 48, 0],
    [-2.7, a3(4.0, 1.6, 17.5), a3(1.4, 2.8, 6.0), 50, -3],
    [-1.5, a3(4.0, 1.6, 26.0), a3(0.6, 9.0, 1.0), 56, 2],
    [-0.6, a3(4.8, 1.6, 44.0), a3(0.0, 19.5, 0), 62, -1],
    // ---- frame 1 (the loop point) and the hook: the house tears loose; rush up the strings into the cloud
    [0.0, a3(5.0, 1.6, 55.0), a3(0.0, 25.0, 0), 64, 0],
    [1.6, a3(4.4, 1.9, 50.0), a3(0.0, 25.5, 0), 63, -2],
    [3.0, a3(3.4, 4.5, 40.0), a3(0.0, 24.0, 0), 62, 2],
    [4.3, a3(2.0, 11.0, 26.0), a3(0.0, 28.0, 0), 64, 6],
    [5.4, a3(0.8, 21.0, 12.0), a3(0.0, 38.0, 0), 70, 14],
    [JH, a3(0.2, 32.0, 3.0), a3(0.0, 52.0, -1), 78, 24],
  ];
  const KEYS = [
    // ---- n1: one balloon
    [JH + 0.01, a3(6.2, 1.75, 13.4), a3(4.6, 1.9, 8.6), 46, -6],
    [7.4, a3(5.6, 1.6, 12.5), a3(4.5, 1.7, 8.6), 44, -1],
    [8.4, a3(5.3, 1.55, 12.6), a3(4.4, 1.9, 8.7), 46, 2],
    [9.4, a3(5.7, 1.4, 12.8), a3(4.4, 2.9, 8.8), 46, -2],
    [10.3, a3(6.2, 1.5, 13.4), a3(4.4, 4.8, 8.8), 48, 0],
    // ---- n2: whip to the house, the x-ray, the scale
    [10.75, a3(9.0, 3.4, 24.0), a3(1.0, 4.4, 2.0), 52, 6],
    [11.6, a3(6.0, 4.4, 25.5), a3(-0.4, 4.6, 1.5), 50, 2],
    [12.6, a3(3.0, 4.8, 25.0), a3(0.2, 4.8, 1.0), 50, -2],
    [13.6, a3(1.4, 2.6, 18.0), a3(0.0, 4.0, 2.0), 54, 0],
    [14.3, a3(1.2, 1.6, 21.0), a3(0.0, 2.4, 2.0), 56, 2],
    [15.2, a3(2.5, 2.4, 19.0), a3(0.0, 4.2, 1.5), 56, 0],
    // ---- n3: the cloud pours out of the windows
    [16.3, a3(10.0, 8.0, 34.0), a3(0.0, 12, 0), 56, -3],
    [17.4, a3(22.0, 18.0, 56.0), a3(0.0, 30, 0), 58, 2],
    [18.6, a3(38.0, 32.0, 88.0), a3(0.0, 44, 0), 58, 0],
    // ---- n4: up beside the cloud; the 75 m tape; the tower
    [19.8, a3(52.0, 48.0, 120.0), a3(-6, 54, 0), 56, -2],
    [21.0, a3(58.0, 58.0, 150.0), a3(-12, 60, -6), 54, 2],
    [22.4, a3(62.0, 60.0, 190.0), a3(-30, 52, -18), 54, 0],
    [23.6, a3(58.0, 58.0, 205.0), a3(-36, 50, -22), 56, -2],
    [J5 - 0.01, a3(55.0, 56.0, 212.0), a3(-38, 50, -22), 57, 0],
    // ---- n5: on the porch for 19 years (you on the bench, the calendar on your right)
    [J5 + 0.01, (t) => hb(t, 0.9, DECK + 1.35, HD / 2 + 1.9), (t) => hb(t, -1.75, DECK + 1.15, HD / 2 + 0.5), 42, 5],
    [25.8, (t) => hb(t, 0.6, DECK + 1.25, HD / 2 + 1.5), (t) => hb(t, -1.75, DECK + 1.2, HD / 2 + 0.55), 40, 0],
    [26.9, (t) => hb(t, 0.9, DECK + 1.45, HD / 2 + 1.9), (t) => hb(t, -2.4, DECK + 1.35, HD / 2 + 0.8), 46, -3],
    [27.9, (t) => hb(t, 1.0, DECK + 1.6, HD / 2 + 2.0), (t) => hb(t, -2.5, DECK + 1.6, HD / 2 + 0.9), 48, 0],
    [28.9, (t) => hb(t, 0.3, DECK + 1.3, HD / 2 + 1.8), (t) => hb(t, -1.75, DECK + 1.25, HD / 2 + 0.6), 42, 2],
    // ---- n6: lift-off, walk to the wheel, it can't steer, the gust, past the church spire
    [29.45, (t) => hb(t, 0.6, DECK + 1.5, HD / 2 + 3.6), (t) => hb(t, -1.75, DECK + 1.25, HD / 2 + 0.5), 44, 0],
    [30.1, (t) => hb(t, 0.4, DECK + 1.9, HD / 2 + 7.0), (t) => hb(t, -0.6, DECK + 1.6, HD / 2), 50, -2],
    [30.9, (t) => hb(t, 10.0, -7.0, HD / 2 + 22.0), (t) => hb(t, 0.5, 5.0, 0), 56, 4],
    [31.6, (t) => hb(t, 3.0, DECK + 1.4, HD / 2 + 5.4), (t) => hb(t, 2.4, DECK + 1.55, HD / 2 + 1.3), 46, -3],
    [32.3, (t) => hb(t, 2.8, DECK + 1.6, HD / 2 + 5.0), (t) => hb(t, 2.4, DECK + 1.2, HD / 2 + 1.3), 46, 2],
    [33.0, a3(4.0, 30.0, 92.0), (t) => hb(t, 1.0, 2.0, 2.0), 50, -4],
    [33.8, a3(2.0, 28.0, 100.0), (t) => SPIRE.clone().lerp(HB(t).add(v3(0, 4, 0)), 0.5), 56, 3],
    [J7 - 0.01, a3(1.0, 27.5, 104.0), (t) => SPIRE.clone().lerp(HB(t).add(v3(0, 4, 0)), 0.5), 58, 0],
    // ---- n7: the 2011 desert airfield
    [J7 + 0.01, b3(46, 30, 66), b3(0, 6, 0), 52, 6],
    [35.8, b3(22, 10, 34), b3(-1, 3, 2), 50, -2],
    [36.6, b3(3.5, 2.6, 12.5), b3(-2.8, 1.0, 3.8), 46, 2],
    [37.7, b3(-0.8, 2.0, 10.0), b3(-3.4, 0.8, 3.8), 42, -2],
    [38.8, b3(6.5, 2.3, 13.5), b3(0, 2.4, 1.0), 48, 3],
    [39.9, b3(10.0, 2.0, 16.0), b3(0, 2.8, 0), 52, 0],
    // ---- n8: 300 weather balloons; up to 10,000 ft
    [41.0, b3(13.0, 2.5, 21.0), b3(0, 11, 0), 62, -3],
    [42.2, b3(15.0, 4.0, 25.0), b3(0, 16, 0), 62, 2],
    [43.4, b3(14.0, 1.6, 24.0), b3(0, 7, 0), 60, 0],
    [44.2, (t) => bh(t, 13.0, -2.5, 21.0), (t) => bh(t, 0, 1.5, 0), 60, -3],
    [45.1, (t) => bh(t, 12.0, -6.0, 19.0), (t) => bh(t, 0, -0.5, 0), 58, 3],
    [J9 - 0.01, (t) => bh(t, 11.0, -6.5, 17.0), (t) => bh(t, 0, 0.0, 0), 58, 0],
  ];
  const val = (x, t) => (typeof x === 'function' ? x(t) : x);
  function segKeys(t) {
    let lo = -1, hi = 1e9;
    for (const j of SJ) { if (t < j.t) hi = Math.min(hi, j.t); else lo = Math.max(lo, j.t); }
    return KEYS.filter((k) => k[0] >= lo && k[0] < hi);
  }
  const D2R = Math.PI / 180;
  function herm(keys, t, idx) {
    const n = keys.length, V3 = (a) => v3(a[0], a[1], a[2]);
    if (t <= keys[0][0]) return V3(keys[0][idx]);
    if (t >= keys[n - 1][0]) return V3(keys[n - 1][idx]);
    let i = 0; while (keys[i + 1][0] < t) i++;
    const seg = (j) => V3(keys[j + 1][idx]).sub(V3(keys[j][idx])).divideScalar(keys[j + 1][0] - keys[j][0]);
    const tan = (j) => {
      if (j === 0 || j === n - 1) return v3();
      const a2 = seg(j - 1), b2 = seg(j);
      const m = V3(keys[j + 1][idx]).sub(V3(keys[j - 1][idx])).divideScalar(keys[j + 1][0] - keys[j - 1][0]);
      const lim = 1.6 * Math.min(a2.length(), b2.length());
      if (a2.dot(b2) <= 0) return v3();
      return m.length() > lim ? m.setLength(lim) : m;
    };
    const t0 = keys[i][0], t1 = keys[i + 1][0], dt = t1 - t0;
    const p0 = V3(keys[i][idx]), p1 = V3(keys[i + 1][idx]);
    const m0 = tan(i).multiplyScalar(dt), m1 = tan(i + 1).multiplyScalar(dt);
    const u = (t - t0) / dt, u2 = u * u, u3 = u2 * u;
    return p0.multiplyScalar(2 * u3 - 3 * u2 + 1).add(m0.multiplyScalar(u3 - 2 * u2 + u)).add(p1.multiplyScalar(-2 * u3 + 3 * u2)).add(m1.multiplyScalar(u3 - u2));
  }
  function camKeys(list, t) {
    const ev = list.map((k) => { const p = val(k[1], t), l = val(k[2], t); return [k[0], [p.x, p.y, p.z], [l.x, l.y, l.z], [k[3], k[4] || 0, 0]]; });
    const fr = herm(ev, t, 3);
    return { pos: herm(ev, t, 1), look: herm(ev, t, 2), fov: fr.x, roll: fr.y * D2R };
  }
  // energy: a quick zoom punch (fov -8 %) on each hit
  const HITS = [8.4, 11.4, 12.32, 12.58, 13.04, 14.08, 17.29, 20.67, 23.31, 26.18, 27.7, 29.97, 31.77, 33.51, 34.91, 36.13, 38.63, 41.27, 43.91, 45.41];
  const LHITS = [-3.55, -0.81, 0.2, 2.06];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  function camRaw(t) {
    const m = mode(t);
    if (m === 'story') { const c = camKeys(segKeys(t), t); c.fov *= 1 - 0.08 * punch(t, HITS); return c; }
    const lc = m === 'hook' ? t : t - DUR; const c = camKeys(LK, lc); c.fov *= 1 - 0.08 * punch(lc, LHITS); return c;
  }

  function update(t, camera) {
    const m = mode(t), S = m === 'story' && t >= J7 && t < J9 ? 'B' : 'A';
    for (const k in SETS) SETS[k].visible = k === S;
    scene.fog = FOG[S];
    hideAll();
    camera.updateMatrixWorld(true);
    const r = S === 'B' ? updB(t, camera) : updA(t, camera, m === 'story' ? undefined : m === 'hook' ? t : t - DUR);
    // the A sun's shadow follows the house
    if (S === 'A') { const c0 = HG.getWorldPosition(v3()); A_sun.target.position.copy(c0); A_sun.position.copy(c0).addScaledVector(A_sunDir, 140); }
    else { const c0 = BH.getWorldPosition(v3()).sub(O.B); B_sun.target.position.copy(c0); B_sun.position.copy(c0).addScaledVector(B_sunDir, 130); B_dome.position.set(0, c0.y, 0); }
    return { subjects: [], focus: r.focus };
  }

  scene.updateMatrixWorld(true);
  const setOf = (t) => (mode(t) === 'story' && t >= J7 && t < J9 ? 'B' : 'A');
  return {
    scene, camRaw, update,
    exposure: (t) => (setOf(t) === 'B' ? 1.0 : 0.95),
    bloom: [0.9, 0.3, 0.45], vignette: 0.26,
    title: { lines: ['HOW MANY BALLOONS', 'TO LIFT A HOUSE?'], hi: ['BALLOONS', 'HOUSE?'], hold: 1.9, out: 0.4 },
    hilite: new Set(['10', 'MILLION', 'BALLOONS', 'HOUSE', 'TRIED', 'ONE', 'BALLOON', 'GRAMS', 'PAPER', 'BRICKS', 'ROOF', 'FRIDGE', 'BATHTUB', '100', 'TONNES', '75', 'METRES', '20-STOREY', '19', 'YEARS', 'LIFT', 'STEER', 'WIND', '2011', 'TV', 'CREW', 'TINY', 'SUPER-LIGHT', '300', 'WEATHER', '10,000', 'FEET', 'FLY', 'PARTY']),
    grade: (t) => (setOf(t) === 'B' ? { sat: 1.18, con: 1.06, gain: [1.04, 0.99, 0.97] } : { sat: 1.2, con: 1.06, gain: [1.02, 1.0, 0.97] }),
  };
}
