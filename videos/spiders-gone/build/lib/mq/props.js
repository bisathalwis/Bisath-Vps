// Episode 18 props: a detailed mosquito (Aedes-style: black with white scale bands, iridescent veined wings, banded legs,
// the hind legs held up, plumose antennae on the male), a wriggling larva, a minnow, a shorebird, a swarm, a pop sparkle,
// a green bog orchid, a mosquito net, an alarm clock, the big red button. All procedural and deterministic.
// Sizes: makeMosquito(s) is ~1.0*s long (head to abdomen tip, without the proboscis) and stands with its feet on y = 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, mulberry, canvasTex, mesh, clamp, smooth } from '../core.js';
import { fbm } from '../real.js';

const noOcc = (o) => { o.traverse((c) => { c.userData.noOcclude = true; }); return o; };
export { noOcc };

// ---------------------------------------------------------------- materials (shared)
let _M = null;
function mats() {
  if (_M) return _M;
  // tiny scale texture: dark scales with a brown sheen, for normal + colour
  const scaleCol = canvasTex(256, 256, (g, w, h) => { const r = mulberry(3); g.fillStyle = '#17130f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const x = r() * w, y = r() * h; g.fillStyle = `rgba(${90 + 60 * r()},${70 + 40 * r()},${50 + 30 * r()},${0.18 + 0.2 * r()})`; g.beginPath(); g.ellipse(x, y, 3.2, 1.6, 0.3 + r() * 0.4, 0, 7); g.fill(); } }, { repeat: [3, 3] });
  const scaleNrm = canvasTex(256, 256, (g, w, h) => { const r = mulberry(4); g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const x = r() * w, y = r() * h; g.fillStyle = `rgba(${150 + 60 * r()},${110 + 40 * r()},255,0.5)`; g.beginPath(); g.ellipse(x, y, 3.2, 1.6, 0.3, 0, 7); g.fill(); } }, { repeat: [3, 3], srgb: false });
  const body = new THREE.MeshPhysicalMaterial({ map: scaleCol, normalMap: scaleNrm, normalScale: new THREE.Vector2(0.6, 0.6), color: '#ffffff', roughness: 0.48, sheen: 1, sheenColor: new THREE.Color('#8a7660'), sheenRoughness: 0.35, clearcoat: 0.25, clearcoatRoughness: 0.5 });
  const white = new THREE.MeshPhysicalMaterial({ color: '#e8eef4', roughness: 0.35, sheen: 1, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.2, clearcoat: 0.4, iridescence: 0.25 });
  const leg = new THREE.MeshPhysicalMaterial({ color: '#16120e', roughness: 0.42, sheen: 0.8, sheenColor: new THREE.Color('#7a6a58'), clearcoat: 0.3 });
  // compound eye: hexagonal facets (normal map), dark with a red-bronze glint
  const eyeN = canvasTex(256, 256, (g, w, h) => { g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, w, h); const R = 6; for (let y = 0, row = 0; y < h + R; y += R * 1.5, row++) for (let x = (row % 2) * R * 0.87; x < w + R; x += R * 1.73) { const gr = g.createRadialGradient(x - 1.5, y - 1.5, 0, x, y, R); gr.addColorStop(0, 'rgb(100,100,255)'); gr.addColorStop(0.7, 'rgb(150,150,255)'); gr.addColorStop(1, 'rgb(128,128,230)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R * 0.92, 0, 7); g.fill(); } }, { repeat: [5, 3], srgb: false });
  const eye = new THREE.MeshPhysicalMaterial({ color: '#1a0c08', normalMap: eyeN, normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, iridescence: 0.6, iridescenceIOR: 1.6, sheen: 0.4, sheenColor: new THREE.Color('#7a2a10') });
  // wing: clear membrane, dark veins, a fringe of scales on the edge
  const wingTex = canvasTex(512, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const outline = (pad = 0) => { g.beginPath(); g.moveTo(4, h / 2); g.bezierCurveTo(w * 0.25, -pad + 8, w * 0.8, 6 - pad, w - 6, h * 0.42); g.bezierCurveTo(w - 2, h * 0.62, w * 0.75, h - 10 + pad, w * 0.3, h - 26 + pad); g.bezierCurveTo(w * 0.12, h - 34, 10, h * 0.62, 4, h / 2); g.closePath(); };
    g.fillStyle = 'rgba(220,230,240,0.18)'; outline(); g.fill();
    g.strokeStyle = 'rgba(30,24,20,0.9)'; g.lineWidth = 2.2;
    const vein = (pts) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
    vein([6, 64, 120, 34, 300, 22, 500, 50]); vein([6, 64, 140, 50, 320, 44, 505, 58]); vein([30, 64, 200, 62, 380, 64, 500, 66]);
    vein([60, 66, 220, 78, 400, 86, 495, 74]); vein([90, 70, 240, 96, 380, 104, 470, 92]); vein([200, 62, 230, 96]); vein([300, 44, 330, 66]); vein([140, 50, 160, 76]);
    g.strokeStyle = 'rgba(40,32,26,0.85)'; g.lineWidth = 3; outline(); g.stroke();
    const r = mulberry(9); g.strokeStyle = 'rgba(50,42,36,0.55)'; g.lineWidth = 1.2;      // edge fringe
    for (let i = 0; i < 160; i++) { const u = i / 160; const x = w * 0.3 + u * (w * 0.68), y = h - 26 + 18 * u - 14 * u * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y + 6 + r() * 4); g.stroke(); }
  });
  const wing = new THREE.MeshPhysicalMaterial({ map: wingTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.15, metalness: 0, iridescence: 1, iridescenceIOR: 1.35, iridescenceThicknessRange: [250, 700], clearcoat: 1, color: '#ffffff' });
  const hair = new THREE.LineBasicMaterial({ color: '#2a241e', transparent: true, opacity: 0.85 });
  const hairM = new THREE.LineBasicMaterial({ color: '#4a3e30', transparent: true, opacity: 0.9 });
  const blood = new THREE.MeshPhysicalMaterial({ color: '#8a0a10', emissive: '#300000', emissiveIntensity: 0, roughness: 0.25, transmission: 0.0, clearcoat: 1, transparent: true, opacity: 0 });
  _M = { body, white, leg, eye, wing, hair, hairM, blood };
  return _M;
}

// a tube along a polyline of points with per-point radius
export function tube(pts, radii, seg = 10, closed = false) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const n = Math.max(8, pts.length * 6);
  const g = new THREE.TubeGeometry(curve, n, 1, seg, closed);
  const p = g.attributes.position, c = curve.getSpacedPoints(n);
  for (let i = 0; i <= n; i++) {
    const u = i / n, r = interp(radii, u);
    for (let j = 0; j <= seg; j++) { const k = i * (seg + 1) + j; const v = v3(p.getX(k), p.getY(k), p.getZ(k)).sub(c[i]).multiplyScalar(r).add(c[i]); p.setXYZ(k, v.x, v.y, v.z); }
  }
  g.computeVertexNormals(); return g;
}
const interp = (a, u) => { const x = u * (a.length - 1), i = Math.min(a.length - 2, Math.floor(x)); return a[i] + (a[i + 1] - a[i]) * (x - i); };

// banded leg: joints list (points), alternating black / white bands along the tarsi
export function makeLeg(par, pts, r0, M, banded = true) {
  const g = new THREE.Group(); par.add(g);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], L = a.distanceTo(b);
    const ra = r0 * (1 - i * 0.22), rb = r0 * (1 - (i + 1) * 0.22);
    const nb = banded && i >= 1 ? 4 : 1;
    for (let k = 0; k < nb; k++) {
      const p0 = a.clone().lerp(b, k / nb), p1 = a.clone().lerp(b, (k + 1) / nb);
      const geo = new THREE.CylinderGeometry(Math.max(0.002, lerp1(ra, rb, (k + 1) / nb)), Math.max(0.002, lerp1(ra, rb, k / nb)), L / nb, 8, 1);
      const m = new THREE.Mesh(geo, banded && i >= 1 && k === 0 ? M.white : M.leg); m.castShadow = true;
      m.position.copy(p0.clone().add(p1).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(v3(0, 1, 0), p1.clone().sub(p0).normalize()); g.add(m);
    }
    if (i < pts.length - 2) { const j = new THREE.Mesh(new THREE.SphereGeometry(rb * 1.15, 8, 6), M.leg); j.position.copy(b); g.add(j); }
  }
  return g;
}
const lerp1 = (a, b, k) => a + (b - a) * k;

