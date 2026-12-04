// "Jensen's Master Plan" — our own look: colourful real-looking sets + flat 2.5D puppets, one flowing camera.
// A. a gold-rush valley at sunset (hook + ending, the loop frame) -> [white]
// B. a blue-hour street: the 1993 diner booth, the kid's bedroom -> [white, into the TV]
// C. inside the chip: a city of tiny workers doing sums -> [dark]
// O. a bright office: the 2006 lab, the boardroom -> [dark]
// B. the 2012 student bedroom -> [white, into the monitor]
// D. a sunny coast road to the tiny lab -> [dark, through its door]
// H. the endless server hall -> [white]
// A. the valley: the shovel stand, $5 trillion, fireworks, back to the card in his hand (loops to frame 1).
// Generic look-alike puppets only: no real faces, no logos, no invented quotes. Everything is a pure function of t.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { v3, lerp, smooth, ramp, mulberry, canvasTex, woodTex, glowTex, std, mesh, noOcclude, ballistic } from './core.js';
import { makePerson, exprAt, poseAt, setPuppetLight, drawPerson, CW, CH, GY, PX } from './puppet.js';
import { normalTex, bumpy, ripples, makeGrass, makeFlowers, makeTree as leafyTree, makeBush, makeClouds } from './nature.js';

// ---------------------------------------------------------------- timeline (voice starts are in events.json)
export const JOINS = [
  { t: 6.18, kind: 'white', pre: 0.22, post: 0.35 },   // valley -> 1993 street
  { t: 23.67, kind: 'white', pre: 0.26, post: 0.35 },  // into the kid's TV -> inside the chip
  { t: 28.2, kind: 'dark', pre: 0.26, post: 0.36 },    // down between the workers -> the 2006 lab
  { t: 38.5, kind: 'dark', pre: 0.26, post: 0.4 },     // into the investor's dark suit -> the 2012 bedroom
  { t: 46.16, kind: 'white', pre: 0.24, post: 0.35 },  // into the monitor -> the coast road
  { t: 54.0, kind: 'dark', pre: 0.26, post: 0.38 },    // through the lab door -> the server hall
  { t: 60.37, kind: 'white', pre: 0.24, post: 0.35 },  // up into the light -> the valley
];
const JT = JOINS.map((j) => j.t);
const segIdx = (t) => { let i = 0; while (i < JT.length && t >= JT[i]) i++; return i; };
const LOOK_OF = [0, 1, 2, 3, 1, 4, 5, 0];           // segment index -> look
const segOf = (t) => LOOK_OF[segIdx(t)];

// ---------------------------------------------------------------- set origins (metres)
const BX = 400, CX = -400, OZ = 400, DX = 800, HX = -800;
const b3 = (x, y, z) => v3(BX + x, y, z), c3 = (x, y, z) => v3(CX + x, y, z), o3 = (x, y, z) => v3(x, y, OZ + z), d3 = (x, y, z) => v3(DX + x, y, z), h3 = (x, y, z) => v3(HX + x, y, z);

const JP = v3(0.6, 0, 0.6);                          // Jensen in the valley (hook + ending)
const STAND = v3(-1.25, 0, -0.35);                    // his shovel stand
const BOARD = v3(-6.5, 0, -12.5);                     // the value billboard on the slope
const MINE = v3(-15, 0, -24);                         // the mine mouth in the hillside
// B: the diner booth (table end-on to the window), the kid's room across the street, the student's room
const TABLE = b3(-1.5, 0.75, -6.25);
const JB = b3(-0.62, -0.4, -6.3), FAP = b3(-2.38, -0.4, -5.95), FBP = b3(-2.38, -0.4, -6.62);
const KIDP = b3(2.2, -0.22, 8.2), TVP = b3(3.45, 0.62, 9.55);
const STUP = b3(-12.35, -0.32, 8.75), MONP = b3(-11.47, 1.13, 9.73), PCP = b3(-12.55, 0, 10.3);
// C: the die plaza
const JC = c3(0, 0, 10.6);
// O: lab + boardroom
const JL = o3(-6.6, 0, -1.25), SCIP = o3(-4.45, 0, -1.95), MONEY = o3(-1.7, 0, -2.3), JL2 = o3(2.25, 0, -0.75);
const INVP = [o3(3.2, -0.42, -2.95), o3(4.5, -0.42, -2.95), o3(5.8, -0.42, -2.95)];
// D: coast road, the lab
const LABDOOR = d3(10.2, 0, -5.0), JD = d3(8.6, 0, -2.6), LAP = [d3(9.15, 0, -4.5), d3(11.25, 0, -4.5)];

function runPos(A, B, t0, t1, t, e = 0.35) {
  const L = A.distanceTo(B), T = t1 - t0;
  const vmax = L / (T - e);
  let s;
  if (t <= t0) s = 0; else if (t >= t1) s = L;
  else { const u = t - t0; s = u < e ? 0.5 * (vmax / e) * u * u : u > T - e ? L - 0.5 * (vmax / e) * (T - u) ** 2 : vmax * (u - e / 2); }
  return A.clone().lerp(B, L ? s / L : 0);
}
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const rep = (tx, a, b) => { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(a, b); return tx; };
const FONT = (px) => `900 ${px}px Inter`;

// ---------------------------------------------------------------- textures
function speckle(base, seed, spots, dots, cols = ['255,240,210', '60,40,20']) {
  const r = mulberry(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < spots; i++) { g.fillStyle = `rgba(${r() > 0.5 ? cols[0] : cols[1]},${0.05 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 70, 10 + r() * 34, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < dots; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${0.1 * r()})` : `rgba(0,0,0,${0.12 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); }
  });
}
function meadowTex() {
  const r = mulberry(47);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#8aa04a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '200,170,80' : '110,130,50'},${0.25 + r() * 0.3})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 70, 12 + r() * 30, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 12000; i++) { g.strokeStyle = r() > 0.5 ? `rgba(230,220,120,${0.35 * r()})` : `rgba(50,70,20,${0.35 * r()})`; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - 3 - r() * 5); g.stroke(); }
  });
}
function checkerTex(a, b, n = 8) {
  return canvasTex(256, 256, (g, w, h) => { const s = w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * s, y * s, s, s); } g.fillStyle = 'rgba(0,0,0,0.05)'; for (let i = 0; i < 2000; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 2); });
}
function stripesTex(a, b, n = 8, vertical = true) {
  return canvasTex(256, 256, (g, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; if (vertical) g.fillRect((i * w) / n, 0, w / n + 1, h); else g.fillRect(0, (i * h) / n, w, h / n + 1); } });
}
function labelTex(lines, { bg = 'rgba(0,0,0,0)', fg = '#222', w = 512, h = 160, font = FONT(52), stroke = null } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((ln, i) => {
      const [txt, f, col] = Array.isArray(ln) ? ln : [ln, font, fg];
      g.font = f || font; const y = (h * (i + 0.5)) / lines.length + 2;
      if (stroke) { g.lineWidth = 10; g.strokeStyle = stroke; g.strokeText(txt, w / 2, y); }
      g.fillStyle = col || fg; g.fillText(txt, w / 2, y);
    });
  });
}
function pcbTex(seed, emissive) {
  const r = mulberry(seed);
  return canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = emissive ? '#000' : '#2a2066'; g.fillRect(0, 0, w, h);
    if (!emissive) for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '120,100,255' : '10,0,40'},${0.12 * r()})`; g.fillRect(r() * w, r() * h, 3, 3); }
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (let i = 0; i < 70; i++) {
      let x = Math.round(r() * 32) * 32, y = Math.round(r() * 32) * 32;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { const d = Math.floor(r() * 4); const L = 32 * (1 + Math.floor(r() * 5)); if (d === 0) x += L; else if (d === 1) y += L; else if (d === 2) { x += L; y += L; } else { x += L; y -= L; } g.lineTo(x, y); }
      g.lineWidth = 5; g.strokeStyle = emissive ? (i % 3 ? '#2ee8d0' : '#ffc84a') : '#5a50b8'; g.stroke();
      g.fillStyle = emissive ? '#ffe08a' : '#c8b060'; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill();
    }
  });
}
function dieTex(emissive) {
  return canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = emissive ? '#000' : '#1c1a2a'; g.fillRect(0, 0, w, h);
    for (let x = 0; x <= w; x += 32) { g.fillStyle = emissive ? 'rgba(255,200,80,0.55)' : '#3a3450'; g.fillRect(x, 0, 2, h); g.fillRect(0, x, w, 2); }
    g.strokeStyle = emissive ? '#ffcf4a' : '#8a7a3a'; g.lineWidth = 10; g.strokeRect(6, 6, w - 12, h - 12);
  });
}
function skylineTex(seed, night) {
  const r = mulberry(seed);
  return canvasTex(1024, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    let x = 0;
    while (x < w) {
      const bw = 30 + r() * 70, bh = 60 + r() * 180;
      g.fillStyle = night ? ['#232a4a', '#2a2448', '#1e2a40'][Math.floor(r() * 3)] : ['#8aa0c0', '#a0b0c8', '#7a90b0', '#b8c4d4'][Math.floor(r() * 4)];
      g.fillRect(x, h - bh, bw, bh);
      for (let yy = h - bh + 8; yy < h - 6; yy += 12) for (let xx = x + 5; xx < x + bw - 6; xx += 10) if (r() > (night ? 0.55 : 0.4)) { g.fillStyle = night ? `rgba(255,${200 + r() * 40},${120 + r() * 60},0.9)` : 'rgba(230,240,255,0.55)'; g.fillRect(xx, yy, 5, 6); }
      x += bw + r() * 6;
    }
  });
}
function rackTex() {
  const r = mulberry(5);
  return canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#101420'; g.fillRect(0, 0, w, h);
    for (let y = 8; y < h - 8; y += 24) { g.fillStyle = '#1a2032'; g.fillRect(8, y, w - 16, 20); for (let x = 16; x < w - 16; x += 14) if (r() > 0.35) { g.fillStyle = r() > 0.8 ? '#ffd24a' : r() > 0.4 ? '#3ad8ff' : '#2a7aff'; g.fillRect(x, y + 7, 6, 6); } }
  });
}
function rackEmis() {
  const r = mulberry(5);
  return canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (let y = 8; y < h - 8; y += 24) for (let x = 16; x < w - 16; x += 14) if (r() > 0.35) { g.fillStyle = r() > 0.8 ? '#ffd24a' : r() > 0.4 ? '#3ad8ff' : '#2a7aff'; g.fillRect(x, y + 7, 6, 6); }
  });
}
function nightDomeTex() {
  const r = mulberry(9);
  return canvasTex(1024, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#0b1240'); gr.addColorStop(0.35, '#1c2a78'); gr.addColorStop(0.47, '#5a4aa0'); gr.addColorStop(0.5, '#e07aa0'); gr.addColorStop(0.53, '#2a2a5a'); gr.addColorStop(1, '#101030');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) { const y = r() * h * 0.42; g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; g.fillRect(r() * w, y, r() > 0.9 ? 2.5 : 1.5, r() > 0.9 ? 2.5 : 1.5); }
  }, { srgb: true });
}
function softTex() {
  return canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
}
// a canvas texture redrawn only when its key changes
function dyn(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return { c, g: c.getContext('2d'), t, w, h, key: null, draw(key, fn) { if (key === this.key) return; this.key = key; fn(this.g, w, h); this.t.needsUpdate = true; } };
}
// particles (smoke, sparks, fireworks)
function makeParticles(n, additive = false) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('size', new THREE.BufferAttribute(new Float32Array(n), 1));
  geo.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(n), 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: softTex() }, scale: { value: 1000 } },
    transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `attribute float size; attribute float alpha; attribute vec3 color; varying float vA; varying vec3 vC; uniform float scale;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(2400.0, size * scale / max(0.1,-mv.z)); vA = alpha; vC = color; }`,
    fragmentShader: `uniform sampler2D map; varying float vA; varying vec3 vC;
      void main(){ float a = texture2D(map, gl_PointCoord).a * vA; if (a < 0.01) discard; gl_FragColor = vec4(vC, a);
        #include <colorspace_fragment>
      }`,
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5; noOcclude(pts);
  const S = { pts, mat, n, a: geo.attributes };
  S.clear = () => { for (let i = 0; i < n; i++) S.a.size.setX(i, 0); S.flush(); };
  S.flush = () => { for (const k of ['position', 'size', 'alpha', 'color']) S.a[k].needsUpdate = true; };
  return S;
}

// ---------------------------------------------------------------- props
function makeRobot(paint, glow) {
  const R = new THREE.Group();
  const pm = std(paint, { roughness: 0.32, metalness: 0.35 }), dk = std(0x2a2c32, { roughness: 0.5, metalness: 0.6 });
  const inner = new THREE.Group(); R.add(inner);
  mesh(inner, new THREE.BoxGeometry(0.5, 0.58, 0.32), pm, [0, 1.16, 0]);
  mesh(inner, new THREE.CylinderGeometry(0.12, 0.16, 0.18, 12), dk, [0, 0.82, 0]);
  mesh(inner, new THREE.CircleGeometry(0.1, 20), new THREE.MeshBasicMaterial({ color: glow }), [0, 1.2, 0.161], { cast: false });
  mesh(inner, new THREE.SphereGeometry(0.2, 20, 14), pm, [0, 1.63, 0]);
  mesh(inner, new THREE.BoxGeometry(0.3, 0.08, 0.06), new THREE.MeshBasicMaterial({ color: 0x8af6ff }), [0, 1.65, 0.17], { cast: false });
  mesh(inner, new THREE.CylinderGeometry(0.015, 0.015, 0.18, 6), dk, [0, 1.9, 0]);
  mesh(inner, new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: glow }), [0, 2.0, 0], { cast: false });
  const limb = (x, y, len, r) => { const p = new THREE.Group(); p.position.set(x, y, 0); inner.add(p); const g = new THREE.CylinderGeometry(r, r * 0.85, len, 10); g.translate(0, -len / 2, 0); mesh(p, g, dk); mesh(p, new THREE.SphereGeometry(r * 1.25, 10, 8), pm, [0, -len, 0]); return p; };
  R.userData = { inner, legs: [limb(-0.13, 0.8, 0.74, 0.07), limb(0.13, 0.8, 0.74, 0.07)], arms: [limb(-0.32, 1.38, 0.5, 0.055), limb(0.32, 1.38, 0.5, 0.055)] };
  return R;
}
function runCycle(R, ph, amt = 1) {
  const { legs, arms, inner } = R.userData;
  legs[0].rotation.x = Math.sin(ph) * 0.9 * amt; legs[1].rotation.x = -Math.sin(ph) * 0.9 * amt;
  arms[0].rotation.x = -Math.sin(ph) * 1.0 * amt; arms[1].rotation.x = Math.sin(ph) * 1.0 * amt;
  inner.position.y = Math.abs(Math.cos(ph)) * 0.08 * amt; inner.rotation.x = 0.18 * amt;
}
function chipShovel(mats) {
  const S = new THREE.Group();
  const hg = new THREE.CylinderGeometry(0.025, 0.025, 1.1, 8); hg.translate(0, 0.55, 0);
  mesh(S, hg, mats.handle);
  mesh(S, new THREE.BoxGeometry(0.26, 0.3, 0.03), mats.blade, [0, -0.13, 0]);
  mesh(S, new THREE.BoxGeometry(0.14, 0.14, 0.035), mats.gold, [0, -0.13, 0], { cast: false });
  return S;
}
// a puppet drawn once into a texture: crowds and instanced workers
function personTex(kind, expr, pose, prop = null, view = 45, t = 0.5) {
  const c = document.createElement('canvas'); c.width = CW; c.height = CH;
  drawPerson(c.getContext('2d'), { kind, t, e: exprAt([[0, expr]], 0), p: poseAt([[0, pose]], 0), blink: 0, talk: 0, breath: 0, walk: { phase: 0, amt: 0 }, view, prop });
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  return tx;
}
function crowdSprite(tex, s = 1) {
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, alphaTest: 0.5 }));
  m.center.set(0.5, (CH - GY) / CH); m.scale.set((CW / PX) * s, (CH / PX) * s, 1);
  return m;
}

