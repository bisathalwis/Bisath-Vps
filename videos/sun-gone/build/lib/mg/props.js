// Props for "What If the Moon Disappeared Tomorrow?" (moon-gone). Generic, made-up shapes only: no logos, brands or
// real likenesses. Everything animated is a pure function of its inputs (no random per frame: house rule, no flicker).
import * as THREE from 'three';
import { v3, clamp, smooth, mesh, std, mulberry, canvasTex, noiseTex } from '../core.js';
import { fbm } from '../real.js';

// ---------------------------------------------------------------- the Moon: grey highlands, dark maria, crater rings
let _moonTex = null;
export function moonTex() {
  if (_moonTex) return _moonTex;
  _moonTex = canvasTex(1024, 512, (g, w, h) => {
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const lat = (y / h - 0.5) * Math.PI, lon = (x / w) * Math.PI * 2;
      const px = Math.cos(lat) * Math.cos(lon), py = Math.sin(lat), pz = Math.cos(lat) * Math.sin(lon);
      const mare = clamp((fbm(px * 1.6 + 3, pz * 1.6 + py * 1.1 + 3, 5, 41) - 0.52) * 6, 0, 1);
      const n = fbm(px * 9 + 1, pz * 9 + py * 7, 4, 42);
      const v = 178 + 40 * n - 78 * mare;
      const i = (y * w + x) * 4; img.data[i] = v; img.data[i + 1] = v * 0.985; img.data[i + 2] = v * 0.96; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const r = mulberry(43);
    for (let k = 0; k < 260; k++) {   // craters: a dark floor and a bright rim
      const cx = r() * w, cy = h * 0.08 + r() * h * 0.84, rad = 2 + Math.pow(r(), 3) * 26;
      g.fillStyle = 'rgba(60,60,64,0.22)'; g.beginPath(); g.ellipse(cx, cy, rad, rad * 0.9, 0, 0, 6.29); g.fill();
      g.strokeStyle = 'rgba(245,245,240,0.32)'; g.lineWidth = Math.max(1, rad * 0.18); g.beginPath(); g.ellipse(cx + rad * 0.12, cy - rad * 0.1, rad, rad * 0.9, 0, 0.6, 3.6); g.stroke();
    }
  });
  return _moonTex;
}
// the Moon as a body in space (lit by the scene's key light) or as a glowing disc in a night sky (emissive)
export function makeMoonBall(R = 1, { glow = 0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ map: moonTex(), roughness: 1, metalness: 0, emissive: '#ffffff', emissiveMap: moonTex(), emissiveIntensity: glow, transparent: true });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 40), m); ball.userData.noOcclude = true; ball.castShadow = false;
  return ball;
}
// a soft round halo sprite (moonglow, sun glow): its opacity is set by the caller and changes smoothly
export function haloSprite(c0 = 'rgba(235,240,255,0.55)', c1 = 'rgba(235,240,255,0)') {
  const tex = canvasTex(256, 256, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, c0); g.addColorStop(0.35, c0.replace(/[\d.]+\)$/, '0.18)')); g.addColorStop(1, c1); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.userData.noOcclude = true; s.userData.noDepth = true;
  return s;
}

