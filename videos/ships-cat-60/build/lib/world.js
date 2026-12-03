// Environments: physical sky, ocean shader, ships, harbour, hold, open sea.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import {
  v3, std, mesh, sph, canvasTex, woodTex, noiseTex, clothTex, glowTex, cloudTex, mulberry, waveGLSL, noOcclude, lerpV,
} from './core.js';

const SUN_DIR = v3(0.42, 0.62, 0.66).normalize();
export { SUN_DIR };

// ---------------------------------------------------------------- sky + light rig
export function addSky(scene, renderer, { elevation = 38, azimuth = 210, turbidity = 4, rayleigh = 1.4, fog = [0xc9e2f2, 90, 900] } = {}) {
  const sky = new Sky();
  sky.scale.setScalar(4500);
  const u = sky.material.uniforms;
  u.turbidity.value = turbidity; u.rayleigh.value = rayleigh; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.85;
  const sun = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - elevation), THREE.MathUtils.degToRad(azimuth));
  u.sunPosition.value.copy(sun);
  noOcclude(sky);
  scene.add(sky);
  // environment map from the sky for physically based reflections
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const sky2 = new Sky(); sky2.scale.setScalar(4500); Object.assign(sky2.material.uniforms.sunPosition.value, sun);
  for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG']) sky2.material.uniforms[k].value = u[k].value;
  envScene.add(sky2);
  scene.environment = pm.fromScene(envScene, 0.02).texture;
  scene.environmentIntensity = 0.55;
  scene.fog = new THREE.Fog(fog[0], fog[1], fog[2]);
  const light = new THREE.DirectionalLight(0xfff0d8, 3.2);
  light.position.copy(sun).multiplyScalar(60);
  light.castShadow = true;
  light.shadow.mapSize.set(4096, 4096);
  Object.assign(light.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 200 });
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = 0.04;
  scene.add(light, light.target);
  scene.add(new THREE.HemisphereLight(0xbcd8f0, 0x52606a, 0.55));
  return { sky, sun, light };
}
export function aimSun(L, focus) {
  L.light.position.copy(focus).add(L.sun.clone().multiplyScalar(60));
  L.light.target.position.copy(focus);
}
export function addClouds(scene, seed = 3, n = 22) {
  const r = mulberry(seed);
  const tex = [1, 2, 3, 4].map((s) => cloudTex(seed * 10 + s));
  for (let i = 0; i < n; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex[i % 4], transparent: true, depthWrite: false, fog: false, opacity: 0.95 }));
    const a = r() * Math.PI * 2, d = 380 + r() * 700;
    sp.position.set(Math.cos(a) * d, 70 + r() * 140, Math.sin(a) * d);
    const s = 160 + r() * 220;
    sp.scale.set(s, s * 0.45, 1);
    noOcclude(sp);
    scene.add(sp);
  }
}

// ---------------------------------------------------------------- ocean
export function makeWater(waves, { flow = 0, size = 900, segs = 300, deep = 0x0a3a52, shallow = 0x1f7f8f, hulls = [], wake = false } = {}) {
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);
  const uniforms = {
    t: { value: 0 }, flow: { value: flow },
    sunDir: { value: SUN_DIR.clone() },
    deep: { value: new THREE.Color(deep) }, shallow: { value: new THREE.Color(shallow) },
    skyHor: { value: new THREE.Color(0xc9e2f2) }, skyTop: { value: new THREE.Color(0x4a86c5) },
    fogColor: { value: new THREE.Color(0xc9e2f2) }, fogNear: { value: 90 }, fogFar: { value: 900 },
    hulls: { value: hulls.map((h) => new THREE.Vector4(...h)) }, nHull: { value: hulls.length }, wake: { value: wake ? 1 : 0 },
  };
  while (uniforms.hulls.value.length < 2) uniforms.hulls.value.push(new THREE.Vector4(0, 0, 0, 0));
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      uniform float t; uniform float flow;
      varying vec3 vW; varying vec2 vG; varying float vH;
      ${waveGLSL(waves)}
      void main(){
        vec4 w = modelMatrix * vec4(position, 1.0);
        vec3 r = waves(vec2(w.x + flow * t, w.z), t);
        w.y += r.x; vW = w.xyz; vG = r.yz; vH = r.x;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform float t; uniform float flow; uniform vec3 sunDir; uniform vec3 deep; uniform vec3 shallow;
      uniform vec3 skyHor; uniform vec3 skyTop; uniform vec3 fogColor; uniform float fogNear; uniform float fogFar;
      uniform vec4 hulls[2]; uniform int nHull; uniform int wake;
      varying vec3 vW; varying vec2 vG; varying float vH;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float a = 0.5, s = 0.0; for(int i=0;i<4;i++){ s += a*noise(p); p *= 2.03; a *= 0.5; } return s; }
      void main(){
        vec2 p = vec2(vW.x + flow * t, vW.z);
        // detail ripples
        vec2 d1 = vec2(cos(p.x*1.7 + t*2.1 + sin(p.y*0.9)), cos(p.y*2.3 - t*1.7 + sin(p.x*1.1))) * 0.06;
        vec2 d2 = vec2(cos(p.x*4.1 - p.y*2.7 + t*3.3), cos(p.y*3.7 + p.x*1.9 - t*2.9)) * 0.035;
        vec3 n = normalize(vec3(-(vG.x + d1.x + d2.x), 1.0, -(vG.y + d1.y + d2.y)));
        vec3 v = normalize(cameraPosition - vW);
        float fres = 0.02 + 0.98 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
        vec3 r = reflect(-v, n);
        vec3 sky = mix(skyHor, skyTop, pow(clamp(r.y, 0.0, 1.0), 0.6));
        vec3 body = mix(deep, shallow, clamp(0.45 + vH * 0.9, 0.0, 1.0));
        float sss = pow(max(dot(v, -sunDir + n * 0.6), 0.0), 3.0) * clamp(vH * 2.0 + 0.3, 0.0, 1.0);
        body += shallow * sss * 0.6;
        vec3 col = mix(body, sky, fres);
        float spec = pow(max(dot(r, sunDir), 0.0), 600.0) * 30.0 + pow(max(dot(r, sunDir), 0.0), 60.0) * 0.6;
        col += vec3(1.0, 0.95, 0.85) * spec;
        // crest foam
        float crest = smoothstep(0.32, 0.55, vH + fbm(p * 0.6) * 0.25);
        float foam = crest * smoothstep(0.45, 0.75, fbm(p * 1.8 + t * 0.2));
        // hull foam and wake
        for (int i = 0; i < 2; i++) {
          if (i >= nHull) break;
          vec4 h = hulls[i];
          vec2 q = (vW.xz - h.xy) / h.zw;
          float e = length(q);
          float ring = smoothstep(1.28, 1.0, e) * smoothstep(0.92, 1.0, e);
          float fn = fbm(vec2(vW.x * 2.2 + flow * t * 1.0, vW.z * 2.2) + t * 0.4);
          foam = max(foam, ring * smoothstep(0.3, 0.6, fn) * 1.2);
          if (wake == 1) {
            float bx = h.x - h.z - vW.x;  // distance behind the stern
            float halfw = h.w * 0.7 + bx * 0.12;
            float inW = step(0.0, bx) * smoothstep(halfw, halfw * 0.4, abs(vW.z - h.y));
            float wn = fbm(vec2((vW.x + flow * t) * 0.9, vW.z * 2.5));
            foam = max(foam, inW * exp(-bx * 0.035) * smoothstep(0.35, 0.65, wn) * 0.9);
            // bow wave
            float bow = smoothstep(1.35, 1.05, e) * smoothstep(0.3, 1.0, q.x) * smoothstep(0.25, 0.55, fn);
            foam = max(foam, bow);
          }
        }
        col = mix(col, vec3(0.93, 0.96, 0.98), clamp(foam, 0.0, 1.0));
        float dist = length(cameraPosition - vW);
        float fogF = smoothstep(fogNear, fogFar, dist);
        col = mix(col, fogColor, fogF);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  m.userData.water = true;
  return m;
}

