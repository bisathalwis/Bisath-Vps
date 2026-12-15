// Episode 8: our own realistic ants (no reference models): a dark red-brown worker with a glossy clear-coat shell,
// head + mandibles, compound eyes, elbowed antennae, a thorax, a petiole node and a gaster, six jointed legs.
// Three forms: a low-poly instanced ant (thousands, 1 cm), a hero ant with posable legs (the macro set),
// and a top-down "carpet" texture for the dense swarm under you. All procedural.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, mulberry, clamp } from './core.js';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const antMat = (o = {}) => new THREE.MeshPhysicalMaterial({ color: '#3d1a10', roughness: 0.34, metalness: 0, clearcoat: 0.85, clearcoatRoughness: 0.22, sheen: 0.25, sheenColor: new THREE.Color('#a0583a'), ...o });

// ---------------------------------------------------------------- the body plan (ant length = 1, facing +z, standing on y = 0)
const BODY = {
  head: [0, 0.15, 0.37, 0.105, 0.095, 0.115],
  thorax: [0, 0.165, 0.15, 0.072, 0.07, 0.15],
  petiole: [0, 0.16, -0.035, 0.035, 0.055, 0.035],
  gaster: [0, 0.165, -0.22, 0.13, 0.115, 0.17],
};
// legs: hip on the thorax underside, a knee up and out, the foot on the ground
const LEGS = [[0.035, 0.12, 0.23, 0.2, 0.25, 0.3, 0.33, 0.0, 0.42], [0.04, 0.12, 0.15, 0.23, 0.24, 0.17, 0.36, 0.0, 0.12], [0.035, 0.12, 0.07, 0.21, 0.24, -0.04, 0.34, 0.0, -0.22]];
function seg(a, b, r, rs = 4) {
  const d = b.clone().sub(a), L = d.length();
  const g = new THREE.CylinderGeometry(r * 0.85, r, L, rs, 1); g.translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z);
  return g;
}
function ell(p, ws, hs) { const g = new THREE.SphereGeometry(1, ws, hs); g.scale(p[3], p[4], p[5]); g.translate(p[0], p[1], p[2]); return g; }
const clean = (g) => { const n = g.index ? g : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; };

export function antGeometry({ ws = 7, hs = 5, rs = 3 } = {}) {
  const parts = Object.values(BODY).map((p) => ell(p, ws, hs));
  for (const s of [-1, 1]) {
    for (const L of LEGS) { const h = v3(s * L[0], L[1], L[2]), k = v3(s * L[3], L[4], L[5]), f = v3(s * L[6], L[7] + 0.01, L[8]); parts.push(seg(h, k, 0.016, rs), seg(k, f, 0.012, rs)); }
    const a0 = v3(s * 0.05, 0.2, 0.44), a1 = v3(s * 0.13, 0.32, 0.47), a2 = v3(s * 0.2, 0.3, 0.66);
    parts.push(seg(a0, a1, 0.011, rs), seg(a1, a2, 0.009, rs));
    parts.push(seg(v3(s * 0.04, 0.1, 0.46), v3(s * 0.012, 0.085, 0.52), 0.016, rs));   // mandibles
  }
  const g = mergeGeometries(parts.map((p) => clean(p.toNonIndexed())));
  return g;
}

// ---------------------------------------------------------------- instanced swarm: n ants, placed by a function each frame
export function makeSwarm(n, { scale = 0.009, seed = 1, shadow = false, light = 0 } = {}) {
  const geo = antGeometry();
  const im = new THREE.InstancedMesh(geo, antMat(), n);
  const r = mulberry(seed), c = new THREE.Color();
  for (let i = 0; i < n; i++) { c.setHSL(0.03 + r() * 0.025, 0.55 + r() * 0.2, 0.1 + light + r() * 0.06); im.setColorAt(i, c); }
  im.instanceColor.needsUpdate = true;
  im.castShadow = shadow; im.receiveShadow = true; im.frustumCulled = false; im.userData.noOcclude = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), sc = v3(), p = v3();
  // set(i, x, y, z, heading, pitch, s): heading = direction of travel (rad, 0 = +z), s = size multiplier
  im.userData.set = (i, x, y, z, hd, pitch = 0, s = 1, roll = 0) => { e.set(pitch, hd, roll); q.setFromEuler(e); m4.compose(p.set(x, y, z), q, sc.setScalar(scale * s)); im.setMatrixAt(i, m4); };
  im.userData.hide = (i) => { m4.compose(p.set(0, -999, 0), q.identity(), sc.setScalar(1e-5)); im.setMatrixAt(i, m4); };
  im.userData.scale = scale;
  return im;
}

