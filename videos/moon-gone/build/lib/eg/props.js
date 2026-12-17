// Props and landmarks for the long video. All generic, our own models: no logos, markings, flags or brands.
import * as THREE from 'three';
import { v3, clamp, mesh, std, mulberry, canvasTex, noiseTex, smooth } from '../core.js';
import { surfaceMaps, concreteMaps, surfaceMat, latticeTower } from '../realworld.js';
import { fbm } from '../real.js';
import { mergeGeos } from '../city.js';

const metal = (c, r = 0.35, m = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
export const glow = (c, k = 3) => new THREE.MeshStandardMaterial({ color: '#000', emissive: c, emissiveIntensity: k, roughness: 0.4 });
const txt = (w, h, bg, lines) => canvasTex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [s, y, px, c] of lines) { g.fillStyle = c; g.font = `900 ${px}px Inter`; g.fillText(s, w / 2, y * h); } });

// ---------------------------------------------------------------- the remote (in your right hand)
export function makeRemote() {
  const g = new THREE.Group();
  mesh(g, new THREE.BoxGeometry(0.048, 0.022, 0.19), new THREE.MeshPhysicalMaterial({ color: '#1a1b1e', roughness: 0.45, clearcoat: 0.4 }), [0, 0, 0]);
  const btn = new THREE.MeshStandardMaterial({ color: '#3a3c40', roughness: 0.5 });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) mesh(g, new THREE.CylinderGeometry(0.006, 0.006, 0.006, 10), btn, [(j - 1) * 0.013, 0.012, -0.055 + i * 0.016], { cast: false });
  const ff = new THREE.MeshStandardMaterial({ color: '#d02a2a', emissive: '#ff3020', emissiveIntensity: 0.4, roughness: 0.4 });
  const big = mesh(g, new THREE.CylinderGeometry(0.011, 0.011, 0.008, 16), ff, [0, 0.013, 0.045], { cast: false });
  g.userData.press = (k) => { big.position.y = 0.013 - 0.004 * k; ff.emissiveIntensity = 0.4 + 3 * k; };
  return g;
}

