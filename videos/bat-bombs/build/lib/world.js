// "Bat Bombs": one continuous New Mexico airbase at golden hour, 1943.
// Real-looking world (PBR, sky, sun shadows, haze) + flat 2D puppets (lib/puppet.js).
// Everything is a pure function of t. Camera keys live here; main.js smooths them.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { v3, lerp, clamp01, smooth, smoother, ramp, mulberry, hermite, canvasTex, woodTex, noiseTex, std, mesh, noOcclude, G } from './core.js';
import { makePerson, makeHeroBat, makeBatCloud, exprAt, poseAt } from './puppet.js';

// ---------------------------------------------------------------- layout (metres; +z = south toward the village and cliffs)
export const JOIN = 8.3;                         // hidden join: into the dentist's head mirror (white glint)
const SUN = v3(-0.74, 0.2, 0.64).normalize();    // low western sun
const HB0 = v3(-3.2, 1.33, 4.62);                // hero bat in the hangar rack (frame 0)
const HW = v3(-9.0, 6.12, 34.0);                 // hero bat on the wire (last frame)
const G1 = v3(-1.0, 0, 3.0), D1 = v3(-4.7, 0, 5.75);
const G2 = v3(-14, 0, 46), D2 = v3(-11.6, 0, 45.4);
const G3 = v3(-19.2, 0, 35.6), D3 = v3(-16.4, 0, 37.4);
const TANK = v3(-24, 6.4, 28);                   // fuel tank centre (elevated)
const CAVE = v3(10, 8, 147);
const HOUSES = [v3(-8, 0, 64), v3(7, 0, 68), v3(20, 0, 61)];
const VENT = HOUSES.map((h) => v3(h.x, 3.5, h.z + 3.05));
const TRAY = v3(-6.0, 0.0, 16.9);
const A0 = v3(-2.4, 0, 8.6), A1 = v3(-5.5, 0, 16.0);
const BOOM = 40.05;
const FLASH = 45.75;
const FLASHPOS = v3(-2600, 60, 900);
// bomber: straight and level heading +x, drops the case at RELEASE
const RELEASE = 21.5, BSPD = 12, BY = 58, BZ = 63, BX0 = 18;
const bomberAt = (t) => v3(BX0 + BSPD * (t - RELEASE), BY + Math.sin(t * 0.9) * 0.25, BZ);
const CHUTE = 22.9, OPEN = 23.9;
const heroSeat = TRAY.clone().add(v3(0.05, 0.34, 0.05));
const heroHang = TANK.clone().add(v3(0.15, -2.36, 1.25));
const bez = (a, m, b, s) => { const u = 1 - s; return a.clone().multiplyScalar(u * u).add(m.clone().multiplyScalar(2 * u * s)).add(b.clone().multiplyScalar(s * s)); };
const escC = (t) => bez(heroSeat, v3(-12, 6.5, 24), heroHang, smooth(ramp(t, 34.55, 36.9)));

// the case: free fall from the bay, then a parachute (velocity relaxes to a slow descent)
function caseState(t) {
  const p0 = bomberAt(RELEASE).add(v3(0, -0.45, 0));
  if (t <= RELEASE) return { pos: bomberAt(t).add(v3(0, -0.45, 0)), pitch: 0, chute: 0 };
  const s = t - RELEASE, sc = CHUTE - RELEASE;
  if (t <= CHUTE) return { pos: v3(p0.x + BSPD * s, p0.y - 0.5 * G * s * s, p0.z), pitch: smooth(s / 1.4) * 0.35, chute: 0 };
  const pc = v3(p0.x + BSPD * sc, p0.y - 0.5 * G * sc * sc, p0.z);
  const vy0 = -G * sc, vt = -4, tau = 0.35, u = t - CHUTE;
  const k = 1 - Math.exp(-u / tau);
  const y = pc.y + vt * u + (vy0 - vt) * tau * k;
  const x = pc.x + BSPD * tau * k;
  return { pos: v3(x, y, pc.z), pitch: 0.35 + smooth(u / 0.6) * (Math.PI / 2 - 0.35), chute: smooth(u / 0.25) };
}

