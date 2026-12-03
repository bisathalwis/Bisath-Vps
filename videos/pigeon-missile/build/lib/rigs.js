// Jointed 3D characters with analytic two-bone IK (hands and feet hit exact world targets).
import * as THREE from 'three';
import { std, mesh, sph, limbGeo, canvasTex, v3, clamp, mulberry, noiseTex, smooth } from './core.js';

const DOWN = new THREE.Vector3(0, -1, 0);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();

// Two-bone IK. `parent` holds joint.position in its local space. Lengths are in that local space.
export function solveIK(parent, joint, mid, Lu, Lf, targetW, poleW) {
  parent.updateWorldMatrix(true, false);
  _m.copy(parent.matrixWorld).invert();
  const T = targetW.clone().applyMatrix4(_m);
  const P = poleW.clone().applyMatrix4(_m);
  const S = joint.position.clone();
  const toT = T.clone().sub(S);
  let d = toT.length();
  const dir = d > 1e-6 ? toT.clone().divideScalar(d) : DOWN.clone();
  d = clamp(d, Math.abs(Lu - Lf) + 1e-3, Lu + Lf - 1e-4);
  const a = Math.acos(clamp((Lu * Lu + d * d - Lf * Lf) / (2 * Lu * d), -1, 1));
  const toP = P.clone().sub(S);
  let perp = toP.sub(dir.clone().multiplyScalar(toP.dot(dir)));
  if (perp.lengthSq() < 1e-8) perp = new THREE.Vector3(0, 0, 1).cross(dir);
  perp.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(a)).add(perp.multiplyScalar(Math.sin(a))).normalize();
  const E = S.clone().add(u.clone().multiplyScalar(Lu));
  const f = S.clone().add(dir.clone().multiplyScalar(d)).sub(E).normalize();
  joint.quaternion.setFromUnitVectors(DOWN, u);
  mid.quaternion.setFromUnitVectors(DOWN, f.applyQuaternion(_q.copy(joint.quaternion).invert()));
  return Math.abs(toT.length() - d) < 1e-3; // reachable?
}

// ---------------------------------------------------------------- textures
const stripes = (a, b, n = 8) => canvasTex(64, 512, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let y = 0; y < h; y += h / n) g.fillRect(0, y, w, h / n / 2); });
const dots = (bg, fg) => canvasTex(256, 128, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; for (let y = 10; y < h; y += 26) for (let x = (y / 26) % 2 ? 6 : 18; x < w; x += 26) { g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill(); } });
const knit = (c) => canvasTex(128, 128, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; for (let x = 0; x < w; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } });
const catFur = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#e8892a'; g.fillRect(0, 0, w, h);
  const r = mulberry(5);
  for (let x = 0; x < w; x += 34) { g.fillStyle = 'rgba(150,70,10,0.55)'; g.beginPath(); g.ellipse(x + 10, h / 2, 8, h * 0.38, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 3000; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,220,170,0.12)' : 'rgba(90,40,5,0.12)'; g.fillRect(r() * w, r() * h, 1, 3); }
});
const ratFur = noiseTex(0x7d8088, 0.18, 9, 128);
const stinkTex = canvasTex(128, 128, (g) => { g.strokeStyle = '#86c94a'; g.lineWidth = 6; g.lineCap = 'round'; for (const x of [30, 64, 98]) { g.beginPath(); for (let y = 120; y > 10; y -= 4) g.lineTo(x + Math.sin(y / 12) * 9, y); g.stroke(); } });
const sweatTex = canvasTex(64, 64, (g) => { g.fillStyle = '#9ad9ff'; g.beginPath(); g.moveTo(32, 6); g.quadraticCurveTo(54, 40, 32, 58); g.quadraticCurveTo(10, 40, 32, 6); g.fill(); });

function blob(parent, r, op = 0.35) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: op, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.012;
  m.userData.noOcclude = true;
  m.renderOrder = 1;
  parent.add(m);
  return m;
}

// ---------------------------------------------------------------- faces
const LID = { open: -1.9, wide: -1.9, half: 0.42, smug: 0.55, closed: 1.55, squint: 0.95, sick: 0.75 };
function makeEyes(head, { pos, r, skinMat, iris = 0x4a7bb5, slit = false, yaw = 0.25 }) {
  const white = std(0xffffff, { roughness: 0.15 });
  return [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s * pos[0], pos[1], pos[2]);
    g.rotation.y = s * yaw;
    head.add(g);
    mesh(g, sph(r, 1, 1.12, 0.62), white, [0, 0, 0], { cast: false });
    const pup = new THREE.Group();
    g.add(pup);
    mesh(pup, sph(r * 0.62, 1, 1.1, 0.4), std(iris, { roughness: 0.2 }), [0, 0, r * 0.43], { cast: false });
    mesh(pup, slit ? sph(r * 0.16, 1, 3.4, 0.5) : sph(r * 0.34, 1, 1.12, 0.4), std(0x080808, { roughness: 0.1 }), [0, 0, r * 0.56], { cast: false });
    mesh(pup, sph(r * 0.12), new THREE.MeshBasicMaterial({ color: 0xffffff }), [r * 0.2, r * 0.26, r * 0.72], { cast: false });
    const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 1.09, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), skinMat);
    lid.scale.set(1, 1.12, 0.7);
    g.add(lid);
    return { g, pup, lid };
  });
}
function setEyes(eyes, kind, look, t, seed) {
  const blink = !['closed', 'wide'].includes(kind) && ((t + seed) % 3.1) < 0.1;
  for (const e of eyes) {
    e.lid.rotation.x = blink ? LID.closed : (LID[kind] ?? LID.open);
    const sc = kind === 'wide' ? 0.75 : 1;
    e.pup.scale.set(sc, sc, 1);
    e.pup.position.x = (look || 0) * 0.02;
  }
}
function makeMouth(head, R, y, z) {
  const g = new THREE.Group();
  g.position.set(0, y, z);
  g.rotation.x = 0.5;
  head.add(g);
  const dark = std(0x4a0d12, { roughness: 0.6 });
  const line = mesh(g, new THREE.CapsuleGeometry(R * 0.032, R * 0.3, 4, 8).rotateZ(Math.PI / 2), std(0x3a1a14), [0, 0, 0], { cast: false });
  const cav = mesh(g, sph(R * 0.25, 1, 1, 0.3), dark, [0, 0, 0], { cast: false });
  const tongue = mesh(cav, sph(R * 0.15, 1.3, 0.55, 0.6), std(0xe46b7b, { roughness: 0.4 }), [0, -R * 0.12, R * 0.04], { cast: false });
  const teeth = mesh(g, new THREE.BoxGeometry(R * 0.46, R * 0.1, R * 0.06), std(0xfbfbf4, { roughness: 0.3 }), [0, R * 0.12, R * 0.06], { cast: false });
  const low = mesh(g, new THREE.BoxGeometry(R * 0.4, R * 0.08, R * 0.06), std(0xfbfbf4, { roughness: 0.3 }), [0, -R * 0.12, R * 0.05], { cast: false });
  return { line, cav, tongue, teeth, low };
}
function setMouth(M, kind = 'flat', open = 1) {
  M.line.visible = M.cav.visible = M.teeth.visible = M.low.visible = false;
  M.tongue.visible = true;
  M.line.rotation.z = 0; M.line.position.x = 0; M.line.scale.set(1, 1, 1);
  if (kind === 'flat') M.line.visible = true;
  else if (kind === 'smile') { M.line.visible = true; M.line.scale.set(1.15, 1, 1); M.line.rotation.z = 0; M.cav.visible = true; M.cav.scale.set(1.0, 0.28, 1); M.tongue.visible = false; }
  else if (kind === 'frown') { M.line.visible = true; M.line.rotation.z = 0.0; M.line.position.y = -0.01; }
  else if (kind === 'smirk') { M.line.visible = true; M.line.rotation.z = 0.28; M.line.position.x = 0.02; }
  else if (kind === 'grin') { M.teeth.visible = M.low.visible = M.cav.visible = true; M.cav.scale.set(1.15, 0.75, 1); M.tongue.visible = false; }
  else if (kind === 'laugh') { M.cav.visible = M.teeth.visible = true; M.cav.scale.set(1.1, 0.55 + open * 0.75, 1); }
  else if (kind === 'scream') { M.cav.visible = true; M.cav.scale.set(0.95, 1.1 + open * 0.7, 1); }
  else if (kind === 'talk' || kind === 'open') { M.cav.visible = true; M.cav.scale.set(0.85, 0.25 + open * 0.6, 1); }
  else if (kind === 'chew') { M.cav.visible = true; M.cav.scale.set(0.7, 0.15 + open * 0.3, 1); M.tongue.visible = false; }
}

