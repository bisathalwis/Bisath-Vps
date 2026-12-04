// "Netflix's Master Plan": our own look. 3D look-alike characters in vibrant, high-detail 3D sets, one flowing camera.
// A. a purple-and-orange "video giant" megastore plaza (hook, the 2010 dusk, the ending = frame 1)      -> [white]
// B. a 1997 seaside town at golden hour: the CD goes in the mailbox, flies a few streets, lands on a porch -> [white]
// C. the 1998 startup office: the website on a CRT, envelopes fly out of the window like birds            -> [dark]
// D. a video store: "Late fees?! Again?!", the LATE FEES sign shatters, due dates fly off a calendar        -> [dark]
// E. a Dallas glass tower, 2000: the $50M folder, the boss trying not to laugh, the dot-com crash chart    -> [dark]
// C. the office in 2001: a third of the team leaves; the slow loading bar                                -> [white]
// F. inside the internet: a light tunnel, data getting faster through 1999, 2003, 2006                    -> [white]
// G. a cosy 2007 living room: out of the TV, press play, no envelope / no store / no waiting               -> [dark]
// A. the megastore at dusk: lights out, CLOSING banner, the 9,000 pins blink out                          -> [white]
// H. a 2013 film set: other people's shows switch off, the clapper snaps, cameras roll                     -> [white]
// I. a night city: a phone, 325 million accounts, $50 million -> hundreds of billions                     -> [dark]
// J. a pine-forest town in Oregon at dusk: the last little video store, OPEN sign flickering               -> [white]
// A. back to Reed and the envelope (the last frame equals frame 1, so the video loops).
// Look-alikes (stylised, never photoreal), made-up extras, no logos, no invented quotes. Everything is a pure function of t.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, lerp, smooth, ramp, mulberry, woodTex, std, mesh, noOcclude, clamp } from './core.js';
import { makeHuman, EXPR, exprAt } from './human.js';
import { buildTown, makeMailbox, makeCar, makeLeafyTree, skyDome, concreteTex } from './town.js';
import { makeBush, makeFlowers, makeClouds } from './nature.js';
import * as P from './props.js';

// ---------------------------------------------------------------- timeline (voice starts are in events.json)
// story joins (story time s = scene time - the cold open D); the scene-time JOINS are filled in buildWorld
const SJ = [
  { t: 5.17, kind: 'white' },   // megastore -> 1997 town
  { t: 14.38, kind: 'white' },  // into the CD's shine -> 1998 office
  { t: 19.11, kind: 'dark' },   // after the envelope flock -> video store
  { t: 26.28, kind: 'dark' },   // into the calendar -> Dallas tower
  { t: 38.3, kind: 'dark' },    // falling with the crash -> the 2001 office
  { t: 41.9, kind: 'white' },   // into the loading screen -> the light tunnel
  { t: 44.66, kind: 'white' },  // out of the tunnel -> out of the TV
  { t: 50.19, kind: 'dark' },   // living room -> megastore at dusk
  { t: 53.42, kind: 'white' },  // the last light -> film set
  { t: 59.98, kind: 'white' },  // into the set light -> night city
  { t: 68.32, kind: 'dark' },   // the board -> Oregon
  { t: 72.68, kind: 'white' },  // into the OPEN sign -> back to Reed
];
export const JOINS = [];
const JT = SJ.map((j) => j.t);
const segIdx = (t) => { let i = 0; while (i < JT.length && t >= JT[i]) i++; return i; };
const SEGSET = ['A', 'B', 'C', 'D', 'E', 'C', 'F', 'G', 'A', 'H', 'I', 'J', 'A'];
const O = { A: v3(0, 0, 0), B: v3(400, 0, 0), C: v3(-400, 0, 0), D: v3(0, 0, 400), E: v3(800, 0, 0), F: v3(-800, 0, 0), G: v3(0, 0, -400), H: v3(1200, 0, 0), I: v3(-1200, 0, 0), J: v3(0, 0, 800) };
const at = (k) => (x, y, z) => v3(O[k].x + x, y, O[k].z + z);
const a3 = at('A'), b3 = at('B'), c3 = at('C'), d3 = at('D'), e3 = at('E'), f3 = at('F'), g3 = at('G'), h3 = at('H'), i3 = at('I'), j3 = at('J');
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
const bez = (p0, p1, p2, p3, u) => { const a = 1 - u; return p0.clone().multiplyScalar(a * a * a).add(p1.clone().multiplyScalar(3 * a * a * u)).add(p2.clone().multiplyScalar(3 * a * u * u)).add(p3.clone().multiplyScalar(u * u * u)); };
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);

function sun(g, dir, color, k, box = 30, far = 260) {
  const s = new THREE.DirectionalLight(color, k); s.position.copy(dir).normalize().multiplyScalar(far * 0.45); s.castShadow = true;
  s.shadow.mapSize.set(4096, 4096); Object.assign(s.shadow.camera, { left: -box, right: box, top: box, bottom: -box, near: 1, far });
  s.shadow.bias = -0.0003; s.shadow.normalBias = 0.02; g.add(s, s.target); return s;
}
function room(g, { w, d, h, floor, wall, ceil = '#f4f0e8', skip = [] }) {
  mesh(g, new THREE.BoxGeometry(w, 0.1, d), floor, [0, -0.05, 0]);
  if (!skip.includes('ceil')) mesh(g, new THREE.BoxGeometry(w, 0.1, d), std(ceil, { roughness: 0.9 }), [0, h + 0.05, 0], { cast: false });
  if (!skip.includes('left')) mesh(g, new THREE.BoxGeometry(0.1, h, d), wall, [-w / 2, h / 2, 0]);
  if (!skip.includes('right')) mesh(g, new THREE.BoxGeometry(0.1, h, d), wall, [w / 2, h / 2, 0]);
  if (!skip.includes('back')) mesh(g, new THREE.BoxGeometry(w, h, 0.1), wall, [0, h / 2, -d / 2]);
  if (!skip.includes('front')) mesh(g, new THREE.BoxGeometry(w, h, 0.1), wall, [0, h / 2, d / 2]);
}
const paintTex = (w, h, draw) => P.texOf(w, h, draw);
const POSTERS = [['MOON HEIST', '#2a1a5a', '#ffd23f'], ['ROBO PUP', '#ff6a3a', '#ffffff'], ['SEA KING', '#0a6aa8', '#aef0ff'], ['GHOST TRAIN', '#1a1a1a', '#7fe0c4'], ['BIG WAVE', '#2fb5a0', '#ffffff'], ['NIGHT CAB', '#ffd23f', '#1a1a1a'], ['STAR RACE', '#8338ec', '#ffd23f'], ['LAVA LAKE', '#c0392b', '#ffe08a']];
function posterTex(i, w = 256, h = 384) {
  const [title, bg, fg] = POSTERS[i % POSTERS.length];
  return paintTex(w, h, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, bg); gr.addColorStop(1, new THREE.Color(bg).offsetHSL(0, 0, -0.15).getStyle()); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = mulberry(i + 3); g.fillStyle = fg; g.globalAlpha = 0.85;
    for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(w * (0.2 + r() * 0.6), h * (0.25 + r() * 0.35), 20 + r() * 60, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.font = P.FONT(Math.floor(w / 7)); g.textAlign = 'center'; g.fillStyle = fg; g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 6;
    g.strokeText(title, w / 2, h * 0.86); g.fillText(title, w / 2, h * 0.86);
  });
}