// ---------------------------------------------------------------- textures
function sandTex() {
  const r = mulberry(5);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#c99a62'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '120,80,45' : '235,200,150'},${0.05 + r() * 0.07})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 80, 10 + r() * 40, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,240,210,${0.15 * r()})` : `rgba(70,45,25,${0.18 * r()})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
  }, { repeat: [260, 260] });
}
function concreteTex() {
  const r = mulberry(9);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#b7ab98'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(0,0,0,${0.06 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); }
    for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(60,50,40,${0.04 + r() * 0.06})`; g.beginPath(); g.ellipse(r() * w, r() * h, 15 + r() * 60, 10 + r() * 30, r() * 3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(40,35,30,0.45)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h);
  }, { repeat: [16, 8] });
}
function corrugatedTex(color = '#8d9396') {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, 'rgba(255,255,255,0.18)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.2)'); gr.addColorStop(1, 'rgba(255,255,255,0.18)'); g.fillStyle = gr; g.fillRect(x, 0, 16, h); }
    const r = mulberry(4);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(110,60,30,${0.05 + r() * 0.1})`; g.fillRect(r() * w, r() * h, 3 + r() * 10, 10 + r() * 40); }
  }, { repeat: [10, 4] });
}
function shojiTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f1e6cf'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#4a3220'; g.lineWidth = 7;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo((i * w) / 4, 0); g.lineTo((i * w) / 4, h); g.stroke(); }
    for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(0, (i * h) / 6); g.lineTo(w, (i * h) / 6); g.stroke(); }
    g.lineWidth = 16; g.strokeRect(0, 0, w, h);
  }, { repeat: [2, 1] });
}
function tileTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#4b5156'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 22) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y, w, 5); for (let x = (y / 22) % 2 ? 0 : 16; x < w; x += 32) { g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x, y + 5, 12, 17); } }
  }, { repeat: [3, 3] });
}
function strataTex() {
  const r = mulberry(12);
  return canvasTex(64, 1024, (g, w, h) => {
    let y = 0;
    while (y < h) { const b = 8 + r() * 40; const c = [[178, 96, 58], [196, 126, 78], [150, 80, 52], [210, 150, 98], [165, 104, 70]][Math.floor(r() * 5)]; g.fillStyle = `rgb(${c})`; g.fillRect(0, y, w, b); y += b; }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${0.1 * r()})`; g.fillRect(r() * w, r() * h, 2, 2 + r() * 6); }
  }, { repeat: [40, 1] });
}
function flagTex(text, bg = '#e8e0cc', fg = '#222', w = 512, h = 128, font = 'bold 72px sans-serif') {
  return canvasTex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4); });
}
function starTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#1b2a5a'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 46 : 112; g.lineTo(128 + Math.cos(a) * rr, 128 + Math.sin(a) * rr); }
    g.fill();
  });
}

// noise for the terrain / cliffs
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v); }
function fbm(x, y, o = 4) { let a = 0, f = 1, s = 0.5; for (let i = 0; i < o; i++) { a += vnoise(x * f, y * f) * s; f *= 2; s *= 0.5; } return a; }

// ---------------------------------------------------------------- fire + smoke
function flameMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, amp: { value: 1 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float time; uniform float amp; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),u.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x), u.y); }
      float fb(vec2 p){ float a = 0.0, s = 0.5; for(int i=0;i<4;i++){ a += n(p)*s; p *= 2.1; s *= 0.5; } return a; }
      void main(){ vec2 uv = vUv; float y = uv.y;
        float q = fb(vec2(uv.x*3.0, uv.y*2.5 - time*2.2));
        float w = 1.0 - abs(uv.x - 0.5) * 2.0;
        float f = smoothstep(0.0, 0.65, w * (1.15 - y) * 1.4 + q * 0.9 - 0.55 - y * 0.25);
        vec3 col = mix(vec3(1.0,0.25,0.03), vec3(1.0,0.82,0.35), f);
        gl_FragColor = vec4(col * f * 2.2 * amp, 1.0); }`,
  });
}
function softTex() {
  return canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
function makeSmoke(n, fiery = false) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('size', new THREE.BufferAttribute(new Float32Array(n), 1));
  geo.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(n), 1));
  geo.setAttribute('shade', new THREE.BufferAttribute(new Float32Array(n), 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: softTex() }, scale: { value: 1000 } },
    transparent: true, depthWrite: false,
    vertexShader: `attribute float size; attribute float alpha; attribute float shade; attribute vec3 color; varying float vA; varying float vS; varying vec3 vC; uniform float scale;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(2000.0, size * scale / max(0.1,-mv.z)); vA = alpha; vS = shade; vC = color; }`,
    fragmentShader: `uniform sampler2D map; varying float vA; varying float vS; varying vec3 vC;
      void main(){ float a = texture2D(map, gl_PointCoord).a * vA; if (a < 0.01) discard; vec3 c = ${fiery ? 'vC' : 'mix(vec3(0.07,0.065,0.06), vec3(0.42,0.36,0.32), vS)'}; gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.renderOrder = 5;
  noOcclude(pts);
  return { pts, geo, mat, n };
}

// ---------------------------------------------------------------- build
export function buildWorld(renderer, EVENTS, LINES) {
  const scene = new THREE.Scene();
  const fogCol = new THREE.Color(0xe9c39a);
  scene.fog = new THREE.FogExp2(fogCol, 0.0021);

  // sky + sun
  const sky = new Sky();
  sky.scale.setScalar(9000);
  const su = sky.material.uniforms;
  su.turbidity.value = 7; su.rayleigh.value = 2.4; su.mieCoefficient.value = 0.006; su.mieDirectionalG.value = 0.82;
  su.sunPosition.value.copy(SUN).multiplyScalar(1000);
  noOcclude(sky);
  scene.add(sky);
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene(); const sky2 = new Sky(); sky2.scale.setScalar(9000); Object.assign(sky2.material.uniforms.sunPosition.value, SUN.clone().multiplyScalar(1000)); for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG']) sky2.material.uniforms[k].value = su[k].value; envScene.add(sky2);
  scene.environment = pm.fromScene(envScene, 0.04).texture;
  scene.environmentIntensity = 0.55;

  const sun = new THREE.DirectionalLight(0xffc48a, 3.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0x9fb8d8, 0x7a5434, 0.55);
  scene.add(hemi);

  // ---------------- terrain
  const tg = new THREE.PlaneGeometry(3000, 3000, 220, 220);
  tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), z = tp.getZ(i);
    const d = Math.max(0, Math.hypot(x * 0.8, (z - 40) * 0.7) - 90);
    tp.setY(i, (fbm(x * 0.01, z * 0.01) - 0.5) * Math.min(1, d / 120) * 26 - 0.02);
  }
  tg.computeVertexNormals();
  const sand = sandTex();
  const ground = mesh(scene, tg, std(0xffffff, { map: sand, roughness: 0.96 }), [0, 0, 0], { cast: false });
  ground.name = 'ground';
  // concrete apron + hangar floor, runway
  const apron = mesh(scene, new THREE.PlaneGeometry(56, 46), std(0xffffff, { map: concreteTex(), roughness: 0.9 }), [-6, 0.01, 12], { cast: false });
  apron.rotation.x = -Math.PI / 2;
  const runway = mesh(scene, new THREE.PlaneGeometry(30, 600), std(0x55504a, { roughness: 0.95 }), [70, 0.012, 0], { cast: false });
  runway.rotation.x = -Math.PI / 2;
  // scrub + rocks
  const r = mulberry(21);
  const bushG = new THREE.IcosahedronGeometry(0.5, 1);
  const bush = new THREE.InstancedMesh(bushG, std(0x6d7440, { roughness: 1 }), 700);
  const rockG = new THREE.DodecahedronGeometry(0.6, 0);
  const rocks = new THREE.InstancedMesh(rockG, std(0x9c7350, { roughness: 1 }), 260);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = v3();
  let nb = 0, nr = 0;
  while (nb < 700 || nr < 260) {
    const x = (r() - 0.5) * 360, z = -80 + r() * 230;
    if (Math.abs(x + 6) < 34 && z > -18 && z < 40) continue; // keep the base clear
    if (HOUSES.some((h) => Math.hypot(x - h.x, z - h.z) < 6)) continue;
    const d = Math.max(0, Math.hypot(x * 0.8, (z - 40) * 0.7) - 90);
    const y = (fbm(x * 0.01, z * 0.01) - 0.5) * Math.min(1, d / 120) * 26;
    q.setFromEuler(new THREE.Euler(0, r() * 6, 0));
    if (nb < 700) { const s = 0.5 + r() * 1.1; sc.set(s * 1.3, s * 0.7, s * 1.2); m4.compose(v3(x, y + s * 0.2, z), q, sc); bush.setMatrixAt(nb++, m4); }
    else if (nr < 260) { const s = 0.3 + r() * 1.4; sc.set(s, s * 0.6, s * 0.9); m4.compose(v3(x, y + s * 0.1, z), q, sc); rocks.setMatrixAt(nr++, m4); }
  }
  bush.castShadow = rocks.castShadow = true; bush.receiveShadow = rocks.receiveShadow = true;
  scene.add(bush, rocks);

  // ---------------- cliffs with the cave
  const cg = new THREE.PlaneGeometry(520, 70, 260, 60);
  const cp = cg.attributes.position;
  const cols = [];
  for (let i = 0; i < cp.count; i++) {
    const lx = cp.getX(i), y = cp.getY(i) + 35; // 0..70
    const x = -lx; // the plane is turned to face the base, so local x runs along world -x
    let d = (fbm(x * 0.03, y * 0.05) - 0.5) * 14 + Math.sin(x * 0.02) * 10; // depth INTO the cliff (world +z)
    const top = 40 + (fbm(x * 0.02, 3) - 0.5) * 16;
    const yy = Math.min(y, top + (y - top) * 0.15);
    if (y > top) d += (y - top) * 1.6; // mesa top rolls back
    // the cave: an arch recess around CAVE
    const ex = (x - CAVE.x) / 9, ey = (yy - (CAVE.y + 2)) / 7.5;
    const e = ex * ex + ey * ey * (ey < 0 ? 4 : 1);
    let dark = 1;
    if (e < 1) { d += (1 - e) * 16; dark = 0.06 + e * 0.45; }
    else if (e < 1.6) dark = 0.55 + (e - 1) * 0.75;
    cp.setXYZ(i, lx, yy, -d);
    cols.push(dark, dark, dark);
  }
  cg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  cg.computeVertexNormals();
  const cliff = mesh(scene, cg, std(0xffffff, { map: strataTex(), vertexColors: true, roughness: 0.95 }), [0, -2, 152], { cast: false });
  cliff.rotation.y = Math.PI; // face north toward the base
  cliff.name = 'cliff';
  cliff.userData.noOcclude = true;

  // ---------------- the hangar (quonset, open to the south)
  const hangar = new THREE.Group(); hangar.name = 'hangar'; scene.add(hangar);
  const corr = corrugatedTex();
  const shell = new THREE.CylinderGeometry(12, 12, 23, 48, 1, true, -Math.PI / 2, Math.PI);
  shell.rotateX(Math.PI / 2); shell.scale(1, 0.78, 1);
  const hm = mesh(hangar, shell, std(0xffffff, { map: corr, metalness: 0.55, roughness: 0.55, side: THREE.DoubleSide }), [0, 0, -2.5]);
  hm.name = 'hangarShell';
  const roofFire = v3(-4, 9.0, -6);
  // back wall + front gable with a big door
  const back = new THREE.Shape(); back.absarc(0, 0, 12, 0, Math.PI, false);
  const bw = new THREE.ShapeGeometry(back, 32); bw.scale(1, 0.78, 1);
  mesh(hangar, bw, std(0x7d8386, { map: corr, metalness: 0.4, roughness: 0.6, side: THREE.DoubleSide }), [0, 0, -14]);
  const front = new THREE.Shape(); front.absarc(0, 0, 12, 0, Math.PI, false);
  const hole = new THREE.Path(); hole.moveTo(-9, 0); hole.lineTo(9, 0); hole.lineTo(9, 6.6); hole.lineTo(-9, 6.6); hole.lineTo(-9, 0); front.holes.push(hole);
  const fw = new THREE.ShapeGeometry(front, 32); fw.scale(1, 0.78, 1);
  mesh(hangar, fw, std(0x7d8386, { map: corr, metalness: 0.4, roughness: 0.6, side: THREE.DoubleSide }), [0, 0, 9]);
  // sliding doors pushed open
  for (const sd of [-1, 1]) mesh(hangar, new THREE.BoxGeometry(5, 6.6, 0.15), std(0x6f7a7c, { map: corr, metalness: 0.4, roughness: 0.6 }), [sd * 11.2, 3.3, 9.25]);
  // painted number
  const num = mesh(hangar, new THREE.PlaneGeometry(4, 1.2), new THREE.MeshStandardMaterial({ map: flagTex('X-RAY  3', 'rgba(0,0,0,0)', '#efe8d6', 512, 128, 'bold 80px sans-serif'), transparent: true, roughness: 0.8 }), [0, 7.4, 9.03], { cast: false });
  num.userData.noOcclude = true;
  const floor = mesh(hangar, new THREE.PlaneGeometry(24, 23), std(0xffffff, { map: concreteTex(), roughness: 0.85 }), [0, 0.015, -2.5], { cast: false });
  floor.rotation.x = -Math.PI / 2;
  // trusses + lamps
  for (let z = -12; z <= 7; z += 4.5) {
    const ring = new THREE.TorusGeometry(11.8, 0.09, 6, 40, Math.PI); ring.scale(1, 0.78, 1);
    mesh(hangar, ring, std(0x3b3f42, { metalness: 0.6, roughness: 0.5 }), [0, 0, z]);
  }
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0xffc37a, emissiveIntensity: 2.2 });
  for (const [x, z] of [[-3.5, 3.5], [3.5, 3.5], [-3.5, -4], [3.5, -4]]) {
    mesh(hangar, new THREE.CylinderGeometry(0.02, 0.02, 2.6), std(0x222222), [x, 7.7, z], { cast: false });
    const shade = mesh(hangar, new THREE.ConeGeometry(0.45, 0.35, 20, 1, true), std(0x2f4a3a, { side: THREE.DoubleSide, metalness: 0.3 }), [x, 6.3, z], { cast: false });
    shade.userData.noOcclude = true;
    mesh(hangar, new THREE.SphereGeometry(0.13, 12, 8), lampMat, [x, 6.2, z], { cast: false });
    const pl = new THREE.PointLight(0xffb870, 14, 14, 1.6); pl.position.set(x, 6.0, z); hangar.add(pl);
  }
  // cold light from the ice chest
  const icebox = new THREE.Group(); hangar.add(icebox); icebox.position.set(-8.5, 0, -1.5);
  mesh(icebox, new THREE.BoxGeometry(2.6, 2.2, 1.6), std(0xdfe6e8, { roughness: 0.4, metalness: 0.2 }), [0, 1.1, 0]);
  mesh(icebox, new THREE.BoxGeometry(2.4, 0.12, 0.05), std(0x666), [0, 1.6, 0.82]);
  mesh(icebox, new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshStandardMaterial({ map: flagTex('ICE - KEEP CLOSED', '#2b4e7a', '#fff', 512, 128, 'bold 50px sans-serif') }), [0, 1.9, 0.81], { cast: false });
  const coldL = new THREE.PointLight(0x9cc8ff, 9, 9, 1.5); coldL.position.set(-6.5, 2.2, 2.5); hangar.add(coldL);
  // the work tables with the bat racks (bats are a Points cloud)
  const wood = woodTex('#7a5634', { planks: 5, seed: 3 });
  const woodM = std(0xffffff, { map: wood, roughness: 0.8 });
  const RACKS = [];
  for (const [tz, xs] of [[4.6, [-5.0, -3.2, -1.95]], [2.3, [-5.6, -3.8, -2.0]]]) {
    mesh(hangar, new THREE.BoxGeometry(5.4, 0.08, 1.0), woodM, [-3.6, 0.9, tz]);
    for (const lx of [-6.1, -1.1]) for (const lz of [-0.4, 0.4]) mesh(hangar, new THREE.BoxGeometry(0.08, 0.9, 0.08), woodM, [lx, 0.45, tz + lz]);
    for (const x of xs) {
      const w = x === -1.95 ? 1.0 : 1.4;
      for (const sd of [-1, 1]) mesh(hangar, new THREE.BoxGeometry(0.05, 1.0, 0.05), woodM, [x + sd * w / 2, 1.4, tz]);
      for (const by of [1.15, 1.45, 1.75]) mesh(hangar, new THREE.BoxGeometry(w, 0.035, 0.035), std(0x777777, { metalness: 0.6 }), [x, by + 0.12, tz]);
      RACKS.push({ x, z: tz, w });
    }
  }
  // crates
  const crateM = std(0xffffff, { map: woodTex('#9a7a4c', { planks: 4, seed: 8 }), roughness: 0.85 });
  for (const [x, z, s] of [[5, 2, 1.1], [6.3, 2.2, 0.9], [5.4, 0.9, 0.8], [7.5, -6, 1.2], [-9, 5.5, 1.0]]) mesh(hangar, new THREE.BoxGeometry(s, s, s), crateM, [x, s / 2, z]);
  mesh(hangar, new THREE.PlaneGeometry(0.8, 0.25), new THREE.MeshStandardMaterial({ map: flagTex('PROJECT X-RAY', '#9a7a4c', '#2a1a0a', 512, 128, 'bold 64px sans-serif') }), [5, 0.75, 2.56], { cast: false });

  // light shafts through the door (fade near the lens)
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffd09a, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  beamMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vViewZ = -mvPosition.z;').replace('void main() {', 'varying float vViewZ;\nvoid main() {');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying float vViewZ;\nvoid main() {').replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.rgb *= smoothstep(0.8, 3.0, vViewZ);');
  };
  for (let i = 0; i < 4; i++) {
    const b = mesh(hangar, new THREE.PlaneGeometry(2.2, 14), beamMat, [-6 + i * 3.6, 3.2, 3.5], { cast: false, recv: false });
    b.lookAt(b.position.clone().add(SUN));
    b.rotateX(Math.PI / 2);
    b.position.add(SUN.clone().multiplyScalar(2));
    noOcclude(b);
  }

  // ---------------- base buildings
  // barracks
  const barr = new THREE.Group(); barr.position.set(-38, 0, 12); scene.add(barr);
  const plank = std(0xffffff, { map: woodTex('#8d6a44', { planks: 10, seed: 6 }), roughness: 0.85 });
  mesh(barr, new THREE.BoxGeometry(8, 3.2, 20), plank, [0, 1.6, 0]);
  const roofG = new THREE.CylinderGeometry(5.2, 5.2, 21, 3, 1, false); roofG.rotateX(Math.PI / 2); roofG.rotateZ(Math.PI / 2); roofG.scale(1, 0.38, 1);
  mesh(barr, roofG, std(0x4a3a30, { roughness: 0.9 }), [0, 4.1, 0]);
  for (let z = -8; z <= 8; z += 4) mesh(barr, new THREE.PlaneGeometry(1.2, 1.0), std(0x2a3036, { metalness: 0.5, roughness: 0.2 }), [4.01, 1.9, z], { cast: false }).rotation.y = Math.PI / 2;
  // control tower
  const tower = new THREE.Group(); tower.position.set(26, 0, -3); scene.add(tower);
  for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) mesh(tower, new THREE.BoxGeometry(0.25, 9, 0.25), plank, [x, 4.5, z]);
  mesh(tower, new THREE.BoxGeometry(4.6, 2.4, 4.6), plank, [0, 10.2, 0]);
  mesh(tower, new THREE.BoxGeometry(4.7, 1.0, 4.7), std(0x283038, { metalness: 0.6, roughness: 0.15 }), [0, 10.6, 0]);
  mesh(tower, new THREE.ConeGeometry(3.6, 1.2, 4), std(0x4a3a30), [0, 12.0, 0]).rotation.y = Math.PI / 4;
  // windsock
  const sock = mesh(scene, new THREE.ConeGeometry(0.35, 2.2, 12, 1, true), std(0xe06a2a, { side: THREE.DoubleSide }), [16, 7, 24]);
  mesh(scene, new THREE.CylinderGeometry(0.05, 0.05, 7), std(0x666666), [16, 3.5, 23]);
  // the fuel tank on stilts
  const tank = new THREE.Group(); tank.position.copy(TANK); scene.add(tank);
  const tankM = std(0xc8c9c4, { metalness: 0.55, roughness: 0.4 });
  const tbody = new THREE.CylinderGeometry(2.0, 2.0, 7, 32); tbody.rotateZ(Math.PI / 2);
  const tankMesh = mesh(tank, tbody, tankM, [0, 0, 0]); tankMesh.name = 'tank';
  for (const sd of [-1, 1]) mesh(tank, new THREE.SphereGeometry(2.0, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), tankM, [sd * 3.5, 0, 0]).rotation.z = -sd * Math.PI / 2;
  mesh(tank, new THREE.PlaneGeometry(3.4, 0.9), new THREE.MeshStandardMaterial({ map: flagTex('AVGAS', 'rgba(0,0,0,0)', '#b01818', 512, 128, 'bold 96px sans-serif'), transparent: true }), [0, 0.2, 2.02], { cast: false }).userData.noOcclude = true;
  for (const [x, z] of [[-2.6, -1.4], [2.6, -1.4], [-2.6, 1.4], [2.6, 1.4]]) mesh(tank, new THREE.BoxGeometry(0.22, TANK.y, 0.22), std(0x5a4a3a), [x, -TANK.y / 2, z]);
  mesh(tank, new THREE.BoxGeometry(6.0, 0.18, 3.2), std(0x5a4a3a), [0, -2.05, 0]);
  // utility poles + wire (the hero bat ends up hanging here)
  const poleM = std(0x6a5038, { roughness: 0.9 });
  const POLES = [-30, -15, 0, 15].map((x) => v3(x, 0, 34));
  for (const p of POLES) { mesh(scene, new THREE.CylinderGeometry(0.13, 0.16, 7.2, 10), poleM, [p.x, 3.6, p.z]); mesh(scene, new THREE.BoxGeometry(0.12, 0.12, 1.6), poleM, [p.x, 6.9, p.z]); }
  const wireM = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.6 });
  for (let i = 0; i < POLES.length - 1; i++) for (const off of [-0.6, 0.6]) {
    const a = v3(POLES[i].x, 6.95, 34 + off), b = v3(POLES[i + 1].x, 6.95, 34 + off);
    const pts = []; for (let k = 0; k <= 20; k++) { const s = k / 20; pts.push(a.clone().lerp(b, s).add(v3(0, -Math.sin(s * Math.PI) * 0.75, 0))); }
    noOcclude(mesh(scene, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.012, 5), wireM, [0, 0, 0], { cast: false }));
  }
  const wireY = (x) => { const s = (x - -15) / 15; return 6.95 - Math.sin(s * Math.PI) * 0.75; };
  HW.y = wireY(HW.x) - 0.2; HW.z = 34 + 0.6;
  // barrels on the apron
  for (const [x, z] of [[-14, 18], [-14.8, 18.6], [-13.6, 19.3], [9, 14], [9.8, 14.5]]) mesh(scene, new THREE.CylinderGeometry(0.3, 0.3, 0.9, 16), std(0x5d6638, { metalness: 0.4, roughness: 0.6 }), [x, 0.45, z]);

  // ---------------- the test village (wood and paper)
  const timber = std(0xffffff, { map: woodTex('#4a3020', { planks: 6, seed: 2 }), roughness: 0.85 });
  const shoji = new THREE.MeshStandardMaterial({ map: shojiTex(), roughness: 0.9, emissive: 0xffc070, emissiveIntensity: 0.06 });
  const tiles = std(0xffffff, { map: tileTex(), roughness: 0.8, side: THREE.DoubleSide });
  const atticDark = std(0x2a1e16, { roughness: 1, side: THREE.BackSide });
  HOUSES.forEach((hp, hi) => {
    const h = new THREE.Group(); h.position.copy(hp); scene.add(h); h.name = 'house' + hi;
    mesh(h, new THREE.BoxGeometry(5.4, 0.35, 6.4), std(0x8a8378, { roughness: 1 }), [0, 0.17, 0]);
    // walls: timber frame + paper panels
    for (const [w, d, x, z, ry] of [[5, 0.12, 0, 3, 0], [5, 0.12, 0, -3, 0], [6, 0.12, 2.5, 0, Math.PI / 2], [6, 0.12, -2.5, 0, Math.PI / 2]]) {
      const wall = mesh(h, new THREE.BoxGeometry(w, 2.3, d), shoji, [x, 1.5, z]); wall.rotation.y = ry;
    }
    for (const [x, z] of [[-2.5, -3], [2.5, -3], [-2.5, 3], [2.5, 3], [0, 3], [0, -3], [-2.5, 0], [2.5, 0]]) mesh(h, new THREE.BoxGeometry(0.18, 2.4, 0.18), timber, [x, 1.5, z]);
    mesh(h, new THREE.BoxGeometry(5.3, 0.2, 6.3), timber, [0, 2.7, 0]);
    // attic: closed box with dark inside, gable roof (ridge along z) with flared eaves
    const roof = new THREE.Group(); roof.position.y = 2.75; h.add(roof);
    const ridgeH = 1.9, half = 3.1, eave = 0.6;
    for (const sd of [-1, 1]) {
      const slope = Math.hypot(half, ridgeH);
      const pl = mesh(roof, new THREE.BoxGeometry(slope + eave, 0.09, 6.0 + eave * 2), tiles, [sd * half / 2 + sd * eave * 0.35, ridgeH / 2 - 0.1, 0]);
      pl.rotation.z = -sd * Math.atan2(ridgeH, half);
    }
    mesh(roof, new THREE.BoxGeometry(0.3, 0.25, 6.4 + eave * 2), std(0x2f3438), [0, ridgeH + 0.02, 0]);
    // gables (triangles) with a vent on +z
    for (const sd of [-1, 1]) {
      const tri = new THREE.Shape(); tri.moveTo(-2.6, 0); tri.lineTo(2.6, 0); tri.lineTo(0, ridgeH - 0.1); tri.lineTo(-2.6, 0);
      if (sd > 0) { const v = new THREE.Path(); v.moveTo(-0.55, 0.45); v.lineTo(0.55, 0.45); v.lineTo(0.55, 1.15); v.lineTo(-0.55, 1.15); v.lineTo(-0.55, 0.45); tri.holes.push(v); }
      const gm = mesh(roof, new THREE.ShapeGeometry(tri), std(0xffffff, { map: woodTex('#6a4a30', { planks: 7, seed: 9 + hi }), side: THREE.DoubleSide }), [0, 0, sd * 3.0]);
      gm.name = sd > 0 ? 'gable+' : 'gable-';
    }
    // attic interior shell (dark wood, seen from inside) + rafters
    const inner = new THREE.BufferGeometry();
    const ip = [-2.5, 0.02, -2.95, 2.5, 0.02, -2.95, 0, ridgeH - 0.15, -2.95, -2.5, 0.02, 2.95, 2.5, 0.02, 2.95, 0, ridgeH - 0.15, 2.95];
    inner.setAttribute('position', new THREE.Float32BufferAttribute(ip, 3));
    inner.setIndex([0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4, 2, 0, 3, 2, 3, 5]);
    inner.computeVertexNormals();
    const im = mesh(roof, inner, std(0x3a2a1c, { side: THREE.DoubleSide, roughness: 1, map: woodTex('#5a3c24', { planks: 9, seed: 4 + hi }) }), [0, 0, 0], { cast: false });
    im.userData.noOcclude = true;
    for (let z = -2.4; z <= 2.4; z += 1.2) {
      mesh(roof, new THREE.BoxGeometry(0.08, 0.1, 0.08), timber, [0, ridgeH - 0.3, z]);
      for (const sd of [-1, 1]) { const rf = mesh(roof, new THREE.BoxGeometry(Math.hypot(2.5, ridgeH) - 0.2, 0.07, 0.07), timber, [sd * 1.2, ridgeH / 2 - 0.12, z], { cast: false }); rf.rotation.z = -sd * Math.atan2(ridgeH - 0.15, 2.5); }
    }
    mesh(roof, new THREE.BoxGeometry(0.08, 0.08, 5.8), timber, [0.9, 0.75, 0], { cast: false });
    mesh(roof, new THREE.BoxGeometry(0.08, 0.08, 5.8), timber, [-0.9, 0.75, 0], { cast: false });
    void atticDark;
  });
  const atticLight = new THREE.PointLight(0xffb070, 3, 6, 1.5); atticLight.position.set(HOUSES[0].x, 4.2, HOUSES[0].z + 1.2); scene.add(atticLight);

  // ---------------- the bomber (olive twin-engine, heading +x)
  const bomber = new THREE.Group(); bomber.name = 'bomber'; scene.add(bomber);
  const od = std(0x59603a, { roughness: 0.6, metalness: 0.25 });
  const belly = std(0x8e959a, { roughness: 0.5, metalness: 0.3 });
  // fuselage in three pieces; the middle one is open underneath (the bomb bay)
  const fusM = new THREE.MeshStandardMaterial({ color: 0x59603a, roughness: 0.6, metalness: 0.25, side: THREE.DoubleSide });
  const rAt = (x) => lerp(1.0, 1.25, (x + 6.5) / 13);
  for (const [x0, x1, open] of [[-6.5, -1.6, false], [-1.6, 1.6, true], [1.6, 6.5, false]]) {
    // after rotateZ(-pi/2) the bottom (-y) is theta = pi/2, so leave out 0.25pi..0.75pi
    const gseg = new THREE.CylinderGeometry(rAt(x1), rAt(x0), x1 - x0, 28, 1, true, open ? Math.PI * 0.75 : 0, open ? Math.PI * 1.5 : Math.PI * 2);
    gseg.rotateZ(-Math.PI / 2);
    const fm = mesh(bomber, gseg, fusM, [(x0 + x1) / 2, 0, 0]); fm.name = 'fuselage';
  }
  const bayInside = mesh(bomber, new THREE.BoxGeometry(3.1, 0.05, 2.0), std(0x2a2c22, { roughness: 0.9 }), [0, 0.55, 0], { cast: false }); bayInside.name = 'bayCeiling';
  const nose = new THREE.SphereGeometry(1.25, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2); nose.rotateZ(-Math.PI / 2);
  mesh(bomber, nose, new THREE.MeshPhysicalMaterial({ color: 0x9ab0b8, roughness: 0.05, metalness: 0.1, transmission: 0, transparent: true, opacity: 0.55 }), [6.5, 0, 0]);
  const tailc = new THREE.ConeGeometry(1.0, 3.5, 20, 1, true); tailc.rotateZ(Math.PI / 2);
  mesh(bomber, tailc, od, [-8.2, 0.2, 0]);
  const wing = mesh(bomber, new THREE.BoxGeometry(2.6, 0.22, 21), od, [3.0, 0.3, 0]);
  wing.name = 'wing';
  for (const sd of [-1, 1]) {
    mesh(bomber, new THREE.CylinderGeometry(0.62, 0.55, 3.6, 16).rotateZ(Math.PI / 2), od, [3.8, 0.15, sd * 3.6]);
    const prop = mesh(bomber, new THREE.CircleGeometry(1.7, 28), new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide }), [5.65, 0.15, sd * 3.6], { cast: false });
    prop.rotation.y = Math.PI / 2; prop.userData.noOcclude = true;
    mesh(bomber, new THREE.BoxGeometry(1.6, 2.4, 0.15), od, [-9.4, 1.4, sd * 2.6]);
  }
  mesh(bomber, new THREE.BoxGeometry(1.6, 0.15, 6.2), od, [-9.4, 0.4, 0]);
  for (const sd of [-1, 1]) { const st = mesh(bomber, new THREE.CircleGeometry(0.8, 24), new THREE.MeshStandardMaterial({ map: starTex(), roughness: 0.7 }), [-3.5, 0.2, sd * 1.16], { cast: false }); st.rotation.y = sd > 0 ? 0 : Math.PI; st.userData.noOcclude = true; }
  // the bomb bay: open doors and a dim red bulb
  for (const sd of [-1, 1]) { const dr = mesh(bomber, new THREE.BoxGeometry(3.0, 0.06, 0.9), belly, [0, -1.25, sd * 1.0]); dr.rotation.x = sd * 1.25; dr.position.y = -1.35; dr.position.z = sd * 0.95; }
  const bayLight = new THREE.PointLight(0xff9070, 4, 5, 1.6); bayLight.position.set(-0.4, 0.5, 0.4); bomber.add(bayLight);
  const bayFill = new THREE.PointLight(0xbfd6ff, 3, 5, 1.6); bayFill.position.set(0.3, -0.9, 0.9); bomber.add(bayFill);

  // ---------------- the bomb case (two half shells + stacked trays) and parachute
  const caseG = new THREE.Group(); caseG.name = 'case'; scene.add(caseG);
  const caseM = std(0x6b7148, { metalness: 0.35, roughness: 0.55, side: THREE.DoubleSide });
  const halves = [];
  for (const sd of [-1, 1]) {
    const hg = new THREE.Group(); caseG.add(hg);
    const cyl = new THREE.CylinderGeometry(0.48, 0.48, 1.8, 24, 1, true, sd > 0 ? 0 : Math.PI, Math.PI); cyl.rotateZ(Math.PI / 2);
    mesh(hg, cyl, caseM, [0, 0, 0]);
    const nc = new THREE.SphereGeometry(0.48, 20, 10, sd > 0 ? 0 : Math.PI, Math.PI, 0, Math.PI / 2); nc.rotateZ(-Math.PI / 2);
    mesh(hg, nc, caseM, [0.9, 0, 0]);
    mesh(hg, new THREE.BoxGeometry(0.5, 0.04, 0.7), caseM, [-1.05, 0, 0]).rotation.x = sd * 0.8;
    halves.push(hg);
  }
  const lab = mesh(halves[0], new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshStandardMaterial({ map: flagTex('1,000 BATS', 'rgba(0,0,0,0)', '#f2ead2', 512, 128, 'bold 80px sans-serif'), transparent: true, side: THREE.DoubleSide }), [0, -0.3, -0.36], { cast: false });
  lab.rotation.x = Math.PI / 2 + 0.75; lab.userData.noOcclude = true;
  const lab2 = mesh(halves[1], new THREE.PlaneGeometry(1.2, 0.3), lab.material, [0, -0.36, 0.3], { cast: false });
  lab2.rotation.x = Math.PI / 2 - 0.85; lab2.rotation.z = Math.PI; lab2.userData.noOcclude = true;
  const trayM = std(0xb59a6a, { roughness: 0.9 });
  const trays = [];
  for (let i = 0; i < 7; i++) { const tr = mesh(caseG, new THREE.CylinderGeometry(0.44, 0.44, 0.04, 20).rotateZ(Math.PI / 2), trayM, [-0.75 + i * 0.25, 0, 0]); trays.push(tr); }
  const chute = new THREE.Group(); caseG.add(chute);
  const canopy = mesh(chute, new THREE.SphereGeometry(2.2, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2.2), new THREE.MeshStandardMaterial({ color: 0xb8ab88, roughness: 0.8, side: THREE.DoubleSide }), [0, 0, 0], { cast: true });
  canopy.rotation.z = Math.PI / 2; canopy.position.x = -4.2;
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; const ln = mesh(chute, new THREE.CylinderGeometry(0.008, 0.008, 3.4), new THREE.MeshBasicMaterial({ color: 0x333333 }), [-2.6, Math.cos(a) * 0.9, Math.sin(a) * 0.9], { cast: false }); ln.rotation.z = Math.PI / 2 - Math.cos(a) * 0.25; ln.rotation.x = Math.sin(a) * 0.25; ln.userData.noOcclude = true; }

  // ---------------- fire + smoke + fireball + the distant flash
  const flameM = flameMaterial();
  const FIRES = [
    { at: TANK.clone().add(v3(0, -0.8, 0)), t0: BOOM, w: 11, h: 13, n: 7 },
    { at: v3(-34.5, 3.6, 12), t0: BOOM + 0.25, w: 7, h: 9, n: 7, spread: [0, 0, 16] },
    { at: v3(-5, 7.6, -1), t0: BOOM + 0.7, w: 5, h: 6, n: 5, spread: [10, 0, 10] },
  ];
  const flames = [];
  const fr = mulberry(77);
  for (const F of FIRES) for (let i = 0; i < F.n; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flameM.clone());
    m.geometry.translate(0, 0.5, 0);
    noOcclude(m); m.renderOrder = 6;
    const off = F.spread ? v3((fr() - 0.5) * F.spread[0], 0, (fr() - 0.5) * F.spread[2]) : v3((fr() - 0.5) * 4, 0, (fr() - 0.5) * 2);
    scene.add(m);
    flames.push({ m, F, off, ph: fr() * 10, s: 0.6 + fr() * 0.6 });
  }
  const fireLights = FIRES.map((F) => { const l = new THREE.PointLight(0xff7a2a, 0, 60, 1.4); l.position.copy(F.at).add(v3(0, 3, 0)); scene.add(l); return l; });
  const smoke = makeSmoke(600);
  scene.add(smoke.pts);
  const PUFF = makeSmoke(140, true);
  PUFF.mat.blending = THREE.NormalBlending; PUFF.mat.toneMapped = false;
  scene.add(PUFF.pts);
  const puffs = Array.from({ length: 140 }, (_, i) => { const q = mulberry(4000 + i); const th = q() * 6.283, ph = Math.acos(1 - q() * 1.6); return { dir: v3(Math.sin(ph) * Math.cos(th), Math.cos(ph) * 0.9 + 0.1, Math.sin(ph) * Math.sin(th)), r: 0.4 + q() * 0.8, sz: 2.5 + q() * 3.5, d: q() * 0.25 }; });
  const flashSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xfff4e0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  flashSpr.position.copy(FLASHPOS); flashSpr.scale.setScalar(900); noOcclude(flashSpr); scene.add(flashSpr);

  // ---------------- puppets
  const GEN = makePerson('general', 3), DEN = makePerson('dentist', 7), AIR = makePerson('airman', 11);
  scene.add(GEN.root, DEN.root, AIR.root);
  const HERO = makeHeroBat(0.5), PET = makeHeroBat(0.36);
  scene.add(HERO.mesh, PET.mesh);
  noOcclude(PET.mesh);
  const airTray = new THREE.Group(); scene.add(airTray);
  mesh(airTray, new THREE.BoxGeometry(1.1, 0.08, 0.7), woodM, [0, 0, 0]);
  for (const sd of [-1, 1]) mesh(airTray, new THREE.BoxGeometry(0.05, 0.42, 0.7), woodM, [sd * 0.53, 0.21, 0]);
  mesh(airTray, new THREE.BoxGeometry(1.1, 0.035, 0.035), std(0x777777, { metalness: 0.6 }), [0, 0.42, 0]);

  // bat clouds
  const RACK = makeBatCloud(200), SWARM = makeBatCloud(1400), ATTIC = makeBatCloud(60), DROP = makeBatCloud(220), ESC = makeBatCloud(14);
  for (const c of [RACK, SWARM, ATTIC, DROP, ESC]) scene.add(c.pts);

  // talk envelopes: who says which line
  const SPEAK = { general: ['gen', 'gen2', 'gen3'] };
  function talk(who, t) {
    for (const k of SPEAK[who] || []) {
      const s = EVENTS.vo[k], L = LINES[k];
      if (t >= s && t < s + L.duration && L.env) return L.env[Math.min(L.env.length - 1, Math.floor((t - s) * 60))];
    }
    return 0;
  }

  // ---------------------------------------------------------------- camera keys [t, pos, look, fov]
  const toward = (p, d = 6) => (t) => { const c = camRawPos(t); return c.clone().add(p(t).clone().sub(c).normalize().multiplyScalar(d)); };
  void toward;
  const bl = (x, y, z) => (t) => bomberAt(t).add(v3(x, y, z));
  const cs = (x, y, z) => (t) => caseState(t).pos.add(v3(x, y, z));
  const genRun = (t) => runPos(G2, G3, 37.6, 39.95, t);
  const DROP_S = caseState(OPEN + 0.5).pos.add(v3(0, -2.5, 0)), DROP_V = v3(6.3, 3.5, 67.4);
  const dropC = (t) => bez(DROP_S, DROP_S.clone().lerp(DROP_V, 0.5).add(v3(0, 6, 0)), DROP_V, smooth(ramp(t, 24.8, 27.0)));
  const M0 = v3(-4.38, 1.9, 5.92); // the dentist's head mirror (world, as framed from the 7.3 key)
  const mDir = M0.clone().sub(v3(-3.0, 1.95, 7.0)).normalize();
  const KEYS = [
    [0.0, HB0.clone().add(v3(0.06, 0.04, 0.78)), HB0.clone().add(v3(0, -0.03, 0)), 40],
    [1.1, HB0.clone().add(v3(0.22, 0.12, 1.0)), HB0.clone(), 42],
    [2.3, v3(-2.25, 1.85, 6.8), v3(-3.4, 1.35, 4.2), 45],
    [3.35, v3(-0.6, 1.95, 7.3), v3(-2.2, 1.45, 3.8), 47],
    [4.0, v3(0.5, 1.85, 6.4), v3(-1.0, 1.78, 3.0), 44],
    [5.25, v3(0.25, 1.78, 5.4), v3(-1.0, 1.82, 3.0), 40],
    [6.35, v3(-1.7, 1.75, 7.6), v3(-4.6, 1.85, 5.75), 42],
    [7.3, v3(-3.0, 1.95, 7.0), M0.clone(), 38],
    [8.25, M0.clone().sub(mDir.clone().multiplyScalar(0.06)), M0.clone().add(mDir.clone().multiplyScalar(2)), 30],
    // ---- through the glint: the dentist's memory of the cave
    [JOIN + 0.01, v3(4, 5.5, 112), v3(10, 10.5, 147), 50],
    [9.7, v3(2.5, 8, 108), v3(9, 15, 140), 54],
    [10.7, v3(-3, 19, 109), v3(2, 30, 127), 55],
    [11.6, v3(-5, 27, 111), v3(-4.5, 37, 99), 55],
    [12.5, v3(-5.5, 19, 97), v3(-3.5, 6, 72), 52],
    [13.3, v3(-6, 10.5, 85), v3(-4, 3.5, 66), 50],
    [14.1, v3(-15, 5.5, 77), v3(-6, 3.0, 64), 48],
    [15.0, v3(-8.6, 4.1, 70.6), VENT[0].clone(), 46],
    [15.75, VENT[0].clone().add(v3(0, 0.05, 0.25)), v3(-8, 3.7, 64.8), 52],
    [16.6, v3(-8, 3.72, 65.8), v3(-8.6, 3.95, 63.4), 56],
    [17.15, VENT[0].clone().add(v3(0, 0.08, -0.25)), v3(-8, 3.8, 63.5), 54],
    [17.6, v3(-8.0, 3.95, 69.2), v3(-8, 3.75, 66.0), 52],
    [18.3, v3(-8.6, 6.5, 71.0), (t) => v3(-8.6, 6.5, 71.0).add(bomberAt(t).sub(v3(-8.6, 6.5, 71.0)).normalize().multiplyScalar(6)), 52],
    [18.95, bl(-2.6, -5.5, 3.0), bl(0, -0.4, 0), 50],
    [19.4, bl(-1.3, -3.3, 0.9), bl(0.1, -0.45, 0.1), 46],
    [20.6, bl(-0.6, -2.8, 0.7), bl(0.25, -0.5, 0.1), 42],
    [21.4, bl(-1.2, -3.9, 1.2), bl(0.2, -0.9, 0), 46],
    [22.3, cs(-3.4, 0.6, 4.6), cs(0, 0, 0), 50],
    [23.25, cs(-5.5, 2.2, 8.0), cs(-0.8, 1.4, 0), 54],
    [24.15, cs(-3.2, -0.8, 6.4), cs(0, -1.0, 0), 56],
    [25.0, (t) => dropC(t).add(v3(4, 3, 7)), (t) => dropC(t), 55],
    [26.0, (t) => dropC(t).add(v3(3, 2.5, 7)), (t) => dropC(t), 52],
    [27.0, VENT[1].clone().add(v3(1.2, 0.8, 3.4)), VENT[1].clone(), 46],
    [27.7, VENT[1].clone().add(v3(0.22, 0.1, 0.8)), VENT[1].clone().add(v3(0, -0.02, 0.08)), 40],
    [29.6, VENT[1].clone().add(v3(0.12, 0.05, 0.6)), VENT[1].clone().add(v3(0, -0.04, 0.08)), 37],
    [29.95, VENT[1].clone().add(v3(0.1, 0.05, 0.52)), VENT[1].clone().add(v3(0, -0.04, 0.08)), 37],
    [30.2, VENT[1].clone().add(v3(-0.3, 0.9, 2.3)), VENT[1].clone().add(v3(-1.0, -0.3, -1.0)), 42],
    [30.55, v3(-11.4, 1.85, 50.0), v3(-13.4, 1.75, 46.0), 44],
    [31.3, v3(-11.9, 1.8, 49.6), v3(-13.4, 1.6, 46.0), 48],
    [32.0, v3(-2.2, 2.3, 21.6), (t) => AIRpos(t).add(v3(0, 1.1, 0)), 48],
    [32.9, v3(-3.8, 1.45, 20.2), TRAY.clone().add(v3(0, 0.45, 0)), 46],
    [33.7, v3(-5.45, 0.95, 18.3), TRAY.clone().add(v3(0, 0.3, 0)), 42],
    [34.55, v3(-5.0, 1.3, 19.4), TRAY.clone().add(v3(-0.1, 0.9, 0)), 50],
    [35.2, (t) => escC(t).add(v3(2.2, 0.4, 3.0)), (t) => escC(t), 52],
    [36.3, (t) => escC(t).add(v3(2.0, 1.2, 3.4)), (t) => escC(t), 50],
    [37.2, heroHang.clone().add(v3(1.3, -1.5, 1.9)), heroHang.clone().add(v3(-0.3, 0.05, 0)), 48],
    [38.15, heroHang.clone().add(v3(1.0, -1.25, 1.55)), heroHang.clone().add(v3(-0.3, 0.05, 0)), 46],
    [38.85, (t) => genRun(t).add(v3(2.3, 1.55, 3.4)), (t) => genRun(t).add(v3(0, 1.7, 0)), 44],
    [40.2, (t) => genRun(t).add(v3(2.6, 1.6, 4.0)), (t) => genRun(t).add(v3(-0.6, 2.1, -1.2)), 46],
    [41.0, v3(-14.6, 2.6, 43.0), v3(-20.5, 4.6, 30.5), 50],
    [42.3, v3(-9.5, 11, 51), v3(-21, 5, 25), 56],
    [44.1, v3(-4, 36, 58), v3(-24, 28, 14), 56],
    [45.85, v3(0, 52, 62), v3(-20, 52.5, 68.5), 52],
    [47.05, v3(-6.5, 20, 44), HW.clone().add(v3(0, 0.6, 0)), 46],
    [48.05, HW.clone().add(v3(0.25, 0.12, 1.3)), HW.clone(), 42],
    [EVENTS.scene_end, HW.clone().add(v3(0.06, 0.04, 0.78)), HW.clone().add(v3(0, -0.03, 0)), 40],
  ];
  const val = (x, t) => (typeof x === 'function' ? x(t) : x);
  function camRaw(t) {
    // hermite over the keys on this side of the join only
    const ks = t < JOIN ? KEYS.filter((k) => k[0] < JOIN) : KEYS.filter((k) => k[0] >= JOIN);
    const ev = ks.map((k) => { const p = val(k[1], t), l = val(k[2], t); return [k[0], [p.x, p.y, p.z], [l.x, l.y, l.z], [k[3], 0, 0]]; });
    return { pos: herm(ev, t, 1), look: herm(ev, t, 2), fov: herm(ev, t, 3).x };
  }
  // Catmull-Rom tangents limited by the slower neighbouring segment: holds stay holds, no overshoot.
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
  function camRawPos(t) { return camRaw(t).pos; }

  function runPos(A, B, t0, t1, t) {
    const L = A.distanceTo(B), T = t1 - t0, e = 0.35;
    const vmax = L / (T - e);
    let s;
    if (t <= t0) s = 0; else if (t >= t1) s = L;
    else { const u = t - t0; s = u < e ? 0.5 * (vmax / e) * u * u : u > T - e ? L - 0.5 * (vmax / e) * (T - u) ** 2 : vmax * (u - e / 2); }
    return A.clone().lerp(B, s / L);
  }
  function AIRpos(t) { return runPos(A0, A1, 31.0, 32.75, t); }

  // ---------------------------------------------------------------- per-bat helpers
  const rk = mulberry(31);
  const rackBats = [];
  RACKS.forEach((R) => { const n = Math.round(R.w / 0.17); for (const by of [1.15, 1.45, 1.75]) for (let i = 0; i < n; i++) { const x = R.x - R.w / 2 + (i + 0.5) * (R.w / n); const p = v3(x + (rk() - 0.5) * 0.02, by - 0.02 + (rk() - 0.5) * 0.02, R.z + (rk() - 0.5) * 0.05); if (Math.abs(p.x - HB0.x) < 0.3 && Math.abs(p.y - HB0.y) < 0.33 && Math.abs(p.z - HB0.z) < 0.2) continue; rackBats.push(p); } });
  const swarm = Array.from({ length: 1400 }, (_, i) => { const q = mulberry(1000 + i); return { t0: 6.8 + q() * 5.4, a0: q() * 6.28, r0: 3 + q() * 9, climb: 6 + q() * 8, spin: 0.7 + q() * 0.6, lane: v3((q() - 0.5) * 70, 8 + q() * 30, (q() - 0.5) * 40), ph: q() * 8, sz: 0.28 + q() * 0.12 }; });
  const atticBats = Array.from({ length: 60 }, (_, i) => { const q = mulberry(500 + i); const zz = -2.3 + (i % 6) * 0.92 + (q() - 0.5) * 0.2; const xx = (q() - 0.5) * 2.2; const roofY = 1.75 - Math.abs(xx) * 0.72 - 0.25; return { p: HOUSES[0].clone().add(v3(xx, 2.75 + roofY, zz)), f: [9, 9, 10, 11][Math.floor(q() * 4)] }; });
  const dropBats = Array.from({ length: 220 }, (_, i) => { const q = mulberry(800 + i); const vent = VENT[i % 3]; return { tray: i % 7, a: q() * 6.28, rr: 0.2 + q() * 0.22, fall: v3((q() - 0.5) * 6, -2 - q() * 3, (q() - 0.5) * 6), wake: 24.55 + q() * 0.5, arrive: 26.3 + q() * 0.9, vent: vent.clone().add(v3((q() - 0.5) * 0.6, (q() - 0.5) * 0.3, 0.02)), mid: v3((q() - 0.5) * 16, 6 + q() * 10, (q() - 0.5) * 10), ph: q() * 8 }; });
  const escBats = Array.from({ length: 14 }, (_, i) => { const q = mulberry(1200 + i); return { seat: TRAY.clone().add(v3(-0.45 + (i % 7) * 0.15, 0.32, (Math.floor(i / 7) - 0.5) * 0.25)), go: 34.45 + q() * 0.4, arrive: 36.5 + q() * 0.8, hang: TANK.clone().add(v3(-1.6 + (i % 7) * 0.5, -2.32 + (q() - 0.5) * 0.06, 1.0 + (Math.floor(i / 7) - 0.5) * 0.9)), mid: v3(-12 + (q() - 0.5) * 6, 5 + q() * 3, 21 + (q() - 0.5) * 5), wakeT: 33.25 + q() * 0.9, ph: q() * 8 }; });
  // the hero joins the escapees (index 3 of the tray seats) and hangs under the tank's middle
  const flap = (t, ph, rate = 9) => Math.floor(((t * rate + ph) % 1 + 1) % 1 * 8);

  // ---------------------------------------------------------------- update for time t with the final (smoothed) camera
  const tint = new THREE.Color();
  function update(t, cam) {
    const fireOn = t >= BOOM;
    // sun / shadow focus
    const focus = cam.position.clone().add(cam.getWorldDirection(v3()).multiplyScalar(14));
    sun.position.copy(focus).add(SUN.clone().multiplyScalar(120));
    sun.target.position.copy(focus);
    const span = cam.position.y > 20 ? 90 : t < JOIN ? 22 : 40;
    const sc2 = sun.shadow.camera; sc2.left = -span; sc2.right = span; sc2.top = span; sc2.bottom = -span; sc2.near = 1; sc2.far = 300; sc2.updateProjectionMatrix();
    // exposure-ish environment changes: the flash
    const fl = t > FLASH ? Math.exp(-(t - FLASH) * 2.2) * smooth(ramp(t, FLASH, FLASH + 0.08)) : 0;
    flashSpr.material.opacity = fl;
    flashSpr.scale.setScalar(700 + 800 * fl);
    hemi.intensity = 0.55 + fl * 1.2;
    scene.environmentIntensity = t < JOIN ? 0.28 : t > 14.8 && t < 17.4 ? 0.25 : 0.55;

    // ---- puppets
    const inHangar = t < JOIN;
    const fireTint = fireOn ? 0.12 + 0.05 * Math.sin(t * 17) : 0;
    const outside = tint.setRGB(1.0, 0.92 + fireTint * 0.1, 0.8 - fireTint).clone();
    const inside = new THREE.Color(0.97, 0.93, 0.88);
    // general
    const gPos = t < JOIN ? G1 : t < 37.6 ? G2 : genRun(t);
    const gYaw = t < JOIN ? Math.atan2(D1.x - G1.x, D1.z - G1.z) : t < 37.6 ? 0.5 : Math.atan2(G3.x - G2.x, G3.z - G2.z);
    const running = t > 37.6 && t < 39.95;
    GEN.update(t, cam.position, {
      pos: gPos, yaw: t > 40.0 ? Math.atan2(TANK.x - G3.x, TANK.z - G3.z) : gYaw,
      expr: exprAt([[0, 'doubt'], [3.5, 'rage'], [5.85, 'doubt'], [6.6, 'shock'], [JOIN, 'doubt'], [30.1, 'laugh'], [31.3, 'smug'], [36.9, 'shock'], [37.6, 'fear'], [BOOM + 0.05, 'shock'], [BOOM + 0.5, 'scorched']], t),
      pose: poseAt([[0, 'fold'], [3.5, 'fists'], [5.85, 'fold'], [6.6, 'hips'], [JOIN, 'fold'], [30.1, 'belly'], [31.3, 'fold'], [36.9, 'stand'], [37.6, 'panic'], [BOOM + 0.5, 'stand']], t),
      talk: talk('general', t), walk: running ? { phase: (t - 37.6) * 15, amt: 1.2 } : { phase: 0, amt: 0 }, pant: running,
      tint: inHangar ? inside : outside, capSmoke: t > BOOM + 0.3, leanAdd: running ? 14 : 0,
    });
    // dentist
    const dPos = t < JOIN ? D1 : t < 37.9 ? D2 : runPos(D2, D3, 37.9, 40.0, t);
    DEN.update(t, cam.position, {
      pos: dPos, yaw: t < JOIN ? Math.atan2(G1.x - D1.x, G1.z - D1.z) : t < 37.9 ? 0.35 : Math.atan2(D3.x - D2.x, D3.z - D2.z),
      expr: exprAt([[0, 'deadpan'], [6.4, 'proud'], [JOIN, 'deadpan'], [30.3, 'sly'], [37.2, 'shock'], [BOOM + 0.5, 'scorched']], t),
      pose: poseAt([[0, 'hold'], [JOIN, 'hips'], [30.3, 'shrug'], [31.6, 'hips'], [37.2, 'stand'], [BOOM + 0.5, 'stand']], t),
      walk: t > 37.9 && t < 40 ? { phase: (t - 37.9) * 11, amt: 0.8 } : { phase: 0, amt: 0 },
      glint: smooth(ramp(t, 7.0, 7.9)), tint: inHangar ? inside : outside, capSmoke: false,
    });
    // airman (only on the apron, 30.5-37)
    const airOn = t > 30.5 && t < 37.5;
    const aPos = AIRpos(t);
    const carrying = t < 33.1;
    AIR.update(t, cam.position, {
      visible: airOn, pos: aPos, yaw: Math.atan2(A1.x - A0.x, A1.z - A0.z),
      expr: exprAt([[0, 'neutral'], [33.2, 'happy'], [34.45, 'fear']], t),
      pose: poseAt([[0, 'tray'], [33.15, 'stand'], [34.45, 'panic']], t),
      walk: t > 31.0 && t < 32.75 ? { phase: (t - 31) * 10, amt: 0.9 } : { phase: 0, amt: 0 },
      crouch: smooth(ramp(t, 32.75, 33.0)) * (1 - smooth(ramp(t, 33.1, 33.4))) * 0.7,
      tint: outside,
    });
    // the tray: in the airman's hands, then on the ground
    airTray.visible = t > 30.5;
    if (airTray.visible) {
      if (carrying) { const h = AIR.anchors ? AIR.world(AIR.anchors.hand[0], AIR.anchors.hand[1]) : aPos; airTray.position.copy(h).add(v3(0, -0.1, 0)); airTray.position.y = lerp(h.y - 0.1, 0.05, smooth(ramp(t, 32.75, 33.05))); }
      else airTray.position.copy(TRAY).add(v3(0, 0.05, 0));
      airTray.rotation.y = 0.3;
    }

    // ---- hero bat
    let H = { visible: false };
    if (t < JOIN) H = { pos: HB0, hang: true, wrap: true, eyes: t > 2.55 && t < 3.6 ? 'smirk' : 'sleep', bomb: true, frost: true, zzz: !(t > 2.55 && t < 3.6), tint: inside };
    else if (t > 26.6 && t < 30.4) {
      const s = smooth(ramp(t, 26.6, 27.6));
      H = { pos: bez(v3(12, 6, 74), v3(8.5, 4.2, 73), VENT[1].clone().add(v3(0.0, -0.06, 0.1)), s), flap: t < 27.6 ? (flap(t, 0.3) / 8) : 0.15 + 0.1 * Math.sin(t * 6), eyes: t > 28.2 ? 'smirk' : 'open', bomb: true, timer: (t - 26.6) * 0.12, tint: outside };
    } else if (t > 31.0 && t < 40.05) {
      if (t < 34.55) H = { pos: heroSeat, hang: true, wrap: true, eyes: t > 33.6 ? 'smirk' : t > 33.3 ? 'open' : 'sleep', bomb: true, zzz: t < 33.3, tint: outside };
      else if (t < 36.9) { const s = smooth(ramp(t, 34.55, 36.9)); H = { pos: bez(heroSeat, v3(-12, 6.5, 24), heroHang, s), flap: flap(t, 0.5) / 8, eyes: 'smirk', bomb: true, timer: 0.55 + (t - 34.5) * 0.12, tint: outside }; }
      else H = { pos: heroHang, hang: true, wrap: true, eyes: 'smirk', bomb: true, timer: Math.min(0.999, 0.83 + (t - 36.9) * 0.054), tint: outside };
    } else if (t > 18.4 && t < 21.1) {
      caseG.updateMatrixWorld(true);
      H = { pos: bomberAt(t).add(v3(0.15, -1.0, 0.3)), hang: false, wrap: true, eyes: 'sleep', bomb: true, frost: true, zzz: true, tint: new THREE.Color(0.85, 0.88, 1.0) };
    } else if (t > 46.3) H = { pos: HW, hang: true, wrap: true, eyes: 'smirk', bomb: false, tint: new THREE.Color(1.0, 0.86, 0.72) };
    HERO.update(t, cam, H);
    // the dentist's pet bat (in his hands)
    if (t < JOIN && DEN.anchors) {
      const hp = DEN.world(DEN.anchors.hand[0] - 10, DEN.anchors.hand[1] - 40);
      PET.update(t, cam, { pos: hp, flap: 0.25 + 0.15 * Math.sin(t * 3), eyes: t > 6.4 ? 'smirk' : 'open', tint: inside });
    } else PET.update(t, cam, { visible: false });

    // ---- clouds of bats
    // hangar racks: frozen, asleep
    rackBats.forEach((p, i) => RACK.set(i, p, 8, inHangar ? 0.21 : 0));
    RACK.hideFrom(rackBats.length); RACK.commit(cam, 1920);
    // cave swarm (the memory) — pours out, spirals up, streams toward the village
    let k = 0;
    for (const b of swarm) {
      const s = t - b.t0;
      if (t < JOIN || s < 0 || t > 16.8) { SWARM.set(k++, v3(), 0, 0); continue; }
      const out = Math.min(s, 0.9);
      let p = CAVE.clone().add(v3(0, -1 + Math.sin(b.a0) * 2.5, -out * 14));
      if (s > 0.9) {
        const u = s - 0.9, ang = b.a0 + u * b.spin * 1.7, rr = b.r0 + u * 2.2;
        p = v3(CAVE.x + Math.cos(ang) * rr, CAVE.y + u * b.climb, CAVE.z - 14 + Math.sin(ang) * rr);
      }
      const lane = smooth(ramp(t, 10.6 + b.ph * 0.15, 14.5 + b.ph * 0.2));
      if (lane > 0) p.lerp(v3(-4, 6, 66).add(b.lane), lane);
      const d = p.distanceTo(cam.position);
      SWARM.set(k++, p, d > 22 ? 14 + (flap(t, b.ph, 8) > 3 ? 1 : 0) : flap(t, b.ph), b.sz);
    }
    SWARM.commit(cam, 1920);
    // the attic roost
    atticBats.forEach((b, i) => ATTIC.set(i, b.p, b.f, t > 14 && t < 17.6 ? 0.24 : 0));
    ATTIC.commit(cam, 1920);
    // the drop: asleep in the trays -> tumble out -> wake -> fly to the vents
    const C = caseState(t);
    caseG.position.copy(C.pos);
    caseG.rotation.set(0, 0, -C.pitch);
    caseG.visible = t > 17.0 && t < 26.5;
    chute.visible = C.chute > 0.01;
    chute.scale.setScalar(Math.max(0.01, C.chute));
    const op = smooth(ramp(t, OPEN, OPEN + 0.5));
    halves.forEach((hg, i) => { const sd = i ? 1 : -1; hg.position.set(0, 0, sd * op * 1.6); hg.rotation.x = sd * op * 1.2; hg.position.y = -op * op * 2.5; });
    // lid open while packing in the bay (top half lifted), closes at 21.0
    const lid = 1 - smooth(ramp(t, 20.7, 21.15));
    if (t < 21.2) { halves[1].position.set(0, lid * 0.35, lid * 0.25); halves[1].rotation.x = lid * 1.1; }
    trays.forEach((tr, i) => {
      // trays slide in during packing; spread out after opening
      const slide = 1 - smooth(ramp(t, 19.4 + i * 0.2, 19.9 + i * 0.2));
      tr.position.set(-0.75 + i * 0.25 - slide * 2.2, -(op * (i * 1.1 + op * 2)), 0);
      tr.visible = t < 25.5;
    });
    caseG.updateMatrixWorld(true);
    k = 0;
    for (const b of dropBats) {
      let p, f = 8, sz = 0.22;
      if (t < 19.3 || t > 27.4) { DROP.set(k++, v3(), 0, 0); continue; }
      const tr = trays[b.tray];
      const onTray = tr.localToWorld(v3(0, Math.cos(b.a) * b.rr, Math.sin(b.a) * b.rr));
      if (t < OPEN + 0.1) { p = onTray; f = 8; }
      else {
        const u = t - (OPEN + 0.1);
        const fallP = onTray.clone().add(b.fall.clone().multiplyScalar(Math.min(u, 0.8))).add(v3(0, -0.5 * 6 * Math.min(u, 0.8) ** 2, 0));
        if (t < b.wake) { p = fallP; f = 9; }
        else {
          const s = smooth(ramp(t, b.wake + 0.25, b.arrive));
          const start = fallP;
          p = bez(start, start.clone().lerp(b.vent, 0.5).add(b.mid), b.vent, s);
          f = t < b.wake + 0.35 ? (flap(t, b.ph) > 3 ? 13 : 12) : flap(t, b.ph, 10);
          sz = 0.34;
          if (t > b.arrive) sz = 0;
        }
      }
      DROP.set(k++, p, f, sz);
    }
    DROP.commit(cam, 1920);
    // the apron escapees
    escBats.forEach((b, i) => {
      let p, f, sz = t > b.go ? 0.36 : 0.22;
      if (t < 31.0 || t > BOOM) { ESC.set(i, v3(), 0, 0); return; }
      if (t < b.go) { p = t < 33.1 ? airTray.localToWorld(v3(-0.45 + (i % 7) * 0.15, 0.3, (Math.floor(i / 7) - 0.5) * 0.25)) : b.seat; f = t > b.wakeT ? (t > b.wakeT + 0.3 ? 11 : 10) : 9; }
      else if (t < b.arrive) { p = bez(b.seat, b.mid, b.hang, smooth(ramp(t, b.go, b.arrive))); f = flap(t, b.ph); }
      else { p = b.hang; f = t > 38 ? 11 : 10; }
      ESC.set(i, p, f, sz);
    });
    airTray.updateMatrixWorld(true);
    ESC.commit(cam, 1920);

    // ---- bomber
    bomber.position.copy(bomberAt(t));
    bomber.visible = t > 16.8 && t < 24.5;
    bomber.rotation.set(Math.sin(t * 0.7) * 0.02, 0, Math.sin(t * 0.5) * 0.01);
    bomber.updateMatrixWorld(true);
    if (t < RELEASE) { caseG.position.copy(bomberAt(t).add(v3(0, -0.45, 0))); caseG.rotation.set(0, 0, 0); }

    // ---- fire
    const grow = (F) => smooth(ramp(t, F.t0, F.t0 + 0.45));
    flames.forEach((fl2) => {
      const g2 = grow(fl2.F);
      fl2.m.visible = g2 > 0.01;
      if (!fl2.m.visible) return;
      fl2.m.position.copy(fl2.F.at).add(fl2.off);
      fl2.m.scale.set(fl2.F.w * fl2.s * g2, fl2.F.h * fl2.s * g2 * (0.85 + 0.15 * Math.sin(t * 9 + fl2.ph)), 1);
      fl2.m.rotation.y = Math.atan2(cam.position.x - fl2.m.position.x, cam.position.z - fl2.m.position.z);
      fl2.m.material.uniforms.time.value = t + fl2.ph;
      fl2.m.material.uniforms.amp.value = 0.9;
    });
    FIRES.forEach((F, i) => { fireLights[i].intensity = grow(F) * (140 + 40 * Math.sin(t * 13 + i) + 25 * Math.sin(t * 29 + i * 2)); });
    // smoke: rising, spreading columns
    const sp = smoke.geo.attributes;
    for (let i = 0; i < smoke.n; i++) {
      const F = FIRES[i % 3], q = mulberry(3000 + i);
      const life = 5 + q() * 4, born = F.t0 + 0.2 + q() * life;
      let age = t - born;
      if (age < 0 && t > F.t0 + 0.2) age += life; // steady state after the first cycle
      if (t < F.t0 + 0.2 || age < 0) { sp.size.setX(i, 0); continue; }
      age %= life;
      const u = age / life;
      const base = F.at.clone().add(F.spread ? v3((q() - 0.5) * F.spread[0], 0, (q() - 0.5) * F.spread[2]) : v3((q() - 0.5) * 4, 0, 0));
      const p = base.add(v3(u * 14 + (q() - 0.5) * u * 10, F.h * 0.6 + u * 38, -u * 6 + (q() - 0.5) * u * 10));
      sp.position.setXYZ(i, p.x, p.y, p.z);
      sp.size.setX(i, 4 + u * 22);
      sp.alpha.setX(i, Math.sin(Math.min(1, u * 3) * Math.PI / 2) * (1 - u) * 0.85);
      sp.shade.setX(i, u * 0.7 * (0.6 + 0.4 * q()));
    }
    for (const a of ['position', 'size', 'alpha', 'shade']) sp[a].needsUpdate = true;
    smoke.mat.uniforms.scale.value = 1920 / 2 / Math.tan((cam.fov * Math.PI) / 360);
    // fireball at the tank: billowing puffs, white-hot -> orange -> black
    const pa = PUFF.geo.attributes;
    puffs.forEach((P, i) => {
      const fb = t - BOOM - P.d;
      if (fb < 0 || fb > 3.2) { pa.size.setX(i, 0); return; }
      const R = 9 * P.r * (1 - Math.exp(-fb * 3.2));
      const p = TANK.clone().add(P.dir.clone().multiplyScalar(R)).add(v3(0, fb * fb * 1.4 + fb * 2, 0));
      pa.position.setXYZ(i, p.x, p.y, p.z);
      pa.size.setX(i, P.sz * (0.6 + fb * 1.1));
      const heat = Math.max(0, 1 - fb / 1.1);
      const c = heat > 0.7 ? [2.2, 1.9, 1.2] : heat > 0 ? [lerp(0.25, 2.0, heat), lerp(0.08, 0.9, heat * heat), lerp(0.03, 0.15, heat)] : [0.09, 0.08, 0.07];
      pa.color.setXYZ(i, c[0], c[1], c[2]);
      pa.alpha.setX(i, Math.min(1, fb * 8) * (fb < 2.2 ? 0.95 : 0.95 * (1 - (fb - 2.2))));
    });
    for (const k2 of ['position', 'size', 'color', 'alpha']) pa[k2].needsUpdate = true;
    PUFF.mat.uniforms.scale.value = smoke.mat.uniforms.scale.value;
    // the tank buckles and chars
    const burst = smooth(ramp(t, BOOM, BOOM + 0.25));
    tank.children[0].scale.set(1 + burst * 0.12, 1 - burst * 0.35, 1 + burst * 0.1);
    tankMesh.material.color.setRGB(fireOn ? 0.1 : 0.78, fireOn ? 0.09 : 0.79, fireOn ? 0.08 : 0.77);

    // ---- subjects for the checker
    const subjects = [];
    if (t < 2.4) subjects.push(['heroBat', HB0, HERO.mesh]);
    else if (t > 3.9 && t < 5.7) subjects.push(['general', G1.clone().add(v3(0, 1.75, 0)), GEN.root]);
    else if (t > 6.3 && t < 7.6) subjects.push(['dentist', D1.clone().add(v3(0, 1.75, 0)), DEN.root]);
    else if (t > 27.8 && t < 29.9) subjects.push(['heroBat', H.pos, HERO.mesh]);
    else if (t > 30.5 && t < 31.3) subjects.push(['general', G2.clone().add(v3(0, 1.7, 0)), GEN.root]);
    else if (t > 39.0 && t < 39.8) subjects.push(['general', genRun(t).add(v3(0, 1.7, 0)), GEN.root]);
    else if (t > 47.9) subjects.push(['heroBat', HW, HERO.mesh]);
    return { subjects };
  }

  return {
    scene, camRaw, update,
    exposure: (t) => (t < JOIN ? 0.78 : t > 14.8 && t < 17.4 ? 1.25 : t > 18.9 && t < 21.6 ? 1.1 : 0.62),
    bloom: [1.05, 0.32, 0.45], vignette: 0.42,
  };
}
