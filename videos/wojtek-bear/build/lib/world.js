// "Wojtek, the Soldier Bear": Edinburgh Zoo (overcast, the loop frame) -> [white] -> a roadside in Iran, the army camp
// and the harbour (golden desert light) -> [dark dip through the funnel smoke] -> Monte Cassino (haze, guns, smoke)
// -> [white] -> back to the zoo. Real-looking world (PBR, sky, sun shadows) + flat 2D puppets (lib/puppet.js).
// Everything is a pure function of t.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { v3, lerp, smooth, ramp, mulberry, canvasTex, woodTex, noiseTex, glowTex, std, mesh, noOcclude, ballistic, G } from './core.js';
import { makePerson, exprAt, poseAt, setPuppetLight } from './puppet.js';
import { normalTex, bumpy, ripples, makeGrass, makeFlowers, makeTree as leafyTree, makeBush, makePalm, makeHouse, makeDome, makeClouds } from './nature.js';

// ---------------------------------------------------------------- timeline (seconds; voice starts are in events.json)
export const JOINS = [
  { t: 5.4, kind: 'white', pre: 0.22, post: 0.35 },
  { t: 34.4, kind: 'dark', pre: 0.3, post: 0.4 },
  { t: 47.35, kind: 'white', pre: 0.22, post: 0.35 },
];
const J1 = JOINS[0].t, J2 = JOINS[1].t, J3 = JOINS[2].t;
const segOf = (t) => (t < J1 ? 0 : t < J2 ? 1 : t < J3 ? 2 : 0); // 0 zoo, 1 Iran + harbour, 2 Cassino

// ---------------------------------------------------------------- layout (metres)
const ZX = -400, CX = 400;
const ZB = v3(ZX, 0, -0.2);                 // Wojtek in the zoo enclosure
const ZHEAD = ZB.clone().add(v3(0, 1.52, 0)); // his head when standing
const VP = [v3(ZX - 1.65, 0, 2.3), v3(ZX + 1.25, 0, 2.45), v3(ZX + 2.45, 0, 2.3)]; // veterans at the wall
const VLOOP = [v3(ZX - 0.9, 0, 2.3), v3(ZX + 0.38, 0, 2.45), v3(ZX + 1.6, 0, 2.3)]; // the loop frame: framing the pull-back
const C = v3(0.5, 0, -3.6);                  // the roadside spot in Iran (cub -> grown bear)
const BOY0 = v3(1.3, 0, -3.8), BOY1 = v3(9.5, 0, -1.0);
const HB = v3(4.65, 0, 37.0);                 // harbour: Wojtek in the queue
const BRITP = v3(5.85, 0, 38.2);             // the British officer at the foot of the gangplank
const SGTH = v3(3.7, 0, 36.5);             // the sergeant beside him
const TABLE = v3(3.5, 0, 35.55);             // folding table with the papers
const PLANK0 = v3(5.0, 0.03, 39.6), PLANK1 = v3(5.0, 2.62, 43.55);
const FUNNEL = v3(2.0, 15.2, 49.0);          // top of the ship's funnel
const BW0 = v3(CX + 5.6, 0, 1.4), BW1 = v3(CX + 0.25, 0, -3.3); // Cassino: Wojtek's walk with the crate
const SGTC = v3(CX + 1.05, 0, -3.0);
const EMB = v3(CX + 6.0, 1.42, 5.03);        // the bear-and-shell emblem on the ammo truck door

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

// ---------------------------------------------------------------- textures
function sandTex() {
  const r = mulberry(31);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#c9a676'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '120,90,50' : '240,215,170'},${0.05 + r() * 0.07})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 80, 8 + r() * 30, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,240,210,${0.12 * r()})` : `rgba(70,50,25,${0.12 * r()})`; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(90,75,55,${0.4 + r() * 0.4})`; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 4, 1.5 + r() * 3, r() * 3, 0, 7); g.fill(); }
  });
}
function roadTex() {
  const r = mulberry(37);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#a88a62'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 7000; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,235,200,${0.1 * r()})` : `rgba(50,35,20,${0.14 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); }
    for (const y of [0.3, 0.42, 0.6, 0.72]) { g.fillStyle = 'rgba(80,60,38,0.28)'; g.fillRect(0, y * h, w, 0.06 * h); }
  });
}
function grassTex() {
  const r = mulberry(41);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#4f6a36'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '30,45,20' : '120,140,70'},${0.08 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 70, 10 + r() * 40, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 14000; i++) { const v = r(); g.strokeStyle = v > 0.5 ? `rgba(150,170,90,${0.35 * r()})` : `rgba(25,40,15,${0.35 * r()})`; g.lineWidth = 1; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - 3 - r() * 5); g.stroke(); }
  });
}
function mudTex() {
  const r = mulberry(43);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#6b5a42'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(${r() > 0.6 ? '90,100,55' : '40,32,22'},${0.12 + r() * 0.14})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 80, 10 + r() * 40, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = r() > 0.5 ? `rgba(200,180,150,${0.1 * r()})` : `rgba(20,15,10,${0.16 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); }
    for (let i = 0; i < 120; i++) { const v = 90 + r() * 60; g.fillStyle = `rgb(${v},${v * 0.92},${v * 0.8})`; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 5, 2 + r() * 3, r() * 3, 0, 7); g.fill(); }
  });
}
function stoneTex(base = '#8d8a82', seed = 3, bw = 72, bh = 40) {
  const r = mulberry(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#5d5a55'; g.fillRect(0, 0, w, h);
    const c0 = new THREE.Color(base);
    for (let row = 0; row * bh < h; row++) for (let x = -(row % 2) * bw / 2; x < w; x += bw) {
      const c = c0.clone().offsetHSL(0, 0, (r() - 0.5) * 0.12);
      g.fillStyle = '#' + c.getHexString(); g.beginPath(); g.roundRect(x + 3, row * bh + 3, bw - 6, bh - 6, 6); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x + 6, row * bh + 5, bw - 14, 5);
    }
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(0,0,0,${0.08 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); }
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(40,60,30,${0.05 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 40, 6 + r() * 20, r() * 3, 0, 7); g.fill(); }
  });
}
function concreteTex(base = '#9a948a', seed = 9) {
  const r = mulberry(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(0,0,0,${0.07 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); }
    for (let i = 0; i < 24; i++) { g.fillStyle = `rgba(20,18,16,${0.05 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * w, r() * h, 15 + r() * 60, 10 + r() * 30, r() * 3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(30,28,25,0.35)'; g.lineWidth = 3; for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  });
}
function meadowTex() {
  const r = mulberry(47);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#5f8a3a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '120,90,55' : '140,110,70'},${0.35 + r() * 0.3})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 60, 12 + r() * 30, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 12000; i++) { g.strokeStyle = r() > 0.5 ? `rgba(160,200,90,${0.4 * r()})` : `rgba(30,60,20,${0.35 * r()})`; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - 3 - r() * 5); g.stroke(); }
  });
}
function rockTex() {
  const r = mulberry(53);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#8a8274'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${['70,64,56', '160,150,132', '110,100,86'][i % 3]},${0.15 + r() * 0.2})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 70, 10 + r() * 40, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r() > 0.4 ? '80,120,50' : '150,150,60'},${0.25 + r() * 0.25})`; g.beginPath(); g.ellipse(r() * w, r() * h, 8 + r() * 40, 5 + r() * 20, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 8000; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${0.08 * r()})` : `rgba(0,0,0,${0.12 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); }
  });
}
function waterNormal() {
  const r = mulberry(51);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, rx = 6 + r() * 26; g.fillStyle = `rgba(${100 + r() * 56},${100 + r() * 56},255,0.5)`; g.beginPath(); g.ellipse(x, y, rx, rx * 0.35, 0, 0, 7); g.fill(); }
  }, { srgb: false });
}
function softTex() {
  return canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
function craterTex() {
  return canvasTex(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    gr.addColorStop(0, 'rgba(25,20,14,0.9)'); gr.addColorStop(0.55, 'rgba(40,32,22,0.7)'); gr.addColorStop(0.75, 'rgba(110,95,70,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
function labelTex(lines, { bg = 'rgba(0,0,0,0)', fg = '#222', w = 512, h = 160, font = 'bold 52px serif' } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((ln, i) => { g.font = Array.isArray(ln) ? ln[1] : font; g.fillText(Array.isArray(ln) ? ln[0] : ln, w / 2, (h * (i + 0.5)) / lines.length + 2); });
  });
}
function portholeTex() {
  return canvasTex(1024, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let x = 24; x < w; x += 48) { g.fillStyle = '#2a2e33'; g.beginPath(); g.arc(x, 32, 13, 0, 7); g.fill(); g.strokeStyle = '#b8bcc0'; g.lineWidth = 3; g.stroke(); g.fillStyle = 'rgba(255,240,200,0.18)'; g.beginPath(); g.arc(x - 4, 28, 5, 0, 7); g.fill(); }
  });
}
function paperTex(stamped) {
  return canvasTex(256, 340, (g, w, h) => {
    g.fillStyle = '#f1ead6'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#333'; g.fillRect(40, 30, 176, 14);
    g.strokeStyle = '#8a8478'; g.lineWidth = 3; for (let y = 80; y < 300; y += 26) { g.beginPath(); g.moveTo(30, y); g.lineTo(226, y); g.stroke(); }
    if (stamped) {
      g.save(); g.translate(150, 240); g.rotate(-0.25); g.strokeStyle = 'rgba(190,30,36,0.92)'; g.lineWidth = 9;
      g.beginPath(); g.arc(0, 0, 58, 0, 7); g.stroke(); g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 42, 0, 7); g.stroke();
      g.fillStyle = 'rgba(190,30,36,0.92)'; g.beginPath(); g.moveTo(-26, 4); g.lineTo(-8, 22); g.lineTo(28, -20); g.lineTo(20, -28); g.lineTo(-8, 8); g.lineTo(-18, -4); g.fill();
      g.restore();
    }
  });
}
// our own stylised badge: a bear walking upright, carrying a big artillery shell
function emblemTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#1b1b1b'; g.beginPath(); g.arc(256, 256, 246, 0, 7); g.fill();
    g.fillStyle = '#efe6cc'; g.beginPath(); g.arc(256, 256, 226, 0, 7); g.fill();
    g.strokeStyle = '#1b1b1b'; g.lineWidth = 6; g.beginPath(); g.arc(256, 256, 206, 0, 7); g.stroke();
    const B = '#5a3a22';
    g.fillStyle = B;
    // legs
    g.beginPath(); g.ellipse(214, 392, 30, 52, 0.18, 0, 7); g.fill();
    g.beginPath(); g.ellipse(292, 396, 30, 52, -0.12, 0, 7); g.fill();
    g.beginPath(); g.ellipse(206, 440, 38, 16, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(304, 444, 38, 16, 0, 0, 7); g.fill();
    // body
    g.beginPath(); g.ellipse(250, 300, 82, 104, -0.08, 0, 7); g.fill();
    // head + ears + snout
    g.beginPath(); g.arc(282, 168, 56, 0, 7); g.fill();
    g.beginPath(); g.arc(246, 122, 20, 0, 7); g.fill(); g.beginPath(); g.arc(316, 122, 20, 0, 7); g.fill();
    g.fillStyle = '#8a6440'; g.beginPath(); g.ellipse(324, 184, 30, 22, 0.1, 0, 7); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.ellipse(346, 176, 11, 8, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(296, 152, 6, 0, 7); g.fill();
    // the shell held across the chest
    g.save(); g.translate(262, 262); g.rotate(-0.55);
    g.fillStyle = '#c9a04a'; g.fillRect(-26, -10, 52, 110);
    g.fillStyle = '#8a8f94'; g.beginPath(); g.moveTo(-26, -10); g.lineTo(-26, -40); g.quadraticCurveTo(0, -110, 26, -40); g.lineTo(26, -10); g.fill();
    g.fillStyle = '#b06a2a'; g.fillRect(-26, -14, 52, 10);
    g.strokeStyle = '#1b1b1b'; g.lineWidth = 5; g.strokeRect(-26, -10, 52, 110);
    g.restore();
    // arms around the shell
    g.fillStyle = B; g.beginPath(); g.ellipse(220, 270, 24, 58, 0.9, 0, 7); g.fill(); g.beginPath(); g.ellipse(300, 230, 24, 54, 1.1, 0, 7); g.fill();
  });
}

