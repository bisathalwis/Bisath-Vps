// Realistic look (from episode 9, at the creator's request): photoreal-leaning materials, lighting and post.
// Everything is procedural (no downloaded assets): storm sky shader, terrain with normal maps, instanced grass,
// rain, branching lightning, PBR metal / rubber / glass, image-based lighting from the sky, and a film finish
// (AgX tone mapping, ambient occlusion, depth of field, bloom, grain, chromatic fringe).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { canvasTex, mulberry, clamp, smooth } from './core.js';

// ---------------------------------------------------------------- noise (JS, for terrain + textures)
function hash2(x, y, s) { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); }
function vnoise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, oct = 5, s = 0) { let f = 0, a = 0.5, fr = 1; for (let i = 0; i < oct; i++) { f += a * vnoise(x * fr, y * fr, s + i); fr *= 2.03; a *= 0.5; } return f; }

const GLSL_NOISE = `
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),u.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float f=0.0, a=0.5; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<6;i++){ f+=a*vn(p); p=m*p; a*=0.5; } return f; }
`;

// ---------------------------------------------------------------- storm sky
// A dome with layered, domain-warped clouds: heavy dark base, lighter turrets, a warm town glow on the horizon,
// and a flash term so lightning lights the clouds from inside.
export function makeStormSky({ radius = 1800, town = new THREE.Vector3(0, 0, -1) } = {}) {
  const u = { uTime: { value: 0 }, uFlash: { value: 0 }, uFlashDir: { value: new THREE.Vector3(0.3, 0.5, -1).normalize() }, uTown: { value: town.clone().normalize() } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: GLSL_NOISE + `
      uniform float uTime, uFlash; uniform vec3 uFlashDir, uTown; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir); float el = d.y;
        vec2 p = d.xz / (max(el, 0.0) + 0.18) * 1.4 + vec2(uTime * 0.01, uTime * 0.004);
        vec2 q = vec2(fbm(p + vec2(0.0, 1.7)), fbm(p + vec2(5.2, 1.3)));
        float c = fbm(p + 2.4 * q);                       // big rolling masses
        float det = fbm(p * 3.1 + 1.3 * q);               // fine billows
        float dens = smoothstep(0.32, 0.78, c * 0.8 + det * 0.35);
        vec3 base = vec3(0.045, 0.055, 0.075);            // cloud underside: near-black blue-grey
        vec3 lit = vec3(0.24, 0.27, 0.33);                // lit turrets
        vec3 col = mix(base, lit, pow(det, 1.6) * (0.35 + 0.65 * dens));
        col = mix(col, base * 0.7, smoothstep(0.55, 0.0, dens) * 0.5);
        // horizon: thicker air, warm town glow under the clouds
        float hz = exp(-max(el, 0.0) * 9.0);
        float tg = pow(max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(uTown.x, 0.0, uTown.z))), 0.0), 6.0);
        col = mix(col, vec3(0.16, 0.15, 0.17), hz * 0.6);
        col += vec3(0.42, 0.24, 0.12) * tg * hz * 0.55;
        // lightning lighting the clouds from inside
        float fd = max(dot(d, uFlashDir), 0.0); float fl = pow(fd, 24.0) * 1.6 + pow(fd, 6.0) * 0.18;
        col += vec3(0.62, 0.68, 0.95) * uFlash * fl * (0.4 + 0.9 * det);
        if (el < 0.0) col = mix(vec3(0.05, 0.055, 0.06), col, exp(el * 30.0));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 32), mat);
  m.frustumCulled = false; m.renderOrder = -10; m.userData.noOcclude = true;
  m.userData.u = u;
  return m;
}

// image-based lighting from the sky (and a soft ground), so metal, glass and skin pick up real reflections
export function skyEnvironment(renderer, sky) {
  const s = new THREE.Scene();
  const clone = new THREE.Mesh(sky.geometry, sky.material); s.add(clone);
  const gnd = new THREE.Mesh(new THREE.CircleGeometry(1700, 32), new THREE.MeshBasicMaterial({ color: 0x0b0d0c }));
  gnd.rotation.x = -Math.PI / 2; gnd.position.y = -40; s.add(gnd);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.02, 0.1, 3000);
  pm.dispose();
  return rt.texture;
}

// ---------------------------------------------------------------- terrain
export function hillHeight(x, z) {
  const r = Math.hypot(x, z);
  const hill = -34 * (1 - Math.exp(-((r / 48) ** 2)));                 // a broad, rounded hilltop at the origin
  const flat = smooth(clamp((r - 2.5) / 6, 0, 1));                    // keep the top walkable
  return hill + flat * (fbm(x * 0.05, z * 0.05, 4, 3) - 0.5) * 3.2 + (fbm(x * 0.6, z * 0.6, 3, 7) - 0.5) * 0.12;
}
function groundTextures(seed = 5) {
  const N = 1024, r = mulberry(seed);
  const hgt = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) hgt[y * N + x] = fbm(x / 64, y / 64, 5, seed) * 0.8 + fbm(x / 9, y / 9, 3, seed + 3) * 0.2;
  const col = canvasTex(N, N, (g) => {
    const img = g.createImageData(N, N);
    for (let i = 0; i < N * N; i++) {
      const h = hgt[i], x = i % N, y = (i / N) | 0;
      const mud = smooth(clamp((0.42 - h) * 6, 0, 1));                 // wet mud in the low patches
      const n = fbm(x / 3, y / 3, 2, 11);
      // olive-green storm grass vs dark wet earth
      let R = 52 + 40 * n, G = 66 + 46 * n, B = 30 + 18 * n;
      R = R * (1 - mud) + (40 + 20 * n) * mud; G = G * (1 - mud) + (33 + 16 * n) * mud; B = B * (1 - mud) + (26 + 12 * n) * mud;
      img.data[i * 4] = R; img.data[i * 4 + 1] = G; img.data[i * 4 + 2] = B; img.data[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${r() > 0.5 ? '90,100,60' : '28,26,20'},${0.15 + r() * 0.2})`; g.fillRect(r() * N, r() * N, 1 + r() * 2, 3 + r() * 6); }
  });
  const nrm = canvasTex(N, N, (g) => {
    const img = g.createImageData(N, N), S = 6.0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const hl = hgt[y * N + ((x + N - 1) % N)], hr = hgt[y * N + ((x + 1) % N)], hd = hgt[((y + N - 1) % N) * N + x], hu = hgt[((y + 1) % N) * N + x];
      const nx = (hl - hr) * S, ny = (hd - hu) * S, l = Math.hypot(nx, ny, 1), i = (y * N + x) * 4;
      img.data[i] = (nx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, { srgb: false });
  const rough = canvasTex(N / 2, N / 2, (g) => {
    const M = N / 2, img = g.createImageData(M, M);
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const h = hgt[(y * 2) * N + x * 2]; const v = 150 + 100 * smooth(clamp((h - 0.35) * 5, 0, 1)); const i = (y * M + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0);
  }, { srgb: false });
  return { col, nrm, rough };
}
export function makeTerrain({ size = 900, seg = 300, rep = 90 } = {}) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, hillHeight(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const T = groundTextures();
  for (const t of [T.col, T.nrm, T.rough]) t.repeat.set(rep, rep);
  const mat = new THREE.MeshStandardMaterial({ map: T.col, normalMap: T.nrm, normalScale: new THREE.Vector2(1.4, 1.4), roughnessMap: T.rough, roughness: 1, metalness: 0, envMapIntensity: 0.6 });
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.name = 'terrain';
  return m;
}

// ---------------------------------------------------------------- grass: instanced blades that bend in the wind
export function makeGrass({ count = 60000, radius = 16, centre = new THREE.Vector3(), seed = 9, avoid = [] } = {}) {
  const blade = new THREE.PlaneGeometry(0.022, 0.3, 1, 4); blade.translate(0, 0.15, 0);
  const bp = blade.attributes.position;
  for (let i = 0; i < bp.count; i++) { const y = bp.getY(i) / 0.3; bp.setX(i, bp.getX(i) * (1 - y * 0.92)); bp.setZ(i, 0.06 * y * y); }
  blade.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, side: THREE.DoubleSide, envMapIntensity: 0.5 });
  const uTime = { value: 0 }, uWind = { value: 1 };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime; sh.uniforms.uWind = uWind;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime, uWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float k = position.y / 0.3;
        float sway = (sin(uTime * 2.3 + wp.x * 0.7 + wp.z * 0.4) * 0.6 + sin(uTime * 4.1 + wp.x * 1.9) * 0.25) * uWind;
        transformed.x += sway * 0.09 * k * k; transformed.z += (0.05 + sway * 0.04) * k * k;`);
  };
  const inst = new THREE.InstancedMesh(blade, mat, count);
  const r = mulberry(seed), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  const c = new THREE.Color();
  let n = 0;
  for (let i = 0; i < count * 3 && n < count; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * radius;
    const x = centre.x + Math.cos(a) * d, z = centre.z + Math.sin(a) * d;
    if (avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar)) continue;
    const patch = fbm(x * 0.4, z * 0.4, 3, 2);
    if (r() > 0.35 + patch * 0.9) continue;
    ps.set(x, hillHeight(x, z) - 0.01, z);
    e.set((r() - 0.5) * 0.5, r() * Math.PI * 2, (r() - 0.5) * 0.5); q.setFromEuler(e);
    const hgt = 0.5 + r() * 0.9 + patch * 0.6; sc.set(0.8 + r() * 0.8, hgt, 1);
    m4.compose(ps, q, sc); inst.setMatrixAt(n, m4);
    c.setHSL(0.2 + r() * 0.06, 0.32 + r() * 0.2, 0.13 + r() * 0.1 + patch * 0.05); inst.setColorAt(n, c);
    n++;
  }
  inst.count = n; inst.receiveShadow = true; inst.castShadow = false;
  inst.instanceMatrix.needsUpdate = true; inst.instanceColor.needsUpdate = true;
  inst.userData.noOcclude = true; inst.userData.uTime = uTime; inst.userData.uWind = uWind;
  inst.frustumCulled = false;
  return inst;
}

// ---------------------------------------------------------------- rain: slanted streaks that fall around a centre
export function makeRain({ count = 7000, box = [26, 18, 26], seed = 4 } = {}) {
  const r = mulberry(seed);
  const pos = new Float32Array(count * 6), off = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const x = (r() - 0.5) * box[0], y = r() * box[1], z = (r() - 0.5) * box[2], L = 0.35 + r() * 0.35;
    pos.set([x, y, z, x + 0.08 * L, y - L, z + 0.03 * L], i * 6);
    off[i * 2] = off[i * 2 + 1] = r();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aOff', new THREE.BufferAttribute(off, 1));
  const u = { uTime: { value: 0 }, uH: { value: box[1] }, uFlash: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `uniform float uTime, uH; attribute float aOff; varying float vA;
      void main(){ vec3 p = position; float fall = mod(p.y - uTime * 11.0 - aOff * uH, uH) - p.y; p.y += fall; p.x += fall * -0.08;
        vA = 1.0; vec4 mv = modelViewMatrix * vec4(p, 1.0); vA = smoothstep(26.0, 2.0, -mv.z) * smoothstep(0.3, 1.5, -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'uniform float uFlash; varying float vA; void main(){ gl_FragColor = vec4(vec3(0.62, 0.68, 0.78) * (1.0 + uFlash * 2.5), (0.11 + 0.22 * uFlash) * vA); }',
  });
  const L = new THREE.LineSegments(g, mat); L.frustumCulled = false; L.userData.u = u; L.userData.noOcclude = true;
  return L;
}