// ---------------------------------------------------------------- the mosquito
// opts: male, s (scale), pose 'rest' | 'fly' | 'bite'. Returns { g, wings: [L, R], abd, bloodMat, eggsAt(), setFly(t, k), headW }
export { mats };

export function makeMosquito({ male = false, s = 1, seed = 1 } = {}) {
  const M = mats();
  const g = new THREE.Group();
  const B = new THREE.Group(); g.add(B); B.scale.setScalar(s);
  const H0 = 0.34;                     // body height above the feet
  // thorax (humped) + scutum markings (a white lyre on the back, like Aedes aegypti)
  const th = mesh(B, new THREE.SphereGeometry(0.12, 40, 28), M.body, [0.1, H0 + 0.04, 0]); th.scale.set(1.2, 1.05, 0.92);
  const lyreTex = canvasTex(256, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(240,244,248,0.95)'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(40, 30); x.bezierCurveTo(90, 50, 110, 64, 150, 64); x.moveTo(40, 98); x.bezierCurveTo(90, 78, 110, 64, 150, 64); x.stroke(); x.lineWidth = 4; x.beginPath(); x.moveTo(60, 58); x.lineTo(140, 60); x.moveTo(60, 70); x.lineTo(140, 68); x.stroke(); });
  const lyre = mesh(B, new THREE.SphereGeometry(0.1225, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.42), new THREE.MeshPhysicalMaterial({ map: lyreTex, transparent: true, depthWrite: false, roughness: 0.4, sheen: 1, sheenColor: new THREE.Color('#ffffff') }), [0.1, H0 + 0.04, 0], { cast: false });
  lyre.scale.set(1.2, 1.05, 0.92); lyre.rotation.set(0, 0, -0.35);
  // head + eyes
  const head = new THREE.Group(); head.position.set(0.27, H0 + 0.02, 0); B.add(head);
  mesh(head, new THREE.SphereGeometry(0.058, 24, 18), M.body, [0, 0, 0]);
  for (const z of [-1, 1]) { const e = mesh(head, new THREE.SphereGeometry(0.052, 32, 24), M.eye, [0.018, 0.006, z * 0.03]); e.scale.set(0.95, 1.05, 0.8); }
  mesh(head, new THREE.SphereGeometry(0.012, 10, 8), M.white, [0.04, 0.05, 0]);      // white scales between the eyes
  // proboscis: long, curving down, a white band in the middle
  const pr = [v3(0.04, -0.01, 0), v3(0.17, -0.06, 0), v3(0.3, -0.13, 0), v3(0.4, -0.2, 0)];
  const prob = new THREE.Group(); head.add(prob);
  mesh(prob, tube(pr, [0.011, 0.009, 0.007, 0.0035]), M.leg);
  const band = mesh(prob, new THREE.CylinderGeometry(0.0098, 0.0098, 0.03, 10), M.white, [0.2, -0.078, 0]); band.rotation.z = Math.PI / 2 + 0.45;
  // palps
  for (const z of [-1, 1]) {
    const L = male ? 0.36 : 0.07;
    const pp = male ? [v3(0.04, -0.005, z * 0.012), v3(0.16, -0.05, z * 0.02), v3(0.3, -0.1, z * 0.03), v3(0.4, -0.1, z * 0.05)] : [v3(0.04, -0.005, z * 0.012), v3(0.04 + L * 0.6, -0.025, z * 0.016), v3(0.04 + L, -0.04, z * 0.018)];
    mesh(head, tube(pp, [0.008, 0.007, 0.006, 0.005].slice(0, pp.length)), M.leg);
    mesh(head, new THREE.SphereGeometry(0.0085, 8, 6), M.white, [pp[pp.length - 1].x, pp[pp.length - 1].y, pp[pp.length - 1].z]);
  }
  // antennae: a thin shaft with whorls of hairs (short on the female, long and bushy on the male)
  for (const z of [-1, 1]) {
    const a0 = v3(0.045, 0.03, z * 0.016), a1 = v3(0.18, 0.13, z * 0.07), a2 = v3(0.3, 0.2, z * 0.11);
    mesh(head, new THREE.SphereGeometry(male ? 0.018 : 0.013, 12, 10), M.leg, [a0.x, a0.y, a0.z]);      // the pedicel (big on males: their ears)
    mesh(head, tube([a0, a1, a2], [0.004, 0.003, 0.0018], 6), M.leg);
    const r = mulberry(seed * 7 + (z > 0 ? 1 : 2)), P = [];
    const nW = 13, per = male ? 18 : 7, len = male ? 0.075 : 0.025;
    for (let i = 1; i <= nW; i++) {
      const u = i / (nW + 1), c = u < 0.5 ? a0.clone().lerp(a1, u * 2) : a1.clone().lerp(a2, (u - 0.5) * 2);
      for (let k = 0; k < per; k++) { const ang = (k / per) * Math.PI * 2 + r(); const d = v3(0, Math.cos(ang), Math.sin(ang)).multiplyScalar(len * (0.7 + 0.5 * r()) * (male ? 1.1 - u * 0.5 : 1)); d.x += len * 0.25; P.push(c.x, c.y, c.z, c.x + d.x, c.y + d.y, c.z + d.z); }
    }
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    const hl = new THREE.LineSegments(hg, male ? M.hairM : M.hair); hl.userData.noOcclude = true; head.add(hl);
  }
  head.rotation.z = -0.25;
  // abdomen: 8 segments, each with a white band at its base (side spots), tapering, slightly drooping
  const abd = new THREE.Group(); abd.position.set(-0.02, H0 + 0.03, 0); B.add(abd);
  const segs = [];
  const n = 8, len = male ? 0.6 : 0.62;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), x = -0.03 - (i + 0.5) * len / n, y = -0.025 * i - 0.004 * i * i;
    const r = (male ? 0.052 : 0.064) * (1 - 0.5 * u * u) * (i === 0 ? 0.92 : 1);
    const sg = new THREE.Group(); sg.position.set(x, y, 0); abd.add(sg);
    const m = mesh(sg, new THREE.SphereGeometry(r, 28, 18), M.body, [0, 0, 0]); m.scale.set(len / n / r * 0.62, 1, 1);
    if (i > 0) { const w = mesh(sg, new THREE.SphereGeometry(r * 1.015, 28, 6, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.35), M.white, [len / n * 0.3, 0, 0], { cast: false }); w.rotation.z = Math.PI / 2; w.scale.set(1, 0.35, 1); }
    segs.push({ sg, m, r });
  }
  // blood: a glossy red volume inside the abdomen (shown through a translucent swell when she has fed)
  const bl = mesh(abd, new THREE.SphereGeometry(1, 32, 20), M.blood.clone(), [-0.3, -0.09, 0], { cast: false }); bl.scale.set(0.27, 0.07, 0.065);
  if (male) { for (const z of [-1, 1]) mesh(abd, new THREE.ConeGeometry(0.012, 0.05, 8), M.leg, [-0.66, -0.2, z * 0.014]).rotation.z = Math.PI / 2 + 0.4; }   // claspers
  abd.rotation.z = 0.12;
  // wings (folded over the abdomen at rest) + halteres
  const wings = [];
  for (const z of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(0.06, H0 + 0.13, z * 0.05); B.add(piv);
    const wg = new THREE.PlaneGeometry(0.66, 0.15); wg.translate(0.33, 0, 0);
    const wm = new THREE.Mesh(wg, M.wing); wm.rotation.x = -Math.PI / 2; wm.userData.noOcclude = true; wm.userData.noDepth = true; wm.renderOrder = 2; piv.add(wm);
    wings.push({ piv, z });
    const hs = mesh(B, new THREE.CylinderGeometry(0.004, 0.004, 0.05, 6), M.leg, [-0.03, H0 + 0.07, z * 0.075]); hs.rotation.x = z * 1.0; mesh(B, new THREE.SphereGeometry(0.012, 8, 6), M.white, [-0.03, H0 + 0.07 + 0.022, z * 0.095]);
  }
  // legs: 3 pairs; the hind pair held up and curled (an Aedes trait)
  const legs = [];
  const LEGS = [
    { at: v3(0.17, H0 - 0.03, 0.03), pts: (z) => [v3(0.17, H0 - 0.03, z * 0.03), v3(0.36, H0 + 0.12, z * 0.2), v3(0.6, 0.12, z * 0.34), v3(0.82, 0.0, z * 0.42)] },
    { at: v3(0.1, H0 - 0.05, 0.04), pts: (z) => [v3(0.1, H0 - 0.05, z * 0.04), v3(0.08, H0 + 0.1, z * 0.36), v3(0.02, 0.1, z * 0.62), v3(-0.06, 0.0, z * 0.82)] },
    { at: v3(0.04, H0 - 0.05, 0.04), pts: (z) => [v3(0.04, H0 - 0.05, z * 0.04), v3(-0.2, H0 + 0.1, z * 0.26), v3(-0.42, 0.06, z * 0.34), v3(-0.56, 0.0, z * 0.38)] },
  ];
  const HIND_UP = (z) => [v3(0.04, H0 - 0.05, z * 0.04), v3(-0.18, H0 + 0.12, z * 0.24), v3(-0.38, 0.12, z * 0.3), v3(-0.62, 0.36, z * 0.32), v3(-0.7, 0.52, z * 0.3)];
  for (let li = 0; li < 3; li++) for (const z of [-1, 1]) {
    const pts = li === 2 ? HIND_UP(z) : LEGS[li].pts(z);
    const lg = makeLeg(B, pts, 0.011, M, true); legs.push({ g: lg, li, z });
    // fine setae on the tibia (short dark lines)
    const r = mulberry(li * 11 + (z > 0 ? 3 : 4)), P = [];
    for (let k = 0; k < 24; k++) { const c = pts[1].clone().lerp(pts[2], r()); P.push(c.x, c.y, c.z, c.x + 0.012, c.y + 0.018 * (r() - 0.3), c.z + 0.012 * (r() - 0.5)); }
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const hl = new THREE.LineSegments(hg, M.hair); hl.userData.noOcclude = true; B.add(hl);
  }
  const blood = bl.material;
  const api = {
    g, B, head, abd, wings, legs, segs, blood, male,
    // wings: k = 0 folded at rest, 1 flying (a fast beat blur); t drives the beat
    setWings(t, k = 0) {
      for (const w of wings) {
        const beat = Math.sin(t * 2 * Math.PI * (male ? 37 : 29)) * 0.9 * k;           // displayed beat (real: ~600 Hz; this reads as a blur)
        w.piv.rotation.set(w.z * (0.22 * (1 - k) + (0.6 + beat) * k), w.z * (0.08 * (1 - k)) + 0, -0.12 * (1 - k) + 0.05 * k);
        w.piv.rotation.y = w.z * (1 - k) * 0.06 + (k ? w.z * -0.25 : 0);
        w.piv.children[0].material.opacity = 1;
      }
    },
    // fed: 0..1 swells the abdomen and shows the blood
    setFed(k) {
      segs.forEach(({ sg }, i) => { if (i >= 2) sg.scale.set(1, 1 + 0.35 * k * Math.sin(Math.PI * (i - 1) / 7), 1 + 0.3 * k * Math.sin(Math.PI * (i - 1) / 7)); });
      blood.opacity = 0.95 * k; blood.emissiveIntensity = 0.6 * k;
      segs.forEach(({ m }) => { m.material = k > 0.02 ? api.bodyFed(k) : mats().body; });
    },
    bodyFed: (() => { let mm = null; return (k) => { if (!mm) { mm = mats().body.clone(); mm.transparent = true; } mm.opacity = 1 - 0.55 * k; mm.depthWrite = k < 0.3; return mm; }; })(),
    headW: () => head.localToWorld(v3(0.02, 0.02, 0)),
    tipW: () => head.localToWorld(v3(0.4, -0.2, 0)),
  };
  api.setWings(0, 0);
  return api;
}

