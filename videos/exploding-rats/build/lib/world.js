// "Exploding Rats": SOE workshop (England, night) -> [dark dip into the crate] -> a German boiler room (the plan)
// -> [white flash of the boiler blast] -> a German war-school courtyard, lecture hall and boiler house (what really happened).
// Real-looking world (PBR, sky, sun shadows) + flat 2D puppets (lib/puppet.js). Everything is a pure function of t.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { v3, lerp, clamp01, smooth, ramp, mulberry, canvasTex, woodTex, std, mesh, noOcclude, G } from './core.js';
import { makePerson, makeHeroRat, makeRatCloud, exprAt, poseAt } from './puppet.js';

// ---------------------------------------------------------------- timeline anchors (seconds; voice starts in events.json)
export const JOINS = [{ t: 12.7, kind: 'dark', pre: 0.3, post: 0.4 }, { t: 22.2, kind: 'white', pre: 0.22, post: 0.35 }];
const J1 = JOINS[0].t, J2 = JOINS[1].t;
const BOOM = 21.7;

// ---------------------------------------------------------------- layout (metres)
const SUN = v3(0.32, 0.62, 0.72).normalize();       // soft overcast sun from the south
const ws = (x, y, z) => v3(-300 + x, y, z);          // workshop, far away
const RAT0 = ws(0, 0.935, -1.75);                    // hero rat on the workshop tray (frame 0)
const BOF = ws(0.92, 0, -0.95);                      // the boffin
const WCRATE = ws(-1.55, 0, -0.85);                  // workshop crate
const FURN = v3(26, 1.0, 0.56);                      // furnace door (boiler front faces +z)
const COAL = v3(21.6, 0, -1.6);
const RCOAL = v3(22.35, 0.16, -0.25);                // where the rat lands on the coal
const S0 = v3(25.2, 0, 2.9), S1 = v3(23.2, 0, 0.5);  // stoker walk
const CR = v3(6, 0, 17), CART0 = v3(10.8, 0, 31.5);  // courtyard crate on a cart
const O0 = v3(-3, 0, 9), O1 = v3(4.85, 0, 17.35);    // officer walk to the crate
const SOLX = v3(7.25, 0, 17.9);                      // soldier beside the crate
const RATD = v3(0, 0.935, -3);                       // the display rat in the lecture hall (last frame)
const RCRATE = CR.clone().add(v3(0.05, 1.13, 0.12)); // hero rat on top of the courtyard crate
const BTOP = v3(26, 1.7, -2.5);                      // boiler centre

const bez = (a, m, b, s) => { const u = 1 - s; return a.clone().multiplyScalar(u * u).add(m.clone().multiplyScalar(2 * u * s)).add(b.clone().multiplyScalar(s * s)); };
function runPos(A, B, t0, t1, t, e = 0.35) {
  const L = A.distanceTo(B), T = t1 - t0;
  const vmax = L / (T - e);
  let s;
  if (t <= t0) s = 0; else if (t >= t1) s = L;
  else { const u = t - t0; s = u < e ? 0.5 * (vmax / e) * u * u : u > T - e ? L - 0.5 * (vmax / e) * (T - u) ** 2 : vmax * (u - e / 2); }
  return A.clone().lerp(B, s / L);
}

// ---------------------------------------------------------------- textures
function brickTex(base = '#8a4a36', mortar = '#b8ab98', seed = 3) {
  const r = mulberry(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = mortar; g.fillRect(0, 0, w, h);
    const bw = 56, bh = 18;
    for (let row = 0; row * bh < h; row++) for (let x = -(row % 2) * bw / 2; x < w; x += bw) {
      const v = 0.82 + r() * 0.3;
      const c = base.match(/\w\w/g).map((q) => Math.min(255, Math.round(parseInt(q, 16) * v)));
      g.fillStyle = `rgb(${c})`; g.fillRect(x + 2, row * bh + 2, bw - 4, bh - 4);
      if (r() < 0.3) { g.fillStyle = `rgba(0,0,0,${0.08 + r() * 0.1})`; g.fillRect(x + 2, row * bh + 2, bw - 4, bh - 4); }
    }
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${0.08 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); }
  }, { repeat: [0.5, 0.5] });
}
function plasterTex(base = '#d8cdb4', seed = 5) {
  const r = mulberry(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(90,70,40,${0.03 + r() * 0.05})`; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 50, 8 + r() * 30, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(0,0,0,${0.04 * r()})`; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  }, { repeat: [0.4, 0.4] });
}
function cobbleTex() {
  const r = mulberry(17);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#4a4744'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 26) for (let x = (y / 26) % 2 ? 0 : 18; x < w; x += 36) {
      const v = 95 + r() * 50; g.fillStyle = `rgb(${v},${v * 0.97},${v * 0.92})`;
      g.beginPath(); g.ellipse(x + 17, y + 13, 15 + r() * 2, 10 + r() * 2, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.ellipse(x + 13, y + 9, 7, 4, 0, 0, 7); g.fill();
    }
  }, { repeat: [0.33, 0.33] });
}
function concreteTex() {
  const r = mulberry(9);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#8f877c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(0,0,0,${0.07 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); }
    for (let i = 0; i < 24; i++) { g.fillStyle = `rgba(20,18,16,${0.06 + r() * 0.1})`; g.beginPath(); g.ellipse(r() * w, r() * h, 15 + r() * 60, 10 + r() * 30, r() * 3, 0, 7); g.fill(); }
  }, { repeat: [0.3, 0.3] });
}
function labelTex(lines, { bg = 'rgba(0,0,0,0)', fg = '#222', w = 512, h = 160, font = 'bold 52px sans-serif', stencil = false } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((ln, i) => { g.font = Array.isArray(ln) ? ln[1] : font; g.fillText(Array.isArray(ln) ? ln[0] : ln, w / 2, (h * (i + 0.5)) / lines.length + 2); });
    if (stencil) { g.globalCompositeOperation = 'destination-out'; const r = mulberry(4); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,0,${0.4 * r()})`; g.fillRect(r() * w, r() * h, 3 + r() * 6, 2 + r() * 4); } g.globalCompositeOperation = 'source-over'; }
  });
}
function blackboardTex() {
  return canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#23302a'; g.fillRect(0, 0, w, h);
    const r = mulberry(8);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.02 + r() * 0.03})`; g.beginPath(); g.ellipse(r() * w, r() * h, 40 + r() * 120, 10 + r() * 40, r() * 3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(240,240,230,0.9)'; g.fillStyle = 'rgba(240,240,230,0.92)'; g.lineWidth = 6; g.lineCap = 'round';
    // a big chalk rat with stitches and an arrow
    g.beginPath(); g.ellipse(430, 300, 170, 70, 0, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(590, 270); g.quadraticCurveTo(700, 290, 720, 330); g.quadraticCurveTo(660, 360, 590, 340); g.stroke();
    g.beginPath(); g.arc(610, 250, 30, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(262, 300); g.bezierCurveTo(150, 320, 120, 220, 170, 200); g.stroke();
    g.lineWidth = 4; g.beginPath(); g.moveTo(330, 300); g.lineTo(540, 300); g.stroke();
    for (let x = 340; x < 540; x += 22) { g.beginPath(); g.moveTo(x - 6, 286); g.lineTo(x + 6, 314); g.stroke(); }
    g.lineWidth = 6; g.beginPath(); g.moveTo(800, 150); g.lineTo(560, 280); g.moveTo(560, 280); g.lineTo(590, 240); g.moveTo(560, 280); g.lineTo(605, 285); g.stroke();
    g.font = 'bold 76px serif'; g.textAlign = 'left'; g.fillText('ACHTUNG!', 640, 110);
    g.font = 'bold 56px serif'; g.fillText('SPRENGRATTE', 60, 460);
    g.font = 'italic 44px serif'; g.fillText('(britisch)', 520, 460);
  });
}
function blueprintTex() {
  return canvasTex(768, 512, (g, w, h) => {
    g.fillStyle = '#20457a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 1; for (let x = 0; x < w; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = '#eef4ff'; g.fillStyle = '#eef4ff'; g.lineWidth = 4;
    g.beginPath(); g.ellipse(360, 270, 170, 70, 0, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(520, 240); g.quadraticCurveTo(630, 250, 660, 300); g.quadraticCurveTo(600, 330, 520, 310); g.stroke();
    g.beginPath(); g.moveTo(190, 270); g.bezierCurveTo(90, 290, 60, 190, 110, 170); g.stroke();
    g.setLineDash([10, 8]); g.strokeRect(280, 240, 150, 60); g.setLineDash([]);
    g.font = 'bold 22px monospace'; g.fillText('P.E. CHARGE', 290, 232);
    g.beginPath(); g.moveTo(660, 300); g.lineTo(720, 380); g.stroke(); g.fillText('FUSE', 680, 400);
    g.font = 'bold 34px monospace'; g.fillText('RAT, EXPLOSIVE  Mk I', 60, 60);
    g.font = 'bold 22px monospace'; g.fillStyle = '#ff9a8a'; g.fillText('MOST SECRET', 560, 470);
  });
}
function coalTex() {
  const r = mulberry(23);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#141312'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) { const v = 10 + r() * 40; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 9, 2 + r() * 7, r() * 3, 0, 7); g.fill(); }
  }, { repeat: [2, 2] });
}
function softTex() {
  return canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
function makeSmoke(n, fiery = false) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('size', new THREE.BufferAttribute(new Float32Array(n), 1));
  geo.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(n), 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: softTex() }, scale: { value: 1000 } },
    transparent: true, depthWrite: false,
    vertexShader: `attribute float size; attribute float alpha; attribute vec3 color; varying float vA; varying vec3 vC; uniform float scale;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(2400.0, size * scale / max(0.1,-mv.z)); vA = alpha; vC = color; }`,
    fragmentShader: `uniform sampler2D map; varying float vA; varying vec3 vC;
      void main(){ float a = texture2D(map, gl_PointCoord).a * vA; if (a < 0.01) discard; gl_FragColor = vec4(vC, a);
        #include <colorspace_fragment>
      }`,
  });
  if (fiery) mat.toneMapped = false;
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false; pts.renderOrder = 5;
  noOcclude(pts);
  return { pts, geo, mat, n };
}

