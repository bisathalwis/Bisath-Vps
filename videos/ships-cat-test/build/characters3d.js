// Procedural, jointed 3D cartoon characters (toon shaded + inverted-hull outlines).
import * as THREE from 'three';

// ---------------------------------------------------------------- materials & helpers
export const gradientMap = (() => {
  const d = new Uint8Array([95, 95, 95, 255, 180, 180, 180, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();
export const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap, ...extra });
const basic = (color) => new THREE.MeshBasicMaterial({ color });
const BLACK = basic(0x141010);

const OL = new Map();
export function outlineMat(w = 0.012) {
  if (!OL.has(w)) {
    const m = new THREE.MeshBasicMaterial({ color: 0x18100a, side: THREE.BackSide });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed += normal * ${w.toFixed(4)};`);
    };
    m.customProgramCacheKey = () => 'outline' + w;
    OL.set(w, m);
  }
  return OL.get(w);
}

export function part(parent, geo, mat, pos = [0, 0, 0], { ol = 0.012, shadow = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  m.castShadow = shadow;
  if (ol) {
    const o = new THREE.Mesh(geo, outlineMat(ol));
    m.add(o);
  }
  parent.add(m);
  return m;
}
export const sph = (r, sx = 1, sy = 1, sz = 1, ws = 22, hs = 16) => {
  const g = new THREE.SphereGeometry(r, ws, hs);
  g.scale(sx, sy, sz);
  return g;
};
// capsule hanging down from its origin (for limbs)
export const limbGeo = (r, len) => {
  const g = new THREE.CapsuleGeometry(r, len, 4, 12);
  g.translate(0, -len / 2, 0);
  return g;
};
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const stripeTex = canvasTex(64, 512, (g, w, h) => {
  g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#2456b5';
  for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 30);
});
const dotTex = canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#d7263d'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff';
  for (let y = 10; y < h; y += 26) for (let x = (y / 26) % 2 ? 6 : 18; x < w; x += 26) { g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill(); }
});
const catTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#f39a2e'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#d4701a';
  for (let x = 0; x < w; x += 36) { g.beginPath(); g.ellipse(x + 10, h / 2, 7, h * 0.36, 0, 0, 7); g.fill(); }
});
const stinkTex = canvasTex(128, 128, (g, w, h) => {
  g.strokeStyle = '#7bd63a'; g.lineWidth = 7; g.lineCap = 'round';
  for (const x of [30, 64, 98]) {
    g.beginPath();
    for (let y = 120; y > 10; y -= 4) g.lineTo(x + Math.sin(y / 12) * 9, y);
    g.stroke();
  }
});
const sweatTex = canvasTex(64, 64, (g) => {
  g.fillStyle = '#7fd3ff'; g.strokeStyle = '#123'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(32, 6); g.quadraticCurveTo(54, 40, 32, 58); g.quadraticCurveTo(10, 40, 32, 6); g.fill(); g.stroke();
});

function blob(parent, r) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.32, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.015;
  parent.add(m);
  return m;
}

// ---------------------------------------------------------------- faces
// lid rotation: open -1.9 (tucked behind) | half 0.45 | closed 1.5
const LID = { open: -1.9, wide: -1.9, half: 0.42, smug: 0.55, closed: 1.5, squint: 0.95 };

function makeEyes(head, { pos, r, skinMat, irisColor = null, slit = false, ol = 0.008 }) {
  const eyes = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(s * pos[0], pos[1], pos[2]);
    g.rotation.y = s * 0.25;
    head.add(g);
    part(g, sph(r, 1, 1.12, 0.62), toon(0xffffff), [0, 0, 0], { ol, shadow: false });
    const pup = new THREE.Group();
    g.add(pup);
    if (irisColor) part(pup, sph(r * 0.72, 1, 1.1, 0.5), toon(irisColor), [0, 0, r * 0.3], { ol: 0, shadow: false });
    part(pup, slit ? sph(r * 0.2, 1, 3.2, 0.5) : sph(r * 0.48, 1, 1.15, 0.5), BLACK, [0, 0, r * 0.42], { ol: 0, shadow: false });
    part(pup, sph(r * 0.14), basic(0xffffff), [r * 0.18, r * 0.25, r * 0.62], { ol: 0, shadow: false });
    const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 1.08, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), skinMat);
    lid.scale.set(1, 1.12, 0.68);
    g.add(lid);
    eyes.push({ g, pup, lid, s });
  }
  return eyes;
}
function setEyes(eyes, kind = 'open', look = 0, t = 0) {
  // natural blink every ~2.7s
  const blink = kind !== 'closed' && (t % 2.7) < 0.09;
  for (const e of eyes) {
    e.lid.rotation.x = blink ? LID.closed : LID[kind] ?? LID.open;
    const sc = kind === 'wide' ? 0.72 : 1;
    e.pup.scale.set(sc, sc, 1);
    e.pup.position.x = look * 0.02;
  }
}

function makeMouth(head, R, y, z, tilt) {
  const g = new THREE.Group();
  g.position.set(0, y, z);
  g.rotation.x = tilt;
  head.add(g);
  const line = part(g, new THREE.CapsuleGeometry(R * 0.035, R * 0.32, 4, 8).rotateZ(Math.PI / 2), BLACK, [0, 0, 0], { ol: 0, shadow: false });
  const cav = part(g, sph(R * 0.25, 1, 1, 0.3), toon(0x5c1018), [0, 0, 0], { ol: 0.01, shadow: false });
  const tongue = part(cav, sph(R * 0.15, 1.3, 0.55, 0.6), toon(0xff7d8c), [0, -R * 0.12, R * 0.04], { ol: 0, shadow: false });
  const teeth = part(g, new THREE.BoxGeometry(R * 0.46, R * 0.1, R * 0.06), toon(0xffffff), [0, R * 0.12, R * 0.06], { ol: 0.006, shadow: false });
  const lowTeeth = part(g, new THREE.BoxGeometry(R * 0.4, R * 0.08, R * 0.06), toon(0xffffff), [0, -R * 0.12, R * 0.05], { ol: 0.006, shadow: false });
  return { g, line, cav, tongue, teeth, lowTeeth };
}
function setMouth(M, kind = 'flat', open = 1) {
  const { line, cav, teeth, lowTeeth, tongue } = M;
  line.visible = cav.visible = teeth.visible = lowTeeth.visible = false;
  tongue.visible = true;
  line.rotation.z = 0;
  line.position.x = 0;
  if (kind === 'flat') line.visible = true;
  else if (kind === 'smirk') { line.visible = true; line.rotation.z = 0.28; line.position.x = 0.02; }
  else if (kind === 'grin') { teeth.visible = lowTeeth.visible = cav.visible = true; cav.scale.set(1.15, 0.75, 1); tongue.visible = false; teeth.position.y = Math.abs(teeth.position.y); }
  else if (kind === 'laugh') { cav.visible = teeth.visible = true; cav.scale.set(1.1, 0.55 + open * 0.75, 1); }
  else if (kind === 'scream') { cav.visible = true; cav.scale.set(0.95, 1.1 + open * 0.7, 1); }
  else if (kind === 'open') { cav.visible = true; cav.scale.set(0.8, 0.5 + open * 0.5, 1); }
}

// ---------------------------------------------------------------- hats
export function makeTopHat(s = 1) {
  const g = new THREE.Group();
  const blk = toon(0x1b1b20);
  part(g, new THREE.CylinderGeometry(0.36 * s, 0.36 * s, 0.035 * s, 32), blk, [0, 0.017 * s, 0], { ol: 0.01 * s });
  part(g, new THREE.CylinderGeometry(0.21 * s, 0.23 * s, 0.46 * s, 28), blk, [0, 0.25 * s, 0], { ol: 0.01 * s });
  part(g, new THREE.CylinderGeometry(0.236 * s, 0.24 * s, 0.08 * s, 28), toon(0x8c1c2c), [0, 0.08 * s, 0], { ol: 0 });
  return g;
}
function makeBicorne() {
  const g = new THREE.Group();
  const sh = new THREE.Shape();
  sh.absellipse(0, 0, 0.6, 0.3, 0, Math.PI, false);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 28 });
  geo.translate(0, 0, -0.07);
  part(g, geo, toon(0x15151c), [0, 0, 0], { ol: 0.012 });
  const arc = new THREE.EllipseCurve(0, 0, 0.6, 0.3, 0, Math.PI);
  const pts = arc.getPoints(40).map((p) => new THREE.Vector3(p.x, p.y, 0.105));
  part(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.022, 6), toon(0xe8b923), [0, 0, 0], { ol: 0 });
  part(g, new THREE.CylinderGeometry(0.075, 0.075, 0.03, 20).rotateX(Math.PI / 2), toon(0xd7263d), [0.22, 0.13, 0.12], { ol: 0.006 });
  part(g, new THREE.CylinderGeometry(0.04, 0.04, 0.04, 16).rotateX(Math.PI / 2), toon(0xe8b923), [0.22, 0.13, 0.13], { ol: 0 });
  return g;
}

// ---------------------------------------------------------------- people
const PEOPLE = {
  deckhand: { skin: 0xffd3ae, shirt: () => toon(0xffffff, { map: stripeTex }), sleeve: 'short', pants: 0x7d4b29, shoes: 0x3a2414, hat: 'bandana', belly: 1 },
  captain: { skin: 0xffcfa6, shirt: () => toon(0x1f3f8a), sleeve: 'long', pants: 0xf1ede2, shoes: 0x111111, hat: 'bicorne', belly: 1.22, moustache: true, coat: true, gloves: true },
  rival: { skin: 0xf3d6c6, shirt: () => toon(0x1d1b22), sleeve: 'long', pants: 0x2b2a33, shoes: 0x0c0c0c, hat: 'tophat', belly: 0.95, monocle: true, cravat: true, goatee: true },
};

export function makePerson(kind, height = 2.1) {
  const P = PEOPLE[kind];
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.scale.setScalar(height / 2.36);
  root.add(body);
  const J = {};
  const skinM = toon(P.skin), shirtM = P.shirt(), pantsM = toon(P.pants), shoeM = toon(P.shoes);
  const B = P.belly;
  J.hips = new THREE.Group();
  J.hips.position.y = 0.86;
  body.add(J.hips);
  part(J.hips, sph(0.26, B, 0.62, 0.78 * B), pantsM, [0, 0.02, 0]);
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R';
    const hip = new THREE.Group();
    hip.position.set(s * 0.13, 0, 0);
    J.hips.add(hip);
    part(hip, limbGeo(0.09, 0.3), pantsM);
    const knee = new THREE.Group();
    knee.position.y = -0.4;
    hip.add(knee);
    part(knee, limbGeo(0.075, 0.3), kind === 'deckhand' ? skinM : pantsM);
    if (kind === 'deckhand') part(knee, new THREE.CylinderGeometry(0.095, 0.095, 0.08, 14), pantsM, [0, -0.02, 0], { ol: 0.008 });
    part(knee, sph(0.095, 1, 0.58, 1.75), shoeM, [0, -0.425, 0.07]);
    J['leg' + n] = hip;
    J['knee' + n] = knee;
  }
  // torso
  J.torso = new THREE.Group();
  J.torso.position.y = 0.04;
  J.hips.add(J.torso);
  const tg = new THREE.CapsuleGeometry(0.28, 0.22, 6, 20);
  tg.scale(B, 1, 0.78 * B);
  tg.translate(0, 0.31, 0);
  part(J.torso, tg, shirtM, [0, 0, 0], { ol: 0.014 });
  const front = 0.28 * 0.78 * B;
  if (P.coat) {
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) part(J.torso, sph(0.032), toon(0xf2c14e), [s * 0.09, 0.08 + i * 0.13, front - 0.005], { ol: 0.005, shadow: false });
    for (const s of [-1, 1]) {
      const ep = part(J.torso, new THREE.CylinderGeometry(0.13, 0.15, 0.05, 20), toon(0xf2c14e), [s * 0.31 * B, 0.66, 0], { ol: 0.008 });
      ep.rotation.z = s * 0.35;
      part(ep, new THREE.TorusGeometry(0.14, 0.025, 6, 20).rotateX(Math.PI / 2), toon(0xd4a017), [0, -0.04, 0], { ol: 0 });
    }
    const tails = part(J.torso, new THREE.BoxGeometry(0.5, 0.42, 0.05), shirtM, [0, -0.12, -front + 0.03], { ol: 0.01 });
    tails.rotation.x = 0.18;
    part(J.torso, new THREE.TorusGeometry(0.29 * B, 0.035, 8, 28).rotateX(Math.PI / 2), toon(0x111111), [0, 0.02, 0], { ol: 0 });
    part(J.torso, new THREE.BoxGeometry(0.12, 0.08, 0.02), toon(0xf2c14e), [0, 0.02, 0.27 * B * 0.98], { ol: 0.004 });
  }
  if (P.cravat) {
    const v = new THREE.Shape();
    v.moveTo(-0.13, 0.7); v.lineTo(0.13, 0.7); v.lineTo(0, 0.28); v.closePath();
    part(J.torso, new THREE.ShapeGeometry(v), toon(0xf7f4ee, { side: THREE.DoubleSide }), [0, 0, front + 0.012], { ol: 0 });
    part(J.torso, sph(0.05, 1, 1.4, 0.5), toon(0xb3202c), [0, 0.6, front + 0.03], { ol: 0.005 });
    part(J.torso, sph(0.04, 1, 2.2, 0.5), toon(0xb3202c), [0, 0.48, front + 0.03], { ol: 0.005 });
    for (let i = 0; i < 3; i++) part(J.torso, sph(0.022), toon(0xe8b923), [0.13, 0.2 + i * 0.12, front], { ol: 0, shadow: false });
  }
  // neck & head
  J.neck = new THREE.Group();
  J.neck.position.y = 0.66;
  J.torso.add(J.neck);
  part(J.neck, new THREE.CylinderGeometry(0.075, 0.085, 0.16, 12), skinM, [0, 0.05, 0], { ol: 0 });
  J.head = new THREE.Group();
  J.head.position.y = 0.36;
  J.neck.add(J.head);
  const R = 0.37;
  part(J.head, sph(R, 1, 0.96, 0.95, 32, 24), skinM, [0, 0, 0], { ol: 0.015 });
  for (const s of [-1, 1]) part(J.head, sph(0.075, 0.55, 1, 0.9), skinM, [s * R * 0.97, -0.02, 0], { ol: 0.008 });
  part(J.head, sph(0.068, 1, 0.9, 0.95), toon(new THREE.Color(P.skin).multiplyScalar(0.92)), [0, -0.05, R * 0.95], { ol: 0.008 });
  for (const s of [-1, 1]) part(J.head, sph(0.055, 1, 0.6, 0.3), new THREE.MeshBasicMaterial({ color: 0xff9a9a, transparent: true, opacity: 0.45 }), [s * 0.2, -0.1, R * 0.86], { ol: 0, shadow: false }).rotation.y = s * 0.55;
  const eyes = makeEyes(J.head, { pos: [0.13, 0.06, R * 0.83], r: 0.085, skinMat: skinM });
  const brows = [-1, 1].map((s) => {
    const b = part(J.head, new THREE.CapsuleGeometry(0.018, 0.1, 4, 6).rotateZ(Math.PI / 2), BLACK, [s * 0.13, 0.19, R * 0.86], { ol: 0, shadow: false });
    b.rotation.y = s * 0.3;
    return b;
  });
  const mouth = makeMouth(J.head, R, -0.16, R * 0.88, 0.5);
  if (P.moustache) {
    for (const s of [-1, 1]) {
      const m = part(J.head, new THREE.CapsuleGeometry(0.042, 0.16, 4, 10), toon(0x2a1a12), [s * 0.1, -0.1, R * 0.93], { ol: 0.006 });
      m.rotation.z = s * 1.25;
      m.rotation.y = s * 0.3;
      const tip = part(m, sph(0.035), toon(0x2a1a12), [0, s * 0.11, 0], { ol: 0.006 });
      tip.position.set(0, 0.11, 0.0);
    }
  }
  if (P.goatee) part(J.head, new THREE.ConeGeometry(0.04, 0.12, 10).rotateX(Math.PI), toon(0x2a1a12), [0, -0.34, R * 0.72], { ol: 0.006 });
  if (P.monocle) {
    const mono = part(J.head, new THREE.TorusGeometry(0.1, 0.014, 8, 28), toon(0xe8b923), [-0.13, 0.06, R * 0.83 + 0.07], { ol: 0.004 });
    mono.rotation.y = -0.25;
    const chain = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.2, -0.02, R * 0.85), new THREE.Vector3(-0.26, -0.3, R * 0.6), new THREE.Vector3(-0.22, -0.5, R * 0.4)]), new THREE.LineBasicMaterial({ color: 0xe8b923 }));
    J.head.add(chain);
  }
  // hats
  let hat = null;
  if (P.hat === 'bandana') {
    hat = new THREE.Group();
    part(hat, new THREE.SphereGeometry(R * 1.05, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.43), toon(0xffffff, { map: dotTex }), [0, 0, 0], { ol: 0.012 });
    for (const s of [-1, 1]) part(hat, sph(0.06, 1, 0.8, 0.8), toon(0xd7263d), [s * 0.05, 0.12, -R * 0.98], { ol: 0.006 });
    const tailA = part(hat, new THREE.BoxGeometry(0.07, 0.24, 0.025), toon(0xd7263d), [0.04, 0.0, -R * 1.03], { ol: 0.006 });
    tailA.rotation.z = 0.35;
    const tailB = part(hat, new THREE.BoxGeometry(0.07, 0.2, 0.025), toon(0xd7263d), [-0.06, 0.02, -R * 1.02], { ol: 0.006 });
    tailB.rotation.z = -0.5;
    hat.rotation.x = -0.12;
  } else if (P.hat === 'bicorne') {
    hat = makeBicorne();
    hat.position.y = R * 0.62;
  } else if (P.hat === 'tophat') {
    hat = makeTopHat(0.95);
    hat.position.y = R * 0.72;
    hat.rotation.z = -0.08;
  }
  if (hat) J.head.add(hat);
  // arms
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R';
    const sh = new THREE.Group();
    sh.position.set(s * 0.32 * B, 0.55, 0);
    J.torso.add(sh);
    part(sh, sph(0.1), shirtM, [0, 0, 0], { ol: 0.01 });
    part(sh, limbGeo(0.075, 0.24), shirtM);
    const el = new THREE.Group();
    el.position.y = -0.31;
    sh.add(el);
    part(el, limbGeo(0.065, 0.22), P.sleeve === 'short' ? skinM : shirtM);
    if (P.sleeve === 'long') part(el, new THREE.CylinderGeometry(0.08, 0.08, 0.06, 14), P.coat ? toon(0xf2c14e) : toon(0xf7f4ee), [0, -0.27, 0], { ol: 0.006 });
    const hand = part(el, sph(0.09, 1, 1.05, 0.9), P.gloves ? toon(0xffffff) : skinM, [0, -0.35, 0], { ol: 0.01 });
    part(hand, sph(0.035, 1, 1.4, 1), P.gloves ? toon(0xffffff) : skinM, [-s * 0.07, 0.02, 0.03], { ol: 0.006 });
    J['arm' + n] = sh;
    J['elbow' + n] = el;
    J['hand' + n] = hand;
  }
  // carry slot (for the cat), sweat drops
  J.carry = new THREE.Group();
  J.carry.position.set(0, 0.2, 0.34 * B);
  J.torso.add(J.carry);
  const sweat = [0, 1, 2].map((i) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sweatTex, depthWrite: false }));
    sp.scale.set(0.12, 0.12, 1);
    sp.position.set((i - 1) * 0.36, 0.25 + (i % 2) * 0.1, 0.2);
    J.head.add(sp);
    return sp;
  });
  const shadow = blob(root, 0.42);
  return { kind, root, body, J, eyes, brows, mouth, hat, sweat, shadow };
}

// p: { t, armLx, armLz, elbowL, armRx, armRz, elbowR, legL, legR, kneeL, kneeR, torsoX, torsoY, torsoZ, headX, headY, headZ, bob, eyes, mouth, open, look, brow, sweat, hat }
export function posePerson(R, p) {
  const J = R.J;
  J.hips.position.y = 0.86 + (p.bob || 0);
  J.hips.rotation.set(p.hipsX || 0, p.hipsY || 0, p.hipsZ || 0);
  J.torso.rotation.set(p.torsoX || 0, p.torsoY || 0, p.torsoZ || 0);
  J.head.rotation.set(p.headX || 0, p.headY || 0, p.headZ || 0);
  J.armL.rotation.set(p.armLx || 0, p.armLy || 0, p.armLz ?? 0.14);
  J.armR.rotation.set(p.armRx || 0, -(p.armRy || 0), -(p.armRz ?? 0.14));
  J.elbowL.rotation.set(p.elbowL || 0, 0, p.elbowLz || 0);
  J.elbowR.rotation.set(p.elbowR || 0, 0, -(p.elbowRz || 0));
  J.legL.rotation.set(p.legL || 0, 0, p.legLz || 0);
  J.legR.rotation.set(p.legR || 0, 0, -(p.legRz || 0));
  J.kneeL.rotation.x = p.kneeL || 0;
  J.kneeR.rotation.x = p.kneeR || 0;
  setEyes(R.eyes, p.eyes || 'open', p.look || 0, (p.t || 0) + R.kind.length);
  setMouth(R.mouth, p.mouth || 'flat', p.open ?? 1);
  const br = p.brow || 0;
  R.brows.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * br; b.position.y = 0.19 + Math.abs(br) * 0.03 + (p.browUp || 0); });
  R.sweat.forEach((s, i) => { s.visible = !!p.sweat; if (p.sweat) s.position.y = 0.3 + ((p.t * 2 + i * 0.33) % 1) * -0.25; });
  if (R.hat) R.hat.visible = p.hat !== false;
}

export function walk(ph, amp = 1) {
  const s = Math.sin(ph);
  return {
    legL: s * 0.55 * amp, legR: -s * 0.55 * amp,
    kneeL: Math.max(0, Math.cos(ph)) * 0.9 * amp, kneeR: Math.max(0, -Math.cos(ph)) * 0.9 * amp,
    armLx: -s * 0.45 * amp, armRx: s * 0.45 * amp,
    bob: Math.abs(Math.cos(ph)) * 0.045 * amp,
    torsoY: s * 0.08 * amp,
  };
}

// ---------------------------------------------------------------- cat
export function makeCat() {
  const root = new THREE.Group();
  const orange = toon(0xffffff, { map: catTex });
  const white = toon(0xfff3e2);
  const body = new THREE.Group();
  body.position.set(0, 0.29, 0);
  root.add(body);
  part(body, sph(0.2, 0.92, 0.86, 1.45), orange, [0, 0, 0], { ol: 0.011 });
  part(body, sph(0.16, 0.85, 0.72, 1.15), white, [0, -0.06, 0.1], { ol: 0 });
  const legs = {};
  for (const [n, x, z] of [['fl', 0.1, 0.17], ['fr', -0.1, 0.17], ['bl', 0.11, -0.17], ['br', -0.11, -0.17]]) {
    const j = new THREE.Group();
    j.position.set(x, -0.05, z);
    body.add(j);
    part(j, limbGeo(0.052, 0.15), orange, [0, 0, 0], { ol: 0.008 });
    part(j, sph(0.062, 1, 0.65, 1.3), white, [0, -0.215, 0.025], { ol: 0.008 });
    legs[n] = j;
  }
  const neck = new THREE.Group();
  neck.position.set(0, 0.1, 0.22);
  body.add(neck);
  const head = new THREE.Group();
  head.position.set(0, 0.12, 0.06);
  neck.add(head);
  part(head, sph(0.175, 1.12, 0.95, 1), orange, [0, 0, 0], { ol: 0.011 });
  for (const s of [-1, 1]) part(head, sph(0.07, 1, 0.75, 0.8), white, [s * 0.045, -0.06, 0.13], { ol: 0.006 });
  part(head, sph(0.03, 1.3, 0.8, 0.8), toon(0xff8fa3), [0, -0.025, 0.185], { ol: 0.005 });
  for (const s of [-1, 1]) {
    const ear = part(head, new THREE.ConeGeometry(0.07, 0.14, 4), orange, [s * 0.1, 0.16, -0.01], { ol: 0.008 });
    ear.rotation.set(0, Math.PI / 4, -s * 0.32);
    part(ear, new THREE.ConeGeometry(0.04, 0.09, 4), toon(0xffa8b8), [0, -0.01, 0.03], { ol: 0 });
  }
  const skinM = orange;
  const eyes = makeEyes(head, { pos: [0.075, 0.035, 0.13], r: 0.048, skinMat: skinM, irisColor: 0xb6dc3c, slit: true, ol: 0.006 });
  const wpts = [];
  for (const s of [-1, 1]) for (const dy of [-0.012, 0.012]) wpts.push(new THREE.Vector3(s * 0.07, -0.05 + dy, 0.17), new THREE.Vector3(s * 0.26, -0.02 + dy * 4, 0.12));
  head.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wpts), new THREE.LineBasicMaterial({ color: 0x2a1a10 })));
  const tongue = part(head, sph(0.03, 1, 0.5, 1.5), toon(0xff6f88), [0, -0.1, 0.17], { ol: 0.004 });
  const jaw = part(head, sph(0.05, 1.2, 0.6, 0.6), toon(0x5c1018), [0, -0.1, 0.15], { ol: 0.005 });
  const tail = [];
  let par = body;
  for (let i = 0; i < 9; i++) {
    const j = new THREE.Group();
    j.position.set(0, i ? 0 : 0.04, i ? -0.06 : -0.27);
    par.add(j);
    part(j, sph(0.036 - i * 0.0015, 1, 1, 1.4), i > 6 ? toon(0xd4701a) : orange, [0, 0, -0.03], { ol: 0.006 });
    tail.push(j);
    par = j;
  }
  const shadow = blob(root, 0.3);
  return { root, body, legs, neck, head, eyes, tongue, jaw, tail, shadow };
}

export function poseCat(C, pose, t) {
  const { body, legs, neck, head, tail } = C;
  body.position.set(0, 0.29, 0);
  body.rotation.set(0, 0, 0);
  body.scale.set(1, 1, 1);
  for (const k in legs) legs[k].rotation.set(0, 0, 0);
  neck.rotation.set(0, 0, 0);
  head.rotation.set(0, 0, 0);
  C.tongue.visible = false;
  C.jaw.visible = false;
  let eyes = 'smug';
  const sway = Math.sin(t * 2.4);
  if (pose === 'sit' || pose === 'lick' || pose === 'held') {
    body.rotation.x = -0.62;
    body.position.y = 0.3;
    body.position.z = -0.05;
    legs.fl.rotation.x = legs.fr.rotation.x = 0.62;
    legs.bl.rotation.x = legs.br.rotation.x = -0.95;
    neck.rotation.x = 0.55;
    head.rotation.z = Math.sin(t * 1.3) * 0.08;
    tail[0].rotation.x = -0.9;
    tail.forEach((j, i) => { if (i) { j.rotation.y = 0.32 + sway * 0.05; j.rotation.x = i > 5 ? 0.25 + sway * 0.1 : 0.05; } });
    if (pose === 'held') { legs.bl.rotation.x = legs.br.rotation.x = -0.3; tail[0].rotation.x = -1.2; }
    if (pose === 'lick') {
      legs.fr.rotation.x = 0.62 - 2.1;
      legs.fr.rotation.z = -0.35;
      neck.rotation.x = 0.85 + Math.sin(t * 11) * 0.09;
      head.rotation.z = -0.3;
      head.rotation.y = -0.25;
      C.tongue.visible = true;
      eyes = 'closed';
    }
  } else if (pose === 'run') {
    const ph = t * 17;
    body.position.y = 0.3 + Math.abs(Math.sin(ph)) * 0.07;
    body.rotation.x = Math.sin(ph) * 0.14;
    legs.fl.rotation.x = Math.sin(ph) * 1.0; legs.fr.rotation.x = Math.sin(ph + 0.5) * 1.0;
    legs.bl.rotation.x = -Math.sin(ph) * 1.0; legs.br.rotation.x = -Math.sin(ph + 0.5) * 1.0;
    neck.rotation.x = -Math.sin(ph) * 0.1;
    tail.forEach((j, i) => { j.rotation.x = i ? 0.06 : 0.35; j.rotation.y = Math.sin(ph * 0.5 + i) * 0.08; });
    eyes = 'squint';
  } else if (pose === 'pounce') {
    body.rotation.x = -0.25;
    body.scale.set(1, 0.95, 1.18);
    legs.fl.rotation.x = legs.fr.rotation.x = -1.5;
    legs.bl.rotation.x = legs.br.rotation.x = 1.25;
    neck.rotation.x = 0.2;
    tail.forEach((j, i) => { j.rotation.x = i ? 0.05 : 0.5; j.rotation.y = 0; });
    C.jaw.visible = true;
    eyes = 'wide';
  }
  setEyes(C.eyes, eyes, 0, t + 0.7);
}

// ---------------------------------------------------------------- rat
export function makeRat() {
  const root = new THREE.Group();
  const grey = toon(0x8d929c), light = toon(0xc9ccd2), pink = toon(0xffa3b5);
  const body = new THREE.Group();
  body.position.set(0, 0.12, 0);
  root.add(body);
  part(body, sph(0.12, 0.9, 0.8, 1.45), grey, [0, 0, 0], { ol: 0.008 });
  part(body, sph(0.09, 0.85, 0.6, 1.2), light, [0, -0.04, 0.03], { ol: 0 });
  const legs = {};
  for (const [n, x, z] of [['fl', 0.06, 0.1], ['fr', -0.06, 0.1], ['bl', 0.07, -0.1], ['br', -0.07, -0.1]]) {
    const j = new THREE.Group();
    j.position.set(x, -0.04, z);
    body.add(j);
    part(j, limbGeo(0.026, 0.06), grey, [0, 0, 0], { ol: 0.005 });
    part(j, sph(0.028, 1, 0.6, 1.4), pink, [0, -0.09, 0.012], { ol: 0.004 });
    legs[n] = j;
  }
  const neck = new THREE.Group();
  neck.position.set(0, 0.04, 0.15);
  body.add(neck);
  const head = new THREE.Group();
  head.position.set(0, 0.03, 0.04);
  neck.add(head);
  part(head, sph(0.08, 1, 0.92, 1.05), grey, [0, 0, 0], { ol: 0.007 });
  part(head, new THREE.ConeGeometry(0.06, 0.13, 14).rotateX(Math.PI / 2), grey, [0, -0.015, 0.1], { ol: 0.007 });
  part(head, sph(0.022), pink, [0, -0.015, 0.165], { ol: 0.004 });
  for (const s of [-1, 1]) {
    const ear = part(head, new THREE.CylinderGeometry(0.055, 0.055, 0.012, 18).rotateX(Math.PI / 2), grey, [s * 0.065, 0.075, -0.01], { ol: 0.005 });
    ear.rotation.y = s * 0.4;
    part(ear, new THREE.CylinderGeometry(0.038, 0.038, 0.014, 16).rotateX(Math.PI / 2), pink, [0, 0, 0.004], { ol: 0 });
    part(head, sph(0.02), basic(0xd01828), [s * 0.04, 0.03, 0.065], { ol: 0.004, shadow: false });
  }
  part(head, new THREE.BoxGeometry(0.03, 0.025, 0.01), toon(0xffffff), [0, -0.055, 0.135], { ol: 0.003, shadow: false });
  const wp = [];
  for (const s of [-1, 1]) for (const dy of [-0.01, 0.01]) wp.push(new THREE.Vector3(s * 0.02, -0.01 + dy, 0.15), new THREE.Vector3(s * 0.13, dy * 3, 0.12));
  head.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wp), new THREE.LineBasicMaterial({ color: 0x222222 })));
  const crumb = part(head, new THREE.BoxGeometry(0.07, 0.02, 0.06), toon(0xd9a35b), [0, -0.05, 0.16], { ol: 0.004 });
  const hat = makeTopHat(0.32);
  hat.position.set(0, 0.07, -0.01);
  hat.rotation.z = 0.15;
  head.add(hat);
  const tail = [];
  let par = body;
  for (let i = 0; i < 10; i++) {
    const j = new THREE.Group();
    j.position.set(0, i ? 0 : -0.02, i ? -0.05 : -0.16);
    par.add(j);
    part(j, sph(0.014 - i * 0.0008, 1, 1, 2.1), pink, [0, 0, -0.025], { ol: 0.003, shadow: false });
    tail.push(j);
    par = j;
  }
  const stink = new THREE.Sprite(new THREE.SpriteMaterial({ map: stinkTex, transparent: true, depthWrite: false }));
  stink.scale.set(0.32, 0.32, 1);
  stink.position.set(0, 0.32, 0);
  root.add(stink);
  const shadow = blob(root, 0.15);
  return { root, body, legs, neck, head, crumb, hat, tail, stink };
}

export function poseRat(Rt, st) {
  const { body, legs, neck, head, tail } = Rt;
  const t = st.t || 0;
  body.position.set(0, 0.12, 0);
  body.rotation.set(0, 0, 0);
  for (const k in legs) legs[k].rotation.set(0, 0, 0);
  neck.rotation.set(0, 0, 0);
  head.rotation.set(0, 0, 0);
  Rt.crumb.visible = !!st.food && st.pose === 'chew';
  Rt.hat.visible = !!st.hat;
  Rt.stink.visible = !!st.stink;
  if (st.stink) { Rt.stink.material.opacity = 0.6 + 0.4 * Math.sin(t * 5); Rt.stink.position.y = 0.32 + Math.sin(t * 3) * 0.02; }
  const wag = Math.sin(t * 4);
  tail.forEach((j, i) => { j.rotation.y = wag * 0.12 + (i > 4 ? 0.1 : 0); j.rotation.x = i ? -0.06 : 0.2; });
  if (st.pose === 'chew') {
    body.rotation.x = -0.25;
    legs.fl.rotation.x = legs.fr.rotation.x = -1.3;
    neck.rotation.x = 0.25 + Math.sin(t * 32) * 0.12;
  } else if (st.pose === 'run') {
    const ph = t * 26;
    body.position.y = 0.12 + Math.abs(Math.sin(ph)) * 0.03;
    legs.fl.rotation.x = Math.sin(ph) * 1.1; legs.fr.rotation.x = -Math.sin(ph) * 1.1;
    legs.bl.rotation.x = -Math.sin(ph) * 1.1; legs.br.rotation.x = Math.sin(ph) * 1.1;
    tail.forEach((j, i) => { j.rotation.x = i ? 0.02 : 0.3; j.rotation.y = Math.sin(ph * 0.5 + i) * 0.15; });
  } else if (st.pose === 'cheer' || st.pose === 'steer') {
    body.rotation.x = -1.25;
    body.position.y = 0.2;
    legs.bl.rotation.x = legs.br.rotation.x = 1.25;
    neck.rotation.x = 1.0;
    tail[0].rotation.x = 0.9;
    if (st.pose === 'cheer') {
      const w = Math.sin(t * 16);
      legs.fl.rotation.x = -2.6 + w * 0.3; legs.fr.rotation.x = -2.6 - w * 0.3;
      legs.fl.rotation.z = 0.4; legs.fr.rotation.z = -0.4;
      body.position.y = 0.2 + Math.abs(Math.sin(t * 12)) * 0.06;
    } else {
      legs.fl.rotation.x = legs.fr.rotation.x = -0.4;
      head.rotation.z = Math.sin(t * 5) * 0.12;
    }
  }
}

// ---------------------------------------------------------------- gull
export function makeGull() {
  const root = new THREE.Group();
  const w = toon(0xffffff), g = toon(0xb8c0c8);
  part(root, sph(0.18, 0.8, 0.8, 1.6), w, [0, 0, 0], { ol: 0.01 });
  part(root, sph(0.11), w, [0, 0.08, 0.28], { ol: 0.01 });
  part(root, new THREE.ConeGeometry(0.035, 0.14, 10).rotateX(Math.PI / 2), toon(0xf5b400), [0, 0.06, 0.42], { ol: 0.005 });
  for (const s of [-1, 1]) part(root, sph(0.018), BLACK, [s * 0.06, 0.12, 0.36], { ol: 0 });
  const wings = [-1, 1].map((s) => {
    const p = new THREE.Group();
    p.position.set(s * 0.1, 0.05, 0);
    root.add(p);
    part(p, new THREE.BoxGeometry(0.62, 0.02, 0.24).translate(s * 0.31, 0, 0), w, [0, 0, 0], { ol: 0.008 });
    part(p, new THREE.BoxGeometry(0.18, 0.022, 0.2).translate(s * 0.62, 0, 0), g, [0, 0, -0.01], { ol: 0 });
    return p;
  });
  return { root, wings };
}
export function poseGull(G, t) {
  G.wings.forEach((p, i) => { p.rotation.z = (i ? 1 : -1) * Math.sin(t * 9) * 0.55; });
}
