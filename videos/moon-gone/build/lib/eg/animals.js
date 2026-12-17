// Animals for the long video (part of the realistic world): wolves, mixed dogs, a poodle that morphs into a lean
// wolf-like dog, deer, a cat, a rat, a mouse and pigeons. Built from smooth shapes with fur-like materials; a trot
// gait cycle (diagonal leg pairs) driven by phase = distance / stride. Everything is a pure function of its inputs.
import * as THREE from 'three';
import { v3, lerp, clamp, mesh, mulberry, noiseTex } from '../core.js';

const K = {
  //          len   hgt   leg  head  snout  ear   tail  colour     belly      fluff
  wolf:   { L: 1.05, H: 0.78, l: 0.46, hd: 0.15, sn: 0.17, ear: 0.09, tl: 0.5, c: '#8a7f72', b: '#d8cfc2', fl: 0, bush: 1 },
  lab:    { L: 0.95, H: 0.6, l: 0.33, hd: 0.14, sn: 0.12, ear: 0.07, tl: 0.42, c: '#c8a060', b: '#e0c48a', fl: 0, bush: 0.3, flop: 1 },
  mutt:   { L: 0.85, H: 0.55, l: 0.31, hd: 0.13, sn: 0.12, ear: 0.07, tl: 0.38, c: '#3a3028', b: '#a08060', fl: 0, bush: 0.4 },
  terrier:{ L: 0.55, H: 0.36, l: 0.19, hd: 0.1, sn: 0.08, ear: 0.06, tl: 0.2, c: '#e8e0d0', b: '#f4efe6', fl: 0, bush: 0.2, patch: '#8a5a3a' },
  poodle: { L: 0.7, H: 0.55, l: 0.33, hd: 0.12, sn: 0.1, ear: 0.08, tl: 0.22, c: '#f2efe8', b: '#ffffff', fl: 1, bush: 0, flop: 1 },
  deer:   { L: 1.25, H: 1.15, l: 0.75, hd: 0.13, sn: 0.16, ear: 0.13, tl: 0.14, c: '#9a6a42', b: '#e8dccb', fl: 0, bush: 0, slim: 1 },
  cat:    { L: 0.48, H: 0.3, l: 0.16, hd: 0.085, sn: 0.035, ear: 0.05, tl: 0.42, c: '#c07838', b: '#f0d8b8', fl: 0, bush: 0.1, stripes: 1 },
  rat:    { L: 0.2, H: 0.09, l: 0.04, hd: 0.04, sn: 0.035, ear: 0.022, tl: 0.2, c: '#6a625a', b: '#a49a90', fl: 0, bush: 0, thin: 1 },
  lion:   { L: 1.75, H: 1.05, l: 0.5, hd: 0.2, sn: 0.15, ear: 0.07, tl: 0.85, c: '#b98a4c', b: '#dcc29a', fl: 0, bush: 0.15, mane: '#6a4a26' },
  zebra:  { L: 1.5, H: 1.35, l: 0.78, hd: 0.15, sn: 0.26, ear: 0.12, tl: 0.42, c: '#ecebe4', b: '#f4f2ea', fl: 0, bush: 0, slim: 1, stripes: 'rgba(16,16,18,0.92)' },
  mouse:  { L: 0.1, H: 0.045, l: 0.02, hd: 0.022, sn: 0.016, ear: 0.016, tl: 0.09, c: '#8a7a6a', b: '#c8bcb0', fl: 0, bush: 0, thin: 1 },
};
const _fur = new Map();
function furMat(c, seed, stripes) {
  const k = `${c}|${seed % 3}|${stripes || 0}`;
  if (_fur.has(k)) return _fur.get(k);
  const map = noiseTex(c, 0.12, seed % 3 + 5, 256, stripes ? 0 : 40);
  if (stripes) { const cv = map.image; const g = cv.getContext('2d'); g.fillStyle = typeof stripes === 'string' ? stripes : 'rgba(90,40,10,0.45)'; const nS = typeof stripes === 'string' ? 22 : 14; for (let i = 0; i < nS; i++) g.fillRect(0, i * (256 / nS) + 3, cv.width, typeof stripes === 'string' ? 6 : 7); map.needsUpdate = true; }
  const m = new THREE.MeshPhysicalMaterial({ map, roughness: 0.95, sheen: 0.8, sheenRoughness: 0.6, sheenColor: new THREE.Color(c).offsetHSL(0, -0.1, 0.15) });
  _fur.set(k, m); return m;
}
const lerpC = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
function mix(a, b, k) { const o = {}; for (const key in a) o[key] = typeof a[key] === 'number' ? lerp(a[key], b[key] ?? a[key], k) : (k < 0.5 ? a[key] : b[key] ?? a[key]); return o; }