// ---------------------------------------------------------------- hats & props
export function makeTopHat(s = 1) {
  const g = new THREE.Group();
  const felt = std(0x16161a, { roughness: 0.55 });
  mesh(g, new THREE.CylinderGeometry(0.36 * s, 0.36 * s, 0.035 * s, 36), felt, [0, 0.017 * s, 0]);
  mesh(g, new THREE.CylinderGeometry(0.21 * s, 0.23 * s, 0.46 * s, 32), felt, [0, 0.25 * s, 0]);
  mesh(g, new THREE.CylinderGeometry(0.236 * s, 0.24 * s, 0.08 * s, 32), std(0x7a1424, { roughness: 0.4 }), [0, 0.08 * s, 0]);
  return g;
}
function makeBicorne() {
  const g = new THREE.Group();
  const sh = new THREE.Shape();
  sh.absellipse(0, 0, 0.6, 0.3, 0, Math.PI, false);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 32 });
  geo.translate(0, 0, -0.07);
  mesh(g, geo, std(0x121218, { roughness: 0.6 }));
  const pts = new THREE.EllipseCurve(0, 0, 0.61, 0.31, 0, Math.PI).getPoints(40).map((p) => v3(p.x, p.y, 0.1));
  mesh(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.022, 6), std(0xd9a52a, { metalness: 0.9, roughness: 0.3 }));
  mesh(g, new THREE.CylinderGeometry(0.075, 0.075, 0.03, 24).rotateX(Math.PI / 2), std(0xb3202c), [0.22, 0.13, 0.12]);
  mesh(g, new THREE.CylinderGeometry(0.04, 0.04, 0.04, 16).rotateX(Math.PI / 2), std(0xd9a52a, { metalness: 0.9, roughness: 0.3 }), [0.22, 0.13, 0.13]);
  return g;
}
export function makeBiscuit() {
  const g = new THREE.Group();
  mesh(g, new THREE.CylinderGeometry(0.06, 0.06, 0.025, 6), std(0xd8a85e, { roughness: 0.9, map: noiseTex(0xd8a85e, 0.2, 4, 64) }));
  return g;
}

// ---------------------------------------------------------------- people
const KINDS = {
  deckhand: { skin: 0xf2c6a0, shirt: () => std(0xffffff, { map: stripes('#f4f2ea', '#22489a') }), sleeve: 'short', pants: 0x6e4527, shoes: 0x2e1d12, hat: 'bandana', belly: 1 },
  captain: { skin: 0xf0bf97, shirt: () => std(0x1d3a7e, { roughness: 0.7 }), sleeve: 'long', pants: 0xeeeadf, shoes: 0x111111, hat: 'bicorne', belly: 1.22, moustache: true, coat: true, gloves: true },
  rival: { skin: 0xecd0be, shirt: () => std(0x1b1a20, { roughness: 0.6 }), sleeve: 'long', pants: 0x2a2930, shoes: 0x0b0b0b, hat: 'tophat', belly: 0.95, monocle: true, cravat: true, goatee: true },
  sailorA: { skin: 0xd9a07a, shirt: () => std(0xf2efe6, { roughness: 0.9 }), sleeve: 'short', pants: 0x2f4a6e, shoes: 0x2a1a10, hat: 'beanie', hatColor: '#26324a', belly: 1.05, neckerchief: 0xb3202c },
  sailorB: { skin: 0xf4cfb0, shirt: () => std(0x8a8f86, { roughness: 0.9 }), sleeve: 'short', pants: 0x5a4632, shoes: 0x2a1a10, hat: 'beanie', hatColor: '#7a4a24', belly: 1.1, beard: true },
  scientist: { skin: 0xf2c9a6, shirt: () => std(0xf4f4f0, { roughness: 0.8, map: noiseTex(0xf4f4f0, 0.04, 21, 128) }), sleeve: 'long', pants: 0x3a3b46, shoes: 0x231710, hat: 'hair', hairColor: 0x4a3020, belly: 0.98, glasses: true, labcoat: true, tie: 0x7a2a2a },
  general: { skin: 0xf0bf97, shirt: () => std(0x5f5d36, { roughness: 0.75, map: noiseTex(0x5f5d36, 0.05, 23, 128) }), sleeve: 'long', pants: 0x6e6942, shoes: 0x1a120c, hat: 'peaked', capColor: 0x5a5833, belly: 1.25, moustache: true, medals: true, tie: 0x6b6340 },
  colonel: { skin: 0xe9c09c, shirt: () => std(0x66643c, { roughness: 0.75, map: noiseTex(0x66643c, 0.05, 25, 128) }), sleeve: 'long', pants: 0x6e6942, shoes: 0x1a120c, hat: 'peaked', capColor: 0x61603a, belly: 1.0, glasses: true, medals: true, tie: 0x6b6340, hairColor: 0x2a2018 },
  sailorC: { skin: 0xf6d2b6, shirt: () => std(0xffffff, { map: stripes('#f2f0e8', '#2f7a46', 10) }), sleeve: 'short', pants: 0x6a5238, shoes: 0x2a1a10, hat: 'hair', hairColor: 0xc4612a, belly: 1 },
};
export const ARM = { Lu: 0.345, Lf: 0.365 }, LEG = { Lu: 0.4, Lf: 0.4 }, ANKLE_H = 0.065;

