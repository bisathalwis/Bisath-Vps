// The realistic host (from episode 24): a real human body mesh (MakeHuman, CC0) with 52 face shapes, strand hair,
// a trimmed beard, layered eyes and proper clothes. Same joints and the same update() call as makeHuman in human.js,
// so every action written for the old host still works. Still an animated film character, never a photo.
//   const data = await loadHost();  const host = makeHostHD(data);  host.update(t, {expr, arms, look, ...})
import * as THREE from 'three';
import { canvasTex, mulberry, clamp, lerp, smooth } from './core.js';
import { EXPR, blinkAt } from './human.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = (c) => new THREE.Color(c), D2R = Math.PI / 180;
export const HOST_LOOK = { height: 1.78, skin: '#966a4d', hair: '#15100d', beard: '#110d0b', iris: '#3b2112', polo: '#17171b', jeans: '#27344b', shoes: '#efece6', glasses: true };
// the guard in the brain (episode 24): invented, old, round, grey walrus moustache, uniform shirt
export const GUARD_LOOK = { height: 1.70, skin: '#c58f74', hair: '#b9b4ab', beard: '#c9c4ba', brow: '#a9a298', iris: '#4a6a80', polo: '#2d4f8e', jeans: '#1c2740', shoes: '#1a1614', glasses: false, stache: true, bald: true, under: '#a8968a', closed: true, hairDensity: 420000, buttons: '#e0b040' };

export async function loadHost(base = './assets/host') {
  const meta = await (await fetch(base + '/host.json')).json(), buf = await (await fetch(base + '/host.bin')).arrayBuffer();
  const T = { float32: Float32Array, uint32: Uint32Array, uint16: Uint16Array, uint8: Uint8Array }, a = {};
  for (const [k, [ty, off, n]] of Object.entries(meta.arrays)) a[k] = new T[ty](buf, off, n);
  return { meta, a };
}

// ---------------------------------------------------------------- materials
const tile = (n, draw, rep, srgb = false) => canvasTex(n, n, draw, { repeat: [rep, rep], srgb });
function poreBump(rep) {
  return tile(512, (g, w, h) => {
    const r = mulberry(11); g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, w, h);
    const dot = (x, y, R, c) => { for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { if (x + ox < -R || x + ox > w + R || y + oy < -R || y + oy > h + R) continue; const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, R); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(x + ox - R, y + oy - R, 2 * R, 2 * R); } };
    for (let i = 0; i < 260; i++) dot(r() * w, r() * h, 14 + r() * 26, `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},0.07)`);
    for (let i = 0; i < 2600; i++) dot(r() * w, r() * h, 2.2 + r() * 2.8, `rgba(0,0,0,${0.16 + r() * 0.3})`);
    for (let i = 0; i < 2600; i++) dot(r() * w, r() * h, 2.5 + r() * 3, `rgba(255,255,255,${0.08 + r() * 0.14})`);
  }, rep);
}
function mottle(rep) {
  return tile(512, (g, w, h) => {
    const r = mulberry(5); g.fillStyle = '#f4f2f0'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) { const x = r() * w, y = r() * h, R = 6 + r() * 34; const q = g.createRadialGradient(x, y, 0, x, y, R), c = r() > 0.55 ? '190,96,78' : r() > 0.4 ? '255,246,226' : '120,84,62'; q.addColorStop(0, `rgba(${c},${0.012 + r() * 0.022})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(110,60,44,${r() * 0.10})`; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  }, rep, true);
}
// light that enters skin comes out a little further round, redder: soften the terminator per channel
function subsurface(m, k = [0.42, 0.16, 0.09]) {
  m.onBeforeCompile = (sh) => {
    const lp = THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;',
      `vec3 sssW = vec3(${k.map((x) => x.toFixed(3)).join()}); float rawNL = dot( geometryNormal, directLight.direction );
       vec3 irradiance = dotNL * directLight.color; vec3 irrSSS = clamp( ( vec3( rawNL ) + sssW ) / ( 1.0 + sssW ), 0.0, 1.0 ) * directLight.color;`)
      .replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert', 'reflectedLight.directDiffuse += irrSSS * BRDF_Lambert');
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', lp);
  };
  m.customProgramCacheKey = () => 'sss' + k.join();
  return m;
}
function irisTex(col) {
  return canvasTex(1024, 1024, (g, w) => {       // seen along the eye's axis; the outer half is the white
    const r = mulberry(8), c = w / 2, R = w * 0.215;
    g.fillStyle = '#c9beb5'; g.fillRect(0, 0, w, w);
    const v = g.createRadialGradient(c, c, R, c, c, w * 0.5); v.addColorStop(0, 'rgba(236,228,220,0)'); v.addColorStop(1, 'rgba(196,120,104,0.55)'); g.fillStyle = v; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 46; i++) { const a = r() * 6.28; let x = c + Math.cos(a) * w * 0.5, y = c + Math.sin(a) * w * 0.5; g.strokeStyle = `rgba(178,70,60,${0.08 + r() * 0.12})`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { const q = 0.045 * w; x -= Math.cos(a) * q * r() + (r() - 0.5) * 26; y -= Math.sin(a) * q * r() + (r() - 0.5) * 26; g.lineTo(x, y); } g.stroke(); }
    const b = C(col), hx = (k) => '#' + b.clone().multiplyScalar(k).getHexString();
    const q = g.createRadialGradient(c, c, 0, c, c, R * 1.06); q.addColorStop(0, hx(0.5)); q.addColorStop(0.42, hx(1.25)); q.addColorStop(0.75, hx(0.85)); q.addColorStop(0.9, hx(0.35)); q.addColorStop(0.96, 'rgba(16,9,6,0.85)'); q.addColorStop(1, 'rgba(16,9,6,0)');
    g.fillStyle = q; g.beginPath(); g.arc(c, c, R * 1.06, 0, 7); g.fill();
    for (let i = 0; i < 420; i++) { const a = r() * 6.28, r0 = R * (0.42 + r() * 0.1), r1 = R * (0.62 + r() * 0.3); g.strokeStyle = r() > 0.45 ? `rgba(150,92,52,${0.08 + r() * 0.14})` : `rgba(8,4,2,${0.2 + r() * 0.25})`; g.lineWidth = 1 + r() * 2.2; g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.lineTo(c + Math.cos(a + (r() - 0.5) * 0.05) * r1, c + Math.sin(a + (r() - 0.5) * 0.05) * r1); g.stroke(); }
    const p = g.createRadialGradient(c, c, R * 0.36, c, c, R * 0.44); p.addColorStop(0, '#040302'); p.addColorStop(1, 'rgba(4,3,2,0)'); g.fillStyle = p; g.beginPath(); g.arc(c, c, R * 0.44, 0, 7); g.fill();
  });
}

const FINGERS = ['index', 'middle', 'ring', 'pinky'], FN = { index: 2, middle: 3, ring: 4, pinky: 5 };
const mean = (a) => a.reduce((s, v) => s.add(v), V3()).multiplyScalar(1 / a.length);

