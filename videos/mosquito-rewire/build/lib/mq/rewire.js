// Episode 21 props: the elephant mosquito (Toxorhynchites), its predatory larva, and the rearing room.
// All procedural and deterministic, matching the episode 18 prop conventions (feet on y = 0, ~1.0*s body length).
//
// Accuracy notes (facts checked 20 Dec 2026, see ../../script.md):
//  - Toxorhynchites is a large, metallic iridescent mosquito whose adults take NO blood: they feed on nectar, sap,
//    honeydew and fruit juices. Its proboscis is strongly curved DOWN and back, and cannot be used to pierce skin.
//    That curve is the single most recognisable thing about it, so it is modelled large and read clearly in profile.
//  - The larva is a predator of other mosquito larvae; it is big, stout and reddish-purple, and seizes prey.
//  - Nothing here is drawn from a photograph; it is all built from primitives.
import * as THREE from 'three';
import { v3, mulberry, canvasTex, mesh } from '../core.js';
import { tube, makeLeg, noOcc } from './props.js';

// ---------------------------------------------------------------- materials
let _T = null;
function toxMats() {
  if (_T) return _T;
  // metallic scales: deep blue-green with violet glints, much shinier than the Aedes scale map
  const scaleCol = canvasTex(256, 256, (g, w, h) => {
    const r = mulberry(21); g.fillStyle = '#0d1a1c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3000; i++) {
      const x = r() * w, y = r() * h, k = r();
      const c = k < 0.45 ? `rgba(${20 + 40 * r()},${90 + 70 * r()},${100 + 60 * r()},` : k < 0.8 ? `rgba(${30 + 50 * r()},${40 + 40 * r()},${110 + 70 * r()},` : `rgba(${120 + 60 * r()},${60 + 40 * r()},${140 + 60 * r()},`;
      g.fillStyle = c + (0.25 + 0.3 * r()) + ')';
      g.beginPath(); g.ellipse(x, y, 3.6, 1.7, 0.2 + r() * 0.6, 0, 7); g.fill();
    }
  }, { repeat: [3, 3] });
  const scaleNrm = canvasTex(256, 256, (g, w, h) => {
    const r = mulberry(22); g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3000; i++) { const x = r() * w, y = r() * h; g.fillStyle = `rgba(${150 + 60 * r()},${110 + 40 * r()},255,0.55)`; g.beginPath(); g.ellipse(x, y, 3.6, 1.7, 0.25, 0, 7); g.fill(); }
  }, { repeat: [3, 3], srgb: false });
  const body = new THREE.MeshPhysicalMaterial({
    map: scaleCol, normalMap: scaleNrm, normalScale: new THREE.Vector2(0.7, 0.7), color: '#ffffff',
    roughness: 0.3, metalness: 0.15, sheen: 1, sheenColor: new THREE.Color('#2f6f74'), sheenRoughness: 0.25,
    clearcoat: 0.7, clearcoatRoughness: 0.22, iridescence: 0.85, iridescenceIOR: 1.5, iridescenceThicknessRange: [180, 560],
  });
  const leg = new THREE.MeshPhysicalMaterial({ color: '#101c20', roughness: 0.32, metalness: 0.1, sheen: 1, sheenColor: new THREE.Color('#3a7a80'), clearcoat: 0.6, iridescence: 0.5 });
  // the silvery lateral tufts on the abdomen tip
  const tuft = new THREE.MeshPhysicalMaterial({ color: '#cfe3e6', roughness: 0.4, sheen: 1, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.3, iridescence: 0.4, transparent: true, opacity: 0.92 });
  const eyeN = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, w, h); const R = 6;
    for (let y = 0, row = 0; y < h + R; y += R * 1.5, row++) for (let x = (row % 2) * R * 0.87; x < w + R; x += R * 1.73) {
      const gr = g.createRadialGradient(x - 1.5, y - 1.5, 0, x, y, R);
      gr.addColorStop(0, 'rgb(100,100,255)'); gr.addColorStop(0.7, 'rgb(150,150,255)'); gr.addColorStop(1, 'rgb(128,128,230)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, R * 0.92, 0, 7); g.fill();
    }
  }, { repeat: [5, 3], srgb: false });
  const eye = new THREE.MeshPhysicalMaterial({ color: '#0e1414', normalMap: eyeN, normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.06, iridescence: 0.75, iridescenceIOR: 1.65, sheen: 0.5, sheenColor: new THREE.Color('#1d6a52') });
  const wingTex = canvasTex(512, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const outline = (pad = 0) => { g.beginPath(); g.moveTo(4, h / 2); g.bezierCurveTo(w * 0.25, -pad + 6, w * 0.82, 4 - pad, w - 5, h * 0.40); g.bezierCurveTo(w - 2, h * 0.60, w * 0.75, h - 8 + pad, w * 0.3, h - 24 + pad); g.bezierCurveTo(w * 0.12, h - 32, 10, h * 0.60, 4, h / 2); g.closePath(); };
    g.fillStyle = 'rgba(205,225,235,0.20)'; outline(); g.fill();
    g.strokeStyle = 'rgba(24,34,36,0.9)'; g.lineWidth = 2.2;
    const vein = (pts) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
    vein([6, 64, 120, 32, 300, 20, 502, 48]); vein([6, 64, 140, 48, 320, 42, 506, 56]); vein([30, 64, 200, 60, 380, 62, 500, 64]);
    vein([60, 66, 220, 76, 400, 84, 496, 72]); vein([90, 70, 240, 94, 380, 102, 472, 90]); vein([200, 60, 230, 94]); vein([300, 42, 330, 64]);
    g.strokeStyle = 'rgba(32,44,46,0.85)'; g.lineWidth = 3; outline(); g.stroke();
    const r = mulberry(23); g.strokeStyle = 'rgba(60,90,95,0.5)'; g.lineWidth = 1.2;
    for (let i = 0; i < 170; i++) { const u = i / 170; const x = w * 0.3 + u * (w * 0.68), y = h - 24 + 16 * u - 12 * u * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y + 6 + r() * 4); g.stroke(); }
  });
  const wing = new THREE.MeshPhysicalMaterial({ map: wingTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.12, iridescence: 1, iridescenceIOR: 1.4, iridescenceThicknessRange: [280, 820], clearcoat: 1, color: '#ffffff' });
  const hair = new THREE.LineBasicMaterial({ color: '#20383a', transparent: true, opacity: 0.85 });
  _T = { body, leg, tuft, eye, wing, hair };
  return _T;
}