// ---------------------------------------------------------------- a hero ant with posable legs and antennae (for the macro set)
export function makeHeroAnt(L = 0.25, { mat = antMat(), eye = '#0b0706' } = {}) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const M = (g, m = mat) => { const x = new THREE.Mesh(g, m); x.castShadow = true; x.receiveShadow = true; body.add(x); return x; };
  const S = (p) => p.map((v, i) => (i < 6 ? v * L : v));
  const head = new THREE.Group(); body.add(head); head.position.set(0, BODY.head[1] * L, BODY.head[2] * L);
  const hm = new THREE.Mesh(ell([0, 0, 0, BODY.head[3] * L, BODY.head[4] * L, BODY.head[5] * L], 32, 24), mat); hm.castShadow = true; head.add(hm);
  const eyeM = new THREE.MeshPhysicalMaterial({ color: eye, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
  for (const s of [-1, 1]) { const e2 = new THREE.Mesh(ell([s * 0.085 * L, 0.02 * L, 0.035 * L, 0.035 * L, 0.045 * L, 0.05 * L], 20, 16), eyeM); head.add(e2); }
  const mand = []; for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 0.045 * L, -0.045 * L, 0.09 * L); head.add(g); const m = new THREE.Mesh(seg(v3(), v3(-s * 0.035 * L, -0.01 * L, 0.075 * L), 0.017 * L, 8), mat); g.add(m); mand.push(g); }
  for (const k of ['thorax', 'petiole', 'gaster']) M(ell(S(BODY[k]), 28, 20));
  // gaster bands (subtle segment rings)
  const bandM = mat.clone(); bandM.color = new THREE.Color('#2a0f08');
  for (const z of [-0.14, -0.21, -0.28]) { const rr = Math.sqrt(Math.max(0, 1 - ((z + 0.22) / 0.17) ** 2)); const t = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 32), bandM); t.scale.set(0.13 * rr * L, 0.115 * rr * L, L); t.position.set(0, 0.165 * L, z * L); body.add(t); }
  // legs: two cylinders each, re-aimed every frame from hip -> knee -> foot
  const unit = new THREE.CylinderGeometry(1, 1, 1, 10, 1); unit.translate(0, 0.5, 0);
  const legs = [];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const Ld = LEGS[i];
    const fem = new THREE.Mesh(unit, mat), tib = new THREE.Mesh(unit, mat), tar = new THREE.Mesh(unit, mat);
    for (const m of [fem, tib, tar]) { m.castShadow = true; body.add(m); }
    legs.push({ s, i, hip: v3(s * Ld[0], Ld[1], Ld[2]).multiplyScalar(L), knee0: v3(s * Ld[3], Ld[4], Ld[5]).multiplyScalar(L), foot0: v3(s * Ld[6], 0.0, Ld[8]).multiplyScalar(L), fem, tib, tar });
  }
  const ant = [];
  for (const s of [-1, 1]) { const a = new THREE.Mesh(unit, mat), b = new THREE.Mesh(unit, mat); head.add(a, b); ant.push({ s, a, b }); }
  const aim = (m, a, b, r) => { const d = b.clone().sub(a), l = d.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); m.scale.set(r, l, r); };
  const lenF = L * 0.27, lenT = L * 0.3;
  // pose: feet (body-local points, or null = rest), antenna wave, mandible open, head pitch
  function pose({ feet = null, wave = 0, open = 0, nod = 0, t = 0 } = {}) {
    head.rotation.x = nod;
    legs.forEach((g, k) => {
      const f = feet && feet[k] ? feet[k] : g.foot0;
      const h = g.hip, d = f.clone().sub(h), l = d.length();
      const out = v3(g.s, 0, 0);
      const mid = h.clone().add(f).multiplyScalar(0.5);
      const lift = Math.sqrt(Math.max(0, ((lenF + lenT) / 2) ** 2 - (l / 2) ** 2));
      const knee = mid.add(v3(0, 1, 0).multiplyScalar(lift * 0.9).add(out.multiplyScalar(lift * 0.45)));
      const tarS = f.clone().add(f.clone().sub(knee).setY(0).normalize().multiplyScalar(L * 0.06)).setY(f.y);
      aim(g.fem, h, knee, L * 0.018); aim(g.tib, knee, f, L * 0.013); aim(g.tar, f, tarS, L * 0.008);
    });
    ant.forEach((A) => {
      const s = A.s, w = Math.sin(t * 5 + s) * 0.3 * wave;
      const a0 = v3(s * 0.05, 0.05, 0.07).multiplyScalar(L), a1 = v3(s * 0.13, 0.17 + w * 0.2, 0.1).multiplyScalar(L), a2 = v3(s * (0.2 + w * 0.05), 0.15 + w * 0.4, 0.29).multiplyScalar(L);
      aim(A.a, a0, a1, L * 0.011); aim(A.b, a1, a2, L * 0.009);
    });
    mand.forEach((g, k) => { g.rotation.y = (k ? -1 : 1) * open * 0.5; });
  }
  pose();
  return { root, body, head, legs, pose, L };
}
// a tripod walking gait in body-local foot positions (phase in cycles)
export function gait(H, phase, stride = 0.08) {
  return H.legs.map((g) => {
    const grp = (g.i % 2 === 0) === (g.s > 0) ? 0 : 0.5;
    const u = (phase + grp) % 1, swing = u < 0.5, k = swing ? u * 2 : (u - 0.5) * 2;
    const dz = swing ? (-0.5 + k) * stride : (0.5 - k) * stride;
    return g.foot0.clone().add(v3(0, swing ? Math.sin(k * Math.PI) * 0.035 * H.L : 0, dz * H.L * 4));
  });
}

