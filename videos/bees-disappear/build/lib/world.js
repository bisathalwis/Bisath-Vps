// "What If Every Bee Disappeared?" Episode 10, the third Big-Brain What If? story, in the realistic look.
// The host (the creator's own 3D character, look unchanged) is the confident half-right "big brain" with a DELETE: BEES button.
// Places, joined only by whip smears, a white flash and a dark dip (no hard cuts):
//   O  a golden-hour orchard: the button console, a garden breakfast table, a bee hotel on a post
//   F  a wheat field with a row of corn, a loaf on a fence post
//   K  a market barn: a giant balance scale (grain v fruit), then a shelf of four crates
//   T  the family tree in x-ray blue: hunting wasps at the root, one branch becomes the bees
//   C  a cacao tree (pods grow straight off the trunk) and a tiny midge on a flower
//   G  a grid of hundreds of different bees
// Our own cartoon bees, wasp and midge; no logos, flags or brand colours. Everything is a pure function of t.
//
// time map (events.json: your approved voice, 42.84 s, loops)
//   0.00 O  frame 1: your finger over the red button, bees everywhere; slow-mo press on "bee", the bees pop .. whip 5.20
//   5.20 F  a loaf on a post, the wheat and the corn ............................................ whip 7.98
//   7.98 K  the scale: grain outweighs fruit (60 % by weight); whip 10.48 to the shelf: 3 of 4 crates get a bee;
//           apples, blueberries, almonds shrink; "crash." ......................................... whip 17.50
//  17.50 O  the breakfast table drains to beige; plain toast, fist up ............................. dark 20.80
//  20.80 T  the family tree grows from a hunting wasp; one branch turns into a bee; it grows a salad ... whip 26.43
//  26.43 O  proud at the table; the wasp hovers at your toast: THE reaction ......................... whip 30.45
//  30.45 C  the cacao tree, a pod, a tiny midge on a flower ....................................... white 33.93
//  33.93 G  pull back from one bee to hundreds of kinds ............................................ whip 37.88
//  37.88 O  the bee hotel: a lone mason bee; a male bee, no stinger ................................ whip 40.55
//  40.55 O  back at the button: "Still genius. So tomorrow..." finger over the button; whip 42.50 = frame 1
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, lerp, smooth, smoother, ramp, mulberry, std, mesh, noOcclude, clamp, canvasTex } from './core.js';
import { makeHuman, exprAt, PRESETS } from './human.js';
import { makeLeafyTree, skyDome } from './town.js';
import { fbm } from './real.js';

// ---------------------------------------------------------------- timeline
const J = { F: 5.2, K: 7.98, SH: 10.48, TB: 17.5, T: 20.8, TB2: 26.43, C: 30.45, G: 33.93, H: 37.88, E: 40.55, LP: 42.5 };
const SJ = [
  { t: J.F, kind: 'whip', dir: 0 },               // your face -> the loaf in the field
  { t: J.K, kind: 'whip', dir: 0 },               // the corn -> the scale
  { t: J.SH, kind: 'whip', dir: 0 },              // the scale -> the shelf
  { t: J.TB, kind: 'whip', dir: Math.PI / 2 },    // the crates -> your breakfast
  { t: J.T, kind: 'dark', pre: 0.18, post: 0.25 },// the fist -> the x-ray family tree
  { t: J.TB2, kind: 'whip', dir: 0 },             // the salad -> you at the table
  { t: J.C, kind: 'whip', dir: 0 },               // your face -> the cacao tree
  { t: J.G, kind: 'white', pre: 0.2, post: 0.3 }, // the midge -> one bee of many
  { t: J.H, kind: 'whip', dir: 0 },               // the grid -> the bee hotel
  { t: J.E, kind: 'whip', dir: 0 },               // the male bee -> you at the button
  { t: J.LP, kind: 'whip', dir: 0 },              // "So tomorrow..." -> frame 1 (the loop)
];
export const JOINS = [];
// every visible change, for the pace gate (kit/antigravity/tools/pace_check.py): nothing may stand still for more than 1.5 s
export const BEATS = [
  [0.0, 'frame 1: your finger over the DELETE: BEES button, bees buzzing, title'], [0.7, 'push in on the button'], [1.45, 'slow-mo: the press'], [1.6, 'the first bees pop'],
  [2.1, 'crane back: pops across the orchard'], [2.83, 'smug, the empty orchard'], [3.6, 'slow push to your face'], [4.63, 'snap zoom: Genius.'],
  [5.2, 'whip: a loaf on a fence post'], [5.75, 'rise over the wheat'], [6.32, 'tag: WHEAT · RICE · CORN'], [6.86, 'pan to the corn'], [7.5, 'crane up, wind in the field'],
  [7.98, 'whip: the giant scale'], [8.46, 'the fruit pan swings'], [9.02, 'the grain pan drops + tag 60 %'], [9.99, 'snap in: Easy.'],
  [10.48, 'whip: the shelf of four crates'], [11.19, 'bee icon 1'], [11.54, 'bee icon 2'], [11.78, 'bee icon 3'], [12.42, 'tag: 87 OF 115'], [13.5, 'truck along'],
  [14.98, 'apples shrink'], [15.56, 'blueberries shrink'], [16.22, 'almonds shrink'], [16.83, 'crash: pull back + tag'],
  [17.5, 'whip down onto your breakfast'], [18.1, 'push in on the bowl'], [18.55, 'it all drains to beige'], [19.45, 'plain toast to your mouth'], [19.95, 'fist up'],
  [20.8, 'dark dip: the x-ray family tree, a hunting wasp'], [21.5, 'the trunk grows'], [22.2, 'branches spread'], [23.18, 'one branch becomes a bee + tag'],
  [24.1, 'push to the bee'], [24.9, 'the bee waves'], [25.57, 'a tiny salad pops in + tag'], [26.43, 'whip: you at the table, proud'], [27.22, 'nod'], [28.1, 'a buzz: the wasp flies in'],
  [28.9, 'the wasp stops at your toast, staring at you'], [29.21, 'THE reaction'], [29.6, 'tag: WASPS: NOT DELETED'], [30.45, 'whip: the cacao tree'], [31.37, 'push to a pod'], [32.44, 'macro: a midge on a flower + tag'],
  [33.2, 'the midge hops'], [33.93, 'white flash: one bee'], [34.9, 'pull back: more bees'], [35.49, 'hundreds + tag 20,000+'], [36.6, 'still pulling back'], [37.88, 'whip: the bee hotel'],
  [38.17, 'a mason bee peeks out + tag'], [38.95, 'a male bee flies in'], [39.4, 'x-ray: no stinger + tag'], [40.55, 'whip: you at the button'], [40.93, 'smug + comment prompt'], [41.93, 'finger back over the button'], [42.5, 'whip to frame 1'],
];
const O = { O: v3(0, 0, 0), F: v3(3000, 0, 0), K: v3(-3000, 0, 0), T: v3(0, 0, -6000), C: v3(6000, 0, 0), G: v3(-6000, 0, 0) };
const setOf = (t) => (t < J.F ? 'O' : t < J.K ? 'F' : t < J.TB ? 'K' : t < J.T ? 'O' : t < J.TB2 ? 'T' : t < J.C ? 'O' : t < J.G ? 'C' : t < J.H ? 'G' : 'O');
const D2R = Math.PI / 180;
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
// the world clock: slow-mo through the press
const RATES = [[-99, 1], [1.45, 0.3], [2.55, 1]];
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
const PRESS = 1.5;                               // the click (scene time)
const PRESS_W = 1.45 + (PRESS - 1.45) * 0.3;     // ... in world time

// ---------------------------------------------------------------- places in the orchard
const PD = v3(0, 0, 0);                          // the button console
const HB = v3(0, 0, 0.5), YB = Math.PI;          // you at the console, facing it
const BTN = v3(0, 0.95, 0.07);                   // the top of the red button (unpressed)
const TB = v3(3.4, 0, -0.3);                     // the breakfast table
const HT = v3(3.4, 0, 0.3), YT = Math.PI;       // you at the table
const TOP = 0.74;                                // table height
const HO = v3(-5.5, 0, -2.5);                    // the bee hotel post

// ---------------------------------------------------------------- textures
const softTex = (inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.35)') => canvasTex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, inner); gr.addColorStop(0.35, mid); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
const stripeTex = (a = '#ffffff', b = '#151110', n = 3, fuzz = true) => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = a; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { const y0 = h * (0.2 + i * 0.6 / n); g.fillStyle = b; g.fillRect(0, y0, w, h * 0.32 / n * 1.4); }
  g.fillStyle = b; g.fillRect(0, h * 0.9, w, h * 0.1);
  if (fuzz) { const r = mulberry(5); for (let i = 0; i < 9000; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.10)'; g.fillRect(r() * w, r() * h, 1, 3); } }
});
const wingTex = () => canvasTex(128, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(235,245,255,0.55)'; g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.45, h * 0.48, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(80,90,110,0.55)'; g.lineWidth = 3; g.stroke(); g.lineWidth = 1.5; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(w / 2, h * 0.95); g.lineTo(w * (0.2 + i * 0.2), h * 0.12); g.stroke(); } });
const eyeTex = () => canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#0c0a0a'; g.beginPath(); g.arc(w * 0.5, h * 0.62, w * 0.3, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(w * 0.42, h * 0.52, w * 0.09, 0, 7); g.fill(); });
function labelTex(text, { w = 1024, h = 256, bg = '#14213d', fg = '#ffd23a', px = 150, sub = null } = {}) {
  return canvasTex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 14; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = fg; g.font = `900 ${px}px Inter`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + (sub ? -24 : 8)); if (sub) { g.font = `900 ${Math.round(px * 0.36)}px Inter`; g.fillText(sub, w / 2, h * 0.78); } });
}
const beeIconTex = () => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.46, 0, 7); g.fill(); g.lineWidth = 14; g.strokeStyle = '#ffffff'; g.stroke();
  g.save(); g.translate(w / 2, h / 2 + 8); g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(-34, -46, 30, 44, -0.5, 0, 7); g.ellipse(34, -46, 30, 44, 0.5, 0, 7); g.fill();
  g.fillStyle = '#f5b800'; g.beginPath(); g.ellipse(0, 6, 62, 48, 0, 0, 7); g.fill(); g.fillStyle = '#1b1410'; for (const x of [-22, 14]) g.fillRect(x, -40, 18, 92); g.beginPath(); g.arc(70, 4, 24, 0, 7); g.fill(); g.restore();
});
const grainTex = (seed) => { const r = mulberry(seed); return canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#d8b25e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = r() > 0.5 ? `rgba(240,205,120,${0.6 * r()})` : `rgba(150,100,40,${0.5 * r()})`; g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 3, 1.5 + r() * 1.5, r() * 3, 0, 7); g.fill(); } }); };
const woodT = (seed, base = '#8a5e3a') => { const r = mulberry(seed); return canvasTex(512, 512, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { g.strokeStyle = `rgba(${r() > 0.5 ? '60,35,20' : '200,150,100'},${0.15 * r()})`; g.lineWidth = 1 + r() * 3; g.beginPath(); const y = r() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 20, w * 0.7, y + (r() - 0.5) * 20, w, y + (r() - 0.5) * 10); g.stroke(); } }); };

