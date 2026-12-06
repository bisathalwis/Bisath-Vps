// "What If You Stood on the Moon Without a Suit?": our own look. Stylised 3D people in vibrant, high-detail 3D sets, one flowing camera.
// Episode 6 of the "What if?" series. The host (the creator's own 3D character) is "you".
// M. the Moon: grey cratered plain, black starry sky, the blue Earth; our own little lander (no flags, no logos)
// X. inside your body: a blood vessel (blood stays liquid under pressure), your lungs, oxygen leaving your blood
// N. the Moon's night side: frost, a thermometer at -130 C
// L. a 1960s test lab: a round steel vacuum chamber, a suit tester (helmet on, no face), a hose that pops loose
// No logos, no flags, no real people's likenesses. Everything is a pure function of t.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, lerp, smooth, ramp, mulberry, std, mesh, noOcclude, clamp } from './core.js';
import { makeHuman, exprAt, EXPR, PRESETS } from './human.js';
import * as P from './props.js';

// ---------------------------------------------------------------- timeline (from events.json: your approved voice)
const J1 = 9.40, J2 = 12.70, J3 = 15.30, J4 = 17.75, J5 = 23.85, J6 = 30.65, J7 = 34.35, J8 = 48.40;
const SJ = [{ t: J1, kind: 'white' }, { t: J2, kind: 'white' }, { t: J3, kind: 'dark' }, { t: J4, kind: 'white' }, { t: J5, kind: 'white' },
  { t: J6, kind: 'white' }, { t: J7, kind: 'dark' }, { t: J8, kind: 'white' }];