// ---------------------------------------------------------------- the carpet: a top-down texture of packed ants (tile = 0.4 m)
export function antCarpetTex(seed = 3, n = 720, S = 1024) {
  const r = mulberry(seed);
  return canvasTex(S, S, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const px = 0.0095 / 0.4 * S;   // one ant (9.5 mm) in pixels
    for (let k = 0; k < n; k++) {
      const x = r() * w, y = r() * h, a = r() * Math.PI * 2, s = px * (0.85 + r() * 0.3);
      for (const [ox, oy] of [[0, 0], [-w, 0], [w, 0], [0, -h], [0, h]]) {
        g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.scale(s / 24, s / 24);
        // shadow
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(1.5, 1.5, 5.5, 12.5, 0, 0, 7); g.fill();
        g.strokeStyle = '#1e0b06'; g.lineWidth = 1.2; g.lineCap = 'round';
        for (const sd of [-1, 1]) for (const [y0, dx, dy] of [[-3.5, 9, -5], [-1, 10, 1], [1.5, 9, 7]]) { g.beginPath(); g.moveTo(0, y0); g.lineTo(sd * dx * 0.55, y0 + dy * 0.3 - 2); g.lineTo(sd * dx, y0 + dy); g.stroke(); }
        for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 1, -9); g.lineTo(sd * 3.5, -12); g.lineTo(sd * 5, -16); g.stroke(); }
        const body = (cy, rx, ry, c1, c2) => { const gr = g.createRadialGradient(-rx * 0.35, cy - ry * 0.35, 0.3, 0, cy, Math.max(rx, ry)); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.beginPath(); g.ellipse(0, cy, rx, ry, 0, 0, 7); g.fill(); };
        body(6.5, 4.4, 5.8, '#8a4a30', '#260d07'); body(1.5, 1.2, 1.2, '#5a2a18', '#260d07'); body(-2.5, 2.3, 3.6, '#7a3e26', '#2a0f08'); body(-7.6, 2.9, 2.8, '#7a3e26', '#250c06');
        g.fillStyle = 'rgba(255,235,210,0.55)'; g.beginPath(); g.ellipse(-1.4, 4.4, 1.1, 1.8, 0.3, 0, 7); g.fill();
        g.restore();
      }
    }
  }, { repeat: [1, 1] });
}
// a soft mask (white inside, ragged edge) for the round carpet
export function carpetMaskTex(seed = 5) {
  const r = mulberry(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    const gr = g.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.5); gr.addColorStop(0, '#fff'); gr.addColorStop(0.75, '#bbb'); gr.addColorStop(1, '#000');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const a = r() * 6.283, d = w * (0.36 + r() * 0.12); g.fillStyle = r() > 0.5 ? 'rgba(0,0,0,0.5)' : 'rgba(255,255,255,0.45)'; g.beginPath(); g.arc(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, 3 + r() * 9, 0, 7); g.fill(); }
  }, { srgb: false });
}
// a carpet layer: two seething sheets of ants (each slides its own way) clipped by a mask
export function makeCarpet(w, d, { tile = 0.4, mask = null, seed = 3, layers = 2, tint = '#ffffff', mass = true, glow = null } = {}) {
  const g = new THREE.Group();
  const sheets = [];
  // the mass: a mottled dark-brown underlayer, so the swarm reads as a living carpet, not as gravel
  const massT = canvasTex(512, 512, (c, W, H) => { const r = mulberry(seed + 50); c.fillStyle = 'rgba(40,16,8,0.55)'; c.fillRect(0, 0, W, H); for (let i = 0; i < 2500; i++) { c.fillStyle = `rgba(${20 + r() * 40},${8 + r() * 14},${4 + r() * 8},${0.2 + r() * 0.5})`; c.beginPath(); c.ellipse(r() * W, r() * H, 3 + r() * 9, 2 + r() * 5, r() * 3, 0, 7); c.fill(); } });
  massT.wrapS = massT.wrapT = THREE.RepeatWrapping; massT.repeat.set(w / tile, d / tile);
  const base = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: massT, alphaMap: mask, transparent: true, depthWrite: false, roughness: 0.5 }));
  base.position.y = 0.0016; base.receiveShadow = true; base.userData.noOcclude = true; base.renderOrder = 1; base.visible = mass; g.add(base);
  for (let k = 0; k < layers; k++) {
    const tex = antCarpetTex(seed + k * 7); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(w / tile, d / tile);
    const m = new THREE.MeshStandardMaterial({ map: tex, alphaMap: mask, color: tint, transparent: true, depthWrite: false, alphaTest: 0.02, roughness: 0.38, metalness: 0, envMapIntensity: 0.8 });
    if (glow) { m.emissive.set(glow); m.emissiveIntensity = 1; }   // lifts the ants off a dark surface (the road)
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); pl.position.y = 0.0025 + k * 0.0018; pl.receiveShadow = true; pl.userData.noOcclude = true; pl.renderOrder = 2 + k;
    g.add(pl); sheets.push({ tex, dir: [Math.cos(k * 2.1 + 0.4), Math.sin(k * 2.1 + 0.4)] });
  }
  g.userData.tick = (w0) => { sheets.forEach((s, k) => { s.tex.offset.set(s.dir[0] * w0 * 0.035 + Math.sin(w0 * 0.9 + k) * 0.01, s.dir[1] * w0 * 0.035 + Math.cos(w0 * 0.7 + k) * 0.01); }); };
  return g;
}