// ---------------------------------------------------------------- small animals
const shell = () => new THREE.MeshPhysicalMaterial({ color: '#3a3226', roughness: 0.45, clearcoat: 0.5, map: noiseTex('#3a3226', 0.14, 4, 128, 20) });
// a sea-turtle hatchling (about 5 cm): shell, head, four flippers. crawl(phase) paddles the flippers
export function makeHatchling() {
  const g = new THREE.Group(); const m = shell(), skin = std('#2a2620', { roughness: 0.7 });
  const body = mesh(g, new THREE.SphereGeometry(0.025, 16, 10), m, [0, 0.012, 0]); body.scale.set(0.85, 0.42, 1.1);
  mesh(g, new THREE.SphereGeometry(0.009, 10, 8), skin, [0, 0.012, 0.03]);
  const fl = []; for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const f = new THREE.Group(); f.position.set(sx * 0.02, 0.008, sz * 0.012); g.add(f); const p = mesh(f, new THREE.BoxGeometry(sz > 0 ? 0.03 : 0.016, 0.003, 0.012), skin, [sx * (sz > 0 ? 0.015 : 0.008), 0, 0]); p.castShadow = false; fl.push([f, sx, sz]); }
  g.userData.crawl = (ph) => { for (const [f, sx, sz] of fl) f.rotation.y = sx * (0.5 * Math.sin(ph * Math.PI * 2 + (sz > 0 ? 0 : Math.PI))); };
  return g;
}
// a shore crab (about 8 cm wide)
export function makeCrab() {
  const g = new THREE.Group(); const m = new THREE.MeshPhysicalMaterial({ color: '#b0482a', roughness: 0.4, clearcoat: 0.6 });
  const b = mesh(g, new THREE.SphereGeometry(0.04, 18, 12), m, [0, 0.03, 0]); b.scale.set(1.2, 0.45, 0.9);
  const legs = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) { const L = new THREE.Group(); L.position.set(s * 0.04, 0.03, -0.018 + i * 0.018); g.add(L); mesh(L, new THREE.CylinderGeometry(0.004, 0.003, 0.05, 6), m, [s * 0.02, -0.012, 0]).rotation.z = s * 1.0; legs.push([L, s, i]); }
    const claw = mesh(g, new THREE.SphereGeometry(0.016, 12, 8), m, [s * 0.04, 0.035, 0.045]); claw.scale.set(0.9, 0.7, 1.3);
  }
  for (const s of [-1, 1]) mesh(g, new THREE.SphereGeometry(0.005, 8, 6), std('#101010'), [s * 0.012, 0.05, 0.03]);
  g.userData.walk = (ph) => { for (const [L, s, i] of legs) L.rotation.x = 0.35 * Math.sin(ph * 6.28 + i * 2 + (s > 0 ? Math.PI : 0)); };
  return g;
}
// a shorebird (an oystercatcher-like wader: black and white, long orange beak, pink legs)
export function makeShorebird() {
  const g = new THREE.Group(); const blk = std('#1a1a1c', { roughness: 0.6 }), wht = std('#f2f0ea', { roughness: 0.7 }), org = std('#e06a1a', { roughness: 0.4 }), pnk = std('#d8908a');
  const body = new THREE.Group(); body.position.y = 0.2; g.add(body);
  mesh(body, new THREE.SphereGeometry(0.1, 18, 12), blk, [0, 0, 0]).scale.set(0.75, 0.7, 1.35);
  mesh(body, new THREE.SphereGeometry(0.09, 18, 12), wht, [0, -0.03, 0.01]).scale.set(0.7, 0.6, 1.2);
  const head = new THREE.Group(); head.position.set(0, 0.08, 0.12); body.add(head);
  mesh(head, new THREE.SphereGeometry(0.045, 14, 10), blk, [0, 0, 0]);
  mesh(head, new THREE.CylinderGeometry(0.006, 0.01, 0.12, 8), org, [0, -0.01, 0.07]).rotation.x = 1.45;
  const legs = []; for (const s of [-1, 1]) { const L = new THREE.Group(); L.position.set(s * 0.03, 0.2, 0); g.add(L); mesh(L, new THREE.CylinderGeometry(0.006, 0.005, 0.2, 6), pnk, [0, -0.1, 0]); legs.push(L); }
  g.userData.step = (ph, peck = 0) => { legs.forEach((L, i) => { L.rotation.x = 0.4 * Math.sin(ph * 6.28 + i * Math.PI); }); head.rotation.x = peck * 1.1; body.rotation.x = peck * 0.35; };
  return g;
}
// an owl on a branch: round body, big eyes (the head can turn)
export function makeOwl() {
  const g = new THREE.Group(); const fe = new THREE.MeshPhysicalMaterial({ color: '#8a6a48', roughness: 0.9, sheen: 0.7, sheenColor: new THREE.Color('#c8a880'), map: noiseTex('#8a6a48', 0.2, 6, 128, 30) });
  mesh(g, new THREE.SphereGeometry(0.16, 20, 14), fe, [0, 0.17, 0]).scale.set(0.9, 1.15, 0.85);
  const head = new THREE.Group(); head.position.set(0, 0.38, 0); g.add(head);
  mesh(head, new THREE.SphereGeometry(0.12, 20, 14), fe, [0, 0, 0]).scale.set(1.15, 0.95, 0.9);
  const disc = std('#d8c0a0', { roughness: 0.9 }), eye = new THREE.MeshPhysicalMaterial({ color: '#f2b818', emissive: '#4a3000', emissiveIntensity: 0.6, roughness: 0.1, clearcoat: 1 }), pup = std('#050505', { roughness: 0.1 });
  for (const s of [-1, 1]) { mesh(head, new THREE.CircleGeometry(0.055, 20), disc, [s * 0.05, 0.0, 0.103]); mesh(head, new THREE.SphereGeometry(0.03, 16, 12), eye, [s * 0.05, 0.005, 0.1]); mesh(head, new THREE.SphereGeometry(0.016, 12, 8), pup, [s * 0.05, 0.005, 0.124]); mesh(head, new THREE.ConeGeometry(0.025, 0.07, 8), fe, [s * 0.08, 0.11, -0.01]).rotation.z = -s * 0.3; }
  mesh(head, new THREE.ConeGeometry(0.012, 0.035, 8), std('#3a3a30'), [0, -0.035, 0.11]).rotation.x = 2.8;
  g.userData.head = head;
  return g;
}
// a dung beetle (about 2.5 cm) and its ball; roll(phase) moves the legs
export function makeBeetle() {
  const g = new THREE.Group(); const m = new THREE.MeshPhysicalMaterial({ color: '#0e0e10', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1, metalness: 0.3 });
  const b = mesh(g, new THREE.SphereGeometry(0.012, 16, 12), m, [0, 0.01, 0]); b.scale.set(0.9, 0.55, 1.25);
  mesh(g, new THREE.SphereGeometry(0.007, 12, 8), m, [0, 0.009, 0.015]).scale.set(1.3, 0.5, 0.8);
  const legs = []; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const L = new THREE.Group(); L.position.set(s * 0.009, 0.008, -0.008 + i * 0.009); g.add(L); mesh(L, new THREE.CylinderGeometry(0.0012, 0.001, 0.022, 5), m, [s * 0.008, -0.004, 0]).rotation.z = s * 1.1; legs.push([L, s, i]); }
  g.userData.roll = (ph) => { for (const [L, s, i] of legs) L.rotation.x = 0.5 * Math.sin(ph * 6.28 + i * 2.1 + (s > 0 ? Math.PI : 0)); };
  return g;
}
export function makeDungBall(r = 0.022) { return mesh(null, new THREE.IcosahedronGeometry(r, 3), new THREE.MeshStandardMaterial({ map: noiseTex('#5a4630', 0.3, 9, 128, 60), roughness: 1 }), [0, r, 0]); }