// ---------------------------------------------------------------- props
let TEX = null;
function tex() {
  if (TEX) return TEX;
  TEX = {
    deck: woodTex(0xa77b4f, { planks: 10, seams: 2, seed: 3 }),
    hullRed: woodTex(0x7c2a1c, { planks: 16, seams: 2, seed: 5, dark: 0.35 }),
    hullBlack: woodTex(0x1f1d1f, { planks: 16, seams: 2, seed: 6, dark: 0.5, grain: 0.6 }),
    darkWood: woodTex(0x5a3a22, { planks: 6, seams: 1, seed: 7 }),
    holdWall: woodTex(0x5e3c22, { planks: 12, seams: 3, seed: 8, dark: 0.6 }),
    holdFloor: woodTex(0x6c4528, { planks: 10, seams: 3, seed: 9, dark: 0.6 }),
    barrel: canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#946033'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 21) { g.fillStyle = (x / 21) % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.05)'; g.fillRect(x, 0, 21, h); g.fillStyle = 'rgba(40,20,5,0.6)'; g.fillRect(x, 0, 2, h); } }),
    lid: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#80522a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(40,20,5,0.7)'; g.lineWidth = 3; for (let x = 16; x < w; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }),
    sail: clothTex(0xeee4cc, 3),
    sailDark: clothTex(0x4b4b52, 4),
    sack: noiseTex(0xb8a57e, 0.12, 11, 128, 6),
    rope: canvasTex(64, 16, (g, w, h) => { g.fillStyle = '#b8935a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(70,45,15,0.6)'; g.lineWidth = 3; for (let x = -16; x < w + 16; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 10, h); g.stroke(); } }),
    copper: noiseTex(0x8a5236, 0.15, 12, 128, 14),
    plaster: [0xe9d8b4, 0xd9b48a, 0xc9d6c0, 0xf0ece0, 0xb9cbd6, 0xe0b0a4].map((c, i) => noiseTex(c, 0.08, 20 + i, 128, 5)),
    tiles: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#9a4a32'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? 0 : 8; x < w; x += 16) { g.fillStyle = `rgba(0,0,0,${0.1 + ((x * y) % 7) / 50})`; g.beginPath(); g.arc(x + 8, y + 14, 8, Math.PI, 0); g.fill(); } }),
    stone: noiseTex(0x9c9384, 0.18, 30, 256, 25),
    grass: noiseTex(0x5f8f3e, 0.15, 31, 256, 10),
  };
  TEX.rope.repeat.set(30, 1);
  return TEX;
}
export function makeBarrel(parent, pos, s = 1) {
  const T = tex();
  const g = new THREE.Group();
  const prof = [];
  for (let i = 0; i <= 14; i++) { const y = i / 14; prof.push(new THREE.Vector2((0.4 + Math.sin(Math.PI * y) * 0.09) * s, y * 1.2 * s)); }
  mesh(g, new THREE.LatheGeometry(prof, 28), std(0xffffff, { map: T.barrel, roughness: 0.8 }));
  const hoop = std(0x3a3632, { metalness: 0.7, roughness: 0.5 });
  for (const y of [0.16, 0.42, 0.78, 1.04]) mesh(g, new THREE.TorusGeometry((0.4 + Math.sin((Math.PI * y) / 1.2) * 0.09 + 0.008) * s, 0.022 * s, 6, 32).rotateX(Math.PI / 2), hoop, [0, y * s, 0], { cast: false });
  mesh(g, new THREE.CircleGeometry(0.4 * s, 28).rotateX(-Math.PI / 2), std(0xffffff, { map: T.lid }), [0, 1.2 * s + 0.002, 0], { cast: false });
  g.position.set(...pos);
  g.userData.top = pos[1] + 1.2 * s;
  parent.add(g);
  return g;
}
export function makeCrate(parent, pos, s = 1, open = false) {
  const t = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#b38652'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, y, w, 2); }
    g.strokeStyle = '#6a4520'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12);
    g.beginPath(); g.moveTo(10, 10); g.lineTo(w - 10, h - 10); g.stroke();
  });
  const m = std(0xffffff, { map: t, roughness: 0.85 });
  if (!open) return mesh(parent, new THREE.BoxGeometry(s, s, s), m, pos);
  const g = new THREE.Group();
  g.position.set(...pos);
  const th = 0.04;
  mesh(g, new THREE.BoxGeometry(s, th, s * 0.7), m, [0, -s * 0.3 + th / 2, 0]);
  for (const sx of [-1, 1]) mesh(g, new THREE.BoxGeometry(th, s * 0.6, s * 0.7), m, [sx * (s / 2 - th / 2), 0, 0]);
  for (const sz of [-1, 1]) mesh(g, new THREE.BoxGeometry(s, s * 0.6, th), m, [0, 0, sz * (s * 0.35 - th / 2)]);
  parent.add(g);
  return g;
}
export function ropeTube(parent, pts, r = 0.025, mat = null, segs = null) {
  const T = tex();
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : v3(...p))));
  const m = mesh(parent, new THREE.TubeGeometry(curve, segs || Math.max(8, pts.length * 8), r, 6), mat || std(0xffffff, { map: T.rope, roughness: 0.9 }), [0, 0, 0], { cast: true });
  return m;
}
export function lantern(parent, pos, lit = true) {
  const g = new THREE.Group();
  g.position.set(...pos);
  const iron = std(0x1e1e1e, { metalness: 0.6, roughness: 0.5 });
  mesh(g, new THREE.CylinderGeometry(0.12, 0.14, 0.32, 10), new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: lit ? 0xffa040 : 0x000000, emissiveIntensity: lit ? 3 : 0, roughness: 0.2 }), [0, 0, 0], { cast: false });
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + Math.PI / 4; mesh(g, new THREE.BoxGeometry(0.022, 0.34, 0.022), iron, [Math.cos(a) * 0.145, 0, Math.sin(a) * 0.145]); }
  mesh(g, new THREE.ConeGeometry(0.2, 0.16, 10), iron, [0, 0.24, 0]);
  mesh(g, new THREE.CylinderGeometry(0.17, 0.17, 0.04, 10), iron, [0, -0.18, 0]);
  mesh(g, new THREE.TorusGeometry(0.05, 0.012, 6, 12), iron, [0, 0.36, 0]);
  if (lit) {
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,170,70,0.75)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    glow.scale.set(1.1, 1.1, 1);
    noOcclude(glow);
    g.add(glow);
  }
  parent.add(g);
  return g;
}