// a soft capsule along +z
const cap = (r, len, seg = 18) => new THREE.CapsuleGeometry(r, len, 6, seg).rotateX(Math.PI / 2);

export function makeAnimal(kind = 'wolf', seed = 1, { to = null } = {}) {
  const root = new THREE.Group(); root.name = kind;
  const A = to ? null : K[kind];
  const eyeM = new THREE.MeshPhysicalMaterial({ color: '#120c08', roughness: 0.05, clearcoat: 1 });
  const noseM = new THREE.MeshPhysicalMaterial({ color: '#1a1412', roughness: 0.35, clearcoat: 0.6 });
  const pinkM = new THREE.MeshStandardMaterial({ color: '#c89088', roughness: 0.6 });
  let parts = null;
  // (re)build the body for a parameter set P (the poodle morph rebuilds only at a few steps)
  function build(P) {
    if (parts) root.remove(parts.g);
    const g = new THREE.Group(); root.add(g);
    const fur = furMat(P.c, seed, P.stripes), belly = furMat(P.b, seed + 1);
    const bodyR = (P.H - P.l) * (P.slim ? 0.34 : P.thin ? 0.55 : 0.42);
    const body = new THREE.Group(); body.position.y = P.l + bodyR * 0.95; g.add(body);
    const torso = mesh(body, cap(bodyR, P.L * 0.62), fur, [0, 0, 0]); torso.scale.set(P.thin ? 0.9 : 0.82, 1, 1);
    mesh(body, cap(bodyR * 0.8, P.L * 0.5), belly, [0, -bodyR * 0.25, 0]).scale.set(0.78, 0.8, 1);
    if (P.thin) torso.scale.set(1, 0.9, 1.05);
    // neck + head
    const neck = new THREE.Group(); neck.position.set(0, bodyR * 0.45, P.L * 0.36); body.add(neck);
    const nl = P.slim ? P.hd * 3.2 : P.hd * 1.4;
    const nm = mesh(neck, cap(bodyR * (P.slim ? 0.42 : 0.62), nl), fur, [0, nl * 0.35, nl * 0.25]); nm.rotation.x = -0.9 + (P.slim ? -0.25 : 0);
    const head = new THREE.Group(); head.position.set(0, nl * 0.8, nl * 0.55); neck.add(head);
    const skull = mesh(head, new THREE.SphereGeometry(P.hd, 28, 20), fur, [0, 0, 0]); skull.scale.set(0.95, 0.92, 1.05);
    const sn = mesh(head, cap(P.hd * (P.thin ? 0.35 : 0.48), P.sn, 14), fur, [0, -P.hd * 0.25, P.hd * 0.55 + P.sn * 0.45]); sn.scale.set(1, 0.85, 1);
    mesh(head, new THREE.SphereGeometry(P.hd * 0.17, 14, 10), noseM, [0, -P.hd * 0.18, P.hd * 0.6 + P.sn + P.hd * 0.2]);
    for (const s of [-1, 1]) {
      mesh(head, new THREE.SphereGeometry(P.hd * 0.13, 14, 10), eyeM, [s * P.hd * 0.42, P.hd * 0.18, P.hd * 0.78], { cast: false });
      const ear = new THREE.Mesh(new THREE.ConeGeometry(P.ear * 0.55, P.ear * 1.4, 12), fur); ear.castShadow = true;
      if (P.flop) { ear.position.set(s * P.hd * 0.85, -P.hd * 0.05, 0); ear.rotation.set(0, 0, s * 2.7); ear.scale.set(1, 1.2, 0.5); }
      else { ear.position.set(s * P.hd * 0.55, P.hd * 0.85, -P.hd * 0.1); ear.rotation.set(-0.15, 0, -s * 0.25); ear.scale.set(1, 1, 0.55); }
      if (P.thin) { ear.geometry = new THREE.SphereGeometry(P.ear, 12, 10); ear.material = pinkM; ear.scale.set(1, 1, 0.35); ear.position.set(s * P.hd * 0.6, P.hd * 0.7, -P.hd * 0.1); }
      head.add(ear);
    }
    // legs: upper + lower, hips/shoulders at the body ends
    const legs = [];
    for (const [fx, fz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const hip = new THREE.Group(); hip.position.set(fx * bodyR * 0.5, -bodyR * 0.3, fz * P.L * 0.34); body.add(hip);
      const up = (body.position.y - bodyR * 0.3) * 0.52, lo = (body.position.y - bodyR * 0.3) * 0.48;
      const r = Math.max(0.006, (P.slim ? 0.11 : P.thin ? 0.22 : 0.17) * bodyR);
      mesh(hip, new THREE.CylinderGeometry(r * 1.35, r, up, 12), fur, [0, -up / 2, 0]);
      const knee = new THREE.Group(); knee.position.y = -up; hip.add(knee);
      mesh(knee, new THREE.CylinderGeometry(r, r * 0.8, lo, 12), fur, [0, -lo / 2, 0]);
      const paw = mesh(knee, new THREE.SphereGeometry(r * 1.25, 12, 8), P.thin ? pinkM : fur, [0, -lo + r * 0.6, r * 0.5]); paw.scale.set(1, 0.6, 1.5);
      legs.push({ hip, knee, paw, front: fz > 0, side: fx });
    }
    // tail: three segments
    const tail = []; let par = body; const tr = P.thin ? bodyR * 0.12 : bodyR * (0.22 + 0.25 * P.bush);
    for (let i = 0; i < 3; i++) {
      const seg = new THREE.Group(); seg.position.set(0, i === 0 ? bodyR * 0.35 : 0, i === 0 ? -P.L * 0.42 : -P.tl / 3); par.add(seg);
      mesh(seg, cap(tr * (1 - i * 0.18), P.tl / 3, 12), fur, [0, 0, -P.tl / 6]); tail.push(seg); par = seg;
    }
    // poodle puffs (shrink away with the morph)
    const puffs = [];
    if (P.fl > 0.02) for (const [x, y, z, s] of [[0, 0.1, 0.12, 1.3], [0, 0.05, -0.15, 1.1], [0, 0.28, 0.02, 0.9]]) puffs.push(mesh(body, new THREE.IcosahedronGeometry(bodyR * s * P.fl, 2), belly, [x, y * P.L, z * P.L]));
    if (P.fl > 0.02) { puffs.push(mesh(head, new THREE.IcosahedronGeometry(P.hd * 0.8 * P.fl, 2), belly, [0, P.hd * 0.75, 0])); for (const L2 of legs) puffs.push(mesh(L2.knee, new THREE.IcosahedronGeometry(bodyR * 0.32 * P.fl, 1), belly, [0, -(body.position.y - bodyR * 0.3) * 0.36, 0])); }
    if (P.fl > 0.02) puffs.push(mesh(tail[2], new THREE.IcosahedronGeometry(bodyR * 0.45 * P.fl, 2), belly, [0, 0, -P.tl / 3]));
    if (P.mane) { const mm = furMat(P.mane, seed + 2); const mn = mesh(head, new THREE.IcosahedronGeometry(P.hd * 1.55, 3), mm, [0, -P.hd * 0.1, -P.hd * 0.35]); mn.scale.set(1.05, 1.1, 0.85); const mn2 = mesh(neck, new THREE.IcosahedronGeometry(bodyR * 0.85, 3), mm, [0, nl * 0.45, nl * 0.3]); mn2.scale.set(0.95, 1.15, 1); }
    parts = { g, body, neck, head, legs, tail, P, bodyR };
  }
  let built = -1;
  const P0 = A || K[kind];
  if (!to) build(P0);
  // o: { walk 0..1, phase (cycles), look (yaw offset of the head), sit 0..1 (sit up on the back legs), morph 0..1, tailWag }
  function update(t, o = {}) {
    if (to) { const step = Math.round(clamp(o.morph || 0, 0, 1) * 6); if (step !== built) { build(mix(K[kind], K[to], step / 6)); built = step; } }
    const { body, neck, head, legs, tail, P, bodyR } = parts;
    const w = o.walk || 0, ph = (o.phase || 0) * Math.PI * 2, sit = o.sit || 0;
    for (const L of legs) {
      const p = ph + (L.front === (L.side > 0) ? 0 : Math.PI);
      L.hip.rotation.x = w * 0.45 * Math.sin(p) + (L.front ? 0 : sit * 1.2);
      L.knee.rotation.x = w * (L.front ? -0.7 : 0.7) * Math.max(0, Math.cos(p)) + (L.front ? 0 : -sit * 2.2);
      if (L.front && sit) { L.hip.rotation.x = -sit * 1.0; L.knee.rotation.x = -sit * 0.6; }
    }
    body.rotation.x = -sit * 1.05 + w * 0.02 * Math.sin(ph * 2);
    neck.rotation.x = sit * 0.9 + (o.nod || 0); neck.rotation.y = (o.look || 0) * 0.6; head.rotation.y = (o.look || 0) * 0.4; head.rotation.x = (o.headDown || 0);
    const wag = o.tailWag ?? 0.2;
    tail.forEach((s, i) => { s.rotation.x = (i === 0 ? (P.bush > 0.5 ? 0.5 : -0.35) + sit * 1.3 : 0.12) + 0.05 * Math.sin(t * 2 + i); s.rotation.y = wag * Math.sin(t * 9 + i * 0.8) * (i + 1) * 0.25; });
    // ground the lowest paw
    root.updateMatrixWorld(true);
    let lo = 1e9; const q = v3();
    for (const L of legs) { L.paw.getWorldPosition(q); lo = Math.min(lo, q.y - L.paw.geometry.parameters.radius * L.paw.scale.y * L.paw.parent.matrixWorld.getMaxScaleOnAxis()); }
    if (o.sit) for (const L of legs) if (!L.front) { L.knee.getWorldPosition(q); lo = Math.min(lo, q.y - 0.01); }
    { const rw = root.getWorldPosition(v3()).y + (o.floor || 0), sc = root.matrixWorld.getMaxScaleOnAxis(); body.position.y += (rw - lo + 0.002) / sc; }
    root.updateMatrixWorld(true);
  }
  update(0, {});
  return { root, update, get P() { return parts.P; } };
}

// pigeons: a plump grey bird; flap 0..1 opens the wings
export function makePigeon(seed = 1) {
  const root = new THREE.Group();
  const grey = new THREE.MeshPhysicalMaterial({ map: noiseTex('#8a8e96', 0.1, seed, 128), roughness: 0.8, sheen: 0.6, sheenColor: new THREE.Color('#7ac0a0') });
  const dark = new THREE.MeshStandardMaterial({ color: '#4a4e58', roughness: 0.7 });
  const b = mesh(root, new THREE.SphereGeometry(0.08, 20, 14), grey, [0, 0.11, 0]); b.scale.set(0.8, 0.85, 1.4);
  mesh(root, new THREE.SphereGeometry(0.045, 16, 12), dark, [0, 0.2, 0.08]);
  mesh(root, new THREE.ConeGeometry(0.01, 0.03, 8).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2a2422' }), [0, 0.195, 0.135]);
  for (const s of [-1, 1]) mesh(root, new THREE.SphereGeometry(0.007, 8, 6), new THREE.MeshStandardMaterial({ color: '#ff7a20', roughness: 0.2 }), [s * 0.03, 0.21, 0.11], { cast: false });
  const wings = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(s * 0.05, 0.14, 0.02); root.add(w); const m = mesh(w, new THREE.SphereGeometry(0.07, 14, 8), dark, [s * 0.04, 0, -0.03]); m.scale.set(1, 0.15, 1.5); return [w, s]; });
  mesh(root, new THREE.BoxGeometry(0.06, 0.01, 0.09), dark, [0, 0.1, -0.13]);
  for (const s of [-1, 1]) mesh(root, new THREE.CylinderGeometry(0.004, 0.004, 0.05, 6), new THREE.MeshStandardMaterial({ color: '#c05a5a' }), [s * 0.025, 0.025, 0]);
  return { root, update: (t, { flap = 0 } = {}) => { for (const [w, s] of wings) w.rotation.z = s * flap * (0.6 + 0.9 * Math.sin(t * 40)); } };
}
