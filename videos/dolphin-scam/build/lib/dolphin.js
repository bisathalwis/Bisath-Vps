// The bottlenose dolphin of episode 26 (assets/dolphin, made by make_dolphin.py): one skin on 15 bones, wet and countershaded.
//   const D = await loadDolphin(); const d = makeDolphin(D); d.update({ pos, yaw, pitch, roll, bend: [x, y], swim, phase, jaw, headX, headY, flip, blink })
// pos = the chest joint (0.53 m behind the nose... see d.nose()); forward = +z of the root.
import * as THREE from 'three';
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export async function loadDolphin(base = './assets/dolphin') {
  const J = await (await fetch(`${base}/dolphin.json`)).json(), B = await (await fetch(`${base}/dolphin.bin`)).arrayBuffer(), T = { float32: Float32Array, uint16: Uint16Array, uint32: Uint32Array }, A = {}; for (const [k, [ty, o, n]] of Object.entries(J.arrays)) A[k] = new T[ty](B, o, n); return { ...J, A };
}
let SKIN = null, MAPS = null;
function skinMaps() {   // rake marks, fine speckle, tiny pores: painted once
  if (MAPS) return MAPS; let q = 77; const r = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }, W = 2048, H = 1024, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, a = mk(), b = mk(), g = a.getContext('2d'), h = b.getContext('2d');
  g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, W, H); h.fillStyle = '#808080'; h.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { const x = r() * W, y = r() * H, R = 4 + r() * 40, k = r() < 0.5 ? 255 : 170, l = g.createRadialGradient(x, y, 0, x, y, R); l.addColorStop(0, `rgba(${k},${k},${k},0.10)`); l.addColorStop(1, `rgba(${k},${k},${k},0)`); g.fillStyle = l; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
  for (let i = 0; i < 34; i++) { const x = (0.2 + 0.7 * r()) * W, y = r() * 0.55 * H, an = (r() - 0.5) * 1.2, L = 50 + r() * 130, n = 3 + Math.floor(r() * 4); for (let k = 0; k < n; k++) for (const [c, col, w] of [[g, `rgba(255,255,255,${0.10 + r() * 0.16})`, 1.6], [h, 'rgba(60,60,60,0.35)', 1.4]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); const ox = -Math.sin(an) * k * 7, oy = Math.cos(an) * k * 7; c.moveTo(x + ox, y + oy); c.quadraticCurveTo(x + ox + Math.cos(an) * L / 2, y + oy + Math.sin(an) * L / 2 + 6, x + ox + Math.cos(an + 0.1) * L, y + oy + Math.sin(an + 0.1) * L); c.stroke(); } }
  for (let i = 0; i < 26000; i++) { const x = r() * W, y = r() * H, k = 118 + r() * 24 | 0; h.fillStyle = `rgba(${k},${k},${k},0.5)`; h.fillRect(x, y, 1 + r() * 3, 1); }
  const tx = (c, s) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; if (s) t.colorSpace = THREE.SRGBColorSpace; return t; }; return (MAPS = { map: tx(a, true), bump: tx(b, false) });
}
export function makeDolphin(D, { scale = 1, tint = '#ffffff', teeth = true } = {}) {
  let GEO = D.geo; if (!GEO) { const g = GEO = D.geo = new THREE.BufferGeometry(), A = D.A; g.setAttribute('position', new THREE.BufferAttribute(A.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(A.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(A.col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(A.uv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(A.si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(A.sw, 4)); g.setIndex(new THREE.BufferAttribute(A.tri, 1)); }
  const M = skinMaps(), mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, color: tint, map: M.map, bumpMap: M.bump, bumpScale: 0.25, roughness: 0.50, roughnessMap: M.bump, clearcoat: 0.55, clearcoatRoughness: 0.13, clearcoatRoughnessMap: M.bump, specularIntensity: 0.5, envMapIntensity: 0.9 });
  const root = new THREE.Group(), body = new THREE.Group(); root.name = 'dolphin'; root.add(body); root.scale.setScalar(scale);
  const J = { ...D.joints }; J.flipL = [-J.flipR[0], J.flipR[1], J.flipR[2]]; J.flipL2 = [-J.flipR2[0], J.flipR2[1], J.flipR2[2]];
  const PAR = { chest: null, head: 'chest', jaw: 'head', b1: 'chest', b2: 'b1', b3: 'b2', b4: 'b3', b5: 'b4', b6: 'b5', b7: 'b6', fluke: 'b7', flipL: 'chest', flipR: 'chest', flipL2: 'flipL', flipR2: 'flipR' }, B = {}, at = (n) => v3(...J[n]);
  for (const n of D.names) { B[n] = new THREE.Bone(); B[n].name = 'D_' + n; } for (const n of D.names) { const p = PAR[n]; B[n].position.copy(p ? at(n).sub(at(p)) : v3()); (p ? B[p] : body).add(B[n]); }
  const mesh = new THREE.SkinnedMesh(GEO, mat); mesh.name = 'dolphinSkin'; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; const inv = D.names.map((n) => new THREE.Matrix4().makeTranslation(...at(n).negate().toArray())); mesh.bind(new THREE.Skeleton(D.names.map((n) => B[n]), inv), new THREE.Matrix4()); body.add(mesh);
  // eyes: dark, wet, a brown ring and a horizontal horseshoe pupil
  const eyeM = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.10, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.5 }); { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#2a211c'; g.fillRect(0, 0, 256, 256); const l = g.createRadialGradient(128, 128, 8, 128, 128, 92); l.addColorStop(0, '#0a0705'); l.addColorStop(0.42, '#1d120b'); l.addColorStop(0.62, '#4a2f1b'); l.addColorStop(0.9, '#2e1d12'); l.addColorStop(1, '#0c0907'); g.fillStyle = l; g.beginPath(); g.arc(128, 128, 92, 0, 7); g.fill(); g.fillStyle = '#030202'; g.beginPath(); g.ellipse(128, 128, 46, 34, 0, 0, 7); g.fill(); eyeM.map = new THREE.CanvasTexture(c); eyeM.map.colorSpace = THREE.SRGBColorSpace; }
  const eyes = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * D.eye[0], D.eye[1], D.eye[2]).sub(at('head')); const geo = new THREE.SphereGeometry(0.0150, 40, 28), P = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, 0.5 + P.getZ(i) / 0.034 * -s, 0.5 + P.getY(i) / 0.034); const e = new THREE.Mesh(geo, eyeM); e.name = 'dolphinEye'; e.userData.noBody = true; g.add(e); const lid = new THREE.Mesh(new THREE.SphereGeometry(0.0164, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#2b3036', roughness: 0.4, clearcoat: 0.6 })); lid.userData.noBody = true; g.add(lid); B.head.add(g); g.userData = { e, lid, s }; return g; });
  // teeth, tongue
  if (teeth) { const cone = new THREE.ConeGeometry(0.0026, 0.0085, 10, 1); cone.translate(0, 0.00425, 0); const tm = new THREE.MeshPhysicalMaterial({ color: '#efe6d2', roughness: 0.25, clearcoat: 0.7 }), up = D.teeth.filter((q) => q[3] > 0), lo = D.teeth.filter((q) => q[3] < 0), m4 = new THREE.Matrix4(); for (const [L, b, flip] of [[up, 'head', true], [lo, 'jaw', false]]) { const im = new THREE.InstancedMesh(cone, tm, L.length); L.forEach((q, i) => { m4.makeRotationX(flip ? Math.PI : 0); m4.setPosition(v3(q[0], q[1] + (flip ? 0.0025 : -0.0025), q[2]).sub(at(b))); im.setMatrixAt(i, m4); }); im.frustumCulled = false; im.castShadow = true; im.userData.noBody = true; B[b].add(im); } }
  const tongue = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.12, 8, 18), new THREE.MeshPhysicalMaterial({ color: '#c4716a', roughness: 0.35, clearcoat: 0.6 })); tongue.rotation.x = Math.PI / 2; tongue.scale.set(1, 1, 0.34); tongue.position.set(0, -0.0545, 1.125).sub(at('jaw')); tongue.userData.noBody = true; B.jaw.add(tongue);
  const spine = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'fluke'], ws = [0.06, 0.09, 0.12, 0.15, 0.17, 0.17, 0.13, 0.11];
  const d = { root, mesh, B, eyes, mat, at,
    update(o = {}) {
      root.visible = o.visible !== false; if (o.pos) root.position.copy(o.pos); root.rotation.order = 'YXZ'; if (o.quat) root.quaternion.copy(o.quat); else root.rotation.set(-(o.pitch || 0), o.yaw || 0, o.roll || 0);
      const [bx, by] = o.bend || [0, 0], S = o.swim || 0, ph = o.phase || 0;                                    // bend: total tail bend, + = tail down / to its left; swim: beat size
      spine.forEach((n, i) => { const u = (i + 1) / spine.length; B[n].rotation.set(-(bx * ws[i]) + S * (0.05 + 0.20 * u * u) * Math.sin(ph - u * 2.6), by * ws[i], 0); });
      B.fluke.rotation.x += S * 0.28 * Math.sin(ph - 3.9) + (o.fluke || 0);
      B.head.rotation.set(-(o.headX || 0) + S * 0.03 * Math.sin(ph + 1.2), o.headY || 0, o.headZ || 0); B.jaw.rotation.set(clamp(o.jaw || 0, 0, 1) * 0.42 - D.jaw0 * (1 - clamp(o.jaw || 0, 0, 1)), 0, 0);
      const f = o.flip || [0, 0], w = o.flap || 0; for (const s of [-1, 1]) { const n = s < 0 ? 'flipL' : 'flipR'; B[n].rotation.set(f[1] || 0, 0, s * (f[0] || 0) + (s > 0 ? w : 0)); B[n + '2'].rotation.set(0, 0, s * (f[0] || 0) * 0.35 + (s > 0 ? w * 0.4 : 0)); }
      const bl = [o.blink || 0, o.blink || 0]; if (o.wink) bl[o.winkSide === 'L' ? 0 : 1] = o.wink; eyes.forEach((g, i) => { const k = clamp(bl[i], 0, 1); g.userData.lid.rotation.set(0, 0, g.userData.s * (1.15 - 1.25 * k) * -1); g.userData.lid.visible = k > 0.02; g.userData.e.rotation.set((o.gazeY || 0) * -0.25, (o.gazeX || 0) * 0.3, 0); });
      root.updateMatrixWorld(true);
    },
    pt: (n, x, y, z) => B[n].localToWorld(v3(x, y, z).sub(at(n))),           // a point given in the rest pose, carried by bone n
    nose: () => d.pt('head', 0, -0.02, 1.25), bite: (z = 1.2) => d.pt('head', 0, -0.035, z), eyeW: (s = 1) => d.pt('head', s * D.eye[0], D.eye[1], D.eye[2]),
    // move the root so that the point between the front teeth sits at p
    biteAt(p, z = 1.2) { const q = d.bite(z); root.position.add(p.clone().sub(q)); root.updateMatrixWorld(true); },
  };
  return d;
}