// ---------------------------------------------------------------- the elephant mosquito (Toxorhynchites)
// ~1.7x the Aedes body, metallic, with the signature down-curved proboscis that cannot bite.
// Returns { g, wings: [L, R], setFly(t, k), headW, probTip() }
export function makeElephantMosquito({ s = 1, seed = 31 } = {}) {
  const M = toxMats();
  const g = new THREE.Group();
  const B = new THREE.Group(); g.add(B); B.scale.setScalar(s * 1.7);
  const H0 = 0.40;                                  // body height above the feet (it stands taller than Aedes)
  const r = mulberry(seed);

  // thorax: humped and glossy
  const th = mesh(B, new THREE.SphereGeometry(0.135, 40, 28), M.body, [0.1, H0 + 0.05, 0]); th.scale.set(1.25, 1.1, 0.95);
  // scutellum
  const sc = mesh(B, new THREE.SphereGeometry(0.055, 20, 14), M.body, [-0.03, H0 + 0.08, 0]); sc.scale.set(1, 0.7, 1.3);

  // head + big compound eyes
  const head = new THREE.Group(); head.position.set(0.29, H0 + 0.02, 0); B.add(head);
  mesh(head, new THREE.SphereGeometry(0.062, 24, 18), M.body, [0, 0, 0]);
  for (const z of [-1, 1]) { const e = mesh(head, new THREE.SphereGeometry(0.058, 32, 24), M.eye, [0.016, 0.006, z * 0.032]); e.scale.set(0.95, 1.1, 0.82); }

  // THE feature: a thick proboscis curving down and sharply back under the head. Blunt tip, no piercing stylets.
  const pr = [v3(0.045, -0.015, 0), v3(0.125, -0.085, 0), v3(0.15, -0.175, 0), v3(0.105, -0.24, 0), v3(0.04, -0.252, 0)];
  const prob = new THREE.Group(); head.add(prob);
  mesh(prob, tube(pr, [0.016, 0.013, 0.011, 0.009, 0.0075], 12), M.leg);
  mesh(prob, new THREE.SphereGeometry(0.0085, 12, 9), M.leg, [0.04, -0.252, 0]);     // blunt, rounded tip
  // long shaggy palps, held forward alongside the curve
  for (const z of [-1, 1]) {
    const pp = [v3(0.05, -0.004, z * 0.014), v3(0.15, -0.03, z * 0.026), v3(0.25, -0.03, z * 0.04), v3(0.33, -0.012, z * 0.05)];
    mesh(head, tube(pp, [0.0105, 0.0095, 0.008, 0.0055], 8), M.leg);
    const P = [];
    for (let i = 1; i < 14; i++) { const u = i / 14, c = pp[0].clone().lerp(pp[3], u); for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2 + r(); const d = v3(0.004, Math.cos(a), Math.sin(a)).multiplyScalar(0.026 * (0.6 + 0.6 * r())); P.push(c.x, c.y, c.z, c.x + d.x, c.y + d.y, c.z + d.z); } }
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    const hl = new THREE.LineSegments(hg, M.hair); hl.userData.noOcclude = true; head.add(hl);
  }
  // plumose antennae
  for (const z of [-1, 1]) {
    const a0 = v3(0.05, 0.035, z * 0.018), a1 = v3(0.19, 0.145, z * 0.075), a2 = v3(0.31, 0.215, z * 0.12);
    mesh(head, new THREE.SphereGeometry(0.019, 12, 10), M.leg, [a0.x, a0.y, a0.z]);
    mesh(head, tube([a0, a1, a2], [0.0045, 0.0032, 0.0019], 6), M.leg);
    const P = [];
    for (let i = 1; i <= 13; i++) {
      const u = i / 14, c = u < 0.5 ? a0.clone().lerp(a1, u * 2) : a1.clone().lerp(a2, (u - 0.5) * 2);
      for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2 + r(); const d = v3(0, Math.cos(a), Math.sin(a)).multiplyScalar(0.07 * (0.7 + 0.5 * r()) * (1.1 - u * 0.5)); d.x += 0.018; P.push(c.x, c.y, c.z, c.x + d.x, c.y + d.y, c.z + d.z); }
    }
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    const hl = new THREE.LineSegments(hg, M.hair); hl.userData.noOcclude = true; head.add(hl);
  }

  // abdomen: tapering, banded sheen, with the silvery lateral tufts at the tip
  // abdomen: long, slender and tapering, lifted slightly, as a mosquito's is (a ball-chain reads as a fly)
  const abd = new THREE.Group(); abd.position.set(-0.05, H0 + 0.045, 0); B.add(abd);
  const ap = [v3(0, 0, 0), v3(-0.18, 0.012, 0), v3(-0.38, 0.03, 0), v3(-0.58, 0.042, 0), v3(-0.74, 0.038, 0), v3(-0.84, 0.022, 0)];
  mesh(abd, tube(ap, [0.085, 0.082, 0.072, 0.056, 0.036, 0.015], 18), M.body);
  // faint segment rings so it still reads as segmented up close
  for (let i = 1; i <= 6; i++) {
    const u = i / 7, c = new THREE.CatmullRomCurve3(ap).getPoint(u);
    const rr = 0.085 * (1 - u * 0.72) + 0.004;
    const r2 = mesh(abd, new THREE.TorusGeometry(rr, 0.0055, 6, 20), M.leg, [c.x, c.y, c.z], { cast: false });
    r2.rotation.y = Math.PI / 2; r2.rotation.x = 0.06;
  }
  // the lateral scale tufts at the tip: fine hairs, not paddles
  for (const z of [-1, 1]) {
    const P = [], o = v3(-0.8, 0.02, z * 0.018);
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; const L2 = 0.055 + 0.03 * Math.cos(a * 2);
      P.push(o.x, o.y, o.z, o.x - L2 * 0.5, o.y + L2 * Math.sin(a) * 0.5, o.z + z * L2 * (0.5 + 0.5 * Math.abs(Math.cos(a)))); }
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    const hl = new THREE.LineSegments(hg, new THREE.LineBasicMaterial({ color: '#b9d2d6', transparent: true, opacity: 0.8 }));
    hl.userData.noOcclude = true; abd.add(hl);
  }

  // legs: six, iridescent, the hind pair held up and out with a tuft on the tarsus
  const legs = [];
  const hip = [0.07, 0.0, -0.09];
  for (let i = 0; i < 3; i++) for (const z of [-1, 1]) {
    const out = 0.3 + i * 0.1, back = -i * 0.13, up = i === 2 ? 0.3 : 0.0;
    const pts = [
      v3(hip[i], H0 + 0.01, z * 0.06),
      v3(hip[i] + 0.06 + back * 0.3, H0 + 0.1 + up * 0.4, z * (0.16 + out * 0.22)),
      v3(hip[i] + back * 0.9, H0 - 0.08 + up * 0.9, z * (0.3 + out * 0.5)),
      v3(hip[i] + back * 1.9, up > 0 ? H0 + 0.52 : 0.002, z * (0.5 + out * 0.95)),
    ];
    const lg = makeLeg(B, pts, 0.013, M, false);
    if (i === 2) {   // hind tarsal tuft: a small brush of hairs, not a white paddle
      const P = [], o = pts[3];
      for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; P.push(o.x, o.y, o.z, o.x + 0.045 * Math.cos(a), o.y + 0.03 + 0.03 * Math.sin(a), o.z + z * 0.03); }
      const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      const hl = new THREE.LineSegments(hg, new THREE.LineBasicMaterial({ color: '#cfe3e6', transparent: true, opacity: 0.85 }));
      hl.userData.noOcclude = true; lg.add(hl);
    }
    legs.push(lg);
  }

  // wings: longer and broader than Aedes, held out at rest
  const wings = [];
  for (const z of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(0.02, H0 + 0.1, z * 0.05); B.add(pivot);
    const w = mesh(pivot, new THREE.PlaneGeometry(0.66, 0.19), M.wing, [-0.3, 0, 0], { cast: false });
    // tilted ~35 deg off horizontal and swept back, so the wing always catches light instead of vanishing edge-on
    w.rotation.set(Math.PI / 2 - z * 0.0, 0, 0); w.userData.noOcclude = true;
    pivot.rotation.set(z * 0.62, z * 0.34, 0.17);
    wings.push(pivot);
  }

  noOcc(g);
  const probTip = () => prob.localToWorld(v3(0.04, -0.252, 0));
  return {
    g, wings, headW: () => head.getWorldPosition(v3()), probTip,
    // k = 0 at rest, 1 in flight
    setFly(t, k = 0) {
      const f = Math.sin(t * 46) * k;
      wings.forEach((p, i) => { const z = i ? 1 : -1; p.rotation.z = z * (0.06 + 0.95 * f * k); p.rotation.y = z * (0.3 - 0.25 * k); });
      B.rotation.z = -0.07 * k + 0.012 * Math.sin(t * 2.3);
      B.position.y = 0.012 * Math.sin(t * 3.1) * (1 - k);
    },
  };
}

