// "What If I Jumped Into a Black Hole?" Episode 11, the fourth Big-Brain What If? story.
// The host (the creator's own 3D character, look unchanged; swim goggles pushed up on the forehead) is the confident
// half-right "big brain" on a diving board in space. Places, joined only by whip smears and a white flash (no hard cuts):
//   B  the diving board on a little asteroid, a glowing black hole far below and behind
//   W  a giant floating wristwatch, then a wall calendar flying through the years beside it
//   S  a small black hole: you fall feet first, the arrows, the noodle stretch
//   X  a space station: two friends at the window, then their telescope view: you freeze at the edge, go red, fade
//   G  a giant black hole: you drift past the edge in one piece; your torch beam bends back in
//   U  the Sun and Earth's orbit: the Sun shrinks into a black hole, Earth keeps going round, in the dark
// Our own cartoon space; no logos, flags or brand colours. Everything is a pure function of t.
//
// time map (events.json: your approved voice, 47.49 s, loops)
//   0.00 B  frame 1: you on the board, title; slow-mo backward dive; snap zoom "Genius." ........ whip 5.95
//   5.95 W  the watch: the second hand crawls; the calendar flies through the years ............... whip 12.72
//  12.72 S  a small black hole; you fall feet first; arrows; the stretch; THE noodle reaction ........ whip 24.62
//  24.62 X  the station window, your friends; the telescope: you freeze, go red, gone; a red photo .. whip 32.98
//  32.98 G  a giant black hole: no stretch; the torch beam bends back in ............................ white 38.96
//  38.96 U  the Sun shrinks into a black hole; Earth keeps orbiting, dark ............................ whip 45.42
//  45.42 B  back on the board: "Still genius. So tomorrow..."; whip 47.25 = frame 1
import * as THREE from 'three';
import { v3, lerp, smooth, smoother, ramp, mulberry, std, mesh, noOcclude, clamp, canvasTex } from './core.js';
import { makeHuman, exprAt, PRESETS } from './human.js';

// ---------------------------------------------------------------- timeline
const J = { W: 5.95, S: 12.72, X: 24.62, G: 32.98, U: 38.96, E: 45.42, LP: 47.25 };
const SJ = [
  { t: J.W, kind: 'whip', dir: Math.PI / 2 },     // your face -> the watch
  { t: J.S, kind: 'whip', dir: 0 },               // the calendar -> the small black hole
  { t: J.X, kind: 'whip', dir: 0 },               // the noodle -> the station
  { t: 27.3, kind: 'whip', dir: 0 },              // the friends -> their telescope view
  { t: J.G, kind: 'whip', dir: Math.PI / 2 },     // the red photo -> the giant black hole
  { t: J.U, kind: 'white', pre: 0.2, post: 0.3 }, // the beam -> the Sun
  { t: J.E, kind: 'whip', dir: 0 },               // Earth -> you on the board
  { t: J.LP, kind: 'whip', dir: 0 },              // "So tomorrow..." -> frame 1 (the loop)
];
export const JOINS = [];
export const BEATS = [
  [0.0, 'frame 1: you on the diving board in space, title'], [0.9, 'push in'], [1.92, 'tilt down: the black hole below'], [2.76, 'bounce on the board'], [3.5, 'slow-mo: the backward dive'],
  [4.27, 'snap zoom: Genius.'], [5.0, 'back to speed, falling away'], [5.95, 'whip: the giant watch'], [6.8, 'push to the second hand'], [7.67, 'the second hand crawls + tag'],
  [8.81, 'ripples: time slows'], [9.81, 'pull back: the calendar beside the watch'], [10.21, 'label ME: 1 HOUR'], [11.18, 'the calendar flies through the years'], [11.6, 'label EVERYONE: YEARS + sub-line'],
  [12.72, 'whip: a small black hole'], [13.59, 'you fall in, feet first'], [14.27, 'tag SMALL BLACK HOLE'], [15.1, 'push in'], [16.29, 'big arrow on your feet'], [16.67, 'tag TIDAL FORCE'], [17.49, 'small arrow on your head'],
  [18.5, 'crane up your body'], [19.26, 'the stretch'], [20.0, 'tag SPAGHETTIFICATION'], [20.8, 'pull back: the whole noodle'], [21.67, 'THE reaction: noodle face'], [22.73, 'snap zoom'], [23.55, 'proud fist up'],
  [24.62, 'whip: the space station window'], [25.69, 'push to the friends'], [26.43, 'over their shoulders'], [27.33, 'telescope view'], [28.17, 'you freeze at the edge + tag'], [29.01, 'snap in'],
  [30.18, 'you slowly turn red'], [31.16, 'red + tag'], [32.08, 'gone'], [32.3, 'the friend\'s photo: just red'], [32.98, 'whip: a giant black hole'], [33.75, 'you drift down, in one piece'],
  [34.15, 'tag GIANT: GENTLE AT THE EDGE'], [35.21, 'past the stretch zone'], [35.84, 'you switch on a torch'], [36.43, 'the beam goes up'], [37.23, 'it bends back in + tag'], [38.07, 'pull back'],
  [38.96, 'white flash: the Sun and Earth'], [40.22, 'tag IF'], [41.06, 'the Sun shrinks into a black hole'], [41.77, 'Earth keeps orbiting'], [42.61, 'tag SAME MASS = SAME ORBIT'], [43.6, 'crane around'],
  [44.76, 'dark'], [45.42, 'whip: you back on the board'], [45.85, 'smug + comment prompt'], [46.77, 'push in'], [47.25, 'whip to frame 1'],
];
const O = { B: v3(0, 0, 0), W: v3(3000, 0, 0), S: v3(-3000, 0, 0), X: v3(0, 0, -6000), G: v3(6000, 0, 0), U: v3(0, 0, 6000) };
const setOf = (t) => (t < J.W ? 'B' : t < J.S ? 'W' : t < J.X ? 'S' : t < J.G ? 'X' : t < J.U ? 'G' : t < J.E ? 'U' : 'B');
const D2R = Math.PI / 180;
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
// the world clock: slow-mo through the dive
const RATES = [[-99, 1], [3.5, 0.3], [4.9, 1]];
function wt(t, DUR) {
  if (t >= J.LP) return t - DUR;
  let w = 0;
  for (let i = 0; i < RATES.length; i++) {
    const a = Math.max(0, RATES[i][0]), b = i + 1 < RATES.length ? RATES[i + 1][0] : 1e9;
    if (t <= a) break;
    w += (Math.min(t, b) - a) * RATES[i][1];
  }
  return t < 0 ? t : w;
}
const JUMP_W = 3.5;                // the take-off, world time (= scene time: slow-mo starts here)

