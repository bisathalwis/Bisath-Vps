// "What If You Charged Your Phone With Lightning?" Episode 9, the second Big-Brain What If?, and the first in the realistic look (lib/real.js).
// The host (the creator's own 3D character, look unchanged, plus this episode's yellow rubber boots) is the confident half-right "big brain".
// Five places, joined only by whip smears and white flashes (no hard cuts): the storm hill (H), a dark charger lab (ST), the Sun (SU),
// the whole planet (PL) and the host's living room (RM). The world has its own clock (slow-mo, frozen time, a time-lapse) while the
// voice and captions run in real time. No logos, flags or brand colours; the phones are generic. Everything is a pure function of t.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, lerp, smooth, ramp, mulberry, std, mesh, noOcclude, clamp, canvasTex, woodTex } from './core.js';
import { makeHuman, exprAt, EXPR, PRESETS } from './human.js';
import { plasterTex } from './nature.js';
import { makeLeafyTree } from './town.js';
import * as P from './props.js';
import { makeStormSky, skyEnvironment, makeTerrain, makeGrass, makeRain, makeBolt, makeRod, makeCable, makePhoneOnStand, makeTown, hillHeight } from './real.js';

// ---------------------------------------------------------------- timeline (events.json: your approved voice, 49.99 s)
const J = { ST: 18.08, H2: 23.12, SU: 29.05, H3: 31.3, PL: 40.65, RM: 43.9, LP: 48.6 };
const SJ = [
  { t: 18.08, kind: 'whip', dir: 0 },              // hill -> charger lab
  { t: 23.12, kind: 'whip', dir: 0 },              // lab -> hill (frozen replay of the strike)
  { t: 29.05, kind: 'whip', dir: Math.PI / 2 },    // hill -> the Sun (an upward whip)
  { t: 31.3, kind: 'whip', dir: 0 },               // Sun -> hill (the crispy phone)
  { t: 40.65, kind: 'white', pre: 0.2, post: 0.3 },// up and up -> the planet
  { t: 43.9, kind: 'white', pre: 0.2, post: 0.3 }, // planet -> the living room
  { t: 48.6, kind: 'whip', dir: 0 },               // living room -> hill, frame 1 (the loop)
];
export const JOINS = [];
// every visible change, for the pace gate (kit/antigravity/tools/pace_check.py): nothing may stand still for more than 1.5 s
export const BEATS = [
  [0.0, 'frame 1: a bolt behind you, your hand on the plug'], [0.45, 'click: the plug goes in, the phone shows charging'], [1.2, 'push in'], [1.8, 'the cloud flashes on "lightning"'],
  [2.9, 'snap zoom: smug face, eureka finger'], [3.66, 'whip up to the cloud'], [4.5, 'the bolt restrikes'], [5.06, 'tag: 1 BOLT = 1,000,000,000 J'], [5.7, 'restrike'],
  [6.46, 'snap down into the phone: x-ray battery'], [7.62, 'tag: PHONE = 50,000 J'], [8.83, 'pull back: the sum card'], [9.6, 'the divide line'],
  [10.41, 'counter rolls to 18,500 charges'], [11.45, '50 YEARS + your hop'], [12.3, 'push in'], [13.04, 'whip down to the boots'], [13.6, 'tag: MY SAFETY GEAR'],
  [14.15, 'heel tap'], [14.7, 'slow-mo: the leader steps down'], [15.36, 'contact: white flash and shake'], [16.0, 'frozen time: bullet-time orbit'], [16.6, 'stopwatch'],
  [17.02, 'tag: tens of microseconds'], [17.25, 'snap back: the bolt is gone'],
  [18.81, 'the trickle starts'], [19.19, 'tag: 20 W'], [19.73, 'battery +1 %'], [20.25, 'whip right to the fire hose'], [20.75, 'the torrent'], [21.49, 'the phone shakes'],
  [22.0, 'sparks'], [22.43, 'tag: up to a trillion W'],
  [24.15, 'tag: most energy never reaches the ground'], [25.05, 'heat shimmer'], [25.56, 'glare'], [26.03, 'thunder ring and shake'], [26.48, 'heat vision'],
  [27.04, 'tag: 50,000 F'], [28.0, 'push into the channel'],
  [29.39, 'the lightning bar shoots 5x'], [30.37, 'tag: 5x hotter'],
  [32.24, 'snap: 0 %'], [32.9, 'smoke puff'], [33.34, 'your face: oh no'], [33.96, 'crispy: ember pop'],
  [34.41, 'time-lapse: clouds race, arms crossed'], [34.9, 'a bolt hits far away'], [35.5, 'tag: unpredictable + strike'], [36.1, 'strike'], [36.7, 'strike: the lone tree'],
  [37.29, 'snap to the boots'], [38.0, 'x-ray boots'], [38.7, 'tag: zero protection'], [39.3, 'tilt up to your nervous face'], [39.83, 'sheepish shrug'], [40.22, 'crane up and away'],
  [41.32, 'the planet flickers with storms'], [41.92, 'tag: 40 flashes a second'], [42.6, 'counter ticks'], [43.3, 'tag: 1.3 billion a year'],
  [44.96, 'tag: when thunder roars, go indoors'], [45.94, 'snap to the plug'], [46.91, 'proud chin'], [47.63, 'sly glance at the window'], [48.2, 'flash outside'],
  [49.3, 'push in to frame 1'],
];
const O = { H: v3(0, 0, 0), ST: v3(4000, 0, 0), SU: v3(0, 0, 6000), PL: v3(0, 0, -6000), RM: v3(-4000, 0, 0) };
const setOf = (t) => (t < J.ST ? 'H' : t < J.H2 ? 'ST' : t < J.SU ? 'H' : t < J.H3 ? 'SU' : t < J.PL ? 'H' : t < J.RM ? 'PL' : t < J.LP ? 'RM' : 'H');
const D2R = Math.PI / 180;
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
const pulse = (t, at, d) => (t >= at ? Math.exp(-(t - at) / d) : 0);
// the world clock: slow-mo on "Here it comes!", frozen time through the strike and its replay, a time-lapse while you wait
const RATES = [[-99, 1], [14.7, 0.25], [15.36, 0.03], [17.25, 1], [23.12, 0.04], [29.05, 1], [34.41, 7], [37.27, 1]];
function wt(t, DUR) {
  if (t >= J.LP) return t - DUR;   // the loop runs on the next lap's clock, so frame 1 continues it exactly
  let w = 0;
  for (let i = 0; i < RATES.length; i++) {
    const a = Math.max(0, RATES[i][0]), b = i + 1 < RATES.length ? RATES[i + 1][0] : 1e9;
    if (t <= a) break;
    w += (Math.min(t, b) - a) * RATES[i][1];
  }
  return t < 0 ? t : w;
}

// ---------------------------------------------------------------- phone screens (generic, no logos)
function boltPath(g, x, y, s) {
  g.beginPath(); const p = [[0.1, -1], [-0.55, 0.12], [-0.02, 0.12], [-0.18, 1], [0.55, -0.2], [0.04, -0.2], [0.3, -1]];
  p.forEach(([a, b], i) => (i ? g.lineTo(x + a * s, y + b * s) : g.moveTo(x + a * s, y + b * s))); g.closePath();
}
function phoneScreen(kind, pct = 3) {
  return canvasTex(256, 512, (g, w, h) => {
    const crispy = kind === 'crispy', white = kind === 'white';
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, crispy ? '#1a0e08' : white ? '#ffffff' : '#0e1c30'); gr.addColorStop(1, crispy ? '#060302' : white ? '#d6e4ff' : '#04070d');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (white) { boltPath(g, w / 2, h / 2, 120); g.fillStyle = '#7a8cff'; g.fill(); return; }
    g.strokeStyle = crispy ? '#7a6a60' : '#e8eef6'; g.lineWidth = 10; g.strokeRect(58, 150, 140, 230); g.fillStyle = g.strokeStyle; g.fillRect(103, 128, 50, 18);
    const fh = 214 * pct / 100; g.fillStyle = pct < 15 ? '#ff4a3a' : '#3ddc84'; g.fillRect(66, 158 + 214 - fh, 124, fh);
    if (kind === 'charging') { boltPath(g, w / 2, 265, 70); g.fillStyle = '#ffd23a'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#0e1c30'; g.stroke(); }
    g.fillStyle = crispy ? '#ff4a3a' : '#ffffff'; g.font = '900 56px Inter, sans-serif'; g.textAlign = 'center'; g.fillText(`${pct}%`, w / 2, 460);
    if (crispy) {   // cracks and scorch
      const r = mulberry(4); g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2;
      for (let k = 0; k < 7; k++) { let x = 70 + r() * 120, y = 60 + r() * 400; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 6; s++) { x += (r() - 0.5) * 90; y += (r() - 0.5) * 90; g.lineTo(x, y); } g.stroke(); }
      const sc = g.createRadialGradient(150, 380, 10, 150, 380, 200); sc.addColorStop(0, 'rgba(0,0,0,0.75)'); sc.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sc; g.fillRect(0, 0, w, h);
    }
  });
}
const softTex = (inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.35)') => canvasTex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, inner); gr.addColorStop(0.35, mid); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
const GLSL_N = `
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),u.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float f=0.0, a=0.5; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<6;i++){ f+=a*vn(p); p=m*p; a*=0.5; } return f; }
`;