// a simple, cheap mosquito for swarms (merged: body, abdomen, two wing quads, two leg lines)
export function swarmGeometry(scale = 1) {
  const parts = [];
  const b = new THREE.SphereGeometry(0.09, 6, 4); b.scale(1.3, 1, 1); b.translate(0.08, 0, 0); parts.push(b);
  const a = new THREE.SphereGeometry(0.06, 6, 4); a.scale(4.5, 1, 1); a.translate(-0.22, -0.02, 0); parts.push(a);
  const h = new THREE.SphereGeometry(0.05, 6, 4); h.translate(0.2, 0, 0); parts.push(h);
  for (const z of [-1, 1]) { const w = new THREE.PlaneGeometry(0.5, 0.1); w.rotateX(-Math.PI / 2); w.rotateY(z * 0.5); w.translate(-0.1, 0.07, z * 0.12); parts.push(w); }
  for (const z of [-1, 1]) for (const x of [0.15, 0.05, -0.05]) { const l = new THREE.CylinderGeometry(0.008, 0.008, 0.6, 3); l.rotateX(z * 1.1); l.translate(x, -0.12, z * 0.22); parts.push(l); }
  const geo = mergeGeometries(parts.map((p) => p.toNonIndexed()));
  geo.scale(scale, scale, scale); return geo;
}
// a swarm: n instanced mosquitoes; positions are set each frame by fn(i, t) -> [x, y, z, visibleScale]
export function makeSwarm(n, scale, color = '#151210') {
  const im = new THREE.InstancedMesh(swarmGeometry(scale), new THREE.MeshStandardMaterial({ color, roughness: 0.6, transparent: true, opacity: 0.92 }), n);
  im.frustumCulled = false; im.castShadow = false; noOcc(im); im.userData.noDepth = true;
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = v3(), S = v3();
  im.userData.set = (fn, t) => { for (let i = 0; i < n; i++) { const [x, y, z, k, yaw = 0] = fn(i, t); P.set(x, y, z); E.set(0, yaw, 0.25 * Math.sin(t * 40 + i)); Q.setFromEuler(E); S.setScalar(Math.max(1e-4, k)); M4.compose(P, Q, S); im.setMatrixAt(i, M4); } im.instanceMatrix.needsUpdate = true; };
  return im;
}
// the pop: a little star sparkle + ring (additive sprite), size in metres
let _spark = null;
export function sparkTex() {
  return _spark || (_spark = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); const c = w / 2;
    const gr = g.createRadialGradient(c, c, 0, c, c, c); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(0.12, 'rgba(255,240,200,0.8)'); gr.addColorStop(0.4, 'rgba(255,210,150,0.12)'); gr.addColorStop(1, 'rgba(255,200,150,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 4; k++) { g.save(); g.translate(c, c); g.rotate(k * Math.PI / 4); const L = k % 2 ? c * 0.55 : c * 0.95; const sg = g.createLinearGradient(-L, 0, L, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.95)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.fillRect(-L, -2.5, 2 * L, 5); g.restore(); }
    g.strokeStyle = 'rgba(255,250,230,0.5)'; g.lineWidth = 3; g.beginPath(); g.arc(c, c, c * 0.62, 0, 7); g.stroke();
  }));
}
export function makeSpark() {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  s.userData.noOcclude = true; s.userData.noDepth = true; s.visible = false; return s;
}
// pop(t, t0, size): sets a spark's scale/opacity for a pop at t0 (~0.35 s life). Returns true while visible.
export function popSpark(sp, t, t0, size) {
  const u = (t - t0) / 0.35; sp.visible = u >= 0 && u < 1;
  if (sp.visible) { sp.scale.setScalar(size * (0.4 + 1.2 * smooth(Math.min(1, u * 2.5)))); sp.material.opacity = (1 - u) * (1 - u); sp.material.rotation = u * 0.8; }
  return sp.visible;
}

