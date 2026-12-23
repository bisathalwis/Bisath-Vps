// Episode 24: the tickle robot. An invented machine: a teal enamel boiler on three ball wheels, a dark visor with two
// glowing eyes, and eight foam hands on bendy hoses. A foam hand: origin at the wrist, fingers along +Y, palm to +Z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, lerp, smooth, clamp, mulberry, mesh, canvasTex } from '../core.js';

export const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, metalness: 0, ...o });
let _fb = null;
const foamBump = () => _fb || (_fb = canvasTex(256, 256, (g, w, h) => { const r = mulberry(5); g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const s = 0.8 + 2.6 * r() ** 3; g.fillStyle = `rgba(${r() > 0.35 ? '30,30,30' : '235,235,235'},${0.25 + 0.5 * r()})`; g.beginPath(); g.arc(r() * w, r() * h, s, 0, 7); g.fill(); } }, { repeat: [2, 2], srgb: false }));
export const foamMat = (color) => phys(color, { roughness: 0.95, bumpMap: foamBump(), bumpScale: 1.6, sheen: 0.8, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.5) });

export function makeFoamHand(color = '#ff7a1f', side = 1, mat = foamMat(color)) {
  const g = new THREE.Group(); g.name = 'foamHand';
  const palm = mesh(g, new RoundedBoxGeometry(0.112, 0.118, 0.054, 6, 0.026), mat, [0, 0.070, 0]); palm.name = 'foamPalm';
  mesh(g, new THREE.SphereGeometry(1, 20, 14).scale(0.030, 0.042, 0.020), mat, [side * 0.030, 0.050, 0.020]);            // the thumb's cushion
  const F = [];
  [-0.0405, -0.0135, 0.0135, 0.0405].forEach((x, i) => {
    const L = [0.046, 0.054, 0.052, 0.040][side > 0 ? i : 3 - i], a = new THREE.Group(); a.position.set(x, 0.122, 0); g.add(a);
    mesh(a, new THREE.CapsuleGeometry(0.0148, L, 6, 14), mat, [0, L / 2, 0]); const b = new THREE.Group(); b.position.y = L; a.add(b); mesh(b, new THREE.CapsuleGeometry(0.0142, L * 0.78, 6, 14), mat, [0, L * 0.39, 0]);
    F.push({ a, b, i, x });
  });
  const th = new THREE.Group(); th.position.set(side * 0.050, 0.045, 0.006); g.add(th); mesh(th, new THREE.CapsuleGeometry(0.0165, 0.040, 6, 14), mat, [0, 0.022, 0]); const tb = new THREE.Group(); tb.position.y = 0.046; th.add(tb); mesh(tb, new THREE.CapsuleGeometry(0.0155, 0.030, 6, 14), mat, [0, 0.017, 0]);
  mesh(g, new THREE.CylinderGeometry(0.036, 0.040, 0.026, 28), phys('#f4efe4', { roughness: 0.35, clearcoat: 0.6 }), [0, 0.004, 0]); mesh(g, new THREE.CylinderGeometry(0.026, 0.026, 0.020, 20), phys('#3a3f48', { metalness: 0.8, roughness: 0.35 }), [0, -0.018, 0]);
  g.traverse((m) => { m.userData.noBody = false; });
  // curl 0 flat .. 1 fist; wig = how much the fingers dance, sp = spread
  g.userData.set = (t, { curl = 0.25, wig = 0, sp = 0.5, ph = 0, rate = 5.5 } = {}) => {
    for (const { a, b, i } of F) { const k = clamp(curl + wig * 0.32 * Math.sin(2 * Math.PI * rate * t + ph + i * 1.35), -0.12, 1); a.rotation.set(k * 1.25, 0, -(i - 1.5) * 0.11 * sp * (1 - k)); b.rotation.set(k * 1.35, 0, 0); }
    const kt = clamp(curl * 0.9 + wig * 0.18 * Math.sin(2 * Math.PI * rate * t + ph + 4), 0, 1); th.rotation.set(0.15 + kt * 0.5, 0, -side * lerp(0.95, 0.25, kt)); tb.rotation.set(kt * 0.7, 0, 0);
  };
  g.userData.set(0); return g;
}