// ---------------------------------------------------------------- textures
const softTex = (inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.35)') => canvasTex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, inner); gr.addColorStop(0.35, mid); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
const diskTex = (seed = 1) => { const r = mulberry(seed); return canvasTex(1024, 1024, (g, w, h) => {
  g.clearRect(0, 0, w, h); const cx = w / 2;
  const gr = g.createRadialGradient(cx, cx, w * 0.17, cx, cx, w * 0.5);
  gr.addColorStop(0, 'rgba(255,250,230,1)'); gr.addColorStop(0.1, 'rgba(255,214,120,1)'); gr.addColorStop(0.35, 'rgba(255,140,40,0.95)'); gr.addColorStop(0.7, 'rgba(200,60,20,0.55)'); gr.addColorStop(1, 'rgba(120,20,10,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cx, w * 0.5, 0, 7); g.fill();
  g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(cx, cx, w * 0.17, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 700; i++) { const a = r() * 7, rr = w * (0.18 + 0.3 * r()); g.strokeStyle = `rgba(${r() > 0.5 ? '255,235,190' : '120,30,10'},${0.12 * r()})`; g.lineWidth = 2 + r() * 6; g.beginPath(); g.arc(cx, cx, rr, a, a + 0.3 + r() * 0.9); g.stroke(); }
}); };
const ringTex = () => canvasTex(512, 512, (g, w, h) => { g.clearRect(0, 0, w, h); const gr = g.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.5); gr.addColorStop(0, 'rgba(255,200,120,0)'); gr.addColorStop(0.35, 'rgba(255,225,170,1)'); gr.addColorStop(0.55, 'rgba(255,150,60,0.5)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const rockTex = (seed) => { const r = mulberry(seed); return canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#6d6560'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { g.fillStyle = r() > 0.5 ? `rgba(150,140,130,${0.4 * r()})` : `rgba(40,35,32,${0.5 * r()})`; g.beginPath(); g.arc(r() * w, r() * h, 2 + r() * 14, 0, 7); g.fill(); } }); };
const boardTex = () => canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#2f9bd6'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.fillRect(0, h * 0.08, w, h * 0.1); g.fillRect(0, h * 0.82, w, h * 0.1); const r = mulberry(4); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(255,255,255,${0.12 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); } });
const dialTex = () => canvasTex(1024, 1024, (g, w, h) => {
  const c = w / 2; g.fillStyle = '#fbf7ee'; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill();
  g.strokeStyle = '#1d2433'; g.lineWidth = 26; g.beginPath(); g.arc(c, c, c - 20, 0, 7); g.stroke();
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, L = i % 5 ? 28 : 70; g.lineWidth = i % 5 ? 8 : 18; g.beginPath(); g.moveTo(c + Math.sin(a) * (c - 60), c - Math.cos(a) * (c - 60)); g.lineTo(c + Math.sin(a) * (c - 60 - L), c - Math.cos(a) * (c - 60 - L)); g.stroke(); }
  g.fillStyle = '#1d2433'; g.font = '900 130px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [n, a] of [[12, 0], [3, 90], [6, 180], [9, 270]]) g.fillText(String(n), c + Math.sin(a * D2R) * (c - 210), c - Math.cos(a * D2R) * (c - 210) + 8);
  g.font = '900 54px Inter'; g.fillStyle = '#e8483b'; g.fillText('MY WATCH', c, c + 230);
});
const earthTex = () => { const r = mulberry(9); return canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#1f5fb8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.fillStyle = r() > 0.3 ? '#3f9a4a' : '#c9b072'; g.beginPath(); const x = r() * w, y = h * (0.2 + 0.6 * r()); g.ellipse(x, y, 30 + r() * 90, 20 + r() * 60, r() * 3, 0, 7); g.fill(); } g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h * 0.06); g.fillRect(0, h * 0.94, w, h * 0.06); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(r() * w, r() * h, 40 + r() * 70, 6 + r() * 8, r() * 0.4, 0, 7); g.fill(); } }); };
const sunTex = () => { const r = mulberry(12); return canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#ffb21f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,240,150,${0.5 * r()})` : `rgba(230,90,10,${0.4 * r()})`; g.beginPath(); g.arc(r() * w, r() * h, 2 + r() * 8, 0, 7); g.fill(); } }); };

// ---------------------------------------------------------------- a black hole (shadow + glowing disk + photon ring)
function makeBlackHole(R, { tilt = 0.28, diskOut = 3.2, seed = 1 } = {}) {
  const g = new THREE.Group();
  const hole = mesh(g, new THREE.SphereGeometry(R, 48, 32), new THREE.MeshBasicMaterial({ color: '#000000' }), [0, 0, 0], { cast: false, recv: false }); noOcclude(hole);
  const disk = mesh(g, new THREE.RingGeometry(R * 1.25, R * diskOut, 96, 1), new THREE.MeshBasicMaterial({ map: diskTex(seed), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), [0, 0, 0], { cast: false, recv: false });
  { const uv = disk.geometry.attributes.uv, p = disk.geometry.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * R * diskOut), 0.5 + p.getY(i) / (2 * R * diskOut)); }
  disk.rotation.x = -Math.PI / 2 + tilt; noOcclude(disk);
  const ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffd9a0' }));
  ring.scale.setScalar(R * 3.0); g.add(ring); noOcclude(ring); for (const o of [ring, disk]) o.userData.noDepth = true;
  // the lensed back of the disk: a thin arc over the top of the shadow
  const arc = mesh(g, new THREE.TorusGeometry(R * 1.18, R * 0.06, 8, 64, Math.PI), new THREE.MeshBasicMaterial({ color: '#ffcf7a', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }), [0, 0, 0], { cast: false, recv: false }); noOcclude(arc); arc.userData.noDepth = true;
  return { g, hole, disk, ring, arc, R, spin: (t) => { disk.rotation.z = -t * 0.25; } };
}
// a generic cartoon friend (no likeness): a round body, a round head, dot eyes
function makeFriend(color, seed) {
  const g = new THREE.Group(); const r = mulberry(seed);
  mesh(g, new THREE.CapsuleGeometry(0.2, 0.45, 8, 16), std(color, { roughness: 0.6 }), [0, 0.45, 0]);
  const hd = mesh(g, new THREE.SphereGeometry(0.16, 24, 16), std(['#c98a5f', '#e6b48e', '#8a5a3c'][Math.floor(r() * 3)], { roughness: 0.7 }), [0, 0.98, 0]);
  mesh(g, new THREE.SphereGeometry(0.165, 24, 16, 0, Math.PI * 2, 0, 1.3), std(['#2a1a12', '#5a3a1c', '#111'][Math.floor(r() * 3)], { roughness: 0.9 }), [0, 1.0, 0]);
  for (const s of [-1, 1]) { mesh(g, new THREE.SphereGeometry(0.02, 10, 8), std('#111'), [s * 0.055, 0.99, 0.15]); mesh(g, new THREE.CapsuleGeometry(0.055, 0.32, 6, 10), std(color, { roughness: 0.6 }), [s * 0.25, 0.55, 0.04]).rotation.z = s * 0.25; }
  return { g, hd };
}

// =====================================================================================================================
export function buildWorld(renderer, EVENTS, LINES) {
  const DUR = EVENTS.scene_end;
  JOINS.length = 0; JOINS.push(...SJ);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#03040c');
  const SETS = {};
  const mk = (k) => { const g = new THREE.Group(); g.position.copy(O[k]); scene.add(g); SETS[k] = g; return g; };

  // ---------------------------------------------------------------- stars (follow the camera) + lights
  const STARS = (() => { const r = mulberry(77), n = 5000, p = new Float32Array(n * 3), c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u); p.set([Math.cos(a) * s * 900, u * 900, Math.sin(a) * s * 900], i * 3); const k = 0.5 + 0.5 * r(), tint = r(); c.set([k * (tint > 0.8 ? 1 : 0.85), k * 0.9, k * (tint < 0.2 ? 0.8 : 1)], i * 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, depthWrite: false, fog: false })); pts.frustumCulled = false; noOcclude(pts); scene.add(pts); return pts; })();
  const NEB = new THREE.Mesh(new THREE.SphereGeometry(950, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, map: canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#03040c'; g.fillRect(0, 0, w, h); const r = mulberry(5); for (let i = 0; i < 60; i++) { const x = r() * w, y = h * (0.3 + 0.4 * r()), rr = 40 + r() * 140; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(${r() > 0.5 ? '90,50,140' : '30,70,140'},0.22)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); } }) }));
  NEB.frustumCulled = false; noOcclude(NEB); scene.add(NEB);
  const hemi = new THREE.HemisphereLight('#9fb6ff', '#2a1a10', 0.55); scene.add(hemi);
  const key = new THREE.DirectionalLight('#ffd2a0', 2.6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.015; key.shadow.radius = 2;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#8fb0ff', 1.2); scene.add(rim, rim.target);
  const bhL = new THREE.PointLight('#ff9a40', 0, 0, 1.2); scene.add(bhL);
  const placeDir = (L, pos, tgt, ext = 4) => { L.position.copy(pos); L.target.position.copy(tgt); L.target.updateMatrixWorld(); if (L.castShadow) { Object.assign(L.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 120 }); L.shadow.camera.updateProjectionMatrix(); } };
  { const pm = new THREE.PMREMGenerator(renderer); const es = new THREE.Scene(); es.background = new THREE.Color('#0b0d1c'); const l = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 8), new THREE.MeshBasicMaterial({ color: '#ff9a50' })); l.position.set(0, -20, -20); es.add(l); scene.environment = pm.fromScene(es, 0.04).texture; pm.dispose(); }
  scene.environmentIntensity = 0.6;

  // ================================================================ B: the diving board
  const BG = mk('B');
  const HB = v3(0, 0, 0), YB = 0;                       // you at the end of the board, facing the camera, back to the hole
  const board = mesh(BG, new THREE.BoxGeometry(0.56, 0.07, 3.4), new THREE.MeshStandardMaterial({ map: boardTex(), roughness: 0.45 }), [0, -0.035, 1.45]); board.userData.ground = true;
  mesh(BG, new THREE.BoxGeometry(0.6, 0.02, 3.42), std('#d9dde3', { metalness: 0.6, roughness: 0.3 }), [0, -0.08, 1.45]);
  const ROCK = mesh(BG, new THREE.DodecahedronGeometry(2.2, 2), new THREE.MeshStandardMaterial({ map: rockTex(3), roughness: 0.95, flatShading: true }), [0.2, -2.0, 4.6]);
  { const p = ROCK.geometry.attributes.position, r = mulberry(8); for (let i = 0; i < p.count; i++) { const k = 1 + (r() - 0.5) * 0.18; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.8, p.getZ(i) * k); } ROCK.geometry.computeVertexNormals(); }
  for (const x of [-0.2, 0.2]) mesh(BG, new THREE.CylinderGeometry(0.035, 0.035, 0.75, 10), std('#c9ced6', { metalness: 0.7, roughness: 0.3 }), [x, -0.45, 2.6]);
  const BHB = makeBlackHole(2.6, { tilt: 0.22, diskOut: 3.4, seed: 2 }); BHB.g.position.set(0, -7.5, -16); BG.add(BHB.g);

  // ================================================================ W: the watch and the calendar
  const WG = mk('W');
  const WATCH = new THREE.Group(); WG.add(WATCH);
  const caseM = std('#c9ced6', { metalness: 0.85, roughness: 0.25 });
  mesh(WATCH, new THREE.CylinderGeometry(0.62, 0.62, 0.14, 64).rotateX(Math.PI / 2), caseM, [0, 0, -0.04]);
  mesh(WATCH, new THREE.TorusGeometry(0.6, 0.035, 12, 64), caseM, [0, 0, 0.04]);
  mesh(WATCH, new THREE.CircleGeometry(0.58, 64), new THREE.MeshStandardMaterial({ map: dialTex(), roughness: 0.5 }), [0, 0, 0.035], { cast: false });
  mesh(WATCH, new THREE.BoxGeometry(0.1, 0.12, 0.08), caseM, [0.66, 0, 0]);
  for (const s of [-1, 1]) mesh(WATCH, new THREE.BoxGeometry(0.62, 1.6, 0.06), std('#222832', { roughness: 0.7 }), [0, s * 1.35, -0.06]);
  const hand = (len, wd, col, z) => { const p = new THREE.Group(); p.position.z = z; WATCH.add(p); mesh(p, new THREE.BoxGeometry(wd, len, 0.012), std(col, { roughness: 0.4 }), [0, len / 2 - 0.05, 0], { cast: false }); return p; };
  const HH = hand(0.3, 0.05, '#1d2433', 0.045), MH = hand(0.46, 0.035, '#1d2433', 0.055), SHd = hand(0.5, 0.014, '#e8483b', 0.065);
  mesh(WATCH, new THREE.CylinderGeometry(0.03, 0.03, 0.03, 16).rotateX(Math.PI / 2), std('#e8483b'), [0, 0, 0.07]);
  // the calendar: a big tear-off pad, redrawn as the years fly
  const CAL = new THREE.Group(); WG.add(CAL);
  const calCanvas = document.createElement('canvas'); calCanvas.width = 512; calCanvas.height = 640;
  const calTexture = new THREE.CanvasTexture(calCanvas); calTexture.colorSpace = THREE.SRGBColorSpace; let calYear = -1;
  const drawCal = (y, m) => { const g = calCanvas.getContext('2d'); g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 512, 640); g.fillStyle = '#e8483b'; g.fillRect(0, 0, 512, 150); g.fillStyle = '#fff'; g.font = '900 84px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(['JAN', 'MAR', 'MAY', 'JUL', 'SEP', 'NOV'][m % 6], 256, 80); g.fillStyle = '#1d2433'; g.font = '900 190px Inter'; g.fillText(String(y), 256, 330); g.font = '900 44px Inter'; g.fillStyle = '#6b7385'; g.fillText('ON EARTH', 256, 520); calTexture.needsUpdate = true; };
  drawCal(2026, 0);
  mesh(CAL, new THREE.BoxGeometry(0.86, 1.08, 0.12), std('#d9d2c2', { roughness: 0.8 }), [0, 0, -0.07]);
  mesh(CAL, new THREE.PlaneGeometry(0.8, 1.0), new THREE.MeshStandardMaterial({ map: calTexture, roughness: 0.7 }), [0, 0, 0.0], { cast: false });
  const PAGE = new THREE.Group(); PAGE.position.set(0, 0.5, 0.005); CAL.add(PAGE);
  const pageM = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.7, side: THREE.DoubleSide });
  mesh(PAGE, new THREE.PlaneGeometry(0.8, 1.0), pageM, [0, -0.5, 0], { cast: false });
  for (let i = 0; i < 5; i++) mesh(CAL, new THREE.TorusGeometry(0.03, 0.008, 6, 16), std('#8a8f99', { metalness: 0.7 }), [-0.3 + i * 0.15, 0.52, 0.01]);
  const BHW = makeBlackHole(6, { tilt: 0.3, seed: 4 }); BHW.g.position.set(-8, -10, -60); WG.add(BHW.g);

  // ================================================================ S: the small black hole
  const SG = mk('S');
  const BHS = makeBlackHole(1.1, { tilt: 0.24, diskOut: 3.6, seed: 6 }); SG.add(BHS.g);
  const arrowM = (c) => new THREE.MeshBasicMaterial({ color: c });
  const makeArrow = (len, rad, c) => { const g = new THREE.Group(); mesh(g, new THREE.CylinderGeometry(rad, rad, len, 16), arrowM(c), [0, -len / 2, 0], { cast: false }); mesh(g, new THREE.ConeGeometry(rad * 2.4, rad * 4, 20).rotateX(Math.PI), arrowM(c), [0, -len - rad * 2, 0], { cast: false }); noOcclude(g); SG.add(g); return g; };
  const ARF = makeArrow(0.6, 0.05, '#ff3b4e'), ARH = makeArrow(0.3, 0.025, '#ffd23a');

  // ================================================================ X: the space station + the far view
  const XG = mk('X');
  const ST = new THREE.Group(); XG.add(ST);
  const hullM = new THREE.MeshStandardMaterial({ color: '#e9edf2', roughness: 0.5, metalness: 0.2, side: THREE.DoubleSide });
  { const gap = 0.9; const hull = mesh(ST, new THREE.CylinderGeometry(1.6, 1.6, 6, 48, 1, true, Math.PI + gap / 2, Math.PI * 2 - gap).rotateZ(Math.PI / 2), hullM, [0, 0, 0]); hull.rotation.x = 0; }
  // the window wall fills the gap: a panel with a round hole, facing the far black hole (-z)
  { const s = new THREE.Shape(); s.moveTo(-3, -0.72); s.lineTo(3, -0.72); s.lineTo(3, 0.72); s.lineTo(-3, 0.72); s.lineTo(-3, -0.72); const hole = new THREE.Path(); hole.absarc(0, 0.05, 0.55, 0, Math.PI * 2, true); s.holes.push(hole);
    mesh(ST, new THREE.ShapeGeometry(s, 48), hullM, [0, 0, -1.43]);
    mesh(ST, new THREE.TorusGeometry(0.56, 0.05, 12, 64), std('#8a929e', { metalness: 0.7, roughness: 0.3 }), [0, 0.05, -1.43]); }
  for (const x of [-3, 3]) mesh(ST, new THREE.CircleGeometry(1.6, 48), hullM, [x, 0, 0]).rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
  for (const i of [-2, -1, 1, 2]) mesh(ST, new THREE.TorusGeometry(1.62, 0.04, 8, 48), std('#b9c0ca', { metalness: 0.6 }), [i * 1.3, 0, 0]).rotation.y = Math.PI / 2;
  for (const s of [-1, 1]) { const pn = mesh(ST, new THREE.BoxGeometry(2.6, 0.03, 1.0), std('#22355e', { metalness: 0.5, roughness: 0.3 }), [s * 5.0, 0.0, 0]); mesh(ST, new THREE.CylinderGeometry(0.04, 0.04, 2.0, 8).rotateZ(Math.PI / 2), std('#b9c0ca'), [s * 3.6, 0, 0]); void pn; }
  const floorX = mesh(ST, new THREE.BoxGeometry(5.8, 0.04, 2.0), std('#9aa2ad', { roughness: 0.8 }), [0, -1.0, 0.2]); floorX.userData.ground = true;
  const inLamp = new THREE.PointLight('#fff0d8', 2.2, 6, 1.5); inLamp.position.set(0, 0.9, 0.6); ST.add(inLamp);
  const F1 = makeFriend('#2bb3a3', 11), F2 = makeFriend('#8a5bd6', 13);
  F1.g.position.set(-0.32, -0.98, -0.75); F2.g.position.set(0.3, -0.98, -0.8); F1.g.rotation.y = Math.PI + 0.1; F2.g.rotation.y = Math.PI - 0.1; ST.add(F1.g, F2.g);
  const SCOPE = new THREE.Group(); ST.add(SCOPE); SCOPE.position.set(0.3, 0.12, -0.95);
  mesh(SCOPE, new THREE.CylinderGeometry(0.05, 0.07, 0.5, 16).rotateX(Math.PI / 2), std('#ffd23a', { roughness: 0.4 }), [0, 0, 0]);
  const BHX = makeBlackHole(3.0, { tilt: 0.2, diskOut: 3.4, seed: 8 }); BHX.g.position.set(0, -6, -80); XG.add(BHX.g);
  const FAR = v3(0, -6 + 3.0 + 0.25, -80 + 0.3);       // where you hang at the edge, seen from the station (feet)

  // ================================================================ G: the giant black hole
  const GGr = mk('G');
  const BHG = makeBlackHole(40, { tilt: 0.14, diskOut: 3.0, seed: 10 }); BHG.g.position.set(0, -44, -30); GGr.add(BHG.g);
  const TORCH = new THREE.Group();
  mesh(TORCH, new THREE.CylinderGeometry(0.022, 0.018, 0.2, 14), std('#e8483b', { roughness: 0.4 }), [0, 0, 0]);
  mesh(TORCH, new THREE.CylinderGeometry(0.03, 0.022, 0.05, 14), std('#c9ced6', { metalness: 0.8, roughness: 0.25 }), [0, 0.12, 0]);
  const lens = mesh(TORCH, new THREE.CircleGeometry(0.026, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff6c8' }), [0, 0.146, 0], { cast: false });
  // the beam: up, over and back down into the hole (drawn progressively)
  const BEAM_PTS = [v3(0, 0, 0), v3(0.1, 1.6, -0.6), v3(0.6, 3.4, -2.6), v3(1.4, 3.6, -6), v3(1.8, 1.2, -9), v3(1.6, -3.5, -11)];
  const beamCurve = new THREE.CatmullRomCurve3(BEAM_PTS);
  const beamGeo = new THREE.TubeGeometry(beamCurve, 200, 0.07, 10, false);
  const BEAM = mesh(GGr, beamGeo, new THREE.MeshBasicMaterial({ color: '#fff0a0', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }), [0, 0, 0], { cast: false, recv: false }); noOcclude(BEAM); BEAM.userData.noDepth = true;
  const BEAM2 = mesh(GGr, new THREE.TubeGeometry(beamCurve, 200, 0.22, 10, false), new THREE.MeshBasicMaterial({ color: '#ffd060', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }), [0, 0, 0], { cast: false, recv: false }); noOcclude(BEAM2); BEAM2.userData.noDepth = true;

  // ================================================================ U: the Sun and Earth's orbit
  const UG = mk('U');
  const SUN = mesh(UG, new THREE.SphereGeometry(0.6, 64, 32), new THREE.MeshBasicMaterial({ map: sunTex(), color: '#ffffff' }), [0, 0, 0], { cast: false, recv: false });
  const corona = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex('rgba(255,210,90,1)', 'rgba(255,150,30,0.35)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); corona.scale.setScalar(2.6); UG.add(corona); noOcclude(corona); corona.userData.noDepth = true;
  const BHU = makeBlackHole(0.09, { tilt: 0.5, diskOut: 4, seed: 14 }); UG.add(BHU.g);
  const ORB_R = 1.9;
  const orbit = mesh(UG, new THREE.TorusGeometry(ORB_R, 0.012, 6, 200).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8fb4ff', transparent: true, opacity: 0.55 }), [0, 0, 0], { cast: false }); noOcclude(orbit);
  const EARTH = mesh(UG, new THREE.SphereGeometry(0.22, 48, 32), new THREE.MeshStandardMaterial({ map: earthTex(), roughness: 0.7 }), [ORB_R, 0, 0]);
  const sunL = new THREE.PointLight('#fff1d0', 40, 0, 1.6); UG.add(sunL);
  const W_E = 0.55;                                      // Earth's (cartoon) orbit speed, rad/s: the same before and after

  // ================================================================ the host (+ goggles pushed up on the forehead)
  const host = makeHuman(PRESETS.host, 7); scene.add(host.root);
  host.root.rotation.order = 'YXZ';
  host.root.traverse((o) => { if (o.material && o.material.sheen !== undefined && o.material.emissive) o.material.emissive.multiplyScalar(0.25); });
  const blob = host.root.children.find((c) => c.isMesh && c.material && c.material.depthWrite === false); if (blob) blob.visible = false;
  host.update(0, {}); host.root.updateMatrixWorld(true);
  const SC = host.root.children[0].scale.x;
  { // goggles: two lenses on the forehead just above the eyes, a strap around the head
    const G = new THREE.Group(); host.head.add(G);
    const eL = host.eyes.map((E) => host.head.worldToLocal(E.grp.getWorldPosition(v3())));
    const mid = eL[0].clone().add(eL[1]).multiplyScalar(0.5), half = eL[0].distanceTo(eL[1]) / 2;
    const bb = new THREE.Box3(); host.head.traverse((m) => { if (m.isMesh && m.geometry) { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); bb.union(b); } });
    const hc = host.head.worldToLocal(bb.getCenter(v3())); const hs = bb.getSize(v3()).multiplyScalar(1 / host.head.getWorldScale(v3()).x);
    const up = half * 1.4;
    const fwd = mid.clone().sub(hc).setY(0).normalize();
    const rx = hs.x / 2 * 0.74, rz = hs.z / 2 * 0.8;
    const strap = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 48).rotateX(Math.PI / 2), std('#1d2433', { roughness: 0.6 })); strap.scale.set(rx, 0.12 * rx, rz); strap.position.set(hc.x, mid.y + up, hc.z); G.add(strap);
    const lensM = new THREE.MeshPhysicalMaterial({ color: '#4fd2ff', roughness: 0.08, metalness: 0.1, transmission: 0, clearcoat: 1, transparent: true, opacity: 0.85 });
    for (const s of [-1, 1]) {
      const c = mid.clone().addScaledVector(fwd, 0).add(v3(s * half * 1.05, up + half * 0.15, 0));
      const dz = Math.sqrt(Math.max(0, 1 - ((c.x - hc.x) / rx) ** 2)) * rz;   // on the head's curve
      c.z = hc.z + Math.sign(fwd.z || 1) * (dz + half * 0.12);
      const rimG = new THREE.Mesh(new THREE.TorusGeometry(half * 0.78, half * 0.17, 10, 32), std('#e8483b', { roughness: 0.4 })); rimG.position.copy(c); rimG.lookAt(host.head.localToWorld(c.clone().addScaledVector(fwd, 1))); rimG.quaternion.premultiply(host.head.getWorldQuaternion(new THREE.Quaternion()).invert());
      G.add(rimG);
      const ln = new THREE.Mesh(new THREE.CircleGeometry(half * 0.78, 24), lensM); ln.position.copy(c).addScaledVector(fwd, half * 0.02); ln.quaternion.copy(rimG.quaternion); G.add(ln);
    }
  }
  host.arms.R.hand.root.add(TORCH); TORCH.visible = false;
  const SAMP = [];
  host.root.traverse((m) => { if (!m.isMesh || !m.geometry?.attributes?.position) return; const mat = Array.isArray(m.material) ? m.material[0] : m.material; if (mat && (mat.depthWrite === false || (mat.transparent && mat.opacity < 0.5))) return; const n = Math.min(64, m.geometry.attributes.position.count), st = m.geometry.attributes.position.count / n; const idx = []; for (let k = 0; k < n; k++) idx.push(Math.floor(k * st)); SAMP.push([m, idx]); });
  const _v = v3();
  const lowest = () => { let lo = 1e9; for (const [m, idx] of SAMP) { let vis = true; for (let p = m; p; p = p.parent) if (!p.visible) { vis = false; break; } if (!vis) continue; const pa = m.geometry.attributes.position; for (const i of idx) { _v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); if (_v.y < lo) lo = _v.y; } } return lo; };
  // tint (for "slowly going red"): every host material, its own colour kept
  const HMATS = []; host.root.traverse((m) => { if (!m.isMesh) return; for (const mt of [].concat(m.material)) if (mt && mt.color && !HMATS.find((x) => x[0] === mt)) HMATS.push([mt, mt.color.clone(), mt.transparent, mt.opacity, mt.emissive ? mt.emissive.clone() : null]); });
  const RED = new THREE.Color('#c0140c');
  const tint = (red, fade) => { for (const [mt, c, tr, op, em] of HMATS) { if (mt === lensM_ref()) continue; mt.color.copy(c).lerp(RED, red * 0.85); if (mt.emissive && em) mt.emissive.copy(em).lerp(new THREE.Color('#5a0000'), red); mt.transparent = fade > 0 ? true : tr; mt.opacity = op * (1 - fade); mt.depthWrite = fade > 0.5 ? false : mt.depthWrite; } };
  const lensM_ref = () => null;
  const untint = () => { for (const [mt, c, tr, op, em] of HMATS) { mt.color.copy(c); if (em) mt.emissive.copy(em); mt.transparent = tr; mt.opacity = op; } };
  const headW = () => host.head.getWorldPosition(v3());
  const VO = EVENTS.vo;
  const talkAt = (t) => { for (const k in VO) { const L = LINES[k]; if (!L || !L.env) continue; const s = VO[k]; if (t >= s && t < s + L.duration) return clamp(L.env[Math.min(L.env.length - 1, Math.floor((t - s) * 60))] * 1.1, 0, 1); } return 0; };
  const EXL = [[0, 'smug'], [2.7, 'excited'], [4.1, 'proudChin'], [12.72, 'proud'], [15.7, 'deadpan'], [19.3, 'worried'], [21.6, 'ohno'], [23.5, 'proudChin'], [24.62, 'deadpan'],
    [33.0, 'smug'], [36.3, 'deadpan'], [37.3, 'nervous'], [45.42, 'smug'], [46.2, 'proudChin'], [46.7, 'sly']];
  const LOOPEX = [[-9, 'sly'], [-0.3, 'smug']];
  const REST = [0.06, 0.12, 0.3, 0];
  const loc = (pos, yaw, x, y, z) => v3(x, y, z).applyAxisAngle(v3(0, 1, 0), yaw).add(pos);
  const PP = () => (typeof window !== 'undefined' && window.__P) || {};
  function place(t, { hip, yaw, floor = 0, clear = 0.002, expr, look, nod = 0, turn = 0, tilt = 0, arms, lean = 0 }) {
    host.root.scale.set(1, 1, 1);
    for (let it = 0; it < 3; it++) {
      host.root.rotation.set(0, yaw, 0);
      if (it === 0) host.root.position.set(hip.x, floor, hip.z);
      host.root.updateMatrixWorld(true);
      host.update(t, { expr, look, talk: talkAt(t), nod, turn, tilt, lean, arms: typeof arms === 'function' ? arms() : arms });
      host.root.updateMatrixWorld(true);
      host.root.position.y += floor + clear - lowest() + (PP().sink ?? 0);
      host.root.updateMatrixWorld(true);
    }
    host.root.visible = true;
  }
  // in the air: the root (feet) at pos, a body stretch k along the body
  function fly(t, { pos, yaw = 0, pitch = 0, k = 1, expr, look, nod = 0, arms, lean = 0 }) {
    host.root.position.copy(pos); host.root.rotation.set(pitch, yaw, 0); host.root.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k));
    host.root.updateMatrixWorld(true);
    host.update(t, { expr, look, talk: talkAt(t), nod, lean, arms });
    host.root.updateMatrixWorld(true);
    host.root.visible = true;
  }
  const ARMS = {
    rest: { L: { fk: REST, grip: 0.35 }, R: { fk: REST, grip: 0.35 } },
    hips: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 } },
    up: { L: { fk: [2.7, 0.35, 0.2, 0], grip: 0.2, spread: 0.6 }, R: { fk: [2.7, 0.35, 0.2, 0], grip: 0.2, spread: 0.6 } },
    wide: { L: { fk: [0.5, 1.2, 0.3, 0], grip: 0.1, spread: 1 }, R: { fk: [0.5, 1.2, 0.3, 0], grip: 0.1, spread: 1 } },
    fist: { L: { fk: REST, grip: 0.35 }, R: { fk: [2.5, 0.25, 0.9, 0], grip: 1.0 } },
    torch: { L: { fk: [0.4, 0.5, 0.6, 0], grip: 0.3 }, R: { fk: [1.4, 0.1, 0.5, 0], grip: 0.85 } },
  };
  const blendArms = (a, b, k) => { const o = {}; for (const s of ['L', 'R']) o[s] = { fk: a[s].fk.map((x, i) => lerp(x, b[s].fk[i], k)), grip: lerp(a[s].grip, b[s].grip, k), spread: lerp(a[s].spread || 0, b[s].spread || 0, k) }; return o; };

  // B: standing, a bounce, then the backward dive (in world time)
  function hostBoard(t, ht, cam) {
    const w = wt(t, DUR);
    const ex = ht < 0 ? LOOPEX : EXL;
    const look = cam.position.clone();
    if (ht < 0 || ht >= J.E || w < JUMP_W - 0.35) {
      const bounce = ht >= 2.7 && ht < 3.45 ? Math.abs(Math.sin((ht - 2.7) / 0.75 * Math.PI * 2)) * 0 : 0; void bounce;
      const arms = ht >= J.E && ht < 46.1 ? ARMS.hips : ht >= 2.4 && ht < J.E ? blendArms(ARMS.rest, ARMS.wide, smooth(ramp(ht, 2.4, 2.8))) : ARMS.hips;
      place(t, { hip: HB, yaw: YB, expr: exprAt(ex, ht), look, nod: ht >= 1.9 && ht < 2.6 ? 0.3 : 0.03, arms });
      return true;
    }
    // the dive: a crouch, then up and backwards over the black hole
    const tau = w - JUMP_W;
    if (tau < 0) { const c = smooth(ramp(w, JUMP_W - 0.35, JUMP_W)); place(t, { hip: HB, yaw: YB, expr: exprAt(ex, ht), look, nod: 0.05, arms: blendArms(ARMS.wide, ARMS.up, c), lean: 0.15 * c }); return true; }
    const y = 2.6 * tau - 4.9 * tau * tau, z = -1.1 * tau;
    fly(t, { pos: v3(HB.x, ROOTY0 + Math.max(0, y) + Math.min(0, y), HB.z + z), yaw: YB, pitch: -0.55 * smooth((tau - 0.15) / 1.0), expr: exprAt(ex, ht), look, nod: -0.1, arms: ARMS.up });
    return { air: true };
  }

  // head positions for the camera keys
  place(0, { hip: HB, yaw: YB, arms: ARMS.hips }); const HEADB = headW(); const ROOTY0 = host.root.position.y;
  host.root.visible = false;

  // ================================================================ the fall in S (scene time): feet at y = sY(t), stretch k(t)
  const sY = (t) => lerp(6.2, 3.1, smooth(ramp(t, 12.9, 24.6)));
  const sK = (t) => 1 + 2.3 * smoother(ramp(t, 19.2, 20.7)) + 0.12 * Math.sin((t - 20.7) * 7) * Math.exp(-Math.max(0, t - 20.7) * 2) * (t > 20.7 ? 1 : 0);
  const SFEET = (t) => O.S.clone().add(v3(0, sY(t), 0));
  // X: you at the edge, seen from the station: slowing down, then stopped
  const xY = (t) => 0.25 + 2.2 * Math.exp(-Math.max(0, t - 26.8) * 1.3);
  // G: drifting down past the edge of the giant black hole
  const gPos = (t) => O.G.clone().add(v3(0, lerp(3.0, -1.2, smooth(ramp(t, 33.0, 38.9))), 0));

  // ================================================================ camera keys [t, pos, look, fov, roll(deg)]
  const Bp = (x, y, z) => HEADB.clone().add(v3(x, y, z));
  const Wp = (x, y, z) => O.W.clone().add(v3(x, y, z)), Xp = (x, y, z) => O.X.clone().add(v3(x, y, z)), Up = (x, y, z) => O.U.clone().add(v3(x, y, z));
  const Sp = (x, y, z) => O.S.clone().add(v3(x, y, z)), Gp = (x, y, z) => O.G.clone().add(v3(x, y, z));
  const K0 = [0.0, Bp(0.8, -0.05, 2.9), Bp(0, -0.05, 0), 52, 0];
  const KM = [-0.6, Bp(0.95, 0.0, 3.2), Bp(0, -0.05, 0), 54, 0];
  const KEYS = [
    // ---- B1: frame 1; push in; look down at the hole; the dive; "Genius."
    KM, K0,
    [1.6, Bp(0.55, -0.1, 2.2), Bp(0, -0.2, 0), 50, 0],
    [2.5, Bp(0.9, 0.7, 2.9), Bp(0, -1.4, -1.6), 56, 0],
    [3.5, Bp(0.8, 0.0, 2.3), Bp(0, -0.4, -0.2), 50, 0],
    [4.15, Bp(0.6, 0.2, 1.7), Bp(0, 0.05, -0.35), 44, 0],
    [4.35, Bp(0.35, 0.35, 0.95), Bp(0, 0.25, -0.4), 34, 0],
    [5.0, Bp(0.4, 0.2, 1.3), Bp(0, -0.1, -0.7), 38, 0],
    [5.94, Bp(0.7, -0.2, 2.0), Bp(0, -1.4, -1.4), 46, 0],
    // ---- W: the watch, then the calendar beside it
    [5.96, Wp(0.15, 0.1, 2.0), Wp(0, 0, 0), 40, 0],
    [7.6, Wp(0.05, 0.05, 1.45), Wp(0, 0.05, 0), 38, 0],
    [9.2, Wp(0.0, 0.05, 1.25), Wp(0, 0.05, 0), 36, -3],
    [9.9, Wp(0.4, 0.05, 2.2), Wp(0.5, 0, 0), 42, 0],
    [12.71, Wp(0.5, 0.0, 2.9), Wp(0.5, 0, 0), 44, 0],
    // ---- S: the small black hole and the fall (keys follow your body's middle)
    ...[[12.73, 0.5, -1.8, 10.0, -2.2, 50], [14.3, 0.4, -1.4, 8.6, -1.9, 48], [16.0, 0.3, -0.5, 4.2, -0.3, 44], [17.6, 0.3, 0.3, 3.0, 0.0, 44],
      [19.2, 0.4, 0.6, 4.6, 0.5, 46], [20.8, 0.6, 2.0, 9.0, 1.8, 54], [21.75, 0.3, 4.3, 3.0, 4.1, 40], [22.75, 0.15, 4.35, 1.7, 4.2, 34], [24.61, 0.4, 4.1, 4.6, 3.9, 42]]
      .map(([tk, x, dy, z, ly, f]) => { const c = sY(tk) + 0.9; return [tk, Sp(x, c + dy, z), Sp(0, c + ly, 0), f, 0]; }),
    // ---- X: the station, then the telescope
    [24.63, Xp(1.6, 0.9, -6.0), Xp(0, 0, -1.4), 44, 0],
    [25.9, Xp(0.6, 0.4, -3.6), Xp(0, -0.35, -1.4), 40, 0],
    [27.29, Xp(0.15, 0.1, -3.0), Xp(0, -0.1, -1.4), 40, 0],
    [27.31, Xp(0.0, 0.12, -1.2), FAR.clone().add(O.X).add(v3(0, 3.0, 0)), 30, 0],
    [27.9, Xp(0.0, 0.12, -1.2), FAR.clone().add(O.X).add(v3(0, 1.6, 0)), 9, 0],
    [29.0, Xp(0.0, 0.12, -1.2), FAR.clone().add(O.X).add(v3(0, 1.0, 0)), 4.5, 0],
    [32.97, Xp(0.0, 0.12, -1.2), FAR.clone().add(O.X).add(v3(0, 0.9, 0)), 4.0, 0],
    // ---- G: the giant black hole (keys follow you down)
    ...[[32.99, 1.6, 1.6, 5.2, -0.6, 50], [34.8, 1.1, 0.3, 4.2, -0.1, 46], [35.8, 1.0, 0.1, 3.4, 0.1, 44], [36.6, 2.2, 0.4, 4.8, 1.2, 54], [38.95, 3.4, 0.8, 7.5, 0.6, 60]]
      .map(([tk, x, dy, z, ly, f]) => { const c = gPos(tk).y + 0.9; return [tk, v3(O.G.x + x, c + dy, O.G.z + z), v3(O.G.x + 0.3, c + ly, O.G.z - 1.0), f, 0]; }),
    // ---- U: the Sun and Earth
    [38.97, Up(0.0, 4.7, 7.3), Up(0, -0.9, 0), 46, 0],
    [41.0, Up(0.4, 5.1, 8.1), Up(0, -0.9, 0), 48, 0],
    [43.6, Up(3.1, 6.0, 7.3), Up(0, -0.9, 0), 50, 0],
    [45.41, Up(4.7, 6.2, 5.5), Up(0, -0.9, 0), 52, 0],
    // ---- B2: back on the board
    [45.43, Bp(1.1, 0.0, 2.8), Bp(0, -0.35, 0), 50, 0],
    [46.5, Bp(0.7, -0.1, 2.1), Bp(0, -0.3, 0), 48, 0],
    [47.24, Bp(0.95, -0.1, 2.6), Bp(0, -0.3, 0), 52, 0],
  ];
  const LK = [[J.LP + 0.01 - DUR, Bp(1.1, 0.0, 2.9), Bp(0, -0.3, 0), 54, 0], KM, K0, KEYS[3]];
  function herm(keys, t, idx) {
    const n = keys.length, V3 = (a) => v3(a[0], a[1], a[2]);
    if (t <= keys[0][0]) return V3(keys[0][idx]);
    if (t >= keys[n - 1][0]) return V3(keys[n - 1][idx]);
    let i = 0; while (keys[i + 1][0] < t) i++;
    const seg = (j) => V3(keys[j + 1][idx]).sub(V3(keys[j][idx])).divideScalar(keys[j + 1][0] - keys[j][0]);
    const tan = (j) => {
      if (j === 0 || j === n - 1) return v3();
      const a2 = seg(j - 1), b2 = seg(j);
      const m = V3(keys[j + 1][idx]).sub(V3(keys[j - 1][idx])).divideScalar(keys[j + 1][0] - keys[j - 1][0]);
      const lim = 1.6 * Math.min(a2.length(), b2.length());
      if (a2.dot(b2) <= 0) return v3();
      return m.length() > lim ? m.setLength(lim) : m;
    };
    const t0 = keys[i][0], t1 = keys[i + 1][0], dt = t1 - t0;
    const p0 = V3(keys[i][idx]), p1 = V3(keys[i + 1][idx]);
    const m0 = tan(i).multiplyScalar(dt), m1 = tan(i + 1).multiplyScalar(dt);
    const u = (t - t0) / dt, u2 = u * u, u3 = u2 * u;
    return p0.multiplyScalar(2 * u3 - 3 * u2 + 1).add(m0.multiplyScalar(u3 - 2 * u2 + u)).add(p1.multiplyScalar(-2 * u3 + 3 * u2)).add(m1.multiplyScalar(u3 - u2));
  }
  function camKeys(list, t) {
    const ev = list.map((k) => [k[0], [k[1].x, k[1].y, k[1].z], [k[2].x, k[2].y, k[2].z], [k[3], k[4] || 0, 0]]);
    const fr = herm(ev, t, 3);
    return { pos: herm(ev, t, 1), look: herm(ev, t, 2), fov: fr.x, roll: fr.y * D2R };
  }
  function segKeys(t) { let lo = -1e9, hi = 1e9; for (const j of SJ) { if (t < j.t) hi = Math.min(hi, j.t); else lo = Math.max(lo, j.t); } return KEYS.filter((k) => k[0] >= lo && k[0] < hi); }
  const HITS = [1.92, 3.5, 4.27, 7.67, 10.21, 11.18, 14.27, 16.29, 17.49, 19.26, 21.67, 22.73, 23.55, 28.17, 31.16, 32.3, 34.15, 37.23, 40.22, 41.06, 42.61, 45.85];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const SHAKE = [[3.5, 0.25, 0.006], [19.26, 0.3, 0.012], [21.67, 0.3, 0.01], [41.06, 0.3, 0.02]];
  const shake = (t) => { const v = v3(); for (const [a, d, amp] of SHAKE) { const k = t > a && t < a + d * 4 ? Math.exp(-(t - a) / d) * amp : 0; v.add(v3(Math.sin(t * 91) * k, Math.sin(t * 77 + 1) * k * 0.8, Math.sin(t * 63 + 2) * k * 0.5)); } return v; };
  function camRaw(t) {
    if (t < J.LP) { const c = camKeys(segKeys(t), t); if (!(t > 27.8 && t < J.G)) c.fov *= 1 - 0.07 * punch(t, HITS); c.pos.add(shake(t)); return c; }
    return camKeys(LK, t - DUR);
  }

  // ================================================================ per-set updates
  const space = (cam, tgt, kPos, kI = 2.6, ext = 4) => {
    STARS.position.copy(cam.position); NEB.position.copy(cam.position);
    scene.background.set('#03040c'); scene.environmentIntensity = 0.6;
    hemi.color.set('#9fb6ff'); hemi.groundColor.set('#3a2010'); hemi.intensity = 0.55;
    placeDir(key, kPos, tgt, ext); key.intensity = kI; key.color.set('#ffd2a0');
    placeDir(rim, tgt.clone().add(v3(-4, 3, -6)), tgt); rim.intensity = 1.2; bhL.intensity = 0;
  };
  function updBoard(t, cam) {
    const loop = t >= J.LP, ht = loop ? t - DUR : t;
    space(cam, HB.clone().add(v3(0, 1, 0)), v3(3, 5, 6), 2.8, 3);
    bhL.position.set(0, -4, -12); bhL.intensity = 30; bhL.color.set('#ff9a40');
    BHB.spin(t);
    const st = hostBoard(t, ht, cam);
    const focus = []; let fd;
    const h = headW();
    if (st === true || (st && st.air && t < 5.2)) { focus.push(['you', h, host.root]); }
    fd = cam.position.distanceTo(h);
    return { focus, fd, air: st && st.air };
  }
  function updWatch(t, cam) {
    space(cam, Wp(0, 0, 0), Wp(2, 3, 5), 2.4, 3);
    BHW.spin(t);
    // the watch slides left when the calendar comes in
    const split = smooth(ramp(t, 9.7, 10.3));
    WATCH.position.set(lerp(0, -0.05, split), 0, 0); WATCH.scale.setScalar(lerp(1, 0.75, split));
    CAL.position.set(lerp(2.4, 1.05, split), lerp(0.4, 0.0, split), 0); CAL.rotation.y = lerp(-0.6, -0.12, split); CAL.visible = t > 9.6;
    // the hands: the second hand crawls (time slows); one hour on the minute hand during "one hour for me"
    const sec = 7.2 + (t - 5.95) * lerp(1, 0.12, smooth(ramp(t, 7.4, 9.0)));
    SHd.rotation.z = -sec / 60 * Math.PI * 2;
    const hr = smooth(ramp(t, 10.0, 12.6));
    MH.rotation.z = -(0.25 + hr) * Math.PI * 2; HH.rotation.z = -(10.25 + hr) / 12 * Math.PI * 2;
    WATCH.rotation.z = t > 8.6 && t < 9.6 ? 0.03 * Math.sin((t - 8.6) * 12) * (1 - ramp(t, 8.6, 9.6)) : 0;
    // the calendar flies through the years from "years"
    const yk = smooth(ramp(t, 11.1, 12.6));
    const yy = Math.floor(2026 + yk * 74), mm = Math.floor(t * 18);
    if (yy * 12 + (mm % 6) !== calYear) { calYear = yy * 12 + (mm % 6); drawCal(yy, mm); }
    const flip = t > 11.1 && t < 12.65 ? (t * 9) % 1 : t > 10.2 && t < 11.1 ? ramp(t, 10.2, 10.8) : 0;
    PAGE.rotation.x = flip * Math.PI * 0.95; PAGE.visible = flip > 0.01 && flip < 0.99;
    const p = t < 9.55 ? Wp(0, 0, 0) : Wp(0.5, 0, 0);
    return { focus: [[t < 9.55 ? 'watch' : 'watch + calendar', p, null]], fd: cam.position.distanceTo(p) };
  }
  function updSmall(t, cam) {
    space(cam, Sp(0, 6, 0), Sp(3, 9, 6), 2.2, 6);
    bhL.position.copy(Sp(0, 0.6, 0.8)); bhL.intensity = 40; bhL.color.set('#ff9a40');
    BHS.spin(t);
    const k = sK(t), feet = SFEET(t);
    const fistK = smooth(ramp(t, 23.5, 23.8));
    const arms = t < 21.6 ? blendArms(ARMS.hips, ARMS.wide, smooth(ramp(t, 15.8, 16.3)) * (1 - smooth(ramp(t, 18.4, 19.0)))) : blendArms(ARMS.wide, ARMS.fist, fistK);
    const look = t > 16.0 && t < 16.9 ? feet.clone() : cam.position.clone();
    fly(t, { pos: feet, yaw: 0.12 * Math.sin(t * 0.7), k, expr: exprAt(EXL, t), look, nod: t > 16.0 && t < 16.9 ? 0.5 : 0.02, arms });
    // arrows: big on the feet, small on the head
    const hd = headW();
    const af = pop(t, 16.29, 0.3) * (1 - smooth(ramp(t, 19.0, 19.3))), ah = pop(t, 17.49, 0.3) * (1 - smooth(ramp(t, 19.0, 19.3)));
    ARF.visible = af > 0.01; ARH.visible = ah > 0.01;
    ARF.position.copy(feet).sub(O.S).add(v3(0.32, -0.02, 0.1)); ARF.scale.setScalar(Math.max(0.001, af) * (1 + 0.08 * Math.sin(t * 14)));
    ARH.position.copy(hd).sub(O.S).add(v3(0.36, 0.1, 0.1)); ARH.scale.setScalar(Math.max(0.001, ah));
    const focus = [['you', hd, host.root]];
    return { focus, fd: cam.position.distanceTo(hd), air: true };
  }
  function updStation(t, cam) {
    space(cam, Xp(0, 0, -1), Xp(4, 6, 4), 2.6, 5);
    bhL.intensity = 0;
    BHX.spin(t);
    F1.hd.rotation.y = Math.sin(t * 1.3) * 0.15; F2.hd.rotation.x = t > 27.2 ? 0.1 : 0;
    const scope = t >= 27.3;
    // you, far away at the edge (seen through the telescope): slowing, red, gone
    const feet = FAR.clone().add(O.X).add(v3(0, xY(t), 0));
    const red = smooth(ramp(t, 30.2, 31.4)), gone = smooth(ramp(t, 31.84, 32.5));
    if (t > 26.3 && gone < 0.999) {
      fly(t, { pos: feet, yaw: 0.2, k: 1.25, expr: exprAt([[0, 'proud'], [30.4, 'deadpan']], t), look: Xp(0, 0, 0), nod: 0, arms: ARMS.wide });
      tint(red, gone);
    }
    const focus = []; let fd;
    if (scope) { const h = headW(); if (t < 31.9) focus.push(['you (far)', h, host.root]); fd = cam.position.distanceTo(h); }
    else { const p = Xp(0, 0.0, -1.0); focus.push(['friends', p, ST]); fd = cam.position.distanceTo(p); }
    return { focus, fd, air: true, actor: false };
  }
  function updGiant(t, cam) {
    space(cam, Gp(0, 1, 0), Gp(3, 6, 6), 2.0, 5);
    bhL.position.copy(Gp(0, -6, -6)); bhL.intensity = 300; bhL.color.set('#ff9a40');
    BHG.spin(t * 0.3);
    const torchOn = t >= 35.84;
    TORCH.visible = torchOn;
    const arms = torchOn ? blendArms(ARMS.wide, ARMS.torch, smooth(ramp(t, 35.84, 36.2))) : ARMS.wide;
    const feet = gPos(t);
    fly(t, { pos: feet, yaw: 0.35, k: 1, expr: exprAt(EXL, t), look: t > 36.4 && t < 37.6 ? Gp(1.4, 3.6, -6) : cam.position.clone(), nod: t > 36.4 && t < 37.6 ? -0.35 : 0.02, arms });
    if (torchOn) { TORCH.position.set(0, -0.06 / SC, 0.0); TORCH.rotation.set(0, 0, 0); TORCH.scale.setScalar(1 / SC); }
    // the beam starts at the torch and draws out
    host.root.updateMatrixWorld(true);
    const tip = lens.getWorldPosition(v3());
    const draw = smooth(ramp(t, 36.3, 38.2));
    BEAM.visible = BEAM2.visible = t > 36.3;
    BEAM.position.copy(tip).sub(O.G); BEAM2.position.copy(BEAM.position);
    const n = beamGeo.index.count; const c = Math.floor(n * draw / 6) * 6; BEAM.geometry.setDrawRange(0, c); BEAM2.geometry.setDrawRange(0, c);
    const h = headW();
    return { focus: [['you', h, host.root]], fd: cam.position.distanceTo(h), air: true };
  }
  function updSun(t, cam) {
    STARS.position.copy(cam.position); NEB.position.copy(cam.position);
    const sh = smoother(ramp(t, 41.0, 41.7)), dark = smooth(ramp(t, 41.2, 42.0));
    SUN.scale.setScalar(Math.max(0.001, lerp(1, 0.05, sh))); SUN.visible = sh < 0.98;
    corona.scale.setScalar(2.6 * lerp(1, 0.05, sh)); corona.material.opacity = 1 - sh;
    BHU.g.visible = sh > 0.6; BHU.g.scale.setScalar(smooth(ramp(sh, 0.6, 1))); BHU.spin(t);
    sunL.intensity = 40 * (1 - dark);
    hemi.color.set('#6f86c6'); hemi.groundColor.set('#0a0a14'); hemi.intensity = lerp(0.25, 0.12, dark); key.intensity = 0; rim.intensity = 0; bhL.intensity = 0;
    scene.environmentIntensity = lerp(0.3, 0.08, dark);
    const a = (t - 38.96) * W_E + 1.1;
    EARTH.position.set(Math.cos(a) * ORB_R, 0, Math.sin(a) * ORB_R); EARTH.rotation.y = t * 1.5;
    const e = EARTH.getWorldPosition(v3());
    const sp = Up(0, 0, 0);
    return { focus: [['Earth', e, EARTH], ...(t < 41.6 ? [['Sun', sp, SUN]] : [])], fd: cam.position.distanceTo(sp) };
  }

  function update(t, camera) {
    const set = setOf(t >= J.LP ? t - DUR : t);
    for (const k in SETS) SETS[k].visible = k === set;
    host.root.visible = false; TORCH.visible = false; untint();
    camera.updateMatrixWorld(true);
    const r = set === 'B' ? updBoard(t, camera) : set === 'W' ? updWatch(t, camera) : set === 'S' ? updSmall(t, camera) : set === 'X' ? updStation(t, camera) : set === 'G' ? updGiant(t, camera) : updSun(t, camera);
    const st = host.root.visible && r.actor !== false;
    return { subjects: [], focus: r.focus, focusDist: r.fd, actors: st ? [['you', host.root, { air: !!r.air }]] : [] };
  }

  // ================================================================ the 2D overlay (tags)
  const FONT = (px) => `900 ${px}px Inter`;
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const STY = { fact: ['#14213d', '#ffd23a'], bad: ['#ff3b4e', '#ffffff'], ok: ['#1fbf6a', '#ffffff'] };
  function pillTag(g, W, x, y, text, style, s, { px = 60, sub = null, check = false } = {}) {
    if (s <= 0.002) return;
    const [bg, fg] = STY[style];
    g.save(); g.translate(x, y); g.scale(s, s);
    g.font = FONT(px); const tw = g.measureText(text).width + (check ? px * 1.0 : 0);
    let sw = 0; if (sub) { g.font = FONT(Math.round(px * 0.42)); sw = g.measureText(sub).width; g.font = FONT(px); }
    const k = Math.min(1, (W - 140) / Math.max(tw, sw)); g.scale(k, k);
    const h = px * 1.55 + (sub ? px * 0.62 : 0), w = Math.max(tw, sw) + px * 1.1;
    g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 22; g.shadowOffsetY = 9;
    rr(g, -w / 2, -h / 2, w, h, Math.min(h / 2, 44)); g.fillStyle = bg; g.fill();
    g.shadowColor = 'transparent'; g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.stroke();
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = fg;
    let x0 = -tw / 2;
    if (check) { g.save(); g.translate(x0 + px * 0.38, -(sub ? px * 0.31 : 0)); g.lineWidth = px * 0.16; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = fg; g.beginPath(); g.moveTo(-px * 0.28, 0); g.lineTo(-px * 0.06, px * 0.22); g.lineTo(px * 0.32, -px * 0.24); g.stroke(); g.restore(); x0 += px * 1.0; }
    g.fillText(text, x0, -(sub ? px * 0.31 : 0) + px * 0.04);
    if (sub) { g.font = FONT(Math.round(px * 0.42)); g.textAlign = 'center'; g.globalAlpha = 0.9; g.fillText(sub, 0, px * 0.52); }
    g.restore();
  }
  const TAGS = [
    [7.67, 9.7, 'GRAVITY SLOWS TIME', 'ok', { check: true, sub: 'REAL: CLOSER TO A BLACK HOLE = SLOWER CLOCK' }],
    [10.21, 12.65, 'ME: 1 HOUR', 'fact', { px: 54, y: 0.2 }],
    [11.58, 12.65, 'EVERYONE ELSE: YEARS', 'bad', { px: 54, y: 0.29, sub: 'ONLY IF YOU HOVER VERY CLOSE… AND GET BACK OUT' }],
    [14.27, 15.65, 'SMALL BLACK HOLE', 'fact', { sub: "≈ A FEW TIMES THE SUN'S MASS" }],
    [16.67, 18.95, 'TIDAL FORCE', 'bad', { sub: 'FEET PULLED HARDER THAN HEAD' }],
    [19.9, 21.55, 'SPAGHETTIFICATION', 'fact', { px: 58, sub: '(A REAL SCIENCE WORD)' }],
    [28.17, 30.1, 'FROM OUTSIDE, YOU SEEM TO STOP', 'fact', { px: 50 }],
    [31.16, 32.25, 'YOUR LIGHT STRETCHES TO RED', 'bad', { px: 52, sub: 'THEN FADES AWAY' }],
    [34.15, 35.7, 'GIANT BLACK HOLE', 'ok', { check: true, sub: 'GENTLE STRETCH AT THE EDGE' }],
    [37.23, 38.9, 'NOT EVEN LIGHT ESCAPES', 'bad', { px: 56 }],
    [40.22, 41.7, 'IF…', 'fact', { px: 72, sub: "THE SUN IS TOO SMALL TO EVER DO THIS" }],
    [42.61, 45.3, 'SAME MASS = SAME ORBIT', 'ok', { check: true, px: 56, sub: 'JUST NO SUNLIGHT' }],
  ];
  function overlay(g, t, W, H) {
    const Y = H * 0.265;
    if (t < 3.5) {   // the cartoon label
      const a = 1 - smooth(ramp(t, 3.2, 3.5)); g.save(); g.globalAlpha = a; g.font = FONT(30); const s = 'CARTOON PHYSICS. REAL SPACE FACTS.'; const tw2 = g.measureText(s).width;
      rr(g, 36, 676, tw2 + 44, 56, 28); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fill(); g.fillStyle = '#ffd23a'; g.textBaseline = 'middle'; g.fillText(s, 58, 705); g.restore();
    }
    // the telescope: a round view, dark outside
    if (t > 27.75 && t < J.G) {
      const a = smooth(ramp(t, 27.75, 28.0)); g.save(); g.globalAlpha = 0.92 * a; g.fillStyle = '#000'; g.beginPath(); g.rect(0, 0, W, H); g.arc(W / 2, H * 0.47, W * 0.47, 0, Math.PI * 2, true); g.fill('evenodd');
      g.globalAlpha = a; g.lineWidth = 14; g.strokeStyle = '#ffd23a'; g.beginPath(); g.arc(W / 2, H * 0.47, W * 0.47, 0, 7); g.stroke(); g.restore();
    }
    // the friend's photo: just red
    if (t > 32.3 && t < J.G) {
      const s = pop(t, 32.3, 0.25), fl = Math.exp(-(t - 32.3) / 0.08);
      g.save(); g.fillStyle = `rgba(255,255,255,${0.8 * fl})`; g.fillRect(0, 0, W, H);
      g.translate(W * 0.5, H * 0.5); g.rotate(-0.08); g.scale(s, s);
      g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 30; g.fillStyle = '#fffaf0'; g.fillRect(-250, -300, 500, 600); g.shadowColor = 'transparent';
      const gr = g.createRadialGradient(0, -60, 10, 0, -60, 260); gr.addColorStop(0, '#d81e10'); gr.addColorStop(1, '#5a0604'); g.fillStyle = gr; g.fillRect(-215, -265, 430, 430);
      g.fillStyle = '#1d2433'; g.font = FONT(40); g.textAlign = 'center'; g.fillText('MY FRIEND. PROBABLY.', 0, 235); g.restore();
    }
    for (const [t0, t1, text, sty, o] of TAGS) {
      if (t < t0 || t > t1 + 0.2) continue;
      pillTag(g, W, W / 2, o && o.y ? H * o.y : Y, text, sty, pop(t, t0) * (1 - smooth(ramp(t, t1, t1 + 0.2))), o || {});
    }
  }
  const update2 = (t, camera) => update(t, camera);

  scene.updateMatrixWorld(true);
  return {
    scene, camRaw, update: update2, overlay,
    exposure: (t) => { const s = setOf(t >= J.LP ? t - DUR : t); return s === 'U' ? 1.05 : s === 'X' ? 1.05 : 1.0; },
    bloom: (t) => { const s = setOf(t >= J.LP ? t - DUR : t); return s === 'W' ? [1.2, 0.3, 0.5] : [0.75, 0.6, 0.5]; },
    post: (t) => {
      const s = setOf(t >= J.LP ? t - DUR : t);
      const ap = s === 'W' ? 0.0015 : s === 'X' && t > 27.6 ? 0.0003 : s === 'U' || s === 'G' ? 0.0005 : 0.0012;
      return { thermal: 0, warp: 0, glare: 0, sat: 1.05, aperture: ap };
    },
    vignette: 0.25,
    title: { lines: ['WHAT IF I JUMPED', 'INTO A', 'BLACK HOLE?'], hi: ['BLACK HOLE?'], hold: 2.2, out: 0.4 },
    cta: { lines: ['WHERE SHOULD I', 'JUMP NEXT? 👇'], t0: 45.85, t1: DUR - 0.3 },
    hilite: new Set(['BLACK', 'HOLE', 'FREE', 'TIME', 'TRAVEL', 'GENIUS', 'SLOWS', 'HOUR', 'YEARS', 'PROBLEM', 'SMALL', 'FEET', 'HARDER', 'HEAD', 'SPAGHETTIFICATION', 'NOODLE', 'OUTSIDE', 'NEVER', 'FREEZE', 'EDGE', 'RED', 'GONE', 'GOOD', 'GIANT', 'BAD', 'NOTHING', 'LIGHT', 'TWIST', 'SUN', 'EARTH', 'ORBITING', 'SAME', 'DARK', 'STILL']),
  };
}