// ---------------------------------------------------------------- larva (wriggler): head, thorax, 8 segments, a siphon at the tail
export function makeLarva(s = 0.01, seed = 1) {
  const g = new THREE.Group(); const root = new THREE.Group(); g.add(root); root.scale.setScalar(s);
  const skin = new THREE.MeshPhysicalMaterial({ color: '#6a5c44', roughness: 0.35, transmission: 0.35, thickness: 0.5, clearcoat: 1, transparent: true, opacity: 0.95 });
  const dark = new THREE.MeshPhysicalMaterial({ color: '#2a2218', roughness: 0.3, clearcoat: 1 });
  // chain of segment groups so it can bend
  const chain = []; let parent = root;
  const head = mesh(root, new THREE.SphereGeometry(0.11, 16, 12), dark, [0, -1.0, 0]); head.scale.set(1, 0.85, 1);
  const thx = mesh(root, new THREE.SphereGeometry(0.17, 20, 14), skin, [0, -0.82, 0]); thx.scale.set(1.1, 0.8, 1);
  parent = new THREE.Group(); parent.position.set(0, -0.72, 0); root.add(parent);
  const hairM = new THREE.LineBasicMaterial({ color: '#3a3226', transparent: true, opacity: 0.8 });
  for (let i = 0; i < 8; i++) {
    const sg = new THREE.Group(); sg.position.set(0, i === 0 ? 0 : 0.085, 0); parent.add(sg);
    const r = 0.075 * (1 - i * 0.05); const m = mesh(sg, new THREE.SphereGeometry(r, 14, 10), skin, [0, 0.04, 0]); m.scale.set(1, 0.75, 1);
    const P = []; for (const z of [-1, 1]) P.push(0, 0.04, 0, z * 0.16, 0.07, 0, 0, 0.04, 0, z * 0.15, 0.02, 0.05);
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const hl = new THREE.LineSegments(hg, hairM); hl.userData.noOcclude = true; sg.add(hl);
    chain.push(sg); parent = sg;
  }
  const siph = mesh(parent, new THREE.CylinderGeometry(0.02, 0.03, 0.2, 10), dark, [0.05, 0.14, 0]); siph.rotation.z = -0.35;
  noOcc(g);
  return { g, wiggle(t, k = 1) { const ph = seed * 1.7; chain.forEach((sg, i) => { sg.rotation.z = k * 0.28 * Math.sin(t * 9 + ph - i * 0.7); }); head.rotation.z = k * 0.2 * Math.sin(t * 9 + ph + 0.7); } };
}