// ---------------------------------------------------------------- lightning: a branching channel with a hot core
function boltPoints(a, b, r, rough, depth) {
  let pts = [a.clone(), b.clone()];
  let disp = a.distanceTo(b) * rough;
  for (let d = 0; d < depth; d++) {
    const out = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const m = pts[i].clone().lerp(pts[i + 1], 0.42 + r() * 0.16);
      m.x += (r() - 0.5) * disp; m.z += (r() - 0.5) * disp; m.y += (r() - 0.5) * disp * 0.25;
      out.push(m, pts[i + 1]);
    }
    pts = out; disp *= 0.52;
  }
  return pts;
}
export function makeBolt(top, ground, { seed = 3, width = 0.5, branches = 9, halo: haloK = 4.5, depth = 7, rough = 0.45 } = {}) {
  const r = mulberry(seed), grp = new THREE.Group();
  const core = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 3.3, 4.2), toneMapped: false, transparent: true, fog: false });
  const halo = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.62, 1.4), toneMapped: false, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const tube = (pts, w, steps) => {
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0);
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(curve, steps, w, 5, false), core));
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(curve, steps, w * haloK, 6, false), halo));
  };
  const main = boltPoints(top, ground, r, rough, depth);
  tube(main, width, main.length * 2);
  // forks: they leave the main channel and die out in the air
  for (let k = 0; k < branches; k++) {
    const i = 2 + Math.floor(r() * (main.length * 0.75));
    const a = main[i], len = top.distanceTo(ground) * (0.08 + r() * 0.2);
    const dir = new THREE.Vector3((r() - 0.5) * 1.6, -0.6 - r() * 0.6, (r() - 0.5) * 1.6).normalize();
    const pts = boltPoints(a, a.clone().addScaledVector(dir, len), r, 0.5, 5);
    tube(pts, width * (0.3 + r() * 0.25), pts.length * 2);
  }
  grp.userData.noOcclude = true;
  grp.userData.setAlpha = (al) => { core.opacity = al; halo.opacity = 0.35 * al; grp.visible = al > 0.01; };
  grp.userData.main = main;
  return grp;
}