// ---------------------------------------------------------------- ship
const HULL_PTS = [[-8, -2.6], [5, -2.6], [7.2, -1.6], [8.6, 0], [7.2, 1.6], [5, 2.6], [-8, 2.6]];
export const DECK_Y = 3.13;
export function hullHalfBeam(x) {
  if (x <= 5) return 2.6;
  if (x <= 7.2) return 2.6 - ((x - 5) / 2.2) * 1.0;
  return Math.max(0, 1.6 * (1 - (x - 7.2) / 1.4));
}
function hullShape(inset = 0, hole = null, grow = 0) {
  const sh = new THREE.Shape();
  HULL_PTS.forEach(([x, z], i) => {
    const xx = x < 0 ? x + inset : x - inset * 1.5, zz = (z > 0 ? z - inset : z + inset);
    i ? sh.lineTo(xx, -zz) : sh.moveTo(xx, -zz);
  });
  if (hole) {
    const [hx, hz, hs] = hole, r = hs / 2 + grow;
    const p = new THREE.Path();
    p.moveTo(hx - r, -(hz - r)); p.lineTo(hx - r, -(hz + r)); p.lineTo(hx + r, -(hz + r)); p.lineTo(hx + r, -(hz - r)); p.closePath();
    sh.holes.push(p);
  }
  return sh;
}
export function makeShip({ rival = false, sailsSet = true, gangway = false, hatch = [2.0, 0.6], porthole = false }) {
  const T = tex();
  const g = new THREE.Group();
  const U = { sails: [], flags: [], mastX: [-2, 3.5], mastTop: [21, 18.5] };
  g.userData = U;
  const hullMat = std(0xffffff, { map: rival ? T.hullBlack : T.hullRed, roughness: 0.7 });
  hullMat.map.repeat.set(0.18, 0.3);
  const HOLE = [hatch[0], hatch[1], 1.5];
  const extr = (inset, y0, y1, mat, hole = null) => {
    const geo = new THREE.ExtrudeGeometry(hullShape(inset, hole, 0.14), { depth: y1 - y0, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 3 });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, y0, 0);
    return mesh(g, geo, mat);
  };
  extr(0, -0.95, DECK_Y - 0.22, hullMat, HOLE); // cap sits 0.1 below the deck planks (no z-fighting)
  const cop = std(0xffffff, { map: T.copper, metalness: 0.65, roughness: 0.45 });
  cop.map.repeat.set(0.3, 0.3);
  extr(-0.02, -1.0, 0.15, cop);
  // planked deck
  const deckGeo = new THREE.ShapeGeometry(hullShape(0, HOLE, 0));
  deckGeo.rotateX(-Math.PI / 2);
  const uv = deckGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3);
  mesh(g, deckGeo, std(0xffffff, { map: T.deck, roughness: 0.8 }), [0, DECK_Y, 0], { cast: false });
  // wales, strakes
  const trim = std(rival ? 0xc89b2a : 0xd9a441, rival ? { metalness: 0.6, roughness: 0.35 } : { roughness: 0.6 });
  const black = std(0x161414, { roughness: 0.6 });
  for (const [y, m, h] of [[2.55, trim, 0.24], [1.55, black, 0.42], [0.55, black, 0.12]]) for (const s of [-1, 1]) mesh(g, new THREE.BoxGeometry(13.1, h, 0.1), m, [-1.45, y, s * 2.74]);
  // gun ports with lids and muzzles
  for (let x = -6; x <= 3.5; x += 1.9) for (const s of [-1, 1]) {
    mesh(g, new THREE.BoxGeometry(0.62, 0.5, 0.1), std(0x5a0f0f), [x, 1.6, s * 2.77], { cast: false });
    const lid = mesh(g, new THREE.BoxGeometry(0.66, 0.06, 0.5), rival ? black : std(0xb3202c), [x, 1.88, s * 2.96]);
    lid.rotation.x = s * 0.35;
    mesh(g, new THREE.CylinderGeometry(0.1, 0.13, 0.55, 12).rotateX(Math.PI / 2), std(0x2a2a2a, { metalness: 0.8, roughness: 0.4 }), [x, 1.6, s * 2.98]);
  }
  if (porthole) {
    const ring = mesh(g, new THREE.TorusGeometry(0.42, 0.08, 12, 32), std(0xc9a033, { metalness: 0.9, roughness: 0.3 }), [-5.2, 1.0, -2.79]);
    mesh(g, new THREE.CircleGeometry(0.4, 28), std(0x1a1410, { roughness: 0.2 }), [-5.2, 1.0, -2.78]).rotation.y = Math.PI;
    ring.rotation.y = Math.PI;
  }
  // rails: balusters + cap
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.055, 0.62, 8), std(0x6b3d1d, { roughness: 0.7 }), 80);
  const M = new THREE.Matrix4();
  let k = 0;
  for (const s of [-1, 1]) for (let x = -7.8; x <= 4.9; x += 0.42) {
    if (gangway && s > 0 && x > -3.65 && x < -2.35) continue;
    M.makeTranslation(x, DECK_Y + 0.31, s * 2.52); posts.setMatrixAt(k++, M);
  }
  posts.count = k;
  posts.castShadow = true;
  g.add(posts);
  const railMat = std(0xffffff, { map: T.darkWood, roughness: 0.6 });
  for (const s of [-1, 1]) {
    if (gangway && s > 0) {
      mesh(g, new THREE.BoxGeometry(4.15, 0.1, 0.22), railMat, [-5.72, DECK_Y + 0.67, 2.52]);
      mesh(g, new THREE.BoxGeometry(7.65, 0.1, 0.22), railMat, [1.18, DECK_Y + 0.67, 2.52]);
    } else mesh(g, new THREE.BoxGeometry(12.9, 0.1, 0.22), railMat, [-1.45, DECK_Y + 0.67, s * 2.52]);
    const bow = mesh(g, new THREE.BoxGeometry(2.42, 0.1, 0.2), railMat, [6.1, DECK_Y + 0.67, s * 2.02]);
    bow.rotation.y = s * Math.atan2(1.0, 2.2);
    const bow2 = mesh(g, new THREE.BoxGeometry(2.1, 0.1, 0.2), railMat, [7.85, DECK_Y + 0.67, s * 0.78]);
    bow2.rotation.y = s * Math.atan2(1.6, 1.4);
  }
  U.railTop = DECK_Y + 0.72; U.railZ = 2.52;
  // stern castle with windows, lanterns, ladder
  const castle = mesh(g, new THREE.BoxGeometry(3.2, 1.8, 5.2), hullMat, [-6.4, DECK_Y + 0.9, 0]);
  mesh(g, new THREE.PlaneGeometry(3.2, 5.2).rotateX(-Math.PI / 2), std(0xffffff, { map: T.deck }), [-6.4, DECK_Y + 1.81, 0], { cast: false });
  for (const s of [-1, 1]) mesh(g, new THREE.BoxGeometry(3.2, 0.45, 0.12), trim, [-6.4, DECK_Y + 2.03, s * 2.55]);
  mesh(g, new THREE.BoxGeometry(0.12, 0.45, 5.2), trim, [-7.97, DECK_Y + 2.03, 0]);
  for (let i = -2; i <= 2; i++) mesh(g, new THREE.BoxGeometry(0.06, 0.5, 0.62), new THREE.MeshStandardMaterial({ color: 0x334455, emissive: 0xffc070, emissiveIntensity: 0.6, roughness: 0.1, metalness: 0.3 }), [-8.16, DECK_Y + 0.8, i * 0.95], { cast: false });
  for (const s of [-1, 1]) lantern(g, [-8.25, DECK_Y + 2.6, s * 2.35]);
  for (let i = 0; i < 6; i++) mesh(g, new THREE.BoxGeometry(0.32, 0.06, 1.1), railMat, [-4.65 - i * 0.16, DECK_Y + 0.15 + i * 0.3, 1.65]);
  // wheel on the quarterdeck
  const wheel = new THREE.Group();
  const wood = std(0x6b4423, { roughness: 0.6 });
  mesh(wheel, new THREE.TorusGeometry(0.55, 0.05, 10, 32), wood);
  mesh(wheel, new THREE.CylinderGeometry(0.1, 0.1, 0.2, 12).rotateX(Math.PI / 2), wood);
  for (let i = 0; i < 8; i++) { const sp = mesh(wheel, new THREE.CylinderGeometry(0.028, 0.028, 1.5, 6), wood); sp.rotation.z = (i * Math.PI) / 8; }
  U.wheel = wheel;
  if (rival) { wheel.position.set(-3.0, DECK_Y + 0.85, 0.35); wheel.rotation.y = Math.PI / 2; mesh(g, new THREE.BoxGeometry(0.22, 0.75, 0.22), wood, [-2.85, DECK_Y + 0.37, 0.35]); }
  else { wheel.position.set(-6.0, DECK_Y + 2.6, 0); wheel.rotation.y = Math.PI / 2; mesh(g, new THREE.BoxGeometry(0.22, 0.75, 0.22), wood, [-6.15, DECK_Y + 2.18, 0]); }
  g.add(wheel);
  // bowsprit, anchor, capstan
  const bs = mesh(g, new THREE.CylinderGeometry(0.12, 0.2, 6, 12), wood, [10.6, DECK_Y + 0.9, 0]);
  bs.rotation.z = Math.PI / 2 - 0.32;
  const anc = new THREE.Group();
  const iron = std(0x2b2b2b, { metalness: 0.7, roughness: 0.5 });
  mesh(anc, new THREE.BoxGeometry(0.12, 1.1, 0.12), iron);
  mesh(anc, new THREE.TorusGeometry(0.42, 0.07, 8, 20, Math.PI), iron, [0, -0.5, 0]).rotation.z = Math.PI;
  mesh(anc, new THREE.BoxGeometry(0.7, 0.1, 0.1), iron, [0, 0.45, 0]);
  anc.position.set(6.3, 2.2, 2.25); anc.rotation.y = -0.45;
  g.add(anc);
  mesh(g, new THREE.CylinderGeometry(0.32, 0.38, 0.7, 16), wood, [-3.9, DECK_Y + 0.35, -0.4]);
  // masts, yards, sails, tops, shrouds + ratlines
  const sailMat = std(0xffffff, { map: rival ? T.sailDark : T.sail, roughness: 0.95, side: THREE.DoubleSide });
  const lines = [];
  U.shrouds = {};
  for (let mi = 0; mi < 2; mi++) {
    const mx = U.mastX[mi], top = U.mastTop[mi];
    mesh(g, new THREE.CylinderGeometry(0.16, 0.32, top - DECK_Y, 14), wood, [mx, DECK_Y + (top - DECK_Y) / 2, 0]);
    mesh(g, new THREE.CylinderGeometry(0.8, 0.65, 0.45, 18, 1, true), std(0x6b4423, { side: THREE.DoubleSide }), [mx, top - 4.2, 0]);
    mesh(g, new THREE.CylinderGeometry(0.8, 0.8, 0.08, 18), wood, [mx, top - 4.45, 0]);
    for (const [y0, y1, wdt] of [[6.8, 12.4, 7.6], [13.2, top - 4.7, 6.0]]) {
      mesh(g, new THREE.CylinderGeometry(0.1, 0.1, wdt + 1.0, 10).rotateX(Math.PI / 2), wood, [mx + 0.12, y1 + 0.12, 0]);
      if (sailsSet) {
        const geo = new THREE.PlaneGeometry(wdt, y1 - y0, 18, 14);
        const base = Float32Array.from(geo.attributes.position.array);
        geo.rotateY(Math.PI / 2);
        const s = mesh(g, geo, sailMat, [mx + 0.3, (y0 + y1) / 2, 0]);
        U.sails.push({ geo, base, wdt, h: y1 - y0 });
        mesh(g, new THREE.CylinderGeometry(0.07, 0.07, wdt + 0.4, 8).rotateX(Math.PI / 2), wood, [mx + 0.12, y0 - 0.1, 0]);
      } else {
        // furled sail bundled on the yard, with gaskets
        mesh(g, new THREE.CylinderGeometry(0.2, 0.2, wdt - 0.2, 12).rotateX(Math.PI / 2), sailMat, [mx + 0.15, y1 - 0.12, 0]);
        for (let q = -2; q <= 2; q++) mesh(g, new THREE.TorusGeometry(0.21, 0.02, 6, 12).rotateY(Math.PI / 2), std(0x8a6a40), [mx + 0.15, y1 - 0.12, q * (wdt / 5.5)], { cast: false });
      }
    }
    const fg = new THREE.PlaneGeometry(2.0, 1.1, 14, 4);
    const fbase = Float32Array.from(fg.attributes.position.array);
    mesh(g, fg, std(rival ? 0x111111 : 0xb3202c, { side: THREE.DoubleSide, roughness: 0.9 }), [mx + 1.0, top + 0.3, 0], { cast: false });
    U.flags.push({ geo: fg, base: fbase });
    for (const s of [-1, 1]) {
      const feet = [-1.0, -0.5, 0, 0.5].map((dx) => v3(mx + dx, DECK_Y + 0.67, s * 2.6));
      const tip = v3(mx, top - 4.4, s * 0.7);
      U.shrouds[`${mi}${s > 0 ? 'S' : 'P'}`] = { feet, tip };
      for (const f of feet) lines.push(f, tip);
      for (let h = 1; h < 30; h++) { const kk = h / 30; lines.push(lerpV(feet[0], tip, kk), lerpV(feet[3], tip, kk)); }
    }
  }
  lines.push(v3(3.5, 18, 0), v3(13.3, 4.9, 0), v3(-2, 20.5, 0), v3(3.5, 18, 0), v3(-2, 20.5, 0), v3(-7.9, 5.1, 0));
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lines), new THREE.LineBasicMaterial({ color: 0x2b1d12 })));
  // cannons
  for (const x of [-4.2, -1.2, 2.2]) for (const s of [-1, 1]) {
    if (!rival && s < 0 && x === -1.2) continue; // keep the port side clear for the crew
    const c = new THREE.Group();
    mesh(c, new THREE.CylinderGeometry(0.15, 0.24, 1.5, 16).rotateX(Math.PI / 2), std(0x232323, { metalness: 0.85, roughness: 0.38 }), [0, 0.5, 0]);
    mesh(c, new THREE.BoxGeometry(0.7, 0.35, 1.0), std(0x6e4220), [0, 0.2, -0.1]);
    for (const dz of [-0.4, 0.3]) for (const dx of [-0.38, 0.38]) mesh(c, new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14).rotateZ(Math.PI / 2), std(0x3e2612), [dx, 0.1, dz]);
    c.position.set(x, DECK_Y, s * 1.75);
    c.rotation.y = s > 0 ? 0 : Math.PI;
    g.add(c);
  }
  // deck clutter
  makeBarrel(g, [-3.2, DECK_Y, -1.6], 0.7);
  makeBarrel(g, [4.4, DECK_Y, 1.55], 0.7);
  if (rival) makeCrate(g, [-4.2, DECK_Y + 0.35, 1.5], 0.7);
  for (const [x, z] of [[-0.4, 1.9], [4.6, -1.5]]) for (let i = 0; i < 3; i++) mesh(g, new THREE.TorusGeometry(0.34 - i * 0.05, 0.07, 8, 22).rotateX(Math.PI / 2), std(0xffffff, { map: T.rope }), [x, DECK_Y + 0.07 + i * 0.11, z]);
  {
    // open cargo hatch: a real hole through deck + hull, raised coaming, dark shaft below
    const [gx, gz] = hatch;
    for (const [dx, dz, w, d] of [[0, -0.81, 1.74, 0.12], [0, 0.81, 1.74, 0.12], [-0.81, 0, 0.12, 1.5], [0.81, 0, 0.12, 1.5]]) mesh(g, new THREE.BoxGeometry(w, 0.16, d), wood, [gx + dx, DECK_Y + 0.08, gz + dz]);
    mesh(g, new THREE.BoxGeometry(1.5, 2.6, 1.5), new THREE.MeshBasicMaterial({ color: 0x020101, side: THREE.BackSide }), [gx, DECK_Y - 1.3, gz], { cast: false, recv: false });
    if (rival) { const lid = mesh(g, new THREE.BoxGeometry(1.5, 0.08, 1.5), wood, [gx + 1.65, DECK_Y + 0.04, gz]); lid.rotation.z = 0.04; }
    U.hatch = v3(gx, DECK_Y, gz);
  }
  return g;
}
export function animateShipCloth(ship, t, wind = 1) {
  for (const { geo, base, wdt, h } of ship.userData.sails) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1];
      const u = x / wdt + 0.5, v = y / h + 0.5;
      const b = Math.sin(Math.PI * u) * Math.sin(Math.PI * (0.12 + 0.88 * v)) * (1.05 + 0.06 * Math.sin(t * 2.6 + u * 4 + v * 2)) * wind;
      p.array[i * 3] = b;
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
      const k = (x + 1.0) / 2; // 0 at the mast (x=-1), 1 at the fly end
      p.array[i * 3 + 2] = Math.sin(t * 8 * wind + x * 3) * 0.2 * k * k * (0.4 + wind);
    }
    p.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- harbour