function makeSmoke(n) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('size', new THREE.BufferAttribute(new Float32Array(n), 1));
  geo.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(n), 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: softTex() }, scale: { value: 1000 } },
    transparent: true, depthWrite: false,
    vertexShader: `attribute float size; attribute float alpha; attribute vec3 color; varying float vA; varying vec3 vC; uniform float scale;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(2400.0, size * scale / max(0.1,-mv.z)); vA = alpha; vC = color; }`,
    fragmentShader: `uniform sampler2D map; varying float vA; varying vec3 vC;
      void main(){ float a = texture2D(map, gl_PointCoord).a * vA; if (a < 0.01) discard; gl_FragColor = vec4(vC, a);
        #include <colorspace_fragment>
      }`,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false; pts.renderOrder = 5;
  noOcclude(pts);
  return { pts, geo, mat, n, a: geo.attributes };
}
function flush(S) { for (const k of ['position', 'size', 'alpha', 'color']) S.a[k].needsUpdate = true; }

// ---------------------------------------------------------------- props
function makeTruck(paint, { cover = 0x7a7350, emblem = null } = {}) {
  const T = new THREE.Group();
  const body = std(paint, { roughness: 0.8 }), dark = std(0x1a1a1a, { roughness: 0.9 }), glass = std(0x1e252b, { roughness: 0.15, metalness: 0.4 });
  // chassis along +x = forward
  mesh(T, new THREE.BoxGeometry(6.4, 0.25, 1.5), dark, [0, 0.72, 0]);
  mesh(T, new THREE.BoxGeometry(1.5, 0.95, 2.0), body, [2.55, 1.25, 0]);           // bonnet
  mesh(T, new THREE.BoxGeometry(0.06, 0.6, 1.4), std(0x2a2a2a), [3.31, 1.2, 0]);  // grille
  mesh(T, new THREE.BoxGeometry(1.4, 1.5, 2.1), body, [1.15, 1.6, 0]);            // cab
  const ws = mesh(T, new THREE.BoxGeometry(0.05, 0.55, 1.8), glass, [1.86, 2.0, 0]); ws.rotation.z = 0.12;
  for (const s of [-1, 1]) mesh(T, new THREE.BoxGeometry(0.7, 0.45, 0.04), glass, [1.15, 2.0, s * 1.055], { cast: false });
  mesh(T, new THREE.BoxGeometry(3.8, 0.12, 2.3), body, [-1.75, 1.0, 0]);          // bed floor
  for (const s of [-1, 1]) mesh(T, new THREE.BoxGeometry(3.8, 0.55, 0.06), body, [-1.75, 1.33, s * 1.13]);
  mesh(T, new THREE.BoxGeometry(0.06, 0.55, 2.3), body, [-3.62, 1.33, 0]);
  // canvas tilt
  const tilt = mesh(T, new THREE.CylinderGeometry(1.17, 1.17, 3.8, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), std(cover, { roughness: 0.95, side: THREE.DoubleSide }), [-1.75, 1.6, 0]);
  tilt.scale.set(1, 0.85, 1);
  mesh(T, new THREE.BoxGeometry(3.8, 0.02, 2.34), std(cover, { roughness: 0.95 }), [-1.75, 1.6, 0]).visible = false;
  // wheels
  const wheelG = new THREE.CylinderGeometry(0.48, 0.48, 0.34, 22).rotateX(Math.PI / 2);
  for (const x of [2.35, -1.0, -2.35]) for (const s of [-1, 1]) { mesh(T, wheelG, dark, [x, 0.48, s * 0.98]); mesh(T, new THREE.CylinderGeometry(0.22, 0.22, 0.36, 14).rotateX(Math.PI / 2), body, [x, 0.48, s * 0.99]); }
  for (const s of [-1, 1]) mesh(T, new THREE.BoxGeometry(0.9, 0.06, 0.4), body, [2.35, 1.0, s * 0.98]); // mudguards
  for (const s of [-1, 1]) mesh(T, new THREE.CylinderGeometry(0.12, 0.12, 0.08, 14).rotateZ(Math.PI / 2), std(0xd8d2b0, { emissive: 0x222018 }), [3.3, 1.5, s * 0.75]);
  if (emblem) {
    const e = mesh(T, new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshStandardMaterial({ map: emblem, transparent: true, roughness: 0.7 }), [1.15, 1.42, 1.062], { cast: false });
    e.name = 'emblem';
  }
  return T;
}
function makeTent(color = 0xb19a6a) {
  const T = new THREE.Group();
  const sh = new THREE.Shape(); sh.moveTo(-1.6, 0); sh.lineTo(0, 1.9); sh.lineTo(1.6, 0); sh.lineTo(-1.6, 0);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 3.6, bevelEnabled: false }); geo.translate(0, 0, -1.8);
  mesh(T, geo, std(color, { roughness: 0.95 }), [0, 0, 0]);
  const flap = new THREE.Shape(); flap.moveTo(-0.55, 0); flap.lineTo(0, 1.25); flap.lineTo(0.55, 0);
  mesh(T, new THREE.ShapeGeometry(flap), std(0x2a2418, { side: THREE.DoubleSide }), [0, 0, 1.805], { cast: false });
  mesh(T, new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), std(0x5a4530), [0, 1.0, 1.9]);
  return T;
}
function makeGun() {
  const G2 = new THREE.Group();
  const olive = std(0x4f5434, { roughness: 0.7, metalness: 0.2 }), dark = std(0x1c1c1a, { roughness: 0.9 });
  const wheelG = new THREE.CylinderGeometry(0.6, 0.6, 0.18, 22).rotateZ(Math.PI / 2);
  for (const s of [-1, 1]) mesh(G2, wheelG, dark, [s * 0.95, 0.6, 0]);
  mesh(G2, new THREE.CylinderGeometry(0.06, 0.06, 2.0, 10).rotateZ(Math.PI / 2), olive, [0, 0.6, 0]);
  mesh(G2, new THREE.BoxGeometry(2.1, 1.2, 0.08), olive, [0, 1.05, -0.35]);         // shield
  const cradle = new THREE.Group(); cradle.position.set(0, 0.95, 0); G2.add(cradle);
  cradle.rotation.x = 0.32;
  const barrel = mesh(cradle, new THREE.CylinderGeometry(0.075, 0.1, 2.9, 14).rotateX(Math.PI / 2), olive, [0, 0, -1.2]);
  mesh(cradle, new THREE.BoxGeometry(0.34, 0.3, 1.2), olive, [0, -0.05, 0.25]);
  mesh(cradle, new THREE.CylinderGeometry(0.11, 0.11, 0.22, 12).rotateX(Math.PI / 2), dark, [0, 0, -2.6]);
  for (const s of [-1, 1]) { const tr = mesh(G2, new THREE.BoxGeometry(0.12, 0.12, 2.4), olive, [s * 0.25, 0.35, 1.3]); tr.rotation.x = 0.22; tr.rotation.y = -s * 0.12; }
  G2.userData.cradle = cradle; G2.userData.barrel = barrel;
  return G2;
}
function makeCrate(mat) {
  const g = new THREE.Group();
  mesh(g, new THREE.BoxGeometry(0.7, 0.42, 0.42), mat, [0, 0.21, 0]);
  return g;
}
function makeTree(rng, s = 1, dark = 0x3a5228) {
  const T = new THREE.Group();
  mesh(T, new THREE.CylinderGeometry(0.16 * s, 0.26 * s, 3.2 * s, 9), std(0x4a3a2a, { roughness: 1 }), [0, 1.6 * s, 0]);
  const leaf = std(dark, { roughness: 0.95, flatShading: true });
  for (let i = 0; i < 6; i++) {
    const r = (1.1 + rng() * 0.9) * s;
    mesh(T, new THREE.IcosahedronGeometry(r, 1), leaf, [(rng() - 0.5) * 1.8 * s, (3.4 + rng() * 2.0) * s, (rng() - 0.5) * 1.8 * s]);
  }
  return T;
}
function rockGeo(r, seed) {
  const geo = new THREE.IcosahedronGeometry(r, 4);
  const p = geo.attributes.position, q = mulberry(seed);
  const ph = Array.from({ length: 9 }, () => q() * 6.28);
  const f = (x, y, z) => 1 + 0.16 * Math.sin(x * 1.7 + ph[0]) * Math.sin(z * 1.9 + ph[1]) + 0.08 * Math.sin(y * 3.1 + ph[2] + x * 2.3) + 0.05 * Math.sin(x * 5.3 + z * 4.7 + ph[3]) + 0.025 * Math.sin(y * 9 + z * 8 + ph[4]);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r; const k = f(x, y, z) * (y < -0.3 ? 0.85 + (y + 1) * 0.2 : 1); p.setXYZ(i, x * r * k, y * r * k * (y > 0.6 ? 0.92 : 1), z * r * k); }
  geo.computeVertexNormals();
  return geo;
}
function lumpyCone(r, h, seed, segs = 64) {
  const geo = new THREE.CylinderGeometry(0.4, r, h, segs, 18, true); // (ConeGeometry drops half its triangles in this three.js build)
  const p = geo.attributes.position, q = mulberry(seed);
  const ph = Array.from({ length: 6 }, () => q() * 6.28);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(z, x), k = (y + h / 2) / h;
    const n = 1 + 0.12 * Math.sin(a * 3 + ph[0]) + 0.07 * Math.sin(a * 7 + ph[1] + k * 4) + 0.04 * Math.sin(a * 13 + ph[2] + k * 9);
    p.setXYZ(i, x * n, y + Math.sin(a * 5 + ph[3]) * h * 0.03 * (1 - k), z * n);
  }
  geo.translate(0, h / 2, 0);
  geo.computeVertexNormals();
  return geo;
}

