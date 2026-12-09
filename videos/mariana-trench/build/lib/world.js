// "What If You Sank to the Bottom of the Mariana Trench?": our own look. Stylised 3D people in vibrant, high-detail 3D sets, one flowing camera.
// Episode 7 of the "What if?" series. The host (the creator's own 3D character) is "you", riding a glass bubble sub of our own design.
// One world (D): the sub stays at the origin and the ocean moves past it. Depth (m) is a function of time and drives the water colour,
// the light (red goes first), the marine snow, the surface above, the creatures, Everest, the 1960 ghost sub and the floor below.
// No logos, no flags, no real people's likenesses. Everything is a pure function of t.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, lerp, smooth, ramp, mulberry, std, mesh, noOcclude, clamp, waveHeight, WAVES_HARBOUR } from './core.js';
import { makeHuman, exprAt, EXPR, PRESETS } from './human.js';
import { normalTex, ripples, bumpy } from './nature.js';
import { skyDome, makeCar } from './town.js';
import * as P from './props.js';

// ---------------------------------------------------------------- timeline (from events.json: your approved voice)
const J1 = 46.15;                                   // white: from the bottom back up to the surface (the loop)
const SJ = [{ t: J1, kind: 'white' }];
export const JOINS = [];
const O = { D: v3(0, 0, 0) };
const s3 = (x, y, z) => v3(x, y, z);
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
const CORAL = '#ff6f61';
const D2R = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);
// depth (m) against time: monotone cubic through the keys, so the counter never runs backwards
const DK = [[0, 0], [1.5, 4], [3.0, 20], [4.8, 55], [6.5, 100], [8.0, 160], [10.0, 300], [10.6, 1000], [12.5, 1250], [14.6, 2600], [15.4, 4000],
  [19.8, 4600], [20.4, 6000], [21.3, 8400], [24.4, 8600], [26.1, 8849], [28.6, 8950], [29.4, 9050], [33.8, 9400], [34.4, 10300], [35.0, 10935]];
const DM = (() => { const n = DK.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((DK[i + 1][1] - DK[i][1]) / (DK[i + 1][0] - DK[i][0]));
  m.push(0); for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])); m.push(0); return m; })();