export function makePerson(kind, height = 2.0) {
  const P = KINDS[kind];
  const root = new THREE.Group();
  const body = new THREE.Group();
  const S = height / 2.36;
  body.scale.setScalar(S);
  root.add(body);
  const J = {};
  const skinM = std(P.skin, { roughness: 0.55 });
  const shirtM = P.shirt(), pantsM = std(P.pants, { roughness: 0.85, map: noiseTex(P.pants, 0.06, 7, 128) }), shoeM = std(P.shoes, { roughness: 0.4 });
  const B = P.belly;
  J.hips = new THREE.Group();
  J.hips.position.y = 0.9;
  body.add(J.hips);
  mesh(J.hips, sph(0.26, B, 0.62, 0.78 * B), pantsM, [0, 0.02, 0]);
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R';
    const hip = new THREE.Group();
    hip.position.set(s * 0.13, 0, 0);
    J.hips.add(hip);
    mesh(hip, sph(0.1), pantsM);
    mesh(hip, limbGeo(0.09, 0.4, 0.1), pantsM);
    const knee = new THREE.Group();
    knee.position.y = -0.4;
    hip.add(knee);
    mesh(knee, sph(0.085), kind === 'deckhand' ? skinM : pantsM);
    mesh(knee, limbGeo(0.068, 0.4, 0.082), kind === 'deckhand' ? skinM : pantsM);
    if (kind === 'deckhand') mesh(knee, new THREE.CylinderGeometry(0.1, 0.1, 0.09, 16), pantsM, [0, -0.02, 0]);
    const foot = new THREE.Group();
    foot.position.y = -0.4;
    knee.add(foot);
    mesh(foot, sph(0.095, 1, 0.62, 1.75), shoeM, [0, -0.03, 0.07]);
    J['leg' + n] = hip; J['knee' + n] = knee; J['foot' + n] = foot;
  }
  J.torso = new THREE.Group();
  J.torso.position.y = 0.04;
  J.hips.add(J.torso);
  const tg = new THREE.CapsuleGeometry(0.28, 0.22, 8, 24);
  tg.scale(B, 1, 0.78 * B);
  tg.translate(0, 0.31, 0);
  mesh(J.torso, tg, shirtM);
  const front = 0.28 * 0.78 * B;
  const gold = std(0xd9a52a, { metalness: 0.9, roughness: 0.3 });
  if (P.coat) {
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) mesh(J.torso, sph(0.03), gold, [s * 0.09, 0.08 + i * 0.13, front - 0.004], { cast: false });
    for (const s of [-1, 1]) {
      const ep = mesh(J.torso, new THREE.CylinderGeometry(0.13, 0.15, 0.05, 24), gold, [s * 0.31 * B, 0.66, 0]);
      ep.rotation.z = s * 0.35;
      for (let k = 0; k < 9; k++) mesh(ep, new THREE.CylinderGeometry(0.012, 0.012, 0.08, 5), gold, [Math.cos(k * 0.7) * 0.14, -0.05, Math.sin(k * 0.7) * 0.14], { cast: false });
    }
    const tails = mesh(J.torso, new THREE.BoxGeometry(0.5, 0.42, 0.05), shirtM, [0, -0.12, -front + 0.03]);
    tails.rotation.x = 0.18;
    mesh(J.torso, new THREE.TorusGeometry(0.268 * B, 0.03, 8, 32).rotateX(Math.PI / 2).scale(1, 1, 0.8), std(0x141414, { roughness: 0.35 }), [0, 0.1, 0], { cast: false });
    mesh(J.torso, new THREE.BoxGeometry(0.12, 0.08, 0.03), gold, [0, 0.1, 0.268 * B * 0.8 + 0.02], { cast: false });
  }
  if (P.cravat) {
    const sh = new THREE.Shape(); sh.moveTo(-0.13, 0.7); sh.lineTo(0.13, 0.7); sh.lineTo(0, 0.28); sh.closePath();
    mesh(J.torso, new THREE.ShapeGeometry(sh), std(0xf5f2ea, { side: THREE.DoubleSide }), [0, 0, front + 0.012], { cast: false });
    mesh(J.torso, sph(0.05, 1, 1.4, 0.5), std(0x9e1b29), [0, 0.6, front + 0.03], { cast: false });
    mesh(J.torso, sph(0.04, 1, 2.2, 0.5), std(0x9e1b29), [0, 0.48, front + 0.03], { cast: false });
    for (let i = 0; i < 3; i++) mesh(J.torso, sph(0.022), gold, [0.13, 0.2 + i * 0.12, front], { cast: false });
  }
  if (P.tie) {
    mesh(J.torso, new THREE.BoxGeometry(0.07, 0.36, 0.02), std(P.tie, { roughness: 0.6 }), [0, 0.43, front + 0.01], { cast: false });
    mesh(J.torso, new THREE.BoxGeometry(0.22, 0.06, 0.03), std(0xe9e4d4, { roughness: 0.8 }), [0, 0.63, front - 0.03], { cast: false });
  }
  if (P.labcoat) {
    // open white coat: lapels + a skirt that hangs to the knees
    const coatM = std(0xf7f7f3, { roughness: 0.85 });
    const skirt = mesh(J.torso, new THREE.CylinderGeometry(0.3 * B, 0.36 * B, 0.62, 28, 1, true, 0.35, Math.PI * 2 - 0.7), coatM, [0, -0.25, 0]);
    skirt.scale.z = 0.82; skirt.material.side = THREE.DoubleSide;
    for (const sx of [-1, 1]) { const l = mesh(J.torso, new THREE.BoxGeometry(0.09, 0.42, 0.025), coatM, [sx * 0.1, 0.42, front + 0.02], { cast: false }); l.rotation.z = sx * 0.28; }
    mesh(J.torso, new THREE.BoxGeometry(0.12, 0.1, 0.02), coatM, [0.17, 0.25, front], { cast: false });
    mesh(J.torso, new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6), std(0x2a5ab0), [0.15, 0.32, front + 0.012], { cast: false });
  }
  if (P.medals) {
    const cols = [0xb3202c, 0x2a5ab0, 0xd9a52a, 0x2f7a46, 0xe8e4d8];
    for (let i = 0; i < 6; i++) mesh(J.torso, new THREE.BoxGeometry(0.055, 0.03, 0.02), std(cols[i % 5], { roughness: 0.5 }), [-0.2 + (i % 3) * 0.058, 0.5 - Math.floor(i / 3) * 0.035, front - 0.02], { cast: false });
    for (const sx of [-1, 1]) mesh(J.torso, new THREE.BoxGeometry(0.16, 0.025, 0.12), std(0xd9a52a, { metalness: 0.8, roughness: 0.35 }), [sx * 0.3 * B, 0.67, 0], { cast: false });
    for (let i = 0; i < 4; i++) mesh(J.torso, sph(0.022), std(0x3a3420, { metalness: 0.6, roughness: 0.4 }), [0, 0.1 + i * 0.12, front], { cast: false });
  }
  if (P.neckerchief) mesh(J.torso, new THREE.TorusGeometry(0.12, 0.04, 8, 20).rotateX(Math.PI / 2 - 0.3), std(P.neckerchief), [0, 0.64, 0.02], { cast: false });
  J.neck = new THREE.Group();
  J.neck.position.y = 0.66;
  J.torso.add(J.neck);
  mesh(J.neck, new THREE.CylinderGeometry(0.075, 0.085, 0.16, 14), skinM, [0, 0.05, 0]);
  J.head = new THREE.Group();
  J.head.position.y = 0.36;
  J.neck.add(J.head);
  const R = 0.37;
  mesh(J.head, sph(R, 1, 0.96, 0.95, 36, 28), skinM);
  for (const s of [-1, 1]) mesh(J.head, sph(0.075, 0.55, 1, 0.9), skinM, [s * R * 0.97, -0.02, 0]);
  mesh(J.head, sph(0.07, 1, 0.9, 0.95), std(new THREE.Color(P.skin).multiplyScalar(0.93), { roughness: 0.5 }), [0, -0.05, R * 0.95]);
  for (const s of [-1, 1]) mesh(J.head, sph(0.055, 1, 0.6, 0.3), new THREE.MeshBasicMaterial({ color: 0xff8a8a, transparent: true, opacity: 0.32 }), [s * 0.2, -0.1, R * 0.86], { cast: false }).rotation.y = s * 0.55;
  const eyes = makeEyes(J.head, { pos: [0.13, 0.06, R * 0.83], r: 0.085, skinMat: skinM, iris: kind === 'rival' ? 0x3a6b3a : kind === 'sailorC' ? 0x4f8a4a : 0x4a6fa5 });
  const brows = [-1, 1].map((s) => { const b = mesh(J.head, new THREE.CapsuleGeometry(0.018, 0.1, 4, 6).rotateZ(Math.PI / 2), std(P.hairColor ?? 0x2a1c14), [s * 0.13, 0.19, R * 0.86], { cast: false }); b.rotation.y = s * 0.3; return b; });
  const mouth = makeMouth(J.head, R, -0.16, R * 0.88);
  const dark = std(0x2a1a12, { roughness: 0.8 });
  if (P.moustache) for (const s of [-1, 1]) { const m = mesh(J.head, new THREE.CapsuleGeometry(0.042, 0.16, 4, 10), dark, [s * 0.1, -0.1, R * 0.93]); m.rotation.z = s * 1.25; m.rotation.y = s * 0.3; }
  if (P.goatee) mesh(J.head, new THREE.ConeGeometry(0.04, 0.12, 10).rotateX(Math.PI), dark, [0, -0.34, R * 0.72]);
  if (P.beard) mesh(J.head, sph(R * 0.9, 1, 0.75, 0.85, 24, 14, ), std(0x6b4a2a, { roughness: 0.95 }), [0, -0.12, 0.03]).geometry.translate(0, 0, 0);
  if (P.monocle) {
    const mono = mesh(J.head, new THREE.TorusGeometry(0.1, 0.014, 8, 28), gold, [-0.13, 0.06, R * 0.83 + 0.07], { cast: false });
    mono.rotation.y = -0.25;
    mesh(J.head, new THREE.CircleGeometry(0.095, 24), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, roughness: 0, metalness: 0.2 }), [-0.13, 0.06, R * 0.83 + 0.075], { cast: false }).rotation.y = -0.25;
  }
  let hat = null;
  if (P.hat === 'bandana') {
    hat = new THREE.Group();
    mesh(hat, new THREE.SphereGeometry(R * 1.05, 36, 14, 0, Math.PI * 2, 0, Math.PI * 0.31), std(0xffffff, { map: dots('#c62236', '#ffffff'), roughness: 0.85 }));
    mesh(hat, new THREE.TorusGeometry(R * 0.86, 0.025, 8, 36).rotateX(Math.PI / 2), std(0xc62236, { roughness: 0.85 }), [0, R * 0.57, 0]);
    for (const s of [-1, 1]) mesh(hat, sph(0.06, 1, 0.8, 0.8), std(0xc62236), [s * 0.05, 0.12, -R * 0.98]);
    const a = mesh(hat, new THREE.BoxGeometry(0.07, 0.24, 0.025), std(0xc62236), [0.04, 0.0, -R * 1.03]); a.rotation.z = 0.35;
    const b = mesh(hat, new THREE.BoxGeometry(0.07, 0.2, 0.025), std(0xc62236), [-0.06, 0.02, -R * 1.02]); b.rotation.z = -0.5;
    hat.rotation.x = -0.12;
  } else if (P.hat === 'bicorne') { hat = makeBicorne(); hat.position.y = R * 0.62; }
  else if (P.hat === 'tophat') { hat = makeTopHat(0.95); hat.position.y = R * 0.72; hat.rotation.z = -0.08; }
  else if (P.hat === 'beanie') {
    hat = new THREE.Group();
    mesh(hat, new THREE.SphereGeometry(R * 1.06, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.32), std(0xffffff, { map: knit(P.hatColor), roughness: 0.95 }));
    mesh(hat, new THREE.TorusGeometry(R * 0.85, 0.05, 8, 32).rotateX(Math.PI / 2), std(0xffffff, { map: knit(P.hatColor), roughness: 0.95 }), [0, R * 0.56, 0]);
    hat.rotation.x = -0.1;
  } else if (P.hat === 'hair') {
    hat = new THREE.Group();
    const hm = std(P.hairColor, { roughness: 0.8 });
    mesh(hat, new THREE.SphereGeometry(R * 1.04, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.32), hm);
    mesh(hat, new THREE.SphereGeometry(R * 1.02, 32, 12, Math.PI * 0.8, Math.PI * 1.4, Math.PI * 0.3, Math.PI * 0.32), hm);
    for (let i = 0; i < 7; i++) { const c = mesh(hat, new THREE.ConeGeometry(0.07, 0.16, 6), hm, [Math.cos(i) * 0.12, R * 0.95, Math.sin(i * 1.3) * 0.12 + 0.05]); c.rotation.set(0.6 + i * 0.1, i, 0.3); }
    hat.rotation.x = -0.15;
  }
  else if (P.hat === 'peaked') {
    hat = new THREE.Group();
    const capM = std(P.capColor, { roughness: 0.7 });
    mesh(hat, new THREE.CylinderGeometry(R * 0.92, R * 0.9, 0.16, 32), capM, [0, 0.05, 0]);
    const top = mesh(hat, new THREE.CylinderGeometry(R * 1.12, R * 0.95, 0.09, 32), capM, [0, 0.16, -0.02]);
    top.rotation.x = -0.08;
    mesh(hat, new THREE.CylinderGeometry(R * 0.93, R * 0.93, 0.05, 32), std(0x3a2a14, { roughness: 0.5 }), [0, 0.0, 0]);
    mesh(hat, new THREE.TorusGeometry(R * 0.93, 0.012, 6, 32).rotateX(Math.PI / 2), std(0xd9a52a, { metalness: 0.9, roughness: 0.3 }), [0, 0.03, 0], { cast: false });
    const visor = mesh(hat, new THREE.CylinderGeometry(R * 0.62, R * 0.62, 0.018, 24, 1, false, -Math.PI / 2, Math.PI), std(0x141008, { roughness: 0.25 }), [0, -0.02, R * 0.72]);
    visor.rotation.x = 0.28; visor.scale.set(1, 1, 0.75);
    mesh(hat, sph(0.05, 1, 1.1, 0.4), std(0xd9a52a, { metalness: 0.9, roughness: 0.3 }), [0, 0.13, R * 0.98], { cast: false });
    hat.position.y = R * 0.6; hat.rotation.x = -0.06;
  }
  if (hat) J.head.add(hat);
  if (P.glasses) {
    const gm = std(0x1a1410, { roughness: 0.3, metalness: 0.4 });
    for (const sx of [-1, 1]) {
      const ring = mesh(J.head, new THREE.TorusGeometry(0.1, 0.012, 8, 28), gm, [sx * 0.13, 0.06, R * 0.83 + 0.075], { cast: false });
      ring.rotation.y = sx * 0.2;
      mesh(J.head, new THREE.CircleGeometry(0.095, 24), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.14, roughness: 0, metalness: 0.2 }), [sx * 0.13, 0.06, R * 0.83 + 0.078], { cast: false }).rotation.y = sx * 0.2;
      const arm = mesh(J.head, new THREE.BoxGeometry(0.012, 0.012, 0.3), gm, [sx * 0.235, 0.07, R * 0.6], { cast: false });
      arm.rotation.y = sx * 0.12;
    }
    mesh(J.head, new THREE.BoxGeometry(0.07, 0.012, 0.012), gm, [0, 0.07, R * 0.83 + 0.09], { cast: false });
  }
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R';
    const sh = new THREE.Group();
    sh.position.set(s * 0.32 * B, 0.55, 0);
    J.torso.add(sh);
    mesh(sh, sph(0.1), shirtM);
    mesh(sh, limbGeo(0.07, 0.345, 0.085), shirtM);
    const el = new THREE.Group();
    el.position.y = -0.345;
    sh.add(el);
    const foreM = P.sleeve === 'short' ? skinM : shirtM;
    mesh(el, sph(0.068), foreM);
    mesh(el, limbGeo(0.058, 0.305, 0.066), foreM);
    if (P.sleeve === 'long') mesh(el, new THREE.CylinderGeometry(0.078, 0.078, 0.06, 16), P.coat ? gold : std(0xf2efe6), [0, -0.285, 0]);
    const hand = new THREE.Group();
    hand.position.y = -0.365;
    el.add(hand);
    const handM = P.gloves ? std(0xf6f6f2, { roughness: 0.7 }) : skinM;
    mesh(hand, sph(0.085, 1, 1.08, 0.88), handM);
    mesh(hand, sph(0.034, 1, 1.5, 1), handM, [-s * 0.065, 0.02, 0.035]);
    J['arm' + n] = sh; J['elbow' + n] = el; J['hand' + n] = hand;
  }
  J.carry = new THREE.Group();
  J.carry.position.set(0, 0.18, 0.31 * B);
  J.torso.add(J.carry);
  const sweat = [0, 1, 2].map((i) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sweatTex, depthWrite: false })); sp.scale.set(0.11, 0.11, 1); sp.position.set((i - 1) * 0.36, 0.25, 0.2); sp.userData.noOcclude = true; J.head.add(sp); return sp; });
  const shadow = blob(root, 0.45);
  return { kind, root, body, J, S, B, eyes, brows, mouth, hat, sweat, shadow, skinM, baseSkin: new THREE.Color(P.skin), seed: kind.length * 0.7 };
}