// ---------------------------------------------------------------- the predatory larva
// Stout, reddish-purple and translucent, with a big head and grasping mouth brushes. strike(t, t0) lunges and snaps.
// Returns { g, wiggle(t, k), strike(t, t0), mouthW() }
export function makePredatorLarva({ s = 0.016, seed = 41 } = {}) {
  const g = new THREE.Group();
  const root = new THREE.Group(); g.add(root); root.scale.setScalar(s);
  // deep maroon and matte: a translucent animal, not a glossy toy
  const skin = new THREE.MeshPhysicalMaterial({ color: '#8d4149', roughness: 0.58, transmission: 0.22, thickness: 0.6, clearcoat: 0.25, clearcoatRoughness: 0.5, transparent: true, opacity: 0.97, sheen: 0.45, sheenColor: new THREE.Color('#b8707a') });
  const dark = new THREE.MeshPhysicalMaterial({ color: '#5b2029', roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.45 });
  const gut = new THREE.MeshPhysicalMaterial({ color: '#2a0d14', roughness: 0.5, transparent: true, opacity: 0.55 });
  const brushM = new THREE.LineBasicMaterial({ color: '#6d3a42', transparent: true, opacity: 0.55 });
  const r = mulberry(seed);

  // head: broad, with two grasping mouth brushes that close
  const headG = new THREE.Group(); headG.position.set(0, -1.05, 0); root.add(headG);
  const head = mesh(headG, new THREE.SphereGeometry(0.2, 20, 14), dark, [0, 0, 0]); head.scale.set(1.2, 0.92, 1.1);
  for (const z of [-1, 1]) mesh(headG, new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshPhysicalMaterial({ color: '#120509', roughness: 0.2, clearcoat: 1 }), [0.07, 0.04, z * 0.09]);
  const jaws = [];
  for (const z of [-1, 1]) {
    // the jaws project clearly AHEAD of the head, so the brushes never read as loose hairs floating beside it
    const j = new THREE.Group(); j.position.set(0.17, -0.03, z * 0.07); headG.add(j);
    mesh(j, tube([v3(0, 0, 0), v3(0.12, -0.02, -z * 0.015), v3(0.23, -0.07, -z * 0.035)], [0.038, 0.028, 0.013], 9), dark);
    const P = [];
    for (let i = 1; i < 11; i++) {
      const u = i / 11, c = v3(0.023 * i, -0.006 * i - 0.004 * i * i * 0.4, -z * 0.035 * u * u);
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + r() * 0.8;
        P.push(c.x, c.y, c.z, c.x + 0.03 * Math.cos(a), c.y + 0.062 * Math.sin(a) * (0.5 + u), c.z + z * 0.05 * (0.3 + 0.7 * Math.abs(Math.cos(a)))); } }
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    const hl = new THREE.LineSegments(hg, brushM); hl.userData.noOcclude = true; j.add(hl);
    jaws.push({ j, z });
  }

  // thorax: wide
  const thx = mesh(root, new THREE.SphereGeometry(0.2, 24, 16), skin, [0, -0.78, 0]); thx.scale.set(1.0, 1.45, 1.0);
  mesh(root, new THREE.SphereGeometry(0.105, 14, 10), gut, [0, -0.78, 0], { cast: false });

  // a chain of fat abdominal segments so it can bend
  const chain = []; let parent = new THREE.Group(); parent.position.set(0, -0.66, 0); root.add(parent);
  for (let i = 0; i < 8; i++) {
    const sg = new THREE.Group(); sg.position.set(0, i === 0 ? 0 : 0.115, 0); parent.add(sg);
    const rr = 0.115 * (1 - i * 0.055);
    const m = mesh(sg, new THREE.SphereGeometry(rr, 16, 12), skin, [0, 0.05, 0]); m.scale.set(1.05, 0.82, 1.05);
    if (i < 6) mesh(sg, new THREE.SphereGeometry(rr * 0.5, 10, 8), gut, [0, 0.05, 0], { cast: false });
    const P = [];
    for (const z of [-1, 1]) for (let q = 0; q < 5; q++) { const a = -0.5 + q * 0.3; P.push(0, 0.05, 0, z * 0.13 * Math.cos(a), 0.05 + 0.1 * Math.sin(a), z * 0.055 + 0.05 * Math.cos(a * 2)); }
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    const hl = new THREE.LineSegments(hg, brushM); hl.userData.noOcclude = true; sg.add(hl);
    chain.push(sg); parent = sg;
  }
  // the short stubby siphon and tail fan
  mesh(parent, new THREE.CylinderGeometry(0.045, 0.06, 0.14, 10), dark, [0.03, 0.12, 0]);
  for (const z of [-1, 1]) { const f = mesh(parent, new THREE.SphereGeometry(0.07, 10, 8), skin, [-0.04, 0.12, z * 0.05]); f.scale.set(0.5, 0.9, 1.5); }

  noOcc(g);
  return {
    g,
    mouthW: () => headG.localToWorld(v3(0.2, -0.16, 0)),
    wiggle(t, k = 1) {
      const ph = seed * 1.3;
      chain.forEach((sg, i) => { sg.rotation.z = k * 0.2 * Math.sin(t * 6.5 + ph - i * 0.6); });
      headG.rotation.z = k * 0.14 * Math.sin(t * 6.5 + ph + 0.8);
    },
    // a lunge: wind back, snap forward, jaws close
    strike(t, t0, d = 0.5) {
      const u = Math.min(1, Math.max(0, (t - t0) / d));
      const wind = Math.sin(Math.PI * Math.min(1, u * 3)) * (u < 0.33 ? 1 : 0);
      const lunge = u < 0.33 ? 0 : Math.sin(Math.PI * ((u - 0.33) / 0.67));
      root.position.y = 0.0;
      headG.rotation.z = -0.5 * wind + 0.35 * lunge;
      root.rotation.z = 0.22 * wind - 0.16 * lunge;
      const close = u < 0.4 ? 0 : Math.min(1, (u - 0.4) / 0.25) * (1 - Math.max(0, (u - 0.85) / 0.15));
      jaws.forEach(({ j, z }) => { j.rotation.y = z * (0.55 - 0.75 * close); j.rotation.z = -0.3 * close; });
      return lunge;
    },
  };
}