export function buildWorld(renderer, EVENTS) {
  // v2 timeline: a cold open in the Dallas boardroom (0..D), then the story (s = t - D), and the video ends back in the
  // boardroom so the last frame flows into frame 1 (the loop). END stays the story's end, in story time.
  const CO = EVENTS.cold || 0, NEW_END = EVENTS.scene_end, END = NEW_END - CO, SLAST = SJ[SJ.length - 1].t;
  JOINS.length = 0; if (CO > 0) JOINS.push({ t: CO, kind: 'white' }); JOINS.push(...SJ.map((j) => ({ ...j, t: j.t + CO })));
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.3;
  const SETS = {};
  const mk = (k) => { const g = new THREE.Group(); g.position.copy(O[k]); g.visible = false; scene.add(g); SETS[k] = g; return g; };
  const FOG = {};

  // ---------------------------------------------------------------- characters (one of each, moved between sets)
  const H = {};
  for (const [k, seed] of [['reed', 1], ['marc', 2], ['antioco', 3], ['customer', 4], ['wA', 5], ['wB', 6], ['wC', 7], ['mA', 8], ['mB', 9], ['mC', 10], ['kid', 11]]) { H[k] = makeHuman(k, seed); scene.add(H[k].root); }
  const sit = (Hm, seatY = 0.5) => {
    const sc = Hm.P.height / 1.82;
    for (const s of ['L', 'R']) { Hm.legs[s].hp.rotation.x = -1.5; Hm.legs[s].kn.rotation.x = 1.5; Hm.legs[s].an.rotation.x = 0; }
    Hm.hips.position.y = (seatY + 0.07) / sc;
  };
  const pose = (k, t, o, seat) => { const Hm = H[k]; Hm.update(t, o); Hm.root.visible = true; if (seat) sit(Hm, seat); Hm.root.updateMatrixWorld(true); return Hm; };
  const handPos = (Hm, side, off = [0, -0.075, 0.02]) => Hm.arms[side].hand.root.localToWorld(v3(...off));
  const inHand = (Hm, side, obj, { off = [0, -0.075, 0.02], ry = Math.PI / 2, rz = Math.PI / 2, rx = 0 } = {}) => {
    const hr = Hm.arms[side].hand.root; obj.position.copy(hr.localToWorld(v3(...off))); obj.quaternion.copy(hr.getWorldQuaternion(new THREE.Quaternion()));
    obj.rotateY(ry); obj.rotateZ(rz); obj.rotateX(rx); obj.visible = true;
  };
  const headOf = (k) => H[k].head.getWorldPosition(v3());

  // hand-held props live in the scene root
  const envR = P.makeEnvelope(true); scene.add(envR.g);               // Reed's envelope (hook / ending, mailbox)
  const cdR = P.makeCD(0.06); scene.add(cdR);                           // the CD on its own
  const fly = P.makeEnvelope(true); scene.add(fly.g);                   // the flying envelope (B)
  const sparkle = new THREE.Sprite(new THREE.SpriteMaterial({ map: P.texOf(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,250,220,0.8)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(62, 0, 4, 128); g.fillRect(0, 62, 128, 4); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  noOcclude(sparkle); scene.add(sparkle);
  const remote = new THREE.Group(); mesh(remote, new RoundedBoxGeometry(0.045, 0.17, 0.022, 2, 0.01), std('#202024', { roughness: 0.4 }), [0, 0, 0]); for (let k = 0; k < 6; k++) mesh(remote, new THREE.CylinderGeometry(0.006, 0.006, 0.006, 8).rotateX(Math.PI / 2), std(k === 0 ? '#e0302a' : '#9aa0a8'), [k % 2 ? 0.01 : -0.01, 0.05 - Math.floor(k / 2) * 0.022, 0.012]); scene.add(remote);
  const stamp = new THREE.Group(); mesh(stamp, new THREE.CylinderGeometry(0.05, 0.06, 0.32, 16), std('#8a4a22', { roughness: 0.5 }), [0, 0.2, 0]); mesh(stamp, new THREE.SphereGeometry(0.08, 16, 10), std('#8a4a22'), [0, 0.38, 0]); mesh(stamp, new RoundedBoxGeometry(0.34, 0.08, 0.22, 2, 0.02), std('#d83a2a', { roughness: 0.4 }), [0, 0.02, 0]); scene.add(stamp);
  const boxes = [0, 1].map(() => { const b = new THREE.Group(); mesh(b, new THREE.BoxGeometry(0.42, 0.26, 0.3), std('#c8a06a', { roughness: 0.9 }), [0, 0, 0]); mesh(b, new THREE.BoxGeometry(0.1, 0.08, 0.1), std('#3a6ad8'), [0.08, 0.15, 0]); mesh(b, new THREE.CylinderGeometry(0.035, 0.03, 0.1, 10), std('#ff6a3a'), [-0.1, 0.17, 0]); scene.add(b); return b; });
  const phoneScreenC = document.createElement('canvas'); phoneScreenC.width = 256; phoneScreenC.height = 512;
  const phoneTex = new THREE.CanvasTexture(phoneScreenC); phoneTex.colorSpace = THREE.SRGBColorSpace;
  const phone = P.makePhone(phoneTex); scene.add(phone.g);
  const handProps = [envR.g, cdR, fly.g, sparkle, remote, stamp, ...boxes, phone.g];

  // =====================================================================================================================
  // A. the video-giant megastore plaza
  const A = mk('A');
  const A_sunDir = v3(-0.5, 0.42, 0.75).normalize();
  const A_dome = skyDome('#2f6fd0', '#86b8ef', '#ffd29a', A_sunDir); A.add(A_dome);
  const A_hemi = new THREE.HemisphereLight('#a8ccff', '#a07850', 0.75); A.add(A_hemi);
  const A_sun = sun(A, A_sunDir, '#ffc890', 4.2, 42);
  FOG.A = new THREE.Fog('#f2c49a', 90, 420);
  const asphalt = P.texOf(512, 512, (g, w, h) => { g.fillStyle = '#4a4a50'; g.fillRect(0, 0, w, h); const r = mulberry(8); for (let i = 0; i < 16000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${0.08 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); } for (let i = 0; i < 12; i++) { g.strokeStyle = 'rgba(20,20,20,0.35)'; g.lineWidth = 2; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); } });
  asphalt.repeat.set(40, 40);
  mesh(A, new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), std(0xffffff, { map: asphalt, roughness: 0.92 }), [0, 0, 0]);
  for (let x = -33; x <= 33; x += 3.2) for (const z of [9.5, 20.5]) if (Math.abs(x) > 3) mesh(A, new THREE.BoxGeometry(0.12, 0.012, 5), std('#f2f2ea', { roughness: 0.7 }), [x, 0.006, z], { cast: false });
  mesh(A, new THREE.BoxGeometry(70, 0.14, 3.2), std(0xffffff, { map: concreteTex(), roughness: 0.9 }), [0, 0.07, -3.4]);
  // the store
  const purple = std('#6a3fb5', { roughness: 0.7, map: P.texOf(256, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(x, 0, 3, h); } }) });
  purple.map.repeat.set(12, 4);
  mesh(A, new THREE.BoxGeometry(40, 12, 24), purple, [0, 6, -17]);
  mesh(A, new THREE.BoxGeometry(40.6, 0.6, 24.6), std('#ff8a1f', { roughness: 0.6 }), [0, 12.3, -17]);
  mesh(A, new THREE.BoxGeometry(40.4, 3.2, 0.7), std('#ff8a1f', { roughness: 0.55 }), [0, 9.9, -4.85]);
  const A_signMat = P.basic({ map: P.signTex('VIDEO GIANT', { w: 2048, h: 256, bg: null, fg: '#ffffff', stroke: '#3a1670', px: 190 }), transparent: true });
  const A_sign = mesh(A, new THREE.PlaneGeometry(30, 3.75), A_signMat, [0, 9.95, -4.48], { cast: false });
  for (const x of [-17, 17]) { const st = mesh(A, new THREE.CylinderGeometry(1.2, 1.2, 0.25, 5).rotateX(Math.PI / 2), P.basic({ color: '#ffd23f' }), [x, 9.95, -4.45], { cast: false }); st.rotation.z = Math.PI / 2; }
  // storefront panes (lit posters inside) -> they switch off at dusk
  const A_panes = [];
  [-16, -10.8, -5.6, 5.6, 10.8, 16].forEach((x, i) => {
    mesh(A, new THREE.BoxGeometry(4.9, 4.5, 0.25), std('#2a1a4a', { roughness: 0.5 }), [x, 2.4, -4.95]);
    const pt = paintTex(512, 420, (g, w, h) => { g.fillStyle = '#ffe9c8'; g.fillRect(0, 0, w, h); for (let k = 0; k < 3; k++) { const im = new Image(); void im; } });
    void pt;
    const tex = paintTex(512, 420, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#fff2d8'); gr.addColorStop(1, '#ffc98a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 3; k++) { const c = document.createElement('canvas'); c.width = 150; c.height = 225; const pg = c.getContext('2d'); const src = posterTex(i * 3 + k, 150, 225).image; pg.drawImage(src, 0, 0); g.drawImage(c, 20 + k * 165, 40); }
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(140, 0); g.lineTo(0, 260); g.fill();
    });
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.85, roughness: 0.15, metalness: 0.1 });
    A_panes.push(mesh(A, new THREE.PlaneGeometry(4.5, 4.1), m, [x, 2.4, -4.8], { cast: false }));
  });
  mesh(A, new THREE.BoxGeometry(3.6, 3.4, 0.1), std('#a8d8ff', { roughness: 0.05, metalness: 0.6, emissive: '#ffe0a0', emissiveIntensity: 0.25 }), [0, 1.85, -4.9]);
  mesh(A, new THREE.BoxGeometry(0.08, 3.4, 0.14), std('#d8d8e0', { metalness: 0.8 }), [0, 1.85, -4.82]);
  mesh(A, new THREE.BoxGeometry(6.2, 0.35, 2.4), std('#ff8a1f', { roughness: 0.5 }), [0, 4.3, -3.75]);
  for (const x of [-12, 0, 12]) mesh(A, new THREE.BoxGeometry(2.4, 1.2, 1.6), std('#8a8a92', { metalness: 0.5, roughness: 0.4 }), [x, 13.2, -20]);
  // CLOSING banner (drops at dusk)
  const A_banner = mesh(A, new THREE.PlaneGeometry(20, 3.2), new THREE.MeshStandardMaterial({ map: P.signTex('STORE CLOSING', { w: 2048, h: 330, bg: '#d42a2a', fg: '#ffffff', px: 210 }), roughness: 0.8, side: THREE.DoubleSide }), [0, 6.0, -4.55]);
  // pylon sign
  mesh(A, new THREE.CylinderGeometry(0.35, 0.45, 10, 12), std('#3a2a5a', { metalness: 0.4 }), [22, 5, 1]);
  const pyl = mesh(A, new RoundedBoxGeometry(6, 3.2, 0.8, 3, 0.2), [std('#ff8a1f'), std('#ff8a1f'), std('#ff8a1f'), std('#ff8a1f'), P.basic({ map: P.signTex('VIDEO GIANT', { bg: '#6a3fb5', fg: '#ffd23f', px: 130 }) }), P.basic({ map: P.signTex('VIDEO GIANT', { bg: '#6a3fb5', fg: '#ffd23f', px: 130 }) })], [22, 11, 1]);
  pyl.rotation.y = -0.5;
  const pyl2 = mesh(A, new THREE.BoxGeometry(4, 1, 0.5), [std('#2a2a2a'), std('#2a2a2a'), std('#2a2a2a'), std('#2a2a2a'), P.basic({ map: P.signTex('OPEN 7 DAYS', { bg: '#1a1a24', fg: '#7fe0c4', px: 120 }) }), std('#2a2a2a')], [22, 8.8, 1]);
  pyl2.rotation.y = -0.5;
  // the map billboard: 9,000 stores as glowing pins
  const US = [[0.02, 0.12], [0.08, 0.05], [0.3, 0.07], [0.52, 0.1], [0.6, 0.12], [0.66, 0.2], [0.72, 0.16], [0.78, 0.18], [0.84, 0.1], [0.92, 0.03], [0.97, 0.08], [0.93, 0.2], [0.88, 0.28], [0.86, 0.4], [0.8, 0.52], [0.82, 0.66], [0.86, 0.82], [0.83, 0.92], [0.78, 0.8], [0.72, 0.7], [0.64, 0.72], [0.56, 0.74], [0.52, 0.88], [0.46, 0.84], [0.4, 0.72], [0.33, 0.68], [0.26, 0.66], [0.2, 0.6], [0.12, 0.56], [0.06, 0.44], [0.03, 0.3]];
  const inUS = (x, y) => { let c = false; for (let i = 0, j = US.length - 1; i < US.length; j = i++) { const [xi, yi] = US[i], [xj, yj] = US[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
  const BW = 14, BH = 8.4;
  const board = new THREE.Group(); board.position.set(-19.5, 0, -0.5); board.rotation.y = 0.5; A.add(board);
  for (const x of [-4, 4]) mesh(board, new THREE.CylinderGeometry(0.22, 0.26, 7.2, 10), std('#4a4a52', { metalness: 0.5 }), [x, 3.6, -0.2]);
  mesh(board, new THREE.BoxGeometry(BW + 0.6, BH + 0.6, 0.4), std('#ff8a1f', { roughness: 0.6 }), [0, 7.2 + BH / 2, -0.25]);
  mesh(board, new THREE.PlaneGeometry(BW, BH), P.basic({ map: paintTex(1024, 614, (g, w, h) => {
    g.fillStyle = '#1e1446'; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w * 0.08, h * 0.2); g.scale(w * 0.84, h * 0.72); g.beginPath(); US.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.restore();
    g.fillStyle = '#3a8a7a'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#7fe0c4'; g.stroke();
    g.font = P.FONT(64); g.fillStyle = '#ffd23f'; g.textAlign = 'left'; g.fillText('9,000 STORES', 36, 86);
  }) }), [0, 7.2 + BH / 2, -0.04], { cast: false });
  const PINS = []; { const r = mulberry(21); while (PINS.length < 340) { const x = r(), y = r(); if (inUS(x, y)) PINS.push([(0.08 + x * 0.84 - 0.5) * BW, 7.2 + BH / 2 - (0.2 + y * 0.72 - 0.5) * BH, r()]); } }
  const pinIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6), P.basic({ color: '#ffd23f' }), PINS.length); pinIM.castShadow = false; noOcclude(pinIM); board.add(pinIM);
  const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _S = v3(), _P = v3();
  function setPins(t) {
    PINS.forEach(([x, y, r], i) => {
      const on = t < 4.9 ? pop(t, 3.55 + r * 1.2, 0.18) : t < 50 ? 1 : 1 - smooth((t - (52.3 + r * 0.9)) / 0.12);
      const s = Math.max(0.0001, on);
      _M.compose(_P.set(x, y, 0.08), _Q, _S.set(s, s, s)); pinIM.setMatrixAt(i, _M);
    });
    pinIM.instanceMatrix.needsUpdate = true;
  }
  // lot dressing: cars, planters, trees, lamps, distant hills
  const rA = mulberry(31);
  [[-12, 9.5, '#2a9d8f'], [-5.6, 20.5, '#c2412f'], [8.6, 9.5, '#ffd23f'], [15, 20.5, '#3a6ad8'], [-25, 20.5, '#f2f2f2'], [25.5, 9.5, '#8338ec']].forEach(([x, z, c], i) => { const car = makeCar(c, i); car.position.set(x, 0, z); car.rotation.y = Math.PI / 2 + (i % 2 ? Math.PI : 0); A.add(car); });
  for (const x of [-30, -8, 8, 30]) { mesh(A, new THREE.BoxGeometry(5, 0.4, 2), std('#b8b0a0'), [x, 0.2, 2.6]); const tr = makeLeafyTree(rA, 0.85, [0x4f9a30, 0x6aaa2a][x > 0 ? 0 : 1]); tr.position.set(x, 0.4, 2.6); A.add(tr); A.add(makeFlowers(40, (r) => [x + (r() - 0.5) * 4.4, 2.6 + (r() - 0.5) * 1.6], { colors: [0xff4d6d, 0xffd23f, 0xffffff, 0xc77dff], seed: x + 50 }).translateY(0.4)); }
  for (let i = 0; i < 10; i++) { const b = makeBush(rA, 0.9, [0x3f8a36, 0x4f9a2a][i % 2]); b.position.set(-19 + i * 4.2 + (i > 4 ? 0 : -1), 0.14, -2.3); if (Math.abs(b.position.x) > 4) A.add(b); }
  const A_lamps = [];
  for (const x of [-16, 0, 16]) for (const z of [15]) { mesh(A, new THREE.CylinderGeometry(0.09, 0.12, 7, 8), std('#3a3a40', { metalness: 0.6 }), [x, 3.5, z]); const hd = mesh(A, new THREE.BoxGeometry(1.0, 0.25, 0.5), new THREE.MeshStandardMaterial({ color: '#fff4d8', emissive: '#ffd890', emissiveIntensity: 0.0 }), [x, 7.0, z], { cast: false }); A_lamps.push(hd.material); }
  const hillA = std('#9ab86a', { roughness: 1 });
  for (let i = 0; i < 12; i++) { const h = mesh(A, new THREE.SphereGeometry(40 + rA() * 40, 24, 12), hillA, [-260 + i * 48, -22, -170 - rA() * 60], { cast: false }); h.scale.y = 0.6; }
  for (let i = 0; i < 8; i++) { const b = mesh(A, new THREE.BoxGeometry(14 + rA() * 10, 8 + rA() * 10, 12), std(['#f2d0a8', '#c8e0f0', '#f0c0c8', '#d8e8c0'][i % 4], { roughness: 0.8 }), [-90 + i * 26, 6, -70 - rA() * 20]); b.castShadow = false; }
  const A_clouds = makeClouds(20, 13); A.add(A_clouds);

  // =====================================================================================================================
  // B. 1997 seaside town (golden hour)
  const B = mk('B');
  const T = buildTown(B, { seed: 3 }); FOG.B = B.fog; B.fog = undefined;
  T.G.children.forEach((c) => { if (Math.abs(c.position.x - T.houses[5].position.x) < 1.3 && c.position.z < -3.3 && c.position.z > -4.7 && c.type === 'Group') c.visible = false; });
  T.G.children.forEach((c) => { if (c.type === 'Group' && (Math.hypot(c.position.x - 14, c.position.z - 1.2) < 2.2 || Math.hypot(c.position.x - 17.5, c.position.z + 3.4) < 1)) c.visible = false; }); // trees in the envelope's flight path
  const mbox = makeMailbox(); mbox.position.set(1.0, 0.14, 0.9); mbox.rotation.y = -Math.PI / 2; B.add(mbox);
  const HX = T.houses[5].position.x;
  mesh(B, new THREE.BoxGeometry(0.9, 0.02, 0.6), std('#8a5a3a', { roughness: 1, map: P.texOf(128, 96, (g, w, h) => { g.fillStyle = '#9a6a42'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(40,20,10,0.5)'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); g.font = P.FONT(28); g.fillStyle = 'rgba(40,20,10,0.6)'; g.textAlign = 'center'; g.fillText('HELLO', w / 2, h / 2 + 10); }) }), [HX, 0.71, -5.75]);
  const flyPath = (t) => { const u = smooth(ramp(t, 10.3, 12.05)); return bez(b3(1.0, 1.25, 0.9), b3(5, 7.5, 3), b3(HX - 7, 7, -1), b3(HX, 0.74, -5.75), u); };

  // =====================================================================================================================
  // C. the startup office (1998 / 2001)
  const C = mk('C');
  FOG.C = new THREE.Fog('#f4e6d0', 30, 90);
  const floorW = std(0xffffff, { map: woodTex('#b88a5a', { planks: 10, seed: 4 }), roughness: 0.6 }); floorW.map.repeat.set(4, 3);
  const wallC = std('#f6efe2', { roughness: 0.9 });
  // back wall with a big window (the middle pane is open: the envelopes fly out)
  room(C, { w: 14, d: 11, h: 3.2, floor: floorW, wall: wallC, skip: ['front'] });
  const WZ = 5.5;
  mesh(C, new THREE.BoxGeometry(14, 0.9, 0.2), wallC, [0, 0.45, WZ]); mesh(C, new THREE.BoxGeometry(14, 0.5, 0.2), wallC, [0, 2.95, WZ]);
  mesh(C, new THREE.BoxGeometry(3.5, 1.8, 0.2), wallC, [-5.25, 1.8, WZ]); mesh(C, new THREE.BoxGeometry(3.5, 1.8, 0.2), wallC, [5.25, 1.8, WZ]);
  const frameM = std('#ffffff', { roughness: 0.5 });
  for (const x of [-3.5, -1.2, 1.2, 3.5]) mesh(C, new THREE.BoxGeometry(0.12, 1.8, 0.24), frameM, [x, 1.8, WZ]);
  for (const y of [0.9, 2.7]) mesh(C, new THREE.BoxGeometry(7, 0.12, 0.3), frameM, [0, y, WZ]);
  for (const x of [-2.35, 2.35]) mesh(C, new THREE.PlaneGeometry(2.2, 1.7), new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.5 }), [x, 1.8, WZ - 0.02], { cast: false });
  const viewTex = (grey) => paintTex(2048, 1024, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, grey ? '#8a96a4' : '#4a9aee'); gr.addColorStop(0.6, grey ? '#c8ccd0' : '#bfe2ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = mulberry(grey ? 3 : 2);
    if (!grey) for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,255,255,0.85)'; const x = r() * w, y = 80 + r() * 220; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + k * 50, y + Math.sin(k) * 14, 40 + r() * 30, 0, 7); g.fill(); } }
    g.fillStyle = grey ? '#7a8a7a' : '#5aa04a'; g.beginPath(); g.moveTo(0, h * 0.62); for (let x = 0; x <= w; x += 60) g.lineTo(x, h * 0.6 - Math.sin(x * 0.004) * 60 - r() * 20); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    for (let i = 0; i < 24; i++) { const x = r() * w, y = h * 0.62 + r() * 80; g.fillStyle = grey ? '#4a5a4a' : '#2f7a3a'; g.beginPath(); g.arc(x, y, 30 + r() * 40, 0, 7); g.fill(); }
    for (let i = 0; i < 10; i++) { const x = r() * w, y = h * 0.72 + r() * 120; g.fillStyle = PASTEL(i, grey); g.fillRect(x, y, 140, 90); g.fillStyle = grey ? '#6a5a5a' : '#a8584a'; g.beginPath(); g.moveTo(x - 10, y); g.lineTo(x + 70, y - 50); g.lineTo(x + 150, y); g.fill(); }
  });
  const PASTEL = (i, grey) => grey ? ['#b0aaa0', '#a0a8b0', '#b0a8a0'][i % 3] : ['#ffc98a', '#8fd6c0', '#ffe08a', '#ff9f8f', '#c7b3f0'][i % 5];
  const viewMat = P.basic({ map: viewTex(false) }); const view98 = viewMat.map, view01 = viewTex(true);
  mesh(C, new THREE.PlaneGeometry(40, 20), viewMat, [0, 4, 14], { cast: false }).rotation.y = Math.PI;
  const C_hemi = new THREE.HemisphereLight('#fff4e0', '#a08060', 0.9); C.add(C_hemi);
  const C_sun = sun(C, v3(0.3, 0.7, 1.0), '#fff0d8', 2.4, 10, 40);
  for (const x of [-3.5, 0, 3.5]) for (const z of [-2.5, 2]) { mesh(C, new THREE.BoxGeometry(1.2, 0.04, 0.6), P.basic({ color: '#fffaf0' }), [x, 3.17, z], { cast: false }); }
  const C_pl = new THREE.PointLight('#fff2dc', 6, 14, 1.6); C_pl.position.set(0, 2.9, 1); C.add(C_pl);
  // desks (row A faces the camera at the front, row B behind); people sit facing +z
  const DESKS = { A1: [-3.6, 0.8], A2: [-1.2, 0.8], A3: [1.2, 0.8], A4: [3.6, 0.8], B1: [-2.4, -2.0], B2: [0, -2.0], B3: [2.4, -2.0] };
  const crtTex = (kind) => paintTex(512, 400, (g, w, h) => {
    if (kind === 'web') {
      g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a2a8a'; g.fillRect(0, 0, w, 64); g.font = P.FONT(40); g.fillStyle = '#ffd23f'; g.fillText('MOVIES BY MAIL', 18, 46);
      g.fillStyle = '#ffffff'; g.fillRect(0, 64, w, 30); g.font = P.FONT(20, 700); g.fillStyle = '#1a2a8a'; g.fillText('Home   New on DVD   Rent   Help', 14, 86);
      for (let k = 0; k < 4; k++) { const p = posterTex(k, 100, 150).image; g.drawImage(p, 16 + k * 124, 112, 100, 150); g.fillStyle = '#e8402a'; g.fillRect(24 + k * 124, 272, 84, 30); g.font = P.FONT(20); g.fillStyle = '#fff'; g.fillText('RENT', 38 + k * 124, 295); }
      g.font = P.FONT(18, 700); g.fillStyle = '#222'; g.fillText('925 titles on DVD. Delivered to your mailbox.', 16, 340);
      g.fillStyle = 'rgba(255,255,255,0.12)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
    } else if (kind === 'load') {
      g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(60, 150, w - 120, 110); g.strokeStyle = '#333'; g.lineWidth = 3; g.strokeRect(60, 150, w - 120, 110);
      g.font = P.FONT(28, 700); g.fillStyle = '#222'; g.fillText('Loading video... 2%', 84, 196); g.fillStyle = '#1a2a8a'; g.fillRect(84, 214, 18, 24); g.strokeRect(84, 214, w - 170, 24);
    } else { const r = mulberry(kind.length * 7); g.fillStyle = ['#1a6a8a', '#2a2a6a', '#3a7a3a'][Math.floor(r() * 3)]; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.75)'; for (let k = 0; k < 9; k++) g.fillRect(30, 40 + k * 36, 120 + r() * 300, 14); }
  });
  const C_crts = {}, C_scr = {};
  const deskTex = ['#c89a62', '#b8875a', '#d0a470'];
  for (const [k, [x, z]] of Object.entries(DESKS)) {
    const d = P.makeDesk(1.5, 0.75, deskTex[k.charCodeAt(1) % 3]); d.position.set(x, 0, z); C.add(d);
    const crt = P.makeCRT(crtTex(k === 'A4' ? 'web' : 'sheet' + k)); crt.g.position.set(x - 0.1, 0.765, z + 0.02); crt.g.rotation.y = Math.PI; C.add(crt.g); C_crts[k] = crt; C_scr[k] = crt.scr.material;
    const tw = P.makeTower(); tw.position.set(x + 0.52, 0.765, z + 0.05); C.add(tw);
    const ch = P.makeChair(['#2a3a5a', '#3a5a2a', '#5a2a3a'][k.charCodeAt(1) % 3]); ch.position.set(x, 0, z - 0.72); C.add(ch);
    mesh(C, new THREE.CylinderGeometry(0.04, 0.035, 0.1, 12), std(['#e8402a', '#3a6ad8', '#ffd23f'][k.charCodeAt(1) % 3]), [x - 0.6, 0.815, z - 0.15]);
    mesh(C, new THREE.BoxGeometry(0.3, 0.02, 0.22), std('#ffffff'), [x - 0.45, 0.775, z - 0.2]);
  }
  const webTex = C_scr.A4.map, loadTex = crtTex('load');
  for (const [x, z] of [[-5.6, -3.6], [5.4, -3.8], [-5.6, 3.4], [1.2, 0.8]]) { const b = P.makeBin(34, x * 3 + z); b.position.set(x, x === 1.2 ? 0.765 : 0, z + (x === 1.2 ? -0.1 : 0)); if (x === 1.2) b.scale.setScalar(0.8); C.add(b); }
  const C_shelf = P.makeShelf(4, 2.3, 7, { color: '#f0e6d4' }); C_shelf.position.set(6.7, 0, 1.0); C_shelf.rotation.y = -Math.PI / 2; C.add(C_shelf);
  const wb = mesh(C, new THREE.PlaneGeometry(2.6, 1.3), std(0xffffff, { roughness: 0.3, map: paintTex(512, 256, (g, w, h) => { g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#999'; g.lineWidth = 8; g.strokeRect(0, 0, w, h); g.font = P.FONT(40); g.fillStyle = '#2a6ad8'; g.fillText('SHIP TODAY:', 30, 80); g.fillStyle = '#e8402a'; g.font = P.FONT(64); g.fillText('600+', 60, 170); g.strokeStyle = '#2fb5a0'; g.lineWidth = 6; g.beginPath(); g.moveTo(300, 200); g.lineTo(360, 120); g.lineTo(420, 160); g.lineTo(480, 60); g.stroke(); }) }), [-6.94, 1.7, -1.0]);
  wb.rotation.y = Math.PI / 2;
  const calC = document.createElement('canvas'); calC.width = 256; calC.height = 320; const calTexC = new THREE.CanvasTexture(calC); calTexC.colorSpace = THREE.SRGBColorSpace;
  const drawCal = (year) => { const g = calC.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 320); g.fillStyle = '#e8402a'; g.fillRect(0, 0, 256, 90); g.font = P.FONT(64); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(String(year), 128, 70); g.fillStyle = '#ccc'; for (let k = 0; k < 30; k++) g.fillRect(14 + (k % 6) * 39, 110 + Math.floor(k / 6) * 40, 32, 30); calTexC.needsUpdate = true; };
  drawCal(1998); let calYear = 1998;
  mesh(C, new THREE.PlaneGeometry(0.6, 0.75), std(0xffffff, { map: calTexC, roughness: 0.8 }), [-5.25, 1.8, -5.38]);
  for (const [x, i] of [[5.25, 2]]) mesh(C, new THREE.PlaneGeometry(0.9, 1.3), std(0xffffff, { map: posterTex(i, 256, 384) }), [x, 1.8, -5.38]);
  for (const [z, s] of [[-4.6, 1.0], [4.6, 0.8]]) { const b = makeBush(mulberry(z * 9 + 99), s, 0x3f8a36); b.position.set(-6.3, 0.3, z); C.add(b); mesh(C, new THREE.CylinderGeometry(0.32, 0.25, 0.6, 14), std('#e86a3a'), [-6.3, 0.3, z]); }
  mesh(C, new THREE.BoxGeometry(0.06, 2.2, 1.1), std('#8a5a3a'), [6.96, 1.1, -3.6]); // door
  // the envelope flock (out of the window like birds)
  const NFL = 40, flock = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.155, 0.006), std(P.MINT, { roughness: 0.6, side: THREE.DoubleSide }), NFL);
  flock.castShadow = true; noOcclude(flock); C.add(flock);
  const FL = []; { const r = mulberry(77); const bins = [[-5.6, 0.4, -3.6], [5.4, 0.4, -3.8], [-5.6, 0.4, 3.4], [1.2, 1.1, 0.7]]; for (let i = 0; i < NFL; i++) { const b = bins[i % 4]; FL.push({ p0: v3(b[0] + (r() - 0.5) * 0.4, b[1], b[2] + (r() - 0.5) * 0.3), p1: v3((r() - 0.5) * 6, 2.2 + r() * 0.6, -1 + r() * 2), p2: v3((r() - 0.5) * 2.2, 1.6 + r() * 0.8, WZ), p3: v3((r() - 0.5) * 30, 6 + r() * 10, 30 + r() * 20), d: r() * 0.7, ph: r() * 6 }); } }
  function setFlock(t, on) {
    FL.forEach((f, i) => {
      const u = clamp((t - 17.25 - f.d) / 1.8, 0, 1);
      if (!on || u <= 0) { _M.compose(f.p0, _Q.identity(), _S.set(0.0001, 0.0001, 0.0001)); flock.setMatrixAt(i, _M); return; }
      const p = bez(f.p0, f.p1, f.p2, f.p3, u * u * (1.6 - 0.6 * u)), q2 = bez(f.p0, f.p1, f.p2, f.p3, Math.min(1, u + 0.02) ** 2);
      const flap = Math.sin(t * 22 + f.ph) * 0.7;
      const m = new THREE.Matrix4().lookAt(q2.equals(p) ? p.clone().add(v3(0, 0, -1)) : q2, p, v3(0, 1, 0));
      _Q.setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, flap)));
      _M.compose(p, _Q, _S.set(1, 1, 1)); flock.setMatrixAt(i, _M);
    });
    flock.instanceMatrix.needsUpdate = true;
  }

  // =====================================================================================================================
  // D. the video store
  const D = mk('D');
  FOG.D = new THREE.Fog('#2a1a4a', 20, 60);
  const carpet = std(0xffffff, { roughness: 1, map: P.texOf(256, 256, (g, w, h) => { g.fillStyle = '#2a2a6a'; g.fillRect(0, 0, w, h); const r = mulberry(4); for (let i = 0; i < 300; i++) { g.fillStyle = ['#ff8a1f', '#7fe0c4', '#ff4d6d', '#ffd23f'][i % 4]; g.globalAlpha = 0.5; g.beginPath(); g.arc(r() * w, r() * h, 2 + r() * 4, 0, 7); g.fill(); } }) }); carpet.map.repeat.set(8, 6);
  room(D, { w: 18, d: 14, h: 3.8, floor: carpet, wall: std('#5a32a0', { roughness: 0.85 }), ceil: '#2a1a3a' });
  mesh(D, new THREE.BoxGeometry(18, 0.4, 0.12), std('#ff8a1f'), [0, 3.4, -6.92]);
  for (const s of [-1, 1]) { const b = mesh(D, new THREE.BoxGeometry(0.12, 0.4, 14), std('#ff8a1f'), [s * 8.92, 3.4, 0]); void b; }
  for (const [x, z, ry] of [[-6, 1.8, 0], [-6, 4.6, 0], [6, 1.8, 0], [6, 4.6, 0], [-8.7, -3, Math.PI / 2], [8.7, -3, -Math.PI / 2], [-8.7, 3, Math.PI / 2], [8.7, 3, -Math.PI / 2]]) {
    for (const s of ry ? [1] : [1, -1]) { const sh = P.makeShelf(ry ? 5 : 5, 2.1, Math.floor(x * 7 + z * 3 + s * 5), { color: '#ff8a1f' }); sh.position.set(x, 0, z + (ry ? 0 : s * 0.24)); sh.rotation.y = ry || (s > 0 ? 0 : Math.PI); D.add(sh); }
  }
  mesh(D, new THREE.BoxGeometry(18, 1.4, 0.12), P.basic({ map: P.signTex('NEW RELEASES  *  NEW RELEASES  *  NEW RELEASES', { w: 4096, h: 320, bg: '#ff8a1f', fg: '#3a1670', px: 170 }) }), [0, 2.75, 6.92]);
  // counter + register
  mesh(D, new RoundedBoxGeometry(5, 1.05, 0.9, 3, 0.05), std('#ff8a1f', { roughness: 0.5 }), [0, 0.525, -4.2]);
  mesh(D, new THREE.BoxGeometry(5.1, 0.06, 1.0), std('#6a3fb5', { roughness: 0.4 }), [0, 1.08, -4.2]);
  mesh(D, new THREE.BoxGeometry(5.02, 0.2, 0.02), std('#7fe0c4'), [0, 0.7, -3.74]);
  mesh(D, new RoundedBoxGeometry(0.5, 0.3, 0.45, 2, 0.04), std('#2a2a30'), [-1.4, 1.26, -4.3]);
  mesh(D, new THREE.BoxGeometry(0.34, 0.2, 0.03), P.basic({ color: '#2fd0a0' }), [-1.4, 1.42, -4.08]);
  for (let k = 0; k < 6; k++) mesh(D, new THREE.BoxGeometry(0.14, 0.2, 0.02), std(POSTERS[k][1]), [0.6 + k * 0.17, 1.2, -4.5]);
  const D_hemi = new THREE.HemisphereLight('#ffe8ff', '#402060', 1.0); D.add(D_hemi);
  const D_sun = sun(D, v3(0.4, 1.0, 0.5), '#fff0f8', 1.6, 12, 40);
  for (const x of [-5, 0, 5]) for (const z of [-3, 2]) mesh(D, new THREE.BoxGeometry(2.2, 0.05, 0.35), P.basic({ color: '#fff8f0' }), [x, 3.77, z], { cast: false });
  const D_pl = new THREE.PointLight('#ffe0c8', 10, 16, 1.5); D_pl.position.set(0, 3.3, -2.4); D.add(D_pl);
  // the receipt (late fees) unrolls from the customer's hands
  const rcpt = mesh(D, new THREE.PlaneGeometry(0.11, 1), std(0xffffff, { side: THREE.DoubleSide, roughness: 0.9, map: P.texOf(128, 1024, (g, w, h) => { g.fillStyle = '#fbfbf4'; g.fillRect(0, 0, w, h); g.font = P.FONT(13, 700); g.fillStyle = '#333'; for (let y = 30; y < h; y += 34) { g.fillText('LATE FEE', 8, y); g.fillStyle = '#d42a2a'; g.fillText('$3.99', 78, y); g.fillStyle = '#333'; } }) }), [0, 0, 0], { cast: true });
  rcpt.geometry.translate(0, -0.5, 0);
  // the LATE FEES sign that shatters, then ONE MONTHLY PRICE
  const lateSign = mesh(D, new RoundedBoxGeometry(2.6, 0.8, 0.08, 2, 0.03), [std('#d42a2a'), std('#d42a2a'), std('#d42a2a'), std('#d42a2a'), P.basic({ map: P.signTex('LATE FEES', { w: 1024, h: 316, bg: '#d42a2a', fg: '#ffffff', px: 190 }) }), std('#d42a2a')], [0, 2.85, -1.4]);
  lateSign.rotation.y = Math.PI;
  for (const x of [-1, 1]) mesh(D, new THREE.CylinderGeometry(0.008, 0.008, 0.6), std('#ccc'), [x, 3.5, -1.4]);
  const shards = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.16), new THREE.MeshStandardMaterial({ color: '#ff5a4a', roughness: 0.2, metalness: 0.3 }), 70); noOcclude(shards); D.add(shards);
  const SH = []; { const r = mulberry(5); for (let i = 0; i < 70; i++) SH.push({ p: v3((r() - 0.5) * 2.5, 2.85 + (r() - 0.5) * 0.7, -1.4), v: v3((r() - 0.5) * 4, 1 + r() * 3, -(r() * 4 + 1)), w: v3(r() * 9, r() * 9, r() * 9), c: r() < 0.3 ? '#ffffff' : '#ff4a3a' }); SH.forEach((s, i) => shards.setColorAt(i, new THREE.Color(s.c))); }
  const priceSign = mesh(D, new RoundedBoxGeometry(3.0, 0.8, 0.08, 2, 0.03), [std(P.MINT), std(P.MINT), std(P.MINT), std(P.MINT), P.basic({ map: P.signTex('ONE MONTHLY PRICE', { w: 1024, h: 270, bg: P.MINT, fg: '#1a3a30', px: 104 }) }), std(P.MINT)], [0, 2.85, -1.4]);
  priceSign.rotation.y = Math.PI;
  // the due-date calendar on a pillar
  mesh(D, new THREE.BoxGeometry(0.5, 3.8, 0.5), std('#ff8a1f'), [3.2, 1.9, -2.15]);
  mesh(D, new THREE.PlaneGeometry(1.0, 1.2), std(0xffffff, { map: P.texOf(256, 300, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#6a3fb5'; g.fillRect(0, 0, w, 60); g.font = P.FONT(38); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('DUE DATES', w / 2, 44); g.fillStyle = '#e4e4ea'; for (let k = 0; k < 30; k++) g.fillRect(12 + (k % 6) * 39, 74 + Math.floor(k / 6) * 44, 34, 38); }) }), [3.2, 1.9, -2.42]).rotation.y = Math.PI;
  const dues = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.15), std(0xffffff, { side: THREE.DoubleSide, map: P.texOf(64, 72, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d42a2a'; g.lineWidth = 6; g.beginPath(); g.ellipse(w / 2, h / 2, 24, 26, 0, 0, 7); g.stroke(); g.font = P.FONT(26); g.fillStyle = '#222'; g.textAlign = 'center'; g.fillText('DUE', w / 2, h / 2 + 9); }) }), 12); noOcclude(dues); D.add(dues);
  const DU = []; { const r = mulberry(9); for (let i = 0; i < 12; i++) DU.push({ p: v3(3.2 + 0.39 - (i % 6) * 0.13 - 0.07, 1.9 + 0.3 - Math.floor(i / 6) * 0.3 - (i % 3) * 0.15, -2.44), v: v3((r() - 0.7) * 3, 1.5 + r() * 2, -(1 + r() * 2.5)), w: r() * 12, d: r() * 0.35 }); }

  // =====================================================================================================================
  // E. Dallas glass tower, 2000 (boardroom on floor y = 60)
  const E = mk('E'); const FL0 = 60;
  const E_sunDir = v3(0.35, 0.8, 0.5).normalize();
  E.add(skyDome('#1e64d8', '#7ab4f0', '#e0f0ff', E_sunDir));
  FOG.E = new THREE.Fog('#cfe4f8', 160, 700);
  const E_hemi = new THREE.HemisphereLight('#cfe4ff', '#8a8070', 0.9); E.add(E_hemi);
  const E_sun = sun(E, E_sunDir, '#fff4e4', 3.2, 14, 140); E_sun.target.position.set(0, FL0, 0); E_sun.position.add(v3(0, FL0, 0));
  const glassTex = (seed) => P.windowTex(seed, { lit: 0.08, warm: 0.6, wall: '#4a7ab8' });
  const towerM = new THREE.MeshStandardMaterial({ color: '#9ac0e8', map: glassTex(3), roughness: 0.15, metalness: 0.7 }); towerM.map.repeat.set(4, 8);
  mesh(E, new THREE.BoxGeometry(16, FL0 - 0.1, 12), towerM, [0, (FL0 - 0.1) / 2, -2]);
  mesh(E, new THREE.BoxGeometry(16, 24, 12), towerM, [0, FL0 + 3.4 + 12, -2]);
  // boardroom: floor slab, ceiling, wood back/side walls, glass front (z = +4)
  mesh(E, new THREE.BoxGeometry(16, 0.2, 12), std(0xffffff, { map: woodTex('#5a3a26', { planks: 12, seed: 9 }), roughness: 0.5 }), [0, FL0 - 0.1, -2]);
  mesh(E, new THREE.BoxGeometry(16, 0.2, 12), std('#e8e4dc'), [0, FL0 + 3.3, -2], { cast: false });
  const panel = std(0xffffff, { map: woodTex('#6a4430', { planks: 8, seed: 3 }), roughness: 0.55 });
    for (const s of [-1, 1]) mesh(E, new THREE.BoxGeometry(0.2, 3.4, 7.6), panel, [s * 6.5, FL0 + 1.6, 0.2]);
  for (const gz of [4, -3.6]) {
    mesh(E, new THREE.PlaneGeometry(13, 3.3), new THREE.MeshStandardMaterial({ color: '#bfe0ff', transparent: true, opacity: 0.14, roughness: 0.02, metalness: 0.6, side: THREE.DoubleSide }), [0, FL0 + 1.6, gz], { cast: false });
    for (let x = -6.5; x <= 6.5; x += 1.625) if (gz > 0 || Math.abs(x) > 1) mesh(E, new THREE.BoxGeometry(0.07, 3.4, 0.1), std('#c8d0d8', { metalness: 0.8, roughness: 0.3 }), [x, FL0 + 1.6, gz]);
  }
  mesh(E, new THREE.PlaneGeometry(3.2, 1.8), std(0xffffff, { map: P.texOf(512, 288, (g, w, h) => { g.fillStyle = '#f2ead8'; g.fillRect(0, 0, w, h); const cs = ['#ff8a1f', '#2fb5a0', '#6a3fb5', '#ffd23f']; for (let k = 0; k < 7; k++) { g.fillStyle = cs[k % 4]; g.globalAlpha = 0.85; g.beginPath(); g.arc(60 + k * 70, 140 + Math.sin(k) * 60, 40 + (k % 3) * 20, 0, 7); g.fill(); } }) }), [-6.38, FL0 + 1.8, 0.2]).rotation.y = Math.PI / 2;
  mesh(E, new RoundedBoxGeometry(5.4, 0.08, 1.7, 3, 0.04), std('#2a1a12', { roughness: 0.25, metalness: 0.1 }), [0, FL0 + 0.74, 0]);
  for (const x of [-1.8, 1.8]) mesh(E, new THREE.CylinderGeometry(0.12, 0.2, 0.7, 12), std('#c8c8d0', { metalness: 0.8 }), [x, FL0 + 0.36, 0]);
  const chairsE = [[-0.7, 1.3, Math.PI], [0.6, 1.3, Math.PI], [-0.6, -1.3, 0], [0.7, -1.3, 0], [-1.9, -1.3, 0], [1.9, 1.3, Math.PI]];
  for (const [x, z, ry] of chairsE) { const ch = P.makeChair('#1a1a1e'); ch.position.set(x, FL0, z + (ry ? 0.05 : -0.05)); ch.rotation.y = ry; E.add(ch); }
  const E_pl = new THREE.PointLight('#fff2e0', 6, 10, 1.5); E_pl.position.set(0, FL0 + 3.0, 0); E.add(E_pl);
  const plantE = makeBush(mulberry(4), 0.7, 0x3f8a36); plantE.position.set(-5.6, FL0 + 0.6, -2.8); E.add(plantE);
  mesh(E, new THREE.CylinderGeometry(0.35, 0.28, 0.7, 14), std('#e8e4dc'), [-5.6, FL0 + 0.35, -2.8]);
  // the folder
  const folder = new THREE.Group(); mesh(folder, new THREE.BoxGeometry(0.34, 0.018, 0.26), std('#1e3a6a', { roughness: 0.5 }), [0, 0, 0]);
  mesh(folder, new THREE.PlaneGeometry(0.26, 0.12).rotateX(-Math.PI / 2), P.basic({ map: P.signTex('$50M', { w: 256, h: 120, bg: '#f2ead8', fg: '#1e3a6a', px: 80 }) }), [0, 0.0101, 0]);
  { const card = mesh(folder, new THREE.PlaneGeometry(0.3, 0.14), P.basic({ map: P.signTex('$50M', { w: 512, h: 240, bg: '#ffd23f', fg: '#1e3a6a', px: 170 }), side: THREE.DoubleSide }), [0, 0.075, -0.07], { cast: false }); card.rotation.x = -0.28; }
  E.add(folder);
  // the city around (no tower in the camera lane z in (-8, 120), |x| < 18)
  E.add(cityBlocks2(mulberry(12)));
  function cityBlocks2(r) {
    const g = new THREE.Group(); const mats = [0, 1, 2, 3].map((k) => { const m = new THREE.MeshStandardMaterial({ color: ['#9ac0e8', '#c8d8e8', '#a8d0c8', '#d8c8b0'][k], map: glassTex(20 + k), roughness: 0.2, metalness: 0.6 }); m.map.repeat.set(3, 6); return m; });
    for (let i = 0; i < 170; i++) {
      const x = (r() - 0.5) * 520, z = (r() - 0.5) * 520 - 40; if (Math.abs(x) < 26 && z > -90 && z < 140) continue; if (Math.hypot(x, z + 2) < 26) continue;
      const hh = 20 + r() * r() * 110, w = 12 + r() * 14;
      mesh(g, new THREE.BoxGeometry(w, hh, w * (0.7 + r() * 0.6)), mats[i % 4], [x, hh / 2, z], { cast: false });
    }
    mesh(g, new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), std('#7a8a6a', { roughness: 1 }), [0, 0, 0], { cast: false });
    return g;
  }
  // the dot-com chart in the sky
  const chartG = new THREE.Group(); chartG.position.set(0, 60, -46); E.add(chartG);
  mesh(chartG, new THREE.PlaneGeometry(44, 30), new THREE.MeshBasicMaterial({ map: P.texOf(1024, 700, (g, w, h) => { g.fillStyle = 'rgba(10,16,40,0.82)'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(127,224,196,0.25)'; g.lineWidth = 2; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.font = P.FONT(56); g.fillStyle = '#ffffff'; g.fillText('DOT-COM STOCKS', 40, 80); g.font = P.FONT(40); g.fillStyle = '#9ab'; g.fillText('1998', 60, h - 30); g.fillText('2000', w * 0.62, h - 30); g.fillText('2001', w - 160, h - 30); }), transparent: true, side: THREE.DoubleSide, toneMapped: false, fog: false }), [0, 0, 0], { cast: false });
  const CH = []; for (let i = 0; i <= 60; i++) { const u = i / 60; const y = u < 0.62 ? -11 + Math.pow(u / 0.62, 2.2) * 21 + Math.sin(u * 40) * 0.8 : 10 - Math.pow((u - 0.62) / 0.38, 1.2) * 26 + Math.sin(u * 50) * 0.6; CH.push(v3(-19 + u * 38, y, 0.3)); }
  const chartLine = mesh(chartG, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(CH), 240, 0.42, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, toneMapped: false, fog: false }), [0, 0, 0], { cast: false });
  { const pos = chartLine.geometry.attributes.position, col = []; for (let i = 0; i < pos.count; i++) { const u = (pos.getX(i) + 19) / 38; const c = new THREE.Color(u < 0.62 ? '#2fe08a' : '#ff3a3a'); col.push(c.r, c.g, c.b); } chartLine.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); }
  const chartN = chartLine.geometry.index.count;
  noOcclude(chartG);

  // =====================================================================================================================
  // F. inside the internet: a light tunnel
  const F = mk('F');
  FOG.F = new THREE.FogExp2('#0a0626', 0.012);
  const tunT = P.texOf(512, 512, (g, w, h) => { g.fillStyle = '#0a0a2a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(80,200,255,0.5)'; g.lineWidth = 3; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } g.strokeStyle = 'rgba(200,90,255,0.35)'; for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } const r = mulberry(3); for (let i = 0; i < 60; i++) { g.fillStyle = ['#7fe0c4', '#ff8a1f', '#ff4d9d'][i % 3]; g.fillRect(Math.floor(r() * 16) * 32 - 2, r() * h, 6, 30 + r() * 60); } });
  tunT.repeat.set(10, 40);
  const tube = mesh(F, new THREE.CylinderGeometry(5, 5, 320, 48, 1, true).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ map: tunT, side: THREE.BackSide, toneMapped: false }), [0, 0, -150], { cast: false });
  void tube;
  const rings = new THREE.InstancedMesh(new THREE.TorusGeometry(4.6, 0.09, 6, 48), P.basic({ color: '#ffffff' }), 100);
  for (let i = 0; i < 100; i++) { _M.compose(_P.set(0, 0, -i * 3.2), _Q.identity(), _S.set(1, 1, 1)); rings.setMatrixAt(i, _M); rings.setColorAt(i, new THREE.Color(['#4ad0ff', '#c070ff', '#7fe0c4', '#ff8a1f'][i % 4])); }
  noOcclude(rings); F.add(rings);
  const NB = 500, bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 10, 8), P.basic({ color: '#ffffff' }), NB); noOcclude(bubbles); F.add(bubbles);
  const BU = []; { const r = mulberry(6); for (let i = 0; i < NB; i++) { const a = r() * 6.28, rr = 1 + r() * 3.2; BU.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr, z: -r() * 320, s: 0.5 + r() * 1.4, k: r() }); bubbles.setColorAt(i, new THREE.Color(['#7fe0c4', '#ffd23f', '#ff6ad5', '#6ab4ff', '#ffffff'][i % 5])); } }
  const gates = [['1999', -30], ['2003', -95], ['2006', -175]].map(([y, z]) => { const m = mesh(F, new THREE.PlaneGeometry(9, 3.4), P.basic({ map: P.signTex(y, { w: 1024, h: 384, bg: null, fg: '#ffffff', stroke: '#ff3aa0', px: 300 }), transparent: true, depthWrite: false }), [0, 0.6, z], { cast: false }); noOcclude(m); return m; });
  void gates;
  mesh(F, new THREE.CircleGeometry(5, 48), P.basic({ color: '#ffffff' }), [0, 0, -262], { cast: false });
  const tunZ = (t) => { const u = Math.max(0, t - 41.9); return -(17.5 * u * u + 22 * u); };

  // =====================================================================================================================
  // G. cosy 2007 living room
  const G = mk('G');
  FOG.G = new THREE.Fog('#3a2a3a', 20, 60);
  const floorG = std(0xffffff, { map: woodTex('#9a6a42', { planks: 9, seed: 12 }), roughness: 0.55 }); floorG.map.repeat.set(3, 3);
  const wallG = std(0xffffff, { roughness: 0.9, map: P.texOf(256, 256, (g, w, h) => { g.fillStyle = '#f2d8b0'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(200,120,60,0.12)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 12, h); }) }); wallG.map.repeat.set(6, 2);
  room(G, { w: 10, d: 9, h: 3, floor: floorG, wall: wallG, ceil: '#fff4e4', skip: ['right'] });
  mesh(G, new THREE.BoxGeometry(0.1, 3, 2.4), wallG, [5, 1.5, -3.3]); mesh(G, new THREE.BoxGeometry(0.1, 3, 2.4), wallG, [5, 1.5, 3.3]);
  mesh(G, new THREE.BoxGeometry(0.1, 0.9, 4.2), wallG, [5, 0.45, 0]); mesh(G, new THREE.BoxGeometry(0.1, 0.6, 4.2), wallG, [5, 2.7, 0]);
  mesh(G, new THREE.PlaneGeometry(30, 12), P.basic({ map: paintTex(1024, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a2a6a'); gr.addColorStop(0.55, '#c86a8a'); gr.addColorStop(0.75, '#ffb070'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = mulberry(5); for (let i = 0; i < 14; i++) { const x = r() * w; g.fillStyle = '#2a1e2e'; g.fillRect(x, h * 0.62, 70, 80); g.beginPath(); g.moveTo(x - 10, h * 0.62); g.lineTo(x + 35, h * 0.55); g.lineTo(x + 80, h * 0.62); g.fill(); g.fillStyle = '#ffd890'; g.fillRect(x + 12, h * 0.66, 14, 14); g.fillRect(x + 44, h * 0.66, 14, 14); } g.fillStyle = '#1a141e'; g.fillRect(0, h * 0.75, w, h); }) }), [12, 1.5, 0], { cast: false }).rotation.y = -Math.PI / 2;
  const movieC = document.createElement('canvas'); movieC.width = 512; movieC.height = 288; const movieTex = new THREE.CanvasTexture(movieC); movieTex.colorSpace = THREE.SRGBColorSpace;
  const tv = P.makeFlatTV(movieTex); tv.g.position.set(0, 0, -4.15); G.add(tv.g);
  let movieKey = '';
  function drawMovie(t) {
    const state = t < 46.45 ? 'menu' : t < 46.75 ? 'play' : 'movie'; const fr = state === 'movie' ? Math.floor(t * 12) : 0; const key = state + fr; if (key === movieKey) return; movieKey = key;
    const g = movieC.getContext('2d'), w = 512, h = 288;
    if (state !== 'movie') { g.fillStyle = '#101018'; g.fillRect(0, 0, w, h); for (let k = 0; k < 4; k++) { g.drawImage(posterTex(k + 4, 96, 144).image, 40 + k * 112, 70, 96, 144); } if (state === 'play') { g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(220, 90); g.lineTo(310, 144); g.lineTo(220, 198); g.fill(); } }
    else { const u = (t - 46.75); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a1a4a'); gr.addColorStop(1, '#6a2a8a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = mulberry(4); g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) g.fillRect(r() * w, r() * h * 0.7, 2, 2); g.fillStyle = '#ffb070'; g.beginPath(); g.arc(380, 90, 46, 0, 7); g.fill(); g.fillStyle = '#2a1a3a'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, 210); g.lineTo(140, 170); g.lineTo(260, 220); g.lineTo(400, 180); g.lineTo(w, 210); g.lineTo(w, h); g.fill(); const x = 60 + u * 60; g.fillStyle = '#7fe0c4'; g.beginPath(); g.ellipse(x, 120 + Math.sin(u * 3) * 10, 46, 16, -0.1, 0, 7); g.fill(); g.fillStyle = '#ffd23f'; g.fillRect(x - 70, 116 + Math.sin(u * 3) * 10, 30, 6); }
    movieTex.needsUpdate = true;
  }
  const sofa = P.makeSofa('#d8643a'); sofa.position.set(0, 0, 1.55); sofa.rotation.y = Math.PI; G.add(sofa);
  const rug = P.makeRug(4, 3); rug.position.set(0, 0.005, -1.0); G.add(rug);
  mesh(G, new RoundedBoxGeometry(1.4, 0.08, 0.7, 2, 0.03), std('#6a4a30', { roughness: 0.5 }), [0, 0.42, -0.6]);
  for (const [x, z] of [[-0.6, -0.85], [0.6, -0.85], [-0.6, -0.35], [0.6, -0.35]]) mesh(G, new THREE.BoxGeometry(0.05, 0.4, 0.05), std('#4a3220'), [x, 0.2, z]);
  const bowl = new THREE.Group(); mesh(bowl, new THREE.SphereGeometry(0.16, 16, 8, 0, 6.3, Math.PI / 2, Math.PI / 2), std('#e8402a', { side: THREE.DoubleSide }), [0, 0.16, 0]); const pc = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.028, 0), std('#fff2c0'), 40); const rp = mulberry(3); for (let i = 0; i < 40; i++) { _M.compose(_P.set((rp() - 0.5) * 0.22, 0.13 + rp() * 0.06, (rp() - 0.5) * 0.22), _Q.identity(), _S.set(1, 1, 1)); pc.setMatrixAt(i, _M); } bowl.add(pc); bowl.position.set(0.3, 0.46, -0.55); G.add(bowl);
  for (const x of [-2.2, 2.2]) { const l = P.makeLamp(); l.position.set(x, 0, 1.9); G.add(l); const pl = new THREE.PointLight('#ffcf90', 5, 8, 1.6); pl.position.set(x, 1.5, 1.9); G.add(pl); }
  const shelfG = P.makeShelf(2.4, 2.2, 31, { color: '#7a4a2a' }); shelfG.position.set(-4.75, 0, -1.6); shelfG.rotation.y = Math.PI / 2; G.add(shelfG);
  for (const [x, z] of [[-4.3, -3.8], [4.3, -3.8]]) { const b = makeBush(mulberry(x * 7 + 1), 0.8, 0x3f8a36); b.position.set(x, 0.55, z); G.add(b); mesh(G, new THREE.CylinderGeometry(0.3, 0.22, 0.55, 14), std('#2fb5a0'), [x, 0.27, z]); }
  for (let k = 0; k < 3; k++) mesh(G, new THREE.PlaneGeometry(0.6, 0.45), std(0xffffff, { map: posterTex(k + 2, 256, 192) }), [-2.6 + k * 0.8, 2.1, -4.43]);
  const G_hemi = new THREE.HemisphereLight('#ffe2c0', '#5a3a2a', 0.85); G.add(G_hemi);
  const G_sun = sun(G, v3(1, 0.6, 0.2), '#ffb080', 1.4, 8, 30);
  const tvGlow = new THREE.PointLight('#8ab0ff', 0, 7, 1.5); tvGlow.position.set(0, 1.2, -3.4); G.add(tvGlow);
  // the three "no" icons over the TV, each crossed out
  const icons = [];
  { const mk3 = (build, x) => { const grp = new THREE.Group(); grp.position.set(x, 2.35, 2.7); G.add(grp); build(grp); const X = new THREE.Group(); for (const a of [0.78, -0.78]) { const b = mesh(X, new RoundedBoxGeometry(0.7, 0.09, 0.06, 2, 0.03), P.basic({ color: '#ff2a2a' }), [0, 0, 0.2]); b.rotation.z = a; } grp.add(X); icons.push({ grp, X }); };
    mk3((g) => { const e = P.makeEnvelope(false); e.g.scale.setScalar(2.3); g.add(e.g); }, -0.85);
    mk3((g) => { mesh(g, new THREE.BoxGeometry(0.5, 0.32, 0.2), std('#6a3fb5'), [0, -0.04, 0]); mesh(g, new THREE.BoxGeometry(0.54, 0.09, 0.22), std('#ff8a1f'), [0, 0.13, 0]); mesh(g, new THREE.BoxGeometry(0.12, 0.18, 0.01), std('#a8d8ff', { emissive: '#ffe0a0', emissiveIntensity: 0.4 }), [0, -0.1, 0.105]); }, 0);
    mk3((g) => { const m = std('#ffd23f', { emissive: '#ff9a20', emissiveIntensity: 0.4 }); const c1 = mesh(g, new THREE.ConeGeometry(0.15, 0.2, 16), m, [0, 0.1, 0]); c1.rotation.x = Math.PI; mesh(g, new THREE.ConeGeometry(0.15, 0.2, 16), m, [0, -0.1, 0]); for (const y of [-0.21, 0.21]) mesh(g, new THREE.CylinderGeometry(0.19, 0.19, 0.03, 16), std('#8a5a3a'), [0, y, 0]); }, 0.85);
  }

  // =====================================================================================================================
  // H. the 2013 film set
  const Hs = mk('H');
  FOG.H = new THREE.Fog('#0e0e14', 22, 70);
  mesh(Hs, new THREE.PlaneGeometry(60, 50).rotateX(-Math.PI / 2), std('#3a3a40', { roughness: 0.85, map: concreteTex() }), [0, 0, 0]);
  room(Hs, { w: 34, d: 26, h: 11, floor: std('#2a2a2e'), wall: std('#151518', { roughness: 1 }), ceil: '#101012' });
  for (const z of [-4, 2, 8]) mesh(Hs, new THREE.BoxGeometry(30, 0.35, 0.35), std('#5a5a62', { metalness: 0.7, roughness: 0.4 }), [0, 8.5, z]);
  // the "set": a grand office for a made-up political thriller
  const setPanel = std(0xffffff, { map: woodTex('#3a2414', { planks: 6, seed: 21 }), roughness: 0.5 });
  mesh(Hs, new THREE.BoxGeometry(12, 5, 0.3), setPanel, [0, 2.5, -6.2]);
  for (const s of [-1, 1]) mesh(Hs, new THREE.BoxGeometry(0.3, 5, 4), setPanel, [s * 6, 2.5, -4.3]);
  const nightView = paintTex(512, 1024, (g, w, h) => { g.fillStyle = '#0a1030'; g.fillRect(0, 0, w, h); const r = mulberry(8); for (let i = 0; i < 18; i++) { const x = r() * w, hh = 200 + r() * 600, ww = 40 + r() * 80; g.fillStyle = '#141a3a'; g.fillRect(x, h - hh, ww, hh); for (let k = 0; k < 40; k++) { g.fillStyle = r() < 0.5 ? '#ffd890' : '#8ab0ff'; g.fillRect(x + 6 + Math.floor(r() * (ww / 14)) * 12, h - hh + 10 + Math.floor(r() * (hh / 18)) * 16, 6, 8); } } g.fillStyle = '#e8e8f0'; g.beginPath(); g.arc(w * 0.7, 140, 40, 0, 7); g.fill(); });
  for (const x of [-3.6, 3.6]) { mesh(Hs, new THREE.PlaneGeometry(2.2, 3.4), P.basic({ map: nightView }), [x, 2.6, -6.03], { cast: false }); for (const y of [0.9, 4.3]) mesh(Hs, new THREE.BoxGeometry(2.5, 0.15, 0.2), std('#c8b080', { metalness: 0.5 }), [x, y, -6.0]); for (const dx of [-1.17, 0, 1.17]) mesh(Hs, new THREE.BoxGeometry(0.12, 3.4, 0.2), std('#c8b080', { metalness: 0.5 }), [x + dx, 2.6, -6.0]); }
  mesh(Hs, new THREE.PlaneGeometry(12, 5.4).rotateX(-Math.PI / 2), std('#7a1a22', { roughness: 1 }), [0, 0.01, -3.6]);
  mesh(Hs, new RoundedBoxGeometry(2.4, 0.12, 1.0, 2, 0.03), std('#3a2010', { roughness: 0.35 }), [0.6, 0.78, -4.2]);
  mesh(Hs, new THREE.BoxGeometry(2.3, 0.7, 0.9), std('#2e1a0c', { roughness: 0.5 }), [0.6, 0.36, -4.2]);
  const deskLamp = P.makeLamp('#a8ffd0'); deskLamp.scale.setScalar(0.45); deskLamp.position.set(1.4, 0.84, -4.4); Hs.add(deskLamp);
  const chH = P.makeChair('#4a1a1a'); chH.scale.setScalar(1.15); chH.position.set(0.6, 0, -5.0); Hs.add(chH);
  // film gear
  const cam1 = P.makeFilmCamera(); cam1.g.position.set(0, 0, 2.4); cam1.g.rotation.y = Math.PI; Hs.add(cam1.g);
  const cam2 = P.makeFilmCamera(); cam2.g.position.set(-3.6, 0, 1.6); cam2.g.rotation.y = Math.PI - 0.55; Hs.add(cam2.g);
  for (const s of [-1, 1]) mesh(Hs, new THREE.BoxGeometry(0.08, 0.05, 6), std('#9aa0a8', { metalness: 0.8 }), [s * 0.45, 0.025, 3.5]);
  const stands = [[-5.2, 1.2], [5.2, 1.0], [-6.5, -2.5], [6.6, -2.2]].map(([x, z]) => { const L = P.makeLightStand('#fff2d0', 7); L.g.position.set(x, 0, z); L.head.lookAt(v3(x, 2.4, z).add(v3(-x * 0.2, -1.2, -3 - z * 0.3).normalize())); L.head.rotation.y = Math.atan2(-x, -3.6 - z); L.head.rotation.x = 0.25; Hs.add(L.g); return L; });
  void stands;
  for (const [x, z] of [[-4.5, -3], [4.5, -3]]) { const s = new THREE.SpotLight('#fff0d8', 60, 16, 0.6, 0.5, 1.5); s.position.set(x, 3.6, z + 4); s.target.position.set(x * 0.2, 1.2, -4.2); s.castShadow = x < 0; s.shadow.mapSize.set(2048, 2048); Hs.add(s, s.target); }
  const H_hemi = new THREE.HemisphereLight('#8a90b0', '#201a1a', 0.55); Hs.add(H_hemi);
  const dirH = sun(Hs, v3(0.3, 1, 0.6), '#d8e0ff', 0.6, 14, 40); void dirH;
  const dchair = new THREE.Group(); mesh(dchair, new THREE.BoxGeometry(0.55, 0.05, 0.45), std('#1a1a1a'), [0, 0.6, 0]); mesh(dchair, new THREE.PlaneGeometry(0.55, 0.3), std('#1a1a1a', { side: THREE.DoubleSide }), [0, 0.95, -0.22]); for (const s of [-1, 1]) for (const f of [-1, 1]) { const l = mesh(dchair, new THREE.BoxGeometry(0.04, 0.85, 0.04), std('#c8a06a'), [s * 0.26, 0.42, f * 0.18]); l.rotation.x = f * 0.35; } dchair.position.set(2.6, 0, 3.2); dchair.rotation.y = Math.PI + 0.4; Hs.add(dchair);
  // the wall of other people's shows (switch off on "...and start making your own")
  const tiles = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const k = r * 4 + c, tx = paintTex(320, 180, (g, w, h) => { const rr = mulberry(k + 40); const hue = Math.floor(rr() * 360); const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, `hsl(${hue},70%,45%)`); gr.addColorStop(1, `hsl(${(hue + 60) % 360},70%,30%)`); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(w * (0.3 + rr() * 0.4), h * 0.45, 30 + rr() * 20, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, h - 40, w, 40); g.fillStyle = '#fff'; g.font = P.FONT(22); g.fillText(['RERUN', 'SHOW', 'CLASSIC', 'SERIES'][k % 4] + ' ' + (k + 1), 14, h - 13); });
    const m = P.basic({ map: tx }); const tile = mesh(Hs, new THREE.BoxGeometry(1.7, 0.98, 0.08), [std('#111'), std('#111'), std('#111'), std('#111'), m, std('#111')], [-8.2 + c * 1.85 * 0, 1.4 + r * 1.1, -2.6 + c * 1.85]); tile.rotation.y = Math.PI / 2; tiles.push(m);
  }
  mesh(Hs, new THREE.BoxGeometry(0.2, 3.6, 7.8), std('#0a0a0c'), [-8.4, 2.5, 0.2]);

  // =====================================================================================================================
  // I. a night city, a rooftop, a phone, the giant board
  const I = mk('I'); const RY = 42;
  I.add(skyDome('#050a24', '#14206a', '#3a2a6a', v3(0.3, 0.1, 1)));
  FOG.I = new THREE.FogExp2('#101a48', 0.0032);
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 2400 }, (_, i) => { const r = mulberry(i + 1)(); return i % 3 === 1 ? 200 + r * 500 : (r - 0.5) * 1600; }), 3)), new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, fog: false })); I.add(stars);
  const I_hemi = new THREE.HemisphereLight('#6a7ad8', '#1a1430', 0.75); I.add(I_hemi);
  const I_moon = sun(I, v3(-0.3, 0.8, -0.5), '#a8b8ff', 0.9, 14, 120); I_moon.target.position.set(0, RY, 0); I_moon.position.add(v3(0, RY, 0));
  mesh(I, new THREE.BoxGeometry(24, RY, 24), new THREE.MeshStandardMaterial({ color: '#ffffff', map: P.windowTex(5, { lit: 0.6, warm: 0.5 }), emissive: '#ffffff', emissiveMap: P.windowTex(5, { lit: 0.6, warm: 0.5 }), emissiveIntensity: 1, roughness: 0.6 }), [0, RY / 2, 0]);
  mesh(I, new THREE.BoxGeometry(24.4, 0.3, 24.4), std('#6a5a50', { roughness: 0.9, map: woodTex('#8a6a50', { planks: 10, seed: 2 }) }), [0, RY + 0.15, 0]);
  for (const s of [-1, 1]) { mesh(I, new THREE.BoxGeometry(24, 1.0, 0.1), new THREE.MeshStandardMaterial({ color: '#bfe0ff', transparent: true, opacity: 0.2 }), [0, RY + 0.8, s * 12], { cast: false }); mesh(I, new THREE.BoxGeometry(0.1, 1.0, 24), new THREE.MeshStandardMaterial({ color: '#bfe0ff', transparent: true, opacity: 0.2 }), [s * 12, RY + 0.8, 0], { cast: false }); }
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 8, 6), P.basic({ color: '#ffd890' }), 80); noOcclude(bulbs);
  for (let i = 0; i < 80; i++) { const k = (i % 40) / 39, row = Math.floor(i / 40); const x = -5 + k * 10, z = row ? 2.5 : -2.5; _M.compose(_P.set(x, RY + 3.0 - Math.sin(k * Math.PI) * 0.6, z), _Q.identity(), _S.set(1, 1, 1)); bulbs.setMatrixAt(i, _M); }
  I.add(bulbs);
  for (const x of [-5, 5]) mesh(I, new THREE.CylinderGeometry(0.05, 0.05, 3, 8), std('#3a3a40'), [x, RY + 1.5, 0]);
  const ipl = new THREE.PointLight('#ffc880', 8, 12, 1.4); ipl.position.set(0, RY + 2.6, 0); I.add(ipl);
  for (const [x, z] of [[-3, -2], [3.5, -1.5], [-2.5, 3], [4, 3]]) { const b = makeBush(mulberry(x * 5 + z), 0.8, 0x2f7a46); b.position.set(x, RY + 0.6, z); I.add(b); mesh(I, new THREE.BoxGeometry(0.8, 0.6, 0.8), std('#c86a3a'), [x, RY + 0.6, z]); }
  const lounger = new THREE.Group(); mesh(lounger, new RoundedBoxGeometry(0.8, 0.16, 1.0, 2, 0.05), std('#2fb5a0', { roughness: 0.9 }), [0, 0.42, 0]); for (const s of [-1, 1]) for (const f of [-1, 1]) mesh(lounger, new THREE.BoxGeometry(0.05, 0.34, 0.05), std('#2a2a2a'), [s * 0.35, 0.17, f * 0.4]); lounger.position.set(0, RY + 0.3, 0); I.add(lounger);
  I.add(P.cityBlocks(300, (r) => { for (;;) { const x = (r() - 0.5) * 700, z = (r() - 0.5) * 700 + 120; if (Math.abs(x) < 16 && z > -40 && z < 150) continue; if (Math.hypot(x, z) < 20) continue; return [x, z]; } }, { seed: 7, lit: 0.62, warm: 0.45, h: [16, 90] }));
  mesh(I, new THREE.PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2), std('#0c0e1a'), [0, 0, 0], { cast: false });
  const carsI = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.3, 2.4), P.basic({ color: '#ffffff' }), 120); noOcclude(carsI); I.add(carsI);
  const CI = []; { const r = mulberry(17); for (let i = 0; i < 120; i++) { CI.push({ x: (r() - 0.5) * 9, z0: r() * 400 - 100, v: (r() < 0.5 ? 1 : -1) * (8 + r() * 6) }); carsI.setColorAt(i, new THREE.Color(CI[i].v > 0 ? '#ff3a2a' : '#fff2c0')); } }
  // the giant board
  const boardC = document.createElement('canvas'); boardC.width = 1600; boardC.height = 640; const boardTex = new THREE.CanvasTexture(boardC); boardTex.colorSpace = THREE.SRGBColorSpace;
  const bigBoard = mesh(I, new THREE.PlaneGeometry(60, 24), new THREE.MeshBasicMaterial({ map: boardTex, transparent: true, toneMapped: false, fog: false, side: THREE.DoubleSide }), [0, 78, 140], { cast: false });
  bigBoard.rotation.y = Math.PI; noOcclude(bigBoard);
  let boardKey = '';
  function drawBoard(t) {
    let big, small, col;
    if (t < 63.9) { const n = Math.floor(325e6 * smooth(ramp(t, 60.55, 62.7))); big = n.toLocaleString('en-US') + (t > 62.7 ? '+' : ''); small = 'ACCOUNTS'; col = '#7fe0c4'; }
    else if (t < 66.45) { big = '$50,000,000'; small = 'WHAT THEY WOULDN\'T PAY'; col = '#ff8a1f'; }
    else { const u = smooth(ramp(t, 66.45, 67.4)); big = u < 1 ? '$' + Math.floor(5e7 + u * u * 3.5e11).toLocaleString('en-US') : '$ HUNDREDS OF BILLIONS'; small = 'WHAT IT\'S WORTH TODAY'; col = '#ffd23f'; }
    const key = big + small; if (key === boardKey) return; boardKey = key;
    const g = boardC.getContext('2d'), w = 1600, h = 640; g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(10,12,40,0.7)'; g.beginPath(); g.roundRect(10, 10, w - 20, h - 20, 40); g.fill(); g.lineWidth = 10; g.strokeStyle = col; g.stroke();
    g.textAlign = 'center'; g.fillStyle = col; let px = 210; g.font = P.FONT(px); while (g.measureText(big).width > w - 120 && px > 60) { px -= 8; g.font = P.FONT(px); } g.fillText(big, w / 2, 330);
    g.fillStyle = '#ffffff'; g.font = P.FONT(90); g.fillText(small, w / 2, 500);
    boardTex.needsUpdate = true;
  }

  // =====================================================================================================================
  // J. a pine-forest town in Oregon at dusk, the last little video store
  const J = mk('J');
  const J_sunDir = v3(-0.9, 0.12, 0.3).normalize();
  J.add(skyDome('#24205a', '#8a5aa8', '#ff9a5a', J_sunDir));
  FOG.J = new THREE.Fog('#8a6a9a', 60, 380);
  const J_hemi = new THREE.HemisphereLight('#9a8ad8', '#3a3020', 0.7); J.add(J_hemi);
  const J_sun = sun(J, J_sunDir, '#ff9a60', 2.2, 40);
  mesh(J, new THREE.PlaneGeometry(800, 800).rotateX(-Math.PI / 2), std('#56683e', { roughness: 1 }), [0, 0, 0]);
  const roadJ = P.texOf(256, 512, (g, w, h) => { g.fillStyle = '#3a3a40'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23f'; for (let y = 0; y < h; y += 64) { g.fillRect(w / 2 - 8, y, 6, 40); g.fillRect(w / 2 + 2, y, 6, 40); } g.fillStyle = '#eee'; g.fillRect(6, 0, 6, h); g.fillRect(w - 12, 0, 6, h); }); roadJ.repeat.set(1, 30);
  mesh(J, new THREE.PlaneGeometry(9, 400).rotateX(-Math.PI / 2), std(0xffffff, { map: roadJ, roughness: 0.9 }), [-2, 0.01, 0]);
  mesh(J, new THREE.PlaneGeometry(12, 26).rotateX(-Math.PI / 2), std('#4a4a50', { map: asphalt, roughness: 0.9 }), [8, 0.012, 0]);
  // the store: a small strip of shops, ours is the lit one
  const stucco = std(0xffffff, { roughness: 0.95, map: P.texOf(256, 256, (g, w, h) => { g.fillStyle = '#d8c0a0'; g.fillRect(0, 0, w, h); const r = mulberry(4); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '80,60,40'},${0.08 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); } }) });
  mesh(J, new THREE.BoxGeometry(10, 4.4, 26), stucco, [19, 2.2, 0]);
  mesh(J, new THREE.BoxGeometry(1.2, 1.2, 26.4), std('#6a4a8a', { roughness: 0.7 }), [14.2, 4.0, 0]);
  const storeView = paintTex(512, 256, (g, w, h) => { g.fillStyle = '#ffe2a8'; g.fillRect(0, 0, w, h); for (let k = 0; k < 3; k++) { g.fillStyle = '#c8864a'; g.fillRect(20 + k * 170, 40, 130, 200); const r = mulberry(k + 2); for (let row = 0; row < 5; row++) for (let c = 0; c < 9; c++) { g.fillStyle = ['#ff4d6d', '#3a86ff', '#ffd23f', '#06d6a0', '#8338ec'][Math.floor(r() * 5)]; g.fillRect(26 + k * 170 + c * 14, 48 + row * 38, 11, 30); } } });
  mesh(J, new THREE.PlaneGeometry(6.4, 2.4), new THREE.MeshStandardMaterial({ color: 0xffffff, map: storeView, emissive: 0xffffff, emissiveMap: storeView, emissiveIntensity: 1.0, roughness: 0.1 }), [13.98, 1.75, 1.2], { cast: false }).rotation.y = -Math.PI / 2;
  mesh(J, new THREE.BoxGeometry(0.1, 2.3, 1.2), std('#a8d8ff', { emissive: '#ffd890', emissiveIntensity: 0.6, roughness: 0.05 }), [13.98, 1.15, -3.0]);
  mesh(J, new THREE.PlaneGeometry(6, 1.0), P.basic({ map: P.signTex('VIDEO', { w: 1024, h: 170, bg: '#1e1446', fg: '#ffd23f', px: 130 }) }), [13.58, 4.0, 0.2], { cast: false }).rotation.y = -Math.PI / 2;
  const openMat = P.basic({ map: P.signTex('OPEN', { w: 512, h: 200, bg: null, fg: '#ff3a4a', px: 160 }), transparent: true });
  const openSign = mesh(J, new THREE.PlaneGeometry(1.3, 0.5), openMat, [13.9, 2.15, 2.6], { cast: false }); openSign.rotation.y = -Math.PI / 2; noOcclude(openSign);
  const openGlow = new THREE.PointLight('#ff3a4a', 2, 4, 1.6); openGlow.position.set(13.4, 2.1, 2.6); J.add(openGlow);
  for (const z of [-9, 9]) { mesh(J, new THREE.PlaneGeometry(6, 2.2), std('#2a2630', { roughness: 0.1, metalness: 0.5 }), [13.98, 1.6, z], { cast: false }).rotation.y = -Math.PI / 2; }
  const shopL = new THREE.PointLight('#ffd890', 6, 10, 1.5); shopL.position.set(12.4, 2.6, 0.5); J.add(shopL);
  for (const z of [-11, 11]) { mesh(J, new THREE.CylinderGeometry(0.08, 0.1, 6, 8), std('#3a3a40', { metalness: 0.6 }), [5, 3, z]); mesh(J, new THREE.BoxGeometry(0.8, 0.2, 0.4), new THREE.MeshStandardMaterial({ color: '#fff4d8', emissive: '#ffd890', emissiveIntensity: 2.5 }), [5.4, 6, z], { cast: false }); const l = new THREE.PointLight('#ffd890', 10, 16, 1.6); l.position.set(5.4, 5.6, z); J.add(l); }
  [[9, -6, '#7a2a2a'], [9.5, 5, '#2a5a7a']].forEach(([x, z, c], i) => { const car = makeCar(c, i + 9); car.position.set(x, 0, z); J.add(car); });
  J.add(P.pineForest(700, (r) => { for (;;) { const x = (r() - 0.5) * 500, z = (r() - 0.5) * 500; if (x > -9 && x < 26 && Math.abs(z) < 20) continue; if (Math.abs(x + 2) < 8) continue; return [x, z]; } }, { seed: 9, scale: [7, 16] }));
  const mtn = std('#5a5a7a', { roughness: 1 }), snow = std('#f4f0ff', { roughness: 0.8 });
  [[240, -60, 90], [260, 90, 70], [300, 10, 110]].forEach(([x, z, h]) => { mesh(J, new THREE.ConeGeometry(h * 0.9, h, 10), mtn, [x, h / 2 - 4, z], { cast: false }); mesh(J, new THREE.ConeGeometry(h * 0.27, h * 0.3, 10), snow, [x, h - 4 - h * 0.15 + 0.5, z], { cast: false }); });

  // =====================================================================================================================
  // ---------------------------------------------------------------- camera keys [t, pos, look, fov]
  const flyCam = (dx, dy, dz, lx = 0.5, ly = 0, lz = -0.4) => [(t) => flyPath(t).add(v3(dx, dy, dz)), (t) => flyPath(t).add(v3(lx, ly, lz))];
  // ---- the boardroom loop, in loop time c: the end (c < 0) flies in over the CD envelope and lands on frame 1;
  // the cold open (c >= 0) rides the $50M folder across the table, then pushes into the boss trying not to laugh.
  const LK = [
    [-3.13, e3(-0.05, FL0 + 1.1, 1.75), e3(-0.3, FL0 + 0.88, 0.85), 40, 6],
    [-1.6, e3(0.05, FL0 + 1.25, 2.3), e3(-0.05, FL0 + 0.88, -0.2), 50, 2],
    [-0.6, e3(0.0, FL0 + 1.28, 2.15), e3(0.1, FL0 + 0.9, -0.5), 52, -2],
    [0.0, e3(-0.05, FL0 + 1.3, 2.0), e3(-0.12, FL0 + 0.91, -1.0), 54, -4],
    [1.3, e3(-0.2, FL0 + 1.3, 1.5), e3(-0.35, FL0 + 0.9, -1.35), 52, 2],
    [2.4, e3(-0.25, FL0 + 1.35, 1.0), e3(-0.45, FL0 + 0.75, -1.2), 54, 0],
    [3.6, e3(-0.45, FL0 + 1.38, -0.45), e3(-0.6, FL0 + 1.3, -1.35), 40, 4],
    [CO, e3(-0.5, FL0 + 1.38, -0.6), e3(-0.6, FL0 + 1.32, -1.35), 38, 6],
  ];
  const KEYS = [
    // ---- A. "You're Reed Hastings": arc in to Reed and the envelope, swing low, whip up to the giant
    [0.0, a3(-1.2, 1.35, 4.4), a3(0.05, 1.45, 1.4), 46, 6],
    [1.2, a3(-0.5, 1.55, 3.4), a3(0.02, 1.48, 1.4), 40, 2],
    [2.4, a3(-0.15, 1.56, 2.9), a3(0.06, 1.42, 1.4), 36, 0],
    [3.2, a3(-0.5, 1.45, 3.1), a3(0.0, 1.6, 1.3), 38, -3],
    [3.9, a3(0.5, 1.15, 4.4), a3(0.0, 4.5, -4), 46, 7],
    [4.6, a3(1.3, 1.3, 6.9), a3(-1.5, 8.5, -5), 54, 4],
    [JT[0] - 0.01, a3(2.2, 1.8, 8.8), a3(-5, 9.0, -5), 58, 0],
    // ---- B. 1997 town: crane down onto the CD, the mailbox, ride with the envelope, the porch
    [JT[0] + 0.01, b3(2.8, 2.4, 5.0), b3(0.2, 1.3, 1.0), 52, 6],
    [6.3, b3(1.6, 1.55, 2.95), b3(0.62, 1.4, 1.3), 38, 1],
    [7.4, b3(1.5, 1.55, 3.7), b3(0.1, 1.35, 1.0), 46, -3],
    [8.4, b3(1.9, 1.45, 3.2), b3(0.5, 1.25, 1.0), 44, 0],
    [9.2, b3(1.85, 1.5, 2.7), b3(0.55, 1.28, 1.1), 44, 2],
    [10.05, b3(0.7, 1.55, 3.1), b3(0.9, 1.15, 0.95), 46, 0],
    [10.7, ...flyCam(-2.2, 0.7, 2.6), 52, -7],
    [11.3, ...flyCam(-2.3, 1.3, 2.6), 52, 6],
    [11.8, ...flyCam(-0.4, 2.4, 2.4), 48, -3],
    [12.4, b3(HX + 0.1, 2.3, -2.3), b3(HX, 1.2, -5.5), 56, 0],
    [12.9, b3(HX + 0.05, 1.95, -2.9), b3(HX - 0.15, 1.6, -5.3), 44, -2],
    [13.75, b3(HX + 0.0, 1.95, -3.2), b3(HX - 0.22, 1.85, -5.1), 44, 3],
    [JT[1] - 0.01, b3(HX - 0.2, 1.95, -4.25), b3(HX - 0.32, 1.95, -5.0), 42, 0],
    // ---- C. 1998 office: tight on the website, swing out to the team, rise with the flock
    [JT[1] + 0.01, c3(4.25, 1.45, -0.3), c3(3.45, 1.02, 0.8), 34, -3],
    [15.7, c3(4.1, 1.5, -0.5), c3(3.45, 1.02, 0.8), 40, 2],
    [16.9, c3(4.7, 2.0, -2.2), c3(2.6, 1.2, 1.6), 48, 0],
    [17.7, c3(2.0, 2.5, -4.2), c3(0.4, 1.7, 3.0), 54, -4],
    [18.5, c3(0.6, 2.45, -1.6), c3(0, 2.3, 6), 54, 2],
    [JT[2] - 0.01, c3(0.2, 2.2, 2.6), c3(0, 3.0, 14), 54, 0],
    // ---- D. video store: low and tight on the angry customer, up to the sign, the smash, the new price
    [JT[2] + 0.01, d3(0.5, 1.38, -6.0), d3(0.0, 1.4, -2.8), 40, -5],
    [20.3, d3(0.3, 1.6, -5.45), d3(0.0, 1.4, -3.0), 38, 0],
    [21.2, d3(0.6, 1.7, -5.9), d3(0.2, 1.55, -2.6), 44, 2],
    [22.2, d3(1.2, 1.95, -6.3), d3(0.5, 2.1, -2.0), 52, 3],
    [23.4, d3(1.0, 2.05, -6.3), d3(0.35, 2.3, -1.6), 50, 0],
    [24.6, d3(0.9, 2.0, -6.2), d3(0.4, 2.3, -1.6), 50, -2],
    [25.5, d3(1.9, 1.95, -5.2), d3(3.0, 1.9, -2.3), 46, 0],
    [JT[3] - 0.01, d3(2.7, 1.9, -3.55), d3(3.2, 1.9, -2.4), 44, 0],
    // ---- E. Dallas: banking fly-in, the folder, the boss, "they say no", out through the glass into the crash
    [JT[3] + 0.01, e3(20, FL0 + 16, 64), e3(0, FL0 + 2, 0), 50, 9],
    [28.6, e3(7, FL0 + 4, 22), e3(0, FL0 + 1.4, 0), 48, -4],
    [29.7, e3(2.2, FL0 + 1.9, 7.2), e3(0, FL0 + 1.1, 0), 46, 0],
    [30.7, e3(1.6, FL0 + 2.3, 1.2), e3(-0.2, FL0 + 0.72, -0.4), 44, 2],
    [32.0, e3(1.6, FL0 + 1.9, 1.9), e3(-0.55, FL0 + 0.88, -0.9), 40, 0],
    [33.4, e3(0.05, FL0 + 1.42, 1.0), e3(-0.6, FL0 + 1.33, -1.35), 36, -3],
    [34.4, e3(-0.2, FL0 + 1.4, 0.6), e3(-0.6, FL0 + 1.34, -1.35), 32, 3],
    [35.2, e3(0.0, FL0 + 1.48, 0.8), e3(-0.6, FL0 + 1.36, -1.35), 36, 0],
    [36.0, e3(-0.15, FL0 + 1.9, -0.2), e3(-0.3, FL0 + 1.9, -6), 46, 0],
    [36.8, e3(-0.2, FL0 + 2.0, -4.6), e3(0, FL0 + 1.5, -30), 54, 5],
    [37.5, e3(0.0, FL0 + 0.6, -11), e3(0, FL0 - 3, -46), 56, -4],
    [JT[4] - 0.01, e3(0.0, FL0 - 6, -20), e3(0, FL0 - 14, -46), 58, 0],
    // ---- C. 2001: a third of the team leaves; Reed and the loading bar
    [JT[4] + 0.01, c3(-5.2, 2.7, -4.6), c3(1.0, 0.95, 0.4), 50, -4],
    [40.0, c3(-1.8, 2.3, -4.4), c3(2.4, 0.95, 0.6), 48, 0],
    [40.55, c3(2.6, 2.0, -3.2), c3(3.4, 1.05, 0.75), 46, 3],
    [41.05, c3(4.2, 1.6, -0.6), c3(3.6, 1.1, 0.75), 42, 0],
    [41.5, c3(3.95, 1.35, 0.05), c3(3.5, 1.05, 0.75), 38, -2],
    [JT[5] - 0.01, c3(3.6, 1.12, 0.5), c3(3.5, 1.05, 0.75), 36, 0],
    // ---- F. the tunnel: a barrel roll on the way through
    [JT[5] + 0.01, (t) => f3(0.6 * Math.sin(t * 2), 0.4 * Math.cos(t * 1.7), 6 + tunZ(t)), (t) => f3(0, 0.5, -10 + tunZ(t)), 70, 0],
    [43.3, (t) => f3(0.6 * Math.sin(t * 2), 0.4 * Math.cos(t * 1.7), 6 + tunZ(t)), (t) => f3(0, 0.4, -10 + tunZ(t)), 76, 18],
    [JT[6] - 0.01, (t) => f3(0.2 * Math.sin(t * 2), 0.2 * Math.cos(t * 1.7), 6 + tunZ(t)), (t) => f3(0, 0.0, -10 + tunZ(t)), 80, 36],
    // ---- G. out of the TV, close on the remote, press play, the three crossed-out icons
    [JT[6] + 0.01, g3(0, 1.12, -3.9), g3(0, 1.0, 1.5), 62, 8],
    [45.5, g3(0.15, 1.25, -1.7), g3(0.3, 1.0, 1.3), 48, -3],
    [46.35, g3(0.75, 1.15, -0.35), g3(0.56, 1.08, 1.0), 40, 2],
    [47.2, g3(0.5, 1.75, -1.9), g3(0.1, 1.6, 2.2), 52, 0],
    [48.3, g3(0.4, 2.0, -1.6), g3(0, 2.0, 2.6), 52, -2],
    [49.6, g3(0.15, 2.05, -1.8), g3(0, 2.3, 2.7), 52, 2],
    [JT[7] - 0.01, g3(0.1, 2.2, -1.5), g3(0, 2.35, 2.7), 52, 0],
    // ---- A. dusk: lights out, the banner, the pins go out
    [JT[7] + 0.01, a3(-9, 2.2, 23), a3(0, 6, -5), 50, 5],
    [51.6, a3(-6, 1.7, 18.5), a3(0, 5.5, -5), 46, -4],
    [52.95, a3(-8.0, 2.5, 15.0), a3(-3.5, 7.0, -4.0), 50, 3],
    [JT[8] - 0.01, a3(-10, 3.0, 12.5), a3(-8, 8.5, -3.5), 50, 0],
    // ---- H. the film set
    [JT[8] + 0.01, h3(-3.2, 3.1, 6.6), h3(-7.6, 2.3, -0.6), 52, -5],
    [55.6, h3(-2.6, 2.6, 5.4), h3(-8.0, 2.3, 0.1), 48, 0],
    [57.2, h3(-0.6, 2.4, 5.8), h3(-4.8, 1.9, -0.6), 50, 3],
    [58.0, h3(1.2, 1.75, 1.2), h3(0.15, 1.45, -0.7), 44, -2],
    [58.8, h3(0.9, 1.75, 3.8), h3(0, 1.45, -3.6), 44, 0],
    [59.5, h3(0.5, 1.68, 1.4), h3(-0.8, 1.6, -4.6), 46, 2],
    [JT[9] - 0.01, h3(0.0, 1.75, -0.4), h3(-1.9, 2.1, -5.4), 48, 0],
    // ---- I. the phone, the city, the board
    [JT[9] + 0.01, i3(0.6, RY + 1.4, 0.1), i3(0.1, RY + 1.06, 0.42), 38, 4],
    [61.0, i3(1.0, RY + 1.7, -0.9), i3(0, RY + 1.0, 0.8), 48, -4],
    [62.3, i3(2.6, RY + 3.5, -7.0), i3(0, RY + 8, 40), 56, 3],
    [63.7, i3(1.0, RY + 8, -13), i3(0, 74, 140), 50, 0],
    [65.2, i3(0.4, RY + 13, -4), i3(0, 76, 140), 48, 0],
    [66.6, i3(0.2, RY + 20, 22), i3(0, 78, 140), 52, 0],
    [JT[10] - 0.01, i3(0.0, RY + 24, 34), i3(0, 78, 140), 52, 0],
    // ---- J. Oregon
    [JT[10] + 0.01, j3(-34, 34, -64), j3(10, 4, 0), 50, 8],
    [69.8, j3(-16, 16, -32), j3(11, 3, 0.5), 48, -4],
    [71.0, j3(-4, 4.6, -11), j3(12, 2.2, 1.0), 46, 2],
    [72.0, j3(4.5, 2.4, -2.6), j3(13.6, 2.0, 2.0), 42, 0],
    [JT[11] - 0.01, j3(11.6, 2.12, 2.4), j3(13.9, 2.12, 2.6), 40, 0],
  ];
  const val = (x, t) => (typeof x === 'function' ? x(t) : x);
  function segKeys(t) {
    let lo = -1, hi = 1e9;
    for (const j of SJ) { if (t < j.t) hi = Math.min(hi, j.t); else lo = Math.max(lo, j.t); }
    return KEYS.filter((k) => k[0] >= lo && k[0] < hi + (hi > END ? 1 : 0));
  }
  // keys [t, pos, look, fov, roll (deg, optional)]; fov and roll are interpolated together
  const D2R = Math.PI / 180;
  function camKeys(list, t) {
    const ev = list.map((k) => { const p = val(k[1], t), l = val(k[2], t); return [k[0], [p.x, p.y, p.z], [l.x, l.y, l.z], [k[3], k[4] || 0, 0]]; });
    const fr = herm(ev, t, 3);
    return { pos: herm(ev, t, 1), look: herm(ev, t, 2), fov: fr.x, roll: fr.y * D2R };
  }
  const camS = (s) => camKeys(segKeys(s), s);
  // energy: a quick zoom punch (fov -8 %) on each story hit, eased out over ~0.4 s
  const HITS = [2.35, 4.44, 6.3, 13.1, 16.2, 19.3, 23.15, 26.9, 31.0, 33.51, 35.64, 37.28, 39.4, 41.5, 44.9, 46.66, 47.75, 51.95, 52.43, 56.65, 58.06, 60.3, 62.7, 64.0, 69.6, 71.94];
  const LHITS = [1.84, 3.62];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const mode = (t) => (t < CO ? 'cold' : t - CO >= SLAST ? 'end' : 'story');
  function camRaw(t) {
    const m = mode(t);
    if (m === 'story') { const c = camS(t - CO); c.fov *= 1 - 0.08 * punch(t - CO, HITS); return c; }
    const lc = m === 'cold' ? t : t - NEW_END; const c = camKeys(LK, lc); c.fov *= 1 - 0.08 * punch(lc, LHITS); return c;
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

  // ---------------------------------------------------------------- per-frame choreography
  const EX = (list, t) => exprAt(list, t);
  const reedA = (tau, camPos) => {
    // hook + ending: Reed holds the mint envelope up like a playing card and flicks it (tau = t, or t - END at the end)
    const flick = tau > 0.95 && tau < 1.6 ? Math.sin((tau - 0.95) / 0.65 * Math.PI) : 0;
    const Hm = pose('reed', tau, { pos: a3(0, 0, 1.2), yaw: 0.12, expr: tau > 3.4 ? EXPR.grin : EXPR.sly, look: camPos, talk: 0, turn: 0.05, tilt: -0.04,
      arms: { R: { target: a3(0.16, 1.3 + flick * 0.04, 1.66), grip: 0.62, wrist: -0.2 - flick * 0.5 }, L: { fk: [0.12, 0.1, 0.4], grip: 0.3 } } });
    inHand(Hm, 'R', envR.g, { off: [0.0, -0.1, 0.05] }); envR.g.position.add(v3(0, 0.06, 0)); envR.g.lookAt(camPos); envR.g.rotateZ(-0.12);
    if (flick) envR.g.rotateY(flick * Math.PI);
    return Hm;
  };
  function updS(t, camera, LC) {
    const si = LC === undefined ? segIdx(t) : -1, S = LC === undefined ? SEGSET[si] : 'E';
    for (const k in SETS) SETS[k].visible = k === S;
    scene.fog = FOG[S];
    for (const k in H) H[k].root.visible = false;
    handProps.forEach((p) => { p.visible = false; });
    envR.g.scale.setScalar(1);
    const cam = camera.position.clone();
    const subjects = [];
    const subj = (k) => subjects.push([k, headOf(k), H[k].root]);
    const focus = [];
    const fc = (name, p, root, a, b, need) => { if (t >= a && t < b) focus.push([name, p, root || null, need]); };
    const wp = (o) => o.getWorldPosition(v3());

    if (S === 'A') {
      const dusk = si === 8 ? 1 : 0;
      const tau = si === 12 ? t - END : t;
      setPins(si === 12 ? Math.min(tau, 3.5) : t);
      // daylight vs dusk
      const k = dusk;
      A_dome.material.uniforms.top.value.set(k ? '#1a1a5a' : '#2f6fd0'); A_dome.material.uniforms.mid.value.set(k ? '#7a4a9a' : '#86b8ef'); A_dome.material.uniforms.hor.value.set(k ? '#ff7a4a' : '#ffd29a');
      A_sun.color.set(k ? '#ff7a50' : '#ffc890'); A_sun.intensity = k ? 1.4 : 4.2; A_hemi.intensity = k ? 0.45 : 0.75; A_hemi.color.set(k ? '#7a6ad8' : '#a8ccff');
      FOG.A.color.set(k ? '#6a4a7a' : '#f2c49a');
      A_panes.forEach((p, i) => { p.material.emissiveIntensity = !k ? 0.85 : 0.85 * (1 - smooth((t - (50.6 + i * 0.22)) / 0.08)) + 0.02; });
      A_signMat.color.setScalar(!k ? 1 : (t < 52.6 ? 1 : (t < 52.75 ? (Math.sin(t * 90) > 0 ? 1 : 0.2) : 0.12)));
      A_lamps.forEach((m) => { m.emissiveIntensity = k ? 2.5 : 0; });
      A_banner.position.y = !k ? 30 : t < 51.95 ? 30 : 6.0 + Math.max(0, 8 * (1 - smooth((t - 51.95) / 0.35))) - Math.sin(clamp((t - 52.3) / 0.4, 0, 1) * Math.PI) * 0.25 * (t > 52.3 ? 1 : 0);
      A_banner.visible = k === 1 && t > 51.95;
      if (!dusk) { reedA(tau, cam); subj('reed'); }
    }
    if (S === 'B') {
      const atBox = t < 10.4;
      if (atBox) {
        const reach = smooth(ramp(t, 9.3, 9.85)) * (1 - smooth(ramp(t, 10.15, 10.4)));
        const hold = 1 - reach;
        const Rt = b3(0.62, 1.38, 1.3).lerp(b3(0.45, 1.25, 1.2), smooth(ramp(t, 7.6, 8.4))).lerp(b3(0.7, 1.08, 0.98), reach);
        const Hm = pose('reed', t, { pos: b3(0.28, 0.14, 0.95), yaw: 1.15, turn: t < 9.2 ? -0.35 : 0.1, nod: t < 7.6 ? -0.08 : 0.1, expr: EX([[0, 'smile'], [6.2, 'sly'], [8.0, 'grin']], t), look: t < 7.6 ? b3(0.62, 1.42, 1.3) : t < 9.2 ? cam : b3(0.8, 1.05, 0.95),
          arms: { R: { target: Rt, grip: 0.6, wrist: -0.3 * hold }, L: { fk: t < 7.6 ? [0.1, 0.1, 0.35] : [0.55, 0.1, 1.3], grip: 0.5 } } });
        if (t < 7.85) { inHand(Hm, 'R', cdR, { off: [0, -0.1, 0.03], ry: 0.2, rz: 0 }); cdR.lookAt(cam); }
        else if (t < 10.15) inHand(Hm, 'R', envR.g, { off: [0, -0.09, 0.03], ry: Math.PI / 2, rz: Math.PI / 2 - 0.3 });
        pose('marc', t, { pos: b3(-0.72, 0.14, 1.2), yaw: 1.0, expr: EX([[0, 'smile'], [6.5, 'worried'], [8.2, 'grin']], t), look: t < 7.8 ? b3(0.62, 1.42, 1.3) : b3(0.8, 1.05, 0.95), lean: 0.05,
          arms: { L: { fk: [0.55, 0.12, 1.5], grip: 0.85 }, R: { fk: [0.1, 0.1, 0.35] } } });
        subj('reed'); subj('marc');
      }
      if (t >= 10.3 && t < 12.1) { fly.g.visible = true; fly.g.position.copy(flyPath(t)); fly.g.rotation.set(0.3 * Math.sin(t * 7), t * 4.5, 0.4 * Math.sin(t * 5.3)); }
      if (t >= 12.05 && t < 12.55) { fly.g.visible = true; fly.g.position.copy(b3(HX, 0.735, -5.75)); fly.g.rotation.set(-Math.PI / 2, 0, 0.3); }
      if (t >= 10.4) {
        const pick = smooth(ramp(t, 12.25, 12.6)), up = smooth(ramp(t, 13.0, 13.35)), five = smooth(ramp(t, 13.55, 13.85)) * (1 - smooth(ramp(t, 14.1, 14.3)));
        const Rt = b3(HX - 0.2, 0.8, -5.55).lerp(b3(HX - 0.25, 1.3, -4.95), pick).lerp(b3(HX - 0.32, 1.95, -5.0), up);
        const Hm = pose('reed', t, { pos: b3(HX - 0.42, 0.7, -5.3), yaw: 0.45, lean: 0.35 * (1 - pick) * (t > 12.0 ? 1 : 0), expr: EX([[0, 'smile'], [12.6, 'shock'], [13.1, 'grin']], t), look: t < 12.6 ? b3(HX, 0.75, -5.75) : t < 13.4 ? b3(HX - 0.32, 1.95, -5.0) : cam,
          arms: { R: { target: Rt, grip: 0.55 }, L: { target: b3(HX + 0.05, 1.9 + 0.1 * five, -4.95).lerp(b3(HX - 0.55, 1.15, -5.1), 1 - five), grip: 0.1, spread: five } } });
        if (t >= 12.55) {
          inHand(Hm, 'R', cdR, { off: [0, -0.1, 0.03], ry: 0.2, rz: 0 }); cdR.lookAt(cam);
          if (t < 12.95) { inHand(Hm, 'R', fly.g, { off: [0, -0.07, 0.0], ry: Math.PI / 2, rz: Math.PI / 2 }); fly.g.visible = true; fly.cd.visible = false; } else fly.cd.visible = true;
          const sp = smooth(ramp(t, 13.1, 13.4)); if (sp > 0) { sparkle.visible = true; sparkle.position.copy(cdR.position).add(cam.clone().sub(cdR.position).setLength(0.02)); sparkle.scale.setScalar(0.12 + 0.35 * sp + 0.6 * smooth(ramp(t, 14.0, 14.37))); sparkle.material.rotation = t * 0.8; }
        }
        pose('marc', t, { pos: b3(HX + 0.5, 0.7, -5.15), yaw: -0.5, expr: EX([[0, 'smile'], [12.7, 'shock'], [13.2, 'grin']], t), look: t < 13.4 ? b3(HX - 0.3, 1.5, -5.0) : b3(HX - 0.42, 1.65, -5.3),
          arms: { R: { target: b3(HX + 0.08, 1.92 + 0.1 * five, -4.95).lerp(b3(HX + 0.75, 1.15, -5.0), 1 - five), grip: 0.1, spread: five }, L: { fk: [0.1, 0.1, 0.35] } } });
        subj('reed'); subj('marc');
      }
    }
    if (S === 'C') {
      const y01 = si === 5; const year = y01 ? 2001 : 1998;
      if (year !== calYear) { drawCal(year); calYear = year; }
      viewMat.map = y01 ? view01 : view98; C_sun.intensity = y01 ? 1.2 : 2.4; C_hemi.intensity = y01 ? 0.7 : 0.9;
      C_scr.A4.map = y01 ? loadTex : webTex; C_scr.A4.needsUpdate = true;
      setFlock(t, !y01);
      const seated = (k, desk, o = {}) => { const [x, z] = DESKS[desk]; const typing = Math.sin(t * 13 + x * 3) * 0.04; pose(k, t, { pos: c3(x, 0, z - 0.78), yaw: 0, expr: o.expr || EXPR.smile, look: o.look || c3(x - 0.1, 1.05, z), nod: 0.12,
        arms: { L: { fk: [0.95, 0.05, 0.95 + typing, 0], grip: 0.3 }, R: { fk: [0.95, 0.05, 0.95 - typing, 0], grip: 0.3 } }, ...o.extra }, 0.5); subj(k); };
      const team = y01 ? [['wA', 'A1'], ['mA', 'A2'], ['wB', 'B1'], ['mC', 'B3']] : [['wA', 'A1'], ['mA', 'A2'], ['wB', 'B1'], ['mC', 'B3']];
      team.forEach(([k, d]) => seated(k, d, { expr: !y01 && t > 17.3 ? EXPR.grin : y01 ? EXPR.worried : EXPR.smile, look: !y01 && t > 17.3 ? c3(0, 2.4, 5) : undefined }));
      if (y01) {
        // a third of the team (two of six) pack a box and leave
        [['wC', 'A3', 0], ['mB', 'B2', 1]].forEach(([k, d, i]) => {
          const [x, z] = DESKS[d]; const go = ramp(t, 39.0 + i * 0.15, 41.0);
          if (go <= 0) { seated(k, d, { expr: EXPR.sad }); return; }
          const p = c3(x + 0.9 * go * 2.2, 0, z - 0.95 - 0.2 * go);
          const Hm = pose(k, t, { pos: p, yaw: Math.PI / 2, walk: 1, phase: go * 3.5, expr: EXPR.sad, look: c3(7, 1.5, z), arms: { L: { fk: [0.9, 0.12, 1.4], grip: 0.8 }, R: { fk: [0.9, 0.12, 1.4], grip: 0.8 } } });
          boxes[i].visible = true; boxes[i].position.copy(handPos(Hm, 'L').lerp(handPos(Hm, 'R'), 0.5)).add(v3(0, 0.04, 0)); boxes[i].rotation.set(0, Math.PI / 2, 0); subj(k);
          C_scr[d].color.setScalar(1 - 0.85 * smooth(ramp(t, 39.4 + i * 0.1, 39.6 + i * 0.1)));
        });
        // Reed at his desk, frowning at the loading bar
        const [x, z] = DESKS.A4;
        pose('reed', t, { pos: c3(x, 0, z - 0.78), yaw: 0, expr: EX([[0, 'worried'], [40.9, 'sly']], t), look: c3(x - 0.1, 1.06, z), nod: 0.1, arms: { L: { fk: [0.95, 0.05, 1.0], grip: 0.3 }, R: { fk: [0.7, 0.1, 1.5], grip: 0.6 } } }, 0.5);
        subj('reed');
      } else {
        for (const d of ['A3', 'B2']) C_scr[d].color.setScalar(1);
        const [x, z] = DESKS.A4;
        pose('reed', t, { pos: c3(x, 0, z - 0.78), yaw: 0, turn: t > 16.4 && t < 17.4 ? 0.5 : 0, expr: EX([[0, 'smile'], [16.2, 'grin']], t), look: t > 16.4 && t < 17.3 ? cam : t > 17.3 ? c3(0, 2.4, 5) : c3(x - 0.1, 1.06, z), nod: 0.1,
          arms: { L: { fk: [0.95, 0.05, 1.0], grip: 0.3 }, R: { fk: [0.95, 0.05, 1.0], grip: 0.3 } } }, 0.5);
        subj('reed');
      }
    }
    if (S === 'D') {
      const sh = t >= 23.15;
      lateSign.visible = !sh; priceSign.visible = t > 23.9; priceSign.scale.setScalar(Math.max(0.0001, pop(t, 23.9, 0.3)));
      SH.forEach((s, i) => { const u = t - 23.15; if (!sh || u > 2.5) { _M.compose(s.p, _Q.identity(), _S.set(0.0001, 0.0001, 0.0001)); shards.setMatrixAt(i, _M); return; } const p = s.p.clone().addScaledVector(s.v, u); p.y -= 4.9 * u * u; p.y = Math.max(0.05, p.y); _Q.setFromEuler(new THREE.Euler(s.w.x * u, s.w.y * u, s.w.z * u)); _M.compose(p, _Q, _S.set(1, 1, 1)); shards.setMatrixAt(i, _M); });
      shards.instanceMatrix.needsUpdate = true;
      DU.forEach((s, i) => { const u = t - 25.35 - s.d; const p = u > 0 ? s.p.clone().addScaledVector(s.v, u).add(v3(0, -2.5 * u * u, 0)) : s.p; _Q.setFromEuler(new THREE.Euler(u > 0 ? s.w * u : 0, Math.PI + (u > 0 ? s.w * u * 0.6 : 0), 0)); _M.compose(p, _Q, _S.set(1, 1, 1)); dues.setMatrixAt(i, _M); });
      dues.instanceMatrix.needsUpdate = true;
      const angry = t < 21.0;
      const Hc = pose('customer', t, { pos: d3(0, 0, -3.15), yaw: Math.PI, talk: t > 19.2 && t < 21.0 ? 0.8 : 0, expr: EX([[0, 'annoyed'], [21.6, 'worried'], [23.15, 'shock'], [23.9, 'grin']], t), look: t < 21.5 ? cam : t < 23.6 ? d3(0, 2.85, -1.4) : cam,
        arms: { L: { target: d3(-0.12, 1.22, -3.42), grip: 0.7 }, R: { target: d3(0.14, 1.2 + (angry ? 0.05 * Math.sin(t * 9) : 0), -3.42), grip: 0.7 } } });
      const hp = handPos(Hc, 'L').lerp(handPos(Hc, 'R'), 0.5);
      const L = 0.3 + 1.35 * smooth(ramp(t, 19.25, 20.4));
      rcpt.position.copy(hp).sub(O.D); rcpt.scale.set(1, Math.min(L, hp.y - 0.02), 1); rcpt.rotation.set(-0.18, 0, 0);
      subj('customer');
      if (t > 21.6) {
        const walk = 1 - smooth(ramp(t, 21.6, 22.5)); const slam = Math.max(0, Math.sin(clamp((t - 22.75) / 0.42, 0, 1) * Math.PI));
        const Hm = pose('reed', t, { pos: d3(1.15 + walk * 2.2, 0, -3.0), yaw: -Math.PI / 2 - 0.35, walk: walk > 0.01 ? 1 : 0, phase: t * 1.6, expr: EX([[0, 'sly'], [23.15, 'grin']], t), look: t < 23.5 ? d3(0, 2.85, -1.4) : cam,
          arms: { R: { target: d3(0.75, 1.16 + 0.55 * slam + (t > 23.2 ? 0 : 0), -3.6), grip: 0.85 }, L: { fk: [0.1, 0.15, 0.3], grip: 0.3 } } });
        inHand(Hm, 'R', stamp, { off: [0, -0.06, 0.0], ry: 0, rz: Math.PI, rx: 0 }); subj('reed');
      }
    }
    if (S === 'E' && LC !== undefined) loopE(LC, subj, focus);
    else if (S === 'E') {
      const fOut = smooth(ramp(t, 30.6, 31.6)), fBack = smooth(ramp(t, 35.45, 36.1));
      folder.position.set(lerp(0.45, -0.5, fOut * (1 - fBack)), FL0 + 0.79, lerp(0.55, -0.45, fOut * (1 - fBack))); folder.rotation.y = 0.2 - 0.3 * fOut * (1 - fBack);
      const push = smooth(ramp(t, 30.4, 30.8)) * (1 - smooth(ramp(t, 31.6, 32.0)));
      pose('reed', t, { pos: e3(0.6, FL0, 1.35), yaw: Math.PI, expr: EX([[0, 'proud'], [35.35, 'worried'], [36.2, 'sad']], t), look: e3(-0.6, FL0 + 1.35, -1.35), lean: 0.12 + 0.15 * push,
        arms: { L: { target: folder.position.clone().add(O.E).add(v3(0.08, 0.02, 0.1)).lerp(e3(0.35, FL0 + 0.82, 0.75), 1 - push), grip: 0.2 }, R: { fk: [0.6, 0.05, 1.1], grip: 0.3 } } }, 0.5);
      pose('marc', t, { pos: e3(-0.7, FL0, 1.35), yaw: Math.PI, expr: EX([[0, 'smile'], [35.35, 'worried']], t), look: e3(-0.6, FL0 + 1.35, -1.35), arms: { L: { fk: [0.6, 0.05, 1.1], grip: 0.3 }, R: { fk: [0.6, 0.05, 1.1], grip: 0.3 } } }, 0.5);
      pose('antioco', t, { pos: e3(-0.6, FL0, -1.35), yaw: 0, expr: EX([[0, 'neutral'], [31.8, 'sly'], [32.9, 'laughHold'], [35.3, 'smile']], t), look: t < 32.9 ? folder.position.clone().add(O.E) : e3(0.6, FL0 + 1.35, 1.35), tilt: t > 32.9 && t < 35.3 ? 0.06 * Math.sin(t * 7) : 0, nod: t > 32.9 && t < 35.3 ? -0.05 : 0,
        arms: { L: { fk: [0.6, 0.05, 1.15], grip: 0.3 }, R: { fk: t > 35.4 && t < 36.1 ? [0.75, 0.05, 0.6] : [0.6, 0.05, 1.15], grip: 0.3 } } }, 0.5);
      pose('wC', t, { pos: e3(0.7, FL0, -1.35), yaw: 0, expr: EX([[0, 'neutral'], [33.2, 'smile']], t), look: e3(0.6, FL0 + 1.35, 1.35), arms: { L: { fk: [0.6, 0.05, 1.15], grip: 0.3 }, R: { fk: [0.6, 0.05, 1.15], grip: 0.3 } } }, 0.5);
      ['reed', 'marc', 'antioco', 'wC'].forEach((k) => { H[k].root.updateMatrixWorld(true); subj(k); });
      chartG.visible = t > 36.2;
      const draw = 0.62 + 0.38 * smooth(ramp(t, 36.75, 37.9));
      chartLine.geometry.setDrawRange(0, Math.floor(chartN * draw / 3) * 3);
    }
    if (S === 'F') {
      BU.forEach((b, i) => { const sp = 10 + 30 * smooth(ramp(t, 41.9, 44.6)); let z = (b.z - (t - 41.9) * sp * b.s); z = ((z % 320) - 320) % 320; _M.compose(_P.set(b.x, b.y, z), _Q.identity(), _S.setScalar(0.6 + b.k)); bubbles.setMatrixAt(i, _M); });
      bubbles.instanceMatrix.needsUpdate = true;
    }
    if (S === 'G') {
      drawMovie(t);
      tvGlow.intensity = t > 46.75 ? 3 : 0.8;
      const play = smooth(ramp(t, 46.1, 46.4)) * (1 - smooth(ramp(t, 46.8, 47.2)));
      const happy = t > 46.75;
      const seat = (k, x, o) => pose(k, t, { pos: g3(x, 0, 1.62), yaw: Math.PI, expr: o.expr, look: o.look || g3(0, 1.12, -4.1), ...o.extra }, 0.48);
      const Hw = seat('wA', 0.68, { expr: happy ? EXPR.grin : EXPR.smile, extra: { arms: { R: { target: g3(0.55, 1.0 + 0.25 * play, 1.0), grip: 0.75, point: 0.5 }, L: { fk: [0.3, 0.1, 0.9], grip: 0.3 } } } });
      inHand(Hw, 'R', remote, { off: [0, -0.07, 0.02], ry: 0, rz: 0, rx: -Math.PI / 2 });
      seat('mA', -0.66, { expr: happy ? EXPR.grin : EXPR.smile, extra: { arms: { L: { fk: [0.2, 0.25, 0.4], grip: 0.3 }, R: { fk: [0.35, 0.05, 1.0], grip: 0.3 } } } });
      seat('kid', 0.02, { expr: happy ? EXPR.grin : EXPR.neutral, extra: { arms: { L: { target: g3(0.1, 0.85, 1.05), grip: 0.4 }, R: { target: g3(0.12, 0.8 + (happy ? 0.12 * Math.max(0, Math.sin(t * 6)) : 0), 1.05), grip: 0.5 } } } });
      bowl.position.copy(g3(0.06, 0.72, 1.02)).sub(O.G);
      ['wA', 'mA', 'kid'].forEach(subj);
      icons.forEach((ic, i) => { const tt = [47.75, 48.6, 49.45][i]; ic.grp.scale.setScalar(Math.max(0.0001, pop(t, tt - 0.35, 0.3))); ic.X.scale.setScalar(Math.max(0.0001, pop(t, tt, 0.18))); ic.grp.rotation.y = Math.PI + Math.sin(t * 1.5 + i) * 0.15; });
    }
    if (S === 'H') {
      const off = (k) => 1 - smooth(ramp(t, 56.6 + k * 0.05, 56.75 + k * 0.05));
      tiles.forEach((m, k) => { m.color.setScalar(0.04 + 0.96 * off(k)); });
      const snap = t > 58.05;
      cam1.body.rotation.y = 0; cam1.g.position.z = 2.4 - 1.2 * smooth(ramp(t, 58.3, 59.98));
      pose('reed', t, { pos: h3(1.65, 0, 2.6), yaw: Math.PI + 0.55, expr: EX([[0, 'sly'], [57.4, 'proud']], t), look: t < 57.2 ? h3(-8, 2.3, 0) : h3(-0.6, 1.6, -4.4), turn: t < 57.2 ? 0.45 : 0,
        arms: { L: { fk: [0.15, 0.15, 0.3], grip: 0.3 }, R: { fk: snap ? [0.8, 0.1, 0.9] : [0.2, 0.1, 0.4], grip: 0.4, point: snap ? 0.8 : 0 } } });
      const clap = new THREE.Group(); void clap;
      const leave = smooth(ramp(t, 58.35, 59.4));
      const Hc = pose('mC', t, { pos: h3(0.15 - 2.4 * leave, 0, -1.0 + 0.3 * leave), yaw: leave > 0.02 ? -Math.PI / 2 : 0, walk: leave > 0.02 && leave < 0.98 ? 1 : 0, phase: leave * 4, expr: EXPR.grin, look: cam,
        arms: { L: { target: h3(0.0 - 2.4 * leave, 1.0 + 0.45 * smooth(ramp(t, 57.0, 57.5)) * (1 - leave), -0.7 + 0.3 * leave), grip: 0.7 }, R: { target: h3(0.3 - 2.4 * leave, 1.05 + 0.45 * smooth(ramp(t, 57.0, 57.5)) * (1 - leave), -0.7 + 0.3 * leave), grip: 0.7 } } });
      clapper.g.visible = leave < 0.99; clapper.g.position.copy(handPos(Hc, 'L').lerp(handPos(Hc, 'R'), 0.5)).add(v3(0, 0.1, 0.02)); clapper.g.rotation.set(0, Hc.root.rotation.y, 0);
      clapper.hinge.rotation.z = snap ? 0 : 0.45 * smooth(ramp(t, 57.3, 57.7));
      const act = t > 58.1;
      pose('mB', t, { pos: h3(-2.3, 0, -4.9), yaw: act ? 0.4 : 0.2, turn: act ? 0.3 * smooth(ramp(t, 58.3, 58.9)) : 0, expr: act ? EXPR.sly : EXPR.neutral, look: h3(1.0, 1.4, -3.6), arms: { L: { fk: [0.1, 0.1, 0.3] }, R: { fk: act ? [0.6, 0.1, 1.3] : [0.1, 0.1, 0.3], grip: 0.6 } } });
      pose('wC', t, { pos: h3(1.6, 0, -3.5), yaw: -0.7, expr: act ? EXPR.worried : EXPR.neutral, look: h3(-2.3, 1.65, -4.9), arms: { L: { target: h3(1.05, 0.88, -3.85), grip: 0.3 }, R: { fk: [0.1, 0.1, 0.3] } } });
      ['reed', 'mC', 'mB', 'wC'].forEach(subj);
    }
    if (S === 'I') {
      drawBoard(t); drawPhone(t);
      CI.forEach((c, i) => { let z = c.z0 + c.v * (t - 60); z = ((z + 100) % 400 + 400) % 400 - 100; _M.compose(_P.set(c.x, 0.3, z), _Q.identity(), _S.set(1, 1, 1)); carsI.setMatrixAt(i, _M); });
      carsI.instanceMatrix.needsUpdate = true;
      const Hm = pose('wB', t, { pos: i3(0, RY + 0.3, 0.05), yaw: 0, expr: EXPR.grin, look: i3(0.1, RY + 1.06, 0.42), nod: 0.25,
        arms: { R: { target: i3(0.1, RY + 1.02, 0.4), grip: 0.6 }, L: { fk: [0.4, 0.1, 1.2], grip: 0.3 } } }, 0.48 + RY * 0 + 0.0);
      Hm.root.position.y = RY + 0.3; Hm.root.updateMatrixWorld(true);
      inHand(Hm, 'R', phone.g, { off: [0, -0.07, 0.02], ry: 0, rz: 0 }); phone.g.position.copy(i3(0.1, RY + 1.06, 0.42)); phone.g.lookAt(headOf('wB')); phone.g.rotateY(0);
      subj('wB');
    }
    if (S === 'J') {
      const fl = Math.sin(t * 37) + Math.sin(t * 23.7) > 1.3 || (t > 71.2 && t < 71.35) ? 0.25 : 1;
      openMat.color.setScalar(fl); openGlow.intensity = 2.5 * fl;
    }
    // ---- what the camera must keep in frame, clear of the caption and title, and unblocked
    if (LC === undefined) {
      fc('envelope', wp(envR.g), envR.g, 0.3, 3.3);
      fc('reed', headOf('reed'), H.reed.root, 0.3, 3.3);
      fc('cd', wp(cdR), cdR, JT[0] + 0.6, 7.8);
      fc('mail envelope', wp(envR.g), envR.g, 8.5, 9.7);
      fc('flying envelope', wp(fly.g), fly.g, 10.7, 11.85);
      fc('cd porch', wp(cdR), cdR, 13.1, 14.2);
      fc('website', wp(C_crts.A4.scr), C_crts.A4.g, JT[1] + 0.2, 16.3);
      fc('customer', headOf('customer'), H.customer.root, 19.3, 21.0);
      fc('receipt', wp(rcpt), rcpt, 19.8, 20.7);
      fc('late fees sign', wp(lateSign), lateSign, 21.7, 23.1);
      fc('price sign', wp(priceSign), priceSign, 24.1, 24.85);
      fc('folder', wp(folder), folder, 30.9, 32.8);
      fc('antioco', headOf('antioco'), H.antioco.root, 33.0, 35.25);
      fc('chart', wp(chartG).add(v3(0, 0, 0.3)), chartG, 37.0, 38.0);
      fc('box', wp(boxes[0]), boxes[0], 39.4, 40.5);
      fc('loading', wp(C_crts.A4.scr), C_crts.A4.g, 41.2, 41.85);
      fc('remote', wp(remote), remote, 46.05, 46.8);
      icons.forEach((ic, i) => { const tt = [47.75, 48.6, 49.45][i]; fc('icon' + i, wp(ic.grp), ic.grp, tt - 0.15, Math.min(tt + 0.6, 50.0)); });
      fc('banner', wp(A_banner), A_banner, 52.1, 53.0);
      fc('tiles', h3(-8.2, 2.5, 0.2), null, 55.3, 56.62);
      fc('clapper', wp(clapper.g), clapper.g, 57.85, 58.3);
      fc('phone', wp(phone.g), phone.g, JT[9] + 0.1, 60.8);
      fc('board', wp(bigBoard), bigBoard, 63.3, 68.2);
      for (const x of [-27, 27]) fc('board edge ' + x, i3(x, 78, 140), bigBoard, 64.2, 68.2, 0.97);
      fc('store window', j3(13.98, 1.75, 1.2), null, 70.7, 72.0);
      fc('open sign', wp(openSign), openSign, 72.0, 72.6);
    }
    return { subjects, focus };
  }
  // ---- the cold open (c = 0..D) and the end (c = -3.1..0, so the last frame IS frame 1): the boardroom, 2000.
  // The $50M folder slides to the Blockbuster boss; he tries not to laugh. Reed's mint CD envelope lies on the table.
  function loopE(c, subj, focus) {
    const tt = 200 + c, slide = smooth(ramp(c, -0.8, 1.4));
    folder.position.set(lerp(0.45, -0.5, slide), FL0 + 0.79, lerp(0.55, -0.45, slide)); folder.rotation.y = 0.2 - 0.3 * slide;
    const push = smooth(ramp(c, -1.2, -0.75)) * (1 - smooth(ramp(c, 1.4, 1.9)));
    envR.g.visible = true; envR.g.scale.setScalar(1.6); envR.g.position.copy(e3(-0.3, FL0 + 0.89, 0.85)); envR.g.rotation.set(-0.25, 0.27, 0, 'YXZ'); // stood up on the table, facing the end shot
    pose('reed', tt, { pos: e3(0.6, FL0, 1.35), yaw: Math.PI, expr: EX([[0, 'proud'], [203.6, 'sly']], tt), look: c < 0.2 ? folder.position.clone().add(O.E) : e3(-0.6, FL0 + 1.35, -1.35), lean: 0.12 + 0.15 * push,
      arms: { L: { target: folder.position.clone().add(O.E).add(v3(0.08, 0.02, 0.1)).lerp(e3(0.35, FL0 + 0.82, 0.75), 1 - push), grip: 0.2 }, R: { fk: [0.6, 0.05, 1.1], grip: 0.3 } } }, 0.5);
    pose('marc', tt, { pos: e3(-0.7, FL0, 1.35), yaw: Math.PI, expr: EXPR.smile, look: e3(-0.6, FL0 + 1.35, -1.35), arms: { L: { fk: [0.6, 0.05, 1.1], grip: 0.3 }, R: { fk: [0.6, 0.05, 1.1], grip: 0.3 } } }, 0.5);
    const laugh = c > 3.45;
    pose('antioco', tt, { pos: e3(-0.6, FL0, -1.35), yaw: 0, expr: EX([[0, 'neutral'], [201.9, 'sly'], [203.45, 'laughHold']], tt), look: c < -0.6 ? e3(0.6, FL0 + 1.35, 1.35) : c < 3.3 ? folder.position.clone().add(O.E) : e3(0.6, FL0 + 1.35, 1.35),
      tilt: laugh ? 0.06 * Math.sin(c * 7) : 0, nod: laugh ? -0.05 : 0, arms: { L: { fk: [0.6, 0.05, 1.15], grip: 0.3 }, R: { fk: [0.6, 0.05, 1.15], grip: 0.3 } } }, 0.5);
    pose('wC', tt, { pos: e3(0.7, FL0, -1.35), yaw: 0, expr: EX([[0, 'neutral'], [203.7, 'smile']], tt), look: e3(0.6, FL0 + 1.35, 1.35), arms: { L: { fk: [0.6, 0.05, 1.15], grip: 0.3 }, R: { fk: [0.6, 0.05, 1.15], grip: 0.3 } } }, 0.5);
    ['reed', 'marc', 'antioco', 'wC'].forEach((k) => { H[k].root.updateMatrixWorld(true); subj(k); });
    chartG.visible = false;
    const f = (name, p, root, a, b) => { if (c >= a && c < b) focus.push([name, p, root, undefined]); };
    f('folder $50M', folder.getWorldPosition(v3()), folder, 0, 2.3);
    f('antioco', headOf('antioco'), H.antioco.root, 2.9, CO);
    f('cd envelope', envR.g.position.clone(), envR.g, -3.0, -1.45);
    f('folder', folder.getWorldPosition(v3()), folder, -0.48, 0);
  }
  function update(t, camera) {
    const m = mode(t);
    return m === 'story' ? updS(t - CO, camera) : updS(0, camera, m === 'cold' ? t : t - NEW_END);
  }
  // the phone shows a made-up show
  let phoneKey = '';
  function drawPhone(t) {
    const fr = Math.floor(t * 10); if (fr + '' === phoneKey) return; phoneKey = fr + '';
    const g = phoneScreenC.getContext('2d'), w = 256, h = 512; const u = t - 60;
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ff8a5a'); gr.addColorStop(0.6, '#8a3a8a'); gr.addColorStop(1, '#1a1446'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(128, 170, 50, 0, 7); g.fill(); g.fillStyle = '#1a1446'; g.beginPath(); g.moveTo(0, 340); g.lineTo(80, 280); g.lineTo(150, 330); g.lineTo(256, 270); g.lineTo(256, h); g.lineTo(0, h); g.fill();
    g.fillStyle = '#7fe0c4'; g.beginPath(); g.ellipse(40 + u * 40, 240 + Math.sin(u * 4) * 12, 26, 10, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(16, h - 30, w - 32, 5); g.fillStyle = '#ff3a4a'; g.fillRect(16, h - 30, (w - 32) * (0.2 + u * 0.03), 5);
    phoneTex.needsUpdate = true;
  }
  const clapper = P.makeClapper(); scene.add(clapper.g); handProps.push(clapper.g);

  const EXPO = { A: 0.9, B: 0.95, C: 1.0, D: 1.05, E: 0.95, F: 1.0, G: 1.0, H: 1.1, I: 1.05, J: 1.1 };
  const GRADE = { A: { sat: 1.22, con: 1.07, gain: [1.04, 1.0, 0.95] }, B: { sat: 1.22, con: 1.07, gain: [1.04, 1.0, 0.94] }, C: { sat: 1.15, con: 1.05, gain: [1.02, 1.0, 0.97] }, D: { sat: 1.2, con: 1.06, gain: [1.0, 0.98, 1.04] }, E: { sat: 1.12, con: 1.05, gain: [0.98, 1.0, 1.04] }, F: { sat: 1.25, con: 1.08, gain: [1, 1, 1.04] }, G: { sat: 1.18, con: 1.05, gain: [1.05, 1.0, 0.94] }, H: { sat: 1.12, con: 1.1, gain: [1.0, 0.99, 1.03] }, I: { sat: 1.2, con: 1.08, gain: [0.97, 0.99, 1.06] }, J: { sat: 1.18, con: 1.06, gain: [1.03, 0.98, 1.0] } };
  return {
    scene, camRaw, update,
    exposure: (t) => { if (mode(t) !== 'story') return EXPO.E; const s = t - CO, S = SEGSET[segIdx(s)]; return S === 'A' && segIdx(s) === 8 ? 1.0 : EXPO[S]; },
    bloom: [0.88, 0.35, 0.5], vignette: 0.3,
    title: { lines: ['THEY COULD\'VE BOUGHT', 'NETFLIX FOR $50M'], hi: ['NETFLIX', '$50M'], hold: 1.9, out: 0.4 },
    hilite: new Set(['REED', 'HASTINGS', 'ENVELOPES', 'GIANT', 'DISC', '1997', 'CD', 'ONE', 'PIECE', '1998', 'WEBSITE', 'DVDS', 'LATE', 'FEES', 'KILL', 'MONTHLY', 'DUE', 'CASH', '2000', 'BLOCKBUSTER', '$50', 'MILLION', 'NO', 'CRASH', 'THIRD', 'FASTER', '2007', 'STREAMING', 'ENVELOPE', 'STORE', 'WAITING', 'BANKRUPT', '2013', 'OWN', '325', 'HUNDREDS', 'BILLIONS', 'LAST', 'OREGON', 'LAUGH']),
    grade: (t) => (mode(t) !== 'story' ? GRADE.E : GRADE[SEGSET[segIdx(t - CO)]]),
  };
}
