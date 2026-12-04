// A vibrant 1997 seaside-town street at golden hour: pastel craftsman bungalows with porches, lit windows,
// shingled gable roofs, palms and leafy trees, lawns with flowers, picket fences, a generic blue mailbox,
// boxy 90s cars, telephone poles with sagging wires, hills and a glinting ocean, a warm gradient sky.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, mulberry, std, mesh, noOcclude } from './core.js';
import { makePalm, makeBush, makeGrass, makeFlowers, makeClouds } from './nature.js';

function leafCardTex() {
  return canvasTex(128, 128, (g) => {
    g.clearRect(0, 0, 128, 128);
    const r = mulberry(12);
    for (let i = 0; i < 9; i++) {
      const x = 20 + r() * 88, y = 20 + r() * 88, a = r() * 6.28, L = 18 + r() * 10;
      g.save(); g.translate(x, y); g.rotate(a);
      const gr = g.createLinearGradient(0, -L, 0, L); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#b8b8b8');
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, -L); g.quadraticCurveTo(L * 0.55, 0, 0, L); g.quadraticCurveTo(-L * 0.55, 0, 0, -L); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -L); g.lineTo(0, L); g.stroke(); g.restore();
    }
  });
}
let _leaf = null;
export function makeLeafyTree(q, s = 1, color = 0x4a8a2c) {
  _leaf = _leaf || leafCardTex();
  const T = new THREE.Group();
  const bark = std('#6a4e38', { roughness: 1 });
  mesh(T, new THREE.CylinderGeometry(0.16 * s, 0.32 * s, 3.4 * s, 12), bark, [0, 1.7 * s, 0]);
  const blobs = [];
  for (let i = 0; i < 7; i++) blobs.push([new THREE.Vector3((q() - 0.5) * 2.6 * s, (3.6 + q() * 2.2) * s, (q() - 0.5) * 2.6 * s), (1.0 + q() * 0.7) * s]);
  for (const [c] of blobs) { const br = mesh(T, new THREE.CylinderGeometry(0.05 * s, 0.12 * s, c.distanceTo(new THREE.Vector3(0, 3 * s, 0)), 7), bark, [c.x / 2, (c.y + 3 * s) / 2, c.z / 2]); br.lookAt(c); br.rotateX(Math.PI / 2); }
  const base = new THREE.Color(color);
  for (const [c, r] of blobs) mesh(T, new THREE.IcosahedronGeometry(r * 0.82, 3), std(base.clone().multiplyScalar(0.55), { roughness: 1 }), [c.x, c.y, c.z]);
  const N = 2600, card = new THREE.PlaneGeometry(0.55 * s, 0.55 * s);
  const im = new THREE.InstancedMesh(card, new THREE.MeshStandardMaterial({ map: _leaf, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75 }), N);
  const d = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const [c, r] = blobs[i % blobs.length];
    const v = new THREE.Vector3(q() - 0.5, q() - 0.5, q() - 0.5).normalize();
    d.position.copy(c).addScaledVector(v, r * (0.8 + q() * 0.25));
    d.lookAt(d.position.clone().add(v)); d.rotateZ(q() * 6.28); d.rotateX((q() - 0.5) * 1.2);
    d.updateMatrix(); im.setMatrixAt(i, d.matrix);
    const lit = 0.75 + 0.45 * Math.max(0, v.y) + (q() - 0.5) * 0.25;
    im.setColorAt(i, col.copy(base).offsetHSL((q() - 0.5) * 0.04, 0.05, (q() - 0.5) * 0.08).multiplyScalar(lit));
  }
  im.castShadow = true; im.receiveShadow = true; T.add(im);
  return T;
}

export const PASTELS = ['#8fd6c0', '#ffc98a', '#ffe08a', '#ff9f8f', '#c7b3f0', '#9ccff5', '#f7b6cf', '#b9e48f'];
const TRIMS = ['#ffffff', '#fff7e6', '#f4f0ff'];

