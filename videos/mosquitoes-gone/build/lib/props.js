// Props for "Netflix's Master Plan": mint envelopes with a CD, CRT computers, desks and chairs, a sofa and a flat TV,
// shelves of movie cases, pine trees, city blocks with glowing windows, film-set gear, a phone, signs.
// No real logos or brand marks: every name and poster is made up.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, mulberry, std, mesh } from './core.js';

export const MINT = '#7fe0c4';
export const FONT = (px, w = 900) => `${w} ${px}px Inter`;

// text / sign texture: draw(g, w, h) on a canvas
export function texOf(w, h, draw) { const t = canvasTex(w, h, draw); t.anisotropy = 8; return t; }
export function signTex(text, { w = 1024, h = 256, bg = '#6a3fb5', fg = '#ffffff', px = 150, stroke = null, font = FONT } = {}) {
  return texOf(w, h, (g) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } else g.clearRect(0, 0, w, h);
    g.font = font(px); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (stroke) { g.lineWidth = px * 0.14; g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(text, w / 2, h / 2 + px * 0.04); }
    g.fillStyle = fg; g.fillText(text, w / 2, h / 2 + px * 0.04);
  });
}
export const glowMat = (color, k = 2) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: 0.4 });
export const basic = (o) => new THREE.MeshBasicMaterial({ toneMapped: false, ...o });

// ---------------------------------------------------------------- envelope + CD
function cdTex() {
  return texOf(256, 256, (g) => {
    const c = g.createConicGradient ? g.createConicGradient(0, 128, 128) : null;
    if (c) { ['#d8f0ff', '#ffd8f4', '#fff6c8', '#c8ffe8', '#d0d8ff', '#ffe0d0', '#d8f0ff'].forEach((k, i, a) => c.addColorStop(i / (a.length - 1), k)); g.fillStyle = c; }
    else g.fillStyle = '#e0e8f4';
    g.beginPath(); g.arc(128, 128, 127, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(128, 128, 40, 0, 7); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(128, 128, 14, 0, 7); g.fill();
  });
}
let _cdT = null;
export function makeCD(r = 0.06) {
  _cdT = _cdT || cdTex();
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshStandardMaterial({ map: _cdT, metalness: 0.85, roughness: 0.12, transparent: true, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: _cdT, emissiveIntensity: 0.12 }));
  m.castShadow = true; return m;
}
function envTex() {
  return texOf(512, 360, (g, w, h) => {
    g.fillStyle = MINT; g.fillRect(0, 0, w, h);
    const r = mulberry(5); for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '20,80,60'},${0.05 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); }
    g.strokeStyle = 'rgba(20,90,70,0.35)'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(w / 2, h * 0.52); g.lineTo(w, 0); g.stroke();
    g.fillStyle = '#ffffff'; g.fillRect(w - 110, 26, 80, 96); g.fillStyle = '#f06a4a'; g.fillRect(w - 102, 34, 64, 80);
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(w - 70, 74, 18, 0, 7); g.fill();
    g.fillStyle = 'rgba(20,60,50,0.7)'; for (let k = 0; k < 3; k++) g.fillRect(150, 210 + k * 34, 210 - k * 30, 12);
  });
}
let _envT = null;
export function makeEnvelope(withCD = true) {
  _envT = _envT || envTex();
  const g = new THREE.Group();
  const body = mesh(g, new THREE.BoxGeometry(0.22, 0.155, 0.006), [std(MINT), std(MINT), std(MINT), std(MINT), std(0xffffff, { map: _envT, roughness: 0.7 }), std('#6ccfb2', { roughness: 0.7 })]);
  let cd = null;
  if (withCD) { cd = makeCD(0.055); cd.position.set(-0.03, 0.05, -0.004); cd.rotation.y = Math.PI; g.add(cd); }
  return { g, body, cd };
}