// ---------------------------------------------------------------- the airliner (plain white, no logos)
export function makeAirliner() {
  const g = new THREE.Group();
  const white = new THREE.MeshPhysicalMaterial({ color: '#eef0f2', roughness: 0.22, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.2 });   // glossy airliner paint
  const grey = metal('#9aa0a8', 0.35, 0.7);
  const fus = new THREE.LatheGeometry([[0, -19], [1.0, -18.4], [1.75, -16], [1.95, -12], [1.95, 10], [1.6, 14.5], [0.9, 17.5], [0.15, 19]].map(([r, y]) => new THREE.Vector2(r, y)), 32).rotateX(Math.PI / 2);
  mesh(g, fus, white);
  const wing = (s) => { const sh = new THREE.Shape(); sh.moveTo(0, 2.5); sh.lineTo(s * 17, -3.5); sh.lineTo(s * 17, -5); sh.lineTo(0, -4.5); sh.closePath(); const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.35, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.1 }).rotateX(Math.PI / 2); return geo; };
  for (const s of [-1, 1]) { const w = mesh(g, wing(s), white, [0, -0.6, 0]); w.rotation.z = s * 0.06; const eng = mesh(g, new THREE.CylinderGeometry(0.95, 0.8, 4.2, 24, 1, true).rotateX(Math.PI / 2), grey, [s * 6.2, -1.6, 1.4]); eng.material.side = THREE.DoubleSide; mesh(g, new THREE.CircleGeometry(0.85, 24), std('#202226'), [s * 6.2, -1.6, 3.4]); }
  const fin = new THREE.Shape(); fin.moveTo(0, 0); fin.lineTo(-5, 0); fin.lineTo(-7.5, 7); fin.lineTo(-5.6, 7); fin.closePath();
  mesh(g, new THREE.ExtrudeGeometry(fin, { depth: 0.25, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(0.12, 1.2, -11.5), white);
  for (const s of [-1, 1]) { const ts = new THREE.Shape(); ts.moveTo(0, 0); ts.lineTo(s * 6, -2.5); ts.lineTo(s * 6, -3.6); ts.lineTo(0, -3.2); mesh(g, new THREE.ExtrudeGeometry(ts, { depth: 0.18, bevelEnabled: false }).rotateX(Math.PI / 2), white, [0, 0.6, -14.6]); }
  const win = std('#1c2230', { roughness: 0.1, metalness: 0.4 });
  for (let i = 0; i < 34; i++) for (const s of [-1, 1]) mesh(g, new THREE.BoxGeometry(0.02, 0.24, 0.17), win, [s * 1.94, 0.45, -11 + i * 0.62], { cast: false });
  mesh(g, new THREE.BoxGeometry(1.6, 0.42, 0.5), win, [0, 0.75, 16.6], { cast: false });
  return g;
}

// a sea of clouds: big soft billboards around the plane (sprites with a canvas puff)
export function cloudSea(parent, { n = 140, R = 600, y = -60, seed = 3 } = {}) {
  const r = mulberry(seed);
  const tex = canvasTex(256, 256, (g, w, h) => { for (let i = 0; i < 40; i++) { const x = w / 2 + (r() - 0.5) * w * 0.55, yy = h / 2 + (r() - 0.5) * h * 0.3, rr = 30 + r() * 55; const gr = g.createRadialGradient(x, yy, 0, x, yy, rr); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } });
  const mats = [new THREE.SpriteMaterial({ map: tex, color: '#ffffff', depthWrite: false, fog: false }), new THREE.SpriteMaterial({ map: tex, color: '#f4f7fb', depthWrite: false })];
  const g = new THREE.Group(); parent.add(g);
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(mats[i % 2]); const a = r() * 6.28, d = 20 + r() * R; s.position.set(Math.cos(a) * d, y + (r() - 0.5) * 12, Math.sin(a) * d); s.scale.set(60 + r() * 90, 22 + r() * 26, 1); s.userData.noOcclude = true; s.userData.noDepth = true; g.add(s); }
  // the cloud floor: billowing cloud tops (bright lumps, blue-grey hollows), lit by the sun and the sky
  const N = 512, H = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = fbm(i / 48, j / 48, 5, 91);
  const ctex = canvasTex(N, N, (c) => { const img = c.createImageData(N, N); for (let k = 0; k < N * N; k++) { const h = Math.min(1, Math.max(0, (H[k] - 0.3) * 2.2)), sh = H[k] - H[Math.max(0, k - N - 1)]; const v = 0.72 + 0.28 * h + sh * 2.5; img.data[k * 4] = 255 * Math.min(1, v * 0.97); img.data[k * 4 + 1] = 255 * Math.min(1, v * 0.985); img.data[k * 4 + 2] = 255 * Math.min(1, v * 1.02); img.data[k * 4 + 3] = 255; } c.putImageData(img, 0, 0); }, { srgb: true });
  ctex.wrapS = ctex.wrapT = THREE.MirroredRepeatWrapping; ctex.repeat.set(50, 50);   // mirrored: no tile seams
  const floor = mesh(g, new THREE.PlaneGeometry(17000, 17000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ffffff', map: ctex, roughness: 1, emissive: '#7a8698', emissiveMap: ctex, emissiveIntensity: 0.35 }), [0, y - 6, 0], { cast: false });
  floor.userData.noOcclude = true;
  return g;
}

// ---------------------------------------------------------------- the control room (generic grid control)
export function makeControlRoom() {
  const g = new THREE.Group();
  const floor = mesh(g, new THREE.PlaneGeometry(16, 12).rotateX(-Math.PI / 2), surfaceMat(concreteMaps(4, false), { color: '#6a6e74' }), [0, 0, 0]); floor.userData.ground = true;
  const wallM = std('#c8ccd0', { roughness: 0.8 });
  mesh(g, new THREE.BoxGeometry(16, 4.2, 0.2), wallM, [0, 2.1, -4]); mesh(g, new THREE.BoxGeometry(0.2, 4.2, 12), wallM, [-8, 2.1, 2]); mesh(g, new THREE.BoxGeometry(0.2, 4.2, 12), wallM, [8, 2.1, 2]);
  mesh(g, new THREE.BoxGeometry(16, 0.2, 12), std('#e8eaec'), [0, 4.2, 2], { cast: false });
  // the screen wall: a grid map with lines that go red
  const scr = [];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 288; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
    mesh(g, new THREE.PlaneGeometry(2.3, 1.29), m, [-5 + i * 2.5, 1.55 + j * 1.4, -3.88], { cast: false });
    scr.push({ c, tex, i, j, seed: i * 7 + j });
  }
  // desks + chairs (empty)
  const desk = std('#3a3e44', { roughness: 0.6 }), chairM = std('#1e2226', { roughness: 0.7 });
  for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) {
    const x = -4.5 + i * 3, z = 0.2 + k * 2.6;
    mesh(g, new THREE.BoxGeometry(2.4, 0.08, 0.9), desk, [x, 0.76, z]); mesh(g, new THREE.BoxGeometry(2.3, 0.7, 0.06), desk, [x, 0.38, z - 0.4]);
    for (const s of [-0.6, 0.6]) { mesh(g, new THREE.BoxGeometry(0.55, 0.34, 0.03), std('#0e1014', { roughness: 0.2 }), [x + s, 1.0, z - 0.2]); }
    const ch = new THREE.Group(); ch.position.set(x + (i % 2 ? 0.3 : -0.4), 0, z + 0.85); ch.rotation.y = (i * 0.7 + k) % 1.2 - 0.6; g.add(ch);
    mesh(ch, new THREE.BoxGeometry(0.5, 0.08, 0.5), chairM, [0, 0.48, 0]); mesh(ch, new THREE.BoxGeometry(0.5, 0.6, 0.06), chairM, [0, 0.8, 0.24]); mesh(ch, new THREE.CylinderGeometry(0.03, 0.03, 0.44, 8), metal('#8a8e94'), [0, 0.24, 0]);
  }
  const alarm = glow('#ff2a1a', 0); for (const x of [-7.6, 7.6]) mesh(g, new THREE.SphereGeometry(0.12, 16, 10), alarm, [x, 3.6, -3.8], { cast: false });
  const lamp = new THREE.PointLight('#ff3020', 0, 14, 1.5); lamp.position.set(0, 3.4, -2); g.add(lamp);
  // k: 0 normal .. 1 tripped (lines go red one by one, "TRIP" on the big screen)
  g.userData.update = (t, k) => {
    // real control-room displays (CGI look): a one-line grid diagram, a frequency trend, a load map and a feeder table;
    // as k rises, lines trip red one by one and the frequency falls away from 50 Hz
    for (const s of scr) {
      const x = s.c.getContext('2d'), r = mulberry(s.seed), W = 512, H = 288;
      x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#081019'; x.fillRect(0, 0, W, H);
      const big = s.i === 2 && s.j === 1, type = big ? 'big' : ['diagram', 'trend', 'map', 'table'][(s.i + s.j * 3) % 4];
      const title = { diagram: 'TRANSMISSION  ·  NORTH', trend: 'SYSTEM FREQUENCY', map: 'REGIONAL LOAD', table: 'FEEDERS', big: 'GRID STATUS' }[type];
      x.fillStyle = '#12304a'; x.fillRect(0, 0, W, 30); x.fillStyle = '#cfe2f2'; x.font = '700 17px Inter'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(title, 12, 16);
      x.textAlign = 'right'; x.fillStyle = '#7fa0b8'; x.fillText(`${String(Math.floor(9 + t / 60) % 24).padStart(2, '0')}:${String(Math.floor(t) % 60).padStart(2, '0')}`, W - 12, 16);
      const hz = 50 - 2.5 * k * (1 + s.i % 3) * 0.6 + 0.012 * Math.sin(t * 1.7 + s.seed);
      if (type === 'big' && k > 0.55) { x.fillStyle = Math.sin(t * 8) > -0.2 ? '#ff2a1a' : '#5a0a08'; x.font = '900 150px Inter'; x.textAlign = 'center'; x.fillText('TRIP', W / 2, 160); x.font = '700 22px Inter'; x.fillStyle = '#ffb0a8'; x.fillText(`${hz.toFixed(2)} Hz  ·  LOAD SHED`, W / 2, 252); }
      else if (type === 'diagram' || type === 'big') {
        const nodes = []; for (let n = 0; n < 9; n++) nodes.push([40 + (n % 3) * 210 + r() * 40, 70 + Math.floor(n / 3) * 70 + r() * 20]);
        const edges = [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [0, 3], [3, 6], [1, 4], [4, 7], [2, 5], [5, 8]];
        edges.forEach(([a2, b2], e) => { const red = (e * 0.137 + s.seed * 0.05) % 1 < k * 1.1; x.strokeStyle = red ? '#ff3a2a' : '#38d88a'; x.lineWidth = 4; x.beginPath(); x.moveTo(nodes[a2][0], nodes[a2][1]); x.lineTo(nodes[b2][0], nodes[a2][1]); x.lineTo(nodes[b2][0], nodes[b2][1]); x.stroke(); });
        nodes.forEach(([nx, ny], n) => { x.fillStyle = '#0e2234'; x.fillRect(nx - 14, ny - 10, 28, 20); x.strokeStyle = '#9ac8e8'; x.lineWidth = 2; x.strokeRect(nx - 14, ny - 10, 28, 20); x.fillStyle = '#9ac8e8'; x.font = '600 11px Inter'; x.textAlign = 'center'; x.fillText(`S${s.seed % 9 + n + 1}`, nx, ny + 22); });
      } else if (type === 'trend') {
        x.strokeStyle = '#1e3448'; x.lineWidth = 1; for (let gx = 0; gx <= 8; gx++) { x.beginPath(); x.moveTo(40 + gx * 58, 40); x.lineTo(40 + gx * 58, 260); x.stroke(); } for (let gy = 0; gy <= 4; gy++) { x.beginPath(); x.moveTo(40, 40 + gy * 55); x.lineTo(504, 40 + gy * 55); x.stroke(); }
        x.fillStyle = '#7fa0b8'; x.font = '600 12px Inter'; x.textAlign = 'right'; ['50.5', '50.0', '49.5', '49.0', '48.5'].forEach((l, gy) => x.fillText(l, 36, 40 + gy * 55));
        x.strokeStyle = k > 0.3 ? '#ffb02a' : '#4ad0ff'; x.lineWidth = 3; x.beginPath();
        for (let q = 0; q <= 120; q++) { const u = q / 120, f = 50 + 0.03 * Math.sin(u * 40 + t * 2 + s.seed) - (u > 0.6 ? (u - 0.6) / 0.4 * (50 - hz) : 0); const py = 40 + (50.5 - f) / 2 * 220; q ? x.lineTo(40 + u * 464, py) : x.moveTo(40, py); } x.stroke();
        x.fillStyle = k > 0.3 ? '#ffb02a' : '#4ad0ff'; x.font = '800 26px Inter'; x.textAlign = 'right'; x.fillText(`${hz.toFixed(2)} Hz`, 500, 60);
      } else if (type === 'map') {
        for (let q = 0; q < 14; q++) { const cx2 = 30 + (q % 5) * 98 + r() * 20, cy2 = 50 + Math.floor(q / 5) * 78 + r() * 14, red = (q * 0.173 + s.seed * 0.07) % 1 < k; x.fillStyle = red ? 'rgba(255,58,42,0.75)' : `rgba(56,216,138,${0.35 + r() * 0.4})`; x.beginPath(); x.moveTo(cx2, cy2); for (let v = 1; v < 7; v++) { const a3 = v / 6 * 6.283, rr = 34 + r() * 16; x.lineTo(cx2 + 40 + Math.cos(a3) * rr, cy2 + 28 + Math.sin(a3) * rr * 0.7); } x.closePath(); x.fill(); x.strokeStyle = '#0a1a28'; x.lineWidth = 2; x.stroke(); }
      } else {
        x.font = '600 14px Inter'; for (let q = 0; q < 8; q++) { const y2 = 48 + q * 29, load = 0.35 + r() * 0.5, red = (q * 0.19 + s.seed * 0.03) % 1 < k; x.fillStyle = '#9ac8e8'; x.textAlign = 'left'; x.fillText(`F-${100 + s.seed * 8 + q}`, 12, y2 + 9); x.fillStyle = '#132636'; x.fillRect(90, y2, 330, 16); x.fillStyle = red ? '#ff3a2a' : load > 0.75 ? '#ffb02a' : '#38d88a'; x.fillRect(90, y2, 330 * (red ? 1 : load), 16); x.textAlign = 'right'; x.fillStyle = red ? '#ff7a6a' : '#cfe2f2'; x.fillText(red ? 'OPEN' : `${Math.round(load * 100)}%`, 500, y2 + 9); }
      }
      s.tex.needsUpdate = true;
    }
    const a = k > 0.2 ? (Math.sin(t * 9) > 0 ? 1 : 0.1) : 0; alarm.emissiveIntensity = 6 * a; lamp.intensity = 6 * a;
  };
  return g;
}