// FK pose. p: { pelvis, hipsX/Y/Z, torsoX/Y/Z, headX/Y/Z, armL/armR: [x,y,z] euler, elbowL/elbowR: x, legL/legR, kneeL/kneeR, eyes, mouth, open, look, brow, browUp, sweat, hat, sick, t }
export function posePerson(R, p) {
  const J = R.J;
  J.hips.position.y = 0.9 + (p.pelvis || 0);
  J.hips.rotation.set(p.hipsX || 0, p.hipsY || 0, p.hipsZ || 0);
  J.torso.rotation.set(p.torsoX || 0, p.torsoY || 0, p.torsoZ || 0);
  J.neck.rotation.set(0, 0, 0);
  J.head.rotation.set(p.headX || 0, p.headY || 0, p.headZ || 0);
  const aL = p.armL || [0, 0, 0.12], aR = p.armR || [0, 0, 0.12];
  J.armL.quaternion.setFromEuler(new THREE.Euler(aL[0], aL[1], aL[2]));
  J.armR.quaternion.setFromEuler(new THREE.Euler(aR[0], -aR[1], -aR[2]));
  J.elbowL.quaternion.setFromEuler(new THREE.Euler(p.elbowL ?? -0.15, 0, 0));
  J.elbowR.quaternion.setFromEuler(new THREE.Euler(p.elbowR ?? -0.15, 0, 0));
  J.legL.quaternion.setFromEuler(new THREE.Euler(p.legL || 0, 0, 0));
  J.legR.quaternion.setFromEuler(new THREE.Euler(p.legR || 0, 0, 0));
  J.kneeL.quaternion.setFromEuler(new THREE.Euler(p.kneeL || 0, 0, 0));
  J.kneeR.quaternion.setFromEuler(new THREE.Euler(p.kneeR || 0, 0, 0));
  J.footL.quaternion.set(0, 0, 0, 1); J.footR.quaternion.set(0, 0, 0, 1);
  setEyes(R.eyes, p.eyes || 'open', p.look, p.t || 0, R.seed);
  setMouth(R.mouth, p.mouth || 'flat', p.open ?? 1);
  const br = p.brow || 0;
  R.brows.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * br; b.position.y = 0.19 + Math.abs(br) * 0.03 + (p.browUp || 0); });
  R.sweat.forEach((s, i) => { s.visible = !!p.sweat; if (p.sweat) s.position.y = 0.3 - (((p.t || 0) * 1.6 + i * 0.33) % 1) * 0.3; });
  if (R.hat) R.hat.visible = p.hat !== false;
  R.skinM.color.copy(R.baseSkin).lerp(new THREE.Color(0x9fc48a), p.sick || 0);
}
// IK helpers (targets/poles in world space). Call after posePerson + root placement.
export function armIK(R, side, target, pole) {
  return solveIK(R.J.torso, R.J['arm' + side], R.J['elbow' + side], ARM.Lu, ARM.Lf, target, pole);
}
export function legIK(R, side, ankle, pole) {
  const ok = solveIK(R.J.hips, R.J['leg' + side], R.J['knee' + side], LEG.Lu, LEG.Lf, ankle, pole);
  // keep the foot flat and pointing where the body points
  R.root.updateMatrixWorld(true);
  R.J['knee' + side].getWorldQuaternion(_q);
  R.root.getWorldQuaternion(_q2);
  R.J['foot' + side].quaternion.copy(_q.invert().multiply(_q2));
  return ok;
}
// world-space helper points on a person
export function personPoint(R, part, local) { R.root.updateMatrixWorld(true); return R.J[part].localToWorld(v3(...local)); }