// a bendy ribbed hose between two points, leaving along d0 and arriving along d1
export function makeHose(r = 0.021, rings = 96, seg = 12, mat = phys('#4a4f5a', { roughness: 0.38, metalness: 0.35, clearcoat: 0.5 })) {
  const n = rings * seg, geo = new THREE.BufferGeometry(), P = new Float32Array(n * 3), N = new Float32Array(n * 3), ix = [];
  for (let i = 0; i < rings - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; ix.push(a, b, a + seg, b, b + seg, a + seg); }
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setIndex(ix);
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.name = 'hose';
  const _p = v3(), T = v3(), U = v3(), B = v3();
  m.userData.set = (S, d0, E, d1, k = 0.45, sag = 0, wob = 0, t = 0) => {
    const L = S.distanceTo(E) * k + 0.05, A = S.clone().addScaledVector(d0, L), C = E.clone().addScaledVector(d1, -L); A.y -= sag; C.y -= sag;
    const at = (u, o) => { const q = 1 - u; o.set(0, 0, 0).addScaledVector(S, q * q * q).addScaledVector(A, 3 * q * q * u).addScaledVector(C, 3 * q * u * u).addScaledVector(E, u * u * u); if (wob) { const e = Math.sin(Math.PI * u) * wob; o.x += e * Math.sin(u * 9 + t * 7); o.y += e * Math.cos(u * 7 + t * 6); } return o; };
    const len = S.distanceTo(E); U.set(0.2, 1, 0.1); const prev = v3(), next = v3();
    for (let i = 0; i < rings; i++) {
      const u = i / (rings - 1); at(Math.max(0, u - 0.004), prev); at(Math.min(1, u + 0.004), next); T.copy(next).sub(prev).normalize(); U.addScaledVector(T, -U.dot(T)); if (U.lengthSq() < 1e-6) U.set(1, 0, 0).addScaledVector(T, -T.x); U.normalize(); B.copy(T).cross(U); at(u, _p);
      const rr = r * (i % 2 ? 1.12 : 0.88);
      for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = (i * seg + j) * 3; const nx = U.x * c + B.x * s, ny = U.y * c + B.y * s, nz = U.z * c + B.z * s; P[q] = _p.x + nx * rr; P[q + 1] = _p.y + ny * rr; P[q + 2] = _p.z + nz * rr; N[q] = nx; N[q + 1] = ny; N[q + 2] = nz; }
    }
    void len; geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
  };
  return m;
}
// aim a foam hand: wrist at p, fingers along f, palm facing n (all in the parent's space)
const _m = new THREE.Matrix4();
export function aimHand(h, p, f, n) { const y = f.clone().normalize(), z = n.clone().addScaledVector(y, -n.dot(y)).normalize(), x = y.clone().cross(z); h.position.copy(p); h.quaternion.setFromRotationMatrix(_m.makeBasis(x, y, z)); }

