// The lab, 1943 (0 – 25.25 s and 36.1 – 47.02 s): hook, the General's doubt, training, the nose cone, "Cancelled.", the loop.
import * as THREE from 'three';
import { v3, V, std, mesh, sph, canvasTex, woodTex, noiseTex, clothTex, glowTex, mulberry, noOcclude, Path, ballistic, hopTime, fallTime, landSquash, ramp, smooth, lerp, lerpV, lerpAngle, clamp01, ring } from './core.js';
import { makePerson, makePigeon, posePigeon, peckAt, personPoint } from './rigs.js';
import { place, walkState, walkFK, idleFK, steppedFoot, footSpot } from './act.js';
import { camAt } from './cam.js';

export const PG = 1.3;            // pigeon scale (a real pigeon is ~0.32 m long; 1.3x reads better next to the cartoon people)
const BENCH_Y = 0.95;             // bench top
const BOX = { x: 0.45, z: -1.8, w: 0.85, h: 0.62, d: 0.54 };   // training box on the bench (open on +z)
const CONE = { back: 1.75, len: 1.9, r: 0.66, y: 1.25, z: 0.75 }; // nose cone on its stand (right of the bench), nose toward +x
const J1 = 25.25, J2 = 36.1;      // hidden joins (into the screen / out of the screen)

// ---------------------------------------------------------------- pictures
// a 1940s aerial reconnaissance photo of a warship: grainy, grey, vignetted. dx/dy shift the ship (screen units)
export function drawShipPhoto(g, w, h, { variant = 0, dx = 0, dy = 0, scale = 1, glow = 1 } = {}) {
  const r = mulberry(11 + variant);
  const sea = g.createLinearGradient(0, 0, 0, h);
  sea.addColorStop(0, variant === 2 ? '#a9b7bf' : '#6f8590'); sea.addColorStop(0.35, '#4f6772'); sea.addColorStop(1, '#2f434d');
  g.fillStyle = sea; g.fillRect(0, 0, w, h);
  if (variant === 2) { g.fillStyle = '#b9c5cb'; g.fillRect(0, 0, w, h * 0.3); }
  g.strokeStyle = 'rgba(220,235,240,0.18)'; g.lineWidth = 2;
  for (let i = 0; i < 40; i++) { const y = r() * h, x = r() * w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 20, y - 4, x + 40, y); g.stroke(); }
  g.save();
  g.translate(w / 2 + dx * w, h * (variant === 2 ? 0.45 : 0.55) + dy * h);
  const s = (w / 300) * scale;
  g.scale(s, s);
  if (variant === 1) g.rotate(-0.5);
  // wake
  g.fillStyle = 'rgba(235,245,250,0.5)';
  g.beginPath(); g.moveTo(70, -6); g.lineTo(140, -22); g.lineTo(140, 22); g.lineTo(70, 6); g.fill();
  // hull, superstructure, turrets, funnel
  g.fillStyle = '#9aa3a8';
  g.beginPath(); g.moveTo(-95, 0); g.quadraticCurveTo(-70, -16, -20, -16); g.lineTo(70, -14); g.lineTo(78, 0); g.lineTo(70, 14); g.lineTo(-20, 16); g.quadraticCurveTo(-70, 16, -95, 0); g.fill();
  g.fillStyle = '#c4cbcf'; g.fillRect(-25, -9, 40, 18);
  g.fillStyle = '#7d868c'; g.fillRect(-5, -6, 16, 12);
  g.fillStyle = '#3a3f43'; g.beginPath(); g.arc(22, 0, 7, 0, 7); g.fill();
  for (const x of [-60, -42, 45]) { g.fillStyle = '#80898e'; g.beginPath(); g.arc(x, 0, 7, 0, 7); g.fill(); g.fillStyle = '#5c6469'; g.fillRect(x - (x < 0 ? 22 : -2), -1.5, 20, 3); }
  g.restore();
  // grain + vignette + projection glow
  for (let i = 0; i < 2200; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.09)'; g.fillRect(r() * w, r() * h, 2, 2); }
  const vg = g.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, w * 0.75);
  vg.addColorStop(0, `rgba(255,250,235,${0.12 * glow})`); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = vg; g.fillRect(0, 0, w, h);
}
function blackboardTex() {
  return canvasTex(1024, 640, (g, w, h) => {
    g.fillStyle = '#1f2a24'; g.fillRect(0, 0, w, h);
    const r = mulberry(4);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(230,235,225,${0.02 + r() * 0.04})`; g.beginPath(); g.ellipse(r() * w, r() * h, 40 + r() * 120, 10 + r() * 30, r(), 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(240,240,230,0.92)'; g.fillStyle = 'rgba(240,240,230,0.92)'; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
    g.font = 'bold 64px Inter, sans-serif'; g.fillText('PROJECT PIGEON', 60, 95);
    // missile: body, nose, fins
    g.beginPath(); g.moveTo(140, 330); g.lineTo(560, 330); g.quadraticCurveTo(700, 330, 760, 380); g.quadraticCurveTo(700, 430, 560, 430); g.lineTo(140, 430); g.closePath(); g.stroke();
    g.beginPath(); g.moveTo(170, 330); g.lineTo(110, 260); g.lineTo(220, 330); g.moveTo(170, 430); g.lineTo(110, 500); g.lineTo(220, 430); g.stroke();
    // a pigeon in the nose
    g.beginPath(); g.ellipse(620, 385, 38, 24, 0, 0, 7); g.stroke();
    g.beginPath(); g.arc(660, 362, 14, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(673, 362); g.lineTo(690, 366); g.stroke();
    g.beginPath(); g.arc(663, 359, 3, 0, 7); g.fill();
    // arrow to a ship
    g.setLineDash([18, 16]); g.beginPath(); g.moveTo(780, 380); g.lineTo(900, 520); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.moveTo(880, 515); g.lineTo(905, 525); g.lineTo(895, 500); g.stroke();
    g.beginPath(); g.moveTo(840, 560); g.lineTo(990, 560); g.lineTo(970, 585); g.lineTo(860, 585); g.closePath(); g.stroke();
    g.font = 'bold 46px Inter, sans-serif'; g.fillText('3 BIRDS - 2 MUST AGREE', 60, 600);
  });
}
function brickTex() {
  return canvasTex(512, 512, (g, w, h) => {
    const r = mulberry(8);
    g.fillStyle = '#b7a58f'; g.fillRect(0, 0, w, h);
    const bh = 32, bw = 96;
    for (let y = 0; y < h; y += bh) for (let x = (y / bh) % 2 ? -bw / 2 : 0; x < w; x += bw) {
      const c = 120 + r() * 40;
      g.fillStyle = `rgb(${c + 40},${c - 10},${c - 30})`;
      g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
    }
    for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.06})`; g.fillRect(r() * w, r() * h, 2, 2); }
  }, { repeat: [5, 2] });
}