// ---------------------------------------------------------------- a minnow (~8 cm): silver-olive, scales, fins, mouth that opens
export function makeFish(L = 0.09) {
  const g = new THREE.Group();
  const scl = canvasTex(256, 128, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4a5a3a'); gr.addColorStop(0.45, '#9aa48a'); gr.addColorStop(0.55, '#c8ccc0'); gr.addColorStop(1, '#e8ece4'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(40,50,30,0.25)'; x.lineWidth = 1; for (let yy = 0; yy < h; yy += 6) for (let xx = (yy / 6 % 2) * 4; xx < w; xx += 8) { x.beginPath(); x.arc(xx, yy, 4, 0, Math.PI); x.stroke(); } x.fillStyle = 'rgba(30,30,30,0.5)'; x.fillRect(0, h * 0.48, w, 3); });
  const bodyM = new THREE.MeshPhysicalMaterial({ map: scl, roughness: 0.3, metalness: 0.35, clearcoat: 1, iridescence: 0.4 });
  const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(new THREE.Vector2(Math.max(0.001, Math.sin(Math.PI * Math.pow(u, 0.8)) * 0.11 * (1 - 0.35 * u)), u - 0.5)); }
  const geo = new THREE.LatheGeometry(pts, 28); geo.rotateZ(Math.PI / 2); geo.scale(L, L, L * 0.55);
  const body = mesh(g, geo, bodyM, [0, 0, 0]);
  const finM = new THREE.MeshPhysicalMaterial({ color: '#8a8a70', transparent: true, opacity: 0.55, side: THREE.DoubleSide, roughness: 0.4, depthWrite: false });
  const tail = new THREE.Group(); tail.position.set(-L * 0.5, 0, 0); g.add(tail);
  const ts = new THREE.Shape(); ts.moveTo(0, 0); ts.quadraticCurveTo(-L * 0.25, L * 0.18, -L * 0.32, L * 0.2); ts.lineTo(-L * 0.22, 0); ts.lineTo(-L * 0.32, -L * 0.2); ts.quadraticCurveTo(-L * 0.25, -L * 0.18, 0, 0);
  mesh(tail, new THREE.ShapeGeometry(ts), finM, [0, 0, 0]);
  const dorsal = new THREE.Shape(); dorsal.moveTo(0, 0); dorsal.lineTo(-L * 0.08, L * 0.1); dorsal.lineTo(-L * 0.18, 0); mesh(g, new THREE.ShapeGeometry(dorsal), finM, [L * 0.02, L * 0.085, 0]);
  for (const z of [-1, 1]) { const e = mesh(g, new THREE.SphereGeometry(L * 0.04, 12, 8), new THREE.MeshPhysicalMaterial({ color: '#0a0a0a', roughness: 0.05, clearcoat: 1 }), [L * 0.36, L * 0.025, z * L * 0.045]); void e; }
  const jaw = mesh(g, new THREE.SphereGeometry(L * 0.04, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), bodyM, [L * 0.47, -L * 0.012, 0]); jaw.scale.set(1.2, 0.7, 1);
  return { g, tail, jaw, swim(t, k = 1) { tail.rotation.y = 0.5 * Math.sin(t * 14) * k; body.rotation.y = 0.06 * Math.sin(t * 14 + 1) * k; }, mouth(o) { jaw.rotation.z = -0.9 * o; } };
}