// ---------------------------------------------------------------- props: lightning rod, cable, phone on a stand
const steel = () => new THREE.MeshStandardMaterial({ color: 0xb9bcc2, metalness: 1, roughness: 0.28 });
export function makeRod({ height = 6.5 } = {}) {
  const g = new THREE.Group(), st = steel();
  const cu = new THREE.MeshStandardMaterial({ color: 0xc8764a, metalness: 1, roughness: 0.22 });
  const conc = new THREE.MeshStandardMaterial({ color: 0x8d8a84, roughness: 0.95, map: canvasTex(256, 256, (c, w, h) => { const r = mulberry(8); c.fillStyle = '#8d8a84'; c.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { c.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.12})`; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } }) });
  const add = (geo, mat, y = 0) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  add(new THREE.CylinderGeometry(0.28, 0.32, 0.3, 24), conc, 0.15);                         // concrete footing
  add(new THREE.CylinderGeometry(0.03, 0.04, height, 16), st, 0.3 + height / 2);              // the pole
  add(new THREE.CylinderGeometry(0.004, 0.032, 0.55, 16), cu, 0.3 + height + 0.27);          // copper air terminal
  add(new THREE.SphereGeometry(0.045, 20, 14), cu, 0.3 + height - 0.02);
  for (let k = 0; k < 4; k++) add(new THREE.TorusGeometry(0.05, 0.008, 8, 20).rotateX(Math.PI / 2), st, 0.9 + k * 1.4);  // clamps
  // guy wires to pegs
  const wire = new THREE.MeshStandardMaterial({ color: 0x9a9da3, metalness: 1, roughness: 0.4 });
  for (let k = 0; k < 3; k++) {
    const a = k * 2.094 + 1.75, peg = new THREE.Vector3(Math.cos(a) * 2.4, 0.05, Math.sin(a) * 2.4), top = new THREE.Vector3(0, 0.3 + height * 0.62, 0);
    const len = peg.distanceTo(top), w = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, len, 5), wire);
    w.position.copy(peg).add(top).multiplyScalar(0.5); w.lookAt(top); w.rotateX(Math.PI / 2); g.add(w);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.008, 0.25, 8), st); p.position.copy(peg); g.add(p);
    g.userData['peg' + k] = peg;
  }
  // a big clamp + junction box for the cable
  add(new THREE.BoxGeometry(0.16, 0.2, 0.1), new THREE.MeshStandardMaterial({ color: 0x3a3c40, metalness: 0.6, roughness: 0.45 }), 0.55).position.z = 0.07;
  g.userData.tip = new THREE.Vector3(0, 0.3 + height + 0.55, 0);
  g.userData.plug = new THREE.Vector3(0, 0.5, 0.13);
  return g;
}
export function makeCable(points, radius = 0.014) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.4);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, radius, 10, false), new THREE.MeshPhysicalMaterial({ color: 0x15161a, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.3 }));
  m.castShadow = m.receiveShadow = true;
  return m;
}
export function batteryScreen(pct, { crispy = false } = {}) {
  return canvasTex(256, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, crispy ? '#1a0f0a' : '#0d1a2c'); gr.addColorStop(1, crispy ? '#080504' : '#05080e');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (crispy) return;
    g.strokeStyle = '#e8eef6'; g.lineWidth = 10; g.strokeRect(58, 150, 140, 230); g.fillStyle = '#e8eef6'; g.fillRect(103, 128, 50, 18);
    const fh = 214 * pct / 100; g.fillStyle = pct < 15 ? '#ff4a3a' : '#3ddc84'; g.fillRect(66, 158 + 214 - fh, 124, fh);
    g.fillStyle = '#ffffff'; g.font = '900 56px Inter, sans-serif'; g.textAlign = 'center'; g.fillText(`${pct}%`, w / 2, 460);
  });
}
export function makePhoneOnStand() {
  const g = new THREE.Group();
  const alu = new THREE.MeshStandardMaterial({ color: 0x2c2e33, metalness: 0.9, roughness: 0.32 });
  // tripod
  for (let k = 0; k < 3; k++) {
    const a = k * 2.094, leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.62, 8), alu);
    leg.position.set(Math.cos(a) * 0.14, 0.29, Math.sin(a) * 0.14); leg.lookAt(0, 0.6, 0); leg.rotateX(Math.PI / 2); leg.castShadow = true; g.add(leg);
  }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.5, 10), alu); mast.position.y = 0.82; mast.castShadow = true; g.add(mast);
  const head = new THREE.Group(); head.position.y = 1.1; head.rotation.x = -0.25; g.add(head);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.16, 0.009), new THREE.MeshStandardMaterial({ color: 0x1b1c20, metalness: 0.8, roughness: 0.3 }));
  body.castShadow = true; head.add(body);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.072, 0.152), new THREE.MeshPhysicalMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: batteryScreen(3), emissiveIntensity: 1.3, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02 }));
  scr.position.z = 0.0047; head.add(scr);
  const clampM = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.03), alu); clampM.position.y = -0.085; head.add(clampM);
  g.userData.screen = scr; g.userData.head = head;
  g.userData.port = new THREE.Vector3(0, 1.1 - 0.08 * Math.cos(0.25), -0.08 * Math.sin(0.25));
  return g;
}

// distant town under the storm: warm window lights in the haze
export function makeTown({ centre = new THREE.Vector3(0, -38, -520), seed = 6, count = 1400 } = {}) {
  const r = mulberry(seed), pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2, d = Math.pow(r(), 0.7) * 260;
    const X = centre.x + Math.cos(a) * d * 1.3, Z = centre.z + Math.sin(a) * d * 0.3; pos.set([X, hillHeight(X, Z) + 0.5 + r() * 4, Z], i * 3);
    const w = r() > 0.85 ? [0.9, 0.95, 1.0] : [1.0, 0.72 + r() * 0.12, 0.42 + r() * 0.1];
    col.set(w.map((v) => v * (0.6 + r() * 0.8)), i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const tex = canvasTex(64, 64, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.1, map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
  p.userData.noOcclude = true;
  return p;
}

// ---------------------------------------------------------------- the film finish
// AgX tone mapping, GTAO contact shadows, depth of field, bloom on the hot lightning core, then grain,
// a soft vignette and a touch of chromatic fringe (all in display space).
export function makeFilmComposer(renderer, scene, camera, W, H, { ao = true, dof = true } = {}) {
  renderer.toneMapping = THREE.AgXToneMapping;
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const comp = new EffectComposer(renderer, rt);
  comp.addPass(new RenderPass(scene, camera));
  // a NaN, infinite or extreme pixel (a hot specular in half float) spreads through AO, DOF and the bloom mips as a soft square that pops for one frame: tame it first
  const sane = () => new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); if (any(isnan(c)) || any(isinf(c))) c = vec4(0.0, 0.0, 0.0, 1.0); gl_FragColor = vec4(min(c.rgb, vec3(24.0)), c.a); }' });
  comp.addPass(sane());
  let gtao = null, bokeh = null;
  if (ao) { gtao = new GTAOPass(scene, camera, W, H); gtao.output = GTAOPass.OUTPUT.Default; gtao.blendIntensity = 0.9; gtao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.5, thickness: 1, scale: 1 }); comp.addPass(gtao); }
  if (dof) { bokeh = new BokehPass(scene, camera, { focus: 4, aperture: 0.0016, maxblur: 0.006 }); comp.addPass(bokeh); }
  // soft sprites (smoke, sparks, glows) would print as solid squares in the depth-only renders of AO and DOF: hide them there
  const skipFlagged = (pass) => { if (!pass) return; const r = pass.render.bind(pass); pass.render = (...a) => { const hid = []; scene.traverse((o) => { if (o.userData.noDepth && o.visible) { o.visible = false; hid.push(o); } }); r(...a); hid.forEach((o) => { o.visible = true; }); }; };
  skipFlagged(gtao); skipFlagged(bokeh);
  if (gtao && bokeh) {   // one geometry pass less: the lens blur reads the depth buffer of the AO pass
    const dt = gtao.normalRenderTarget.depthTexture, m = bokeh.materialBokeh; m.fragmentShader = m.fragmentShader.replace('return unpackRGBAToDepth( texture2D( tDepth, screenPosition ) );', 'return texture2D( tDepth, screenPosition ).x;'); m.uniforms.tDepth.value = dt; m.needsUpdate = true;
    bokeh.render = function (r, wb, rb) { this.uniforms.tColor.value = rb.texture; this.uniforms.tDepth.value = dt; this.uniforms.nearClip.value = camera.near; this.uniforms.farClip.value = camera.far; r.setRenderTarget(this.renderToScreen ? null : wb); this.fsQuad.render(r); };
  }
  comp.addPass(sane());
  const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.45, 0.45, 1.6); comp.addPass(bloom);
  comp.addPass(new OutputPass());
  const finish = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uSeed: { value: 0 }, uGrain: { value: 0.045 }, uVig: { value: 0.32 }, uCA: { value: 0.0016 }, uSat: { value: 1.0 }, uTint: { value: new THREE.Vector3(0.98, 1.0, 1.04) }, uThermal: { value: 0 }, uWarp: { value: 0 }, uGlare: { value: 0 }, uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uSeed, uGrain, uVig, uCA, uSat, uThermal, uWarp, uGlare, uTime; uniform vec3 uTint; varying vec2 vUv;
      float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed) * 43758.5453); }
      vec3 thermal(float x){ x = clamp(x, 0.0, 1.0);   // black, violet, red, orange, yellow, white
        vec3 a = mix(vec3(0.02,0.0,0.08), vec3(0.35,0.0,0.55), smoothstep(0.0,0.2,x)); a = mix(a, vec3(0.85,0.05,0.25), smoothstep(0.2,0.45,x));
        a = mix(a, vec3(1.0,0.55,0.0), smoothstep(0.45,0.7,x)); a = mix(a, vec3(1.0,0.95,0.3), smoothstep(0.7,0.88,x)); return mix(a, vec3(1.0), smoothstep(0.88,1.0,x)); }
      void main(){
        vec2 uv = vUv + uWarp * vec2(sin(vUv.y * 90.0 + uTime * 23.0), cos(vUv.x * 70.0 + uTime * 19.0)) * 0.004;
        vec2 c = uv - 0.5; float d = length(c * vec2(0.5625, 1.0));
        vec3 col; col.r = texture2D(tDiffuse, uv - c * uCA * 2.0).r; col.g = texture2D(tDiffuse, uv).g; col.b = texture2D(tDiffuse, uv + c * uCA * 2.0).b;
        float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col = mix(col, thermal(pow(l, 0.8) * 1.15), uThermal);
        col += uGlare * vec3(0.85, 0.9, 1.0) * (0.6 + 0.4 * l);
        l = dot(col, vec3(0.2126, 0.7152, 0.0722)); col = mix(vec3(l), col, uSat);
        col *= uTint;
        col *= 1.0 - uVig * smoothstep(0.25, 0.75, d);
        float gr = rnd(vUv * 1000.0) - 0.5; col += gr * uGrain * (1.0 - l * 0.6);
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }`,
  });
  comp.addPass(finish);
  return { comp, bloom, bokeh, gtao, finish };
}