// Foot placement for walking along a path. Returns ankle world positions (before surface height) + lift.
export function gaitFoot(path, s, stride, sep, side, scale) {
  const off = side === 'L' ? 0 : 0.5;
  const c = s / stride + off;
  const n = Math.floor(c), f = c - n;
  const D = (k) => clamp(stride * (k + 0.3 - off), 0, path.length);
  let fs, lift = 0;
  if (f < 0.6) fs = D(n);
  else { const u = (f - 0.6) / 0.4; const e = u * u * (3 - 2 * u); fs = D(n) + (D(n + 1) - D(n)) * e; lift = Math.sin(Math.PI * u) * 0.13 * scale; }
  const p = path.at(fs), d = path.dir(fs);
  const left = v3(d.z, 0, -d.x);
  return { p: p.add(left.multiplyScalar(sep * (side === 'L' ? 1 : -1))), lift };
}

// ---------------------------------------------------------------- cat
export function makeCat() {
  const root = new THREE.Group();
  const fur = std(0xffffff, { map: catFur, roughness: 0.9 });
  const white = std(0xfff1de, { roughness: 0.9 });
  const body = new THREE.Group();
  body.position.set(0, 0.29, 0);
  root.add(body);
  mesh(body, sph(0.2, 0.92, 0.86, 1.45), fur);
  mesh(body, sph(0.16, 0.85, 0.72, 1.15), white, [0, -0.06, 0.1]);
  const legs = {};
  for (const [n, x, z] of [['fl', 0.1, 0.17], ['fr', -0.1, 0.17], ['bl', 0.11, -0.17], ['br', -0.11, -0.17]]) {
    const j = new THREE.Group();
    j.position.set(x, -0.05, z);
    body.add(j);
    mesh(j, sph(0.058), fur);
    mesh(j, limbGeo(0.045, 0.18, 0.055), fur);
    mesh(j, sph(0.06, 1, 0.62, 1.3), white, [0, -0.205, 0.025]);
    legs[n] = j;
  }
  const neck = new THREE.Group();
  neck.position.set(0, 0.1, 0.22);
  body.add(neck);
  const head = new THREE.Group();
  head.position.set(0, 0.12, 0.06);
  neck.add(head);
  mesh(head, sph(0.175, 1.12, 0.95, 1), fur);
  for (const s of [-1, 1]) mesh(head, sph(0.07, 1, 0.75, 0.8), white, [s * 0.045, -0.06, 0.13]);
  mesh(head, sph(0.03, 1.3, 0.8, 0.8), std(0xe8798f, { roughness: 0.4 }), [0, -0.025, 0.185]);
  for (const s of [-1, 1]) {
    const ear = mesh(head, new THREE.ConeGeometry(0.07, 0.14, 4), fur, [s * 0.1, 0.16, -0.01]);
    ear.rotation.set(0, Math.PI / 4, -s * 0.32);
    mesh(ear, new THREE.ConeGeometry(0.04, 0.09, 4), std(0xf2a0b0), [0, -0.01, 0.03]);
  }
  const eyes = makeEyes(head, { pos: [0.075, 0.035, 0.13], r: 0.048, skinMat: fur, iris: 0xa8d03a, slit: true });
  const wp = [];
  for (const s of [-1, 1]) for (const dy of [-0.012, 0.012]) wp.push(v3(s * 0.07, -0.05 + dy, 0.17), v3(s * 0.27, -0.02 + dy * 4, 0.12));
  head.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wp), new THREE.LineBasicMaterial({ color: 0xf4f0e8 })));
  const tongue = mesh(head, sph(0.03, 1, 0.5, 1.5), std(0xe85f7a, { roughness: 0.3 }), [0, -0.1, 0.17], { cast: false });
  const jaw = mesh(head, sph(0.05, 1.2, 0.6, 0.6), std(0x4a0d12), [0, -0.1, 0.15], { cast: false });
  const tail = [];
  let par = body;
  for (let i = 0; i < 10; i++) {
    const j = new THREE.Group();
    j.position.set(0, i ? 0 : 0.04, i ? -0.055 : -0.27);
    par.add(j);
    mesh(j, sph(0.036 - i * 0.0014, 1, 1, 1.4), i > 7 ? std(0xb35d12, { roughness: 0.9 }) : fur, [0, 0, -0.028]);
    tail.push(j);
    par = j;
  }
  const shadow = blob(root, 0.3);
  return { root, body, legs, neck, head, eyes, tongue, jaw, tail, shadow };
}
// pose: sit | held | lie | lick | purr | walk | run | crouch | pounce | fall | land
export function poseCat(C, pose, t, o = {}) {
  const { body, legs, neck, head, tail } = C;
  body.position.set(0, 0.29, 0);
  body.rotation.set(0, 0, 0);
  body.scale.set(1, 1, 1);
  for (const k in legs) legs[k].rotation.set(0, 0, 0);
  neck.rotation.set(0, 0, 0);
  head.rotation.set(0, o.headYaw || 0, 0);
  C.tongue.visible = C.jaw.visible = false;
  let eyes = o.eyes || 'smug';
  const sway = Math.sin(t * 2.4);
  const tailIdle = (base, curl) => tail.forEach((j, i) => { j.rotation.set(i ? 0.05 + (i > 5 ? 0.18 : 0) + Math.sin(t * 2 + i * 0.5) * 0.04 : base, i ? curl + sway * 0.06 : 0, 0); });
  if (['sit', 'held', 'lick', 'purr'].includes(pose)) {
    body.rotation.x = -0.62;
    body.position.set(0, 0.3, -0.05);
    legs.fl.rotation.x = legs.fr.rotation.x = 0.62;
    legs.bl.rotation.x = legs.br.rotation.x = -0.95;
    neck.rotation.x = 0.55;
    head.rotation.z = Math.sin(t * 1.3) * 0.06;
    tailIdle(-0.9, 0.3);
    if (pose === 'held') {
      // upright against the chest: rump in one hand, front paws draped over the other forearm
      body.rotation.x = -1.05;
      body.position.set(0, 0.25, 0);
      legs.bl.rotation.x = legs.br.rotation.x = -0.25;
      legs.fl.rotation.x = legs.fr.rotation.x = 1.2;
      neck.rotation.x = 1.0;
      tail.forEach((j, i) => j.rotation.set(i ? 0.12 : -0.6, 0, i ? 0.02 * Math.sin(t * 2 + i) : 0));
    }
    if (pose === 'lick') {
      legs.fr.rotation.x = 0.62 - 2.1; legs.fr.rotation.z = -0.35;
      neck.rotation.x = 0.85 + Math.sin(t * 11) * 0.09;
      head.rotation.z = -0.3; head.rotation.y = -0.25;
      C.tongue.visible = true; eyes = 'closed';
    }
    if (pose === 'purr') { eyes = 'closed'; head.rotation.z = Math.sin(t * 1.6) * 0.12; neck.rotation.x = 0.45; }
  } else if (pose === 'lie') {
    body.position.set(0, 0.17, 0);
    legs.fl.rotation.x = legs.fr.rotation.x = -1.4;
    legs.bl.rotation.x = legs.br.rotation.x = 1.4;
    tailIdle(-0.1, 0.25);
    eyes = o.eyes || 'closed';
  } else if (pose === 'walk') {
    const ph = t * 7;
    body.position.y = 0.29 + Math.abs(Math.sin(ph)) * 0.012;
    legs.fl.rotation.x = Math.sin(ph) * 0.45; legs.br.rotation.x = Math.sin(ph) * 0.45;
    legs.fr.rotation.x = -Math.sin(ph) * 0.45; legs.bl.rotation.x = -Math.sin(ph) * 0.45;
    neck.rotation.x = 0.1;
    tail.forEach((j, i) => j.rotation.set(i ? -0.08 : -0.9, Math.sin(t * 2 + i * 0.6) * 0.06, 0));
  } else if (pose === 'run') {
    const ph = t * 17;
    body.position.y = 0.3 + Math.abs(Math.sin(ph)) * 0.06;
    body.rotation.x = Math.sin(ph) * 0.14;
    legs.fl.rotation.x = Math.sin(ph) * 1.0; legs.fr.rotation.x = Math.sin(ph + 0.5) * 1.0;
    legs.bl.rotation.x = -Math.sin(ph) * 1.0; legs.br.rotation.x = -Math.sin(ph + 0.5) * 1.0;
    neck.rotation.x = -Math.sin(ph) * 0.1;
    tail.forEach((j, i) => j.rotation.set(i ? 0.05 : 0.3, Math.sin(ph * 0.5 + i) * 0.08, 0));
    eyes = 'squint';
  } else if (pose === 'crouch') {
    body.position.y = 0.2;
    body.rotation.x = 0.12;
    legs.fl.rotation.x = legs.fr.rotation.x = -0.6;
    legs.bl.rotation.x = legs.br.rotation.x = 0.9;
    neck.rotation.x = -0.25;
    tail.forEach((j, i) => j.rotation.set(i ? 0.02 : 0.1, Math.sin(t * 9 + i) * 0.1, 0));
    eyes = 'wide';
  } else if (pose === 'pounce' || pose === 'fall') {
    body.rotation.x = pose === 'fall' ? 0.25 : -0.25;
    body.scale.set(1, 0.95, 1.18);
    legs.fl.rotation.x = legs.fr.rotation.x = pose === 'fall' ? -0.5 : -1.5;
    legs.bl.rotation.x = legs.br.rotation.x = pose === 'fall' ? 0.5 : 1.25;
    neck.rotation.x = 0.2;
    tail.forEach((j, i) => j.rotation.set(i ? 0.05 : 0.6, 0, 0));
    C.jaw.visible = pose === 'pounce';
    eyes = 'wide';
  }
  const sq = o.squash || 0;
  body.scale.multiply(v3(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5));
  body.position.y *= 1 - sq * 0.6;
  setEyes(C.eyes, eyes, o.look || 0, t, 0.7);
}