// ---------------------------------------------------------------- our own cartoon insects (1 unit = body length L)
function makeBee(L = 0.05, { body = '#f5b800', band = '#1b1410', thorax = '#d99a1c', head = '#1b1410', sting = true, eye = true } = {}) {
  const root = new THREE.Group(), g = new THREE.Group(); root.add(g);
  const fuzz = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 });
  const ab = new THREE.Mesh(new THREE.SphereGeometry(0.5, 28, 20).rotateX(Math.PI / 2).scale(0.82 * L, 0.74 * L, 0.98 * L), new THREE.MeshStandardMaterial({ map: stripeTex('#ffffff', band, 2), color: body, roughness: 0.9 }));
  ab.position.set(0, 0, -0.32 * L); ab.castShadow = true; g.add(ab);
  const th = new THREE.Mesh(new THREE.SphereGeometry(0.33 * L, 22, 16), fuzz(thorax)); th.position.set(0, 0.03 * L, 0.18 * L); th.castShadow = true; g.add(th);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.27 * L, 22, 16), fuzz(head)); hd.position.set(0, 0.02 * L, 0.48 * L); hd.castShadow = true; g.add(hd);
  if (eye) { const em = new THREE.MeshStandardMaterial({ map: eyeTex(), roughness: 0.25 }); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.11 * L, 16, 12), em); e.position.set(s * 0.12 * L, 0.08 * L, 0.66 * L); e.rotation.y = s * 0.25; g.add(e); } }
  const am = std(head, { roughness: 0.6 });
  for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.012 * L, 0.012 * L, 0.36 * L, 6), am); a.position.set(s * 0.1 * L, 0.3 * L, 0.62 * L); a.rotation.set(0.6, 0, -s * 0.45); g.add(a); const b = new THREE.Mesh(new THREE.SphereGeometry(0.035 * L, 8, 6), am); b.position.set(s * 0.17 * L, 0.45 * L, 0.72 * L); g.add(b); }
  if (sting) { const st = new THREE.Mesh(new THREE.ConeGeometry(0.05 * L, 0.16 * L, 8).rotateX(-Math.PI / 2), std('#1b1410')); st.position.set(0, -0.02 * L, -0.85 * L); g.add(st); }
  const wm = new THREE.MeshStandardMaterial({ map: wingTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.2, opacity: 0.9 });
  const wings = [-1, 1].map((s) => { const piv = new THREE.Group(); piv.position.set(s * 0.12 * L, 0.3 * L, 0.18 * L); const w = new THREE.Mesh(new THREE.PlaneGeometry(0.42 * L, 0.7 * L).rotateX(-Math.PI / 2).translate(s * 0.2 * L, 0, -0.22 * L), wm); piv.add(w); g.add(piv); return { piv, s }; });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * L, 0.01 * L, 0.32 * L, 5), am); lg.position.set(s * 0.18 * L, -0.24 * L, (0.3 - i * 0.14) * L); lg.rotation.set(0.3 - i * 0.25, 0, s * 0.5); g.add(lg); }
  const flap = (w, k = 1) => { for (const { piv, s } of wings) piv.rotation.z = s * (0.25 + 0.55 * k * (0.5 + 0.5 * Math.sin(w * 140))); };
  return { root, g, flap, ab, hd };
}
function makeWasp(L = 0.06) {
  const root = new THREE.Group(), g = new THREE.Group(); root.add(g);
  const yel = '#ffd000', blk = '#14110f';
  const ab = new THREE.Mesh(new THREE.SphereGeometry(0.5, 28, 20).rotateX(Math.PI / 2).scale(0.55 * L, 0.52 * L, 1.0 * L), new THREE.MeshPhysicalMaterial({ map: stripeTex('#ffffff', blk, 3, false), color: yel, roughness: 0.3, clearcoat: 0.8 }));
  ab.position.set(0, -0.04 * L, -0.5 * L); ab.castShadow = true; g.add(ab);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.2 * L, 0.32 * L, 14).rotateX(-Math.PI / 2), std(blk, { roughness: 0.35 })); tail.position.set(0, -0.04 * L, -1.08 * L); g.add(tail);
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * L, 0.05 * L, 0.16 * L, 8).rotateX(Math.PI / 2), std(blk)); waist.position.set(0, 0, -0.02 * L); g.add(waist);
  const th = new THREE.Mesh(new THREE.SphereGeometry(0.24 * L, 20, 14), new THREE.MeshPhysicalMaterial({ color: blk, roughness: 0.3, clearcoat: 0.8 })); th.position.set(0, 0.02 * L, 0.16 * L); th.castShadow = true; g.add(th);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.22 * L, 20, 14), new THREE.MeshPhysicalMaterial({ color: yel, roughness: 0.3, clearcoat: 0.8 })); hd.position.set(0, 0.02 * L, 0.44 * L); g.add(hd);
  const em = new THREE.MeshStandardMaterial({ map: eyeTex(), roughness: 0.25 });
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.09 * L, 16, 12), em); e.position.set(s * 0.1 * L, 0.06 * L, 0.6 * L); e.rotation.y = s * 0.25; g.add(e);
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.13 * L, 0.03 * L, 0.03 * L), std(blk)); br.position.set(s * 0.1 * L, 0.16 * L, 0.62 * L); br.rotation.z = s * 0.45; g.add(br);   // grumpy brows
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.012 * L, 0.012 * L, 0.42 * L, 6), std(blk)); a.position.set(s * 0.08 * L, 0.3 * L, 0.62 * L); a.rotation.set(0.7, 0, -s * 0.35); g.add(a);
    for (let i = 0; i < 3; i++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.012 * L, 0.009 * L, 0.4 * L, 5), std(yel)); lg.position.set(s * 0.16 * L, -0.2 * L, (0.24 - i * 0.12) * L); lg.rotation.set(0.25 - i * 0.25, 0, s * 0.55); g.add(lg); }
  }
  const wm = new THREE.MeshStandardMaterial({ map: wingTex(), color: '#c9b98a', transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.2, opacity: 0.85 });
  const wings = [-1, 1].map((s) => { const piv = new THREE.Group(); piv.position.set(s * 0.1 * L, 0.2 * L, 0.16 * L); const w = new THREE.Mesh(new THREE.PlaneGeometry(0.26 * L, 0.8 * L).rotateX(-Math.PI / 2).translate(s * 0.12 * L, 0, -0.32 * L), wm); piv.add(w); g.add(piv); return { piv, s }; });
  const flap = (w, k = 1) => { for (const { piv, s } of wings) piv.rotation.z = s * (0.15 + 0.6 * k * (0.5 + 0.5 * Math.sin(w * 160))); };
  return { root, g, flap };
}
function makeMidge(L = 0.03) {
  const root = new THREE.Group(), g = new THREE.Group(); root.add(g);
  const c = std('#2a2624', { roughness: 0.6 });
  const ab = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 12).rotateX(Math.PI / 2).scale(0.32 * L, 0.3 * L, 1.0 * L), c); ab.position.z = -0.35 * L; g.add(ab);
  const th = new THREE.Mesh(new THREE.SphereGeometry(0.2 * L, 16, 12), c); th.position.z = 0.12 * L; g.add(th);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.14 * L, 14, 10), std('#2e2a28')); hd.position.z = 0.34 * L; g.add(hd);
  const em = new THREE.MeshStandardMaterial({ map: eyeTex(), roughness: 0.25 });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.07 * L, 12, 10), em); e.position.set(s * 0.07 * L, 0.04 * L, 0.44 * L); g.add(e);
    for (let i = 0; i < 3; i++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.008 * L, 0.006 * L, 0.7 * L, 4), c); lg.position.set(s * 0.22 * L, -0.25 * L, (0.2 - i * 0.12) * L); lg.rotation.set(0.2 - i * 0.2, 0, s * 0.9); g.add(lg); }
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.01 * L, 0.01 * L, 0.4 * L, 4), c); a.position.set(s * 0.06 * L, 0.18 * L, 0.48 * L); a.rotation.set(0.9, 0, -s * 0.4); g.add(a); }
  const wm = new THREE.MeshStandardMaterial({ map: wingTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.2, opacity: 0.8 });
  const wings = [-1, 1].map((s) => { const piv = new THREE.Group(); piv.position.set(s * 0.06 * L, 0.15 * L, 0.12 * L); const w = new THREE.Mesh(new THREE.PlaneGeometry(0.4 * L, 0.75 * L).rotateX(-Math.PI / 2).translate(s * 0.2 * L, 0, -0.25 * L), wm); piv.add(w); g.add(piv); return { piv, s }; });
  const flap = (w, k = 1) => { for (const { piv, s } of wings) piv.rotation.z = s * (0.2 + 0.5 * k * (0.5 + 0.5 * Math.sin(w * 180))); };
  return { root, g, flap };
}