// a wall in the x-y plane (at z = 0 of its group), with rectangular holes [x0, x1, y0, y1], extruded `th` toward +z
function wallGeo(x0, x1, h, holes = [], th = 0.3) {
  const sh = new THREE.Shape(); sh.moveTo(x0, 0); sh.lineTo(x1, 0); sh.lineTo(x1, h); sh.lineTo(x0, h); sh.lineTo(x0, 0);
  for (const [a, b, c, d] of holes) { const p = new THREE.Path(); p.moveTo(a, c); p.lineTo(a, d); p.lineTo(b, d); p.lineTo(b, c); p.lineTo(a, c); sh.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false });
  g.translate(0, 0, -th / 2);
  return g;
}
// wall along x at z, or along z at x (rotated); holes in the wall's own along-coordinate
function wallX(parent, x0, x1, z, h, mat, holes = [], th = 0.3) { return mesh(parent, wallGeo(x0, x1, h, holes, th), mat, [0, 0, z]); }
function wallZ(parent, z0, z1, x, h, mat, holes = [], th = 0.3) {
  // local x runs along world -z after rotation.y = +pi/2, so map holes accordingly
  const m = mesh(parent, wallGeo(-z1, -z0, h, holes.map(([a, b, c, d]) => [-b, -a, c, d]), th), mat, [x, 0, 0]);
  m.rotation.y = Math.PI / 2;
  return m;
}

const rep = (tx, a, b) => { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(a, b); return tx; };