// ---------------------------------------------------------------- build
export function buildLab(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a120c);
  scene.fog = new THREE.Fog(0x2a1d14, 9, 22);
  scene.add(new THREE.HemisphereLight(0xffe2c0, 0x3a2a1c, 0.7));
  scene.add(new THREE.AmbientLight(0x6a5240, 0.35));
  // room 10 x 7 x 3.4
  const floorT = woodTex(0x6b4a2e, { planks: 10, seed: 3 }); floorT.repeat.set(4, 3);
  mesh(scene, new THREE.BoxGeometry(10, 0.1, 7), std(0xffffff, { map: floorT, roughness: 0.7 }), [0, -0.05, 0], { cast: false });
  const brick = std(0xffffff, { map: brickTex(), roughness: 0.9 });
  const plaster = std(0xd9cdb6, { roughness: 0.95, map: noiseTex(0xd9cdb6, 0.05, 6) });
  mesh(scene, new THREE.BoxGeometry(10, 0.1, 7), plaster, [0, 3.45, 0], { cast: false });
  // back wall with a window opening x 1.2..3.2, y 1.0..2.7
  const back = (x0, x1, y0, y1) => mesh(scene, new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.2), brick, [(x0 + x1) / 2, (y0 + y1) / 2, -3.6], { cast: false });
  back(-5, 1.2, 0, 3.4); back(3.2, 5, 0, 3.4); back(1.2, 3.2, 0, 1.0); back(1.2, 3.2, 2.7, 3.4);
  for (const s of [-1, 1]) mesh(scene, new THREE.BoxGeometry(0.2, 3.4, 7.2), brick, [s * 5.1, 1.7, 0], { cast: false });
  mesh(scene, new THREE.BoxGeometry(10, 3.4, 0.2), plaster, [0, 1.7, 3.6], { cast: false });
  const wood = std(0x5a3a22, { roughness: 0.6, map: woodTex(0x5a3a22, { planks: 3, seed: 9 }) });
  // window frame + bright daylight beyond + glazing bars
  const sky = mesh(scene, new THREE.PlaneGeometry(2.0, 1.7), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.75, 1.9), fog: false }), [2.2, 1.85, -3.68], { cast: false, recv: false });
  noOcclude(sky);
  for (const [x, y, w, h] of [[2.2, 1.0, 2.1, 0.08], [2.2, 2.7, 2.1, 0.08], [1.2, 1.85, 0.08, 1.78], [3.2, 1.85, 0.08, 1.78], [2.2, 1.85, 0.05, 1.7], [2.2, 1.85, 2.0, 0.05]]) mesh(scene, new THREE.BoxGeometry(w, h, 0.1), wood, [x, y, -3.52]);
  const sun = new THREE.SpotLight(0xfff1dc, 170, 18, 0.55, 0.6, 1.6);
  sun.position.set(2.6, 3.4, -5.6);
  sun.target.position.set(0.6, 0.6, 0.2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  // window light shaft (fades near the lens)
  const rayTex = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,240,210,0.30)'); gr.addColorStop(1, 'rgba(255,230,190,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const rayMat = new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  rayMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFadeZ;').replace('#include <project_vertex>', '#include <project_vertex>\nvFadeZ = -mvPosition.z;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFadeZ;').replace('#include <opaque_fragment>', 'outgoingLight *= smoothstep(0.8, 2.6, vFadeZ);\n#include <opaque_fragment>');
  };
  for (const dx of [-0.6, 0, 0.6]) { const r1 = mesh(scene, new THREE.PlaneGeometry(0.6, 4.4), rayMat, [2.0 + dx, 1.5, -2.1], { cast: false, recv: false }); r1.rotation.set(-0.75, 0, 0.12); noOcclude(r1); }
  // pendant lamps (warm tungsten)
  for (const [x, z] of [[-2.2, 0.0], [1.0, -0.6]]) {
    const cord = mesh(scene, new THREE.CylinderGeometry(0.01, 0.01, 0.8, 6), std(0x111111), [x, 3.0, z], { cast: false });
    const shade = mesh(scene, new THREE.ConeGeometry(0.28, 0.2, 24, 1, true), std(0x2f4a3a, { side: THREE.DoubleSide, roughness: 0.5 }), [x, 2.55, z], { cast: false });
    noOcclude(cord); noOcclude(shade);
    const bulb = mesh(scene, sph(0.06), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.6, 1.0) }), [x, 2.47, z], { cast: false });
    noOcclude(bulb);
    const pl = new THREE.PointLight(0xffc27a, 9, 9, 1.6);
    pl.position.set(x, 2.4, z);
    if (x > 0) { pl.castShadow = true; pl.shadow.mapSize.set(1024, 1024); pl.shadow.bias = -0.002; }
    scene.add(pl);
  }
  // blackboard (left of the bench) + calendar + a map
  const bb = mesh(scene, new THREE.PlaneGeometry(2.0, 1.25), std(0xffffff, { map: blackboardTex(), roughness: 0.95 }), [-3.55, 1.65, -3.49], { cast: false });
  mesh(scene, new THREE.BoxGeometry(2.12, 1.37, 0.05), wood, [-3.55, 1.65, -3.52]);
  mesh(scene, new THREE.BoxGeometry(2.0, 0.05, 0.1), wood, [-3.55, 1.0, -3.45]);
  const calC = document.createElement('canvas'); calC.width = 256; calC.height = 320;
  const calT = new THREE.CanvasTexture(calC); calT.colorSpace = THREE.SRGBColorSpace;
  const cal = mesh(scene, new THREE.PlaneGeometry(0.42, 0.52), std(0xffffff, { map: calT, roughness: 0.9 }), [-2.15, 2.15, -3.48], { cast: false });
  const calFlip = mesh(scene, new THREE.PlaneGeometry(0.42, 0.52).translate(0, -0.26, 0), std(0xe8e2d0, { roughness: 0.9, side: THREE.DoubleSide }), [-2.15, 2.41, -3.47], { cast: false });
  const drawCal = (year, month) => { const g = calC.getContext('2d'); g.fillStyle = '#f4efe0'; g.fillRect(0, 0, 256, 320); g.fillStyle = '#b3202c'; g.fillRect(0, 0, 256, 70); g.fillStyle = '#fff'; g.font = 'bold 44px Inter, sans-serif'; g.textAlign = 'center'; g.fillText(month, 128, 52); g.fillStyle = '#1a1a1a'; g.font = 'bold 96px Inter, sans-serif'; g.fillText(year, 128, 190); g.strokeStyle = '#999'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(20, 225 + i * 22); g.lineTo(236, 225 + i * 22); g.stroke(); } calT.needsUpdate = true; };
  let calShown = '';
  // bench
  const benchTop = std(0x7a5232, { roughness: 0.55, map: woodTex(0x7a5232, { planks: 4, seed: 12 }) });
  mesh(scene, new THREE.BoxGeometry(3.8, 0.06, 0.8), benchTop, [0.8, BENCH_Y - 0.03, -1.8]);
  for (const x of [-1.0, 2.6]) for (const z of [-1.45, -2.15]) mesh(scene, new THREE.BoxGeometry(0.07, BENCH_Y - 0.06, 0.07), wood, [x, (BENCH_Y - 0.06) / 2, z]);
  mesh(scene, new THREE.BoxGeometry(3.6, 0.04, 0.7), wood, [0.8, 0.25, -1.8]);
  // training box: open on the camera side, screen on the inner -x wall
  const boxM = std(0x8a6a44, { roughness: 0.7, map: woodTex(0x8a6a44, { planks: 5, seed: 21 }) });
  const bx = BOX.x, bz = BOX.z, by = BENCH_Y;
  mesh(scene, new THREE.BoxGeometry(BOX.w, 0.03, BOX.d), boxM, [bx, by + 0.015, bz]);
  mesh(scene, new THREE.BoxGeometry(BOX.w, 0.03, BOX.d), boxM, [bx, by + BOX.h, bz]);
  mesh(scene, new THREE.BoxGeometry(BOX.w, BOX.h, 0.03), boxM, [bx, by + BOX.h / 2, bz - BOX.d / 2]);
  for (const s of [-1, 1]) mesh(scene, new THREE.BoxGeometry(0.03, BOX.h, BOX.d), boxM, [bx + s * BOX.w / 2, by + BOX.h / 2, bz]);
  const boxLight = new THREE.PointLight(0xfff0d0, 0.9, 1.2, 2);
  boxLight.position.set(bx + 0.15, by + BOX.h - 0.08, bz);
  scene.add(boxLight);
  // the training pigeon, placed so its full peck lands exactly on the screen
  const p1 = makePigeon();
  p1.root.scale.setScalar(PG);
  p1.root.position.set(bx - 0.05, by + 0.03, bz);
  p1.root.rotation.y = -Math.PI / 2;
  scene.add(p1.root);
  posePigeon(p1, { peck: 1 });
  p1.root.updateMatrixWorld(true);
  const tip = p1.head.localToWorld(v3(0, -0.008, 0.075));
  const SCREEN = { x: tip.x - 0.004, y: tip.y + 0.01, z: bz, w: 0.26, h: 0.2 };
  const scrC = document.createElement('canvas'); scrC.width = 384; scrC.height = 288;
  const scrT = new THREE.CanvasTexture(scrC); scrT.colorSpace = THREE.SRGBColorSpace;
  const screen = mesh(scene, new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), new THREE.MeshBasicMaterial({ map: scrT, color: new THREE.Color(1.25, 1.25, 1.2) }), [SCREEN.x, SCREEN.y, SCREEN.z], { cast: false });
  screen.rotation.y = Math.PI / 2;
  mesh(scene, new THREE.BoxGeometry(0.02, SCREEN.h + 0.04, SCREEN.w + 0.04), std(0x1a1a1a, { roughness: 0.4 }), [SCREEN.x - 0.012, SCREEN.y, SCREEN.z]);
  const scrGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(200,230,255,0.45)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  scrGlow.scale.set(0.5, 0.4, 1); scrGlow.position.set(SCREEN.x + 0.03, SCREEN.y, SCREEN.z); noOcclude(scrGlow); scene.add(scrGlow);
  let scrKey = '';
  const drawScreen = (variant, dx = 0) => { const k = `${variant}:${dx.toFixed(3)}`; if (k === scrKey) return; scrKey = k; drawShipPhoto(scrC.getContext('2d'), 384, 288, { variant, dx }); scrT.needsUpdate = true; };
  // seed hopper chute above a tray under the screen
  const TRAY = v3(SCREEN.x + 0.07, by + 0.035, bz + 0.12);
  mesh(scene, new THREE.CylinderGeometry(0.07, 0.06, 0.025, 20), std(0x9aa0a6, { metalness: 0.7, roughness: 0.35 }), [TRAY.x, TRAY.y, TRAY.z]);
  const chute = mesh(scene, new THREE.CylinderGeometry(0.012, 0.012, 0.3, 10), std(0x9aa0a6, { metalness: 0.7, roughness: 0.35 }), [TRAY.x - 0.035, by + BOX.h - 0.15, TRAY.z - 0.06]);
  const seedM = std(0xe0c27a, { roughness: 0.8 });
  const seeds = [0, 1, 2].map(() => mesh(scene, sph(0.009, 1, 0.7, 1.3), seedM, [0, -9, 0], { cast: false }));
  const SEED_T = 10.42;
  const seedTop = v3(TRAY.x - 0.035, by + BOX.h - 0.3, TRAY.z - 0.06);
  // peck counter on the box front
  const cntC = document.createElement('canvas'); cntC.width = 256; cntC.height = 80;
  const cntT = new THREE.CanvasTexture(cntC); cntT.colorSpace = THREE.SRGBColorSpace;
  mesh(scene, new THREE.BoxGeometry(0.2, 0.07, 0.03), std(0x222222, { roughness: 0.4 }), [bx + 0.27, by + BOX.h + 0.05, bz + BOX.d / 2 - 0.03]);
  mesh(scene, new THREE.PlaneGeometry(0.18, 0.055), new THREE.MeshBasicMaterial({ map: cntT }), [bx + 0.27, by + BOX.h + 0.05, bz + BOX.d / 2 - 0.013], { cast: false });
  let cntShown = -1;
  const drawCount = (n) => { if (n === cntShown) return; cntShown = n; const g = cntC.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, 256, 80); g.fillStyle = '#f2efe6'; g.font = 'bold 62px monospace'; g.textAlign = 'center'; g.fillText(String(n).padStart(5, '0'), 128, 62); cntT.needsUpdate = true; };
  // electronics: a valve guidance box that wakes up at "electronics"
  const elec = new THREE.Group();
  elec.position.set(2.0, by, -1.85);
  scene.add(elec);
  mesh(elec, new THREE.BoxGeometry(0.62, 0.42, 0.42), std(0x56606a, { metalness: 0.5, roughness: 0.45 }), [0, 0.21, 0]);
  const dialM = std(0x111111, { roughness: 0.3 });
  const lampMs = [];
  for (let i = 0; i < 3; i++) { mesh(elec, new THREE.CylinderGeometry(0.05, 0.05, 0.02, 20).rotateX(Math.PI / 2), dialM, [-0.18 + i * 0.18, 0.27, 0.215]); const lm = new THREE.MeshBasicMaterial({ color: 0x302010 }); lampMs.push(lm); mesh(elec, sph(0.018), lm, [-0.18 + i * 0.18, 0.12, 0.215], { cast: false }); }
  const tubeMs = [];
  for (let i = 0; i < 4; i++) { const tm = new THREE.MeshStandardMaterial({ color: 0x8a8a7a, transparent: true, opacity: 0.55, roughness: 0.1, emissive: 0x000000 }); tubeMs.push(tm); mesh(elec, new THREE.CapsuleGeometry(0.03, 0.1, 6, 12), tm, [-0.21 + i * 0.14, 0.5, -0.05], { cast: false }); }
  const elecLight = new THREE.PointLight(0xff9a40, 0, 1.4, 2);
  elecLight.position.set(0, 0.6, 0.1);
  elec.add(elecLight);
  // stamp + order paper
  const paperC = document.createElement('canvas'); paperC.width = 360; paperC.height = 480;
  const paperT = new THREE.CanvasTexture(paperC); paperT.colorSpace = THREE.SRGBColorSpace;
  const PAPER = v3(-0.5, by + 0.002, -1.95);
  const paper = mesh(scene, new THREE.PlaneGeometry(0.3, 0.4), std(0xffffff, { map: paperT, roughness: 0.95 }), [PAPER.x, PAPER.y, PAPER.z], { cast: false });
  paper.rotation.set(-Math.PI / 2, 0, 0.12);
  let paperShown = -1;
  const drawPaper = (stamped) => { if (stamped === paperShown) return; paperShown = stamped; const g = paperC.getContext('2d'); g.fillStyle = '#f3eedf'; g.fillRect(0, 0, 360, 480); g.fillStyle = '#222'; g.font = 'bold 30px Inter, sans-serif'; g.fillText('PROJECT PIGEON', 40, 70); g.fillStyle = '#777'; for (let i = 0; i < 9; i++) g.fillRect(40, 110 + i * 30, 200 + (i * 37) % 80, 8); if (stamped) { g.save(); g.translate(180, 300); g.rotate(-0.25); g.strokeStyle = '#c0141e'; g.lineWidth = 9; g.strokeRect(-150, -48, 300, 96); g.fillStyle = '#c0141e'; g.font = 'bold 54px Inter, sans-serif'; g.textAlign = 'center'; g.fillText('CANCELLED', 0, 20); g.restore(); } paperT.needsUpdate = true; };
  const stamp = new THREE.Group();
  mesh(stamp, new THREE.BoxGeometry(0.11, 0.035, 0.07), std(0x3a2a1a, { roughness: 0.6 }), [0, 0.0175, 0]);
  mesh(stamp, new THREE.BoxGeometry(0.105, 0.008, 0.065), std(0xb01822, { roughness: 0.6 }), [0, 0.004, 0]);
  mesh(stamp, new THREE.CylinderGeometry(0.014, 0.018, 0.09, 12), std(0x6a4a2a, { roughness: 0.5 }), [0, 0.08, 0]);
  mesh(stamp, sph(0.03), std(0x6a4a2a, { roughness: 0.5 }), [0, 0.135, 0]);
  scene.add(stamp);

  // ---------------------------------------------------------------- nose cone on its stand
  const alu = std(0xc3c8cf, { metalness: 0.65, roughness: 0.35, side: THREE.DoubleSide });
  const prof = [];
  for (let i = 0; i <= 24; i++) { const k = i / 24, y = k * (CONE.len - 0.12); prof.push(new THREE.Vector2(Math.max(0.2, CONE.r * (1 - Math.pow(k, 2.0) * 0.72)), y)); }
  const coneG = new THREE.LatheGeometry(prof, 48);
  coneG.rotateZ(Math.PI / 2); // axis y -> -x
  const cone = new THREE.Group();
  cone.position.set(CONE.back, CONE.y, CONE.z);
  cone.rotation.y = Math.PI; // local -x (the nose) -> world +x
  scene.add(cone);
  mesh(cone, coneG, alu);
  for (const k of [0.25, 0.55]) mesh(cone, new THREE.TorusGeometry(CONE.r * (1 - k * k * 0.72) + 0.004, 0.008, 6, 48).rotateY(Math.PI / 2), std(0x8d939b, { metalness: 0.7, roughness: 0.4 }), [-k * (CONE.len - 0.12), 0, 0], { cast: false });
  const noseX = -(CONE.len - 0.12);
  const noseR = CONE.r * 0.28;
  mesh(cone, new THREE.CircleGeometry(noseR + 0.005, 40).rotateY(-Math.PI / 2), std(0x2a2d31, { metalness: 0.4, roughness: 0.4 }), [noseX - 0.001, 0, 0]);
  const lensM = new THREE.MeshStandardMaterial({ color: 0x1a2a3a, metalness: 0.2, roughness: 0.05, emissive: 0x3a6a9a, emissiveIntensity: 0.25 });
  const LENSES = [0, 1, 2].map((i) => { const a = Math.PI / 2 + (i * 2 * Math.PI) / 3; return v3(noseX - 0.02, Math.sin(a) * noseR * 0.52, Math.cos(a) * noseR * 0.52); });
  for (const L of LENSES) { mesh(cone, sph(0.05, 0.45, 1, 1), lensM, [L.x, L.y, L.z], { cast: false }); mesh(cone, new THREE.TorusGeometry(0.052, 0.008, 6, 24).rotateY(Math.PI / 2), std(0x111111, { metalness: 0.6, roughness: 0.3 }), [L.x + 0.005, L.y, L.z], { cast: false }); }
  // inside: a shelf, three slots with partitions, three screens, three pigeons
  const SLOT_Z = [-0.33, 0, 0.33];
  const shelfY = -0.22;
  mesh(cone, new THREE.BoxGeometry(0.9, 0.025, 1.08), std(0x6a6f76, { metalness: 0.4, roughness: 0.5 }), [-0.45, shelfY, 0]);
  for (const z of [-0.165, 0.165]) mesh(cone, new THREE.BoxGeometry(0.75, 0.42, 0.012), std(0x7c8189, { metalness: 0.4, roughness: 0.5 }), [-0.5, shelfY + 0.21, z]);
  const coneScr = [];
  const qp = SLOT_Z.map((z, i) => {
    const q = makePigeon();
    q.root.scale.setScalar(PG * 0.92);
    q.root.position.set(-0.28, shelfY + 0.013, z);
    q.root.rotation.y = -Math.PI / 2;
    q.shadow.visible = false;
    cone.add(q.root);
    posePigeon(q, { peck: 1 });
    q.root.updateMatrixWorld(true);
    const tp = cone.worldToLocal(q.head.localToWorld(v3(0, -0.008, 0.075)));
    const c = document.createElement('canvas'); c.width = 256; c.height = 192;
    drawShipPhoto(c.getContext('2d'), 256, 192, { variant: 0, dx: -0.27 }); // = the view the flight opens on
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const sc = mesh(cone, new THREE.PlaneGeometry(0.22, 0.165), new THREE.MeshBasicMaterial({ map: tx, color: new THREE.Color(1.3, 1.3, 1.25) }), [tp.x - 0.004, tp.y + 0.005, z], { cast: false });
    sc.rotation.y = Math.PI / 2;
    mesh(cone, new THREE.BoxGeometry(0.015, 0.2, 0.26), std(0x1a1a1a, { roughness: 0.4 }), [tp.x - 0.013, tp.y + 0.005, z]);
    coneScr.push(sc);
    return q;
  });
  const coneLight = new THREE.PointLight(0xcfe6ff, 1.2, 1.6, 2);
  coneLight.position.set(-0.75, 0.05, 0);
  cone.add(coneLight);
  // stand
  for (const x of [0.35, 1.05]) {
    const g = new THREE.Group(); g.position.set(CONE.back + x, 0, CONE.z); scene.add(g);
    for (const s of [-1, 1]) { const leg = mesh(g, new THREE.BoxGeometry(0.08, 1.0, 0.08), wood, [0, 0.45, s * 0.3]); leg.rotation.x = -s * 0.32; }
    mesh(g, new THREE.BoxGeometry(0.12, 0.08, 0.7), wood, [0, 0.82, 0]);
  }
  // dust cloth over the cone: pulled off backwards at 17.75 s, then falls to the floor
  const clothM = std(0xffffff, { map: clothTex(0xeae4d4, 5, 4), roughness: 1, side: THREE.DoubleSide, emissive: 0x2a241c });
  const clothG = new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(p.x + 0.05, p.y)), 40);
  clothG.rotateZ(Math.PI / 2);
  const cloth = new THREE.Group();
  scene.add(cloth);
  mesh(cloth, clothG, clothM);
  mesh(cloth, new THREE.CircleGeometry(CONE.r + 0.05, 40).rotateY(Math.PI / 2), clothM, [0.002, 0, 0]);
  const clothYaw = Math.PI;
  const CLOTH = { pull: 17.75, slide: 0.45 };
  CLOTH.drop = CLOTH.pull + CLOTH.slide;
  CLOTH.land = CLOTH.drop + fallTime(CONE.y - 0.05);
  const clothHeap = mesh(scene, sph(0.5, 1.2, 0.18, 0.9), clothM, [CONE.back - 1.5, 0.06, CONE.z - 0.55]);

  // ---------------------------------------------------------------- people
  const sk = makePerson('scientist', 1.95);
  const gen = makePerson('general', 2.05);
  const col = makePerson('colonel', 1.95);
  for (const R of [sk, gen, col]) scene.add(R.root);
  const p4 = makePigeon();
  p4.root.scale.setScalar(PG);
  p4.shadow.visible = false;
  scene.add(p4.root);

  // Skinner: A by the bench (holding a pigeon), walks to the cone at 15.9, presents the box after the sky interlude
  const SK_A = v3(1.0, 0, -0.2), SK_B = v3(1.25, 0, -0.05), SK_C = v3(-1.0, 0, -0.85);
  const SK_WALK = new Path([SK_A, v3(1.12, 0, -0.05), SK_B]);
  const SK_W0 = 15.9, SK_W1 = SK_W0 + SK_WALK.length / 1.15;
  const P4_HOP = 12.0;
  function skinner(t) {
    const R = sk;
    let pos, yaw, feet, fk = idleFK(t, { t, eyes: 'half', mouth: 'flat' });
    const hands = {};
    if (t < J2) {
      if (t < SK_W0) { pos = SK_A; yaw = -0.75; }
      else if (t < SK_W1) { const w = walkState(R, SK_WALK, t, SK_W0, SK_W1, { stride: 0.95 }); pos = w.pos; yaw = w.yaw; feet = w.feet; fk = walkFK(w.phase, 0.8, { t, eyes: 'half', mouth: 'flat' }); }
      else {
        pos = SK_B;
        const turnYaw = lerpAngle(SK_WALK.yaw(SK_WALK.length - 0.02), 1.9, smooth(ramp(t, SK_W1, SK_W1 + 0.4)));
        yaw = turnYaw;
        const g = walkState(R, SK_WALK, SK_W1 + 1e-4, SK_W0, SK_W1, { stride: 0.95 }).feet;
        feet = {};
        for (const [side, a] of [['L', SK_W1 + 0.02], ['R', SK_W1 + 0.25]]) feet[side] = steppedFoot((tt) => (tt <= SK_W1 ? g[side].p : footSpot(R, SK_B, 1.9, side)), [[a, a + 0.28]], t, SK_W1, 0.07);
        // the cloth pull: right hand grabs the back rim of the cloth, yanks, lets go
        if (t > CLOTH.pull - 0.35 && t < CLOTH.drop + 0.05) hands.R = { p: clothGrip(t), soft: true };
        if (t > CLOTH.pull - 0.35 && t < CLOTH.drop + 0.2) Object.assign(fk, { torsoX: 0.12 - 0.15 * smooth(ramp(t, CLOTH.pull, CLOTH.drop)), torsoY: -0.2 });
      }
      if (t < P4_HOP + 0.05) {
        // cradling the pigeon against his chest (the pigeon is placed from the posed torso before the arms solve)
        hands.L = { p: () => { pigeonP4(t); return p4.body.localToWorld(v3(0.1, -0.01, 0.0)); }, soft: false };
        hands.R = { p: () => p4.body.localToWorld(v3(-0.1, -0.01, 0.0)), soft: false };
      }
    } else {
      pos = SK_C; yaw = 1.3;
      // "showed the top brass": open palm toward the box
      const pres = smooth(ramp(t, 37.3, 37.8)) * (1 - smooth(ramp(t, 39.4, 39.8)));
      fk.armR = [-1.0 * pres, 0, 0.12 + 0.5 * pres]; fk.elbowR = -0.3 * pres - 0.15;
      if (t > 39.5) Object.assign(fk, { sweat: t > 40.0 && t < 45.0, eyes: 'half', mouth: 'frown' });
    }
    place(R, scene, { pos, yaw, fk, feet, hands }, 'lab.skinner');
  }
  function clothGrip(t) {
    const g0 = v3(CONE.back - 0.02, CONE.y + CONE.r * 0.5, CONE.z - 0.42);
    return g0.add(clothOffset(t));
  }
  function clothOffset(t) {
    if (t < CLOTH.pull) return v3();
    if (t < CLOTH.drop) { const k = smooth(ramp(t, CLOTH.pull, CLOTH.drop)); return v3(-1.1 * k, 0.12 * Math.sin(Math.PI * k), -0.35 * k); }
    const d = Math.min(t, CLOTH.land) - CLOTH.drop;
    return v3(-1.1 - 0.8 * d, -4.9 * d * d, -0.35 - 0.3 * d);
  }
  // the pigeon in Skinner's hands hops up onto his shoulder (off screen) and stays there
  function pigeonP4(t) {
    if (t >= J2) { p4.root.visible = false; return; }
    p4.root.visible = true;
    sk.root.updateMatrixWorld(true);
    const held = sk.J.carry.localToWorld(v3(0, -0.1, 0.18));
    const shoulder = sk.J.armL.localToWorld(v3(0.02, 0.08, 0.0));
    const yawW = sk.root.rotation.y;
    let p, look = 0, lid = 'half', wing = 0;
    if (t < P4_HOP) p = held;
    else if (t < P4_HOP + 0.4) { p = ballistic(held, shoulder, P4_HOP, 0.4, t); wing = Math.sin(Math.PI * ramp(t, P4_HOP, P4_HOP + 0.4)); }
    else p = shoulder;
    p4.root.position.copy(p);
    p4.root.rotation.set(0, yawW, 0);
    posePigeon(p4, { t: t + 2, lid, look, wing, headYaw: t > 5.6 && t < 8.4 ? 0.25 : 0 });
  }
  // the General: at the blackboard (part 1), behind the bench with the stamp (part 2)
  const GEN_A = v3(-3.05, 0, -1.6), GEN_B = v3(-0.62, 0, -2.6);
  function general(t) {
    const R = gen;
    const fk = idleFK(t, { t, eyes: 'open', mouth: 'flat', brow: 0.25 });
    let pos, yaw;
    const hands = {};
    if (t < J2) {
      pos = GEN_A; yaw = 0.35;
      const outrage = smooth(ramp(t, 3.55, 3.85)) * (1 - smooth(ramp(t, 5.6, 6.2)));
      if (outrage > 0) {
        const talk = t > 3.74 && t < 5.46 ? 0.5 + 0.5 * Math.abs(Math.sin(t * 17)) : 0.2;
        Object.assign(fk, { armL: [-0.9 * outrage, 0, 0.9 * outrage], armR: [-0.9 * outrage, 0, 0.9 * outrage], elbowL: -0.9 * outrage, elbowR: -0.9 * outrage, eyes: 'wide', mouth: 'scream', open: talk, brow: 0.5, torsoX: -0.08 * outrage });
      }
      if (t > 6.2) Object.assign(fk, { armL: [0.25, 0, 0.35], armR: [0.25, 0, 0.35], elbowL: -1.6, elbowR: -1.6, eyes: 'squint', brow: 0.45, mouth: 'frown' }); // arms folded, unconvinced
      R.skinM.color.copy(R.baseSkin).lerp(new THREE.Color(0xe0584a), 0.6 * outrage);
    } else {
      pos = GEN_B; yaw = 0.0;
      R.skinM.color.copy(R.baseSkin);
      // the stamp: raised, slammed down at 39.45, held, lifted
      const ST = 39.45;
      const rest = PAPER.clone().add(v3(0.2, 0, 0.0));
      const up = PAPER.clone().add(v3(0.02, 0.24, 0.0));
      const down = PAPER.clone().add(v3(0.02, 0.0, 0.0));
      let sp;
      if (t < 38.6) sp = rest;
      else if (t < 39.15) sp = lerpV(rest, up, smooth(ramp(t, 38.6, 39.15))).add(v3(0, 0.03 * Math.sin(Math.PI * ramp(t, 38.6, 39.15)), 0));
      else if (t < ST) { const k = ramp(t, 39.15, ST); sp = lerpV(up, down, k * k); }   // slammed: accelerating
      else if (t < ST + 0.25) sp = down;
      else if (t < ST + 0.7) sp = lerpV(down, rest, smooth(ramp(t, ST + 0.25, ST + 0.7))).add(v3(0, 0.06 * Math.sin(Math.PI * ramp(t, ST + 0.25, ST + 0.7)), 0));
      else sp = rest;
      stamp.position.copy(sp);
      stamp.rotation.set(0, 0.12, 0);
      stamp.scale.set(1, t > ST && t < ST + 0.1 ? 0.85 : 1, 1);
      stamp.updateMatrixWorld(true);
      if (t > 38.45 && t < ST + 0.85) hands.L = { p: stamp.localToWorld(v3(0, 0.135, 0)) };
      const lean = smooth(ramp(t, 38.45, 38.9)) * (1 - smooth(ramp(t, ST + 0.7, ST + 1.0))) * 0.38;
      Object.assign(fk, { torsoX: lean, eyes: t > 38.9 && t < 40.2 ? 'squint' : 'open', mouth: t > 39.09 && t < 39.8 ? 'talk' : 'frown', open: 0.6, brow: 0.55 });
    }
    place(R, scene, { pos, yaw, fk, hands }, 'lab.general');
  }
  const COL_A = v3(-3.95, 0, -0.95), COL_B = v3(1.2, 0, -2.75);
  function colonel(t) {
    const R = col;
    const fk = idleFK(t + 1, { t: t + 1, eyes: 'open', mouth: 'flat' });
    let pos, yaw;
    if (t < J2) {
      pos = COL_A; yaw = 0.55;
      const laugh = t > 4.2 && t < 7.0 ? 1 : 0;
      if (laugh) Object.assign(fk, { mouth: 'laugh', open: 0.5 + 0.5 * Math.abs(Math.sin(t * 13)), eyes: 'closed', torsoX: -0.1 + 0.05 * Math.sin(t * 13), armL: [-0.2, 0, 0.5], elbowL: -1.4 });
    } else {
      pos = COL_B; yaw = -0.35;
      if (t > 39.45 && t < 41.0) Object.assign(fk, { mouth: 'smirk' });
    }
    place(R, scene, { pos, yaw, fk }, 'lab.colonel');
  }

  // ---------------------------------------------------------------- pigeon timelines
  // the training pigeon P1: steady pecking at the photo; a seed for the right peck; flurries for "over, and over"
  const P1_PECKS = [];
  for (let k = 0; k < 7; k++) P1_PECKS.push(0.15 + k * 0.48);
  P1_PECKS.push(9.55, 9.95, 10.25);
  for (let tt = 12.6; tt < 16.6; tt += 0.27) P1_PECKS.push(tt);
  for (let tt = 36.9; tt < 38.3; tt += 0.42) P1_PECKS.push(tt);
  for (let k = 1; k <= 3; k++) P1_PECKS.push(47.17 - k * 0.48); // the loop: same rhythm as the opening
  const EAT = [10.95, 11.25, 11.55];
  function pigeonP1(t) {
    let peck = peckAt(P1_PECKS, t), headYaw = 0, headPitch = 0, lid = 'half', look = 0;
    // eating from the tray: turn toward it and peck down
    const eat = peckAt(EAT, t);
    const toTray = smooth(ramp(t, 10.6, 10.85)) * (1 - smooth(ramp(t, 11.7, 12.0)));
    headYaw += -0.9 * toTray; headPitch += 0.5 * toTray + eat * 0.4;
    if (toTray > 0) peck = Math.max(peck * (1 - toTray), eat * 0.6);
    // part 2: looks at the General's stamp, then glares at the electronics
    const atGen = smooth(ramp(t, 38.9, 39.2)) * (1 - smooth(ramp(t, 40.4, 40.8)));
    const atElec = smooth(ramp(t, 44.0, 44.4)) * (1 - smooth(ramp(t, 45.7, 46.1)));
    headYaw += 0.8 * atGen + 1.5 * atElec;
    if (atElec > 0.3) lid = 'squint';
    if (atGen > 0.5) lid = 'open';
    posePigeon(p1, { t, peck: peck * (1 - Math.max(atGen, atElec)), headYaw, headPitch, lid, look });
  }
  const Q_PECKS = [[19.1, 21.3, 23.6], [19.5, 22.4, 24.2, 24.62, 25.0], [20.0, 22.9, 24.4]];

  // ---------------------------------------------------------------- per-frame
  function update(t) {
    // screen image: photo variants change on "over, and over, and over"; part 2 = the target dead centre
    let variant = 0, dx = 0;
    if (t >= 12.9 && t < 14.5) variant = 1; else if (t >= 14.5 && t < 15.7) variant = 2; else if (t >= 15.7 && t < J2) variant = 0;
    if (t >= J2) { variant = 0; dx = 0; }
    drawScreen(variant, dx);
    scrGlow.material.opacity = 0.8 + 0.2 * Math.sin(t * 9);
    // counter climbs with every peck
    const pecks = P1_PECKS.filter((x) => x + 0.07 <= t).length;
    drawCount(t < J2 ? 37 + pecks * 1 + Math.floor(1400 * smooth(ramp(t, 12.4, 16.7))) : 9268 + Math.floor((t - J2) * 3));
    // seeds: dropped down the chute for the right peck, bounce into the tray
    seeds.forEach((s, i) => {
      const t0 = SEED_T + i * 0.05;
      const land = TRAY.clone().add(v3(-0.02 + i * 0.02, 0.016, (i - 1) * 0.018));
      const Tf = fallTime(seedTop.y - land.y);
      const eaten = EAT[i] + 0.08;
      if (t < t0 || t > eaten || t > J2) { s.position.set(0, -9, 0); return; }
      s.position.copy(t < t0 + Tf ? ballistic(seedTop, land, t0, Tf, t) : land);
    });
    // calendar
    const flip1 = 42.2, flip2 = 43.45;
    const year = t < J2 ? ['1943', 'JUNE'] : t < flip1 ? ['1944', 'OCT'] : t < flip2 ? ['1948', 'NAVY'] : ['1953', 'DEC'];
    const key = year.join();
    if (key !== calShown) { calShown = key; drawCal(year[0], year[1]); }
    const flipK = Math.max(ramp(t, flip1 - 0.25, flip1), ramp(t, flip2 - 0.25, flip2));
    calFlip.visible = flipK > 0 && flipK < 1;
    calFlip.rotation.x = -Math.PI * smooth(flipK);
    // electronics wake up at "electronics"
    const on = smooth(ramp(t, 44.0, 44.35));
    tubeMs.forEach((m, i) => { m.emissive.setRGB(0.8 * on, 0.35 * on, 0.08 * on); m.emissiveIntensity = 0.8 + 0.15 * Math.sin(t * 20 + i); });
    lampMs.forEach((m, i) => m.color.setRGB(on * (i === 1 ? 0.2 : 1.6), on * (i === 1 ? 1.6 : 0.3), on * 0.1 + 0.05));
    elecLight.intensity = 1.6 * on;
    // paper + stamp
    drawPaper(t >= 39.45 && t >= J2 ? 1 : 0);
    stamp.visible = t >= J2;
    // cloth
    const co = clothOffset(t);
    cloth.visible = t < CLOTH.land;
    clothHeap.visible = t >= CLOTH.land - 0.02;
    cloth.position.set(CONE.back + co.x, CONE.y + co.y, CONE.z + co.z);
    cloth.rotation.set(0, clothYaw, t > CLOTH.pull ? -0.6 * smooth(ramp(t, CLOTH.pull, CLOTH.land)) : 0);
    const sq = landSquash(t, CLOTH.land, 0.3);
    clothHeap.scale.set(1 + sq, 1 - sq, 1 + sq);
    // pigeons
    pigeonP1(t);
    qp.forEach((q, i) => posePigeon(q, { t: t + i * 0.7, peck: peckAt(Q_PECKS[i], t), lid: 'half', headYaw: i === 0 && t > 19.2 && t < 20.0 ? 0.6 : 0 }));
    skinner(t);
    general(t);
    colonel(t);
    pigeonP4(t);

    // ------------------------------------------------ camera
    const p1Head = () => p1.head.getWorldPosition(v3());
    const coneW = (x, y, z) => cone.localToWorld(v3(x, y, z));
    const genHead = () => gen.J.head.getWorldPosition(v3());
    const skHead = () => sk.J.head.getWorldPosition(v3());
    const scrC3 = v3(SCREEN.x, SCREEN.y, SCREEN.z);
    const F0 = [() => p1Head().add(v3(0.42, 0.1, 0.42)), () => p1Head().lerp(scrC3, 0.55).add(v3(0, -0.015, 0)), 40];
    const keys = t < J2 ? [
      [0.0, ...F0],
      [1.15, () => p1Head().add(v3(0.55, 0.2, 0.75)), () => p1Head().lerp(scrC3, 0.4), 44],
      [2.1, [-1.45, 1.75, -0.5], [-3.5, 1.6, -3.4], 46],            // whip to the blackboard
      [3.3, [-2.05, 1.8, -0.15], [-3.3, 1.55, -2.6], 46],
      [4.15, () => genHead().add(v3(0.55, 0.0, 1.35)), () => genHead().add(v3(0, -0.15, 0)), 42],
      [5.35, () => genHead().add(v3(0.4, -0.05, 1.15)), () => genHead().add(v3(0, -0.12, 0)), 42],
      [6.4, () => skHead().add(v3(-1.55, -0.25, 1.65)), () => skHead().add(v3(0, -0.5, 0)), 46],
      [7.3, () => skHead().add(v3(-1.35, -0.28, 1.45)), () => skHead().add(v3(0, -0.5, 0)), 45],
      [8.2, () => skHead().add(v3(-1.15, -0.3, 1.25)), () => skHead().add(v3(0, -0.5, 0)), 44],
      [9.2, [0.8, 1.45, -0.55], () => p1Head().add(v3(-0.05, -0.05, 0)), 44],
      [10.4, [0.75, 1.38, -1.15], () => TRAY.clone().lerp(p1Head(), 0.5), 40],
      [12.0, [0.85, 1.42, -1.2], () => p1Head().lerp(scrC3, 0.45), 40],
      [13.6, [0.95, 1.5, -1.45], () => p1Head().lerp(scrC3, 0.5), 42],
      [15.2, [0.7, 1.55, -1.0], () => p1Head().lerp(scrC3, 0.5), 42],
      [16.5, [0.75, 1.7, -0.55], () => p1Head().lerp(scrC3, 0.5), 46],
      [17.4, [0.3, 2.1, 3.0], () => coneW(-0.8, -0.15, 0), 50],     // whip to the cone under its cloth
      [18.6, [0.2, 1.75, 2.45], () => coneW(-0.6, -0.12, 0), 48],
      [19.7, () => coneW(1.0, 0.18, 0.05), () => coneW(-0.6, -0.12, 0), 44], // behind: three pigeons, three screens
      [20.5, () => coneW(0.6, 0.95, 0.9), () => coneW(-1.4, 0, 0), 46],
      [21.5, () => coneW(-2.45, 0.12, 0.65), () => coneW(-1.78, 0, 0), 40],  // the lenses in the nose
      [22.35, () => coneW(-1.2, 1.0, 0.25), () => coneW(-0.4, -0.1, 0), 46],
      [23.3, () => coneW(0.15, 0.45, 0.1), () => coneW(-0.64, -0.08, 0), 44], // over the middle pigeon's shoulder
      [24.4, () => coneW(-0.3, 0.3, 0.06), () => coneW(-0.66, -0.06, 0), 42],
      [J1, () => coneW(-0.5, 0.0, 0.0), () => coneW(-0.68, -0.04, 0), 40], // into the screen
    ] : [
      [J2, () => scrC3.clone().add(v3(0.11, 0.035, 0.07)), () => scrC3.clone(), 40],
      [37.0, () => p1Head().add(v3(0.55, 0.25, 0.8)), () => p1Head().lerp(scrC3, 0.4), 46],
      [37.9, [0.75, 1.85, 1.3], [-0.6, 1.35, -1.4], 54],         // reveal: the top brass
      [38.9, [0.1, 1.75, 0.35], [-0.45, 1.3, -2.1], 46],
      [39.6, [-0.1, 1.55, -0.65], [-0.5, 1.05, -2.05], 44],         // "Cancelled."
      [40.6, [-1.0, 1.8, -0.95], [-1.5, 1.8, -2.9], 44],
      [41.7, [-1.7, 2.0, -1.35], [-2.15, 2.1, -3.48], 44],        // the calendar flips
      [43.2, [-1.55, 1.95, -1.5], [-2.1, 2.05, -3.48], 44],
      [43.75, [0.2, 2.5, -0.8], [1.2, 1.5, -1.9], 48],
      [44.3, [1.35, 1.95, -0.65], [1.95, 1.3, -1.9], 46],          // electronics wake up
      [44.95, [1.05, 1.65, -0.7], [0.75, 1.25, -1.8], 44],
      [45.5, () => p1Head().add(v3(0.55, 0.2, 0.8)), () => p1Head().add(v3(0.2, -0.02, 0)), 42],
      [46.1, () => p1Head().add(v3(0.3, 0.12, 0.7)), () => p1Head().lerp(scrC3, 0.4), 41],
      [47.02, ...F0],
    ];
    const cam = camAt(keys, t);
    const subjects = [];
    if (t < 1.4 || t > 45.5 || (t > 9.4 && t < 15.9) || (t > 36.9 && t < 37.6)) subjects.push(['pigeon', p1Head(), p1.root]);
    if (t > 3.9 && t < 5.5) subjects.push(['general', genHead(), gen.root]);
    if (t > 6.4 && t < 8.3) subjects.push(['skinner', skHead(), sk.root]);
    if (t > 37.8 && t < 38.6) subjects.push(['general', genHead(), gen.root], ['skinner', skHead(), sk.root]);
    if (t > 39.3 && t < 39.8) subjects.push(['stamp', stamp.getWorldPosition(v3()), stamp]);
    if (t > 19.5 && t < 20.2) subjects.push(['cone pigeon', qp[1].head.getWorldPosition(v3()), qp[1].root]);
    if (t > 21.3 && t < 21.8) subjects.push(['lens', coneW(LENSES[0].x, LENSES[0].y, LENSES[0].z), cone]);
    return { cam, subjects };
  }
  return { scene, update, bloom: [0.9, 0.35, 0.45], exposure: 1.0, vignette: 0.45, handheld: 0.7 };
}