export const JOINS = [];
const O = { M: v3(0, 0, 0), X: v3(3000, 0, 0), N: v3(6000, 0, 0), L: v3(9000, 0, 0) };
const s3 = (x, y, z) => v3(x, y, z);
const at = (k) => (x, y, z) => v3(O[k].x + x, y, O[k].z + z);
const x3 = at('X'), n3 = at('N'), l3 = at('L');
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
const CORAL = '#ff6f61';
const D2R = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);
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
// your mug (coffee top is its own mesh so it can boil and freeze)
function makeMug() {
  const g = new THREE.Group();
  mesh(g, new THREE.CylinderGeometry(0.045, 0.04, 0.1, 20), std('#ffffff', { roughness: 0.35 }), [0, 0.05, 0]);
  mesh(g, new THREE.CylinderGeometry(0.0455, 0.0455, 0.025, 20, 1, true), std(CORAL, { roughness: 0.4 }), [0, 0.06, 0]);
  g.userData.top = mesh(g, new THREE.CircleGeometry(0.04, 20).rotateX(-Math.PI / 2), std('#5a341c', { roughness: 0.2 }), [0, 0.092, 0], { cast: false });
  mesh(g, new THREE.TorusGeometry(0.025, 0.007, 8, 16), std('#ffffff', { roughness: 0.35 }), [0.05, 0.05, 0]);
  return g;
}
const tileTex = (a, b, n = 8) => P.texOf(512, 512, (g, w, h) => { const s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); } g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); } });
const softTex = (inner, outer = 'rgba(0,0,0,0)') => P.texOf(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
// ---------------------------------------------------------------- episode 6 pieces (all our own designs)
// moon dust: grey regolith with speckles and small pits
const regolithTex = (base = '#9a9894', seed = 5) => P.texOf(1024, 1024, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); const r = mulberry(seed);
  for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '235,232,226' : '40,38,36'},${r() * 0.16})`; g.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5); }
  for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, rr = 2 + r() * 9; const gr = g.createRadialGradient(x - rr * 0.3, y - rr * 0.3, 0, x, y, rr); gr.addColorStop(0, 'rgba(30,28,26,0.35)'); gr.addColorStop(0.75, 'rgba(60,58,54,0.12)'); gr.addColorStop(1, 'rgba(240,236,228,0.18)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
});
// a cratered plain (heights are a pure function of x, z; a flat pad around the lander)
function craterField(seed, n, keep) {
  const r = mulberry(seed), C = [];
  for (let i = 0; i < n; i++) { const R = i < 8 ? 6 + r() * 14 : 0.6 + r() * 3.2; let x, z, k = 0; do { x = (r() - 0.5) * 220; z = (r() - 0.5) * 220 - 40; k++; } while (keep(x, z, R) && k < 30); C.push([x, z, R, R * (0.12 + r() * 0.1)]); }
  return C;
}
function groundHeight(C, x, z) {
  let y = 0;
  for (const [cx, cz, R, dp] of C) { const d = Math.hypot(x - cx, z - cz) / R; if (d > 1.8) continue; y += d < 1 ? -dp * (1 - d * d) : 0; y += dp * 0.4 * Math.exp(-(((d - 1) / 0.22) ** 2)); }
  return y;
}
function makeMoonGround(C, { size = 260, seg = 260, color = '#ffffff', tex } = {}) {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, groundHeight(C, x, z) + 0.06 * Math.sin(x * 0.9 + z * 0.4) * Math.sin(z * 0.7)); }
  geo.computeVertexNormals();
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(size / 9, size / 9);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, map: tex, roughness: 0.97 }));
  m.receiveShadow = true; return m;
}
function makeRocks(n, seed, place, mat) {
  const im = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 1), mat, n), r = mulberry(seed), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  for (let i = 0; i < n; i++) { const [x, y, z, s] = place(r); M.compose(v3(x, y, z), Q.setFromEuler(E.set(r() * 6, r() * 6, r() * 6)), v3(s * (0.8 + r() * 0.5), s * (0.5 + r() * 0.4), s * (0.8 + r() * 0.5))); im.setMatrixAt(i, M); }
  im.castShadow = im.receiveShadow = true; return im;
}
// the Earth: our own painted globe (blue sea, green-brown land, white cloud swirls)
const earthTex = () => P.texOf(1024, 512, (g, w, h) => {
  const sea = g.createLinearGradient(0, 0, 0, h); sea.addColorStop(0, '#2a6fd6'); sea.addColorStop(0.5, '#1a5ec8'); sea.addColorStop(1, '#2a6fd6'); g.fillStyle = sea; g.fillRect(0, 0, w, h);
  const r = mulberry(77);
  for (let c = 0; c < 7; c++) { const cx = r() * w, cy = h * (0.25 + r() * 0.5), n = 40 + r() * 50; for (let i = 0; i < n; i++) { const x = cx + (r() - 0.5) * 220, y = cy + (r() - 0.5) * 140; g.fillStyle = ['#4f9a3a', '#6aa84a', '#a88a52', '#c8a86a'][Math.floor(r() * 4)]; g.beginPath(); g.ellipse(x, y, 14 + r() * 34, 10 + r() * 22, r() * 3, 0, 7); g.fill(); } }
  g.fillStyle = '#f4f8ff'; g.fillRect(0, 0, w, 26); g.fillRect(0, h - 30, w, 30);
  for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h; g.strokeStyle = `rgba(255,255,255,${0.45 + r() * 0.45})`; g.lineWidth = 5 + r() * 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 40, y - 20 * r(), x + 80, y + 20 * r(), x + 120 + r() * 80, y + (r() - 0.5) * 30); g.stroke(); }
});
function makeSpaceSky(seed, { earth = true, earthPos = v3(-34, 46, -150), earthR = 11 } = {}) {
  const g = new THREE.Group(), r = mulberry(seed), n = 2600, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const d = v3(r() * 2 - 1, r() * 1.3 - 0.15, r() * 2 - 1).normalize().multiplyScalar(420); pos.set([d.x, d.y, d.z], i * 3); c.set(['#ffffff', '#cfe0ff', '#fff0d0', '#ffffff'][i % 4]).multiplyScalar(0.45 + r() * 0.7); col.set([c.r, c.g, c.b], i * 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, toneMapped: false, fog: false, depthWrite: false })); pts.renderOrder = -9; g.add(pts);
  const back = new THREE.Mesh(new THREE.SphereGeometry(450, 16, 8), new THREE.MeshBasicMaterial({ color: '#03040a', side: THREE.BackSide, fog: false, depthWrite: false })); back.renderOrder = -10; g.add(back);
  if (earth) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(earthR, 48, 32), new THREE.MeshBasicMaterial({ map: earthTex(), toneMapped: false, fog: false })); e.position.copy(earthPos); e.rotation.set(0.35, -0.6, 0.2); g.add(e);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex('rgba(120,180,255,0.55)'), transparent: true, depthWrite: false, fog: false, toneMapped: false })); glow.scale.setScalar(earthR * 2.9); glow.position.copy(earthPos); glow.renderOrder = -8; g.add(glow);
    // night side shading: a dark crescent shell offset away from the sun
    const sh = new THREE.Mesh(new THREE.SphereGeometry(earthR * 1.004, 48, 32, Math.PI * 0.15, Math.PI * 0.85), new THREE.MeshBasicMaterial({ color: '#000814', transparent: true, opacity: 0.55, fog: false, depthWrite: false })); sh.position.copy(earthPos); sh.rotation.y = 0.6; g.add(sh);
  }
  noOcclude(g); return g;
}
// gold foil (crinkled)
const foilTex = () => P.texOf(512, 512, (g, w, h) => {
  g.fillStyle = '#d8a83a'; g.fillRect(0, 0, w, h); const r = mulberry(31);
  for (let i = 0; i < 420; i++) { const x = r() * w, y = r() * h, s = 10 + r() * 50; g.fillStyle = `rgba(${r() > 0.5 ? '255,236,150' : '120,70,10'},${0.12 + r() * 0.25})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y + (r() - 0.5) * s); g.lineTo(x + (r() - 0.5) * s, y + s); g.closePath(); g.fill(); }
});
const panelTex = () => P.texOf(512, 512, (g, w, h) => {
  g.fillStyle = '#eceef2'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(90,96,110,0.45)'; g.lineWidth = 3;
  for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 170) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.fillStyle = 'rgba(90,96,110,0.5)'; for (let x = 8; x < w; x += 32) for (let y = 8; y < h; y += 170) { g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); g.beginPath(); g.arc(x, y + 154, 2.5, 0, 7); g.fill(); }
});
// the lander: our own design. A round cabin on four legs, a gold-foil skirt, an open door (+z), a porch and two steps.
const LC = v3(0, 0, -3.4), CAB_R = 1.7, CAB_Y0 = 0.75, CAB_Y1 = 3.15, GAP = 21 * D2R;
function makeLander() {
  const g = new THREE.Group(); g.position.copy(LC);
  const pt = panelTex(); pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.repeat.set(3, 1);
  const hull = new THREE.MeshStandardMaterial({ color: 0xffffff, map: pt, roughness: 0.45, metalness: 0.25, side: THREE.DoubleSide });
  const foil = new THREE.MeshStandardMaterial({ color: 0xffffff, map: foilTex(), roughness: 0.32, metalness: 0.85 });
  const steel = std('#b8bcc4', { roughness: 0.35, metalness: 0.7 }), dark = std('#2a2e38', { roughness: 0.5, metalness: 0.4 });
  const inner = std('#d8dce4', { roughness: 0.7, side: THREE.BackSide });
  // cabin with a door gap facing +z (CylinderGeometry: theta 0 = +z)
  mesh(g, new THREE.CylinderGeometry(CAB_R, CAB_R, CAB_Y1 - CAB_Y0, 40, 1, true, GAP, Math.PI * 2 - 2 * GAP), hull, [0, (CAB_Y0 + CAB_Y1) / 2, 0]);
  mesh(g, new THREE.CylinderGeometry(CAB_R - 0.06, CAB_R - 0.06, CAB_Y1 - CAB_Y0, 40, 1, true, GAP, Math.PI * 2 - 2 * GAP), inner, [0, (CAB_Y0 + CAB_Y1) / 2, 0], { cast: false });
  mesh(g, new THREE.CylinderGeometry(CAB_R, CAB_R, 0.42, 40, 1, true, -GAP, 2 * GAP), hull, [0, CAB_Y1 - 0.21, 0]);
  mesh(g, new THREE.CircleGeometry(CAB_R, 40).rotateX(-Math.PI / 2), std('#8a8e98', { roughness: 0.8 }), [0, CAB_Y0 + 0.01, 0], { cast: false });
  mesh(g, new THREE.CircleGeometry(CAB_R, 40).rotateX(Math.PI / 2), std('#f4f0e4', { emissive: '#fff2d0', emissiveIntensity: 0.6 }), [0, CAB_Y1 - 0.42, 0], { cast: false });
  // inside: a seat, a panel with lights, a warm lamp
  mesh(g, new RoundedBoxGeometry(0.9, 0.5, 0.3, 2, 0.05), dark, [0, 1.7, -1.35]);
  for (let i = 0; i < 6; i++) mesh(g, new THREE.CircleGeometry(0.035, 10), new THREE.MeshBasicMaterial({ color: ['#4af0a0', '#ffd23f', '#ff5a4a'][i % 3], toneMapped: false }), [-0.3 + i * 0.12, 1.78, -1.19], { cast: false });
  { const L = new THREE.PointLight('#ffe6b8', 6, 4.5, 2); L.position.set(0, 2.5, -0.6); g.add(L); }
  // door frame trims (both edges of the gap) and the hatch swung open to the right
  for (const s of [-1, 1]) { const a = s * GAP; mesh(g, new THREE.BoxGeometry(0.12, CAB_Y1 - CAB_Y0, 0.16), steel, [Math.sin(a) * CAB_R, (CAB_Y0 + CAB_Y1) / 2, Math.cos(a) * CAB_R]).rotation.y = a; }
  mesh(g, new THREE.BoxGeometry(1.35, 0.1, 0.18), steel, [0, CAB_Y1 - 0.42, Math.cos(GAP) * CAB_R]);
  { const hatch = new THREE.Group(); hatch.position.set(Math.sin(GAP) * CAB_R + 0.04, CAB_Y0, Math.cos(GAP) * CAB_R + 0.06); hatch.rotation.y = 1.2; g.add(hatch);
    mesh(hatch, new RoundedBoxGeometry(1.05, 1.95, 0.1, 2, 0.04), hull, [0.53, 1.0, 0]);
    mesh(hatch, new THREE.CircleGeometry(0.16, 24), new THREE.MeshStandardMaterial({ color: '#2a5a8a', roughness: 0.1, metalness: 0.4 }), [0.53, 1.5, 0.06], { cast: false });
    mesh(hatch, new THREE.TorusGeometry(0.17, 0.025, 8, 24), steel, [0.53, 1.5, 0.06]); }
  // portholes
  for (const a of [-1.1, 1.1, 2.4, -2.4]) { const p = mesh(g, new THREE.CircleGeometry(0.24, 28), new THREE.MeshStandardMaterial({ color: '#1e3a5a', roughness: 0.08, metalness: 0.5, emissive: '#3a5a80', emissiveIntensity: 0.25 }), [Math.sin(a) * (CAB_R + 0.01), 2.25, Math.cos(a) * (CAB_R + 0.01)], { cast: false }); p.rotation.y = a; const ri = mesh(g, new THREE.TorusGeometry(0.25, 0.035, 8, 28), steel, [Math.sin(a) * (CAB_R + 0.01), 2.25, Math.cos(a) * (CAB_R + 0.01)]); ri.rotation.y = a; }
  // roof dome, antenna dish, thrusters
  mesh(g, new THREE.SphereGeometry(CAB_R, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5, 1), hull, [0, CAB_Y1, 0]);
  mesh(g, new THREE.TorusGeometry(CAB_R, 0.06, 8, 48).rotateX(Math.PI / 2), steel, [0, CAB_Y1, 0]);
  mesh(g, new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8), steel, [0.5, CAB_Y1 + 1.1, -0.3]);
  { const d = mesh(g, new THREE.SphereGeometry(0.42, 24, 10, 0, Math.PI * 2, 0, 1.0), std('#f4f4f4', { roughness: 0.4, side: THREE.DoubleSide }), [0.5, CAB_Y1 + 1.5, -0.3]); d.rotation.set(-0.9, 0.4, 0); }
  for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI]) { const q = new THREE.Group(); q.position.set(Math.sin(a) * (CAB_R + 0.12), 2.9, Math.cos(a) * (CAB_R + 0.12)); q.rotation.y = a; g.add(q); mesh(q, new THREE.BoxGeometry(0.34, 0.34, 0.24), steel, [0, 0, 0]); for (const [x, y] of [[0, 0.24], [0.24, 0], [-0.24, 0]]) mesh(q, new THREE.CylinderGeometry(0.04, 0.08, 0.16, 12).rotateZ(x ? Math.sign(x) * Math.PI / 2 : 0), dark, [x, y, 0]); }
  // gold-foil skirt (descent stage) and the four legs
  mesh(g, new THREE.CylinderGeometry(1.5, 1.4, CAB_Y0 - 0.15, 8), foil, [0, 0.15 + (CAB_Y0 - 0.15) / 2, 0]);
  mesh(g, new THREE.CylinderGeometry(0.42, 0.62, 0.3, 16), dark, [0, 0.15, 0]);
  for (const a of [Math.PI / 4, 3 * Math.PI / 4, -Math.PI / 4, -3 * Math.PI / 4]) {
    const top = v3(Math.sin(a) * 1.35, 0.95, Math.cos(a) * 1.35), foot = v3(Math.sin(a) * 2.5, 0.08, Math.cos(a) * 2.5);
    const L = top.distanceTo(foot), leg = mesh(g, new THREE.CylinderGeometry(0.06, 0.06, L, 10), steel, [0, 0, 0]);
    leg.position.copy(top).add(foot).multiplyScalar(0.5); leg.quaternion.setFromUnitVectors(UP, foot.clone().sub(top).normalize());
    const mid = top.clone().lerp(foot, 0.55), base = v3(Math.sin(a) * 1.3, 0.35, Math.cos(a) * 1.3), L2 = mid.distanceTo(base), st = mesh(g, new THREE.CylinderGeometry(0.035, 0.035, L2, 8), steel, [0, 0, 0]);
    st.position.copy(mid).add(base).multiplyScalar(0.5); st.quaternion.setFromUnitVectors(UP, mid.clone().sub(base).normalize());
    mesh(g, new THREE.CylinderGeometry(0.32, 0.36, 0.08, 20), foil, [foot.x, 0.04, foot.z]);
  }
  // porch and two steps (the door sill is at CAB_Y0)
  const tread = std('#9aa0aa', { roughness: 0.6, metalness: 0.5 });
  mesh(g, new THREE.BoxGeometry(1.5, 0.1, 0.8), tread, [0, CAB_Y0 - 0.05, 1.95]);
  mesh(g, new THREE.BoxGeometry(1.5, CAB_Y0 - 0.1, 0.12), dark, [0, (CAB_Y0 - 0.1) / 2, 2.3]);
  for (const [top, z0, z1] of [[0.5, 2.35, 2.7], [0.25, 2.7, 3.05]]) { mesh(g, new THREE.BoxGeometry(1.1, top, z1 - z0), tread, [0, top / 2, (z0 + z1) / 2]); mesh(g, new THREE.BoxGeometry(1.1, 0.03, 0.05), std('#ffd23f', { roughness: 0.5 }), [0, top + 0.01, z1 - 0.03], { cast: false }); }
  for (const s of [-1, 1]) { mesh(g, new THREE.CylinderGeometry(0.025, 0.025, 1.0, 8), steel, [s * 0.72, CAB_Y0 + 0.5, 2.3]); const rl = mesh(g, new THREE.CylinderGeometry(0.022, 0.022, 0.85, 8).rotateX(Math.PI / 2), steel, [s * 0.72, CAB_Y0 + 1.0, 1.9]); void rl; }
  return g;
}
// where you stand while walking out: door -> porch -> steps -> dust (set-local z, y)
const stepY = (z) => { const s = (a) => smooth((z - (a + LC.z) + 0.06) / 0.12); return CAB_Y0 - 0.25 * (s(2.35) + s(2.7) + s(3.05)); };
// a thermometer with a °C scale (level 0..1: -150..+150)
function makeThermo(liquid) {
  const g = new THREE.Group();
  const scale = P.texOf(128, 1024, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1e2e'; c.textAlign = 'right'; c.font = P.FONT(30, 900);
    for (let v = -150; v <= 150; v += 10) { const y = h * (0.94 - (v + 150) / 300 * 0.88); c.fillRect(w - 34, y - 2, v % 50 ? 18 : 30, v % 50 ? 3 : 6); if (v % 50 === 0) c.fillText(String(v), w - 40, y + 11); }
    c.fillStyle = '#ff3b4e'; c.fillRect(0, h * (0.94 - 250 / 300 * 0.88) - 3, w, 6); });
  mesh(g, new RoundedBoxGeometry(0.34, 1.75, 0.06, 3, 0.03), std(0xffffff, { map: scale, roughness: 0.6 }), [-0.1, 1.05, -0.04]);
  const glass = new THREE.MeshStandardMaterial({ color: '#e8f4ff', transparent: true, opacity: 0.35, roughness: 0.05 });
  mesh(g, new THREE.CylinderGeometry(0.045, 0.045, 1.6, 16), glass, [0.12, 1.05, 0.02], { cast: false });
  const lm = std(liquid, { emissive: liquid, emissiveIntensity: 0.7, roughness: 0.3 });
  mesh(g, new THREE.SphereGeometry(0.1, 20, 14), lm, [0.12, 0.2, 0.02]);
  const col = mesh(g, new THREE.CylinderGeometry(0.03, 0.03, 1, 12).translate(0, 0.5, 0), lm, [0.12, 0.26, 0.02], { cast: false });
  mesh(g, new THREE.CylinderGeometry(0.04, 0.05, 0.2, 10), std('#6a6e78', { metalness: 0.6 }), [0, 0.0, 0]);
  g.userData.level = (k) => { col.scale.y = Math.max(0.01, 1.48 * clamp(k, 0, 1)); };
  return g;
}
// a suit tester / rescuer: bulky white suit, gold visor, no face. arms: {L,R:[forward, out, bend]}, slump 0..1
function makeSuit() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const suit = std('#f2efe6', { roughness: 0.75 }), joint = std('#c8c4b8', { roughness: 0.8 }), dark = std('#3a3e48', { roughness: 0.5, metalness: 0.4 });
  mesh(body, new THREE.SphereGeometry(1, 24, 18).scale(0.27, 0.36, 0.22), suit, [0, 1.25, 0]);
  mesh(body, new THREE.SphereGeometry(1, 20, 14).scale(0.24, 0.18, 0.2), suit, [0, 0.92, 0]);
  mesh(body, new RoundedBoxGeometry(0.42, 0.5, 0.2, 2, 0.04), joint, [0, 1.28, -0.25]);
  mesh(body, new RoundedBoxGeometry(0.2, 0.13, 0.07, 2, 0.02), dark, [0, 1.25, 0.2]);
  for (const [x, c] of [[-0.05, '#ff5a4a'], [0.05, '#3a86ff']]) mesh(body, new THREE.CircleGeometry(0.022, 12), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }), [x, 1.27, 0.237], { cast: false });
  const port = new THREE.Object3D(); port.position.set(-0.17, 1.12, 0.17); body.add(port);
  mesh(body, new THREE.CylinderGeometry(0.035, 0.035, 0.05, 12).rotateX(Math.PI / 2), std('#3a86ff', { metalness: 0.5 }), [-0.17, 1.12, 0.18]);
  mesh(body, new THREE.TorusGeometry(0.15, 0.035, 10, 24).rotateX(Math.PI / 2), joint, [0, 1.58, 0]);
  const head = new THREE.Group(); head.position.set(0, 1.74, 0); body.add(head);
  mesh(head, new THREE.SphereGeometry(0.2, 32, 24), std('#f6f4ee', { roughness: 0.3 }), [0, 0, 0]);
  mesh(head, new THREE.SphereGeometry(0.205, 32, 24, Math.PI / 2 - 0.95, 1.9, 0.75, 1.15), new THREE.MeshStandardMaterial({ color: '#d9a03a', metalness: 1, roughness: 0.12, envMapIntensity: 1.4 }), [0, 0, 0], { cast: false });
  const arm = (s) => { const sh = new THREE.Group(); sh.position.set(s * 0.3, 1.45, 0); body.add(sh);
    mesh(sh, new THREE.SphereGeometry(0.1, 14, 10), joint, [0, 0, 0]);
    mesh(sh, new THREE.CapsuleGeometry(0.085, 0.22, 4, 12), suit, [0, -0.17, 0]);
    const el = new THREE.Group(); el.position.set(0, -0.32, 0); sh.add(el);
    mesh(el, new THREE.CapsuleGeometry(0.075, 0.2, 4, 12), suit, [0, -0.15, 0]);
    const hand = new THREE.Group(); hand.position.set(0, -0.32, 0); el.add(hand);
    mesh(hand, new THREE.SphereGeometry(0.075, 14, 10).scale(1, 1.15, 0.85), std('#e8e2d2', { roughness: 0.7 }), [0, -0.02, 0]);
    const thumb = mesh(hand, new THREE.CapsuleGeometry(0.022, 0.05, 3, 8), std('#e8e2d2', { roughness: 0.7 }), [0, 0.05, 0.05]); thumb.visible = false;
    return { sh, el, hand, thumb }; };
  const A = { L: arm(-1), R: arm(1) };
  const leg = (s) => { const hp = new THREE.Group(); hp.position.set(s * 0.13, 0.85, 0); body.add(hp);
    mesh(hp, new THREE.CapsuleGeometry(0.1, 0.28, 4, 12), suit, [0, -0.2, 0]);
    const kn = new THREE.Group(); kn.position.set(0, -0.42, 0); hp.add(kn);
    mesh(kn, new THREE.CapsuleGeometry(0.09, 0.24, 4, 12), suit, [0, -0.17, 0]);
    mesh(kn, new RoundedBoxGeometry(0.17, 0.12, 0.3, 2, 0.04), std('#e0dccf', { roughness: 0.8 }), [0, -0.37, 0.04]);
    return { hp, kn }; };
  const Lg = { L: leg(-1), R: leg(1) };
  g.userData = { head, port, body,
    pose(t, { arms = {}, slump = 0, sway = 0, turn = 0, thumbs = null } = {}) {
      for (const s of ['L', 'R']) { const f = arms[s] || [0.1, 0.12, 0.3], sg = s === 'L' ? -1 : 1; A[s].sh.rotation.set(-f[0], 0, sg * f[1]); A[s].el.rotation.set(-f[2], 0, 0); A[s].thumb.visible = thumbs === s; }
      for (const s of ['L', 'R']) { Lg[s].hp.rotation.set(-1.2 * slump, 0, (s === 'L' ? -1 : 1) * 0.05); Lg[s].kn.rotation.set(1.9 * slump, 0, 0); }
      body.position.y = -0.62 * slump; body.rotation.set(0.25 * slump, turn, sway); head.rotation.set(0.25 * slump, 0, 0);
    } };
  return g;
}
// a red blood cell (a soft dimpled disc)
const rbcGeo = () => { const g = new THREE.TorusGeometry(0.11, 0.065, 12, 24); g.scale(1, 1, 0.9); return g; };
// cards: a struck-out question; the countdown timer; the tongue with bubbles
function strikeDraw(g, W, Hc, s) {
  g.save(); g.translate(10, 14); pill(g, W - 20, Hc - 28, (Hc - 28) / 2); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fill(); g.restore();
  pill(g, W - 20, Hc - 28, (Hc - 28) / 2); g.fillStyle = s.bg; g.fill(); g.lineWidth = 12; g.strokeStyle = '#ffffff'; g.stroke();
  g.font = P.FONT(150); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText(s.text, (W - 20) / 2, (Hc - 28) / 2 + 4);
  if (s.k > 0) { const x0 = 90, x1 = W - 110, y0 = Hc * 0.66, y1 = Hc * 0.3; g.lineCap = 'round'; g.lineWidth = 34; g.strokeStyle = '#ff2a3a'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + (x1 - x0) * s.k, y0 + (y1 - y0) * s.k); g.stroke(); g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.stroke(); }
}
function timerDraw(g, W, Hc, s) {
  darkPanel(g, W, Hc, 60);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(255,255,255,0.8)'; g.font = P.FONT(58, 900); g.fillText(s.label, (W - 24) / 2, 92);
  g.fillStyle = s.v <= 5 ? '#ff4a5a' : '#ffd23f'; g.font = P.FONT(s.out ? 104 : 210, 900); g.fillText(s.out ? 'LIGHTS OUT' : '0:' + String(s.v).padStart(2, '0'), (W - 24) / 2, Hc / 2 + 40);
  if (!s.out) { g.fillStyle = 'rgba(255,255,255,0.18)'; pill(g, W - 120, 22, 11); g.save(); g.translate(48, Hc - 70); pill(g, W - 120, 22, 11); g.fill(); g.fillStyle = s.v <= 5 ? '#ff4a5a' : '#ffd23f'; pill(g, Math.max(24, (W - 120) * s.v / 15), 22, 11); g.fill(); g.restore(); }
}
function tongueDraw(g, W, Hc, s) {
  darkPanel(g, W, Hc, 56);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd23f'; g.font = P.FONT(64, 900); g.fillText('HIS LAST MEMORY', (W - 24) / 2, 96);
  const cx = (W - 24) / 2, cy = Hc * 0.6;
  g.fillStyle = '#ff7a8a'; g.beginPath(); g.moveTo(cx - 170, cy - 60); g.bezierCurveTo(cx - 190, cy + 150, cx + 190, cy + 150, cx + 170, cy - 60); g.closePath(); g.fill();
  g.strokeStyle = '#d84a62'; g.lineWidth = 8; g.beginPath(); g.moveTo(cx, cy - 50); g.lineTo(cx, cy + 70); g.stroke();
  g.fillStyle = '#ffb0b8'; g.beginPath(); g.ellipse(cx - 70, cy, 40, 22, -0.3, 0, 7); g.fill();
  const r = mulberry(5);
  for (let i = 0; i < 16; i++) { const x = cx + (r() - 0.5) * 280, y = cy - 10 + (r() - 0.3) * 120, k = clamp(s.k * 1.6 - i / 16, 0, 1), rr = (8 + r() * 18) * k; if (rr < 1) continue; const yy = y - 30 * k * k * r();
    g.fillStyle = 'rgba(220,245,255,0.55)'; g.beginPath(); g.arc(x, yy, rr, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.95)'; g.stroke(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - rr * 0.35, yy - rr * 0.35, rr * 0.22, 0, 7); g.fill(); }
}
// the 1960s dial (suit pressure), needle 0..1
function gaugeTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; let key = '';
  tex.userData.draw = (k) => { const kk = k.toFixed(3); if (kk === key) return; key = kk; const g = c.getContext('2d');
    g.fillStyle = '#f4ecd4'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill(); g.lineWidth = 18; g.strokeStyle = '#2a2a2e'; g.stroke();
    const A0 = Math.PI * 0.8, A1 = Math.PI * 2.2;
    g.lineWidth = 34; g.strokeStyle = '#ff5a4a'; g.beginPath(); g.arc(256, 256, 190, A0, A0 + (A1 - A0) * 0.2); g.stroke(); g.strokeStyle = '#3ac47a'; g.beginPath(); g.arc(256, 256, 190, A0 + (A1 - A0) * 0.7, A1); g.stroke();
    g.fillStyle = '#2a2a2e'; for (let i = 0; i <= 10; i++) { const a = A0 + (A1 - A0) * i / 10; g.save(); g.translate(256, 256); g.rotate(a); g.fillRect(150, -4, i % 5 ? 26 : 44, 8); g.restore(); }
    g.font = P.FONT(46, 900); g.textAlign = 'center'; g.fillText('SUIT', 256, 360); g.font = P.FONT(30, 800); g.fillText('PRESSURE', 256, 400);
    const a = A0 + (A1 - A0) * k; g.save(); g.translate(256, 256); g.rotate(a); g.fillStyle = '#d81e2a'; g.beginPath(); g.moveTo(-30, -10); g.lineTo(200, 0); g.lineTo(-30, 10); g.closePath(); g.fill(); g.restore();
    g.fillStyle = '#2a2a2e'; g.beginPath(); g.arc(256, 256, 24, 0, 7); g.fill(); tex.needsUpdate = true; };
  return tex;
}
// little label sprites: "O2" bubbles, heat waves, breath puffs
const o2Tex = () => P.texOf(128, 128, (g, w, h) => { const gr = g.createRadialGradient(54, 50, 6, 64, 64, 60); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.5, 'rgba(150,210,255,0.6)'); gr.addColorStop(1, 'rgba(80,150,255,0.15)'); g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.stroke(); g.fillStyle = '#1a4a9a'; g.font = P.FONT(46, 900); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('O₂', 64, 68); });
const waveTex = () => P.texOf(128, 128, (g, w, h) => { g.lineCap = 'round'; for (let k = 0; k < 3; k++) { g.strokeStyle = `rgba(255,${150 + k * 30},90,0.8)`; g.lineWidth = 9; g.beginPath(); for (let y = 10; y < 118; y += 4) { const x = 34 + k * 30 + 9 * Math.sin(y / 12); y === 10 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); } });