// ---------------------------------------------------------------- rat
export function makeRat() {
  const root = new THREE.Group();
  const grey = std(0xffffff, { map: ratFur, roughness: 0.95 }), light = std(0xbfc2c8, { roughness: 0.95 }), pink = std(0xf0a0b0, { roughness: 0.6 });
  const body = new THREE.Group();
  body.position.set(0, 0.12, 0);
  root.add(body);
  mesh(body, sph(0.12, 0.9, 0.8, 1.45), grey);
  mesh(body, sph(0.09, 0.85, 0.6, 1.2), light, [0, -0.04, 0.03]);
  const legs = {};
  for (const [n, x, z] of [['fl', 0.06, 0.1], ['fr', -0.06, 0.1], ['bl', 0.07, -0.1], ['br', -0.07, -0.1]]) {
    const j = new THREE.Group();
    j.position.set(x, -0.04, z);
    body.add(j);
    mesh(j, limbGeo(0.024, 0.06, 0.03), grey);
    mesh(j, sph(0.027, 1, 0.55, 1.4), pink, [0, -0.07, 0.012]);
    legs[n] = j;
  }
  const neck = new THREE.Group();
  neck.position.set(0, 0.04, 0.15);
  body.add(neck);
  const head = new THREE.Group();
  head.position.set(0, 0.03, 0.04);
  neck.add(head);
  mesh(head, sph(0.08, 1, 0.92, 1.05), grey);
  mesh(head, new THREE.ConeGeometry(0.06, 0.13, 16).rotateX(Math.PI / 2), grey, [0, -0.015, 0.1]);
  mesh(head, sph(0.022), pink, [0, -0.015, 0.165]);
  for (const s of [-1, 1]) {
    const ear = mesh(head, new THREE.CylinderGeometry(0.055, 0.055, 0.012, 20).rotateX(Math.PI / 2), grey, [s * 0.065, 0.075, -0.01]);
    ear.rotation.y = s * 0.4;
    mesh(ear, new THREE.CylinderGeometry(0.038, 0.038, 0.014, 18).rotateX(Math.PI / 2), pink, [0, 0, 0.004]);
    mesh(head, sph(0.019), std(0x1a0505, { roughness: 0.05 }), [s * 0.042, 0.03, 0.066], { cast: false });
    mesh(head, sph(0.006), new THREE.MeshBasicMaterial({ color: 0xffffff }), [s * 0.042 + 0.006, 0.037, 0.083], { cast: false });
  }
  mesh(head, new THREE.BoxGeometry(0.03, 0.025, 0.01), std(0xf4eed8), [0, -0.055, 0.135], { cast: false });
  const wp = [];
  for (const s of [-1, 1]) for (const dy of [-0.01, 0.01]) wp.push(v3(s * 0.02, -0.01 + dy, 0.15), v3(s * 0.13, dy * 3, 0.12));
  head.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wp), new THREE.LineBasicMaterial({ color: 0x222222 })));
  const crumb = mesh(head, new THREE.BoxGeometry(0.07, 0.02, 0.06), std(0xd8a85e), [0, -0.05, 0.16]);
  const hatSlot = new THREE.Group();
  hatSlot.position.set(0, 0.07, -0.01);
  hatSlot.rotation.z = 0.15;
  head.add(hatSlot);
  const tail = [];
  let par = body;
  for (let i = 0; i < 10; i++) {
    const j = new THREE.Group();
    j.position.set(0, i ? 0 : -0.02, i ? -0.05 : -0.16);
    par.add(j);
    mesh(j, sph(0.014 - i * 0.0008, 1, 1, 2.1), pink, [0, 0, -0.025], { cast: false });
    tail.push(j);
    par = j;
  }
  const stink = new THREE.Sprite(new THREE.SpriteMaterial({ map: stinkTex, transparent: true, depthWrite: false }));
  stink.scale.set(0.3, 0.3, 1);
  stink.position.set(0, 0.34, 0);
  stink.userData.noOcclude = true;
  root.add(stink);
  const shadow = blob(root, 0.14);
  return { root, body, legs, neck, head, crumb, hatSlot, tail, stink, shadow };
}
// pose: idle | sniff | chew | run | hop | startle | cheer | steer | climb
export function poseRat(Rt, pose, t, o = {}) {
  const { body, legs, neck, head, tail } = Rt;
  body.position.set(0, 0.12, 0);
  body.rotation.set(0, 0, 0);
  for (const k in legs) legs[k].rotation.set(0, 0, 0);
  neck.rotation.set(0, 0, 0);
  head.rotation.set(0, 0, 0);
  Rt.crumb.visible = !!o.food && pose === 'chew';
  Rt.stink.visible = !!o.stink;
  if (o.stink) Rt.stink.material.opacity = 0.55 + 0.35 * Math.sin(t * 5);
  const wag = Math.sin(t * 4);
  tail.forEach((j, i) => j.rotation.set(i ? -0.06 : 0.2, wag * 0.12 + (i > 4 ? 0.1 : 0), 0));
  if (pose === 'chew') {
    body.rotation.x = -0.25;
    legs.fl.rotation.x = legs.fr.rotation.x = -1.3;
    neck.rotation.x = 0.25 + Math.sin(t * 32) * 0.12;
  } else if (pose === 'sniff') {
    neck.rotation.x = -0.25 + Math.sin(t * 3) * 0.1;
    head.rotation.y = Math.sin(t * 2.2) * 0.5;
    head.rotation.x = Math.sin(t * 40) * 0.03;
  } else if (pose === 'run' || pose === 'hop') {
    const ph = t * 26;
    body.position.y = 0.12 + (pose === 'run' ? Math.abs(Math.sin(ph)) * 0.025 : 0);
    const a = pose === 'run' ? 1.1 : 0;
    legs.fl.rotation.x = Math.sin(ph) * a - (pose === 'hop' ? 0.9 : 0); legs.fr.rotation.x = -Math.sin(ph) * a - (pose === 'hop' ? 0.9 : 0);
    legs.bl.rotation.x = -Math.sin(ph) * a + (pose === 'hop' ? 0.9 : 0); legs.br.rotation.x = Math.sin(ph) * a + (pose === 'hop' ? 0.9 : 0);
    tail.forEach((j, i) => j.rotation.set(i ? 0.02 : 0.3, Math.sin(ph * 0.5 + i) * 0.15, 0));
  } else if (pose === 'startle') {
    body.rotation.x = -0.6; body.position.y = 0.16;
    legs.fl.rotation.x = legs.fr.rotation.x = -1.8; legs.bl.rotation.x = legs.br.rotation.x = 0.7;
    neck.rotation.x = 0.4;
    tail.forEach((j, i) => j.rotation.set(i ? -0.15 : 0.6, 0, 0));
  } else if (pose === 'cheer' || pose === 'steer') {
    body.rotation.x = -1.25;
    body.position.y = 0.2;
    legs.bl.rotation.x = legs.br.rotation.x = 1.25;
    neck.rotation.x = 1.0;
    tail[0].rotation.x = 0.9;
    if (pose === 'cheer') {
      const w = Math.sin(t * 16);
      legs.fl.rotation.set(-2.6 + w * 0.3, 0, 0.4); legs.fr.rotation.set(-2.6 - w * 0.3, 0, -0.4);
    } else { legs.fl.rotation.x = legs.fr.rotation.x = -1.0; head.rotation.z = Math.sin(t * 5) * 0.12; }
  }
}

