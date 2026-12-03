import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  toon, part, sph, makePerson, posePerson, walk, makeCat, poseCat, makeRat, poseRat, makeGull, poseGull, makeTopHat,
} from './characters3d.js';

export const W = 1080, H = 1920, FPS = 30, DURATION = 15.6;

// ---------------------------------------------------------------- helpers
const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const ramp = (t, a, b) => clamp01((t - a) / (b - a));
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, k) => a.clone().lerp(b, k);
function lerpAngle(a, b, k) { let d = ((b - a + Math.PI) % (2 * Math.PI)) - Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * k; }
function mulberry(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  t.anisotropy = 8;
  return t;
}
function plankTex(base, line, repeat, seed = 1) {
  const r = mulberry(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) {
      g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${0.04 + r() * 0.06})`;
      g.fillRect(0, y, w, 64);
    }
    g.strokeStyle = line; g.lineWidth = 4;
    for (let y = 0; y <= h; y += 64) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
      const off = (y / 64) % 2 ? 160 : 380;
      g.beginPath(); g.moveTo(off, y); g.lineTo(off, y + 64); g.stroke();
      g.fillStyle = 'rgba(30,15,5,0.6)';
      for (const dx of [-14, 14]) { g.beginPath(); g.arc(off + dx, y + 32, 3, 0, 7); g.fill(); }
    }
    g.globalAlpha = 0.07;
    for (let i = 0; i < 500; i++) { g.fillStyle = i % 2 ? '#000' : '#fff'; g.fillRect(r() * w, r() * h, 30 + r() * 50, 1.5); }
  }, repeat);
}
function gradTex(stops) {
  return canvasTex(64, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    stops.forEach(([o, c]) => gr.addColorStop(o, c));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
function glowTex(color) {
  return canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
const mesh = (parent, geo, mat, pos = [0, 0, 0], { cast = true, recv = true } = {}) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  m.castShadow = cast; m.receiveShadow = recv;
  parent.add(m);
  return m;
};
function makeBarrel(parent, pos, s = 1) {
  const g = new THREE.Group();
  const prof = [];
  for (let i = 0; i <= 12; i++) { const y = i / 12; prof.push(new THREE.Vector2((0.4 + Math.sin(Math.PI * y) * 0.09) * s, y * 1.2 * s)); }
  part(g, new THREE.LatheGeometry(prof, 24), toon(0xffffff, { map: BARREL_TEX }), [0, 0, 0], { ol: 0.012 });
  for (const y of [0.18, 0.45, 0.75, 1.02]) mesh(g, new THREE.TorusGeometry((0.4 + Math.sin(Math.PI * y / 1.2) * 0.09 + 0.008) * s, 0.025 * s, 6, 28).rotateX(Math.PI / 2), toon(0x3a3a3a), [0, y * s, 0]);
  mesh(g, new THREE.CircleGeometry(0.4 * s, 24).rotateX(-Math.PI / 2), toon(0xffffff, { map: LID_TEX }), [0, 1.2 * s + 0.002, 0]);
  g.position.set(...pos);
  parent.add(g);
  return g;
}
let BARREL_TEX, LID_TEX;
function initSharedTex() {
  BARREL_TEX = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#a0662f'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 21) { g.fillStyle = (x / 21) % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.06)'; g.fillRect(x, 0, 21, h); g.fillStyle = 'rgba(40,20,5,0.7)'; g.fillRect(x, 0, 2, h); }
  });
  LID_TEX = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#87552a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(40,20,5,0.7)'; g.lineWidth = 3;
    for (let x = 16; x < w; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  });
}
function makeCrate(parent, pos, s = 1) {
  const t = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#b98a4e'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#5a3a18'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12);
    g.beginPath(); g.moveTo(10, 10); g.lineTo(w - 10, h - 10); g.stroke();
  });
  const c = part(parent, new THREE.BoxGeometry(s, s, s), toon(0xffffff, { map: t }), pos, { ol: 0.012 });
  c.receiveShadow = true;
  return c;
}
function rope(parent, pts, r = 0.025, color = 0xc8a165) {
  mesh(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(8, pts.length * 6), r, 5), toon(color), [0, 0, 0], { cast: false });
}
function lanternMesh(parent, pos, lit = true) {
  const g = new THREE.Group();
  g.position.set(...pos);
  part(g, new THREE.CylinderGeometry(0.13, 0.15, 0.34, 8), new THREE.MeshBasicMaterial({ color: lit ? 0xffd27a : 0x777777 }), [0, 0, 0], { ol: 0 });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    mesh(g, new THREE.BoxGeometry(0.025, 0.36, 0.025), toon(0x222222), [Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15]);
  }
  part(g, new THREE.ConeGeometry(0.2, 0.16, 8), toon(0x222222), [0, 0.25, 0], { ol: 0.008 });
  mesh(g, new THREE.CylinderGeometry(0.17, 0.17, 0.04, 8), toon(0x222222), [0, -0.18, 0]);
  mesh(g, new THREE.TorusGeometry(0.05, 0.012, 6, 12), toon(0x222222), [0, 0.37, 0]);
  if (lit) {
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,180,80,0.85)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    glow.scale.set(1.3, 1.3, 1);
    g.add(glow);
  }
  parent.add(g);
  return g;
}

// ---------------------------------------------------------------- ship builder
function makeShip({ hull, stripe, sail, deck, flag, hero = false }) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  [[-8, -2.6], [5, -2.6], [8.6, 0], [5, 2.6], [-8, 2.6]].forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)));
  const hullGeo = new THREE.ExtrudeGeometry(shape, { depth: 4, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2 });
  hullGeo.rotateX(-Math.PI / 2);
  hullGeo.translate(0, -1, 0);
  const hullTex = canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#' + new THREE.Color(hull).getHexString(); c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      c.fillStyle = `rgba(0,0,0,${(y / 32) % 2 ? 0.1 : 0.0})`; c.fillRect(0, y, w, 32);
      c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(0, y, w, 2);
    }
    for (let i = 0; i < 18; i++) { c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(Math.random() * w, Math.floor(Math.random() * 16) * 32 + 2, 2, 30); }
  }, [0.2, 0.25]);
  part(g, hullGeo, toon(0xffffff, { map: hullTex }), [0, 0, 0], { ol: 0.03 }).receiveShadow = true;
  // deck
  const deckShape = new THREE.Shape();
  [[-7.9, -2.45], [5, -2.45], [8.4, 0], [5, 2.45], [-7.9, 2.45]].forEach(([x, z], i) => (i ? deckShape.lineTo(x, -z) : deckShape.moveTo(x, -z)));
  const deckGeo = new THREE.ShapeGeometry(deckShape);
  deckGeo.rotateX(-Math.PI / 2);
  const uv = deckGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4);
  mesh(g, deckGeo, toon(0xffffff, { map: plankTex(deck, 'rgba(60,30,10,0.55)', [1, 1], 3) }), [0, 3.13, 0], { cast: false });
  // hull trim stripes
  for (const [y, c, hgt] of [[2.6, stripe, 0.24], [1.55, 0x151515, 0.4], [0.35, 0xefe6d0, 0.12]]) {
    for (const s of [-1, 1]) mesh(g, new THREE.BoxGeometry(13.1, hgt, 0.1), toon(c), [-1.45, y, s * 2.73]);
  }
  // gun ports with lids
  for (let x = -6; x <= 3.5; x += 1.9) for (const s of [-1, 1]) {
    mesh(g, new THREE.BoxGeometry(0.62, 0.5, 0.1), toon(0x0d0d0d), [x, 1.6, s * 2.76], { cast: false });
    const lid = mesh(g, new THREE.BoxGeometry(0.66, 0.06, 0.5), toon(stripe), [x, 1.88, s * 2.95]);
    lid.rotation.x = s * 0.35;
    const barrel = mesh(g, new THREE.CylinderGeometry(0.1, 0.13, 0.5, 10).rotateX(Math.PI / 2), toon(0x222222), [x, 1.6, s * 2.95]);
  }
  // rails: balusters + cap
  const postGeo = new THREE.CylinderGeometry(0.05, 0.06, 0.62, 6);
  const posts = new THREE.InstancedMesh(postGeo, toon(0x6b3d1d), 64);
  let k = 0;
  const M = new THREE.Matrix4();
  for (const s of [-1, 1]) for (let x = -7.8; x <= 4.9 && k < 64; x += 0.45) { M.makeTranslation(x, 3.45, s * 2.52); posts.setMatrixAt(k++, M); }
  posts.count = k;
  posts.castShadow = true;
  g.add(posts);
  for (const s of [-1, 1]) {
    part(g, new THREE.BoxGeometry(12.9, 0.1, 0.22), toon(hull), [-1.45, 3.78, s * 2.52], { ol: 0.012 });
    const bow = part(g, new THREE.BoxGeometry(4.4, 0.1, 0.22), toon(hull), [6.8, 3.78, s * 1.3], { ol: 0.012 });
    bow.rotation.y = -s * Math.atan2(2.6, 3.6);
  }
  // stern castle with windows + lanterns
  const castle = part(g, new THREE.BoxGeometry(3.2, 1.8, 5.2), toon(0xffffff, { map: hullTex }), [-6.4, 4.0, 0], { ol: 0.02 });
  castle.receiveShadow = true;
  mesh(g, new THREE.PlaneGeometry(3.2, 5.2).rotateX(-Math.PI / 2), toon(0xffffff, { map: plankTex(deck, 'rgba(60,30,10,0.55)', [1, 1], 5) }), [-6.4, 4.91, 0], { cast: false });
  for (const s of [-1, 1]) mesh(g, new THREE.BoxGeometry(3.2, 0.5, 0.12), toon(stripe), [-6.4, 5.16, s * 2.55]);
  mesh(g, new THREE.BoxGeometry(0.12, 0.5, 5.2), toon(stripe), [-7.97, 5.16, 0]);
  for (let i = -2; i <= 2; i++) mesh(g, new THREE.BoxGeometry(0.06, 0.45, 0.6), new THREE.MeshBasicMaterial({ color: 0xffd77a }), [-8.15, 3.9, i * 0.95], { cast: false });
  for (const s of [-1, 1]) lanternMesh(g, [-8.2, 5.7, s * 2.4]);
  // stern stair
  for (let i = 0; i < 5; i++) mesh(g, new THREE.BoxGeometry(0.35, 0.1, 1.2), toon(0x8a5a2b), [-4.6 - i * 0.18, 3.25 + i * 0.36, 1.6]);
  if (hero) {
    // helm on the stern castle
    const wheel = new THREE.Group();
    part(wheel, new THREE.TorusGeometry(0.55, 0.06, 8, 28), toon(0x6b4423), [0, 0, 0], { ol: 0.008 });
    for (let i = 0; i < 8; i++) { const sp = mesh(wheel, new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), toon(0x6b4423)); sp.rotation.z = (i * Math.PI) / 8; }
    wheel.position.set(-6.0, 5.75, 0);
    wheel.rotation.y = Math.PI / 2;
    g.add(wheel);
    mesh(g, new THREE.BoxGeometry(0.25, 0.8, 0.25), toon(0x6b4423), [-6.1, 5.3, 0]);
    // bell
    part(g, new THREE.CylinderGeometry(0.12, 0.22, 0.3, 16, 1, true), toon(0xe8b923, { side: THREE.DoubleSide }), [-4.6, 4.4, -0.9], { ol: 0.006 });
    mesh(g, new THREE.BoxGeometry(0.08, 1.2, 0.08), toon(0x5b3a1e), [-4.6, 3.7, -1.15]);
    mesh(g, new THREE.BoxGeometry(0.08, 0.08, 0.5), toon(0x5b3a1e), [-4.6, 4.6, -0.95]);
  }
  // bowsprit + jib
  const bs = mesh(g, new THREE.CylinderGeometry(0.12, 0.2, 6, 10), toon(0x5b3a1e), [10.6, 4.0, 0]);
  bs.rotation.z = Math.PI / 2 - 0.32;
  const jib = new THREE.Shape();
  jib.moveTo(0, 0); jib.lineTo(6.2, -9.6); jib.lineTo(0, -9.6); jib.closePath();
  // anchor
  const anc = new THREE.Group();
  mesh(anc, new THREE.BoxGeometry(0.12, 1.1, 0.12), toon(0x2b2b2b), [0, 0, 0]);
  mesh(anc, new THREE.TorusGeometry(0.42, 0.07, 8, 20, Math.PI), toon(0x2b2b2b), [0, -0.5, 0]).rotation.z = Math.PI;
  mesh(anc, new THREE.BoxGeometry(0.7, 0.1, 0.1), toon(0x2b2b2b), [0, 0.45, 0]);
  anc.position.set(6.4, 2.2, 1.95);
  anc.rotation.y = -0.6;
  g.add(anc);
  // masts, yards, sails, crow's nest, shrouds with ratlines
  const sailMat = toon(sail, { side: THREE.DoubleSide });
  g.userData.sails = [];
  const lineMat = new THREE.LineBasicMaterial({ color: 0x2b1d12 });
  const pts = [];
  for (const [mx, top] of [[-2, 21], [3.5, 18.5]]) {
    part(g, new THREE.CylinderGeometry(0.16, 0.32, top - 3, 12), toon(0x6b4423), [mx, 3 + (top - 3) / 2, 0], { ol: 0.02 });
    mesh(g, new THREE.CylinderGeometry(0.75, 0.6, 0.45, 16, 1, true), toon(0x6b4423, { side: THREE.DoubleSide }), [mx, top - 4.2, 0]);
    mesh(g, new THREE.CylinderGeometry(0.75, 0.75, 0.08, 16), toon(0x5b3a1e), [mx, top - 4.45, 0]);
    for (const [y0, y1, wdt] of [[6.8, 12.4, 7.6], [13.2, top - 4.7, 6.0]]) {
      const geo = new THREE.PlaneGeometry(wdt, y1 - y0, 16, 14);
      const p = geo.attributes.position;
      const base = Float32Array.from(p.array);
      geo.rotateY(Math.PI / 2);
      const s = part(g, geo, sailMat, [mx + 0.3, (y0 + y1) / 2, 0], { ol: 0 });
      s.castShadow = true;
      g.userData.sails.push({ geo, base, wdt, h: y1 - y0 });
      part(g, new THREE.CylinderGeometry(0.1, 0.1, wdt + 1.0, 8).rotateX(Math.PI / 2), toon(0x5b3a1e), [mx + 0.12, y1 + 0.12, 0], { ol: 0.01 });
      mesh(g, new THREE.CylinderGeometry(0.07, 0.07, wdt + 0.4, 8).rotateX(Math.PI / 2), toon(0x5b3a1e), [mx + 0.12, y0 - 0.1, 0]);
    }
    const fg = new THREE.PlaneGeometry(2.0, 1.1, 12, 4);
    const fbase = Float32Array.from(fg.attributes.position.array);
    const f = mesh(g, fg, toon(flag, { side: THREE.DoubleSide }), [mx - 1.0, top + 0.3, 0], { cast: false });
    g.userData.flags = (g.userData.flags || []).concat([{ geo: fg, base: fbase }]);
    // shrouds + ratlines
    for (const s of [-1, 1]) {
      const feet = [-1.0, -0.5, 0, 0.5].map((dx) => v3(mx + dx, 3.8, s * 2.55));
      const tip = v3(mx, top - 4.4, s * 0.6);
      for (const f0 of feet) pts.push(f0, tip);
      for (let h = 1; h < 14; h++) {
        const kk = h / 14;
        const a = lerpV(feet[0], tip, kk), b = lerpV(feet[3], tip, kk);
        pts.push(a, b);
      }
    }
  }
  pts.push(v3(3.5, 18, 0), v3(13.1, 5.0, 0), v3(-2, 20.5, 0), v3(3.5, 18, 0), v3(-2, 20.5, 0), v3(-7.9, 5.2, 0));
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
  // deck cannons
  for (const x of [-4.2, -1.2, 2.2]) for (const s of [-1, 1]) {
    const c = new THREE.Group();
    part(c, new THREE.CylinderGeometry(0.15, 0.24, 1.5, 14).rotateX(Math.PI / 2), toon(0x262626), [0, 0.5, 0], { ol: 0.01 });
    part(c, new THREE.BoxGeometry(0.7, 0.35, 1.0), toon(0x7a4a22), [0, 0.2, -0.1], { ol: 0.01 });
    for (const dz of [-0.4, 0.3]) for (const dx of [-0.38, 0.38]) mesh(c, new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12).rotateZ(Math.PI / 2), toon(0x4a2e14), [dx, 0.1, dz]);
    mesh(c, new THREE.SphereGeometry(0.1, 8, 6), toon(0x262626), [0, 0.5, -0.8]);
    c.position.set(x, 3.13, s * 1.75);
    c.rotation.y = s > 0 ? 0 : Math.PI;
    g.add(c);
    for (let i = 0; i < 3; i++) mesh(g, new THREE.SphereGeometry(0.1, 8, 6), toon(0x262626), [x + 0.5 + (i % 2) * 0.2, 3.23 + (i === 2 ? 0.15 : 0), s * 1.0 + (i > 0 ? 0.15 : 0)]);
  }
  // deck clutter
  for (const [x, z] of [[-3.0, -1.3], [4.4, 1.5]]) makeBarrel(g, [x, 3.13, z], 0.7);
  makeCrate(g, [-2.9, 3.48, 1.35], 0.7);
  for (const [x, z] of [[-0.3, 1.8], [4.6, -1.4]]) {
    mesh(g, new THREE.TorusGeometry(0.32, 0.08, 8, 20).rotateX(Math.PI / 2), toon(0xc8a165), [x, 3.2, z]);
    mesh(g, new THREE.TorusGeometry(0.2, 0.08, 8, 20).rotateX(Math.PI / 2), toon(0xc8a165), [x, 3.32, z]);
  }
  return g;
}

function animateCloth(ship, t, phase = 0) {
  for (const { geo, base, wdt, h } of ship.userData.sails) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      // base is pre-rotation: x across, y up, z bulge
      const x = base[i * 3], y = base[i * 3 + 1];
      const u = x / wdt + 0.5, v = y / h + 0.5;
      const bulge = Math.sin(Math.PI * u) * Math.sin(Math.PI * (0.12 + 0.88 * v)) * (1.0 + 0.08 * Math.sin(t * 3 + phase + u * 4));
      // after rotateY(PI/2): x' = z, z' = -x
      p.array[i * 3] = bulge;
      p.array[i * 3 + 1] = y;
      p.array[i * 3 + 2] = -x;
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  }
  for (const { geo, base } of ship.userData.flags) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3];
      const k = (1.0 - x) / 2;
      p.array[i * 3 + 2] = Math.sin(t * 9 + x * 3 + phase) * 0.18 * (k * k);
    }
    p.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- outdoor world
let OUT, HOLD;
function buildOutdoor() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xd5efff, 80, 340);
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(480, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vP; void main(){ float h = clamp(vP.y*1.5, 0.0, 1.0); vec3 top = vec3(0.13,0.45,0.90); vec3 hor = vec3(0.78,0.91,0.99); gl_FragColor = vec4(mix(hor, top, pow(h,0.6)), 1.0); }',
  })));
  scene.add(new THREE.HemisphereLight(0xd5efff, 0x4f7a8a, 1.35));
  const sun = new THREE.DirectionalLight(0xfff1d0, 3.0);
  sun.position.set(25, 45, 22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 160 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  scene.add(sun.target);

  // ocean
  const water = new THREE.Mesh(new THREE.PlaneGeometry(700, 700, 180, 180), new THREE.MeshPhongMaterial({ color: 0x15a3c6, flatShading: true, shininess: 80, specular: 0x9fe8ff }));
  water.geometry.rotateX(-Math.PI / 2);
  water.receiveShadow = true;
  scene.add(water);
  const base = Float32Array.from(water.geometry.attributes.position.array);
  // foam rings around the hulls
  const foamTex = canvasTex(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const foams = [];
  for (const [x, z] of [[0.3, 0], [6.3, -42]]) {
    const f = mesh(scene, new THREE.PlaneGeometry(22, 8.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, depthWrite: false }), [x, 0.35, z], { cast: false, recv: false });
    foams.push(f);
  }
  // sparkles on the water
  const SN = 700, sp = new Float32Array(SN * 3), rs = mulberry(11);
  for (let i = 0; i < SN; i++) { sp[i * 3] = -60 + rs() * 120; sp[i * 3 + 1] = 0.45; sp[i * 3 + 2] = -90 + rs() * 110; }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const sparkMat = new THREE.PointsMaterial({ size: 0.35, map: glowTex('rgba(255,255,255,1)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 });
  const sparkles = new THREE.Points(sparkGeo, sparkMat);
  scene.add(sparkles);

  // clouds
  const cloudMat = toon(0xffffff);
  const rnd = mulberry(7);
  for (let i = 0; i < 18; i++) {
    const c = new THREE.Group();
    for (let k = 0; k < 6; k++) {
      const s = new THREE.Mesh(new THREE.IcosahedronGeometry(4 + rnd() * 4, 2), cloudMat);
      s.position.set(k * 4.5 - 11, rnd() * 3, rnd() * 4);
      s.scale.y = 0.62;
      c.add(s);
    }
    const a = rnd() * Math.PI * 2, r = 140 + rnd() * 140;
    c.position.set(Math.cos(a) * r, 45 + rnd() * 50, Math.sin(a) * r - 40);
    scene.add(c);
  }

  // harbour
  const dock = mesh(scene, new THREE.BoxGeometry(30, 0.4, 4.5), toon(0xffffff, { map: plankTex('#a8743f', 'rgba(50,25,8,0.6)', [3, 0.5], 9) }), [-4, 1.05, 11.2]);
  for (let x = -18; x <= 10; x += 3.5) for (const z of [9.1, 13.3]) part(scene, new THREE.CylinderGeometry(0.22, 0.22, 3.2, 10), toon(0x5b3a1e), [x, 0.2, z], { ol: 0.015 });
  for (const [x, z] of [[-1.5, 9.5], [-6.5, 9.5]]) {
    part(scene, new THREE.CylinderGeometry(0.18, 0.22, 0.6, 10), toon(0x333333), [x, 1.55, z], { ol: 0.01 });
    rope(scene, [v3(x, 1.7, z), v3(x - 0.5, 1.5, z - 2), v3(x - 1.2, 2.6, 2.9)], 0.04);
  }
  makeBarrel(scene, [-9, 1.25, 11.5], 0.8);
  makeBarrel(scene, [-8.1, 1.25, 12.2], 0.8);
  makeCrate(scene, [-10.3, 1.65, 12.0], 0.8);
  makeCrate(scene, [-10.3, 2.45, 12.0], 0.6);
  // gangplank with rope rail
  const plank = mesh(scene, new THREE.BoxGeometry(1.2, 0.15, 6.7), toon(0xffffff, { map: plankTex('#b07a45', 'rgba(50,25,8,0.6)', [0.3, 1.5], 4) }), [-3, 2.4, 5.9]);
  plank.rotation.x = Math.atan2(2.3, 6.2);
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 4; i++) { const k = i / 4; mesh(scene, new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6), toon(0x5b3a1e), [-3 + s * 0.55, lerp(1.25, 3.55, k) + 0.45, lerp(9, 2.8, k)]); }
    rope(scene, [v3(-3 + s * 0.55, 2.0, 9), v3(-3 + s * 0.55, 2.95, 6.0), v3(-3 + s * 0.55, 4.25, 2.8)], 0.025);
  }
  const houseCols = [0xf4d06f, 0xff8c61, 0x8fd694, 0xf7f7f2, 0x7ec4cf, 0xe5989b];
  const winMat = toon(0x2a3a4a);
  for (let i = 0; i < 16; i++) {
    const w = 4 + rnd() * 3, h = 4 + rnd() * 6;
    const x = -46 + i * 5.8, z = 22 + rnd() * 3;
    part(scene, new THREE.BoxGeometry(w, h, 4), toon(houseCols[i % houseCols.length]), [x, h / 2 + 1, z], { ol: 0.04 });
    part(scene, new THREE.ConeGeometry(w * 0.78, 2.6, 4).rotateY(Math.PI / 4), toon(i % 3 ? 0xb23a48 : 0x8a4f3a), [x, h + 2.3, z], { ol: 0.04 });
    for (let r = 0; r < Math.floor(h / 2.2); r++) for (const dx of [-w * 0.25, w * 0.25]) mesh(scene, new THREE.BoxGeometry(0.7, 0.9, 0.1), winMat, [x + dx, 2.8 + r * 2.2, z - 2.02], { cast: false });
    mesh(scene, new THREE.BoxGeometry(1.0, 1.8, 0.1), toon(0x6b3d1d), [x, 2.4, z - 2.02], { cast: false });
  }
  // lighthouse
  part(scene, new THREE.CylinderGeometry(1.4, 2.2, 14, 18), toon(0xffffff, { map: canvasTex(64, 256, (g, w, h) => { for (let y = 0; y < h; y += 64) { g.fillStyle = '#f5f5f5'; g.fillRect(0, y, w, 32); g.fillStyle = '#d7263d'; g.fillRect(0, y + 32, w, 32); } }) }), [-62, 8, 16], { ol: 0.06 });
  part(scene, new THREE.ConeGeometry(1.8, 2, 16), toon(0x222222), [-62, 16.2, 16], { ol: 0.04 });
  mesh(scene, new THREE.CylinderGeometry(1.2, 1.2, 1.4, 16), new THREE.MeshBasicMaterial({ color: 0xfff2a8 }), [-62, 14.6, 16]);
  part(scene, new THREE.BoxGeometry(200, 1.6, 14), toon(0xbfa37a), [-10, 0.4, 24], { ol: 0 });
  for (let i = 0; i < 7; i++) {
    const hill = mesh(scene, new THREE.SphereGeometry(30 + rnd() * 20, 20, 12), toon(0x5e9c3c), [-110 + i * 38, -4, 72 + rnd() * 20], { cast: false });
    hill.scale.y = 0.45;
  }
  for (let i = 0; i < 30; i++) {
    const x = -70 + rnd() * 140, z = 34 + rnd() * 16;
    part(scene, new THREE.ConeGeometry(1.4, 4, 8), toon(0x2f7a3a), [x, 4 + rnd(), z], { ol: 0.03 });
  }

  const hero = makeShip({ hull: 0x8b2e1f, stripe: 0xf2c14e, sail: 0xf6eedb, deck: '#b07a45', flag: 0xd7263d, hero: true });
  scene.add(hero);
  // the deck grate (the camera flies through it)
  const gt = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#050403'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#7a5230';
    for (let i = 0; i <= 6; i++) { c.fillRect(i * 40, 0, 16, h); c.fillRect(0, i * 40, w, 16); }
    c.strokeStyle = '#2b1a0c'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10);
  });
  mesh(hero, new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: gt }), [1.0, 3.145, 0.6], { cast: false });
  part(hero, new THREE.BoxGeometry(1.7, 0.08, 1.7), toon(0x5b3a1e), [1.0, 3.12, 0.6], { ol: 0.01 });
  // final shot props: a crate at the bow for the cat
  makeCrate(hero, [7.45, 3.36, 0.05], 0.46);

  const rival = makeShip({ hull: 0x1c1c22, stripe: 0xd4a017, sail: 0x55555f, deck: '#6e5a48', flag: 0x111111 });
  rival.position.set(6, 0, -42);
  scene.add(rival);
  const wheel = new THREE.Group();
  part(wheel, new THREE.TorusGeometry(0.55, 0.06, 8, 28), toon(0x6b4423), [0, 0, 0], { ol: 0.008 });
  for (let i = 0; i < 8; i++) { const s = mesh(wheel, new THREE.CylinderGeometry(0.035, 0.035, 1.45, 6), toon(0x6b4423)); s.rotation.z = (i * Math.PI) / 8; }
  wheel.position.set(-3.0, 3.95, 1.0);
  rival.add(wheel);
  mesh(rival, new THREE.BoxGeometry(0.25, 0.9, 0.25), toon(0x6b4423), [-3.0, 3.5, 0.8]);
  makeCrate(rival, [-3.0, 3.36, 0.55], 0.46);
  mesh(rival, new THREE.PlaneGeometry(1.4, 1.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x050505 }), [0.5, 3.15, 0], { cast: false });
  part(rival, new THREE.BoxGeometry(1.6, 0.12, 1.6), toon(0x3a2a1a), [0.5, 3.12, 0], { ol: 0.01 });
  // skull flag decal on the rival main sail? keep classy: gold "R"
  // actors
  const A = {
    deckhand: makePerson('deckhand', 2.0),
    captain: makePerson('captain', 2.15),
    rival: makePerson('rival', 2.1),
    cat: makeCat(),
    flyHat: makeTopHat(0.95),
    wheelRat: makeRat(),
    rats: Array.from({ length: 10 }, () => makeRat()),
    gulls: Array.from({ length: 4 }, () => makeGull()),
  };
  hero.add(A.captain.root);
  rival.add(A.rival.root, A.wheelRat.root, ...A.rats.map((r) => r.root));
  scene.add(A.flyHat, ...A.gulls.map((g) => g.root));
  A.gulls.forEach((g) => g.root.scale.setScalar(1.3));
  return { scene, water, base, foams, sparkles, sun, hero, rival, wheel, A };
}

// ---------------------------------------------------------------- the hold
function buildHold() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x020101);
  scene.fog = new THREE.Fog(0x1a0f08, 6, 17);
  scene.add(new THREE.AmbientLight(0x6b4a33, 1.0));
  scene.add(new THREE.HemisphereLight(0xffcc88, 0x1a0d05, 0.55));
  const wood = toon(0xffffff, { map: plankTex('#6b4428', 'rgba(20,10,4,0.7)', [6, 2], 2) });
  const darkWood = toon(0x4a2e18);
  mesh(scene, new THREE.BoxGeometry(14, 0.2, 5.2), toon(0xffffff, { map: plankTex('#7a4d2c', 'rgba(20,10,4,0.7)', [5, 2], 6) }), [0, -0.1, 0], { cast: false });
  for (const s of [-1, 1]) {
    mesh(scene, new THREE.BoxGeometry(14, 4.4, 0.2), wood, [0, 2, s * 2.6], { cast: false });
    for (let x = -6.6; x <= 6.6; x += 1.2) part(scene, new THREE.BoxGeometry(0.24, 4.2, 0.26), darkWood, [x, 2, s * 2.42], { ol: 0.012 });
  }
  for (const s of [-1, 1]) mesh(scene, new THREE.BoxGeometry(0.2, 4.4, 5.2), wood, [s * 7, 2, 0], { cast: false });
  const ceil = (x0, x1, z0, z1) => mesh(scene, new THREE.BoxGeometry(x1 - x0, 0.2, z1 - z0), wood, [(x0 + x1) / 2, 4.1, (z0 + z1) / 2], { cast: false });
  ceil(-7, 0.3, -2.6, 2.6); ceil(1.7, 7, -2.6, 2.6); ceil(0.3, 1.7, -2.6, -0.1); ceil(0.3, 1.7, 1.3, 2.6);
  for (let i = 0; i < 4; i++) {
    mesh(scene, new THREE.BoxGeometry(1.4, 0.08, 0.08), darkWood, [1.0, 4.1, -0.1 + (i + 0.5) * 0.35]);
    mesh(scene, new THREE.BoxGeometry(0.08, 0.08, 1.4), darkWood, [0.3 + (i + 0.5) * 0.35, 4.1, 0.6]);
  }
  for (let x = -6.5; x <= 6.5; x += 1.6) part(scene, new THREE.BoxGeometry(0.3, 0.3, 5.2), darkWood, [x, 3.85, 0], { ol: 0.012 });
  // barrels along the wall
  for (const [x, z] of [[0.6, -1.6], [-0.5, -1.65], [-1.6, -1.6], [-2.7, -1.65], [-3.8, -1.6], [-4.9, -1.65], [1.8, -1.6], [-6.0, -1.0]]) makeBarrel(scene, [x, 0, z]);
  makeBarrel(scene, [3.0, 0, -1.7], 0.8);
  makeBarrel(scene, [3.0, 0.96, -1.7], 0.8);
  // sacks, crates, biscuits
  for (const [x, z] of [[-0.2, -0.6], [-2.1, -0.5], [2.4, 0.2]]) {
    const sack = part(scene, sph(0.45, 1, 0.72, 0.85), toon(0xc9b28a), [x, 0.3, z], { ol: 0.012 });
    mesh(sack, new THREE.ConeGeometry(0.12, 0.2, 8), toon(0xb39a70), [0, 0.38, 0]);
  }
  for (const [x, z, s] of [[-6.1, 1.4, 1.1], [-5.9, 0.4, 0.8], [2.8, -0.4, 0.7]]) makeCrate(scene, [x, s / 2, z], s);
  const bisc = toon(0xd9a35b);
  for (let i = 0; i < 9; i++) mesh(scene, new THREE.BoxGeometry(0.18, 0.06, 0.18), bisc, [-0.4 + (i % 3) * 0.2, 0.62 + Math.floor(i / 3) * 0.06, -0.72 + ((i * 7) % 3) * 0.12]);
  for (let i = 0; i < 8; i++) mesh(scene, new THREE.BoxGeometry(0.08, 0.03, 0.06), bisc, [-0.6 + i * 0.13, 0.02, -0.1 + Math.sin(i * 3) * 0.2], { cast: false });
  // rope coil + rope to wall
  for (let i = 0; i < 3; i++) mesh(scene, new THREE.TorusGeometry(0.38 - i * 0.04, 0.08, 8, 24).rotateX(Math.PI / 2), toon(0xc8a165), [-1.25, 0.08 + i * 0.12, -0.35]);
  rope(scene, [v3(-1.25, 0.3, -0.7), v3(-1.4, 0.6, -1.9), v3(-1.3, 2.6, -2.35)], 0.05);
  // cannons on the opposite side
  for (const x of [-4.5, -1.5, 1.5]) {
    const c = new THREE.Group();
    part(c, new THREE.CylinderGeometry(0.17, 0.26, 1.7, 14).rotateX(Math.PI / 2), toon(0x262626), [0, 0.55, 0], { ol: 0.012 });
    part(c, new THREE.BoxGeometry(0.75, 0.4, 1.1), toon(0x7a4a22), [0, 0.22, -0.1], { ol: 0.012 });
    for (const dz of [-0.45, 0.35]) for (const dx of [-0.4, 0.4]) mesh(c, new THREE.CylinderGeometry(0.13, 0.13, 0.08, 12).rotateZ(Math.PI / 2), toon(0x4a2e14), [dx, 0.12, dz]);
    c.position.set(x, 0, 1.75);
    scene.add(c);
    mesh(scene, new THREE.BoxGeometry(0.6, 0.5, 0.05), new THREE.MeshBasicMaterial({ color: 0x9ad8ff }), [x, 0.55, 2.49], { cast: false });
  }
  // hammocks
  const hamTex = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,90,50,0.6)'; g.lineWidth = 2; for (let x = 0; x < w; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } });
  for (const [x, z] of [[-3.3, 1.3], [-0.8, 1.6], [4.2, 1.2]]) {
    const geo = new THREE.PlaneGeometry(2.4, 0.9, 20, 4);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 2.4 + 0.5; p.setZ(i, -Math.sin(Math.PI * u) * 0.55); }
    geo.rotateX(Math.PI / 2);
    geo.computeVertexNormals();
    mesh(scene, geo, toon(0xffffff, { map: hamTex, side: THREE.DoubleSide }), [x, 3.35, z]);
    rope(scene, [v3(x - 1.2, 3.35, z), v3(x - 1.6, 3.85, z)], 0.02);
    rope(scene, [v3(x + 1.2, 3.35, z), v3(x + 1.6, 3.85, z)], 0.02);
  }
  // swinging lanterns
  const lanterns = [];
  for (const [x, z] of [[0.6, 0.2], [-2.6, 0.1], [-5.2, 0.3], [3.4, 0.1]]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 3.95, z);
    scene.add(pivot);
    rope(pivot, [v3(0, 0, 0), v3(0, -0.45, 0)], 0.015, 0x222222);
    lanternMesh(pivot, [0, -0.75, 0]);
    const l = new THREE.PointLight(0xffa64d, 7, 8.5, 1.3);
    l.position.set(0, -0.75, 0);
    pivot.add(l);
    lanterns.push({ pivot, l });
  }
  // god rays through deck gaps
  const rayTex = gradTex([[0, 'rgba(255,220,150,0.5)'], [1, 'rgba(255,200,120,0)']]);
  const rayMat = new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (const [x, z, rz] of [[-0.6, -0.8, 0.25], [-1.9, 0.2, 0.3], [-3.4, -0.6, 0.22], [-4.6, 0.6, 0.28], [1.0, 0.6, 0.05]]) {
    const r = mesh(scene, new THREE.PlaneGeometry(0.45, 4.4), rayMat, [x, 2.0, z], { cast: false, recv: false });
    r.rotation.set(0, 0.6, rz);
    const r2 = r.clone();
    r2.rotation.y += Math.PI / 2;
    scene.add(r2);
  }
  // porthole
  const port = new THREE.Group();
  part(port, new THREE.TorusGeometry(0.42, 0.08, 12, 36), toon(0xd4a017), [0, 0, 0], { ol: 0.01 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; mesh(port, new THREE.SphereGeometry(0.03, 8, 6), toon(0xb08a17), [Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.06]); }
  mesh(port, new THREE.CircleGeometry(0.4, 32), new THREE.MeshBasicMaterial({ color: 0xf4fbff, fog: false }), [0, 0, -0.01], { cast: false });
  port.position.set(-5.6, 2.2, -2.42);
  scene.add(port);
  const pglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(200,235,255,0.9)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  pglow.scale.set(2.2, 2.2, 1);
  pglow.position.set(-5.6, 2.2, -2.3);
  scene.add(pglow);
  const beam = mesh(scene, new THREE.CylinderGeometry(0.4, 1.0, 3, 20, 1, true), new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, opacity: 0.5, fog: false }), [-5.6, 1.85, -0.9], { cast: false, recv: false });
  beam.rotation.x = Math.PI / 2 + 0.25;
  // dust
  const N = 600, dpos = new Float32Array(N * 3), rndm = mulberry(3);
  for (let i = 0; i < N; i++) { dpos[i * 3] = -7 + rndm() * 14; dpos[i * 3 + 1] = rndm() * 4; dpos[i * 3 + 2] = -2.4 + rndm() * 4.8; }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 0.035, color: 0xffd9a0, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, map: glowTex('rgba(255,255,255,1)') }));
  scene.add(dust);
  const dustBase = Float32Array.from(dpos);
  const A = { cat: makeCat(), rats: Array.from({ length: 6 }, () => makeRat()) };
  scene.add(A.cat.root, ...A.rats.map((r) => r.root));
  return { scene, lanterns, dust, dustBase, A };
}

// ---------------------------------------------------------------- camera path (time-parameterised Hermite => no cuts)
const PATH_A = [
  [0.0, [-2.5, 3.12, 6.3], [-2.98, 2.95, 7.6]],
  [0.6, [-1.15, 3.65, 6.3], [-3.0, 3.05, 6.85]],
  [1.3, [1.0, 5.4, 9.2], [-2.6, 3.6, 5.2]],
  [2.0, [3.6, 8.6, 15.6], [-1.4, 4.4, 2.5]],
  [2.55, [4.2, 9.0, 16.2], [-0.6, 4.6, 1.5]],
  [2.95, [5.3, 5.0, 4.7], [2.1, 4.2, -0.6]],
  [3.4, [4.2, 4.6, 3.3], [2.0, 4.3, -0.6]],
  [4.0, [2.63, 4.7, 2.95], [1.8, 4.2, -0.5]],
  [4.5, [0.48, 5.1, 2.66], [1.2, 3.5, 0.2]],
  [4.9, [1.0, 4.5, 1.4], [1.0, 3.1, 0.62]],
  [5.2, [1.0, 3.3, 0.64], [1.0, 2.0, 0.55]],
];
const PATH_B = [
  [5.2, [1.0, 4.35, 0.62], [1.0, 3.0, 0.55]],
  [5.55, [0.95, 3.1, 0.75], [0.2, 1.8, -0.5]],
  [6.3, [0.3, 1.55, 1.3], [-1.6, 1.1, -1.3]],
  [7.4, [-0.9, 1.25, 1.4], [-2.9, 1.05, -1.4]],
  [8.5, [-2.0, 1.15, 1.35], [-3.8, 1.0, -1.5]],
  [9.4, [-2.7, 1.1, 1.25], [-4.3, 1.0, -1.5]],
  [9.75, [-3.2, 1.45, 0.9], [-4.0, 1.25, -1.5]],
  [10.4, [-4.2, 1.8, 0.6], [-5.0, 1.4, -1.6]],
  [11.0, [-5.2, 2.15, -0.6], [-5.6, 2.2, -2.5]],
  [11.6, [-5.6, 2.2, -2.28], [-5.6, 2.2, -3.5]],
];
const PATH_C = [
  [11.6, [-4.6, 1.7, -3.2], [-4.0, 2.0, -12]],
  [12.0, [-3.6, 2.3, -9.0], [1.0, 3.0, -40]],
  [12.6, [-1.0, 4.6, -20.0], [4.5, 3.4, -42]],
  [13.15, [1.8, 7.2, -31.5], [5.6, 3.9, -41.8]],
  [13.45, [3.0, 7.0, -34.0], [5.8, 4.4, -41.8]],
  [13.9, [4.5, 7.4, -30.0], [6.6, 5.6, -41.5]],
  [14.6, [10.0, 6.4, -12.0], [4.0, 4.4, -40]],
  [15.2, [8.0, 5.8, 4.0], [2.9, 3.4, -38]],
  [15.6, [7.85, 5.65, 4.7], [2.8, 3.2, -38]],
];
function hermitePath(keys, t, idx) {
  const n = keys.length;
  if (t <= keys[0][0]) return v3(...keys[0][idx]);
  if (t >= keys[n - 1][0]) return v3(...keys[n - 1][idx]);
  let i = 0;
  while (keys[i + 1][0] < t) i++;
  const [t0, t1] = [keys[i][0], keys[i + 1][0]];
  const p0 = v3(...keys[i][idx]), p1 = v3(...keys[i + 1][idx]);
  const tan = (j) => {
    const a = keys[Math.max(0, j - 1)], b = keys[Math.min(n - 1, j + 1)];
    return v3(...b[idx]).sub(v3(...a[idx])).divideScalar(b[0] - a[0]);
  };
  const m0 = tan(i).multiplyScalar(t1 - t0), m1 = tan(i + 1).multiplyScalar(t1 - t0);
  const s = (t - t0) / (t1 - t0), s2 = s * s, s3 = s2 * s;
  return p0.multiplyScalar(2 * s3 - 3 * s2 + 1).add(m0.multiplyScalar(s3 - 2 * s2 + s)).add(p1.multiplyScalar(-2 * s3 + 3 * s2)).add(m1.multiplyScalar(s3 - s2));
}
function shake(t) {
  let a = 0;
  if (t > 9.45 && t < 9.8) a = 0.04 * Math.sin(Math.PI * ramp(t, 9.45, 9.8));
  if (t > 13.45 && t < 14.0) a = 0.12 * Math.sin(Math.PI * ramp(t, 13.45, 14.0));
  return v3(Math.sin(t * 91) * a, Math.sin(t * 77 + 1) * a, Math.sin(t * 63 + 2) * a);
}

// ---------------------------------------------------------------- captions
let LINES = null;
const START = { n1: 0.25, cap: 3.0, n2: 5.35, n3: 9.75, n4: 11.85, n5: 13.75 };
const HILITE = new Set(['CAT', 'KITTENS!', 'RATS', 'DISEASE.', 'HUNTED', 'NO', 'CAT...', 'BRAND-NEW', 'CREW.']);
let CHUNKS = [];
function buildCaptions() {
  CHUNKS = [];
  for (const key of Object.keys(START)) {
    const { text, duration } = LINES[key];
    const words = text.toUpperCase().split(/\s+/);
    const wts = words.map((w) => w.length + 2 + (/[,.!]$/.test(w) ? 3 : 0));
    const total = wts.reduce((a, b) => a + b, 0);
    let acc = 0;
    const times = words.map((w, i) => { const s = START[key] + (acc / total) * duration; acc += wts[i]; return s; });
    let i = 0;
    while (i < words.length) {
      const take = (i + 1 < words.length && !/[,.!]$/.test(words[i]) && (words[i].length + words[i + 1].length) <= 13) ? 2 : 1;
      CHUNKS.push({ words: words.slice(i, i + take), start: times[i], end: i + take < words.length ? times[i + take] : START[key] + duration + 0.2 });
      i += take;
    }
  }
}
function drawCaption(g, t) {
  const c = CHUNKS.find((k) => t >= k.start && t < k.end);
  if (!c) return;
  const age = t - c.start;
  const sc = age < 0.06 ? lerp(0.75, 1.12, age / 0.06) : age < 0.14 ? lerp(1.12, 1.0, (age - 0.06) / 0.08) : 1;
  g.save();
  g.translate(W / 2, H * 0.71);
  g.scale(sc, sc);
  g.font = '900 104px Inter';
  g.textBaseline = 'middle';
  const widths = c.words.map((w) => g.measureText(w).width);
  const space = 26;
  let x = -(widths.reduce((a, b) => a + b, 0) + space * (c.words.length - 1)) / 2;
  c.words.forEach((w, i) => {
    g.lineJoin = 'round';
    g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 18; g.shadowOffsetY = 8;
    g.lineWidth = 22; g.strokeStyle = '#000';
    g.strokeText(w, x, 0);
    g.shadowColor = 'transparent';
    g.fillStyle = HILITE.has(w) ? '#ffd400' : '#ffffff';
    g.fillText(w, x, 0);
    x += widths[i] + space;
  });
  g.restore();
}

// ---------------------------------------------------------------- acting
const GP0 = v3(-3, 1.33, 9.0), GP1 = v3(-3, 3.63, 2.8);
const RIVAL = v3(6, 0, -42);
const RAT_SPOTS = [[1.5, -42.8], [9.5, -41.0], [4.6, -43.4], [11.5, -42.6], [8.0, -43.5], [5.0, -40.6], [10.2, -43.2], [2.2, -42.2], [7.4, -40.5], [11.8, -41.6]];
let CAM = v3();

function faceYaw(obj, worldPos, baseYaw, k) {
  const cy = Math.atan2(CAM.x - worldPos.x, CAM.z - worldPos.z);
  obj.rotation.y = lerpAngle(baseYaw, cy, k);
}
function placeIn(parent, obj, worldPos, origin = null) {
  if (obj.parent !== parent) parent.add(obj);
  obj.position.copy(origin ? worldPos.clone().sub(origin) : worldPos);
}
const HOLD_ARMS = { armLx: -0.95, armRx: -0.95, armLz: 0.0, armRz: 0.0, elbowL: -1.15, elbowR: -1.15, elbowLz: -0.25, elbowRz: -0.25 };

function actOutdoor(O, t) {
  const A = O.A;
  // ocean
  const pos = O.water.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = O.base[i * 3], z = O.base[i * 3 + 2];
    pos.array[i * 3 + 1] = 0.28 * Math.sin(0.16 * x + t * 1.3) + 0.22 * Math.sin(0.21 * z - t * 1.1) + 0.12 * Math.sin(0.45 * (x + z) + t * 2.1);
  }
  pos.needsUpdate = true;
  O.foams.forEach((f, i) => { f.material.opacity = 0.75 + 0.25 * Math.sin(t * 2 + i); f.scale.set(1 + 0.03 * Math.sin(t * 1.7 + i), 1, 1 + 0.05 * Math.sin(t * 1.3 + i)); });
  O.sparkles.material.opacity = 0.55 + 0.45 * Math.sin(t * 7);
  const sp = O.sparkles.geometry.attributes.position;
  for (let i = 0; i < sp.count; i++) sp.array[i * 3 + 1] = (Math.sin(t * 6 + i * 1.7) > 0.75 ? 0.45 : -5);
  sp.needsUpdate = true;
  // ships rock gently
  O.hero.rotation.set(Math.sin(t * 1.1) * 0.012, 0, Math.sin(t * 0.8) * 0.008);
  O.hero.position.y = Math.sin(t * 1.3) * 0.05;
  O.rival.rotation.set(Math.sin(t * 1.0 + 1) * 0.014, 0, Math.sin(t * 0.9 + 2) * 0.01);
  O.rival.position.y = Math.sin(t * 1.2 + 1) * 0.06;
  animateCloth(O.hero, t, 0);
  animateCloth(O.rival, t, 2);
  O.wheel.rotation.z = t > 13.4 ? (t - 13.4) * 9 + Math.sin(t * 7) * 0.6 : 0;
  // keep the sun's shadow box on the action
  const focus = t < 11.6 ? v3(0, 3, 2) : t < 14.2 ? v3(6, 3, -42) : v3(5, 3, -10);
  O.sun.position.copy(focus).add(v3(25, 45, 22));
  O.sun.target.position.copy(focus);

  // --- deckhand + cat
  const D = A.deckhand, C = A.cat;
  if (t < 2.6) {
    const u = 0.2 + 0.6 * (t / 2.6);
    const p = lerpV(GP0, GP1, u);
    placeIn(O.scene, D.root, p);
    faceYaw(D.root, p, Math.PI, 0.3);
    const wk = walk(t * 7.5, 0.8);
    posePerson(D, { ...wk, ...HOLD_ARMS, hipsX: 0.1, t, eyes: 'half', mouth: 'flat', headX: -0.05 });
  } else if (t < 11.6) {
    const p = v3(0.1, 3.13, -0.3);
    placeIn(O.hero, D.root, p);
    faceYaw(D.root, p, 1.73, 0.45);
    posePerson(D, { ...HOLD_ARMS, bob: Math.sin(t * 2) * 0.005, t, eyes: 'half', mouth: 'flat', headY: -0.3, brow: -0.1 });
  } else {
    const p = v3(6.15, 3.13, -0.45);
    placeIn(O.hero, D.root, p);
    faceYaw(D.root, p, 0, 0.85);
    const shrug = t > 14.4 ? smooth(ramp(t, 14.4, 14.7)) : 0;
    posePerson(D, { t, eyes: 'half', mouth: t > 14.5 ? 'smirk' : 'flat', armLz: 0.2 + shrug * 0.6, armRz: 0.2 + shrug * 0.6, elbowL: -shrug * 1.2, elbowR: -shrug * 1.2, headZ: shrug * 0.12, brow: shrug * 0.2 });
  }
  if (t < 11.6) {
    if (C.root.parent !== D.J.carry) D.J.carry.add(C.root);
    C.root.position.set(0, -0.36, 0.02);
    C.root.rotation.set(0, 0, 0);
    C.root.scale.setScalar(0.95);
    C.shadow.visible = false;
    poseCat(C, 'held', t);
  } else {
    const p = v3(7.45, 3.59, 0.05);
    placeIn(O.hero, C.root, p);
    C.root.scale.setScalar(1.1);
    C.shadow.visible = true;
    faceYaw(C.root, p, -0.6, 0.7);
    poseCat(C, t > 14.25 ? 'lick' : 'sit', t);
  }

  // --- captain
  {
    const Cp = A.captain;
    const p = v3(2.0, 3.13, -0.6);
    Cp.root.position.copy(p);
    faceYaw(Cp.root, p, -1.41, 0.55);
    let q = { t, eyes: 'open', mouth: 'smirk', armLx: -0.55, elbowL: -1.4, armLz: 0.35, armRx: -0.55, elbowR: -1.4, armRz: 0.35 };
    if (t > 2.6 && t < 4.65) {
      const o = Math.abs(Math.sin(t * 17));
      q = { ...q, mouth: 'laugh', open: 0.25 + 0.75 * o, armRz: 1.45 + Math.sin(t * 20) * 0.05, armRx: -0.35, elbowR: -0.15, brow: 0.25, torsoX: -0.06 + Math.sin(t * 34) * 0.03, bob: Math.sin(t * 34) * 0.012, headX: -0.08 };
    } else if (t >= 4.65) {
      const o = Math.abs(Math.sin(t * 26));
      q = { ...q, mouth: 'laugh', open: 0.6 + 0.4 * o, eyes: 'closed', headX: -0.4, torsoX: -0.2 + Math.sin(t * 52) * 0.05, bob: Math.sin(t * 52) * 0.02, brow: -0.2 };
    }
    posePerson(Cp, q);
  }

  // --- rival captain (lives on the rival ship)
  {
    const Rv = A.rival;
    const R0 = v3(5.0, 3.13, -41.0), R1 = v3(9.15, 7.6, -41.55);
    if (t < 13.45) {
      Rv.root.position.copy(R0.clone().sub(RIVAL));
      faceYaw(Rv.root, R0, 0, 0.6);
      posePerson(Rv, { t, eyes: 'smug', mouth: 'grin', armLz: 0.75, armLx: 0.15, elbowLz: -1.9, armRx: -1.25, armRz: 0.25, elbowR: -1.75, headZ: 0.08, brow: -0.25, headX: -0.05 + Math.sin(t * 2) * 0.02 });
      Rv.shadow.visible = true;
    } else {
      const k = smooth(ramp(t, 13.45, 13.8));
      const p = lerpV(R0, R1, k);
      p.y += Math.sin(Math.PI * k) * 1.5;
      Rv.root.position.copy(p.sub(RIVAL));
      faceYaw(Rv.root, R0, 0, 0.6);
      Rv.shadow.visible = k < 0.2;
      posePerson(Rv, { t, eyes: 'wide', mouth: 'scream', open: 0.6 + 0.4 * Math.abs(Math.sin(t * 30)), armLz: 2.75, armRz: 2.75, elbowL: -0.2, elbowR: -0.2, legL: Math.sin(t * 24) * 0.7, legR: -Math.sin(t * 24) * 0.7, kneeL: 0.6, kneeR: 0.6, sweat: true, hat: false, browUp: 0.04, look: Math.sin(t * 25) * 0.5 });
    }
  }
  // --- flying top hat
  if (t >= 13.45 && t < 13.95) {
    const k = ramp(t, 13.45, 13.95);
    const p = lerpV(v3(5.0, 5.2, -41.0), v3(3.0, 4.2, -41.45), k);
    p.y += Math.sin(Math.PI * k) * 1.6;
    A.flyHat.visible = true;
    A.flyHat.position.copy(p);
    A.flyHat.rotation.set(k * 6, k * 9, k * 2);
    A.flyHat.scale.setScalar(lerp(1, 0.5, k));
  } else A.flyHat.visible = false;
  // --- rat at the wheel
  {
    const Wr = A.wheelRat;
    Wr.root.visible = t > 13.3;
    if (Wr.root.visible) {
      const pop = smooth(ramp(t, 13.3, 13.45));
      Wr.root.position.copy(v3(3.0, 3.59, -41.45).sub(RIVAL));
      Wr.root.rotation.y = 0;
      Wr.root.scale.setScalar(Math.max(0.01, pop) * 1.6);
      poseRat(Wr, { pose: 'steer', hat: t >= 13.95, t });
    }
  }
  // --- swarm
  A.rats.forEach((r, i) => {
    const t0 = 13.32 + i * 0.035;
    r.root.visible = t >= t0;
    if (!r.root.visible) return;
    const k = smooth(ramp(t, t0, t0 + 0.4));
    const [tx, tz] = RAT_SPOTS[i];
    const p = lerpV(v3(6.5, 3.13, -42), v3(tx, 3.13, tz), k);
    p.y += Math.sin(Math.PI * k) * 1.4;
    r.root.position.copy(p.sub(RIVAL));
    r.root.scale.setScalar(1.5);
    r.root.rotation.y = k < 1 ? Math.atan2(tx - 6.5, tz + 42) : lerpAngle(Math.atan2(tx - 6.5, tz + 42), Math.atan2(CAM.x - tx, CAM.z - tz), 0.8);
    poseRat(r, { pose: k < 1 ? 'run' : 'cheer', t: t + i });
  });
  // --- gulls
  A.gulls.forEach((g, i) => {
    g.root.visible = t < 5.2 || t > 11.6;
    const a = t * 0.55 + i * 1.6;
    const c = t < 5.2 ? v3(-1, 12 + i * 1.5, 4) : v3(6, 14 + i, -38);
    g.root.position.set(c.x + Math.cos(a) * (7 + i * 2), c.y + Math.sin(t * 2 + i) * 0.8, c.z + Math.sin(a) * 6);
    g.root.rotation.set(0, -a, 0.35);
    poseGull(g, t + i * 0.3);
  });
}

function actHold(Hd, t) {
  const A = Hd.A;
  Hd.lanterns.forEach(({ pivot, l }, i) => {
    pivot.rotation.z = Math.sin(t * 1.4 + i * 1.3) * 0.13;
    pivot.rotation.x = Math.sin(t * 1.1 + i) * 0.06;
    l.intensity = 7 + Math.sin(t * 13 + i * 2) * 0.9 + Math.sin(t * 29 + i) * 0.5;
  });
  const d = Hd.dust.geometry.attributes.position;
  for (let i = 0; i < d.count; i++) {
    d.array[i * 3] = Hd.dustBase[i * 3] + Math.sin(t * 0.4 + i) * 0.15;
    d.array[i * 3 + 1] = (Hd.dustBase[i * 3 + 1] + t * 0.05 + Math.sin(t * 0.7 + i * 3) * 0.05) % 4;
  }
  d.needsUpdate = true;
  // rats: [x, y, z, yaw, food, stink]
  const RATS = [
    [-0.5, 1.2, -1.6, 0.6, true, false],
    [-1.6, 1.2, -1.55, -0.4, true, true],
    [-1.05, 0.33, -0.4, 0.9, false, false], // gnawing the rope coil
    [-2.7, 1.2, -1.6, 0.3, true, true],
    [-3.8, 1.2, -1.55, -0.7, true, false],
    [-0.2, 0.62, -0.5, 0.2, true, true], // on the biscuit sack
  ];
  RATS.forEach(([x, y, z, yaw, food, stink], i) => {
    const r = A.rats[i];
    const flee = 9.5 + i * 0.07;
    if (t <= flee) {
      r.root.visible = true;
      r.root.position.set(x, y, z);
      r.root.rotation.y = yaw + Math.sin(t * 1.5 + i) * 0.15;
      r.root.scale.setScalar(1.15);
      poseRat(r, { pose: 'chew', food, stink, t: t + i * 0.37 });
      return;
    }
    if (i === 4) { // the escapee dives out of the porthole
      const kk = smooth(ramp(t, 9.8, 11.15));
      const p = lerpV(v3(x, y, z), v3(-5.6, 2.2, -2.45), kk);
      p.y += Math.sin(Math.PI * kk) * 0.8;
      r.root.visible = t < 11.15;
      r.root.position.copy(p);
      r.root.rotation.y = -2.2;
      r.root.scale.setScalar(1.15 * (1 - smooth(ramp(t, 10.95, 11.15))) + 0.001);
      poseRat(r, { pose: 'run', t: t * 1.5 + i });
      return;
    }
    const k = ramp(t, flee, flee + 1.4);
    const p = v3(x - k * 4.5, y + Math.abs(Math.sin(t * 14 + i)) * 0.06, z - 0.15);
    r.root.visible = p.x > -6.6 && k < 0.98;
    r.root.position.copy(p);
    r.root.rotation.y = -Math.PI / 2;
    poseRat(r, { pose: 'run', t: t * 1.5 + i });
  });
  // cat
  const C = A.cat;
  if (t < 9.42) { C.root.visible = false; return; }
  C.root.visible = true;
  C.root.scale.setScalar(1.15);
  if (t < 9.85) {
    const k = ramp(t, 9.42, 9.85);
    const p = lerpV(v3(-2.35, 1.1, 1.45), v3(-3.8, 1.2, -1.45), smooth(k));
    p.y += Math.sin(Math.PI * k) * 0.5;
    C.root.position.copy(p);
    C.root.rotation.y = Math.atan2(-1.45, -2.9);
    C.shadow.visible = false;
    poseCat(C, 'pounce', t);
  } else if (t < 10.9) {
    const k = ramp(t, 9.85, 10.9);
    C.root.position.set(lerp(-3.8, -5.0, k), 1.2, -1.55);
    C.root.rotation.y = -Math.PI / 2;
    C.shadow.visible = true;
    poseCat(C, 'run', t);
  } else {
    const k = smooth(ramp(t, 10.9, 11.2));
    const p = lerpV(v3(-5.0, 1.2, -1.55), v3(-4.85, 1.2, -1.75), k);
    C.root.position.copy(p);
    C.root.rotation.y = lerpAngle(-Math.PI / 2, -2.6, k);
    poseCat(C, k < 1 ? 'run' : 'sit', t);
  }
}

// ---------------------------------------------------------------- renderer & frame loop
let renderer, camera, composer, renderPass, bloom, out2d, outCtx;

export async function setup() {
  LINES = await (await fetch('audio/vo/lines.json')).json();
  buildCaptions();
  await document.fonts.load('900 104px Inter');
  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  camera = new THREE.PerspectiveCamera(52, W / H, 0.04, 900);
  initSharedTex();
  OUT = buildOutdoor();
  HOLD = buildHold();
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  renderPass = new RenderPass(OUT.scene, camera);
  composer.addPass(renderPass);
  bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.35, 0.5, 0.9);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  out2d = document.createElement('canvas');
  out2d.width = W; out2d.height = H;
  outCtx = out2d.getContext('2d');
  document.body.appendChild(out2d);
}

function blurSubframes(t) {
  for (const [a, b] of [[2.5, 3.05], [5.0, 5.5], [9.4, 9.95], [11.35, 12.4], [13.35, 13.75], [14.3, 14.9]]) if (t >= a && t <= b) return 4;
  return 1;
}

function renderAt(t) {
  let scene, pos, look;
  const seg = t < 5.2 ? 'A' : t < 11.6 ? 'B' : 'C';
  const path = seg === 'A' ? PATH_A : seg === 'B' ? PATH_B : PATH_C;
  pos = hermitePath(path, t, 1);
  look = hermitePath(path, t, 2);
  const sh = shake(t);
  camera.position.copy(pos.add(sh));
  camera.up.set(0, 1, 0);
  camera.lookAt(look.add(sh));
  CAM = camera.position.clone();
  if (seg === 'B') { scene = HOLD.scene; actHold(HOLD, t); bloom.threshold = 0.92; bloom.strength = 0.45; bloom.radius = 0.5; }
  else { scene = OUT.scene; actOutdoor(OUT, t); bloom.threshold = 1.05; bloom.strength = 0.25; bloom.radius = 0.4; }
  renderPass.scene = scene;
  composer.render();
}

export function renderFrame(i) {
  const t = i / FPS;
  const n = blurSubframes(t);
  const g = outCtx;
  for (let k = 0; k < n; k++) {
    const tt = t + (n > 1 ? (k / (n - 1) - 0.5) * (0.6 / FPS) : 0);
    renderAt(Math.max(0, tt));
    g.globalAlpha = 1 / (k + 1);
    g.drawImage(renderer.domElement, 0, 0);
  }
  g.globalAlpha = 1;
  const inHold = t >= 5.2 && t < 11.6;
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.62);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, inHold ? 'rgba(0,0,0,0.55)' : 'rgba(0,0,0,0.2)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  const black = t < 5.2 ? smooth(ramp(t, 5.02, 5.2)) : 1 - smooth(ramp(t, 5.2, 5.42));
  if (black > 0 && t < 5.5) { g.fillStyle = `rgba(3,2,1,${black})`; g.fillRect(0, 0, W, H); }
  const white = t < 11.6 ? smooth(ramp(t, 11.42, 11.6)) : 1 - smooth(ramp(t, 11.6, 11.9));
  if (white > 0 && t > 11.3 && t < 12.0) { g.fillStyle = `rgba(244,251,255,${white})`; g.fillRect(0, 0, W, H); }
  drawCaption(g, t);
  return out2d.toDataURL('image/jpeg', 0.92);
}