export function buildWorld(renderer, EVENTS) {
  const DUR = EVENTS.scene_end;
  JOINS.length = 0; JOINS.push(...SJ);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35;
  const SETS = {}, FOG = {}, SKY = {};
  const mk = (k) => { const g = new THREE.Group(); g.position.copy(O[k]); g.visible = false; scene.add(g); SETS[k] = g; return g; };
  const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _S = v3(), _P = v3(), _E = new THREE.Euler();
  EXPR.blow = { smile: -0.05, open: 0.32, wide: 0.0, smirk: 0, raise: 0.45, angle: 0.15, lid: 1.1, squint: 0 };

  // ---------------------------------------------------------------- the cast (all made up, except "you" = the host)
  const W = (base, o) => ({ ...PRESETS[base], ...o, hair: { ...PRESETS[base].hair, ...(o.hair || {}) }, outfit: { ...PRESETS[base].outfit, ...(o.outfit || {}) } });
  Object.assign(PRESETS, {
    tech: W('mA', { skin: '#e0b090', hair: { color: '#3a2618', vol: 0.7 }, outfit: { kind: 'blazer', top: '#f2f2ee', shirt: '#ffffff', stripe: '#2a3a5a', pants: '#4a4a52', shoes: '#1a1a1a' } }),
  });
  const H = { you: makeHuman('host', 1), tech: makeHuman('tech', 61) };
  const HOME = { tech: 'L' };
  const pose = (k, t, o) => { const Hm = H[k]; Hm.update(t, o); Hm.root.visible = true; Hm.root.updateMatrixWorld(true); return Hm; };
  const headOf = (k) => H[k].head.getWorldPosition(v3());
  const handOf = (k, s) => H[k].arms[s].hand.root.localToWorld(v3(0, -0.07, 0));
  const EX = (list, t) => exprAt(list, t);
  const LOC = (base, yaw, set) => (x, y, z) => v3(x, y, z).applyAxisAngle(UP, yaw).add(base).add(O[set]);

  // ---------------------------------------------------------------- screen tags and cards
  const scr = (cam, nx, ny, d) => cam.position.clone().add(v3(nx, ny, 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(d));
  const billboard = (m, cam, p, s = 1) => { m.visible = s > 0.002; m.position.copy(p).sub(m.parent.getWorldPosition(v3())); m.scale.setScalar(Math.max(0.0001, s)); m.quaternion.copy(cam.quaternion); };
  const TAGS = [];
  const T = (set, ...a) => { const m = makeTag(...a); SETS[set].add(m); TAGS.push(m); return m; };
  const C = (set, ...a) => { const m = makeCard(...a); SETS[set].add(m); TAGS.push(m); return m; };
  const showTag = (tag, cam, t, t0, t1, ny = 0.36, s = 1, nx = 0) => { if (t < t0 - 0.01 || t > t1 + 0.25) return; billboard(tag, cam, scr(cam, nx, ny, 3.2), s * pop(t, t0, 0.25) * (1 - smooth(ramp(t, t1, t1 + 0.2)))); };
  const pinTag = (tag, cam, wp, t, t0, t1, s = 1) => { if (t < t0 - 0.01 || t > t1 + 0.25) return; const d = cam.position.distanceTo(wp); billboard(tag, cam, wp, s * (d / 3.2) * pop(t, t0, 0.25) * (1 - smooth(ramp(t, t1, t1 + 0.2)))); };
  const sprites = (parent, n, map, { color = '#ffffff', blend = THREE.NormalBlending } = {}) => { const a = []; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, blending: blend, toneMapped: false })); s.visible = false; noOcclude(s); parent.add(s); a.push(s); } return a; };

  // ---------------------------------------------------------------- the 15-second timer (a screen card that travels with the camera through M, X and N)
  const TIMER = makeCard(1.0, 760, 470, timerDraw); scene.add(TIMER); TAGS.push(TIMER);
  const TK = [[3.89, 15], [30.76, 10], [31.98, 5], [32.85, 0]];
  const timerV = (t) => { if (t >= TK[3][0]) return 0; let i = 0; while (i < 2 && t >= TK[i + 1][0]) i++; const [a, va] = TK[i], [b, vb] = TK[i + 1]; return Math.ceil(lerp(va, vb, (t - a) / (b - a)) - 1e-6); };
  function timerShow(t, cam) {
    if (window.__noTags || t < 3.88 || t >= J7) return;
    const big = t < 5.2 ? 1 - smooth(ramp(t, 4.75, 5.2)) : t >= J6 ? smooth(ramp(t, J6, J6 + 0.4)) : 0;
    const nx = lerp(0.5, 0, big), ny = lerp(0.6, t >= J6 ? 0.33 : 0.3, big), s = lerp(0.42, t >= J6 ? 0.88 : 0.95, big) * pop(t, 3.89, 0.3);
    const out = t >= 33.74;
    TIMER.userData.draw({ v: timerV(t), out, label: out ? '' : 'TIME LEFT AWAKE' });
    billboard(TIMER, cam, scr(cam, nx, ny, 3.2), s * (out ? 1 + 0.04 * Math.sin(t * 20) : 1));
  }

  // =====================================================================================================================
  // M. the Moon: a cratered grey plain, black sky, the Earth; your lander and its steps
  const MS = mk('M');
  SKY.M = makeSpaceSky(11); MS.add(SKY.M);
  const M_sunDir = v3(-0.55, 0.6, 0.58).normalize();
  MS.add(new THREE.HemisphereLight('#8a9ac0', '#6a6660', 0.75));
  const M_sun = sun(MS, '#fffaf0', 3.6, 14, 120); M_sun.position.copy(M_sunDir).multiplyScalar(60); M_sun.target.position.set(0, 0, -1);
  { const e = new THREE.DirectionalLight('#9ab8ff', 0.45); e.position.set(-20, 30, -80); MS.add(e); }
  const CR_M = craterField(4, 70, (x, z, R) => Math.hypot(x, z + 2) < R * 1.4 + 10);
  MS.add(makeMoonGround(CR_M, { tex: regolithTex('#a2a09b', 5) }));
  MS.add(makeRocks(420, 9, (r) => { let x, z; do { x = (r() - 0.5) * 120; z = (r() - 0.5) * 120 - 20; } while (Math.hypot(x, z + 2) < 4.5); const s = 0.06 + r() * r() * 0.9; return [x, groundHeight(CR_M, x, z) - s * 0.25, z, s]; }, std('#8a8884', { roughness: 0.95 })));
  MS.add(makeRocks(40, 19, (r) => { const a = r() * 6.3, d = 2.2 + r() * 3; const x = Math.sin(a) * d + 1, z = Math.cos(a) * d - 1; return [x, -0.02, z, 0.04 + r() * 0.1]; }, std('#7a7874', { roughness: 0.95 })));
  const lander = makeLander(); MS.add(lander);
  const rescuer = makeSuit(); rescuer.position.set(0.32, CAB_Y0, -2.3); MS.add(rescuer);
  // your footprints (appear as you step into the dust)
  const prints = [];
  { const pt = P.texOf(64, 128, (g, w, h) => { g.fillStyle = 'rgba(40,38,36,0.55)'; g.beginPath(); g.ellipse(32, 44, 22, 36, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(32, 100, 18, 22, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(30,28,26,0.5)'; g.lineWidth = 3; for (let y = 16; y < 120; y += 10) { g.beginPath(); g.moveTo(14, y); g.lineTo(50, y); g.stroke(); } });
    [[-0.12, -0.2, 1.1], [0.12, 0.08, 1.4], [-0.12, 0.3, 1.7]].forEach(([x, z, tt]) => { const m = mesh(MS, new THREE.PlaneGeometry(0.13, 0.28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: pt, transparent: true, depthWrite: false }), [x, 0.012, z], { cast: false, recv: false }); m.userData.t = tt; noOcclude(m); prints.push(m); }); }
  // the coffee: bubbles while it boils, ice crystals after it freezes
  const mug = makeMug(); MS.add(mug);
  const bubbles = []; for (let i = 0; i < 12; i++) bubbles.push(mesh(mug, new THREE.SphereGeometry(0.0055, 8, 6), std('#d8b088', { roughness: 0.2 }), [0, 0.1, 0], { cast: false }));
  const ICE_N = 28, ICE0 = v3(0.21, 1.22, 0.82), ice = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#e8f8ff', emissive: '#9fd8ff', emissiveIntensity: 0.5, roughness: 0.1, metalness: 0.1 }), ICE_N);
  noOcclude(ice); ice.frustumCulled = false; MS.add(ice);
  const ICED = []; { const r = mulberry(8); for (let i = 0; i < ICE_N; i++) ICED.push([v3(r() - 0.5, 0.6 + r() * 0.8, r() - 0.5).normalize(), 0.1 + r() * 0.18, 0.004 + r() * 0.008, r() * 6]); }
  const steamS = sprites(MS, 6, softTex('rgba(255,255,255,0.55)'));
  // the hot ground: an orange glow at your feet, shimmer, a thermometer
  const glowM = new THREE.MeshBasicMaterial({ map: softTex('rgba(255,90,10,1)', 'rgba(255,60,0,0)'), color: '#ff7a1a', transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const glow = mesh(MS, new THREE.PlaneGeometry(4.0, 4.0).rotateX(-Math.PI / 2), glowM, [0, 0.03, 0.5], { cast: false, recv: false }); noOcclude(glow);
  const shimmer = sprites(MS, 8, waveTex(), { blend: THREE.AdditiveBlending });
  const thermoHot = makeThermo('#ff3b2a'); thermoHot.position.set(0.95, 0, 0.15); thermoHot.rotation.y = -0.5; MS.add(thermoHot);
  // heat leaving you (slowly) and your breath out
  const heatS = sprites(MS, 10, waveTex(), { blend: THREE.AdditiveBlending });
  const puffS = sprites(MS, 9, softTex('rgba(220,240,255,0.7)'));
  const tagNoSuit = T('M', 'NO SPACESUIT!', 1.1, { bg: '#ff3b4e', px: 130 });
  const tagBoilQ = T('M', 'BOIL?', 0.62, { bg: '#ff8a2a', px: 170 });
  const tagFreezeQ = T('M', 'FREEZE?', 0.7, { bg: '#3a86ff', px: 160 });
  const tagQQ = T('M', '???', 0.5, { bg: '#8338ec', px: 170 });
  const tagBoils = T('M', 'IT BOILS!', 0.95, { bg: '#ff8a2a', px: 150 });
  const tagFreezes = T('M', '...THEN FREEZES!', 1.05, { bg: '#3a86ff', px: 120 });
  const tagHot = T('M', '+120 °C', 1.1, { bg: '#ff5a1a', px: 150, sub: 'HOTTER THAN BOILING WATER' });
  const cardFreeze = C('M', 0.8, 1024, 300, strikeDraw);
  const tagLeak = T('M', 'HEAT LEAKS OUT', 1.1, { bg: '#ff6f61', px: 120, sub: '...SLOWLY' });
  const tagRule = T('M', 'RULE 1: BREATHE OUT!', 1.15, { bg: '#2ec4b6', px: 110 });
  const tagCheck = T('M', 'CHECK YOUR SUIT!', 1.1, { bg: '#ffb000', px: 115 });
  const YOU_M = v3(0, 0, 0.45);
  // your walk: door -> porch edge (loop time c < 0), porch edge -> the dust (t 0..1.9); Hermite so the speed carries across the loop point
  const walkZ = (x) => { if (x < -1.6) return -1.6; if (x < 0) { const u = (x + 1.6) / 1.6; return -1.6 + (-2 * u ** 3 + 3 * u * u) * 0.45 + (u ** 3 - u * u) * 0.8; } if (x < 1.9) { const u = x / 1.9; return -1.15 + (u ** 3 - 2 * u * u + u) * 0.95 + (-2 * u ** 3 + 3 * u * u) * 1.6; } return YOU_M.z; };
  const walkX = (x) => (x < -1.6 ? -0.25 : x < 0 ? -0.25 * (1 - smooth((x + 1.6) / 1.6)) : 0);

  function updM(t, cam, c) {
    const loop = c !== undefined, x = loop ? c : t;
    const focus = [], fc = (name, p, root, a, b, need) => { if (x >= a && x < b) focus.push([name, p, root || null, need]); };
    if (H.you.root.parent !== MS) MS.add(H.you.root);
    const z = walkZ(x), pos = v3(walkX(x), z < -0.2 ? stepY(z) : 0, z);
    const walking = (x > -1.6 && x < 1.9);
    const L = LOC(YOU_M, 0, 'M');
    // --- you
    let look = cam.position, Lr = { fk: [0.15, 0.12, 0.35], grip: 0.3 }, Rr = { target: L(0.2, 1.12, 0.32), grip: 0.85 }, expr, blink = 0, lean = 0, walk = walking ? 1 - smooth(ramp(x, 1.6, 1.9)) * (x > 0 ? 1 : 0) : 0, phase = (z + 1.6) / 1.3, tilt = 0;
    if (!loop) {
      expr = EX([[0, 'smile'], [2.15, 'shock'], [3.3, 'worried'], [5.3, 'sly'], [6.85, 'neutral'], [7.4, 'shock'], [12.7, 'worried'], [17.75, 'smile'], [18.6, 'sly'], [19.6, 'proud'], [22.3, 'worried'], [23.1, 'blow'], [J6, 'worried'], [32.9, 'sad']], t);
      if (t > 2.05 && t < 3.6) { Lr = { target: L(-0.06, 1.2, 0.27), grip: 0.1, spread: 1 }; if (t < 3.2) look = L(0, 0.95, 0.5); }
      if (t > 3.85 && t < 5.1) { const k = Math.sin(Math.PI * ramp(t, 3.85, 5.1)); Lr = { fk: [0.5 + 0.6 * k, 0.5 * k, 0.9], grip: 0.05, spread: 1 }; look = scr(cam, 0, 0.3, 3.2); }
      if (t > 5.25 && t < 6.7) Lr = { target: L(-0.03, 1.38, 0.24), grip: 0.6 };
      if (t > 6.8 && t < J1) { Rr = { target: L(0.2, 1.2, 0.36), grip: 0.85 }; look = L(0.2, 1.28, 0.36); }
      if (t > J2 && t < J3) { walk = 0.55; phase = t * 1.7; look = L(0, 0, 0.6); }
      if (t > J4 && t < J5) {
        if (t > 18.5 && t < 19.5) Lr = { fk: [1.0, 0.5, 0.95 + 0.25 * Math.sin(t * 16)], point: 1, grip: 0.9 };
        if (t > 19.5 && t < 20.6) { const k = Math.sin(Math.PI * ramp(t, 19.5, 20.6)); Lr = { fk: [0.4 + 0.3 * k, 0.3 + 0.8 * k, 0.4], spread: 1, grip: 0.05 }; }
        if (t > 20.6 && t < 22.2) { const k = ramp(t, 20.6, 22.2); Lr = { fk: [0.7, 0.3 + 0.5 * k, 0.7], spread: 1, grip: 0.05 }; }
        if (t > 22.25 && t < 23.1) Lr = { fk: [1.5, 0.12, 1.9], point: 1, grip: 0.9 };
        if (t > 23.1) lean = -0.06;
      }
      if (t > J6 && t < J7) { tilt = 0.12 * Math.sin(t * 2.2) * ramp(t, 31.5, 34); lean = 0.05 * ramp(t, 32.5, 34); blink = smooth(ramp(t, 33.55, 34.2)); look = scr(cam, 0, 0.33, 3.2); }
    } else {
      expr = EX([[-4, 'proud'], [-2.0, 'neutral'], [-1.45, 'sly'], [-0.6, 'grin'], [-0.15, 'smile']], c);
      if (c < -2.6) Lr = { fk: [2.4, 0.35, 0.5 + 0.35 * Math.sin(c * 14)], spread: 1, grip: 0.05 };
      else if (c < -1.5) { Lr = { target: L(-0.06, 1.18, 0.25).add(v3(walkX(x), pos.y, pos.z - YOU_M.z)), grip: 0.1, spread: 1 }; look = L(0, 0.95, 0.55).add(v3(walkX(x), pos.y, pos.z - YOU_M.z)); }
      else if (c < -0.7) { const k = Math.sin(Math.PI * ramp(c, -1.5, -0.7)); Lr = { fk: [0.6, 0.3 + 0.5 * k, 0.9], spread: 1, grip: 0.05 }; }
    }
    const off = v3(pos.x - YOU_M.x, pos.y, pos.z - YOU_M.z);
    if (Rr.target) Rr.target.add(off);
    if (Lr.target && !(loop && c >= -2.6 && c < -1.5)) Lr.target.add(off);
    const Hy = pose('you', x, { pos, yaw: 0, look, expr, blink, lean, tilt, walk, phase, arms: { L: Lr, R: Rr } });
    // --- the mug, the coffee
    const rh = handOf('you', 'R').sub(O.M); mug.position.copy(rh).add(v3(0, -0.04, 0)); mug.rotation.set(0, Math.PI, 0); mug.visible = true;
    const boil = !loop && t >= 7.39 && t < 8.77, frozen = !loop && t >= 8.77;
    mug.userData.top.material.color.set(frozen ? '#e8f6ff' : boil ? '#7a4422' : '#5a341c');
    mug.userData.top.material.emissive.set(frozen ? '#6ab8e8' : '#000000');
    bubbles.forEach((b, i) => { b.visible = boil; if (!boil) return; const ph = t * (7 + i % 5) + i * 1.7, a = i * 2.4; b.position.set(Math.cos(a) * 0.025 * (i % 3) / 2, 0.095 + 0.02 * Math.abs(Math.sin(ph)), Math.sin(a) * 0.025 * (i % 3) / 2); b.scale.setScalar(0.6 + 0.6 * Math.abs(Math.sin(ph * 0.5))); });
    steamS.forEach((s, i) => { const u = ((t - 7.39) * 0.9 + i / 6) % 1; s.visible = boil && t > 7.45; if (!s.visible) return; s.position.copy(mug.position).add(v3(0.02 * Math.sin(i * 3 + t * 4), 0.1 + u * 0.22, 0)); s.scale.setScalar(0.05 + u * 0.1); s.material.opacity = 0.7 * (1 - u); });
    ice.visible = frozen;
    if (frozen) { const age = t - 8.77; for (let i = 0; i < ICE_N; i++) { const [d, sp, sz, ph] = ICED[i]; _P.copy(ICE0).addScaledVector(d, 0.03 + sp * Math.sqrt(age) * 0.8).add(v3(0.03 * Math.sin(age * 0.7 + ph), 0.012 * age, 0)); _M.compose(_P, _Q.setFromEuler(_E.set(ph + age * 0.8, ph * 2 + age * 0.6, 0)), _S.setScalar(sz * (age < 0.15 ? age / 0.15 : 1))); ice.setMatrixAt(i, _M); } ice.instanceMatrix.needsUpdate = true; }
    // --- footprints, the hot ground, heat, breath
    prints.forEach((p) => { p.visible = !loop && t > p.userData.t; });
    const hot = !loop && t > J2 && t < J3 ? smooth(ramp(t, 12.8, 13.5)) : 0;
    glowM.opacity = 0.9 * hot; glow.visible = hot > 0.001;
    shimmer.forEach((s, i) => { s.visible = hot > 0.01; if (!s.visible) return; const u = (t * 0.55 + i / 8) % 1, a = i * 0.8; s.position.set(Math.cos(a) * (0.5 + (i % 3) * 0.4), 0.15 + u * 1.3, 0.5 + Math.sin(a) * (0.4 + (i % 2) * 0.5)); s.scale.setScalar(0.35); s.material.opacity = 0.35 * hot * Math.sin(Math.PI * u); });
    thermoHot.visible = !loop && t > 13.2 && t < J3; if (thermoHot.visible) { thermoHot.scale.setScalar(Math.max(0.001, 0.8 * pop(t, 13.2, 0.3))); thermoHot.userData.level(lerp(0.5, 0.9, smooth(ramp(t, 13.4, 14.3)))); }
    const body = L(0, 1.15, 0);
    heatS.forEach((s, i) => { const te = 20.2 + i * 0.32, age = t - te; s.visible = !loop && t > J4 && t < J5 && age > 0 && age < 3.0; if (!s.visible) return; const a = i * 2.39, d = v3(Math.cos(a), 0.25 + 0.2 * Math.sin(i), Math.sin(a) * 0.6 + 0.4).normalize(); s.position.copy(body).sub(O.M).add(v3(0, (i % 4) * 0.18 - 0.2, 0)).addScaledVector(d, 0.3 + 0.12 * age); s.scale.setScalar(0.22 + 0.05 * age); s.material.opacity = 0.75 * smooth(ramp(age, 0, 0.4)) * (1 - smooth(ramp(age, 2.0, 3.0))); });
    const mouth = headOf('you').sub(O.M).add(v3(0, -0.07, 0.12));
    puffS.forEach((s, i) => { const te = 23.2 + i * 0.07, age = t - te; s.visible = !loop && age > 0 && age < 0.9 && t < J5; if (!s.visible) return; s.position.copy(mouth).add(v3(0.03 * Math.sin(i * 2.1), 0.02 * Math.cos(i * 1.3), 0.12 + 0.55 * age)); s.scale.setScalar(0.05 + 0.25 * age); s.material.opacity = 0.75 * (1 - age / 0.9); });
    // --- the rescuer: in the doorway at the end (loop time), thumbs up
    rescuer.visible = loop && c < -1.0;
    if (rescuer.visible) rescuer.userData.pose(x, { arms: { L: [0.2, 0.15, 0.4], R: [1.5 + 0.12 * Math.sin(c * 6), 0.15, 1.6] }, thumbs: 'R', turn: -0.25 });
    // --- tags
    if (!window.__noTags) {
      if (!loop) {
        showTag(tagNoSuit, cam, t, 2.3, 3.75, 0.3, 0.95);
        const hd = headOf('you');
        pinTag(tagBoilQ, cam, hd.clone().add(v3(-0.36, 0.42, 0)), t, 5.62, 6.75, 0.75);
        pinTag(tagFreezeQ, cam, hd.clone().add(v3(0.38, 0.52, 0)), t, 5.85, 6.75, 0.75);
        pinTag(tagQQ, cam, hd.clone().add(v3(0.0, 0.74, 0)), t, 6.05, 6.75, 0.75);
        showTag(tagBoils, cam, t, 7.39, 8.65, 0.34, 0.85);
        showTag(tagFreezes, cam, t, 8.77, J1, 0.34, 0.85);
        if (thermoHot.visible) pinTag(tagHot, cam, thermoHot.localToWorld(v3(0, 2.1, 0)), t, 13.4, J3, 0.85);
        if (t > 18.0 && t < 19.7) { cardFreeze.userData.draw({ text: 'FREEZE?', bg: '#3a86ff', k: smooth(ramp(t, 18.62, 18.9)) }); showTag(cardFreeze, cam, t, 18.0, 19.5, 0.36, 0.9); }
        showTag(tagLeak, cam, t, 20.66, 22.2, 0.36, 0.95);
        showTag(tagRule, cam, t, 22.33, J5, 0.36, 0.95);
      } else showTag(tagCheck, cam, c + DUR, 50.12, 51.4, 0.36, 0.95);
    }
    if (!loop) timerShow(t, cam);
    // --- focus
    const hd = headOf('you');
    if (!loop) {
      fc('you', hd, Hy.root, 0, 6.8);
      fc('your coffee', mug.getWorldPosition(v3()).add(v3(0, 0.06, 0)), mug, 6.85, J1);
      fc('the hot ground', v3(0.1, 0.05, 0.6), null, J2, J3);
      fc('the thermometer', thermoHot.localToWorld(v3(0.12, 1.0, 0.03)), thermoHot, 13.4, J3);
      fc('you', hd, Hy.root, J4, J5);
      fc('you', hd, Hy.root, J6, J7);
    } else { fc('you', hd, Hy.root, -4, 0.01); fc('the rescuer', rescuer.userData.head.getWorldPosition(v3()), rescuer, -3.6, -2.7); }
    M_sun.target.position.set(0, 0, -1); M_sun.position.copy(M_sunDir).multiplyScalar(60);
    return { focus };
  }

  // =====================================================================================================================
  // X. inside your body: (1) a blood vessel: the blood stays liquid under pressure; (2) your lungs; oxygen leaving your blood
  const XS = mk('X');
  SKY.X = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 12), new THREE.MeshBasicMaterial({ map: P.texOf(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5a1430'); gr.addColorStop(0.5, '#2a0818'); gr.addColorStop(1, '#14040c'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), side: THREE.BackSide, fog: false, depthWrite: false }));
  SKY.X.renderOrder = -10; noOcclude(SKY.X); XS.add(SKY.X);
  FOG.X = new THREE.Fog('#3a0612', 5, 30);
  FOG.X2 = new THREE.Fog('#2a0818', 14, 40);
  XS.add(new THREE.HemisphereLight('#ffb0b8', '#4a0a1a', 0.9));
  const X_lamp = new THREE.PointLight('#ffd8c8', 9, 16, 1.6); XS.add(X_lamp);
  // (1) the vessel: a long red tunnel along -z (wavy walls)
  const veinTex = P.texOf(512, 512, (g, w, h) => { g.fillStyle = '#b8222e'; g.fillRect(0, 0, w, h); const r = mulberry(14);
    for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(${r() > 0.5 ? '255,140,150' : '90,10,20'},${0.2 + r() * 0.3})`; g.lineWidth = 2 + r() * 6; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 80; y += 20 + r() * 40; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(255,${120 + r() * 80},${130 + r() * 60},${r() * 0.12})`; g.fillRect(r() * w, r() * h, 3, 3); } });
  veinTex.wrapS = veinTex.wrapT = THREE.RepeatWrapping; veinTex.repeat.set(3, 22);
  const TUBE_R = 1.35;
  { const g = new THREE.CylinderGeometry(TUBE_R, TUBE_R, 130, 48, 160, true).rotateX(Math.PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), k = 1 + 0.06 * Math.sin(z * 0.9 + a * 3) + 0.04 * Math.sin(z * 2.3 - a * 5); p.setXYZ(i, x * k, y * k, z); }
    g.computeVertexNormals();
    mesh(XS, g, new THREE.MeshStandardMaterial({ color: '#ffffff', map: veinTex, side: THREE.BackSide, roughness: 0.4, emissive: '#5a0812', emissiveIntensity: 0.55 }), [0, 0, -55], { cast: false }); }
  const RBC_N = 420, rbcs = new THREE.InstancedMesh(rbcGeo(), std('#e0202e', { roughness: 0.32, emissive: '#5a0008', emissiveIntensity: 0.45 }), RBC_N);
  noOcclude(rbcs); rbcs.frustumCulled = false; XS.add(rbcs);
  const RB = []; { const r = mulberry(21); for (let i = 0; i < RBC_N; i++) { const rr = Math.sqrt(r()) * 1.05, a = r() * 6.3; RB.push([Math.cos(a) * rr, Math.sin(a) * rr, r() * 120, r() * 6, 0.8 + r() * 0.5, 3.6 + r() * 1.4]); } }
  const wbc = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.2, 2), std('#f4eee8', { roughness: 0.7, emissive: '#3a2a2a', emissiveIntensity: 0.3 }), 6); noOcclude(wbc); wbc.frustumCulled = false; XS.add(wbc);
  // pressure arrows: a ring of blue arrows that squeeze inward
  const arrows = []; for (let i = 0; i < 8; i++) { const a = new THREE.Group(); XS.add(a); mesh(a, new THREE.ConeGeometry(0.12, 0.3, 16), std('#5ab0ff', { emissive: '#3a86ff', emissiveIntensity: 1.2 }), [0, -0.15, 0]); mesh(a, new THREE.CylinderGeometry(0.045, 0.045, 0.35, 10), std('#5ab0ff', { emissive: '#3a86ff', emissiveIntensity: 1.2 }), [0, 0.15, 0]); noOcclude(a); arrows.push(a); }
  const tagBlood = T('X', 'YOUR BLOOD', 1.0, { bg: '#ff3b4e', px: 140 });
  const cardBoil = C('X', 0.75, 1024, 300, strikeDraw);
  const tagPress = T('X', 'PRESSURE', 1.05, { bg: '#3a86ff', px: 150, sub: 'KEEPS IT LIQUID' });
  // (2) the lungs (stylised), a vessel in front of them, O2 bubbles
  const LUNG = v3(40, 3.2, -4);
  const alvTex = P.texOf(512, 512, (g, w, h) => { g.fillStyle = '#ff9aa8'; g.fillRect(0, 0, w, h); const r = mulberry(33);
    for (let i = 0; i < 900; i++) { const x = r() * w, y = r() * h, rr = 5 + r() * 11; g.fillStyle = `rgba(${r() > 0.5 ? '255,200,210' : '200,70,100'},0.35)`; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); g.strokeStyle = 'rgba(160,40,70,0.25)'; g.lineWidth = 2; g.stroke(); } });
  alvTex.wrapS = alvTex.wrapT = THREE.RepeatWrapping; alvTex.repeat.set(2, 2);
  const lungM = new THREE.MeshStandardMaterial({ color: '#ffffff', map: alvTex, roughness: 0.6, emissive: '#7a1830', emissiveIntensity: 0.3 });
  const lungs = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(LUNG.x + s * 1.3, LUNG.y, LUNG.z); XS.add(g);
    const geo = new THREE.SphereGeometry(1, 48, 36); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const med = -s * x; if (med > 0) x *= 1 - 0.45 * med * (y < 0.3 ? 1 : 0.5); const top = y > 0 ? 1 - 0.35 * y * y : 1; x *= top; z *= top; if (y < -0.6) y = -0.6 + (y + 0.6) * 0.5; p.setXYZ(i, x * 1.05, y * 1.75, z * 0.85); }
    geo.computeVertexNormals();
    mesh(g, geo, lungM, [0, 0, 0]);
    lungs.push(g);
  }
  { const ring = P.texOf(64, 256, (g, w, h) => { g.fillStyle = '#ffc8d0'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0a0b0'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 12); });
    const rm = std(0xffffff, { map: ring, roughness: 0.6 });
    mesh(XS, new THREE.CylinderGeometry(0.24, 0.24, 2.2, 20), rm, [LUNG.x, LUNG.y + 2.6, LUNG.z]);
    for (const s of [-1, 1]) { const b = mesh(XS, new THREE.CylinderGeometry(0.17, 0.2, 1.3, 16), rm, [LUNG.x + s * 0.5, LUNG.y + 1.3, LUNG.z]); b.rotation.z = s * 0.75; } }
  const crackTex = P.texOf(256, 256, (g, w, h) => { const r = mulberry(4); g.lineCap = 'round'; for (let k = 0; k < 2; k++) { g.strokeStyle = k ? '#fff2f2' : '#8a0010'; g.lineWidth = k ? 4 : 12; g.beginPath(); let x = 40, y = 70; g.moveTo(x, y); for (let i = 0; i < 9; i++) { x += 18 + 6 * Math.sin(i * 7); y += (i % 2 ? -1 : 1) * (24 + 6 * Math.cos(i * 3)); g.lineTo(x, y); } g.stroke(); g.beginPath(); g.moveTo(120, 90); g.lineTo(140, 150); g.lineTo(128, 200); g.stroke(); } });
  const crack = mesh(lungs[1], new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false, toneMapped: false }), [-0.1, 0.25, 0.9], { cast: false }); noOcclude(crack);
  const X_flash = new THREE.PointLight('#ff2a2a', 0, 12, 1.5); X_flash.position.set(LUNG.x, LUNG.y, LUNG.z + 3); XS.add(X_flash);
  const capCurve = new THREE.CatmullRomCurve3([v3(37.2, 1.6, -2.7), v3(39.4, 2.4, -2.3), v3(41.4, 2.9, -2.45), v3(43.6, 4.4, -2.9)]);
  mesh(XS, new THREE.TubeGeometry(capCurve, 80, 0.24, 20, false), new THREE.MeshStandardMaterial({ color: '#ff5a6a', transparent: true, opacity: 0.4, roughness: 0.2, depthWrite: false, emissive: '#6a0818', emissiveIntensity: 0.5 }), [0, 0, 0], { cast: false });
  const capCells = new THREE.InstancedMesh(rbcGeo(), std('#e0202e', { roughness: 0.32, emissive: '#5a0008', emissiveIntensity: 0.45 }), 40); noOcclude(capCells); capCells.frustumCulled = false; XS.add(capCells);
  const O2_N = 34, o2 = sprites(XS, O2_N, o2Tex());
  const O2D = []; { const r = mulberry(55); for (let i = 0; i < O2_N; i++) O2D.push([0.12 + r() * 0.8, v3((r() - 0.5) * 0.8, 0.45 + r() * 0.45, 0.45 + r() * 0.4).normalize(), 0.1 + r() * 0.07, r() * 6]); }
  const tagHold = T('X', 'HOLD YOUR BREATH?', 1.15, { bg: '#8338ec', px: 110 });
  const tagTear = T('X', 'LUNGS COULD TEAR!', 1.15, { bg: '#ff2a3a', px: 110 });
  const tagNoAir = T('X', 'NO AIR', 1.0, { bg: '#1a1e3a', px: 170 });
  const tagO2 = T('X', 'O₂ LEAVES YOUR BLOOD', 1.15, { bg: '#3a86ff', px: 100 });
  const breath = (t) => (t < 23.92 ? 1 : t < 25.6 ? lerp(1, 1.26, smooth(ramp(t, 23.92, 25.0))) : t < 26.0 ? 1.26 : lerp(1.26, 0.8, smooth(ramp(t, 26.0, 26.9))));

  function updX(t, cam) {
    const focus = [], fc = (name, p, root, a, b, need) => { if (t >= a && t < b) focus.push([name, p, root || null, need]); };
    const first = t < J2;
    scene.fog = first ? FOG.X : FOG.X2;
    X_lamp.position.copy(cam.position).sub(O.X).add(v3(0.3, 0.4, -0.5));
    // flowing blood cells (z is a pure function of t; they wrap round the 120 m tunnel)
    const camZ = cam.position.z;
    for (let i = 0; i < RBC_N; i++) { const [x, y, z0, ph, sz, sp] = RB[i]; const z = camZ + 6 - ((z0 + sp * t * 1.25) % 120); _M.compose(_P.set(x + 0.05 * Math.sin(t * 2 + ph), y + 0.05 * Math.cos(t * 1.7 + ph), z), _Q.setFromEuler(_E.set(ph + t * 1.3, ph * 0.7 + t * 0.9, 0)), _S.setScalar(sz)); rbcs.setMatrixAt(i, _M); }
    rbcs.instanceMatrix.needsUpdate = true; rbcs.visible = first;
    for (let i = 0; i < 6; i++) { const z = camZ - 3 - ((i * 19 + t * 2.4) % 40); _M.compose(_P.set(Math.cos(i * 2) * 0.7, Math.sin(i * 2) * 0.6, z), _Q.identity(), _S.setScalar(1 + 0.1 * Math.sin(t * 3 + i))); wbc.setMatrixAt(i, _M); }
    wbc.instanceMatrix.needsUpdate = true; wbc.visible = first;
    const sq = first ? smooth(ramp(t, 11.95, 12.3)) : 0;
    arrows.forEach((a, i) => { a.visible = sq > 0.01; if (!a.visible) return; const ang = (i / 8) * Math.PI * 2, r = TUBE_R - 0.25 - 0.18 * sq * (0.5 + 0.5 * Math.sin(t * 9)); a.position.set(Math.cos(ang) * r, Math.sin(ang) * r, camZ - 4.2); a.rotation.set(0, 0, ang - Math.PI / 2); a.scale.setScalar(sq); });
    // lungs
    const b = breath(t), tearK = t > 25.6 && t < 26.0 ? 1 - ramp(t, 25.6, 26.0) : 0;
    lungs.forEach((g, i) => { g.scale.setScalar(b); g.position.x = LUNG.x + (i ? 1 : -1) * 1.3 * b + 0.04 * tearK * Math.sin(t * 70 + i); });
    crack.visible = t > 25.6 && t < 26.6; crack.material.opacity = 1 - smooth(ramp(t, 26.2, 26.6));
    X_flash.intensity = 14 * tearK;
    // blood in the little vessel, then O2 leaving it
    for (let i = 0; i < 40; i++) { const u = ((i / 40) + t * 0.09) % 1, p = capCurve.getPointAt(u); _M.compose(p, _Q.setFromEuler(_E.set(i + t, i * 2, 0)), _S.setScalar(0.85)); capCells.setMatrixAt(i, _M); }
    capCells.instanceMatrix.needsUpdate = true; capCells.visible = !first;
    o2.forEach((s, i) => { const [u0, d, sz, ph] = O2D[i], te = 27.95 + i * 0.075; s.visible = !first && t > 26.2; if (!s.visible) return;
      if (t < te) { const u = clamp(u0 - (te - t) * 0.05, 0.02, 0.98); s.position.copy(capCurve.getPointAt(u)); s.scale.setScalar(0.09); s.material.opacity = 0.9; }
      else { const age = t - te; s.position.copy(capCurve.getPointAt(u0)).addScaledVector(d, 0.25 + 0.55 * age).add(v3(0.06 * Math.sin(age * 4 + ph), 0, 0)); s.scale.setScalar(sz * (0.5 + 0.5 * smooth(ramp(age, 0, 0.5)))); s.material.opacity = 0.95; } });
    if (!window.__noTags) {
      showTag(tagBlood, cam, t, 9.6, 10.3, 0.34, 0.9);
      if (t > 10.3 && t < 12.1) { cardBoil.userData.draw({ text: 'BOIL?', bg: '#ff8a2a', k: smooth(ramp(t, 10.6, 10.9)) }); showTag(cardBoil, cam, t, 10.39, 11.85, 0.34, 0.9); }
      showTag(tagPress, cam, t, 11.95, J2, 0.34, 0.9);
      showTag(tagHold, cam, t, 23.95, 25.5, 0.38, 0.9);
      showTag(tagTear, cam, t, 25.6, 26.25, 0.38, 0.95);
      showTag(tagNoAir, cam, t, 27.11, 28.4, 0.36, 0.9);
      showTag(tagO2, cam, t, 28.97, J6, 0.4, 0.9);
    }
    timerShow(t, cam);
    fc('your blood', v3(0, 0, camZ - 4).add(O.X), null, J1, J2);
    fc('your lungs', LUNG.clone().add(O.X).add(v3(1.3, 0.3, 0.9)), lungs[1], J5, 26.4);
    fc('the vessel', capCurve.getPointAt(0.6).add(O.X), null, 26.6, J6);
    return { focus };
  }

  // =====================================================================================================================
  // N. the night side: blue Earthshine, frost on the dust, a thermometer falling to -130 C
  const NS = mk('N');
  SKY.N = makeSpaceSky(23, { earthPos: v3(38, 30, -150), earthR: 9 }); NS.add(SKY.N);
  NS.add(new THREE.HemisphereLight('#7a98ff', '#1a2038', 0.9));
  const N_moon = sun(NS, '#a8c4ff', 1.5, 12, 120); N_moon.position.set(24, 30, -40); N_moon.target.position.set(0, 0, 0);
  const CR_N = craterField(12, 60, (x, z, R) => Math.hypot(x, z) < R * 1.4 + 7);
  NS.add(makeMoonGround(CR_N, { tex: regolithTex('#7c86a0', 15) }));
  NS.add(makeRocks(300, 29, (r) => { let x, z; do { x = (r() - 0.5) * 100; z = (r() - 0.5) * 100 - 10; } while (Math.hypot(x, z) < 2.2); const s = 0.06 + r() * r() * 0.8; return [x, groundHeight(CR_N, x, z) - s * 0.25, z, s]; }, std('#6a7288', { roughness: 0.9 })));
  const FROST_N = 700, frost = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#eaf6ff', emissive: '#8ac8ff', emissiveIntensity: 0.8, roughness: 0.15 }), FROST_N);
  noOcclude(frost); NS.add(frost);
  const FR = []; { const r = mulberry(61); for (let i = 0; i < FROST_N; i++) { const a = r() * 6.3, d = 0.3 + Math.sqrt(r()) * 7; const x = Math.sin(a) * d, z = Math.cos(a) * d; FR.push([x, groundHeight(CR_N, x, z) + 0.01, z, 0.012 + r() * 0.03, r() * 6, 15.3 + r() * 1.3]); } }
  const mist = sprites(NS, 10, softTex('rgba(170,210,255,0.35)'));
  const thermoCold = makeThermo('#3a9aff'); thermoCold.position.set(0, 0, 0); thermoCold.rotation.y = -0.25; NS.add(thermoCold);
  const tagNight = T('N', 'AT NIGHT?', 1.0, { bg: '#1a2a6a', px: 140 });
  const tagCold = T('N', '−130 °C', 1.1, { bg: '#3a86ff', px: 160, sub: 'AT NIGHT' });

  function updN(t, cam) {
    const focus = [], fc = (name, p, root, a, b, need) => { if (t >= a && t < b) focus.push([name, p, root || null, need]); };
    for (let i = 0; i < FROST_N; i++) { const [x, y, z, sz, ph, t0] = FR[i]; const k = smooth(ramp(t, t0, t0 + 0.6)); _M.compose(_P.set(x, y + sz * 0.5 * k, z), _Q.setFromEuler(_E.set(ph, ph * 2, ph * 3)), _S.set(sz * k, sz * 1.6 * k, sz * k).addScalar(0.0001)); frost.setMatrixAt(i, _M); }
    frost.instanceMatrix.needsUpdate = true;
    mist.forEach((s, i) => { s.visible = true; const a = i * 0.63; s.position.set(Math.sin(a) * (1.5 + i * 0.4) + 0.2 * Math.sin(t * 0.4 + i), 0.15 + 0.05 * Math.sin(t + i), Math.cos(a) * (1.2 + i * 0.3)); s.scale.set(1.6, 0.5, 1); s.material.opacity = 0.5; });
    thermoCold.userData.level(lerp(0.48, (150 - 130) / 300, smooth(ramp(t, 15.5, 16.7))));
    if (!window.__noTags) {
      showTag(tagNight, cam, t, 15.42, 16.45, 0.36, 0.9);
      pinTag(tagCold, cam, thermoCold.localToWorld(v3(0, 2.1, 0)), t, 16.6, J4, 0.9);
    }
    timerShow(t, cam);
    fc('the thermometer', thermoCold.localToWorld(v3(0.12, 0.6, 0.03)), thermoCold, J3, J4);
    return { focus };
  }

  // =====================================================================================================================
  // L. a 1960s test lab: lino floor, mint walls, a round steel vacuum chamber (cut away so we can see in), a console
  const LS = mk('L');
  SKY.L = new THREE.Mesh(new THREE.SphereGeometry(200, 16, 8), new THREE.MeshBasicMaterial({ color: '#2a3430', side: THREE.BackSide, fog: false })); SKY.L.renderOrder = -10; noOcclude(SKY.L); LS.add(SKY.L);
  FOG.L = new THREE.Fog('#4a5a52', 14, 40);
  LS.add(new THREE.HemisphereLight('#fff4e0', '#5a6a60', 1.0));
  const L_sun = sun(LS, '#fff2dc', 1.8, 10, 60); L_sun.position.set(5, 12, 8); L_sun.target.position.set(0, 0, -1.5);
  { const ft = tileTex('#e8dcc0', '#b84a3a', 8); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(6, 6); mesh(LS, new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), std(0xffffff, { map: ft, roughness: 0.4 }), [0, 0, 0], { cast: false });
    const wt = P.texOf(512, 512, (g, w, h) => { g.fillStyle = '#a8d0bc'; g.fillRect(0, 0, w, h); g.fillStyle = '#7ab09a'; g.fillRect(0, h * 0.62, w, 26); g.fillStyle = 'rgba(255,255,255,0.08)'; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 3, h); }); wt.wrapS = THREE.RepeatWrapping; wt.repeat.set(4, 1);
    const wm = std(0xffffff, { map: wt, roughness: 0.8 });
    mesh(LS, new THREE.PlaneGeometry(30, 7), wm, [0, 3.5, -7], { cast: false });
    mesh(LS, new THREE.PlaneGeometry(30, 7).rotateY(Math.PI / 2), wm, [-8, 3.5, 4], { cast: false });
    mesh(LS, new THREE.PlaneGeometry(30, 7).rotateY(-Math.PI / 2), wm, [8, 3.5, 4], { cast: false });
    for (const x of [-4, 0, 4]) for (const z of [-4, 0, 4]) mesh(LS, new THREE.BoxGeometry(1.6, 0.06, 0.5), new THREE.MeshBasicMaterial({ color: '#fffbe8', toneMapped: false }), [x, 6.4, z], { cast: false });
    // a clock and a chalkboard of numbers on the back wall
    const ck = mesh(LS, new THREE.CylinderGeometry(0.4, 0.4, 0.06, 32).rotateX(Math.PI / 2), std('#f6f2e8'), [-3.5, 4.6, -6.95]); void ck;
    mesh(LS, new THREE.PlaneGeometry(3.2, 1.6), std(0xffffff, { map: P.texOf(512, 256, (g, w, h) => { g.fillStyle = '#2a3a32'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8eee8'; g.lineWidth = 3; g.font = '700 30px Inter'; g.fillStyle = '#e8eee8'; ['P = 0.0 psi ?', 'ALT: 120,000 ft', 'T + 15 s'].forEach((s, i) => g.fillText(s, 30, 60 + i * 64)); g.beginPath(); g.moveTo(330, 200); g.bezierCurveTo(380, 60, 420, 220, 480, 80); g.stroke(); }), roughness: 0.9 }), [3.2, 3.4, -6.95], { cast: false }); }
  // the chamber: centre CH, radius 2, open at the front (+z) so we can see the tester
  const CH = v3(0, 0, -1.6), CH_R = 2.0, CH_H = 3.4, OPEN = 52 * D2R;
  { const steel = new THREE.MeshStandardMaterial({ color: '#c8ccd2', map: panelTex(), roughness: 0.35, metalness: 0.75, side: THREE.DoubleSide });
    const inner = std('#e8eae6', { roughness: 0.6, side: THREE.BackSide }), trim = std('#8a8e96', { roughness: 0.3, metalness: 0.85 });
    const ch = new THREE.Group(); ch.position.copy(CH); LS.add(ch);
    mesh(ch, new THREE.CylinderGeometry(CH_R, CH_R, CH_H, 56, 1, true, OPEN, Math.PI * 2 - 2 * OPEN), steel, [0, CH_H / 2, 0]);
    mesh(ch, new THREE.CylinderGeometry(CH_R - 0.08, CH_R - 0.08, CH_H, 56, 1, true, OPEN, Math.PI * 2 - 2 * OPEN), inner, [0, CH_H / 2, 0], { cast: false });
    mesh(ch, new THREE.SphereGeometry(CH_R, 56, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1), steel, [0, CH_H, 0]);
    mesh(ch, new THREE.CylinderGeometry(CH_R + 0.15, CH_R + 0.2, 0.25, 56), trim, [0, 0.12, 0]);
    mesh(ch, new THREE.CircleGeometry(CH_R - 0.1, 48).rotateX(-Math.PI / 2), std('#5a5e66', { roughness: 0.5, metalness: 0.6 }), [0, 0.255, 0], { cast: false });
    for (const y of [0.9, 2.3, CH_H]) mesh(ch, new THREE.TorusGeometry(CH_R + 0.02, 0.05, 8, 64, Math.PI * 2 - 2 * OPEN).rotateX(Math.PI / 2).rotateY(1.5 * Math.PI - OPEN), trim, [0, y, 0]);
    for (const s of [-1, 1]) mesh(ch, new THREE.BoxGeometry(0.16, CH_H, 0.22), trim, [Math.sin(s * OPEN) * CH_R, CH_H / 2, Math.cos(s * OPEN) * CH_R]).rotation.y = s * OPEN;
    // pipes to the ceiling and a big hatch with a hand wheel on the side
    for (const x of [-0.8, 0.6]) mesh(ch, new THREE.CylinderGeometry(0.12, 0.12, 3.5, 12), trim, [x, CH_H + 2.2, -0.6]);
    const ha = -1.85; { const hg = new THREE.Group(); hg.position.set(Math.sin(ha) * (CH_R + 0.05), 1.5, Math.cos(ha) * (CH_R + 0.05)); hg.rotation.y = ha; ch.add(hg);
      mesh(hg, new THREE.CylinderGeometry(0.75, 0.75, 0.14, 40).rotateX(Math.PI / 2), trim, [0, 0, 0]); mesh(hg, new THREE.TorusGeometry(0.3, 0.04, 8, 28), std('#d82a2a', { roughness: 0.4 }), [0, 0, 0.16]); }
    // a porthole lamp inside
    const lamp = new THREE.PointLight('#fff0d8', 5, 6, 1.6); lamp.position.set(0, CH_H - 0.4, 0.2); ch.add(lamp); }
  const tester = makeSuit(); tester.position.copy(CH).add(v3(0, 0.255, -0.25)); LS.add(tester);
  const VALVE = CH.clone().add(v3(Math.sin(-1.3) * (CH_R - 0.12), 1.05, Math.cos(-1.3) * (CH_R - 0.12)));
  mesh(LS, new THREE.CylinderGeometry(0.08, 0.08, 0.2, 14).rotateZ(Math.PI / 2), std('#8a8e96', { metalness: 0.8, roughness: 0.3 }), [VALVE.x - 0.05, VALVE.y, VALVE.z]);
  const hoseM = std('#2a2c30', { roughness: 0.55 });
  let hose = mesh(LS, new THREE.BufferGeometry(), hoseM, [0, 0, 0]);
  const hiss = sprites(LS, 26, softTex('rgba(240,248,255,0.8)'));
  const rush = sprites(LS, 18, softTex('rgba(220,240,255,0.6)'));
  // the console: our own 1960s design (mint steel, lights, a big dial, a red lever)
  const CON = new THREE.Group(); CON.position.set(3.0, 0, -0.6); CON.rotation.y = -0.4; LS.add(CON);
  { const body = std('#7aaa98', { roughness: 0.5, metalness: 0.3 }), dark = std('#2a2e2c', { roughness: 0.5 });
    mesh(CON, new RoundedBoxGeometry(1.7, 0.95, 0.75, 3, 0.04), body, [0, 0.475, 0]);
    const top = mesh(CON, new RoundedBoxGeometry(1.7, 0.08, 0.6, 2, 0.02), dark, [0, 1.0, 0.02]); top.rotation.x = 0.35;
    mesh(CON, new RoundedBoxGeometry(1.5, 0.95, 0.18, 3, 0.03), body, [0, 1.5, -0.32]);
    const r = mulberry(3); for (let i = 0; i < 18; i++) mesh(CON, new THREE.CircleGeometry(0.03, 12).rotateX(-Math.PI / 2 + 0.35), new THREE.MeshBasicMaterial({ color: ['#ffd23f', '#4af0a0', '#ff5a4a', '#ffffff'][Math.floor(r() * 4)], toneMapped: false }), [-0.7 + (i % 9) * 0.17, 1.05 + Math.floor(i / 9) * 0.07, 0.1 - Math.floor(i / 9) * 0.18], { cast: false });
    for (let i = 0; i < 4; i++) mesh(CON, new THREE.CylinderGeometry(0.04, 0.04, 0.04, 14).rotateX(Math.PI / 2), std('#e8e2d0'), [0.4 + i * 0.12, 1.25, -0.22]); }
  const gT = gaugeTex(); gT.userData.draw(0.85);
  mesh(CON, new THREE.CylinderGeometry(0.34, 0.34, 0.08, 40).rotateX(Math.PI / 2), std('#3a3e40', { metalness: 0.7, roughness: 0.3 }), [-0.25, 1.55, -0.2]);
  mesh(CON, new THREE.CircleGeometry(0.3, 40), new THREE.MeshBasicMaterial({ map: gT, toneMapped: false }), [-0.25, 1.55, -0.155], { cast: false });
  const lever = new THREE.Group(); lever.position.set(0.55, 1.08, 0.12); CON.add(lever);
  mesh(lever, new THREE.CylinderGeometry(0.02, 0.02, 0.36, 10), std('#c8ccd2', { metalness: 0.8, roughness: 0.3 }), [0, 0.18, 0]);
  mesh(lever, new THREE.SphereGeometry(0.05, 14, 10), std('#e02a2a', { roughness: 0.35 }), [0, 0.37, 0]);
  const TECH = v3(1.95, 0, 0.35);
  const tagTrue = T('L', 'TRUE STORY', 1.05, { bg: '#ffb000', fg: '#1a1a1a', px: 150 });
  const tag60s = T('L', '1960s', 0.9, { bg: '#2ec4b6', px: 170, sub: 'SPACESUIT TEST' });
  const tagLeakL = T('L', 'LEAK!', 0.9, { bg: '#ff2a3a', px: 190 });
  const tagVac = T('L', 'VACUUM CHAMBER', 1.1, { bg: '#1a1e3a', px: 115 });
  const tag15 = T('L', '~15 SECONDS', 1.0, { bg: '#ff8a2a', px: 130, sub: 'STILL AWAKE' });
  const cardTongue = C('L', 0.95, 760, 640, tongueDraw);
  const tagAir = T('L', 'AIR BACK IN!', 1.0, { bg: '#2ec4b6', px: 140 });
  const tagFine = T('L', 'HE WAS FINE!', 1.1, { bg: '#3ac47a', px: 140 });
  const gaugeK = (t) => (t < 38.34 ? 0.85 : t < 46.85 ? 0.04 + 0.81 * Math.exp(-(t - 38.34) / 0.25) + 0.01 * Math.sin(t * 13) : Math.min(1, 0.04 + 0.81 * smooth(ramp(t, 46.85, 47.35)) + 0.06 * Math.sin(Math.PI * ramp(t, 47.2, 47.7))));
  const slumpK = (t) => (t < 43.3 ? 0 : t < 46.9 ? 0.72 * smooth(ramp(t, 43.3, 44.3)) : 0.72 * (1 - smooth(ramp(t, 46.95, 47.7))));

  function updL(t, cam) {
    const focus = [], fc = (name, p, root, a, b, need) => { if (t >= a && t < b) focus.push([name, p, root || null, need]); };
    if (H.tech.root.parent !== LS) LS.add(H.tech.root);
    // the tester
    const jolt = t > 38.34 && t < 39.2 ? Math.sin(Math.PI * ramp(t, 38.34, 39.2)) : 0, sl = slumpK(t), up = t > 47.75 ? smooth(ramp(t, 47.75, 48.05)) : 0;
    tester.userData.pose(t, { arms: { L: [0.25 + 1.2 * jolt + 0.2 * Math.sin(t * 1.3) * (1 - sl), 0.2 + 0.5 * jolt + 0.4 * sl, 0.5 + 0.3 * jolt], R: up > 0 ? [lerp(0.3, 1.5, up), 0.2, lerp(0.4, 1.6, up)] : [0.25 + 1.2 * jolt, 0.2 + 0.5 * jolt + 0.4 * sl, 0.5 + 0.3 * jolt] },
      slump: sl, sway: t > 40.8 && t < 43.4 ? 0.06 * Math.sin(t * 3) * ramp(t, 40.8, 42.5) : 0, turn: 0.15 * jolt, thumbs: up > 0.5 ? 'R' : null });
    tester.updateMatrixWorld(true);
    // the hose: suit port -> wall valve; at 38.34 the suit end pops off and whips
    const port = tester.userData.port.getWorldPosition(v3()).sub(O.L), V = VALVE.clone();
    let end = port;
    if (t > 38.34 && t < 47.0) { const u = t - 38.34, dmp = Math.exp(-u / 0.9); end = V.clone().add(v3(0.75 + 0.35 * dmp * Math.sin(u * 13), -0.55 + 0.45 * dmp * Math.cos(u * 9) - 0.3 * (1 - dmp), 0.45 + 0.3 * dmp * Math.sin(u * 7))); }
    else if (t >= 47.0) end = V.clone().add(v3(0.75, -0.85, 0.45)).lerp(port, smooth(ramp(t, 47.0, 47.6)));
    const mid = V.clone().lerp(end, 0.5).add(v3(0, -0.35, 0.15));
    hose.geometry.dispose(); hose.geometry = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V, mid, end), 24, 0.035, 10, false);
    // air hissing out of the suit, then rushing back into the chamber
    hiss.forEach((s, i) => { const te = 38.34 + (i / 26) * 0.6, k = t < 40.5 ? 1 : 1 - smooth(ramp(t, 40.5, 42)); const age = ((t - te) % 0.6 + 0.6) % 0.6; s.visible = t > te && t < 42 && k > 0.02; if (!s.visible) return; const a = i * 2.4; s.position.copy(port).add(v3(-0.1 - 0.9 * age + 0.1 * Math.sin(a), 0.1 * Math.cos(a) + 0.3 * age, 0.4 * age + 0.1 * Math.sin(a * 2))); s.scale.setScalar(0.12 + 0.7 * age); s.material.opacity = Math.min(1, 1.2 * k * (1 - age / 0.6)); });
    rush.forEach((s, i) => { const te = 46.6 + (i / 18) * 0.5, age = ((t - te) % 0.5 + 0.5) % 0.5; s.visible = t > te && t < 47.8; if (!s.visible) return; const a = i * 2.1, from = CH.clone().add(v3(-0.8 + 0.3 * Math.sin(a), 3.2, -0.6)); s.position.copy(from).add(v3(0.4 * Math.sin(a) * age, -3.6 * age, 0.6 * age)); s.scale.set(0.1, 0.5 + age, 1); s.material.opacity = 0.6 * (1 - age / 0.5); });
    gT.userData.draw(gaugeK(t));
    // the lever and the tech
    const pull = smooth(ramp(t, 46.45, 46.85)) * (1 - smooth(ramp(t, 47.6, 48.2)));
    lever.rotation.x = lerp(-0.55, 0.65, pull);
    const shock = t > 38.4 && t < 46.3, cheer = t > 47.8;
    const leverP = lever.localToWorld(v3(0, 0.37, 0));
    const toCh = Math.atan2(CH.x - TECH.x, CH.z - 0.4 - TECH.z), toLv = Math.atan2(leverP.x - O.L.x - TECH.x, leverP.z - O.L.z - TECH.z);
    const yaw = t < 45.9 ? toCh : lerp(toCh, toLv, smooth(ramp(t, 45.9, 46.4))) * (cheer ? 0 : 1) + (cheer ? lerp(toLv, toCh, smooth(ramp(t, 47.8, 48.1))) : 0);
    const arms = t > 46.15 && t < 47.7 ? { R: { target: leverP.clone().add(v3(0, 0.02, 0.02)), grip: 0.9 }, L: { fk: [0.2, 0.15, 0.4], grip: 0.3 } }
      : cheer ? { L: { fk: [2.6, 0.35, 0.3], spread: 1, grip: 0.05 }, R: { fk: [2.6, 0.35, 0.3], spread: 1, grip: 0.05 } }
      : shock ? { L: { fk: [0.9, 0.6, 1.2], spread: 1, grip: 0.05 }, R: { fk: [0.9, 0.6, 1.2], spread: 1, grip: 0.05 } }
      : { L: { fk: [0.35, 0.12, 1.3], grip: 0.6 }, R: { fk: [0.3, 0.12, 1.2], grip: 0.6 } };
    pose('tech', t, { pos: TECH, yaw, look: t > 46.2 && t < 47.7 ? leverP : tester.userData.head.getWorldPosition(v3()), expr: EX([[0, 'neutral'], [38.4, 'shock'], [41, 'worried'], [46.3, 'worried'], [47.8, 'grin']], t), arms });
    if (!window.__noTags) {
      showTag(tagTrue, cam, t, 35.62, 36.4, 0.36, 0.95);
      showTag(tag60s, cam, t, 36.48, 37.95, 0.36, 0.9);
      showTag(tagLeakL, cam, t, 38.34, 39.3, 0.36, 0.95);
      showTag(tagVac, cam, t, 39.92, 40.75, 0.38, 0.9);
      showTag(tag15, cam, t, 42.06, 43.25, 0.38, 0.9);
      if (t > 43.3 && t < 46.6) { cardTongue.userData.draw({ k: smooth(ramp(t, 44.3, 46.1)) }); showTag(cardTongue, cam, t, 43.33, 46.3, 0.3, 0.85); }
      showTag(tagAir, cam, t, 46.88, 47.7, 0.36, 0.9);
      showTag(tagFine, cam, t, 47.8, J8, 0.36, 0.95);
    }
    const helm = tester.userData.head.getWorldPosition(v3());
    fc('the tester', helm, tester, J7, 38.3);
    fc('the leak', tester.userData.port.getWorldPosition(v3()), tester, 38.3, 39.3);
    fc('the tester', helm, tester, 39.3, 45.4);
    fc('the gauge', CON.localToWorld(v3(-0.25, 1.55, -0.12)), CON, 46.4, 47.2);
    fc('the tester', helm, tester, 47.75, J8);
    return { focus };
  }

  // =====================================================================================================================
  const hideAll = () => { for (const k in H) H[k].root.visible = false; TAGS.forEach((o) => { o.visible = false; }); };
  for (const k in HOME) SETS[HOME[k]].add(H[k].root);

  // ---------------------------------------------------------------- camera
  // keys [t, pos, look, fov, roll (deg)]
  const K0 = [0.0, s3(1.3, 1.8, 3.1), s3(0.0, 1.8, -1.0), 50, 0];
  const KM = [-0.6, s3(1.2, 1.85, 2.5), s3(-0.05, 1.85, -1.15), 48, 0];
  const K1 = [1.0, s3(1.3, 1.62, 3.6), s3(0.0, 1.45, -0.4), 50, -1];
  const KEYS = [
    // ---- M: you step off the lander, coffee in hand; "no spacesuit!"; the timer pops; what gets you first?; the coffee
    KM, K0, K1,
    [1.9, s3(1.0, 1.5, 3.3), s3(0.0, 1.32, 0.2), 48, 0],
    [2.75, s3(0.7, 1.65, 2.6), s3(0.0, 1.55, 0.45), 44, 1],
    [3.9, s3(-1.0, 2.0, 3.7), s3(0.0, 1.5, 0.2), 50, -1],
    [4.8, s3(-2.6, 1.9, 2.3), s3(0.0, 1.4, 0.4), 50, -2],
    [5.55, s3(-1.0, 1.6, 2.9), s3(0.0, 1.45, 0.45), 48, 0],
    [6.25, s3(1.3, 1.55, 2.6), s3(0.05, 1.4, 0.5), 46, 2],
    [6.9, s3(1.0, 1.5, 2.0), s3(0.15, 1.3, 0.75), 40, 0],
    [7.6, s3(0.8, 1.42, 1.75), s3(0.18, 1.24, 0.78), 38, 0],
    [8.8, s3(0.7, 1.45, 1.7), s3(0.18, 1.26, 0.8), 40, 0],
    [J1 - 0.01, s3(0.45, 1.32, 1.3), s3(0.2, 1.2, 0.75), 42, 0],
    // ---- X: down a blood vessel; "it won't boil"; PRESSURE
    [J1 + 0.01, x3(0.25, 0.15, 1.0), x3(0.0, 0.0, -6.0), 62, 0],
    [10.6, x3(-0.3, 0.05, -3.0), x3(0.1, 0.0, -9.0), 60, 3],
    [11.8, x3(0.2, -0.15, -7.2), x3(0.0, 0.1, -13.0), 60, -2],
    [J2 - 0.01, x3(0.0, 0.05, -10.8), x3(0.0, 0.0, -16.0), 58, 0],
    // ---- M: the hot ground; the thermometer climbs to +120
    [J2 + 0.01, s3(1.3, 0.6, 2.6), s3(0.2, 0.3, 0.5), 52, 2],
    [13.4, s3(2.4, 1.1, 3.6), s3(0.55, 0.55, 0.4), 52, 0],
    [14.4, s3(2.6, 1.4, 4.1), s3(0.6, 0.8, 0.3), 52, -1],
    [J3 - 0.01, s3(3.0, 1.8, 4.6), s3(0.5, 1.2, -0.2), 52, 0],
    // ---- N: the night side; the thermometer falls to -130
    [J3 + 0.01, n3(-3.4, 2.6, 5.6), n3(0.0, 0.7, 0.0), 52, -2],
    [16.6, n3(-1.3, 1.45, 2.9), n3(0.0, 0.8, 0.0), 46, 0],
    [J4 - 0.01, n3(-0.45, 1.25, 2.3), n3(0.05, 0.8, 0.0), 44, 1],
    // ---- M: you won't freeze; space is empty; heat leaks out slowly; rule one: breathe out
    [J4 + 0.01, s3(-1.6, 1.6, 3.1), s3(0.0, 1.4, 0.45), 46, -2],
    [18.6, s3(-0.8, 1.55, 2.5), s3(0.0, 1.45, 0.45), 42, 0],
    [19.6, s3(-2.4, 2.4, 5.6), s3(-0.2, 1.7, -1.0), 54, 1],
    [20.7, s3(-1.4, 1.75, 3.4), s3(0.0, 1.45, 0.45), 48, 0],
    [21.6, s3(0.4, 1.6, 3.0), s3(0.0, 1.45, 0.45), 46, -1],
    [22.35, s3(0.8, 1.6, 2.3), s3(0.0, 1.5, 0.45), 42, 0],
    [23.2, s3(0.35, 1.62, 1.65), s3(0.0, 1.55, 0.45), 38, 1],
    [J5 - 0.01, s3(0.15, 1.4, 1.2), s3(0.0, 1.3, 0.5), 40, 0],
    // ---- X: your lungs; hold your breath and they over-inflate; tear; no air; O2 leaves your blood
    [J5 + 0.01, x3(40.4, 3.4, 3.4), x3(40.0, 3.2, -4.0), 52, 0],
    [25.0, x3(39.6, 3.6, 4.4), x3(40.0, 3.3, -4.0), 56, -1],
    [25.7, x3(39.8, 3.5, 4.0), x3(40.0, 3.3, -4.0), 54, 1],
    [26.6, x3(41.2, 3.0, 2.0), x3(40.8, 2.8, -3.0), 50, 0],
    [27.4, x3(41.7, 2.9, 0.6), x3(41.2, 2.8, -2.5), 46, 0],
    [28.9, x3(41.8, 3.0, 0.9), x3(41.3, 2.95, -2.5), 46, 1],
    [J6 - 0.01, x3(41.7, 3.3, 0.7), x3(41.3, 3.1, -2.5), 50, 0],
    // ---- M: five... ten... fifteen. Lights out.
    [J6 + 0.01, s3(1.8, 1.75, 3.6), s3(0.0, 1.5, 0.45), 48, 0],
    [32.0, s3(1.1, 1.7, 2.8), s3(0.0, 1.5, 0.45), 44, -1],
    [33.2, s3(0.6, 1.65, 2.1), s3(0.0, 1.55, 0.45), 40, 2],
    [J7 - 0.01, s3(0.35, 1.6, 1.8), s3(0.0, 1.5, 0.45), 38, 5],
    // ---- L: the 1960s lab; the tester; the leak; the chamber; ~15 s; his last memory; air back in; he was fine
    [J7 + 0.01, l3(4.5, 3.6, 7.5), l3(0.3, 1.6, -1.6), 52, 2],
    [35.6, l3(3.0, 2.6, 5.6), l3(0.0, 1.5, -1.6), 48, 0],
    [36.5, l3(1.4, 2.0, 3.6), l3(0.0, 1.55, -1.75), 44, -1],
    [37.5, l3(0.6, 1.8, 1.9), l3(0.0, 1.6, -1.85), 42, 0],
    [38.35, l3(0.25, 1.65, 1.5), l3(-0.15, 1.35, -1.75), 44, 1],
    [39.3, l3(1.2, 2.0, 2.6), l3(0.0, 1.5, -1.8), 46, 0],
    [40.3, l3(2.4, 3.0, 5.2), l3(0.2, 1.7, -1.6), 50, -1],
    [40.9, l3(1.6, 2.2, 3.2), l3(0.0, 1.55, -1.8), 46, 0],
    [42.0, l3(0.5, 1.75, 1.45), l3(0.0, 1.55, -1.8), 40, 0],
    [43.3, l3(0.4, 1.5, 1.2), l3(0.0, 1.2, -1.75), 42, 1],
    [45.0, l3(0.2, 1.4, 1.0), l3(0.0, 1.1, -1.7), 42, 0],
    [46.2, l3(1.9, 1.65, 1.9), l3(2.4, 1.4, -0.8), 44, 0],
    [46.6, l3(2.5, 1.7, 1.0), l3(2.82, 1.5, -0.8), 42, 0],
    [47.2, l3(2.4, 1.75, 1.2), l3(2.6, 1.5, -0.8), 44, 0],
    [47.75, l3(1.6, 1.85, 2.3), l3(0.3, 1.5, -1.5), 46, 0],
    [J8 - 0.01, l3(1.0, 1.8, 2.1), l3(0.0, 1.55, -1.75), 44, 0],
  ];
  const LK = [
    // ---- the end (M): you in the doorway, safe; "check your suit"; you walk out again... frame 1
    [J8 - DUR, s3(1.1, 1.65, 1.9), s3(0.1, 2.2, -1.8), 48, -2],
    [-2.0, s3(0.6, 1.9, 1.0), s3(-0.05, 2.15, -1.6), 42, 0],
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
  const HITS = [1.32, 2.08, 3.89, 5.99, 7.39, 8.77, 9.68, 10.39, 12.07, 13.4, 16.6, 18.61, 21.52, 22.33, 23.38, 25.6, 27.11, 28.97, 30.76, 31.98, 32.85, 35.62, 36.48, 38.34, 40.14, 42.06, 43.49, 45.87, 46.88, 48.0];
  const LHITS = [50.52 - DUR];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const shake = (t) => { const k = Math.max(...[[3.89, 0.12], [25.6, 0.15], [38.34, 0.18]].map(([a, d]) => (t > a ? Math.exp(-(t - a) / d) : 0))); return v3(Math.sin(t * 91) * 0.05 * k, Math.sin(t * 77 + 1) * 0.04 * k, 0); };
  const setOf = (t) => (t < J1 ? 'M' : t < J2 ? 'X' : t < J3 ? 'M' : t < J4 ? 'N' : t < J5 ? 'M' : t < J6 ? 'X' : t < J7 ? 'M' : t < J8 ? 'L' : 'M');
  function camRaw(t) {
    if (t < J8) { const c = camKeys(segKeys(t), t); c.fov *= 1 - 0.08 * punch(t, HITS); c.pos.add(shake(t)); return c; }
    const lc = t - DUR; const c = camKeys(LK, lc); c.fov *= 1 - 0.08 * punch(lc, LHITS); return c;
  }

  function update(t, camera) {
    const S = setOf(t);
    for (const k in SETS) SETS[k].visible = k === S;
    scene.fog = FOG[S] || null;
    hideAll();
    camera.updateMatrixWorld(true);
    SKY[S].position.copy(camera.position).sub(O[S]);
    const r = S === 'X' ? updX(t, camera) : S === 'N' ? updN(t, camera) : S === 'L' ? updL(t, camera) : updM(t, camera, t >= J8 ? t - DUR : undefined);
    return { subjects: [], focus: r.focus };
  }

  scene.updateMatrixWorld(true);
  const EXPO = { M: 0.95, X: 0.92, N: 1.15, L: 0.85 };
  const BLOOM = { M: [0.92, 0.3, 0.5], X: [0.75, 0.45, 0.6], N: [0.82, 0.45, 0.6], L: [0.95, 0.2, 0.4] };
  const GRADE = { M: { sat: 1.12, con: 1.08, gain: [1.0, 1.0, 1.03] }, X: { sat: 1.18, con: 1.05, gain: [1.04, 0.98, 1.0] }, N: { sat: 1.1, con: 1.06, gain: [0.95, 1.0, 1.08] }, L: { sat: 1.15, con: 1.05, gain: [1.03, 1.0, 0.96] } };
  return {
    scene, camRaw, update,
    exposure: (t) => EXPO[setOf(t)] * (t > J6 && t < J7 ? 1 - 0.85 * smooth(ramp(t, 33.9, J7)) : 1),
    bloom: (t) => BLOOM[setOf(t)], vignette: 0.26,
    title: { lines: ['WHAT IF YOU STOOD', 'ON THE MOON', 'WITHOUT A SUIT?'], hi: ['MOON', 'SUIT?'], hold: 2.0, out: 0.4 },
    cta: { lines: ['WHAT SHOULD WE', 'TRY NEXT? 👇'], t0: 49.1, t1: DUR - 0.3 },
    hilite: new Set(['MOON', 'SPACESUIT', '15', 'FIFTEEN', 'SECONDS', 'FIRST', 'COFFEE', 'BOILS', 'FREEZES', 'BLOOD', "WON'T", 'BOIL', 'PRESSURE', 'GROUND', 'HOTTER', 'BOILING', 'NIGHT', 'MINUS', '130', 'FREEZE', 'EMPTY', 'HEAT', 'SLOWLY', 'RULE', 'ONE', 'BREATHE', 'OUT', 'HOLD', 'LUNGS', 'TEAR', 'REAL', 'PROBLEM', 'NO', 'AIR', 'VACUUM', 'OXYGEN', 'FIVE', 'TEN', 'LIGHTS', 'HAPPENED', '60S', 'NASA', 'LEAK', 'CHAMBER', 'TESTER', 'AWAKE', 'MEMORY', 'SPIT', 'TONGUE', 'BUBBLING', 'PUMPED', 'FINE', 'CHECK', 'SUIT', 'BECAUSE']),
    grade: (t) => GRADE[setOf(t)],
  };
}