// ---------------------------------------------------------------- gull
export function makeGull() {
  const root = new THREE.Group();
  const w = std(0xfafafa, { roughness: 0.8 }), g = std(0x9aa3ad, { roughness: 0.8 });
  mesh(root, sph(0.18, 0.8, 0.8, 1.6), w);
  mesh(root, sph(0.11), w, [0, 0.08, 0.28]);
  mesh(root, new THREE.ConeGeometry(0.035, 0.14, 10).rotateX(Math.PI / 2), std(0xf2b400), [0, 0.06, 0.42]);
  for (const s of [-1, 1]) mesh(root, sph(0.018), std(0x111111, { roughness: 0.1 }), [s * 0.06, 0.12, 0.36]);
  const wings = [-1, 1].map((s) => {
    const p = new THREE.Group();
    p.position.set(s * 0.1, 0.05, 0);
    root.add(p);
    mesh(p, new THREE.BoxGeometry(0.62, 0.02, 0.24).translate(s * 0.31, 0, 0), g);
    mesh(p, new THREE.BoxGeometry(0.2, 0.022, 0.2).translate(s * 0.68, 0, 0), std(0x222222), [0, 0, -0.01]);
    return p;
  });
  return { root, wings };
}
export function poseGull(Gl, t) { Gl.wings.forEach((p, i) => { p.rotation.z = (i ? 1 : -1) * Math.sin(t * 8) * 0.55; }); }

