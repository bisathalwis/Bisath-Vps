// "What If the Earth Stopped Spinning for One Second?": our own look. Stylised 3D people in vibrant, high-detail 3D sets,
// one flowing camera. Episode 3 of the "What if?" series: the same made-up homeowner ("you"), house and tiny planet.
// P. the tiny planet (our own design). Your backyard sits on its equator. It spins about the z axis like a wheel
//    (clockwise seen from +z), so the top of the planet moves EAST = +x. When the camera is in the yard it "rides along".
// C. a warm, shallow sea 70 million years ago: a reef of rudist clams (our own stylised design), fish, light shafts
//   0.00 P hook = the loop frame: you, the big red STOP button; press (1.40); you fly east (1.55); 1,670 KM/H; faster than sound
//                                                                                                        -> [white 7.15]
//   7.15 P you're standing still... right? n1 8.88 WRONG: pull out to the spinning planet; ride along with the yard
//  14.68 P n2 STOP: everything flies east (chairs, ball, you, the car); the ocean wave; n3 the wind; the chart
//  25.72 P n4 could that happen? NO: everything drops back; the twist: whip out to space; n5 the Moon, the tidal brake
//                                                                                                        -> [dark 33.0]
//  33.09 C n6 70 million years ago: the reef, 23.5 hours; a clam splits open: one layer = one day     -> [white 40.9]
//  40.90 P the backyard: you hover over the button again; the camera settles into frame 1 (the last frame IS frame 1)
// No logos, no flags, no real people. Everything is a pure function of t.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, lerp, smooth, smoother, ramp, mulberry, std, mesh, noOcclude, clamp } from './core.js';
import { makeHuman, exprAt, PRESETS } from './human.js';
import { makeMailbox, makeLeafyTree, shingleTex, makeCar, PASTELS } from './town.js';
import { makeBush, makeFlowers, normalTex, bumpy } from './nature.js';
import * as P from './props.js';

// ---------------------------------------------------------------- timeline
const JW = 7.15, J1 = 33.0, JE = 40.9;
const SJ = [{ t: JW, kind: 'white' }, { t: J1, kind: 'dark', pre: 0.25, post: 0.3 }, { t: JE, kind: 'white' }];
export const JOINS = [];
const O = { P: v3(0, 0, 0), C: v3(9000, 0, 0) };
const c3 = (x, y, z) => v3(O.C.x + x, y, O.C.z + z);
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
const MINTH = '#8fe3c8', CORAL = '#ff6f61';
const D2R = Math.PI / 180;
const ZA = new THREE.Vector3(0, 0, 1);

// ---------------------------------------------------------------- the tiny planet
const R = 60;
const CY = 58.2, CR = Math.sqrt(R * R - CY * CY);   // the flat cap on top is your backyard
// the spin: theta = the planet's rotation about z. It decreases (clockwise), so the top moves east (+x).
const T_PRESS = 1.40, T_FLY = 1.55;                 // hook: you press the button, the planet stops, you fly east
const T_STOP = 14.7, P1 = 30;                       // n1: a slow, steady turn (a quarter turn from the flash to the stop)
const T_SPIN2 = 27.4, P2 = 11.0;                    // the twist: it spins again (n5)
function theta(t) {
  if (t >= JW && t < T_STOP) return 2 * Math.PI * (T_STOP - t) / P1;
  if (t >= T_SPIN2 && t < JE) return -2 * Math.PI * (t - T_SPIN2) / P2;
  return 0;
}
// the yard's own frame: y = 0 is the lawn
const yw = (x, y, z, t) => v3(x, CY + y, z).applyAxisAngle(ZA, theta(t));
const Y = (x, y, z) => (t) => yw(x, y, z, t);
// the camera "rides along" with the yard (its up = the yard's up) while it's down there
function ride(t) {
  if (t < 9.3) return 1;
  if (t < 10.4) return 1 - smooth(ramp(t, 9.3, 10.4));
  if (t < 12.45) return 0;
  if (t < T_SPIN2) return smooth(ramp(t, 12.45, 13.3));
  if (t < JE) return 0;
  return 1;
}

function sun(g, color, k, box = 24, far = 300) {
  const s = new THREE.DirectionalLight(color, k); s.castShadow = true;
  s.shadow.mapSize.set(4096, 4096); Object.assign(s.shadow.camera, { left: -box, right: box, top: box, bottom: -box, near: 1, far });
  s.shadow.bias = -0.0003; s.shadow.normalBias = 0.02; g.add(s, s.target); return s;
}
// ---------------------------------------------------------------- pop-in tags (billboards: they face the camera)
function pill(g, w, h, r) { g.beginPath(); g.moveTo(r, 0); g.lineTo(w - r, 0); g.quadraticCurveTo(w, 0, w, r); g.lineTo(w, h - r); g.quadraticCurveTo(w, h, w - r, h); g.lineTo(r, h); g.quadraticCurveTo(0, h, 0, h - r); g.lineTo(0, r); g.quadraticCurveTo(0, 0, r, 0); g.closePath(); }
function tagDraw(g, w, h, text, { bg = CORAL, fg = '#ffffff', px = 150, sub = null } = {}) {
  g.clearRect(0, 0, w, h);
  g.save(); g.translate(10, 14); pill(g, w - 20, h - 28, (h - 28) / 2); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fill(); g.restore();
  pill(g, w - 20, h - 28, (h - 28) / 2); g.fillStyle = bg; g.fill(); g.lineWidth = 12; g.strokeStyle = '#ffffff'; g.stroke();
  g.font = P.FONT(px); const tw = g.measureText(text).width; if (tw > w - 110) { px = Math.floor(px * (w - 110) / tw); g.font = P.FONT(px); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg;
  g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,0.25)'; g.strokeText(text, (w - 20) / 2, (h - 28) / 2 + (sub ? -22 : 4)); g.fillText(text, (w - 20) / 2, (h - 28) / 2 + (sub ? -22 : 4));
  if (sub) { g.font = P.FONT(Math.round(px * 0.38), 800); g.fillText(sub, (w - 20) / 2, (h - 28) / 2 + px * 0.5); }
}
function makeTag(text, width, opts = {}, w = 1024, h = 300) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  let key = '';
  const draw = (txt, o = opts) => { const k2 = txt + JSON.stringify(o); if (k2 === key) return; key = k2; tagDraw(c.getContext('2d'), w, h, txt, o); tex.needsUpdate = true; };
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
const grassTex = (base = '#6cc04a', seed = 12) => P.texOf(512, 512, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); const r = mulberry(seed);
  for (let i = 0; i < 14000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '170,230,110' : '40,100,30'},${r() * 0.2})`; g.fillRect(r() * w, r() * h, 2, 4); }
});
const sandTex = () => P.texOf(512, 512, (g, w, h) => {
  g.fillStyle = '#f2d39a'; g.fillRect(0, 0, w, h); const r = mulberry(17);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,244,214' : '190,140,80'},${r() * 0.2})`; g.fillRect(r() * w, r() * h, 2, 2); }
});
const snowTex = () => P.texOf(512, 512, (g, w, h) => {
  g.fillStyle = '#eef4fb'; g.fillRect(0, 0, w, h); const r = mulberry(5);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '150,175,210'},${r() * 0.18})`; g.fillRect(r() * w, r() * h, 3, 3); }
  for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(170,190,225,0.18)'; g.lineWidth = 4 + r() * 8; g.beginPath(); const y = r() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 10); g.stroke(); }
});
const rustTex = () => P.texOf(512, 512, (g, w, h) => {
  g.fillStyle = '#8a4a2a'; g.fillRect(0, 0, w, h); const r = mulberry(33);
  for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, rr = 6 + r() * 40; const gr = g.createRadialGradient(x, y, 0, x, y, rr); const c = ['176,90,40', '110,52,28', '200,120,60', '70,40,30', '120,110,100'][Math.floor(r() * 5)]; gr.addColorStop(0, `rgba(${c},0.55)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '230,140,70' : '40,20,10'},${r() * 0.25})`; g.fillRect(r() * w, r() * h, 2, 2); }
});
const concTex = (seed = 3) => P.texOf(256, 256, (g, w, h) => {
  g.fillStyle = '#b8b4ac'; g.fillRect(0, 0, w, h); const r = mulberry(seed);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '230,226,220' : '80,76,70'},${r() * 0.2})`; g.fillRect(r() * w, r() * h, 2, 2); }
  for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(70,64,58,0.35)'; g.lineWidth = 1.5; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 50; y += (r() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(120,70,40,0.2)'; g.fillRect(r() * w, 0, 3 + r() * 6, h * r()); }
});