// ---------------------------------------------------------------- a shorebird (a phalarope-sized wader): flapping wings
export function makeBird(s = 0.2) {
  const g = new THREE.Group();
  const top = new THREE.MeshStandardMaterial({ color: '#6a5a48', roughness: 0.8 }), belly = new THREE.MeshStandardMaterial({ color: '#e8e2d8', roughness: 0.8 });
  const b = mesh(g, new THREE.SphereGeometry(s * 0.35, 18, 12), belly, [0, 0, 0]); b.scale.set(1.6, 0.85, 0.85);
  const back = mesh(g, new THREE.SphereGeometry(s * 0.352, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), top, [0, 0.01 * s, 0]); back.scale.set(1.6, 0.85, 0.85);
  mesh(g, new THREE.SphereGeometry(s * 0.2, 14, 10), top, [s * 0.55, s * 0.12, 0]);
  const bk = mesh(g, new THREE.ConeGeometry(s * 0.04, s * 0.32, 8), new THREE.MeshStandardMaterial({ color: '#1a1a1a' }), [s * 0.85, s * 0.1, 0]); bk.rotation.z = -Math.PI / 2;
  const tl = mesh(g, new THREE.ConeGeometry(s * 0.14, s * 0.4, 4), top, [-s * 0.7, 0.02 * s, 0]); tl.rotation.z = Math.PI / 2; tl.scale.set(1, 1, 0.3);
  const wings = [];
  for (const z of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 0.05, s * 0.12, z * s * 0.15); g.add(piv);
    const sh = new THREE.Shape(); sh.moveTo(s * 0.25, 0); sh.quadraticCurveTo(s * 0.1, s * 0.9, -s * 0.35, s * 1.2); sh.lineTo(-s * 0.3, s * 0.5); sh.quadraticCurveTo(-s * 0.3, s * 0.1, -s * 0.3, 0); sh.lineTo(s * 0.25, 0);
    const wg = new THREE.ShapeGeometry(sh); wg.rotateX(z > 0 ? Math.PI / 2 : -Math.PI / 2);
    const wm = mesh(piv, wg, new THREE.MeshStandardMaterial({ color: '#5a4a3a', roughness: 0.8, side: THREE.DoubleSide }), [0, 0, 0]); void wm;
    wings.push([piv, z]);
  }
  noOcc(g);
  return { g, flap(t, ph = 0) { const a = Math.sin(t * 15 + ph); for (const [p, z] of wings) p.rotation.x = z * (0.15 + 0.75 * a); } };
}