// ---------------------------------------------------------------- terrain helpers
export function valleyHeight(x, z) { const v = Math.min(1, Math.abs(x) / 70); return 46 * Math.pow(v, 1.6) + (fbm(x * 0.02, z * 0.02, 4, 9) - 0.5) * 16 * v + (fbm(x * 0.15, z * 0.15, 3, 10) - 0.5) * 1.5; }
export function makeHeightField(fn, { size = 600, seg = 200, maps, rep = 60, cx = 0, cz = 0 } = {}) {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2);
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, fn(p.getX(i) + cx, p.getZ(i) + cz));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, surfaceMat(maps || rockGrass(rep))); m.receiveShadow = true; m.position.set(cx, 0, cz); m.userData.ground = true;
  return m;
}
let _rg = null;
export function rockGrass(rep = 60) { return _rg || (_rg = surfaceMaps({ N: 512, rep, seed: 61, strength: 3, height: (x, y) => fbm(x / 30, y / 30, 5, 61), palette: (h, n) => (h > 0.55 ? [92 + 50 * n, 88 + 44 * n, 80 + 40 * n] : [62 + 30 * n, 82 + 36 * n, 40 + 20 * n]), rough: () => 0.92 })); }
export function makeWater({ w = 400, d = 400, color = '#2a4a58', rough = 0.08, flow = [0, 0] } = {}) {
  const N = surfaceMaps({ N: 256, rep: 30, seed: 77, strength: 2, height: (x, y) => fbm(x / 14, y / 9, 4, 77), palette: () => [255, 255, 255], rough: () => 0.1 });
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, normalMap: N.normalMap, normalScale: new THREE.Vector2(0.6, 0.6), clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.94 });
  const wm = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); wm.receiveShadow = true;
  wm.userData.flow = (t) => { N.normalMap.offset.set(flow[0] * t, flow[1] * t); };
  wm.userData.noOcclude = true;
  return wm;
}