// =====================================================================================================================
export function buildWorld(renderer, EVENTS, LINES) {
  const DUR = EVENTS.scene_end;
  JOINS.length = 0; JOINS.push(...SJ);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#e9d2a8', 0.012);
  const SETS = {};
  const mk = (k) => { const g = new THREE.Group(); g.position.copy(O[k]); scene.add(g); SETS[k] = g; return g; };

  // ---------------------------------------------------------------- sky + lights
  const SUN = v3(-0.7, 0.34, -0.5).normalize();
  const sky = skyDome('#5d93cf', '#f0c08a', '#ffe0a8', SUN); sky.material.fog = false; noOcclude(sky); scene.add(sky); sky.frustumCulled = false;
  { const pm = new THREE.PMREMGenerator(renderer); const es = new THREE.Scene(); es.add(new THREE.Mesh(sky.geometry, sky.material)); const gnd = new THREE.Mesh(new THREE.CircleGeometry(800, 32), new THREE.MeshBasicMaterial({ color: '#6a7046' })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -5; es.add(gnd); scene.environment = pm.fromScene(es, 0.02, 0.1, 3000).texture; pm.dispose(); }
  const hemi = new THREE.HemisphereLight('#b4cbe8', '#6a5a38', 0.6); scene.add(hemi);
  const key = new THREE.DirectionalLight('#ffd09a', 3.1); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.015; key.shadow.radius = 2;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#a9c2ee', 0.55); scene.add(fill, fill.target);
  const glowL = new THREE.PointLight('#7fd7ff', 0, 0, 1.6); scene.add(glowL);
  const placeDir = (L, pos, tgt) => { L.position.copy(pos); L.target.position.copy(tgt); L.target.updateMatrixWorld(); };
  const sunAt = (tgt, ext = 4, kI = 3.1) => {
    placeDir(key, tgt.clone().addScaledVector(SUN, 40), tgt); key.intensity = kI; key.color.set('#ffd09a');
    Object.assign(key.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 90 }); key.shadow.camera.updateProjectionMatrix();
    placeDir(fill, tgt.clone().add(v3(8, 6, 10)), tgt);
  };
  const lawnTex = (seed, c = '#5a7a2c') => { const t = canvasTex(512, 512, (g, w, h) => { const r = mulberry(seed); g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 40000; i++) { g.fillStyle = `rgba(${70 + r() * 60},${100 + r() * 60},${30 + r() * 30},0.5)`; g.fillRect(r() * w, r() * h, 1, 3); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const grassField = (parent, n, area, seed, avoid = () => false) => {
    const blade = new THREE.PlaneGeometry(0.01, 0.12, 1, 3); blade.translate(0, 0.06, 0);
    const bp = blade.attributes.position; for (let i = 0; i < bp.count; i++) { const y = bp.getY(i) / 0.12; bp.setX(i, bp.getX(i) * (1 - y * 0.9)); bp.setZ(i, 0.02 * y * y); }
    blade.computeVertexNormals();
    const im = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, side: THREE.DoubleSide }), n);
    const r = mulberry(seed), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(); let k = 0;
    for (let i = 0; i < n * 3 && k < n; i++) {
      const x = area[0] + r() * (area[1] - area[0]), z = area[2] + r() * (area[3] - area[2]); if (avoid(x, z)) continue;
      const pa = fbm(x * 0.6, z * 0.6, 3, seed);
      e.set((r() - 0.5) * 0.5, r() * 6.283, (r() - 0.5) * 0.5); q.setFromEuler(e);
      m4.compose(v3(x, 0, z), q, v3(1 + r() * 0.8, 0.6 + r() * 0.9 + pa * 0.5, 1)); im.setMatrixAt(k, m4);
      c.setHSL(0.2 + r() * 0.07, 0.45 + r() * 0.15, 0.2 + r() * 0.1 + pa * 0.06); im.setColorAt(k, c); k++;
    }
    im.count = k; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.receiveShadow = true; im.frustumCulled = false; im.userData.noOcclude = true; parent.add(im); return im;
  };
  const sparkTex = softTex('rgba(255,255,255,1)', 'rgba(255,240,180,0.4)');
  const sparks = Array.from({ length: 160 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color: new THREE.Color(1.6, 1.35, 0.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); noOcclude(s); s.userData.noDepth = true; s.visible = false; scene.add(s); return s; });

  // ================================================================ O: the orchard
  const OG = mk('O');
  const lt = lawnTex(12); lt.repeat.set(30, 30);
  const lawn = mesh(OG, new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), std(0xffffff, { map: lt, roughness: 0.95 }), [0, 0, 0], { cast: false }); lawn.userData.ground = true; lawn.name = 'lawn';
  grassField(OG, 70000, [-9, 9, -7, 4], 31, (x, z) => (Math.hypot(x - PD.x, z - PD.z - 0.25) < 0.75) || (Math.hypot(x - TB.x, z - TB.z - 0.2) < 0.85) || Math.hypot(x - HO.x, z - HO.z) < 0.35);
  // apple trees in rows, blossom and apples
  const TREES = [];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) { const x = -12 + i * 4.8 + (row % 2) * 2.4, z = -5 - row * 4.2; if (Math.abs(x) < 1.5 && row === 0) continue; TREES.push([x, z]); }
  TREES.push([4.2, 3.6], [-3.6, 3.2], [8.8, 1.4]);
  const blossomIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), TREES.length * 160);
  const appleIM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, clearcoat: 0.6 }), TREES.length * 40);
  { const r = mulberry(70), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); let kb = 0, ka = 0;
    TREES.forEach(([x, z], i) => { const s = 0.62 + r() * 0.12; const tr = makeLeafyTree(mulberry(80 + i), s, ['#4a7a30', '#557f36', '#3f6e2a'][i % 3]); tr.position.set(x, 0, z); OG.add(tr);
      for (let k = 0; k < 160; k++) { const v = v3(r() - 0.5, r() - 0.3, r() - 0.5).normalize(); const p = v3(x, (4.4) * s, z).addScaledVector(v, (1.55 + r() * 0.3) * s); const sc = 0.04 + r() * 0.03; m4.compose(p, q, v3(sc, sc, sc)); blossomIM.setMatrixAt(kb, m4); blossomIM.setColorAt(kb++, c.setHSL(0.95, 0.6, 0.86 + r() * 0.1)); }
      for (let k = 0; k < 40; k++) { const v = v3(r() - 0.5, r() - 0.6, r() - 0.5).normalize(); const p = v3(x, 4.2 * s, z).addScaledVector(v, (1.5 + r() * 0.2) * s); const sc = 0.07 + r() * 0.02; m4.compose(p, q, v3(sc, sc * 0.92, sc)); appleIM.setMatrixAt(ka, m4); appleIM.setColorAt(ka++, c.setHSL(0.0 + r() * 0.04, 0.8, 0.42 + r() * 0.08)); } });
    blossomIM.count = kb; appleIM.count = ka; blossomIM.castShadow = appleIM.castShadow = true; blossomIM.userData.noOcclude = appleIM.userData.noOcclude = true; OG.add(blossomIM, appleIM); }
  // wildflowers around the console
  { const n = 900, r = mulberry(91), im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); let k = 0;
    for (let i = 0; i < n * 2 && k < n; i++) { const x = -7 + r() * 14, z = -6 + r() * 9; if (Math.hypot(x - PD.x, z - PD.z - 0.25) < 0.9 || Math.hypot(x - TB.x, z - TB.z - 0.2) < 1.0) continue; const s = 0.012 + r() * 0.01; m4.compose(v3(x, 0.09 + r() * 0.05, z), q, v3(s, s * 0.6, s)); im.setMatrixAt(k, m4); im.setColorAt(k++, c.set(['#ffffff', '#ffe066', '#c9a0ff', '#ff9fb4'][Math.floor(r() * 4)])); }
    im.count = k; im.userData.noOcclude = true; OG.add(im); }
  // the console: cream body, teal top, a big red dome button, the label on the front
  const con = new THREE.Group(); con.position.copy(PD); OG.add(con);
  mesh(con, new RoundedBoxGeometry(0.56, 0.9, 0.42, 4, 0.04), std('#efe6d2', { roughness: 0.55 }), [0, 0.45, 0]).name = 'console';
  mesh(con, new RoundedBoxGeometry(0.62, 0.05, 0.48, 3, 0.02), std('#2a8f86', { roughness: 0.45 }), [0, 0.915, 0]).name = 'console top';
  mesh(con, new THREE.CylinderGeometry(0.11, 0.115, 0.03, 40), std('#2b2b30', { roughness: 0.4, metalness: 0.3 }), [BTN.x, 0.955, BTN.z]);
  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.085, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1), new THREE.MeshPhysicalMaterial({ color: '#e5202e', roughness: 0.25, clearcoat: 1, emissive: '#5a0006', emissiveIntensity: 0.4 }));
  btn.position.set(BTN.x, 0.97, BTN.z); btn.castShadow = true; btn.name = 'red button'; con.add(btn);
  const lab = mesh(con, new THREE.PlaneGeometry(0.46, 0.115), new THREE.MeshStandardMaterial({ map: labelTex('DELETE: BEES', { px: 140 }), roughness: 0.5 }), [0, 0.7, -0.2105], { cast: false }); lab.rotation.y = Math.PI; noOcclude(lab);
  const lab2 = mesh(con, new THREE.PlaneGeometry(0.3, 0.075), new THREE.MeshStandardMaterial({ map: labelTex('DELETE: BEES', { px: 140 }), roughness: 0.5 }), [0, 0.9415, -0.13], { cast: false }); lab2.rotation.set(-Math.PI / 2, 0, Math.PI); noOcclude(lab2);
  // the breakfast table (a round garden table) and breakfast
  const tbl = new THREE.Group(); tbl.position.copy(TB); OG.add(tbl);
  const tw = std('#f4efe6', { roughness: 0.5 });
  mesh(tbl, new THREE.CylinderGeometry(0.44, 0.44, 0.035, 48), tw, [0, TOP - 0.0175, 0]).name = 'table top';
  mesh(tbl, new THREE.CylinderGeometry(0.035, 0.05, TOP - 0.035, 16), tw, [0, (TOP - 0.035) / 2, 0]);
  mesh(tbl, new THREE.CylinderGeometry(0.22, 0.24, 0.02, 32), tw, [0, 0.01, 0]);
  const plateM = std('#ffffff', { roughness: 0.3 });
  const plate = (x, z, r = 0.11) => mesh(tbl, new THREE.CylinderGeometry(r, r * 0.8, 0.014, 32), plateM, [x, TOP + 0.007, z]);
  plate(0.02, 0.2); plate(-0.2, -0.06, 0.1);
  const DRAIN = [];   // [material, colour] pairs that drain to beige
  const BEIGE = new THREE.Color('#d9c8a4');
  const dmat = (c, o = {}) => { const m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.4, clearcoat: 0.4, ...o }); DRAIN.push([m, new THREE.Color(c)]); return m; };
  // fruit bowl
  mesh(tbl, new THREE.SphereGeometry(0.13, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.55, 1), std('#d9eef0', { roughness: 0.3, side: THREE.DoubleSide }), [0.16, TOP + 0.075, -0.16]);
  { const r = mulberry(4); const am = dmat('#d42a2a'), bm = dmat('#3b4fbf'), om = dmat('#ff9a1f'), gm = dmat('#7ac943');
    const pts = [[0.05, -0.17, am, 0.04], [0.13, -0.23, am, 0.04], [0.22, -0.12, om, 0.042], [0.16, -0.08, gm, 0.035], [0.25, -0.2, am, 0.038]];
    for (const [x, z, m, s] of pts) mesh(tbl, new THREE.SphereGeometry(s, 18, 12), m, [x, TOP + 0.08, z]);
    for (let i = 0; i < 14; i++) mesh(tbl, new THREE.SphereGeometry(0.011, 10, 8), bm, [0.1 + r() * 0.14, TOP + 0.1 + r() * 0.03, -0.2 + r() * 0.1]); }
  // jam jar and a smoothie
  mesh(tbl, new THREE.CylinderGeometry(0.035, 0.035, 0.07, 20), dmat('#b0123a', { transmission: 0 }), [-0.22, TOP + 0.035, 0.12]);
  mesh(tbl, new THREE.CylinderGeometry(0.037, 0.037, 0.014, 20), std('#e8e0d0'), [-0.22, TOP + 0.077, 0.12]);
  mesh(tbl, new THREE.CylinderGeometry(0.035, 0.028, 0.13, 20), dmat('#ff6fa0'), [-0.27, TOP + 0.065, -0.12]);
  mesh(tbl, new THREE.CylinderGeometry(0.004, 0.004, 0.12, 6), std('#ffffff'), [-0.26, TOP + 0.15, -0.12]).rotation.z = 0.25;
  // the toast: one slice on the plate (until you pick it up)
  const toastGeo = new RoundedBoxGeometry(0.1, 0.11, 0.014, 3, 0.006);
  const toastMat = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#c98a3e'; g.fillRect(0, 0, w, h); g.fillStyle = '#efd39a'; g.fillRect(10, 10, w - 20, h - 20); const r = mulberry(2); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(150,90,30,${0.3 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); } }), roughness: 0.9 });
  const plateToast = mesh(tbl, toastGeo, toastMat, [0.02, TOP + 0.022, 0.2]); plateToast.rotation.x = -Math.PI / 2; plateToast.name = 'toast';
  // the bee hotel on a post (a wooden block with nesting tubes)
  const hotel = new THREE.Group(); hotel.position.copy(HO); OG.add(hotel);
  mesh(hotel, new THREE.BoxGeometry(0.07, 1.1, 0.07), std('#7a5434', { roughness: 0.9 }), [0, 0.55, 0]);
  mesh(hotel, new RoundedBoxGeometry(0.34, 0.26, 0.16, 3, 0.012), new THREE.MeshStandardMaterial({ map: woodT(3, '#a87a4c'), roughness: 0.85 }), [0, 1.23, 0]).name = 'bee hotel';
  mesh(hotel, new THREE.BoxGeometry(0.4, 0.025, 0.22), std('#6a4a2c'), [0, 1.375, 0]).rotation.z = 0.0;
  const HOLES = [];
  { const r = mulberry(6); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = -0.12 + i * 0.08 + (j % 2) * 0.02, y = 1.16 + j * 0.065; HOLES.push(v3(x, y, 0.081)); mesh(hotel, new THREE.CircleGeometry(0.017 + r() * 0.004, 20), std('#1a120c', { roughness: 1 }), [x, y, 0.0805], { cast: false }); } }
  // orchard bees: they buzz around until the press, then pop one by one (slow-mo)
  const OBEES = []; { const r = mulberry(17); for (let i = 0; i < 26; i++) { const b = makeBee(0.05 + r() * 0.012); OG.add(b.root);
    const near = i < 9; const c = near ? v3((r() - 0.5) * 1.6, 1.05 + r() * 0.7, -0.6 + r() * 1.3) : v3((r() - 0.5) * 14, 1.0 + r() * 2.5, -9 + r() * 7);
    OBEES.push({ b, c, ax: 0.15 + r() * (near ? 0.35 : 1.0), ay: 0.06 + r() * 0.15, f: 0.6 + r() * 0.8, ph: r() * 6.28, pop: PRESS_W + 0.02 + (near ? i * 0.035 : 0.12 + r() * 0.15) }); } }
  // the mason bee and the male bee at the hotel
  const MASON = makeBee(0.045, { body: '#2b4ea8', band: '#16224d', thorax: '#24357a', head: '#121a36' }); OG.add(MASON.root);
  const MALE = makeBee(0.05, { sting: false }); OG.add(MALE.root);
  // the wasp (it is still here)
  const WASP = makeWasp(0.075); OG.add(WASP.root);
  // your toast, held: a child of your right hand (so it moves with you)
  const handToast = new THREE.Mesh(toastGeo, toastMat); handToast.name = 'toast (held)';

  // ================================================================ F: the wheat field, a row of corn
  const FG = mk('F');
  const ft = lawnTex(22, '#7a7030'); ft.repeat.set(40, 40);
  const fgr = mesh(FG, new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), std(0xffffff, { map: ft, roughness: 1 }), [0, 0, 0], { cast: false }); fgr.userData.ground = true;
  const WHEAT = (() => { const stem = new THREE.CylinderGeometry(0.004, 0.006, 1.0, 4).translate(0, 0.5, 0); const ear = new THREE.SphereGeometry(1, 8, 6).scale(0.018, 0.075, 0.018).translate(0, 1.06, 0);
    const n = 9000, ims = new THREE.InstancedMesh(stem, std('#c9a24a', { roughness: 0.8 }), n), ime = new THREE.InstancedMesh(ear, new THREE.MeshStandardMaterial({ map: grainTex(3), roughness: 0.7 }), n);
    const r = mulberry(5), base = []; for (let i = 0; i < n; i++) { const x = -12 + r() * 13.5, z = -16 + r() * 15.2; base.push([x, z, 0.75 + r() * 0.35, r() * 6.28]); }
    ims.userData.noOcclude = ime.userData.noOcclude = true; ims.castShadow = ime.castShadow = true; ims.frustumCulled = ime.frustumCulled = false; FG.add(ims, ime); return { ims, ime, base }; })();
  const CORN = []; { const r = mulberry(8); for (let i = 0; i < 70; i++) { const x = 2.4 + (i % 7) * 0.75 + r() * 0.15, z = -1.6 - Math.floor(i / 7) * 0.9 + r() * 0.2; const g = new THREE.Group(); g.position.set(x, 0, z); FG.add(g);
    mesh(g, new THREE.CylinderGeometry(0.018, 0.028, 2.0, 6), std('#5f8a2e', { roughness: 0.7 }), [0, 1.0, 0]);
    for (let k = 0; k < 6; k++) { const lf = mesh(g, new THREE.PlaneGeometry(0.09, 0.9).translate(0, 0.45, 0), std('#6b9a34', { roughness: 0.6, side: THREE.DoubleSide }), [0, 0.35 + k * 0.25, 0], { cast: false }); lf.rotation.set(0.9 + r() * 0.3, k * 2.4, 0); }
    mesh(g, new THREE.CylinderGeometry(0.035, 0.03, 0.2, 10), std('#e8c64a', { roughness: 0.6 }), [0.05, 1.15, 0]).rotation.z = -0.35;
    mesh(g, new THREE.ConeGeometry(0.008, 0.3, 4), std('#c9a46a'), [0, 2.1, 0]); CORN.push(g); } }
  // the fence post and the loaf
  mesh(FG, new THREE.CylinderGeometry(0.07, 0.08, 1.0, 10), new THREE.MeshStandardMaterial({ map: woodT(9), roughness: 0.9 }), [0, 0.5, 0]).name = 'post';
  mesh(FG, new THREE.BoxGeometry(2.4, 0.07, 0.04), new THREE.MeshStandardMaterial({ map: woodT(10), roughness: 0.9 }), [0.9, 0.82, 0]);
  mesh(FG, new THREE.CylinderGeometry(0.15, 0.15, 0.03, 24), new THREE.MeshStandardMaterial({ map: woodT(11, '#b0804e'), roughness: 0.8 }), [0, 1.015, 0]);
  { const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 32, 20).scale(1.35, 0.72, 0.9), new THREE.MeshStandardMaterial({ color: '#c47a2c', roughness: 0.65 })); loaf.position.set(0, 1.03 + 0.072, 0); loaf.castShadow = true; FG.add(loaf);
    for (let i = 0; i < 3; i++) mesh(FG, new THREE.BoxGeometry(0.012, 0.01, 0.12), std('#f2d39a'), [-0.06 + i * 0.06, 1.03 + 0.142, 0]).rotation.y = 0.5; }
  [[-14, -22], [-4, -24], [8, -26], [16, -20], [-20, -12]].forEach(([x, z], i) => { const tr = makeLeafyTree(mulberry(140 + i), 0.9, '#4a7a30'); tr.position.set(x, 0, z); FG.add(tr); });

  // ================================================================ K: the market barn: a giant balance scale, then the shelf
  const KG = mk('K');
  const kfl = mesh(KG, new THREE.PlaneGeometry(40, 30).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: (() => { const t = woodT(21, '#9a6a40'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 8); return t; })(), roughness: 0.8 }), [5, 0, 0], { cast: false }); kfl.userData.ground = true;
  mesh(KG, new THREE.PlaneGeometry(40, 8), new THREE.MeshStandardMaterial({ map: (() => { const t = woodT(22, '#c99a64'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 2); return t; })(), roughness: 0.85 }), [5, 4, -2.2], { cast: false });
  // the scale
  const SC0 = new THREE.Group(); KG.add(SC0);
  const brass = std('#c9a24a', { metalness: 0.9, roughness: 0.28 });
  mesh(SC0, new THREE.CylinderGeometry(0.35, 0.42, 0.08, 32), brass, [0, 0.04, 0]);
  mesh(SC0, new THREE.CylinderGeometry(0.045, 0.06, 1.7, 16), brass, [0, 0.89, 0]).name = 'scale post';
  const beam = new THREE.Group(); beam.position.set(0, 1.75, 0); SC0.add(beam);
  mesh(beam, new THREE.BoxGeometry(1.7, 0.06, 0.07), brass, [0, 0, 0]);
  mesh(beam, new THREE.ConeGeometry(0.05, 0.22, 12), brass, [0, 0.12, 0]);
  const PANS = [-1, 1].map((s) => { const g = new THREE.Group(); KG.add(g);
    for (const a of [0, 2.1, 4.2]) { const ch = mesh(g, new THREE.CylinderGeometry(0.006, 0.006, 0.9, 5), brass, [Math.cos(a) * 0.18, 0.45, Math.sin(a) * 0.18]); ch.rotation.set(Math.sin(a) * 0.19, 0, -Math.cos(a) * 0.19); }
    mesh(g, new THREE.SphereGeometry(0.36, 40, 12, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38).translate(0, 0.27, 0), std('#c9a24a', { metalness: 0.9, roughness: 0.3, side: THREE.DoubleSide }), [0, 0, 0]).name = 'pan';
    return { g, s }; });
  // left pan: a mountain of grain; right pan: a little pile of fruit
  { const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.34, 40), new THREE.MeshStandardMaterial({ map: grainTex(7), roughness: 0.9 })); cone.position.set(0, 0.12, 0); cone.castShadow = true; PANS[0].g.add(cone);
    const r = mulberry(3); for (let i = 0; i < 4; i++) { const sh = mesh(PANS[0].g, new THREE.CylinderGeometry(0.008, 0.01, 0.5, 4).translate(0, 0.25, 0), std('#c9a24a'), [(r() - 0.5) * 0.2, 0.15, (r() - 0.5) * 0.2]); sh.rotation.set((r() - 0.5) * 0.8, 0, (r() - 0.5) * 0.8); mesh(PANS[0].g, new THREE.SphereGeometry(1, 8, 6).scale(0.02, 0.07, 0.02), new THREE.MeshStandardMaterial({ map: grainTex(4) }), [sh.position.x + Math.sin(sh.rotation.z) * -0.5, 0.15 + 0.5 * Math.cos(sh.rotation.z) * Math.cos(sh.rotation.x), sh.position.z + Math.sin(sh.rotation.x) * 0.5]); }
    const fm = [std('#d42a2a', { roughness: 0.35 }), std('#3b4fbf', { roughness: 0.4 }), std('#9a6a3c', { roughness: 0.6 })];
    [[0, 0.06, 0, 0, 0.055], [0.08, 0.05, 0.03, 0, 0.05], [-0.06, 0.05, 0.06, 2, 0.03], [0.03, 0.05, -0.08, 1, 0.025], [-0.05, 0.05, -0.04, 1, 0.022], [0.07, 0.11, -0.02, 2, 0.028]].forEach(([x, y, z, k, s]) => mesh(PANS[1].g, new THREE.SphereGeometry(s, 16, 12).scale(1, k === 2 ? 0.6 : 1, k === 2 ? 1.5 : 1), fm[k], [x, y + 0.03, z])); }
  const scaleSign = mesh(KG, new THREE.PlaneGeometry(0.9, 0.22), new THREE.MeshStandardMaterial({ map: labelTex('BY WEIGHT', { px: 150 }), roughness: 0.6 }), [0, 2.35, -0.1], { cast: false }); noOcclude(scaleSign);
  // the shelf of four crates
  const SH = v3(10, 0, 0), SHY = 0.86;
  const SHY2 = 1.42, shW = new THREE.MeshStandardMaterial({ map: woodT(31, '#8a5e3a'), roughness: 0.85 });
  for (const y of [SHY, SHY2]) mesh(KG, new THREE.BoxGeometry(1.6, 0.05, 0.62), shW, [SH.x, y - 0.025, 0]).name = 'shelf';
  for (const x of [-0.78, 0.78]) mesh(KG, new THREE.BoxGeometry(0.06, SHY2 + 0.4, 0.6), shW, [SH.x + x, (SHY2 + 0.4) / 2, 0]);
  const CRATE = ['WHEAT', 'APPLES', 'BLUEBERRIES', 'ALMONDS'].map((name, i) => {
    const g = new THREE.Group(); g.position.set(SH.x + (i % 2 ? 0.37 : -0.37), i < 2 ? SHY2 : SHY, 0); KG.add(g);
    const wm = new THREE.MeshStandardMaterial({ map: woodT(40 + i, '#c8955c'), roughness: 0.8 });
    mesh(g, new THREE.BoxGeometry(0.66, 0.03, 0.46), wm, [0, 0.015, 0]);
    for (const [x, z, w, d] of [[0, 0.22, 0.66, 0.03], [0, -0.22, 0.66, 0.03], [0.32, 0, 0.03, 0.46], [-0.32, 0, 0.03, 0.46]]) mesh(g, new THREE.BoxGeometry(w, 0.24, d), wm, [x, 0.12, z]);
    const tag = mesh(g, new THREE.PlaneGeometry(0.5, 0.1), new THREE.MeshStandardMaterial({ map: labelTex(name, { px: name.length > 8 ? 110 : 150, bg: '#fffaf0', fg: '#14213d' }), roughness: 0.6 }), [0, 0.12, 0.2375], { cast: false }); noOcclude(tag);
    const fill = new THREE.Group(); fill.position.y = 0.04; g.add(fill);
    const r = mulberry(60 + i);
    const n = [70, 26, 220, 120][i];
    const geo = [new THREE.SphereGeometry(1, 8, 6).scale(0.4, 1.5, 0.4), new THREE.SphereGeometry(1, 18, 12), new THREE.SphereGeometry(1, 10, 8), new THREE.SphereGeometry(1, 10, 8).scale(0.6, 0.45, 1)][i];
    const mat = [new THREE.MeshStandardMaterial({ map: grainTex(8 + i), roughness: 0.8 }), new THREE.MeshPhysicalMaterial({ color: '#d42a2a', roughness: 0.35, clearcoat: 0.6 }), std('#3b4fbf', { roughness: 0.45 }), std('#a8703e', { roughness: 0.7 })][i];
    const s0 = [0.045, 0.07, 0.016, 0.022][i];
    const im = new THREE.InstancedMesh(geo, mat, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let k = 0; k < n; k++) { const layer = Math.floor(k / (n / 3)); m4.compose(v3((r() - 0.5) * 0.56, s0 * (1 + layer * 1.6) + r() * 0.02, (r() - 0.5) * 0.36), q.setFromEuler(new THREE.Euler(r() * 3, r() * 3, r() * 3)), v3(s0, s0, s0)); im.setMatrixAt(k, m4); }
    im.castShadow = true; im.userData.noOcclude = true; fill.add(im);
    const icon = new THREE.Sprite(new THREE.SpriteMaterial({ map: beeIconTex(), transparent: true, depthWrite: false, toneMapped: false })); icon.position.set(0.18, 0.2, 0.3); icon.scale.setScalar(0.001); noOcclude(icon); icon.userData.noDepth = true; g.add(icon);
    return { g, fill, icon };
  });
  const ICON_AT = [null, 11.19, 11.54, 11.78], SHRINK_AT = [null, 14.98, 15.56, 16.22];

  // ================================================================ T: the family tree, in x-ray blue
  const TG = mk('T');
  const glowM = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  { const r = mulberry(4), n = 400, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([(r() - 0.5) * 14, (r() - 0.2) * 9, -2 - r() * 6], i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, color: '#5fb8ff', transparent: true, opacity: 0.5, fog: false })); noOcclude(pts); TG.add(pts); }
  const grid = new THREE.GridHelper(14, 28, '#2a6aa8', '#163a60'); grid.position.y = -0.02; TG.add(grid);
  const BR = [   // [from, to, grows at, branch kind]
    [[0, 0], [0, 1.15], 21.3, 'trunk'], [[0, 1.15], [-1.25, 2.05], 21.9, 'wasp'], [[0, 1.15], [-0.45, 2.55], 22.05, 'wasp'], [[0, 1.15], [0.55, 2.5], 22.2, 'wasp'], [[0, 1.15], [1.3, 2.05], 22.35, 'bee'],
    [[-1.25, 2.05], [-1.75, 2.6], 22.5, 'wasp'], [[0.55, 2.5], [0.4, 3.05], 22.6, 'wasp'],
  ];
  const BRM = BR.map(([a, b, t0, kind]) => { const c = new THREE.CatmullRomCurve3([v3(a[0], a[1], 0), v3((a[0] + b[0]) / 2 + 0.1, (a[1] + b[1]) / 2 + 0.05, 0), v3(b[0], b[1], 0)]); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 40, kind === 'trunk' ? 0.05 : 0.03, 8, false), glowM(kind === 'bee' ? '#ffd23a' : '#7fd7ff', 0.8)); noOcclude(m); TG.add(m); return { m, t0, kind, b, n: m.geometry.index.count }; });
  const tipM = glowM('#7fd7ff', 0.9);
  const TIPS = BR.filter((x) => x[3] === 'wasp').map(([, b, t0]) => { const w = makeWasp(0.32); w.root.traverse((o) => { if (o.isMesh) o.material = tipM; }); w.root.position.set(b[0], b[1] + 0.08, 0); w.root.rotation.set(0.25, 0.6, 0); noOcclude(w.root); TG.add(w.root); return { w, t0 }; });
  const ROOTW = makeWasp(0.55); ROOTW.root.position.set(0, 0.16, 0.25); ROOTW.root.rotation.set(0, 0.45, 0); TG.add(ROOTW.root);
  const ROOTRING = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.015, 8, 64), glowM('#7fd7ff', 1.5)); ROOTRING.rotation.x = Math.PI / 2; ROOTRING.position.set(0, 0.005, 0.2); noOcclude(ROOTRING); TG.add(ROOTRING);
  const TBEE = makeBee(0.36); TBEE.root.position.set(1.42, 2.12, 0.1); TBEE.root.rotation.set(0.15, -0.5, 0); TG.add(TBEE.root);
  const salad = new THREE.Group(); salad.position.set(1.15, 1.83, 0.32); TG.add(salad);
  mesh(salad, new THREE.SphereGeometry(0.1, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.6, 1), std('#ffffff', { roughness: 0.3, side: THREE.DoubleSide }), [0, 0.06, 0]);
  { const r = mulberry(9); for (let i = 0; i < 12; i++) mesh(salad, new THREE.SphereGeometry(0.03, 8, 6).scale(1.2, 0.4, 1), std(['#5cbf3a', '#8fd04a', '#3f9a2a'][i % 3], { roughness: 0.6 }), [(r() - 0.5) * 0.12, 0.07 + r() * 0.03, (r() - 0.5) * 0.12]).rotation.set(r() * 3, r() * 3, 0); mesh(salad, new THREE.SphereGeometry(0.018, 10, 8), std('#e8322a'), [0.03, 0.09, 0.02]); }
  salad.scale.setScalar(0.001);

  // ================================================================ C: the cacao tree
  const CG = mk('C');
  const lit = new THREE.MeshStandardMaterial({ map: (() => { const r = mulberry(5); const t = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#4a3420'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { g.fillStyle = ['#6a4a28', '#8a5a2a', '#3a5a22', '#a07a3a'][Math.floor(r() * 4)]; g.beginPath(); g.ellipse(r() * w, r() * h, 6 + r() * 10, 3 + r() * 5, r() * 3, 0, 7); g.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 12); return t; })(), roughness: 1 });
  const cgr = mesh(CG, new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), lit, [0, 0, 0], { cast: false }); cgr.userData.ground = true;
  const bark2 = new THREE.MeshStandardMaterial({ map: woodT(51, '#6a5040'), roughness: 1 });
  mesh(CG, new THREE.CylinderGeometry(0.14, 0.2, 3.2, 20), bark2, [0, 1.6, 0]).name = 'cacao trunk';
  for (const [a, y, L] of [[0.4, 2.3, 1.4], [2.6, 2.6, 1.2], [4.4, 2.1, 1.3]]) { const br = mesh(CG, new THREE.CylinderGeometry(0.04, 0.07, L, 8), bark2, [Math.cos(a) * L * 0.4, y + 0.3, Math.sin(a) * L * 0.4]); br.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); }
  { const leaf = new THREE.PlaneGeometry(0.16, 0.42).translate(0, 0.21, 0); const n = 260, im = new THREE.InstancedMesh(leaf, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, side: THREE.DoubleSide }), n), r = mulberry(6), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const a = r() * 6.28, d = 0.3 + r() * 1.4; m4.compose(v3(Math.cos(a) * d, 2.2 + r() * 1.4, Math.sin(a) * d), q.setFromEuler(new THREE.Euler(1.2 + r() * 0.8, a, r())), v3(1, 1, 1)); im.setMatrixAt(i, m4); im.setColorAt(i, c.setHSL(0.27 + r() * 0.05, 0.5, 0.2 + r() * 0.12)); }
    im.castShadow = true; im.userData.noOcclude = true; CG.add(im); }
  const PODS = [[0.0, 1.35, '#e8a13a'], [2.1, 1.0, '#c8452a'], [3.9, 1.6, '#e8c43a'], [5.2, 0.75, '#d9722a'], [1.2, 1.85, '#9a3a22']].map(([a, y, col]) => {
    const pod = new THREE.Group(); const r0 = 0.2; pod.position.set(Math.cos(a) * r0, y, Math.sin(a) * r0); pod.rotation.set(0, -a + Math.PI / 2, 0.35); CG.add(pod);
    const geo = new THREE.SphereGeometry(0.075, 24, 16); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y2 = p.getY(i), z = p.getZ(i); const ang = Math.atan2(z, x); const k = 1 + 0.08 * Math.cos(ang * 10); p.setXYZ(i, x * k, y2 * 2.1 * (1 - 0.15 * Math.max(0, y2 / 0.075)), z * k); } geo.computeVertexNormals();
    mesh(pod, geo, std(col, { roughness: 0.5 }), [0.06, -0.14, 0]).name = 'cacao pod';
    mesh(pod, new THREE.CylinderGeometry(0.008, 0.01, 0.06, 6), std('#5a4030'), [0.02, -0.0, 0]).rotation.z = 0.8;
    return pod; });
  const FLW = v3(0.19, 1.12, 0.06);   // the flower cluster on the trunk (cacao flowers grow straight from the bark)
  { for (let i = 0; i < 7; i++) { const a = i * 0.9, f = new THREE.Group(); f.position.copy(FLW).add(v3(Math.cos(a) * 0.03, Math.sin(a * 1.7) * 0.04, Math.sin(a) * 0.03)); f.lookAt(FLW.clone().add(v3(1, 0.2, 0.4))); CG.add(f);
      for (let k = 0; k < 5; k++) { const pt = mesh(f, new THREE.SphereGeometry(0.009, 8, 6).scale(0.6, 1, 0.3), std('#fff0f2', { roughness: 0.5 }), [Math.cos(k * 1.256) * 0.009, Math.sin(k * 1.256) * 0.009, 0.004], { cast: false }); pt.rotation.z = k * 1.256; }
      mesh(f, new THREE.SphereGeometry(0.004, 8, 6), std('#c8456a'), [0, 0, 0.007], { cast: false }); } }
  const MIDGE = makeMidge(0.04); CG.add(MIDGE.root);
  [[-4, -5], [3, -6], [-6, 1], [5, -1], [0, -9], [-2, 4], [6, 4]].forEach(([x, z], i) => { const tr = makeLeafyTree(mulberry(160 + i), 1.2, ['#2f5a22', '#3a6a28', '#285020'][i % 3]); tr.position.set(x, 0, z); CG.add(tr); });
  grassField(CG, 12000, [-5, 5, -5, 4], 71, (x, z) => Math.hypot(x, z) < 0.6);

  // ================================================================ G: a grid of hundreds of different bees
  const GG = mk('G');
  const bd = mesh(GG, new THREE.PlaneGeometry(40, 30), new THREE.MeshBasicMaterial({ map: canvasTex(512, 512, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.7); gr.addColorStop(0, '#fff6e0'); gr.addColorStop(1, '#f2c96a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? 16 : 0; x < w; x += 32) { g.strokeStyle = 'rgba(200,140,40,0.18)'; g.lineWidth = 2; g.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 6 * 6.283; g.lineTo(x + Math.cos(a) * 15, y + Math.sin(a) * 15); } g.stroke(); } }), toneMapped: false }), [0, 2, -0.25], { cast: false }); noOcclude(bd);
  const GCOLS = 26, GROWS = 34, GSP = 0.27;
  const GBODY = ['#f5b800', '#f08a1a', '#2b4ea8', '#3aa05a', '#1b1410', '#d9d2c0', '#c23a1a', '#e0c070', '#6a3aa0', '#2a8f86'];
  const GB = (() => { const n = GCOLS * GROWS; const L = 0.13;
    const abG = new THREE.SphereGeometry(0.5, 16, 12).rotateX(Math.PI / 2).scale(0.82 * L, 0.74 * L, 0.98 * L).translate(0, 0, -0.32 * L);
    const thG = new THREE.SphereGeometry(0.33 * L, 14, 10).translate(0, 0.03 * L, 0.18 * L), hdG = new THREE.SphereGeometry(0.27 * L, 14, 10).translate(0, 0.02 * L, 0.48 * L);
    const wgG = new THREE.PlaneGeometry(0.8 * L, 0.55 * L).rotateX(-Math.PI / 2).translate(0, 0.32 * L, 0.0);
    const ab = new THREE.InstancedMesh(abG, new THREE.MeshStandardMaterial({ map: stripeTex('#ffffff', '#1b1410', 2), roughness: 0.9 }), n);
    const th = new THREE.InstancedMesh(thG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), n);
    const hd = new THREE.InstancedMesh(hdG, std('#1b1410', { roughness: 0.8 }), n);
    const wg = new THREE.InstancedMesh(wgG, new THREE.MeshStandardMaterial({ map: wingTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.85 }), n);
    const r = mulberry(12), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), base = [];
    for (let i = 0; i < n; i++) { const cx = i % GCOLS, cy = Math.floor(i / GCOLS); const x = (cx - (GCOLS - 1) / 2) * GSP + (cy % 2) * GSP / 2, y = 2 + (cy - (GROWS - 1) / 2) * GSP * 0.88; const s = 0.75 + r() * 0.5; const col = GBODY[Math.floor(r() * GBODY.length)];
      base.push([x, y, s, r() * 6.28]); ab.setColorAt(i, c.set(col)); th.setColorAt(i, c.set(col).multiplyScalar(0.8)); }
    for (const m of [ab, th, hd, wg]) { m.userData.noOcclude = true; m.frustumCulled = false; GG.add(m); }
    return { ab, th, hd, wg, base, m4, q }; })();
  const GHERO = makeBee(0.13); GG.add(GHERO.root);
  const QUP = new THREE.Quaternion().setFromAxisAngle(v3(0, 0, 1), Math.PI).multiply(new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), Math.PI / 2));

  // ================================================================ the host
  const host = makeHuman(PRESETS.host, 7); scene.add(host.root);
  host.root.rotation.order = 'YXZ';
  host.root.traverse((o) => { if (o.material && o.material.sheen !== undefined && o.material.emissive) o.material.emissive.multiplyScalar(0.25); });
  const blob = host.root.children.find((c) => c.isMesh && c.material && c.material.depthWrite === false); if (blob) blob.visible = false;
  host.arms.R.hand.root.add(handToast); handToast.visible = false;
  const SAMP = [];
  host.root.traverse((m) => { if (!m.isMesh || !m.geometry?.attributes?.position || m === handToast) return; const mat = Array.isArray(m.material) ? m.material[0] : m.material; if (mat && (mat.depthWrite === false || (mat.transparent && mat.opacity < 0.5))) return; const n = Math.min(64, m.geometry.attributes.position.count), st = m.geometry.attributes.position.count / n; const idx = []; for (let k = 0; k < n; k++) idx.push(Math.floor(k * st)); SAMP.push([m, idx]); });
  const _v = v3();
  const lowest = () => { let lo = 1e9; for (const [m, idx] of SAMP) { let vis = true; for (let p = m; p; p = p.parent) if (!p.visible) { vis = false; break; } if (!vis) continue; const pa = m.geometry.attributes.position; for (const i of idx) { _v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); if (_v.y < lo) lo = _v.y; } } return lo; };
  host.update(0, {}); host.root.updateMatrixWorld(true);
  const SC = host.root.children[0].scale.x;
  const headW = () => host.head.getWorldPosition(v3());
  const VO = EVENTS.vo;
  const talkAt = (t) => { for (const k in VO) { const L = LINES[k]; if (!L || !L.env) continue; const s = VO[k]; if (t >= s && t < s + L.duration) return clamp(L.env[Math.min(L.env.length - 1, Math.floor((t - s) * 60))] * 1.1, 0, 1); } return 0; };
  const EXL = [[0, 'smug'], [1.3, 'excited'], [2.7, 'smug'], [4.5, 'proudChin'], [17.5, 'deadpan'], [18.45, 'sad'], [19.4, 'deadpan'], [19.9, 'proud'], [26.43, 'proudChin'], [28.3, 'deadpan'], [29.12, 'ohno'], [30.4, 'nervous'],
    [40.55, 'smug'], [41.0, 'proudChin'], [41.8, 'sly']];
  const LOOPEX = [[-9, 'sly']];
  const REST = [0.06, 0.12, 0.3, 0];
  const FKP = {
    rest: { L: { fk: REST, grip: 0.35 }, R: { fk: REST, grip: 0.35 } },
    hips: { L: { fk: [0.1, 0.55, 1.6, 0], grip: 0.5 }, R: { fk: REST, grip: 0.35 } },
  };
  const loc = (pos, yaw, x, y, z) => v3(x, y, z).applyAxisAngle(v3(0, 1, 0), yaw).add(pos);
  const PP = () => (typeof window !== 'undefined' && window.__P) || {};
  function place(t, { hip, yaw, floor = 0, clear = 0.002, expr, look, nod = 0, turn = 0, tilt = 0, arms, lean = 0 }) {
    for (let it = 0; it < 3; it++) {
      host.root.rotation.set(0, yaw, 0);
      const hy = host.hips.position.y * SC;
      if (it === 0) host.root.position.set(hip.x, floor + hy - hy, hip.z);
      host.root.updateMatrixWorld(true);
      host.update(t, { expr, look, talk: talkAt(t), nod, turn, tilt, lean, arms: typeof arms === 'function' ? arms() : arms });
      host.root.updateMatrixWorld(true);
      host.root.position.y += floor + clear - lowest();
      host.root.updateMatrixWorld(true);
    }
    host.root.visible = true;
  }
  // the console: hover above the button, press it, let go
  const pressK = (ht) => (ht < 1.32 ? 0 : ht < PRESS ? smooth(ramp(ht, 1.32, PRESS)) : 1 - smooth(ramp(ht, 1.62, 1.95)));
  const reachK = (ht) => (ht >= 41.85 ? smooth(ramp(ht, 41.85, 42.35)) : ht < 0 ? smooth(ramp(ht, 41.85 - DUR, 42.35 - DUR)) : ht < 2.6 ? 1 : 1 - smooth(ramp(ht, 2.6, 3.1)));
  const BTN_W = () => PD.clone().add(BTN);
  const TIPC = v3();   // wrist correction so the fingertip sits on the dome (measured each frame)
  const tipW = () => { const s = host.arms.R.hand.fingers[0][2]; return s.localToWorld(v3(0, -0.016, 0)); };
  const domeTop = (ht) => PD.clone().add(v3(BTN.x, 0.97 + 0.0468 - 0.018 * pressK(ht) + 0.014 + (PP().sink ?? 0), BTN.z));
  function armsConsole(ht) {
    const reach = reachK(ht), press = pressK(ht);
    const sh = host.arms.R.sh.getWorldPosition(v3());
    const btnTop = BTN_W().add(v3(0, 0.055 - 0.018 * press, 0));
    // the wrist sits behind and above the button so the pointing finger lands on the dome
    const wrist = btnTop.clone().add(v3(PP().bx ?? 0.0, PP().by ?? 0.1, PP().bz ?? 0.1)).add(v3(0, 0.06 * (1 - press), 0)).add(TIPC);
    const rest = loc(host.root.position, YB, 0.24, 0.86, 0.06);
    const tgt = rest.clone().lerp(wrist, smooth(reach));
    if (reach < 0.001) return FKP.rest;
    return { L: { fk: REST, grip: 0.35 }, R: { target: tgt, pole: sh.clone().add(v3(-0.45, -0.25, 0.25)), point: reach, grip: lerp(0.35, 0.85, reach), wrist: (PP().wf ?? -0.5) * reach } };
  }
  // at the table: the toast goes to your mouth, then a fist up; later you hold it at your chest
  function armsTable(t) {
    const sh = host.arms.R.sh.getWorldPosition(v3()), hp = headW();
    const plateP = TB.clone().add(v3(0.02, TOP + 0.08, 0.2));
    const mouth = hp.clone().add(v3(-0.02, -0.1, -0.13));
    const chest = loc(host.root.position, YT, 0.14, 1.12, 0.3);
    let tgt = null, grip = 0.35, held = false;
    if (t >= 19.3 && t < J.T) { const up = smooth(ramp(t, 19.35, 19.7)); tgt = plateP.clone().lerp(mouth, up); held = t >= 19.42; grip = 0.7; if (t > 20.0) tgt = mouth.clone().lerp(chest, smooth(ramp(t, 20.0, 20.4))); }
    if (t >= J.TB2 && t < J.C) { const hold = loc(host.root.position, YT, PP().hx ?? 0.2, PP().hy ?? 1.4, PP().hz ?? 0.3); tgt = hold; held = true; grip = 0.7; if (t > 29.15) tgt = hold.clone().add(v3(Math.sin(t * 47), Math.sin(t * 53), 0).multiplyScalar(0.004)); }
    const fist = t >= 19.85 && t < J.T ? smooth(ramp(t, 19.85, 20.1)) : 0;
    const L = fist > 0 ? { fk: [lerp(REST[0], 2.5, fist), lerp(REST[1], 0.25, fist), lerp(REST[2], 0.9, fist), 0], grip: lerp(0.35, 1.0, fist) } : { fk: REST, grip: 0.35 };
    const R = tgt ? { target: tgt, pole: sh.clone().add(v3(-0.45, -0.3, 0.2)), grip } : { fk: REST, grip: 0.35 };
    return { arms: { L, R }, held };
  }
  function hostAt(t, ht, cam) {
    host.root.visible = false; handToast.visible = false; plateToast.visible = true;
    const atConsole = ht < J.F || (t >= J.E);
    if (atConsole) {
      const ex = ht < 0 ? LOOPEX : EXL;
      const look = ht >= 1.2 && ht < 2.1 ? BTN_W() : ht >= 2.1 && ht < 2.8 ? v3(1.2, 1.6, -3.0) : cam.position.clone();
      const opts = { hip: HB, yaw: YB, expr: exprAt(ex, ht), look, nod: ht >= 1.2 && ht < 2.1 ? 0.35 : 0.04, arms: () => armsConsole(ht) };
      TIPC.set(0, 0, 0); place(t, opts);
      const reach = reachK(ht);
      if (reach > 0.01) for (let it = 0; it < 3; it++) {   // aim: hover 6 cm above the dome, then touch it (never through it)
        const want = domeTop(ht).add(v3(0, 0.06 * (1 - pressK(ht)), 0));
        const err = want.sub(tipW()); if (reach < 1) err.multiplyScalar(smooth(reach));
        TIPC.add(err); place(t, opts);
      }
      return { hip: HB.clone() };
    }
    if ((t >= J.TB && t < J.T) || (t >= J.TB2 && t < J.C)) {
      const a = armsTable(t);
      handToast.visible = a.held; plateToast.visible = !a.held;
      if (a.held) { handToast.position.set(PP().tx ?? 0.0, PP().ty ?? -0.07, PP().tz ?? 0.03); handToast.rotation.set(PP().trx ?? 0.2, PP().try ?? 1.57, PP().trz ?? 0); handToast.scale.setScalar(1 / SC); }
      const lookW = t < 19.3 ? TB.clone().add(v3(0, TOP, 0)) : t >= 28.2 && t < 29.6 ? WASP.root.position.clone() : cam.position.clone();
      const nod = t < 19.3 ? 0.35 : t >= 26.9 && t < 27.9 ? 0.1 + 0.12 * Math.sin((t - 26.9) * 9) : t >= 28.2 && t < 29.6 ? 0.25 : 0.04;
      place(t, { hip: HT, yaw: YT, expr: exprAt(EXL, t), look: lookW, nod, arms: () => armsTable(t).arms, lean: t >= 29.15 && t < 30.4 ? -0.06 : 0 });
      return { hip: HT.clone() };
    }
    return null;
  }

  // head positions for the camera keys (you standing at the console / at the table)
  place(0, { hip: HB, yaw: YB, arms: FKP.rest }); const HEADB = headW();
  place(0, { hip: HT, yaw: YT, arms: FKP.rest }); const HEADT = headW();
  host.root.visible = false;

  // ================================================================ camera keys [t, pos, look, fov, roll(deg)]
  const Fp = (x, y, z) => O.F.clone().add(v3(x, y, z)), Kp = (x, y, z) => O.K.clone().add(v3(x, y, z)), Tp = (x, y, z) => O.T.clone().add(v3(x, y, z)), Cp = (x, y, z) => O.C.clone().add(v3(x, y, z)), Gp = (x, y, z) => O.G.clone().add(v3(x, y, z));
  const B = (x, y, z) => HEADB.clone().add(v3(x, y, z)), Tt = (x, y, z) => HEADT.clone().add(v3(x, y, z)), Hh = (x, y, z) => HO.clone().add(v3(x, y, z));
  const K0 = [0.0, B(0.75, -0.2, -2.3), B(0, -0.12, 0.0), 46, 0];
  const K1 = [1.3, B(0.55, -0.25, -1.85), B(0, -0.22, -0.05), 44, 0];
  const KM = [-0.6, B(0.9, -0.12, -2.6), B(0, -0.1, 0.05), 48, 0];
  const KEYS = [
    // ---- O1: frame 1 at the console; the slow-mo press; "Genius."
    KM, K0, K1,
    [1.6, B(0.5, -0.22, -1.75), B(0, -0.25, -0.05), 44, 0],
    [2.55, B(1.6, 0.35, -2.9), B(0.2, -0.1, -0.6), 52, 0],
    [2.9, B(0.9, 0.05, -1.9), B(0, -0.15, 0.0), 44, 0],
    [4.5, B(0.35, 0.0, -1.0), B(0, -0.08, 0.0), 36, 0],
    [4.66, B(0.1, 0.02, -0.55), B(0, -0.02, 0.0), 30, 0],
    [5.19, B(0.08, 0.02, -0.5), B(-0.15, -0.02, 0.0), 30, 0],
    // ---- F: the loaf, the wheat, the corn
    [5.21, Fp(0.3, 1.2, 0.62), Fp(0, 1.08, 0), 34, 0],
    [5.75, Fp(0.2, 1.32, 0.55), Fp(-0.1, 1.05, -0.4), 38, 0],
    [6.3, Fp(-0.4, 1.75, -0.4), Fp(-2.4, 0.95, -5.0), 46, 0],
    [7.1, Fp(0.2, 1.8, -0.5), Fp(3.6, 1.3, -3.6), 48, 0],
    [7.97, Fp(0.8, 2.6, -1.0), Fp(4.2, 1.3, -4.4), 50, 0],
    // ---- K1: the scale
    [7.99, Kp(1.9, 1.7, 3.6), Kp(0, 1.25, 0), 44, 0],
    [8.9, Kp(1.6, 1.6, 3.2), Kp(0, 1.2, 0), 44, 0],
    [9.9, Kp(1.25, 1.5, 2.9), Kp(-0.3, 1.05, 0), 42, 0],
    [10.05, Kp(0.2, 1.25, 1.75), Kp(-0.75, 0.85, 0), 38, 0],
    [10.47, Kp(0.1, 1.25, 1.75), Kp(-0.6, 0.8, 0), 40, 0],
    // ---- K2: the shelf
    [10.49, Kp(9.2, 1.35, 2.6), Kp(9.9, 1.15, 0), 42, 0],
    [12.4, Kp(9.9, 1.3, 3.0), Kp(10.0, 1.1, 0), 44, 0],
    [14.6, Kp(10.05, 1.3, 3.1), Kp(10.0, 1.1, 0), 44, 0],
    [14.98, Kp(10.3, 1.8, 2.2), Kp(10.37, 1.5, 0), 42, 0],
    [15.56, Kp(9.75, 1.3, 2.2), Kp(9.63, 0.95, 0), 42, 0],
    [16.22, Kp(10.25, 1.3, 2.2), Kp(10.37, 0.95, 0), 42, 0],
    [16.83, Kp(10.0, 1.35, 3.2), Kp(10.0, 1.1, 0), 46, 0],
    [17.49, Kp(10.0, 1.5, 3.6), Kp(10.0, 1.0, 0), 48, 0],
    // ---- O2: your breakfast drains to beige; toast; fist
    [17.51, Tt(0.55, 0.35, -1.25), TB.clone().add(v3(0, TOP, 0)), 44, 0],
    [18.05, TB.clone().add(v3(0.35, TOP + 0.8, -0.8)), TB.clone().add(v3(0.02, TOP, -0.02)), 40, 0],
    [19.3, TB.clone().add(v3(0.3, TOP + 0.72, -0.7)), TB.clone().add(v3(0.02, TOP, -0.02)), 38, 0],
    [19.45, Tt(0.55, -0.1, -1.4), Tt(0, -0.3, 0), 40, 0],
    [20.79, Tt(0.45, -0.08, -1.2), Tt(0, -0.25, 0), 38, 0],
    // ---- T: the family tree
    [20.81, Tp(0.35, 0.45, 2.0), Tp(0, 0.34, 0), 40, 0],
    [21.8, Tp(0.3, 0.95, 3.2), Tp(0, 0.72, 0), 44, 0],
    [22.9, Tp(0.4, 1.7, 6.2), Tp(0.1, 1.6, 0), 46, 0],
    [23.5, Tp(1.2, 2.0, 2.5), Tp(1.25, 2.0, 0), 40, 0],
    [24.6, Tp(1.35, 2.1, 2.2), Tp(1.3, 2.0, 0), 38, 0],
    [25.6, Tp(1.3, 2.05, 1.9), Tp(1.25, 1.95, 0), 38, 0],
    [26.42, Tp(1.25, 2.05, 1.85), Tp(2.0, 1.95, 0), 38, 0],
    // ---- O3: proud at the table; the wasp; THE reaction
    [26.44, Tt(0.75, -0.05, -1.6), Tt(0, -0.25, 0), 40, 0],
    [28.1, Tt(0.3, -0.05, -1.35), Tt(-0.04, -0.2, 0), 38, 0],
    [28.95, Tt(-0.1, -0.08, -1.15), Tt(-0.1, -0.16, 0), 36, 0],
    [29.2, Tt(-0.12, -0.12, -1.1), Tt(-0.1, -0.16, 0), 37, 0],
    [30.15, Tt(-0.1, -0.1, -1.02), Tt(-0.09, -0.14, 0), 36, 0],
    [30.44, Tt(-0.1, -0.1, -1.0), Tt(0.3, -0.14, 0), 36, 0],
    // ---- C: the cacao tree
    [30.46, Cp(0.6, 1.7, 3.2), Cp(0, 1.3, 0), 46, 0],
    [31.3, Cp(0.55, 1.45, 1.4), Cp(0.12, 1.25, 0.1), 38, 0],
    [32.3, Cp(0.42, 1.2, 0.36), FLW.clone().add(O.C).add(v3(0.015, 0.016, 0.03)), 30, 0],
    [33.92, Cp(0.36, 1.18, 0.3), FLW.clone().add(O.C).add(v3(0.02, 0.016, 0.035)), 28, 0],
    // ---- G: one bee -> hundreds
    [33.94, Gp(0, 2.0, 0.42), Gp(0, 2.0, 0), 40, 0],
    [34.9, Gp(0, 2.0, 1.2), Gp(0, 2.0, 0), 40, 0],
    [35.5, Gp(0, 2.0, 3.2), Gp(0, 2.0, 0), 42, 0],
    [37.87, Gp(0.2, 2.0, 9.5), Gp(0, 2.0, 0), 46, 0],
    // ---- O4: the bee hotel
    [37.89, Hh(0.25, 1.33, 0.62), Hh(-0.04, 1.27, 0.08), 34, 0],
    [38.5, Hh(0.16, 1.3, 0.45), Hh(-0.04, 1.27, 0.08), 32, 0],
    [39.1, Hh(-0.05, 1.34, 0.72), Hh(-0.22, 1.32, 0.2), 32, 0],
    [40.54, Hh(-0.08, 1.34, 0.64), Hh(-0.24, 1.32, 0.18), 30, 0],
    // ---- O5: back at the console
    [40.56, B(1.0, 0.05, -1.85), B(0, -0.25, 0.0), 42, 0],
    [41.5, B(0.65, 0.0, -1.35), B(0, -0.3, 0.0), 40, 0],
    [42.49, B(0.65, -0.15, -1.7), B(0, -0.25, -0.05), 42, 0],
  ];
  const LK = [[J.LP + 0.01 - DUR, B(1.1, 0.2, -2.1), B(0, -0.3, 0.05), 44, 0], KM, K0, K1];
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
  const HITS = [0.7, PRESS, 4.63, 6.32, 9.02, 9.99, 11.19, 11.54, 11.78, 14.98, 15.56, 16.22, 16.83, 18.55, 19.95, 23.18, 25.57, 29.21, 32.44, 35.49, 38.17, 39.15, 40.93];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const SHAKE = [[PRESS, 0.25, 0.008], [9.02, 0.2, 0.01], [16.83, 0.25, 0.012], [29.21, 0.3, 0.01]];
  const shake = (t) => { const v = v3(); for (const [a, d, amp] of SHAKE) { const k = t > a && t < a + d * 4 ? Math.exp(-(t - a) / d) * amp : 0; v.add(v3(Math.sin(t * 91) * k, Math.sin(t * 77 + 1) * k * 0.8, Math.sin(t * 63 + 2) * k * 0.5)); } return v; };
  function camRaw(t) {
    if (t < J.LP) { const c = camKeys(segKeys(t), t); c.fov *= 1 - 0.07 * punch(t, HITS); c.pos.add(shake(t)); return c; }
    return camKeys(LK, t - DUR);
  }

  // ================================================================ per-set updates
  function lightsDay(tgt, ext = 4, kI = 3.1) {
    scene.background = null; sky.visible = true; scene.fog.color.set('#e9d2a8'); scene.fog.density = 0.012; scene.environmentIntensity = 0.85;
    hemi.color.set('#b4cbe8'); hemi.groundColor.set('#6a5a38'); hemi.intensity = 0.6; sunAt(tgt, ext, kI); fill.intensity = 0.55; glowL.intensity = 0;
  }
  const sparkAt = (i, p, k, s = 0.05) => { const sp = sparks[i % sparks.length]; sp.visible = k > 0.01; sp.position.copy(p); sp.scale.setScalar(s * (0.3 + 1.4 * k)); sp.material.opacity = k; };
  function updOrchard(t, cam) {
    const loop = t >= J.LP, ht = loop ? t - DUR : t, w = wt(t, DUR);
    sky.position.copy(cam.position);
    const st = hostAt(t, ht, cam);
    const tgt = t >= J.H && t < J.E ? HO.clone() : t >= J.TB && t < J.C ? TB.clone() : HB.clone();
    lightsDay(tgt, t >= J.H && t < J.E ? 1.5 : 3.5);
    // the button goes down with your finger
    btn.position.y = 0.97 - 0.018 * (atC(t) ? pressK(ht) : 0);
    // orchard bees: alive before the press (and on the loop); popping in slow-mo; gone afterwards
    let si = 0; const alive = (b) => (ht < 0 || w < b.pop);
    for (const b of OBEES) {
      const show = (ht < J.F) && alive(b) || loop;
      b.b.root.visible = show;
      if (show) { const ph = w * b.f + b.ph; b.b.root.position.copy(b.c).add(v3(Math.sin(ph) * b.ax, Math.sin(ph * 2.1) * b.ay, Math.cos(ph * 0.8) * b.ax * 0.6)); b.b.root.rotation.set(0, Math.atan2(Math.cos(ph) * b.ax, -Math.sin(ph * 0.8) * b.ax * 0.6), 0); b.b.flap(w); const sq = ht >= 0 && w > b.pop - 0.04 ? 1 + 0.6 * ramp(w, b.pop - 0.04, b.pop) : 1; b.b.root.scale.set(sq, 1 / sq, sq); }
      if (ht >= 0 && ht < J.F && w >= b.pop && w < b.pop + 0.35) { const k = 1 - (w - b.pop) / 0.35; const p = b.c.clone().add(v3(Math.sin(b.pop * b.f + b.ph) * b.ax, Math.sin((b.pop * b.f + b.ph) * 2.1) * b.ay, Math.cos((b.pop * b.f + b.ph) * 0.8) * b.ax * 0.6)); for (let k2 = 0; k2 < 4; k2++) { const a = k2 * 1.57 + b.ph; sparkAt(si++, p.clone().add(v3(Math.cos(a), 0.6 * Math.sin(a * 1.3), Math.sin(a)).multiplyScalar(0.06 * (1 - k) + 0.01)), k, 0.06); } }
    }
    // the hotel: a mason bee peeks out; a male bee hovers in
    const atH = t >= J.H && t < J.E;
    MASON.root.visible = atH; MALE.root.visible = atH && t >= 38.7;
    if (atH) { const h = HOLES[5]; const out = smooth(ramp(t, 37.95, 38.3)); MASON.root.position.copy(HO).add(h).add(v3(0, 0, -0.03 + 0.055 * out)); MASON.root.rotation.set(0, 0, 0); MASON.flap(w, 0); MASON.hd.rotation.y = Math.sin(t * 3) * 0.2;
      const fly = smooth(ramp(t, 38.7, 39.2)); MALE.root.position.copy(HO).add(v3(lerp(-0.6, -0.22, fly), 1.32 + Math.sin(t * 5) * 0.01, lerp(0.5, 0.2, fly))); MALE.root.rotation.set(0, lerp(1.2, 0.5, fly), 0); MALE.flap(w); }
    // the breakfast drains to beige on "beige"
    const dr = t >= J.TB && t < J.C ? smooth(ramp(t, 18.5, 18.85)) : 0;
    for (const [m, c] of DRAIN) m.color.copy(c).lerp(BEIGE, dr);
    // the wasp: flies in, lands on your toast
    const atT2 = t >= J.TB2 && t < J.C;
    WASP.root.visible = atT2 && t >= 27.9;
    if (WASP.root.visible) {
      host.root.updateMatrixWorld(true); const tc = handToast.getWorldPosition(v3()), hd0 = headW(); const tp = tc.clone().add(v3(0, 0.08 + 0.008 * Math.sin(t * 6), 0)).addScaledVector(cam.position.clone().sub(tc).setY(0).normalize(), 0.07);   // it hovers at your toast, staring at you
      const k = smoother(ramp(t, 28.0, 28.9)); const from = tp.clone().add(v3(1.0, 0.5, -0.9));
      const mid = from.clone().lerp(tp, 0.6).add(v3(0, 0.15, 0)); const u = 1 - k; const p = from.clone().multiplyScalar(u * u).addScaledVector(mid, 2 * u * k).addScaledVector(tp, k * k);
      if (k < 1) p.add(v3(Math.sin(t * 13) * 0.03, Math.sin(t * 17) * 0.02, 0).multiplyScalar(1 - k));
      WASP.root.position.copy(p);
      { const a0 = Math.atan2(tp.x - from.x, tp.z - from.z), a1 = Math.atan2(cam.position.x - p.x, cam.position.z - p.z) + 0.7; let d = a1 - a0; d = Math.atan2(Math.sin(d), Math.cos(d)); WASP.root.rotation.set(0, a0 + d * smooth(ramp(k, 0.6, 1)), 0); } WASP.flap(w, 1);
    }
    // what the frame must hold
    const focus = []; let fd = 3;
    const youF = () => { const h = headW(); focus.push(['you', h, host.root]); fd = cam.position.distanceTo(h); };
    if (loop && ht < -0.3) fd = cam.position.distanceTo(HB);
    else if (atC(t) && st) { if (ht >= 1.2 && ht < 1.85) { const b2 = BTN_W(); focus.push(['button', b2, con]); fd = cam.position.distanceTo(b2); } else if (!(ht >= 1.85 && ht < 2.75) && !(ht > 4.85 && ht < J.F)) youF(); else fd = cam.position.distanceTo(HEADB); }
    else if (t >= J.TB && t < 19.45) { const p = TB.clone().add(v3(0.04, TOP + 0.05, -0.02)); if (t > 17.9 && t < 19.25) focus.push(['breakfast', p, tbl]); fd = cam.position.distanceTo(p); }
    else if (st) { if (!(atT2 && t > 30.2)) youF(); if (atT2 && t > 28.95 && t < 29.15) focus.push(['wasp', WASP.root.position.clone(), WASP.root]); }
    else if (atH) { const p = HO.clone().add(t < 38.8 ? HOLES[5] : v3(-0.22, 1.32, 0.2)); if (t < 38.5 || t >= 39.1) focus.push([t < 38.8 ? 'mason bee' : 'male bee', p, t < 38.8 ? MASON.root : MALE.root]); fd = cam.position.distanceTo(p); }
    return { focus, fd, st };
  }
  const atC = (t) => t < J.F || t >= J.E;
  function updField(t, cam) {
    const w = wt(t, DUR);
    sky.position.copy(cam.position); lightsDay(Fp(0, 0, -2), 6, 3.2);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    WHEAT.base.forEach(([x, z, h, ph], i) => { const gust = 0.12 * Math.sin(w * 2.2 + x * 0.5 + z * 0.3) + 0.04 * Math.sin(w * 5 + ph); e.set(gust, ph, gust * 0.4); q.setFromEuler(e); m4.compose(v3(x, 0, z), q, v3(1, h, 1)); WHEAT.ims.setMatrixAt(i, m4); WHEAT.ime.setMatrixAt(i, m4); });
    WHEAT.ims.instanceMatrix.needsUpdate = true; WHEAT.ime.instanceMatrix.needsUpdate = true;
    CORN.forEach((g, i) => { g.rotation.z = 0.03 * Math.sin(w * 1.6 + i); });
    const focus = []; let fd;
    if (t < 5.7) { const p = Fp(0, 1.1, 0); focus.push(['loaf', p, null]); fd = cam.position.distanceTo(p); }
    else if (t > 7.0 && t < 7.8) { const p = Fp(3.5, 1.2, -3.5); fd = cam.position.distanceTo(p); }
    else fd = cam.position.distanceTo(Fp(-2, 1, -4));
    return { focus, fd };
  }
  function updMarket(t, cam) {
    sky.position.copy(cam.position); sky.visible = true; scene.background = null;
    scene.fog.color.set('#e8cfa6'); scene.fog.density = 0.02; scene.environmentIntensity = 0.8;
    hemi.color.set('#ffe6c4'); hemi.groundColor.set('#6a4a2c'); hemi.intensity = 0.7; sunAt(t < J.SH ? Kp(0, 1, 0) : Kp(10, 1, 0), 3.5, 2.8); fill.intensity = 0.6; glowL.intensity = 0;
    // the scale: level, then the grain side drops (with an overshoot)
    const tip = t < 8.4 ? 0.04 * Math.sin((t - 8.0) * 9) * (1 - ramp(t, 8.0, 8.4)) : t < 9.02 ? 0.05 * Math.sin((t - 8.4) * 7) : 0.26 * (1 - Math.exp(-(t - 9.02) * 7) * Math.cos((t - 9.02) * 14));
    beam.rotation.z = tip;
    for (const P of PANS) { const end = beam.localToWorld(v3(P.s * 0.8, 0, 0)).sub(O.K); P.g.position.set(end.x, end.y - 0.9 - 0.27, end.z); }
    // the shelf: bee icons pop; three crates shrink
    CRATE.forEach((c, i) => { const ia = ICON_AT[i]; c.icon.scale.setScalar(ia ? Math.max(0.001, 0.2 * pop(t, ia, 0.3)) : 0.001);
      const sa = SHRINK_AT[i]; const k = sa ? smooth(ramp(t, sa, sa + 0.35)) : 0; c.fill.scale.setScalar(lerp(1, 0.3, k)); c.fill.position.y = 0.04; });
    const focus = []; let fd;
    if (t < J.SH) { const pv = Kp(0, 1.4, 0); if (t > 8.2 && t < 9.9) focus.push(['scale', pv, SC0]); fd = cam.position.distanceTo(pv); if (t > 10.0) { const p = PANS[0].g.getWorldPosition(v3()); if (t < 10.42) focus.push(['grain pan', p, PANS[0].g]); fd = cam.position.distanceTo(p); } }
    else { const ci = t >= 14.9 && t < 15.2 ? 1 : t >= 15.45 && t < 15.8 ? 2 : t >= 16.1 && t < 16.75 ? 3 : -1; const p = ci < 0 ? Kp(10, 1.25, 0.35) : CRATE[ci].g.getWorldPosition(v3()).add(v3(0, 0.3, 0.05)); if (t > 10.9 && t < 17.3 && (ci >= 0 || t < 14.7 || t > 16.9)) focus.push([ci < 0 ? 'shelf' : 'crate', p, null]); fd = cam.position.distanceTo(p); }
    return { focus, fd };
  }
  function updTree(t, cam) {
    const w = wt(t, DUR);
    scene.background = new THREE.Color('#061226'); sky.visible = false; scene.fog.color.set('#061226'); scene.fog.density = 0.03; scene.environmentIntensity = 0.25;
    hemi.color.set('#9fd0ff'); hemi.groundColor.set('#0a1a30'); hemi.intensity = 0.55;
    placeDir(key, Tp(2, 4, 5), Tp(0, 1.4, 0)); key.intensity = 2.2; key.color.set('#cfe6ff'); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 30 }); key.shadow.camera.updateProjectionMatrix();
    fill.intensity = 0.3; glowL.position.copy(Tp(1.3, 2.1, 0.8)); glowL.intensity = 0.5 * smooth(ramp(t, 23.1, 23.4));
    for (const b of BRM) { const k = smooth(ramp(t, b.t0, b.t0 + 0.55)); b.m.geometry.setDrawRange(0, Math.floor(b.n * k / 3) * 3); b.m.visible = k > 0.001; }
    for (const { w: ww, t0 } of TIPS) { const s = pop(t, t0 + 0.5, 0.3); ww.root.scale.setScalar(Math.max(0.001, s)); ww.flap(w, 0.5); }
    ROOTW.flap(w, 0.2); ROOTW.root.rotation.y = 0.45 + Math.sin(t * 1.5) * 0.1;
    const bs = pop(t, 23.18, 0.35); TBEE.root.scale.setScalar(Math.max(0.001, bs)); TBEE.flap(w, 0.6); TBEE.root.rotation.z = t > 24.8 && t < 25.5 ? 0.15 * Math.sin((t - 24.8) * 14) : 0;
    salad.scale.setScalar(Math.max(0.001, pop(t, 25.57, 0.3)));
    const focus = []; let fd;
    if (t < 21.35) { const p = Tp(0, 0.3, 0.25); focus.push(['hunting wasp', p, ROOTW.root]); fd = cam.position.distanceTo(p); }
    else if (t < 23.3) { const p = Tp(0, 1.5, 0); fd = cam.position.distanceTo(p); }
    else { const p = Tp(1.42, 2.12, 0.1); if (t > 23.6 && t < 26.05) focus.push(['the bee', p, TBEE.root]); fd = cam.position.distanceTo(p); }
    return { focus, fd };
  }
  function updCacao(t, cam) {
    const w = wt(t, DUR);
    sky.position.copy(cam.position); sky.visible = true; scene.background = null;
    scene.fog.color.set('#9ab07a'); scene.fog.density = 0.05; scene.environmentIntensity = 0.7;
    hemi.color.set('#d8ecb8'); hemi.groundColor.set('#3a3020'); hemi.intensity = 0.65; sunAt(Cp(0, 1.2, 0), 2.5, 2.6); fill.intensity = 0.5; glowL.intensity = 0;
    const hop = t > 33.15 && t < 33.5 ? Math.sin((t - 33.15) / 0.35 * Math.PI) * 0.02 : 0;
    const land = smooth(ramp(t, 31.9, 32.4));
    const mp = FLW.clone().add(O.C).add(v3(0.015, 0.016 + hop, 0.03)).add(v3(0.25, 0.12, 0.2).multiplyScalar(1 - land)).add(v3(Math.sin(t * 9), Math.sin(t * 13), 0).multiplyScalar(0.01 * (1 - land)));
    MIDGE.root.position.copy(mp).sub(O.C); MIDGE.root.rotation.set(-0.3, 2.2, 0); MIDGE.flap(w, land < 1 || hop ? 1 : 0.1);
    const focus = []; let fd;
    if (t < 31.2) { const p = Cp(0.1, 1.3, 0.3); focus.push(['cacao tree', p, null]); fd = cam.position.distanceTo(p); }
    else if (t < 32.2) { const p = Cp(0.15, 1.2, 0.1); fd = cam.position.distanceTo(p); }
    else { if (t >= 32.3) focus.push(['midge', mp, MIDGE.root]); fd = cam.position.distanceTo(mp); }
    return { focus, fd };
  }
  function updGrid(t, cam) {
    const w = wt(t, DUR);
    scene.background = new THREE.Color('#f2c96a'); sky.visible = false; scene.fog.density = 0; scene.environmentIntensity = 0.9;
    hemi.color.set('#ffffff'); hemi.groundColor.set('#c99a50'); hemi.intensity = 1.0; placeDir(key, Gp(3, 8, 10), Gp(0, 2, 0)); key.intensity = 2.4; key.color.set('#fff2dc'); fill.intensity = 0.6; glowL.intensity = 0;
    const { ab, th, hd, wg, base, m4, q } = GB, e = new THREE.Euler();
    const reveal = (i, x, y) => { const d = Math.hypot(x, y - 2); return smooth(ramp(t, 34.3 + d * 0.35, 34.6 + d * 0.35)); };
    base.forEach(([x, y, s, ph], i) => { const k = (Math.abs(x) < 0.01 && Math.abs(y - 2) < 0.01) ? 0 : reveal(i, x, y); const sc = Math.max(0.001, s * k); e.set(0.08 * Math.sin(w * 3 + ph), 0, Math.sin(w * 2 + ph) * 0.25); q.setFromEuler(e).multiply(QUP); m4.compose(v3(x, y + 0.01 * Math.sin(w * 4 + ph), 0), q, v3(sc, sc, sc)); ab.setMatrixAt(i, m4); th.setMatrixAt(i, m4); hd.setMatrixAt(i, m4);
      const f = 0.6 + 0.4 * Math.sin(w * 120 + ph); m4.compose(v3(x, y + 0.01 * Math.sin(w * 4 + ph), 0), q, v3(sc, sc * f, sc)); wg.setMatrixAt(i, m4); });
    for (const m of [ab, th, hd, wg]) m.instanceMatrix.needsUpdate = true;
    GHERO.root.position.set(0, 2, 0); GHERO.root.quaternion.setFromEuler(new THREE.Euler(0, 0, Math.sin(t * 2) * 0.2)).multiply(QUP); GHERO.flap(w);
    const p = Gp(0, 2, 0);
    return { focus: t < 35.0 ? [['one bee', p, GHERO.root]] : [], fd: cam.position.distanceTo(p) };
  }

  const ALL = () => { host.root.visible = false; for (const s of sparks) s.visible = false; glowL.intensity = 0; };
  function update(t, camera) {
    const set = setOf(t >= J.LP ? t - DUR : t);
    for (const k in SETS) SETS[k].visible = k === set;
    ALL();
    camera.updateMatrixWorld(true);
    const r = set === 'O' ? updOrchard(t, camera) : set === 'F' ? updField(t, camera) : set === 'K' ? updMarket(t, camera) : set === 'T' ? updTree(t, camera) : set === 'C' ? updCacao(t, camera) : updGrid(t, camera);
    const st = host.root.visible;
    return { subjects: [], focus: r.focus, focusDist: r.fd, actors: st ? [['you', host.root, { air: false }]] : [] };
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
    const k = Math.min(1, (W - 140) / tw); g.scale(k, k);
    const h = px * 1.55 + (sub ? px * 0.62 : 0), w = tw + px * 1.1;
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
    [6.32, 7.9, 'WHEAT · RICE · CORN', 'ok', { check: true, sub: 'NO BEES NEEDED (WIND / SELF-POLLINATED)' }],
    [9.02, 10.4, '≈ 60 % OF FOOD BY WEIGHT', 'ok', { check: true, sub: "FROM CROPS THAT DON'T NEED POLLINATORS" }],
    [12.42, 14.85, '87 OF 115 TOP FOOD CROPS', 'bad', { sub: 'DO BETTER WITH ANIMAL POLLINATORS · KLEIN 2007' }],
    [16.83, 17.4, 'HARVESTS DROP 40–90 %', 'bad', { sub: 'WITHOUT POLLINATORS' }],
    [23.18, 24.05, 'BEES EVOLVED FROM HUNTING WASPS', 'ok', { check: true }],
    [25.57, 26.38, 'WASPS THAT SWITCHED TO POLLEN', 'fact', { px: 56 }],
    [29.6, 30.4, 'WASPS: NOT DELETED', 'bad', { px: 70 }],
    [32.44, 33.85, 'CACAO: POLLINATED BY TINY MIDGES', 'ok', { check: true, px: 54 }],
    [35.49, 37.8, '20,000+ BEE SPECIES', 'fact', { px: 72 }],
    [38.17, 38.95, '90 %+ OF BEE SPECIES LIVE ALONE', 'ok', { check: true, px: 54 }],
    [39.15, 40.5, 'MALE BEES: NO STINGER', 'ok', { check: true }],
  ];
  function overlay(g, t, W, H) {
    const Y = H * 0.265;
    if (t < 3.5) {   // the cartoon label
      const a = 1 - smooth(ramp(t, 3.2, 3.5)); g.save(); g.globalAlpha = a; g.font = FONT(30); const s = 'CARTOON BUTTON. REAL BEE FACTS.'; const tw2 = g.measureText(s).width;
      rr(g, 36, 676, tw2 + 44, 56, 28); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fill(); g.fillStyle = '#ffd23a'; g.textBaseline = 'middle'; g.fillText(s, 58, 705); g.restore();
    }
    for (const [t0, t1, text, sty, o] of TAGS) {
      if (t < t0 || t > t1 + 0.2) continue;
      pillTag(g, W, W / 2, o && o.y ? H * o.y : Y, text, sty, pop(t, t0) * (1 - smooth(ramp(t, t1, t1 + 0.2))), o || {});
    }
    // the 3-in-4 counter over the shelf
    if (t >= 11.19 && t < 12.4) { const n = t < 11.54 ? 1 : t < 11.78 ? 2 : 3; const a = smooth(ramp(t, 11.19, 11.3)) * (1 - smooth(ramp(t, 12.2, 12.4))); g.save(); g.globalAlpha = a; g.font = FONT(64); g.textAlign = 'center'; g.textBaseline = 'middle'; const s = `${n} IN 4`; const tw2 = g.measureText(s).width + 80; const sc = 1 + 0.25 * Math.exp(-(t - [11.19, 11.54, 11.78][n - 1]) / 0.12); g.translate(W / 2, Y); g.scale(sc, sc); rr(g, -tw2 / 2, -52, tw2, 104, 52); g.fillStyle = '#14213d'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#ffd23a'; g.fillText(s, 0, 4); g.restore(); }
    // x-ray circle over the male bee's tail: no stinger
    if (t >= 39.15 && t < 40.5 && HUD.cam) { const p = HO.clone().add(v3(-0.22, 1.32, 0.2)).add(v3(Math.sin(0.5) * -0.04, 0, Math.cos(0.5) * -0.04)); const q = p.project(HUD.cam); const x = (q.x * 0.5 + 0.5) * W, y = (-q.y * 0.5 + 0.5) * H; const a = smooth(ramp(t, 39.15, 39.35)) * (1 - smooth(ramp(t, 40.3, 40.5)));
      g.save(); g.globalAlpha = a; g.lineWidth = 10; g.strokeStyle = '#1fbf6a'; g.setLineDash([22, 14]); g.beginPath(); g.arc(x, y, 95, 0, 7); g.stroke(); g.setLineDash([]); g.font = FONT(38); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.strokeStyle = '#000'; g.lineWidth = 10; g.strokeText('NO STINGER', x, y + 140); g.fillText('NO STINGER', x, y + 140); g.restore(); }
  }
  const HUD = { cam: null };
  const update2 = (t, camera) => { HUD.cam = camera; return update(t, camera); };

  scene.updateMatrixWorld(true);
  return {
    scene, camRaw, update: update2, overlay,
    exposure: (t) => { const s = setOf(t >= J.LP ? t - DUR : t); return s === 'T' ? 1.1 : s === 'G' ? 0.95 : s === 'C' ? 1.05 : 1.0; },
    bloom: (t) => { const s = setOf(t >= J.LP ? t - DUR : t); return s === 'T' ? [0.85, 0.45, 0.4] : s === 'G' ? [1.6, 0.25, 0.5] : [1.4, 0.35, 0.5]; },
    post: (t) => {
      const s = setOf(t >= J.LP ? t - DUR : t);
      const ap = s === 'T' || s === 'G' ? 0.0008 : s === 'C' ? (t > 32.2 ? 0.004 : 0.0018) : s === 'K' ? 0.0016 : s === 'F' ? 0.0018 : (t >= J.H && t < J.E) ? 0.0035 : (t >= J.TB && t < 19.35) ? 0.0026 : 0.0014;
      return { thermal: 0, warp: 0, glare: 0, sat: 1.0, aperture: ap };
    },
    vignette: 0.2,
    title: { lines: ['WHAT IF EVERY', 'BEE', 'DISAPPEARED?'], hi: ['BEE', 'DISAPPEARED?'], hold: 2.2, out: 0.4 },
    cta: { lines: ['WHAT SHOULD I', 'DELETE NEXT? 👇'], t0: 40.93, t1: DUR - 0.3 },
    hilite: new Set(['BEE', 'BEES', 'EARTH', 'STINGS', 'GENIUS', 'BREAD', 'WHEAT', 'RICE', 'CORN', 'FOOD', 'WEIGHT', 'SAFE', 'EASY', 'PROBLEM', 'THREE', 'FOUR', 'POLLINATORS', 'APPLES', 'BLUEBERRIES', 'ALMONDS', 'CRASH', 'BEIGE', 'WASPS', 'HUNTING', 'VEGETARIAN', 'VEGETARIANS', 'HERE', 'CHOCOLATE', 'FLIES', 'TWIST', 'TWENTY', 'THOUSAND', 'ALONE', 'MALE', 'STING', 'STILL']),
  };
}