// ---------------------------------------------------------------- office
export function makeDesk(w = 1.5, d = 0.75, color = '#c89a62') {
  const g = new THREE.Group(); const top = std(color, { roughness: 0.6 }), leg = std('#5a5a62', { metalness: 0.4, roughness: 0.5 });
  mesh(g, new THREE.BoxGeometry(w, 0.05, d), top, [0, 0.74, 0]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(g, new THREE.BoxGeometry(0.05, 0.72, 0.05), leg, [sx * (w / 2 - 0.06), 0.36, sz * (d / 2 - 0.06)]);
  mesh(g, new THREE.BoxGeometry(0.42, 0.55, d - 0.1), std(color, { roughness: 0.65 }), [w / 2 - 0.26, 0.42, 0]);
  return g;
}
export function makeChair(color = '#2a3a5a') {
  const g = new THREE.Group(); const m = std(color, { roughness: 0.8 }), k = std('#2a2a2e', { roughness: 0.5, metalness: 0.5 });
  mesh(g, new RoundedBoxGeometry(0.48, 0.08, 0.46, 2, 0.03), m, [0, 0.48, 0]);
  mesh(g, new RoundedBoxGeometry(0.46, 0.55, 0.07, 2, 0.03), m, [0, 0.82, -0.22]);
  mesh(g, new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8), k, [0, 0.26, 0]);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; const b = mesh(g, new THREE.BoxGeometry(0.04, 0.03, 0.3), k, [Math.sin(a) * 0.14, 0.05, Math.cos(a) * 0.14]); b.rotation.y = a; }
  return g;
}
export function makeCRT(screen, { beige = '#e6dcc4' } = {}) {
  const g = new THREE.Group(); const b = std(beige, { roughness: 0.55 });
  mesh(g, new RoundedBoxGeometry(0.46, 0.4, 0.42, 3, 0.04), b, [0, 0.27, -0.06]);
  mesh(g, new THREE.BoxGeometry(0.3, 0.26, 0.2), b, [0, 0.24, -0.32]);
  mesh(g, new THREE.CylinderGeometry(0.12, 0.15, 0.06, 20), b, [0, 0.03, -0.06]);
  const scr = mesh(g, new THREE.PlaneGeometry(0.36, 0.28), screen ? basic({ map: screen }) : std('#1a2a22', { roughness: 0.2 }), [0, 0.28, 0.152], { cast: false });
  mesh(g, new THREE.BoxGeometry(0.42, 0.04, 0.16), b, [0, 0.01, 0.25]); // keyboard
  return { g, scr };
}
export function makeTower(beige = '#e6dcc4') { const g = new THREE.Group(); mesh(g, new THREE.BoxGeometry(0.2, 0.44, 0.44), std(beige, { roughness: 0.55 }), [0, 0.22, 0]); mesh(g, new THREE.BoxGeometry(0.14, 0.03, 0.01), std('#5a5a5a'), [0, 0.36, 0.225]); return g; }
export function makeBin(n = 30, seed = 1) {
  // a plastic tub piled with mint envelopes
  const g = new THREE.Group(); mesh(g, new THREE.BoxGeometry(0.6, 0.3, 0.42), std('#3a6ad8', { roughness: 0.5 }), [0, 0.15, 0]);
  const r = mulberry(seed), im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.006, 0.155), std(MINT, { roughness: 0.7 }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < n; i++) { e.set((r() - 0.5) * 0.4, r() * 6, (r() - 0.5) * 0.4); M.compose(new THREE.Vector3((r() - 0.5) * 0.4, 0.31 + r() * 0.1, (r() - 0.5) * 0.25), q.setFromEuler(e), new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, M); }
  im.castShadow = true; g.add(im); return g;
}