// ---------------------------------------------------------------- build
export function buildWorld(renderer, EVENTS, LINES) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(new THREE.Color(0xb0b6bc), 0.01);

  // ---------------- sky + sun (three looks, one per world)
  const LOOKS = [
    // zoo: a bright Scottish summer afternoon, blue sky, soft clouds
    { sun: v3(0.55, 0.45, 0.7).normalize(), sky: [2.4, 1.25, 0.004, 0.8], env: 0.8, sunI: 3.0, sunC: 0xffe8c8, hemi: [0xa8c8f0, 0x56703a, 0.75], fog: [0xbcd2e8, 0.0052], cloud: 0xffffff },
    // Iran: golden hour, deep blue sky, long shadows
    { sun: v3(-0.86, 0.33, 0.2).normalize(), sky: [3.0, 1.9, 0.005, 0.82], env: 0.55, sunI: 3.6, sunC: 0xffc48a, hemi: [0x9cc0f0, 0xb47c44, 0.6], fog: [0xe8caa2, 0.0021], cloud: 0xfff0dc },
    // Monte Cassino: sunset behind the mountain, orange sky through the smoke
    { sun: v3(0.72, 0.2, -0.66).normalize(), sky: [5, 2.6, 0.008, 0.88], env: 0.6, sunI: 3.0, sunC: 0xffa868, hemi: [0x9ab8e0, 0x4a3a2a, 0.7], fog: [0xc89a7a, 0.0019], cloud: 0xffc296 },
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
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.5); scene.add(hemi);
  function applyLook(i) {
    const L = LOOKS[i];
    [su.turbidity.value, su.rayleigh.value, su.mieCoefficient.value, su.mieDirectionalG.value] = L.sky;
    su.sunPosition.value.copy(L.sun).multiplyScalar(1000);
    scene.environment = ENVS[i]; scene.environmentIntensity = L.env;
    sun.intensity = L.sunI; sun.color.setHex(L.sunC);
    hemi.color.setHex(L.hemi[0]); hemi.groundColor.setHex(L.hemi[1]); hemi.intensity = L.hemi[2];
    scene.fog.color.setHex(L.fog[0]); scene.fog.density = L.fog[1];
    for (const m of CLOUDS.userData.mats) m.color.setHex(L.cloud);
  }
  const CLOUDS = makeClouds(18); scene.add(CLOUDS);

  const woodM = std(0xffffff, { map: woodTex('#8a6a44', { planks: 5, seed: 3 }), roughness: 0.8 });
  const crateM = std(0xffffff, { map: woodTex('#9a8a5a', { planks: 4, seed: 8 }), roughness: 0.85 });
  const ammoM = std(0xffffff, { map: woodTex('#5f6038', { planks: 3, seed: 12 }), roughness: 0.85 });
  const metal = std(0x3a3d40, { metalness: 0.7, roughness: 0.45 });

  // ================================================================ A. Edinburgh Zoo (overcast)
  const Z = new THREE.Group(); Z.position.set(ZX, 0, 0); Z.name = 'zoo'; scene.add(Z);
  const grassN = normalTex(256, bumpy(11, 1500, 6), { strength: 3, repeat: [60, 60] });
  mesh(Z, new THREE.PlaneGeometry(320, 320).rotateX(-Math.PI / 2), std(0xffffff, { map: rep(grassTex(), 60, 60), normalMap: grassN, roughness: 0.95, color: 0xd8f0b0 }), [0, 0, 0], { cast: false });
  // enclosure floor (stone flags) and the visitors' gravel path
  mesh(Z, new THREE.PlaneGeometry(12, 8.2).rotateX(-Math.PI / 2), std(0xffffff, { map: rep(meadowTex(), 3, 2), normalMap: rep(normalTex(256, bumpy(12, 1200, 8), { strength: 3 }), 3, 2), roughness: 0.95 }), [0, 0.01, -2.7], { cast: false });
  mesh(Z, new THREE.PlaneGeometry(30, 4).rotateX(-Math.PI / 2), std(0xffffff, { map: rep(concreteTex('#a49d8e', 4), 8, 1), roughness: 0.95 }), [0, 0.012, 3.2], { cast: false });
  // the low front wall with a rail on top
  const wallM = std(0xffffff, { map: rep(stoneTex('#9b968a', 7), 3, 0.35), roughness: 0.9 });
  mesh(Z, new THREE.BoxGeometry(12.2, 0.92, 0.45), wallM, [0, 0.46, 1.42]);
  mesh(Z, new THREE.BoxGeometry(12.3, 0.08, 0.55), std(0x8a857a, { roughness: 0.85 }), [0, 0.96, 1.42]);
  const railM = std(0x23262a, { metalness: 0.6, roughness: 0.45 });
  mesh(Z, new THREE.BoxGeometry(12.2, 0.05, 0.05), railM, [0, 1.13, 1.42]);
  for (let x = -6; x <= 6.01; x += 1.5) mesh(Z, new THREE.CylinderGeometry(0.025, 0.025, 0.2, 8), railM, [x, 1.05, 1.42]);
  // side walls and the rock back wall
  for (const s of [-1, 1]) mesh(Z, new THREE.BoxGeometry(0.5, 2.4, 8.4), wallM, [s * 6.2, 1.2, -2.6]);
  const rockM = std(0xffffff, { map: rep(rockTex(), 2, 2), normalMap: rep(normalTex(256, bumpy(13, 900, 14), { strength: 4 }), 2, 2), roughness: 0.9 });
  { const q = mulberry(77); for (let i = 0; i < 16; i++) { const r = 1.0 + q() * 1.3; const m = mesh(Z, rockGeo(r, 400 + i), rockM, [-6 + i * 0.8 + (q() - 0.5), r * 0.7 + (q() > 0.6 ? 1.2 : 0), -6.4 - q() * 1.2]); m.scale.set(1.1, 0.8 + q() * 0.6, 0.9); m.rotation.set(0, q() * 3, 0); } }
  { const q = mulberry(78); for (let i = 0; i < 4; i++) { const m = mesh(Z, rockGeo(0.45 + q() * 0.35, 500 + i), rockM, [-4.5 + i * 2.6 + q(), 0.25, -3.8 - q() * 1.2]); m.scale.set(1.2, 0.6, 1); } }
  // a small pool and a climbing log
  mesh(Z, new THREE.CircleGeometry(1.4, 32).rotateX(-Math.PI / 2), std(0x2f6f80, { roughness: 0.08, metalness: 0.1 }), [3.6, 0.02, -3.6], { cast: false });
  const log = mesh(Z, new THREE.CylinderGeometry(0.2, 0.25, 4.2, 12), std(0x5a4632, { roughness: 1 }), [-3.4, 0.9, -3.4]); log.rotation.z = 1.1; log.rotation.y = 0.4;
  // name plaque on the wall (visitor side)
  mesh(Z, new THREE.PlaneGeometry(0.9, 0.32), new THREE.MeshStandardMaterial({ map: labelTex(['WOJTEK', ['Syrian brown bear', 'italic 34px serif']], { bg: '#2d3a30', fg: '#e8e0c8', w: 512, h: 180, font: 'bold 64px serif' }), roughness: 0.6 }), [-2.2, 0.6, 1.66], { cast: false });
  // trees, hedges and a lamp post around the enclosure
  { const q = mulberry(91); const cols = [0x4f8a2e, 0x3a7a2a, 0x6a9a36, 0x8a2e2e, 0x5a8a30, 0xa8a23a];
    for (let i = 0; i < 30; i++) { const a = q() * Math.PI * 2, d = 11 + q() * 28; const x = Math.cos(a) * d, z = Math.sin(a) * d - 4; if (z > 1 && Math.abs(x) < 10) continue; const tr = leafyTree(q, 0.9 + q() * 0.6, cols[i % cols.length]); tr.position.set(x, 0, z); Z.add(tr); } }
  { const q = mulberry(92); for (let i = 0; i < 14; i++) { const x = (i < 7 ? -1 : 1) * (7.5 + (i % 7) * 1.1), b = makeBush(q, 1 + q() * 0.4, [0x3f7a26, 0x4f8a2e, 0x2f6a24][i % 3]); b.position.set(x, 0, 5.7 + q() * 0.4); Z.add(b); } }
  // flower beds along the visitors' path, grass tufts everywhere near the camera
  { const bed = (q) => { const x = (q() - 0.5) * 26, z = 5.35 + q() * 1.1; return Math.abs(x) < 6.3 ? [x, z] : null; };
    Z.add(makeFlowers(900, bed, { colors: [0xe8304a, 0xf2c230, 0xffffff, 0x9a4ad8, 0xff7a2a, 0xf06aa8], seed: 21 }));
    Z.add(makeFlowers(500, (q) => { const x = (q() - 0.5) * 30, z = 5.3 + q() * 1.6; return Math.abs(x) >= 6.3 ? [x, z] : null; }, { colors: [0xe8304a, 0xf2c230, 0xffffff, 0x9a4ad8], seed: 22 }));
    Z.add(makeGrass(2600, (q) => { const x = (q() - 0.5) * 40, z = -12 + q() * 26; if (z > 1.0 && z < 5.4) return null; if (Math.abs(x) < 6 && z > -6.3 && z < 1.2 && q() > 0.45) return null; return [x, z]; }, { colors: [0xffffff, 0xd8f0a8, 0xf0f0b0], seed: 23 }));
    Z.add(makeFlowers(160, (q) => [(q() - 0.5) * 11, -5.8 + q() * 6.6], { colors: [0xffffff, 0xf2e040], size: 0.05, stem: 0.12, seed: 24 })); }
  // a green park bench on the path
  { const bM = std(0x2f6a3a, { roughness: 0.6 }); const B = new THREE.Group(); B.position.set(-4.6, 0, 4.7); Z.add(B);
    for (let k = 0; k < 4; k++) mesh(B, new THREE.BoxGeometry(1.8, 0.04, 0.1), woodM, [0, 0.46, -0.18 + k * 0.12]);
    for (let k = 0; k < 3; k++) mesh(B, new THREE.BoxGeometry(1.8, 0.1, 0.04), woodM, [0, 0.62 + k * 0.14, -0.24]);
    for (const x of [-0.8, 0.8]) mesh(B, new THREE.BoxGeometry(0.06, 0.9, 0.5), bM, [x, 0.45, -0.05]); }
  mesh(Z, new THREE.CylinderGeometry(0.05, 0.07, 3.2, 10), railM, [4.6, 1.6, 4.3]);
  mesh(Z, new THREE.BoxGeometry(0.3, 0.36, 0.3), std(0x222222, { emissive: 0x332a18 }), [4.6, 3.3, 4.3]);
  // the beret tossed in at the end + the cigarette tossed in
  const beret3 = new THREE.Group(); scene.add(beret3);
  mesh(beret3, new THREE.SphereGeometry(0.15, 16, 10).scale(1, 0.32, 1), std(0x3f4a2e, { roughness: 0.95 }), [0, 0, 0]);
  const cig3 = mesh(scene, new THREE.CylinderGeometry(0.008, 0.008, 0.085, 8).rotateZ(Math.PI / 2), std(0xf4f0e4), [0, -50, 0]);

  // ================================================================ B. Iran: the roadside, the camp, the harbour (golden)
  const sandM = std(0xffffff, { map: rep(sandTex(), 90, 75), normalMap: normalTex(256, ripples(31), { strength: 1.6, repeat: [140, 110] }), normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.95 });
  mesh(scene, new THREE.PlaneGeometry(400, 341).rotateX(-Math.PI / 2), sandM, [0, 0, -129.5], { cast: false });
  mesh(scene, new THREE.PlaneGeometry(400, 4.2).rotateX(-Math.PI / 2), std(0xffffff, { map: rep(roadTex(), 60, 1), roughness: 0.95 }), [0, 0.006, 0], { cast: false });
  // dunes and far mountains
  { const q = mulberry(101); const dM = std(0xc8a06c, { roughness: 1 });
    for (let i = 0; i < 14; i++) { const a = -Math.PI * 0.95 + q() * Math.PI * 0.9, d = 45 + q() * 70; const m = mesh(scene, new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), dM, [Math.cos(a) * d, 0, Math.sin(a) * d - 10], { cast: false, recv: false }); m.scale.set(14 + q() * 20, 3 + q() * 5, 10 + q() * 12); }
    const mM = std(0xb08e6c, { roughness: 1 });
    for (let i = 0; i < 9; i++) { const h = 40 + q() * 50; mesh(scene, lumpyCone(60 + q() * 40, h * 0.6, 200 + i, 48), mM, [-120 + i * 30 + (q() - 0.5) * 12, -2, -235 - q() * 40], { cast: false, recv: false }); } }
  // a mud-brick village with a turquoise-tiled dome, date palms along the road
  { const q = mulberry(131); const bases = ['#c89a66', '#d4aa74', '#b88858', '#dcb888'], doors = [0x2a6a9a, 0x1f8fa0, 0x8a3a2a, 0x3a7a4a];
    for (let i = 0; i < 16; i++) { const h = makeHouse(q, { w: 4 + q() * 4, d: 4 + q() * 3, h: 2.6 + q() * 2, base: bases[i % 4], door: doors[i % 4] }); h.position.set(-46 + i * 6 + (q() - 0.5) * 2, 0, -38 - q() * 14 - (i % 3) * 5); h.rotation.y = (q() - 0.5) * 0.3; scene.add(h); }
    const dome = makeDome(q); dome.position.set(-12, 0, -64); scene.add(dome);
    for (let i = 0; i < 22; i++) { const x = -40 + q() * 80, z = -14 - q() * 30; if (Math.abs(x) < 6 && z > -12) continue; const pm = makePalm(q, 0.9 + q() * 0.35); pm.position.set(x, 0, z); pm.rotation.y = q() * 6; scene.add(pm); }
    for (const [x, z] of [[-11, -5.5], [9, -6.5], [15, 5.2], [-20, 4.5]]) { const pm = makePalm(q, 1.05); pm.position.set(x, 0, z); scene.add(pm); }
    scene.add(makeGrass(700, (q) => { const x = (q() - 0.5) * 40, z = -30 + q() * 24; return Math.abs(x) < 4 && z > -6 ? null : [x, z]; }, { colors: [0xc8b070, 0xa8a860, 0xd0c080], height: 0.28, seed: 33 })); }
  // two army trucks on the road
  const sandPaint = 0x9c8a5e;
  const T1 = makeTruck(sandPaint, { cover: 0x8a7d58 }); T1.position.set(-5.6, 0, 0.2); scene.add(T1);
  const T2 = makeTruck(sandPaint, { cover: 0x8a7d58 }); T2.position.set(-14.5, 0, 0.0); scene.add(T2);
  // the camp across the road: tents, crates, a flag
  for (const [x, z, r] of [[-3.2, 7.5, 0.2], [2.8, 8.4, -0.1], [8.8, 6.8, 0.15], [-9.5, 8.2, -0.2], [-15, 6.5, 0.1], [14.5, 9.5, 0]]) { const tn = makeTent(); tn.position.set(x, 0, z); tn.rotation.y = r; scene.add(tn); }
  for (const [x, z] of [[0.2, 4.6], [0.95, 4.7], [0.55, 4.65]]) { const c = makeCrate(crateM); c.position.set(x, z === 4.65 ? 0.42 : 0, z); scene.add(c); }
  mesh(scene, new THREE.CylinderGeometry(0.05, 0.06, 6, 10), std(0xd8d0c0), [5.8, 3, 4.6]);
  const flag = mesh(scene, new THREE.PlaneGeometry(1.5, 0.9, 12, 1), std(0xffffff, { map: canvasTex(64, 64, (g) => { g.fillStyle = '#f4f2ee'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#d4213d'; g.fillRect(0, 32, 64, 32); }), side: THREE.DoubleSide, roughness: 0.9 }), [6.58, 5.45, 4.6], { cast: false });
  const flagBase = flag.geometry.attributes.position.array.slice();
  // the harbour: quay, sea, the troop ship, the gangplank
  const quayM = std(0xffffff, { map: rep(concreteTex('#a39b8c', 21), 18, 3), roughness: 0.9 });
  mesh(scene, new THREE.BoxGeometry(120, 2.6, 13), quayM, [10, -1.29, 34.5]);
  const sea = mesh(scene, new THREE.PlaneGeometry(900, 560).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1a7f92, roughness: 0.06, metalness: 0.2, normalMap: rep(waterNormal(), 120, 80), normalScale: new THREE.Vector2(0.55, 0.55) }), [0, -1.35, 321], { cast: false });
  for (let x = -40; x <= 60; x += 6) mesh(scene, new THREE.CylinderGeometry(0.22, 0.26, 0.6, 10), metal, [x, 0.3, 40.4]); // bollards
  { const q = mulberry(121); for (let i = 0; i < 9; i++) { const c = makeCrate(crateM); c.position.set(-12 + q() * 8, 0, 31 + q() * 6); c.rotation.y = q(); scene.add(c); } }
  const SHIP = new THREE.Group(); SHIP.position.set(5, 0, 49.1); scene.add(SHIP);
  {
    const hullM = std(0x2c4a64, { roughness: 0.5, metalness: 0.2 }), bootM = std(0xa8322a, { roughness: 0.6 });
    const sh = new THREE.Shape(); sh.moveTo(-38, -4.2); sh.quadraticCurveTo(-41, 0, -38, 4.2); sh.lineTo(24, 5.5); sh.quadraticCurveTo(34, 4, 40, 0); sh.quadraticCurveTo(34, -4, 24, -5.5); sh.lineTo(-38, -4.2);
    const sh2 = new THREE.Shape(); sh2.moveTo(-38, -5.5); sh2.quadraticCurveTo(-41.5, 0, -38, 5.5); sh2.lineTo(24, 5.5); sh2.quadraticCurveTo(34, 4, 40, 0); sh2.quadraticCurveTo(34, -4, 24, -5.5); sh2.lineTo(-38, -5.5);
    const hg = new THREE.ExtrudeGeometry(sh2, { depth: 6.2, bevelEnabled: false }).rotateX(-Math.PI / 2); hg.translate(0, -3.6, 0);
    mesh(SHIP, hg, hullM, [0, 0, 0]);
    const bg = new THREE.ExtrudeGeometry(sh2, { depth: 1.0, bevelEnabled: false }).rotateX(-Math.PI / 2); bg.scale(1.003, 1, 1.01); bg.translate(0, -2.1, 0);
    mesh(SHIP, bg, bootM, [0, 0, 0]);
    void sh;
    const deck = new THREE.ShapeGeometry(sh2).rotateX(-Math.PI / 2); mesh(SHIP, deck, std(0xffffff, { map: rep(woodTex('#8c7a5c', { planks: 10, seed: 5 }), 6, 1), roughness: 0.85 }), [0, 2.62, 0], { cast: false });
    const ph = mesh(SHIP, new THREE.PlaneGeometry(56, 0.5), new THREE.MeshStandardMaterial({ map: rep(portholeTex(), 3, 1), transparent: true, roughness: 0.4 }), [-8, 1.5, -5.53], { cast: false }); ph.rotation.y = Math.PI;
    const supM = std(0xd8d4c8, { roughness: 0.7 }), winM = std(0x1d2226, { roughness: 0.2, metalness: 0.3 });
    mesh(SHIP, new THREE.BoxGeometry(22, 3.2, 8.4), supM, [-4, 4.22, 0]);
    mesh(SHIP, new THREE.BoxGeometry(13, 2.6, 7.2), supM, [-1, 7.1, 0]);
    mesh(SHIP, new THREE.BoxGeometry(6, 2.0, 7.6), supM, [3.5, 9.4, 0]);
    for (const [x, y, w] of [[-4, 4.6, 21], [-1, 7.4, 12.6], [3.5, 9.6, 5.6]]) { const wn = mesh(SHIP, new THREE.PlaneGeometry(w, 0.5), new THREE.MeshStandardMaterial({ map: rep(portholeTex(), w / 18, 1), transparent: true }), [x, y, -4.22 + (y > 9 ? 0.4 : y > 7 ? 0.6 : 0)], { cast: false }); wn.rotation.y = Math.PI; }
    mesh(SHIP, new THREE.BoxGeometry(6.1, 0.55, 7.7), winM, [3.5, 9.75, 0]);
    // funnel
    mesh(SHIP, new THREE.CylinderGeometry(1.55, 1.7, 6.6, 24), std(0xd8b070, { roughness: 0.5 }), [-3, 11.7, 0]);
    mesh(SHIP, new THREE.CylinderGeometry(1.6, 1.6, 0.8, 24), std(0xb8302a, { roughness: 0.6 }), [-3, 13.6, 0]);
    mesh(SHIP, new THREE.CylinderGeometry(1.57, 1.57, 1.2, 24), std(0x1a1a1a, { roughness: 0.8 }), [-3, 14.6, 0]);
    // masts, lifeboats, deck rail
    for (const [x, h] of [[22, 20], [-28, 18]]) { mesh(SHIP, new THREE.CylinderGeometry(0.18, 0.25, h, 10), std(0x9a8a6a), [x, 2.6 + h / 2, 0]); mesh(SHIP, new THREE.CylinderGeometry(0.1, 0.1, 7, 8).rotateX(Math.PI / 2), std(0x9a8a6a), [x, 2.6 + h * 0.7, 0]); }
    for (const x of [-12, -6, 0, 6]) { const lb = mesh(SHIP, new THREE.CapsuleGeometry(0.75, 3.6, 6, 12).rotateZ(Math.PI / 2), std(0xf0ece0), [x, 6.4, -4.6]); lb.scale.set(1, 0.7, 1); }
    mesh(SHIP, new THREE.BoxGeometry(64, 0.05, 0.05), railM, [-6, 3.62, -5.4]);
    mesh(SHIP, new THREE.BoxGeometry(64, 0.04, 0.04), railM, [-6, 3.12, -5.4]);
    for (let x = -37; x <= 26; x += 1.5) mesh(SHIP, new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6), railM, [x, 3.12, -5.4], { cast: false });
  }
  // gangplank (from the quay up to the deck) with rope rails
  const pl = PLANK1.clone().sub(PLANK0), plL = pl.length();
  const plank = mesh(scene, new THREE.BoxGeometry(1.1, 0.08, plL), woodM, [0, 0, 0]);
  plank.position.copy(PLANK0).lerp(PLANK1, 0.5); plank.rotation.x = -Math.atan2(pl.y, pl.z);
  for (const s of [-1, 1]) { const rr = mesh(scene, new THREE.BoxGeometry(0.04, 0.04, plL), railM, [0, 0, 0]); rr.position.copy(plank.position).add(v3(s * 0.55, 0.9, 0)); rr.rotation.x = plank.rotation.x; }
  for (let k = 0; k <= 4; k++) for (const s of [-1, 1]) { const p = PLANK0.clone().lerp(PLANK1, k / 4); mesh(scene, new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), railM, [p.x + s * 0.55, p.y + 0.45, p.z]); }
  // folding table + papers + stamp pad
  mesh(scene, new THREE.BoxGeometry(0.9, 0.04, 0.6), woodM, [TABLE.x, 0.76, TABLE.z]);
  for (const [dx, dz] of [[-0.4, -0.25], [0.4, -0.25], [-0.4, 0.25], [0.4, 0.25]]) mesh(scene, new THREE.CylinderGeometry(0.018, 0.018, 0.76, 6), metal, [TABLE.x + dx, 0.38, TABLE.z + dz]);
  const paperA = mesh(scene, new THREE.PlaneGeometry(0.21, 0.29).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: paperTex(false), roughness: 0.9 }), [TABLE.x + 0.08, 0.785, TABLE.z], { cast: false });
  const paperB = mesh(scene, new THREE.PlaneGeometry(0.21, 0.29).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: paperTex(true), roughness: 0.9 }), [TABLE.x + 0.08, 0.786, TABLE.z], { cast: false });
  paperA.rotation.y = paperB.rotation.y = 0.15;
  mesh(scene, new THREE.BoxGeometry(0.12, 0.02, 0.09), std(0x7a1e22), [TABLE.x - 0.25, 0.79, TABLE.z + 0.12]);
  const funnelSmoke = makeSmoke(240); scene.add(funnelSmoke.pts);

  // ================================================================ C. Monte Cassino (haze, guns, smoke)
  const CAS = new THREE.Group(); CAS.position.set(CX, 0, 0); CAS.name = 'cassino'; scene.add(CAS);
  mesh(CAS, new THREE.PlaneGeometry(330, 620).rotateX(-Math.PI / 2), std(0xffffff, { map: rep(mudTex(), 70, 130), normalMap: normalTex(256, bumpy(41, 1400, 9), { strength: 3.5, repeat: [70, 130] }), roughness: 0.95 }), [0, 0, -110], { cast: false });
  const craterM = new THREE.MeshBasicMaterial({ map: craterTex(), transparent: true, depthWrite: false });
  { const q = mulberry(141); for (let i = 0; i < 26; i++) { const r = 1 + q() * 2.4; const x = (q() - 0.5) * 60, z = -6 - q() * 70; if (Math.abs(x) < 7 && z > -12) continue; const m = mesh(CAS, new THREE.CircleGeometry(r, 24).rotateX(-Math.PI / 2), craterM, [x, 0.015 + i * 0.0004, z], { cast: false }); noOcclude(m); } }
  // the mountain and the ruined monastery on top
  const mtn = mesh(CAS, lumpyCone(170, 150, 7, 72), std(0xffffff, { map: rep(noiseTex(0x627048, 0.2, 5, 256, 77), 6, 6), roughness: 1 }), [0, -2, -270], { cast: false, recv: false });
  void mtn;
  { const q = mulberry(151); const hM = std(0xffffff, { map: rep(noiseTex(0x6e7a4a, 0.2, 5, 256, 78), 4, 4), roughness: 1 });
    for (let i = 0; i < 8; i++) { const x = -140 + i * 40 + q() * 10; mesh(CAS, lumpyCone(55 + q() * 30, 40 + q() * 35, 300 + i, 40), hM, [x, -2, -160 - q() * 40], { cast: false, recv: false }); } }
  const monM = std(0xd4ccb8, { roughness: 0.9 }), monD = std(0x6a645a, { roughness: 1 });
  const MON = new THREE.Group(); MON.position.set(0, 146, -270); CAS.add(MON);
  { const q = mulberry(161);
    for (const [x, z, w, d, h] of [[0, 0, 44, 6, 9], [0, 22, 44, 6, 7], [-20, 11, 5, 24, 8], [20, 11, 5, 24, 10], [-4, 10, 14, 10, 13]]) {
      const m = mesh(MON, new THREE.BoxGeometry(w, h, d), monM, [x, h / 2, z - 10], { cast: false, recv: false });
      void m;
      for (let k = 0; k < 4; k++) mesh(MON, new THREE.BoxGeometry(2 + q() * 3, 2 + q() * 3, d + 0.4), monD, [x + (q() - 0.5) * w * 0.8, h - 1.2 - q() * 2, z - 10], { cast: false, recv: false });
    }
    for (let i = 0; i < 14; i++) { const m = mesh(MON, new THREE.DodecahedronGeometry(1.5 + q() * 2), monM, [(q() - 0.5) * 50, 1, (q() - 0.5) * 30 - 2], { cast: false, recv: false }); m.scale.y = 0.5; } }
  // the red poppies of Monte Cassino, in the grass around the battery
  { const free = (x, z) => {
      if (Math.hypot(x + 3.2, z + 6) < 2.6 || Math.hypot(x - 5.4, z + 8.3) < 2.6) return false;      // guns
      if (x > -1.6 && x < 7.8 && z > -4.9 && z < 1.6) return false;                                  // crates + the walk
      if (x > 0.8 && x < 8.8 && z > 2.4 && z < 5.6) return false;                                     // the truck
      const ux = x - 5.6, uz = z - 1.4, L = Math.hypot(-5.35, -4.7), d = Math.abs(ux * (-4.7) - uz * (-5.35)) / L; if (d < 0.9 && z < 1.6 && z > -3.6) return false;
      return true; };
    const place = (spread) => (q) => { const x = (q() - 0.5) * spread, z = 10 - q() * 52; return free(x, z) ? [x, z] : null; };
    CAS.add(makeGrass(3200, place(56), { colors: [0xc8c070, 0xa8b060, 0xd8c880, 0x90a050], height: 0.34, seed: 43 }));
    CAS.add(makeFlowers(2600, place(52), { colors: [0xd8141e, 0xe82020, 0xc00c18], kind: 'poppy', size: 0.075, stem: 0.36, seed: 44 })); }
  // dead trees
  { const q = mulberry(171); const tM = std(0x3a3228, { roughness: 1 });
    for (let i = 0; i < 18; i++) { const x = (q() - 0.5) * 70, z = -14 - q() * 60; const tr = new THREE.Group(); tr.position.set(x, 0, z); CAS.add(tr); const h = 3 + q() * 4; mesh(tr, new THREE.CylinderGeometry(0.06, 0.16, h, 7), tM, [0, h / 2, 0]); for (let k = 0; k < 3; k++) { const b = mesh(tr, new THREE.CylinderGeometry(0.03, 0.06, 1.4, 6), tM, [0, h * (0.5 + q() * 0.4), 0]); b.rotation.z = (q() - 0.5) * 2; b.rotation.y = q() * 6; } } }
  // sandbag walls
  const bagM = std(0xa08c62, { roughness: 1 });
  for (const [x0, z0, n, rot] of [[-6.5, -7.2, 8, 0], [3.2, -9.3, 7, 0], [-8.2, -4.2, 5, Math.PI / 2]]) {
    const grp = new THREE.Group(); grp.position.set(x0, 0, z0); grp.rotation.y = rot; CAS.add(grp);
    for (let row = 0; row < 3; row++) for (let k = 0; k < n - row % 2; k++) { const b = mesh(grp, new THREE.CapsuleGeometry(0.16, 0.42, 4, 8).rotateZ(Math.PI / 2), bagM, [k * 0.62 + (row % 2) * 0.31, 0.15 + row * 0.27, 0]); b.scale.set(1, 0.85, 1.25); }
  }
  // the guns
  const GUNA = makeGun(); GUNA.position.set(-3.2, 0, -6.0); CAS.add(GUNA);
  const GUNB = makeGun(); GUNB.position.set(5.4, 0, -8.3); GUNB.rotation.y = -0.12; CAS.add(GUNB);
  // ammo crates: a stack by the truck (pick-up) and one by gun A (delivery)
  const stack1 = [], stack2 = [];
  for (const [x, y, z, r] of [[5.3, 0, 0.55, 0.1], [6.05, 0, 0.6, -0.05], [5.65, 0.42, 0.58, 0.05], [6.8, 0, 0.5, 0.1]]) { const c = makeCrate(ammoM); c.position.set(x, y, z); c.rotation.y = r; CAS.add(c); stack1.push(c); }
  for (const [x, y, z, r] of [[-0.55, 0, -4.0, 0.2], [0.2, 0, -4.15, -0.1], [-0.2, 0.42, -4.05, 0.05]]) { const c = makeCrate(ammoM); c.position.set(x, y, z); c.rotation.y = r; CAS.add(c); stack2.push(c); }
  const placed = makeCrate(ammoM); placed.position.set(0.45, 0.42, -4.1); placed.rotation.y = -0.15; CAS.add(placed);
  // stencil on the crates
  const stencil = new THREE.MeshStandardMaterial({ map: labelTex(['25 PDR'], { fg: '#e8e0c0', w: 256, h: 96, font: 'bold 64px sans-serif' }), transparent: true });
  for (const c of [...stack1, ...stack2, placed]) mesh(c, new THREE.PlaneGeometry(0.4, 0.15), stencil, [0, 0.22, 0.212], { cast: false });
  // the ammo truck with the emblem on the door (door faces +z)
  const TA = makeTruck(0x4f5434, { cover: 0x5a5a3c, emblem: emblemTex() }); TA.position.set(4.85, 0, 3.97); CAS.add(TA); // cab door (local x 1.15, +z side) -> EMB
  // smoke: columns over the monastery and the hillside, shell bursts, muzzle flashes
  const casSmoke = makeSmoke(420); scene.add(casSmoke.pts);
  const flashM = new THREE.SpriteMaterial({ map: glowTex('rgba(255,210,140,1)'), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const flashes = [GUNA, GUNB].map(() => { const s = new THREE.Sprite(flashM.clone()); s.scale.setScalar(2.2); noOcclude(s); scene.add(s); return s; });
  const gunL = new THREE.PointLight(0xffb070, 0, 25, 1.5); scene.add(gunL);
  const FIRE = [[0, 35.75], [1, 36.9], [0, 38.55], [1, 39.6], [0, 40.75], [1, 42.2], [0, 43.9]];
  const BURSTS = [];
  { const q = mulberry(181); for (let i = 0; i < 16; i++) BURSTS.push({ t: 34.2 + q() * 13, p: v3(CX + (q() - 0.5) * 160, 0, -170 - q() * 90), big: 4 + q() * 6 }); }
  BURSTS.push({ t: 41.05, p: v3(CX + 8.5, 0, -12.5), big: 5.0, near: true });
  BURSTS.push({ t: 38.9, p: v3(CX - 16, 0, -30), big: 3.0, near: true });
  for (const B of BURSTS) { if (!B.near) { const k = (B.p.z + 270) / 170; B.p.y = Math.max(0, 150 * (1 - Math.hypot(B.p.x - CX, B.p.z + 270) / 170)) + k * 0; } }
  const burstL = new THREE.PointLight(0xffa860, 0, 40, 1.4); scene.add(burstL);

  // ---------------- puppets
  const BEAR = makePerson('bear', 7), BOY = makePerson('boy', 11);
  const POL = [makePerson('pol', 13), makePerson('pol', 17), makePerson('pol', 19)];
  const SGT = makePerson('polsgt', 23), BRIT = makePerson('brit', 29);
  const GUN = [makePerson('polgun', 31), makePerson('polgun', 37), makePerson('polgun', 41)];
  const VET = [makePerson('vet', 43), makePerson('vet2', 47), makePerson('vet', 53)];
  const ALL = [BEAR, BOY, ...POL, SGT, BRIT, ...GUN, ...VET];
  for (const p of ALL) scene.add(p.root);

  const SPEAK = { brit: ['off'], sgt: ['sgt'] };
  function talk(who, t) {
    for (const k of SPEAK[who] || []) {
      const s = EVENTS.vo[k], L = LINES[k];
      if (s != null && t >= s && t < s + L.duration && L.env) return L.env[Math.min(L.env.length - 1, Math.floor((t - s) * 60))];
    }
    return 0;
  }

  // ---------------- moving things
  const boyPos = (t) => runPos(BOY0, BOY1, 11.4, 16.0, t, 0.5);
  const pol2Pos = (t) => runPos(v3(-4.4, 0, -5.4), v3(1.9, 0, -4.5), 13.2, 15.9, t, 0.4);
  const pol3Pos = (t) => runPos(v3(-6.6, 0, -1.7), v3(-0.95, 0, -2.6), 13.7, 16.3, t, 0.4);
  const plankPos = (t, t0, t1) => { const u = smooth(ramp(t, t0, t1)) * 0.5 + 0.5 * ramp(t, t0, t1); return PLANK0.clone().lerp(PLANK1, u).add(v3(0, 0.04, 0)); };
  const bearCas = (t) => runPos(BW0, BW1, 37.3, 41.5, t, 0.6);
  const sizeAt = (t) => (t < 14.03 ? 0.42 : t < 14.83 ? lerp(0.42, 0.62, smooth(ramp(t, 14.03, 14.25))) : t < 15.55 ? lerp(0.62, 0.82, smooth(ramp(t, 14.83, 15.05))) : lerp(0.82, 1.0, smooth(ramp(t, 15.55, 15.77))));
  const cigFly = { a: VP[1].clone().add(v3(0.2, 1.45, -0.1)), b: ZB.clone().add(v3(0.25, 0.95, 0.2)), t0: 53.25, T: 0.6 };
  const berFly = { a: VP[1].clone().add(v3(0.1, 1.6, -0.1)), b: ZHEAD.clone().add(v3(0, 0.2, 0)), t0: 56.75, T: 0.75 };

  // ---------------------------------------------------------------- camera keys [t, pos, look, fov]
  const z3 = (x, y, z) => v3(ZX + x, y, z), c3 = (x, y, z) => v3(CX + x, y, z);
  const KEYS = [
    // ---- A. zoo: the loop frame, then pull back over the wall to the saluting veterans
    [0.0, z3(0.12, 1.55, 0.98), ZHEAD.clone().add(v3(0.1, -0.04, 0)), 58],
    [1.4, z3(0.08, 1.7, 1.4), ZHEAD.clone().add(v3(0.05, -0.05, 0)), 54],
    [3.0, z3(-0.12, 2.15, 2.6), ZHEAD.clone().add(v3(0, -0.2, 0)), 48],
    [4.5, z3(-0.22, 2.3, 4.4), z3(0, 1.2, 0.6), 48],
    [J1 - 0.01, z3(-0.28, 2.45, 5.3), z3(0, 1.15, 0.5), 50],
    // ---- B. Iran, 1942: down from above the road to the boy and the cub
    [J1 + 0.01, v3(7.5, 8.5, 9.5), v3(-2.5, 0.4, -2.6), 50],
    [7.0, v3(4.2, 3.6, 4.0), v3(-0.2, 0.8, -3.4), 46],
    [8.5, v3(2.0, 1.6, 0.4), v3(0.55, 0.75, -3.6), 44],
    [9.7, v3(0.95, 1.0, -1.35), v3(0.9, 0.55, -3.7), 48],
    [10.9, v3(0.65, 0.62, -2.35), C.clone().add(v3(0, 0.4, 0)), 40],
    [12.4, v3(0.78, 0.56, -2.55), C.clone().add(v3(0, 0.38, 0)), 38],
    [13.7, v3(0.95, 0.64, -2.45), C.clone().add(v3(0, 0.42, 0)), 40],
    [14.5, v3(1.05, 0.98, -1.95), C.clone().add(v3(0, 0.6, 0)), 42],
    [15.25, v3(1.25, 1.35, -1.25), C.clone().add(v3(0, 0.85, 0)), 44],
    [16.0, v3(1.7, 1.7, -0.4), C.clone().add(v3(0, 1.1, 0)), 46],
    // ---- the camp: wrestling, beer, cigarettes
    [16.8, v3(3.3, 1.6, -2.8), v3(0.07, 1.0, -3.47), 46],
    [17.5, v3(1.2, 1.5, -6.6), v3(0.07, 1.0, -3.47), 46],
    [18.5, v3(0.6, 1.45, -6.0), C.clone().add(v3(0.1, 1.2, 0)), 42],
    [19.6, v3(0.4, 1.5, -5.7), C.clone().add(v3(0.1, 1.3, 0)), 40],
    [20.3, v3(0.3, 1.6, -5.9), C.clone().add(v3(0, 1.25, 0.4)), 46],
    // ---- whip to the harbour
    [21.0, v3(0.8, 3.0, -4.6), v3(4, 3.5, 20), 52],
    [21.9, v3(3.0, 7.0, 12.0), v3(5.5, 3.5, 44), 52],
    [23.0, v3(4.6, 3.4, 26.5), v3(5.1, 2.0, 40), 48],
    [24.3, v3(6.2, 1.85, 33.6), v3(5.25, 1.4, 37.6), 46],
    // ---- "Sorry, chaps"
    [25.6, v3(4.4, 1.6, 33.5), v3(5.25, 1.35, 37.6), 46],
    [27.0, v3(4.5, 1.6, 34.2), v3(5.0, 1.3, 37.4), 42],
    [28.0, v3(4.4, 1.55, 34.6), HB.clone().add(v3(0.1, 1.35, 0)), 40],
    // ---- the sergeant's idea, the stamp
    [28.9, v3(3.0, 1.6, 34.0), SGTH.clone().add(v3(0, 1.6, 0)), 40],
    [29.9, v3(3.15, 1.65, 34.45), SGTH.clone().add(v3(0, 1.58, 0)), 38],
    [30.6, v3(3.0, 1.45, 34.1), TABLE.clone().add(v3(0.1, 1.0, 0.4)), 46],
    [31.5, v3(3.15, 1.38, 34.35), TABLE.clone().add(v3(0.1, 0.95, 0.4)), 44],
    // ---- "Private Wojtek, reporting for duty, sir!"
    [32.3, v3(4.0, 1.6, 34.8), HB.clone().add(v3(0, 1.45, 0)), 44],
    [33.3, v3(4.0, 1.65, 33.6), v3(5.25, 1.45, 37.6), 46],
    [33.85, v3(5.6, 5.0, 37.0), v3(4.0, 13.0, 49.0), 48],
    [J2 - 0.01, v3(4.4, 10.8, 42.6), FUNNEL.clone().add(v3(0, 1.0, 0)), 50],
    // ---- C. Monte Cassino
    [J2 + 0.01, c3(-4.6, 1.15, -1.2), c3(-2, 55, -260), 48],
    [35.9, c3(-4.2, 1.3, -0.6), c3(-1.5, 45, -230), 46],
    [36.35, c3(-2.6, 1.5, 0.4), c3(1.0, 8, -25), 47],
    [37.35, c3(-0.8, 1.6, 1.6), c3(4.0, 1.2, 0.6), 48],
    [38.0, c3(0.2, 1.5, 2.1), (t) => bearCas(t).add(v3(0, 1.0, 0)), 46],
    [39.2, c3(-0.6, 1.45, 1.6), (t) => bearCas(t).add(v3(0, 1.0, 0)), 44],
    [40.5, c3(-2.0, 1.5, 0.4), (t) => bearCas(t).add(v3(-0.3, 1.0, 0)), 44],
    [41.6, c3(-3.0, 1.7, -0.2), c3(0.2, 1.1, -3.4), 46],
    [42.7, c3(-1.6, 1.55, -0.6), c3(0.6, 1.25, -3.2), 46],
    [43.6, c3(-1.25, 1.5, -1.0), c3(0.45, 1.25, -3.3), 44],
    [44.5, c3(0.2, 1.9, 1.0), c3(2.5, 1.4, 0.5), 46],
    [45.2, c3(0.4, 1.8, 6.2), EMB.clone(), 46],
    [45.9, c3(4.6, 1.6, 7.0), EMB.clone(), 42],
    [J3 - 0.01, EMB.clone().add(v3(0, 0.03, 1.45)), EMB.clone(), 36],
    // ---- A. back to the zoo
    [J3 + 0.01, z3(13, 19, 21), z3(0, 0, -1.5), 50],
    [49.0, z3(2.5, 7.0, 11.0), z3(0, 0.9, -0.6), 48],
    [50.3, z3(-0.4, 2.5, 6.0), z3(0, 1.1, -0.4), 46],
    [51.6, z3(-2.6, 1.85, 5.2), z3(0.2, 1.45, 2.2), 46],
    [53.0, z3(-1.4, 1.95, 4.5), z3(0.1, 1.2, 1.0), 44],
    [54.4, z3(0.45, 2.0, 3.6), z3(0, 1.25, -0.2), 44],
    [55.8, z3(0.9, 1.95, 3.2), z3(0, 1.3, -0.2), 44],
    [57.2, z3(0.6, 2.05, 2.25), ZHEAD.clone().add(v3(0, -0.15, 0)), 42],
    [58.3, z3(0.25, 1.72, 1.4), ZHEAD.clone().add(v3(0, -0.05, 0)), 54],
    [EVENTS.scene_end, z3(0.12, 1.55, 0.98), ZHEAD.clone().add(v3(0.1, -0.04, 0)), 58],
  ];
  const val = (x, t) => (typeof x === 'function' ? x(t) : x);
  function segKeys(t) {
    let lo = -1, hi = 1e9;
    for (const j of JOINS) { if (t < j.t) hi = Math.min(hi, j.t); else lo = Math.max(lo, j.t); }
    return KEYS.filter((k) => k[0] >= lo && k[0] < hi);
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

  // ---------------------------------------------------------------- update
  const TINT = [new THREE.Color(1.0, 0.98, 0.95), new THREE.Color(1.0, 0.93, 0.83), new THREE.Color(1.0, 0.87, 0.76)];
  const P1 = (k) => poseAt([[0, k]], 0), E1 = (k) => exprAt([[0, k]], 0);
  const hide = (P) => P.update(0, v3(), { pos: v3(0, -100, 0), visible: false });
  function update(t, cam) {
    const sg = segOf(t), cp = cam.position, tint = TINT[sg];
    applyLook(sg);
    setPuppetLight(LOOKS[sg].sun);
    const focus = cp.clone().add(cam.getWorldDirection(v3()).multiplyScalar(8));
    sun.position.copy(focus).add(LOOKS[sg].sun.clone().multiplyScalar(320)); sun.target.position.copy(focus);
    const span = cp.y > 8 ? 45 : 16;
    const s2 = sun.shadow.camera; s2.left = -span; s2.right = span; s2.top = span; s2.bottom = -span; s2.near = 200; s2.far = 460; s2.updateProjectionMatrix();
    const scale = 1920 / 2 / Math.tan((cam.fov * Math.PI) / 360);
    funnelSmoke.mat.uniforms.scale.value = scale; casSmoke.mat.uniforms.scale.value = scale;
    sea.material.normalMap.offset.set(t * 0.004, t * 0.006);
    // flag ripple
    { const p = flag.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x0 = flagBase[i * 3]; p.setZ(i, Math.sin(x0 * 3.2 - t * 6) * 0.08 * (x0 + 0.75)); } p.needsUpdate = true; }

    for (const P of ALL) hide(P);
    const subjects = [];
    beret3.visible = false; cig3.position.y = -50;

    if (sg === 0) {
      // ================= zoo. Before J1 = the loop frame (beret on, saluting); after J3 = the story's ending.
      const end = t >= J3;
      const sitting = false;
      const hasCig = end && t >= cigFly.t0 + cigFly.T && t < 56.4;
      const beretOn = !end || t >= berFly.t0 + berFly.T;
      // hook: frame 1 = eye contact, paws down; the salute SNAPS up at 0.2 s. The loop end drops the salute
      // and turns back to the lens so the restart is seamless.
      const SNAP = 0.2, DROP = EVENTS.scene_end - 0.28;
      const saluting = end ? t >= 57.85 && t < DROP : t >= SNAP;
      const eyeOn = end ? smooth(ramp(t, DROP - 0.5, DROP)) : 1 - smooth(ramp(t, 1.3, 2.3));
      BEAR.update(t, cp, {
        pos: ZB, yaw: 0.4, tint, maxView: lerp(95, 0, eyeOn),
        leanAdd: !end && t >= SNAP ? -9 * Math.exp(-(t - SNAP) * 9) * Math.cos((t - SNAP) * 30) : 0,
        sit: sitting, beret: beretOn, stripe: true, armBehind: saluting,
        prop: hasCig ? 'cig' : null,
        expr: exprAt(end ? [[0, 'neutral'], [50.9, 'happy'], [53.9, 'laugh'], [55.2, 'happy'], [56.6, 'doubt'], [57.5, 'proud'], [DROP - 0.45, 'camera']] : [[0, 'camera'], [2.0, 'proud'], [3.2, 'sly']], t),
        pose: poseAt(end ? (saluting ? [[0, 'bsalute']] : t >= DROP ? [[0, 'stand']] : [[0, 'paws'], [53.5, 'bdrink'], [54.0, 'bdrink'], [55.4, 'paws']]) : saluting ? [[0, 'bsalute']] : [[0, 'stand']], t),
        huff: end ? smooth(ramp(t, 54.0, 54.2)) * (1 - smooth(ramp(t, 55.0, 55.3))) * (0.5 + 0.5 * Math.sin(t * 22)) : 0,
      });
      const vS = !end || t >= 58.1;
      VET.forEach((V, i) => {
        const waving = end && t > 51.0 && t < 53.0 && i !== 1;
        const tossing = end && ((t > 52.8 && t < 53.6) || (t > 56.3 && t < 57.2)) && i === 1;
        const vp = end ? VP[i] : VLOOP[i];
        V.update(t, cp, {
          pos: vp, yaw: yawTo(vp, ZB), tint,
          expr: exprAt(end ? [[0, 'happy'], [53.6, 'laugh'], [55.0, 'happy'], [58.0, 'proud']] : [[0, 'proud']], t + i * 0.13),
          pose: P1(vS ? 'salute' : waving ? (Math.sin(t * 9 + i) > 0 ? 'wave' : 'point') : tossing ? (t > 53.25 && t < 56 || t > 56.75 ? 'toss' : 'hold') : 'stand'),
        });
      });
      if (end && t >= cigFly.t0 && t < cigFly.t0 + cigFly.T) { cig3.position.copy(ballistic(cigFly.a, cigFly.b, cigFly.t0, cigFly.T, t)); cig3.rotation.set(t * 9, t * 7, 0); }
      if (end && t >= berFly.t0 && t < berFly.t0 + berFly.T) { beret3.visible = true; beret3.position.copy(ballistic(berFly.a, berFly.b, berFly.t0, berFly.T, t)); beret3.rotation.set(Math.sin(t * 8) * 0.5, t * 9, 0); }
      if (!(end && t > 50.9 && t < 52.8)) subjects.push(['bear', ZHEAD.clone(), BEAR.root]);
    } else if (sg === 1) {
      const harbour = t >= 21.4;
      if (!harbour) {
        // ================= Iran: the boy, the cub, the camp
        const sz = sizeAt(t);
        const standing = t >= 15.6;
        const wrestle = t > 16.5 && t < 17.85, beer = t > 17.9 && t < 18.95, cig = t > 19.0 && t < 20.4;
        BEAR.update(t, cp, {
          pos: C, yaw: wrestle ? -1.4 : 1.2, maxView: 95, size: sz, sit: !standing, tint,
          prop: t > 12.2 && t < 13.85 ? 'milk' : beer ? 'beer' : cig ? 'cig' : null,
          expr: exprAt([[0, 'neutral'], [9.0, 'happy'], [12.2, 'happy'], [14.0, 'shock'], [14.6, 'happy'], [15.6, 'proud'], [16.5, 'sly'], [17.9, 'happy'], [18.95, 'laugh'], [19.3, 'happy']], t),
          pose: poseAt([[0, 'paws'], [12.2, 'bdrink'], [13.9, 'paws'], [16.5, 'wrestle'], [17.85, 'paws'], [17.95, 'bdrink'], [18.95, 'paws'], [19.05, 'bdrink'], [20.3, 'paws']], t),
          huff: wrestle ? 0.5 + 0.5 * Math.sin(t * 18) : 0,
          walk: { phase: 0, amt: 0 },
        });
        const bp = boyPos(t), bw = t > 11.4 && t < 16.0;
        BOY.update(t, cp, {
          visible: t < 16.6, pos: bp, yaw: bw ? Math.PI / 2 : yawTo(bp, C), scale: 0.62, tint,
          expr: exprAt([[0, 'neutral'], [7.8, 'happy'], [10.2, 'neutral'], [11.4, 'happy']], t),
          pose: poseAt([[0, 'hold'], [7.7, 'give'], [9.6, 'hold'], [11.0, 'wave'], [11.4, 'stand']], t),
          walk: bw ? { phase: (t - 11.4) * 11, amt: 0.9 } : { phase: 0, amt: 0 },
          prop: t > 9.0 && t < 11.4 ? 'coins' : null,
        });
        // soldier 1: pays the boy, then wrestles the bear
        const p1 = v3(-0.35, 0, -3.35);
        POL[0].update(t, cp, {
          pos: p1, yaw: Math.PI / 2, tint,
          expr: exprAt([[0, 'happy'], [7.4, 'smug'], [9.5, 'happy'], [14.0, 'shock'], [15.0, 'laugh'], [16.5, 'happy'], [17.85, 'laugh']], t),
          pose: poseAt([[0, 'stand'], [7.6, 'give'], [9.0, 'stand'], [14.0, 'panic'], [14.9, 'belly'], [16.5, 'wrestle'], [17.85, 'belly']], t),
          prop: t > 7.6 && t < 9.0 ? 'coins' : null,
        });
        const p2 = pol2Pos(t), p3 = pol3Pos(t);
        POL[1].update(t, cp, {
          pos: p2, yaw: t < 15.9 ? Math.PI / 2 : yawTo(p2, C), tint,
          expr: exprAt([[0, 'neutral'], [14.0, 'happy'], [17.2, 'smug'], [18.2, 'laugh']], t),
          pose: poseAt([[0, 'fold'], [13.4, 'stand'], [16.0, 'hips'], [17.3, 'give'], [17.95, 'belly']], t),
          walk: t > 13.4 && t < 15.9 ? { phase: (t - 13.4) * 10, amt: 0.85 } : { phase: 0, amt: 0 },
          prop: t > 17.3 && t < 17.95 ? 'beer' : null,
        });
        POL[2].update(t, cp, {
          pos: p3, yaw: t < 16.3 ? Math.PI / 2 : yawTo(p3, C), tint,
          expr: exprAt([[0, 'neutral'], [14.0, 'happy'], [18.5, 'smug'], [19.6, 'laugh']], t),
          pose: poseAt([[0, 'stand'], [16.3, 'hips'], [18.5, 'give'], [19.05, 'belly']], t),
          walk: t > 13.7 && t < 16.3 ? { phase: (t - 13.7) * 10, amt: 0.85 } : { phase: 0, amt: 0 },
          prop: t > 18.5 && t < 19.05 ? 'cig' : null,
        });
        const headY = standing ? 1.45 : 0.45 + (sz - 0.42) * 1.1;
        if (t > 8.8 && t < 20.6) subjects.push(['bear', C.clone().add(v3(0, headY, 0)), BEAR.root]);
        else if (t > 7.2 && t < 8.8) subjects.push(['boy', BOY0.clone().add(v3(0, 0.95, 0)), BOY.root]);
      } else {
        // ================= the harbour
        const beretOn = t >= 31.0;
        const sad = t > 25.9 && t < 30.4;
        BEAR.update(t, cp, {
          pos: HB, yaw: t < 28.3 ? 0.2 : t < 31.6 ? -1.4 : 0.6, maxView: 95, tint, stripe: false, beret: beretOn,
          armBehind: t >= 32.25,
          expr: exprAt([[0, 'happy'], [24.9, 'neutral'], [25.9, 'doubt'], [26.6, 'fear'], [28.4, 'doubt'], [30.4, 'happy'], [32.2, 'proud']], t),
          pose: poseAt([[0, 'paws'], [32.25, 'bsalute']], t),
          leanAdd: sad ? 6 : 0,
        });
        BRIT.update(t, cp, {
          pos: BRITP, yaw: yawTo(BRITP, HB), tint, maxView: 80, prop: 'clipboard', talk: talk('brit', t),
          expr: exprAt([[0, 'neutral'], [24.8, 'deadpan'], [28.0, 'smug'], [32.4, 'doubt'], [33.0, 'shock']], t),
          pose: poseAt([[0, 'hold'], [24.6, 'block'], [33.0, 'stand']], t),
        });
        SGT.update(t, cp, {
          maxView: 55, pos: SGTH, yaw: t > 30.2 && t < 31.8 ? yawTo(SGTH, TABLE) : yawTo(SGTH, HB), tint, talk: talk('sgt', t),
          expr: exprAt([[0, 'neutral'], [25.9, 'doubt'], [28.9, 'sly'], [30.4, 'smug'], [32.2, 'proud']], t),
          pose: poseAt([[0, 'stand'], [28.9, 'point'], [30.2, 'stampUp'], [30.95, 'stampDown'], [31.6, 'hips'], [32.25, 'salute']], t),
          prop: t > 30.2 && t < 31.6 ? 'stamp' : null,
        });
        // the queue behind, two soldiers already going up the plank
        [[GUN[0], v3(2.25, 0, 35.1)], [GUN[1], v3(1.45, 0, 34.25)], [GUN[2], v3(0.65, 0, 33.4)]].forEach(([P, p], i) => P.update(t, cp, {
          pos: p, yaw: yawTo(p, BRITP), tint,
          expr: exprAt([[0, 'neutral'], [26.0, 'doubt'], [32.3, 'happy']], t + i * 0.2),
          pose: poseAt([[0, 'stand'], [26.0, 'fold'], [32.4, 'salute']], t + i * 0.12),
        }));
        [[POL[0], 21.3, 25.0], [POL[1], 22.6, 26.4]].forEach(([P, a, b]) => {
          const on = t < b + 0.3;
          P.update(t, cp, { visible: on, pos: plankPos(t, a, b), yaw: 0, tint, pose: P1('stand'), expr: E1('neutral'), walk: { phase: t * 10, amt: on ? 0.8 : 0 } });
        });
        paperA.visible = t < 30.95; paperB.visible = t >= 30.95;
        if (t > 24.5 && t < 27.3) subjects.push(['brit', BRITP.clone().add(v3(0, 1.62, 0)), BRIT.root]);
        else if (t > 28.6 && t < 30.2) subjects.push(['sgt', SGTH.clone().add(v3(0, 1.6, 0)), SGT.root]);
        else if (t > 32.0 && t < 33.4) subjects.push(['bear', HB.clone().add(v3(0, 1.45, 0)), BEAR.root]);
      }
      // funnel smoke (always drifting; dense and dark for the dip)
      const S = funnelSmoke;
      for (let i = 0; i < S.n; i++) {
        const q = mulberry(5000 + i), life = 3.2 + q() * 2.2, ph = q() * life;
        const u = ((t + ph) % life) / life;
        const p = FUNNEL.clone().add(v3(u * 14 + (q() - 0.5) * u * 4, u * 9 + q() * 0.4, (q() - 0.5) * u * 4));
        S.a.position.setXYZ(i, p.x, p.y, p.z); S.a.size.setX(i, 1.4 + u * 7); S.a.alpha.setX(i, Math.min(1, u * 8) * (1 - u) * 0.75);
        const c = 0.16 + u * 0.3; S.a.color.setXYZ(i, c, c * 0.97, c * 0.95);
      }
      flush(S);
    } else {
      // ================= Monte Cassino
      const bp = bearCas(t);
      const carrying = t < 41.55;
      const walking = t > 37.3 && t < 41.5;
      BEAR.update(t, cp, {
        pos: bp, yaw: walking ? yawTo(BW0, BW1) : 0.9, tint, maxView: 95, beret: true, stripe: t >= 43.25,
        prop: carrying ? 'crate' : null,
        expr: exprAt([[0, 'neutral'], [37.3, 'proud'], [41.0, 'deadpan'], [41.6, 'happy'], [43.25, 'proud']], t),
        pose: poseAt([[0, 'carry'], [41.55, 'paws'], [44.1, 'bsalute']], t),
        armBehind: t >= 44.1,
        walk: walking ? { phase: (t - 37.3) * 7.5, amt: 0.8 } : { phase: 0, amt: 0 },
      });
      placed.visible = !carrying;
      const sgOn = t > 41.8;
      const sp = sgOn ? runPos(c3(-1.5, 0, -1.2), SGTC, 41.8, 42.7, t) : c3(-1.5, 0, -1.2);
      SGT.update(t, cp, {
        visible: sgOn, pos: sp, yaw: yawTo(sp, BW1), tint, maxView: 80, talk: 0,
        expr: exprAt([[0, 'happy'], [42.8, 'proud'], [43.4, 'happy']], t),
        pose: poseAt([[0, 'stand'], [42.7, 'give'], [43.3, 'salute']], t),
        walk: t > 41.8 && t < 42.7 ? { phase: t * 10, amt: 0.8 } : { phase: 0, amt: 0 },
      });
      const GP = [c3(-2.1, 0, -5.0), c3(-4.3, 0, -5.4), c3(4.3, 0, -7.2)];
      GUN.forEach((P, i) => {
        const look = t > 38.2 && t < 41.8;
        P.update(t, cp, {
          pos: GP[i], yaw: look ? yawTo(GP[i], bp) : Math.PI, tint,
          expr: exprAt([[0, 'deadpan'], [38.2, 'shock'], [39.4, 'happy'], [41.1, 'fear'], [41.6, 'laugh'], [43.4, 'proud']], t + i * 0.17),
          pose: poseAt([[0, i === 1 ? 'hold' : 'stand'], [38.2, 'point'], [39.4, 'hips'], [41.05, 'panic'], [41.6, 'belly'], [43.4, 'salute']], t + i * 0.12),
        });
      });
      // muzzle flashes + recoil
      let gl = 0;
      [GUNA, GUNB].forEach((Gn, gi) => {
        let f = 0, rec = 0;
        for (const [k, tf] of FIRE) if (k === gi && t >= tf) { const d = t - tf; f = Math.max(f, Math.exp(-d * 18)); rec = Math.max(rec, Math.exp(-d * 6) * Math.min(1, d * 30)); }
        Gn.userData.barrel.position.z = -1.2 + rec * 0.35;
        const tip = new THREE.Vector3(0, 0, -2.75); Gn.userData.cradle.localToWorld(tip);
        flashes[gi].position.copy(tip); flashes[gi].material.opacity = f; flashes[gi].scale.setScalar(1.4 + f * 2.2); flashes[gi].visible = f > 0.01;
        if (f > gl) { gl = f; gunL.position.copy(tip); }
      });
      gunL.intensity = gl * 300;
      // smoke columns + bursts
      const S = casSmoke;
      let bl = 0;
      for (let i = 0; i < S.n; i++) {
        const q = mulberry(7000 + i);
        if (i < 150) { // columns over the monastery and the slopes
          const src = [v3(CX, 150, -275), v3(CX - 40, 95, -240), v3(CX + 55, 80, -230), v3(CX + 10, 120, -255)][i % 4];
          const life = 7 + q() * 5, u = ((t + q() * life) % life) / life;
          const p = src.clone().add(v3(u * 40 + (q() - 0.5) * 14, u * 70, (q() - 0.5) * 14));
          S.a.position.setXYZ(i, p.x, p.y, p.z); S.a.size.setX(i, 14 + u * 40); S.a.alpha.setX(i, Math.min(1, u * 6) * (1 - u) * 0.5);
          const c = 0.32 + u * 0.25; S.a.color.setXYZ(i, c, c * 0.95, c * 0.9);
        } else if (i < 360) { // bursts
          const B = BURSTS[i % BURSTS.length], d = t - B.t - q() * 0.12;
          if (d < 0 || d > 4.5) { S.a.size.setX(i, 0); continue; }
          const dir = v3((q() - 0.5) * 1.2, 0.6 + q(), (q() - 0.5) * 1.2);
          const R = B.big * (1 - Math.exp(-d * 3.5));
          const p = B.p.clone().add(dir.multiplyScalar(R)).add(v3(d * 0.8, d * B.big * 0.15, 0));
          S.a.position.setXYZ(i, p.x, p.y, p.z); S.a.size.setX(i, B.big * (0.5 + d * 0.5)); S.a.alpha.setX(i, Math.min(1, d * 12) * Math.max(0, 1 - d / 4.5) * 0.85);
          const heat = Math.max(0, 1 - d / 0.25);
          S.a.color.setXYZ(i, lerp(0.3, 2.2, heat), lerp(0.26, 1.5, heat), lerp(0.2, 0.6, heat));
          if (B.near) bl = Math.max(bl, Math.exp(-d * 9));
          if (B.near && bl > 0.01) burstL.position.copy(B.p).add(v3(0, 1.5, 0));
        } else { // low drifting haze over the battery
          const life = 9 + q() * 4, u = ((t + q() * life) % life) / life;
          const p = v3(CX - 20 + q() * 40 + u * 6, 0.5 + q() * 3, -8 - q() * 30);
          S.a.position.setXYZ(i, p.x, p.y, p.z); S.a.size.setX(i, 6 + q() * 6); S.a.alpha.setX(i, Math.sin(u * Math.PI) * 0.09);
          S.a.color.setXYZ(i, 0.62, 0.58, 0.52);
        }
      }
      flush(S);
      burstL.intensity = bl * 500;
      if (t > 37.6 && t < 41.4) subjects.push(['bear', bp.clone().add(v3(0, 1.3, 0)), BEAR.root]);
      else if (t > 42.6 && t < 43.7) subjects.push(['bear', BW1.clone().add(v3(0, 1.45, 0)), BEAR.root]);
    }
    if (sg !== 1) { const S = funnelSmoke; for (let i = 0; i < S.n; i++) S.a.size.setX(i, 0); flush(S); }
    if (sg !== 2) { const S = casSmoke; for (let i = 0; i < S.n; i++) S.a.size.setX(i, 0); flush(S); flashes.forEach((f) => { f.visible = false; }); gunL.intensity = 0; burstL.intensity = 0; }
    return { subjects };
  }

  return {
    scene, camRaw, update,
    exposure: (t) => { const s = segOf(t); return s === 0 ? 0.6 : s === 1 ? 0.52 : 0.62; },
    bloom: [0.92, 0.35, 0.5], vignette: 0.36,
    // the hook title: on screen from frame 1, gone by 2.3 s, fading back in at the loop end so the restart is seamless
    title: { lines: ['THIS BEAR HAD', 'AN ARMY RANK'], hi: ['ARMY', 'RANK'], hold: 1.9, out: 0.4 },
    grade: (t) => [{ sat: 1.16, con: 1.06, gain: [1.02, 1.0, 0.98] }, { sat: 1.18, con: 1.08, gain: [1.04, 1.0, 0.94] }, { sat: 1.2, con: 1.1, gain: [1.05, 0.98, 0.93] }][segOf(t)],
  };
}