// =====================================================================================================================
export function buildWorld(renderer, EVENTS, LINES) {
  const DUR = EVENTS.scene_end;
  JOINS.length = 0; JOINS.push(...SJ);
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#1d232c', 0.0042);
  const SETS = {};
  const mk = (k) => { const g = new THREE.Group(); g.position.copy(O[k]); scene.add(g); SETS[k] = g; return g; };
  const gy = (x, z) => hillHeight(x, z);

  // ---------------------------------------------------------------- lights: always on (only intensities change, so no shader rebuilds)
  const hemi = new THREE.HemisphereLight('#6f7f9c', '#1e2118', 0.8); scene.add(hemi);
  const key = new THREE.DirectionalLight('#a9bcdc', 1.7); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -6, right: 6, top: 8, bottom: -3, near: 0.5, far: 40 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 3;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#cfd9ff', 1.5); scene.add(rim, rim.target);
  const warm = new THREE.DirectionalLight('#ffb070', 0.25); scene.add(warm, warm.target);
  const flash = new THREE.PointLight('#c8d4ff', 0, 0, 1.6); scene.add(flash);
  const spotA = new THREE.SpotLight('#fff4e6', 0, 0, 0.5, 0.6, 1.2), spotB = new THREE.SpotLight('#dfe8ff', 0, 0, 0.5, 0.6, 1.2); scene.add(spotA, spotA.target, spotB, spotB.target);
  const lampL = new THREE.PointLight('#ffb978', 0, 0, 1.6); scene.add(lampL);
  const placeDir = (L, pos, tgt) => { L.position.copy(pos); L.target.position.copy(tgt); L.target.updateMatrixWorld(); };

  // ================================================================ H: the storm hill
  const HG = mk('H');
  const sky = makeStormSky({ town: v3(0, 0, -1) }); HG.add(sky);
  scene.environment = skyEnvironment(renderer, sky); scene.environmentIntensity = 1.0;
  const terrain = makeTerrain(); terrain.userData.ground = true; HG.add(terrain);
  const ROD = v3(-0.95, 0, -1.3), S = v3(0.5, 0, 0.15);
  // stand on the rendered ground (the mesh), never on the formula: take the highest point under the boots so nothing sinks
  terrain.updateMatrixWorld(true);
  const _rc = new THREE.Raycaster();
  const meshY = (x, z) => { _rc.set(v3(x, 200, z), v3(0, -1, 0)); const h = _rc.intersectObject(terrain, false)[0]; return h ? h.point.y : gy(x, z); };
  const standY = (x, z) => Math.max(...[[0, 0], [0.12, 0.16], [-0.12, 0.16], [0.12, -0.12], [-0.12, -0.12]].map(([dx, dz]) => meshY(x + dx, z + dz))) + 0.004;
  const A = v3(0, standY(0, 0), 0), B = v3(1.6, standY(1.6, 2.2), 2.2);
  const grass = makeGrass({ count: 70000, radius: 15, avoid: [[ROD.x, ROD.z, 0.35], [S.x, S.z, 0.3], [A.x, A.z, 0.42], [B.x, B.z, 0.55]] }); HG.add(grass);
  const rain = makeRain(); HG.add(rain);
  HG.add(makeTown());
  const rod = makeRod(); rod.position.copy(ROD); rod.position.y = standY(ROD.x, ROD.z) - 0.05; HG.add(rod);
  const stand = makePhoneOnStand(); stand.position.copy(S); stand.position.y = standY(S.x, S.z); stand.rotation.y = 0.2; HG.add(stand);
  HG.updateMatrixWorld(true);
  const plugW = rod.localToWorld(rod.userData.plug.clone()), portW = stand.localToWorld(stand.userData.port.clone());
  const rodTip = rod.localToWorld(rod.userData.tip.clone());
  const head = stand.userData.head, scr = stand.userData.screen, body = head.children[0];
  const PH = head.getWorldPosition(v3());
  const PN = v3(0, 0, 1).applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion()));   // the phone's screen normal
  const gp = (x, z, dy = 0.02) => v3(x, meshY(x, z) + dy, z);   // cables rest on the rendered ground
  const cable = makeCable([plugW, v3(plugW.x + 0.15, meshY(plugW.x + 0.15, plugW.z + 0.15) + 0.05, plugW.z + 0.15), gp(-0.55, -0.75), gp(0.0, -0.62), gp(0.42, -0.32), gp(0.5, -0.05, 0.03), v3(S.x - 0.03, stand.position.y + 0.5, S.z - 0.04), portW]);
  HG.add(cable);
  // screens + x-ray + crispy state
  const SCR = { low: phoneScreen('low', 3), charging: phoneScreen('charging', 3), white: phoneScreen('white'), crispy: phoneScreen('crispy', 0) };
  const setScreen = (k) => { if (scr.material.emissiveMap !== SCR[k]) { scr.material.emissiveMap = SCR[k]; } };
  const xray = new THREE.Group(); head.add(xray); xray.visible = false;
  const xbox = new THREE.BoxGeometry(0.078, 0.16, 0.009);
  xray.add(new THREE.Mesh(xbox, new THREE.MeshBasicMaterial({ color: '#5fc8ff', transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
  xray.add(new THREE.LineSegments(new THREE.EdgesGeometry(xbox), new THREE.LineBasicMaterial({ color: new THREE.Color(0.7, 1.6, 2.2), toneMapped: false })));
  const cellTex = canvasTex(256, 430, (g, w, h) => { g.fillStyle = '#062033'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7fe0ff'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
    for (let k = 1; k < 8; k++) { g.globalAlpha = 0.45; g.fillStyle = '#2aa8e0'; g.fillRect(20, k * h / 8 - 3, w - 40, 6); } g.globalAlpha = 1;
    g.fillStyle = '#bff2ff'; g.font = '900 34px Inter'; g.textAlign = 'center'; g.fillText('BATTERY', w / 2, h / 2 - 8); g.font = '900 26px Inter'; g.fillText('Li-ion', w / 2, h / 2 + 30); });
  const cell = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.104, 0.005), new THREE.MeshBasicMaterial({ map: cellTex, color: new THREE.Color(1.3, 1.3, 1.3), toneMapped: false, transparent: true, opacity: 0.9 }));
  cell.position.y = -0.012; xray.add(cell);
    noOcclude(xray);
  const bodyCol = body.material.color.clone();
  // smoke + embers from the toasted phone
  const smokeTex = softTex('rgba(255,255,255,0.9)', 'rgba(255,255,255,0.3)');
  const smoke = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: '#6b6865', transparent: true, depthWrite: false, opacity: 0 })); noOcclude(s); s.userData.noDepth = true; HG.add(s); smoke.push(s); }
  const sparkTex = softTex();
  const sparks = []; for (let i = 0; i < 24; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color: new THREE.Color(2.2, 1.6, 0.8), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.visible = false; noOcclude(s); s.userData.noDepth = true; scene.add(s); sparks.push(s); }
  // bolts: the far cloud bolt (frame 1 + the "billion joules" flicker), the strike on your rod, and the time-lapse strikes elsewhere
  const farBolt = makeBolt(v3(-20, 300, -560), v3(-38, gy(-38, -470) - 1, -470), { seed: 11, width: 0.8, branches: 12 }); HG.add(farBolt);
  const rodBolt = makeBolt(rodTip.clone().add(v3(-6, 160, -25)), rodTip, { seed: 5, width: 0.06, branches: 10, halo: 2.2, depth: 9, rough: 0.16 }); HG.add(rodBolt);
  const clipP = new THREE.Plane(v3(0, 1, 0), 1e5);
  rodBolt.traverse((o) => { if (o.material) o.material.clippingPlanes = [clipP]; });
  const boltAt = (y) => rodBolt.userData.main.reduce((b, p) => (Math.abs(p.y - y) < Math.abs(b.y - y) ? p : b), rodBolt.userData.main[0]).clone();
  // time-lapse: seen from the wide camera, bolts land over there, far away, and on a lone tree, never on your rod
  const TLC = v3(4.4, 1.7, 7.4), TLL = v3(0.9, 2.6, -2), tdir = TLL.clone().sub(TLC).setY(0).normalize();
  const tAt = (d, off) => { const q = tdir.clone().applyAxisAngle(v3(0, 1, 0), off).multiplyScalar(d).add(TLC); q.y = gy(q.x, q.z); return q; };
  const TREE = tAt(70, -0.1);
  const tree = makeLeafyTree(mulberry(21), 1.5, 0x2f4a22); tree.position.copy(TREE).add(v3(0, -0.2, 0)); HG.add(tree);
  const TL = [[34.9, tAt(260, 0.11), 31], [35.5, tAt(150, 0.13), 32], [36.1, tAt(420, -0.04), 33], [36.7, TREE.clone().add(v3(0, 7.2, 0)), 34]].map(([at, g0, seed]) => {
    const b = makeBolt(g0.clone().add(v3(-10 + (seed % 3) * 9, 200, -30)), g0, { seed, width: 0.35, branches: 8, halo: 3.2, depth: 8, rough: 0.3 }); HG.add(b); return { at, g: g0, b };
  });
  // the thunder: shock rings out of the channel
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.5, 1.8), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
  const rings = [10, 14, 18].map((y) => { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 64).rotateX(Math.PI / 2), ringMat); r.position.copy(boltAt(y)); noOcclude(r); HG.add(r); return r; });

  // ================================================================ ST: the charger lab (a dark studio cyclorama)
  const SG = mk('ST');
  mesh(SG, new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), std('#17181c', { roughness: 0.42, metalness: 0.1 }), [0, 0, 0], { cast: false }).userData.ground = true;
  mesh(SG, new THREE.CylinderGeometry(7, 7, 10, 64, 1, true, Math.PI / 2, Math.PI), std('#202228', { roughness: 0.9, side: THREE.DoubleSide }), [0, 5, 1.5], { cast: false });
  const pedM = std('#55585f', { roughness: 0.6 });
  const PA = v3(-1.1, 0, 0), PB = v3(1.1, 0, 0);
  for (const p of [PA, PB]) mesh(SG, new RoundedBoxGeometry(0.5, 1.0, 0.5, 3, 0.03), pedM, [p.x, 0.5, p.z]);
  const labPhone = (x) => {
    const pct = x < 0 ? 41 : 41; const sA = phoneScreen('charging', pct);
    const ph = P.makePhone(sA); ph.g.position.set(x, 1.0 + 0.084, 0.02); ph.g.rotation.x = -0.16; SG.add(ph.g);
    mesh(SG, new THREE.BoxGeometry(0.11, 0.035, 0.07), std('#2a2b30', { roughness: 0.4, metalness: 0.5 }), [x, 1.017, 0.03]);
    return ph;
  };
  const ph1 = labPhone(PA.x), ph2 = labPhone(PB.x);
  const LAB = { a41: ph1.scr.material.map, a42: phoneScreen('charging', 42), white: phoneScreen('white') };
  // the normal charger: a little wall box, a thin white cable, a trickle of glowing dots
  mesh(SG, new THREE.BoxGeometry(0.2, 0.55, 0.2), std('#3a3c42', { roughness: 0.6 }), [-1.85, 0.275, -0.25]);
  mesh(SG, new RoundedBoxGeometry(0.06, 0.07, 0.04, 2, 0.008), std('#f2f2f2', { roughness: 0.4 }), [-1.85, 0.42, -0.13]);
  const c1 = new THREE.CatmullRomCurve3([v3(-1.85, 0.39, -0.11), v3(-1.83, 0.2, -0.02), v3(-1.55, 0.03, 0.2), v3(-1.3, 0.06, 0.3), v3(-1.2, 0.6, 0.28), v3(-1.12, 1.0, 0.1), v3(-1.1, 1.008, 0.035)]);
  mesh(SG, new THREE.TubeGeometry(c1, 80, 0.0045, 8), std('#f4f4f4', { roughness: 0.45 }));
  const dotGeo = new THREE.SphereGeometry(1, 10, 8);
  const trickle = new THREE.InstancedMesh(dotGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 2.2, 0.6), toneMapped: false }), 16); noOcclude(trickle); SG.add(trickle);
  // the lightning hose: a fat black hose from the dark above, a torrent blasting the tiny phone
  const c2 = new THREE.CatmullRomCurve3([v3(3.2, 6, -2), v3(2.6, 3.0, -0.6), v3(1.9, 1.6, 0.25), v3(1.45, 1.28, 0.32)]);
  mesh(SG, new THREE.TubeGeometry(c2, 80, 0.075, 16), new THREE.MeshPhysicalMaterial({ color: 0x141518, roughness: 0.4, clearcoat: 0.5 }));
  const noz = mesh(SG, new THREE.CylinderGeometry(0.06, 0.085, 0.16, 20), std('#8a8d94', { metalness: 1, roughness: 0.3 }), [1.41, 1.26, 0.33]);
  noz.lookAt(O.ST.clone().add(v3(1.1, 1.08, 0.05))); noz.rotateX(Math.PI / 2);
  const torrent = new THREE.InstancedMesh(dotGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.8, 3.2), toneMapped: false }), 600); noOcclude(torrent); SG.add(torrent);
  const NOZ = v3(1.36, 1.23, 0.3), PHB = v3(1.1, 1.09, 0.04);

  // ================================================================ SU: the Sun
  const UG = mk('SU');
  const sunU = { uTime: { value: 0 } };
  const sun = new THREE.Mesh(new THREE.SphereGeometry(60, 96, 64), new THREE.ShaderMaterial({
    uniforms: sunU,
    vertexShader: 'varying vec3 vP; varying vec3 vNv; void main(){ vP = normalize(position); vNv = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: GLSL_N + `uniform float uTime; varying vec3 vP; varying vec3 vNv;
      void main(){ vec2 q = vec2(atan(vP.z, vP.x) * 9.0, asin(vP.y) * 18.0);
        float c = fbm(q * 2.2 + vec2(uTime * 0.15, 0.0)); float g = fbm(q * 7.0 - uTime * 0.2);
        float cells = smoothstep(0.35, 0.75, c * 0.6 + g * 0.6);
        float mu = clamp(dot(vNv, vec3(0.0, 0.0, 1.0)), 0.0, 1.0);
        vec3 col = mix(vec3(1.0, 0.32, 0.04), vec3(1.0, 0.82, 0.42), cells) * (0.3 + 0.7 * pow(mu, 0.45)) * 0.95;
        gl_FragColor = vec4(col, 1.0); }`,
  }));
  UG.add(sun); noOcclude(sun);
  const corona = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex('rgba(255,200,120,1)', 'rgba(255,140,50,0.35)'), color: new THREE.Color(0.9, 0.45, 0.15), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  corona.scale.setScalar(230); corona.position.z = -5; corona.userData.noDepth = true; UG.add(corona); noOcclude(corona);
  const sunBolt = makeBolt(O.SU.clone().add(v3(-44, 70, 90)), O.SU.clone().add(v3(-38, -75, 90)), { seed: 17, width: 0.45, branches: 7, halo: 3.0, depth: 8, rough: 0.22 });
  scene.add(sunBolt);
  const starsOf = (n, R, seed) => { const r = mulberry(seed), p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u); p.set([Math.cos(a) * s * R, u * R, Math.sin(a) * s * R], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, color: '#dfe6ff', transparent: true, opacity: 0.8, fog: false })); noOcclude(m); return m; };
  UG.add(starsOf(2500, 1500, 3));

  // ================================================================ PL: the whole planet, flickering with storms
  const PG = mk('PL');
  const NF = 48, flashes = Array.from({ length: NF }, () => new THREE.Vector4());
  const r0 = mulberry(77);
  const FL = Array.from({ length: NF }, () => { const a = (r0() - 0.5) * 2.2, b = (r0() - 0.5) * 1.6; return { d: v3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).normalize(), ph: r0(), per: 0.7 + r0() * 0.7 }; });
  const plU = { uTime: { value: 0 }, uSun: { value: v3(-1, 0.35, 0.25).normalize() }, uF: { value: flashes } };
  const earth = new THREE.Mesh(new THREE.SphereGeometry(100, 128, 96), new THREE.ShaderMaterial({
    uniforms: plU,
    vertexShader: 'varying vec3 vD; varying vec3 vNv; void main(){ vD = normalize(position); vNv = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: GLSL_N + `uniform float uTime; uniform vec3 uSun; uniform vec4 uF[${NF}]; varying vec3 vD; varying vec3 vNv;
      void main(){ vec3 d = normalize(vD); float lon = atan(d.z, d.x) + uTime * 0.02, lat = asin(d.y);
        float land = smoothstep(0.53, 0.57, fbm(vec2(lon * 1.4, lat * 2.4) + 3.1));
        vec3 ocean = vec3(0.015, 0.05, 0.12), gnd = mix(vec3(0.12, 0.17, 0.07), vec3(0.32, 0.27, 0.16), fbm(vec2(lon * 6.0, lat * 9.0)));
        float ice = smoothstep(1.1, 1.3, abs(lat));
        vec3 base = mix(mix(ocean, gnd, land), vec3(0.9), ice);
        float cl = smoothstep(0.48, 0.78, fbm(vec2(lon * 2.6 + uTime * 0.03, lat * 5.0) + 7.0));
        base = mix(base, vec3(0.82, 0.84, 0.88), cl * 0.9);
        float day = smoothstep(-0.12, 0.35, dot(d, uSun));
        vec3 col = base * (0.03 + 1.25 * day);
        col += vec3(1.0, 0.62, 0.3) * land * (1.0 - cl) * step(0.7, fbm(vec2(lon * 90.0, lat * 140.0))) * (1.0 - day) * 0.12;   // night-side towns
        for (int i = 0; i < ${NF}; i++) { float f = uF[i].w; if (f > 0.001) { float a = dot(d, uF[i].xyz);
          col += vec3(0.75, 0.82, 1.25) * f * (smoothstep(0.9993, 1.0, a) * 6.0 + smoothstep(0.990, 1.0, a) * 1.1 * (0.4 + cl)); } }
        float mu = clamp(dot(vNv, vec3(0.0, 0.0, 1.0)), 0.0, 1.0);
        col += vec3(0.25, 0.45, 1.0) * pow(1.0 - mu, 3.0) * (0.25 + 0.75 * day) * 0.8;
        gl_FragColor = vec4(col, 1.0); }`,
  }));
  PG.add(earth); noOcclude(earth);
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(106, 96, 64), new THREE.ShaderMaterial({
    uniforms: { uSun: plU.uSun }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vNv; varying vec3 vD; void main(){ vD = normalize(position); vNv = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 uSun; varying vec3 vNv; varying vec3 vD; void main(){ float mu = abs(dot(vNv, vec3(0.0,0.0,1.0))); float k = pow(1.0 - mu, 2.0) * smoothstep(0.0, 0.25, mu); float day = smoothstep(-0.3, 0.4, dot(normalize(vD), uSun)); gl_FragColor = vec4(vec3(0.3, 0.55, 1.0) * k * (0.2 + 1.2 * day), 1.0); }',
  }));
  PG.add(atmo); noOcclude(atmo);
  PG.add(starsOf(3000, 1500, 8));

  // ================================================================ RM: your living room (dry, warm, a normal plug)
  const RG = mk('RM');
  const floorTex = woodTex('#8a5a36', { planks: 10, seed: 4 }); floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(2, 2);
  mesh(RG, new THREE.PlaneGeometry(6.2, 6.2).rotateX(-Math.PI / 2), std(0xffffff, { map: floorTex, roughness: 0.55 }), [0, 0, 0.6], { cast: false }).userData.ground = true;
  const wallM = std(0xffffff, { map: plasterTex('#d9c8b0', 12), roughness: 0.95 });
  const ZW = -2.15, WX = 0.8, WY0 = 1.2, WY1 = 2.2, HT = 2.8;
  mesh(RG, new THREE.BoxGeometry(6.2, WY0, 0.1), wallM, [0, WY0 / 2, ZW - 0.05]);
  mesh(RG, new THREE.BoxGeometry(6.2, HT - WY1, 0.1), wallM, [0, (HT + WY1) / 2, ZW - 0.05]);
  mesh(RG, new THREE.BoxGeometry(3.1 - WX, WY1 - WY0, 0.1), wallM, [-(3.1 + WX) / 2, (WY0 + WY1) / 2, ZW - 0.05]);
  mesh(RG, new THREE.BoxGeometry(3.1 - WX, WY1 - WY0, 0.1), wallM, [(3.1 + WX) / 2, (WY0 + WY1) / 2, ZW - 0.05]);
  for (const s of [-1, 1]) mesh(RG, new THREE.BoxGeometry(0.1, HT, 5.6), wallM, [s * 3.1, HT / 2, 0.65]);
  mesh(RG, new THREE.BoxGeometry(6.2, 0.1, 5.6), std('#efe6da', { roughness: 0.95 }), [0, HT + 0.05, 0.65], { cast: false });
  const frameM = std('#f4f1ea', { roughness: 0.5 });
  for (const [w, h, x, y] of [[2 * WX + 0.12, 0.07, 0, WY0], [2 * WX + 0.12, 0.07, 0, WY1], [0.07, WY1 - WY0, -WX, (WY0 + WY1) / 2], [0.07, WY1 - WY0, WX, (WY0 + WY1) / 2], [0.04, WY1 - WY0, 0, (WY0 + WY1) / 2]]) mesh(RG, new THREE.BoxGeometry(w, h, 0.09), frameM, [x, y, ZW - 0.02]);
  mesh(RG, new THREE.BoxGeometry(2 * WX + 0.2, 0.05, 0.22), frameM, [0, WY0 - 0.03, ZW + 0.05]);
  const outTex = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1b2333'); gr.addColorStop(0.7, '#2a3040'); gr.addColorStop(1, '#11141b'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = mulberry(5); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(120,130,150,${0.05 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * w, r() * h * 0.5, 40 + r() * 90, 15 + r() * 30, 0, 0, 7); g.fill(); }
    g.fillStyle = '#0b0d12'; for (let x = 0; x < w; x += 24) { const hh = 30 + r() * 70; g.fillRect(x, h - hh, 22, hh); }
    g.fillStyle = 'rgba(255,190,110,0.8)'; for (let i = 0; i < 40; i++) g.fillRect(r() * w, h - 20 - r() * 60, 3, 4);
    g.strokeStyle = 'rgba(190,205,230,0.22)'; g.lineWidth = 1.4; for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5, y + 22); g.stroke(); }
  });
  const outMat = new THREE.MeshBasicMaterial({ map: outTex, color: new THREE.Color(1, 1, 1) });
  mesh(RG, new THREE.PlaneGeometry(2 * WX + 0.6, WY1 - WY0 + 0.5), outMat, [0, (WY0 + WY1) / 2, ZW - 0.6], { cast: false });
  // your sofa, sized to your seated body (measured: seat contact = sit - 0.077, soles = sit - 0.437, back 0.124 behind the hips, knees 0.384 ahead):
  // cushion top 0.36 m, backrest face 0.13 m behind your hips, cushion front 0.31 m ahead of them, so the shins clear it
  const SOFA_Z = -1.6, SEAT = 0.36, BACKF = -0.18, FRONT = 0.26;
  const sofa = new THREE.Group(); sofa.position.set(0, 0, SOFA_Z); RG.add(sofa);
  { const fab = std('#55657e', { roughness: 0.95 }), cush = std('#5f7090', { roughness: 0.95 }), wood = std('#3a2a1e', { roughness: 0.6 });
    const D = FRONT + 0.4, zc = (FRONT - 0.4) / 2;
    mesh(sofa, new RoundedBoxGeometry(2.2, 0.2, D, 3, 0.05), fab, [0, 0.14, zc]);
    mesh(sofa, new RoundedBoxGeometry(2.2, 0.62, BACKF + 0.4, 3, 0.08), fab, [0, 0.24 + 0.31, (-0.4 + BACKF) / 2]);
    for (const sx of [-1, 1]) mesh(sofa, new RoundedBoxGeometry(0.22, 0.5, D, 3, 0.08), fab, [sx * 0.99, 0.29, zc]);
    for (const x of [-0.44, 0.44]) mesh(sofa, new RoundedBoxGeometry(0.86, SEAT - 0.24, FRONT - BACKF, 3, 0.045), cush, [x, (SEAT + 0.24) / 2, (FRONT + BACKF) / 2]);
    for (const [x, z] of [[-1.0, -0.33], [1.0, -0.33], [-1.0, FRONT - 0.07], [1.0, FRONT - 0.07]]) mesh(sofa, new THREE.CylinderGeometry(0.025, 0.02, 0.04, 10), wood, [x, 0.02, z]);
    const pil = mesh(sofa, new RoundedBoxGeometry(0.4, 0.36, 0.13, 3, 0.07), std('#ffd23f', { roughness: 0.95 }), [-0.62, SEAT + 0.19, BACKF + 0.08]); pil.rotation.z = -0.12; }
  const SIT = SEAT + 0.077 + 0.004;   // hips setting: 4 mm of air between you and the cushion, soles then land 0.36 m lower (on the rug)
  const rug = P.makeRug(2.8, 1.9, '#c9a46a', '#7a3b2e'); rug.position.set(0, 0.006, -0.55); rug.receiveShadow = true; rug.userData.ground = true; RG.add(rug);
  const lamp = P.makeLamp(); lamp.position.set(-1.6, 0, -1.75); RG.add(lamp);
  const tblM = std('#6e4a30', { roughness: 0.5 });
  mesh(RG, new THREE.BoxGeometry(0.5, 0.04, 0.45), tblM, [1.55, 0.55, -1.62]);
  for (const [x, z] of [[-0.21, -0.18], [0.21, -0.18], [-0.21, 0.18], [0.21, 0.18]]) mesh(RG, new THREE.CylinderGeometry(0.018, 0.015, 0.53, 8), tblM, [1.55 + x, 0.265, -1.62 + z]);
  const roomPhone = P.makePhone(phoneScreen('charging', 64)); roomPhone.g.rotation.set(-Math.PI / 2, 0, 0.35); roomPhone.g.position.set(1.5, 0.576, -1.58); RG.add(roomPhone.g);
  mesh(RG, new THREE.BoxGeometry(0.085, 0.12, 0.012), std('#f6f4ef', { roughness: 0.4 }), [1.55, 0.32, ZW + 0.006]);
  for (const dy of [0.025, -0.025]) mesh(RG, new THREE.BoxGeometry(0.03, 0.03, 0.004), std('#3a3a3a'), [1.55, 0.32 + dy, ZW + 0.013]);
  mesh(RG, new RoundedBoxGeometry(0.05, 0.055, 0.035, 2, 0.008), std('#ffffff', { roughness: 0.35 }), [1.55, 0.3, ZW + 0.03]);
  const c3 = new THREE.CatmullRomCurve3([v3(1.55, 0.27, ZW + 0.03), v3(1.56, 0.12, ZW + 0.06), v3(1.62, 0.02, -1.95), v3(1.74, 0.03, -1.82), v3(1.76, 0.3, -1.8), v3(1.72, 0.575, -1.7), v3(1.56, 0.578, -1.64)]);
  mesh(RG, new THREE.TubeGeometry(c3, 80, 0.0035, 8), std('#f4f4f4', { roughness: 0.45 }));
  const FRAME = (x, y, c) => { const f = new THREE.Group(); mesh(f, new THREE.BoxGeometry(0.5, 0.38, 0.03), std('#2a2420'), [0, 0, 0]); mesh(f, new THREE.PlaneGeometry(0.42, 0.3), std(c, { roughness: 0.8 }), [0, 0, 0.017]); f.position.set(x, y, ZW + 0.02); RG.add(f); };
  FRAME(-1.9, 1.75, '#7aa0b8'); FRAME(1.9, 1.7, '#c9a46a');
  const RPLUG = O.RM.clone().add(v3(1.55, 0.3, ZW + 0.03)), RWIN = O.RM.clone().add(v3(0, 1.7, ZW));

  // ================================================================ the host
  const HP = { ...PRESETS.host, outfit: { ...PRESETS.host.outfit, boots: '#f2c21a' } };
  const host = makeHuman(HP, 7); scene.add(host.root);
  host.root.traverse((o) => { if (o.material && o.material.sheen !== undefined && o.material.emissive) o.material.emissive.multiplyScalar(0.25); });
  // soles: in a standing pose the boots reach below the body origin; measure it once and plant on it
  const lowestY = (o) => { let m = 1e9; const v = v3(); o.traverse((c) => { if (!c.isMesh || c.material.depthWrite === false) return; const p = c.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(c.matrixWorld); m = Math.min(m, v.y); } }); return m; };
  for (let i = 0; i < 6; i++) host.update(0, { pos: v3(), yaw: 0 });
  host.root.updateMatrixWorld(true);
  const SOLE = -Math.min(lowestY(host.legs.L.kn), lowestY(host.legs.R.kn));   // how far the soles reach below the origin (m)
  const HEADOFF = host.head.getWorldPosition(v3());   // head centre above the feet, measured at rest
  A.y += SOLE; B.y += SOLE;
  const AIR = (t) => (t >= 11.45 && t < 11.85) || (t >= 14.1 && t < 14.35) || (t >= 33.34 && t < 33.62);   // the two hops: off the ground on purpose
  let poseT = null;
  const pose = (t, o) => { const n = poseT === null || Math.abs(t - poseT) > 0.2 ? 8 : 1; poseT = t; for (let i = 0; i < n; i++) { host.update(t, o); host.root.updateMatrixWorld(true); } host.root.visible = true; };
  const headW = () => host.head.getWorldPosition(v3());
  const loc = (pos, yaw, x, y, z) => v3(x, y, z).applyAxisAngle(v3(0, 1, 0), yaw).add(pos);
  // lip-sync from your voice's loudness (60 fps envelope per line)
  const VO = EVENTS.vo;
  const talkAt = (t) => { for (const k in VO) { const L = LINES[k]; if (!L || !L.env) continue; const s = VO[k]; if (t >= s && t < s + L.duration) return clamp(L.env[Math.min(L.env.length - 1, Math.floor((t - s) * 60))] * 1.1, 0, 1); } return 0; };
  // expressions: one readable face per line (EXPR), the one big reaction on "Phone: crispy"
  const EXL = [[0, 'smug'], [3.6, 'proud'], [6.4, 'deadpan'], [8.8, 'smug'], [11.45, 'excited'], [12.6, 'proud'], [13.0, 'proudChin'], [14.7, 'excited'], [17.3, 'deadpan'],
    [33.34, 'ohno'], [34.41, 'deadpan'], [37.3, 'worried'], [38.7, 'nervous'], [39.83, 'sheepish'], [43.9, 'smug'], [46.91, 'proudChin'], [47.63, 'sly']];
  const LOOPEX = [[-9, 'smug']];
  const REST = [0.06, 0.12, 0.3, 0];
  const FKP = {
    rest: { L: { fk: REST, grip: 0.35 }, R: { fk: REST, grip: 0.35 } },
    cheer: { L: { fk: [2.55, 0.35, 0.35, 0], spread: 1, grip: 0.05 }, R: { fk: [2.55, 0.35, 0.35, 0], spread: 1, grip: 0.05 } },
    pointUp: { L: { fk: REST, grip: 0.35 }, R: { fk: [2.4, 0.12, 0.05, 0], point: 1, grip: 0.8 } },
    ohno: { L: { fk: [0.9, 0.5, 1.3, 0], spread: 1, grip: 0.1 }, R: { fk: [0.9, 0.5, 1.3, 0], spread: 1, grip: 0.1 } },
    shrug: { L: { fk: [0.35, 0.65, 1.5, 0], spread: 1, grip: 0.05 }, R: { fk: [0.35, 0.65, 1.5, 0], spread: 1, grip: 0.05 } },
    lap: { L: { fk: [0.55, 0.12, 0.95, 0], grip: 0.3 }, R: { fk: [0.55, 0.12, 0.95, 0], grip: 0.3 } },
    present: { L: { fk: [0.55, 0.12, 0.95, 0], grip: 0.3 }, R: { fk: [0.75, 0.95, 0.25, 0], spread: 1, grip: 0.05 } },
  };
  const blendFK = (a, b, k) => { const o = {}; for (const s of ['L', 'R']) { const x = a[s], y = b[s]; o[s] = { fk: x.fk.map((v, i) => lerp(v, y.fk[i], k)), grip: lerp(x.grip ?? 0.2, y.grip ?? 0.2, k), spread: lerp(x.spread || 0, y.spread || 0, k), point: lerp(x.point || 0, y.point || 0, k) }; } return o; };
  const fkAt = (list, t, f = 0.22) => { let o = FKP[list[0][1]]; for (let i = 1; i < list.length; i++) { if (t < list[i][0]) break; const k = smooth((t - list[i][0]) / f); o = blendFK(o, FKP[list[i][1]], k); } return o; };
  const HILL_ARMS = [[3.75, 'rest'], [11.45, 'cheer'], [12.5, 'rest'], [14.7, 'pointUp'], [17.25, 'rest'], [37.27, 'rest'], [39.83, 'shrug']];
  const ROOM_ARMS = [[0, 'lap'], [46.0, 'present'], [47.55, 'lap']];

  function hostHill(t, ht) {
    const frozen = (t >= 15.36 && t < 17.25) || (t >= J.H2 && t < J.SU);
    const tt = frozen ? 15.36 : ht;
    const talk = frozen ? 0 : talkAt(t);
    if (ht < 3.75) {
      // frame 1: at the phone, plugging the cable in; "Genius." turns to us with a raised eureka finger
      const yaw = lerp(0.4, 0.12, smooth(ramp(ht, 2.3, 2.75)));
      host.root.position.copy(A); host.root.rotation.y = yaw; host.root.updateMatrixWorld(true);
      const hp = loc(A, yaw, 0, 1.68, 0.02);
      const press = smooth(ramp(ht, 0.15, 0.45));
      const plugT = portW.clone().add(v3(-0.085, -0.075, 0.03)).add(v3(-0.05, -0.02, 0.02).multiplyScalar(1 - press));
      const eu = loc(hp, yaw, 0.27, -0.02, 0.2).sub(hp).add(hp);
      const k = smooth(ramp(ht, 2.3, 2.8)), k1 = smooth(ramp(ht, 2.3, 2.5)), k2 = smooth(ramp(ht, 2.45, 2.8));
      const away = plugT.clone().add(loc(v3(), yaw, -0.12, 0.05, 0.18));
      const target = plugT.clone().lerp(away, k1).lerp(eu, k2);
      const pole = loc(A, yaw, 0.7, 0.9, -0.3).lerp(loc(hp, yaw, 0.5, -0.6, -0.1), k);
      const look = ht < 2.4 ? PH.clone() : v3(0.6, 1.55, 3.0);
      pose(tt, { pos: A, yaw, expr: exprAt(ht < 0 ? LOOPEX : EXL, ht), look, talk, turn: ht < 2.4 ? 0.25 : 0, nod: ht < 2.4 ? 0.22 : 0.03, tilt: ht > 2.7 ? -0.08 : 0,
        arms: { R: { target, pole, point: k, grip: lerp(0.85, 0.7, k) }, L: { fk: [0.06, 0.12, 0.3, 0], grip: 0.35 } } });
      return;
    }
    // the safe spot (well away from the rod): watch, react, wait
    let yaw = 0.22, nod = 0, turn = 0, tilt = 0, look = v3(3.2, 1.6, 5.8), hop = 0;
    hop += 0.09 * Math.max(0, Math.sin(clamp((ht - 11.45) / 0.36, 0, 1) * Math.PI));
    hop += 0.035 * Math.max(0, Math.sin(clamp((ht - 14.12) / 0.2, 0, 1) * Math.PI));
    hop += 0.05 * Math.max(0, Math.sin(clamp((ht - 33.36) / 0.24, 0, 1) * Math.PI));   // startle jump on "crispy"
    if (ht >= 14.7 && ht < 17.25) { look = rodTip.clone(); nod = -0.32; turn = -0.25; }
    if (ht >= 13.0 && ht < 14.6) { nod = -0.14; tilt = 0.05; }
    let lean = 0;
    if (ht >= 33.34 && ht < 34.4) { const toCam = smooth(ramp(ht, 33.62, 33.8)); look = PH.clone().lerp(Bp(0.34, 1.6, 1.3), toCam); nod = lerp(0.05, -0.04, toCam); turn = lerp(-0.2, 0, toCam); lean = -0.12 * smooth(ramp(ht, 33.34, 33.5)) * (1 - smooth(ramp(ht, 34.1, 34.4))); }
    if (ht >= 37.27 && ht < 38.6) { look = B.clone(); nod = 0.35; }
    let arms = fkAt(HILL_ARMS, ht);
    const pos = B.clone().add(v3(0, hop, 0));
    host.root.position.copy(pos); host.root.rotation.y = yaw; host.root.updateMatrixWorld(true);
    if (ht >= 34.41 && ht < 37.27) {   // arms crossed, waiting
      arms = { L: { target: loc(pos, yaw, 0.12, 1.2, 0.2), pole: loc(pos, yaw, -0.55, 1.0, 0.1), grip: 0.6 }, R: { target: loc(pos, yaw, -0.12, 1.24, 0.22), pole: loc(pos, yaw, 0.55, 1.0, 0.1), grip: 0.6 } };
    } else if (ht >= 33.34 && ht < 34.4) {   // the big reaction: hands fly up beside the cheeks, then drop
      const up = smooth(ramp(ht, 33.34, 33.5)) * (1 - smooth(ramp(ht, 34.12, 34.4)));
      const hp = loc(pos, yaw, 0, HEADOFF.y - 0.02, HEADOFF.z - 0.04);
      const rest = fkAt(HILL_ARMS, ht);
      if (up > 0.01) arms = {
        L: { target: loc(pos, yaw, 0.26, 0.86, 0.06).lerp(loc(hp, yaw, 0.15, -0.06, 0.11), up), pole: loc(pos, yaw, 0.7, 0.9, -0.2), spread: 1, grip: 0.08 },
        R: { target: loc(pos, yaw, -0.26, 0.86, 0.06).lerp(loc(hp, yaw, -0.15, -0.06, 0.11), up), pole: loc(pos, yaw, -0.7, 0.9, -0.2), spread: 1, grip: 0.08 } };
      else arms = rest;
    } else if (ht >= 38.7 && ht < 39.83) {   // nervous fidget, hands together
      const w = Math.sin(ht * 14) * 0.012;
      arms = { L: { target: loc(pos, yaw, 0.035 + w, 1.02, 0.27), pole: loc(pos, yaw, -0.6, 0.9, 0), grip: 0.5 }, R: { target: loc(pos, yaw, -0.035 + w, 1.04, 0.28), pole: loc(pos, yaw, 0.6, 0.9, 0), grip: 0.5 } };
    }
    pose(tt, { pos, yaw, expr: exprAt(EXL, ht), look, talk, nod, turn, tilt, lean, arms });
  }
  function hostRoom(t) {
    const pos = O.RM.clone().add(v3(0.35, 0, SOFA_Z + BACKF + 0.13));
    const glance = smooth(ramp(t, 47.55, 47.85));
    pose(t, { pos, yaw: 0, sit: SIT, expr: exprAt(EXL, t), talk: talkAt(t), look: glance > 0.5 ? RWIN.clone() : t >= 45.94 && t < 46.85 ? RPLUG.clone() : v3(-4000 + 0.95, 1.3, 1.1),
      turn: lerp(t >= 45.94 && t < 46.85 ? 0.35 : 0, -0.75, glance), nod: t >= 46.91 && t < 47.6 ? -0.16 : 0.02, tilt: glance * 0.06, arms: fkAt(ROOM_ARMS, t) });
  }

  // ================================================================ camera keys [t, pos, look, fov, roll(deg)]
  const s3 = (x, y, z) => v3(x, y, z);
  const Bp = (x, y, z) => B.clone().add(v3(x, y, z));
  const STp = (x, y, z) => O.ST.clone().add(v3(x, y, z)), SUp = (x, y, z) => O.SU.clone().add(v3(x, y, z)), PLp = (x, y, z) => O.PL.clone().add(v3(x, y, z)), RMp = (x, y, z) => O.RM.clone().add(v3(x, y, z));
  const phCam = (d, dy = 0, dx = 0) => PH.clone().addScaledVector(PN, d).add(v3(dx, dy, 0));
  const phLook = PH.clone().add(v3(0, -0.035, 0));
  const orbit = (a, h) => ROD.clone().add(v3(Math.sin(a) * 6.5, h, Math.cos(a) * 6.5));
  const OL = ROD.clone().add(v3(0.4, 7.5, 0.3));
  const b13 = boltAt(13), b15 = boltAt(15);
  const KM = [-0.6, s3(1.3, 1.45, 3.0), s3(0.34, 1.33, 0.1), 44, 0];
  const K0 = [0.0, s3(1.2, 1.43, 2.75), s3(0.34, 1.33, 0.1), 44, 0];
  const K1 = [1.0, s3(1.1, 1.42, 2.55), s3(0.3, 1.34, 0.08), 43, -1];
  const KEYS = [
    // ---- H1: plugging in; "Genius."; the cloud; the phone; the maths; the boots; the strike in slow-mo and frozen time
    KM, K0, K1,
    [2.3, s3(0.8, 1.46, 2.5), s3(0.15, 1.42, 0.05), 44, 0],
    [2.78, s3(0.52, 1.6, 1.28), s3(0.06, 1.58, 0.0), 34, 0],
    [3.5, s3(0.49, 1.61, 1.22), s3(0.07, 1.6, 0.0), 33, 1],
    [3.66, s3(0.47, 1.66, 1.26), s3(0.0, 2.7, -0.7), 40, 0],
    [3.98, s3(0.37, 1.7, 1.5), s3(-2.2, 13.0, -38), 52, 0],
    [6.3, s3(0.25, 1.85, 1.62), s3(-2.8, 14.5, -38), 50, -1],
    [6.44, s3(0.3, 1.6, 1.4), s3(0.0, 4.0, -8), 46, 0],
    [6.64, phCam(0.58, 0.03), phLook, 32, 0],
    [8.6, phCam(0.5, 0.02), phLook, 30, 1],
    [8.85, phCam(0.5, 0.03), phLook, 34, 0],
    [9.4, s3(3.7, 1.55, 6.5), s3(1.3, 1.78, 1.2), 42, 0],
    [11.3, s3(3.3, 1.5, 5.9), s3(1.35, 1.72, 1.4), 41, 0],
    [12.8, s3(2.95, 1.45, 5.45), s3(1.4, 1.66, 1.6), 40, 0],
    [13.06, Bp(0.62, 0.34, 1.08), Bp(0.02, 0.1, 0.05), 38, 0],
    [14.5, Bp(0.52, 0.32, 0.98), Bp(0.02, 0.1, 0.05), 37, 1],
    [14.74, s3(6.6, 0.8, 8.6), s3(-1.0, 9.5, -2.0), 64, 0],
    [15.3, s3(6.3, 0.8, 8.2), s3(-1.0, 8.2, -1.8), 63, 0],
    [15.5, orbit(0.95, 1.0), OL, 64, 0],
    [16.4, orbit(0.5, 1.4), OL, 62, -2],
    [17.2, orbit(0.05, 1.8), OL, 60, 0],
    [17.38, Bp(1.1, 1.6, 2.4), Bp(0, 1.5, 0), 40, 0],
    [17.95, Bp(0.95, 1.6, 2.15), Bp(-0.2, 1.55, 0), 40, 0],
    [18.07, Bp(0.9, 1.6, 2.05), Bp(1.6, 1.55, 0.3), 42, 0],
    // ---- ST: the charger lab: the trickle, then a whip right to the fire hose
    [18.09, STp(-1.6, 1.25, 1.35), STp(-1.4, 1.03, 0), 38, 0],
    [18.45, STp(-1.36, 1.22, 1.22), STp(-1.12, 1.03, 0), 36, 0],
    [20.1, STp(-1.27, 1.2, 1.04), STp(-1.1, 1.04, 0), 34, 0],
    [20.24, STp(-1.0, 1.22, 1.15), STp(-0.2, 1.05, 0), 38, 0],
    [20.46, STp(1.0, 1.36, 1.8), STp(1.26, 1.18, 0), 46, 0],
    [22.9, STp(0.96, 1.3, 1.52), STp(1.2, 1.13, 0), 44, 1],
    [23.11, STp(1.0, 1.3, 1.5), STp(2.4, 1.13, 0.2), 44, 0],
    // ---- H2: the frozen replay: heat, light, thunder; heat vision
    [23.13, s3(4.0, 10.6, 9.6), b13.clone().add(v3(-1.6, 0, 0)), 55, 0],
    [24.8, s3(4.2, 11.4, 8.7), b13, 54, 0],
    [26.45, s3(3.4, 12.4, 7.0), b13, 50, 0],
    [26.75, s3(2.0, 13.6, 4.7), b15, 42, 0],
    [28.85, s3(1.5, 14.1, 3.9), b15, 40, -1],
    [29.04, s3(1.5, 14.3, 3.9), b15.clone().add(v3(0, 6, 0)), 40, 0],
    // ---- SU: the Sun beside the bolt
    [29.06, SUp(-35, -12, 190), SUp(-25, -16, 0), 46, 0],
    [29.42, SUp(-35, 3, 190), SUp(-25, 0, 0), 46, 0],
    [31.1, SUp(-30, 5, 176), SUp(-22, 0, 0), 46, 1],
    [31.29, SUp(-30, 5, 176), SUp(10, 0, 0), 46, 0],
    // ---- H3: crispy; oh no; the time-lapse; the boots; up and away
    [31.31, phCam(1.0, 0.1, -0.2), PH.clone().add(v3(0, -0.12, 0)), 38, 0],
    [31.65, phCam(0.9, 0.08), PH.clone().add(v3(0, -0.12, 0)), 38, 0],
    [32.18, phCam(0.85, 0.08), PH.clone().add(v3(0, -0.11, 0)), 37, 0],
    [32.34, phCam(0.56, 0.04), PH.clone().add(v3(0, -0.07, 0)), 32, 0],
    [33.2, phCam(0.52, 0.04), PH.clone().add(v3(0, -0.07, 0)), 32, 0],
    [33.4, Bp(0.46, 1.5, 1.85), Bp(0.0, 1.45, 0), 44, 0],
    [33.58, Bp(0.33, 1.57, 1.22), Bp(0.0, 1.53, 0), 37, 0],
    [34.3, Bp(0.31, 1.57, 1.12), Bp(0.0, 1.53, 0), 36, 0],
    [34.5, TLC.clone(), TLL.clone(), 52, 0],
    [37.15, TLC.clone().add(v3(-0.5, -0.1, -0.7)), TLL.clone(), 50, 0],
    [37.36, Bp(0.62, 0.32, 1.02), Bp(0.02, 0.19, 0.05), 36, 0],
    [38.95, Bp(0.55, 0.33, 0.93), Bp(0.02, 0.19, 0.05), 35, 0],
    [39.3, Bp(0.62, 1.42, 1.55), Bp(0, 1.47, 0), 38, 0],
    [40.15, Bp(0.72, 1.5, 1.75), Bp(0, 1.5, 0), 40, 0],
    [40.45, Bp(3.0, 12, 8), Bp(0, 0.5, 0), 55, 0],
    [40.64, s3(10, 45, 25), s3(0, 0, 0), 60, 0],
    // ---- PL: the planet
    [40.66, PLp(0, 18, 225), PLp(0, -6, 0), 50, 0],
    [43.89, PLp(0, 42, 335), PLp(0, -6, 0), 50, 0],
    // ---- RM: indoors, with a plug
    [43.91, RMp(1.25, 1.95, 2.7), RMp(0.3, 1.0, -1.5), 52, 0],
    [44.9, RMp(0.95, 1.3, 1.1), RMp(0.4, 1.0, -1.5), 44, 0],
    [45.8, RMp(0.9, 1.25, 0.95), RMp(0.45, 1.0, -1.5), 43, 0],
    [46.06, RMp(2.45, 0.5, -1.7), RMp(1.55, 0.2, -2.12), 36, 0],
    [46.75, RMp(2.35, 0.5, -1.68), RMp(1.55, 0.21, -2.12), 34, 0],
    [47.0, RMp(0.85, 1.2, 0.25), RMp(0.35, 1.1, -1.55), 36, 0],
    [47.6, RMp(0.85, 1.22, 0.2), RMp(0.35, 1.1, -1.55), 35, 0],
    [47.92, RMp(1.3, 1.4, 0.5), RMp(0.15, 1.15, -1.9), 40, 0],
    [48.45, RMp(1.25, 1.4, 0.45), RMp(-0.05, 1.22, -2.0), 40, 0],
    [48.59, RMp(1.25, 1.4, 0.45), RMp(1.4, 1.2, -2.0), 40, 0],
  ];
  // the loop: back on the hill in the next lap's time, landing exactly on frame 1
  const LK = [[J.LP + 0.01 - DUR, s3(1.9, 1.62, 4.6), s3(-0.7, 1.42, 0.0), 48, 0], KM, K0, K1];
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
  const HITS = [0.45, 2.9, 5.06, 6.46, 7.62, 10.41, 11.45, 14.15, 15.36, 19.19, 22.43, 25.56, 26.03, 27.04, 30.37, 32.24, 33.34, 35.5, 38.7, 41.92, 44.96, 45.94, 46.91];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const SHAKE = [[15.36, 0.35, 0.09], [21.49, 1.2, 0.012], [26.03, 0.3, 0.14], [35.5, 0.2, 0.03], [36.7, 0.2, 0.03]];
  const shake = (t) => { const v = v3(); for (const [a, d, amp] of SHAKE) { const k = t > a && t < a + d * 4 ? Math.exp(-(t - a) / d) * amp : 0; v.add(v3(Math.sin(t * 91) * k, Math.sin(t * 77 + 1) * k * 0.8, Math.sin(t * 63 + 2) * k * 0.5)); } return v; };
  function camRaw(t) {
    if (t < J.LP) { const c = camKeys(segKeys(t), t); c.fov *= 1 - 0.07 * punch(t, HITS); c.pos.add(shake(t)); return c; }
    return camKeys(LK, t - DUR);
  }

  // ================================================================ per-set updates
  const _q = new THREE.Matrix4(), _p = v3(), _s = v3();
  let HUD = { cam: null, t: 0 };
  function lightsHill(fl, flashPos) {
    scene.background = null; scene.fog.density = 0.0042; scene.environmentIntensity = 1.0;
    hemi.color.set('#6f7f9c').lerp(new THREE.Color('#c4d2ff'), clamp(fl, 0, 1)); hemi.groundColor.set('#1e2118'); hemi.intensity = 0.8 + 1.8 * fl;
    placeDir(key, v3(5, 7, 6), v3(0, 0, 0)); key.color.set('#a9bcdc'); key.intensity = 1.7;
    placeDir(rim, v3(-4, 5, -7), v3(0, 0, 0)); rim.color.set('#cfd9ff'); rim.intensity = 1.5;
    placeDir(warm, v3(0, 1, -10), v3(0, 0, 0)); warm.intensity = 0.25;
    flash.position.copy(flashPos); flash.intensity = 900 * clamp(fl, 0, 1.5);
    spotA.intensity = spotB.intensity = lampL.intensity = 0;
  }
  function updHill(t, cam) {
    const loop = t >= J.LP, ht = loop ? t - DUR : t, w = wt(t, DUR);
    const replay = t >= J.H2 && t < J.SU;
    sky.position.copy(cam.position);
    sky.userData.u.uTime.value = w; grass.userData.uTime.value = w; rain.userData.u.uTime.value = w;
    // ---- bolts
    const far = Math.max(pulse(ht, -0.08, 0.22), pulse(ht, 3.95, 0.16), pulse(ht, 4.5, 0.14), pulse(ht, 5.06, 0.2), pulse(ht, 5.7, 0.16), ht > 3.9 && ht < 6.4 ? 0.22 : 0);
    farBolt.userData.setAlpha(clamp(far * 1.2, 0, 1));
    let strike = 0, leader = 0;
    if (!loop && t >= 14.7 && t < 17.25) { leader = 1; strike = t >= 15.36 ? 1 : 0.5; }
    if (replay) { leader = 1; strike = 1; }
    const lead = 1 - (1 - ramp(t, 14.7, 15.36)) ** 3;   // the stepped leader races down, then crawls the last metres
    clipP.constant = leader && !replay && t < 15.36 ? -lerp(rodTip.y + 170, rodTip.y - 0.2, lead) : 1e5;
    rodBolt.userData.setAlpha(strike);
    const cloudFl = pulse(ht, 1.8, 0.18) * 0.8;
    let tlFl = 0;
    for (const s of TL) { const a = t >= 34.41 && t < 37.27 ? pulse(t, s.at, 0.13) : 0; s.b.userData.setAlpha(clamp(a * 1.3, 0, 1)); tlFl = Math.max(tlFl, a); }
    // ---- sky, rain, light
    let fl = Math.max(far * 0.75, cloudFl, tlFl * 0.6), fdir = v3(-25, 220, -520), fpos = v3(-60, 120, -200);
    if (cloudFl > far * 0.75) fdir = v3(-40, 160, -120);
    if (strike >= 1) { const kk = replay ? 0.35 : Math.max(0.35, pulse(t, 15.36, 0.12) * 1.3); fl = Math.max(fl, kk); fdir = rodTip.clone().add(v3(10, 60, -30)); fpos = rodTip.clone().add(v3(0.3, 1.5, 0.4)); }
    else if (leader) { fl = Math.max(fl, 0.25 + 0.2 * lead); fdir = rodTip.clone().add(v3(-6, 120, -25)); }
    if (tlFl > 0.02) { const s = TL.reduce((b, x) => (pulse(t, x.at, 0.13) > pulse(t, b.at, 0.13) ? x : b)); fdir = s.g.clone().add(v3(0, 150, 0)); fpos = s.g.clone().add(v3(0, 40, 0)); }
    sky.userData.u.uFlash.value = 0.35 + fl * 1.2; sky.userData.u.uFlashDir.value.copy(fdir.normalize());
    rain.userData.u.uFlash.value = clamp(fl * 0.6, 0, 0.6);
    lightsHill(strike >= 1 || tlFl > 0.02 ? fl : fl * 0.4, fpos);
    // ---- the cable glows through the strike
    cable.material.emissive.set('#9fb6ff'); cable.material.emissiveIntensity = strike >= 1 ? (replay ? 1.6 : 1.6 * clamp(pulse(t, 15.36, 0.6) + 0.4, 0, 1)) : 0;
    // ---- the phone: low -> charging -> white overload -> crispy
    const crispy = !loop && t >= 17.25 && !replay;
    setScreen(loop ? (ht < 0.45 && ht > -9 ? 'low' : 'charging') : t < 0.45 ? 'low' : t < 15.36 ? 'charging' : crispy ? 'crispy' : 'white');
    if (ht < 0.45 && ht >= -0.05) setScreen('low');
    if (loop && ht < 0.45) setScreen('low');
    scr.material.emissiveIntensity = crispy ? 0.9 : (strike >= 1 ? 2.2 : 1.3);
    body.material.color.copy(crispy ? new THREE.Color('#0c0907') : bodyCol); body.material.roughness = crispy ? 0.95 : 0.3;
    const xr = !loop && t >= 6.5 && t < 8.83;
    xray.visible = xr; body.visible = !xr; scr.visible = !xr;
    xray.children[0].material.opacity = 0.16; cell.material.opacity = 0.85 + 0.1 * Math.sin(t * 8);
    // smoke from the toasted phone (H3), and sparks at the moment of contact
    const sm = crispy && t >= 31.3;
    smoke.forEach((s, i) => {
      if (!sm) { s.visible = false; return; }
      const life = 2.4, a = ((w * 0.45 + i / smoke.length * life) % life) / life, puff = 1 + 2.5 * pulse(t, 32.9, 0.5);
      s.visible = true; s.position.copy(PH).add(v3(Math.sin(i * 2.1 + a * 3) * 0.05 * a, 0.06 + a * 0.6, Math.cos(i * 1.7) * 0.04 * a));
      s.scale.setScalar((0.06 + a * 0.4) * puff); s.material.opacity = 0.42 * Math.sin(a * Math.PI) * (0.8 + 0.4 * pulse(t, 32.9, 0.5));
    });
    const spk = !loop && t >= 15.36 && t < 15.9 ? 1 - (t - 15.36) / 0.54 : crispy && t >= 33.96 && t < 34.35 ? 1 - (t - 33.96) / 0.39 : 0;
    sparks.forEach((s, i) => {
      if (spk <= 0) { s.visible = false; return; }
      const r = mulberry(i * 13 + 5), u = 1 - spk, dir = v3(r() - 0.5, r() * 0.9, r() - 0.5).normalize();
      s.visible = true; s.position.copy(PH).addScaledVector(dir, u * (0.25 + r() * 0.35)).add(v3(0, -u * u * 0.3, 0)); s.scale.setScalar(0.03 * spk + 0.01); s.material.opacity = spk;
    });
    // ---- thunder rings
    const ringK = replay ? ramp(t, 26.03, 26.6) : 0;
    ringMat.opacity = ringK > 0 && ringK < 1 ? 0.55 * (1 - ringK) : 0;
    rings.forEach((r, i) => { r.scale.setScalar(0.5 + ringK * (14 + i * 4)); r.visible = ringMat.opacity > 0.01; });
    // ---- you
    hostHill(t, ht);
    // ---- what the frame must hold
    const hd = headW(), focus = [];
    let fd = cam.position.distanceTo(hd);
    if (loop && ht <= -0.5) { /* whip arriving */ }
    else if (ht < 2.4) { focus.push(['you', hd, host.root], ['phone', PH, stand]); }
    else if (ht < 3.42) focus.push(['you', hd, host.root]);
    else if (!loop && t < 6.4 && t > 4.0) { const m = farBolt.userData.main[Math.floor(farBolt.userData.main.length * 0.5)]; focus.push(['bolt', m, farBolt]); fd = 400; }
    else if (!loop && t > 6.7 && t < 8.7) { focus.push(['phone', PH, stand]); fd = cam.position.distanceTo(PH); }
    else if (!loop && t > 9.5 && t < 12.9) focus.push(['you', hd, host.root]);
    else if (!loop && t > 13.15 && t < 14.42) { const bt = B.clone().add(v3(0, 0.12, 0.05)); focus.push(['boots', bt, host.root]); fd = cam.position.distanceTo(bt); }
    else if (!loop && t > 14.8 && t < 17.2) { focus.push(['rod', rodTip, rod]); fd = cam.position.distanceTo(rodTip); }
    else if (!loop && t > 17.45 && t < 18.0) focus.push(['you', hd, host.root]);
    else if (replay && t > 23.3 && t < 28.8) { const bp = t > 26.6 ? b15 : b13; focus.push(['channel', bp, rodBolt]); fd = cam.position.distanceTo(bp); }
    else if (t > 31.5 && t < 33.25) { focus.push(['phone', PH, stand]); fd = cam.position.distanceTo(PH); }
    else if (t > 33.5 && t < 34.2) focus.push(['you', hd, host.root]);
    else if (t > 34.6 && t < 37.2) focus.push(['you', hd, host.root]);
    else if (t > 37.45 && t < 38.9) { const bt = B.clone().add(v3(0, 0.12, 0.05)); focus.push(['boots', bt, host.root]); fd = cam.position.distanceTo(bt); }
    else if (t > 39.45 && t < 40.2) focus.push(['you', hd, host.root]);
    else if (loop && ht > -0.5) { focus.push(['you', hd, host.root]); }
    if (t > 34.41 && t < 37.27) fd = 12;
    return { focus, fd };
  }

  function updStudio(t, cam) {
    scene.background = new THREE.Color('#08090b'); scene.fog.density = 0; scene.environmentIntensity = 0.25;
    hemi.color.set('#9aa6b8'); hemi.groundColor.set('#111215'); hemi.intensity = 0.25;
    placeDir(key, STp(2, 5, 4), STp(0, 1, 0)); key.color.set('#ffffff'); key.intensity = 0.35;
    placeDir(rim, STp(0, 4, -4), STp(0, 1, 0)); rim.intensity = 0.8; rim.color.set('#9fb4ff');
    warm.intensity = 0; flash.intensity = 0; lampL.intensity = 0;
    const blast = smooth(ramp(t, 20.75, 20.95));
    placeDir(spotA, STp(-1.1, 3.6, 1.6), STp(-1.1, 1.0, 0)); spotA.intensity = 5;
    placeDir(spotB, STp(1.1, 3.6, 1.6), STp(1.1, 1.0, 0)); spotB.intensity = 5 + 6 * blast * (0.7 + 0.3 * Math.sin(t * 40));
    flash.position.copy(STp(1.1, 1.3, 0.4)); flash.intensity = 1.5 * blast * (0.6 + 0.4 * Math.sin(t * 53));
    // trickle: a few slow glowing dots along the thin cable
    for (let i = 0; i < 16; i++) {
      const on = t >= 18.81 ? 1 : 0, u = ((t - 18.0) * 0.07 + i / 16) % 1;
      c1.getPointAt(u, _p).add(O.ST); _p.sub(SG.position);
      _q.compose(_p, new THREE.Quaternion(), _s.setScalar(on * 0.011)); trickle.setMatrixAt(i, _q);
    }
    trickle.instanceMatrix.needsUpdate = true;
    ph1.scr.material.map = t >= 19.73 ? LAB.a42 : LAB.a41;
    // torrent: hundreds of fast dots, a cone from the nozzle onto the phone, splashing off
    const r = mulberry(9);
    for (let i = 0; i < 600; i++) {
      const sp = 1.4 + r() * 1.2, ph = r(), ang = r() * 6.283, rad = r();
      const u = ((t * sp + ph) % 1);
      const splash = r() < 0.35;
      if (blast <= 0) { _q.compose(_p.set(0, -50, 0), new THREE.Quaternion(), _s.setScalar(0.0001)); torrent.setMatrixAt(i, _q); continue; }
      if (!splash) { _p.copy(NOZ).lerp(PHB, u).add(v3(Math.cos(ang) * rad * 0.035 * (0.3 + u), Math.sin(ang) * rad * 0.035 * (0.3 + u), 0)); }
      else { const d = v3(Math.cos(ang), 0.4 + r() * 0.8, Math.sin(ang) * 0.6 + 0.3).normalize(); _p.copy(PHB).addScaledVector(d, u * (0.2 + r() * 0.3)).add(v3(0, -u * u * 0.25, 0)); }
      _q.compose(_p, new THREE.Quaternion(), _s.setScalar((splash ? 0.006 * (1 - u) : 0.009) * blast)); torrent.setMatrixAt(i, _q);
    }
    torrent.instanceMatrix.needsUpdate = true;
    const shk = t >= 21.49 ? 0.004 : 0;
    ph2.g.position.set(PB.x + Math.sin(t * 97) * shk, 1.084 + Math.sin(t * 83) * shk, 0.02); ph2.g.rotation.z = Math.sin(t * 71) * shk * 6;
    ph2.scr.material.map = blast > 0.5 ? LAB.white : LAB.a41;
    // sparks off the overloaded phone from 22.0
    const sp = t >= 22.0 ? 1 : 0;
    sparks.forEach((s, i) => {
      if (!sp) { s.visible = false; return; }
      const rr = mulberry(i * 7 + 1), per = 0.35 + rr() * 0.3, u = ((t - 22.0) / per + rr()) % 1, dir = v3(rr() - 0.5, 0.3 + rr(), rr() - 0.2).normalize();
      s.visible = true; s.position.copy(O.ST).add(PHB).addScaledVector(dir, u * 0.4).add(v3(0, -u * u * 0.4, 0)); s.scale.setScalar(0.018 * (1 - u) + 0.004); s.material.opacity = 1 - u;
    });
    const p1 = O.ST.clone().add(v3(PA.x, 1.09, 0.03)), p2 = O.ST.clone().add(v3(PB.x, 1.09, 0.03));
    const right = t >= 20.3;
    if (t < 18.4 || t > 22.8 || (t > 20.05 && t < 20.5)) return { focus: [], fd: 2 };
    return { focus: [[right ? 'lightning phone' : 'charger phone', right ? p2 : p1, right ? ph2.g : ph1.g]], fd: cam.position.distanceTo(right ? p2 : p1) };
  }

  function updSun(t, cam) {
    scene.background = new THREE.Color('#000000'); scene.fog.density = 0; scene.environmentIntensity = 0.0;
    hemi.intensity = 0; key.intensity = 0; rim.intensity = 0; warm.intensity = 0; flash.intensity = 0; spotA.intensity = spotB.intensity = lampL.intensity = 0;
    sunU.uTime.value = t;
    sunBolt.userData.setAlpha(1);
    const sc = O.SU.clone();
    return { focus: [['sun', sc.clone().add(v3(-15, 10, 55)), sun]], fd: 200 };
  }

  function updPlanet(t, cam) {
    scene.background = new THREE.Color('#000000'); scene.fog.density = 0; scene.environmentIntensity = 0.0;
    hemi.intensity = 0; key.intensity = 0; rim.intensity = 0; warm.intensity = 0; flash.intensity = 0; spotA.intensity = spotB.intensity = lampL.intensity = 0;
    plU.uTime.value = t;
    const on = smooth(ramp(t, 40.8, 41.3));
    FL.forEach((f, i) => { const x = ((t - 40.6) / f.per + f.ph) % 1; const k = x < 0.12 ? Math.exp(-x / 0.03) * (0.6 + 0.4 * Math.sin(x * 160) ** 2) : 0; flashes[i].set(f.d.x, f.d.y, f.d.z, k * on); });
    return { focus: [['planet', O.PL.clone().add(v3(0, 20, 60)), earth]], fd: 300 };
  }

  function updRoom(t, cam) {
    scene.background = new THREE.Color('#000000'); scene.fog.density = 0; scene.environmentIntensity = 0.3;
    hemi.color.set('#ffe6cc'); hemi.groundColor.set('#3a2a20'); hemi.intensity = 0.55;
    placeDir(key, RMp(1.6, 2.6, 1.6), RMp(0.2, 0.6, -1.4)); key.color.set('#ffe2c2'); key.intensity = 0.9;
    const wf = pulse(t, 48.2, 0.1) + 0.6 * pulse(t, 48.38, 0.08);
    placeDir(rim, RMp(0, 2.2, -4), RMp(0.3, 1.0, -1)); rim.color.set('#b8c8ff'); rim.intensity = 0.35 + 3 * wf;
    warm.intensity = 0; flash.intensity = 0; spotA.intensity = spotB.intensity = 0;
    lampL.position.copy(RMp(-1.6, 1.45, -1.75)); lampL.intensity = 4.5;
    outMat.color.setScalar(1 + 3.5 * wf);
    hostRoom(t);
    const hd = headW();
    const plug = t >= 45.9 && t < 47.0, settled = t >= 46.15 && t < 46.7;
    const whip = (t > 45.8 && t < 45.9) || t > 48.48;
    return { focus: plug ? (settled ? [['plug', RPLUG, null]] : []) : whip ? [] : [['you', hd, host.root]], fd: cam.position.distanceTo(plug ? RPLUG : hd) };
  }

  const hideTransient = () => { sunBolt.userData.setAlpha(0); host.root.visible = false; sparks.forEach((s) => { s.visible = false; }); };
  function update(t, camera) {
    const set = setOf(t);
    for (const k in SETS) SETS[k].visible = k === set;
    hideTransient();
    camera.updateMatrixWorld(true);
    const r = set === 'H' ? updHill(t, camera) : set === 'ST' ? updStudio(t, camera) : set === 'SU' ? updSun(t, camera) : set === 'PL' ? updPlanet(t, camera) : updRoom(t, camera);
    HUD = { cam: camera, t };
    return { subjects: [], focus: r.focus, focusDist: r.fd, actors: host.root.visible ? [['you', host.root, { air: AIR(t) }]] : [] };
  }

  // ================================================================ the 2D overlay (tags, the sum, the stopwatch, the thermometers, counters)
  const FONT = (px) => `900 ${px}px Inter`;
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const STY = { fact: ['#14213d', '#ffd23a'], bad: ['#ff3b4e', '#ffffff'], ok: ['#1fbf6a', '#ffffff'] };
  function pillTag(g, W, x, y, text, style, s, { px = 60, sub = null, check = false } = {}) {
    if (s <= 0.002) return;
    const [bg, fg] = STY[style];
    g.save(); g.translate(x, y); g.scale(s, s);
    g.font = FONT(px); let tw = g.measureText(text).width + (check ? px * 1.0 : 0);
    let k = Math.min(1, (W - 140) / tw); g.scale(k, k);
    const h = px * 1.55 + (sub ? px * 0.62 : 0), w = tw + px * 1.1;
    g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 22; g.shadowOffsetY = 9;
    rr(g, -w / 2, -h / 2, w, h, Math.min(h / 2, 44)); g.fillStyle = bg; g.fill();
    g.shadowColor = 'transparent'; g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.stroke();
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = fg;
    let x0 = -tw / 2;
    if (check) {   // a drawn tick (Inter has no check-mark glyph)
      g.save(); g.translate(x0 + px * 0.38, -(sub ? px * 0.31 : 0)); g.lineWidth = px * 0.16; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = fg;
      g.beginPath(); g.moveTo(-px * 0.28, 0); g.lineTo(-px * 0.06, px * 0.22); g.lineTo(px * 0.32, -px * 0.24); g.stroke(); g.restore(); x0 += px * 1.0;
    }
    g.fillText(text, x0, -(sub ? px * 0.31 : 0) + px * 0.04);
    if (sub) { g.font = FONT(Math.round(px * 0.42)); g.textAlign = 'center'; g.globalAlpha = 0.9; g.fillText(sub, 0, px * 0.52); }
    g.restore();
  }
  const TAGS = [
    [5.06, 6.35, '1 BOLT ≈ 1,000,000,000 J', 'ok', { check: true }],
    [7.62, 8.75, 'PHONE BATTERY ≈ 50,000 J', 'fact'],
    [13.6, 14.6, 'MY SAFETY GEAR', 'fact'],
    [17.02, 18.0, 'MAIN SURGE: TENS OF MICROSECONDS', 'bad'],
    [19.19, 20.15, 'NORMAL CHARGER ≈ 20 W', 'fact'],
    [22.43, 23.05, 'LIGHTNING: UP TO ~1,000,000,000,000 W', 'bad', { sub: 'FOR AN INSTANT' }],
    [24.15, 26.4, 'MOST ENERGY NEVER REACHES THE GROUND', 'bad'],
    [27.04, 28.95, 'AIR ≈ 50,000 °F (≈ 28,000 °C)', 'fact'],
    [30.37, 31.22, "5× HOTTER THAN THE SUN'S SURFACE", 'bad'],
    [32.24, 33.12, 'BATTERY: 0%', 'bad'],
    [35.5, 37.2, 'WHERE & WHEN: UNPREDICTABLE', 'bad'],
    [38.7, 40.15, 'RUBBER SOLES: ZERO PROTECTION', 'bad', { sub: 'US NATIONAL WEATHER SERVICE' }],
    [41.92, 43.85, '≈ 40 FLASHES EVERY SECOND', 'ok', { check: true }],
    [44.96, 47.45, 'WHEN THUNDER ROARS, GO INDOORS', 'ok', { sub: 'US NATIONAL WEATHER SERVICE' }],
  ];
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  function panel(g, x, y, w, h) { g.save(); g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 24; g.shadowOffsetY = 10; rr(g, x, y, w, h, 40); g.fillStyle = 'rgba(20,33,61,0.93)'; g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.stroke(); g.restore(); }
  function overlay(g, t, W, H) {
    const Y = H * 0.265;
    // strike + window flashes on screen
    const wf = Math.max(t >= 15.36 && t < 15.44 ? 1 : t >= 15.44 ? Math.exp(-(t - 15.44) / 0.05) * 0.8 : 0);
    if (wf > 0.01 && t < 15.8) { g.fillStyle = `rgba(240,244,255,${wf})`; g.fillRect(0, 0, W, H); }
    if (t < 3.5) {   // safety corner tag
      const a = 1 - smooth(ramp(t, 3.2, 3.5)); g.save(); g.globalAlpha = a; g.font = FONT(30); const tw = g.measureText('CARTOON. NEVER TRY THIS.').width;
      rr(g, 36, 676, tw + 44, 56, 28); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fill(); g.fillStyle = '#ffd23a'; g.textBaseline = 'middle'; g.fillText('CARTOON. NEVER TRY THIS.', 58, 705); g.restore();
    }
    if (t >= J.H2 && t < J.SU) {   // replay badge
      g.save(); g.font = FONT(34); rr(g, 36, 250, 210, 62, 31); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fill(); g.fillStyle = '#ff3b4e'; g.beginPath(); g.arc(70, 281, 12, 0, 7); g.globalAlpha = 0.6 + 0.4 * Math.sin(t * 8); g.fill(); g.globalAlpha = 1; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText('REPLAY', 94, 283); g.restore();
    }
    for (const [t0, t1, text, sty, o] of TAGS) {
      if (t < t0 || t > t1 + 0.2) continue;
      pillTag(g, W, W / 2, Y, text, sty, pop(t, t0) * (1 - smooth(ramp(t, t1, t1 + 0.2))), o || {});
    }
    // the sum: 1,000,000,000 J / 54,000 J = 18,500 charges = 50 years
    if (t >= 8.95 && t < 13.0) {
      const a = smooth(ramp(t, 8.95, 9.15)) * (1 - smooth(ramp(t, 12.8, 13.0)));
      g.save(); g.globalAlpha = a; const x = 90, y = 300, w = W - 180, h = 430; panel(g, x, y, w, h);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#ffffff'; g.font = FONT(64); g.fillText('1,000,000,000 J', W / 2, y + 80);
      if (t >= 9.6) { g.globalAlpha = a * smooth(ramp(t, 9.6, 9.8)); g.fillText('÷ 54,000 J', W / 2, y + 160); g.globalAlpha = a; }
      if (t >= 10.3) { g.fillStyle = '#ffffff'; g.fillRect(x + 80, y + 210, w - 160, 8); }
      if (t >= 10.41) { const n = Math.min(18500, 18500 * smooth(ramp(t, 10.41, 10.95))); g.fillStyle = '#ffd23a'; g.font = FONT(72); g.fillText(`≈ ${fmt(Math.round(n / 100) * 100)} CHARGES`, W / 2, y + 275); }
      if (t >= 11.45) { g.font = FONT(80); g.fillStyle = '#1fbf6a'; const s = pop(t, 11.45, 0.3); g.save(); g.translate(W / 2, y + 365); g.scale(s, s); g.fillText('≈ 50 YEARS!', 0, 0); g.restore(); }
      g.restore();
    }
    // stopwatch in frozen time
    if (t >= 16.0 && t < 17.25) {
      const a = smooth(ramp(t, 16.0, 16.15)) * (1 - smooth(ramp(t, 17.1, 17.25))); const cx = W / 2, cy = 560;
      g.save(); g.globalAlpha = a; panel(g, cx - 260, cy - 190, 520, 380);
      g.strokeStyle = '#ffffff'; g.lineWidth = 12; g.beginPath(); g.arc(cx, cy - 30, 105, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.fillRect(cx - 20, cy - 160, 40, 22);
      const ang = (t - 16.0) * 0.4 - Math.PI / 2; g.lineWidth = 9; g.strokeStyle = '#ffd23a'; g.beginPath(); g.moveTo(cx, cy - 30); g.lineTo(cx + Math.cos(ang) * 88, cy - 30 + Math.sin(ang) * 88); g.stroke();
      g.font = FONT(64); g.fillStyle = '#ffd23a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('0.00003 s', cx, cy + 130); g.restore();
    }
    // thermometers at the Sun: the lightning bar shoots 5x higher
    if (t >= J.SU && t < J.H3) {
      const a = smooth(ramp(t, 29.1, 29.25)) * (1 - smooth(ramp(t, 31.12, 31.28)));
      const base = 1200, unit = 110, b1 = unit * smooth(ramp(t, 29.1, 29.35)), b2 = unit * 5 * smooth(ramp(t, 29.39, 29.85));
      g.save(); g.globalAlpha = a;
      const bar = (x, hgt, c, lab, val) => {
        rr(g, x - 70, base - hgt - 20, 140, hgt + 40, 40); g.fillStyle = 'rgba(0,0,0,0.55)'; g.fill();
        rr(g, x - 50, base - hgt, 100, hgt, 30); g.fillStyle = c; g.fill(); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke();
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = FONT(36); const lw = g.measureText(lab).width + 40; rr(g, x - lw / 2, base + 26, lw, 54, 27); g.fillStyle = 'rgba(0,0,0,0.65)'; g.fill(); g.fillStyle = '#ffffff'; g.fillText(lab, x, base + 54);
        if (hgt > 20) { g.font = FONT(44); g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,0.75)'; g.strokeText(val, x, base - hgt - 52); g.fillStyle = '#ffd23a'; g.fillText(val, x, base - hgt - 52); }
      };
      bar(300, b1, '#ff8a1f', "SUN'S SURFACE", '≈ 10,000 °F'); bar(780, b2, '#a9c4ff', 'LIGHTNING', '≈ 50,000 °F');
      g.restore();
    }
    // time-lapse clock
    if (t >= 34.45 && t < 37.27) {
      const a = smooth(ramp(t, 34.45, 34.6)) * (1 - smooth(ramp(t, 37.1, 37.27))), cx = W - 150, cy = 440;
      g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(20,33,61,0.9)'; g.beginPath(); g.arc(cx, cy, 92, 0, 7); g.fill(); g.lineWidth = 9; g.strokeStyle = '#fff'; g.stroke();
      const hA = (t - 34.41) * 2.2 - Math.PI / 2, mA = (t - 34.41) * 26 - Math.PI / 2; g.lineCap = 'round';
      g.lineWidth = 10; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(hA) * 45, cy + Math.sin(hA) * 45); g.stroke();
      g.strokeStyle = '#ffd23a'; g.lineWidth = 7; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(mA) * 70, cy + Math.sin(mA) * 70); g.stroke(); g.restore();
    }
    // x-ray card on the boots: miles of air vs a centimetre of rubber
    if (t >= 37.9 && t < 38.68) {
      const a = smooth(ramp(t, 37.9, 38.05)) * (1 - smooth(ramp(t, 38.55, 38.68)));
      pillTag(g, W, W / 2, Y, 'RUBBER SOLE ≈ 1 cm', 'fact', a, { sub: 'THE BOLT JUST CROSSED MILES OF AIR' });
    }
    // planet counter
    if (t >= 41.32 && t < J.RM) {
      const a = smooth(ramp(t, 41.32, 41.5)); const n = Math.floor((t - 41.32) * 40);
      g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = FONT(46); g.fillStyle = '#ffffff';
      g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,0.7)'; g.strokeText(`FLASHES SO FAR: ${fmt(n)}`, W / 2, Y + 130); g.fillText(`FLASHES SO FAR: ${fmt(n)}`, W / 2, Y + 130);
      g.restore();
      if (t >= 43.3) pillTag(g, W, W / 2, Y + 230, '≈ 1.3 BILLION A YEAR', 'fact', pop(t, 43.3), { px: 54 });
    }
  }

  scene.updateMatrixWorld(true);
  return {
    scene, camRaw, update, overlay,
    exposure: (t) => { const s = setOf(t); return s === 'SU' ? 0.75 : s === 'PL' ? 1.1 : s === 'RM' ? 1.05 : 1.0; },
    bloom: (t) => { const s = setOf(t); return s === 'SU' ? [1.0, 0.7, 0.6] : s === 'PL' ? [0.9, 0.6, 0.5] : s === 'ST' ? [1.2, 0.6, 0.5] : s === 'RM' ? [1.4, 0.4, 0.5] : [1.6, 0.45 + 0.4 * pulse(t, 15.36, 0.4), 0.45]; },
    post: (t) => {
      const s = setOf(t), rep = t >= J.H2 && t < J.SU;
      const thermal = rep ? smooth(ramp(t, 26.48, 26.68)) * (1 - smooth(ramp(t, 28.85, 29.0))) : 0;
      const warp = rep ? Math.max(smooth(ramp(t, 25.05, 25.2)) * (1 - smooth(ramp(t, 25.5, 25.7))), thermal * 0.35) : 0;
      const glare = rep ? pulse(t, 25.56, 0.12) * 0.9 : 0;
      const ap = s === 'SU' || s === 'PL' ? 0 : s === 'H' && ((t > 3.9 && t < 6.4) || (t > 14.7 && t < 17.25) || rep || (t > 34.41 && t < 37.27)) ? 0.0003 : 0.0012;
      return { thermal, warp, glare, sat: 1.0, aperture: ap };
    },
    vignette: 0.22,
    title: { lines: ['WHAT IF YOU CHARGED', 'YOUR PHONE WITH', 'LIGHTNING?'], hi: ['CHARGED', 'PHONE', 'LIGHTNING?'], hold: 2.0, out: 0.4 },
    cta: { lines: ['WHAT SHOULD I', 'TRY NEXT? 👇'], t0: 47.5, t1: DUR - 0.3 },
    hilite: new Set(['LIGHTNING', 'GENIUS', 'BILLION', 'JOULES', '50,000', '18,000', 'CHARGES', '50', 'YEARS', 'BATTERY', 'RUBBER', 'BOOTS', 'PROBLEM', 'MICROSECONDS', '20', 'WATTS', 'TRILLION', 'HEAT', 'LIGHT', 'THUNDER', 'DEGREES', 'FAHRENHEIT', 'FIVE', "SUN'S", 'ZERO', 'CRISPY', 'APPOINTMENTS', 'PROTECTION', 'OOPS', '40', 'SECOND', 'INDOORS', 'PLUG', 'REVOLUTIONARY', 'STILL']),
  };
}