// ---------------------------------------------------------------- home
export function makeSofa(color = '#d8643a') {
  const g = new THREE.Group(); const m = std(color, { roughness: 0.95 }), cush = std(new THREE.Color(color).offsetHSL(0, 0, 0.06), { roughness: 0.95 });
  mesh(g, new RoundedBoxGeometry(2.3, 0.42, 0.95, 3, 0.08), m, [0, 0.25, 0]);
  mesh(g, new RoundedBoxGeometry(2.3, 0.62, 0.24, 3, 0.1), m, [0, 0.66, -0.38]);
  for (const s of [-1, 1]) mesh(g, new RoundedBoxGeometry(0.24, 0.62, 0.95, 3, 0.1), m, [s * 1.1, 0.42, 0]);
  for (const x of [-0.5, 0.5]) mesh(g, new RoundedBoxGeometry(0.96, 0.16, 0.7, 3, 0.07), cush, [x, 0.5, 0.06]);
  const pil = std('#ffd23f', { roughness: 0.95 }); for (const x of [-0.8, 0.8]) { const p = mesh(g, new RoundedBoxGeometry(0.42, 0.38, 0.14, 3, 0.07), x < 0 ? pil : std('#2fb5a0', { roughness: 0.95 }), [x, 0.78, -0.18]); p.rotation.z = x * 0.15; }
  return g;
}
export function makeFlatTV(screen) {
  const g = new THREE.Group(); const k = std('#18181c', { roughness: 0.3, metalness: 0.3 });
  mesh(g, new THREE.BoxGeometry(1.5, 0.88, 0.06), k, [0, 1.12, 0]);
  const scr = mesh(g, new THREE.PlaneGeometry(1.42, 0.8), basic({ map: screen }), [0, 1.12, 0.032], { cast: false });
  mesh(g, new THREE.BoxGeometry(1.9, 0.5, 0.45), std('#8a5a3a', { roughness: 0.6 }), [0, 0.25, 0]);
  mesh(g, new THREE.BoxGeometry(0.1, 0.12, 0.1), k, [0, 0.56, 0]);
  return { g, scr };
}
export function makeLamp(shade = '#ffe6b0') {
  const g = new THREE.Group(); mesh(g, new THREE.CylinderGeometry(0.02, 0.02, 1.4, 8), std('#3a3a3a', { metalness: 0.6 }), [0, 0.7, 0]);
  mesh(g, new THREE.CylinderGeometry(0.18, 0.18, 0.03, 16), std('#3a3a3a'), [0, 0.015, 0]);
  mesh(g, new THREE.CylinderGeometry(0.16, 0.26, 0.32, 20, 1, true), new THREE.MeshStandardMaterial({ color: shade, emissive: shade, emissiveIntensity: 1.4, side: THREE.DoubleSide }), [0, 1.45, 0], { cast: false });
  return g;
}
export function makeRug(w, d, c1 = '#e8b04a', c2 = '#c0392b') {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), std(0xffffff, { roughness: 1, map: texOf(512, 512, (g, W, H) => {
    g.fillStyle = c1; g.fillRect(0, 0, W, H); g.strokeStyle = c2; g.lineWidth = 26; g.strokeRect(30, 30, W - 60, H - 60); g.lineWidth = 8; g.strokeRect(70, 70, W - 140, H - 140);
    g.fillStyle = c2; for (let i = 0; i < 5; i++) { g.save(); g.translate(W / 2, H / 2); g.rotate(i * 1.2566); g.fillRect(-12, -150, 24, 120); g.restore(); }
    const r = mulberry(3); for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(0,0,0,${0.06 * r()})`; g.fillRect(r() * W, r() * H, 2, 2); }
  }) }));
}

// ---------------------------------------------------------------- shelves of movie cases (made-up colourful spines)
export function makeShelf(w = 3, h = 2.2, seed = 1, { color = '#5a3a8a' } = {}) {
  const g = new THREE.Group(); const m = std(color, { roughness: 0.7 });
  mesh(g, new THREE.BoxGeometry(w, h, 0.05), m, [0, h / 2, -0.2]);
  for (const s of [-1, 1]) mesh(g, new THREE.BoxGeometry(0.05, h, 0.42), m, [s * w / 2, h / 2, 0]);
  const rows = 5, r = mulberry(seed), cols = ['#ff4d6d', '#ffd23f', '#3a86ff', '#8338ec', '#06d6a0', '#ff8c42', '#ef476f', '#118ab2', '#f4f1de', '#e63946'];
  const per = Math.floor((w - 0.1) / 0.105), im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.095, 0.3, 0.19), new THREE.MeshStandardMaterial({ roughness: 0.45 }), rows * per);
  const M = new THREE.Matrix4(), c = new THREE.Color(); let i = 0;
  for (let k = 0; k < rows; k++) {
    const y = 0.12 + k * (h - 0.15) / rows; mesh(g, new THREE.BoxGeometry(w, 0.03, 0.42), m, [0, y - 0.015, 0]);
    for (let j = 0; j < per; j++) { M.makeTranslation(-w / 2 + 0.1 + j * 0.105, y + 0.15, 0.04); im.setMatrixAt(i, M); im.setColorAt(i, c.set(cols[Math.floor(r() * cols.length)]).offsetHSL(0, 0, (r() - 0.5) * 0.15)); i++; }
  }
  im.castShadow = true; im.receiveShadow = true; g.add(im); return g;
}

// ---------------------------------------------------------------- pines (instanced tiers), for the Oregon town
export function pineForest(n, place, { seed = 9, scale = [5, 11] } = {}) {
  const r = mulberry(seed), g = new THREE.Group();
  const tier = new THREE.ConeGeometry(1, 1, 9, 1); const trunk = new THREE.CylinderGeometry(0.12, 0.18, 1, 6);
  const tiers = new THREE.InstancedMesh(tier, std(0xffffff, { roughness: 0.9 }), n * 4), tr = new THREE.InstancedMesh(trunk, std('#5a3a24', { roughness: 0.95 }), n);
  const M = new THREE.Matrix4(), c = new THREE.Color(), Q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const [x, z] = place(r), s = scale[0] + r() * (scale[1] - scale[0]), hue = r();
    M.compose(new THREE.Vector3(x, s * 0.15, z), Q, new THREE.Vector3(s * 0.05, s * 0.3, s * 0.05)); tr.setMatrixAt(i, M);
    for (let k = 0; k < 4; k++) {
      const y = s * (0.25 + k * 0.18), rad = s * (0.3 - k * 0.06), hh = s * 0.32;
      M.compose(new THREE.Vector3(x, y + hh / 2, z), Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6), new THREE.Vector3(rad, hh, rad)); tiers.setMatrixAt(i * 4 + k, M);
      tiers.setColorAt(i * 4 + k, c.setHSL(0.36 + hue * 0.06, 0.45, 0.17 + k * 0.035 + r() * 0.03));
    }
    Q.identity();
  }
  tiers.castShadow = tr.castShadow = true; tiers.receiveShadow = true; g.add(tiers, tr); return g;
}

// ---------------------------------------------------------------- city blocks with lit windows
export function windowTex(seed, { lit = 0.55, warm = 0.5, cols = 8, rows = 20, wall = '#2a3048' } = {}) {
  return texOf(256, 512, (g, W, H) => {
    const r = mulberry(seed); g.fillStyle = wall; g.fillRect(0, 0, W, H);
    const cw = W / cols, rh = H / rows;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const on = r() < lit, k = r();
      g.fillStyle = on ? (k < warm ? `hsl(${35 + r() * 15},90%,${62 + r() * 18}%)` : `hsl(${195 + r() * 30},90%,${60 + r() * 20}%)`) : `rgba(10,14,30,0.9)`;
      g.fillRect(x * cw + cw * 0.18, y * rh + rh * 0.2, cw * 0.64, rh * 0.6);
    }
  });
}
export function cityBlocks(n, place, { seed = 4, lit = 0.6, warm = 0.4, h = [12, 60], w = [8, 16], wall = '#2a3048' } = {}) {
  const r = mulberry(seed), g = new THREE.Group(), texs = [0, 1, 2, 3].map((k) => windowTex(seed * 10 + k, { lit, warm, wall }));
  const mats = texs.map((t) => new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.1, roughness: 0.6 }));
  for (let i = 0; i < n; i++) {
    const [x, z] = place(r), hh = h[0] + r() * (h[1] - h[0]), ww = w[0] + r() * (w[1] - w[0]), dd = w[0] + r() * (w[1] - w[0]);
    const t = mats[i % 4].map.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Math.max(1, Math.round(ww / 8)), Math.max(1, Math.round(hh / 20)));
    const m = mats[i % 4].clone(); m.map = t; m.emissiveMap = t;
    const b = new THREE.Mesh(new THREE.BoxGeometry(ww, hh, dd), [m, m, std('#1a1e2e'), std('#1a1e2e'), m, m]);
    b.position.set(x, hh / 2, z); g.add(b);
    if (r() < 0.35) { const a = mesh(g, new THREE.CylinderGeometry(0.15, 0.15, 6, 6), std('#888'), [x, hh + 3, z]); a.castShadow = false; mesh(g, new THREE.SphereGeometry(0.4, 8, 6), glowMat('#ff3a3a', 4), [x, hh + 6, z], { cast: false }); }
  }
  return g;
}

// ---------------------------------------------------------------- film set gear
export function makeFilmCamera() {
  const g = new THREE.Group(); const k = std('#1e1e22', { roughness: 0.4, metalness: 0.5 }), metal = std('#9aa0a8', { metalness: 0.8, roughness: 0.3 });
  for (let i = 0; i < 3; i++) { const l = mesh(g, new THREE.CylinderGeometry(0.02, 0.025, 1.4, 8), metal, [0, 0.66, 0]); l.rotation.set(0.32 * Math.cos(i * 2.09), 0, 0.32 * Math.sin(i * 2.09)); l.position.set(Math.sin(i * 2.09) * 0.22, 0.66, -Math.cos(i * 2.09) * 0.22); }
  mesh(g, new THREE.BoxGeometry(0.22, 0.08, 0.22), k, [0, 1.36, 0]);
  const body = new THREE.Group(); body.position.set(0, 1.5, 0); g.add(body);
  mesh(body, new RoundedBoxGeometry(0.3, 0.28, 0.55, 3, 0.03), k, [0, 0, 0]);
  mesh(body, new THREE.CylinderGeometry(0.09, 0.1, 0.26, 20).rotateX(Math.PI / 2), k, [0, 0, 0.38]);
  mesh(body, new THREE.CircleGeometry(0.075, 24), new THREE.MeshStandardMaterial({ color: '#203050', metalness: 1, roughness: 0.05 }), [0, 0, 0.512]);
  for (const z of [-0.1, 0.2]) mesh(body, new THREE.CylinderGeometry(0.16, 0.16, 0.06, 24).rotateZ(Math.PI / 2), k, [0, 0.27, z]);
  mesh(body, new THREE.BoxGeometry(0.16, 0.11, 0.02), glowMat('#4ad0ff', 1.2), [0.16, 0.05, -0.1], { cast: false });
  mesh(body, new THREE.SphereGeometry(0.018, 8, 6), glowMat('#ff2a2a', 5), [0, 0.16, 0.22], { cast: false });
  return { g, body };
}
export function makeLightStand(color = '#fff2d0', k = 6) {
  const g = new THREE.Group(); const metal = std('#3a3a40', { metalness: 0.6, roughness: 0.4 });
  mesh(g, new THREE.CylinderGeometry(0.03, 0.03, 2.3, 8), metal, [0, 1.15, 0]);
  for (let i = 0; i < 3; i++) { const l = mesh(g, new THREE.BoxGeometry(0.03, 0.03, 0.6), metal, [Math.sin(i * 2.09) * 0.25, 0.1, Math.cos(i * 2.09) * 0.25]); l.rotation.y = i * 2.09; }
  const head = new THREE.Group(); head.position.set(0, 2.4, 0); g.add(head);
  mesh(head, new THREE.CylinderGeometry(0.28, 0.22, 0.4, 20).rotateX(Math.PI / 2), metal, [0, 0, 0]);
  mesh(head, new THREE.CircleGeometry(0.25, 24), glowMat(color, k), [0, 0, 0.205], { cast: false });
  return { g, head };
}
function clapTex(top) {
  return texOf(512, 384, (g, W, H) => {
    g.fillStyle = '#18181c'; g.fillRect(0, 0, W, H);
    if (top) { for (let i = -2; i < 10; i++) { g.fillStyle = i % 2 ? '#f4f4f4' : '#18181c'; g.beginPath(); g.moveTo(i * 70, H); g.lineTo(i * 70 + 70, H); g.lineTo(i * 70 + 140, 0); g.lineTo(i * 70 + 70, 0); g.fill(); } return; }
    g.strokeStyle = '#f4f4f4'; g.lineWidth = 6; g.strokeRect(14, 14, W - 28, H - 28);
    g.beginPath(); g.moveTo(14, 140); g.lineTo(W - 14, 140); g.moveTo(14, 250); g.lineTo(W - 14, 250); g.moveTo(W / 2, 140); g.lineTo(W / 2, H - 14); g.stroke();
    g.fillStyle = '#f4f4f4'; g.font = FONT(64); g.textAlign = 'center'; g.fillText('SEASON 1', W / 2, 100);
    g.font = FONT(44); g.fillText('SCENE 1', W / 4, 210); g.fillText('TAKE 1', W * 0.75, 210); g.font = FONT(40); g.fillText('2013', W / 4, 318); g.fillText('ROLL', W * 0.75, 318);
  });
}
export function makeClapper() {
  const g = new THREE.Group();
  mesh(g, new THREE.BoxGeometry(0.3, 0.22, 0.015), [std('#18181c'), std('#18181c'), std('#18181c'), std('#18181c'), std(0xffffff, { map: clapTex(false), roughness: 0.5 }), std('#18181c')], [0, 0, 0]);
  const hinge = new THREE.Group(); hinge.position.set(-0.15, 0.125, 0); g.add(hinge);
  mesh(hinge, new THREE.BoxGeometry(0.3, 0.045, 0.016), std(0xffffff, { map: clapTex(true), roughness: 0.5 }), [0.15, 0.022, 0]);
  mesh(g, new THREE.BoxGeometry(0.3, 0.035, 0.016), std(0xffffff, { map: clapTex(true), roughness: 0.5 }), [0, 0.12, 0]);
  return { g, hinge };
}

// ---------------------------------------------------------------- phone
export function makePhone(screen) {
  const g = new THREE.Group();
  mesh(g, new RoundedBoxGeometry(0.075, 0.155, 0.009, 3, 0.008), std('#1a1a20', { roughness: 0.25, metalness: 0.5 }), [0, 0, 0]);
  const scr = mesh(g, new THREE.PlaneGeometry(0.068, 0.145), basic({ map: screen }), [0, 0, 0.0047], { cast: false });
  return { g, scr };
}