export function makeRobot() {
  const g = new THREE.Group(); g.name = 'robot'; const body = new THREE.Group(); g.add(body);
  const teal = phys('#2fb5a4', { roughness: 0.30, clearcoat: 0.8, clearcoatRoughness: 0.12 }), cream = phys('#fff0d2', { roughness: 0.35, clearcoat: 0.6 }), steel = phys('#b9c0c8', { metalness: 0.95, roughness: 0.28 }), dark = phys('#22262e', { roughness: 0.4, clearcoat: 0.5 }), pink = phys('#ff5a86', { roughness: 0.35, clearcoat: 0.6 });
  const lathe = (pts, m, n = 64) => mesh(body, new THREE.LatheGeometry(pts.map((q) => new THREE.Vector2(...q)), n), m);
  lathe([[0, 0.13], [0.20, 0.13], [0.255, 0.15], [0.285, 0.20], [0.30, 0.32], [0.305, 0.50], [0.30, 0.68], [0.285, 0.78], [0.25, 0.835], [0.20, 0.85], [0, 0.85]], teal);
  lathe([[0.303, 0.455], [0.313, 0.46], [0.313, 0.535], [0.303, 0.54]], cream); lathe([[0.288, 0.185], [0.300, 0.19], [0.304, 0.225], [0.296, 0.235]], steel);
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; for (const [y, r] of [[0.255, 0.2945], [0.735, 0.2935]]) mesh(body, new THREE.SphereGeometry(0.0075, 10, 8), steel, [Math.sin(a) * r, y, Math.cos(a) * r]); }
  // neck and head: a wide dome with a wrap-around visor
  const neck = mesh(body, new THREE.CylinderGeometry(0.105, 0.125, 0.09, 40), dark, [0, 0.885, 0]); void neck;
  const head = new THREE.Group(); head.position.y = 0.93; body.add(head);
  mesh(head, new THREE.SphereGeometry(1, 56, 40).scale(0.255, 0.195, 0.225), teal, [0, 0.165, 0]); mesh(head, new THREE.TorusGeometry(0.226, 0.013, 12, 64).rotateX(Math.PI / 2).scale(1, 1, 0.885), cream, [0, 0.055, 0]);
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const vg = new THREE.SphereGeometry(1, 64, 32, Math.PI * 0.5 - 0.98, 1.96, Math.PI * 0.5 - 0.50, 0.92).scale(0.2625, 0.202, 0.2325);
  const visor = mesh(head, vg, phys('#05070a', { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 2.2 }), [0, 0.165, 0]); visor.name = 'visor';
  { const pts = []; const R = (a, b) => v3(0.2635 * Math.cos(b) * Math.sin(a), 0.165 + 0.203 * Math.sin(b), 0.2335 * Math.cos(b) * Math.cos(a)); const A = 0.985, b0 = -0.42, b1 = 0.50; for (let i = 0; i <= 20; i++) pts.push(R(-A + 2 * A * i / 20, b1)); for (let i = 1; i <= 8; i++) pts.push(R(A, lerp(b1, b0, i / 8))); for (let i = 1; i <= 20; i++) pts.push(R(A - 2 * A * i / 20, b0)); for (let i = 1; i < 8; i++) pts.push(R(-A, lerp(b0, b1, i / 8))); mesh(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'centripetal'), 160, 0.0095, 10, true), cream); }
  for (const s of [-1, 1]) { const e = mesh(head, new THREE.CylinderGeometry(0.052, 0.060, 0.045, 32).rotateZ(Math.PI / 2), pink, [s * 0.262, 0.165, 0]); mesh(e, new THREE.CylinderGeometry(0.024, 0.024, 0.05, 20).rotateZ(Math.PI / 2), steel, [s * 0.004, 0, 0]); }
  const ant = new THREE.Group(); ant.position.set(0, 0.352, 0); head.add(ant); mesh(ant, new THREE.CylinderGeometry(0.020, 0.026, 0.022, 20), steel, [0, 0.004, 0]);
  { const P = []; for (let i = 0; i <= 70; i++) { const a = i / 70 * Math.PI * 2 * 6; P.push(v3(0.0095 * Math.cos(a), 0.012 + 0.105 * i / 70, 0.0095 * Math.sin(a))); } mesh(ant, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 220, 0.0024, 6), steel); }
  const bulbM = phys('#ff5a86', { emissive: '#ff2f6a', emissiveIntensity: 1.6, roughness: 0.2, clearcoat: 1 }); mesh(ant, new THREE.SphereGeometry(0.025, 24, 18), bulbM, [0, 0.140, 0]);
  // a round gauge on the belly, stencilled number
  mesh(body, new THREE.CylinderGeometry(0.078, 0.078, 0.024, 44).rotateX(Math.PI / 2), steel, [0, 0.335, 0.298]);
  mesh(body, new THREE.CircleGeometry(0.068, 44), phys('#fff', { roughness: 0.4, map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h); c.translate(w / 2, h / 2); for (let i = 0; i <= 10; i++) { const a = -2.2 + 4.4 * i / 10; c.strokeStyle = i > 7 ? '#e8364e' : '#27303a'; c.lineWidth = i % 5 ? 5 : 9; c.beginPath(); c.moveTo(Math.sin(a) * 88, -Math.cos(a) * 88); c.lineTo(Math.sin(a) * 112, -Math.cos(a) * 112); c.stroke(); } c.fillStyle = '#27303a'; c.font = '900 58px Inter'; c.textAlign = 'center'; c.fillText('HA', 0, 78); }) }), [0, 0.335, 0.3105]);
  const nd = new THREE.Group(); nd.position.set(0, 0.335, 0.313); body.add(nd); mesh(nd, new THREE.BoxGeometry(0.006, 0.056, 0.003), phys('#e8364e'), [0, 0.022, 0]); mesh(nd, new THREE.CylinderGeometry(0.009, 0.009, 0.006, 16).rotateX(Math.PI / 2), dark);
  // legs with ball wheels
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2, x = Math.sin(a) * 0.19, z = Math.cos(a) * 0.19; mesh(g, new THREE.CylinderGeometry(0.028, 0.034, 0.07, 20), dark, [x, 0.115, z]); mesh(g, new THREE.SphereGeometry(0.048, 28, 20), phys('#ff5a86', { roughness: 0.5 }), [x, 0.048, z]); }
  // eight shoulder sockets, four a side, front to back and high to low
  const socks = []; for (const s of [-1, 1]) for (const [y, a] of [[0.735, 0.95], [0.655, 1.75], [0.62, 0.62], [0.57, 1.30]]) { const d = v3(s * Math.sin(a), 0.10, Math.cos(a)).normalize(), p = v3(s * Math.sin(a) * 0.300, y, Math.cos(a) * 0.300); const c = mesh(body, new THREE.CylinderGeometry(0.031, 0.038, 0.034, 24), pink, p.toArray()); c.quaternion.setFromUnitVectors(v3(0, 1, 0), d); socks.push({ p: p.clone().addScaledVector(d, 0.012), d, s }); }
  const cols = ['#ff7a1f', '#ffc21f', '#ff5a86', '#7ed957', '#ffc21f', '#ff7a1f', '#7ed957', '#ff5a86'];
  const hands = socks.map((s, i) => { const h = makeFoamHand(cols[i], s.s); h.userData.color = cols[i]; return h; }), hoses = socks.map(() => makeHose());
  // eyes: open 0..1.2, happy 0..1 (arched), angle (sly brows), look x,y, glow 0..1
  let key = '';
  function eyes({ open = 1, happy = 0, angle = 0, x = 0, y = 0, glow = 1, wide = 1 } = {}) {
    const k = [open, happy, angle, x, y, glow, wide].map((q) => q.toFixed(3)).join(); if (k === key) return; key = k;
    const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = '#04060a'; c.fillRect(0, 0, 512, 256); c.globalAlpha = 0.05 * glow; c.fillStyle = '#9ff'; for (let yy = 0; yy < 256; yy += 8) c.fillRect(0, yy, 512, 2); c.globalAlpha = glow;
    for (const s of [-1, 1]) {
      c.save(); c.translate(256 + s * 82 + x * 34, 132 - y * 26); c.shadowColor = '#ffb02a'; c.shadowBlur = 26; c.fillStyle = '#ffd25a'; c.strokeStyle = '#ffd25a'; const rx = 40 * wide, ry = 54 * open;
      if (happy > 0.5) { c.lineWidth = 24; c.lineCap = 'round'; c.beginPath(); c.arc(0, 26, 38, Math.PI * 1.12, Math.PI * 1.88); c.stroke(); } else { c.beginPath(); c.ellipse(0, 0, rx, Math.max(5, ry), 0, 0, 7); c.save(); c.clip(); c.fillRect(-60, -70, 120, 140); c.shadowBlur = 0; if (angle) { c.fillStyle = '#04060a'; c.beginPath(); const lift = -ry + 60 * Math.abs(angle) * 0.35; c.moveTo(-70, lift - s * 46 * angle - 0); c.lineTo(70, lift + s * 46 * angle * -1 * -1 * -1 + 0); c.lineTo(70, -120); c.lineTo(-70, -120); c.fill(); } c.restore(); }
      c.restore();
    }
    tex.needsUpdate = true;
  }
  eyes();
  return { g, body, head, ant, nd, bulbM, hands, hoses, socks, eyes, visor,
    socket(i) { body.updateWorldMatrix(true, false); const q = body.getWorldQuaternion(new THREE.Quaternion()); return { p: body.localToWorld(socks[i].p.clone()), d: socks[i].d.clone().applyQuaternion(q), s: socks[i].s }; } };
}