// ================================================================================================
export function buildWorld(renderer, EVENTS, LINES) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(new THREE.Color(0xb0b6bc), 0.01);

  // ---------------- looks: 0 sunset valley, 1 blue-hour street, 2 inside the chip, 3 bright office, 4 sunny coast, 5 server hall
  const LOOKS = [
    { sun: v3(-0.82, 0.2, -0.42).normalize(), sky: [3.6, 2.4, 0.007, 0.86], env: 0.7, sunI: 3.4, sunC: 0xffb47a, hemi: [0xa8c0f0, 0xc08a50, 0.85], fog: [0xf2b890, 0.0042], cloud: 0xffc6a0, bg: 'sky' },
    { sun: v3(0.35, 0.55, 0.75).normalize(), sky: [2, 1, 0.004, 0.8], env: 0.32, sunI: 0.55, sunC: 0x9ab4ff, hemi: [0x6a7ad8, 0x2a2a48, 1.05], fog: [0x2a2a62, 0.012], cloud: 0x8888c0, bg: 'night', envI: 3 },
    { sun: v3(0.45, 0.8, 0.4).normalize(), sky: [2, 1, 0.004, 0.8], env: 0.45, sunI: 2.4, sunC: 0xfff0e0, hemi: [0x9a8aff, 0x1a3a5a, 1.1], fog: [0x1e1650, 0.016], cloud: 0x000000, bg: 0x1a1446, envI: 3 },
    { sun: v3(0.45, 0.62, 0.65).normalize(), sky: [1.8, 1.1, 0.004, 0.8], env: 1.0, sunI: 3.0, sunC: 0xfff4e6, hemi: [0xc4dcff, 0x9a8a78, 1.0], fog: [0xd8e6f4, 0.004], cloud: 0xffffff, bg: 'sky' },
    { sun: v3(0.42, 0.68, 0.6).normalize(), sky: [1.7, 0.9, 0.003, 0.78], env: 0.85, sunI: 3.4, sunC: 0xfff2e0, hemi: [0xa8c8f0, 0x8a9a6a, 0.8], fog: [0xc6dcf2, 0.0028], cloud: 0xffffff, bg: 'sky' },
    { sun: v3(0.3, 0.9, 0.3).normalize(), sky: [2, 1, 0.004, 0.8], env: 0.25, sunI: 0.5, sunC: 0x8ab0ff, hemi: [0x3a6aff, 0x0a0a20, 0.75], fog: [0x081434, 0.018], cloud: 0x000000, bg: 0x050a1c, envI: 3 },
  ];
  const sky = new Sky(); sky.scale.setScalar(9000);
  const su = sky.material.uniforms;
  noOcclude(sky); scene.add(sky);
  const pm = new THREE.PMREMGenerator(renderer);
  const ENVS = LOOKS.map((L) => {
    const es = new THREE.Scene(); const s2 = new Sky(); s2.scale.setScalar(9000);
    const u = s2.material.uniforms;
    [u.turbidity.value, u.rayleigh.value, u.mieCoefficient.value, u.mieDirectionalG.value] = L.sky;
    u.sunPosition.value.copy(L.sun).multiplyScalar(1000); es.add(s2);
    return pm.fromScene(es, 0.04).texture;
  });
  const night = mesh(scene, new THREE.SphereGeometry(3000, 48, 24), new THREE.MeshBasicMaterial({ map: nightDomeTex(), side: THREE.BackSide, fog: false, depthWrite: false }), [0, 0, 0], { cast: false, recv: false });
  night.renderOrder = -2; noOcclude(night);
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.5); scene.add(hemi);
  // three warm/cool practical lights, moved to whichever set is on screen
  const PL = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffd8a0, 0, 14, 1.6); scene.add(l); return l; });
  const setPL = (i, pos, col, I, dist = 14) => { PL[i].position.copy(pos); PL[i].color.setHex(col); PL[i].intensity = I; PL[i].distance = dist; };
  const CLOUDS = makeClouds(18); scene.add(CLOUDS);
  function applyLook(i, cp) {
    const L = LOOKS[i];
    [su.turbidity.value, su.rayleigh.value, su.mieCoefficient.value, su.mieDirectionalG.value] = L.sky;
    su.sunPosition.value.copy(L.sun).multiplyScalar(1000);
    sky.visible = L.bg === 'sky'; night.visible = L.bg === 'night'; CLOUDS.visible = L.bg === 'sky';
    scene.background = typeof L.bg === 'number' ? new THREE.Color(L.bg) : null;
    night.position.copy(cp); CLOUDS.position.set(cp.x, 0, cp.z);
    scene.environment = ENVS[L.envI ?? i]; scene.environmentIntensity = L.env;
    sun.intensity = L.sunI; sun.color.setHex(L.sunC);
    hemi.color.setHex(L.hemi[0]); hemi.groundColor.setHex(L.hemi[1]); hemi.intensity = L.hemi[2];
    scene.fog.color.setHex(L.fog[0]); scene.fog.density = L.fog[1];
    for (const m of CLOUDS.userData.mats) m.color.setHex(L.cloud);
    for (const l of PL) l.intensity = 0;
  }

  // shared materials
  const woodM = std(0xffffff, { map: woodTex('#a0703e', { planks: 5, seed: 3 }), roughness: 0.75 });
  const darkWood = std(0xffffff, { map: woodTex('#6a4628', { planks: 4, seed: 6 }), roughness: 0.8 });
  const goldM = std(0xe8b84a, { metalness: 0.85, roughness: 0.28, emissive: 0x3a2400 });
  const chipM = std(0x2c2f36, { metalness: 0.5, roughness: 0.35 });
  const glowGold = new THREE.MeshBasicMaterial({ color: 0xffd25a });
  const glowTeal = new THREE.MeshBasicMaterial({ color: 0x5af0ff });
  const shovelMats = { handle: std(0x9a6a3a, { roughness: 0.7 }), blade: chipM, gold: glowGold };
  const glassM = new THREE.MeshStandardMaterial({ color: 0xbfe4ff, transparent: true, opacity: 0.14, roughness: 0.05, metalness: 0.1, depthWrite: false });

  // ================================================================ A. the gold-rush valley at sunset
  const A = new THREE.Group(); A.name = 'valley'; scene.add(A);
  {
    const grassN = normalTex(256, bumpy(11, 1500, 6), { strength: 3, repeat: [90, 90] });
    mesh(A, new THREE.PlaneGeometry(380, 380).rotateX(-Math.PI / 2), std(0xffffff, { map: rep(meadowTex(), 90, 90), normalMap: grassN, roughness: 0.95, color: 0xf4e0b0 }), [0, 0, -60], { cast: false });
    const dirtM = std(0xffffff, { map: rep(speckle('#b8875a', 21, 60, 9000), 6, 6), roughness: 0.95 });
    mesh(A, new THREE.CircleGeometry(9, 48).rotateX(-Math.PI / 2), dirtM, [0, 0.006, 0], { cast: false });
    // the race track: a dirt strip with white lanes and a finish arch
    mesh(A, new THREE.PlaneGeometry(90, 3.6).rotateX(-Math.PI / 2), std(0xffffff, { map: rep(speckle('#c0784a', 23, 60, 9000), 22, 1), roughness: 0.95 }), [0, 0.008, -7.2], { cast: false });
    for (const z of [-5.4, -6.3, -7.2, -8.1, -9.0]) mesh(A, new THREE.PlaneGeometry(90, 0.05).rotateX(-Math.PI / 2), std(0xf4f0e6, { roughness: 0.9 }), [0, 0.011, z], { cast: false });
    mesh(A, new THREE.PlaneGeometry(0.25, 3.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: checkerTex('#111', '#fff', 4), roughness: 0.9 }), [4.0, 0.012, -7.2], { cast: false });
    const postM = std(0xe8304a, { roughness: 0.5 });
    for (const z of [-5.2, -9.2]) mesh(A, new THREE.CylinderGeometry(0.06, 0.06, 2.6, 10), postM, [4.0, 1.3, z]);
    mesh(A, new THREE.BoxGeometry(0.16, 0.5, 4.2), new THREE.MeshStandardMaterial({ map: checkerTex('#111', '#fff', 6), roughness: 0.7 }), [4.0, 2.55, -7.2]);
    // flags along the track
    { const q = mulberry(3); const cols = [0xe8304a, 0xffc830, 0x3aa0e8, 0x4ac878, 0xf06aa8];
      for (let i = 0; i < 18; i++) { const x = -34 + i * 4; mesh(A, new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6), std(0x777777), [x, 0.8, -10.2]); const f = mesh(A, new THREE.PlaneGeometry(0.6, 0.38), std(cols[i % 5], { side: THREE.DoubleSide, roughness: 0.8 }), [x + 0.3, 1.4, -10.2]); f.rotation.y = q() * 0.3; } }
    // hills and far mountains
    const q = mulberry(101);
    const hillM = [std(0x9a9a48, { roughness: 1 }), std(0xb08a4a, { roughness: 1 }), std(0x7a8a40, { roughness: 1 })];
    for (let i = 0; i < 16; i++) { const a = -Math.PI * 0.95 + q() * Math.PI * 0.9, d = 40 + q() * 50; const m = mesh(A, new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), hillM[i % 3], [Math.cos(a) * d, 0, Math.sin(a) * d - 14], { cast: false }); m.scale.set(12 + q() * 16, 4 + q() * 7, 8 + q() * 10); }
    const mtM = std(0x8a6a8a, { roughness: 1 });
    for (let i = 0; i < 9; i++) { const x = -150 + i * 38 + q() * 10; const m = mesh(A, new THREE.ConeGeometry(1, 1, 7), mtM, [x, 0, -160 - q() * 40], { cast: false, recv: false }); m.scale.set(30 + q() * 30, 40 + q() * 40, 30); }
    // the mine in the hillside: rock mound, timber frame, dark mouth, rails
    const rockM = std(0x9a7a5a, { roughness: 1 });
    const mound = mesh(A, new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), rockM, [MINE.x, 0, MINE.z - 5]); mound.scale.set(12, 8, 8);
    mesh(A, new THREE.PlaneGeometry(2.4, 2.6), new THREE.MeshBasicMaterial({ color: 0x0a0806 }), [MINE.x, 1.3, MINE.z + 2.65], { cast: false });
    for (const x of [-1.3, 1.3]) mesh(A, new THREE.BoxGeometry(0.25, 3, 0.25), darkWood, [MINE.x + x, 1.5, MINE.z + 2.8]);
    mesh(A, new THREE.BoxGeometry(3.1, 0.3, 0.3), darkWood, [MINE.x, 3.0, MINE.z + 2.8]);
    for (let k = 0; k < 14; k++) mesh(A, new THREE.BoxGeometry(1.2, 0.06, 0.14), darkWood, [MINE.x + 0.4 + k * 0.35, 0.03, MINE.z + 3.4 + k * 0.6]);
    for (const s of [-0.4, 0.4]) { const r = mesh(A, new THREE.BoxGeometry(0.05, 0.05, 9), std(0x777777, { metalness: 0.8, roughness: 0.4 }), [MINE.x + 2.7 + s, 0.08, MINE.z + 7.3]); r.rotation.y = 0.53; }
    // camp tents and pines
    const tentM = [std(0xf4ecdc, { roughness: 0.9 }), std(0xffffff, { map: stripesTex('#e8304a', '#f4ecdc', 8), roughness: 0.9 }), std(0x5ab0d8, { roughness: 0.9 })];
    for (let i = 0; i < 9; i++) { const t2 = mesh(A, new THREE.ConeGeometry(1.6, 2.2, 4), tentM[i % 3], [7 + (i % 3) * 4.2 + q() * 1.5, 1.1, -14 - Math.floor(i / 3) * 4.5 - q() * 1.5]); t2.rotation.y = q() * 0.6; }
    const pineM = std(0x2f5a34, { roughness: 0.9 }), trunk = std(0x5a4430, { roughness: 1 });
    for (let i = 0; i < 40; i++) { const a = q() * Math.PI * 2, d = 16 + q() * 30; const x = Math.cos(a) * d, z = Math.sin(a) * d - 12; if (z > -3 && Math.abs(x) < 14) continue; const P = new THREE.Group(); P.position.set(x, 0, z); A.add(P); const s = 0.8 + q() * 0.8; mesh(P, new THREE.CylinderGeometry(0.12 * s, 0.18 * s, 1.2 * s, 8), trunk, [0, 0.6 * s, 0]); for (let k = 0; k < 3; k++) mesh(P, new THREE.ConeGeometry((1.5 - k * 0.38) * s, 1.8 * s, 9), pineM, [0, (1.6 + k * 0.95) * s, 0]); }
    { const qq = mulberry(5); for (let i = 0; i < 12; i++) { const b = makeBush(qq, 0.8 + qq() * 0.5, [0x6a8a30, 0x8a9a3a, 0x5a7a2a][i % 3]); b.position.set(-12 + qq() * 26, 0, 4 + qq() * 6); if (Math.abs(b.position.x) > 3.5) A.add(b); } }
    A.add(makeFlowers(700, (r) => { const x = (r() - 0.5) * 40, z = -4 + r() * 16; return Math.hypot(x, z) > 8.5 ? [x, z] : null; }, { colors: [0xffd040, 0xff7a2a, 0xffffff, 0xe8304a, 0x9a4ad8], seed: 31 }));
    A.add(makeGrass(2200, (r) => { const x = (r() - 0.5) * 50, z = -30 + r() * 44; if (z > -10 && z < -4.6) return null; return Math.hypot(x, z) > 7.5 ? [x, z] : null; }, { colors: [0xfff0b0, 0xe8e098], seed: 33 }));
  }
  // Jensen's shovel stand: counter, striped awning, sign, chip-shovels
  const STANDG = new THREE.Group(); STANDG.position.copy(STAND); STANDG.rotation.y = 0.5; A.add(STANDG);
  {
    mesh(STANDG, new THREE.BoxGeometry(2.3, 1.0, 0.8), woodM, [0, 0.5, 0]);
    mesh(STANDG, new THREE.BoxGeometry(2.45, 0.06, 0.95), darkWood, [0, 1.03, 0]);
    for (const x of [-1.1, 1.1]) for (const z of [-0.35, 0.35]) mesh(STANDG, new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8), darkWood, [x, 1.2, z]);
    const awn = mesh(STANDG, new THREE.BoxGeometry(2.7, 0.05, 1.4), std(0xffffff, { map: stripesTex('#ff6a2a', '#fff4dc', 10), roughness: 0.8 }), [0, 2.45, 0.15]); awn.rotation.x = 0.18;
    mesh(STANDG, new THREE.PlaneGeometry(2.0, 0.55), new THREE.MeshStandardMaterial({ map: labelTex(['SHOVELS'], { bg: '#2a1a10', fg: '#ffd24a', w: 512, h: 140, font: FONT(96) }), roughness: 0.6, emissive: 0x332200 }), [0, 2.85, 0.45], { cast: false });
    mesh(STANDG, new THREE.BoxGeometry(0.06, 0.6, 0.06), darkWood, [-0.7, 2.6, 0.45]); mesh(STANDG, new THREE.BoxGeometry(0.06, 0.6, 0.06), darkWood, [0.7, 2.6, 0.45]);
    for (let k = 0; k < 6; k++) { const s = chipShovel(shovelMats); s.position.set(-0.95 + k * 0.38, 0.3, 0.46); s.rotation.set(-0.22, 0, (k - 2.5) * 0.04); STANDG.add(s); }
    // a little till with gold nuggets
    for (let k = 0; k < 9; k++) mesh(STANDG, new THREE.DodecahedronGeometry(0.05 + (k % 3) * 0.015), goldM, [0.6 + (k % 3) * 0.1, 1.09, -0.1 + Math.floor(k / 3) * 0.1]);
  }
  // the value billboard (counts up to $5 trillion; shows it at the loop frame too)
  const BB = dyn(1024, 400);
  const BBG = new THREE.Group(); BBG.position.copy(BOARD); BBG.rotation.y = 0.32; A.add(BBG);
  for (const x of [-3.0, 3.0]) mesh(BBG, new THREE.BoxGeometry(0.25, 4.4, 0.25), darkWood, [x, 2.2, -0.1]);
  mesh(BBG, new THREE.BoxGeometry(7.4, 3.0, 0.18), darkWood, [0, 3.6, -0.2]);
  mesh(BBG, new THREE.PlaneGeometry(7.0, 2.7), new THREE.MeshBasicMaterial({ map: BB.t }), [0, 3.6, -0.1], { cast: false });
  const VAL = [[0, 1, '2023'], [67.3, 1, '2023'], [67.9, 2, '2024'], [68.4, 3, '2024'], [68.9, 4, '2025'], [69.5, 5, '2025']];
  const drawBoard = (n, yr, flash) => BB.draw(`${n}|${yr}|${flash}`, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1e1a3a'); gr.addColorStop(1, '#0e0c20'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffd24a'; g.lineWidth = 12; g.strokeRect(10, 10, w - 20, h - 20);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#9ad8ff'; g.font = FONT(54); g.fillText(`COMPANY VALUE · ${yr}`, w / 2, 82);
    g.fillStyle = flash ? '#fff6c0' : '#ffd24a'; g.font = FONT(132); g.fillText(`$${n} TRILLION`, w / 2, 236);
    for (let k = 0; k < 5; k++) { g.fillStyle = k < n ? '#5af07a' : '#2a3a4a'; g.fillRect(232 + k * 116, 330, 96, 26); }
  });

  // the robot race (hook): the gold-chested one is running on his chips
  const ROBOTS = [[0xe8304a, 0xff6a6a], [0x3aa0e8, 0x8ad0ff], [0xffd24a, 0xffe08a], [0x9a5ad8, 0xd0a0ff]].map(([c, g2], i) => { const R = makeRobot(c, i === 2 ? 0xffd24a : g2); R.rotation.y = Math.PI / 2; A.add(R); return R; });
  const RLANE = [-5.85, -6.75, -7.65, -8.55], RSPD = [0.955, 0.93, 1.0, 0.91];
  const robotX = (i, t) => { const u = Math.max(0, t - 1.0), T = 4.25; return u < T ? -24 + 28 * RSPD[i] * (u / T) ** 1.25 : -24 + 28 * RSPD[i] + (u - T) * 6.5 * RSPD[i]; };
  // finish ribbon: snaps when the gold robot breaks it
  const ribbon = [0, 1].map((k) => { const r = mesh(A, new THREE.BoxGeometry(0.04, 0.05, 1.95), std(0xffd24a, { emissive: 0x553300 }), [4.0, 1.15, k ? -6.22 : -8.18]); return r; });

  // fireworks over the valley
  const FW = makeParticles(900, true); scene.add(FW.pts);
  const BURSTS = [[69.95, v3(-7, 16, -26), 0xffd24a], [70.35, v3(3, 19, -30), 0x5af0ff], [70.8, v3(-14, 14, -22), 0xff5a8a], [71.3, v3(9, 15, -24), 0x7aff8a], [71.9, v3(-3, 20, -32), 0xffffff], [72.5, v3(-10, 17, -28), 0xffa040]];
  // dirt puffs from the diggers, chip smoke in the diner
  const PUFF = makeParticles(260); scene.add(PUFF.pts);

  // ================================================================ B. the blue-hour street (1993 + 2012)
  const B = new THREE.Group(); B.position.set(BX, 0, 0); B.name = 'street'; scene.add(B);
  const screenKid = dyn(320, 240), screenStu = dyn(512, 384), salesBB = dyn(1024, 300), gaugeT = dyn(128, 512);
  {
    mesh(B, new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), std(0xffffff, { map: rep(speckle('#3a5a32', 41, 40, 6000), 60, 60), roughness: 0.95 }), [0, -0.01, 0], { cast: false });
    mesh(B, new THREE.PlaneGeometry(120, 7).rotateX(-Math.PI / 2), std(0xffffff, { map: rep(speckle('#2e3038', 43, 40, 9000, ['200,200,220', '0,0,0']), 30, 2), roughness: 0.55, metalness: 0.1 }), [0, 0.004, 0], { cast: false });
    for (let x = -58; x < 60; x += 4) mesh(B, new THREE.PlaneGeometry(2, 0.12).rotateX(-Math.PI / 2), std(0xf2d84a, { roughness: 0.8 }), [x, 0.008, 0], { cast: false });
    const walkM = std(0xffffff, { map: rep(speckle('#8a8aa0', 44, 20, 5000), 40, 1), roughness: 0.85 });
    for (const z of [-4.5, 4.5]) mesh(B, new THREE.BoxGeometry(120, 0.12, 2), walkM, [0, 0.06, z]);
    // the diner: walls with a big window band facing the street, roof, neon
    const D = new THREE.Group(); B.add(D);
    const wallM = std(0xffffff, { map: rep(speckle('#e8dcc8', 45, 20, 4000), 4, 1), roughness: 0.8 });
    const trimM = std(0x2ab0b8, { roughness: 0.5, metalness: 0.2 });
    mesh(D, new THREE.PlaneGeometry(13, 4).rotateX(-Math.PI / 2), std(0xffffff, { map: rep(checkerTex('#f4f0e8', '#d8304a', 8), 6, 2), roughness: 0.4 }), [0, 0.13, -7.75], { cast: false });
    mesh(D, new THREE.BoxGeometry(13, 0.9, 0.25), trimM, [0, 0.45, -5.5]);                       // below the windows
    mesh(D, new THREE.BoxGeometry(13, 1.1, 0.25), wallM, [0, 3.0, -5.5]);                        // above the windows
    for (const x of [-6.4, -3.4, 0.4, 3.4, 6.4]) mesh(D, new THREE.BoxGeometry(0.22, 1.6, 0.25), trimM, [x, 1.7, -5.5]);
    mesh(D, new THREE.BoxGeometry(13, 3.6, 0.25), wallM, [0, 1.8, -10.0]);
    for (const x of [-6.5, 6.5]) mesh(D, new THREE.BoxGeometry(0.25, 3.6, 4.5), wallM, [x, 1.8, -7.75]);
    mesh(D, new THREE.BoxGeometry(13.4, 0.3, 4.9), std(0x3a3a48, { roughness: 0.7 }), [0, 3.7, -7.75]);
    mesh(D, new THREE.BoxGeometry(13.4, 0.22, 0.4), std(0xe8304a, { roughness: 0.5 }), [0, 3.45, -5.35]);
    // neon sign on the roof
    mesh(D, new THREE.PlaneGeometry(5.2, 1.3), new THREE.MeshBasicMaterial({ map: labelTex([['DINER', FONT(150), '#ff7ac8']], { w: 1024, h: 256, stroke: '#ffffff' }), transparent: true, toneMapped: false }), [-2.0, 4.6, -5.6], { cast: false });
    mesh(D, new THREE.PlaneGeometry(2.6, 0.6), new THREE.MeshBasicMaterial({ map: labelTex([['OPEN 24H', FONT(110), '#7af0ff']], { w: 1024, h: 220 }), transparent: true, toneMapped: false }), [3.2, 4.25, -5.6], { cast: false });
    for (const x of [-4.4, 0.4]) mesh(D, new THREE.BoxGeometry(0.06, 1.0, 0.06), std(0x444444), [x, 4.3, -5.7]);
    // booth: table end-on to the window, two padded benches with tall backs
    mesh(D, new THREE.BoxGeometry(1.0, 0.06, 1.3), std(0xb07a48, { roughness: 0.35 }), [TABLE.x - BX, 0.75, TABLE.z]);
    mesh(D, new THREE.CylinderGeometry(0.06, 0.12, 0.72, 10), std(0x999999, { metalness: 0.8, roughness: 0.3 }), [TABLE.x - BX, 0.38, TABLE.z]);
    const seatM = std(0xd8304a, { roughness: 0.45 });
    for (const x of [-2.45, -0.55]) { mesh(D, new THREE.BoxGeometry(0.55, 0.45, 1.5), seatM, [x, 0.35, TABLE.z]); mesh(D, new THREE.BoxGeometry(0.16, 1.25, 1.5), seatM, [x + (x < -1.5 ? -0.24 : 0.24), 0.75, TABLE.z]); }
    // other booths, the counter and stools at the back
    for (const bx of [-5.0, 2.2, 4.8]) { mesh(D, new THREE.BoxGeometry(0.9, 0.06, 1.2), std(0xf4ecd8, { roughness: 0.3 }), [bx, 0.75, -6.25]); for (const s of [-0.85, 0.85]) mesh(D, new THREE.BoxGeometry(0.5, 1.2, 1.4), seatM, [bx + s, 0.6, -6.25]); }
    mesh(D, new THREE.BoxGeometry(9, 1.05, 0.7), trimM, [0, 0.53, -9.2]);
    mesh(D, new THREE.BoxGeometry(9.1, 0.07, 0.8), std(0xf4ecd8, { roughness: 0.3 }), [0, 1.08, -9.2]);
    for (let k = 0; k < 8; k++) { mesh(D, new THREE.CylinderGeometry(0.03, 0.03, 0.7, 8), std(0x999999, { metalness: 0.8 }), [-3.5 + k, 0.35, -8.6]); mesh(D, new THREE.CylinderGeometry(0.2, 0.2, 0.09, 16), seatM, [-3.5 + k, 0.72, -8.6]); }
    for (let k = 0; k < 5; k++) mesh(D, new THREE.SphereGeometry(0.16, 16, 10), new THREE.MeshBasicMaterial({ color: 0xffe2a8 }), [-4.8 + k * 2.4, 3.2, -7.6], { cast: false });
    // on the back wall: the 1993 calendar and the cash gauge (it drains when the chip flops)
    mesh(D, new THREE.PlaneGeometry(0.9, 1.0), new THREE.MeshStandardMaterial({ map: labelTex([['JAN', FONT(70), '#e8304a'], ['1993', FONT(120), '#222']], { bg: '#fffaf0', w: 400, h: 440 }), roughness: 0.8 }), [-0.2, 2.0, -9.86], { cast: false });
    mesh(D, new THREE.PlaneGeometry(0.9, 2.4), new THREE.MeshBasicMaterial({ map: gaugeT.t }), [-2.3, 1.95, -9.86], { cast: false });
    // the kid's house across the street: facade with a window, and the bedroom behind it
    const H = new THREE.Group(); B.add(H);
    const sideM = std(0xffffff, { map: rep(speckle('#e8a86a', 47, 20, 4000), 3, 1), roughness: 0.85 });
    mesh(H, new THREE.BoxGeometry(4.0, 3.2, 0.25), sideM, [-1.0 - 0.0, 1.6, 6.5]);     // facade left of the window (x -3..1)
    mesh(H, new THREE.BoxGeometry(3.0, 3.2, 0.25), sideM, [4.5, 1.6, 6.5]);             // right of the window (x 3..6)
    mesh(H, new THREE.BoxGeometry(2.0, 0.85, 0.25), sideM, [2.0, 0.42, 6.5]);
    mesh(H, new THREE.BoxGeometry(2.0, 1.0, 0.25), sideM, [2.0, 2.7, 6.5]);
    mesh(H, new THREE.BoxGeometry(2.2, 0.08, 0.4), std(0xffffff), [2.0, 0.86, 6.42]);
    const roofM = std(0x6a3a5a, { roughness: 0.8 });
    const roof = mesh(H, new THREE.CylinderGeometry(0.01, 5.2, 2.2, 4, 1), roofM, [1.5, 4.3, 8.4]); roof.rotation.y = Math.PI / 4; roof.scale.set(1.2, 1, 0.75);
    mesh(H, new THREE.PlaneGeometry(9, 4).rotateX(-Math.PI / 2), std(0xffffff, { map: rep(woodTex('#b07a48', { planks: 6, seed: 9 }), 3, 2), roughness: 0.7 }), [1.5, 0.02, 8.5], { cast: false });
    mesh(H, new THREE.BoxGeometry(9, 3.2, 0.2), std(0x9ad8c0, { roughness: 0.9 }), [1.5, 1.6, 10.45]);
    mesh(H, new THREE.BoxGeometry(0.2, 3.2, 4), std(0x9ad8c0, { roughness: 0.9 }), [-3.0, 1.6, 8.5]);
    mesh(H, new THREE.BoxGeometry(0.2, 3.2, 4), std(0x9ad8c0, { roughness: 0.9 }), [6.0, 1.6, 8.5]);
    // posters, a rug, a bean bag, the TV on its stand
    mesh(H, new THREE.CircleGeometry(1.3, 32).rotateX(-Math.PI / 2), std(0xf2c230, { roughness: 1 }), [2.0, 0.03, 8.5], { cast: false });
    const bean = mesh(H, new THREE.SphereGeometry(0.5, 20, 14), std(0x4ac878, { roughness: 0.9 }), [KIDP.x - BX - 0.1, 0.26, KIDP.z - 0.12]); bean.scale.set(1.1, 0.55, 1.1);
    const posters = [[0.0, '#ff5a8a', 'LEVEL 1'], [1.6, '#3aa0e8', 'GO!'], [-1.8, '#f2c230', '★']];
    for (const [x, c, txt] of posters) mesh(H, new THREE.PlaneGeometry(0.8, 1.0), new THREE.MeshStandardMaterial({ map: labelTex([[txt, FONT(70), '#fff']], { bg: c, w: 256, h: 320 }), roughness: 0.8 }), [x, 1.9, 10.33], { cast: false }).rotation.y = Math.PI;
    const TV = new THREE.Group(); TV.position.copy(TVP).sub(v3(BX, 0, 0)); TV.rotation.y = 0.55; H.add(TV);
    mesh(TV, new THREE.BoxGeometry(0.9, 0.45, 0.5), std(0x6a4a2a, { roughness: 0.7 }), [0, -0.38, 0.05]);
    mesh(TV, new THREE.BoxGeometry(0.72, 0.58, 0.55), std(0x3a3a40, { roughness: 0.45 }), [0, 0.12, 0.05]);
    mesh(TV, new THREE.PlaneGeometry(0.58, 0.44), new THREE.MeshBasicMaterial({ map: screenKid.t }), [0, 0.13, -0.231], { cast: false }).rotation.y = Math.PI;
    mesh(TV, new THREE.BoxGeometry(0.5, 0.06, 0.3), std(0x777777), [0, -0.12, 0.05]);
    // the student's room (2012), two doors down
    const S2 = new THREE.Group(); B.add(S2);
    const s2wall = std(0xffffff, { map: rep(speckle('#d8c8e8', 49, 20, 4000), 3, 1), roughness: 0.9 });
    mesh(S2, new THREE.PlaneGeometry(7, 5).rotateX(-Math.PI / 2), std(0xffffff, { map: rep(woodTex('#8a6a4a', { planks: 6, seed: 12 }), 3, 2), roughness: 0.7 }), [-13.5, 0.02, 8.5], { cast: false });
    mesh(S2, new THREE.BoxGeometry(7, 3.2, 0.2), s2wall, [-13.5, 1.6, 10.8]);
    mesh(S2, new THREE.BoxGeometry(0.2, 3.2, 5), s2wall, [-10.6, 1.6, 8.5]);
    mesh(S2, new THREE.BoxGeometry(0.2, 3.2, 5), s2wall, [-17.0, 1.6, 8.5]);
    mesh(S2, new THREE.BoxGeometry(7, 3.2, 0.25), std(0xffffff, { map: rep(speckle('#8aa0c8', 50, 20, 4000), 3, 1), roughness: 0.85 }), [-13.5, 1.6, 6.0]);
    // desk in the corner, monitor turned toward the room, the PC tower with a glass side and two glowing cards
    const desk = new THREE.Group(); desk.position.set(-11.55, 0, 9.65); desk.rotation.y = Math.PI / 4; S2.add(desk);
    mesh(desk, new THREE.BoxGeometry(1.7, 0.05, 0.75), woodM, [0, 0.74, 0]);
    for (const x of [-0.8, 0.8]) mesh(desk, new THREE.BoxGeometry(0.05, 0.74, 0.7), std(0x333333), [x, 0.37, 0]);
    mesh(desk, new THREE.BoxGeometry(0.85, 0.52, 0.05), std(0x222226, { roughness: 0.4 }), [0, 1.13, 0.12]);
    mesh(desk, new THREE.PlaneGeometry(0.78, 0.45), new THREE.MeshBasicMaterial({ map: screenStu.t }), [0, 1.13, 0.091], { cast: false }).rotation.y = Math.PI;
    mesh(desk, new THREE.BoxGeometry(0.08, 0.36, 0.08), std(0x222226), [0, 0.9, 0.16]);
    mesh(desk, new THREE.BoxGeometry(0.5, 0.03, 0.18), std(0x333338), [0, 0.78, -0.18]);
    const PC = new THREE.Group(); PC.position.copy(PCP).sub(v3(BX, 0, 0)); PC.rotation.y = -0.68; S2.add(PC);
    mesh(PC, new THREE.BoxGeometry(0.24, 0.55, 0.55), std(0x1a1a20, { roughness: 0.4 }), [0, 0.28, 0]);
    for (let k = 0; k < 2; k++) { mesh(PC, new THREE.BoxGeometry(0.03, 0.08, 0.4), glowTeal, [-0.09, 0.24 + k * 0.14, -0.02], { cast: false }); mesh(PC, new THREE.BoxGeometry(0.12, 0.05, 0.42), chipM, [-0.04, 0.24 + k * 0.14 - 0.05, -0.02]); }
    mesh(PC, new THREE.PlaneGeometry(0.53, 0.5), glassM, [-0.125, 0.28, 0], { cast: false }).rotation.y = -Math.PI / 2;
    mesh(S2, new THREE.PlaneGeometry(0.8, 0.9), new THREE.MeshStandardMaterial({ map: labelTex([['SEP', FONT(70), '#3a6ad8'], ['2012', FONT(120), '#222']], { bg: '#fffaf0', w: 400, h: 440 }), roughness: 0.8 }), [-13.2, 2.0, 10.68], { cast: false }).rotation.y = Math.PI;
    mesh(S2, new THREE.PlaneGeometry(1.2, 0.9), new THREE.MeshStandardMaterial({ map: labelTex([['∑ AI', FONT(110), '#fff']], { bg: '#e8304a', w: 400, h: 300 }), roughness: 0.8 }), [-15.0, 1.9, 10.68], { cast: false }).rotation.y = Math.PI;
    const chair = mesh(S2, new THREE.BoxGeometry(0.5, 0.08, 0.5), std(0x2a2a30), [STUP.x - BX - 0.05, 0.45, STUP.z]); void chair;
    mesh(S2, new THREE.BoxGeometry(0.08, 0.6, 0.5), std(0x2a2a30), [STUP.x - BX - 0.3, 0.8, STUP.z]);
    // street furniture: lamps, parked car, trees, more houses
    for (const x of [-9, 9, 22]) { mesh(B, new THREE.CylinderGeometry(0.06, 0.08, 4.2, 8), std(0x333344, { metalness: 0.5 }), [x, 2.1, -3.8]); mesh(B, new THREE.SphereGeometry(0.22, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffe6a8 }), [x, 4.2, -3.8], { cast: false }); }
    const qq = mulberry(77);
    for (let i = 0; i < 10; i++) { const x = -40 + i * 9 + qq() * 2; if (x > -18 && x < 8) continue; const hh = new THREE.Group(); hh.position.set(x, 0, 9 + qq() * 2); B.add(hh); const c = [0xe8a86a, 0x8ac0d8, 0xd88aa8, 0xa8c88a][i % 4]; mesh(hh, new THREE.BoxGeometry(6, 3.4, 5), std(c, { roughness: 0.85 }), [0, 1.7, 0]); for (const wx of [-1.5, 1.5]) mesh(hh, new THREE.PlaneGeometry(1.0, 0.9), new THREE.MeshBasicMaterial({ color: qq() > 0.4 ? 0xffd890 : 0x2a3050 }), [wx, 1.9, -2.51], { cast: false }).rotation.y = Math.PI; }
    for (let i = 0; i < 8; i++) { const tr = leafyTree(qq, 0.8, [0x2a5a3a, 0x3a6a2a][i % 2]); tr.position.set(-36 + i * 10 + qq() * 3, 0, i % 2 ? -12 : 13); B.add(tr); }
    mesh(B, new THREE.PlaneGeometry(140, 30), new THREE.MeshBasicMaterial({ map: skylineTex(4, true), transparent: true, fog: false }), [0, 10, -95], { cast: false });
    // the sales counter sign on the diner roof
    mesh(D, new THREE.BoxGeometry(4.6, 1.5, 0.15), std(0x1a1a2a), [3.2, 5.6, -6.4]);
    mesh(D, new THREE.PlaneGeometry(4.4, 1.3), new THREE.MeshBasicMaterial({ map: salesBB.t, toneMapped: false }), [3.2, 5.6, -6.31], { cast: false });
    for (const x of [1.6, 4.8]) mesh(D, new THREE.BoxGeometry(0.1, 1.6, 0.1), std(0x444444), [x, 4.6, -6.45]);
  }
  // diner props that move: the first chip (flops), poker chips, the lifebuoy, boxes stacking on the sidewalk
  const proto = new THREE.Group(); scene.add(proto);
  mesh(proto, new THREE.BoxGeometry(0.16, 0.025, 0.16), chipM, [0, 0, 0]); mesh(proto, new THREE.BoxGeometry(0.08, 0.03, 0.08), std(0x9a9aa8, { metalness: 0.8, roughness: 0.3 }), [0, 0.005, 0]);
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { mesh(proto, new THREE.BoxGeometry(0.012, 0.01, 0.03), goldM, [-0.06 + k * 0.024, -0.005, s * 0.09]); mesh(proto, new THREE.BoxGeometry(0.03, 0.01, 0.012), goldM, [s * 0.09, -0.005, -0.06 + k * 0.024]); }
  const bigChip = new THREE.Group(); scene.add(bigChip); // "one chip": the new card everything is bet on
  mesh(bigChip, new THREE.BoxGeometry(0.34, 0.03, 0.18), chipM, [0, 0, 0]); mesh(bigChip, new THREE.BoxGeometry(0.14, 0.035, 0.1), glowGold, [0, 0.003, 0], { cast: false });
  const pokerCols = [0xe8304a, 0x3a6ad8, 0xf4f0e6, 0x2a9a5a, 0x111111];
  const STACKS = [0, 1, 2, 3, 4].map((i) => { const g2 = new THREE.Group(); scene.add(g2); const n = 4 + (i * 3) % 4; for (let k = 0; k < n; k++) { mesh(g2, new THREE.CylinderGeometry(0.035, 0.035, 0.012, 18), std(pokerCols[(i + k) % 5], { roughness: 0.4 }), [0, 0.006 + k * 0.013, 0]); } return g2; });
  const buoy = new THREE.Group(); scene.add(buoy);
  mesh(buoy, new THREE.TorusGeometry(0.3, 0.075, 14, 36).rotateX(Math.PI / 2), std(0xffffff, { map: rep(stripesTex('#ff5a1a', '#ffffff', 8), 1, 1), roughness: 0.55 }), [0, 0, 0]);
  const buoyTag = mesh(buoy, new THREE.PlaneGeometry(0.34, 0.15), new THREE.MeshBasicMaterial({ map: labelTex([['$5M', FONT(120), '#1a3a8a']], { bg: '#fff6c0', w: 300, h: 130 }), toneMapped: false }), [0, 0.02, 0.39], { cast: false });
  const BOXES = []; { const boxM = std(0xffffff, { map: labelTex([['CHIPS', FONT(64), '#2a1a10']], { bg: '#d8a868', w: 256, h: 256 }), roughness: 0.85 });
    for (let i = 0; i < 18; i++) { const b = mesh(scene, new THREE.BoxGeometry(0.5, 0.4, 0.5), boxM, [0, -50, 0]); BOXES.push(b); } }

  // ================================================================ C. inside the chip
  const C = new THREE.Group(); C.position.set(CX, 0, 0); C.name = 'chip'; scene.add(C);
  const SPARK = [];
  {
    mesh(C, new THREE.PlaneGeometry(220, 220).rotateX(-Math.PI / 2), std(0xffffff, { map: rep(pcbTex(3, false), 10, 10), emissiveMap: rep(pcbTex(3, true), 10, 10), emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.5, metalness: 0.2 }), [0, 0, 0], { cast: false });
    mesh(C, new THREE.BoxGeometry(27, 0.25, 21), std(0xffffff, { map: dieTex(false), emissiveMap: dieTex(true), emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.3, metalness: 0.5 }), [0, -0.1, -1], { cast: false });
    const q = mulberry(17);
    const capCols = [0x9a5ad8, 0x2ac0c8, 0xffc830, 0xe8507a];
    for (let i = 0; i < 26; i++) { const a = q() * Math.PI * 2, d = 19 + q() * 30; const x = Math.cos(a) * d, z = Math.sin(a) * d - 4; if (z > 8 && Math.abs(x) < 12) continue; const r = 0.8 + q() * 1.4, h = 2.5 + q() * 5; mesh(C, new THREE.CylinderGeometry(r, r, h, 28), std(capCols[i % 4], { roughness: 0.3, metalness: 0.3 }), [x, h / 2, z]); mesh(C, new THREE.CylinderGeometry(r * 0.98, r * 0.98, 0.2, 28), std(0xd0d4dc, { metalness: 0.9, roughness: 0.25 }), [x, h + 0.1, z]); }
    for (let i = 0; i < 14; i++) { const x = (q() - 0.5) * 80, z = -26 - q() * 30; const w = 4 + q() * 6, h = 1 + q() * 2.5; mesh(C, new THREE.BoxGeometry(w, h, w * 0.8), chipM, [x, h / 2, z]); for (let k = 0; k < 6; k++) mesh(C, new THREE.BoxGeometry(0.3, 0.12, 0.8), std(0xd0d4dc, { metalness: 0.9, roughness: 0.3 }), [x - w / 2 + 0.5 + k * (w - 1) / 5, 0.06, z + w * 0.4 + 0.3]); }
    // the worker grid: thousands of tiny workers, each with a slate, sums popping above them
    const geo = new THREE.PlaneGeometry(CW / PX, CH / PX); geo.translate(0, CH / PX / 2 - (CH - GY) / PX, 0);
    const COLS = 34, ROWS = 26, N = COLS * ROWS;
    const variants = [0, 1, 2, 3].map((v) => new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: personTex('worker', v % 2 ? 'happy' : 'proud', 'hold', 'slate', 40 + v * 4, v * 0.45), alphaTest: 0.5, side: THREE.DoubleSide }), Math.ceil(N / 4) + 1));
    const cnt = [0, 0, 0, 0], M4 = new THREE.Matrix4(), qd = mulberry(23);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const v = (r * 7 + c * 3) % 4, x = -12.2 + c * 0.74 + (r % 2) * 0.2, z = 9.0 - r * 0.76, s = 0.44 + qd() * 0.06;
      M4.compose(v3(x, 0.03, z), new THREE.Quaternion(), v3(s, s, s)); variants[v].setMatrixAt(cnt[v]++, M4);
      SPARK.push([x, z, qd() * 10, s]);
    }
    variants.forEach((m, i) => { m.count = cnt[i]; m.frustumCulled = false; C.add(m); });
  }
  const sparkM = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshBasicMaterial({ map: glowTex('rgba(255,230,140,1)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), SPARK.length);
  sparkM.frustumCulled = false; noOcclude(sparkM); C.add(sparkM);
  const plusTex = labelTex([['+', FONT(200), '#fff2a0']], { w: 256, h: 256 });
  const plusM = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ map: plusTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), SPARK.length);
  plusM.frustumCulled = false; noOcclude(plusM); C.add(plusM);

  // ================================================================ O. the office: the 2006 lab and the boardroom
  const O = new THREE.Group(); O.position.set(0, 0, OZ); O.name = 'office'; scene.add(O);
  const cudaT = dyn(1024, 576), molT = dyn(512, 384), wxT = dyn(512, 384), chartT = dyn(1024, 576);
  const BILLS = [];
  {
    mesh(O, new THREE.PlaneGeometry(60, 40).rotateX(-Math.PI / 2), std(0xffffff, { map: rep(woodTex('#c89a6a', { planks: 8, seed: 21 }), 8, 6), roughness: 0.55 }), [0, 0, 0], { cast: false });
    const wM = std(0xb8d4ec, { roughness: 0.9 });
    // back wall with big windows onto the city
    mesh(O, new THREE.BoxGeometry(20, 0.9, 0.25), wM, [0, 0.45, -5.0]);
    mesh(O, new THREE.BoxGeometry(20, 0.7, 0.25), wM, [0, 3.45, -5.0]);
    for (let x = -10; x <= 10; x += 2.5) mesh(O, new THREE.BoxGeometry(0.18, 2.2, 0.3), std(0x3a3a44, { metalness: 0.5, roughness: 0.4 }), [x, 2.0, -5.0]);
    mesh(O, new THREE.PlaneGeometry(200, 50), new THREE.MeshBasicMaterial({ map: skylineTex(11, false), transparent: true }), [0, 12, -70], { cast: false });
    for (const x of [-10, 10]) mesh(O, new THREE.BoxGeometry(0.25, 3.8, 10), wM, [x, 1.9, -0.5]);
    mesh(O, new THREE.PlaneGeometry(2.2, 3.4), glassM, [0, 1.7, -1.6], { cast: false }).rotation.y = Math.PI / 2;
    noOcclude(O.children[O.children.length - 1]);
    mesh(O, new THREE.BoxGeometry(0.1, 3.6, 0.1), std(0x3a3a44), [0, 1.8, -2.7]); mesh(O, new THREE.BoxGeometry(0.1, 3.6, 0.1), std(0x3a3a44), [0, 1.8, -5.0]);
    mesh(O, new THREE.PlaneGeometry(3.4, 3.4), glassM, [0, 1.7, -3.85], { cast: false }).rotation.y = Math.PI / 2;
    noOcclude(O.children[O.children.length - 1]);
    // lab: the launch screen on an easel stand, bench, two science screens, plants
    const scr = new THREE.Group(); scr.position.set(-7.75, 0, -2.3); scr.rotation.y = 0.45; O.add(scr);
    mesh(scr, new THREE.BoxGeometry(2.3, 1.4, 0.1), std(0x1a1a22, { roughness: 0.4 }), [0, 1.75, 0]);
    mesh(scr, new THREE.PlaneGeometry(2.16, 1.22), new THREE.MeshBasicMaterial({ map: cudaT.t, toneMapped: false }), [0, 1.75, 0.056], { cast: false });
    for (const x of [-0.8, 0.8]) mesh(scr, new THREE.BoxGeometry(0.06, 1.1, 0.06), std(0x3a3a44), [x, 0.55, 0]);
    mesh(O, new THREE.BoxGeometry(3.4, 0.06, 0.9), std(0xf0e8d8, { roughness: 0.3 }), [-4.45, 0.92, -2.85]);
    mesh(O, new THREE.BoxGeometry(3.3, 0.88, 0.8), std(0x6ab0d8, { roughness: 0.6 }), [-4.45, 0.44, -2.85]);
    for (const [x, tx] of [[-5.3, molT], [-3.6, wxT]]) { mesh(O, new THREE.BoxGeometry(1.2, 0.85, 0.06), std(0x1a1a22), [x, 1.55, -3.15]); mesh(O, new THREE.PlaneGeometry(1.12, 0.78), new THREE.MeshBasicMaterial({ map: tx.t }), [x, 1.55, -3.115], { cast: false }); }
    for (let k = 0; k < 5; k++) mesh(O, new THREE.CylinderGeometry(0.04, 0.04, 0.18, 10), new THREE.MeshStandardMaterial({ color: [0x5af07a, 0xff5a8a, 0x5ad0ff, 0xffd24a, 0xb07aff][k], transparent: true, opacity: 0.75, roughness: 0.1 }), [-5.8 + k * 0.25, 1.04, -2.6]);
    mesh(O, new THREE.PlaneGeometry(0.9, 1.0), new THREE.MeshStandardMaterial({ map: labelTex([['NOV', FONT(70), '#e8304a'], ['2006', FONT(120), '#222']], { bg: '#fffaf0', w: 400, h: 440 }), roughness: 0.8 }), [-9.86, 2.1, -1.2], { cast: false }).rotation.y = Math.PI / 2;
    const qq = mulberry(55);
    for (const [x, z] of [[-9.2, -4.3], [-1.0, -4.4], [9.2, -4.3]]) { mesh(O, new THREE.CylinderGeometry(0.22, 0.18, 0.45, 14), std(0xf4f0e8), [x, 0.22, z]); const b = makeBush(qq, 0.55, 0x3a8a3a); b.position.set(x, 0.4, z); O.add(b); }
    // the money pile (it flies away), the boardroom table, chairs, chart screen
    for (let k = 0; k < 12; k++) mesh(O, new THREE.BoxGeometry(0.34, 0.12, 0.16), std(0x5ab05a, { roughness: 0.8 }), [MONEY.x + (k % 3 - 1) * 0.36, 0.06 + Math.floor(k / 6) * 0.12, MONEY.z + (Math.floor(k / 3) % 2) * 0.18 - 0.09]);
    for (let i = 0; i < 90; i++) { const b = mesh(scene, new THREE.PlaneGeometry(0.32, 0.15), std(0x6ac06a, { side: THREE.DoubleSide, roughness: 0.8, emissive: 0x0a2a0a }), [0, -50, 0], { cast: false }); BILLS.push(b); }
    mesh(O, new THREE.BoxGeometry(3.8, 0.07, 1.2), std(0x2a2a30, { roughness: 0.25, metalness: 0.2 }), [4.5, 0.75, -2.25]);
    for (const x of [3.0, 6.0]) mesh(O, new THREE.BoxGeometry(0.12, 0.72, 0.9), std(0x2a2a30), [x, 0.36, -2.25]);
    for (const x of [3.2, 4.5, 5.8]) { mesh(O, new THREE.BoxGeometry(0.6, 1.1, 0.12), std(0x1a1a22, { roughness: 0.6 }), [x, 0.9, -3.35]); }
    mesh(O, new THREE.BoxGeometry(2.6, 1.5, 0.08), std(0x1a1a22), [4.5, 2.15, -4.82]);
    mesh(O, new THREE.PlaneGeometry(2.5, 1.4), new THREE.MeshBasicMaterial({ map: chartT.t, toneMapped: false }), [4.5, 2.15, -4.77], { cast: false });
    for (let k = 0; k < 3; k++) mesh(O, new THREE.CylinderGeometry(0.04, 0.035, 0.12, 12), std(0xffffff, { roughness: 0.3 }), [3.4 + k * 1.2, 0.84, -1.9]);
  }

  // ================================================================ D. the sunny coast road and the tiny lab
  const Dg = new THREE.Group(); Dg.position.set(DX, 0, 0); Dg.name = 'coast'; scene.add(Dg);
  let sea;
  {
    mesh(Dg, new THREE.PlaneGeometry(300, 160).rotateX(-Math.PI / 2), std(0xffffff, { map: rep(meadowTex(), 70, 40), roughness: 0.95, color: 0xd8f0a0 }), [0, 0, -68], { cast: false });
    mesh(Dg, new THREE.PlaneGeometry(300, 14).rotateX(-Math.PI / 2), std(0xffffff, { map: rep(speckle('#e8d0a0', 61, 40, 6000), 40, 2), roughness: 0.95 }), [0, -0.35, 17], { cast: false }).rotation.x = -Math.PI / 2 - 0.05;
    sea = mesh(Dg, new THREE.PlaneGeometry(600, 400).rotateX(-Math.PI / 2), std(0x1a8ab8, { roughness: 0.12, metalness: 0.15, normalMap: normalTex(256, ripples(31), { strength: 1.4, repeat: [80, 60] }), normalScale: new THREE.Vector2(0.5, 0.5) }), [0, -0.7, 210], { cast: false });
    mesh(Dg, new THREE.PlaneGeometry(300, 7).rotateX(-Math.PI / 2), std(0xffffff, { map: rep(speckle('#3a3c44', 63, 40, 9000, ['200,200,220', '0,0,0']), 60, 2), roughness: 0.7 }), [0, 0.01, 0.5], { cast: false });
    for (let x = -148; x < 150; x += 5) mesh(Dg, new THREE.PlaneGeometry(2.4, 0.14).rotateX(-Math.PI / 2), std(0xffffff, { roughness: 0.8 }), [x, 0.014, 0.5], { cast: false });
    for (let x = -148; x < 14; x += 3) { mesh(Dg, new THREE.BoxGeometry(0.08, 0.6, 0.08), std(0xdddddd), [x, 0.3, 4.4]); }
    mesh(Dg, new THREE.BoxGeometry(162, 0.1, 0.05), std(0xdddddd), [-67, 0.55, 4.4]);
    const q = mulberry(71);
    const hillM = [std(0x7aa84a, { roughness: 1 }), std(0x5a9a4a, { roughness: 1 }), std(0xa8b85a, { roughness: 1 })];
    for (let i = 0; i < 18; i++) { const x = -150 + i * 17 + q() * 6; const m = mesh(Dg, new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), hillM[i % 3], [x, 0, -30 - q() * 30], { cast: false }); m.scale.set(16 + q() * 14, 8 + q() * 12, 12 + q() * 8); }
    for (let i = 0; i < 26; i++) { const tr = leafyTree(q, 0.9 + q() * 0.5, [0x3a7a2a, 0x4a8a30, 0x5a9a36][i % 3]); tr.position.set(-120 + i * 5.5 + q() * 3, 0, -8 - q() * 10); Dg.add(tr); }
    Dg.add(makeFlowers(600, (r) => [(r() - 0.5) * 120 - 30, -4.5 - r() * 6], { colors: [0xffd040, 0xff7a2a, 0xffffff, 0xe8304a, 0x9a4ad8], seed: 41 }));
    Dg.add(makeGrass(1400, (r) => [(r() - 0.5) * 130 - 30, -4.2 - r() * 10], { colors: [0xe8ffb0, 0xd8f098], seed: 43 }));
    // the city across the bay and a red bridge
    mesh(Dg, new THREE.PlaneGeometry(260, 60), new THREE.MeshBasicMaterial({ map: skylineTex(7, false), transparent: true }), [80, 26, -110], { cast: false });
    const redM = std(0xd84a2a, { roughness: 0.6 });
    for (const x of [40, 110]) { for (const z of [58, 64]) mesh(Dg, new THREE.BoxGeometry(2.2, 34, 2.2), redM, [x, 17, z]); mesh(Dg, new THREE.BoxGeometry(2.4, 1.4, 8), redM, [x, 28, 61]); }
    mesh(Dg, new THREE.BoxGeometry(150, 1.2, 7), redM, [75, 9, 61]);
    for (const z of [58, 64]) { const pts = []; for (let k = 0; k <= 30; k++) { const x = 40 + k * (70 / 30); const u = (x - 75) / 35; pts.push(v3(x, 34 - (1 - u * u) * 23, z)); } mesh(Dg, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.3, 6), redM, [0, 0, 0], { cast: false }); }
    // the tiny lab: a small warehouse with a dark open door, a bench and a little sign
    const L = new THREE.Group(); L.position.set(LABDOOR.x - DX, 0, LABDOOR.z - 3.2); Dg.add(L);
    mesh(L, new THREE.BoxGeometry(8, 3.6, 6.4), std(0xffffff, { map: rep(speckle('#f4e8d8', 65, 20, 4000), 3, 1), roughness: 0.85 }), [0, 1.8, 0]);
    mesh(L, new THREE.BoxGeometry(8.4, 0.3, 6.8), std(0x4a6a8a), [0, 3.75, 0]);
    mesh(L, new THREE.PlaneGeometry(1.6, 2.4), new THREE.MeshBasicMaterial({ color: 0x050608 }), [0, 1.2, 3.21], { cast: false });
    for (const x of [-0.85, 0.85]) mesh(L, new THREE.BoxGeometry(0.12, 2.5, 0.15), std(0x2a6ab0), [x, 1.25, 3.25]);
    mesh(L, new THREE.BoxGeometry(1.82, 0.12, 0.15), std(0x2a6ab0), [0, 2.48, 3.25]);
    for (const x of [-2.8, 2.8]) { mesh(L, new THREE.PlaneGeometry(1.4, 1.0), new THREE.MeshStandardMaterial({ color: 0x8ac8f0, roughness: 0.1, metalness: 0.3 }), [x, 1.9, 3.21], { cast: false }); }
    const qq2 = mulberry(81); for (let i = 0; i < 4; i++) { const b = makeBush(qq2, 0.7, 0x4a9a3a); b.position.set(-3.6 + i * 2.4 + (i > 1 ? 0.6 : -0.6), 0, 3.6); L.add(b); }
  }
  // the little car with the gold box
  const CAR = new THREE.Group(); scene.add(CAR);
  const wheels = [];
  {
    const paint = std(0x2ab0a0, { roughness: 0.3, metalness: 0.4 }), blk = std(0x151515, { roughness: 0.8 });
    mesh(CAR, new THREE.BoxGeometry(2.6, 0.5, 1.35), paint, [0, 0.42, 0]);
    mesh(CAR, new THREE.BoxGeometry(0.8, 0.22, 1.3), paint, [0.9, 0.74, 0]);
    mesh(CAR, new THREE.BoxGeometry(0.6, 0.2, 1.3), paint, [-1.0, 0.74, 0]);
    for (const z of [-0.66, 0.66]) mesh(CAR, new THREE.BoxGeometry(1.0, 0.22, 0.06), paint, [-0.05, 0.74, z]);
    const ws = mesh(CAR, new THREE.BoxGeometry(0.05, 0.42, 1.2), glassM, [0.45, 1.02, 0], { cast: false }); ws.rotation.z = 0.35; noOcclude(ws);
    mesh(CAR, new THREE.BoxGeometry(0.6, 0.05, 1.32), std(0xe8e8e8, { metalness: 0.8, roughness: 0.2 }), [1.32, 0.42, 0]);
    for (const z of [-0.45, 0.45]) mesh(CAR, new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff6d0 }), [1.31, 0.55, z], { cast: false });
    for (const [x, z] of [[0.85, 0.68], [0.85, -0.68], [-0.85, 0.68], [-0.85, -0.68]]) { const w = mesh(CAR, new THREE.CylinderGeometry(0.3, 0.3, 0.22, 20).rotateX(Math.PI / 2), blk, [x, 0.3, z]); mesh(w, new THREE.CylinderGeometry(0.15, 0.15, 0.24, 14).rotateX(Math.PI / 2), std(0xd0d0d0, { metalness: 0.8 }), [0, 0, 0]); wheels.push(w); }
    mesh(CAR, new THREE.BoxGeometry(0.5, 0.55, 1.1), std(0x8a3a2a, { roughness: 0.6 }), [-0.15, 0.85, 0]);   // seat back
  }
  const GBOX = new THREE.Group(); scene.add(GBOX);
  mesh(GBOX, new THREE.BoxGeometry(0.62, 0.42, 0.52), goldM, [0, 0.21, 0]);
  for (let k = 0; k < 5; k++) mesh(GBOX, new THREE.BoxGeometry(0.5, 0.025, 0.01), std(0x8a6a20, { metalness: 0.8, roughness: 0.4 }), [0, 0.08 + k * 0.065, 0.262]);
  const GLINT = mesh(scene, new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshBasicMaterial({ map: glowTex('rgba(255,236,170,1)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), [0, -50, 0], { cast: false }); noOcclude(GLINT);
  const carPos = (t) => runPos(d3(-72, 0, 1.55), d3(9.3, 0, 1.55), 46.16, 51.9, t, 1.4);

  // ================================================================ H. the server hall
  const Hh = new THREE.Group(); Hh.position.set(HX, 0, 0); Hh.name = 'hall'; scene.add(Hh);
  const chatT = dyn(1024, 420);
  let rackMat, bubble;
  {
    const gridT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#0a0e1a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1a3a7a'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); });
    mesh(Hh, new THREE.PlaneGeometry(80, 240).rotateX(-Math.PI / 2), std(0xffffff, { map: rep(gridT, 60, 180), roughness: 0.25, metalness: 0.5 }), [0, 0, -100], { cast: false });
    rackMat = std(0xffffff, { map: rackTex(), emissiveMap: rackEmis(), emissive: 0xffffff, emissiveIntensity: 1.6, roughness: 0.4, metalness: 0.4 });
    const rack = new THREE.BoxGeometry(0.62, 2.3, 1.0);
    const rowsX = [-1.6, 1.6, -4.6, 4.6, -7.6, 7.6, -10.6, 10.6, -13.6, 13.6];
    const N = rowsX.length * 110, R = new THREE.InstancedMesh(rack, rackMat, N), M4 = new THREE.Matrix4();
    let n = 0; for (const x of rowsX) for (let k = 0; k < 110; k++) { M4.compose(v3(x, 1.15, 2 - k * 1.05), new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), x < 0 ? Math.PI / 2 : -Math.PI / 2), v3(1, 1, 1)); R.setMatrixAt(n++, M4); }
    R.count = n; R.frustumCulled = false; Hh.add(R);
    bubble = new THREE.Group(); bubble.position.set(0, 3.0, -8); Hh.add(bubble);
    mesh(bubble, new THREE.PlaneGeometry(3.6, 1.48), new THREE.MeshBasicMaterial({ map: chatT.t, transparent: true, toneMapped: false }), [0, 0, 0], { cast: false });
    noOcclude(bubble);
  }

  // ================================================================ puppets
  const JEN = makePerson('jensen', 7), JY = makePerson('jyoung', 11), JY2 = makePerson('jyoung', 13);
  const FA = makePerson('fA', 17), FB = makePerson('fB', 19), KID = makePerson('kid', 23), STU = makePerson('student', 29);
  const SCI = makePerson('scientist', 31), INV = [makePerson('investor2', 37), makePerson('investor', 41), makePerson('investor3', 43)];
  const LAB = [makePerson('labA', 47), makePerson('labB', 53)];
  const MIN = ['miner1', 'miner2', 'miner3', 'miner4', 'miner5'].map((k, i) => makePerson(k, 61 + i * 4));
  const DIG = ['miner3', 'miner2', 'miner4'].map((k, i) => makePerson(k, 91 + i * 4));
  const ALL = [JEN, JY, JY2, FA, FB, KID, STU, SCI, ...INV, ...LAB, ...MIN, ...DIG];
  for (const p of ALL) scene.add(p.root);
  // the rush: far-away miners walking to the hills (drawn once)
  const CROWD = [];
  {
    const kinds = ['miner1', 'miner2', 'miner3', 'miner4', 'miner5'], q = mulberry(301);
    const texs = kinds.map((k, i) => personTex(k, i % 2 ? 'happy' : 'proud', i % 3 ? 'carry' : 'stand', i % 3 === 2 ? 'spade' : null, 70, i * 0.3));
    for (let i = 0; i < 46; i++) { const s = crowdSprite(texs[i % 5], 0.95 + q() * 0.1); scene.add(s); noOcclude(s); CROWD.push([s, v3(22 + q() * 26, 0, -2 - q() * 22), MINE.clone().add(v3(4 + q() * 6, 0, 6 + q() * 6)), q(), 0.03 + q() * 0.02]); }
  }

  const SPEAK = { kid: ['kid'], inv: ['inv'] };
  function talk(who, t) {
    for (const k of SPEAK[who] || []) {
      const s = EVENTS.vo[k], L = LINES[k];
      if (s != null && t >= s && t < s + L.duration && L.env) return L.env[Math.min(L.env.length - 1, Math.floor((t - s) * 60))];
    }
    return 0;
  }

  // ---------------------------------------------------------------- camera keys [t, pos, look, fov]
  const END = EVENTS.scene_end;
  const LOOP = [v3(0.82, 1.42, 3.05), v3(0.6, 1.3, 0.6), 46];
  const carAt = (t) => carPos(t);
  const KEYS = [
    // ---- A. the hook: eye to eye with the card, pull back to the robot race
    [0.0, LOOP[0], LOOP[1], LOOP[2]],
    [1.6, v3(1.0, 1.6, 3.6), v3(0.3, 1.3, 0.2), 48],
    [3.0, v3(2.6, 2.0, 4.6), v3(-8.0, 1.0, -7.0), 50],
    [4.3, v3(4.4, 1.6, 0.2), v3(-1.5, 0.95, -7.2), 48],
    [5.3, v3(7.0, 1.25, -3.4), v3(3.9, 1.05, -7.2), 44],
    [JT[0] - 0.01, v3(7.9, 1.3, -4.7), v3(4.0, 1.2, -7.2), 40],
    // ---- B. 1993: the diner at blue hour, in to the booth through the window
    [JT[0] + 0.01, b3(-6.5, 4.4, 3.4), b3(-0.6, 2.4, -7), 52],
    [7.6, b3(-3.2, 2.5, 1.6), b3(-1.4, 1.5, -6.5), 46],
    [8.9, b3(-1.5, 1.7, -2.2), b3(-1.5, 1.1, -6.4), 46],
    [9.9, b3(-1.45, 1.65, -2.6), b3(-1.5, 1.05, -6.4), 44],
    [10.8, b3(-1.35, 1.32, -4.55), b3(-1.48, 0.84, -6.3), 40],
    [12.0, b3(-1.0, 1.6, -2.4), b3(-1.6, 1.35, -8.0), 46],
    [13.3, b3(-0.9, 1.75, -2.3), b3(-1.1, 1.3, -6.4), 48],
    [14.6, b3(-0.7, 1.5, -3.2), b3(-0.8, 1.1, -6.3), 44],
    [16.2, b3(-1.25, 1.62, -4.4), b3(-1.4, 0.8, -6.25), 42],
    [17.6, b3(-1.45, 1.42, -4.85), b3(-1.5, 0.78, -6.25), 40],
    [18.7, b3(-1.2, 1.75, -2.6), b3(-1.4, 1.2, -6.3), 46],
    [19.6, b3(1.2, 2.4, -0.6), b3(2.6, 4.4, -6.4), 48],
    [20.5, b3(1.8, 2.0, 1.2), b3(2.4, 2.4, -6.0), 52],
    [21.2, b3(2.0, 1.6, 1.8), b3(2.8, 1.0, 8.6), 50],
    [22.2, b3(2.3, 1.25, 5.0), b3(2.85, 0.8, 8.8), 50],
    [23.0, b3(2.75, 1.0, 7.2), b3(3.4, 0.8, 9.4), 44],
    [JT[1] - 0.01, b3(3.15, 0.77, 9.15), TVP.clone().add(v3(0.05, 0.12, 0.1)), 40],
    // ---- C. inside the chip
    [JT[1] + 0.01, c3(0, 10, 25), c3(0, 0, 1), 52],
    [24.7, c3(1.8, 2.6, 15.2), c3(0, 1.15, 10.4), 48],
    [25.6, c3(2.4, 1.75, 13.4), c3(0.2, 1.35, 10.5), 44],
    [26.5, c3(-2.6, 1.15, 10.2), c3(3.5, 0.5, 3.5), 50],
    [27.4, c3(-6.0, 3.8, 7.5), c3(1.5, 0, -2.5), 52],
    [JT[2] - 0.01, c3(-7.5, 5.2, 4.0), c3(-3, -1.5, -4), 52],
    // ---- O. the 2006 lab, the money, the boardroom
    [JT[2] + 0.01, o3(-6.0, 1.75, 2.4), o3(-7.7, 1.55, -2.2), 50],
    [30.2, o3(-5.6, 1.6, 2.3), o3(-7.3, 1.45, -1.6), 46],
    [31.4, o3(-4.9, 1.6, 1.15), o3(-4.5, 1.3, -2.5), 46],
    [32.8, o3(-4.25, 1.5, 0.45), o3(-4.4, 1.35, -2.5), 42],
    [33.7, o3(-1.5, 1.45, 0.6), o3(-1.7, 0.8, -2.3), 46],
    [34.3, o3(-1.0, 1.55, 0.9), o3(-1.4, 1.2, -2.3), 48],
    [34.9, o3(0.6, 1.6, 2.2), o3(3.4, 1.3, -2.4), 46],
    [35.6, o3(3.4, 1.55, 1.3), o3(4.4, 1.3, -2.7), 44],
    [36.6, o3(4.4, 1.38, 0.25), o3(4.5, 1.18, -2.9), 40],
    [37.7, o3(4.5, 1.32, -0.6), o3(4.5, 1.18, -2.9), 40],
    [JT[3] - 0.01, o3(4.5, 1.2, -1.75), o3(4.5, 1.1, -2.95), 40],
    // ---- B. the 2012 bedroom
    [JT[3] + 0.01, b3(-15.6, 1.95, 6.5), b3(-11.9, 1.0, 9.4), 50],
    [40.0, b3(-14.6, 1.6, 6.5), b3(-11.9, 1.05, 9.4), 46],
    [41.1, b3(-14.3, 1.5, 6.8), b3(-11.9, 1.1, 9.5), 44],
    [41.9, b3(-14.2, 0.95, 8.9), b3(-12.5, 0.4, 10.3), 46],
    [42.6, b3(-14.1, 1.0, 8.6), b3(-12.4, 0.5, 10.2), 46],
    [43.4, b3(-14.4, 1.6, 6.6), b3(-12.0, 1.1, 9.3), 46],
    [44.8, b3(-13.5, 1.45, 7.3), b3(-11.7, 1.15, 9.5), 44],
    [JT[4] - 0.01, b3(-11.68, 1.13, 9.52), MONP.clone(), 40],
    // ---- D. the coast road
    [JT[4] + 0.01, d3(-46, 20, 34), d3(-66, 0, -2), 50],
    [47.8, d3(-49, 5, 12), d3(-52, 0.8, 0.5), 48],
    [48.9, (t) => carAt(t).add(v3(0.6, 1.5, 4.4)), (t) => carAt(t).add(v3(0.1, 0.95, 0)), 46],
    [50.1, (t) => carAt(t).add(v3(-1.3, 1.75, 2.7)), (t) => carAt(t).add(v3(-0.6, 1.0, 0)), 44],
    [51.1, d3(-1.5, 4.6, 9.5), d3(9.5, 1.4, -4.5), 50],
    [52.3, d3(8.6, 1.62, 2.6), d3(10.0, 1.3, -3.6), 48],
    [53.3, d3(9.3, 1.55, 1.4), d3(9.4, 1.35, -3.0), 48],
    [JT[5] - 0.01, d3(10.2, 1.45, -4.1), d3(10.2, 1.35, -6.5), 44],
    // ---- H. the server hall
    [JT[5] + 0.01, h3(0, 1.6, 6.5), h3(0, 1.8, -10), 52],
    [55.4, h3(0, 2.3, 1.2), h3(0, 3.0, -8), 46],
    [56.6, h3(0.3, 2.85, -3.4), h3(0, 3.05, -8), 42],
    [57.7, h3(3.0, 7.0, -5.5), h3(0, 1.0, -40), 54],
    [59.2, h3(4.0, 11, -2), h3(0, 0, -50), 56],
    [JT[6] - 0.01, h3(6, 25, -9), h3(0, 0, -70), 56],
    // ---- A. the ending: the rush, the diggers, the shovel stand, $5 trillion, back to the card
    [JT[6] + 0.01, v3(10, 16, 20), v3(-6, 0, -14), 52],
    [61.9, v3(3, 7, 11), v3(-8, 0.8, -16), 50],
    [63.4, v3(-6.0, 1.9, -8.0), v3(-10.5, 0.9, -16.5), 46],
    [64.6, v3(3.4, 1.7, 3.6), v3(1.1, 1.25, 0.2), 46],
    [66.0, v3(3.8, 1.85, 4.4), v3(0.6, 1.3, -0.6), 48],
    [67.4, v3(2.8, 2.6, 4.6), v3(-5.6, 3.2, -12.0), 48],
    [69.2, v3(1.5, 3.2, -1.0), v3(-6.5, 3.6, -12.5), 50],
    [70.6, v3(0.8, 2.0, 4.8), v3(-0.6, 2.9, -6.0), 50],
    [72.3, v3(1.0, 1.65, 3.2), v3(0.55, 1.35, 0.5), 48],
    [END, LOOP[0], LOOP[1], LOOP[2]],
  ];
  const val = (x, t) => (typeof x === 'function' ? x(t) : x);
  function segKeys(t) {
    let lo = -1, hi = 1e9;
    for (const j of JOINS) { if (t < j.t) hi = Math.min(hi, j.t); else lo = Math.max(lo, j.t); }
    return KEYS.filter((k) => k[0] >= lo && k[0] < hi + (hi > END ? 1 : 0));
  }
  function camRaw(t) {
    const ev = segKeys(t).map((k) => { const p = val(k[1], t), l = val(k[2], t); return [k[0], [p.x, p.y, p.z], [l.x, l.y, l.z], [k[3], 0, 0]]; });
    return { pos: herm(ev, t, 1), look: herm(ev, t, 2), fov: herm(ev, t, 3).x };
  }
  function herm(keys, t, idx) {
    const n = keys.length, V3 = (a) => v3(a[0], a[1], a[2]);
    if (t <= keys[0][0]) return V3(keys[0][idx]);
    if (t >= keys[n - 1][0]) return V3(keys[n - 1][idx]);
    let i = 0;
    while (keys[i + 1][0] < t) i++;
    const seg = (j) => V3(keys[j + 1][idx]).sub(V3(keys[j][idx])).divideScalar(keys[j + 1][0] - keys[j][0]);
    const tan = (j) => {
      if (j === 0 || j === n - 1) return v3();
      const a = seg(j - 1), b = seg(j);
      const m = V3(keys[j + 1][idx]).sub(V3(keys[j - 1][idx])).divideScalar(keys[j + 1][0] - keys[j - 1][0]);
      const lim = 1.6 * Math.min(a.length(), b.length());
      if (a.dot(b) <= 0) return v3();
      return m.length() > lim ? m.setLength(lim) : m;
    };
    const t0 = keys[i][0], t1 = keys[i + 1][0], dt = t1 - t0;
    const p0 = V3(keys[i][idx]), p1 = V3(keys[i + 1][idx]);
    const m0 = tan(i).multiplyScalar(dt), m1 = tan(i + 1).multiplyScalar(dt);
    const u = (t - t0) / dt, u2 = u * u, u3 = u2 * u;
    return p0.multiplyScalar(2 * u3 - 3 * u2 + 1).add(m0.multiplyScalar(u3 - 2 * u2 + u)).add(p1.multiplyScalar(-2 * u3 + 3 * u2)).add(m1.multiplyScalar(u3 - u2));
  }

  // ---------------------------------------------------------------- screens
  const drawKidScreen = (t) => screenKid.draw(Math.floor(t * 30), (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h * 0.45); gr.addColorStop(0, '#ff8ac0'); gr.addColorStop(1, '#ffd08a'); g.fillStyle = gr; g.fillRect(0, 0, w, h * 0.45);
    g.fillStyle = '#3ac87a'; g.fillRect(0, h * 0.45, w, h);
    const off = (t * 3) % 1;
    g.fillStyle = '#4a4a5a'; g.beginPath(); g.moveTo(w * 0.46, h * 0.45); g.lineTo(w * 0.54, h * 0.45); g.lineTo(w * 0.95, h); g.lineTo(w * 0.05, h); g.closePath(); g.fill();
    for (let k = 0; k < 6; k++) { const z = ((k + off) / 6) ** 2, y = h * 0.45 + z * h * 0.55, ww = 4 + z * 14; g.fillStyle = '#fff'; g.fillRect(w / 2 - ww / 2, y, ww, 3 + z * 10); }
    const cx = w / 2 + Math.sin(t * 2) * 30; g.fillStyle = '#e8304a'; g.beginPath(); g.roundRect(cx - 34, h * 0.74, 68, 34, 8); g.fill(); g.fillStyle = '#222'; g.fillRect(cx - 30, h * 0.74 + 28, 14, 10); g.fillRect(cx + 16, h * 0.74 + 28, 14, 10);
    g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  });
  const ICONS = { CAT: (g, x, y) => { g.fillStyle = '#e8a050'; g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 24, y - 10); g.lineTo(x - 18, y - 38); g.lineTo(x - 4, y - 22); g.moveTo(x + 24, y - 10); g.lineTo(x + 18, y - 38); g.lineTo(x + 4, y - 22); g.fill(); g.fillStyle = '#222'; g.fillRect(x - 12, y - 4, 6, 6); g.fillRect(x + 6, y - 4, 6, 6); },
    DOG: (g, x, y) => { g.fillStyle = '#a06a3a'; g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill(); g.fillStyle = '#6a4020'; g.beginPath(); g.ellipse(x - 26, y, 10, 22, 0.3, 0, 7); g.ellipse(x + 26, y, 10, 22, -0.3, 0, 7); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.arc(x, y + 8, 6, 0, 7); g.fill(); },
    BOAT: (g, x, y) => { g.fillStyle = '#3a6ad8'; g.fillRect(x - 40, y + 14, 80, 4); g.fillStyle = '#e8304a'; g.beginPath(); g.moveTo(x - 32, y + 6); g.lineTo(x + 32, y + 6); g.lineTo(x + 22, y + 20); g.lineTo(x - 22, y + 20); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, y - 34); g.lineTo(x, y + 4); g.lineTo(x + 26, y + 4); g.fill(); } };
  const drawStuScreen = (t) => {
    const phase = t < 39.6 ? 0 : t < 42.9 ? 1 : 2;
    screenStu.draw(`${phase}|${Math.floor(t * 12)}`, (g, w, h) => {
      g.fillStyle = '#0e1426'; g.fillRect(0, 0, w, h);
      if (phase === 0) { g.fillStyle = '#5af0ff'; g.font = FONT(30); g.fillText('> training...', 24, 52); g.fillStyle = '#2a3a5a'; g.fillRect(24, 80, w - 48, 18); g.fillStyle = '#5af0ff'; g.fillRect(24, 80, (w - 48) * ((t * 0.37) % 1), 18); return; }
      if (phase === 1) {
        ['CAT', 'DOG', 'BOAT'].forEach((k, i) => {
          const x = 90 + i * 166, y = 150; g.fillStyle = '#e8eef8'; g.fillRect(x - 70, y - 80, 140, 150); ICONS[k](g, x, y - 8);
          const on = t > 40.4 + i * 0.6; g.fillStyle = on ? '#2ac870' : '#556'; g.fillRect(x - 70, y + 76, 140, 40); g.fillStyle = '#fff'; g.font = FONT(28); g.textAlign = 'center'; g.fillText(on ? `${k} ✓` : '...', x, y + 106); g.textAlign = 'left';
        });
        g.fillStyle = '#5af0ff'; g.font = FONT(26); g.fillText('AI: I can see!', 24, 360);
        return;
      }
      g.fillStyle = '#ffd24a'; g.font = FONT(34); g.fillText('IMAGE CONTEST', 24, 50);
      const grow = smooth(ramp(t, 43.1, 44.4));
      [['TEAM A', 0.62, '#6a7a9a'], ['TEAM B', 0.6, '#6a7a9a'], ['TEAM C', 0.57, '#6a7a9a'], ['GAME CHIPS', 0.95, '#2ac870']].forEach(([n, v, c], i) => {
        const y = 90 + i * 70; g.fillStyle = '#c8d0e0'; g.font = FONT(24); g.fillText(n, 24, y + 30);
        g.fillStyle = c; g.fillRect(190, y + 6, 290 * v * (i === 3 ? grow : 1), 36);
        if (i === 3 && grow > 0.95) { g.fillStyle = '#ffd24a'; g.font = FONT(28); g.fillText('#1', 440, y + 34); }
      });
    });
  };
  const drawGauge = (lv, red) => gaugeT.draw(`${Math.round(lv * 100)}|${red}`, (g, w, h) => {
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2a3a'; g.font = FONT(30); g.textAlign = 'center'; g.fillText('CASH', w / 2, 40);
    g.fillStyle = '#d8d8e0'; g.beginPath(); g.roundRect(w / 2 - 24, 60, 48, h - 150, 24); g.fill(); g.beginPath(); g.arc(w / 2, h - 60, 42, 0, 7); g.fill();
    const col = red ? '#e8304a' : '#2ac870'; g.fillStyle = col; g.beginPath(); g.arc(w / 2, h - 60, 32, 0, 7); g.fill();
    const top = 70 + (h - 170) * (1 - lv); g.fillRect(w / 2 - 14, top, 28, h - 60 - top);
    g.fillStyle = '#2a2a3a'; for (let k = 0; k < 6; k++) g.fillRect(w / 2 + 28, 80 + k * 60, 20, 4);
  });
  const drawSales = (n) => salesBB.draw(n, (g, w, h) => {
    g.fillStyle = '#10142a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7af0ff'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
    g.textAlign = 'center'; g.fillStyle = '#7af0ff'; g.font = FONT(56); g.fillText('CHIPS SOLD', w / 2, 80);
    g.fillStyle = '#ffd24a'; g.font = FONT(130); g.fillText(n.toLocaleString('en-US'), w / 2, 220);
  });
  const drawCuda = (t) => cudaT.draw(t < 29.9 ? 0 : 1, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#1a1a4a'); gr.addColorStop(1, '#3a1a5a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.textAlign = 'center'; g.fillStyle = '#9ad8ff'; g.font = FONT(60); g.fillText('NOW LAUNCHING · 2006', w / 2, 110);
    g.fillStyle = t < 29.9 ? '#555a7a' : '#ffd24a'; g.font = FONT(250); g.fillText('CUDA', w / 2, 360);
    g.fillStyle = '#fff'; g.font = FONT(48); g.fillText('game chips for science', w / 2, 480);
  });
  const drawMol = (t) => molT.draw(Math.floor(t * 20), (g, w, h) => {
    g.fillStyle = '#0a1020'; g.fillRect(0, 0, w, h);
    const a = t * 1.4; const P = [[0, 0, 0], [1, 0.4, 0.3], [-1, 0.3, -0.4], [0.3, -1, 0.5], [-0.4, 1, -0.6], [1.6, 1.1, 0], [-1.7, -0.6, 0.4]];
    const pr = P.map(([x, y, z]) => [w / 2 + (x * Math.cos(a) - z * Math.sin(a)) * 80, h / 2 + y * 80]);
    g.strokeStyle = '#c8d0e0'; g.lineWidth = 8; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(...pr[0]); g.lineTo(...pr[k]); g.stroke(); } g.beginPath(); g.moveTo(...pr[1]); g.lineTo(...pr[5]); g.moveTo(...pr[2]); g.lineTo(...pr[6]); g.stroke();
    pr.forEach(([x, y], k) => { g.fillStyle = ['#e8304a', '#3aa0e8', '#3aa0e8', '#ffd24a', '#ffffff', '#5af07a', '#5af07a'][k]; g.beginPath(); g.arc(x, y, k ? 26 : 34, 0, 7); g.fill(); });
  });
  const drawWx = (t) => wxT.draw(Math.floor(t * 20), (g, w, h) => {
    g.fillStyle = '#123a6a'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a8a4a'; g.beginPath(); g.ellipse(120, 300, 160, 90, 0.3, 0, 7); g.fill();
    for (let k = 0; k < 5; k++) { g.strokeStyle = `rgba(255,255,255,${0.9 - k * 0.15})`; g.lineWidth = 14; g.beginPath(); g.arc(w * 0.62, h * 0.45, 30 + k * 26, t * 2 + k * 0.6, t * 2 + k * 0.6 + 4.2); g.stroke(); }
  });
  const drawChart = (t) => chartT.draw(Math.floor(t * 20), (g, w, h) => {
    g.fillStyle = '#f4f6fa'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2a3a'; g.font = FONT(56); g.fillText('SHARE PRICE', 50, 80);
    const u = smooth(ramp(t, 34.8, 36.2)); g.strokeStyle = '#e8304a'; g.lineWidth = 16; g.lineJoin = 'round'; g.beginPath();
    const pts = [[80, 180], [240, 160], [380, 230], [520, 210], [660, 330], [800, 380], [940, 500]]; const n = 1 + Math.floor(u * (pts.length - 1)); pts.slice(0, n + 1).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    if (u > 0.97) { g.fillStyle = '#e8304a'; g.beginPath(); g.moveTo(960, 540); g.lineTo(900, 470); g.lineTo(990, 470); g.fill(); }
  });
  const drawChat = (t) => {
    const ph = t < 55.25 ? 0 : t < 56.15 ? 1 : 2;
    chatT.draw(`${ph}|${Math.floor(t * 8)}`, (g, w, h) => {
      g.clearRect(0, 0, w, h); if (ph === 0) return;
      g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(20, 20, w - 40, h - 110, 60); g.fill(); g.beginPath(); g.moveTo(140, h - 92); g.lineTo(110, h - 20); g.lineTo(230, h - 92); g.fill();
      g.textAlign = 'center'; g.textBaseline = 'middle';
      if (ph === 1) { for (let k = 0; k < 3; k++) { g.fillStyle = Math.floor(t * 8) % 3 === k ? '#2a2a3a' : '#a0a4b0'; g.beginPath(); g.arc(w / 2 - 90 + k * 90, (h - 90) / 2 + 10, 26, 0, 7); g.fill(); } return; }
      const msg = 'Hello, world!'; const n = Math.min(msg.length, Math.floor((t - 56.15) * 22));
      g.fillStyle = '#1a1a2a'; g.font = FONT(110); g.fillText(msg.slice(0, n), w / 2, (h - 90) / 2 + 14);
    });
  };

  // ---------------------------------------------------------------- update
  const TINT = [new THREE.Color(1.0, 0.94, 0.86), new THREE.Color(0.88, 0.9, 1.0), new THREE.Color(0.96, 0.93, 1.0), new THREE.Color(1, 1, 1), new THREE.Color(1.0, 0.99, 0.96), new THREE.Color(0.82, 0.9, 1.0)];
  const P1 = (k) => poseAt([[0, k]], 0);
  const hide = (P) => P.update(0, v3(), { pos: v3(0, -100, 0), visible: false });
  const M4 = new THREE.Matrix4(), QI = new THREE.Quaternion(), ONE = v3(1, 1, 1);
  function update(t, cam) {
    const si = segIdx(t), sg = LOOK_OF[si], cp = cam.position, tint = TINT[sg];
    applyLook(sg, cp);
    setPuppetLight(LOOKS[sg].sun);
    const focus = cp.clone().add(cam.getWorldDirection(v3()).multiplyScalar(8));
    sun.position.copy(focus).add(LOOKS[sg].sun.clone().multiplyScalar(320)); sun.target.position.copy(focus);
    const span = cp.y > 8 ? 50 : 18;
    const s2 = sun.shadow.camera; s2.left = -span; s2.right = span; s2.top = span; s2.bottom = -span; s2.near = 200; s2.far = 460; s2.updateProjectionMatrix();
    const scale = 1920 / 2 / Math.tan((cam.fov * Math.PI) / 360);
    FW.mat.uniforms.scale.value = scale; PUFF.mat.uniforms.scale.value = scale;
    sea.material.normalMap.offset.set(t * 0.004, t * 0.006);

    for (const P of ALL) hide(P);
    for (const c of CROWD) c[0].visible = false;
    const subjects = [];
    proto.visible = bigChip.visible = buoy.visible = CAR.visible = GBOX.visible = false; GLINT.position.y = -50;
    STACKS.forEach((s) => { s.visible = false; }); BOXES.forEach((b) => { b.position.y = -50; }); BILLS.forEach((b) => { b.position.y = -50; });
    ROBOTS.forEach((R) => { R.visible = false; });
    let fwOn = false, puffOn = false;

    if (sg === 0) {
      // ================= the valley. si 0 = the hook, si 7 = the ending (loops back to frame 1)
      const end = si === 7;
      setPL(0, v3(-1.2, 2.2, 1.2), 0xffc070, 6, 6);
      // billboard: $5T at the loop frame; counts up in the ending
      let n = 5, yr = '2025';
      if (end) for (const [tt, nn, yy] of VAL) if (t >= tt) { n = nn; yr = yy; }
      drawBoard(n, yr, end && t > 69.5 && t < 69.9);
      // robots: the race in the hook
      if (!end) {
        ROBOTS.forEach((R, i) => {
          R.visible = true; const x = robotX(i, t); R.position.set(x, 0, RLANE[i]);
          runCycle(R, t * 13 + i * 1.7, x < 30 ? 1 : 0.3);
        });
        const brk = smooth(ramp(t, 5.2, 5.55));
        ribbon[0].rotation.x = brk * 1.2; ribbon[1].rotation.x = -brk * 1.2; ribbon[0].position.y = ribbon[1].position.y = 1.15 - brk * 0.6;
        if (t > 3.2) subjects.push(['robot', ROBOTS[2].position.clone().add(v3(0, 1.4, 0)), ROBOTS[2]]);
      } else { ribbon[0].rotation.x = ribbon[1].rotation.x = 0; ribbon[0].position.y = ribbon[1].position.y = 1.15; }
      // Jensen. The loop frame: eye contact, the card held up; the hook turns him to the race.
      const LOOPT = END - 1.0;
      const camLook = !end ? 1 - smooth(ramp(t, 1.4, 2.4)) : smooth(ramp(t, LOOPT - 0.5, LOOPT));
      const jPose = !end ? [[0, 'hold'], [3.2, 'point'], [5.4, 'fists']]
        : [[0, 'hips'], [64.45, 'give'], [65.5, 'hips'], [67.3, 'point'], [69.6, 'fists'], [71.6, 'hold']];
      const jExpr = !end ? [[0, 'camera'], [1.7, 'sly'], [3.6, 'proud'], [5.3, 'laugh']]
        : [[0, 'sly'], [64.4, 'happy'], [66.0, 'proud'], [69.5, 'laugh'], [71.5, 'proud'], [LOOPT - 0.45, 'camera']];
      const holdCard = !end ? t < 3.2 : t >= 71.6;
      const giving = end && t >= 64.45 && t < 65.5;
      JEN.update(t, cp, {
        pos: JP, yaw: (!end && t > 2.6) || (end && t > 67.0 && t < 71.6) ? -0.9 : end && t > 63.8 && t < 67.0 ? 1.1 : 0.3, tint,
        maxView: lerp(85, 8, camLook), expr: exprAt(jExpr, t), pose: poseAt(jPose, t),
        prop: holdCard ? 'gpu' : giving ? 'shovel' : null,
        leanAdd: !end ? 0 : 0,
      });
      if (holdCard) { const h = JEN.anchors?.hand; if (h) { GLINT.position.copy(JEN.world(h[0] + 40, h[1] - 10)).add(v3(0, 0, 0.08)); GLINT.scale.setScalar(0.5 + 0.08 * Math.sin(t * 5)); } }
      subjects.push(['jensen', JP.clone().add(v3(0, 1.6, 0)), JEN.root]);
      if (end) {
        // the rush: everyone walking to the hills, diggers at the mine
        CROWD.forEach(([s, a, b, ph, sp]) => { s.visible = t < 66.5; const u = (ph + (t - 60) * sp) % 1; s.position.copy(a).lerp(b, u); });
        DIG.forEach((P, i) => {
          const p = MINE.clone().add(v3(3.2 + i * 1.6, 0, 6.2 + (i % 2) * 1.4));
          const dig = Math.sin(t * 5 + i * 2) > 0;
          P.update(t, cp, { pos: p, yaw: -1.3 + i * 0.4, tint, maxView: 75, expr: exprAt([[0, i === 1 ? 'doubt' : 'deadpan']], t), pose: P1(dig ? 'shovel' : 'stand'), prop: 'spade', leanAdd: dig ? 8 : 0 });
        });
        puffOn = true;
        const PS = PUFF;
        for (let i = 0; i < PS.n; i++) {
          const q = mulberry(5000 + i), d = DIG[i % 3], base = MINE.clone().add(v3(3.6 + (i % 3) * 1.6, 0.15, 6.4 + ((i % 3) % 2) * 1.4));
          const life = 1.2, u = ((t + q() * life) % life) / life;
          const p = base.add(v3((q() - 0.5) * 0.9 + u * 0.4, u * 0.9, (q() - 0.5) * 0.6));
          PS.a.position.setXYZ(i, p.x, p.y, p.z); PS.a.size.setX(i, t < 66 ? 0.25 + u * 0.5 : 0); PS.a.alpha.setX(i, Math.sin(u * Math.PI) * 0.45); PS.a.color.setXYZ(i, 0.75, 0.58, 0.4); void d;
        }
        PS.flush();
        // the queue at the stand: coins in hand, one gets a chip-shovel; they march off at the end
        MIN.forEach((P, i) => {
          const q0 = v3(1.75 + i * 0.62, 0, 0.35 - i * 0.95);
          const gone = runPos(q0, q0.clone().add(v3(9, 0, -10)), 71.8 + i * 0.12, 74.0 + i * 0.12, t, 0.6);
          const leaving = t > 71.8 + i * 0.12;
          const got = (i === 0 && t > 65.3) || (i > 0 && t > 66.2 + i * 0.4);
          P.update(t, cp, {
            visible: t < 74.0, pos: gone, yaw: leaving ? yawTo(q0, q0.clone().add(v3(9, 0, -10))) : yawTo(q0, JP), tint, maxView: 70,
            expr: exprAt(got ? [[0, 'laugh']] : [[0, i % 2 ? 'happy' : 'proud']], t + i * 0.2),
            pose: P1(t > 69.6 && t < 71.8 ? (Math.sin(t * 8 + i) > 0 ? 'fists' : 'lift') : got ? 'lift' : 'hold'),
            prop: got ? 'shovel' : 'coins',
            walk: leaving ? { phase: t * 11 + i, amt: 1 } : { phase: 0, amt: 0 },
          });
        });
        if (t > 64.0 && t < 66.4) subjects.push(['miner', v3(1.75, 1.55, 0.35), MIN[0].root]);
        // fireworks
        if (t > 69.8) {
          fwOn = true; const S = FW;
          for (let i = 0; i < S.n; i++) {
            const B = BURSTS[i % BURSTS.length], q = mulberry(9000 + i), d = t - B[0] - q() * 0.05;
            if (d < 0 || d > 1.8) { S.a.size.setX(i, 0); continue; }
            const dir = v3(q() - 0.5, q() - 0.5, q() - 0.5).normalize();
            const R = 6 * (1 - Math.exp(-d * 4));
            const p = B[1].clone().add(dir.multiplyScalar(R)).add(v3(0, -d * d * 1.5, 0));
            S.a.position.setXYZ(i, p.x, p.y, p.z); S.a.size.setX(i, 0.7); S.a.alpha.setX(i, Math.max(0, 1 - d / 1.8));
            const c = new THREE.Color(B[2]); S.a.color.setXYZ(i, c.r * 1.6, c.g * 1.6, c.b * 1.6);
          }
          S.flush();
        }
      }
    } else if (si === 1) {
      // ================= 1993: the diner booth, the kid across the street
      setPL(0, b3(-1.4, 2.6, -7.4), 0xffd49a, 9, 9);
      setPL(1, b3(2.0, 2.6, 8.0), 0xffd8a8, t > 19.5 ? 14 : 4, 8);
      setPL(2, TVP.clone().add(v3(-0.5, 0.2, -0.4)), 0xff9ad8, t > 19.5 ? 5 : 1, 4);
      const lv = t < 10.6 ? 0.72 : t < 12.4 ? lerp(0.72, 0.06, smooth(ramp(t, 10.7, 12.3))) : t < 14.0 ? 0.06 : lerp(0.06, 0.62, smooth(ramp(t, 14.0, 14.8)));
      drawGauge(lv, lv < 0.3);
      drawSales(Math.round(1000000 * smooth(ramp(t, 19.3, 20.9)) / 1000) * 1000);
      drawKidScreen(t);
      // the first chip: sits on the napkin, sparks and flops over at "flops"
      proto.visible = true;
      const fl = smooth(ramp(t, 10.55, 10.95));
      proto.position.copy(TABLE).add(v3(0.08, 0.045 + Math.sin(fl * Math.PI) * 0.18, 0.15)); proto.rotation.set(0, 0.3, fl * Math.PI);
      if (t > 10.5 && t < 12.6) {
        puffOn = true; const PS = PUFF;
        for (let i = 0; i < PS.n; i++) {
          const q = mulberry(6000 + i), u = ((t - 10.5) * 0.6 + q()) % 1;
          const p = proto.position.clone().add(v3((q() - 0.5) * 0.08 + u * 0.1, u * 0.8, (q() - 0.5) * 0.08));
          PS.a.position.setXYZ(i, p.x, p.y, p.z); PS.a.size.setX(i, 0.04 + u * 0.2); PS.a.alpha.setX(i, Math.sin(u * Math.PI) * 0.6 * (1 - smooth(ramp(t, 12.0, 12.6)))); PS.a.color.setXYZ(i, 0.35, 0.35, 0.4);
        }
        PS.flush();
      }
      // the lifebuoy: thrown in through the door, drops over him
      if (t > 12.9) {
        buoy.visible = true;
        const land = JB.clone().add(v3(0, 1.05, 0));
        if (t < 13.95) { buoy.position.copy(ballistic(b3(4.6, 2.4, -7.6), land, 12.95, 1.0, t)); buoy.rotation.set(Math.sin(t * 7) * 0.4, t * 5, 0.3); }
        else { const s = Math.exp(-(t - 13.95) * 5) * Math.sin((t - 13.95) * 26) * 0.06; buoy.position.copy(land).add(v3(0, s, 0)); buoy.rotation.set(0.12, 0.6, 0.05); }
        buoyTag.lookAt(cp);
      }
      // "bet everything on one chip": the stacks slide onto the one chip
      bigChip.visible = t > 15.9;
      bigChip.position.copy(TABLE).add(v3(0, 0.045, -0.05)); bigChip.rotation.y = 0.2;
      STACKS.forEach((s, i) => {
        s.visible = t > 15.9;
        const a = TABLE.clone().add(v3(0.34, 0.03, -0.42 + i * 0.2)), b = TABLE.clone().add(v3(-0.02 + (i % 3 - 1) * 0.08, 0.06, -0.12 + (i % 2) * 0.13));
        const u = smooth(ramp(t, 16.75 + i * 0.12, 17.45 + i * 0.12));
        s.position.copy(a).lerp(b, u); s.position.y += Math.sin(u * Math.PI) * 0.06;
      });
      // boxes stack up on the sidewalk as the counter rolls
      BOXES.forEach((b, i) => {
        const t0 = 19.2 + i * 0.09; if (t < t0) return;
        const k = smooth(ramp(t, t0, t0 + 0.25)); const col = i % 6, row = Math.floor(i / 6);
        b.position.copy(b3(0.5 + col * 0.55, 0.32 + row * 0.41 + (1 - k) * 1.2, -4.9)); b.rotation.y = (i % 3) * 0.08; b.scale.setScalar(Math.max(0.01, k));
      });
      const sit = (tt) => (tt > 18.6 ? 0 : 1);
      JY.update(t, cp, {
        visible: sit(t) || t < 19.6, pos: JB, yaw: -Math.PI / 2, tint, maxView: 70,
        expr: exprAt([[0, 'sly'], [8.3, 'happy'], [10.4, 'shock'], [11.6, 'fear'], [12.6, 'doubt'], [13.9, 'shock'], [14.3, 'laugh'], [15.2, 'proud'], [16.5, 'sly'], [17.6, 'proud'], [18.9, 'laugh']], t),
        pose: poseAt([[0, 'hold'], [8.9, 'point'], [9.6, 'hold'], [10.4, 'panic'], [11.6, 'shrug'], [13.9, 'panic'], [14.3, 'fists'], [15.3, 'hips'], [16.6, 'give'], [17.6, 'fold'], [18.8, 'fists']], t),
        prop: t < 10.4 ? 'napkin' : null,
      });
      FA.update(t, cp, { pos: FAP, yaw: Math.PI / 2, tint, maxView: 70, expr: exprAt([[0, 'happy'], [10.4, 'shock'], [11.7, 'fear'], [14.0, 'shock'], [14.4, 'laugh'], [16.6, 'shock'], [17.6, 'happy']], t + 0.1), pose: poseAt([[0, 'fold'], [10.4, 'panic'], [12.0, 'fold'], [14.4, 'fists'], [15.4, 'fold']], t) });
      FB.update(t, cp, { pos: FBP, yaw: Math.PI / 2, tint, maxView: 70, expr: exprAt([[0, 'proud'], [10.4, 'shock'], [11.7, 'doubt'], [14.0, 'shock'], [14.4, 'laugh'], [16.6, 'shock'], [17.6, 'laugh']], t + 0.2), pose: poseAt([[0, 'hold'], [10.4, 'panic'], [12.0, 'shrug'], [14.4, 'fists'], [15.4, 'hold']], t) });
      if (t < 19.2) subjects.push(['jensen', JB.clone().add(v3(0, 1.62, 0)), JY.root]);
      // the kid and the TV
      KID.update(t, cp, {
        pos: KIDP, yaw: yawTo(KIDP, TVP), scale: 0.66, tint, maxView: 72,
        expr: exprAt([[0, 'happy'], [21.97, 'shock'], [22.55, 'laugh']], t), pose: P1('hold'), prop: 'pad', talk: talk('kid', t),
        leanAdd: t > 21.97 && t < 22.5 ? -10 : 0,
      });
      if (t > 21.0) subjects.push(['kid', KIDP.clone().add(v3(0, 1.1, 0)), KID.root]);
    } else if (si === 2) {
      // ================= inside the chip: thousands of tiny sums at once
      const on = smooth(ramp(t, 25.3, 25.9));
      let i = 0;
      for (const [x, z, ph, s] of SPARK) {
        const blink = 0.5 + 0.5 * Math.sin(t * 9 + ph * 7);
        const k = on * (0.4 + 0.6 * blink);
        M4.compose(v3(x, 0.92 * s / 0.47 + 0.1 + blink * 0.08, z + 0.02), QI, ONE.clone().multiplyScalar(Math.max(0.001, k * 1.3)));
        sparkM.setMatrixAt(i, M4);
        M4.compose(v3(x, 0.98 * s / 0.47 + 0.18 + blink * 0.12, z + 0.03), QI, ONE.clone().multiplyScalar(Math.max(0.001, k)));
        plusM.setMatrixAt(i, M4); i++;
      }
      sparkM.instanceMatrix.needsUpdate = true; plusM.instanceMatrix.needsUpdate = true;
      JY.update(t, cp, {
        pos: JC, yaw: Math.PI + 0.15, tint, maxView: lerp(150, 70, smooth(ramp(t, 24.3, 24.9))),
        expr: exprAt([[0, 'neutral'], [24.4, 'shock'], [25.6, 'sly'], [26.7, 'proud']], t), pose: poseAt([[0, 'hips'], [24.4, 'panic'], [25.5, 'point']], t),
      });
      subjects.push(['jensen', JC.clone().add(v3(0, 1.6, 0)), JY.root]);
    } else if (si === 3) {
      // ================= 2006: the launch, the scientist, the cost, the investors
      setPL(0, o3(-7.0, 2.4, -0.6), 0xd8e4ff, 6, 8);
      drawCuda(t); drawMol(t); drawWx(t); drawChart(t);
      JY.update(t, cp, {
        visible: t < 33.5, pos: JL, yaw: 0.75, tint, maxView: 60,
        expr: exprAt([[0, 'sly'], [29.9, 'proud'], [31.2, 'happy']], t), pose: poseAt([[0, 'hips'], [29.8, 'present'], [31.6, 'hold']], t),
      });
      SCI.update(t, cp, {
        pos: SCIP, yaw: 0.25, tint, maxView: 60, prop: 'gpu2',
        expr: exprAt([[0, 'neutral'], [31.4, 'shock'], [31.9, 'laugh'], [33.0, 'happy']], t), pose: poseAt([[0, 'hold'], [32.2, 'lift'], [33.3, 'hold']], t),
      });
      // the money flies away from the pile
      BILLS.forEach((b, i) => {
        const q = mulberry(800 + i), t0 = 33.55 + q() * 1.0, d = t - t0; if (d < 0) return;
        b.position.copy(MONEY).add(v3((q() - 0.5) * 0.6 + d * (0.6 + q()) * (q() > 0.5 ? 1 : -0.4), 0.3 + d * (1.6 + q()) - d * d * 0.25, (q() - 0.5) * 0.4 + d * 0.5));
        b.rotation.set(d * (3 + q() * 4), d * (2 + q() * 3), d * 5);
      });
      JY2.update(t, cp, {
        pos: JL2, yaw: yawTo(JL2, INVP[1]), tint, maxView: 120,
        expr: exprAt([[0, 'proud'], [35.0, 'fear']], t), pose: poseAt([[0, 'present'], [35.2, 'shrug']], t),
      });
      INV.forEach((P, i) => {
        P.update(t, cp, {
          pos: INVP[i], yaw: 0.0 + (i - 1) * -0.15, tint, maxView: 40, talk: i === 1 ? talk('inv', t) : 0,
          expr: exprAt(i === 1 ? [[0, 'doubt'], [36.5, 'deadpan'], [37.55, 'smug']] : [[0, 'neutral'], [35.0, 'doubt'], [37.7, 'smug']], t + i * 0.15),
          pose: poseAt(i === 1 ? [[0, 'fold'], [37.5, 'shrug']] : [[0, 'fold']], t),
        });
      });
      if (t < 31.0) subjects.push(['jensen', JL.clone().add(v3(0, 1.6, 0)), JY.root]);
      else if (t < 33.4) subjects.push(['scientist', SCIP.clone().add(v3(0, 1.6, 0)), SCI.root]);
      else if (t > 35.2) subjects.push(['investor', INVP[1].clone().add(v3(0, 1.6, 0)), INV[1].root]);
    } else if (si === 4) {
      // ================= 2012: the student's bedroom
      setPL(0, MONP.clone().add(v3(-0.6, 0.2, -0.4)), 0x8ac8ff, 6 + 4 * smooth(ramp(t, 43.2, 44.0)), 5);
      setPL(1, b3(-13.6, 2.8, 8.2), 0xffc890, 7, 8);
      setPL(2, PCP.clone().add(v3(-0.4, 0.4, -0.3)), 0x5af0ff, 3, 3);
      drawStuScreen(t);
      STU.update(t, cp, {
        pos: STUP, yaw: yawTo(STUP, MONP), tint, maxView: 65,
        expr: exprAt([[0, 'neutral'], [40.4, 'happy'], [43.2, 'shock'], [44.2, 'laugh']], t),
        pose: poseAt([[0, 'hold'], [43.2, 'panic'], [44.2, 'fists']], t),
      });
      subjects.push(['student', STUP.clone().add(v3(0, 1.55, 0)), STU.root]);
      // the trophy pops up on the desk
      GBOX.visible = false;
      if (t > 44.0) { GLINT.position.copy(b3(-11.9, 1.15, 9.15)); GLINT.scale.setScalar(smooth(ramp(t, 44.0, 44.3)) * 0.7); }
      trophy.visible = t > 44.0; trophy.scale.setScalar(Math.max(0.01, smooth(ramp(t, 44.0, 44.3)))); trophy.position.copy(b3(-11.95, 0.77, 9.1));
    } else if (si === 5) {
      // ================= 2016: the coast road, the gold box, the tiny lab
      const cpos = carPos(t);
      CAR.visible = true; CAR.position.copy(cpos);
      const vel = t < 51.9 ? carPos(t + 0.02).distanceTo(cpos) / 0.02 : 0;
      wheels.forEach((w) => { w.rotation.z = -t * vel * 3.3; });
      const out = t > 52.0;
      GBOX.visible = true;
      if (!out) { GBOX.position.copy(cpos).add(v3(-0.85, 0.68, 0)); GBOX.rotation.set(0, 0, 0); }
      JEN.update(t, cp, {
        visible: !out, pos: cpos.clone().add(v3(0.12, -0.38, -0.05)), yaw: Math.PI / 2, tint, maxView: 70,
        expr: exprAt([[0, 'happy'], [48.4, 'proud'], [49.8, 'sly']], t), pose: P1('hold'),
      });
      if (out) {
        JEN.update(t, cp, {
          pos: JD, yaw: 0.15, tint, maxView: 60, prop: 'box',
          expr: exprAt([[0, 'proud'], [53.2, 'laugh'], [53.6, 'proud']], t), pose: P1('carry'),
          leanAdd: t > 53.15 && t < 53.6 ? -6 * Math.sin((t - 53.15) * 14) : 0,
        });
        GBOX.position.copy(JD).add(v3(0.1, 0.92, 0.32)); GBOX.rotation.set(0, 0.15, 0);
      }
      GLINT.position.copy(GBOX.position).add(v3(0.2, 0.42, 0.3)); GLINT.scale.setScalar(0.4 + 0.3 * Math.max(0, Math.sin(t * 3.1)));
      LAB.forEach((P, i) => P.update(t, cp, {
        pos: LAP[i], yaw: yawTo(LAP[i], JD), tint, maxView: 70,
        expr: exprAt([[0, 'happy'], [52.4, 'laugh']], t + i * 0.2), pose: P1(t > 52.2 ? (Math.sin(t * 7 + i) > 0 ? 'wave' : 'fists') : 'stand'),
      }));
      if (t > 48.6 && t < 50.8) subjects.push(['box', GBOX.position.clone().add(v3(0, 0.2, 0)), GBOX]);
      else if (t > 52.2) subjects.push(['jensen', JD.clone().add(v3(0, 1.6, 0)), JEN.root]);
    } else if (si === 6) {
      // ================= the server hall: the chat bubble, tens of thousands of chips
      drawChat(t);
      const pop = smooth(ramp(t, 55.25, 55.5));
      bubble.scale.setScalar(Math.max(0.01, pop * (1 + 0.08 * Math.exp(-(t - 55.5) * 6))));
      bubble.lookAt(cp);
      const gold = smooth(ramp(t, 59.2, 59.7));
      rackMat.emissive.setRGB(1, lerp(1, 0.85, gold), lerp(1, 0.4, gold)); rackMat.emissiveIntensity = 2.4 + gold * 2.4 + 0.3 * Math.sin(t * 6);
      setPL(0, h3(0, 3.5, -8), 0x6a9aff, 8, 12);
    }
    if (!fwOn) FW.clear();
    if (!puffOn) PUFF.clear();
    return { subjects };
  }
  // a little gold trophy for the 2012 contest
  const trophy = new THREE.Group(); scene.add(trophy);
  mesh(trophy, new THREE.CylinderGeometry(0.07, 0.09, 0.06, 16), std(0x3a2a1a), [0, 0.03, 0]);
  mesh(trophy, new THREE.CylinderGeometry(0.02, 0.03, 0.12, 10), goldM, [0, 0.12, 0]);
  mesh(trophy, new THREE.CylinderGeometry(0.09, 0.03, 0.14, 18, 1, true), goldM, [0, 0.25, 0]);
  trophy.visible = false;

  return {
    scene, camRaw, update,
    exposure: (t) => [0.56, 0.78, 0.85, 0.42, 0.56, 1.0][segOf(t)],
    bloom: [0.9, 0.42, 0.5], vignette: 0.34,
    title: { lines: ['HOW GAME CHIPS', 'WON THE AI RACE'], hi: ['AI', 'RACE'], hold: 1.9, out: 0.4 },
    hilite: new Set(['JENSEN', 'HUANG', 'VIDEO', 'GAMES', 'AI', 'RACE', '1993', 'DENNY', 'FLOPS', 'BROKE', 'SEGA', '$5', 'MILLION', 'EVERYTHING', 'THOUSANDS', 'SUMS', '2006', 'CUDA', 'SCIENTISTS', 'FORTUNE', 'MISTAKE', '2012', 'STUDENT', 'CONTEST', '2016', 'SUPERCOMPUTER', 'OPENAI', 'YOURSELF', 'CHATGPT', 'GOLD', 'SHOVELS', '2025', 'TRILLION']),
    grade: (t) => [{ sat: 1.18, con: 1.06, gain: [1.04, 1.0, 0.95] }, { sat: 1.2, con: 1.06, gain: [0.97, 0.98, 1.05] }, { sat: 1.22, con: 1.08, gain: [1.0, 0.98, 1.04] }, { sat: 1.12, con: 1.04, gain: [1.0, 1.0, 1.0] }, { sat: 1.16, con: 1.05, gain: [1.01, 1.0, 0.98] }, { sat: 1.2, con: 1.08, gain: [0.96, 0.99, 1.06] }][segOf(t)],
  };
}