export function makeHostHD(data, look = {}, seed = 7) {
  const L = { ...HOST_LOOK, ...look }, { meta, a: A } = data, J3 = (k) => V3(...meta.joints[k]);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const sc = L.height / 1.772; body.scale.setScalar(sc);
  const inner = new THREE.Group(); inner.position.y = 0.026; body.add(inner);         // the sole's thickness
  // ---- joints (names as in human.js). 'L' = the figure's side at -x, as in the old host (MakeHuman's r)
  const mk = (parent, w, q = new THREE.Quaternion()) => { const o = new THREE.Bone(); o.userData.w = w.clone(); o.userData.q = q.clone(); const pq = parent.userData.q || new THREE.Quaternion(), pw = parent.userData.w || V3(); o.position.copy(w).sub(pw).applyQuaternion(pq.clone().invert()); o.quaternion.copy(pq.clone().invert().multiply(q)); o.userData.rest = o.quaternion.clone(); parent.add(o); return o; };
  const frame = (dir, z) => { const y = dir.clone().normalize().negate(), zz = z.clone().addScaledVector(y, -z.dot(y)).normalize(), x = y.clone().cross(zz); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, zz)); };
  const hipY = (J3('l-upper-leg').y + J3('pelvis').y) / 2;
  const hips = mk(inner, V3(0, hipY, 0)), spine = mk(hips, J3('spine-4')), chest = mk(spine, J3('spine-2')), neck = mk(chest, J3('neck')), headJ = mk(neck, J3('head'));
  const bone = { pelvis: hips, spine_01: spine, spine_02: chest, spine_03: chest, neck_01: neck, head: headJ }, arms = {}, legs = {}, LEN = {};
  for (const side of ['L', 'R']) {
    const m = side === 'L' ? 'r' : 'l', s = side === 'L' ? -1 : 1, j = (k) => J3(`${m}-${k}`);
    const S = j('shoulder'), E = j('elbow'), W = j('hand'), u = E.clone().sub(S), f = W.clone().sub(E);
    const clav = mk(chest, j('clavicle')), qs = frame(u, f), sh = mk(clav, S, qs), qe = frame(f, V3(0, 0, 1).applyQuaternion(qs)), el = mk(sh, E, qe), tw = mk(el, E, qe);
    const k1 = FINGERS.map((n) => j(`finger-${FN[n]}-1`)), across = k1[0].clone().sub(k1[3]), hd = mean(k1.map((v) => v.clone())).sub(W);
    const palm = hd.clone().cross(across).multiplyScalar(s).normalize();            // out of the palm
    const qh = frame(hd, palm), wr = mk(el, W, qh), hand = { root: wr, fingers: [], thumb: [], side: s };
    for (const n of FINGERS) { let p = wr; const segs = []; for (let k = 1; k <= 3; k++) { const a0 = j(`finger-${FN[n]}-${k}`), b0 = j(`finger-${FN[n]}-${k + 1}`); p = mk(p, a0, frame(b0.sub(a0), palm)); segs.push(p); bone[`${n}_0${k}_${m}`] = p; } hand.fingers.push(segs); }
    { let p = wr; const tz = palm.clone().multiplyScalar(0.6).addScaledVector(across.clone().normalize(), -0.8); for (let k = 1; k <= 3; k++) { const a0 = j(`finger-1-${k}`), b0 = j(`finger-1-${k + 1}`); p = mk(p, a0, frame(b0.sub(a0), tz)); hand.thumb.push(p); bone[`thumb_0${k}_${m}`] = p; } }
    // the wrist at rest hangs palm-to-thigh: that quaternion is rebuilt in update()
    arms[side] = { sh, el, wr, tw, clav, hand, hc: qe.clone().invert().multiply(qh) }; LEN[side] = [u.length(), f.length()];
    Object.assign(bone, { [`clavicle_${m}`]: clav, [`upperarm_${m}`]: sh, [`lowerarm_${m}`]: el, [`twist_${m}`]: tw, [`hand_${m}`]: wr });
    const H0 = j('upper-leg'), K = j('knee'), N = j('ankle'), hp = mk(hips, H0, frame(K.clone().sub(H0), V3(0, 0, 1))), kn = mk(hp, K, frame(N.clone().sub(K), V3(0, 0, 1))), an = mk(kn, N);
    const toe = mk(an, j('foot-1')); legs[side] = { hp, kn, an, toe };
    Object.assign(bone, { [`thigh_${m}`]: hp, [`calf_${m}`]: kn, [`foot_${m}`]: an, [`ball_${m}`]: toe });
  }
  const names = [...meta.bones, 'twist_l', 'twist_r'], list = names.map((n) => bone[n]);
  inner.updateMatrixWorld(true);
  const inv = list.map((b) => { const m = new THREE.Matrix4().compose(b.userData.w, b.userData.q, V3(1, 1, 1)); return m.invert(); });
  const skel = new THREE.Skeleton(list, inv);

  // ---- skinned pieces. Bones live under `inner`; meshes too, with an identity bind
  const lowL = names.indexOf('lowerarm_l'), lowR = names.indexOf('lowerarm_r'), tL = names.indexOf('twist_l'), tR = names.indexOf('twist_r');
  const armT = (x, y, z, m) => { const E = J3(`${m}-elbow`), W = J3(`${m}-hand`), d = W.clone().sub(E); return clamp(V3(x, y, z).sub(E).dot(d) / d.lengthSq(), 0, 1); };
  function skinned(P, si, sw, vert, uv, tri, mat, color = null) {
    const g = new THREE.BufferGeometry(), n = vert.length, p = new Float32Array(n * 3), i4 = new Uint16Array(n * 4), w4 = new Float32Array(n * 4), col = color && new Float32Array(n * 3), rest = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const v = vert[i]; for (let k = 0; k < 3; k++) { p[i * 3 + k] = rest[i * 3 + k] = P[v * 3 + k]; if (col) col[i * 3 + k] = color[v * 3 + k]; }
      let ws = [], is = []; for (let k = 0; k < 4; k++) { ws.push(sw[v * 4 + k] / 65535); is.push(si[v * 4 + k]); }
      for (const [lo, t0, m] of [[lowL, tL, 'l'], [lowR, tR, 'r']]) { const k = is.findIndex((x, q) => x === lo && ws[q] > 0); if (k < 0) continue; const f = smooth((armT(P[v * 3], P[v * 3 + 1], P[v * 3 + 2], m) - 0.1) / 0.75), z = ws.indexOf(Math.min(...ws)); if (z !== k) { is[z] = t0; ws[z] = ws[k] * f; ws[k] *= 1 - f; } }
      const S = ws.reduce((q, x) => q + x, 0) || 1; for (let k = 0; k < 4; k++) { i4[i * 4 + k] = is[k]; w4[i * 4 + k] = ws[k] / S; }
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(uv), 2)); g.setAttribute('aRest', new THREE.BufferAttribute(rest, 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(i4, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w4, 4)); if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(new THREE.BufferAttribute(Uint32Array.from(tri), 1));
    g.setAttribute('normal', new THREE.BufferAttribute(weldNormals(P, vert, tri), 3));
    const m = new THREE.SkinnedMesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; inner.add(m); m.bind(skel, new THREE.Matrix4()); return m;
  }
  // normals shared across uv seams
  function weldNormals(P, vert, tri) {
    const N = new Float32Array(P.length), out = new Float32Array(vert.length * 3);
    for (let t = 0; t < tri.length; t += 3) { const a = vert[tri[t]] * 3, b = vert[tri[t + 1]] * 3, c = vert[tri[t + 2]] * 3; const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { N[q] += x; N[q + 1] += y; N[q + 2] += z; } }
    for (let i = 0; i < vert.length; i++) { const v = vert[i] * 3, l = Math.hypot(N[v], N[v + 1], N[v + 2]) || 1; out[i * 3] = N[v] / l; out[i * 3 + 1] = N[v + 1] / l; out[i * 3 + 2] = N[v + 2] / l; }
    return out;
  }

  // ---- landmarks, read from the mesh itself
  const P0 = A.pos, nV = P0.length / 3, mask = (v, k) => A.mask[v * 4 + k] / 255;
  const eyeR = V3(...meta.eye_l), eyeRad = meta.eye_l[3], eyY = eyeR.y, eyX = eyeR.x;
  let lt = -9, lb = 9, lw = 0, lz = 0; for (let v = 0; v < nV; v++) if (mask(v, 0) > 0.6) { const x = P0[v * 3], y = P0[v * 3 + 1]; if (Math.abs(x) < 0.006) { lt = Math.max(lt, y); lb = Math.min(lb, y); } lw = Math.max(lw, Math.abs(x)); lz = Math.max(lz, P0[v * 3 + 2]); }
  const lipY = (lt + lb) / 2; let chinY = 9, topY = -9, noseZ = -9, noseY = 0; for (let v = 0; v < nV; v++) { const x = P0[v * 3], y = P0[v * 3 + 1], z = P0[v * 3 + 2]; if (y > topY) topY = y; if (Math.abs(x) < 0.01 && z > lz - 0.03 && y < lb && y > lb - 0.08) chinY = Math.min(chinY, y); if (Math.abs(x) < 0.01 && y > lt && y < eyY && z > noseZ) { noseZ = z; noseY = y; } }
  const LM = { eyY, eyX, lt, lb, lw, lz, lipY, chinY, topY, noseZ, noseY };
  // where hair grows (metres inside the hairline; negative = skin)
  const crown = topY - eyY;                                     // eye line to the top of the skull
  const earZ = eyeR.z - 0.065;
  const hairM = (x, y, z) => {
    if (L.bald && y > eyY + 0.062 - 0.5 * Math.max(0, z)) return -1;
    const ax = Math.abs(x), yH = eyY + crown * (0.66 - 9 * x * x) + 0.0025 * Math.sin(x * 90 + 1), h = (y - eyY) / crown;
    const zT = earZ + 0.027 + 0.004 * smooth(h / 0.2) + 0.030 * smooth((h - 0.22) / 0.42) + 0.02 * smooth((h - 0.6) / 0.2);
    const yL = z > earZ + 0.012 ? eyY - 0.034 : z > earZ - 0.020 ? eyY + 0.017 : lerp(eyY + 0.017, eyY - 0.066, smooth((earZ - 0.018 - z) / 0.022));
    return Math.max(z > earZ + 0.03 ? Math.min(y - yH, 0.2) : -1, Math.min(zT - z, y - yL));
  };
  const beardM = (x, y, z) => {
    if (L.stache) { const ax = Math.abs(x); return z < lz - 0.045 ? -1 : Math.min(lt + 0.0125 - 0.10 * ax - y, y - lt + 0.0010 + 0.75 * Math.max(0, ax - lw * 0.45), lw + 0.014 - ax); }
    const ax = Math.abs(x), k = clamp((z - earZ - 0.024) / (lz - 0.026 - earZ - 0.024), 0, 1);
    const top = lerp(eyY - 0.022, lipY - 0.003, k ** 0.55), side = Math.min(top - y, y - (chinY - 0.014 + 0.050 * smooth((0.085 - z) / 0.07)), z - earZ - 0.006 - 0.25 * Math.max(0, eyY - 0.045 - y) * -1);
    const q = Math.hypot(ax / (lw + 0.005), (y - (lipY - 0.002)) / (lt - lipY + 0.0065)) - 1;           // keep the lips clear
    const soul = Math.max(0, 0.0065 - ax - 0.25 * Math.max(0, lb - 0.004 - y)) * 1.1, below = q * 0.012 + soul * (y < lb ? 1 : 0);
    const st = Math.min(lt + 0.0090 - 0.16 * ax - y, y - lt + 0.0004 + 0.42 * Math.max(0, ax - lw * 0.62), lw + 0.0075 - ax, ax * 0.9 + 0.0006);   // moustache
    const link = Math.min(0.0042 - Math.abs(ax - (lw + 0.0052)), lt + 0.0005 - y, y - chinY);       // down past the corners
    return z < 0.03 ? -1 : Math.max(Math.min(side, below), z > lz - 0.045 ? st : -1, z > lz - 0.05 ? link : -1);
  };
  const browM = (x, y, z) => { const ax = Math.abs(x), t = (ax - 0.0105) / 0.046; if (t < 0 || t > 1 || z < 0.07) return -1; const c = eyY + 0.0176 + 0.0022 * t + 0.0052 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.60) - 0.0050 * smooth((t - 0.62) / 0.38); return lerp(0.0031, 0.0009, smooth((t - 0.45) / 0.55)) * (0.50 + 0.50 * smooth(t / 0.22)) - Math.abs(y - c); };

  // ---- skin colour, painted on the vertices (the mesh is fine enough: about 2 mm in the face)
  const skinC = C(L.skin), col = new Float32Array(nV * 3), G = (d, s) => Math.exp(-((d / s) ** 2));
  const lipC = skinC.clone().lerp(C('#9c4a48'), 0.40).multiplyScalar(0.80), nailC = skinC.clone().lerp(C('#f0b8a4'), 0.55), dark = C(L.under || '#1c1512');
  for (let v = 0; v < nV; v++) {
    const x = P0[v * 3], y = P0[v * 3 + 1], z = P0[v * 3 + 2], ax = Math.abs(x), c = skinC.clone();
    if (y > meta.joints.neck[1] - 0.02) {
      const fr = smooth((z - 0.05) / 0.04);
      const red = fr * (0.55 * G(Math.hypot(ax - 0.041, (y - (eyY - 0.036)) * 1.1), 0.020) + 0.75 * G(Math.hypot(x * 0.8, y - noseY), 0.014)) + 0.7 * mask(v, 2);
      c.r *= 1 + 0.10 * red; c.g *= 1 - 0.16 * red; c.b *= 1 - 0.14 * red;
      const sock = fr * (0.30 * G(Math.hypot((ax - eyX) * 0.75, y - (eyY - 0.013)), 0.0095) + 0.20 * G(Math.hypot((ax - 0.017) * 1.1, y - eyY), 0.009) + 0.16 * G(Math.hypot((ax - eyX) * 0.6, y - eyY - 0.008), 0.010)); c.r *= 1 - sock * 0.85; c.g *= 1 - sock; c.b *= 1 - sock * 0.9;
      const lit = fr * (0.09 * G(Math.hypot(x * 0.5, y - eyY - 0.045), 0.03) + 0.06 * G(ax, 0.006) * smooth((y - noseY) / 0.01)); c.multiplyScalar(1 + lit);
      const lp = mask(v, 0); c.lerp(lipC, smooth((lp - 0.15) / 0.7) * 0.92); if (lp > 0.3) c.multiplyScalar(1 - 0.35 * G(y - lipY - 0.001, 0.0016));
      c.lerp(dark, 0.62 * smooth((beardM(x, y, z) + 0.0045) / 0.010)); c.lerp(dark, 0.93 * smooth((hairM(x, y, z) + 0.003) / 0.010)); c.lerp(dark, 0.32 * smooth((browM(x, y, z) + 0.0025) / 0.004));
      if (mask(v, 3) > 0.5) c.set('#6d2723');
    } else { const n = mask(v, 1); c.lerp(nailC, smooth((n - 0.2) / 0.5)); if (n < 0.2) c.multiplyScalar(0.97); }
    col[v * 3] = c.r; col[v * 3 + 1] = c.g; col[v * 3 + 2] = c.b;
  }
  const skinM = subsurface(new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, map: mottle(14), bumpMap: poreBump(26), bumpScale: 1.25, roughness: 0.60, clearcoat: 0.07, clearcoatRoughness: 0.42, sheen: 0.22, sheenColor: C('#ffb49a'), sheenRoughness: 0.55 }));
  const skin = skinned(P0, A.skinIndex, A.skinWeight, A.vert, A.uv, A.tri_body, skinM, col); skin.name = 'skin';
  const mouthM = new THREE.MeshPhysicalMaterial({ color: '#ddd3c2', roughness: 0.35, clearcoat: 0.25, envMapIntensity: 0.45, vertexColors: true }), tongueM = new THREE.MeshPhysicalMaterial({ color: '#8a3a38', roughness: 0.75, envMapIntensity: 0.12, specularIntensity: 0.35, vertexColors: true });
  const inCol = new Float32Array(col.length); { const lz = LM.lz ?? 0.1; for (let i = 0; i < inCol.length / 3; i++) { const k = lerp(0.10, 1, smooth((P0[i * 3 + 2] - (lz - 0.044)) / 0.034)); inCol[i * 3] = inCol[i * 3 + 1] = inCol[i * 3 + 2] = k; } }   // the mouth gets darker toward the throat
  const mkLash = (thin) => { const lashM = new THREE.MeshStandardMaterial({ color: '#0d0907', roughness: 0.7, side: THREE.DoubleSide, transparent: true, alphaTest: 0.25, depthWrite: true });
  lashM.onBeforeCompile = (sh) => {                            // strokes along the lash strip, thinning to the tips
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aLash; varying vec2 vLash;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLash = aLash;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLash; uniform float uThin;').replace('#include <color_fragment>', '#include <color_fragment>\n float id = floor( vLash.x ); float h1 = fract( sin( id * 12.9898 ) * 43758.5453 ), h2 = fract( sin( id * 78.233 ) * 12543.123 ); float li = 1.0 - abs( fract( vLash.x ) - 0.5 - ( h1 - 0.5 ) * 0.7 * vLash.y ) * 2.6; diffuseColor.a = step( vLash.y * ( 1.0 + 0.7 * h2 ), li + uThin );'); sh.uniforms.uThin = { value: thin };
  }; return lashM; };
  const parts = [skin, skinned(P0, A.skinIndex, A.skinWeight, A.vert, A.uv, A.tri_teeth, mouthM, inCol), skinned(P0, A.skinIndex, A.skinWeight, A.vert, A.uv, A.tri_tongue, tongueM, inCol)];
  for (const [k, vr] of [['tri_lash_lo', [0.980, 0.973]], ['tri_lash_up', [0.927, 0.941]]]) {
    const m = skinned(P0, A.skinIndex, A.skinWeight, A.vert, A.uv, A[k], mkLash(k === 'tri_lash_up' ? 0.16 : -0.30)), n = A.vert.length, q = new Float32Array(n * 2); m.castShadow = false;
    const used = new Set(A[k]), eyeD = new Map(); let lo = 9, hi = 0;
    for (const i of used) { const v = A.vert[i] * 3, d = Math.hypot(Math.abs(P0[v]) - eyX, P0[v + 1] - eyY, P0[v + 2] - eyeR.z); eyeD.set(i, d); lo = Math.min(lo, d); hi = Math.max(hi, d); }
    for (const i of used) { q[i * 2] = A.uv[i * 2] * (k === 'tri_lash_up' ? 900 : 620); q[i * 2 + 1] = clamp((eyeD.get(i) - lo - (hi - lo) * 0.12) / ((hi - lo) * 0.75), 0, 1); }
    m.geometry.setAttribute('aLash', new THREE.BufferAttribute(q, 2)); parts.push(m);
  }

  // ---- clothes
  const knit = tile(256, (g, w, h) => { const r = mulberry(3); g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { g.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.2})`; g.beginPath(); g.ellipse(x + ((y / 8) % 2 ? 4 : 0) + 2, y + 4, 2.4, 3.2, 0, 0, 7); g.fill(); } }, 150);
  const twill = tile(256, (g, w, h) => { const r = mulberry(4); g.fillStyle = '#7a7a7a'; g.fillRect(0, 0, w, h); for (let i = -h; i < w; i += 8) { g.strokeStyle = `rgba(255,255,255,${0.35 + r() * 0.25})`; g.lineWidth = 3; g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); } }, 70);
  const denimC = canvasTex(512, 512, (g, w, h) => { const r = mulberry(6); g.fillStyle = L.jeans; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '160,178,206' : '10,16,30'},${r() * 0.075})`; g.fillRect(r() * w, r() * h, 1.5, 5 + r() * 9); } }, { repeat: [14, 14] });
  const stitch = (m, body, key) => { m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aRest; varying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = aRest;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;').replace('#include <color_fragment>', '#include <color_fragment>\n' + body); }; m.customProgramCacheKey = () => key; return m; };
  const nY = meta.joints.neck[1], nZ = meta.joints.neck[2], fz = (x) => x.toFixed(4);
  const poloM = stitch(new THREE.MeshPhysicalMaterial({ color: L.polo, roughness: 0.90, bumpMap: knit, bumpScale: 1.45, sheen: 0.78, sheenColor: C(L.polo).lerp(C('#ffffff'), 0.42), sheenRoughness: 0.62, side: THREE.DoubleSide }), `
    float ax = abs( vR.x ); float ny = vR.y - ${fz(nY)};
    ${L.closed ? '' : `if ( vR.z > ${fz(nZ + 0.02)} && ax < 0.40 * ( vR.y - ${fz(nY - 0.108)} ) ) discard;`}                       // the open placket
    if ( ny > -0.012 - 0.34 * ( vR.z - ${fz(nZ)} ) ) discard;                                                // neckline, under the collar
    if ( vR.z > 0.0 && ny < -0.02 && vR.y > ${fz(nY - 0.215)} ) { float e = min( abs( ax - 0.0165 ), abs( vR.x + 0.0135 ) + 0.0006 ); diffuseColor.rgb *= mix( 0.35, 1.0, smoothstep( 0.0004, 0.0016, e ) ); }
    { float weave = 0.94 + 0.12 * fract(sin(dot(floor(vR * 950.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453); float crease = 0.94 + 0.06 * sin(vR.y * 54.0 + vR.x * 16.0); diffuseColor.rgb *= weave * crease; }
    { float e = abs( vR.y - ${fz(meta.cut.hem + 0.022)} ); diffuseColor.rgb *= mix( 0.55, 1.0, smoothstep( 0.0003, 0.0014, e ) ); }`, L.closed ? 'poloC2' : 'polo2');
  const jeansM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: denimC, roughness: 0.88, bumpMap: twill, bumpScale: 1.15, sheen: 0.38, sheenColor: C('#7a8da8'), sheenRoughness: 0.72, side: THREE.DoubleSide });
  if (L.mud) stitch(jeansM, `
    { float hh = vR.y; float n2 = fract(sin(dot(floor(vR * 1100.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453), lo = 0.5 + 0.25 * sin(vR.x * 23.0 + 1.7 * sin(vR.y * 11.0)) + 0.25 * sin(vR.z * 27.0 + vR.y * 9.0 + 1.3 * sin(vR.x * 17.0));
      float line = ${(L.mud).toFixed(3)} + 0.018 * sin(vR.x * 31.0 + vR.z * 27.0) + 0.010 * sin(vR.x * 73.0); float wetJ = 1.0 - smoothstep(line, line + 0.03, hh); diffuseColor.rgb *= mix(1.0, 0.50, wetJ); float dens = wetJ * mix(0.10, 0.62, smoothstep(0.75, 0.05, hh)) * mix(0.45, 1.0, lo), coat = max(smoothstep(1.0 - dens, 1.0 - dens + 0.25, n2), dens * 0.62); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.235, 0.170, 0.110) * (0.78 + 0.44 * n2), coat); }`, 'jeansmud');
  else stitch(jeansM, `if ( vR.y > ${fz(meta.cut.hem + 0.012)} ) discard;`, 'jeanscut' + meta.cut.hem);   // trousers end just under the shirt, so they cannot poke through it in a squat
  const shoeGrain = tile(256, (g, w, h) => { const r = mulberry(19); g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6500; i++) { const v = Math.floor(96 + r() * 68); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(r() * w, r() * h, 0.9 + r() * 1.4, 0, 7); g.fill(); } }, 6);
  const soleGrain = tile(256, (g, w, h) => { const r = mulberry(23); g.fillStyle = '#828282'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 6) { g.fillStyle = `rgba(255,255,255,${0.12 + r() * 0.1})`; g.fillRect(0, y, w, 2); } for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.12})`; g.fillRect(r() * w, r() * h, 2, 2); } }, 5);
  const shoeM = new THREE.MeshPhysicalMaterial({ color: L.shoes, roughness: 0.46, clearcoat: 0.22, clearcoatRoughness: 0.36, bumpMap: shoeGrain, bumpScale: 0.65, side: THREE.DoubleSide }), soleM = new THREE.MeshStandardMaterial({ color: L.sole || '#d9d4ca', roughness: 0.80, bumpMap: soleGrain, bumpScale: 0.85 });
  const piece = (n, m) => { const o = skinned(A[n + '_pos'], A[n + '_skinIndex'], A[n + '_skinWeight'], A[n + '_vert'], A[n + '_uv'], A[n + '_tri'], m); o.name = n; return o; };
  const shoes = [], socks = [];
  { // cut the neck opening out of the mesh itself: the AO and depth passes can't see a shader discard, and drew the hidden edge as a line across the neck
    const Q = A.shirt_pos = Float32Array.from(A.shirt_pos), vt = A.shirt_vert, tr = A.shirt_tri, out = (x, y, z) => (!L.closed && z > nZ + 0.02 && Math.abs(x) < 0.40 * (y - (nY - 0.108))) || y - nY > -0.012 - 0.34 * (z - nZ);
    const nq = Q.length / 3, off = new Uint8Array(nq), nb = new Int32Array(nq).fill(-1); for (let v = 0; v < nq; v++) off[v] = out(Q[v * 3], Q[v * 3 + 1], Q[v * 3 + 2]) ? 1 : 0;
    const keep = []; for (let i = 0; i < tr.length; i += 3) { const v = [vt[tr[i]], vt[tr[i + 1]], vt[tr[i + 2]]], n = off[v[0]] + off[v[1]] + off[v[2]]; if (n === 3) continue; keep.push(tr[i], tr[i + 1], tr[i + 2]); if (n) for (const a of v) if (off[a]) for (const b of v) if (!off[b]) nb[a] = b; }
    const R = Float32Array.from(Q); for (let v = 0; v < nq; v++) if (nb[v] >= 0) { let lo = 0, hi = 1; const a = nb[v] * 3, b = v * 3, at = (f, k) => R[a + k] + (R[b + k] - R[a + k]) * f; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (out(at(m, 0), at(m, 1), at(m, 2))) hi = m; else lo = m; } for (let k = 0; k < 3; k++) Q[b + k] = at(lo, k); }
    A.shirt_tri = Uint32Array.from(keep);
    { // no bumps on the chest: the front of the shirt follows a smooth height field (a local plane fit, so it never sinks into the body)
      const F = [], Z = []; for (let v = 0; v < nq; v++) if (R[v * 3 + 2] > 0 && R[v * 3 + 1] < nY - 0.04 && Math.abs(R[v * 3]) < 0.26) F.push(v); const sg = 0.03;
      for (let v = 0; v < nq; v++) { const x = R[v * 3], y = R[v * 3 + 1], z = R[v * 3 + 2], W2 = z < 0.03 ? 0 : smooth((0.150 - Math.abs(x)) / 0.05) * smooth((-0.07 - (y - nY)) / 0.05) * smooth((y - nY + 0.45) / 0.12); if (W2 < 0.002) continue;
        let a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, p = 0, q = 0, r = 0; for (const u of F) { const dx = R[u * 3] - x, dy = R[u * 3 + 1] - y, d2 = dx * dx + dy * dy; if (d2 > 0.0061) continue; const g = Math.exp(-d2 / (2 * sg * sg)), h = R[u * 3 + 2]; a += g; b += g * dx; c += g * dy; d += g * dx * dx; e += g * dx * dy; f += g * dy * dy; p += g * h; q += g * h * dx; r += g * h * dy; }
        const D = a * (d * f - e * e) - b * (b * f - c * e) + c * (b * e - c * d); if (Math.abs(D) < 1e-12) continue; Z.push([v, W2 * ((p * (d * f - e * e) - b * (q * f - r * e) + c * (q * e - r * d)) / D - z + 0.008)]); }
      for (const [v, k] of Z) Q[v * 3 + 2] += k; } }
  const cloth = { shirt: piece('shirt', poloM), collar: piece('collar', new THREE.MeshPhysicalMaterial({ color: L.polo, roughness: 0.82, sheen: 0.5, sheenColor: C('#5a5a68'), side: THREE.DoubleSide })), jeans: piece('jeans', jeansM) };
  // sneakers: lofted from the foot's own length and direction, riding on the ankle and toe joints
  for (const side of ['L', 'R']) {
    const m = side === 'L' ? 'r' : 'l', N = J3(`${m}-ankle`), T = J3(`${m}-foot-1`), yaw = Math.atan2(T.x - N.x, T.z - N.z), g = new THREE.Group(); g.position.set(0, -N.y - 0.026, 0); g.rotation.y = yaw; legs[side].an.add(g); const s = side === 'L' ? -1 : 1;
    //        z       half width  top     inner/outer bias
    const st = [[-0.0675, 0.0002, 0.0185, 0], [-0.066, 0.018, 0.070, 0], [-0.060, 0.030, 0.092, 0], [-0.040, 0.0375, 0.104, 0], [-0.010, 0.039, 0.104, 0], [0.020, 0.0395, 0.098, 0], [0.050, 0.041, 0.086, 0.001], [0.085, 0.045, 0.074, 0.003], [0.120, 0.0485, 0.065, 0.004], [0.150, 0.0475, 0.061, 0.002], [0.175, 0.041, 0.056, -0.001], [0.192, 0.029, 0.048, -0.004], [0.200, 0.014, 0.036, -0.006], [0.2008, 0.0002, 0.0185, -0.006]];
    const loft = (rows, fn, nu, mat) => { const p = [], ix = [], K = 44, at = (k) => { const x = k / K * (rows.length - 1), i = Math.min(rows.length - 2, Math.floor(x)), f = x - i, o = []; const P = (j) => rows[clamp(j, 0, rows.length - 1)]; for (let c = 0; c < 4; c++) { const a = P(i - 1)[c], b = P(i)[c], d = P(i + 1)[c], e = P(i + 2)[c]; o.push(0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f * f * f)); } return o; }; for (let k = 0; k <= K; k++) { const r = at(k); for (let j = 0; j <= nu; j++) p.push(...fn(r, j / nu)); } for (let k = 0; k < K; k++) for (let j = 0; j < nu; j++) { const a = k * (nu + 1) + j; ix.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); } const G2 = new THREE.BufferGeometry(); G2.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G2.setIndex(ix); G2.computeVertexNormals(); const o = new THREE.Mesh(G2, mat); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    const sq = (c, e) => Math.sign(c) * Math.abs(c) ** e, topAt = (z) => { let i = 0; while (i < st.length - 2 && st[i + 1][0] < z) i++; const f = clamp((z - st[i][0]) / (st[i + 1][0] - st[i][0]), 0, 1); return [lerp(st[i][1], st[i + 1][1], f), lerp(st[i][2], st[i + 1][2], f), lerp(st[i][3], st[i + 1][3], f)]; };
    shoeM.side = soleM.side = THREE.DoubleSide; shoes.push(g);
    { const q = new THREE.Group(); q.position.copy(g.position); q.rotation.copy(g.rotation); legs[side].an.add(q); q.visible = false; socks.push(q); const p = [], ix = [], cl = [], K = 60, nu = 32, c1 = C(L.sock || '#ffc62e'), c2 = C(L.sock2 || '#ff4d5e');
      const rows = [[-0.056, 0.004, 0.050, 0.044, 0], [-0.054, 0.020, 0.074, 0.030, 0], [-0.046, 0.0285, 0.098, 0.026, 0], [-0.030, 0.0325, 0.112, 0.025, 0], [0.000, 0.0335, 0.112, 0.025, 0], [0.030, 0.0345, 0.100, 0.027, 0.001], [0.060, 0.0375, 0.084, 0.030, 0.002], [0.095, 0.0425, 0.070, 0.027, 0.003], [0.125, 0.0445, 0.060, 0.025, 0.004], [0.150, 0.0420, 0.053, 0.026, 0.002], [0.170, 0.0350, 0.049, 0.028, -0.002], [0.183, 0.0220, 0.044, 0.031, -0.006], [0.188, 0.0040, 0.038, 0.036, -0.008]];
      const at = (k) => { const x = k / K * (rows.length - 1), i = Math.min(rows.length - 2, Math.floor(x)), f = x - i, P = (j) => rows[clamp(j, 0, rows.length - 1)]; return [0, 1, 2, 3, 4].map((c) => { const a = P(i - 1)[c], b = P(i)[c], d = P(i + 1)[c], e = P(i + 2)[c]; return 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f * f * f); }); };
      for (let k = 0; k <= K; k++) { const [z, w, h, lo, b] = at(k); for (let j = 0; j <= nu; j++) { const a = 2 * Math.PI * j / nu, ca = Math.cos(a), sa = Math.sin(a), toe = z > 0.140 || (z < -0.030 && sa < 0.55); p.push(b * -s + w * ca, (h + lo) / 2 + (h - lo) / 2 * sa, z); const cc = toe ? c2 : Math.floor((z + 1) / 0.022) % 2 && z > 0.0 ? c1 : c1; cl.push(cc.r, cc.g, cc.b); } } for (let k = 0; k < K; k++) for (let j = 0; j < nu; j++) { const a = k * (nu + 1) + j; ix.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2); }
      const G2 = new THREE.BufferGeometry(); G2.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G2.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); G2.setIndex(ix); G2.computeVertexNormals(); const o = new THREE.Mesh(G2, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.92, sheen: 0.6, sheenColor: C('#fff0d0'), side: THREE.DoubleSide })); o.castShadow = o.receiveShadow = true; o.name = 'sock'; q.add(o); }
    loft(st, ([z, w, h, b], u) => { const a = Math.PI * u; return [b * -s + w * sq(Math.cos(a), 0.75), 0.018 + (h - 0.018) * sq(Math.sin(a), 0.72), z]; }, 28, shoeM);
    loft(st.map(([z, w, h, b]) => [z + (z - 0.067) * 0.055, w * 1.06 + 0.0045 * smooth(w / 0.012), h, b]), ([z, w, , b], u) => { const a = 2 * Math.PI * u, up = 0.011 + 0.010 * smooth((z - 0.17) / 0.04) * 0.6; return [b * -s + w * sq(Math.cos(a), 0.4), up + 0.0145 * sq(Math.sin(a), 0.35) - (up - 0.0145 > 0 ? 0 : 0) + 0.0036, z]; }, 32, soleM);
    const lace = new THREE.MeshStandardMaterial({ color: L.lace || '#f7f5f0', roughness: 0.9 }), trim = new THREE.MeshPhysicalMaterial({ color: '#26262c', roughness: 0.7 });
    for (let i = 0; i < 5; i++) { const z = 0.048 + i * 0.0145, [w, h, b] = topAt(z), P = []; for (let k = 0; k <= 8; k++) { const a = Math.PI * (0.5 + (k / 8 - 0.5) * 0.42); P.push(V3(b * -s + w * sq(Math.cos(a), 0.75), 0.018 + (h - 0.018) * sq(Math.sin(a), 0.72) + 0.0016, z + (i % 2 ? 0.002 : -0.002) * (k / 4 - 1))); } const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 16, 0.0021, 6), lace); o.castShadow = true; g.add(o); }
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.034, 0.004), trim); tab.position.set(0, 0.074, -0.0625); tab.rotation.x = 0.16; g.add(tab);
  }

  // ---- everything on the head that isn't skinned hangs from headJ, in rest coordinates
  const head = new THREE.Group(); head.position.copy(headJ.userData.w).negate(); headJ.add(head);
  const eyes = [-1, 1].map((s) => {
    const grp = new THREE.Group(); grp.position.set(s * eyX, eyY, eyeR.z); head.add(grp);
    const ball = new THREE.Group(); grp.add(ball);
    const g = new THREE.SphereGeometry(eyeRad * 0.985, 48, 36).rotateX(Math.PI / 2), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), an = Math.acos(clamp(z / (eyeRad * 0.985), -1, 1)), rr = Math.min(0.5, an / Math.PI * 1.02), l = Math.hypot(p.getX(i), p.getY(i)) || 1; uv.setXY(i, 0.5 + p.getX(i) / l * rr, 0.5 + p.getY(i) / l * rr); }
    const wm = new THREE.MeshPhysicalMaterial({ map: irisTex(L.iris), roughness: 0.28, clearcoat: 0 });
    wm.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE = position;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vE;').replace('#include <color_fragment>', `#include <color_fragment>\n vec2 q = vE.xy / ${fz(eyeRad)}; diffuseColor.rgb *= mix( 0.42, 1.0, smoothstep( 0.62, 0.12, q.y ) ) * mix( 0.6, 1.0, smoothstep( 0.95, 0.55, abs( q.x ) ) );`); };
    const m = new THREE.Mesh(g, wm); m.receiveShadow = true; ball.add(m);
    const cg = new THREE.SphereGeometry(eyeRad * 1.004, 48, 36).rotateX(Math.PI / 2), cp = cg.attributes.position; for (let i = 0; i < cp.count; i++) { const an = Math.acos(clamp(cp.getZ(i) / (eyeRad * 1.004), -1, 1)); cp.setZ(i, cp.getZ(i) + 0.0011 * smooth((0.50 - an) / 0.38)); } cg.computeVertexNormals();
    const cornea = new THREE.Mesh(cg, new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.015, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, specularIntensity: 1.2, envMapIntensity: 1.85 })); ball.add(cornea);
    return { grp, ball, side: s };
  });

  // ---- strands: thin ribbons grown from points on the skin
  const headTri = []; { const t = A.tri_body; for (let i = 0; i < t.length; i += 3) { const v = [A.vert[t[i]], A.vert[t[i + 1]], A.vert[t[i + 2]]]; if (P0[v[0] * 3 + 1] > nY + 0.004) headTri.push(v); } }
  const HC = V3(0, eyY + crown * 0.16, eyeR.z - 0.098), restN = weldNormals(P0, A.vert, A.tri_body), vN = new Float32Array(P0.length); for (let i = 0; i < A.vert.length; i++) for (let k = 0; k < 3; k++) vN[A.vert[i] * 3 + k] = restN[i * 3 + k];
  function roots(fn, density, rnd, ok = () => true) {           // density per m2, thinned near the edge
    const out = [];
    for (const v of headTri) {
      const a = V3().fromArray(P0, v[0] * 3), b = V3().fromArray(P0, v[1] * 3), c = V3().fromArray(P0, v[2] * 3); if (fn(a.x, a.y, a.z) < -0.012 && fn(b.x, b.y, b.z) < -0.012) continue;
      if (mask(v[0], 2) > 0.3 || mask(v[0], 0) > 0.5 || mask(v[0], 3) > 0.3) continue;
      const ar = b.clone().sub(a).cross(c.clone().sub(a)).length() / 2; let n = ar * density; n = Math.floor(n) + (rnd() < n % 1 ? 1 : 0);
      for (let i = 0; i < n; i++) { let q = rnd(), w = rnd(); if (q + w > 1) { q = 1 - q; w = 1 - w; } const p = a.clone().multiplyScalar(1 - q - w).addScaledVector(b, q).addScaledVector(c, w), m = fn(p.x, p.y, p.z); if (m < 0 || !ok(p, m, rnd)) continue; const N = V3(); for (const [k, x] of [[0, 1 - q - w], [1, q], [2, w]]) N.addScaledVector(V3().fromArray(vN, v[k] * 3), x); out.push({ p, n: N.normalize(), m, v, w: [1 - q - w, q, w] }); }
    }
    return out;
  }
  function ribbons(strands, colr, rough, name, spec = 0.42) {                // strands: [{pts:[V3], out:[V3], w0, w1, shade, root}]
    let n = 0, t = 0; for (const s of strands) { n += s.pts.length * 2; t += (s.pts.length - 1) * 6; }
    const p = new Float32Array(n * 3), N = new Float32Array(n * 3), c = new Float32Array(n * 3), idx = new Uint32Array(t); let i = 0, q = 0; const base = C(colr), rnd = mulberry(77);
    for (const s of strands) {
      const K = s.pts.length, tw = (rnd() - 0.5) * 0.5; s.first = i;
      for (let k = 0; k < K; k++) {
        const T = s.pts[Math.min(K - 1, k + 1)].clone().sub(s.pts[Math.max(0, k - 1)]).normalize(), O = s.out[k], S = T.clone().cross(O).normalize(), nn = S.clone().cross(T).normalize().addScaledVector(S, tw).normalize(); const u = k / (K - 1), wd = lerp(s.w0, s.w1, u ** 1.6);
        const sh = s.shade * lerp(s.rootDark ?? 0.35, 1, smooth(u / 0.4));
        for (const e of [-1, 1]) { const P = s.pts[k].clone().addScaledVector(S, e * wd / 2); p[i * 3] = P.x; p[i * 3 + 1] = P.y; p[i * 3 + 2] = P.z; N[i * 3] = nn.x; N[i * 3 + 1] = nn.y; N[i * 3 + 2] = nn.z; c[i * 3] = base.r * sh; c[i * 3 + 1] = base.g * sh; c[i * 3 + 2] = base.b * sh; i++; }
        if (k) { idx.set([i - 4, i - 3, i - 2, i - 2, i - 3, i - 1], q); q += 6; }
      }
      s.last = i;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    const mt = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: rough, specularIntensity: spec, side: THREE.DoubleSide });
    mt.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '')); }; mt.customProgramCacheKey = () => 'strand2';   // both faces keep the hair's own normal
    const m = new THREE.Mesh(g, mt); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.name = name; head.add(m); m.userData.base = p.slice(); m.userData.strands = strands; return m;
  }
  // the skull's radius in every direction, so hair can flow over it without ever going inside
  const gw = 72, gh = 40, RG = new Float32Array(gw * gh); { const has = new Uint8Array(gw * gh); for (const v of headTri) { if (mask(v[0], 2) > 0.2) continue; for (const [wa, wb] of [[1, 0], [0, 1], [0, 0], [0.33, 0.33]]) { const d = V3().fromArray(P0, v[0] * 3).multiplyScalar(wa).addScaledVector(V3().fromArray(P0, v[1] * 3), wb).addScaledVector(V3().fromArray(P0, v[2] * 3), 1 - wa - wb).sub(HC), r = d.length(), i = Math.floor((Math.atan2(d.x, d.z) / 6.28319 + 0.5) * gw) % gw, j = clamp(Math.floor(Math.acos(clamp(d.y / r, -1, 1)) / Math.PI * gh), 0, gh - 1), k = j * gw + i; RG[k] = has[k] ? Math.max(RG[k], r) : r; has[k] = 1; } }
    for (let it = 0; it < 40; it++) for (let k = 0; k < gw * gh; k++) if (!has[k]) { const i = k % gw, j = (k / gw) | 0; let s = 0, n = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const jj = j + b; if (jj < 0 || jj >= gh) continue; const q = jj * gw + (i + a + gw) % gw; if (RG[q]) { s += RG[q]; n++; } } if (n) RG[k] = s / n; } }
  const skullR = (d) => { const x = (Math.atan2(d.x, d.z) / 6.28319 + 0.5) * gw - 0.5, y = clamp(Math.acos(clamp(d.y, -1, 1)) / Math.PI * gh - 0.5, 0, gh - 1.001), i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, g = (a, b) => RG[Math.min(gh - 1, b) * gw + ((a % gw) + gw) % gw]; return lerp(lerp(g(i, j), g(i + 1, j), fx), lerp(g(i, j + 1), g(i + 1, j + 1), fx), fy); };
  const PART = -0.040;                                          // the hair sweeps up and away from this side, as in the creator's own cut
  function groom(r, rnd, K = 11) {                              // one hair's path: walk over the skull, floating at a height
    const d0 = r.p.clone().sub(HC), R0 = d0.length(), d = d0.clone().normalize(), topk = Math.max(smooth((d.y - 0.34) / 0.34), smooth((d.z - 0.42) / 0.22) * smooth((d.y - 0.22) / 0.12)), fr = smooth((d.z - 0.10) / 0.62), side = smooth((r.p.x - PART) / 0.022);
    const lenT = lerp(0.052, 0.108, fr), lenS = lerp(0.014, 0.030, smooth((r.p.y - eyY + 0.03) / 0.07)), over = topk * lerp(0.45, 1, side), edge = smooth(r.m / 0.012);
    const len = lerp(lenS, lenT, over) * (0.84 + 0.26 * rnd()) * lerp(0.45, 1, smooth(r.m / 0.008)), H = lerp(lerp(0.003, 0.0065, smooth((r.p.y - eyY) / 0.04)), lerp(0.019, 0.046, fr), over) * (0.30 + 0.80 * rnd()) * lerp(0.6, 1, edge);
    const top = V3(lerp(-0.25, 0.80, side), 0, lerp(-0.95, -0.62 + 0.30 * fr, side)), dir = V3(0, -0.80, -0.55).lerp(top, topk).normalize().addScaledVector(V3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5), 0.20);
    const pts = [], out = [], q = d.clone(), st = len / (K - 1);
    for (let k = 0; k < K; k++) {
      const u = k / (K - 1), R = skullR(q), h = H * Math.sqrt(u) * (1.20 - 0.66 * u * u) + 0.0012; pts.push(k ? HC.clone().addScaledVector(q, Math.max(R, lerp(R0, R, Math.min(1, u * 3))) + h) : r.p.clone().addScaledVector(r.n, -0.0008)); out.push(q.clone());
      const g = dir.clone(); g.y += over * fr * 1.5 * (1 - smooth(u / 0.62)) - 1.25 * over * smooth((u - 0.5) / 0.5); g.addScaledVector(q, -g.dot(q)).normalize(); q.multiplyScalar(R + h).addScaledVector(g, st).normalize();
    }
    return { pts, out, len, over };
  }
  const rn = mulberry(seed * 31 + 5), clumpR = roots(hairM, 26000, mulberry(3)), guides = clumpR.map((r) => ({ r, g: groom(r, rn), ph: rn() * 6.28 }));
  const cell = new Map(), ck = (p) => `${Math.floor(p.x / 0.014)},${Math.floor(p.y / 0.014)},${Math.floor(p.z / 0.014)}`; for (const g of guides) { const k = ck(g.r.p); (cell.get(k) || cell.set(k, []).get(k)).push(g); }
  const near = (p) => { let best = null, bd = 9; const x = Math.floor(p.x / 0.014), y = Math.floor(p.y / 0.014), z = Math.floor(p.z / 0.014); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const g of cell.get(`${x + a},${y + b},${z + c}`) || []) { const d = g.r.p.distanceToSquared(p); if (d < bd) { bd = d; best = g; } } return best; };
  const hairS = roots(hairM, L.hairDensity || 980000, mulberry(21), (p, m, r) => r() < 0.10 + smooth(m / 0.010)).map((r) => {
    const g = groom(r, rn), c = near(r.p);
    if (c) { const off = r.p.clone().sub(c.r.p); g.pts.forEach((p, k) => { const u = k / (g.pts.length - 1), w = 0.72 * smooth(u * 1.5); p.lerp(c.g.pts[k].clone().addScaledVector(off, 1 - 0.72 * u), w); const wave = 0.0042 * g.over * u * Math.sin(u * 6 + c.ph * 0.35 + r.p.x * 30); p.z += wave; p.y += wave * 0.5; const d = p.clone().sub(HC), l = d.length(); d.divideScalar(l); const mn = skullR(d) + 0.0014; if (k && l < mn) p.copy(HC).addScaledVector(d, mn); }); }
    return { pts: g.pts, out: g.out, w0: lerp(0.00020, 0.00048, smooth(r.m / 0.010)), w1: 0.00012, shade: 0.75 + 0.6 * rn(), root: r };
  });
  const hair = ribbons(hairS, L.hair, 0.46, 'hair');
  const short = (rs, f) => rs.map((r) => { const { dir, len, w, lift, K = 4 } = f(r), d = dir.clone().addScaledVector(r.n, -dir.dot(r.n)).normalize(), pts = [], out = []; for (let k = 0; k < K; k++) { const u = k / (K - 1); pts.push(r.p.clone().addScaledVector(d, len * u).addScaledVector(r.n, 0.0002 + len * lift * u * (1 - 0.45 * u))); out.push(r.n); } return { pts, out, w0: w, w1: w * 0.3, shade: 0.7 + 0.6 * rn(), root: r, rootDark: 0.8 }; });
  const beard = ribbons(short(roots(beardM, L.beardDensity || 2300000, mulberry(9), (p, m, r) => r() < 0.12 + smooth(m / 0.008) * (p.y > lt - 0.001 ? 0.95 : 0.8)), (r) => { const st = r.p.y > lt - 0.001 && r.p.z > lz - 0.045; if (L.stache) return { dir: V3(Math.sign(r.p.x) * lerp(0.35, 1.1, smooth(Math.abs(r.p.x) / lw)) + (rn() - 0.5) * 0.3, -1, 0.1), len: lerp(0.013, 0.019, smooth(Math.abs(r.p.x) / lw)) * (0.8 + 0.4 * rn()), w: 0.00030, lift: 0.75, K: 6 }; return { dir: st ? V3(Math.sign(r.p.x) * 0.55 + (rn() - 0.5) * 0.4, -1, 0) : V3(Math.sign(r.p.x) * -0.12 + (rn() - 0.5) * 0.7, -1, -0.15 + (rn() - 0.5) * 0.5), len: (st ? 0.0046 : lerp(0.0036, 0.0068, smooth((lb - r.p.y) / 0.02))) * (0.7 + 0.5 * rn()), w: 0.00019, lift: 0.40 }; }), L.beard, 0.62, 'beard', 0.16);
  const brow = ribbons(short(roots(browM, 5200000, mulberry(13), (p, m, r) => r() < 0.12 + 0.8 * smooth(m / 0.0022)), (r) => { const s = Math.sign(r.p.x), t = clamp((Math.abs(r.p.x) - 0.0105) / 0.046, 0, 1); return { dir: V3(s * lerp(0.35, 1, smooth(t / 0.35)), lerp(1, -0.38, smooth(t / 0.7)) + (rn() - 0.5) * 0.35, 0), len: lerp(0.0062, 0.0078, t) * (0.7 + 0.5 * rn()), w: 0.00017 * (L.stache ? 1.8 : 1), lift: L.stache ? 0.6 : 0.18 }; }), L.brow || '#1c1410', 0.7, 'brow', 0.2);
  const follow = [beard, brow];

  // ---- glasses: clear acetate, softly angular
  if (L.glasses) {
    const g = new THREE.Group(); g.name = 'glasses'; head.add(g);
    const fm = new THREE.MeshPhysicalMaterial({ color: '#e9d8c8', roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.46, depthWrite: false, envMapIntensity: 2.0 }), lm = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#030406'; c.fillRect(0, 0, w, h); const q = c.createLinearGradient(0, 0, w, h * 0.8); q.addColorStop(0.18, 'rgba(120,150,190,0)'); q.addColorStop(0.27, 'rgba(120,150,190,0.17)'); q.addColorStop(0.36, 'rgba(120,150,190,0.03)'); q.addColorStop(0.41, 'rgba(120,150,190,0.10)'); q.addColorStop(0.46, 'rgba(120,150,190,0)'); c.fillStyle = q; c.fillRect(0, 0, w, h); }) });
    const metal = new THREE.MeshStandardMaterial({ color: '#c9c4bc', metalness: 1, roughness: 0.25 }), z0 = eyeR.z + eyeRad + 0.0145, cx = 0.0318, cy = eyY - 0.0035;
    const oct = [[-0.0215, 0.0075], [-0.0150, 0.0185], [0.0000, 0.0212], [0.0160, 0.0192], [0.0248, 0.0085], [0.0222, -0.0075], [0.0125, -0.0198], [-0.0030, -0.0216], [-0.0158, -0.0140]];   // outer side = +x
    const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.renderOrder = 5; g.add(o); return o; }, tube = (pts, r, closed, n = 90, fl = 1) => { const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'centripetal'), n, r, 10, closed); if (fl !== 1) t.scale(1, 1, 1); return t; };
    for (const s of [-1, 1]) {
      const P = oct.map(([x, y]) => V3(s * (cx + x), cy + y, z0 - 3.2 * Math.max(0, x + 0.004) ** 2 - 0.0022 * ((y + 0.0216) < 0.02 ? 1 - (y + 0.0216) / 0.02 : 0)));
      add(tube(P, 0.00155, true, 120), fm).castShadow = false; const c = new THREE.CatmullRomCurve3(P, true, 'centripetal').getPoints(60), sh = new THREE.Shape(c.map((v) => new THREE.Vector2(v.x, v.y))), lg = new THREE.ShapeGeometry(sh), lp = lg.attributes.position; for (let i = 0; i < lp.count; i++) { const x = Math.abs(lp.getX(i)) - cx; lp.setZ(i, z0 - 3.2 * Math.max(0, x + 0.004) ** 2); } { const uv = lg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (lp.getX(i) - s * cx + 0.026) / 0.052, (lp.getY(i) - cy + 0.024) / 0.048); } if (s < 0) lg.index.array.reverse(); lm.side = THREE.DoubleSide; add(lg, lm);
      const h = V3(s * (cx + 0.0246), cy + 0.0105, z0 - 0.0026), t = V3(s * 0.0745, eyY + 0.0105, earZ + 0.030), e = V3(s * 0.0785, eyY + 0.0125, earZ + 0.004);
      add(tube([h, V3(s * (cx + 0.0315), cy + 0.0112, z0 - 0.008), V3(s * 0.0700, cy + 0.0125, eyeR.z - 0.004), t, e, V3(s * 0.0800, eyY - 0.004, earZ - 0.017)], 0.0016, false, 60), fm);
      const hg = add(new THREE.BoxGeometry(0.0026, 0.0040, 0.0052), metal); hg.position.set(s * (cx + 0.0312), cy + 0.0112, z0 - 0.0085);
    }
    add(tube([V3(-cx + 0.0200, cy + 0.0095, z0), V3(-0.006, cy + 0.0118, z0 + 0.0022), V3(0.006, cy + 0.0118, z0 + 0.0022), V3(cx - 0.0200, cy + 0.0095, z0)], 0.0017, false, 24), fm);
  }
  // two buttons on the placket
  { const bm = new THREE.MeshPhysicalMaterial({ color: L.buttons || '#2a2a30', roughness: 0.3, clearcoat: 0.8 }), P = A.shirt_pos; for (const dy of [0.128, 0.175]) { let z = -9; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < 0.02 && Math.abs(P[i + 1] - (nY - dy)) < 0.014) z = Math.max(z, P[i + 2]); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.0022, 20).rotateX(Math.PI / 2), bm); b.position.set(0.0015, nY - dy, z + 0.0006).sub(chest.userData.w); chest.add(b); } }

  // ---- the face: blend the 52 shapes on the CPU, then let beard and brows ride on the skin
  const unit = Object.fromEntries(meta.units.map((u, i) => [u, i])), D = new Float32Array(P0.length), cur = new Float32Array(P0.length); let faceKey = '';
  const headTriIdx = []; { const t = A.tri_body; for (let i = 0; i < t.length; i += 3) if (P0[A.vert[t[i]] * 3 + 1] > nY - 0.03) headTriIdx.push(t[i], t[i + 1], t[i + 2]); }
  const headCorner = []; for (let i = 0; i < A.vert.length; i++) if (P0[A.vert[i] * 3 + 1] > nY + 0.01) headCorner.push(i);
  const neckFade = new Float32Array(P0.length / 3).map((_, v) => smooth((P0[v * 3 + 1] - (nY + 0.012)) / 0.040));   // the face shapes fade out down the neck: a step there shows as a dark broken line
  function setFace(w) {
    D.fill(0); for (const [n, k] of Object.entries(w)) { const u = unit[n]; if (u === undefined || Math.abs(k) < 0.002) continue; const I = A['ui_' + u], Q = A['ud_' + u]; for (let i = 0; i < I.length; i++) { const v = I[i] * 3; D[v] += k * Q[i * 3]; D[v + 1] += k * Q[i * 3 + 1]; D[v + 2] += k * Q[i * 3 + 2]; } }
    for (let i = 0; i < D.length; i++) { D[i] *= neckFade[(i / 3) | 0]; cur[i] = P0[i] + D[i]; }
    for (const m of parts) { const p = m.geometry.attributes.position; for (const i of headCorner) { const v = A.vert[i] * 3; p.array[i * 3] = cur[v]; p.array[i * 3 + 1] = cur[v + 1]; p.array[i * 3 + 2] = cur[v + 2]; } p.needsUpdate = true; }
    const N = weldNormals(cur, A.vert, headTriIdx), na = skin.geometry.attributes.normal; for (const i of headCorner) { na.array[i * 3] = N[i * 3]; na.array[i * 3 + 1] = N[i * 3 + 1]; na.array[i * 3 + 2] = N[i * 3 + 2]; } na.needsUpdate = true;
    for (const m of follow) { const p = m.geometry.attributes.position, b = m.userData.base; for (const s of m.userData.strands) { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { const v = s.root.v[k] * 3, q = s.root.w[k]; x += D[v] * q; y += D[v + 1] * q; z += D[v + 2] * q; } for (let i = s.first; i < s.last; i++) { p.array[i * 3] = b[i * 3] + x; p.array[i * 3 + 1] = b[i * 3 + 1] + y; p.array[i * 3 + 2] = b[i * 3 + 2] + z; } } p.needsUpdate = true; }
  }
  // the old expression channels (human.js EXPR) -> real face muscles
  function faceWeights(e, talk, t, blink, yaw, pit) {
    const w = {}, both = (n, k, sk = 0) => { w[n + 'Left'] = (w[n + 'Left'] || 0) + clamp(k * (1 + sk), 0, 1.2); w[n + 'Right'] = (w[n + 'Right'] || 0) + clamp(k * (1 - sk), 0, 1.2); }, one = (n, k) => { w[n] = (w[n] || 0) + k; };
    const sm = e.smile, open = clamp(e.open, 0, 1), rd = e.round || 0, te = e.teeth || 0;
    if (sm > 0) { both('mouthSmile', sm * 0.72, (e.smirk || 0) * 0.55); both('mouthDimple', sm * 0.25); both('cheekSquint', sm * 0.16); both('mouthUpperUp', sm * open * 0.55); } else both('mouthFrown', -sm * 0.9);
    if (e.smirk && sm < 0.2) one(e.smirk > 0 ? 'mouthSmileLeft' : 'mouthSmileRight', Math.abs(e.smirk) * 0.4);
    const say = talk * (0.55 + 0.45 * Math.sin(t * 17)), vow = talk * (0.5 + 0.5 * Math.sin(t * 7.3 + 1));
    one('jawOpen', clamp(open * 0.62 + (e.jaw || 0) * 0.25 + say * 0.30, 0, 0.95)); one('mouthFunnel', rd * 0.42 + vow * 0.22); one('mouthPucker', rd * 0.2 + talk * 0.12 * Math.max(0, Math.sin(t * 5.1))); both('mouthLowerDown', open * 0.25 * (1 - rd) + te * 0.6 + say * 0.18); both('mouthUpperUp', te * 0.5);
    both('mouthStretch', clamp((e.wide - 0.6) * 0.5, 0, 0.4) + te * 0.5);
    const up = Math.max(0, e.raise), dn = Math.max(0, -e.raise); one('browInnerUp', up * 0.6 + Math.max(0, e.angle) * 0.75); both('browOuterUp', up * 0.8 + Math.abs(e.skew || 0) * 0.35, (e.skew || 0)); both('browDown', dn * 0.7 + Math.max(0, -e.angle) * 0.7 + (e.squint || 0) * 0.12);
    both('eyeSquint', (0.02 + (e.squint || 0) * 0.42 + (e.cheek || 0) * 0.12) * (L.perky ? 0.12 : 1)); both('cheekSquint', (e.cheek || 0) * (L.perky ? 0.06 : 0.22)); both('eyeWide', L.perky ? 1.0 * (1 - blink) : clamp(0.26 + (e.lid - 1) * 1.2, 0, 0.85)); both('eyeBlink', clamp(Math.max(blink, L.perky ? 0 : 0.03 + clamp((1 - e.lid) * 0.9, 0, 1)), 0, 1));
    both('eyeLookDown', clamp(-pit * 2.4, 0, 1) * (1 - blink) * (L.perky ? 0.35 : 1)); both('eyeLookUp', clamp(pit * 2.4, 0, 1) * (1 - blink));
    return w;
  }

  const _q = new THREE.Quaternion(), _e = new THREE.Euler(), qX = (a) => _q.setFromAxisAngle(V3(1, 0, 0), a);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.3, 28), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(128, 128, (g, w) => { g.clearRect(0, 0, w, w); const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(0,0,0,0.42)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); }) })); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.006; blob.renderOrder = 1; root.add(blob);
  function poseHand(Hd, grip, point, spread, thumb = grip) {
    Hd.fingers.forEach((segs, i) => { const g = i === 0 && point ? grip * (1 - point) : grip; segs.forEach((b, k) => { const c = lerp([-0.10, -0.12, -0.10][k], [1.15, 1.45, 0.95][k], g) * (1 + 0.04 * (i - 1)); b.quaternion.copy(b.userData.rest); if (!k) b.quaternion.multiply(_q.setFromAxisAngle(V3(0, 0, 1), Hd.side * (1.5 - i) * -0.07 * (spread - g * 0.6))); b.quaternion.multiply(qX(-c)); }); });
    Hd.thumb.forEach((b, k) => { b.quaternion.copy(b.userData.rest).multiply(qX(-lerp(-0.05, [0.35, 0.55, 0.6][k], thumb))); });
  }
  function ik(Arm, side, targetW, poleW) {                      // two-bone reach that keeps the elbow a hinge
    const par = Arm.clav; par.updateWorldMatrix(true, false); const M = par.matrixWorld.clone().invert(), T = targetW.clone().applyMatrix4(M), S = Arm.sh.position.clone(), [lu, lf] = LEN[side], to = T.sub(S), d = clamp(to.length(), Math.abs(lu - lf) + 1e-3, lu + lf - 1e-4), dir = to.normalize();
    const a = Math.acos(clamp((lu * lu + d * d - lf * lf) / (2 * lu * d), -1, 1)); let pr = poleW.clone().applyMatrix4(M).sub(S); pr.addScaledVector(dir, -pr.dot(dir)); if (pr.lengthSq() < 1e-8) pr = V3(0, 0, -1).cross(dir); pr.normalize();
    const u = dir.clone().multiplyScalar(Math.cos(a)).addScaledVector(pr, Math.sin(a)), f = dir.clone().multiplyScalar(d).addScaledVector(u, -lu).normalize(); const qs = frame(u, f), bend = Math.acos(clamp(u.dot(f), -1, 1)); Arm.sh.quaternion.copy(qs); Arm.el.quaternion.setFromAxisAngle(V3(1, 0, 0), -bend);
  }
  const H = {
    root, P: L, head, headJ, neck, chest, spine, hips, arms, legs, eyes, brows: [], LM, skin, hair, beard, cloth, hd: true, headG: head,
    setSock(side, v) { const i = side === 'L' ? 0 : 1; shoes[i].visible = !v; socks[i].visible = !!v; },
    setSocks(v) { shoes.forEach((q) => { q.visible = !v; }); socks.forEach((q) => { q.visible = !!v; }); },
    update(t, o = {}) {
      if (o.pos) root.position.copy(o.pos); if (o.yaw !== undefined) root.rotation.y = o.yaw; if (o.scale) root.scale.setScalar(o.scale); root.visible = o.visible !== false;
      const e = o.expr || EXPR.neutral, talk = o.talk || 0, br = Math.sin(t * 1.6 + seed) * 0.5 + 0.5, wgt = o.weight || 0, lau = o.laugh || 0, w = o.walk || 0;
      chest.scale.set(1 + br * 0.006, 1 + br * 0.004, 1 + br * 0.012); neck.scale.set(1 / chest.scale.x, 1 / chest.scale.y, 1 / chest.scale.z);
      const lb = lau * (0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 5.2)) * (0.75 + 0.25 * Math.sin(t * 2.3 + seed));
      spine.rotation.set((o.lean || 0) * 0.6 + Math.sin(t * 0.8 + seed) * 0.008 - lau * 0.06 + lb * 0.05, (o.twistY || 0) * 0.5, Math.sin(t * 0.6 + seed * 2) * 0.010 - wgt * 0.035 + (o.side || 0) * 0.5); chest.rotation.set((o.lean || 0) * 0.4, (o.twistY || 0) * 0.5, (o.side || 0) * 0.5); hips.rotation.set(0, 0, wgt * 0.045); hips.position.y = o.sit ? o.sit + 0.07 : hipY;   // seated before the arms reach and the eyes aim
      chest.position.y = (chest.userData.y0 ?? (chest.userData.y0 = chest.position.y)) + lb * 0.010;
      const nod = (o.nod || 0) + Math.sin(t * 0.9 + seed) * 0.016 + talk * 0.03 * Math.sin(t * 9) - lau * 0.1 - lb * 0.05, turn = (o.turn || 0) + Math.sin(t * 0.5 + seed) * 0.025, tilt = (o.tilt || 0) + Math.sin(t * 0.7) * 0.012;
      neck.rotation.set(nod * 0.4, turn * 0.4, tilt * 0.4); headJ.rotation.set(nod * 0.6, turn * 0.6, tilt * 0.6);       // the neck shares the turn
      const blink = Math.max(o.blink || 0, blinkAt(seed, t)); let yaw = 0, pit = 0;
      for (const E of eyes) { yaw = pit = 0; if (o.look) { E.grp.updateWorldMatrix(true, false); const lp = E.grp.worldToLocal(o.look.clone()); yaw = clamp(Math.atan2(lp.x, lp.z), -0.5, 0.5); pit = clamp(Math.atan2(lp.y, Math.hypot(lp.x, lp.z)), -0.4, 0.35); } E.ball.rotation.set(-pit, yaw, 0); }
      const fw = { ...faceWeights(e, talk, t, blink, yaw, pit), ...(o.face || {}) }, key = Object.entries(fw).map(([k, v]) => k[0] + k.length + v.toFixed(3)).join(); if (key !== faceKey) { faceKey = key; setFace(fw); }
      for (const side of ['L', 'R']) {
        const Ar = arms[side], s = side === 'L' ? -1 : 1, a = (o.arms && o.arms[side]) || {}, fk = a.fk || [0.08, 0.1, 0.28, 0], sway = Math.sin(t * 1.6 + seed + (s > 0 ? 0 : 1)) * 0.012;
        const liftK = clamp((Math.max(fk[0], Math.abs(fk[1])) - 0.9) / 1.6, 0, 1) * (a.target ? 0 : 1); Ar.clav.quaternion.copy(Ar.clav.userData.rest).multiply(_q.setFromAxisAngle(V3(0, 0, 1), s * (0.32 * liftK + (a.shrug || 0) * 0.3)));
        Ar.sh.quaternion.setFromEuler(_e.set(-fk[0] + sway, fk[3] || 0, s * (fk[1] + 0.05))); Ar.el.quaternion.setFromEuler(_e.set(-fk[2], 0, 0));
        if (a.target) ik(Ar, side, a.target, a.pole || Ar.sh.getWorldPosition(V3()).add(V3(s * 0.4, -0.2, -0.4)));
        const twist = a.twist ?? s * -Math.PI / 2 * 0.9;                                                     // 0 = palm to the shoulder when the elbow bends, -s*PI = palm away
        Ar.tw.quaternion.setFromAxisAngle(V3(0, 1, 0), (twist - Ar.twist0) * 0.55);
        Ar.wr.quaternion.setFromEuler(_e.set(0, twist, 0)).multiply(qX(a.wrist || 0));
        Ar.want = a.aim ? a.aim.f.clone().normalize() : null; if (a.aim) { Ar.el.updateWorldMatrix(true, false); if (a.easyWrist) { const fd = Ar.wr.getWorldPosition(V3()).sub(Ar.el.getWorldPosition(V3())).normalize(), f0 = Ar.want, an = fd.angleTo(f0), lim = 0.84, to = an > lim ? lim + (an - lim) * 0.25 : an; if (to < an) a.aim.f = f0.clone().applyAxisAngle(f0.clone().cross(fd).normalize(), (an - to) * a.easyWrist); } /* a wrist bends about 70 degrees, no more */ const y = a.aim.f.clone().normalize().negate(), zz = a.aim.p.clone().addScaledVector(y, -a.aim.p.dot(y)).normalize(), x = y.clone().cross(zz), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, zz)); const eq = Ar.el.getWorldQuaternion(new THREE.Quaternion()).invert(); q.premultiply(eq); Ar.wr.quaternion.copy(q); const e2 = new THREE.Euler().setFromQuaternion(q, 'YXZ'); let d = e2.y - Ar.twist0; d = Math.atan2(Math.sin(d), Math.cos(d)); Ar.tw.quaternion.setFromAxisAngle(V3(0, 1, 0), clamp(d, -2.4, 2.4) * 0.55); }
        poseHand(Ar.hand, a.grip ?? 0.2, a.point || 0, a.spread || 0, a.thumb);
      }
      const cyc = ((o.phase || 0) % 1 + 1) % 1, gs = (x, m, sd) => Math.exp(-0.5 * ((x - m) / sd) ** 2);       // the gait curves of human.js
      const gait = (p) => [(10 + 20 * Math.cos(2 * Math.PI * p) + 6 * gs(p, 0.86, 0.08)) * D2R, (15 * gs(p, 0.14, 0.07) + 60 * gs(p, 0.72, 0.11) + 4) * D2R, (-6 * gs(p, 0.02, 0.04) + 9 * gs(p, 0.42, 0.1) - 17 * gs(p, 0.62, 0.05) + 4 * gs(p, 0.85, 0.08)) * D2R];
      for (const side of ['L', 'R']) {
        const Lg = legs[side], s = side === 'L' ? 1 : -1, set = (b, x, z) => b.quaternion.setFromEuler(_e.set(x, 0, z)).multiply(b.userData.rest);
        if (o.legs) { const u = o.legs[side]; set(Lg.hp, -u.hip, s * -(u.out ?? 0.06)); set(Lg.kn, u.knee, 0); set(Lg.an, -(u.foot || 0), 0); if (u.hpQ) { Lg.hp.quaternion.copy(u.hpQ); Lg.kn.quaternion.copy(u.knQ); } if (u.anQ) Lg.an.quaternion.copy(u.anQ); continue; }
        if (o.sit) { const sp = o.spread ?? 0.1; set(Lg.hp, -1.5, -s * sp); set(Lg.kn, o.legsOut ? 0.06 : 1.5 + (o.tuck || 0) * (s > 0 ? 1 : 0.6), 0); set(Lg.an, 0, s * sp); continue; }
        const relax = Math.max(0, wgt * s) * 0.22 * (1 - w), [gh2, gk, ga] = gait((cyc + (s > 0 ? 0 : 0.5)) % 1);
        set(Lg.hp, -(gh2 * w) - relax * 0.45, s * 0.045 - wgt * 0.045 * (1 - w)); const kx = gk * w + 0.03 * (1 - w) + relax; set(Lg.kn, kx, 0); set(Lg.an, -ga * w - (1 - w) * kx * 0.3, -s * 0.045);
      }
      if (w > 0 && !o.sit) { const a2 = 2 * Math.PI * cyc; hips.rotation.y = Math.sin(a2) * 4 * D2R * w; hips.rotation.z += Math.sin(2 * a2) * 2.5 * D2R * w; spine.rotation.y = -Math.sin(a2) * 5 * D2R * w; spine.rotation.x += 3 * D2R * w;
        for (const side of ['L', 'R']) { const u = o.arms && o.arms[side]; if (u && u.target) continue; const sw = Math.sin(a2 + Math.PI / 2) * (side === 'L' ? 1 : -1) * 0.32 * w; arms[side].sh.rotation.x -= sw; arms[side].el.rotation.x -= (0.12 + Math.max(0, sw) * 0.5) * w; } }
    },
  };
  for (const side of ['L', 'R']) arms[side].twist0 = new THREE.Euler().setFromQuaternion(arms[side].hc, 'YXZ').y;   // the forearm's twist in the mesh's own pose
  H.update(0); return H;
}