// ---------------------------------------------------------------- pigeon (feet at the root origin, faces +z, metres)
const pigeonWing = canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#7f8ba3'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#23252b'; g.fillRect(w * 0.35, 0, w * 0.07, h); g.fillRect(w * 0.55, 0, w * 0.07, h);
  const r = mulberry(17);
  for (let i = 0; i < 900; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'; g.fillRect(r() * w, r() * h, 3, 1); }
});
const pigeonNeck = canvasTex(64, 128, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#6f7a8c'); gr.addColorStop(0.3, '#2f8a66'); gr.addColorStop(0.65, '#7a3f9a'); gr.addColorStop(1, '#7d8899');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
export function makePigeon() {
  const root = new THREE.Group();
  const grey = std(0x4a5c84, { roughness: 0.8 }), dark = std(0x3a4252, { roughness: 0.85 });
  const body = new THREE.Group();
  body.position.y = 0.105;
  root.add(body);
  mesh(body, sph(0.085, 1, 0.95, 1.75), grey).rotation.x = 0.28;
  mesh(body, sph(0.072, 1, 1, 1.05), std(0x57688f, { roughness: 0.8 }), [0, -0.005, 0.075]); // breast
  const tail = mesh(body, new THREE.BoxGeometry(0.075, 0.012, 0.13), dark, [0, 0.01, -0.17]);
  tail.rotation.x = 0.3;
  mesh(tail, new THREE.BoxGeometry(0.076, 0.013, 0.03), std(0x1d1f24), [0, 0, -0.055]);
  const wings = [-1, 1].map((sx) => {
    const p = new THREE.Group();
    p.position.set(sx * 0.07, 0.03, 0.05);
    body.add(p);
    const w = mesh(p, sph(0.05, 0.35, 0.7, 2.1), std(0xffffff, { map: pigeonWing, roughness: 0.85 }), [0, 0, -0.08]);
    w.rotation.x = 0.25;
    return p;
  });
  const neck = new THREE.Group();
  neck.position.set(0, 0.055, 0.105);
  body.add(neck);
  mesh(neck, new THREE.CapsuleGeometry(0.033, 0.025, 6, 14), std(0xffffff, { map: pigeonNeck, roughness: 0.4, metalness: 0.3 }), [0, 0.025, 0]).rotation.x = 0.35;
  const head = new THREE.Group();
  head.position.set(0, 0.07, 0.025);
  neck.add(head);
  mesh(head, sph(0.044, 0.95, 0.95, 1.1), std(0x5f6d88, { roughness: 0.75 }));
  mesh(head, new THREE.ConeGeometry(0.011, 0.04, 10).rotateX(Math.PI / 2), std(0x2b2b2e, { roughness: 0.4 }), [0, -0.008, 0.055]);
  mesh(head, sph(0.012, 1.2, 0.8, 1.2), std(0xf1efe8, { roughness: 0.9 }), [0, 0.002, 0.038], { cast: false }); // cere
  const eyes = [-1, 1].map((sx) => {
    const g = new THREE.Group();
    g.position.set(sx * 0.03, 0.01, 0.017);
    g.rotation.y = sx * 0.9;
    head.add(g);
    mesh(g, sph(0.0125), std(0xe8792a, { roughness: 0.2 }), [0, 0, 0], { cast: false });
    const pup = mesh(g, sph(0.0065, 1, 1, 0.5), std(0x060606, { roughness: 0.1 }), [0, 0, 0.009], { cast: false });
    mesh(g, sph(0.0022), new THREE.MeshBasicMaterial({ color: 0xffffff }), [0.003, 0.004, 0.013], { cast: false });
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.0138, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0x5f6d88, { roughness: 0.75 }));
    g.add(lid);
    return { g, pup, lid };
  });
  const legM = std(0xc4485a, { roughness: 0.6 });
  const legs = [-1, 1].map((sx) => {
    const l = new THREE.Group();
    l.position.set(sx * 0.03, 0.105, 0.0);
    root.add(l);
    mesh(l, new THREE.CylinderGeometry(0.006, 0.006, 0.105, 6), legM, [0, -0.052, 0]);
    for (const a of [-0.45, 0, 0.45]) { const toe = mesh(l, new THREE.BoxGeometry(0.008, 0.006, 0.04), legM, [Math.sin(a) * 0.016, -0.103, Math.cos(a) * 0.016]); toe.rotation.y = a; }
    mesh(l, new THREE.BoxGeometry(0.007, 0.006, 0.025), legM, [0, -0.103, -0.014]);
    return l;
  });
  const shadow = blob(root, 0.12, 0.3);
  return { root, body, neck, head, eyes, wings, legs, tail, shadow };
}
// peck pulses: forward-and-down strike 0.07 s, hold 0.03 s, return 0.1 s
export function peckAt(times, t) {
  let k = 0;
  for (const t0 of times) { const d = t - t0; if (d < 0 || d > 0.2) continue; k = Math.max(k, d < 0.07 ? smooth(d / 0.07) : d < 0.1 ? 1 : 1 - smooth((d - 0.1) / 0.1)); }
  return k;
}
// o: { peck 0..1, headYaw, headPitch, lid: 'half'|'open'|'wide'|'closed', look (-1..1), wing (0..1 lift), preen 0..1, bob, t }
export function posePigeon(Pg, o = {}) {
  const t = o.t || 0;
  const peck = o.peck || 0;
  const bob = o.bob ?? Math.sin(t * 2.2) * 0.004;
  Pg.body.position.y = 0.105 + bob - peck * 0.006;
  Pg.body.rotation.set(peck * 0.18, 0, 0);
  // the head darts forward and down; the neck stretches toward it
  Pg.neck.rotation.set(peck * 0.75 + (o.headPitch || 0) * 0.5, (o.headYaw || 0) * 0.5, 0);
  Pg.neck.scale.set(1, 1 + peck * 0.25, 1);
  Pg.head.rotation.set(-peck * 0.35 + (o.headPitch || 0) * 0.5, (o.headYaw || 0) * 0.5 + (o.preen || 0) * 1.6, (o.preen || 0) * 0.3);
  const blink = o.lid !== 'closed' && ((t + 1.3) % 2.7) < 0.08;
  const lid = blink ? 1.55 : ({ half: 0.55, open: -1.9, wide: -1.9, closed: 1.55, squint: 0.95 }[o.lid || 'half']);
  Pg.eyes.forEach((e) => { e.lid.rotation.x = lid; e.pup.position.x = (o.look || 0) * 0.003; e.pup.scale.setScalar(o.lid === 'wide' ? 0.7 : 1); });
  Pg.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (o.wing || 0) * 0.9; w.rotation.x = -(o.wing || 0) * 0.3; });
}