export function clapTex(base, seed) {
  const r = mulberry(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      const gr = g.createLinearGradient(0, y, 0, y + 16); gr.addColorStop(0, 'rgba(255,255,255,0.18)'); gr.addColorStop(0.8, 'rgba(0,0,0,0.0)'); gr.addColorStop(1, 'rgba(0,0,0,0.28)');
      g.fillStyle = gr; g.fillRect(0, y, w, 16);
    }
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.05})`; g.fillRect(r() * w, r() * h, 3, 1); }
  }, { repeat: [3, 3] });
}
export function shingleTex(base, seed) {
  const r = mulberry(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 18) for (let x = (y / 18) % 2 ? -12 : 0; x < w; x += 24) {
      const c = new THREE.Color(base).offsetHSL(0, 0, (r() - 0.5) * 0.12);
      g.fillStyle = '#' + c.getHexString(); g.fillRect(x + 1, y + 1, 22, 16);
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, y + 15, 24, 3);
    }
  }, { repeat: [4, 3] });
}
export function concreteTex() {
  const r = mulberry(5);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d9d2c6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = 170 + r() * 70; g.fillStyle = `rgba(${v},${v - 6},${v - 14},0.35)`; g.fillRect(r() * w, r() * h, 2, 2); }
    g.strokeStyle = 'rgba(90,80,70,0.55)'; g.lineWidth = 3;
    for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(70,60,50,0.3)'; g.lineWidth = 1; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
  }, { repeat: [20, 1] });
}
export function roadTex() {
  const r = mulberry(8);
  return canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = '#4a4a50'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) { const v = 50 + r() * 70; g.fillStyle = `rgba(${v},${v},${v + 6},0.5)`; g.fillRect(r() * w, r() * h, 2, 2); }
    for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(20,20,24,0.25)'; g.beginPath(); g.ellipse(r() * w, r() * h, 30 + r() * 80, 10 + r() * 30, 0, 0, 7); g.fill(); }
    g.fillStyle = '#f2c230'; for (let x = 0; x < w; x += 128) { g.fillRect(x, h / 2 - 5, 70, 4); g.fillRect(x, h / 2 + 2, 70, 4); }
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(0, 10, w, 5); g.fillRect(0, h - 15, w, 5);
  }, { repeat: [6, 1] });
}
export function skyDome(top, mid, horizon, sunDir) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, mid: { value: new THREE.Color(mid) }, hor: { value: new THREE.Color(horizon) }, sun: { value: sunDir.clone().normalize() } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top, mid, hor, sun; varying vec3 vDir;
      void main(){ float y = clamp(vDir.y, 0.0, 1.0);
        vec3 c = mix(hor, mid, smoothstep(0.0, 0.18, y)); c = mix(c, top, smoothstep(0.18, 0.75, y));
        float s = max(dot(normalize(vDir), sun), 0.0);
        c += vec3(1.0, 0.62, 0.3) * pow(s, 9.0) * 0.55 + vec3(1.0, 0.85, 0.6) * pow(s, 800.0) * 6.0;
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), mat); m.renderOrder = -10; return m;
}

export function makeBungalow(q, { w = 7, d = 6, h = 3.0, color = '#8fd6c0', trim = '#ffffff', roof = '#6a4e44', door = '#c0392b', lit = 0.6 } = {}) {
  const Hs = new THREE.Group();
  const wall = std(0xffffff, { map: clapTex(color, Math.floor(q() * 999)), roughness: 0.85 });
  const trimM = std(trim, { roughness: 0.5 });
  mesh(Hs, new THREE.BoxGeometry(w, h, d), wall, [0, h / 2 + 0.4, 0]);
  mesh(Hs, new THREE.BoxGeometry(w + 0.1, 0.4, d + 0.1), std('#8a7a6a', { roughness: 0.95 }), [0, 0.2, 0]);           // foundation
  for (const s of [-1, 1]) mesh(Hs, new THREE.BoxGeometry(0.16, h, 0.16), trimM, [s * w / 2, h / 2 + 0.4, d / 2]);    // corner boards
  // gable roof
  const rh = 1.9, tri = new THREE.Shape(); tri.moveTo(-w / 2 - 0.5, 0); tri.lineTo(w / 2 + 0.5, 0); tri.lineTo(0, rh); tri.closePath();
  const roofG = new THREE.ExtrudeGeometry(tri, { depth: d + 0.9, bevelEnabled: false }); roofG.translate(0, 0, -(d + 0.9) / 2);
  const rm = std(0xffffff, { map: shingleTex(roof, Math.floor(q() * 999)), roughness: 0.9 });
  const rf = mesh(Hs, roofG, [wall, rm], [0, h + 0.4, 0]); void rf;
  for (const s of [-1, 1]) { const fas = mesh(Hs, new THREE.BoxGeometry(Math.hypot(w / 2 + 0.5, rh) + 0.1, 0.16, 0.08), trimM, [s * (w / 4 + 0.25), h + 0.4 + rh / 2, d / 2 + 0.47]); fas.rotation.z = -s * Math.atan2(rh, w / 2 + 0.5); }
  // windows: white frames, muntins, warm lit glass, shutters, flower boxes
  const glass = std('#ffd9a0', { emissive: '#ffb860', emissiveIntensity: lit, roughness: 0.1, metalness: 0.2 });
  const shut = std(new THREE.Color(color).offsetHSL(0, 0.1, -0.25), { roughness: 0.7 });
  for (const x of [-w * 0.3, w * 0.3]) {
    const y = 0.4 + h * 0.52;
    mesh(Hs, new THREE.BoxGeometry(1.3, 1.4, 0.1), trimM, [x, y, d / 2 + 0.02]);
    mesh(Hs, new THREE.BoxGeometry(1.1, 1.2, 0.05), glass, [x, y, d / 2 + 0.06], { cast: false });
    mesh(Hs, new THREE.BoxGeometry(0.06, 1.2, 0.07), trimM, [x, y, d / 2 + 0.08]); mesh(Hs, new THREE.BoxGeometry(1.1, 0.06, 0.07), trimM, [x, y, d / 2 + 0.08]);
    for (const s of [-1, 1]) mesh(Hs, new THREE.BoxGeometry(0.42, 1.4, 0.05), shut, [x + s * 0.88, y, d / 2 + 0.04]);
    mesh(Hs, new THREE.BoxGeometry(1.3, 0.25, 0.3), std('#7a4a2a', { roughness: 0.8 }), [x, y - 0.85, d / 2 + 0.18]);
    Hs.add(makeFlowers(14, (r) => [x + (r() - 0.5) * 1.1, d / 2 + 0.18 + (r() - 0.5) * 0.15], { colors: [0xff4d6d, 0xffd23f, 0xff8c42, 0xffffff], size: 0.07, stem: 0.12, seed: Math.floor(q() * 99) }).translateY(y - 0.75));
  }
  // porch + steps + columns + door with a lit transom
  const porchM = std('#b88a5a', { roughness: 0.8 });
  mesh(Hs, new THREE.BoxGeometry(w * 0.55, 0.3, 2.0), porchM, [0, 0.55, d / 2 + 1.0]);
  for (let k = 0; k < 3; k++) mesh(Hs, new THREE.BoxGeometry(1.6, 0.14, 0.35), porchM, [0, 0.12 + k * 0.14, d / 2 + 2.15 + (2 - k) * 0.3]);
  for (const s of [-1, 1]) { mesh(Hs, new THREE.BoxGeometry(0.28, 0.8, 0.28), std('#9a8a7a', { roughness: 0.9 }), [s * w * 0.24, 1.1, d / 2 + 1.85]); mesh(Hs, new THREE.CylinderGeometry(0.1, 0.12, 1.6, 10), trimM, [s * w * 0.24, 2.3, d / 2 + 1.85]); }
  const pr = mesh(Hs, new THREE.BoxGeometry(w * 0.62, 0.14, 2.4), rm, [0, 3.15, d / 2 + 1.05]); pr.rotation.x = 0.12;
  mesh(Hs, new THREE.BoxGeometry(1.0, 2.0, 0.08), std(door, { roughness: 0.45 }), [0, 1.7, d / 2 + 0.04]);
  mesh(Hs, new THREE.BoxGeometry(1.2, 2.2, 0.06), trimM, [0, 1.75, d / 2 + 0.01]);
  mesh(Hs, new THREE.BoxGeometry(0.9, 0.3, 0.05), glass, [0, 2.95, d / 2 + 0.05], { cast: false });
  mesh(Hs, new THREE.SphereGeometry(0.05, 8, 6), std('#e8c060', { metalness: 0.8, roughness: 0.3 }), [0.35, 1.65, d / 2 + 0.1]);
  // porch light
  const pl = mesh(Hs, new THREE.SphereGeometry(0.12, 12, 8), std('#fff0c0', { emissive: '#ffd080', emissiveIntensity: 2.2 }), [0.8, 2.5, d / 2 + 0.15], { cast: false }); void pl;
  // chimney
  mesh(Hs, new THREE.BoxGeometry(0.7, 2.2, 0.7), std('#a8584a', { roughness: 0.95 }), [w * 0.3, h + 1.6, -d * 0.2]);
  return Hs;
}

export function makeMailbox() {
  // a generic blue curbside collection box (no logos)
  const M = new THREE.Group(), blue = std('#2856b8', { roughness: 0.35, metalness: 0.3 });
  mesh(M, new RoundedBoxGeometry(0.55, 0.85, 0.5, 4, 0.04), blue, [0, 0.62, 0]);
  mesh(M, new THREE.CylinderGeometry(0.275, 0.275, 0.5, 28, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), blue, [0, 1.045, 0]);
  for (const x of [-0.22, 0.22]) for (const z of [-0.18, 0.18]) mesh(M, new THREE.BoxGeometry(0.06, 0.24, 0.06), std('#1a3a80', { metalness: 0.4, roughness: 0.4 }), [x, 0.12, z]);
  mesh(M, new THREE.BoxGeometry(0.4, 0.12, 0.04), std('#1e3e8a', { metalness: 0.5, roughness: 0.3 }), [0, 0.98, 0.26]);   // pull-down chute
  mesh(M, new THREE.BoxGeometry(0.26, 0.03, 0.03), std('#c8ccd8', { metalness: 0.9, roughness: 0.2 }), [0, 0.93, 0.29]);  // handle
  mesh(M, new THREE.BoxGeometry(0.34, 0.2, 0.01), std('#f2f2f2', { roughness: 0.6 }), [0, 0.6, 0.255]);                   // pickup-times plate
  return M;
}

export function makeCar(color = '#2a9d8f', seed = 1) {
  const C = new THREE.Group(), paint = std(color, { roughness: 0.25, metalness: 0.45 });
  mesh(C, new RoundedBoxGeometry(4.3, 0.75, 1.75, 4, 0.18), paint, [0, 0.62, 0]);
  mesh(C, new RoundedBoxGeometry(2.3, 0.6, 1.6, 4, 0.14), paint, [-0.2, 1.22, 0]);
  const glass = std('#1d2a38', { roughness: 0.05, metalness: 0.6 });
  mesh(C, new THREE.BoxGeometry(2.1, 0.46, 1.62), glass, [-0.2, 1.24, 0]);
  for (const x of [-1.35, 1.35]) for (const z of [-0.82, 0.82]) {
    const wh = mesh(C, new THREE.CylinderGeometry(0.34, 0.34, 0.24, 20), std('#1a1a1c', { roughness: 0.8 }), [x, 0.34, z]); wh.rotation.x = Math.PI / 2;
    const hub = mesh(C, new THREE.CylinderGeometry(0.2, 0.2, 0.26, 16), std('#c8ccd4', { metalness: 0.9, roughness: 0.25 }), [x, 0.34, z]); hub.rotation.x = Math.PI / 2;
  }
  for (const z of [-0.6, 0.6]) { mesh(C, new THREE.BoxGeometry(0.06, 0.16, 0.36), std('#fff6d8', { emissive: '#fff0c0', emissiveIntensity: 0.6 }), [2.16, 0.72, z]); mesh(C, new THREE.BoxGeometry(0.06, 0.14, 0.34), std('#c0202a', { emissive: '#801010', emissiveIntensity: 0.4 }), [-2.16, 0.74, z]); }
  mesh(C, new THREE.BoxGeometry(4.4, 0.16, 1.8), std('#b8bcc4', { metalness: 0.8, roughness: 0.3 }), [0, 0.36, 0]);
  void seed;
  return C;
}

export function pole(x, z) {
  const P = new THREE.Group(); P.position.set(x, 0, z);
  mesh(P, new THREE.CylinderGeometry(0.13, 0.17, 9, 8), std('#6a5240', { roughness: 1 }), [0, 4.5, 0]);
  mesh(P, new THREE.BoxGeometry(2.2, 0.14, 0.14), std('#6a5240', { roughness: 1 }), [0, 8.4, 0]);
  for (const k of [-0.9, -0.3, 0.3, 0.9]) mesh(P, new THREE.CylinderGeometry(0.05, 0.05, 0.16, 6), std('#e8eef0', { roughness: 0.3 }), [k, 8.55, 0]);
  return P;
}
export function wire(a, b, sag = 0.8) {
  const pts = []; for (let i = 0; i <= 20; i++) { const k = i / 20; const p = a.clone().lerp(b, k); p.y -= Math.sin(k * Math.PI) * sag; pts.push(p); }
  return noOcclude(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.018, 4), std('#1a1a1a', { roughness: 0.8 })));
}
export function picket(len, color = '#ffffff') {
  const F = new THREE.Group(), m = std(color, { roughness: 0.6 });
  for (let x = 0; x < len; x += 0.22) { mesh(F, new THREE.BoxGeometry(0.09, 0.9, 0.04), m, [x, 0.45, 0]); mesh(F, new THREE.ConeGeometry(0.065, 0.12, 4), m, [x, 0.96, 0]).rotation.y = Math.PI / 4; }
  for (const y of [0.25, 0.7]) mesh(F, new THREE.BoxGeometry(len, 0.07, 0.03), m, [len / 2, y, -0.03]);
  return F;
}

// sun from the low west: the street runs along x; houses on z < 0 face +z
export function buildTown(scene, { sunDir = new THREE.Vector3(-0.75, 0.2, 0.45), seed = 3 } = {}) {
  const q = mulberry(seed), G = new THREE.Group(); scene.add(G);
  scene.add(skyDome('#2f6fd0', '#7fb2ec', '#ffbf80', sunDir));
  scene.fog = new THREE.Fog('#f6c08a', 70, 320);
  const hemi = new THREE.HemisphereLight('#9cc8ff', '#b07a50', 0.6); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffb070', 5.0); sun.position.copy(sunDir).multiplyScalar(60); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 200 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.02;
  scene.add(sun); scene.add(sun.target);
  // ground planes: road, curbs, sidewalks, lawns
  const lawn = std('#7cc24a', { roughness: 0.95 });
  mesh(G, new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), std('#86b85a', { roughness: 1 }), [0, -0.02, 0]);
  mesh(G, new THREE.PlaneGeometry(200, 8).rotateX(-Math.PI / 2), std(0xffffff, { map: roadTex(), roughness: 0.92 }), [0, 0.0, 6]);
  for (const z of [1.85, 10.15]) mesh(G, new THREE.BoxGeometry(200, 0.16, 0.3), std('#cfc8bc', { roughness: 0.9 }), [0, 0.08, z]);
  for (const z of [0.5, 11.5]) mesh(G, new THREE.BoxGeometry(200, 0.14, 2.4), std(0xffffff, { map: concreteTex(), roughness: 0.9 }), [0, 0.07, z]);
  mesh(G, new THREE.BoxGeometry(200, 0.1, 10), lawn, [0, 0.05, -5]);
  // houses along the far side, with fences, bushes, flowers, trees and palms
  const xs = [-36, -24, -12, 0, 12, 24, 36], houses = [];
  xs.forEach((x, i) => {
    const Hs = makeBungalow(q, { w: 7 + q() * 1.5, d: 6, h: 2.8 + q() * 0.6, color: PASTELS[(i + 2) % PASTELS.length], trim: TRIMS[i % 3], roof: ['#6a4e44', '#4e5a6a', '#7a3e36', '#5a6a4a'][i % 4], door: ['#c0392b', '#2a6a9a', '#f2c230', '#2a8a6a'][i % 4] });
    Hs.position.set(x + (q() - 0.5) * 1.5, 0, -9.5); G.add(Hs); houses.push(Hs);
    const F = picket(8.5, TRIMS[i % 3]); F.position.set(x - 5.4, 0.05, -1.4); G.add(F);
    for (let k = 0; k < 3; k++) { const b = makeBush(q, 0.7 + q() * 0.4, [0x3f8a36, 0x4f9a2a, 0x2f7a46][k]); b.position.set(x - 3 + k * 3 + (q() - 0.5), 0.05, -4.4 + q() * 0.8); G.add(b); }
    if (i % 2) { const p = makePalm(q, 1.05); p.position.set(x + 5.5, 0, -2.6); G.add(p); } else { const t = makeLeafyTree(q, 1.0, [0x4f9a30, 0x6aaa2a, 0x3f8a40][i % 3]); t.position.set(x + 5.5, 0, -3.4); G.add(t); }
  });
  G.add(makeGrass(5000, (r) => [(r() - 0.5) * 90, -1.6 - r() * 6.5], { height: 0.22, width: 0.3, colors: [0x7cc24a, 0x8fd65a, 0x5fae3a], seed: 4 }));
  G.add(makeFlowers(500, (r) => [(r() - 0.5) * 90, -1.8 - r() * 1.4], { colors: [0xff4d6d, 0xffd23f, 0xff8c42, 0xffffff, 0xc77dff], seed: 7 }));
  // across the street (behind the camera side) a few palms and a lawn strip
  for (let i = 0; i < 6; i++) { const p = makePalm(q, 1.15); p.position.set(-40 + i * 16, 0, 14 + q() * 2); G.add(p); }
  // poles + wires
  const poles = [-42, -14, 14, 42].map((x) => pole(x, 1.2)); poles.forEach((p) => G.add(p));
  for (let i = 0; i < poles.length - 1; i++) for (const k of [-0.9, 0.3, 0.9]) G.add(wire(new THREE.Vector3(poles[i].position.x + k, 8.6, 1.2), new THREE.Vector3(poles[i + 1].position.x + k, 8.6, 1.2), 0.9));
  // parked cars
  const c1 = makeCar('#2a9d8f'); c1.position.set(-9, 0, 3.0); G.add(c1);
  const c2 = makeCar('#c2412f'); c2.position.set(10, 0, 3.0); c2.rotation.y = Math.PI; G.add(c2);
  // distant hills + ocean glint (to the west, low sun)
  const hillM = std('#a6c46a', { roughness: 1 });
  for (let i = 0; i < 9; i++) { const h = mesh(G, new THREE.SphereGeometry(30 + q() * 30, 24, 12), hillM, [-160 + i * 45, -18, -120 - q() * 40]); h.scale.y = 0.55; h.castShadow = false; }
  const sea = mesh(G, new THREE.PlaneGeometry(800, 200).rotateX(-Math.PI / 2), std('#3aa0d8', { roughness: 0.15, metalness: 0.4 }), [-300, 0.0, -60]); sea.receiveShadow = false;
  const clouds = makeClouds(22, 11); G.add(clouds);
  return { G, sun, hemi, houses };
}