// ---------------------------------------------------------------- the anthill: a granular soil mound with an entrance crater
export function makeAnthill(R = 0.36, H = 0.13, seed = 4) {
  const r = mulberry(seed);
  const prof = []; for (let i = 0; i <= 30; i++) { const u = i / 30, x = R * u; let y = H * Math.pow(Math.cos(u * Math.PI / 2), 1.6); if (u < 0.12) y -= 0.035 * (1 - u / 0.12) ** 2; prof.push(new THREE.Vector2(Math.max(0.001, x), y)); }
  prof.reverse();
  const geo = new THREE.LatheGeometry(prof, 96);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i); const d = Math.hypot(x, z); const n = Math.sin(x * 61 + z * 13) * Math.cos(z * 57 - x * 9) * 0.006 + Math.sin(x * 23 - z * 31) * 0.008; if (d > 0.04 && y > 0.004) p.setY(i, y + n * clamp(y / H * 3, 0, 1)); }
  geo.computeVertexNormals();
  const soil = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#6e4a2c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++) { const v = r(); g.fillStyle = v > 0.6 ? `rgba(160,120,80,${0.5 * r()})` : v > 0.3 ? `rgba(40,24,14,${0.6 * r()})` : `rgba(200,170,130,${0.35 * r()})`; const s = 1 + r() * 3.5; g.fillRect(r() * w, r() * h, s, s); } }, { repeat: [6, 3] });
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: soil, roughness: 1 }));
  m.castShadow = true; m.receiveShadow = true; m.name = 'anthill';
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.032, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#080403' }));
  hole.position.y = H - 0.034; hole.userData.noOcclude = true;
  const g2 = new THREE.Group(); g2.add(m, hole); g2.userData.mound = m;
  // loose crumbs of soil around the base
  const cr = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#5e3e24', roughness: 1 }), 220);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 220; i++) { const a = r() * 6.283, d = R * (0.95 + r() * 0.5), s = 0.003 + r() * 0.006; m4.compose(v3(Math.cos(a) * d, s * 0.5, Math.sin(a) * d), q.setFromEuler(new THREE.Euler(r() * 3, r() * 3, 0)), v3(s, s * 0.7, s)); cr.setMatrixAt(i, m4); }
  cr.receiveShadow = true; cr.userData.noOcclude = true; g2.add(cr);
  return g2;
}