function depthAt(x) {
  if (x <= 0) return 0; if (x >= DK[DK.length - 1][0]) return DK[DK.length - 1][1];
  let i = 0; while (DK[i + 1][0] < x) i++;
  const [t0, y0] = DK[i], [t1, y1] = DK[i + 1], h = t1 - t0, u = (x - t0) / h;
  return (2 * u ** 3 - 3 * u * u + 1) * y0 + (u ** 3 - 2 * u * u + u) * h * DM[i] + (-2 * u ** 3 + 3 * u * u) * y1 + (u ** 3 - u * u) * h * DM[i + 1];
}
const scrollOf = (d) => 25 * Math.log(1 + d / 20);   // how far the ocean has streamed past (world units)
function sun(g, color, k, box = 24, far = 300) {
  const s = new THREE.DirectionalLight(color, k); s.castShadow = true;
  s.shadow.mapSize.set(2048, 2048); Object.assign(s.shadow.camera, { left: -box, right: box, top: box, bottom: -box, near: 1, far });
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
// ---------------------------------------------------------------- screen cards (billboards with a canvas we redraw)
function makeCard(width, W, Hc, drawFn) {
  const c = document.createElement('canvas'); c.width = W; c.height = Hc;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, width * Hc / W), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
  m.renderOrder = 6; noOcclude(m); m.visible = false;
  let key = '';
  m.userData.draw = (state) => { const k2 = JSON.stringify(state); if (k2 === key) return; key = k2; const g = c.getContext('2d'); g.clearRect(0, 0, W, Hc); drawFn(g, W, Hc, state); tex.needsUpdate = true; };
  return m;
}
function darkPanel(g, W, Hc, r = 46) {
  g.save(); g.translate(12, 16); pill(g, W - 24, Hc - 32, r); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fill(); g.restore();
  pill(g, W - 24, Hc - 32, r); g.fillStyle = 'rgba(26,30,60,0.94)'; g.fill(); g.lineWidth = 10; g.strokeStyle = '#ffffff'; g.stroke();
}
// your mug: all red, so the deep blue light can turn it grey
function makeMug() {
  const g = new THREE.Group();
  const red = std('#e8262c', { roughness: 0.35 });
  mesh(g, new THREE.CylinderGeometry(0.045, 0.04, 0.1, 20), red, [0, 0.05, 0]);
  g.userData.top = mesh(g, new THREE.CircleGeometry(0.04, 20).rotateX(-Math.PI / 2), std('#5a341c', { roughness: 0.2 }), [0, 0.092, 0], { cast: false });
  mesh(g, new THREE.TorusGeometry(0.025, 0.007, 8, 16), red, [0.05, 0.05, 0]);
  g.userData.red = red;
  return g;
}
const softTex = (inner, outer = 'rgba(0,0,0,0)') => P.texOf(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
// ---------------------------------------------------------------- the ocean by depth
const WATER = [[0, '#2ac8d8'], [20, '#18a4c8'], [60, '#0e74b4'], [150, '#0a4a92'], [400, '#06265a'], [1000, '#020a1a'], [12000, '#01040b']];
function waterColor(d, out = new THREE.Color()) {
  let i = 0; while (i < WATER.length - 2 && d > WATER[i + 1][0]) i++;
  const [a, ca] = WATER[i], [b, cb] = WATER[i + 1];
  return out.set(ca).lerp(new THREE.Color(cb), smooth(clamp((d - a) / (b - a), 0, 1)));
}
// ---------------------------------------------------------------- the glass bubble sub (our own design: yellow and white, no logos)
const SUB_R = 1.2, FLOOR_Y = -0.75;
function makeSub() {
  const g = new THREE.Group();
  const yel = std('#ffc21a', { roughness: 0.35, metalness: 0.15 }), wht = std('#f4f6f8', { roughness: 0.4 }), dark = std('#2a3038', { roughness: 0.6 });
  const red = std('#e8262c', { roughness: 0.4 });
  // the glass: see-through, just a sheen and a rim
  const glass = new THREE.Mesh(new THREE.SphereGeometry(SUB_R, 64, 40), new THREE.MeshStandardMaterial({ color: '#d8f4ff', transparent: true, opacity: 0.08, roughness: 0.05, metalness: 0.0, envMapIntensity: 0.4, depthWrite: false, side: THREE.FrontSide }));
  glass.renderOrder = 3; noOcclude(glass); g.add(glass); g.userData.glass = glass;
  const rimM = new THREE.MeshBasicMaterial({ color: '#bfefff', transparent: true, opacity: 0.0, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, toneMapped: false });
  const rim = new THREE.Mesh(new THREE.SphereGeometry(SUB_R * 1.012, 48, 32), rimM); noOcclude(rim); rim.renderOrder = 2; g.add(rim); g.userData.rim = rimM;
  // equator band, hatch ring on top, the floor and your seat
  mesh(g, new THREE.TorusGeometry(SUB_R * 0.995, 0.045, 12, 64).rotateX(Math.PI / 2), yel, [0, -0.32, 0]).scale.set(1, 1, 1);
  mesh(g, new THREE.TorusGeometry(0.34, 0.05, 10, 32).rotateX(Math.PI / 2), yel, [0, SUB_R * 0.95, 0]);
  mesh(g, new THREE.CylinderGeometry(0.3, 0.3, 0.04, 28), wht, [0, SUB_R * 0.98, 0]);
  const fr = Math.sqrt(SUB_R * SUB_R - FLOOR_Y * FLOOR_Y);
  mesh(g, new THREE.CylinderGeometry(fr, fr * 0.96, 0.06, 40), std('#3a4450', { roughness: 0.8 }), [0, FLOOR_Y - 0.03, 0]);
  mesh(g, new RoundedBoxGeometry(0.5, 0.12, 0.46, 3, 0.05), yel, [0, FLOOR_Y + 0.36, -0.22]);
  mesh(g, new THREE.CylinderGeometry(0.05, 0.06, 0.3, 12), dark, [0, FLOOR_Y + 0.15, -0.22]);
  mesh(g, new RoundedBoxGeometry(0.5, 0.5, 0.1, 3, 0.04), yel, [0, FLOOR_Y + 0.62, -0.47]).rotation.x = -0.15;
  // the console: low, so it never hides you; its screens light the cabin
  const con = new THREE.Group(); con.position.set(0, FLOOR_Y, 0.62); g.add(con);
  mesh(con, new RoundedBoxGeometry(0.9, 0.3, 0.22, 3, 0.05), wht, [0, 0.15, 0]);
  const scrM = new THREE.MeshStandardMaterial({ color: '#0a1820', emissive: '#3ad8ff', emissiveIntensity: 0.8, roughness: 0.3 });
  mesh(con, new THREE.PlaneGeometry(0.32, 0.14).rotateX(-0.9), scrM, [-0.2, 0.31, -0.02], { cast: false });
  mesh(con, new THREE.PlaneGeometry(0.22, 0.14).rotateX(-0.9), new THREE.MeshStandardMaterial({ color: '#0a1820', emissive: '#7dffb0', emissiveIntensity: 0.7 }), [0.22, 0.31, -0.02], { cast: false });
  g.userData.screens = scrM;
  // the hull under the bubble: a chunky yellow chassis with a red stripe, skids, two thrusters, headlights, a little arm
  const hull = new THREE.Group(); hull.position.y = -SUB_R * 0.78; g.add(hull);
  mesh(hull, new THREE.CylinderGeometry(1.05, 0.9, 0.42, 40), yel, [0, -0.12, 0]);
  mesh(hull, new THREE.CylinderGeometry(1.06, 1.06, 0.07, 40, 1, true), red, [0, -0.02, 0]);
  mesh(hull, new THREE.CylinderGeometry(0.92, 0.8, 0.12, 40), wht, [0, -0.38, 0]);
  for (const s of [-1, 1]) {
    const sk = mesh(hull, new THREE.CapsuleGeometry(0.06, 1.7, 6, 12).rotateX(Math.PI / 2), dark, [s * 0.62, -0.62, 0]);
    void sk;
    for (const z of [-0.5, 0.5]) mesh(hull, new THREE.CylinderGeometry(0.035, 0.035, 0.22, 8), dark, [s * 0.62, -0.5, z]);
    // thrusters
    const th = new THREE.Group(); th.position.set(s * 1.18, -0.05, -0.35); hull.add(th);
    mesh(th, new THREE.CylinderGeometry(0.2, 0.2, 0.42, 24, 1, true).rotateX(Math.PI / 2), yel);
    mesh(th, new THREE.CylinderGeometry(0.21, 0.21, 0.05, 24, 1, true).rotateX(Math.PI / 2), red, [0, 0, 0.18]);
    mesh(th, new THREE.CylinderGeometry(0.06, 0.06, 0.3, 10).rotateX(Math.PI / 2), dark);
    const prop = new THREE.Group(); prop.position.z = -0.12; th.add(prop);
    for (let k = 0; k < 3; k++) { const b = mesh(prop, new THREE.BoxGeometry(0.34, 0.07, 0.015), dark); b.rotation.z = k * 2.094; b.rotation.y = 0.4; }
    (g.userData.props = g.userData.props || []).push(prop);
    mesh(hull, new THREE.BoxGeometry(0.4, 0.06, 0.1), dark, [s * 1.0, -0.05, -0.35]);
  }
  // headlights (their light is added by the world, so it can switch them on)
  const lampM = new THREE.MeshStandardMaterial({ color: '#fff8e0', emissive: '#fff4d0', emissiveIntensity: 0, roughness: 0.2 });
  g.userData.lamps = [];
  for (const s of [-1, 1]) {
    const L = new THREE.Group(); L.position.set(s * 0.62, -0.02, 0.86); hull.add(L);
    mesh(L, new THREE.CylinderGeometry(0.11, 0.13, 0.14, 20).rotateX(Math.PI / 2), dark);
    mesh(L, new THREE.CircleGeometry(0.1, 20), lampM, [0, 0, 0.075], { cast: false });
    g.userData.lamps.push(L);
  }
  g.userData.lampM = lampM;
  // the arm that holds the foam cup's string
  const arm = new THREE.Group(); arm.position.set(0.85, -0.1, 0.55); hull.add(arm);
  mesh(arm, new THREE.CylinderGeometry(0.04, 0.04, 0.6, 10).rotateZ(-1.1), dark, [0.25, 0.12, 0.05]);
  mesh(arm, new THREE.SphereGeometry(0.06, 12, 10), yel, [0.52, 0.25, 0.08]);
  g.userData.armTip = (() => { const o = new THREE.Object3D(); o.position.set(0.52, 0.2, 0.08); arm.add(o); return o; })();
  return g;
}
// the foam cup: drawn on like the real ones scientists send down
function makeFoamCup() {
  // the cup's face gets more worried the more it's squeezed: 0 happy, 1 nervous, 2 screaming
  const face = (f) => P.texOf(512, 256, (g, w, h) => {
    g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, w, h);
    g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = g.fillStyle = '#ff4a6a';
    g.beginPath(); g.arc(120, 120, 60, 0, 7); g.stroke();
    if (f === 0) { g.beginPath(); g.arc(98, 104, 9, 0, 7); g.arc(142, 104, 9, 0, 7); g.fill(); g.beginPath(); g.arc(120, 128, 32, 0.25, Math.PI - 0.25); g.stroke(); }
    if (f === 1) {
      g.beginPath(); g.arc(98, 106, 12, 0, 7); g.arc(142, 106, 12, 0, 7); g.fill();
      g.beginPath(); g.moveTo(96, 150); for (let x = 96; x <= 144; x += 8) g.lineTo(x, 150 + (x / 8 % 2 ? 6 : -6)); g.stroke();
      g.fillStyle = '#4ab8ff'; g.beginPath(); g.moveTo(178, 70); g.quadraticCurveTo(192, 96, 178, 102); g.quadraticCurveTo(164, 96, 178, 70); g.fill();   // a sweat drop
    }
    if (f === 2) {
      g.lineWidth = 7; g.beginPath(); g.moveTo(84, 84); g.lineTo(106, 92); g.moveTo(156, 84); g.lineTo(134, 92); g.stroke();
      g.beginPath(); g.arc(98, 108, 13, 0, 7); g.arc(142, 108, 13, 0, 7); g.fill();
      g.beginPath(); g.ellipse(120, 148, 16, 22, 0, 0, 7); g.fill();
    }
    g.strokeStyle = '#2a7aff'; g.lineWidth = 9; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(240, 70 + i * 50); for (let x = 240; x < 480; x += 12) g.lineTo(x, 70 + i * 50 + 14 * Math.sin(x * 0.08 + i)); g.stroke(); }
    g.fillStyle = '#ffb000'; g.font = P.FONT(64, 900); g.fillText(['HI!', 'UH...', 'HELP!'][f], 320, 230);
  });
  const faces = [face(0), face(1), face(2)], tex = faces[0];
  const g = new THREE.Group();
  const cup = mesh(g, new THREE.CylinderGeometry(0.1, 0.07, 0.24, 28, 1, true), std('#ffffff', { map: tex, roughness: 0.85, side: THREE.DoubleSide }), [0, -0.12, 0]);
  mesh(g, new THREE.TorusGeometry(0.1, 0.008, 8, 28).rotateX(Math.PI / 2), std('#ffffff', { roughness: 0.8 }), [0, 0, 0]);
  mesh(g, new THREE.CircleGeometry(0.07, 24).rotateX(Math.PI / 2), std('#f4f2ea', { roughness: 0.85 }), [0, -0.24, 0]);
  g.userData.cup = cup;
  let cur = 0; g.userData.setFace = (f) => { if (f !== cur) { cur = f; cup.material.map = faces[f]; cup.material.needsUpdate = true; } };
  return g;
}
// ---------------------------------------------------------------- the depth counter (a screen card)
const fmt = (n) => Math.round(n).toLocaleString('en-US');
function depthDraw(g, W, Hc, s) {
  darkPanel(g, W, Hc, 60);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = s.bottom ? '#7dffb0' : 'rgba(255,255,255,0.82)'; g.font = P.FONT(58, 900); g.fillText(s.bottom ? 'THE BOTTOM!' : 'DEPTH', (W - 24) / 2, 88);
  g.fillStyle = '#ffd23f'; g.font = P.FONT(150, 900);
  const txt = fmt(s.d) + ' m'; let px = 150; const tw = g.measureText(txt).width; if (tw > W - 120) { px = Math.floor(150 * (W - 120) / tw); g.font = P.FONT(px, 900); }
  g.fillText(txt, (W - 24) / 2, Hc / 2 + 22);
  // progress bar to 11 km
  const bw = W - 160, x0 = 56, y0 = Hc - 74;
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.save(); g.translate(x0, y0); pill(g, bw, 22, 11); g.fill();
  g.fillStyle = '#3ad8ff'; pill(g, Math.max(22, bw * Math.min(1, s.d / 10935)), 22, 11); g.fill(); g.restore();
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = P.FONT(34, 900); g.textAlign = 'left'; g.fillText('11 KM', x0 + bw + 10, y0 + 12);
}
// ---------------------------------------------------------------- deep-sea life (our own designs)
function makeJelly(color, seed) {
  const g = new THREE.Group(), r = mulberry(seed);
  const m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.6, transparent: true, opacity: 0.62, roughness: 0.3, depthWrite: false, side: THREE.DoubleSide });
  const bell = mesh(g, new THREE.SphereGeometry(0.22, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), m, [0, 0, 0], { cast: false });
  const inner = mesh(g, new THREE.SphereGeometry(0.12, 16, 10), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, toneMapped: false, depthWrite: false }), [0, 0.04, 0], { cast: false });
  void inner;
  const tm = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, toneMapped: false, depthWrite: false });
  const tents = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2, rr = 0.15 + r() * 0.04, L = 0.45 + r() * 0.35;
    const pts = []; for (let k = 0; k <= 8; k++) pts.push(v3(Math.cos(a) * rr * (1 - k / 14), -0.03 - (k / 8) * L, Math.sin(a) * rr * (1 - k / 14)));
    const tb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.008, 5), tm); g.add(tb); tents.push(tb);
  }
  noOcclude(g); g.userData.bell = bell; g.userData.tents = tents; g.userData.mat = m; g.userData.tm = tm;
  return g;
}
function makeLanternFish() {
  const g = new THREE.Group();
  const body = std('#1c2430', { roughness: 0.4, metalness: 0.3 });
  mesh(g, new THREE.SphereGeometry(0.1, 16, 12).scale(1.6, 0.85, 0.6), body, [0, 0, 0], { cast: false });
  const tail = new THREE.Group(); tail.position.x = -0.15; g.add(tail);
  mesh(tail, new THREE.ConeGeometry(0.06, 0.12, 8).rotateZ(Math.PI / 2).scale(1, 1, 0.3), body, [-0.05, 0, 0], { cast: false });
  const dotM = new THREE.MeshBasicMaterial({ color: '#7dfff0', toneMapped: false });
  for (let i = 0; i < 6; i++) mesh(g, new THREE.SphereGeometry(0.009, 6, 4), dotM, [0.1 - i * 0.04, -0.045, 0.055], { cast: false });
  for (let i = 0; i < 6; i++) mesh(g, new THREE.SphereGeometry(0.009, 6, 4), dotM, [0.1 - i * 0.04, -0.045, -0.055], { cast: false });
  mesh(g, new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshBasicMaterial({ color: '#fffbd0', toneMapped: false }), [0.13, 0.03, 0.04], { cast: false });
  g.userData.tail = tail; noOcclude(g);
  return g;
}
function makeSnailfish() {
  // the deepest fish ever filmed is a pale, soft snailfish: a round head, a long tapering tail
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: '#f6d2d8', emissive: '#f0b8c4', emissiveIntensity: 0.55, roughness: 0.35, transparent: true, opacity: 0.92 });
  mesh(g, new THREE.SphereGeometry(0.1, 20, 14).scale(1.25, 1, 0.95), skin, [0, 0, 0], { cast: false });
  const eyeM = new THREE.MeshBasicMaterial({ color: '#1a1012' });
  for (const s of [-1, 1]) mesh(g, new THREE.SphereGeometry(0.016, 8, 6), eyeM, [0.07, 0.035, s * 0.07], { cast: false });
  const segs = []; let parent = g;
  for (let i = 0; i < 6; i++) {
    const o = new THREE.Group(); o.position.x = i === 0 ? -0.09 : -0.065; parent.add(o);
    const r0 = 0.075 * (1 - i / 6.5);
    mesh(o, new THREE.SphereGeometry(r0, 12, 8).scale(1.3, 1, 0.8), skin, [-0.03, 0, 0], { cast: false });
    segs.push(o); parent = o;
  }
  const fin = new THREE.MeshStandardMaterial({ color: '#ffe8ec', transparent: true, opacity: 0.55, side: THREE.DoubleSide, roughness: 0.4 });
  mesh(segs[5], new THREE.PlaneGeometry(0.12, 0.08), fin, [-0.06, 0, 0], { cast: false });
  for (const s of [-1, 1]) { const p = mesh(g, new THREE.PlaneGeometry(0.09, 0.06), fin, [0.0, -0.05, s * 0.08], { cast: false }); p.rotation.x = s * 0.8; }
  g.userData.segs = segs; noOcclude(g);
  return g;
}
// ---------------------------------------------------------------- Everest, upside down from the surface: its tip marks 8,849 m
function makeEverest() {
  const g = new THREE.Group();
  let geo = new THREE.CylinderGeometry(0.02, 8, 22, 36, 16, true);   // not ConeGeometry: in r169 a zero-radius tip builds only half the triangles
  const pos = geo.attributes.position, r = mulberry(77);
  const bumps = []; for (let i = 0; i < 34; i++) bumps.push([r() * 6.28, r() * 22 - 11, 0.6 + r() * 2.6, 1.0 + r() * 2.5]);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), a = Math.atan2(z, x), rr = Math.hypot(x, z);
    if (rr < 1e-4) continue;
    let k = 1 + 0.16 * Math.sin(a * 3 + y * 0.15) + 0.22 * Math.abs(Math.sin(a * 5 + y * 0.35)) + 0.1 * Math.sin(a * 11 - y * 0.6);
    for (const [ba, by, bh, bw] of bumps) { const da = Math.atan2(Math.sin(a - ba), Math.cos(a - ba)); k += bh * 0.07 * Math.exp(-((da * 4) ** 2) - ((y - by) / bw) ** 2); }
    pos.setXYZ(i, x * k, y + 0.5 * Math.sin(a * 7) * (rr / 8), z * k);
  }
  geo.rotateX(Math.PI); geo.translate(0, 11, 0);                       // tip down, at y = 0
  geo.computeVertexNormals(); geo = geo.toNonIndexed();               // smooth normals, so the slopes shade softly
  const p2 = geo.attributes.position, nrm = geo.attributes.normal, col = new Float32Array(p2.count * 3);
  const Ld = v3(0.55, 0.3, 0.78).normalize(), snowC = new THREE.Color('#e6f2ff'), rockC = new THREE.Color('#4e6a86'), darkC = new THREE.Color('#2c3f56'), c = new THREE.Color();
  for (let i = 0; i < p2.count; i++) {
    const x = p2.getX(i), y = p2.getY(i), z = p2.getZ(i), a = Math.atan2(z, x);
    const lit = Math.max(0, nrm.getX(i) * Ld.x + nrm.getY(i) * Ld.y + nrm.getZ(i) * Ld.z), sh = 0.35 + 0.6 * lit;
    // snow streaks run down the gullies from the summit (the tip, at the bottom); bare rock higher up the (upside-down) mountain
    const streak = 0.5 + 0.5 * Math.sin(a * 9 + y * 0.25) * Math.sin(a * 4 - y * 0.12);
    const snowAmt = clamp(1 - smooth(clamp((y - 2.5) / 7, 0, 1)) + 0.45 * streak * (1 - smooth(clamp((y - 9) / 8, 0, 1))) - 0.25, 0, 1);
    c.copy(darkC).lerp(rockC, 0.5 + 0.5 * Math.sin(a * 13 + y * 0.8)).lerp(snowC, snowAmt).multiplyScalar(sh * 0.82);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const fill = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 1, depthWrite: true, side: THREE.DoubleSide, fog: false, toneMapped: false });
  const wire = new THREE.LineBasicMaterial({ color: '#cff4ff', transparent: true, opacity: 0.12, fog: false, toneMapped: false });
  const m = new THREE.Mesh(geo, fill); noOcclude(m); g.add(m);
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), wire); noOcclude(e); g.add(e);
  const snow = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.0, depthWrite: false, fog: false, toneMapped: false });
  // a snowman on the summit: the whole mountain hangs upside down, so he does too
  const sm = new THREE.Group(); sm.rotation.z = Math.PI; sm.position.set(0, -0.05, 0); g.add(sm);
  const B = (c) => new THREE.MeshBasicMaterial({ color: c, fog: false, toneMapped: false, transparent: true });
  const white = B('#f4fbff'), shade = B('#c4d6ea'), coal = B('#1c2230'), carrot = B('#ff8a2a'), scarf = B('#ff3b4e');
  mesh(sm, new THREE.SphereGeometry(0.42, 20, 14), white, [0, 0.36, 0]);
  mesh(sm, new THREE.SphereGeometry(0.43, 20, 14, 0, Math.PI), shade, [0, 0.36, -0.01]);
  mesh(sm, new THREE.SphereGeometry(0.3, 20, 14), white, [0, 0.98, 0]);
  mesh(sm, new THREE.SphereGeometry(0.22, 20, 14), white, [0, 1.42, 0]);
  mesh(sm, new THREE.TorusGeometry(0.2, 0.06, 8, 20).rotateX(Math.PI / 2), scarf, [0, 1.22, 0]);
  mesh(sm, new THREE.BoxGeometry(0.1, 0.3, 0.04), scarf, [0.14, 1.06, 0.2]);
  mesh(sm, new THREE.ConeGeometry(0.05, 0.26, 10).rotateX(Math.PI / 2), carrot, [0, 1.4, 0.32]);
  for (const x of [-0.08, 0.08]) mesh(sm, new THREE.SphereGeometry(0.035, 8, 6), coal, [x, 1.5, 0.19]);
  for (const y of [0.88, 1.02]) mesh(sm, new THREE.SphereGeometry(0.035, 8, 6), coal, [0, y, 0.29]);
  for (const sx of [-1, 1]) mesh(sm, new THREE.CylinderGeometry(0.02, 0.02, 0.5, 5).rotateZ(sx * 1.0), B('#5a3a22'), [sx * 0.42, 1.05, 0]);
  sm.scale.setScalar(2.6); noOcclude(sm);
  const smMats = [white, shade, coal, carrot, scarf];
  g.userData.mats = [fill, wire, snow]; g.userData.snowman = smMats;
  return g;
}
// ---------------------------------------------------------------- the first crew's sub, 1960: a ghostly outline of our own (a float and a ball under it, no markings)
function crackTex() {
  return P.texOf(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.lineCap = 'round';
    const r = mulberry(31), arms = [];
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + r() * 0.5; let x = 128, y = 128; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += Math.cos(a + (r() - 0.5) * 0.8) * 22; y += Math.sin(a + (r() - 0.5) * 0.8) * 22; g.lineTo(x, y); } g.stroke(); arms.push([x, y]); }
    g.beginPath(); g.arc(128, 128, 40, 0, 7); g.lineWidth = 3; g.stroke();
  });
}
function makeGhostSub() {
  const g = new THREE.Group();
  // a hologram: clear in the middle, glowing at the edges (opacity scales it, like a normal material)
  const ghost = new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color('#8ff0ff') }, opacity: { value: 0.08 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 color; uniform float opacity; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2); gl_FragColor = vec4(color, opacity * (0.25 + 9.0 * f)); }',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide,
  });
  Object.defineProperty(ghost, 'opacity', { get() { return this.uniforms.opacity.value; }, set(v) { if (this.uniforms) this.uniforms.opacity.value = v; } });
  const line = new THREE.LineBasicMaterial({ color: '#c8fbff', transparent: true, opacity: 0.75, fog: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const add = (geo, p = [0, 0, 0]) => { const m = new THREE.Mesh(geo, ghost); m.position.set(...p); g.add(m); const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), line); e.position.set(...p); g.add(e); return m; };
  add(new THREE.CapsuleGeometry(0.75, 3.6, 8, 20).rotateZ(Math.PI / 2), [0, 1.05, 0]);                 // the float
  add(new THREE.CylinderGeometry(0.3, 0.3, 0.3, 16), [0, 0.3, 0]);                                       // the neck
  add(new THREE.SphereGeometry(0.62, 24, 16), [0, -0.25, 0]);                                            // the crew ball
  add(new THREE.BoxGeometry(0.12, 0.7, 0.9), [-2.25, 1.15, 0]);                                         // a tail fin
  for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), [s * 1.2, 0.3, 0]);      // legs of the frame
  // the little window on the crew ball, and its crack
  const win = new THREE.Mesh(new THREE.CircleGeometry(0.12, 20), new THREE.MeshBasicMaterial({ color: '#e8ffff', transparent: true, opacity: 0.55, fog: false, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false }));
  win.position.set(0, -0.2, 0.625); g.add(win);
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: crackTex(), transparent: true, opacity: 0, fog: false, toneMapped: false, depthWrite: false }));
  crack.position.set(0, -0.2, 0.63); g.add(crack);
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex('rgba(255,255,255,1)'), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
  flash.position.set(0, -0.2, 0.7); flash.scale.setScalar(1.6); g.add(flash);
  noOcclude(g);
  g.userData = { ghost, line, crack: crack.material, flash: flash.material, win: win.material, window: win };
  return g;
}
// ---------------------------------------------------------------- the floor of the trench: soft grey silt
function makeFloor() {
  const geo = new THREE.PlaneGeometry(160, 160, 160, 160).rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, r = mulberry(12), dunes = [];
  for (let i = 0; i < 60; i++) dunes.push([(r() - 0.5) * 140, (r() - 0.5) * 140, 2 + r() * 10, (r() - 0.3) * 0.6]);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i); let y = 0.08 * Math.sin(x * 0.9 + z * 0.4) + 0.05 * Math.sin(z * 1.7 - x * 0.3);
    for (const [cx, cz, R, h] of dunes) y += h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (R * R));
    const near = Math.hypot(x, z); y *= smooth(clamp((near - 2.5) / 6, 0, 1)) * 0.9 + 0.1;
    pos.setY(i, y);
  }
  geo.computeVertexNormals();
  const tex = P.texOf(512, 512, (g, w, h) => { const rr = mulberry(5); g.fillStyle = '#9a968a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { const v = 120 + rr() * 60; g.fillStyle = `rgba(${v},${v - 4},${v - 14},0.35)`; g.fillRect(rr() * w, rr() * h, 2 + rr() * 3, 2 + rr() * 3); } });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(24, 24);
  const m = new THREE.Mesh(geo, std('#ffffff', { map: tex, roughness: 0.95, normalMap: normalTex(256, bumpy(4, 700, 8), { strength: 2.2, repeat: [24, 24] }) }));
  m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m);
  // a few pale rocks and sea cucumber lumps
  const rk = std('#7a776e', { roughness: 0.95 });
  for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 3.5 + r() * 16, s = 0.08 + r() * r() * 0.6; mesh(g, new THREE.DodecahedronGeometry(s, 0), rk, [Math.cos(a) * d, s * 0.3, Math.sin(a) * d]); }
  return g;
}
function makeAmphipod() {
  // tiny shrimp-like critters that live at the very bottom
  const g = new THREE.Group(), m = std('#f2e6dc', { roughness: 0.45, emissive: '#4a3a32', emissiveIntensity: 0.25 });
  for (let i = 0; i < 6; i++) mesh(g, new THREE.SphereGeometry(0.03 - i * 0.003, 10, 8).scale(1.2, 1, 0.9), m, [0.05 - i * 0.03, 0.03 + 0.01 * Math.sin(i * 0.6), 0], { cast: false });
  const lm = new THREE.LineBasicMaterial({ color: '#e8d8cc' });
  const pts = []; for (let i = 0; i < 5; i++) { const x = 0.03 - i * 0.025; pts.push(v3(x, 0.02, 0.02), v3(x - 0.01, -0.01, 0.045), v3(x, 0.02, -0.02), v3(x - 0.01, -0.01, -0.045)); }
  pts.push(v3(0.07, 0.04, 0.01), v3(0.14, 0.08, 0.04), v3(0.07, 0.04, -0.01), v3(0.14, 0.08, -0.04));
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), lm));
  g.scale.setScalar(1.6); noOcclude(g);
  return g;
}
// ---------------------------------------------------------------- "like a car on your thumbnail": a giant cartoon thumb and a toy car
function makeThumb() {
  // a giant cartoon thumbs-up: a fist with the thumb on top, a toy car parked on the thumbnail
  const g = new THREE.Group(), skin = std('#c98a62', { roughness: 0.6 }), crease = std('#a86a48', { roughness: 0.7 });
  mesh(g, new RoundedBoxGeometry(0.95, 0.8, 0.78, 5, 0.3), skin, [0, 0.4, 0]);
  for (let i = 0; i < 4; i++) mesh(g, new THREE.CapsuleGeometry(0.11, 0.5, 6, 12).rotateZ(Math.PI / 2), skin, [0.02, 0.18 + i * 0.17, 0.36]);
  for (let i = 0; i < 3; i++) mesh(g, new THREE.BoxGeometry(0.5, 0.012, 0.02), crease, [0.02, 0.265 + i * 0.17, 0.47]);
  mesh(g, new THREE.CylinderGeometry(0.16, 0.2, 0.3, 16), std('#3a86ff', { roughness: 0.7 }), [0, -0.05, 0]);
  const th = new THREE.Group(); th.position.set(-0.32, 0.78, 0.12); g.add(th);
  mesh(th, new THREE.CapsuleGeometry(0.16, 0.42, 10, 20), skin, [0, 0.25, 0]);
  mesh(th, new THREE.TorusGeometry(0.15, 0.008, 6, 20, 1.6).rotateX(Math.PI / 2).rotateY(1.2), crease, [0, 0.2, 0]);
  const nail = mesh(th, new THREE.SphereGeometry(0.13, 20, 12, 0, Math.PI * 2, 0, 1.0).scale(0.85, 0.45, 1.0), std('#f6c8c0', { roughness: 0.25 }), [0, 0.56, 0.06]);
  nail.rotation.x = 0.35;
  const car = makeCar('#3ad8ff'); car.scale.setScalar(0.06); car.rotation.y = 0.5; car.position.set(-0.32, 1.47, 0.18); g.add(car);
  g.userData.car = car; g.userData.nail = nail;
  g.scale.setScalar(1.25);
  return g;
}
// ---------------------------------------------------------------- the plastic bag (filmed at 10,898 m)
function makeBag() {
  const geo = new THREE.PlaneGeometry(0.4, 0.53, 18, 22);
  geo.userData.base = Float32Array.from(geo.attributes.position.array);
  const tex = P.texOf(256, 340, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#f6fafc'; g.beginPath();
    g.moveTo(18, 110); g.lineTo(18, h - 30); g.quadraticCurveTo(18, h - 6, 44, h - 6); g.lineTo(w - 44, h - 6); g.quadraticCurveTo(w - 18, h - 6, w - 18, h - 30); g.lineTo(w - 18, 110);
    g.lineTo(w - 30, 10); g.lineTo(w - 78, 10); g.lineTo(w - 86, 100); g.quadraticCurveTo(w / 2, 130, 86, 100); g.lineTo(78, 10); g.lineTo(30, 10); g.closePath(); g.fill();
    g.globalCompositeOperation = 'destination-out';
    for (const cx of [54, w - 54]) { g.beginPath(); g.ellipse(cx, 52, 14, 28, 0, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'source-atop';
    g.strokeStyle = 'rgba(140,165,180,0.55)'; g.lineWidth = 3;
    for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(30 + i * 24, 120); g.quadraticCurveTo(40 + i * 22, 220, 24 + i * 25, h - 10); g.stroke(); }
    g.strokeStyle = 'rgba(120,150,170,0.7)'; g.lineWidth = 4; g.strokeRect(18, 110, w - 36, h - 116);
    g.fillStyle = '#e8343c'; g.textAlign = 'center'; g.font = P.FONT(36, 900);
    g.fillText('THANK YOU!', w / 2, 170); g.fillText('THANK YOU!', w / 2, 214);
    g.font = P.FONT(22, 900); g.fillText('HAVE A NICE DAY', w / 2, 300);
    g.lineWidth = 5; g.strokeStyle = '#e8343c'; g.beginPath(); g.arc(w / 2, 250, 18, 0, 7); g.stroke();
    g.beginPath(); g.arc(w / 2, 252, 10, 0.3, Math.PI - 0.3); g.stroke(); g.beginPath(); g.arc(w / 2 - 7, 245, 2.5, 0, 7); g.arc(w / 2 + 7, 245, 2.5, 0, 7); g.fill();
  });
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, color: '#ffffff', transparent: true, alphaTest: 0.3, opacity: 0.95, roughness: 0.35, side: THREE.DoubleSide, emissive: '#c8dce6', emissiveIntensity: 0.3 }));
  const g = new THREE.Group(); g.add(m); g.userData.m = m;
  return g;
}
function bagWave(bag, t) {
  const geo = bag.userData.m.geometry, pos = geo.attributes.position, b = geo.userData.base;
  for (let i = 0; i < pos.count; i++) { const x = b[i * 3], y = b[i * 3 + 1]; pos.setXYZ(i, x * (1 - 0.12 * Math.sin(t * 1.3 + y * 3)), y + 0.02 * Math.sin(t * 1.7 + x * 6), 0.07 * Math.sin(t * 1.5 + x * 7 + y * 5) + 0.05 * Math.sin(t * 0.9 + y * 4)); }
  pos.needsUpdate = true; geo.computeVertexNormals();
}