// ---------------------------------------------------------------- plants and places
const bark = () => new THREE.MeshStandardMaterial({ map: noiseTex('#4a3a2c', 0.22, 3, 128, 10), roughness: 1 });
// an acacia: a crooked trunk splitting into branches, a flat umbrella crown
export function makeAcacia(seed = 1, s = 1) {
  const g = new THREE.Group(); const r = mulberry(seed), bm = bark();
  const leaf = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(0.24 + r() * 0.04, 0.35, 0.22), roughness: 0.9, map: noiseTex('#4a5a2a', 0.3, seed, 128, 60) });
  const H = (3.6 + r() * 1.6) * s;
  const tr = mesh(g, new THREE.CylinderGeometry(0.12 * s, 0.2 * s, H * 0.55, 10), bm, [0, H * 0.27, 0]); tr.rotation.z = (r() - 0.5) * 0.15;
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28 + r(); const L = H * 0.5; const b = mesh(g, new THREE.CylinderGeometry(0.05 * s, 0.1 * s, L, 8), bm, [Math.cos(a) * L * 0.3, H * 0.55 + L * 0.35, Math.sin(a) * L * 0.3]); b.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); }
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = r() * 2.0 * s; const c = mesh(g, new THREE.SphereGeometry((1.1 + r() * 0.7) * s, 12, 8), leaf, [Math.cos(a) * d, H + (r() - 0.3) * 0.35 * s, Math.sin(a) * d]); c.scale.set(1.4, 0.32, 1.4); }
  return g;
}
// a small fishing boat (generic hull, a cabin, a mast); its keel bottom sits at y = 0
export function makeBoat(seed = 1, paint = '#e8e4da') {
  const g = new THREE.Group(); const r = mulberry(seed);
  const hullG = new THREE.CylinderGeometry(1, 0.55, 1.1, 24, 1, false, 0, Math.PI); hullG.rotateZ(Math.PI / 2); hullG.rotateY(Math.PI / 2); hullG.scale(1.25, 1, 3.4);
  const hull = mesh(g, hullG, std(paint, { roughness: 0.55 }), [0, 1.0, 0]); hull.scale.y = -1;
  mesh(g, new THREE.BoxGeometry(2.4, 0.12, 6.4), std('#8a5a3a', { roughness: 0.8 }), [0, 1.02, 0]);
  mesh(g, new THREE.BoxGeometry(2.55, 0.18, 6.9), std(['#1f4a8a', '#a82a2a', '#2a6a4a'][seed % 3], { roughness: 0.5 }), [0, 0.92, 0]);
  mesh(g, new THREE.BoxGeometry(1.5, 1.1, 1.6), std('#f4f2ec', { roughness: 0.5 }), [0, 1.6, -0.8]);
  mesh(g, new THREE.BoxGeometry(1.52, 0.35, 1.0), std('#1a2228', { roughness: 0.1 }), [0, 1.85, -0.55]);
  mesh(g, new THREE.CylinderGeometry(0.05, 0.06, 4 + r(), 8), std('#d8d4cc'), [0, 3.0, 0.8]);
  return g;
}
// a wooden farm cart (two big wheels)
export function makeCart() {
  const g = new THREE.Group(); const w = new THREE.MeshStandardMaterial({ map: noiseTex('#7a5a3a', 0.25, 5, 128, 20), roughness: 0.9 });
  mesh(g, new THREE.BoxGeometry(1.6, 0.08, 2.6), w, [0, 0.9, 0]);
  for (const s of [-1, 1]) { mesh(g, new THREE.BoxGeometry(0.06, 0.5, 2.6), w, [s * 0.8, 1.15, 0]); const wh = mesh(g, new THREE.TorusGeometry(0.55, 0.05, 8, 24), w, [s * 0.92, 0.6, 0]); wh.rotation.y = Math.PI / 2; for (let i = 0; i < 6; i++) { const sp = mesh(g, new THREE.BoxGeometry(0.03, 1.06, 0.04), w, [s * 0.92, 0.6, 0]); sp.rotation.x = i * Math.PI / 6; } }
  for (const s of [-1, 1]) mesh(g, new THREE.BoxGeometry(0.06, 0.06, 2.2), w, [s * 0.3, 0.75, 2.3]).rotation.x = 0.35;
  const hay = mesh(g, new THREE.SphereGeometry(0.9, 16, 10), new THREE.MeshStandardMaterial({ map: noiseTex('#c8a85a', 0.3, 7, 128, 40), roughness: 1 }), [0, 1.2, 0]); hay.scale.set(0.85, 0.45, 1.35);
  return g;
}
// a hurricane lantern; k 0..1 is its flame (a warm point light the caller adds)
export function makeLantern() {
  const g = new THREE.Group(); const met = std('#3a3a36', { metalness: 0.6, roughness: 0.4 });
  mesh(g, new THREE.CylinderGeometry(0.09, 0.1, 0.05, 16), met, [0, 0.025, 0]);
  mesh(g, new THREE.SphereGeometry(0.08, 16, 12), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transmission: 0.9, roughness: 0.05, transparent: true, opacity: 0.35 }), [0, 0.14, 0]).scale.set(1, 1.3, 1);
  mesh(g, new THREE.CylinderGeometry(0.05, 0.09, 0.06, 16), met, [0, 0.27, 0]);
  mesh(g, new THREE.TorusGeometry(0.07, 0.006, 6, 20), met, [0, 0.36, 0]).rotation.x = 0.0;
  const flame = mesh(g, new THREE.SphereGeometry(0.02, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffc060', transparent: true }), [0, 0.13, 0], { cast: false }); flame.scale.set(0.7, 1.6, 0.7); flame.userData.noOcclude = true;
  g.userData.flame = flame;
  return g;
}
// eclipse glasses on a head (a thin black card)
export function makeGlasses() { const g = new THREE.Group(); mesh(g, new THREE.BoxGeometry(0.15, 0.045, 0.006), std('#0a0a0a', { roughness: 0.3 }), [0, 0, 0], { cast: false }); mesh(g, new THREE.BoxGeometry(0.16, 0.012, 0.004), std('#c8c8c0'), [0, 0.03, -0.002]); return g; }
// a bedside alarm clock (two bells) with a lit face
export function makeAlarmClock() {
  const g = new THREE.Group(); const red = std('#c0302a', { roughness: 0.35, metalness: 0.3 });
  mesh(g, new THREE.CylinderGeometry(0.06, 0.06, 0.035, 24), red, [0, 0.075, 0]).rotation.x = Math.PI / 2;
  mesh(g, new THREE.CircleGeometry(0.052, 24), new THREE.MeshStandardMaterial({ color: '#f4f0e4', emissive: '#f4e8c8', emissiveIntensity: 0.25 }), [0, 0.075, 0.0181]);
  for (const s of [-1, 1]) { mesh(g, new THREE.SphereGeometry(0.028, 12, 8, 0, 6.29, 0, 1.6), std('#d8d4cc', { metalness: 0.8, roughness: 0.25 }), [s * 0.04, 0.135, 0]); mesh(g, new THREE.CylinderGeometry(0.004, 0.004, 0.04, 6), red, [s * 0.04, 0.02, 0]); }
  for (const [len, a] of [[0.035, 0.6], [0.045, 2.2]]) { const h = mesh(g, new THREE.BoxGeometry(0.004, len, 0.002), std('#111'), [0, 0.075, 0.019], { cast: false }); h.geometry.translate(0, len / 2, 0); h.rotation.z = -a; }
  return g;
}
// a paper wall calendar with a little Moon-phase icon on each day (alpha fades the icons)
export function makeCalendar() {
  let iconA = 1;
  const draw = (x, w, h) => { x.fillStyle = '#f6f2e8'; x.fillRect(0, 0, w, h); x.fillStyle = '#b02a2a'; x.fillRect(0, 0, w, 70); x.fillStyle = '#fff'; x.font = '900 46px Inter'; x.textAlign = 'center'; x.fillText('MONTH', w / 2, 50);
    x.strokeStyle = '#c8c0b0'; x.lineWidth = 2; x.font = '700 22px Inter'; x.textAlign = 'left';
    for (let d = 0; d < 30; d++) { const cx = (d % 7) * (w / 7), cy = 80 + Math.floor(d / 7) * 84; x.strokeRect(cx + 2, cy, w / 7 - 4, 80); x.fillStyle = '#3a3a3a'; x.fillText(String(d + 1), cx + 8, cy + 24);
      if (iconA > 0.02) { const ph = d / 29.5, r = 14; x.globalAlpha = iconA; x.fillStyle = '#2a2a30'; x.beginPath(); x.arc(cx + w / 14, cy + 52, r, 0, 6.29); x.fill(); x.fillStyle = '#f2e6b0'; x.beginPath(); const k = Math.cos(ph * 6.28); x.ellipse(cx + w / 14 + (ph < 0.5 ? r * (1 - Math.abs(k)) * 0 : 0), cy + 52, r * Math.abs(k), r, 0, 0, 6.29); x.fill(); x.globalAlpha = 1; } } };
  const tex = canvasTex(560, 520, draw);
  const m = mesh(null, new THREE.PlaneGeometry(0.56, 0.52), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), [0, 0, 0], { cast: false });
  m.userData.setIcons = (a) => { a = Math.round(a * 20) / 20; if (a === iconA) return; iconA = a; const c = tex.image; draw(c.getContext('2d'), c.width, c.height); tex.needsUpdate = true; };
  return m;
}
// a shaggy costume (a "werewolf suit") hanging on a coat hook
export function makeCostume() {
  const g = new THREE.Group(); const fur = new THREE.MeshPhysicalMaterial({ color: '#5a524a', roughness: 1, sheen: 1, sheenColor: new THREE.Color('#9a9088'), map: noiseTex('#5a524a', 0.3, 11, 128, 80) });
  mesh(g, new THREE.CylinderGeometry(0.012, 0.012, 0.12, 8), std('#8a7a5a', { metalness: 0.6 }), [0, 0, 0.06]).rotation.x = Math.PI / 2;
  const b = mesh(g, new THREE.IcosahedronGeometry(0.28, 3), fur, [0, -0.45, 0.12]); b.scale.set(1, 1.7, 0.45);
  for (const s of [-1, 1]) { const a = mesh(g, new THREE.IcosahedronGeometry(0.09, 2), fur, [s * 0.26, -0.7, 0.12]); a.scale.set(1, 3.2, 1); }
  const hd = mesh(g, new THREE.IcosahedronGeometry(0.15, 2), fur, [0, -0.02, 0.16]); hd.scale.set(1, 0.9, 0.9);
  for (const s of [-1, 1]) mesh(g, new THREE.ConeGeometry(0.05, 0.12, 6), fur, [s * 0.09, 0.1, 0.16]);
  return g;
}