// the planet's surface: our own made-up continents (a smooth noise), the same function places the trees
const NDIRS = (() => { const q = mulberry(404), out = []; for (let i = 0; i < 9; i++) { const d = v3(q() * 2 - 1, q() * 2 - 1, q() * 2 - 1).normalize(); out.push([d, 2.2 + q() * 4.5, q() * 6.28, 1 / (1 + i * 0.45)]); } return out; })();
const landF = (x, y, z) => { let f = 0; for (const [d, k, ph, a] of NDIRS) f += a * Math.sin(k * (d.x * x + d.y * y + d.z * z) + ph); return f / 2.4; };
const LAND = 0.12;
// azimuth: 0 = +x, 90 = +z. The cut-away wedge is the quadrant x > 0, z > 0.
function surfaceTex() {
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data;
  const deep = new THREE.Color('#1c5fc8'), shal = new THREE.Color('#38c6e6'), sand = new THREE.Color('#f0d49a'), green = new THREE.Color('#5cc24a'), lime = new THREE.Color('#a6e05a'), hill = new THREE.Color('#3f9a3a'), lawn = new THREE.Color('#6cc04a');
  const col = new THREE.Color();
  for (let py = 0; py < H; py++) {
    const theta = (py + 0.5) / H * Math.PI, lat = Math.PI / 2 - theta, cl = Math.cos(lat), sl = Math.sin(lat);
    for (let px = 0; px < W; px++) {
      const a = -2 * Math.PI * (px + 0.5) / W;        // phi = pi + 2 pi u  ->  azimuth = pi - phi
      const x = cl * Math.cos(a), z = cl * Math.sin(a), y = sl;
      const f = landF(x, y, z), n = 0.5 + 0.5 * Math.sin(x * 40 + Math.sin(z * 31) * 2) * Math.sin(y * 37);
      if (lat > 74 * D2R) col.copy(lawn).lerp(lime, n * 0.25);
      else if (lat < -74 * D2R) col.copy(shal).lerp(new THREE.Color('#7ee8f0'), 0.3 + 0.3 * n);
      else if (f < LAND - 0.12) col.copy(deep).lerp(shal, smooth((f - (LAND - 0.5)) / 0.38) * 0.7 + n * 0.06);
      else if (f < LAND) col.copy(shal).lerp(new THREE.Color('#7ee8f0'), (f - (LAND - 0.12)) / 0.12);
      else if (f < LAND + 0.03) col.copy(sand);
      else col.copy(green).lerp(lime, n * 0.45).lerp(hill, smooth((f - LAND - 0.2) / 0.3) * 0.7);
      const i = (py * W + px) * 4; d[i] = col.r * 255; d[i + 1] = col.g * 255; d[i + 2] = col.b * 255; d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// the cut faces: concentric layers in real proportions, drawn in (s = distance from the axis, y)
function pillAt(g, x, y, w, h, r) { g.save(); g.translate(x, y - h / 2); pill(g, w, h, r); g.restore(); }
// ---------------------------------------------------------------- your house: our own design (mint painted brick, coral roof)
const HW = 9, HD = 7, F0 = 0.5, WH = 6.2, EAVE = F0 + WH, RH = 3.0, RIDGE = EAVE + RH, DECK = 0.6;
function makeMyHouse() {
  const g = new THREE.Group();
  const bt = brickTex(MINTH, '#e6faf2', 4);
  const wm = (rx, ry) => { const t = bt.clone(); t.repeat.set(rx, ry); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, roughness: 0.85 }); };
  const fm = wm(2.8, 1.9), sm = wm(2.2, 1.9), gm = wm(0.31, 0.31);
  const trim = std('#ffffff', { roughness: 0.5 }), coral = std(CORAL, { roughness: 0.6 });
  mesh(g, new THREE.BoxGeometry(HW + 0.3, F0, HD + 0.3), std('#9a8f86', { roughness: 0.95 }), [0, F0 / 2, 0]);
  mesh(g, new THREE.BoxGeometry(HW, WH, 0.25), fm, [0, F0 + WH / 2, HD / 2 - 0.125]);
  mesh(g, new THREE.BoxGeometry(HW, WH, 0.25), fm, [0, F0 + WH / 2, -HD / 2 + 0.125]);
  for (const s of [-1, 1]) mesh(g, new THREE.BoxGeometry(0.25, WH, HD - 0.5), sm, [s * (HW / 2 - 0.125), F0 + WH / 2, 0]);
  for (const s of [-1, 1]) for (const z of [-1, 1]) mesh(g, new THREE.BoxGeometry(0.3, WH, 0.3), trim, [s * HW / 2, F0 + WH / 2, z * HD / 2]);
  mesh(g, new THREE.BoxGeometry(HW + 0.2, 0.22, HD + 0.2), trim, [0, EAVE - 0.05, 0]);
  mesh(g, new THREE.BoxGeometry(HW + 0.1, 0.16, 0.1), trim, [0, F0 + 3.2, HD / 2 + 0.05]);
  const tri = new THREE.Shape(); tri.moveTo(-HD / 2, 0); tri.lineTo(HD / 2, 0); tri.lineTo(0, RH); tri.closePath();
  const pg = new THREE.ExtrudeGeometry(tri, { depth: HW, bevelEnabled: false }); pg.translate(0, 0, -HW / 2); pg.rotateY(Math.PI / 2);
  mesh(g, pg, gm, [0, EAVE, 0]);
  const rt = shingleTex(CORAL, 11); rt.repeat.set(5, 3);
  const roofM = new THREE.MeshStandardMaterial({ color: 0xffffff, map: rt, roughness: 0.8 });
  const a = Math.atan2(RH, HD / 2), Ls = Math.hypot(HD / 2, RH) + 0.75;
  for (const s of [-1, 1]) { const sl = mesh(g, new THREE.BoxGeometry(HW + 1.0, 0.2, Ls), roofM, [0, RIDGE - Math.sin(a) * (Ls / 2 - 0.05) + Math.cos(a) * 0.1, s * (Math.cos(a) * (Ls / 2 - 0.05) + Math.sin(a) * 0.1)]); sl.rotation.x = s * a; }
  mesh(g, new THREE.BoxGeometry(HW + 1.1, 0.22, 0.32), coral, [0, RIDGE + 0.15, 0]);
  const dz = HD / 2 - 0.35;
  mesh(g, new THREE.BoxGeometry(2.4, 1.9, 2.8), fm, [0, EAVE + 0.95, dz - 1.4]);
  const dtri = new THREE.Shape(); dtri.moveTo(-1.45, 0); dtri.lineTo(1.45, 0); dtri.lineTo(0, 1.1); dtri.closePath();
  const dg = new THREE.ExtrudeGeometry(dtri, { depth: 3.2, bevelEnabled: false }); dg.translate(0, 0, -3.2);
  mesh(g, dg, [trim, roofM], [0, EAVE + 1.9, dz + 0.25]);
  const glass = new THREE.MeshStandardMaterial({ color: '#bfe6ff', roughness: 0.06, metalness: 0.35, emissive: '#fff4d8', emissiveIntensity: 0.18 });
  mesh(g, new THREE.CircleGeometry(0.55, 32), glass, [0, EAVE + 0.95, dz + 0.02], { cast: false });
  mesh(g, new THREE.TorusGeometry(0.58, 0.07, 10, 32), trim, [0, EAVE + 0.95, dz + 0.03]);
  const cb = brickTex('#e4573f', '#f6d0c4', 9); cb.repeat.set(0.5, 1.2);
  mesh(g, new THREE.BoxGeometry(1.0, 3.6, 1.0), new THREE.MeshStandardMaterial({ color: 0xffffff, map: cb, roughness: 0.9 }), [2.9, RIDGE - 0.4, -1.7]);
  mesh(g, new THREE.BoxGeometry(1.25, 0.22, 1.25), trim, [2.9, RIDGE + 1.45, -1.7]);
  const win = (x, y, w, h, box) => {
    mesh(g, new THREE.BoxGeometry(w + 0.26, h + 0.26, 0.12), trim, [x, y, HD / 2 + 0.04]);
    mesh(g, new THREE.BoxGeometry(w, h, 0.05), glass, [x, y, HD / 2 + 0.09], { cast: false });
    mesh(g, new THREE.BoxGeometry(0.07, h, 0.08), trim, [x, y, HD / 2 + 0.11]); mesh(g, new THREE.BoxGeometry(w, 0.07, 0.08), trim, [x, y, HD / 2 + 0.11]);
    for (const s of [-1, 1]) mesh(g, new THREE.BoxGeometry(0.42, h + 0.1, 0.06), coral, [x + s * (w / 2 + 0.36), y, HD / 2 + 0.06]);
    if (box) { mesh(g, new THREE.BoxGeometry(w + 0.2, 0.28, 0.34), std('#ffffff'), [x, y - h / 2 - 0.25, HD / 2 + 0.2]); g.add(makeFlowers(16, (r) => [x + (r() - 0.5) * w, HD / 2 + 0.2 + (r() - 0.5) * 0.15], { colors: [0xff4d6d, 0xffd23f, 0xff8c42, 0xffffff, 0xc77dff], size: 0.07, stem: 0.12, seed: Math.round(x * 10 + y) }).translateY(y - h / 2 - 0.12)); }
  };
  win(-2.9, F0 + 1.7, 1.5, 1.6, true); win(2.9, F0 + 1.7, 1.5, 1.6, true);
  win(-2.9, F0 + 4.6, 1.3, 1.5, false); win(0, F0 + 4.6, 1.3, 1.5, false); win(2.9, F0 + 4.6, 1.3, 1.5, false);
  mesh(g, new THREE.BoxGeometry(1.5, 2.6, 0.1), trim, [0, F0 + 1.25, HD / 2 + 0.03]);
  mesh(g, new THREE.BoxGeometry(1.2, 2.35, 0.08), std('#ffc93c', { roughness: 0.45 }), [0, F0 + 1.17, HD / 2 + 0.07]);
  mesh(g, new THREE.CircleGeometry(0.26, 24), glass, [0, F0 + 1.85, HD / 2 + 0.12], { cast: false });
  mesh(g, new THREE.SphereGeometry(0.06, 10, 8), std('#e8c060', { metalness: 0.8, roughness: 0.3 }), [0.42, F0 + 1.1, HD / 2 + 0.14]);
  const pz = HD / 2 + 1.15, wood = std('#f4efe6', { roughness: 0.7 });
  mesh(g, new THREE.BoxGeometry(7.6, 0.2, 2.3), std('#c9a27a', { roughness: 0.8 }), [0, DECK - 0.1, pz]);
  mesh(g, new THREE.BoxGeometry(7.6, DECK - 0.2, 2.3), std('#9a8f86'), [0, (DECK - 0.2) / 2, pz]);
  for (const x of [-3.7, -1.0, 1.0, 3.7]) mesh(g, new THREE.BoxGeometry(0.2, 2.9, 0.2), wood, [x, DECK + 1.45, pz + 1.05]);
  const pr = mesh(g, new THREE.BoxGeometry(8.0, 0.16, 2.7), roofM, [0, DECK + 3.0, pz + 0.1]); pr.rotation.x = 0.16;
  for (const [x0, x1] of [[-3.7, -1.0], [1.0, 3.7]]) {
    mesh(g, new THREE.BoxGeometry(x1 - x0, 0.1, 0.12), wood, [(x0 + x1) / 2, DECK + 0.95, pz + 1.05]);
    for (let x = x0 + 0.2; x < x1 - 0.1; x += 0.22) mesh(g, new THREE.BoxGeometry(0.05, 0.85, 0.05), wood, [x, DECK + 0.45, pz + 1.05], { cast: false });
  }
  for (const s of [-1, 1]) mesh(g, new THREE.BoxGeometry(0.1, 0.95, 2.3), wood, [s * 3.75, DECK + 0.48, pz]);
  for (let k = 0; k < 3; k++) mesh(g, new THREE.BoxGeometry(1.9, 0.2, 0.32), std('#c9a27a'), [0, 0.1 + k * 0.17, pz + 1.3 + (2 - k) * 0.3]);
  const bench = new THREE.Group(); bench.position.set(-1.75, DECK, HD / 2 + 0.45); g.add(bench);
  mesh(bench, new THREE.BoxGeometry(1.3, 0.08, 0.5), std('#ffd23f', { roughness: 0.6 }), [0, 0.45, 0]);
  mesh(bench, new THREE.BoxGeometry(1.3, 0.5, 0.06), std('#ffd23f', { roughness: 0.6 }), [0, 0.75, -0.24]);
  return g;
}


// ---------------------------------------------------------------- new props (our own designs)
function makeButton() {
  // the big red STOP button on a striped post
  const g = new THREE.Group();
  const stripe = P.texOf(256, 64, (c, w, h) => { c.fillStyle = '#ffd23f'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1a1e'; for (let x = -h; x < w + h; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 20, 0); c.lineTo(x + 20 + h, h); c.lineTo(x + h, h); c.fill(); } });
  stripe.wrapS = THREE.RepeatWrapping; stripe.repeat.set(3, 1);
  mesh(g, new THREE.CylinderGeometry(0.3, 0.38, 0.12, 32), std('#5a5e68', { metalness: 0.6, roughness: 0.4 }), [0, 0.06, 0]);
  mesh(g, new THREE.CylinderGeometry(0.2, 0.22, 0.78, 28), std('#e8e8ee', { metalness: 0.5, roughness: 0.35 }), [0, 0.5, 0]);
  mesh(g, new THREE.CylinderGeometry(0.34, 0.3, 0.14, 32), std(0xffffff, { map: stripe, roughness: 0.5 }), [0, 0.95, 0]);
  const plate = P.texOf(256, 96, (c, w, h) => { c.fillStyle = '#1a1a1e'; c.fillRect(0, 0, w, h); c.font = P.FONT(72); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffffff'; c.fillText('STOP', w / 2, h / 2 + 4); });
  const pl = mesh(g, new THREE.PlaneGeometry(0.3, 0.11), new THREE.MeshStandardMaterial({ map: plate, roughness: 0.5 }), [0, 0.62, 0.211], { cast: false }); void pl;
  const dome = new THREE.Group(); dome.position.set(0, 1.02, 0); g.add(dome);
  const domeMat = new THREE.MeshStandardMaterial({ color: '#ff2a3a', roughness: 0.18, metalness: 0.05, emissive: '#ff1020', emissiveIntensity: 0.25 });
  const d = mesh(dome, new THREE.SphereGeometry(0.27, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), domeMat, [0, 0, 0]); d.scale.y = 0.6;
  mesh(dome, new THREE.CylinderGeometry(0.28, 0.28, 0.05, 32), domeMat, [0, 0.0, 0]);
  return { g, dome, domeMat };
}
function makeDeckChair(color) {
  const g = new THREE.Group(), w = std('#f4efe6', { roughness: 0.6 }), c = std(color, { roughness: 0.7 });
  for (const s of [-1, 1]) { const a = mesh(g, new THREE.BoxGeometry(0.05, 0.05, 1.2), w, [s * 0.3, 0.32, 0]); a.rotation.x = 0.35; const b = mesh(g, new THREE.BoxGeometry(0.05, 0.05, 1.0), w, [s * 0.3, 0.32, 0.05]); b.rotation.x = -0.55; }
  const seat = mesh(g, new THREE.BoxGeometry(0.58, 0.03, 0.62), c, [0, 0.34, 0.12]); seat.rotation.x = -0.12;
  const back = mesh(g, new THREE.BoxGeometry(0.58, 0.03, 0.66), c, [0, 0.62, -0.32]); back.rotation.x = -1.05;
  return g;
}
function moonTex() {
  return P.texOf(1024, 512, (g, w, h) => {
    g.fillStyle = '#b8b4b0'; g.fillRect(0, 0, w, h); const r = mulberry(77);
    for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h, rr = 30 + r() * 90; g.fillStyle = `rgba(110,106,104,${0.25 + r() * 0.25})`; g.beginPath(); g.ellipse(x, y, rr, rr * 0.7, 0, 0, 7); g.fill(); }
    for (let i = 0; i < 420; i++) { const x = r() * w, y = r() * h, rr = 3 + r() * 16; g.strokeStyle = 'rgba(70,66,64,0.5)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, rr, 0, 7); g.stroke(); g.fillStyle = 'rgba(230,226,222,0.35)'; g.beginPath(); g.arc(x - rr * 0.2, y - rr * 0.2, rr * 0.6, 0, 7); g.fill(); }
    for (let i = 0; i < 8000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '40,40,40'},${r() * 0.12})`; g.fillRect(r() * w, r() * h, 2, 2); }
  });
}
// a stylised rudist clam: a ribbed cone (the lower shell) with a lid on top
function ribTex(base, seed) {
  return P.texOf(256, 256, (g, w, h) => {
    const c = new THREE.Color(base); g.fillStyle = base; g.fillRect(0, 0, w, h); const r = mulberry(seed);
    for (let y = 0; y < h; y += 4) { g.fillStyle = `rgba(${r() > 0.5 ? '255,250,235' : '120,80,50'},${r() * 0.08})`; g.fillRect(0, y, w, 4); }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,170,150' : '140,170,120'},${0.08 + r() * 0.1})`; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 30, 6 + r() * 16, 0, 0, 7); g.fill(); }
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,250,240' : '60,40,30'},${r() * 0.15})`; g.fillRect(r() * w, r() * h, 2, 2); }
    void c;
  });
}
function rudistGeo(h, r, b, phi0 = 0, phiL = Math.PI * 2, seed = 1) {
  const q = mulberry(seed), pts = [], step = h / (6 + Math.floor(q() * 3));
  for (let i = 0; i <= 90; i++) { const y = (h * i) / 90, f = (y % step) / step; pts.push(new THREE.Vector2(b + (r - b) * Math.pow(y / h, 0.75) + r * 0.09 * f * f * f, y)); }
  const gm = new THREE.LatheGeometry(pts, 48, phi0, phiL), p = gm.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(x, z), k = 1 + 0.035 * Math.sin(a * 14) + 0.012 * Math.sin(a * 5 + seed); p.setX(i, x * k); p.setZ(i, z * k); }
  gm.computeVertexNormals(); return gm;
}
function makeRudist(q, h, r, color) {
  const g = new THREE.Group();
  const t = ribTex(color, Math.floor(q() * 1000)); t.wrapS = THREE.RepeatWrapping; t.repeat.set(2, 1);
  const shell = std(0xffffff, { map: t, roughness: 0.8 });
  shell.side = THREE.DoubleSide;
  mesh(g, rudistGeo(h, r, r * 0.16, 0, Math.PI * 2, Math.floor(q() * 999)), shell, [0, 0, 0]);
  mesh(g, new THREE.CircleGeometry(r * 0.95, 22).rotateX(-Math.PI / 2), std('#ff7aa8', { emissive: '#ff4a8a', emissiveIntensity: 0.35, roughness: 0.6 }), [0, h - 0.02, 0], { cast: false });
  const lid = new THREE.Group(); lid.position.set(0, h + 0.02, -r * 0.9); g.add(lid);
  mesh(lid, new THREE.CylinderGeometry(r * 0.98, r, r * 0.16, 22).translate(0, 0, r * 0.9), shell, [0, 0, 0]);
  lid.rotation.x = -0.18 - q() * 0.25;
  return g;
}
// the cut face of the clam: thousands of fine growth layers, one a day (our own drawing)
function layersTex() {
  return P.texOf(512, 2048, (g, w, h) => {
    g.fillStyle = '#e8d6b4'; g.fillRect(0, 0, w, h); const r = mulberry(372);
    let y = 0, k = 0;
    while (y < h) { const th = 3 + r() * 3; g.fillStyle = k % 2 ? `rgba(120,80,40,${0.35 + r() * 0.3})` : `rgba(255,246,226,${0.3 + r() * 0.3})`; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.01 + y * 0.02) * 6); g.lineTo(w, y + th + 6); g.lineTo(0, y + th + 6); g.fill(); y += th; k++; }
    for (let yy = 0; yy < h; yy += 140 + r() * 40) { g.fillStyle = 'rgba(90,50,20,0.45)'; g.fillRect(0, yy, w, 5); }   // the yearly bands
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '60,40,20'},${r() * 0.12})`; g.fillRect(r() * w, r() * h, 2, 2); }
  });
}

export function buildWorld(renderer, EVENTS) {
  const DUR = EVENTS.scene_end;
  JOINS.length = 0; JOINS.push(...SJ);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35;
  const SETS = {}, FOG = { P: null };
  const mk = (k) => { const g = new THREE.Group(); g.position.copy(O[k]); g.visible = false; scene.add(g); SETS[k] = g; return g; };
  const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _S = v3(), _P = v3(), _E = new THREE.Euler();

  // ---------------------------------------------------------------- "you" (made up; the same homeowner as episodes 1 and 2)
  PRESETS.you = { height: 1.78, build: 1.0, skin: '#d9a07e', eye: '#4a3020',
    face: { long: 1.1, width: 0.96, jaw: 0.85, chin: 0.9, cheek: 0.95, brow: 0.9, nose: { len: 1.0, width: 1.05, tip: 1.05, bridge: 0.95 }, lips: 1.0, ears: 1.0, smileLines: 0.8 },
    hair: { style: 'short', color: '#3a2416', grey: 0, vol: 1.3, hairline: 0.4 }, brows: '#2e1c10', beard: null,
    outfit: { kind: 'tee', top: '#3a8ff0', pants: '#40506e', shoes: '#ffffff' } };
  const H = { you: makeHuman('you', 1) };
  const crouch = (Hm, k) => { const sc = Hm.P.height / 1.82; for (const s of ['L', 'R']) { Hm.legs[s].hp.rotation.x = -1.0 * k; Hm.legs[s].kn.rotation.x = 1.8 * k; Hm.legs[s].an.rotation.x = -0.8 * k; } Hm.hips.position.y -= (0.3 * k) / sc; };
  const pose = (k, t, o) => { const Hm = H[k]; Hm.update(t, o); Hm.root.visible = true; Hm.root.updateMatrixWorld(true); return Hm; };
  const headOf = (k) => H[k].head.getWorldPosition(v3());
  const EX = (list, t) => exprAt(list, t);

  // =====================================================================================================================
  // P. the tiny planet
  const PS = mk('P');
  const hemi = new THREE.HemisphereLight('#d8ecff', '#7a6a9a', 1.0); PS.add(hemi);
  const P_sun = sun(PS, '#fff2dc', 3.4, 22, 320);
  const skyU = { up: { value: v3(0, 1, 0) }, alt: { value: 0 }, sun: { value: v3(0.4, 0.8, 0.5).normalize() } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2500, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 up, sun; uniform float alt; varying vec3 vDir;
      void main(){ vec3 d = normalize(vDir); float h = dot(d, up);
        vec3 day = mix(vec3(0.55, 0.8, 1.0), vec3(0.12, 0.42, 0.92), smoothstep(-0.05, 0.7, h));
        vec3 space = mix(vec3(0.05, 0.04, 0.16), vec3(0.12, 0.07, 0.3), 0.5 + 0.5 * d.y) + vec3(0.25, 0.08, 0.35) * pow(max(0.0, 1.0 - abs(d.y * 1.6 + 0.2)), 3.0) * 0.35;
        vec3 c = mix(day, space, alt);
        float s = max(dot(d, sun), 0.0); c += vec3(1.0, 0.7, 0.35) * pow(s, 12.0) * mix(0.5, 0.35, alt) + vec3(1.0, 0.92, 0.75) * pow(s, 900.0) * 5.0;
        gl_FragColor = vec4(c, 1.0); }`,
  }));
  sky.renderOrder = -10; noOcclude(sky); PS.add(sky);
  const stars = (() => { const q = mulberry(7), n = 2400, pos = new Float32Array(n * 3), colA = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const d = v3(q() * 2 - 1, q() * 2 - 1, q() * 2 - 1).normalize().multiplyScalar(2200); pos.set([d.x, d.y, d.z], i * 3); const c = new THREE.Color().setHSL(0.55 + q() * 0.2, 0.5, 0.75 + q() * 0.25); colA.set([c.r, c.g, c.b], i * 3); } const gm = new THREE.BufferGeometry(); gm.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gm.setAttribute('color', new THREE.BufferAttribute(colA, 3)); return new THREE.Points(gm, new THREE.PointsMaterial({ size: 3.2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, fog: false })); })();
  noOcclude(stars); PS.add(stars);
  // the globe: everything on the planet turns with it
  const globe = new THREE.Group(); PS.add(globe);
  const surf = surfaceTex();
  const shellMat = new THREE.MeshStandardMaterial({ map: surf, roughness: 0.75, metalness: 0.0 });
  { const gm = new THREE.SphereGeometry(R, 200, 120); const p = gm.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > CY) p.setY(i, CY);
    gm.computeVertexNormals(); mesh(globe, gm, shellMat, [0, 0, 0], { cast: false }); }
  // trees, little houses on the planet (made up)
  {
    const q = mulberry(91), tr = [], hs = [];
    let guard = 0;
    while ((tr.length < 260 || hs.length < 60) && guard++ < 60000) {
      const d = v3(q() * 2 - 1, q() * 2 - 1, q() * 2 - 1); if (d.lengthSq() > 1 || d.lengthSq() < 0.05) continue; d.normalize();
      const lat = Math.asin(d.y) / D2R; if (lat > 70 || lat < -66) continue;
      if (landF(d.x, d.y, d.z) < LAND + 0.05) continue;
      if (tr.length < 260) tr.push(d); else if (lat < 60) hs.push(d);
    }
    const up = v3(0, 1, 0), M = new THREE.Matrix4(), Qn = new THREE.Quaternion(), Qs = new THREE.Quaternion(), c = new THREE.Color();
    const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), tr.length);
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.22, 1, 6).translate(0, 0.5, 0), std('#6a4a34'), tr.length);
    tr.forEach((d, i) => { const s = 0.45 + q() * 0.45; Qn.setFromUnitVectors(up, d); Qs.setFromAxisAngle(up, q() * 6).premultiply(Qn); const base = d.clone().multiplyScalar(R - 0.1);
      M.compose(base.clone().addScaledVector(d, 1.9 * s), Qs, v3(1.2 * s, 1.5 * s, 1.2 * s)); crown.setMatrixAt(i, M); crown.setColorAt(i, c.set(['#3f9a3a', '#5cbf3a', '#2e8a4a', '#7acb3a', '#ff9ab8'][i % 9 === 0 ? 4 : i % 4]));
      M.compose(base, Qs, v3(s, 1.4 * s, s)); trunk.setMatrixAt(i, M); });
    crown.castShadow = true; globe.add(crown, trunk);
    const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const walls = new THREE.InstancedMesh(box, std('#ffffff', { roughness: 0.8 }), hs.length);
    const rg = new THREE.ConeGeometry(0.78, 0.6, 4).rotateY(Math.PI / 4).translate(0, 1.3, 0);
    const roofs = new THREE.InstancedMesh(rg, std('#ffffff', { roughness: 0.7 }), hs.length);
    hs.forEach((d, i) => { Qn.setFromUnitVectors(up, d); Qs.setFromAxisAngle(up, q() * 6).premultiply(Qn); const base = d.clone().multiplyScalar(R - 0.05), s = 1.5 + q() * 0.8;
      M.compose(base, Qs, v3(s, s, s)); walls.setMatrixAt(i, M); walls.setColorAt(i, c.set(PASTELS[i % PASTELS.length])); roofs.setMatrixAt(i, M); roofs.setColorAt(i, c.set(['#c0583a', '#5a6a8a', '#8a5aa0', '#e8452a'][i % 4])); });
    globe.add(walls, roofs);
  }
  // the air glow
  const atmoU = { k: { value: 0 } };
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.05, 64, 32), new THREE.ShaderMaterial({
    uniforms: atmoU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - max(dot(vN, vV), 0.0), 3.0) * k; gl_FragColor = vec4(vec3(0.35, 0.7, 1.0) * f * 1.2, f); }',
  })); noOcclude(atmo); PS.add(atmo);
  // clouds: they do NOT turn with the planet, so when the camera rides along they stream past
  const clouds = new THREE.Group(); PS.add(clouds);
  { const cm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading: true, emissive: '#c8d8ff', emissiveIntensity: 0.15 }); const q = mulberry(33);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + q() * 0.2, z = (q() - 0.5) * 50, rr = R + 14 + q() * 8;
      const cg = new THREE.Group(); cg.position.set(Math.cos(a) * rr, Math.sin(a) * rr, z); cg.quaternion.setFromUnitVectors(v3(0, 1, 0), v3(Math.cos(a), Math.sin(a), 0)); clouds.add(cg);
      for (let k = 0; k < 6; k++) mesh(cg, new THREE.IcosahedronGeometry(1.8 + q() * 2.0, 1), cm, [(q() - 0.5) * 8, (q() - 0.5) * 1.4, (q() - 0.5) * 5], { cast: false });
    } }
  // the spin arrow (n1, n5): a ring around the planet with an arrow head, clockwise
  const spinArrow = new THREE.Group(); PS.add(spinArrow);
  { const am = new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false, transparent: true });
    mesh(spinArrow, new THREE.TorusGeometry(R + 13, 1.1, 10, 80, 1.9), am, [0, 0, 0], { cast: false });
    const head = mesh(spinArrow, new THREE.ConeGeometry(3.2, 7, 18), am, [R + 13, 0, 0], { cast: false }); head.rotation.z = Math.PI; }
  noOcclude(spinArrow);

  // ---------------------------------------------------------------- your backyard (on top of the planet = on its equator)
  const yard = new THREE.Group(); yard.position.set(0, CY, 0); globe.add(yard);
  const gt = grassTex(); gt.repeat.set(10, 10);
  mesh(yard, new THREE.CircleGeometry(CR - 0.15, 64).rotateX(-Math.PI / 2), std(0xffffff, { map: gt, roughness: 0.95 }), [0, 0.02, 0], { cast: false });
  const house = makeMyHouse(); house.scale.setScalar(0.85); house.position.set(-1.0, 0, -9.0); yard.add(house);
  const trees = [];
  for (const [x, z, s, c, sd] of [[-8.0, -2.5, 1.1, 0x4f9a30, 5], [8.6, -6.4, 0.9, 0x6aaa2a, 6], [-11, -7, 0.8, 0x5aa036, 8]]) { const tr = makeLeafyTree(mulberry(sd), s, c); tr.position.set(x, 0, z); yard.add(tr); trees.push(tr); }
  const mbox = makeMailbox(); mbox.position.set(6.4, 0, 4.4); mbox.rotation.y = -0.6; yard.add(mbox);
  yard.add(makeFlowers(200, (r) => { const a = r() * Math.PI * 2, d = 4.0 + r() * 1.2; return [-1 + Math.cos(a) * d * 1.4, -9 + 5.2 + Math.abs(Math.sin(a)) * 1.2]; }, { colors: [0xff4d6d, 0xffd23f, 0xff8c42, 0xffffff, 0xc77dff, 0x3a86ff], seed: 88 }).translateY(0.03));
  yard.add(makeFlowers(120, (r) => [-6 + r() * 3, 3 + r() * 3], { colors: [0xff4d6d, 0xffd23f, 0xffffff], seed: 21 }).translateY(0.03));
  for (const [x, z, s] of [[-5.5, -4.6, 1.0], [3.6, -4.4, 0.9], [-9.5, 2.0, 1.1], [10.2, 1.4, 1.0]]) { const b = makeBush(mulberry(x * 7 + z), s, 0x3f8a2a); b.position.set(x, 0, z); yard.add(b); }
  { const wood = std('#ffffff', { roughness: 0.6 }); for (let k = 0; k < 34; k++) { const a = (200 + k * 4.2) * D2R, d = 13.2; const p = mesh(yard, new THREE.BoxGeometry(0.12, 1.0, 0.06), wood, [Math.cos(a) * d, 0.5, Math.sin(a) * d]); p.rotation.y = -a + Math.PI / 2; } }
  // a driveway and your car (it faces east)
  mesh(yard, new THREE.PlaneGeometry(3.2, 9).rotateX(-Math.PI / 2), std(0xffffff, { map: concTex(5), roughness: 0.9 }), [7.6, 0.03, -2.2], { cast: false });
  const car = makeCar('#ffb020', 3); yard.add(car);
  const CAR0 = v3(7.6, 0, -2.4);
  // garden things that are NOT bolted down
  const loose = [];
  const addLoose = (obj, p0, tL, v, spin) => { yard.add(obj); loose.push({ obj, p0: p0.clone(), tL, v, spin }); };
  addLoose(makeDeckChair('#ff5fa2'), v3(3.6, 0, 1.6), 15.2, v3(19, 2.6, 0.4), v3(2, 4, 1));
  addLoose(makeDeckChair('#2ec4b6'), v3(4.9, 0, 1.1), 15.3, v3(17, 3.1, -0.3), v3(-3, 2, 2));
  { const tb = new THREE.Group(); mesh(tb, new THREE.CylinderGeometry(0.4, 0.4, 0.04, 24), std('#ffffff'), [0, 0.6, 0]); mesh(tb, new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8), std('#c8ccd4', { metalness: 0.7 }), [0, 0.3, 0]); addLoose(tb, v3(4.3, 0, 2.5), 15.25, v3(18, 2.0, 0.2), v3(1, 5, 3)); }
  { const ball = new THREE.Group(); const bt = P.texOf(256, 128, (g, w, h) => { const cs = ['#ff3b4e', '#ffffff', '#ffd23f', '#ffffff', '#3a86ff', '#ffffff']; cs.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * w / 6, 0, w / 6 + 1, h); }); });
    mesh(ball, new THREE.SphereGeometry(0.3, 24, 16), std(0xffffff, { map: bt, roughness: 0.35 }), [0, 0.3, 0]); addLoose(ball, v3(2.3, 0, 3.4), 15.2, v3(22, 3.6, 0.5), v3(0, 0, -9)); }
  for (const [x, z, c, tL] of [[-3.3, -3.9, '#e8743a', 15.35], [1.4, -4.1, '#3a86ff', 15.4], [-4.4, 1.9, '#ff5fa2', 15.3]]) {
    const pot = new THREE.Group(); mesh(pot, new THREE.CylinderGeometry(0.22, 0.16, 0.36, 16), std(c, { roughness: 0.6 }), [0, 0.18, 0]); pot.add(makeBush(mulberry(x * 3), 0.25, 0x3f9a3a).translateY(0.3));
    addLoose(pot, v3(x, 0, z), tL, v3(16 + Math.abs(x), 2.4, 0), v3(3, 1, 2)); }
  // the button
  const BT = v3(-0.3, 0, 0.6);
  const button = makeButton(); button.g.position.copy(BT); yard.add(button.g);
  const pressLight = new THREE.PointLight('#ff3040', 0, 6, 1.8); pressLight.position.set(BT.x, 1.6, BT.z + 0.4); yard.add(pressLight);
  // you: a pivot at your middle; your feet hang 0.9 m below it
  const S0 = v3(0.2, 0, 0.35), YAW0 = 0.35;
  const FLY = new THREE.Group(); yard.add(FLY); FLY.add(H.you.root);
  // the shock cone when you pass the speed of sound (hook)
  const boom = new THREE.Group(); yard.add(boom);
  { const vt = P.texOf(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.35)'); gr.addColorStop(0.92, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0.6)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 4) { g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(x, 0, 1, h); } });
    const cm = new THREE.MeshBasicMaterial({ color: '#eaf6ff', map: vt, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const cone = mesh(boom, new THREE.ConeGeometry(1.5, 3.0, 40, 1, true), cm, [-0.9, 0, 0], { cast: false }); cone.rotation.z = Math.PI / 2;
    const ringM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false });
    const ring = mesh(boom, new THREE.TorusGeometry(1.6, 0.06, 8, 48), ringM, [-0.4, 0, 0], { cast: false }); ring.rotation.y = Math.PI / 2;
    boom.userData = { cm, ringM, ring }; }
  noOcclude(boom);
  // speed streaks: the hook flight and the wind (n3)
  const NST = 260;
  const streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.035, 0.035), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }), NST); noOcclude(streaks); yard.add(streaks);
  const STR = []; { const q = mulberry(12); for (let i = 0; i < NST; i++) STR.push([q() * 60 - 30, 0.2 + q() * 9, -13 + q() * 24, 1.5 + q() * 3.5, q()]); }
  const NLF = 160;
  const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.1), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), NLF); noOcclude(leaves); yard.add(leaves);
  { const q = mulberry(14), c = new THREE.Color(); for (let i = 0; i < NLF; i++) leaves.setColorAt(i, c.set(['#5cbf3a', '#9ad04a', '#ffd23f', '#ff8a2a', '#ff5fa2'][Math.floor(q() * 5)])); }
  const LF = []; { const q = mulberry(15); for (let i = 0; i < NLF; i++) LF.push([q() * 40 - 20, 0.3 + q() * 6, -11 + q() * 20, q() * 6]); }
  // the ocean wave (n2): a wall of water along one meridian, rushing east
  const wave = new THREE.Group(); PS.add(wave);
  {
    const NB = 70, NSx = 16, B0 = 62 * D2R, DEL = 6 * D2R, HMAX = 14;
    const pos = [], idx = [], crest = [];
    for (let i = 0; i <= NB; i++) {
      const b = -B0 + 2 * B0 * i / NB, taper = Math.pow(Math.cos((b / B0) * Math.PI / 2), 0.6);
      for (let j = 0; j <= NSx; j++) {
        const s = j / NSx, a = -DEL + 2 * DEL * s;
        const h = HMAX * taper * (s < 0.22 ? Math.pow(Math.sin(Math.PI / 2 * s / 0.22), 0.6) : Math.pow(1 - (s - 0.22) / 0.78, 1.5));
        const rr = R - 0.4 + h; pos.push(rr * Math.cos(b) * Math.cos(a), rr * Math.cos(b) * Math.sin(a), rr * Math.sin(b));
        if (j === Math.round(0.22 * NSx)) crest.push(v3((rr + 0.4) * Math.cos(b) * Math.cos(a), (rr + 0.4) * Math.cos(b) * Math.sin(a), (rr + 0.4) * Math.sin(b)));
      }
    }
    for (let i = 0; i < NB; i++) for (let j = 0; j < NSx; j++) { const a = i * (NSx + 1) + j, b = a + NSx + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const gm = new THREE.BufferGeometry(); gm.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gm.setIndex(idx); gm.computeVertexNormals();
    mesh(wave, gm, new THREE.MeshStandardMaterial({ color: '#1aa0d8', emissive: '#0a6a9a', emissiveIntensity: 0.4, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.93, side: THREE.DoubleSide }), [0, 0, 0], { cast: false });
    mesh(wave, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(crest), 120, 0.9, 8), std('#ffffff', { roughness: 0.9, emissive: '#e8f8ff', emissiveIntensity: 0.4 }), [0, 0, 0], { cast: false });
  }
  noOcclude(wave);
  // the Moon and the tidal bulge (n5)
  const MOON = v3(-40, 150, -60);
  const moon = mesh(PS, new THREE.SphereGeometry(15, 48, 32), new THREE.MeshStandardMaterial({ map: moonTex(), roughness: 0.95 }), [MOON.x, MOON.y, MOON.z], { cast: false });
  const MDIR = MOON.clone().normalize();
  const bulge = new THREE.Mesh(new THREE.SphereGeometry(R - 1.5, 64, 32), new THREE.MeshStandardMaterial({ color: '#4ad8ff', emissive: '#1a9ad0', emissiveIntensity: 0.6, roughness: 0.1, transparent: true, opacity: 0.38, depthWrite: false }));
  bulge.quaternion.setFromUnitVectors(v3(1, 0, 0), MDIR); noOcclude(bulge); PS.add(bulge);
  const pull = new THREE.Group(); PS.add(pull);   // a dotted line of pull between the Moon and the bulge
  { const dm = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, transparent: true }); for (let i = 0; i < 14; i++) { const p = MDIR.clone().multiplyScalar(R + 16 + i * ((MOON.length() - R - 34) / 13)); mesh(pull, new THREE.SphereGeometry(0.9, 10, 8), dm, [p.x, p.y, p.z], { cast: false }); } }
  noOcclude(pull);
  // tags (P)
  const tagStop = makeTag('STOP!', 1.2, { bg: '#ff2a3a', px: 190 }); PS.add(tagStop);
  const tagKmh = makeTag('1,670 KM/H', 1.15, { bg: '#ff3b4e', px: 150, sub: 'AT THE EQUATOR' }); PS.add(tagKmh);
  const tagSound = makeTag('FASTER THAN SOUND', 1.2, { bg: '#8338ec', px: 120 }); PS.add(tagSound);
  const tagStill = makeTag('STANDING STILL?', 1.15, { bg: '#3a86ff', px: 130 }); PS.add(tagStill);
  const tagWrong = makeTag('WRONG!', 1.2, { bg: '#ff2a3a', px: 190 }); PS.add(tagWrong);
  const tagSpin = makeTag('1,670 KM/H', 44, { bg: '#ff3b4e', px: 150, sub: 'AT THE EQUATOR' }); PS.add(tagSpin);
  const tagQ = makeTag('?', 0.7, { bg: '#3a86ff', px: 200 }, 400, 300); PS.add(tagQ);
  const tagNo = makeTag('NO.', 1.0, { bg: '#ff2a3a', px: 200 }); PS.add(tagNo);
  const tagSlow = makeTag('SLOWING DOWN', 1.2, { bg: '#ff8a2a', px: 130, sub: 'DAYS GET LONGER' }); PS.add(tagSlow);
  const tagMoon = makeTag('THE MOON', 40, { bg: '#5a6a8a', px: 130 }); PS.add(tagMoon);
  const tagBrake = makeTag('BRAKE', 46, { bg: '#ff2a3a', px: 180 }); PS.add(tagBrake);
  // the wind chart (n3): our own drawing, two bars
  const chart = (() => {
    const W = 1024, Hc = 560, c = document.createElement('canvas'); c.width = W; c.height = Hc;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5 * Hc / W), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
    m.renderOrder = 6; noOcclude(m); m.visible = false; PS.add(m);
    let key = '';
    m.userData.draw = (a, b, x3) => {
      const k2 = `${a.toFixed(3)}|${b.toFixed(3)}|${x3.toFixed(2)}`; if (k2 === key) return; key = k2;
      const g = c.getContext('2d'); g.clearRect(0, 0, W, Hc);
      g.save(); g.translate(12, 16); pill(g, W - 24, Hc - 32, 46); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fill(); g.restore();
      pill(g, W - 24, Hc - 32, 46); g.fillStyle = 'rgba(26,30,60,0.93)'; g.fill(); g.lineWidth = 10; g.strokeStyle = '#ffffff'; g.stroke();
      const BW = W - 120;
      const bar = (y, frac, col, label, val, valOut) => {
        g.font = P.FONT(46, 900); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#ffffff'; g.fillText(label, 60, y - 84);
        g.fillStyle = 'rgba(255,255,255,0.16)'; pillAt(g, 60, y, BW, 96, 48); g.fill();
        if (frac > 0.005) { g.fillStyle = col; pillAt(g, 60, y, Math.max(96, BW * frac), 96, 48); g.fill(); }
        if (frac > 0.6) { g.textAlign = 'right'; g.fillStyle = '#ffffff'; g.font = P.FONT(56, 900); g.fillText(val, 60 + BW * frac - 34, y + 3); }
        else if (frac > 0.05) { g.textAlign = 'left'; g.fillStyle = '#cfd3e8'; g.font = P.FONT(52, 900); g.fillText(valOut, 60 + Math.max(96, BW * frac) + 24, y + 3); }
      };
      bar(170, b, '#ff2a3a', 'STOPPED EARTH WINDS', '1,670 KM/H', '1,670');
      bar(420, a * 0.30, '#9aa2c8', 'STRONGEST TORNADO EVER', '', '~500 KM/H');
      if (x3 > 0) { g.save(); g.translate(W - 140, 300); g.rotate(-0.18); g.scale(x3, x3); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(0, 0, 84, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = '#ffffff'; g.stroke(); g.font = P.FONT(80, 900); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1a1a2a'; g.fillText('×3', 0, 4); g.restore(); }
      tex.needsUpdate = true;
    };
    return m;
  })();

  // =====================================================================================================================
  // C. 70 million years ago: a warm, shallow sea and a reef of rudist clams
  const CS = mk('C');
  const skyC = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vDir; void main(){ float y = normalize(vDir).y; vec3 c = mix(vec3(0.05, 0.32, 0.45), vec3(0.32, 0.86, 0.95), smoothstep(-0.3, 0.9, y)); c += vec3(0.9, 1.0, 0.95) * pow(max(y, 0.0), 6.0) * 0.5; gl_FragColor = vec4(c, 1.0); }',
  }));
  skyC.renderOrder = -10; noOcclude(skyC); CS.add(skyC);
  FOG.C = new THREE.Fog('#2aa8c4', 8, 85);
  const C_hemi = new THREE.HemisphereLight('#c8f8ff', '#2a7a8a', 1.4); CS.add(C_hemi);
  const C_sun = sun(CS, '#fff8e0', 2.6, 16, 120); C_sun.position.set(6, 40, 10); C_sun.target.position.set(0, 0, 0);
  const caust = P.texOf(512, 512, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const r = mulberry(9); g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineCap = 'round'; for (let i = 0; i < 140; i++) { g.lineWidth = 2 + r() * 5; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 90; y += (r() - 0.5) * 90; g.quadraticCurveTo(x + (r() - 0.5) * 40, y + (r() - 0.5) * 40, x, y); } g.stroke(); } });
  caust.wrapS = caust.wrapT = THREE.RepeatWrapping; caust.repeat.set(14, 14);
  const cst = sandTex(); cst.repeat.set(30, 30);
  const floorMat = new THREE.MeshStandardMaterial({ map: cst, emissiveMap: caust, emissive: '#bff8ff', emissiveIntensity: 0.32, roughness: 1 });
  mesh(CS, new THREE.PlaneGeometry(260, 260, 80, 80).rotateX(-Math.PI / 2), floorMat, [0, 0, 0], { cast: false });
  // the water surface overhead
  const surfT = P.texOf(512, 512, (g, w, h) => { g.fillStyle = '#9ff0ff'; g.fillRect(0, 0, w, h); const r = mulberry(4); for (let i = 0; i < 200; i++) { g.strokeStyle = `rgba(255,255,255,${0.2 + r() * 0.5})`; g.lineWidth = 2 + r() * 4; g.beginPath(); const x = r() * w, y = r() * h; g.ellipse(x, y, 20 + r() * 50, 8 + r() * 20, r() * 3, 0, 7); g.stroke(); } });
  surfT.wrapS = surfT.wrapT = THREE.RepeatWrapping; surfT.repeat.set(10, 10);
  const surfM = new THREE.MeshBasicMaterial({ map: surfT, transparent: true, opacity: 0.85, side: THREE.DoubleSide, fog: false });
  mesh(CS, new THREE.PlaneGeometry(400, 400).rotateX(Math.PI / 2), surfM, [0, 17, 0], { cast: false });
  // light shafts
  const shaftT = P.texOf(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,240,0.55)'); gr.addColorStop(1, 'rgba(255,255,240,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const g2 = g.createLinearGradient(0, 0, w, 0); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(0.5, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = g2; g.fillRect(0, 0, w, h); });
  const shafts = [];
  { const q = mulberry(21); for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.5 + q() * 3, 26), new THREE.MeshBasicMaterial({ map: shaftT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35, fog: false, side: THREE.DoubleSide })); m.position.set(-22 + q() * 40, 7, -26 + q() * 26); m.rotation.set(0, q() * 3, 0.25); noOcclude(m); CS.add(m); shafts.push(m); } }
  // the reef: rocks, coral blobs, tube sponges, rudist clams
  const reefM = new THREE.Color();
  { const q = mulberry(51);
    const blob = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true }), 120);
    for (let i = 0; i < 120; i++) { let x, z; do { x = -26 + q() * 52; z = -34 + q() * 36; } while ((z > 0 && x > -4 && x < 7) || Math.hypot(x, z) < 5.5); const s = 0.4 + q() * 1.3;
      _M.compose(_P.set(x, s * 0.4, z), _Q.setFromEuler(_E.set(q(), q() * 3, q())), _S.set(s * (1 + q() * 0.6), s * (0.6 + q() * 0.6), s)); blob.setMatrixAt(i, _M); blob.setColorAt(i, reefM.set(['#ff5fa2', '#ff8a2a', '#8338ec', '#ffd23f', '#ff6f61', '#c77dff', '#9a8a7a'][i % 7])); }
    noOcclude(blob); CS.add(blob);
    for (let i = 0; i < 26; i++) { let x, z; do { x = -24 + q() * 48; z = -32 + q() * 30; } while ((z > -1 && x > -4 && x < 7) || Math.hypot(x, z) < 5); const g = new THREE.Group(); g.position.set(x, 0, z); CS.add(g); const col = ['#8338ec', '#ff8a2a', '#ff5fa2', '#ffd23f'][i % 4];
      for (let k = 0; k < 3 + Math.floor(q() * 3); k++) { const h = 0.8 + q() * 2.4; mesh(g, new THREE.CylinderGeometry(0.18 + q() * 0.1, 0.14, h, 12, 1, true).translate(0, h / 2, 0), std(col, { roughness: 0.7, side: THREE.DoubleSide, emissive: col, emissiveIntensity: 0.15 }), [(q() - 0.5) * 0.8, 0, (q() - 0.5) * 0.8], { cast: false }).rotation.set((q() - 0.5) * 0.4, 0, (q() - 0.5) * 0.4); } }
    const cols = ['#e8d6b4', '#d8b48a', '#f0c8b0', '#c8a888'];
    for (let i = 0; i < 90; i++) { let x, z; do { const a = q() * Math.PI * 2, d = 1.6 + Math.pow(q(), 0.7) * 22; x = Math.cos(a) * d; z = Math.sin(a) * d * 0.9 - 6; } while ((z > -0.5 && x > -3.5 && x < 6.5) || Math.hypot(x, z) < 1.7);
      const h = 0.8 + q() * 1.5, rr = 0.3 + q() * 0.35; const cl = makeRudist(q, h, rr, cols[i % 4]); cl.position.set(x, 0, z); cl.rotation.set((q() - 0.5) * 0.25, q() * 6, (q() - 0.5) * 0.25); CS.add(cl); }
  }
  // the hero clam: two halves; the front half slides away to show the cut face (one layer a day)
  const HH = 2.2, HR = 0.85, HB = 0.16;
  const hero = new THREE.Group(); CS.add(hero);
  const heroT = ribTex('#e8d0a8', 5); heroT.wrapS = THREE.RepeatWrapping; heroT.repeat.set(2, 1);
  const heroShell = std(0xffffff, { map: heroT, roughness: 0.8, side: THREE.DoubleSide });
  const back = new THREE.Group(); hero.add(back);
  mesh(back, rudistGeo(HH, HR, HB, Math.PI / 2, Math.PI, 7), heroShell, [0, 0, 0]);
  const front = new THREE.Group(); hero.add(front);
  mesh(front, rudistGeo(HH, HR, HB, -Math.PI / 2, Math.PI, 7), heroShell, [0, 0, 0]);
  const heroLid = new THREE.Group(); heroLid.position.set(0, HH + 0.02, -HR * 0.9); front.add(heroLid);
  mesh(heroLid, new THREE.CylinderGeometry(HR * 0.98, HR, 0.14, 30).translate(0, 0, HR * 0.9), heroShell, [0, 0, 0]); heroLid.rotation.x = -0.3;
  mesh(front, new THREE.CircleGeometry(HR * 0.95, 30).rotateX(-Math.PI / 2), std('#ff7aa8', { emissive: '#ff4a8a', emissiveIntensity: 0.35 }), [0, HH - 0.03, 0], { cast: false });
  const LT = layersTex(); LT.wrapS = LT.wrapT = THREE.ClampToEdgeWrapping;
  const faceShape = new THREE.Shape(); faceShape.moveTo(-HB, 0); faceShape.lineTo(HB, 0); faceShape.lineTo(HR, HH); faceShape.lineTo(-HR, HH); faceShape.closePath();
  const faceGeo = new THREE.ShapeGeometry(faceShape); { const p = faceGeo.attributes.position, uv = faceGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + HR) / (2 * HR), p.getY(i) / HH); }
  const faceMat = new THREE.MeshStandardMaterial({ map: LT, roughness: 0.45, emissive: '#3a2a10', emissiveIntensity: 0.2 });
  mesh(back, faceGeo, faceMat, [0, 0, 0.005], { cast: false });
  // the "counting" glow that climbs the layers
  const countT = P.texOf(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,220,90,0)'); gr.addColorStop(0.5, 'rgba(255,230,120,0.9)'); gr.addColorStop(1, 'rgba(255,220,90,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const counter = mesh(back, faceGeo.clone(), new THREE.MeshBasicMaterial({ map: countT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), [0, 0, 0.012], { cast: false });
  countT.wrapT = THREE.ClampToEdgeWrapping; countT.repeat.set(1, 4);
  noOcclude(counter);
  // fish
  const fishGeo = mergeGeometries([new THREE.SphereGeometry(0.18, 12, 8).scale(1.6, 0.8, 0.5), new THREE.ConeGeometry(0.14, 0.24, 8).rotateZ(Math.PI / 2).translate(-0.36, 0, 0)]);
  const NF = 90, fish = new THREE.InstancedMesh(fishGeo, new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.2 }), NF); noOcclude(fish); CS.add(fish);
  const FI = []; { const q = mulberry(61), c = new THREE.Color(); for (let i = 0; i < NF; i++) { FI.push([4 + q() * 12, 1.6 + q() * 6, q() * 6.28, (q() > 0.5 ? 1 : -1) * (0.25 + q() * 0.3), -8 + q() * 6, 0.7 + q() * 0.7]); fish.setColorAt(i, c.set(['#ffd23f', '#3a86ff', '#ff8a2a', '#2ec4b6', '#ff5fa2'][i % 5])); } }
  // tags (C)
  const tag70 = makeTag('70 MILLION', 1.3, { bg: '#ff8a2a', px: 150, sub: 'YEARS AGO' }); CS.add(tag70);
  const tagDay = makeTag('23.5 HOURS', 1.15, { bg: '#3a86ff', px: 150, sub: 'ONE DAY' }); CS.add(tagDay);
  const tagLayer = makeTag('1 LAYER = 1 DAY', 1.2, { bg: '#ff3b4e', px: 120 }); CS.add(tagLayer);
  const tag372 = makeTag('372 DAYS', 1.0, { bg: '#8338ec', px: 150, sub: 'IN A YEAR' }); CS.add(tag372);

  // =====================================================================================================================
  const scr = (cam, nx, ny, d) => cam.position.clone().add(v3(nx, ny, 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(d));
  const billboard = (m, cam, p, s = 1) => { m.visible = s > 0.002; m.position.copy(p).sub(m.parent.getWorldPosition(v3())); m.scale.setScalar(Math.max(0.0001, s)); m.quaternion.copy(cam.quaternion); };
  const TAGS = [tagStop, tagKmh, tagSound, tagStill, tagWrong, tagSpin, tagQ, tagNo, tagSlow, tagMoon, tagBrake, chart, tag70, tagDay, tagLayer, tag372];
  const hideAll = () => { for (const k in H) H[k].root.visible = false; TAGS.forEach((o) => { o.visible = false; }); };

  // you, in the yard's frame: the hook flight, the fling in n2, the drop back in n4
  const V_HOOK = 24, V_N2 = 20, T_YOU2 = 18.29, T_BACK = 26.62, T_LAND = 26.95;
  function youAt(t, loop) {
    // returns the pivot (yard frame, 0.9 m above the feet), the tilt (rad, toward east) and a mode
    if (!loop && t >= T_FLY && t < JW) { const d = t - T_FLY, x = d < 0.15 ? V_HOOK * d * d / 0.3 : V_HOOK * (d - 0.075); return { p: v3(S0.x + x, 0.9 + 0.35 * d + 0.4 * smooth(ramp(d, 0, 0.3)), S0.z - 0.15 * d), tilt: -1.25 * smooth(ramp(d, 0, 0.35)), mode: 'fly' }; }
    if (!loop && t >= T_YOU2 && t < T_BACK) { const d = t - T_YOU2, x = d < 0.15 ? V_N2 * d * d / 0.3 : V_N2 * (d - 0.075); return { p: v3(S0.x + 0.35 + x, 0.9 + 1.6 * d, S0.z), tilt: -1.1 * smooth(ramp(d, 0, 0.3)) - d * 2.2, mode: 'fly' }; }
    if (!loop && t >= T_BACK && t < T_LAND) { const u = ramp(t, T_BACK, T_LAND); return { p: v3(S0.x, 0.9 + 14 * (1 - u * u), S0.z), tilt: 0, mode: 'drop' }; }
    if (!loop && t >= T_STOP - 0.02 && t < T_YOU2) { const k = smooth(ramp(t, T_STOP, T_STOP + 0.35)); return { p: v3(S0.x + 0.35 * k + 0.05 * Math.sin(t * 31) * k, 0.9, S0.z), tilt: -0.25 * k, mode: 'hold' }; }
    return { p: S0.clone().add(v3(0, 0.9, 0)), tilt: 0, mode: 'stand' };
  }
  const youW = (t) => { const y = youAt(t, false); return yw(y.p.x, y.p.y - CY + CY, y.p.z, t).sub(v3(0, 0, 0)); };
  // loose things: where they are (yard frame), or null when gone
  function looseAt(L, t) {
    if (t < L.tL || t >= JE) return { p: L.p0, r: v3(), on: true };
    if (t >= T_BACK && t < T_LAND + 0.1) { const u = ramp(t, T_BACK + 0.05, T_LAND + 0.08); return { p: L.p0.clone().add(v3(0, 12 * (1 - u * u), 0)), r: v3(), on: true }; }
    if (t >= T_LAND + 0.1) return { p: L.p0, r: v3(), on: true };
    const d = t - L.tL; return { p: L.p0.clone().add(L.v.clone().multiplyScalar(d)).add(v3(0, 0, 0)), r: L.spin.clone().multiplyScalar(d), on: d < 9 };
  }
  const T_CAR = 18.9;
  function carAt(t) {
    if (t >= T_CAR && t < T_BACK) { const d = t - T_CAR; return { p: CAR0.clone().add(v3(15 * d, 0.9 * d + 0.5 * smooth(ramp(d, 0, 0.3)), 0)), r: v3(0.6 * d, 0, -1.6 * d) }; }
    if (t >= T_BACK && t < T_LAND + 0.1) { const u = ramp(t, T_BACK + 0.1, T_LAND + 0.1); return { p: CAR0.clone().add(v3(0, 12 * (1 - u * u), 0)), r: v3() }; }
    return { p: CAR0.clone(), r: v3() };
  }
  const carW = (t) => { const c = carAt(t); return yw(c.p.x, c.p.y, c.p.z, t); };
  const windK = (t) => smooth(ramp(t, 15.0, 15.6)) * (1 - smooth(ramp(t, 26.85, 27.15))) * (0.45 + 0.55 * smooth(ramp(t, 20.3, 21.2)));

  // ---------------------------------------------------------------- per-set updates
  function updP(t, cam, c) {
    const loop = c !== undefined;
    const focus = [], fc = (name, p, root, a, b, need) => { const x = loop ? c : t; if (x >= a && x < b) focus.push([name, p, root || null, need]); };
    const th = loop ? 0 : theta(t);
    globe.rotation.z = th;
    globe.updateMatrixWorld(true);
    const d0 = cam.position.length();
    skyU.up.value.copy(cam.position).normalize();
    skyU.alt.value = smooth(ramp(d0 - R, 30, 150));
    stars.material.opacity = skyU.alt.value;
    atmoU.k.value = smooth(ramp(d0 - R, 25, 60)); atmo.visible = atmoU.k.value > 0.001;
    const ld = cam.position.clone().normalize().add(v3(0.4, 0.3, 0.55)).normalize();
    skyU.sun.value.copy(ld);
    hemi.position.copy(cam.position).normalize();
    // the spin arrow, the wave, the Moon and its pull
    spinArrow.visible = !loop && ((t > 9.9 && t < 12.6) || (t > 28.3 && t < J1));
    if (spinArrow.visible) { const a = t < 20 ? pop(t, 10.0, 0.4) * (1 - smooth(ramp(t, 12.2, 12.6))) : pop(t, 28.5, 0.4); spinArrow.scale.setScalar(Math.max(0.001, a)); spinArrow.rotation.z = th + 0.9; }
    wave.visible = !loop && t > 19.3 && t < 21.15;
    if (wave.visible) wave.rotation.z = (134 - 26 * ramp(t, 19.3, 21.15)) * D2R;
    moon.visible = !loop && t > 27.6;
    bulge.visible = pull.visible = !loop && t > 30.95;
    if (bulge.visible) { const k = smooth(ramp(t, 31.1, 31.9)); bulge.scale.set(1.02 + 0.13 * k + 0.008 * Math.sin(t * 4), 1, 1); bulge.material.opacity = 0.55 * smooth(ramp(t, 30.95, 31.3)); pull.children.forEach((m, i) => { m.visible = ((t * 3 - i * 0.25) % 1 + 1) % 1 < 0.55; }); }
    clouds.rotation.z = 0;
    // the button
    const press = loop ? 0 : smooth(ramp(t, T_PRESS - 0.06, T_PRESS)) * (1 - smooth(ramp(t, 2.4, 2.8)));
    button.dome.position.y = 1.02 - 0.07 * press;
    button.domeMat.emissiveIntensity = 0.25 + 1.8 * press;
    pressLight.intensity = 30 * press;
    // loose things and the car
    for (const L of loose) { const s = loop ? { p: L.p0, r: v3(), on: true } : looseAt(L, t); L.obj.visible = s.on; L.obj.position.copy(s.p); L.obj.rotation.set(s.r.x, s.r.y, s.r.z); }
    { const s = loop ? { p: CAR0, r: v3() } : carAt(t); car.position.copy(s.p); car.rotation.set(s.r.x, s.r.y, s.r.z); }
    // the wind: trees lean east, streaks and leaves stream east
    const wk = loop ? 0 : windK(t);
    trees.forEach((tr, i) => { tr.rotation.z = -(0.22 * wk + 0.04 * wk * Math.sin(t * 13 + i * 2)); });
    const flight = !loop && t > T_FLY && t < JW;
    streaks.visible = wk > 0.01 || flight;
    if (streaks.visible) {
      const yp = flight ? youAt(t, false).p : null;
      STR.forEach(([x0, y0, z0, len, ph], i) => {
        let x, y, z, L;
        if (flight) { const span = 60; x = yp.x - 30 + (((x0 + 30 - (t - T_FLY) * 60 * (0.6 + ph)) % span) + span) % span; y = yp.y - 0.9 + (y0 - 4.5) * 0.8; z = yp.z + z0 * 0.5; L = len * 1.6; }
        else { const span = 60; x = (((x0 + 30 + t * 55 * (0.7 + ph * 0.6)) % span) + span) % span - 30; y = y0; z = z0; L = len * (0.4 + wk); }
        _M.compose(_P.set(x, y, z), _Q.identity(), _S.set(L, 1, 1)); streaks.setMatrixAt(i, _M);
      });
      streaks.instanceMatrix.needsUpdate = true; streaks.material.opacity = flight ? 0.45 : 0.55 * wk;
    }
    leaves.visible = wk > 0.01;
    if (leaves.visible) { LF.forEach(([x0, y0, z0, ph], i) => { const span = 44; const x = (((x0 + 22 + t * 26 * (0.8 + (ph % 1) * 0.5)) % span) + span) % span - 22; _M.compose(_P.set(x, y0 + 0.6 * Math.sin(t * 5 + ph), z0 + 0.4 * Math.sin(t * 3 + ph)), _Q.setFromEuler(_E.set(t * 7 + ph, t * 5 + ph * 2, t * 3)), _S.setScalar(1)); leaves.setMatrixAt(i, _M); }); leaves.instanceMatrix.needsUpdate = true; }
    // you
    const y = youAt(t, loop);
    FLY.position.copy(y.p); FLY.rotation.set(0, 0, y.tilt);
    let Hy;
    const rTop = yard.localToWorld(BT.clone().add(v3(0.02, 1.2, 0))), rHover = yard.localToWorld(BT.clone().add(v3(0.0, 1.44, 0.0)));
    if (loop) {
      const reach = smooth(ramp(c, -1.0, -0.45));
      Hy = pose('you', c, { pos: v3(0, -0.9, 0), yaw: YAW0, expr: EX([[-9, 'proud'], [-1.6, 'smile'], [-0.95, 'sly']], c), look: cam.position,
        arms: reach > 0.02 ? { L: { target: yard.localToWorld(v3(-0.05, 0.95, 0.45)).lerp(rHover, reach), grip: 0.9 * reach }, R: { fk: [0.25, 0.15, 0.5], grip: 0.3 } } : { R: { fk: [0.25, 0.15, 0.5], grip: 0.3 }, L: { fk: [0.25, 0.15, 0.5], grip: 0.3 } } });
      if (reach < 1 && reach > 0.02) { /* the IK target slides in from a relaxed arm */ }
      fc('you', headOf('you'), H.you.root, -2.5, 0.01);
      fc('button', yard.localToWorld(BT.clone().add(v3(0, 1, 0))), button.g, -0.5, 0.01);
    } else if (y.mode === 'fly') {
      Hy = pose('you', t, { pos: v3(0, -0.9, 0), yaw: Math.PI / 2, expr: EX([[0, 'shock'], [T_FLY + 1.2, 'grin'], [5.2, 'shock'], [6.2, 'grin'], [T_YOU2, 'shock']], t), look: cam.position,
        arms: { L: { fk: [2.7, 0.5, 0.25], spread: 1 }, R: { fk: [2.7, 0.5, 0.25], spread: 1 } } });
    } else if (y.mode === 'hold') {
      const grip = yard.localToWorld(BT.clone().add(v3(0.1, 0.92, 0.12)));
      Hy = pose('you', t, { pos: v3(0, -0.9, 0), yaw: -0.4, lean: 0.25, expr: EX([[0, 'shock'], [15.6, 'worried']], t), look: cam.position,
        arms: { R: { target: grip, grip: 0.9 }, L: { target: grip.clone().add(v3(0, 0.1, 0.1)), grip: 0.9 } } });
    } else if (y.mode === 'drop') {
      Hy = pose('you', t, { pos: v3(0, -0.9, 0), yaw: YAW0, expr: EX([[0, 'shock']], t), look: cam.position, arms: { L: { fk: [2.4, 0.6, 0.2], spread: 1 }, R: { fk: [2.4, 0.6, 0.2], spread: 1 } } });
    } else {
      // standing: the hook's reach and press; the "standing still?" shrug; the wave in n1; after the drop
      const hookReach = t < T_FLY;
      const wave1 = t > 12.2 && t < T_STOP;
      const shrug = t > 7.5 && t < 8.9;
      let arms;
      if (hookReach) { const k = smooth(ramp(t, T_PRESS - 0.25, T_PRESS)); arms = { L: { target: rHover.clone().lerp(rTop, k), grip: 0.9 }, R: { fk: [0.25, 0.15, 0.5], grip: 0.3 } }; }
      else if (wave1) arms = { R: { fk: [0.25, 0.15, 0.5], grip: 0.3 }, L: { fk: [2.6, 0.3 + 0.35 * Math.sin(t * 9), 0.3], grip: 0.1 } };
      else if (shrug) { const k = Math.sin(Math.PI * ramp(t, 7.6, 8.8)); arms = { L: { fk: [0.9 * k + 0.2, 0.9 * k, 0.8], grip: 0.1 }, R: { fk: [0.9 * k + 0.2, 0.9 * k, 0.8], grip: 0.1 } }; }
      else arms = { R: { fk: [0.25, 0.15, 0.5], grip: 0.3 }, L: { fk: [0.25, 0.15, 0.5], grip: 0.3 } };
      Hy = pose('you', t, { pos: v3(0, -0.9, 0), yaw: YAW0, look: cam.position, arms,
        expr: EX([[0, 'sly'], [1.0, 'grin'], [7.2, 'proud'], [8.5, 'smile'], [8.9, 'shock'], [10.2, 'grin'], [T_LAND, 'shock'], [27.3, 'grin']], t) });
      if (t > T_LAND && t < T_LAND + 0.4) crouch(Hy, 0.5 * Math.sin(Math.PI * ramp(t, T_LAND, T_LAND + 0.4)));
    }
    Hy.root.updateMatrixWorld(true);
    // the shock cone
    boom.visible = !loop && t > 5.95 && t < JW;
    if (boom.visible) { const k = pop(t, 6.0, 0.25), u = ramp(t, 6.0, 6.6); boom.position.copy(y.p).add(v3(0.3, 0, 0)); boom.scale.setScalar(Math.max(0.001, k)); boom.userData.cm.opacity = 0.45 * k; boom.userData.ring.scale.setScalar(1 + 3 * u); boom.userData.ringM.opacity = 0.8 * (1 - u); }
    // tags
    if (!loop && !window.__noTags) {   // (__noTags: a clean thumbnail base)
      billboard(tagStop, cam, scr(cam, 0, 0.36, 3.2), pop(t, T_PRESS, 0.22) * (1 - smooth(ramp(t, 2.3, 2.6))) + pop(t, 14.68, 0.22) * (1 - smooth(ramp(t, 15.6, 15.9))) * (t > 14 ? 1 : 0));
      billboard(tagKmh, cam, scr(cam, 0, 0.42, 3.2), pop(t, 3.65, 0.3) * (1 - smooth(ramp(t, 5.85, 6.0))));
      billboard(tagSound, cam, scr(cam, 0, 0.42, 3.2), pop(t, 6.0, 0.3) * (t < JW ? 1 : 0));
      billboard(tagStill, cam, scr(cam, 0, 0.42, 3.2), pop(t, 7.75, 0.3) * (1 - smooth(ramp(t, 8.75, 8.9))));
      billboard(tagWrong, cam, scr(cam, 0, 0.42, 3.2), pop(t, 8.9, 0.2) * (1 - smooth(ramp(t, 9.9, 10.2))));
      billboard(tagSpin, cam, scr(cam, 0, 0.5, 120), pop(t, 10.75, 0.3) * (1 - smooth(ramp(t, 12.2, 12.5))));
      if (t > 21.8 && t < 25.9) {
        const b = smooth(ramp(t, 21.96, 22.6)), x3 = pop(t, 22.4, 0.25), a = smooth(ramp(t, 23.84, 24.5));
        chart.userData.draw(a, b, x3);
        billboard(chart, cam, scr(cam, 0, 0.4, 3.2), pop(t, 21.9, 0.3) * (1 - smooth(ramp(t, 25.55, 25.85))));
      }
      billboard(tagQ, cam, scr(cam, 0, 0.42, 3.2), pop(t, 25.85, 0.3) * (1 - smooth(ramp(t, 26.75, 26.88))));
      billboard(tagNo, cam, scr(cam, 0, 0.42, 3.2), pop(t, 26.88, 0.2) * (1 - smooth(ramp(t, 27.8, 28.1))));
      billboard(tagSlow, cam, scr(cam, 0, 0.5, 3.2), pop(t, 29.36, 0.3) * (1 - smooth(ramp(t, 30.55, 30.8))));
      billboard(tagMoon, cam, MOON.clone().add(v3(0, 26, 0)), pop(t, 30.86, 0.3));
      billboard(tagBrake, cam, MDIR.clone().multiplyScalar(R + 30).add(v3(0, 16, 0)), pop(t, 32.62, 0.25));
    }
    // focus checks
    if (!loop) {
      fc('you', headOf('you'), H.you.root, 0, 1.5);
      fc('flying you', yw(y.p.x, y.p.y - 0.9, y.p.z, t), H.you.root, 2.3, 7.0);
      fc('you standing', headOf('you'), H.you.root, 7.4, 9.2);
      fc('the house (spinning)', yw(-1, 4, -9, t), house, 10.6, 12.2);
      fc('you riding along', headOf('you'), H.you.root, 13.7, 14.9);
      fc('you holding on', headOf('you'), H.you.root, 17.6, 18.25);
      fc('the car', carW(t), car, 18.95, 19.3);
      { const a = (134 - 26 * ramp(t, 19.3, 21.15)) * D2R; fc('the wave', v3(66 * Math.cos(a), 66 * Math.sin(a), 0), wave, 20.0, 20.6); }
      fc('you landed', headOf('you'), H.you.root, 27.0, 27.4);
      fc('the moon', MOON.clone(), moon, 30.9, J1);
    }
    // sun + shadow box follow what we look at
    const tgt = loop ? yw(0, 0, -2, 0) : (y.mode === 'fly' ? yw(y.p.x, y.p.y, y.p.z, t) : yw(1, 0, -2, t));
    P_sun.target.position.copy(tgt); P_sun.position.copy(tgt).addScaledVector(ld, 120);
    return { focus };
  }

  function updC(t, cam) {
    const focus = [], fc = (name, p, root, a, b, need) => { if (t >= a && t < b) focus.push([name, p, root || null, need]); };
    caust.offset.set(t * 0.03, t * 0.02); surfT.offset.set(t * 0.02, -t * 0.015);
    shafts.forEach((m, i) => { m.material.opacity = 0.22 + 0.13 * Math.sin(t * 1.3 + i); });
    FI.forEach(([rr, y0, ph, sp, cz, s], i) => { const a = ph + t * sp; _M.compose(_P.set(Math.cos(a) * rr, y0 + 0.3 * Math.sin(t * 2 + i), cz + Math.sin(a) * rr * 0.7), _Q.setFromEuler(_E.set(0, -a - (sp > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.PI, 0.15 * Math.sin(t * 9 + i))), _S.setScalar(s)); fish.setMatrixAt(i, _M); });
    fish.instanceMatrix.needsUpdate = true;
    // the split: the front half slides away; the back half is the fossil's cut face
    const sp = smooth(ramp(t, 38.8, 39.4));
    front.visible = sp < 0.999; front.position.set(1.4 * sp, 0.15 * sp, 0.6 * sp); front.rotation.set(0, -0.6 * sp, -0.25 * sp);
    heroLid.rotation.x = -0.3 - 0.4 * Math.sin(t * 1.2) * 0.2;
    counter.visible = t > 39.7;
    if (counter.visible) { const u = ramp(t, 39.75, 40.75); countT.offset.set(0, 0.5 - u * 4.2); }
    billboard(tag70, cam, scr(cam, 0, 0.42, 3.2), pop(t, 33.15, 0.3) * (1 - smooth(ramp(t, 34.6, 34.85))));
    billboard(tagDay, cam, scr(cam, 0, 0.42, 3.2), pop(t, 35.83, 0.3) * (1 - smooth(ramp(t, 37.3, 37.55))));
    billboard(tagLayer, cam, scr(cam, 0, 0.42, 3.2), pop(t, 39.84, 0.25) * (1 - smooth(ramp(t, 40.3, 40.45))));
    billboard(tag372, cam, scr(cam, 0, 0.42, 3.2), pop(t, 40.44, 0.25));
    fc('the reef', c3(0, 1.6, 0), hero, 33.4, 35.6);
    fc('the clam', c3(0, 1.2, 0), hero, 37.0, 38.8);
    fc('the layers', c3(0, 1.1, 0), back, 39.4, JE);
    return { focus };
  }

  // ---------------------------------------------------------------- camera
  // keys [t, pos, look, fov, roll (deg)]; positions may be functions of t. Y(...) = in the yard's turning frame.
  const fly = (x, y, z) => (t) => { const p = youAt(t, false).p; return yw(p.x + x, p.y + y, p.z + z, t); };
  const KEYS = [
    // ---- hook (P): you, the button; press; fly east; 1,670 km/h; faster than sound
    [0.0, Y(2.6, 2.0, 5.2), Y(-0.55, 1.2, 0.05), 48, 0],
    [0.7, Y(2.2, 1.85, 4.6), Y(-0.6, 1.25, 0.1), 46, -2],
    [1.38, Y(1.7, 1.65, 3.9), Y(-0.6, 1.15, 0.25), 44, 0],
    [1.85, fly(-1.2, 0.6, 4.4), fly(0.4, 0, 0), 56, 6],
    [2.7, fly(-3.4, 1.0, 4.2), fly(1.2, 0, 0), 58, -4],
    [3.7, fly(-2.4, 0.2, 3.3), fly(0.6, -0.6, 0), 56, 0],
    [4.9, fly(-4.5, 2.2, 6.0), fly(-1.5, -1.0, 0), 60, -3],
    [6.0, fly(3.2, 0.8, 3.7), fly(0, 0, 0), 60, 3],
    [JW - 0.01, fly(4.4, 1.1, 4.9), fly(0, 0, 0), 64, -2],
    // ---- you're standing still... right? (riding along with the yard)
    [JW + 0.01, Y(1.8, 1.45, 3.8), Y(0.0, 1.15, 0.3), 46, 0],
    [8.5, Y(2.3, 1.6, 4.6), Y(0.0, 1.15, 0.3), 48, 2],
    // ---- n1: WRONG. Pull out to the spinning planet; then swoop back down and ride along
    [8.95, Y(2.0, 1.5, 4.0), Y(0.0, 1.2, 0.3), 46, -3],
    [9.7, Y(8, 9, 22), Y(0, 0, 0), 52, 0],
    [10.5, v3(-42, 44, 98), v3(-40, 37, 0), 50, 0],
    [11.7, v3(-30, 48, 92), v3(-30, 41, 0), 50, 0],
    [12.55, Y(16, 32, 84), Y(0, 0, 0), 50, 0],
    [13.25, Y(5, 5, 15), Y(0, 1.2, 0), 50, 0],
    [14.0, Y(2.7, 1.9, 5.4), Y(-0.1, 1.2, 0.3), 46, 0],
    // ---- n2: STOP. Everything that isn't bolted down keeps going east
    [14.66, Y(2.9, 2.0, 5.8), Y(-0.1, 1.2, 0.3), 46, 0],
    [15.3, Y(4.5, 2.4, 8.5), Y(1.5, 1.2, 0), 52, -3],
    [16.4, Y(9, 3.5, 13), Y(6, 1.5, 0), 56, 2],
    [17.6, Y(2.2, 1.6, 4.2), Y(0.2, 1.1, 0.4), 46, 0],
    [18.4, Y(6, 2.2, 6), (t) => youW(t), 52, -4],
    [18.95, Y(17, 3.2, 7), (t) => carW(t), 54, 3],
    [19.3, Y(15.5, 3.6, 6.6), (t) => carW(t), 54, 0],
    [19.85, Y(12, 4.2, 5.5), Y(-30, 3, 0), 52, 0],
    [20.5, Y(7, 3.2, 3.5), Y(-34, 5, 0), 48, 2],
    // ---- n3: the wind; the chart
    [21.15, Y(-7, 2.4, 9), Y(1, 2.6, -3), 52, 0],
    [22.4, Y(-6, 2.0, 7.6), Y(1.5, 2.6, -3), 50, -2],
    [23.8, Y(-5, 1.8, 7), Y(2, 2.8, -3), 48, 2],
    [25.4, Y(-4.4, 1.7, 6.4), Y(1.6, 2.5, -2.5), 46, 0],
    // ---- n4: could that happen? NO. Then whip out to space
    [26.2, Y(1.8, 1.8, 6.2), Y(0, 2.8, 0), 50, -2],
    [26.95, Y(2.4, 1.6, 4.8), Y(0.1, 1.1, 0.4), 46, 0],
    [27.5, Y(2.6, 1.8, 5.2), Y(0.1, 1.2, 0.4), 46, 0],
    [28.45, v3(0, 40, 250), v3(0, 5, 0), 50, 0],
    // ---- n5: slowing down; the Moon; the brake
    [29.4, v3(20, 40, 255), v3(-10, 30, 0), 50, -2],
    [30.9, v3(30, 60, 262), v3(-18, 62, -10), 52, 0],
    [32.0, v3(24, 56, 250), v3(-16, 58, -10), 52, 2],
    [J1 - 0.01, v3(20, 54, 244), v3(-15, 56, -10), 52, 0],
    // ---- n6 (C): 70 million years ago; the reef; the clam; one layer a day
    [J1 + 0.01, c3(-10, 8, 22), c3(0, 2, -4), 54, 3],
    [34.6, c3(-5, 5.4, 14), c3(0, 1.6, -2), 52, 0],
    [35.9, c3(1.5, 3.8, 9.5), c3(0, 1.4, -0.5), 50, -2],
    [37.2, c3(2.6, 2.7, 5.4), c3(0, 1.2, 0), 48, 2],
    [38.4, c3(1.2, 1.9, 3.4), c3(0, 1.15, 0), 46, 0],
    [39.2, c3(0.7, 1.45, 4.4), c3(0, 1.15, 0), 44, 0],
    [40.1, c3(0.3, 1.35, 3.8), c3(0, 1.15, 0), 42, 0],
    [JE - 0.01, c3(0.15, 1.3, 3.5), c3(0, 1.15, 0), 42, 0],
  ];
  const LK = [
    // ---- the end (P): you hover over the button again; the camera settles into frame 1
    [JE - DUR, Y(3.6, 2.6, 6.8), Y(-0.4, 1.2, -0.2), 50, 3],
    [-1.2, Y(3.0, 2.2, 6.0), Y(-0.5, 1.2, 0.0), 48, -1],
    [0.0, Y(2.6, 2.0, 5.2), Y(-0.55, 1.2, 0.05), 48, 0],
    [0.7, Y(2.2, 1.85, 4.6), Y(-0.6, 1.25, 0.1), 46, -2],
  ];
  const val = (x, t) => (typeof x === 'function' ? x(t) : x);
  function segKeys(t) {
    let lo = -1, hi = 1e9;
    for (const j of SJ) { if (t < j.t) hi = Math.min(hi, j.t); else lo = Math.max(lo, j.t); }
    return KEYS.filter((k) => k[0] >= lo && k[0] < hi);
  }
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
  // the roll that makes the screen's up match the yard's up (riding along with the turning planet)
  function rideRoll(pos, look, upW) {
    const f = look.clone().sub(pos).normalize(), r0 = f.clone().cross(v3(0, 1, 0)).normalize(), u0 = r0.clone().cross(f);
    const ud = upW.clone().addScaledVector(f, -f.dot(upW)).normalize();
    return Math.atan2(-r0.dot(ud), u0.dot(ud));
  }
  function camKeys(list, t, th) {
    const ev = list.map((k) => { const p = val(k[1], t), l = val(k[2], t); return [k[0], [p.x, p.y, p.z], [l.x, l.y, l.z], [k[3], k[4] || 0, 0]]; });
    const fr = herm(ev, t, 3);
    const pos = herm(ev, t, 1), look = herm(ev, t, 2);
    const rd = th === undefined ? 1 : ride(t);
    const extra = rd > 0.001 ? rd * rideRoll(pos, look, v3(0, 1, 0).applyAxisAngle(ZA, th === undefined ? 0 : th)) : 0;
    return { pos, look, fov: fr.x, roll: fr.y * D2R + extra };
  }
  // energy: a quick zoom punch (fov -8 %) on each hit, and a shake on the stops
  const HITS = [1.40, 1.6, 3.65, 6.0, 8.9, 11.11, 14.68, 15.25, 18.29, 18.9, 19.96, 21.96, 22.4, 24.36, 26.88, 27.99, 29.36, 30.86, 32.62, 33.11, 35.83, 38.73, 39.84];
  const LHITS = [-1.89, -0.44];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const shake = (t) => { const k = Math.max(Math.exp(-Math.max(0, t - T_PRESS) / 0.25) * (t > T_PRESS ? 1 : 0), Math.exp(-Math.max(0, t - 14.68) / 0.3) * (t > 14.68 ? 1 : 0), Math.exp(-Math.max(0, t - T_LAND) / 0.2) * (t > T_LAND ? 1 : 0)); return v3(Math.sin(t * 91) * 0.06 * k, Math.sin(t * 77 + 1) * 0.05 * k, 0); };
  const mode = (t) => (t >= JE ? 'end' : 'story');
  function camRaw(t) {
    if (mode(t) === 'story') { const c = camKeys(segKeys(t), t, setOf(t) === 'P' ? theta(t) : undefined); c.fov *= 1 - 0.08 * punch(t, HITS); c.pos.add(shake(t)); if (setOf(t) !== 'P') c.roll = c.roll; return c; }
    const lc = t - DUR; const c = camKeys(LK, lc, 0); c.fov *= 1 - 0.08 * punch(lc, LHITS); return c;
  }
  const setOf = (t) => (t >= JE ? 'P' : t >= J1 ? 'C' : 'P');

  function update(t, camera) {
    const S = setOf(t);
    for (const k in SETS) SETS[k].visible = k === S;
    scene.fog = FOG[S];
    hideAll();
    camera.updateMatrixWorld(true);
    if (S === 'P') sky.position.copy(camera.position); else skyC.position.copy(camera.position).sub(O.C);
    const r = S === 'C' ? updC(t, camera) : updP(t, camera, mode(t) === 'end' ? t - DUR : undefined);
    return { subjects: [], focus: r.focus };
  }

  scene.updateMatrixWorld(true);
  return {
    scene, camRaw, update,
    exposure: (t) => (setOf(t) === 'C' ? 0.95 : 0.9),
    bloom: [0.85, 0.35, 0.5], vignette: 0.26,
    title: { lines: ['WHAT IF THE EARTH', 'STOPPED SPINNING?'], hi: ['STOPPED', 'SPINNING?'], hold: 2.0, out: 0.4 },
    cta: { lines: ['WHAT SHOULD WE', 'TRY NEXT? 👇'], t0: 41.3, t1: DUR - 0.3 },
    hilite: new Set(['STOP', 'EARTH', 'ONE', 'SECOND', 'EAST', '1,600', 'KILOMETRES', 'FASTER', 'SOUND', 'STILL', 'WRONG', 'SPINNING', 'FAST', 'FEEL', 'PLANET', 'EVERYTHING', 'BOLTED', 'YOU', 'CARS', 'OCEANS', 'AIR', 'THREE', 'TIMES', 'TORNADO', 'MEASURED', 'NO', 'TWIST', 'SLOWING', 'REAL', 'MOON', 'BRAKE', '70', 'MILLION', '23', 'HALF', 'HOURS', 'FOSSIL', 'CLAM', 'LAYER', 'DAY', 'NEVER', 'COMPLETELY', 'DID']),
    grade: (t) => (setOf(t) === 'C' ? { sat: 1.15, con: 1.05, gain: [0.98, 1.0, 1.02] } : { sat: 1.2, con: 1.06, gain: [1.02, 1.0, 0.98] }),
  };
}