// ---------------------------------------------------------------- build
export function buildWorld(renderer, EVENTS, LINES) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(new THREE.Color(0xb9bcc0), 0.004);

  // ---------------- sky (overcast) + sun
  const sky = new Sky(); sky.scale.setScalar(9000);
  const su = sky.material.uniforms;
  su.turbidity.value = 12; su.rayleigh.value = 1.2; su.mieCoefficient.value = 0.012; su.mieDirectionalG.value = 0.7;
  su.sunPosition.value.copy(SUN).multiplyScalar(1000);
  noOcclude(sky); scene.add(sky);
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene(); const sky2 = new Sky(); sky2.scale.setScalar(9000);
  for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG']) sky2.material.uniforms[k].value = su[k].value;
  sky2.material.uniforms.sunPosition.value.copy(SUN).multiplyScalar(1000); envScene.add(sky2);
  scene.environment = pm.fromScene(envScene, 0.04).texture;
  scene.environmentIntensity = 0.5;
  const sun = new THREE.DirectionalLight(0xfff1de, 2.4);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xc8d4e4, 0x5a5048, 0.5); scene.add(hemi);

  const woodM = std(0xffffff, { map: woodTex('#7a5634', { planks: 5, seed: 3 }), roughness: 0.75 });
  const darkWood = std(0xffffff, { map: woodTex('#4a3020', { planks: 6, seed: 2 }), roughness: 0.7 });
  const crateM = std(0xffffff, { map: woodTex('#a8875a', { planks: 4, seed: 8 }), roughness: 0.85 });
  const metal = std(0x3a3d40, { metalness: 0.7, roughness: 0.45 });
  const brass = std(0xc9a04a, { metalness: 0.9, roughness: 0.3 });

  // ================================================================ A. SOE workshop (night)
  const WS = new THREE.Group(); WS.position.set(-300, 0, 0); WS.name = 'workshop'; scene.add(WS);
  const wsBrick = std(0xffffff, { map: brickTex('#8a4a36', '#a89a86', 3), roughness: 0.9 });
  const wsPlaster = std(0xffffff, { map: plasterTex('#cfc4a8', 6), roughness: 0.95 });
  mesh(WS, new THREE.PlaneGeometry(9, 8).rotateX(-Math.PI / 2), std(0xffffff, { map: woodTex('#5a3c24', { planks: 12, seed: 4 }), roughness: 0.8 }), [0, 0, 0], { cast: false });
  mesh(WS, new THREE.PlaneGeometry(9, 8).rotateX(Math.PI / 2), wsPlaster, [0, 3.4, 0], { cast: false });
  wallX(WS, -4.5, 4.5, -3.65, 3.4, wsBrick);
  wallZ(WS, -3.8, 4, -4.15, 3.4, wsPlaster);
  wallZ(WS, -3.8, 4, 4.15, 3.4, wsPlaster, [[-1.0, 0.2, 1.3, 2.4]]);
  wallX(WS, -4.5, 4.5, 4.1, 3.4, wsPlaster);
  for (let x = -3.5; x <= 3.5; x += 1.4) mesh(WS, new THREE.BoxGeometry(0.22, 0.26, 7.6), darkWood, [x, 3.27, 0], { cast: false });
  // blacked-out window (tape cross) with a cold moon glow
  const win = mesh(WS, new THREE.PlaneGeometry(1.2, 1.1), new THREE.MeshBasicMaterial({ color: 0x1a2a44 }), [4.0, 1.85, 0.4], { cast: false }); win.rotation.y = -Math.PI / 2;
  for (const a of [0.74, -0.74]) { const tp = mesh(WS, new THREE.BoxGeometry(0.02, 0.06, 1.6), std(0xd8d0b0), [3.98, 1.85, 0.4], { cast: false }); tp.rotation.x = a; }
  // the bench
  mesh(WS, new THREE.BoxGeometry(3.8, 0.08, 1.0), woodM, [0, 0.88, -1.85]);
  for (const x of [-1.8, 1.8]) for (const z of [-2.3, -1.4]) mesh(WS, new THREE.BoxGeometry(0.08, 0.88, 0.08), woodM, [x, 0.44, z]);
  mesh(WS, new THREE.BoxGeometry(3.8, 0.06, 0.9), woodM, [0, 0.25, -1.85]);
  // tray under the rat
  const trayM = std(0xb8bcc0, { metalness: 0.8, roughness: 0.3 });
  mesh(WS, new THREE.BoxGeometry(0.5, 0.015, 0.32), trayM, [0, 0.928, -1.75]);
  for (const [w, d, x, z] of [[0.5, 0.01, 0, -1.59], [0.5, 0.01, 0, -1.91], [0.01, 0.32, 0.25, -1.75], [0.01, 0.32, -0.25, -1.75]]) mesh(WS, new THREE.BoxGeometry(w, 0.03, d), trayM, [x, 0.945, z]);
  // tools: pliers, a spool of thread with a needle, a block of plastic explosive, a fuse coil, a clipboard
  mesh(WS, new THREE.CylinderGeometry(0.035, 0.035, 0.05, 16), std(0xd8c8a8), [0.42, 0.945, -1.62]);
  mesh(WS, new THREE.CylinderGeometry(0.042, 0.042, 0.03, 16), std(0x7a2a24), [0.42, 0.945, -1.62]);
  const pe = mesh(WS, new THREE.BoxGeometry(0.16, 0.05, 0.1), std(0xd8d2b0, { roughness: 0.8 }), [-0.42, 0.945, -1.7]); pe.rotation.y = 0.3;
  mesh(WS, new THREE.PlaneGeometry(0.14, 0.04), new THREE.MeshStandardMaterial({ map: labelTex(['P.E.'], { fg: '#7a2a24', w: 256, h: 64, font: 'bold 44px sans-serif' }), transparent: true }), [-0.42, 0.972, -1.7], { cast: false }).rotation.set(-Math.PI / 2, 0, 0.3);
  mesh(WS, new THREE.TorusGeometry(0.06, 0.012, 8, 20).rotateX(Math.PI / 2), std(0x222222), [-0.7, 0.935, -1.95]);
  const clip = mesh(WS, new THREE.BoxGeometry(0.25, 0.01, 0.34), std(0x8a6a48), [0.85, 0.93, -2.05]); clip.rotation.y = -0.2;
  mesh(WS, new THREE.PlaneGeometry(0.22, 0.3), new THREE.MeshStandardMaterial({ map: labelTex(['MOST SECRET', ['Rat, Explosive', 'bold 34px serif'], ['Station IX', 'italic 30px serif']], { bg: '#efe8d6', fg: '#222', w: 256, h: 320, font: 'bold 32px sans-serif' }) }), [0.85, 0.937, -2.05], { cast: false }).rotation.set(-Math.PI / 2, 0, -0.2);
  for (let i = 0; i < 6; i++) { const q = mulberry(60 + i); mesh(WS, new THREE.CylinderGeometry(0.05, 0.05, 0.16 + q() * 0.1, 14), new THREE.MeshPhysicalMaterial({ color: [0x7ab07a, 0xb08a5a, 0x8aa0c0][i % 3], roughness: 0.1, transmission: 0, metalness: 0, transparent: true, opacity: 0.8 }), [-1.4 + i * 0.12, 1.02, -2.2]); }
  // blueprint on the wall
  mesh(WS, new THREE.PlaneGeometry(1.5, 1.0), new THREE.MeshStandardMaterial({ map: blueprintTex(), roughness: 0.9 }), [0.2, 1.85, -3.48], { cast: false });
  // shelves with jars on the left
  for (const y of [1.2, 1.7, 2.2]) mesh(WS, new THREE.BoxGeometry(0.35, 0.04, 2.6), woodM, [-3.95, y, -1.2]);
  for (let i = 0; i < 14; i++) { const q = mulberry(80 + i); mesh(WS, new THREE.CylinderGeometry(0.07, 0.07, 0.2, 12), new THREE.MeshStandardMaterial({ color: [0x6a8a5a, 0x9a7a4a, 0x5a6a8a, 0xa0a090][i % 4], roughness: 0.25 }), [-3.95, [1.2, 1.7, 2.2][i % 3] + 0.12, -2.3 + q() * 2.2]); }
  // desk lamp (green shade) + a hanging bulb
  mesh(WS, new THREE.CylinderGeometry(0.09, 0.11, 0.03, 20), metal, [0.55, 0.935, -2.15]);
  const arm = mesh(WS, new THREE.CylinderGeometry(0.012, 0.012, 0.75, 8), metal, [0.45, 1.3, -2.05]); arm.rotation.z = 0.35;
  const shade = mesh(WS, new THREE.ConeGeometry(0.16, 0.18, 24, 1, true), std(0x2f5a3a, { side: THREE.DoubleSide, metalness: 0.3, roughness: 0.4 }), [0.24, 1.62, -1.9], { cast: false });
  shade.rotation.z = 0.5; noOcclude(shade);
  mesh(WS, new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshStandardMaterial({ color: 0x222, emissive: 0xffd9a0, emissiveIntensity: 3 }), [0.2, 1.56, -1.88], { cast: false });
  const lamp = new THREE.SpotLight(0xffcf96, 9, 6, 0.7, 0.6, 1.6); lamp.position.copy(ws(0.18, 1.55, -1.85)); lamp.target.position.copy(RAT0);
  lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.0006; scene.add(lamp, lamp.target);
  const bulb = new THREE.PointLight(0xffb870, 5, 9, 1.6); bulb.position.copy(ws(-1.2, 2.8, 0.2)); scene.add(bulb);
  mesh(WS, new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshStandardMaterial({ color: 0x222, emissive: 0xffc890, emissiveIntensity: 2.5 }), [-1.2, 2.8, 0.2], { cast: false });
  const moon = new THREE.PointLight(0x7a9ad8, 2.2, 7, 1.6); moon.position.copy(ws(3.6, 1.9, 0.4)); scene.add(moon);
  // the crate of rats (open), straw, the lid against it
  const wcrate = new THREE.Group(); wcrate.position.copy(WCRATE); scene.add(wcrate);
  for (const [w, h, d, x, y, z] of [[1.0, 0.04, 0.62, 0, 0.02, 0], [1.0, 0.6, 0.04, 0, 0.3, 0.31], [1.0, 0.6, 0.04, 0, 0.3, -0.31], [0.04, 0.6, 0.62, 0.5, 0.3, 0], [0.04, 0.6, 0.62, -0.5, 0.3, 0]]) mesh(wcrate, new THREE.BoxGeometry(w, h, d), crateM, [x, y, z]);
  mesh(wcrate, new THREE.BoxGeometry(0.96, 0.02, 0.58), std(0xc8a860, { roughness: 1 }), [0, 0.47, 0], { cast: false });
  const wl = mesh(wcrate, new THREE.PlaneGeometry(0.9, 0.3), new THREE.MeshStandardMaterial({ map: labelTex(['LABORATORY SUPPLIES', ['HANDLE WITH CARE', 'bold 36px sans-serif']], { fg: '#2a1a0a', stencil: true }), transparent: true }), [0, 0.32, 0.33], { cast: false }); noOcclude(wl);
  const wlid = mesh(wcrate, new THREE.BoxGeometry(1.0, 0.62, 0.03), crateM, [0.2, 0.31, 0.62]); wlid.rotation.x = -0.25;
  wlid.position.set(-0.75, 0.3, 0.1); wlid.rotation.set(0, 0.6, -0.25);
  const boffinStool = mesh(WS, new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16), darkWood, [2.0, 0.6, -0.6]); void boffinStool;
  for (let i = 0; i < 3; i++) mesh(WS, new THREE.CylinderGeometry(0.02, 0.02, 0.6, 6), darkWood, [2.0 + Math.cos(i * 2.1) * 0.15, 0.3, -0.6 + Math.sin(i * 2.1) * 0.15]);

  // ================================================================ B/C. the German war school (courtyard, lecture hall, boiler house)
  // ground + courtyard cobbles
  const grass = std(0x6a6a4a, { roughness: 1 });
  mesh(scene, new THREE.PlaneGeometry(800, 800).rotateX(-Math.PI / 2), grass, [0, -0.01, 0], { cast: false });
  mesh(scene, new THREE.PlaneGeometry(52, 44).rotateX(-Math.PI / 2), std(0xffffff, { map: rep(cobbleTex(), 30, 25), roughness: 0.9 }), [11, 0.005, 11], { cast: false });
  const stoneWall = std(0xffffff, { map: plasterTex('#c9c0ae', 11), roughness: 0.95 });
  const redBrick = std(0xffffff, { map: brickTex('#7a3e2e', '#8a8070', 13), roughness: 0.9 });
  const roofM = std(0x4a3a34, { roughness: 0.85 });
  // courtyard walls with a gate
  wallX(scene, -15, 8.6, 32.5, 2.8, stoneWall);
  wallX(scene, 13.2, 37, 32.5, 2.8, stoneWall);
  wallZ(scene, 5, 32.5, -15, 2.8, stoneWall);
  wallZ(scene, 5, 32.5, 37, 2.8, stoneWall);
  for (const x of [8.6, 13.2]) mesh(scene, new THREE.BoxGeometry(0.7, 3.6, 0.7), stoneWall, [x, 1.8, 32.5]);
  mesh(scene, new THREE.PlaneGeometry(4.0, 0.6), new THREE.MeshStandardMaterial({ map: labelTex(['KRIEGSSCHULE'], { bg: '#2a2a2a', fg: '#e8e0cc', w: 512, h: 80, font: 'bold 56px serif' }) }), [10.9, 3.3, 32.15], { cast: false }).rotation.y = Math.PI;
  mesh(scene, new THREE.BoxGeometry(5.3, 0.15, 0.2), metal, [10.9, 3.0, 32.5]);
  // distant town: blocks with roofs
  for (let i = 0; i < 26; i++) {
    const q = mulberry(300 + i); const a = q() * Math.PI * 2, d = 70 + q() * 120;
    const x = 11 + Math.cos(a) * d, z = 10 + Math.sin(a) * d, w = 8 + q() * 12, h = 6 + q() * 10;
    const b = mesh(scene, new THREE.BoxGeometry(w, h, 8 + q() * 8), std([0xbfb39c, 0xa89a84, 0x9a8a7a][i % 3], { roughness: 0.95 }), [x, h / 2, z], { cast: false });
    b.rotation.y = q() * 3; noOcclude(b);
    const rf = mesh(scene, new THREE.ConeGeometry(w * 0.75, 4, 4), roofM, [x, h + 2, z], { cast: false }); rf.rotation.y = b.rotation.y + Math.PI / 4; noOcclude(rf);
  }
  for (let i = 0; i < 60; i++) { const q = mulberry(500 + i); const a = q() * Math.PI * 2, d = 45 + q() * 60; noOcclude(mesh(scene, new THREE.IcosahedronGeometry(2 + q() * 2.5, 1), std(0x4a5a3a, { roughness: 1 }), [11 + Math.cos(a) * d, 2.5 + q() * 2, 10 + Math.sin(a) * d], { cast: false })); }

  // ---------------- lecture hall: x -12..12, z -9..5, interior height 5
  const hall = new THREE.Group(); hall.name = 'hall'; scene.add(hall);
  const hallPlaster = std(0xffffff, { map: plasterTex('#d9ceb2', 7), roughness: 0.95 });
  const WINDOWS = [-8, -4, 0, 4, 8].map((x) => [x - 1.0, x + 1.0, 0.95, 3.85]);
  wallX(hall, -12.3, 12.3, 5.15, 7.2, redBrick, [...WINDOWS.filter((w) => w[0] > -10), [-11.0, -9.4, 0, 2.8]]);
  wallX(hall, -12.3, 12.3, -9.15, 7.2, hallPlaster);
  wallZ(hall, -9.3, 5.3, -12.15, 7.2, hallPlaster);
  wallZ(hall, -9.3, 5.3, 12.15, 7.2, hallPlaster, [[-3.0, -1.0, 0, 2.6]]);
  mesh(hall, new THREE.PlaneGeometry(24, 14).rotateX(-Math.PI / 2), std(0xffffff, { map: woodTex('#6a4a2a', { planks: 30, seed: 12 }), roughness: 0.6 }), [0, 0.01, -2], { cast: false });
  mesh(hall, new THREE.BoxGeometry(24.6, 0.3, 14.6), hallPlaster, [0, 5.15, -2], { cast: false });
  mesh(hall, new THREE.BoxGeometry(25, 0.4, 15), roofM, [0, 7.3, -2]);
  // window frames (mullions) + sills
  for (const [a, b, c, d] of WINDOWS) {
    const cx = (a + b) / 2;
    for (const [w, h, x, y] of [[0.1, d - c, a, (c + d) / 2], [0.1, d - c, b, (c + d) / 2], [b - a, 0.1, cx, c], [b - a, 0.1, cx, d], [b - a, 0.06, cx, (c + d) / 2 + 0.6]]) mesh(hall, new THREE.BoxGeometry(w, h, 0.12), std(0xe8e0cc), [x, y, 5.15], { cast: false });
  }
  // wainscot
  mesh(hall, new THREE.BoxGeometry(24, 1.1, 0.05), darkWood, [0, 0.55, -8.97], { cast: false });
  // blackboard
  mesh(hall, new THREE.BoxGeometry(6.3, 2.3, 0.08), darkWood, [0, 2.1, -8.95]);
  mesh(hall, new THREE.PlaneGeometry(6.0, 2.0), new THREE.MeshStandardMaterial({ map: blackboardTex(), roughness: 0.9 }), [0, 2.1, -8.9], { cast: false });
  // the display: velvet pedestal, tray, placard, a hanging lamp
  mesh(hall, new THREE.BoxGeometry(0.8, 0.9, 0.6), std(0x6a1a1e, { roughness: 1 }), [0, 0.45, -3]);
  mesh(hall, new THREE.BoxGeometry(0.5, 0.015, 0.32), trayM, [0, 0.928, -3]);
  for (const [w, d, x, z] of [[0.5, 0.01, 0, -2.84], [0.5, 0.01, 0, -3.16], [0.01, 0.32, 0.25, -3], [0.01, 0.32, -0.25, -3]]) mesh(hall, new THREE.BoxGeometry(w, 0.03, d), trayM, [x, 0.945, z]);
  const plac = mesh(hall, new THREE.PlaneGeometry(0.36, 0.12), new THREE.MeshStandardMaterial({ map: labelTex(['SPRENGRATTE', ['britisch, 1942', 'italic 34px serif']], { bg: '#efe8d6', fg: '#222', w: 384, h: 128, font: 'bold 44px serif' }) }), [0, 0.75, -2.69], { cast: false });
  plac.rotation.x = -0.2;
  mesh(hall, new THREE.CylinderGeometry(0.008, 0.008, 2.8, 6), metal, [0, 3.6, -3], { cast: false });
  const hshade = mesh(hall, new THREE.ConeGeometry(0.3, 0.25, 24, 1, true), std(0x2f5a3a, { side: THREE.DoubleSide, metalness: 0.3, roughness: 0.4 }), [0, 2.2, -3], { cast: false }); noOcclude(hshade);
  mesh(hall, new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshStandardMaterial({ color: 0x222, emissive: 0xffd9a0, emissiveIntensity: 3 }), [0, 2.12, -3], { cast: false });
  const hlamp = new THREE.SpotLight(0xffcf96, 14, 7, 0.55, 0.6, 1.6); hlamp.position.set(0, 2.1, -3); hlamp.target.position.copy(RATD); hlamp.castShadow = true; hlamp.shadow.mapSize.set(1024, 1024); hlamp.shadow.bias = -0.0006; scene.add(hlamp, hlamp.target);
  for (const x of [-6, 6]) { const pl = new THREE.PointLight(0xffd0a0, 10, 14, 1.6); pl.position.set(x, 4.2, -2); scene.add(pl); mesh(hall, new THREE.SphereGeometry(0.25, 16, 10), new THREE.MeshStandardMaterial({ color: 0x222, emissive: 0xffe0b0, emissiveIntensity: 2 }), [x, 4.3, -2], { cast: false }); }
  // benches (rows) at the sides, a lectern
  for (const x of [-7.5, -5, 5, 7.5]) for (const z of [-5, -2.5, 0, 2.5]) mesh(hall, new THREE.BoxGeometry(1.8, 0.08, 0.5), woodM, [x, 0.75, z]);
  mesh(hall, new THREE.BoxGeometry(0.7, 1.15, 0.5), darkWood, [3.2, 0.58, -7.2]);

  // corridor hall -> boiler house (x 12..16 at z -3..-1)
  const corr = new THREE.Group(); scene.add(corr);
  wallX(corr, 12.3, 15.85, -3.2, 2.9, redBrick); wallX(corr, 12.3, 15.85, -0.8, 2.9, redBrick);
  mesh(corr, new THREE.BoxGeometry(3.6, 0.2, 2.8), roofM, [14.1, 3.0, -2]);
  mesh(corr, new THREE.PlaneGeometry(3.6, 2.4).rotateX(-Math.PI / 2), std(0xffffff, { map: concreteTex() }), [14.1, 0.012, -2], { cast: false });
  const corrL = new THREE.PointLight(0xffc890, 4, 5, 1.6); corrL.position.set(14, 2.5, -2); scene.add(corrL);

  // ---------------- boiler house: x 16..30, z -7..5, height 5.2
  const bh = new THREE.Group(); bh.name = 'boilerHouse'; scene.add(bh);
  const bhBrick = std(0xffffff, { map: brickTex('#6e3a2c', '#5a544c', 21), roughness: 0.95 });
  wallX(bh, 15.85, 30.15, 5.15, 6.2, bhBrick, [[18.5, 21.5, 0, 3.2], [24, 26, 3.2, 4.6], [27.4, 29.2, 3.2, 4.6]]);
  wallX(bh, 15.85, 30.15, -7.15, 6.2, bhBrick);
  wallZ(bh, -7.3, 5.3, 16.0, 6.2, bhBrick, [[-3.0, -1.0, 0, 2.6]]);
  wallZ(bh, -7.3, 5.3, 30.0, 6.2, bhBrick, [[-1.5, 0.5, 3.0, 4.4]]);
  mesh(bh, new THREE.PlaneGeometry(14, 12).rotateX(-Math.PI / 2), std(0xffffff, { map: rep(concreteTex(), 5, 4), roughness: 0.9 }), [23, 0.01, -1], { cast: false });
  mesh(bh, new THREE.BoxGeometry(14.6, 0.3, 12.6), std(0x3a3532), [23, 5.35, -1]);
  mesh(bh, new THREE.BoxGeometry(15, 0.4, 13), roofM, [23, 6.4, -1]);
  for (let x = 17; x <= 29; x += 2.4) mesh(bh, new THREE.BoxGeometry(0.2, 0.3, 12), metal, [x, 5.05, -1], { cast: false });
  // chimney
  mesh(scene, new THREE.CylinderGeometry(0.7, 1.0, 18, 20), bhBrick, [28.5, 9, -6.0]);
  // the boiler: riveted cylinder on a brick setting, furnace door on the front, gauge, pipes
  const boiler = new THREE.Group(); boiler.position.copy(BTOP); bh.add(boiler); boiler.name = 'boiler';
  const bodyM = std(0x2e2f30, { metalness: 0.65, roughness: 0.5 });
  const shell = new THREE.CylinderGeometry(1.5, 1.5, 6.2, 40); shell.rotateX(Math.PI / 2);
  const bshell = mesh(boiler, shell, bodyM, [0, 0, 0]); bshell.name = 'boilerShell';
  for (let z = -2.9; z <= 2.9; z += 1.16) mesh(boiler, new THREE.TorusGeometry(1.51, 0.035, 6, 48), metal, [0, 0, z]);
  const rivM = std(0x55575a, { metalness: 0.8, roughness: 0.35 });
  const RIV = [];
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; const rv = mesh(boiler, new THREE.SphereGeometry(0.035, 8, 6), rivM, [Math.cos(a) * 1.36, Math.sin(a) * 1.36, 3.12], { cast: false }); RIV.push({ m: rv, home: rv.position.clone(), dir: v3(Math.cos(a), Math.sin(a), 0.6).normalize(), q: mulberry(900 + i) }); }
  const face = mesh(boiler, new THREE.CircleGeometry(1.5, 40), std(0x262728, { metalness: 0.6, roughness: 0.55 }), [0, 0, 3.105]); face.name = 'boilerFace';
  mesh(bh, new THREE.BoxGeometry(3.4, 0.6, 6.4), redBrick, [26, 0.3, -2.5]);
  // furnace door (hinged on its left), glowing mouth behind it
  const mouth = mesh(bh, new THREE.CircleGeometry(0.33, 28), new THREE.MeshBasicMaterial({ color: 0xff7a2a, toneMapped: false }), [FURN.x, FURN.y, FURN.z + 0.005], { cast: false }); noOcclude(mouth);
  const doorPivot = new THREE.Group(); doorPivot.position.set(FURN.x - 0.36, FURN.y, FURN.z + 0.03); bh.add(doorPivot);
  const fdoor = mesh(doorPivot, new THREE.CylinderGeometry(0.36, 0.36, 0.05, 28).rotateX(Math.PI / 2), std(0x1e1e1e, { metalness: 0.7, roughness: 0.45 }), [0.36, 0, 0.02]);
  mesh(doorPivot, new THREE.BoxGeometry(0.22, 0.04, 0.04), brass, [0.55, 0, 0.07]);
  void fdoor;
  // pressure gauge
  const gauge = new THREE.Group(); gauge.position.set(FURN.x + 0.9, 2.45, BTOP.z + 3.17); bh.add(gauge);
  mesh(gauge, new THREE.CylinderGeometry(0.2, 0.2, 0.06, 28).rotateX(Math.PI / 2), brass, [0, 0, 0]);
  mesh(gauge, new THREE.CircleGeometry(0.17, 28), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g) => { g.fillStyle = '#f2ead6'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#222'; g.lineWidth = 6; for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.75 + i * 0.15); g.beginPath(); g.moveTo(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100); g.lineTo(128 + Math.cos(a) * 80, 128 + Math.sin(a) * 80); g.stroke(); } g.strokeStyle = '#c62828'; g.lineWidth = 16; g.beginPath(); g.arc(128, 128, 92, Math.PI * 1.95, Math.PI * 2.25); g.stroke(); g.fillStyle = '#222'; g.font = 'bold 28px sans-serif'; g.textAlign = 'center'; g.fillText('DRUCK', 128, 190); }), roughness: 0.4 }), [0, 0, 0.035], { cast: false });
  const needle = mesh(gauge, new THREE.BoxGeometry(0.012, 0.15, 0.01), std(0x111111), [0, 0, 0.045], { cast: false });
  needle.geometry.translate(0, 0.065, 0);
  // pipes
  const pipeM = std(0x4a4440, { metalness: 0.6, roughness: 0.5 });
  mesh(bh, new THREE.CylinderGeometry(0.12, 0.12, 2.0, 14), pipeM, [26, 4.2, -1.5]);
  mesh(bh, new THREE.CylinderGeometry(0.12, 0.12, 10, 14).rotateZ(Math.PI / 2), pipeM, [22, 5.0, -1.5]);
  mesh(bh, new THREE.CylinderGeometry(0.1, 0.1, 4.6, 14), pipeM, [17.2, 2.7, -4.0]);
  const valve = mesh(bh, new THREE.TorusGeometry(0.18, 0.03, 8, 20), std(0xa02a24, { metalness: 0.4 }), [26.0, 3.55, -1.5], { cast: false }); valve.rotation.x = Math.PI / 2;
  // coal pile (instanced lumps over a dark cone) + a coal bin wall, a shovel
  const coalM = std(0xffffff, { map: coalTex(), roughness: 0.55, metalness: 0.1 });
  mesh(bh, new THREE.ConeGeometry(1.9, 1.15, 28, 1), coalM, [COAL.x, 0.57, COAL.z]);
  const lumpG = new THREE.DodecahedronGeometry(0.09, 0);
  const lumps = new THREE.InstancedMesh(lumpG, std(0x1a1918, { roughness: 0.4, metalness: 0.15 }), 520);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion();
  for (let i = 0; i < 520; i++) {
    const q = mulberry(700 + i); const a = q() * Math.PI * 2, rr = Math.sqrt(q()) * 2.1;
    const h = Math.max(0.03, 1.15 * (1 - rr / 1.9));
    q4.setFromEuler(new THREE.Euler(q() * 3, q() * 3, q() * 3)); const s = 0.6 + q() * 1.1;
    m4.compose(v3(COAL.x + Math.cos(a) * rr, h, COAL.z + Math.sin(a) * rr), q4, v3(s, s * 0.8, s)); lumps.setMatrixAt(i, m4);
  }
  lumps.castShadow = true; lumps.receiveShadow = true; bh.add(lumps);
  wallZ(bh, -4.2, 0.5, 19.2, 1.1, std(0xffffff, { map: brickTex('#5a4a40', '#4a4440', 31) }), [], 0.25);
  // bulbs + furnace light
  for (const [x, z] of [[20.5, 1.5], [24.5, -3.5]]) { const pl = new THREE.PointLight(0xffc080, 16, 12, 1.5); pl.position.set(x, 4.3, z); scene.add(pl); mesh(bh, new THREE.SphereGeometry(0.08, 12, 8), new THREE.MeshStandardMaterial({ color: 0x222, emissive: 0xffc890, emissiveIntensity: 2.5 }), [x, 4.4, z], { cast: false }); mesh(bh, new THREE.CylinderGeometry(0.006, 0.006, 0.8, 6), metal, [x, 4.85, z], { cast: false }); }
  const furnL = new THREE.PointLight(0xff7a2a, 12, 10, 1.4); furnL.position.set(FURN.x, FURN.y, FURN.z + 0.7); scene.add(furnL);
  // shovel prop + crowbar
  const shovel = new THREE.Group(); scene.add(shovel);
  mesh(shovel, new THREE.CylinderGeometry(0.02, 0.02, 1.0, 8), darkWood, [0, 0.5, 0]);
  const blade = mesh(shovel, new THREE.BoxGeometry(0.26, 0.02, 0.3), metal, [0, 1.02, 0.12]); blade.rotation.x = -0.25;
  const crowbar = mesh(scene, new THREE.CylinderGeometry(0.015, 0.015, 0.8, 8), std(0x8a1a1a, { metalness: 0.6 }), [0, 0, 0]);

  // ---------------- courtyard props: hand cart + crate (+ lid), barrels, a lamp post
  const cart = new THREE.Group(); scene.add(cart); cart.name = 'cart';
  mesh(cart, new THREE.BoxGeometry(1.4, 0.08, 1.0), woodM, [0, 0.58, 0]);
  for (const sd of [-1, 1]) { const wh = mesh(cart, new THREE.TorusGeometry(0.3, 0.05, 8, 20), darkWood, [0, 0.32, sd * 0.56]); wh.name = 'wheel'; }
  for (const sd of [-1, 1]) { const hd = mesh(cart, new THREE.BoxGeometry(1.2, 0.05, 0.05), woodM, [-1.1, 0.75, sd * 0.4]); hd.rotation.z = -0.3; }
  const crate = new THREE.Group(); cart.add(crate); crate.position.set(0, 0.62, 0); crate.name = 'crate';
  for (const [w, h, d, x, y, z] of [[1.0, 0.04, 0.7, 0, 0.02, 0], [1.0, 0.56, 0.04, 0, 0.3, 0.35], [1.0, 0.56, 0.04, 0, 0.3, -0.35], [0.04, 0.56, 0.7, 0.5, 0.3, 0], [0.04, 0.56, 0.7, -0.5, 0.3, 0]]) mesh(crate, new THREE.BoxGeometry(w, h, d), crateM, [x, y, z]);
  mesh(crate, new THREE.BoxGeometry(0.96, 0.02, 0.66), std(0xc8a860, { roughness: 1 }), [0, 0.42, 0], { cast: false });
  for (const [sd, rz] of [[1, 0], [-1, Math.PI]]) { const lb = mesh(crate, new THREE.PlaneGeometry(0.9, 0.3), wl.material, [0, 0.32, sd * 0.375], { cast: false }); lb.rotation.y = rz; noOcclude(lb); }
  const lidPivot = new THREE.Group(); crate.add(lidPivot); lidPivot.position.set(-0.5, 0.6, 0);
  mesh(lidPivot, new THREE.BoxGeometry(1.02, 0.04, 0.72), crateM, [0.51, 0, 0]);
  for (const [x, z] of [[15, 9], [15.7, 9.5], [-12, 28]]) mesh(scene, new THREE.CylinderGeometry(0.3, 0.3, 0.9, 16), std(0x5d6638, { metalness: 0.4, roughness: 0.6 }), [x, 0.45, z]);
  mesh(scene, new THREE.CylinderGeometry(0.06, 0.08, 4.2, 10), metal, [-2, 2.1, 14]);
  mesh(scene, new THREE.SphereGeometry(0.22, 14, 10), new THREE.MeshStandardMaterial({ color: 0x333, emissive: 0xfff0c0, emissiveIntensity: 0.6 }), [-2, 4.3, 14], { cast: false });

  // ---------------- fire / steam / blast
  const smoke = makeSmoke(260); scene.add(smoke.pts);                 // steam
  const PUFF = makeSmoke(160, true); PUFF.mat.blending = THREE.NormalBlending; scene.add(PUFF.pts);
  const puffs = Array.from({ length: 160 }, (_, i) => { const q = mulberry(4000 + i); const th = q() * 6.283, ph = Math.acos(1 - q() * 1.7); return { dir: v3(Math.sin(ph) * Math.cos(th), Math.cos(ph) * 0.7 + 0.15, Math.sin(ph) * Math.sin(th) * 0.6 + 0.45), r: 0.4 + q() * 0.8, sz: 1.6 + q() * 2.4, d: q() * 0.15 }; });
  const blastL = new THREE.PointLight(0xffa050, 0, 30, 1.2); blastL.position.copy(BTOP).add(v3(0, 0.5, 3.6)); scene.add(blastL);

  // ---------------- puppets + rats
  const BOFF = makePerson('boffin', 5), STK = makePerson('stoker', 9), OFF = makePerson('officer', 13), SOL = makePerson('soldier', 17), SOL2 = makePerson('soldier', 23);
  const CAD = [makePerson('cadet', 29), makePerson('cadet', 31), makePerson('cadet', 37)];
  for (const p of [BOFF, STK, OFF, SOL, SOL2, ...CAD]) scene.add(p.root);
  const HERO = makeHeroRat(0.34), LIVE = makeHeroRat(0.26);
  scene.add(HERO.mesh, LIVE.mesh);
  const WRATS = makeRatCloud(40), CRATS = makeRatCloud(50), SCURRY = makeRatCloud(10);
  for (const c of [WRATS, CRATS, SCURRY]) scene.add(c.pts);

  const SPEAK = { boffin: ['boff'], officer: ['off1', 'off2'] };
  function talk(who, t) {
    for (const k of SPEAK[who] || []) {
      const s = EVENTS.vo[k], L = LINES[k];
      if (s != null && t >= s && t < s + L.duration && L.env) return L.env[Math.min(L.env.length - 1, Math.floor((t - s) * 60))];
    }
    return 0;
  }
  const vo = (k) => EVENTS.vo[k];

  // ---------------------------------------------------------------- moving things as functions of t
  const cartAt = (t) => runPos(CART0, CR, J2, 25.7, t, 0.8);
  const offPos = (t) => (t < 34.3 ? runPos(O0, O1, 25.4, 27.4, t) : runPos(O1, v3(-10, 0, 6.2), 34.3, 36.2, t));
  const stkPos = (t) => runPos(S0, S1, 14.9, 15.9, t);
  // hero rat path (t): workshop tray -> flicked into the crate; (plan) dropped onto the coal -> shovel -> furnace;
  // (reality) top of the courtyard crate -> lifted by the officer -> display tray
  const flickA = RAT0.clone(), flickB = WCRATE.clone().add(v3(0.1, 0.52, 0.05));
  const dropA = RCOAL.clone().add(v3(-0.1, 2.6, 0.2));
  let shovelTip = v3();

  // ---------------------------------------------------------------- camera keys [t, pos, look, fov]
  const R0 = RAT0.clone(), RD = RATD.clone();
  const BH = BOF.clone().add(v3(0.0, 1.66, 0)); // boffin head (approx)
  const oHead = O1.clone().add(v3(0, 1.66, 0));
  const KEYS = [
    // ---- A. workshop
    [0.0, R0.clone().add(v3(0.05, 0.16, 0.8)), R0.clone().add(v3(0, 0.06, 0)), 38],
    [1.2, R0.clone().add(v3(0.12, 0.26, 1.05)), R0.clone().add(v3(0, 0.07, 0)), 40],
    [2.5, R0.clone().add(v3(0.35, 0.55, 1.7)), R0.clone().add(v3(0.1, 0.12, 0)), 44],
    [3.35, ws(0.05, 1.45, 1.1), BH.clone().add(v3(-0.25, -0.15, 0)), 44],
    [4.3, ws(0.3, 1.5, 0.95), BH.clone().add(v3(0, -0.2, 0)), 44],
    [6.2, ws(0.5, 1.58, 0.6), BH.clone().add(v3(0, -0.1, 0)), 42],
    [7.05, R0.clone().add(v3(0.25, 0.55, 0.95)), R0.clone().add(v3(0, 0.05, 0)), 42],
    [8.3, R0.clone().add(v3(0.06, 0.42, 0.72)), R0.clone().add(v3(0, 0.04, 0)), 38],
    [10.4, R0.clone().add(v3(-0.1, 0.36, 0.66)), R0.clone().add(v3(0, 0.05, 0)), 36],
    [11.3, R0.clone().add(v3(-0.25, 0.6, 1.0)), R0.clone().add(v3(-0.4, 0.1, 0.1)), 42],
    [12.05, WCRATE.clone().add(v3(0.35, 1.35, 0.9)), WCRATE.clone().add(v3(0.05, 0.45, 0)), 46],
    [J1 - 0.01, WCRATE.clone().add(v3(0.12, 0.72, 0.18)), WCRATE.clone().add(v3(0.08, 0.3, -0.05)), 50],
    // ---- B. the plan: a German boiler room
    [J1 + 0.01, RCOAL.clone().add(v3(-0.4, 0.3, 0.7)), RCOAL.clone().add(v3(0.05, 0.9, -0.3)), 50],
    [13.55, RCOAL.clone().add(v3(-0.15, 0.5, 1.25)), RCOAL.clone().add(v3(0, 0.6, 0)), 46],
    [14.35, RCOAL.clone().add(v3(0.1, 0.35, 1.05)), RCOAL.clone().add(v3(0, 0.08, 0)), 40],
    [15.6, v3(21.2, 1.45, 3.4), v3(22.9, 0.9, 0.0), 46],
    [16.6, v3(21.8, 1.5, 2.6), v3(23.0, 1.2, 0.3), 44],
    [17.4, v3(22.5, 1.78, 1.75), S1.clone().add(v3(0, 1.72, 0)), 40],
    [18.25, v3(22.9, 1.35, 2.55), v3(23.6, 0.95, 0.4), 46],
    [19.15, v3(25.2, 1.25, 2.1), FURN.clone(), 44],
    [19.9, v3(24.8, 1.6, 3.3), v3(25.9, 1.3, 0.5), 46],
    [21.0, v3(22.7, 2.2, 4.3), v3(25.8, 1.9, -0.6), 52],
    [J2 - 0.01, v3(22.3, 2.4, 4.75), v3(25.9, 2.0, -0.8), 56],
    // ---- C. what really happened: the war-school courtyard
    [J2 + 0.01, v3(16, 26, 50), v3(9, 3, 25), 52],
    [23.6, v3(14.5, 14, 40), v3(9.5, 1.0, 27.5), 50],
    [25.0, v3(10.5, 4.2, 26.5), (t) => cartAt(t).add(v3(0, 1.0, 0)), 48],
    [26.3, v3(8.6, 2.3, 22.0), CR.clone().add(v3(-0.4, 1.0, 0)), 46],
    [27.6, v3(5.6, 2.0, 22.2), v3(5.4, 1.25, 17.4), 46],
    [28.9, v3(4.9, 1.95, 20.6), v3(5.6, 1.15, 17.3), 44],
    [29.9, v3(3.7, 1.72, 19.75), oHead.clone().add(v3(0.25, -0.12, 0)), 42],
    [31.4, v3(3.85, 1.72, 19.35), oHead.clone().add(v3(0.25, -0.1, 0)), 40],
    [32.6, CR.clone().add(v3(0.6, 2.9, 2.0)), CR.clone().add(v3(0, 0.9, 0)), 44],
    [33.6, CR.clone().add(v3(0.2, 3.6, 3.0)), CR.clone().add(v3(-0.5, 1.0, 0)), 46],
    [34.6, v3(1.5, 3.4, 15.5), v3(-2.0, 1.6, 9.0), 50],
    [35.6, v3(0.2, 2.5, 9.0), v3(0, 2.3, 5.0), 50],
    // through the middle window into the lecture hall
    [36.45, v3(0.0, 2.25, 5.0), v3(0, 1.4, -3), 50],
    [37.4, v3(0.35, 1.75, 0.4), RD.clone().add(v3(0, 0.25, 0)), 46],
    [38.15, v3(0.75, 1.45, -1.55), RD.clone().add(v3(0, 0.08, 0)), 42],
    [38.8, v3(1.6, 1.55, -1.8), v3(4.0, 1.5, -4.4), 47],
    // through the side door and corridor into the boiler house
    [39.55, v3(4.8, 1.7, -2.0), v3(12, 1.6, -2.0), 52],
    [40.0, v3(11.6, 1.7, -2.0), v3(16, 1.6, -2.0), 54],
    [40.45, v3(16.6, 1.7, -1.9), v3(20.5, 1.2, -0.4), 54],
    [41.2, v3(18.2, 1.75, 2.4), v3(20.0, 1.5, 0.3), 48],
    [42.6, v3(18.4, 1.75, 2.75), v3(19.9, 1.6, 0.55), 44],
    [43.5, v3(20.6, 1.1, 3.0), v3(22.6, 0.7, 0.6), 46],
    [44.6, v3(22.8, 0.62, 2.6), v3(24.0, 0.45, 0.9), 44],
    [45.9, v3(23.2, 0.55, 2.2), v3(24.6, 0.32, 1.0), 40],
    [46.6, v3(22.0, 1.1, 2.3), v3(21.5, 0.9, -1.5), 46],
    // back out, up the corridor, to the display
    [47.2, v3(20.5, 1.7, 1.2), v3(16.2, 1.7, -2.0), 54],
    [47.95, v3(16.2, 1.7, -2.0), v3(11, 1.6, -2.0), 56],
    [48.7, v3(11.0, 1.7, -2.0), v3(4, 1.4, -2.6), 54],
    [49.8, v3(4.2, 1.55, -1.6), RD.clone().add(v3(0, 0.3, 0)), 48],
    [51.3, v3(1.4, 1.35, -1.1), RD.clone().add(v3(0, 0.15, 0)), 44],
    [52.8, RD.clone().add(v3(0.3, 0.42, 1.3)), RD.clone().add(v3(0, 0.08, 0)), 40],
    [EVENTS.scene_end, RD.clone().add(v3(0.05, 0.16, 0.8)), RD.clone().add(v3(0, 0.06, 0)), 38],
  ];
  const val = (x, t) => (typeof x === 'function' ? x(t) : x);
  function segKeys(t) {
    let lo = -1, hi = 1e9;
    for (const j of JOINS) { if (t < j.t) hi = Math.min(hi, j.t); else lo = Math.max(lo, j.t); }
    return KEYS.filter((k) => k[0] >= lo && k[0] < hi);
  }
  function camRaw(t) {
    const ev = segKeys(t).map((k) => { const p = val(k[1], t), l = val(k[2], t); return [k[0], [p.x, p.y, p.z], [l.x, l.y, l.z], [k[3], 0, 0]]; });
    return { pos: herm(ev, t, 1), look: herm(ev, t, 2), fov: herm(ev, t, 3).x };
  }
  function herm(keys, t, idx) {
    const n = keys.length, V3 = (a) => v3(a[0], a[1], a[2]);
    if (t <= keys[0][0]) return V3(keys[0][idx]);
    if (t >= keys[n - 1][0]) return V3(keys[n - 1][idx]);
    let i = 0;
    while (keys[i + 1][0] < t) i++;
    const seg = (j) => V3(keys[j + 1][idx]).sub(V3(keys[j][idx])).divideScalar(keys[j + 1][0] - keys[j][0]);
    const tan = (j) => {
      if (j === 0 || j === n - 1) return v3();
      const a = seg(j - 1), b = seg(j);
      const m = V3(keys[j + 1][idx]).sub(V3(keys[j - 1][idx])).divideScalar(keys[j + 1][0] - keys[j - 1][0]);
      const lim = 1.6 * Math.min(a.length(), b.length());
      if (a.dot(b) <= 0) return v3();
      return m.length() > lim ? m.setLength(lim) : m;
    };
    const t0 = keys[i][0], t1 = keys[i + 1][0], dt = t1 - t0;
    const p0 = V3(keys[i][idx]), p1 = V3(keys[i + 1][idx]);
    const m0 = tan(i).multiplyScalar(dt), m1 = tan(i + 1).multiplyScalar(dt);
    const u = (t - t0) / dt, u2 = u * u, u3 = u2 * u;
    return p0.multiplyScalar(2 * u3 - 3 * u2 + 1).add(m0.multiplyScalar(u3 - 2 * u2 + u)).add(p1.multiplyScalar(-2 * u3 + 3 * u2)).add(m1.multiplyScalar(u3 - u2));
  }

  // ---------------------------------------------------------------- rats in crates / scurrying
  const wr = Array.from({ length: 40 }, (_, i) => { const q = mulberry(1100 + i); return { p: WCRATE.clone().add(v3((q() - 0.5) * 0.82, 0.49 + q() * 0.05, (q() - 0.5) * 0.46)), f: [0, 1, 2, 3, 4, 5, 14, 15][Math.floor(q() * 8)] }; });
  const cr = Array.from({ length: 50 }, (_, i) => { const q = mulberry(1300 + i); return { off: v3((q() - 0.5) * 0.84, 0.47 + q() * 0.06, (q() - 0.5) * 0.54), f: [0, 1, 2, 3, 4, 5, 14, 15][Math.floor(q() * 8)] }; });
  const sc = Array.from({ length: 10 }, (_, i) => { const q = mulberry(1500 + i); return { a: v3(18.5 + q() * 9, 0.0, -5 + q() * 8), b: v3(18.5 + q() * 9, 0.0, -5 + q() * 8), t0: 41 + q() * 5, dur: 1.2 + q() * 1.4, ph: q() * 5 }; });

  // ---------------------------------------------------------------- update
  const tint = new THREE.Color();
  const W1 = new THREE.Color(1.0, 0.92, 0.82), WB = new THREE.Color(1.0, 0.86, 0.72), WC = new THREE.Color(0.95, 0.95, 0.97), WH = new THREE.Color(1.0, 0.95, 0.88);
  function update(t, cam) {
    const inWS = t < J1, inPlan = t >= J1 && t < J2;
    const camP = cam.position;
    const inBoiler = camP.x > 16 && camP.x < 30 && camP.z < 5.2 && camP.z > -7.2 && camP.y < 5.2;
    const inHall = camP.x > -12 && camP.x < 16 && camP.z < 5.1 && camP.z > -9 && camP.y < 5;
    // sun shadow focus
    const focus = cam.position.clone().add(cam.getWorldDirection(v3()).multiplyScalar(8));
    sun.position.copy(focus).add(SUN.clone().multiplyScalar(80)); sun.target.position.copy(focus);
    const span = cam.position.y > 10 ? 45 : 16;
    const s2 = sun.shadow.camera; s2.left = -span; s2.right = span; s2.top = span; s2.bottom = -span; s2.near = 1; s2.far = 220; s2.updateProjectionMatrix();
    scene.environmentIntensity = inWS ? 0.06 : inBoiler ? 0.28 : inHall ? 0.3 : 0.55;
    hemi.intensity = inWS ? 0.06 : inBoiler ? 0.3 : inHall ? 0.3 : 0.6;
    sun.intensity = inWS ? 0 : 2.4;
    const pTint = inWS ? W1 : inBoiler ? WB : inHall ? WH : WC;

    // ---- the boiler: pressure, shaking, blast (only in the plan)
    const press = inPlan ? smooth(ramp(t, 19.5, BOOM)) : 0.15 + 0.03 * Math.sin(t * 2);
    needle.rotation.z = -lerp(-2.1, 2.3, press) + (press > 0.85 ? Math.sin(t * 60) * 0.08 : 0);
    const shakeA = inPlan ? smooth(ramp(t, 20.2, BOOM)) : 0;
    boiler.position.copy(BTOP).add(v3(Math.sin(t * 53) * 0.02 * shakeA, Math.sin(t * 61) * 0.015 * shakeA, 0));
    const bulge = inPlan ? smooth(ramp(t, 21.3, BOOM + 0.1)) : 0;
    bshell.scale.set(1 + bulge * 0.12, 1 + bulge * 0.12, 1);
    RIV.forEach((R, i) => {
      const pop = 20.7 + i * 0.04;
      if (inPlan && t > pop) { const u = t - pop; R.m.position.copy(R.home).add(R.dir.clone().multiplyScalar(u * 6)).add(v3(0, -0.5 * G * u * u, 0)); }
      else R.m.position.copy(R.home);
    });
    const doorOpen = inPlan ? smooth(ramp(t, 18.15, 18.45)) * (1 - smooth(ramp(t, 19.15, 19.45))) : 0;
    doorPivot.rotation.y = -doorOpen * 1.9;
    const flare = inPlan && t > 18.95 ? Math.exp(-(t - 18.95) * 2.5) : 0;
    furnL.intensity = (inPlan || inBoiler ? 10 : 6) + 6 * Math.sin(t * 13) * 0.3 + flare * 40 + shakeA * 10;
    mouth.material.color.setRGB(1.0, 0.45 + 0.1 * Math.sin(t * 9) + flare * 0.4, 0.15);
    // steam leaks (plan, before the blast) and the blast itself
    const sp = smoke.geo.attributes;
    for (let i = 0; i < smoke.n; i++) {
      const q = mulberry(3000 + i);
      const born = 20.2 + q() * 1.5, life = 0.8 + q() * 0.8, u = (t - born) / life;
      if (!inPlan || u < 0 || u > 1) { sp.size.setX(i, 0); continue; }
      const src = [v3(26, 3.55, -1.5), v3(24.6, 2.6, BTOP.z + 3.1), v3(27.4, 1.8, BTOP.z + 3.1), v3(26, 3.2, -4)][i % 4];
      const p = src.clone().add(v3((q() - 0.5) * u * 1.5, u * 1.8, (q() - 0.3) * u * 1.6));
      sp.position.setXYZ(i, p.x, p.y, p.z); sp.size.setX(i, 0.3 + u * 1.4); sp.alpha.setX(i, Math.sin(u * Math.PI) * 0.6); sp.color.setXYZ(i, 0.92, 0.92, 0.94);
    }
    for (const a of ['position', 'size', 'alpha', 'color']) sp[a].needsUpdate = true;
    const scale = 1920 / 2 / Math.tan((cam.fov * Math.PI) / 360);
    smoke.mat.uniforms.scale.value = scale; PUFF.mat.uniforms.scale.value = scale;
    const pa = PUFF.geo.attributes;
    puffs.forEach((P, i) => {
      const fb = t - BOOM - P.d;
      if (!inPlan || fb < 0) { pa.size.setX(i, 0); return; }
      const R = 5 * P.r * (1 - Math.exp(-fb * 5));
      const p = BTOP.clone().add(v3(0, 0, 2.6)).add(P.dir.clone().multiplyScalar(R));
      pa.position.setXYZ(i, p.x, p.y, p.z);
      pa.size.setX(i, P.sz * (0.5 + fb * 3));
      const heat = Math.max(0, 1 - fb / 0.5);
      const c = heat > 0.6 ? [2.2, 1.9, 1.3] : [lerp(0.9, 2.0, heat), lerp(0.85, 1.0, heat), lerp(0.8, 0.3, heat)];
      pa.color.setXYZ(i, c[0], c[1], c[2]);
      pa.alpha.setX(i, Math.min(1, fb * 10) * 0.95);
    });
    for (const k of ['position', 'size', 'color', 'alpha']) pa[k].needsUpdate = true;
    blastL.intensity = inPlan && t > BOOM ? 400 * Math.min(1, (t - BOOM) * 8) : 0;

    // ---- puppets
    // boffin (workshop)
    BOFF.update(t, cam.position, {
      visible: inWS, pos: BOF, yaw: t < 3.5 || (t > 6.7 && t < 11.0) ? Math.atan2(RAT0.x - BOF.x, RAT0.z - BOF.z) : Math.atan2(cam.position.x - BOF.x, cam.position.z - BOF.z) * 0 + 0.3,
      expr: exprAt([[0, 'deadpan'], [3.4, 'proud'], [5.2, 'smug'], [6.8, 'sly'], [9.5, 'deadpan'], [11.0, 'happy']], t),
      pose: poseAt([[0, 'sew'], [3.4, 'hips'], [4.6, 'present'], [6.8, 'sew'], [10.9, 'toss'], [11.6, 'stand']], t),
      talk: talk('boffin', t), glint: smooth(ramp(t, 4.4, 4.7)) * (1 - smooth(ramp(t, 5.2, 5.6))), tint: W1,
    });
    // stoker (the plan; and in reality, unharmed, at the end)
    const stkPlan = inPlan;
    const sp2 = stkPlan ? stkPos(t) : v3(25.3, 0, 2.6);
    const walking = stkPlan && t > 14.9 && t < 15.9;
    STK.update(t, cam.position, {
      visible: stkPlan || (t > 42.5 && t < 47.0), pos: sp2,
      yaw: stkPlan ? (t < 15.9 ? Math.atan2(S1.x - S0.x, S1.z - S0.z) : t < 16.8 ? Math.atan2(RCOAL.x - S1.x, RCOAL.z - S1.z) : t < 17.9 ? Math.atan2(cam.position.x - S1.x, cam.position.z - S1.z) : t < 18.45 ? Math.atan2(RCOAL.x - S1.x, RCOAL.z - S1.z) : Math.atan2(FURN.x - S1.x, FURN.z - S1.z)) : -2.4,
      expr: exprAt(stkPlan ? [[0, 'neutral'], [15.9, 'doubt'], [16.8, 'deadpan'], [17.9, 'happy'], [20.0, 'doubt'], [20.9, 'shock'], [21.4, 'fear']] : [[0, 'deadpan']], t),
      pose: poseAt(stkPlan ? [[0, 'stand'], [15.9, 'fold'], [16.8, 'shrug'], [17.9, 'shovel'], [18.5, 'toss'], [19.2, 'stand'], [20.9, 'panic']] : [[0, 'fold']], t),
      walk: walking ? { phase: (t - 14.9) * 10, amt: 0.9 } : { phase: 0, amt: 0 },
      crouch: stkPlan ? smooth(ramp(t, 15.95, 16.2)) * (1 - smooth(ramp(t, 16.6, 16.85))) * 0.5 + smooth(ramp(t, 17.95, 18.2)) * (1 - smooth(ramp(t, 18.35, 18.55))) * 0.6 : 0,
      tint: WB,
    });
    // shovel in the stoker's hand
    shovel.visible = stkPlan || (t > 42.5 && t < 47.0);
    if (shovel.visible && STK.anchors) {
      const h = STK.world(STK.anchors.hand[0], STK.anchors.hand[1]);
      const ang = stkPlan && t > 17.9 && t < 19.2 ? lerp(-1.2, 0.4, smooth(ramp(t, 18.45, 18.75))) : 0.15;
      shovel.position.copy(h).add(v3(0, -0.85, 0));
      shovel.rotation.set(ang, Math.atan2(FURN.x - h.x, FURN.z - h.z), 0);
      shovel.updateMatrixWorld(true);
      shovelTip = shovel.localToWorld(v3(0, 1.05, 0.12));
    }
    // officer
    const oP = t < 34.3 ? offPos(t) : t < 37.0 ? offPos(t) : t < 40.6 ? v3(2.3, 0, -6.6) : v3(19.6, 0, 0.7);
    const oRun = (t > 34.3 && t < 36.2);
    OFF.update(t, cam.position, {
      visible: t > J2, pos: oP,
      yaw: t < 27.4 ? Math.atan2(O1.x - O0.x, O1.z - O0.z) : t < 34.3 ? Math.atan2(CR.x - O1.x, CR.z - O1.z) : t < 37 ? Math.atan2(-15 - O1.x, 6 - O1.z) : t < 40.6 ? -0.6 : 2.4,
      expr: exprAt([[0, 'proud'], [27.6, 'doubt'], [28.9, 'shock'], [31.6, 'fear'], [34.3, 'fear'], [37.0, 'rage'], [41.2, 'fear'], [42.5, 'rage']], t),
      pose: poseAt([[0, 'stand'], [27.6, 'fold'], [28.9, 'lift'], [31.7, 'panic'], [37.0, 'point'], [41.2, 'panic'], [42.4, 'point']], t),
      talk: talk('officer', t), walk: (t > 25.4 && t < 27.4) ? { phase: (t - 25.4) * 9, amt: 0.8 } : oRun ? { phase: (t - 34.3) * 15, amt: 1.2 } : { phase: 0, amt: 0 },
      pant: oRun, leanAdd: oRun ? 12 : 0, tint: t < 36.4 ? WC : t < 40.6 ? WH : WB,
    });
    // soldier 1: pushes the cart, pries the lid, runs; later crawls in the boiler room with a torch
    const cP = cartAt(t);
    const pushing = t > J2 && t < 25.8;
    const sP = pushing ? cP.clone().add(v3(0.35, 0, 1.35)) : t < 34.4 ? SOLX : t < 40.6 ? runPos(SOLX, v3(-10, 0, 6.4), 34.4, 36.4, t) : v3(23.5, 0, 1.1);
    SOL.update(t, cam.position, {
      visible: t > J2, pos: sP,
      yaw: pushing ? Math.atan2(CR.x - CART0.x, CR.z - CART0.z) : t < 34.4 ? Math.atan2(CR.x - SOLX.x, CR.z - SOLX.z) : t < 40.6 ? -2.0 : 2.0,
      expr: exprAt([[0, 'neutral'], [28.9, 'shock'], [34.4, 'fear'], [40.6, 'doubt'], [45.0, 'shock']], t),
      pose: poseAt([[0, 'present'], [26.0, 'stand'], [27.9, 'fists'], [28.9, 'stand'], [34.4, 'panic'], [40.6, 'torch']], t),
      walk: pushing ? { phase: t * 9, amt: 0.8 } : t > 34.4 && t < 36.4 ? { phase: t * 15, amt: 1.2 } : { phase: 0, amt: 0 },
      crouch: t > 40.6 ? 0.85 : 0, torch: t > 40.6, tint: t > 40.6 ? WB : WC,
    });
    crowbar.visible = t > 27.6 && t < 29.2;
    if (crowbar.visible && SOL.anchors) { const h = SOL.world(SOL.anchors.hand[0], SOL.anchors.hand[1]); crowbar.position.copy(h); crowbar.rotation.set(0, 0, 0.9 - smooth(ramp(t, 28.2, 28.6)) * 0.8); }
    // soldier 2: searches the coal with a torch, holds up a live rat
    SOL2.update(t, cam.position, {
      visible: t > 40.0 && t < 47.0, pos: v3(21.0, 0, 0.55), yaw: t < 42.6 ? -2.2 : 2.6,
      expr: exprAt([[0, 'doubt'], [42.6, 'happy'], [43.4, 'shock']], t),
      pose: poseAt([[0, 'torch'], [42.5, 'lift'], [43.6, 'torch']], t),
      torch: t < 42.5 || t > 43.6, crouch: t < 42.5 ? 0.45 : 0, tint: WB,
    });
    // cadets around the display
    CAD.forEach((c, i) => c.update(t, cam.position, {
      visible: t > 35.5 && t < 39.5, pos: [v3(-0.75, 0, -4.1), v3(0.8, 0, -4.3), v3(-1.2, 0, -2.6)][i],
      yaw: Math.atan2(RATD.x - [-0.75, 0.8, -1.2][i], RATD.z - [-4.1, -4.3, -2.6][i]),
      expr: exprAt([[0, ['shock', 'fear', 'doubt'][i]], [48.5, ['doubt', 'shock', 'fear'][i]]], t),
      pose: poseAt([[0, ['stand', 'panic', 'fold'][i]]], t), tint: WH,
    }));
    // boffin's crate rats (workshop) and the courtyard crate
    wr.forEach((b, i) => WRATS.set(i, b.p, b.f, inWS ? 0.24 : 0)); WRATS.commit(cam, 1920);
    cart.position.copy(cP); cart.rotation.y = Math.atan2(CR.x - CART0.x, CR.z - CART0.z) + Math.PI / 2;
    cart.visible = t > J2;
    cart.children.filter((o) => o.name === 'wheel').forEach((w) => { w.rotation.z = -cP.distanceTo(CART0) / 0.3; });
    const lidT = smooth(ramp(t, 28.25, 28.7));
    lidPivot.rotation.z = lidT * 2.4; lidPivot.position.y = 0.6 + lidT * 0.05;
    cart.updateMatrixWorld(true);
    cr.forEach((b, i) => { const p = crate.localToWorld(b.off.clone()); CRATS.set(i, p, b.f, t > 28.3 && t < 40 ? 0.24 : 0); }); CRATS.commit(cam, 1920);
    // scurrying live rats in the boiler room (reality)
    sc.forEach((b, i) => { const u = (t - b.t0) / b.dur; const on = t > 40 && t < 47.2 && u > 0 && u < 1; SCURRY.set(i, b.a.clone().lerp(b.b, clamp01(u)).add(v3(0, 0.1, 0)), (Math.floor(t * 12 + b.ph) % 2) + (b.b.x < b.a.x ? 10 : 6), on ? 0.26 : 0); }); SCURRY.commit(cam, 1920);

    // ---- hero rat
    let H = { visible: false };
    if (t < 11.05) {
      const putty = smooth(ramp(t, 8.0, 8.9)), st = smooth(ramp(t, 9.6, 10.9));
      H = { pos: RAT0, belly: t < 7.6 ? 'none' : t < 9.55 ? 'open' : 'stitch', putty: t < 9.55 ? putty : 0, stitch: st, needle: t > 9.6 && t < 10.95 ? st : 0, fuse: t > 10.6, eyes: 'x', tint: W1 };
    } else if (t < J1) {
      const s = smooth(ramp(t, 11.05, 11.75));
      H = { pos: bez(flickA, flickA.clone().lerp(flickB, 0.5).add(v3(0, 0.6, 0)), flickB, s), roll: s * -5.5 * (s < 1 ? 1 : 0), belly: 'stitch', stitch: 1, fuse: true, eyes: 'x', tint: W1 };
    } else if (t < J2) {
      const fall = smooth(ramp(t, 13.35, 13.72));
      const land = t > 13.72 ? Math.exp(-(t - 13.72) * 9) * Math.abs(Math.sin((t - 13.72) * 22)) * 0.08 : 0;
      let pos = dropA.clone().lerp(RCOAL, fall * fall).add(v3(0, land, 0)), roll = (1 - fall) * 1.2;
      if (t > 18.15 && t < 18.62) pos = shovelTip.clone().add(v3(0, 0.02, 0));
      if (t >= 18.62) { const s = smooth(ramp(t, 18.62, 19.0)); pos = bez(shovelTip, shovelTip.clone().lerp(FURN, 0.5).add(v3(0, 0.7, 0)), FURN.clone().add(v3(0, -0.1, -0.4)), s); roll = s * -6; }
      H = { visible: t > 13.3 && t < 19.0, pos, roll, belly: 'stitch', stitch: 1, fuse: true, spark: t > 18.62, eyes: 'x', tint: WB };
    } else if (t < 34.4) {
      // on top of the crate -> lifted by the tail
      if (t < 29.3) H = { visible: t > 28.3, pos: crate.localToWorld(v3(0.05, 0.5, 0.12)), belly: 'stitch', stitch: 1, fuse: true, eyes: 'x', tint: WC };
      else if (OFF.anchors) { const h = OFF.world(OFF.anchors.hand[0], OFF.anchors.hand[1]); H = { pos: h.clone().add(v3(0, -0.36, 0.03)), pose: 'hang', belly: 'stitch', stitch: 1, fuse: true, eyes: 'x', tint: WC }; }
    } else if (t > 35.5) {
      const winkT = smooth(ramp(t, 53.0, 53.25)) * (1 - smooth(ramp(t, 53.9, 54.2)));
      H = { pos: RATD, belly: 'stitch', stitch: 1, fuse: true, eyes: winkT > 0.05 ? 'sly' : 'x', wink: winkT, tint: WH, visible: !(t > 39.2 && t < 47.5) };
    }
    HERO.update(t, cam, H);
    // the live rat held up by soldier 2
    if (t > 42.5 && t < 43.6 && SOL2.anchors) { const h = SOL2.world(SOL2.anchors.hand[0], SOL2.anchors.hand[1]); LIVE.update(t, cam, { pos: h.clone().add(v3(0, -0.3, 0.02)), pose: 'hang', eyes: 'open', tint: WB }); }
    else if (t > 44.0 && t < 47.0) LIVE.update(t, cam, { pos: v3(24.75, 0.0, 0.95), pose: 'alive', sniff: 1, tint: WB, flip: true });
    else LIVE.update(t, cam, { visible: false });

    // ---- subjects for the checker
    const subjects = [];
    if (t < 2.4) subjects.push(['heroRat', RAT0.clone().add(v3(0, 0.06, 0)), HERO.mesh]);
    else if (t > 4.0 && t < 6.4) subjects.push(['boffin', BH, BOFF.root]);
    else if (t > 7.8 && t < 10.8) subjects.push(['heroRat', RAT0.clone().add(v3(0, 0.06, 0)), HERO.mesh]);
    else if (t > 14.0 && t < 14.6) subjects.push(['heroRat', RCOAL.clone().add(v3(0, 0.06, 0)), HERO.mesh]);
    else if (t > 17.1 && t < 17.8) subjects.push(['stoker', S1.clone().add(v3(0, 1.7, 0)), STK.root]);
    else if (t > 29.9 && t < 31.4) subjects.push(['officer', oHead, OFF.root]);
    else if (t > 37.6 && t < 38.2) subjects.push(['displayRat', RATD.clone().add(v3(0, 0.06, 0)), HERO.mesh]);
    else if (t > 41.4 && t < 42.8) subjects.push(['officer', v3(19.6, 1.7, 0.7), OFF.root]);
    else if (t > 53.0) subjects.push(['displayRat', RATD.clone().add(v3(0, 0.06, 0)), HERO.mesh]);
    void pTint; void tint;
    return { subjects };
  }

  return {
    scene, camRaw, update,
    exposure: (t) => (t < J1 ? 0.85 : t < J2 ? 1.05 : t < 36.3 ? 0.62 : t < 39.4 ? 0.8 : t < 47.6 ? 0.92 : 0.8),
    bloom: [1.0, 0.35, 0.45], vignette: 0.42,
  };
}