// ---------------------------------------------------------------- the blunt-leaf orchid (Platanthera obtusata): pale green flowers on a spike
export function makeOrchid(s = 1) {
  const g = new THREE.Group();
  const green = new THREE.MeshPhysicalMaterial({ color: '#d4e49a', roughness: 0.45, sheen: 0.8, sheenColor: new THREE.Color('#f8ffe0'), transmission: 0.1, thickness: 0.2, side: THREE.DoubleSide, clearcoat: 0.3 });
  const stemM = new THREE.MeshStandardMaterial({ color: '#5a7a34', roughness: 0.55 });
  const leafTex = canvasTex(128, 512, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#3a5a20'); gr.addColorStop(0.5, '#6a9a3a'); gr.addColorStop(1, '#3a5a20'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(200,230,150,0.35)'; x.lineWidth = 2; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(w / 2 + (i - 3) * 6, h); x.quadraticCurveTo(w / 2 + (i - 3) * 12, h / 2, w / 2 + (i - 3) * 3, 0); x.stroke(); } });
  const leafM = new THREE.MeshPhysicalMaterial({ map: leafTex, roughness: 0.4, clearcoat: 0.5, sheen: 0.5, sheenColor: new THREE.Color('#c0e080'), side: THREE.DoubleSide });
  const H = 1.6 * s;
  mesh(g, tube([v3(0, 0, 0), v3(0.02 * s, H * 0.4, 0), v3(-0.02 * s, H * 0.8, 0), v3(0, H, 0)], [0.025 * s, 0.022 * s, 0.018 * s, 0.012 * s], 8), stemM);
  // the single blunt basal leaf
  const lg = new THREE.PlaneGeometry(0.28 * s, 0.9 * s, 4, 12); const lp = lg.attributes.position; for (let i = 0; i < lp.count; i++) { const y = lp.getY(i) / (0.9 * s) + 0.5, x = lp.getX(i); lp.setX(i, x * Math.max(0, Math.sin(Math.PI * Math.min(1, y * 1.1))) ** 0.6); lp.setZ(i, 0.25 * s * y * y - 0.4 * x * x / s); } lg.computeVertexNormals(); lg.translate(0, 0.45 * s, 0);
  const leaf = mesh(g, lg, leafM, [0, 0.02, 0]); leaf.rotation.set(-1.0, 0.6, 0);
  const flowers = [];
  const petal = (w, l, curl) => { const pg = new THREE.PlaneGeometry(w, l, 4, 8); const pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) { const y = pp.getY(i) / l + 0.5, x = pp.getX(i); pp.setX(i, x * Math.max(0, Math.sin(Math.PI * Math.min(1, y * 1.05 + 0.05))) ** 0.7); pp.setZ(i, curl * y * y * l - 2 * x * x / w * 0.15 * l); } pg.computeVertexNormals(); pg.translate(0, l / 2, 0); return pg; };
  for (let i = 0; i < 6; i++) {
    const u = i / 5, f = new THREE.Group(); const ang = i * 2.4;
    f.position.set(Math.cos(ang) * 0.06 * s, H * (0.58 + 0.38 * u), Math.sin(ang) * 0.06 * s); f.rotation.y = -ang; g.add(f);
    const k = s * (1 - 0.3 * u);
    mesh(f, new THREE.CylinderGeometry(0.008 * k, 0.012 * k, 0.12 * k, 6), stemM, [0.05 * k, -0.02 * k, 0]).rotation.z = 1.0;   // ovary/pedicel
    const c = new THREE.Group(); c.position.set(0.11 * k, 0.01 * k, 0); f.add(c);
    const dors = mesh(c, petal(0.09 * k, 0.12 * k, 0.5), green, [0, 0, 0]); dors.rotation.set(0, Math.PI / 2, -0.3);                 // the hood
    for (const z of [-1, 1]) { const lat = mesh(c, petal(0.06 * k, 0.13 * k, 0.3), green, [0, 0, 0]); lat.rotation.set(z * 1.2, Math.PI / 2, 0.2); }
    const lip = mesh(c, petal(0.035 * k, 0.2 * k, -0.4), green, [0.01 * k, 0, 0]); lip.rotation.set(0, Math.PI / 2, Math.PI * 0.85);   // the long lip, hanging
    const spur = mesh(c, tube([v3(0, 0, 0), v3(-0.06 * k, -0.04 * k, 0), v3(-0.1 * k, -0.12 * k, 0)], [0.012 * k, 0.009 * k, 0.005 * k], 6), green); void spur;
    mesh(c, new THREE.SphereGeometry(0.012 * k, 10, 8), new THREE.MeshPhysicalMaterial({ color: '#e8e070', roughness: 0.4, clearcoat: 0.6 }), [0.015 * k, 0.03 * k, 0]);   // the column with the pollinia
    flowers.push({ f, c, k });
  }
  return { g, flowers };
}
// a pollinium (club-shaped pollen sac) to stick on a mosquito's eye
export function makePollinium(s = 0.05) {
  const g = new THREE.Group(); const y = new THREE.MeshPhysicalMaterial({ color: '#f0d040', roughness: 0.5, sheen: 1, sheenColor: new THREE.Color('#fff0a0'), clearcoat: 0.3 });
  mesh(g, new THREE.CylinderGeometry(s * 0.08, s * 0.05, s * 0.8, 8), y, [0, s * 0.4, 0]); const h = mesh(g, new THREE.SphereGeometry(s * 0.28, 14, 10), y, [0, s * 0.95, 0]); h.scale.set(1, 1.4, 1);
  return g;
}