export function buildHarbourProps(scene) {
  const T = tex();
  const r = mulberry(7);
  const dockWood = std(0xffffff, { map: woodTex(0x9c7048, { planks: 6, seams: 2, seed: 40 }), roughness: 0.85 });
  dockWood.map.repeat.set(4, 1);
  mesh(scene, new THREE.BoxGeometry(32, 0.3, 4.6), dockWood, [-4, 1.08, 11.3]);
  for (let x = -19; x <= 11; x += 3) for (const z of [9.1, 13.5]) mesh(scene, new THREE.CylinderGeometry(0.2, 0.22, 3.4, 12), std(0x4e3420, { roughness: 0.9 }), [x, -0.3, z]);
  const quay = std(0xffffff, { map: T.stone, roughness: 0.95 });
  T.stone.repeat.set(12, 1);
  mesh(scene, new THREE.BoxGeometry(220, 2.2, 14), quay, [-10, 0.0, 20.6]);
  for (const [x, z] of [[-1.5, 9.6], [-6.5, 9.6]]) {
    mesh(scene, new THREE.CylinderGeometry(0.16, 0.2, 0.55, 12), std(0x2a2a2a, { metalness: 0.6, roughness: 0.5 }), [x, 1.5, z]);
    ropeTube(scene, [v3(x, 1.65, z), v3(x - 0.4, 1.0, z - 2.5), v3(x - 0.9, 2.5, 2.9)], 0.035);
  }
  makeBarrel(scene, [-9, 1.23, 11.5], 0.8); makeBarrel(scene, [-8.1, 1.23, 12.3], 0.8);
  makeCrate(scene, [-10.4, 1.63, 12.0], 0.8); makeCrate(scene, [-10.4, 2.33, 12.0], 0.6);
  // gangplank (rests on the dock and on the ship's waist)
  const plankMat = std(0xffffff, { map: woodTex(0xa87a4c, { planks: 4, seams: 0, seed: 41 }) });
  const A = v3(-3, 1.23, 9.4), B = v3(-3, DECK_Y + 0.1, 2.25);
  const len = A.distanceTo(B);
  const plank = mesh(scene, new THREE.BoxGeometry(1.2, 0.12, len), plankMat, [-3, (A.y + B.y) / 2, (A.z + B.z) / 2]);
  plank.rotation.x = Math.atan2(B.y - A.y, A.z - B.z);
  for (let i = 1; i < 9; i++) { const p = lerpV(A, B, i / 9); mesh(scene, new THREE.BoxGeometry(1.1, 0.05, 0.07), std(0x7a5230), [-3, p.y + 0.08, p.z]).rotation.x = plank.rotation.x; }
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 4; i++) { const p = lerpV(A, B, i / 4); mesh(scene, new THREE.CylinderGeometry(0.03, 0.03, 0.85, 6), std(0x5b3a1e), [-3 + s * 0.55, p.y + 0.45, p.z]); }
    ropeTube(scene, [v3(-3 + s * 0.55, A.y + 0.86, A.z), v3(-3 + s * 0.55, (A.y + B.y) / 2 + 0.8, (A.z + B.z) / 2), v3(-3 + s * 0.55, B.y + 0.86, B.z)], 0.022);
  }
  // town
  for (let i = 0; i < 18; i++) {
    const w = 4 + r() * 3, h = 5 + r() * 6, d = 5;
    const x = -52 + i * 6.1, z = 31 + r() * 3;
    const wall = std(0xffffff, { map: T.plaster[i % 6], roughness: 0.95 });
    mesh(scene, new THREE.BoxGeometry(w, h, d), wall, [x, h / 2 + 1.1, z]);
    const roof = mesh(scene, new THREE.ConeGeometry(w * 0.8, 2.8, 4).rotateY(Math.PI / 4), std(0xffffff, { map: T.tiles, roughness: 0.8 }), [x, h + 2.5, z]);
    roof.scale.set(1, 1, d / w);
    const winM = std(0x1d2a33, { roughness: 0.1, metalness: 0.3 });
    const frame = std(0xf4efe4);
    for (let rr = 0; rr < Math.floor(h / 2.3); rr++) for (const dx of [-w * 0.25, w * 0.25]) {
      mesh(scene, new THREE.BoxGeometry(0.82, 1.02, 0.08), frame, [x + dx, 3.2 + rr * 2.3, z - d / 2 - 0.02], { cast: false });
      mesh(scene, new THREE.BoxGeometry(0.66, 0.86, 0.1), winM, [x + dx, 3.2 + rr * 2.3, z - d / 2 - 0.04], { cast: false });
    }
    mesh(scene, new THREE.BoxGeometry(1.0, 1.9, 0.1), std(0x5a3418), [x, 2.05, z - d / 2 - 0.03], { cast: false });
    mesh(scene, new THREE.BoxGeometry(0.5, 1.6, 0.5), std(0x8a8279), [x + w * 0.3, h + 2.6, z + 0.8]);
  }
  const lh = std(0xffffff, { map: canvasTex(64, 256, (g, w, h) => { for (let y = 0; y < h; y += 64) { g.fillStyle = '#f2f0ea'; g.fillRect(0, y, w, 32); g.fillStyle = '#b3202c'; g.fillRect(0, y + 32, w, 32); } }) });
  mesh(scene, new THREE.CylinderGeometry(1.4, 2.2, 15, 24), lh, [-66, 8.6, 18]);
  mesh(scene, new THREE.ConeGeometry(1.9, 2.1, 20), std(0x222222), [-66, 17.6, 18]);
  mesh(scene, new THREE.CylinderGeometry(1.25, 1.25, 1.4, 20), new THREE.MeshStandardMaterial({ color: 0xfff2c0, emissive: 0xffe08a, emissiveIntensity: 1.2 }), [-66, 16.0, 18]);
  const grass = std(0xffffff, { map: T.grass, roughness: 1 });
  T.grass.repeat.set(6, 6);
  for (let i = 0; i < 8; i++) { const hill = mesh(scene, new THREE.SphereGeometry(40 + r() * 25, 32, 16), grass, [-140 + i * 42, -6, 78 + r() * 25], { cast: false }); hill.scale.y = 0.42; }
  const leaf = std(0x2f6a32, { roughness: 0.9 }), trunk = std(0x5a3a22);
  for (let i = 0; i < 40; i++) {
    const x = -80 + r() * 160, z = 40 + r() * 18, s = 0.8 + r() * 0.6;
    mesh(scene, new THREE.CylinderGeometry(0.15 * s, 0.2 * s, 1.6 * s, 8), trunk, [x, 2.2 + 0.8 * s, z]);
    mesh(scene, sph(1.4 * s, 1, 1.25, 1, 12, 10), leaf, [x, 2.2 + 2.6 * s, z]);
  }
  // moored rowboat
  const rb = new THREE.Group();
  const rbGeo = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  rbGeo.scale(1.8, 0.5, 0.7);
  mesh(rb, rbGeo, std(0x3e6a8a, { side: THREE.DoubleSide }));
  rb.position.set(-12, 0.2, 7.4);
  scene.add(rb);
  return { plankA: A, plankB: B };
}