// ---------------------------------------------------------------- the dam: a curved concrete wall, spillway water, turbine hall
export function makeDam() {
  const g = new THREE.Group();
  const conc = surfaceMat(concreteMaps(8, false), { color: '#b8b4aa' });
  const shape = new THREE.Shape(); shape.moveTo(-4, 0); shape.lineTo(4, 0); shape.lineTo(2, 60); shape.lineTo(-2, 60); shape.closePath();
  const arc = new THREE.Group(); g.add(arc);
  for (let i = 0; i < 24; i++) { const a = (i / 23 - 0.5) * 1.6; const blk = mesh(arc, new THREE.ExtrudeGeometry(shape, { depth: 7.4, bevelEnabled: false }).translate(0, 0, -3.7).rotateY(Math.PI / 2), conc, [Math.sin(a) * 110, -14, 110 - Math.cos(a) * 110]); blk.rotation.y = a; }
  // spillway sheet: animated falling water (scrolling streak texture)
  const tex = canvasTex(128, 512, (x, w, h) => { const r = mulberry(4); x.fillStyle = '#cfe0e8'; x.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '120,150,165'},${0.3 + r() * 0.5})`; x.fillRect(r() * w, r() * h, 1 + r() * 3, 20 + r() * 80); } }, { repeat: [6, 2] });
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(30, 62, 1, 20), new THREE.MeshStandardMaterial({ map: tex, transparent: true, opacity: 0.92, roughness: 0.3, emissive: '#405a66', emissiveIntensity: 0.25 }));
  { const p = fall.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, 4 + (31 - y) * 0.06 + Math.pow((31 - y) / 62, 2) * 6); } }
  fall.position.set(0, 15, 3.5); g.add(fall); fall.userData.noOcclude = true;
  const hall = new THREE.Group(); hall.position.set(0, -14, 20); g.add(hall);
  mesh(hall, new THREE.BoxGeometry(46, 9, 12), conc, [0, 4.5, 0]);
  const winM = glow('#ffd9a0', 2.2); for (let i = 0; i < 10; i++) mesh(hall, new THREE.PlaneGeometry(2.6, 3), winM, [-20 + i * 4.4, 5, 6.02], { cast: false });
  g.userData.update = (t) => { tex.offset.y = -t * 1.6; };
  return g;
}

// ---------------------------------------------------------------- the nuclear plant: a hyperbolic cooling tower (no markings) + a reactor dome
export function makeCoolingTower(h = 120) {
  const pts = []; for (let i = 0; i <= 24; i++) { const y = i / 24; const r = 0.5 * h * (0.42 + 0.45 * Math.pow(Math.abs(y - 0.72) / 0.72, 1.6) * (y < 0.72 ? 1 : 0.35)); pts.push(new THREE.Vector2(r, y * h)); }
  const m = surfaceMat(concreteMaps(3, false), { color: '#c8c6c0', side: THREE.DoubleSide });
  const g = new THREE.Group(); mesh(g, new THREE.LatheGeometry(pts, 64), m);
  return g;
}

// ---------------------------------------------------------------- the spent-fuel pool room: blue glow, racks, a diesel generator
export function makePoolRoom() {
  const g = new THREE.Group();
  const conc = surfaceMat(concreteMaps(5, false), { color: '#a8aaa8' });
  const fl = mesh(g, new THREE.PlaneGeometry(30, 24).rotateX(-Math.PI / 2), surfaceMat(concreteMaps(6, false), { color: '#8a8e8a' }), [0, 0, 0]); fl.userData.ground = true;
  mesh(g, new THREE.BoxGeometry(30, 12, 0.4), conc, [0, 6, -9]); mesh(g, new THREE.BoxGeometry(0.4, 12, 24), conc, [-15, 6, 3]); mesh(g, new THREE.BoxGeometry(0.4, 12, 24), conc, [15, 6, 3]);
  // the pool: a deep blue box sunk below the floor, glowing (Cherenkov-blue)
  mesh(g, new THREE.BoxGeometry(12, 0.3, 8), std('#5a5e60', { roughness: 0.6 }), [0, 0.15, -2]);   // rim (hollow look from inside rack glow)
  const rack = glow('#4aa0ff', 1.6);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) mesh(g, new THREE.BoxGeometry(1.1, 0.05, 1.1), rack, [-4.6 + i * 1.32, -3.2, -4.6 + j * 1.32], { cast: false });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 7.6).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#3a90ff', emissive: '#1a60ff', emissiveIntensity: 0.9, roughness: 0.05, transparent: true, opacity: 0.55, clearcoat: 1 }));
  water.position.set(0, 0.1, -2); g.add(water); water.userData.noOcclude = true;
  const blue = new THREE.PointLight('#4a9aff', 18, 18, 1.4); blue.position.set(0, 1.5, -2); g.add(blue);
  // the generator: a yellow-grey diesel box with exhaust and a fuel gauge
  const gen = new THREE.Group(); gen.position.set(8.5, 0, 4); gen.rotation.y = -0.6; g.add(gen);
  mesh(gen, new THREE.BoxGeometry(3.2, 1.8, 1.5), std('#c8a838', { roughness: 0.5, metalness: 0.3 }), [0, 0.9, 0]);
  mesh(gen, new THREE.CylinderGeometry(0.09, 0.09, 1.0, 12), metal('#4a4a4a'), [1.2, 2.2, 0]);
  const gaugeC = document.createElement('canvas'); gaugeC.width = 128; gaugeC.height = 128; const gt = new THREE.CanvasTexture(gaugeC); gt.colorSpace = THREE.SRGBColorSpace;
  mesh(gen, new THREE.CircleGeometry(0.28, 32), new THREE.MeshBasicMaterial({ map: gt }), [-0.6, 1.15, 0.76], { cast: false });
  // the warning sign (the generic trefoil, no text)
  const sign = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#ffd21a'; x.beginPath(); x.moveTo(w / 2, 8); x.lineTo(w - 8, h - 20); x.lineTo(8, h - 20); x.closePath(); x.fill(); x.lineWidth = 10; x.strokeStyle = '#111'; x.stroke(); x.fillStyle = '#111'; x.translate(w / 2, h * 0.6); for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 50, k * 2.094 - 1.57 - 0.52, k * 2.094 - 1.57 + 0.52); x.closePath(); x.fill(); } x.fillStyle = '#ffd21a'; x.beginPath(); x.arc(0, 0, 13, 0, 7); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(0, 0, 9, 0, 7); x.fill(); });
  mesh(g, new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshStandardMaterial({ map: sign, transparent: true, roughness: 0.6 }), [-5, 3.2, -8.78], { cast: false });
  // steam wisps over the pool
  const st = canvasTex(128, 128, (x, w, h) => { const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(230,240,255,0.6)'); gr.addColorStop(1, 'rgba(230,240,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
  const wisps = []; const r = mulberry(9);
  for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, transparent: true, opacity: 0, depthWrite: false })); s.userData = { noOcclude: true, noDepth: true, x: (r() - 0.5) * 10, z: -2 + (r() - 0.5) * 6, ph: r() }; g.add(s); wisps.push(s); }
  // fuel 1..0, run 0/1 (the generator shakes while running), steam 0..1
  g.userData.update = (t, { fuel = 1, run = 1, steam = 0 }) => {
    gen.position.y = run * 0.006 * Math.sin(t * 90);
    const x = gaugeC.getContext('2d'); x.fillStyle = '#f4f2ea'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.strokeStyle = '#111'; x.lineWidth = 4; x.stroke();
    x.fillStyle = '#d02a2a'; x.font = '900 22px Inter'; x.fillText('E', 18, 92); x.fillStyle = '#111'; x.fillText('F', 96, 92);
    const a = Math.PI * (1.15 - 0.7 * fuel + 0.0); x.strokeStyle = '#c01a1a'; x.lineWidth = 5; x.beginPath(); x.moveTo(64, 70); x.lineTo(64 + Math.cos(a + Math.PI) * -46 * -1, 70 - Math.sin(a) * 46); x.stroke(); gt.needsUpdate = true;
    for (const s of wisps) { const u = (t * 0.12 + s.userData.ph) % 1; s.position.set(s.userData.x + Math.sin(t * 0.5 + s.userData.ph * 9) * 0.4, 0.3 + u * 4, s.userData.z); s.scale.setScalar(1 + u * 2.5); s.material.opacity = steam * 0.45 * Math.sin(u * Math.PI); }
  };
  return g;
}