// ---------------------------------------------------------------- the reef: branching corals, table corals, brain corals, fish
export function coralGarden(parent, { n = 70, R = 14, seed = 5, avoid = [] } = {}) {
  const r = mulberry(seed);
  const cols = ['#d86a8a', '#e8a04a', '#8a6ad8', '#5ac0a8', '#e8d0a0', '#c84a4a', '#6aa0e0'];
  const tips = [];
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, d = 1.5 + r() * R, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar)) continue;
    const c = cols[Math.floor(r() * cols.length)], m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, map: noiseTex(c, 0.18, i % 5, 64, 30) });
    const kind = r();
    if (kind < 0.45) {   // branching coral
      const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
      const br = (p, dir, len, rad, depth) => { const e = p.clone().addScaledVector(dir, len); const cy = mesh(g, new THREE.CylinderGeometry(rad * 0.7, rad, len, 7), m, [(p.x + e.x) / 2, (p.y + e.y) / 2, (p.z + e.z) / 2]); cy.quaternion.setFromUnitVectors(v3(0, 1, 0), dir); if (depth > 0) for (let k = 0; k < 2; k++) { const nd = dir.clone().add(v3((r() - 0.5) * 1.1, 0.2, (r() - 0.5) * 1.1)).normalize(); br(e, nd, len * 0.78, rad * 0.75, depth - 1); } else tips.push(g.position.clone().add(e)); };
      for (let k = 0; k < 3; k++) br(v3(0, 0, 0), v3((r() - 0.5) * 0.6, 1, (r() - 0.5) * 0.6).normalize(), 0.35 + r() * 0.2, 0.05, 3);
    } else if (kind < 0.7) {   // table coral
      mesh(parent, new THREE.CylinderGeometry(0.06, 0.1, 0.4, 8), m, [x, 0.2, z]);
      const tb = mesh(parent, new THREE.CylinderGeometry(0.5 + r() * 0.5, 0.35, 0.08, 18), m, [x, 0.42, z]); tb.rotation.set((r() - 0.5) * 0.2, 0, (r() - 0.5) * 0.2); tips.push(v3(x, 0.48, z));
    } else {   // brain / boulder coral
      const s = 0.3 + r() * 0.5; const b = mesh(parent, new THREE.SphereGeometry(s, 20, 14), new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, map: canvasTex(128, 128, (g2, w, h) => { g2.fillStyle = c; g2.fillRect(0, 0, w, h); g2.strokeStyle = 'rgba(0,0,0,0.25)'; g2.lineWidth = 3; for (let k = 0; k < 18; k++) { g2.beginPath(); g2.moveTo(0, k * 8); for (let xx = 0; xx <= w; xx += 8) g2.lineTo(xx, k * 8 + Math.sin(xx * 0.2 + k) * 4); g2.stroke(); } }) }), [x, s * 0.5, z]); b.scale.y = 0.65; tips.push(v3(x, s * 0.85, z));
    }
  }
  return tips;
}
// a school of small fish swimming in loops (a pure function of t)
export function makeFishSchool(parent, { n = 40, seed = 3, centre = v3(0, 2, 0), R = 5 } = {}) {
  const geo = new THREE.SphereGeometry(0.06, 10, 6); geo.scale(0.45, 0.7, 1.6);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: '#e8c84a', roughness: 0.4, metalness: 0.3 }), n); im.castShadow = false; parent.add(im);
  const r = mulberry(seed), P = Array.from({ length: n }, () => [r() * 6.28, (r() - 0.5) * 1.4, 0.8 + r() * 0.6, (r() - 0.5) * 0.8]);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = v3(1, 1, 1);
  return (t) => { P.forEach(([a0, dy, sp, dr], i) => { const a = a0 + t * 0.25 * sp; const rr = R + dr; const p = v3(centre.x + Math.cos(a) * rr, centre.y + dy + 0.2 * Math.sin(t * 0.8 + i), centre.z + Math.sin(a) * rr); e.set(0, -a, 0); q.setFromEuler(e); M.compose(p, q, sc); im.setMatrixAt(i, M); }); im.instanceMatrix.needsUpdate = true; };
}
export { smooth };