// ---------------------------------------------------------------- the rearing room
// A bright, clean insectary: pale walls, a long bench, steel racks of white water trays, ceiling light panels.
// Built to read in a fast whip: strong horizontal rack lines and glinting water.
// Returns { g, trays: [mesh], light }
export function makeRearingRoom({ w = 7, d = 9, h = 3.1, seed = 51 } = {}) {
  const g = new THREE.Group();
  const r = mulberry(seed);
  const wallTex = canvasTex(512, 512, (x, W2, H2) => {
    x.fillStyle = '#e9edef'; x.fillRect(0, 0, W2, H2);
    const rr = mulberry(52);
    for (let i = 0; i < 2200; i++) { x.fillStyle = `rgba(${180 + 50 * rr()},${188 + 50 * rr()},${192 + 50 * rr()},0.3)`; x.fillRect(rr() * W2, rr() * H2, 2, 2); }
  }, { repeat: [2, 2] });
  const wall = new THREE.MeshPhysicalMaterial({ map: wallTex, color: '#ffffff', roughness: 0.82 });
  const floorTex = canvasTex(512, 512, (x, W2, H2) => {
    x.fillStyle = '#b9c0c2'; x.fillRect(0, 0, W2, H2);
    const rr = mulberry(53);
    for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(${150 + 70 * rr()},${158 + 70 * rr()},${160 + 70 * rr()},0.35)`; x.beginPath(); x.arc(rr() * W2, rr() * H2, 1 + rr() * 2.5, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(120,130,132,0.5)'; x.lineWidth = 3;
    for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * W2 / 4, 0); x.lineTo(i * W2 / 4, H2); x.stroke(); x.beginPath(); x.moveTo(0, i * H2 / 4); x.lineTo(W2, i * H2 / 4); x.stroke(); }
  }, { repeat: [3, 4] });
  const floor = mesh(g, new THREE.PlaneGeometry(w, d), new THREE.MeshPhysicalMaterial({ map: floorTex, roughness: 0.45, clearcoat: 0.3 }), [0, 0, 0], { cast: false });
  floor.rotation.x = -Math.PI / 2;
  const back = mesh(g, new THREE.PlaneGeometry(w, h), wall, [0, h / 2, -d / 2], { cast: false });
  for (const sx of [-1, 1]) { const s2 = mesh(g, new THREE.PlaneGeometry(d, h), wall, [sx * w / 2, h / 2, 0], { cast: false }); s2.rotation.y = -sx * Math.PI / 2; }
  const ceil = mesh(g, new THREE.PlaneGeometry(w, d), new THREE.MeshPhysicalMaterial({ color: '#f2f5f6', roughness: 0.9 }), [0, h, 0], { cast: false }); ceil.rotation.x = Math.PI / 2;

  // ceiling light panels
  const panelM = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) {
    const p = mesh(g, new THREE.PlaneGeometry(1.5, 0.42), panelM, [i * 2.1, h - 0.02, k * 2.6], { cast: false, recv: false });
    p.rotation.x = Math.PI / 2; p.userData.noOcclude = true;
  }

  // steel racks with white trays of water
  const steel = new THREE.MeshPhysicalMaterial({ color: '#aeb6ba', roughness: 0.3, metalness: 0.85 });
  const trayM = new THREE.MeshPhysicalMaterial({ color: '#eceff1', roughness: 0.42, clearcoat: 0.4 });
  const linerM = new THREE.MeshPhysicalMaterial({ color: '#39474a', roughness: 0.7 });
  // real rearing water: tea-coloured with the food in it, so a white tray is not a white box
  const waterM = new THREE.MeshPhysicalMaterial({ color: '#4e6f5f', roughness: 0.05, metalness: 0, transmission: 0.45, thickness: 0.09, ior: 1.33, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, attenuationColor: new THREE.Color('#2b4036'), attenuationDistance: 0.25 });
  const wrigM = new THREE.MeshPhysicalMaterial({ color: '#4a2a30', roughness: 0.6 });
  const trays = [];
  for (const sx of [-1, 1]) {
    const rack = new THREE.Group(); rack.position.set(sx * 1.78, 0, -0.4); g.add(rack);
    for (const px of [-0.42, 0.42]) for (const pz of [-2.7, 2.7]) mesh(rack, new THREE.BoxGeometry(0.05, 2.35, 0.05), steel, [px, 1.175, pz]);
    for (let lv = 0; lv < 4; lv++) {
      const y = 0.42 + lv * 0.6;
      mesh(rack, new THREE.BoxGeometry(0.92, 0.035, 5.5), steel, [0, y, 0]);
      for (let tz = -2; tz <= 2; tz++) {
        // an OPEN basin, not a solid box: four thin walls on a base, so the water inside is visible
        const cz2 = tz * 1.05;
        const t = mesh(rack, new THREE.BoxGeometry(0.78, 0.018, 0.92), trayM, [0, y + 0.029, cz2]);
        for (const pz of [-0.451, 0.451]) mesh(rack, new THREE.BoxGeometry(0.78, 0.082, 0.018), trayM, [0, y + 0.079, cz2 + pz]);
        for (const px of [-0.381, 0.381]) mesh(rack, new THREE.BoxGeometry(0.018, 0.082, 0.884), trayM, [px, y + 0.079, cz2]);
        mesh(rack, new THREE.BoxGeometry(0.744, 0.006, 0.884), linerM, [0, y + 0.041, cz2], { cast: false });
        const wtr = mesh(rack, new THREE.BoxGeometry(0.744, 0.052, 0.884), waterM, [0, y + 0.069, cz2], { cast: false });
        wtr.userData.noOcclude = true;
        // wrigglers hanging at the surface of every tray, so the room is full of what it rears
        { const n = 30, inst = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.0055, 0.022, 3, 6), wrigM, n); const d2 = new THREE.Object3D();
          for (let q = 0; q < n; q++) { d2.position.set((r() - 0.5) * 0.68, y + 0.084, cz2 + (r() - 0.5) * 0.82); d2.rotation.set(Math.PI / 2.4 + (r() - 0.5) * 0.6, r() * 6.28, 0); d2.updateMatrix(); inst.setMatrixAt(q, d2.matrix); }
          inst.userData.noOcclude = true; inst.userData.prop = true; rack.add(inst); }
        // a hand-written label clipped to the front rim
        { const lb = mesh(rack, new THREE.PlaneGeometry(0.2, 0.055), new THREE.MeshPhysicalMaterial({ color: ['#ffe9a8', '#d8ecff', '#ffd9d2'][(lv + tz + 4) % 3], roughness: 0.9, side: THREE.DoubleSide }), [0.1, y + 0.08, cz2 + 0.461], { cast: false });
          lb.userData.noOcclude = true; }
        trays.push({ tray: t, water: wtr, at: () => rack.localToWorld(v3(0, y + 0.12, tz * 1.05)) });
      }
    }
  }
  // a bench along the back with a few jars
  mesh(g, new THREE.BoxGeometry(w - 2.2, 0.08, 0.7), new THREE.MeshPhysicalMaterial({ color: '#dfe4e6', roughness: 0.35, clearcoat: 0.5 }), [0, 0.92, -d / 2 + 0.4]);
  for (const px of [-1.5, -0.6, 0.5, 1.4]) {
    const jh = 0.2 + r() * 0.1;
    const j = mesh(g, new THREE.CylinderGeometry(0.075, 0.075, jh, 18), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transmission: 0.9, thickness: 0.1, ior: 1.5, transparent: true, clearcoat: 1 }), [px, 0.96 + jh / 2, -d / 2 + 0.4]);
    j.userData.noOcclude = true;
  }
  // a trolley of spare trays in the aisle
  { const cart = new THREE.Group(); cart.position.set(0.15, 0, 1.9); cart.rotation.y = 0.22; g.add(cart);
    for (const px of [-0.3, 0.3]) for (const pz of [-0.42, 0.42]) mesh(cart, new THREE.BoxGeometry(0.035, 0.84, 0.035), steel, [px, 0.44, pz]);
    for (const y of [0.3, 0.86]) mesh(cart, new THREE.BoxGeometry(0.72, 0.03, 0.98), steel, [0, y, 0]);
    for (let k = 0; k < 4; k++) {
      const yy = 0.90 + k * 0.095;
      mesh(cart, new THREE.BoxGeometry(0.62, 0.014, 0.78), trayM, [0, yy, 0]);
      for (const pz of [-0.383, 0.383]) mesh(cart, new THREE.BoxGeometry(0.62, 0.07, 0.014), trayM, [0, yy + 0.042, pz]);
      for (const px of [-0.303, 0.303]) mesh(cart, new THREE.BoxGeometry(0.014, 0.07, 0.752), trayM, [px, yy + 0.042, 0]);
      mesh(cart, new THREE.BoxGeometry(0.59, 0.005, 0.75), linerM, [0, yy + 0.012, 0], { cast: false });
    }
    for (const px of [-0.3, 0.3]) for (const pz of [-0.42, 0.42]) { const wh = mesh(cart, new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12), new THREE.MeshPhysicalMaterial({ color: '#2a2e32', roughness: 0.8 }), [px, 0.045, pz]); wh.rotation.z = Math.PI / 2; }
    cart.traverse((m) => { if (m.isMesh) m.userData.prop = true; }); }
  // a netted cage of adults on the bench, so the room shows what the trays grow into
  { const cage = new THREE.Group(); cage.position.set(2.0, 0.96, -d / 2 + 0.4); g.add(cage);
    const barM = new THREE.MeshPhysicalMaterial({ color: '#d7dcde', roughness: 0.45 });
    const netM = new THREE.MeshPhysicalMaterial({ color: '#f2f4f2', roughness: 0.95, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false });
    for (const px of [-0.26, 0.26]) for (const pz of [-0.26, 0.26]) mesh(cage, new THREE.BoxGeometry(0.02, 0.56, 0.02), barM, [px, 0.28, pz]);
    for (const y of [0.01, 0.55]) { mesh(cage, new THREE.BoxGeometry(0.54, 0.02, 0.02), barM, [0, y, -0.26]); mesh(cage, new THREE.BoxGeometry(0.54, 0.02, 0.02), barM, [0, y, 0.26]); mesh(cage, new THREE.BoxGeometry(0.02, 0.02, 0.54), barM, [-0.26, y, 0]); mesh(cage, new THREE.BoxGeometry(0.02, 0.02, 0.54), barM, [0.26, y, 0]); }
    for (const [px, pz, ry] of [[0, -0.26, 0], [0, 0.26, 0], [-0.26, 0, Math.PI / 2], [0.26, 0, Math.PI / 2]]) { const pn = mesh(cage, new THREE.PlaneGeometry(0.52, 0.54), netM, [px, 0.28, pz], { cast: false }); pn.rotation.y = ry; pn.userData.noOcclude = true; }
    const topn = mesh(cage, new THREE.PlaneGeometry(0.52, 0.52), netM, [0, 0.55, 0], { cast: false }); topn.rotation.x = -Math.PI / 2; topn.userData.noOcclude = true;
    const adM = new THREE.MeshPhysicalMaterial({ color: '#2d3236', roughness: 0.55 });
    const n = 22, inst = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.004, 0.016, 3, 6), adM, n), d2 = new THREE.Object3D();
    for (let q = 0; q < n; q++) { d2.position.set((r() - 0.5) * 0.44, 0.07 + r() * 0.44, (r() - 0.5) * 0.44); d2.rotation.set(r() * 6.28, r() * 6.28, r() * 6.28); d2.updateMatrix(); inst.setMatrixAt(q, d2.matrix); }
    inst.userData.noOcclude = true; cage.add(inst);
    cage.traverse((m) => { if (m.isMesh) m.userData.prop = true; }); }
  // coiled tubing and a clipboard at the end of each rack
  for (const sx of [-1, 1]) {
    const tb = new THREE.Group(); tb.position.set(sx * (w / 2 - 0.12), 1.75, 1.6); g.add(tb);
    const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40, a = u * Math.PI * 4; pts.push(v3(0.02 * Math.sin(a), -u * 0.5 + 0.2 * Math.sin(a * 0.5), 0.16 * Math.cos(a))); }
    const tubeM = new THREE.MeshPhysicalMaterial({ color: '#8fa0a6', roughness: 0.5, clearcoat: 0.5 });
    const tm = mesh(tb, tube(pts, pts.map(() => 0.012), 7), tubeM); tm.userData.prop = true;
    const cb = mesh(g, new THREE.BoxGeometry(0.012, 0.3, 0.22), new THREE.MeshPhysicalMaterial({ color: '#e8e2cf', roughness: 0.8 }), [sx * 2.26, 1.35, -3.05]);
    cb.rotation.y = -sx * 0.25; cb.userData.prop = true;
  }
  const light = new THREE.PointLight('#eef6f8', 6, 16, 1.6); light.position.set(0, h - 0.35, 0.5); g.add(light);
  const light2 = new THREE.PointLight('#eef6f8', 4, 14, 1.6); light2.position.set(0, h - 0.35, -3.0); g.add(light2);
  return { g, trays, light, light2 };
}

// ---------------------------------------------------------------- explainer props (episode 21)

// A raft of mosquito eggs floating on the water: n eggs packed in a rough oval. setCount(k) shows the first k.
export function makeEggRaft({ n = 120, s = 1, seed = 61 } = {}) {
  const g = new THREE.Group();
  const r = mulberry(seed);
  const m = new THREE.MeshPhysicalMaterial({ color: '#4a4034', roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3, sheen: 0.5, sheenColor: new THREE.Color('#8a7a62') });
  const geo = new THREE.SphereGeometry(0.008 * s, 8, 6); geo.scale(1, 1, 2.6);
  const inst = new THREE.InstancedMesh(geo, m, n);
  inst.castShadow = true; inst.userData.noOcclude = true;
  const d = new THREE.Object3D();
  const cols = Math.ceil(Math.sqrt(n * 2.2));
  for (let i = 0; i < n; i++) {
    const cx = i % cols, cz = Math.floor(i / cols);
    const rows = Math.ceil(n / cols);
    const u = cx / (cols - 1 || 1) - 0.5, w2 = cz / (rows - 1 || 1) - 0.5;
    // trim the corners so the raft is a lozenge, as a real egg raft is
    const k = 1 - 0.75 * (Math.abs(u) * Math.abs(w2)) * 4;
    d.position.set(u * 0.17 * s * k + (r() - 0.5) * 0.004, 0, w2 * 0.075 * s * k + (r() - 0.5) * 0.004);
    d.rotation.set(0.1 * (r() - 0.5), r() * 0.4, 0.22 + 0.1 * (r() - 0.5));
    d.scale.setScalar(0.9 + 0.2 * r());
    d.updateMatrix(); inst.setMatrixAt(i, d.matrix);
  }
  inst.count = n; g.add(inst);
  return { g, inst, setCount(k) { inst.count = Math.max(0, Math.min(n, Math.round(k))); } };
}

// A DNA double helix that can light one segment: the "it's already in their DNA" beat.
export function makeHelix({ turns = 3, h = 1.2, rad = 0.17, rungs = 26 } = {}) {
  const g = new THREE.Group();
  const strand = new THREE.MeshPhysicalMaterial({ color: '#4fd6c8', roughness: 0.25, metalness: 0.1, emissive: '#0e4a44', emissiveIntensity: 0.6, clearcoat: 1 });
  const rungM = new THREE.MeshPhysicalMaterial({ color: '#cfe9ff', roughness: 0.3, emissive: '#1a3a52', emissiveIntensity: 0.4, clearcoat: 0.8 });
  const hot = new THREE.MeshPhysicalMaterial({ color: '#ffd23a', roughness: 0.2, emissive: '#ffb000', emissiveIntensity: 2.2, clearcoat: 1 });
  const path = (ph) => { const p = []; for (let i = 0; i <= 60; i++) { const u = i / 60, a = u * turns * Math.PI * 2 + ph; p.push(v3(Math.cos(a) * rad, u * h - h / 2, Math.sin(a) * rad)); } return p; };
  for (const ph of [0, Math.PI]) mesh(g, tube(path(ph), [0.018, 0.018], 8), strand);
  const bars = [];
  for (let i = 0; i < rungs; i++) {
    const u = (i + 0.5) / rungs, a = u * turns * Math.PI * 2;
    const p0 = v3(Math.cos(a) * rad, u * h - h / 2, Math.sin(a) * rad);
    const p1 = v3(-Math.cos(a) * rad, u * h - h / 2, -Math.sin(a) * rad);
    const b = mesh(g, new THREE.CylinderGeometry(0.009, 0.009, p0.distanceTo(p1), 8), rungM, [0, p0.y, 0]);
    b.quaternion.setFromUnitVectors(v3(0, 1, 0), p1.clone().sub(p0).normalize());
    bars.push(b);
  }
  return { g, bars, light(i, on) { const b = bars[((i % bars.length) + bars.length) % bars.length]; b.material = on ? hot : rungM; b.scale.setScalar(on ? 1.45 : 1); } };
}

// A grid of n mosquito silhouettes; the first `gold` of them can be lit. For "about 3 in 100".
export function makeIconGrid({ n = 100, cols = 10, gap = 0.1, seed = 71 } = {}) {
  const g = new THREE.Group();
  const tex = canvasTex(64, 64, (x, W2, H2) => {
    x.clearRect(0, 0, W2, H2); x.strokeStyle = '#ffffff'; x.lineWidth = 4; x.lineCap = 'round';
    x.beginPath(); x.ellipse(32, 36, 7, 15, 0.5, 0, 7); x.stroke();            // body
    x.beginPath(); x.arc(24, 21, 6, 0, 7); x.stroke();                          // head
    x.beginPath(); x.moveTo(20, 18); x.lineTo(9, 9); x.stroke();                // proboscis
    x.beginPath(); x.ellipse(40, 28, 13, 5, -0.5, 0, 7); x.stroke();            // wing
    for (const [ax, ay] of [[14, 30], [18, 44], [30, 52]]) { x.beginPath(); x.moveTo(28, 32); x.lineTo(ax, ay); x.stroke(); }
  });
  const dim = new THREE.MeshBasicMaterial({ map: tex, transparent: true, color: '#8fa6ad', opacity: 0.55, depthWrite: false });
  const gold = new THREE.MeshBasicMaterial({ map: tex, transparent: true, color: '#ffd23a', depthWrite: false });
  const cells = [];
  const rows = Math.ceil(n / cols);
  for (let i = 0; i < n; i++) {
    const cx = i % cols, cz = Math.floor(i / cols);
    const m = mesh(g, new THREE.PlaneGeometry(gap * 0.82, gap * 0.82), dim, [(cx - (cols - 1) / 2) * gap, ((rows - 1) / 2 - cz) * gap, 0], { cast: false, recv: false });
    m.userData.noOcclude = true; cells.push(m);
  }
  void seed;
  return {
    g, cells,
    setGold(k) { cells.forEach((c, i) => { c.material = i < k ? gold : dim; c.scale.setScalar(i < k ? 1.35 : 1); }); },
    setGoldAt(list) { const S = new Set(list); cells.forEach((c, i) => { const on = S.has(i); c.material = on ? gold : dim; c.scale.setScalar(on ? 1.4 : 1); }); },
  };
}

// The two vote buttons on one plinth: green REWIRE on the left, red ERASE on the right.
export function makeVoteButtons({ s = 1 } = {}) {
  const g = new THREE.Group();
  const box = new THREE.MeshPhysicalMaterial({ color: '#2a2f36', roughness: 0.5, clearcoat: 0.4 });
  mesh(g, new THREE.BoxGeometry(0.46 * s, 0.1 * s, 0.26 * s), box, [0, 0, 0]);
  const caps = {};
  for (const [k, x, col, em] of [['rewire', -0.11, '#17c964', '#0a5c2c'], ['erase', 0.11, '#ff3b4e', '#6a0d16']]) {
    mesh(g, new THREE.CylinderGeometry(0.082 * s, 0.09 * s, 0.045 * s, 24), box, [x * s, 0.055 * s, 0]);
    const cap = mesh(g, new THREE.SphereGeometry(0.078 * s, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08, emissive: em, emissiveIntensity: 0.55 }), [x * s, 0.075 * s, 0]);
    cap.scale.y = 0.62; caps[k] = cap;
  }
  return { g, caps, press(k, amt) { const c = caps[k]; if (!c) return; c.position.y = (0.075 - 0.03 * amt) * s; c.material.emissiveIntensity = 0.55 + 1.6 * amt; } };
}

// A simple five-petal flower head on a stem, for the mosquito to feed on in the cold open.
export function makeFlower({ s = 1, col = '#f6e7b4', seed = 81 } = {}) {
  const g = new THREE.Group();
  const stem = new THREE.MeshPhysicalMaterial({ color: '#5f7f3c', roughness: 0.7 });
  const petal = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.55, sheen: 0.8, sheenColor: new THREE.Color('#ffffff'), side: THREE.DoubleSide, transmission: 0.12, thickness: 0.02 });
  const mid = new THREE.MeshPhysicalMaterial({ color: '#e0a32a', roughness: 0.6 });
  mesh(g, new THREE.CylinderGeometry(0.006 * s, 0.009 * s, 0.5 * s, 8), stem, [0, 0.25 * s, 0]);
  const head = new THREE.Group(); head.position.set(0, 0.5 * s, 0); g.add(head);
  const r = mulberry(seed);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + r() * 0.2;
    const p = mesh(head, new THREE.CircleGeometry(0.052 * s, 14), petal, [Math.cos(a) * 0.045 * s, 0.004 * s, Math.sin(a) * 0.045 * s]);
    p.rotation.set(-Math.PI / 2 + 0.3, a, 0); p.scale.set(0.7, 1.15, 1);
  }
  const c = mesh(head, new THREE.SphereGeometry(0.026 * s, 16, 12), mid, [0, 0.008 * s, 0]); c.scale.y = 0.55;
  return { g, head, nectarW: () => head.localToWorld(v3(0, 0.02 * s, 0)) };
}