// ---------------------------------------------------------------- the mosquito net: a cone from a ring, a fine mesh, soft folds
export function makeNet({ top = 1.9, bottom = 0.45, rTop = 0.12, w = 1.0, d = 1.9 } = {}) {
  const tex = canvasTex(256, 256, (x, W, H) => { x.clearRect(0, 0, W, H); x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 1; for (let i = 0; i <= W; i += 4) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); } }, { repeat: [10, 10] });
  const N = 96, M = 24, P = [], UV = [], I = [];
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
    const u = i / N, v = j / M, a = u * Math.PI * 2;
    const rb = v3(Math.cos(a) * w * 0.62, 0, Math.sin(a) * d * 0.58);                  // a rounded rectangle at the bottom
    const fold = 1 + 0.06 * Math.sin(a * 14) * v * v;
    const x = (Math.cos(a) * rTop) * (1 - v) + rb.x * v * fold, z = (Math.sin(a) * rTop) * (1 - v) + rb.z * v * fold, y = top + (bottom - top) * v - 0.05 * Math.sin(Math.PI * v) * 0;
    P.push(x, y, z); UV.push(u * 8, v * 4);
  }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, e = c + 1; I.push(a, c, b, b, c, e); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); geo.setIndex(I); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#e8e6e0', alphaMap: tex, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false, roughness: 0.9 }));
  m.userData.noOcclude = true; m.renderOrder = 3; return m;
}

// ---------------------------------------------------------------- the alarm clock (red LED digits)
export function makeClock(text = '3:00') {
  const g = new THREE.Group();
  const shell = new THREE.MeshPhysicalMaterial({ color: '#1c1d20', roughness: 0.35, clearcoat: 0.6 });
  const b = mesh(g, new THREE.BoxGeometry(0.16, 0.08, 0.07), shell, [0, 0.04, 0]); void b;
  const scr = canvasTex(256, 128, (x, w, h) => { x.fillStyle = '#100404'; x.fillRect(0, 0, w, h); x.fillStyle = '#ff2a1a'; x.shadowColor = '#ff2a1a'; x.shadowBlur = 14; x.font = '900 92px Inter'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 6); });
  const screen = mesh(g, new THREE.PlaneGeometry(0.13, 0.055), new THREE.MeshStandardMaterial({ map: scr, emissive: '#ffffff', emissiveMap: scr, emissiveIntensity: 2.2, roughness: 0.2 }), [0, 0.042, 0.0355], { cast: false });
  return { g, screen };
}

// ---------------------------------------------------------------- the big red button (a hazard-striped box with a domed button)
export function makeButton(s = 1) {
  const g = new THREE.Group();
  const stripe = canvasTex(512, 128, (x, w, h) => { x.fillStyle = '#f2c018'; x.fillRect(0, 0, w, h); x.fillStyle = '#141414'; for (let i = -4; i < 20; i++) { x.beginPath(); x.moveTo(i * 40, h); x.lineTo(i * 40 + 20, h); x.lineTo(i * 40 + 20 + h * 0.6, 0); x.lineTo(i * 40 + h * 0.6, 0); x.fill(); } }, { repeat: [2, 1] });
  const boxM = new THREE.MeshPhysicalMaterial({ map: stripe, roughness: 0.4, clearcoat: 0.6 }), topM = new THREE.MeshPhysicalMaterial({ color: '#202226', roughness: 0.35, metalness: 0.4, clearcoat: 0.5 });
  mesh(g, new THREE.BoxGeometry(0.3 * s, 0.11 * s, 0.3 * s), [boxM, boxM, topM, topM, boxM, boxM], [0, 0.055 * s, 0]);
  mesh(g, new THREE.CylinderGeometry(0.1 * s, 0.105 * s, 0.022 * s, 48), new THREE.MeshStandardMaterial({ color: '#c8ccd2', metalness: 1, roughness: 0.18 }), [0, 0.121 * s, 0]);
  const cap = new THREE.Group(); cap.position.set(0, 0.132 * s, 0); g.add(cap);
  const dome = mesh(cap, new THREE.SphereGeometry(0.085 * s, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#e01020', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.3, sheenColor: new THREE.Color('#ff8080'), emissive: '#ff1020', emissiveIntensity: 0 }), [0, 0, 0]);
  dome.scale.set(1, 0.55, 1); mesh(cap, new THREE.CylinderGeometry(0.085 * s, 0.085 * s, 0.018 * s, 48), dome.material, [0, -0.004 * s, 0]);
  return { g, cap, dome, press(k) { cap.position.y = (0.132 - 0.016 * k) * s; dome.material.emissiveIntensity = 0.6 * k; } };
}