// ---------------------------------------------------------------- hold (interior of the hero ship, local coords: floor y=0, ceiling y=4)
export function buildHold() {
  const T = tex();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030202);
  scene.fog = new THREE.Fog(0x140b06, 5, 16);
  scene.add(new THREE.AmbientLight(0x5a3a22, 0.55));
  scene.add(new THREE.HemisphereLight(0xffc888, 0x140a04, 0.35));
  const wallM = std(0xffffff, { map: T.holdWall, roughness: 0.85 });
  T.holdWall.repeat.set(5, 1.5);
  const floorM = std(0xffffff, { map: T.holdFloor, roughness: 0.8 });
  T.holdFloor.repeat.set(4, 1.5);
  const beamM = std(0xffffff, { map: T.darkWood, roughness: 0.8 });
  mesh(scene, new THREE.BoxGeometry(14.4, 0.2, 5.4), floorM, [0, -0.1, 0], { cast: false });
  for (const s of [-1, 1]) {
    mesh(scene, new THREE.BoxGeometry(14.4, 4.4, 0.2), wallM, [0, 2, s * 2.7], { cast: false });
    for (let x = -6.6; x <= 6.6; x += 1.2) {
      if (s < 0 && Math.abs(x + 5.2) < 0.5) continue;
      mesh(scene, new THREE.BoxGeometry(0.24, 4.2, 0.26), beamM, [x, 2, s * 2.5]);
    }
  }
  for (const s of [-1, 1]) mesh(scene, new THREE.BoxGeometry(0.2, 4.4, 5.4), wallM, [s * 7.1, 2, 0], { cast: false });
  // ceiling (= underside of the deck) with the grate opening at x 1.25..2.75, z -0.15..1.35
  const ceil = (x0, x1, z0, z1) => mesh(scene, new THREE.BoxGeometry(x1 - x0, 0.2, z1 - z0), wallM, [(x0 + x1) / 2, 4.1, (z0 + z1) / 2], { cast: false });
  ceil(-7.1, 1.25, -2.7, 2.7); ceil(2.75, 7.1, -2.7, 2.7); ceil(1.25, 2.75, -2.7, -0.15); ceil(1.25, 2.75, 1.35, 2.7);
  // open hatch: coaming walls rising to the deck, bright sky beyond
  for (const [dx, dz, w, d] of [[0, -0.8, 1.6, 0.1], [0, 0.8, 1.6, 0.1], [-0.8, 0, 0.1, 1.5], [0.8, 0, 0.1, 1.5]]) mesh(scene, new THREE.BoxGeometry(w, 0.7, d), wallM, [2.0 + dx, 4.55, 0.6 + dz], { cast: false });
  const skyHole = mesh(scene, new THREE.PlaneGeometry(1.6, 1.6).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 1.25, 1.4), fog: false }), [2.0, 4.85, 0.6], { cast: false, recv: false });
  noOcclude(skyHole);
  for (let x = -6.5; x <= 6.5; x += 1.6) if (x < 1.2 || x > 2.8) mesh(scene, new THREE.BoxGeometry(0.3, 0.3, 5.4), beamM, [x, 3.85, 0]);
  // pillars + ladder
  for (const x of [-4.1, 0.9]) mesh(scene, new THREE.BoxGeometry(0.26, 4, 0.26), beamM, [x, 2, -0.35]);
  for (const s of [-1, 1]) { const rail = mesh(scene, new THREE.BoxGeometry(0.08, 4.4, 0.1), beamM, [3.5 + s * 0.35, 2.0, 1.95]); rail.rotation.z = 0.32; }
  for (let i = 0; i < 9; i++) mesh(scene, new THREE.BoxGeometry(0.7, 0.05, 0.16), beamM, [3.0 + i * 0.145, 0.25 + i * 0.44, 1.95]);
  // stores: barrels along the port wall, porthole barrel, biscuit crate, step crate, sacks, cheese, hanging meat
  const S = { barrels: {} };
  for (const x of [2.6, 1.35, -3.7, -5.2]) S.barrels[x] = makeBarrel(scene, [x, 0, -1.75]);
  makeBarrel(scene, [5.6, 0, -1.75]); makeBarrel(scene, [5.6, 1.2, -1.75], 0.85);
  makeBarrel(scene, [4.4, 0, -1.8], 0.9);
  makeCrate(scene, [1.95, 0.3, -1.05], 0.6);
  const bc = makeCrate(scene, [-0.4, 0.3, -1.0], 0.9, true);
  const bisc = std(0xd8a85e, { roughness: 0.95, map: noiseTex(0xd8a85e, 0.2, 4, 64) });
  const rb = mulberry(5);
  for (let i = 0; i < 26; i++) { const b = mesh(scene, new THREE.CylinderGeometry(0.075, 0.075, 0.03, 6), bisc, [-0.4 + (rb() - 0.5) * 0.7, 0.16 + rb() * 0.28, -1.0 + (rb() - 0.5) * 0.45]); b.rotation.set(rb() * 0.6, rb() * 3, rb() * 0.6); }
  for (let i = 0; i < 10; i++) mesh(scene, new THREE.CylinderGeometry(0.05, 0.05, 0.02, 6), bisc, [-0.6 + rb() * 1.4, 0.012, -0.4 + rb() * 0.5], { cast: false }).rotation.y = rb() * 3;
  const sackM = std(0xffffff, { map: T.sack, roughness: 1 });
  const sackGeo = (r) => { const g = new THREE.SphereGeometry(r, 18, 14); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y < 0 ? y * 0.75 : y * 1.1); p.setX(i, p.getX(i) * (1 + 0.06 * Math.sin(i))); } g.computeVertexNormals(); return g; };
  for (const [x, y, z, r0] of [[-2.0, 0.32, -1.35, 0.45], [-2.85, 0.32, -1.4, 0.45], [-2.4, 0.78, -1.45, 0.4], [-1.35, 0.28, -1.85, 0.36]]) { const sk = mesh(scene, sackGeo(r0), sackM, [x, y, z]); mesh(sk, new THREE.ConeGeometry(0.1, 0.18, 8), sackM, [0, r0 * 1.05, 0]); }
  for (let i = 0; i < 3; i++) mesh(scene, new THREE.CylinderGeometry(0.32, 0.32, 0.16, 24), std(0xe8c35a, { roughness: 0.6 }), [4.4, 1.16 + i * 0.17, -1.8]);
  S.hams = [];
  const ham = std(0x9a3b2b, { roughness: 0.55 });
  for (const z of [-0.6, -0.15, 0.3]) {
    const pv = new THREE.Group();
    pv.position.set(-0.1, 3.7, z);
    scene.add(pv);
    ropeTube(pv, [v3(0, 0, 0), v3(0, -0.4, 0)], 0.012);
    const hm = mesh(pv, sph(0.18, 1, 1.5, 0.9), ham, [0, -0.66, 0]);
    mesh(hm, new THREE.CylinderGeometry(0.04, 0.05, 0.18, 8), std(0xeadfc8), [0, 0.3, 0]);
    S.hams.push(pv);
  }
  // rope coil on the floor
  for (let i = 0; i < 3; i++) mesh(scene, new THREE.TorusGeometry(0.36 - i * 0.05, 0.07, 8, 26).rotateX(Math.PI / 2), std(0xffffff, { map: T.rope }), [-1.0, 0.07 + i * 0.12, 0.35]);
  // spar with the hanging grain sack (rope gets chewed through)
  mesh(scene, new THREE.CylinderGeometry(0.1, 0.1, 2.6, 12).rotateZ(Math.PI / 2), beamM, [-2.2, 3.05, 0.9]);
  for (const x of [-3.3, -1.1]) ropeTube(scene, [v3(x, 3.05, 0.9), v3(x, 3.75, 0.9)], 0.025);
  S.sack = new THREE.Group();
  const sk = mesh(S.sack, sackGeo(0.36), sackM, [0, 0.33, 0]);
  mesh(sk, new THREE.ConeGeometry(0.09, 0.18, 8), sackM, [0, 0.4, 0]);
  scene.add(S.sack);
  S.ropeUpper = null; S.ropeLower = null;
  S.spill = mesh(scene, new THREE.ConeGeometry(0.55, 0.18, 24), std(0xd9c27a, { roughness: 1 }), [-2.2, 0.09, 0.9], { cast: false });
  // hammocks (one holds the sick sailor)
  const hamTex = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#e4d6b6'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(110,85,50,0.55)'; g.lineWidth = 2; for (let x = 0; x < w; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } });
  S.hammocks = [];
  for (const [x, z] of [[-3.9, 1.75], [-0.6, 1.85], [5.2, 1.6]]) {
    const pv = new THREE.Group();
    pv.position.set(x, 3.6, z);
    scene.add(pv);
    const geo = new THREE.PlaneGeometry(2.4, 0.95, 24, 4);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 2.4 + 0.5, w2 = p.getY(i) / 0.95; p.setZ(i, -Math.sin(Math.PI * u) * 0.55 - (1 - w2 * w2) * 0.15 * Math.sin(Math.PI * u)); }
    geo.rotateX(Math.PI / 2);
    geo.computeVertexNormals();
    mesh(pv, geo, std(0xffffff, { map: hamTex, side: THREE.DoubleSide, roughness: 0.95 }), [0, -1.2, 0]);
    ropeTube(pv, [v3(-1.2, -1.2, 0), v3(-1.6, 0.25, 0)], 0.018);
    ropeTube(pv, [v3(1.2, -1.2, 0), v3(1.6, 0.25, 0)], 0.018);
    S.hammocks.push(pv);
  }
  // lanterns on hooks (swing with the ship's roll)
  S.lanterns = [];
  for (const [x, z, shadow] of [[0.6, 0.2, false], [-2.6, 0.1, true], [-5.4, 0.3, false], [3.6, -0.3, false]]) {
    const pv = new THREE.Group();
    pv.position.set(x, 4.0, z);
    scene.add(pv);
    ropeTube(pv, [v3(0, 0, 0), v3(0, -0.42, 0)], 0.012, std(0x222222, { metalness: 0.6 }));
    lantern(pv, [0, -0.72, 0]);
    const l = new THREE.PointLight(0xffa24a, 6.5, 9, 1.4);
    l.position.set(0, -0.72, 0);
    if (shadow) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.002; l.shadow.radius = 4; }
    pv.add(l);
    S.lanterns.push({ pv, l });
  }
  // daylight shaft through the grate
  const spot = new THREE.SpotLight(0xfff0d0, 120, 9, 0.42, 0.7, 1.2);
  spot.position.set(2.2, 6.5, 0.8);
  spot.target.position.set(1.5, 0, 0.3);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.0015;
  scene.add(spot, spot.target);
  const rayTex = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,235,190,0.42)'); gr.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const rayMat = new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  // light shafts fade out as the camera gets close (a real beam is only visible with depth of dusty air behind it)
  rayMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFadeZ;').replace('#include <project_vertex>', '#include <project_vertex>\nvFadeZ = -mvPosition.z;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFadeZ;').replace('#include <opaque_fragment>', 'outgoingLight *= smoothstep(0.6, 2.2, vFadeZ);\n#include <opaque_fragment>');
  };
  const shaft = mesh(scene, new THREE.CylinderGeometry(0.75, 1.3, 4.0, 24, 1, true), rayMat, [1.85, 2.0, 0.5], { cast: false, recv: false });
  shaft.rotation.z = 0.16;
  noOcclude(shaft);
  for (const [x, z, rz] of [[-0.9, -0.8, 0.25], [-2.0, 0.2, 0.3], [-3.4, -0.6, 0.22], [-4.6, 0.6, 0.28]]) {
    const r1 = mesh(scene, new THREE.PlaneGeometry(0.35, 4.2), rayMat, [x, 2.0, z], { cast: false, recv: false });
    r1.rotation.set(0, 0.6, rz);
    noOcclude(r1);
  }
  // porthole (bright daylight) above the barrel at x=-5.2
  const port = new THREE.Group();
  mesh(port, new THREE.TorusGeometry(0.42, 0.08, 14, 36), std(0xc9a033, { metalness: 0.9, roughness: 0.3 }));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; mesh(port, new THREE.SphereGeometry(0.03, 8, 6), std(0xa8861f, { metalness: 0.9, roughness: 0.3 }), [Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.06]); }
  mesh(port, new THREE.CircleGeometry(0.4, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 3.4, 3.6), fog: false }), [0, 0, -0.01], { cast: false });
  port.position.set(-5.2, 2.2, -2.58);
  scene.add(port);
  const pglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(210,235,255,0.8)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  pglow.scale.set(2.0, 2.0, 1);
  pglow.position.set(-5.2, 2.2, -2.45);
  noOcclude(pglow);
  scene.add(pglow);
  // rat holes
  for (const [x, z, ry] of [[-7.0, 0.6, Math.PI / 2], [7.0, -0.5, -Math.PI / 2]]) {
    const h = mesh(scene, new THREE.CircleGeometry(0.2, 20, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x000000 }), [x, 0.001, z], { cast: false });
    h.rotation.y = ry;
  }
  // chalk tally on the front of the porthole barrel (drawn per frame)
  const tc = document.createElement('canvas');
  tc.width = 512; tc.height = 256;
  const tt = new THREE.CanvasTexture(tc);
  tt.colorSpace = THREE.SRGBColorSpace;
  noOcclude(mesh(scene, new THREE.CylinderGeometry(0.497, 0.497, 0.4, 24, 1, true, -0.75, 1.5), new THREE.MeshStandardMaterial({ map: tt, transparent: true, roughness: 1, depthWrite: false }), [-5.2, 0.62, -1.75], { cast: false, recv: false }));
  S.tally = { canvas: tc, tex: tt, n: -1 };
  // dust
  const N = 700, dpos = new Float32Array(N * 3), rd = mulberry(3);
  for (let i = 0; i < N; i++) { dpos[i * 3] = -7 + rd() * 14; dpos[i * 3 + 1] = rd() * 4; dpos[i * 3 + 2] = -2.4 + rd() * 4.8; }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  S.dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.03, color: 0xffd9a0, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, map: glowTex('rgba(255,255,255,1)') }));
  S.dustBase = Float32Array.from(dpos);
  noOcclude(S.dust);
  scene.add(S.dust);
  // puff particles (landing dust, grain spill) and fleas
  const mkPts = (n, size, color, opacity = 0.8) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const p = new THREE.Points(geo, new THREE.PointsMaterial({ size, color, transparent: true, opacity, depthWrite: false, map: glowTex('rgba(255,255,255,1)') })); noOcclude(p); scene.add(p); return p; };
  S.puff = mkPts(160, 0.09, 0xcdb48a, 0.55);
  S.grain = mkPts(120, 0.035, 0xe6cf86, 1);
  S.fleas = mkPts(60, 0.022, 0x1a1008, 1);
  return { scene, S };
}

export function drawTally(S, count) {
  if (S.tally.n === count) return;
  S.tally.n = count;
  const g = S.tally.canvas.getContext('2d');
  g.clearRect(0, 0, 512, 256);
  g.strokeStyle = 'rgba(240,236,225,0.9)'; g.lineWidth = 6; g.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const grp = Math.floor(i / 5), k = i % 5;
    const gx = 20 + (grp % 6) * 80, gy = 30 + Math.floor(grp / 6) * 110;
    g.beginPath();
    if (k < 4) { g.moveTo(gx + k * 14, gy); g.lineTo(gx + k * 14 + 2, gy + 70); }
    else { g.moveTo(gx - 8, gy + 55); g.lineTo(gx + 54, gy + 12); }
    g.stroke();
  }
  S.tally.tex.needsUpdate = true;
}

// ratline rung h (1..29) of a shroud: centre point and half-width (ship-local)
export function rung(shroud, h) {
  const k = h / 30;
  const a = lerpV(shroud.feet[0], shroud.tip, k), b = lerpV(shroud.feet[3], shroud.tip, k);
  return { c: a.clone().add(b).multiplyScalar(0.5), a, b };
}