function makePlaster() {
  const tex = P.texOf(256, 96, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = '#f2c79a'; g.beginPath(); g.roundRect(4, 8, w - 8, h - 16, 36); g.fill();
    g.fillStyle = '#e3ad7c'; g.beginPath(); g.roundRect(w / 2 - 40, 16, 80, h - 32, 10); g.fill();
    g.fillStyle = 'rgba(150,100,60,0.5)'; for (let i = 0; i < 18; i++) { g.beginPath(); g.arc(24 + (i % 9) * 26 + (i % 9 > 3 ? 64 : 0) * 0, 32 + Math.floor(i / 9) * 32, 3, 0, 7); g.fill(); }
  });
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ map: tex, color: '#b8916c', transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
  for (const r of [0.6, -0.6]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.11), mat); m.rotation.z = r; g.add(m); }
  noOcclude(g); g.userData.mat = mat; return g;
}
export function buildWorld(renderer, EVENTS) {
  const DUR = EVENTS.scene_end;
  JOINS.length = 0; JOINS.push(...SJ);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35;
  const SETS = {};
  const mk = (k) => { const g = new THREE.Group(); g.position.copy(O[k]); g.visible = false; scene.add(g); SETS[k] = g; return g; };
  const _C = new THREE.Color(), _C2 = new THREE.Color();

  // ---------------------------------------------------------------- the cast: only "you" (the host)
  const H = { you: makeHuman('host', 1) };
  // the arm solver eases from its last pose: after a jump in time (a lone still, a seek) give it a few passes so it lands where the video would be
  const poseT = {};
  const pose = (k, t, o) => { const Hm = H[k]; const n = poseT[k] === undefined || Math.abs(t - poseT[k]) > 0.2 ? 8 : 1; poseT[k] = t; for (let i = 0; i < n; i++) { Hm.update(t, o); Hm.root.updateMatrixWorld(true); } Hm.root.visible = true; return Hm; };
  const headOf = (k) => H[k].head.getWorldPosition(v3());
  const handOf = (k, s) => H[k].arms[s].hand.root.localToWorld(v3(0, -0.07, 0));
  const EX = (list, t) => exprAt(list, t);

  // ---------------------------------------------------------------- screen tags and cards
  const scr = (cam, nx, ny, d) => cam.position.clone().add(v3(nx, ny, 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(d));
  const billboard = (m, cam, p, s = 1) => { m.visible = s > 0.002; m.position.copy(p).sub(m.parent.getWorldPosition(v3())); m.scale.setScalar(Math.max(0.0001, s)); m.quaternion.copy(cam.quaternion); };
  const TAGS = [];
  const T = (set, ...a) => { const m = makeTag(...a); SETS[set].add(m); TAGS.push(m); return m; };
  const showTag = (tag, cam, t, t0, t1, ny = 0.36, s = 1, nx = 0) => { if (t < t0 - 0.01 || t > t1 + 0.25) return; billboard(tag, cam, scr(cam, nx, ny, 3.2), s * pop(t, t0, 0.25) * (1 - smooth(ramp(t, t1, t1 + 0.2)))); };
  const pinTag = (tag, cam, wp, t, t0, t1, s = 1) => { if (t < t0 - 0.01 || t > t1 + 0.25) return; const d = cam.position.distanceTo(wp); billboard(tag, cam, wp, s * (d / 3.2) * pop(t, t0, 0.25) * (1 - smooth(ramp(t, t1, t1 + 0.2)))); };
  const sprites = (parent, n, map, { color = '#ffffff', blend = THREE.NormalBlending, fog = true } = {}) => { const a = []; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, blending: blend, toneMapped: false, fog })); s.visible = false; noOcclude(s); parent.add(s); a.push(s); } return a; };

  // ---------------------------------------------------------------- the depth counter: a card that rides with the camera
  const DEPTH = makeCard(1.0, 760, 420, depthDraw); scene.add(DEPTH); TAGS.push(DEPTH);
  function depthShow(t, cam, d) {
    if (window.__noTags || t < 2.45 || t >= J1) return;
    const big = 1 - smooth(ramp(t, 3.55, 4.1));
    const nx = lerp(0.5, 0, big), ny = lerp(0.61, 0.5, big);
    const bump = [21.21, 26.1, 35.01].reduce((m, h) => Math.max(m, t > h ? Math.exp(-(t - h) / 0.25) : 0), 0);
    const s = lerp(0.4, 0.92, big) * pop(t, 2.45, 0.3) * (1 + 0.18 * bump);
    DEPTH.userData.draw({ d: Math.round(d), bottom: d >= 10934.5 });
    billboard(DEPTH, cam, scr(cam, nx, ny, 3.2), s);
  }

  // =====================================================================================================================
  // D. the dive: the sub stays at the origin; the ocean streams past
  const DS = mk('D');
  const sky = skyDome('#1a64d0', '#4aa8e8', '#a8dcf4', v3(-0.5, 0.45, 0.6)); DS.add(sky);
  const sunDir = v3(-0.35, 0.9, 0.3).normalize();
  const hemi = new THREE.HemisphereLight('#9adfff', '#0a3050', 0.9); DS.add(hemi);
  const sunL = sun(DS, '#ffffff', 3.2, 10, 80);
  const sub = makeSub(); DS.add(sub);
  const cabin = new THREE.PointLight('#a8e4ff', 1.0, 4, 1.6); cabin.position.set(0, 0.85, 0.55); sub.add(cabin);
  const face = new THREE.PointLight('#ffe8d0', 0.0, 3, 1.6); face.position.set(0.2, 0.35, 0.95); sub.add(face);
  const lamps = sub.userData.lamps.map((L) => { const s = new THREE.SpotLight('#fff4dc', 0, 22, 0.45, 0.7, 1.8); L.add(s); const tg = new THREE.Object3D(); DS.add(tg); s.target = tg; return s; });
  // the foam cup hangs from the arm on a string
  const cup = makeFoamCup(); DS.add(cup);
  const work = new THREE.PointLight('#fff2dc', 0, 2.6, 1.6); DS.add(work);
  const stringM = new THREE.LineBasicMaterial({ color: '#f4f0e0' });
  const string = new THREE.Line(new THREE.BufferGeometry().setFromPoints([v3(), v3()]), stringM); string.frustumCulled = false; DS.add(string);
  // the surface (waves) and the sun's rays under it
  const SURF_N = 96, surfGeo = new THREE.PlaneGeometry(160, 160, SURF_N, SURF_N).rotateX(-Math.PI / 2);
  const surfM = new THREE.MeshStandardMaterial({ color: '#0a86b4', transparent: true, opacity: 0.8, roughness: 0.3, metalness: 0.0, envMapIntensity: 0.5, side: THREE.DoubleSide, depthWrite: false, emissive: '#7ff0ff', emissiveIntensity: 0, normalMap: normalTex(256, ripples(3), { strength: 2.5, repeat: [30, 30] }) });
  const surf = new THREE.Mesh(surfGeo, surfM); surf.renderOrder = 4; noOcclude(surf); DS.add(surf);
  const surfBase = Float32Array.from(surfGeo.attributes.position.array);
  const rayTex = P.texOf(64, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; const gx = g.createLinearGradient(0, 0, w, 0); g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(0.5, 'rgba(0,0,0,1)'); gx.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gx; g.fillRect(0, 0, w, h); });
  const rays = []; { const r = mulberry(3); for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2 + r() * 1.6, 22), new THREE.MeshBasicMaterial({ map: rayTex, color: '#bff6ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, side: THREE.DoubleSide })); m.userData.p = [(r() - 0.5) * 14, (r() - 0.5) * 12 - 3, r() * 6.28, 0.2 + r() * 0.3]; noOcclude(m); DS.add(m); rays.push(m); } }
  // bubbles off the sub as it goes under
  const bubTex = softTex('rgba(230,255,255,0.95)', 'rgba(160,230,255,0)');
  const bubS = sprites(DS, 36, bubTex);
  const BUB = []; { const r = mulberry(21); for (let i = 0; i < 36; i++) BUB.push([(r() - 0.5) * 2.8, -1.4 + r() * 1.2, (r() - 0.5) * 2.8, 0.03 + r() * 0.07, r() * 1.4, 1.2 + r() * 1.6]); }
  // marine snow: the ocean streams up past you as you sink
  const SNOW_N = 2600, snowGeo = new THREE.BufferGeometry(), snowBase = new Float32Array(SNOW_N * 3), snowPos = new Float32Array(SNOW_N * 3);
  { const r = mulberry(9); for (let i = 0; i < SNOW_N; i++) { snowBase[i * 3] = (r() - 0.5) * 30; snowBase[i * 3 + 1] = r() * 36; snowBase[i * 3 + 2] = (r() - 0.5) * 30; } }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowM = new THREE.PointsMaterial({ color: '#e8f6ff', size: 0.05, map: softTex('rgba(255,255,255,1)'), transparent: true, opacity: 0.5, depthWrite: false, sizeAttenuation: true });
  const snow = new THREE.Points(snowGeo, snowM); snow.frustumCulled = false; noOcclude(snow); DS.add(snow);
  // glowing animals: jellies and lantern fish (our own designs)
  const JC = ['#3ad8ff', '#ff5ad8', '#8a6aff', '#3affc8', '#ff8a3a', '#5ab0ff', '#ff4aa0'];
  const JP = [[-1.6, 0.9, 1.8, 13.2], [1.8, 1.4, -1.6, 13.99], [-2.4, -0.2, -2.2, 14.08], [2.6, -0.5, -0.6, 14.16], [-0.4, 2.1, -2.8, 14.24], [1.0, -1.2, -2.8, 14.32], [-3.4, 1.3, -0.4, 14.4]];
  const jellies = JP.map((p, i) => { const j = makeJelly(JC[i], 40 + i); j.userData.p = p; j.userData.s = 1.5; DS.add(j); return j; });
  const fishes = [0, 1, 2, 3].map((i) => { const f = makeLanternFish(); f.scale.setScalar(1.5); f.userData.i = i; DS.add(f); return f; });
  // the deepest fish ever filmed: a snailfish
  const snail = makeSnailfish(); snail.scale.setScalar(1.3); DS.add(snail);
  // Everest, upside down, hanging from the surface: its tip is 8,849 m down
  const everest = makeEverest(); DS.add(everest);
  // the first crew's sub, 1960, as a ghostly outline
  const ghost = makeGhostSub(); DS.add(ghost);
  // the bottom: silt, critters, the thumb and the car, the bag
  const floor = makeFloor(); DS.add(floor);
  const pods = []; { const r = mulberry(17); for (let i = 0; i < 12; i++) { const a = makeAmphipod(); a.userData.p = [(r() - 0.5) * 5, 1.2 + r() * 4.5, r() * 6.28, 0.15 + r() * 0.25]; floor.add(a); pods.push(a); } }
  const siltTex = softTex('rgba(200,196,180,0.75)', 'rgba(160,156,140,0)');
  const siltS = sprites(DS, 16, siltTex);
  const thumb = makeThumb(); DS.add(thumb);
  // gags: a plaster for your own glass, your coffee jumping at the BANG, and the same bag already sinking past you in frame 1
  const plaster = makePlaster(); sub.add(plaster);
  const PL = v3(-0.62, 0.36, 0.84).normalize(); plaster.position.copy(PL).multiplyScalar(SUB_R - 0.03); plaster.quaternion.setFromUnitVectors(v3(0, 0, 1), PL);
  const coffeeM = std('#5a2e14', { roughness: 0.2 }), drops = [];
  { const r = mulberry(19); for (let i = 0; i < 12; i++) { const m = mesh(DS, new THREE.SphereGeometry(0.014 + r() * 0.012, 8, 6), coffeeM, [0, 0, 0]); m.userData.v = v3((r() - 0.5) * 0.9, 0.9 + r() * 0.8, (r() - 0.5) * 0.9); m.visible = false; noOcclude(m); drops.push(m); } }
  const bag0 = makeBag(); DS.add(bag0);
  const thumbL = new THREE.PointLight('#ffe8d0', 0, 4, 1.6); DS.add(thumbL);
  const mug = makeMug(); sub.add(mug);
  const bag = makeBag(); DS.add(bag);
  // tags
  const tagGlass = T('D', 'GLASS BUBBLE!', 1.05, { bg: '#2ec4b6', px: 130 });
  const tagMon = T('D', 'MONSTERS?', 0.8, { bg: '#8338ec', px: 150 });
  const tagQQ = T('D', '???', 0.5, { bg: '#ff6f61', px: 170 });
  const tagRed = T('D', 'RED LIGHT: GONE', 1.1, { bg: '#ff3b4e', px: 120, sub: 'WATER SOAKS UP RED FIRST' });
  const tagGrey = T('D', '...GREY!', 0.8, { bg: '#6a7080', px: 150 });
  const tagDark = T('D', 'NO SUNLIGHT', 1.0, { bg: '#1a2a5a', px: 130, sub: 'BELOW ~1,000 m' });
  const tagGlow = T('D', 'GLOWING ANIMALS', 1.1, { bg: '#ff5ad8', px: 115 });
  const tagFoam = T('D', 'FOAM CUP', 0.8, { bg: '#ffb000', px: 150 });
  const tagSqueeze = T('D', 'SQUEEZED BY WATER', 1.1, { bg: '#3a86ff', px: 110 });
  const tagFish = T('D', 'DEEPEST FISH EVER SEEN', 1.15, { bg: '#ff8aa0', px: 96, sub: '8,336 m' });
  const tagEverest = T('D', 'EVEREST', 0.85, { bg: '#5ab0ff', px: 150, sub: '8,849 m TALL' });
  const tagToGo = T('D', '+2 KM TO GO!', 1.0, { bg: '#ff6f61', px: 140 });
  const tagTrue = T('D', 'TRUE STORY', 0.9, { bg: '#ffb000', px: 140 });
  const tag1960 = T('D', '1960', 0.6, { bg: '#2ec4b6', px: 170 });
  const tagBang = T('D', 'BANG!', 0.75, { bg: '#ff3b4e', px: 170 });
  const tagCrack = T('D', 'A WINDOW CRACKED!', 1.1, { bg: '#ff3b4e', px: 110 });
  const tagKept = T('D', 'THEY KEPT GOING!', 1.1, { bg: '#2ec4b6', px: 115 });
  const tagX1000 = T('D', '×1,000 PRESSURE', 1.1, { bg: '#3a86ff', px: 120, sub: 'OF THE AIR UP TOP' });
  const tagCar = T('D', 'A CAR ON YOUR THUMBNAIL', 1.2, { bg: '#ff8a2a', px: 92 });
  const tagMonster = T('D', 'MONSTER?', 0.7, { bg: '#8338ec', px: 150 });
  const tagBag = T('D', 'PLASTIC BAG', 1.0, { bg: '#ff3b4e', px: 140, sub: 'FILMED AT 10,898 m' });

  const YOU = v3(0, FLOOR_Y, -0.2), SIT = 0.42;
  const L = (x, y, z) => v3(x, y, z);
  // the snailfish's swim (sub-local)
  const SNAIL = [[20.3, v3(4.4, 0.0, 2.6)], [22.2, v3(1.12, 0.32, 1.36)], [23.5, v3(1.0, 0.3, 1.42)], [24.7, v3(2.4, 3.6, 1.2)]];
  const along = (K, t) => { if (t <= K[0][0]) return K[0][1].clone(); for (let i = 0; i < K.length - 1; i++) if (t < K[i + 1][0]) { const u = smooth((t - K[i][0]) / (K[i + 1][0] - K[i][0])); return K[i][1].clone().lerp(K[i + 1][1], u); } return K[K.length - 1][1].clone(); };
  const BAG = [[40.9, v3(2.6, 1.4, 6.6)], [42.95, v3(0.55, 0.2, 1.36)], [J1, v3(0.5, 0.17, 1.38)]];

  function updD(t, cam, c) {
    const loop = c !== undefined, x = loop ? c : t;
    const focus = [], fc = (name, p, root, a, b, need) => { if (x >= a && x < b) focus.push([name, p, root || null, need]); };
    const d = loop ? 0 : depthAt(t);
    const scroll = scrollOf(d);
    // --- the surface (only near the top), sky above it
    const bob = 0.05 * Math.sin(x * 1.7) + 0.03 * Math.sin(x * 2.9 + 1);
    const surfY = -0.5 + bob + d;
    const above = cam.position.y > surfY - 0.02 && d < 40;
    surf.visible = d < 60; sky.visible = above;
    if (surf.visible) {
      const pa = surfGeo.attributes.position;
      for (let i = 0; i < pa.count; i++) { const px = surfBase[i * 3], pz = surfBase[i * 3 + 2]; pa.setY(i, surfY + 1.6 * waveHeight(WAVES_HARBOUR, px, pz, x)); }
      pa.needsUpdate = true; surfGeo.computeVertexNormals();
      surfM.normalMap.offset.set(x * 0.01, x * 0.006);
      surfM.emissiveIntensity = above ? 0.0 : 0.35; surfM.opacity = above ? 0.8 : 0.9;
    }
    rays.forEach((m) => { const [px, pz, a, k] = m.userData.p; m.visible = !above && d < 90; if (!m.visible) return; m.position.set(px, surfY - 11, pz); m.rotation.set(0.25, a + x * 0.05, 0.12); m.material.opacity = k * (1 - smooth(clamp(d / 80, 0, 1))) * (0.7 + 0.3 * Math.sin(x * 1.3 + a)); });
    // --- water colour, fog, light: red goes first, then everything goes dark
    const wc = waterColor(d, _C);
    if (above) { scene.fog = null; scene.background = null; }
    else { scene.background = wc.clone(); scene.fog = new THREE.FogExp2(wc.getHex(), lerp(0.035, 0.06, smooth(clamp(d / 1200, 0, 1)))); }
    const lit = Math.exp(-d / 45), blue = smooth(clamp(d / 50, 0, 1));
    sunL.intensity = 3.2 * lit; sunL.color.set('#ffffff').lerp(_C2.set('#3a8cff'), blue);
    sunL.position.copy(sunDir).multiplyScalar(40); sunL.target.position.set(0, 0, 0);
    hemi.intensity = 0.9 * Math.exp(-d / 380) + 0.08;   // the twilight zone keeps a dim blue glow down to ~1,000 m hemi.color.set('#9adfff').lerp(_C2.set('#1a4aff'), blue);
    scene.environmentIntensity = 0.35 * Math.exp(-d / 25) + 0.01;
    const deep = smooth(clamp((d - 200) / 600, 0, 1));
    const twi = smooth(clamp((d - 60) / 140, 0, 1));
    cabin.intensity = lerp(0.4, 1.0, twi) + 1.0 * deep; face.intensity = 0.45 * twi + 0.45 * deep;
    sub.userData.screens.emissiveIntensity = lerp(0.6, 1.4, deep);
    sub.userData.rim.opacity = lerp(0.0, 0.22, deep);
    const lampOn = loop ? 0 : smooth(ramp(t, 14.55, 14.7)) * (t < 14.62 ? 0.4 + 0.6 * Math.sin(t * 90) ** 2 : 1);
    sub.userData.lampM.emissiveIntensity = 1.2 * lampOn;
    const sweep = !loop && t > 39.8 && t < 41.6 ? Math.sin((t - 39.8) * 3.2) * 2.6 : 0;
    lamps.forEach((s, i) => { s.intensity = 30 * lampOn; s.target.position.set((i ? 0.8 : -0.8) + sweep, d > 10000 ? -1.0 : -1.2, 10); });
    sub.userData.props.forEach((p, i) => { p.rotation.z = x * (d > 1 && d < 10935 ? 9 : 2) * (i ? 1 : -1); });
    sub.position.y = !loop && t > 35.0 ? -0.05 * Math.exp(-(t - 35.0) / 0.25) * Math.sin((t - 35.0) * 18) : 0;
    // --- you
    if (H.you.root.parent !== sub) sub.add(H.you.root);
    let look = cam.position.clone(), Lr = { fk: [0.35, 0.12, 1.1], grip: 0.3 }, Rr = { target: L(0.2, -0.05, 0.25), grip: 0.85 }, expr, blink = 0, lean = 0, tilt = 0, turn = 0, nod = 0;
    const cupW = sub.userData.armTip.getWorldPosition(v3());
    if (!loop) {
      expr = EX([[0, 'shock'], [1.8, 'grin'], [4.9, 'worried'], [6.4, 'neutral'], [8.85, 'smile'], [9.8, 'shock'], [10.3, 'worried'], [13.2, 'shock'], [14.0, 'grin'], [15.1, 'neutral'], [17.4, 'worried'], [20.7, 'neutral'], [22.2, 'smile'], [24.7, 'shock'], [26.2, 'grin'], [27.4, 'shock'], [28.8, 'neutral'], [31.6, 'shock'], [32.6, 'worried'], [33.6, 'proud'], [34.8, 'grin'], [35.8, 'worried'], [38.0, 'laughHold'], [39.8, 'neutral'], [41.5, 'sly'], [42.9, 'annoyed'], [44.2, 'sad']], t);
      if (t < 2.4) { const k = Math.sin(Math.PI * ramp(t, 0, 2.4)); Lr = { fk: [1.2 + 0.4 * k, 0.6, 1.0], spread: 1, grip: 0.05 }; }
      if (t > 3.7 && t < 4.8) { Lr = { target: L(-0.55, 0.3, 0.75), grip: 0.05, spread: 1 }; look = L(-0.6, 0.35, 0.9); }
      if (t > 4.9 && t < 6.3) { look = L(0.0, -3.0, 2.0); nod = 0.25; }
      if (t > 7.4 && t < 8.8) look = L(1.6, 0.0, 2.2);
      if (t > 8.8 && t < 10.25) { const k = smooth(ramp(t, 8.8, 9.2)); Rr = { target: L(0.2, lerp(-0.05, 0.3, k), lerp(0.25, 0.4, k)), grip: 0.85 }; look = handOf('you', 'R'); }
      if (t > 10.3 && t < 13.1) { look = L(0.5, 0.4, 3.0); lean = -0.04; }
      if (t > 13.1 && t < 15.0) { const j = jellies[0].getWorldPosition(v3()); look = t < 13.9 ? j : L(2.0, 1.0, 1.0); }
      if (t > 15.0 && t < 20.4) { look = cup.getWorldPosition(v3()); turn = 0.35; nod = 0.15; }
      if (t > 20.4 && t < 24.6) { look = snail.getWorldPosition(v3()); turn = 0.3; if (t > 22.3 && t < 23.4) { Lr = { target: L(0.62, 0.32, 0.88), grip: 0.1, spread: 1 }; } }
      if (t > 24.6 && t < 28.7) { look = L(-3.0, 2.5, -1.5); turn = -0.4; nod = -0.2; if (t > 27.3) { look = L(0, -4, 1.5); nod = 0.25; turn = 0; } }
      if (t > 28.8 && t < 34.7) { look = ghost.getWorldPosition(v3()).add(v3(0, -0.2, 0.6)); turn = -0.45;
        if (t > 31.6 && t < 32.3) { lean = -0.12; blink = 0.5 * Math.exp(-(t - 31.6) / 0.15); Lr = { fk: [1.4, 0.5, 1.6], spread: 1, grip: 0.05 }; }
        if (t > 32.3 && t < 33.5) { Lr = { target: L(-0.62, 0.36, 0.84), grip: 0.05, spread: 1 }; look = L(-0.66, 0.38, 0.9); turn = -0.3; } }
      if (t > 34.7 && t < 37.4) { look = t < 35.6 ? L(0, -1.6, 2.5) : cam.position.clone(); if (t > 35.0 && t < 35.4) lean = 0.08; }
      if (t > 37.4 && t < 39.8) { look = thumb.localToWorld(v3(-0.32, 1.5, 0.18)); turn = -0.3; }
      if (t > 39.8 && t < 42.9) { look = L(0.5 + 0.8 * Math.sin(t * 1.5), 0.2, 5); }
      if (t > 42.9) { look = bag.getWorldPosition(v3()); turn = 0.25; if (t > 43.55) { const k = smooth(ramp(t, 43.55, 43.85)); Lr = { target: headOf('you').sub(sub.position).add(v3(0.02, 0.0, 0.13)).lerp(L(-0.3, -0.1, 0.4), 1 - k), grip: 0.2, spread: 0.6 }; look = cam.position.clone(); } }
    } else {
      expr = EX([[-2, 'smile'], [-0.4, 'grin']], c);
      Lr = { fk: [2.4, 0.35, 0.5 + 0.35 * Math.sin(c * 14)], spread: 1, grip: 0.05 };
    }
    const Hy = pose('you', x, { pos: YOU.clone(), yaw: 0, sit: SIT, look, expr, blink, lean, tilt, turn, nod, arms: { L: Lr, R: Rr } });
    // --- your red mug: red in sunlight, grey once the red light is gone
    sub.updateMatrixWorld(true);                                         // the hand's matrix must be this frame's, not the last one rendered
    mug.position.copy(sub.worldToLocal(handOf('you', 'R'))).add(v3(0, -0.04, 0)); mug.rotation.set(0, Math.PI, 0); mug.visible = true;
    mug.userData.red.color.set('#e8262c').lerp(_C2.set('#74767e'), loop ? 0 : smooth(ramp(t, 8.2, 9.9)));
    // --- the foam cup on its string, shrinking with the pressure
    const tip = cupW.clone();
    const sw = 0.06 * Math.sin(x * 1.1), cupS = loop ? 1 : lerp(1, 0.42, smooth(ramp(t, 16.95, 20.2)));
    cup.userData.setFace(loop || t < 16.9 ? 0 : t < 19.75 ? 1 : 2);
    cup.position.copy(tip).add(v3(sw, -0.5, 0.04 * Math.sin(x * 0.8))); cup.scale.setScalar(cupS * 1.8);
    work.position.copy(tip).add(v3(0.5, -0.2, 0.6)); work.intensity = loop ? 0 : 3.0 * deep; cup.rotation.set(0.1 * Math.sin(x * 0.9), x * 0.3, sw);
    string.geometry.setFromPoints([tip, cup.position.clone().add(v3(0, 0.02, 0))]);
    // --- bubbles off the sub as it slips under
    bubS.forEach((s, i) => { const [bx, by, bz, r0, t0, sp] = BUB[i]; const age = x - t0; s.visible = !loop && age > 0 && age < 2.6 && d < 40; if (!s.visible) return; s.position.set(bx + 0.1 * Math.sin(age * 5 + i), by + age * sp * 1.6 + d * 0.0, bz); s.scale.setScalar(r0 * (1 + age * 0.3)); s.material.opacity = 0.85 * (1 - age / 2.6); });
    // --- marine snow
    snow.visible = !above;
    if (snow.visible) { for (let i = 0; i < SNOW_N; i++) { snowPos[i * 3] = snowBase[i * 3] + 0.3 * Math.sin(x * 0.3 + i); snowPos[i * 3 + 1] = ((snowBase[i * 3 + 1] + scroll) % 36) - 18; snowPos[i * 3 + 2] = snowBase[i * 3 + 2]; } snowGeo.attributes.position.needsUpdate = true; }
    snowM.opacity = lerp(0.3, 0.75, smooth(clamp(d / 800, 0, 1))); snowM.size = lerp(0.035, 0.05, smooth(clamp(d / 800, 0, 1)));
    // --- glowing animals (from 1,000 m to the fish)
    jellies.forEach((j, i) => { const [px, py, pz, t0] = j.userData.p; const on = loop ? 0 : smooth(ramp(t, t0, t0 + 0.35)) * (1 - smooth(ramp(t, 19.9, 20.5)));
      j.visible = on > 0.01; if (!j.visible) return; const pulse = 0.5 + 0.5 * Math.sin(t * 2.6 + i * 1.7);
      j.position.set(px + 0.2 * Math.sin(t * 0.4 + i), py + 0.08 * (t - t0) + 0.06 * pulse, pz); j.scale.set(1.5 * (1 + 0.12 * pulse), 1.5 * (1 - 0.1 * pulse), 1.5 * (1 + 0.12 * pulse));
      j.rotation.set(0.15 * Math.sin(t * 0.7 + i), t * 0.2, 0.1 * Math.cos(t * 0.6 + i));
      j.userData.mat.emissiveIntensity = (1.0 + 1.4 * pulse) * on * (i === 0 && t < 13.9 ? 0.5 + 0.5 * Math.sin(t * 9) ** 2 : 1); j.userData.mat.opacity = 0.62 * on; j.userData.tm.opacity = 0.7 * on; });
    fishes.forEach((f, i) => { const t0 = 13.9 + i * 0.6, u = (t - t0) / 3.2; f.visible = !loop && u > 0 && u < 1; if (!f.visible) return; const dir = i % 2 ? -1 : 1, z = [2.2, -2.4, 3.0, -1.6][i], y = [0.9, -0.4, -0.9, 1.8][i];
      f.position.set(dir * lerp(-4.5, 4.5, u), y + 0.1 * Math.sin(t * 3 + i), z); f.rotation.set(0, dir > 0 ? 0 : Math.PI, 0.1 * Math.sin(t * 4)); f.userData.tail.rotation.y = 0.5 * Math.sin(t * 14 + i); });
    // --- the snailfish
    snail.visible = !loop && t > 20.3 && t < 24.7;
    if (snail.visible) { const p = along(SNAIL, t), q = along(SNAIL, t + 0.05), dv = q.clone().sub(p);
      snail.position.copy(p).add(v3(0, 0.03 * Math.sin(t * 3), 0));
      const yaw = dv.lengthSq() > 1e-6 ? Math.atan2(-dv.z, dv.x) : (t < 23.5 ? Math.PI * 0.85 : 0.2);
      snail.rotation.set(0, yaw, dv.lengthSq() > 1e-6 ? Math.atan2(dv.y, Math.hypot(dv.x, dv.z)) * 0.8 : 0);
      snail.userData.segs.forEach((s, k) => { s.rotation.y = 0.32 * Math.sin(t * 7 - k * 0.9); }); }
    // --- Everest, tip passing you at 8,849 m
    const evOn = loop ? 0 : smooth(ramp(t, 24.5, 25.0)) * (1 - smooth(ramp(t, 28.4, 28.85)));
    everest.visible = evOn > 0.01;
    if (everest.visible) { everest.position.set(-3.0, (d - 8849) * 0.02, -1.8); everest.rotation.y = 0.4; const [fm, wm, sm] = everest.userData.mats; fm.opacity = evOn; wm.opacity = 0.18 * evOn; sm.opacity = 0; everest.userData.snowman.forEach((m) => { m.opacity = evOn; }); }
    // --- the 1960 crew's sub
    const gOn = loop ? 0 : smooth(ramp(t, 28.85, 29.4)) * (1 - smooth(ramp(t, 34.0, 34.7)));
    ghost.visible = gOn > 0.01;
    if (ghost.visible) { const sink = 4.5 * smooth(ramp(t, 33.75, 34.7)) ** 1.5; ghost.position.set(-3.7, -0.15 - sink + 0.06 * Math.sin(t * 1.2), -1.5); ghost.rotation.set(0, 0.35, 0.03 * Math.sin(t * 0.9));
      const G = ghost.userData; G.ghost.opacity = 0.08 * gOn; G.line.opacity = 0.75 * gOn; G.win.opacity = 0.55 * gOn;
      G.crack.opacity = gOn * smooth(ramp(t, 31.67, 31.74)); G.flash.opacity = t > 31.6 ? Math.exp(-(t - 31.67) / 0.18) * smooth(ramp(t, 31.6, 31.67)) : 0; }
    // --- the floor and the bottom
    const floorY = -1.62 - (10935 - d) * 0.01;
    floor.visible = !loop && floorY > -20; floor.position.y = floorY;
    pods.forEach((p, i) => { const [px, pz, a, sp] = p.userData.p; p.visible = floor.visible && t > 35.2; if (!p.visible) return; const aa = a + (t - 35.2) * sp; p.position.set(px + Math.sin(aa) * 0.4, 0.0, pz + Math.cos(aa) * 0.3); p.rotation.y = -aa; });
    siltS.forEach((s, i) => { const age = t - 35.0; s.visible = !loop && age > 0 && age < 2.2; if (!s.visible) return; const a = i * 0.39, r = 0.9 + 0.9 * Math.sqrt(age); s.position.set(Math.cos(a) * r, -1.5 + 0.25 * age, Math.sin(a) * r); s.scale.setScalar(0.5 + 0.7 * age); s.material.opacity = 0.55 * (1 - age / 2.2); });
    // the thumb and the car
    const thOn = loop ? 0 : pop(t, 37.98, 0.35) * (1 - smooth(ramp(t, 39.75, 40.05)));
    thumb.visible = thOn > 0.01; thumbL.intensity = 0;
    if (thumb.visible) { thumb.position.set(-1.75, floorY, 2.4); thumb.rotation.y = 0.5; const land = t > 38.42 ? Math.exp(-(t - 38.42) / 0.12) : 0;
      thumb.scale.set(thOn, thOn * (1 - 0.08 * land), thOn); thumbL.position.set(-0.4, floorY + 2.6, 3.8); thumbL.intensity = 5 * thOn; const car = thumb.userData.car; car.position.y = 1.47 + 0.9 * (1 - smooth(ramp(t, 38.2, 38.42))) ** 2; car.visible = t > 38.18;
      if (t > 38.42) { const k = Math.min(1, (t - 38.42) / 0.3); thumb.position.x += 0.012 * k * Math.sin(t * 47); thumb.rotation.z = 0.01 * k * Math.sin(t * 61); } }
    // the plaster goes on as your hand leaves the glass, and stays for the rest of the dive
    plaster.visible = !loop && t > 33.3; if (plaster.visible) { const k = pop(t, 33.3, 0.2); plaster.scale.setScalar(Math.max(0.001, k)); }
    // your coffee jumps out of the mug at the BANG
    { const dt = t - 31.7; const on = !loop && dt > 0 && dt < 0.7; const top = mug.localToWorld(v3(0, 0.1, 0));
      drops.forEach((m) => { m.visible = on; if (on) m.position.copy(top).addScaledVector(m.userData.v, dt).add(v3(0, -2.6 * dt * dt, 0)); }); }
    // frame-1 easter egg: the same bag is already sinking just under the waves, right where you're heading
    bag0.visible = loop || t < 4.2;
    if (bag0.visible) { bag0.position.set(1.7 + 0.1 * Math.sin(x * 0.7), -0.5 + d - 1.25 - 0.15 * (x + 2), -1.9); bag0.rotation.set(0.3 * Math.sin(x * 0.8), -0.6 + 0.2 * Math.sin(x * 0.5), 0.2 * Math.sin(x)); bagWave(bag0, x); bag0.userData.m.material.opacity = 0.9; }
    // the bag
    bag.visible = !loop && t > 40.9;
    if (bag.visible) { const p = along(BAG, t); bag.position.copy(p).add(v3(0.05 * Math.sin(t * 0.9), 0.04 * Math.sin(t * 1.3), 0)); bag.rotation.set(0.2 * Math.sin(t * 0.7), -0.4 + 0.25 * Math.sin(t * 0.5), 0.15 * Math.sin(t * 0.8)); bagWave(bag, t);
      bag.userData.m.material.opacity = 0.95 * smooth(ramp(t, 40.9, 41.6)); }
    // --- tags
    if (!window.__noTags && !loop) {
      showTag(tagGlass, cam, t, 3.88, 4.85, 0.36, 0.95);
      pinTag(tagMon, cam, v3(-0.55, -2.2, 0.8), t, 5.4, 6.3, 0.85);
      pinTag(tagQQ, cam, v3(0.8, -2.8, 0.4), t, 5.7, 6.3, 0.85);
      showTag(tagRed, cam, t, 7.54, 8.75, 0.36, 0.95);
      showTag(tagGrey, cam, t, 9.86, 10.25, 0.38, 0.85);
      showTag(tagDark, cam, t, 11.58, 12.9, 0.36, 0.95);
      showTag(tagGlow, cam, t, 13.99, 15.0, 0.36, 0.95);
      pinTag(tagFoam, cam, cup.position.clone().add(v3(0, 0.42, 0)), t, 15.33, 16.9, 0.7);
      showTag(tagSqueeze, cam, t, 17.15, 20.45, 0.36, 0.95);
      showTag(tagFish, cam, t, 22.45, 24.55, 0.36, 0.95);
      if (everest.visible) pinTag(tagEverest, cam, everest.position.clone().add(v3(1.6, 1.2, 0)), t, 25.94, 27.2, 0.95);
      showTag(tagToGo, cam, t, 27.43, 28.7, 0.36, 0.95);
      showTag(tagTrue, cam, t, 28.85, 30.25, 0.36, 0.95);
      if (ghost.visible) pinTag(tag1960, cam, ghost.position.clone().add(v3(0, 2.3, 0)), t, 30.39, 31.5, 0.8);
      showTag(tagBang, cam, t, 31.67, 32.55, 0.36, 1.0);
      showTag(tagCrack, cam, t, 32.94, 33.7, 0.36, 0.95);
      showTag(tagKept, cam, t, 33.74, 34.6, 0.36, 0.95);
      showTag(tagX1000, cam, t, 35.83, 37.8, 0.36, 0.95);
      showTag(tagCar, cam, t, 38.4, 39.75, 0.36, 0.95);
      showTag(tagMonster, cam, t, 41.55, 42.75, 0.36, 0.95);
      showTag(tagBag, cam, t, 43.11, 44.6, 0.36, 0.95);
    }
    if (!loop) depthShow(t, cam, d);
    // --- focus
    const hd = headOf('you');
    if (!loop) {
      fc('you', hd, Hy.root, 0, 5.0);
      fc('you', hd, Hy.root, 6.9, 8.8);
      fc('your red mug', mug.getWorldPosition(v3()).add(v3(0, 0.05, 0)), mug, 8.95, 10.25);
      fc('you', hd, Hy.root, 10.3, 12.75);
      fc('the first jelly', jellies[0].getWorldPosition(v3()), jellies[0], 13.25, 13.95);
      fc('you', hd, Hy.root, 14.3, 15.0);
      fc('the foam cup', cup.getWorldPosition(v3()).add(v3(0, -0.1, 0)), cup, 15.45, 20.35);
      fc('the snailfish', snail.getWorldPosition(v3()), snail, 21.95, 24.2);
      fc("Everest's tip", everest.getWorldPosition(v3()), everest, 25.7, 27.3);
      fc('the 1960 sub', ghost.getWorldPosition(v3()).add(v3(0, -0.2, 0.6)), ghost, 29.3, 31.8);
      fc('you', hd, Hy.root, 31.6, 32.85);
      fc('you', hd, Hy.root, 35.0, 37.05);
      fc('the thumb and car', thumb.localToWorld(v3(-0.32, 1.5, 0.18)), thumb, 38.3, 39.7);
      fc('you', hd, Hy.root, 39.95, 40.35);
      fc('the bag', bag.getWorldPosition(v3()), bag, 41.6, 44.1);
      fc('you', hd, Hy.root, 43.0, 44.1);
    } else fc('you', hd, Hy.root, -2, 0.01);
    return { focus };
  }
  // =====================================================================================================================
  const hideAll = () => { for (const k in H) H[k].root.visible = false; TAGS.forEach((o) => { o.visible = false; }); };

  // ---------------------------------------------------------------- camera (sub-local: the sub never moves)
  // keys [t, pos, look, fov, roll (deg)]
  const K0 = [0.0, s3(2.2, 1.35, 4.0), s3(0.0, 0.1, 0.0), 50, 0];
  const KM = [-0.6, s3(2.6, 2.0, 4.7), s3(0.0, 0.3, 0.0), 50, 0];
  const K1 = [1.0, s3(1.9, 0.55, 3.6), s3(0.0, -0.05, 0.0), 48, -1];
  const KEYS = [
    // ---- the surface; slipping under; the counter pops; "in a glass bubble!"
    KM, K0, K1,
    [2.4, s3(1.5, 0.35, 3.3), s3(0.0, 0.1, 0.0), 46, 0],
    [3.5, s3(-0.6, 0.45, 3.4), s3(0.0, 0.15, 0.0), 46, -1],
    [4.6, s3(-2.0, 0.6, 2.9), s3(0.0, 0.2, 0.0), 46, -2],
    // ---- "so what's waiting down there?": over the top, looking down into the dark
    [5.5, s3(-0.6, 2.9, 2.6), s3(0.0, -2.2, 0.2), 54, 0],
    [6.3, s3(0.9, 3.1, 2.4), s3(0.2, -2.4, 0.4), 54, 2],
    // ---- 100 m: the red drains away; your red mug? grey
    [7.2, s3(2.6, 0.3, 3.1), s3(0.0, -0.1, 0.0), 48, 0],
    [8.4, s3(2.9, -0.3, 3.4), s3(0.0, -0.3, 0.0), 50, -1],
    [9.2, s3(0.6, 0.3, 1.85), s3(0.18, 0.12, 0.35), 36, 0],
    [10.1, s3(0.5, 0.32, 1.75), s3(0.18, 0.15, 0.35), 34, 1],
    // ---- 1,000 m: total darkness; the only lights? glowing animals
    [10.9, s3(1.6, 0.45, 3.4), s3(0.0, 0.1, 0.0), 46, 0],
    [12.4, s3(2.4, 0.8, 4.8), s3(0.0, 0.1, 0.0), 50, 0],
    [13.2, s3(0.2, 0.9, 4.2), s3(-1.6, 0.6, 1.8), 46, -1],
    [13.9, s3(-0.6, 0.8, 4.5), s3(-1.4, 0.6, 1.5), 46, 0],
    [14.8, s3(-2.6, 0.6, 4.4), s3(-0.3, 0.2, 0.0), 54, -2],
    // ---- the foam cup squeezes smaller and smaller
    [15.6, s3(3.0, -0.6, 2.7), s3(1.3, -1.3, 0.6), 44, 0],
    [17.2, s3(2.5, -1.0, 1.9), s3(1.35, -1.4, 0.62), 38, 1],
    [19.0, s3(2.3, -1.1, 1.7), s3(1.35, -1.45, 0.62), 34, 0],
    [20.2, s3(2.25, -1.1, 1.65), s3(1.35, -1.45, 0.62), 34, 0],
    // ---- 8,400 m: the last fish
    [20.9, s3(1.0, 0.5, 3.6), s3(1.6, 0.2, 1.4), 48, -1],
    [22.2, s3(0.2, 0.6, 3.8), s3(0.8, 0.3, 1.2), 44, 0],
    [23.4, s3(0.9, 0.7, 3.9), s3(0.9, 0.45, 1.2), 44, 1],
    [24.3, s3(1.6, 0.4, 3.6), s3(1.6, 1.6, 1.0), 48, 0],
    // ---- you just passed the height of Everest (it hangs from the surface, its tip at 8,849 m)
    [25.2, s3(7.5, 2.9, 11.0), s3(-2.4, 1.1, -1.8), 56, -1],
    [26.3, s3(9.0, 3.2, 13.0), s3(-2.6, 2.8, -1.8), 58, 0],
    [27.4, s3(3.6, 0.4, 6.4), s3(-0.6, -1.0, -0.8), 56, 1],
    [28.6, s3(2.8, 1.4, 5.6), s3(0.0, -2.8, 0.0), 54, 0],
    // ---- the first crew, 1960: BANG, a window cracked, they kept going
    [29.4, s3(2.2, 0.6, 4.8), s3(-1.7, -0.1, -0.7), 52, 0],
    [30.6, s3(0.6, 0.35, 4.6), s3(-2.6, -0.2, -1.0), 46, -1],
    [31.6, s3(2.75, 0.8, 1.5), s3(-1.5, 0.1, -0.48), 50, 0],
    [32.4, s3(1.0, 0.45, 2.5), s3(-0.1, 0.3, 0.1), 42, 1],
    [33.3, s3(1.2, 0.6, 3.9), s3(-1.5, 0.0, -0.5), 50, 0],
    [34.2, s3(0.8, 1.4, 4.0), s3(-2.2, -2.2, -0.9), 52, 0],
    // ---- the bottom! x1,000 the pressure; a car on your thumbnail
    [34.85, s3(3.0, -0.4, 4.6), s3(0.0, -1.1, 0.0), 52, 0],
    [35.6, s3(2.6, -0.2, 4.0), s3(0.0, -0.6, 0.0), 50, -1],
    [36.8, s3(1.9, 0.25, 3.4), s3(0.0, 0.0, 0.0), 46, 0],
    [37.6, s3(0.8, 0.6, 5.2), s3(-1.4, -0.6, 2.2), 46, 0],
    [38.6, s3(0.5, 0.7, 6.4), s3(-1.8, -0.3, 2.4), 44, 1],
    [39.6, s3(0.2, 0.8, 6.2), s3(-1.8, -0.22, 2.4), 43, 0],
    // ---- "what did scientists film down here?": over your shoulder into the beams; not a monster... a plastic bag
    [40.3, s3(-1.8, 0.55, 3.3), s3(0.2, 0.25, 0.6), 46, 0],
    [41.6, s3(-0.6, 1.0, 3.6), s3(2.0, 1.0, 4.9), 40, -1],
    [42.2, s3(-0.3, 0.9, 4.0), s3(1.3, 0.5, 3.0), 44, 0],
    [42.8, s3(0.3, 0.75, 3.7), s3(0.5, 0.3, 1.5), 44, 0],
    [43.4, s3(0.35, 0.6, 3.3), s3(0.3, 0.3, 0.6), 42, 1],
    [44.2, s3(0.4, 0.62, 3.4), s3(0.28, 0.3, 0.55), 42, 0],
    // ---- "our trash made it all the way down...": rise up and away
    [45.2, s3(1.8, 2.4, 5.2), s3(0.2, -0.4, 0.6), 52, 0],
    [J1 - 0.01, s3(2.4, 4.6, 6.4), s3(0.0, -0.6, 0.0), 56, 0],
  ];
  const LK = [
    // ---- the surface again (loop time): the bubble bobbing in the waves, you waving... frame 1
    [J1 - DUR + 0.01, s3(3.4, 3.4, 6.6), s3(0.0, 0.4, 0.0), 54, 1],
    KM, K0, K1,
  ];
  const val = (x, t) => (typeof x === 'function' ? x(t) : x);
  function segKeys(t) {
    let lo = -1e9, hi = 1e9;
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
  function camKeys(list, t) {
    const ev = list.map((k) => { const p = val(k[1], t), l = val(k[2], t); return [k[0], [p.x, p.y, p.z], [l.x, l.y, l.z], [k[3], k[4] || 0, 0]]; });
    const fr = herm(ev, t, 3);
    return { pos: herm(ev, t, 1), look: herm(ev, t, 2), fov: fr.x, roll: fr.y * D2R };
  }
  // energy: a quick zoom punch on each hit, a shake on the impacts
  const HITS = [0.62, 1.26, 2.34, 3.88, 5.41, 6.46, 7.54, 8.36, 9.86, 10.46, 12.0, 13.99, 15.33, 17.49, 18.59, 19.86, 21.21, 24.2, 26.1, 27.43, 29.13, 30.39, 31.67,
    33.14, 34.15, 35.01, 35.83, 38.4, 39.22, 40.6, 41.98, 43.11, 44.31];
  const LHITS = [46.3 - DUR];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const shake = (t) => { const k = Math.max(...[[31.67, 0.2], [35.01, 0.15]].map(([a, dd]) => (t > a ? Math.exp(-(t - a) / dd) : 0))); return v3(Math.sin(t * 91) * 0.05 * k, Math.sin(t * 77 + 1) * 0.04 * k, 0); };
  const setOf = () => 'D';
  function camRaw(t) {
    if (t < J1) { const c = camKeys(segKeys(t), t); c.fov *= 1 - 0.08 * punch(t, HITS); c.pos.add(shake(t)); return c; }
    const lc = t - DUR; const c = camKeys(LK, lc); c.fov *= 1 - 0.08 * punch(lc, LHITS); return c;
  }

  function update(t, camera) {
    for (const k in SETS) SETS[k].visible = true;
    hideAll();
    camera.updateMatrixWorld(true);
    sky.position.copy(camera.position);
    const r = updD(t, camera, t >= J1 ? t - DUR : undefined);
    return { subjects: [], focus: r.focus };
  }

  scene.updateMatrixWorld(true);
  const deepOf = (t) => (t >= J1 ? 0 : smooth(clamp((depthAt(t) - 150) / 900, 0, 1)));
  return {
    scene, camRaw, update,
    exposure: (t) => lerp(0.95, 1.15, deepOf(t)),
    bloom: (t) => { const k = deepOf(t); return [lerp(0.95, 0.84, k), lerp(0.15, 0.42, k), lerp(0.4, 0.55, k)]; },
    vignette: 0.28,
    title: { lines: ['WHAT IF YOU SANK', 'TO THE BOTTOM OF THE', 'MARIANA TRENCH?'], hi: ['SANK', 'MARIANA', 'TRENCH?'], hold: 2.0, out: 0.4 },
    cta: { lines: ['WHAT SHOULD WE', 'TRY NEXT? 👇'], t0: 45.0, t1: DUR - 0.3 },
    hilite: new Set(['SINKING', '11', 'KILOMETRES', 'BOTTOM', 'OCEAN', 'GLASS', 'BUBBLE', 'WAITING', 'HUNDRED', 'RED', 'GONE', 'MUG', 'GREY', 'THOUSAND', 'TOTAL', 'DARKNESS', 'LIGHTS', 'GLOWING', 'ANIMALS', 'FOAM', 'CUP', 'PRESSURE', 'SQUEEZES', 'SMALLER', '8400', 'NOBODY', 'FISH', 'EVEREST', 'TWO', 'FIRST', 'CREW', '1960', 'BANG', 'WINDOW', 'CRACKED', 'KEPT', 'GOING', 'TIMES', 'CAR', 'THUMBNAIL', 'SCIENTISTS', 'FILM', 'MONSTER', 'PLASTIC', 'BAG', 'TRASH', 'ALL', 'WAY', 'DOWN', 'HEADING']),
    grade: (t) => { const k = deepOf(t); return { sat: lerp(1.2, 1.22, k), con: lerp(1.12, 1.08, k), gain: [lerp(1.0, 0.96, k), 1.0, lerp(1.02, 1.08, k)] }; },
  };
}
