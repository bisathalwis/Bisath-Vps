// "What If You Replaced Your WiFi With a Pigeon?" Episode 13 of the Big-Brain What If?, in the realistic look.
// The host (the creator's own 3D character, look unchanged) is the confident half-right "big brain", who cancels the
// internet and sends data by homing pigeon.
// Three places, joined only by whip smears and two white flashes (no hard cuts):
//   L  your living room in the mint-and-coral house: a table with a laptop and the router, a wall clock, the window with
//      the pigeon on the sill
//   X  the town from the air and the street: the flight across town (a "HOME INTERNET" bar crawls), the hawk, the car
//   S  sunny green hills, 2009: Winston flies between two small office buildings; a giant progress bar in the sky
// No logos, brands, flags, company names or real people. Everything is a pure function of t.
//
// time map (events.json: your approved voice A, 41.03 s, loops)
//   0.00 L  frame 1: you at the table, the router thrown out, the pigeon on the sill; "Genius." ................. whip 4.71
//   4.71 L  a memory card floats by the pigeon; x-ray: the chip layers; "two terabytes" ............................ whip 7.68
//   7.68 L  the card snaps onto her leg; she flies out of the window ............................................... whip 9.36
//   9.36 X  over the town: the pigeon passes a crawling HOME INTERNET bar; HALF RIGHT ............................. whip 12.12
//  12.12 L  an official-looking document pops up: RFC 1149 .......................................................... whip 14.86
//  14.86 L  problem one: the click; buffering; the wall clock spins a full hour .................................... whip 17.66
//  17.66 X  problem two: a hawk swipes the memory card; the pigeon dodges, ruffled .................................. whip 20.90
//  20.90 L  problem three: she flies straight back home and lands on the sill ...................................... whip 22.84
//  22.84 X  the street: your car, with her in a cage on the roof ..................................................... whip 25.18
//  25.18 X  "Wait." you at the kerb; she flies up; the camera cranes up into the clouds ............................. white 28.55
//  28.55 S  2009 hills: Winston, 4 GB, ~80 km; the giant bar: 4 % ...................................................... white 38.70
//  38.70 L  "Still genius. So tomorrow..." .............................................................................. whip 40.62 = frame 1
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, lerp, smooth, ramp, mulberry, std, mesh, noOcclude, clamp, canvasTex, woodTex, sph } from './core.js';
import { makeHuman, exprAt, PRESETS } from './human.js';
import { plasterTex } from './nature.js';
import { makeLeafyTree, skyDome, clapTex, shingleTex, makeBungalow, makeCar } from './town.js';
import { makeFlatTV, makeLamp, makeSofa, makeRug, windowTex } from './props.js';
import { makeCable } from './real.js';

// ---------------------------------------------------------------- timeline
const J = { FC: 3.3, IN: 4.71, TIE: 7.68, X1: 9.36, RF: 12.12, P1: 14.86, HK: 17.66, BK: 20.90, CAR: 22.84, W: 25.18, S: 28.55, L2: 38.70, LP: 40.62 };
const SJ = [
  { t: J.FC, kind: 'whip', dir: 0 },               // the pigeon -> your face
  { t: J.IN, kind: 'whip', dir: 0 },               // frame 1 -> the memory card
  { t: J.TIE, kind: 'whip', dir: 0 },              // the x-ray -> you and the pigeon
  { t: J.X1, kind: 'whip', dir: Math.PI / 2 },     // out of the window -> over the town
  { t: J.RF, kind: 'whip', dir: 0 },               // the town -> the document
  { t: J.P1, kind: 'whip', dir: 0 },               // the document -> the laptop
  { t: J.HK, kind: 'whip', dir: Math.PI / 2 },     // the clock -> the sky, the hawk
  { t: J.BK, kind: 'whip', dir: 0 },               // the sky -> the window, she flies home
  { t: J.CAR, kind: 'whip', dir: 0 },              // the sill -> the street, the car
  { t: J.W, kind: 'whip', dir: 0 },                // the car -> you at the kerb
  { t: J.S, kind: 'white', pre: 0.22, post: 0.3 }, // into the clouds -> the 2009 hills
  { t: J.L2, kind: 'white', pre: 0.2, post: 0.3 }, // the hills -> the living room
  { t: J.LP, kind: 'whip', dir: 0 },               // "So tomorrow..." -> frame 1 (the loop)
];
export const JOINS = [];
// every visible change, for the pace gate (kit/antigravity/tools/pace_check.py): nothing may stand still for more than 1.5 s
export const BEATS = [
  [0.0, 'frame 1: you at the table, the laptop, the router, the pigeon on the sill; title'], [0.6, 'you grab the router'], [0.92, 'the router flies out of shot; the laptop: NO INTERNET'],
  [1.79, 'the pigeon hops, coo'], [2.6, 'push in on the pigeon, chest puffed'], [3.3, 'snap to your face'], [3.96, '"Genius." punch, proud chin'],
  [4.71, 'whip: a memory card floats by the pigeon'], [5.04, 'it spins'], [5.6, 'x-ray: the chip layers glow'], [6.4, 'the layers stack up'], [6.76, 'tag: 2 TB'],
  [7.68, 'whip: you and the pigeon'], [8.0, 'the card flies to her leg'], [8.32, 'SNAP onto the leg band'], [8.82, 'she turns and takes off'], [9.1, 'out of the window'],
  [9.36, 'whip: over the town, the pigeon flying'], [10.1, 'the HOME INTERNET bar crawls'], [10.6, 'she zooms past it'], [11.0, 'tag: HALF RIGHT'], [11.6, 'she banks away'],
  [12.12, 'whip: a document pops up beside you'], [12.74, 'smug nod'], [13.4, 'tag: RFC 1149'], [14.2, 'push in'],
  [14.86, 'whip: the laptop'], [15.0, 'tag: PROBLEM 1'], [15.95, 'CLICK'], [16.2, 'BUFFERING, the ping counts up'], [16.5, 'pan to the clock'], [16.9, 'the clock spins a full hour; tag: PING'],
  [17.66, 'whip: the sky, the pigeon flying'], [17.74, 'tag: PROBLEM 2'], [18.3, 'a hawk dives'], [18.74, 'SWIPE: the card is gone; feathers'], [19.3, 'the hawk flies off'], [19.6, 'tag: 4 OF 9'], [20.3, 'she flaps on, ruffled'],
  [20.9, 'whip: the window, she flies in'], [21.17, 'tag: PROBLEM 3'], [21.95, 'she lands on the sill'], [22.1, 'tag: HOMING = ONE WAY'], [22.39, 'smug look'],
  [22.84, 'whip: the street, your car'], [23.6, 'the cage on the roof'], [24.3, 'the car slows'], [24.9, 'it stops at the kerb'],
  [25.18, 'whip: you at the kerb, "Wait."'], [25.4, 'finger up'], [25.8, 'you look at her'], [26.6, 'the cage opens; she flies up'], [27.2, 'crane up'], [27.9, 'into the clouds'],
  [28.55, 'white: sunny green hills, 2009'], [28.7, 'tag: PLOT TWIST'], [29.44, '"yes." punch'], [30.2, 'the first office building'], [30.3, 'tag: SOUTH AFRICA, 2009'],
  [31.8, 'push in on Winston'], [32.64, 'tag: WINSTON'], [33.22, 'he takes off'], [33.9, 'tracking over the hills'], [34.93, 'tag: 4 GB, 80 km'], [35.5, 'over a ridge'],
  [35.97, 'pull back: the giant progress bar'], [36.6, 'the bar crawls: 1 %'], [37.4, 'Winston lands on the second building'], [38.08, '4 %'], [38.12, 'tag: THE LINE: 4 %'],
  [38.7, 'white: the living room, you and the pigeon'], [39.11, 'proud chin'], [38.9, 'comment prompt'], [39.86, 'a sly look at the pigeon'], [40.2, 'she puffs her chest'], [40.62, 'whip to frame 1'],
];

const O = { L: v3(0, 0, 0), X: v3(300, 0, 0), S: v3(900, 0, 0) };
const setOf = (t) => (t >= J.X1 && t < J.RF) || (t >= J.HK && t < J.BK) || (t >= J.CAR && t < J.S) ? 'X' : t >= J.S && t < J.L2 ? 'S' : 'L';
const D2R = Math.PI / 180;
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };

// ---------------------------------------------------------------- L: the living room
const ZB = -2.0, HT = 2.7, XW = 3.0;                // back wall, ceiling height, side walls at ±XW
const TBL = v3(0.05, 0, -0.72), TOP = 1.0;          // the table, its top surface
const LAP = v3(-0.12, TOP, -0.69);                  // the laptop (base centre), its screen facing you (+z)
const LSC = LAP.clone().add(v3(0, 0.126, -0.134));  // the laptop screen's centre
const RTR = v3(0.33, TOP, -0.65);                   // the router
const WINX = 1.25, WINW = 0.9, WY0 = 0.95, WY1 = 2.0; // the window in the back wall (x 0.8..1.7)
const PIG0 = v3(1.42, WY0, -1.9);                   // the pigeon on the sill
const CLK = v3(-0.3, 1.95, ZB + 0.035);             // the wall clock
const CARDF = v3(1.22, 1.13, -1.72);                // the floating memory card (n1)
const DOC = v3(0.17, 1.48, -0.92);                  // the document (n4)
const FX = -1.6, FZ = ZB + 0.42;                    // the fireplace: centre x, front face z
const HA = v3(0.55, 0, -1.56);                      // you (behind the table)
const feetDir = (y) => v3(Math.sin(y), 0, Math.cos(y));
const loc = (pos, yaw, x, y, z) => v3(x, y, z).applyAxisAngle(v3(0, 1, 0), yaw).add(pos);
const Xp = (x, y, z) => O.X.clone().add(v3(x, y, z));
const Sp = (x, y, z) => O.S.clone().add(v3(x, y, z));
// X: the street
const ROADZ = 12, CARX = 6;                         // the road along x at z = 12; where the car stops
const HX = Xp(5.15, 0, 13.6);                       // you at the kerb (n9)
// S: the hills
const hS = (x, z) => 2.2 * Math.sin(x * 0.045 + 0.6) * Math.cos(z * 0.035) + 1.3 * Math.sin(x * 0.11 + z * 0.07) + 9 * smooth(clamp((-z - 60) / 120, 0, 1)) - 1.0;
const BA = [-30, -6], BB = [32, -10];               // the two office buildings (x, z), 10 x 7 x 6 m
const bTop = (b) => hS(b[0], b[1]) - 0.6 + 6;

// ---------------------------------------------------------------- textures
const softTex = (inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.35)') => canvasTex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, inner); gr.addColorStop(0.35, mid); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
const flameTex = canvasTex(128, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h * 0.78, 4, w / 2, h * 0.62, h * 0.6); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(0.25, 'rgba(255,200,90,0.9)'); gr.addColorStop(0.6, 'rgba(255,110,30,0.45)'); gr.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, 0); g.bezierCurveTo(w * 0.95, h * 0.45, w, h * 0.9, w / 2, h); g.bezierCurveTo(0, h * 0.9, w * 0.05, h * 0.45, w / 2, 0); g.fill(); }, { srgb: true });
const brickTex = (seed, base = [150, 78, 54]) => canvasTex(512, 512, (g, w, h) => { const r = mulberry(seed); g.fillStyle = '#8a7058'; g.fillRect(0, 0, w, h); const bh = 32, bw = 96; for (let y = 0; y < h; y += bh) for (let x = (y / bh) % 2 ? -bw / 2 : 0; x < w; x += bw) { const v = 0.8 + r() * 0.35; g.fillStyle = `rgb(${base[0] * v | 0},${base[1] * v | 0},${base[2] * v | 0})`; g.fillRect(x + 3, y + 3, bw - 6, bh - 6); } for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${0.08 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); } }, { repeat: [2, 2] });
const lawnTex = (base = '#5f8a34', rep = 14, seed = 12) => canvasTex(512, 512, (g, w, h) => { const r = mulberry(seed); g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 40000; i++) { g.fillStyle = `rgba(${70 + r() * 60},${110 + r() * 60},${30 + r() * 30},0.5)`; g.fillRect(r() * w, r() * h, 1, 3); } }, { repeat: [rep, rep] });
const concTex = () => canvasTex(256, 256, (g, w, h) => { const r = mulberry(3); g.fillStyle = '#b8b4aa'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${0.06 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); } }, { repeat: [2, 6] });
const roadTex = () => canvasTex(512, 128, (g, w, h) => { const r = mulberry(4); g.fillStyle = '#4a4a4e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(255,255,255,${0.05 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); } g.fillStyle = '#f0e6c0'; for (let x = 0; x < w; x += 64) g.fillRect(x, h / 2 - 2, 36, 4); }, { repeat: [16, 1] });
const cardTex = canvasTex(256, 320, (g, w, h) => { g.fillStyle = '#16181d'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8b040'; for (let i = 0; i < 8; i++) g.fillRect(18 + i * 28, 14, 18, 54); g.fillStyle = '#e8453c'; g.fillRect(0, 120, w, 70); g.fillStyle = '#ffffff'; g.font = '900 64px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('2 TB', w / 2, 157); g.font = '900 34px Inter'; g.fillStyle = '#9aa4b8'; g.fillText('MEMORY', w / 2, 240); });
const clockTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#fbf8f0'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 4, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = '#2a2a30'; g.stroke(); g.fillStyle = '#2a2a30'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.save(); g.translate(w / 2, h / 2); g.rotate(a); g.fillRect(-4, -h / 2 + 16, 8, i % 3 ? 16 : 28); g.restore(); } });
const docTex = canvasTex(600, 800, (g, w, h) => {
  g.fillStyle = '#fcfaf4'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a2a4a'; g.font = '700 26px Inter'; g.fillText('Network Working Group', 40, 60); g.fillText('1 April 1990', w - 210, 60);
  g.font = '900 58px Inter'; g.fillText('RFC 1149', 40, 150); g.font = '900 36px Inter'; g.fillText('IP Datagrams on', 40, 215); g.fillText('Avian Carriers', 40, 260);
  g.fillStyle = '#9aa4b8'; for (let y = 310; y < 520; y += 26) g.fillRect(40, y, w - 80 - ((y * 7) % 90), 10);
  g.save(); g.translate(w / 2 + 60, 640); g.fillStyle = '#8d96a3'; g.beginPath(); g.ellipse(0, 0, 90, 55, -0.2, 0, 7); g.fill(); g.beginPath(); g.arc(80, -50, 34, 0, 7); g.fill(); g.fillStyle = '#e8b0a0'; g.beginPath(); g.moveTo(110, -52); g.lineTo(140, -44); g.lineTo(110, -38); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(88, -58, 9, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(91, -58, 4, 0, 7); g.fill(); g.restore();
  g.fillStyle = '#e8453c'; g.font = '900 30px Inter'; g.fillText('OFFICIAL*', 40, 600); g.fillStyle = '#6a7488'; g.font = '700 20px Inter'; g.fillText("*an April Fools' joke", 40, 632); });
const STK = ['#e8453c', '#2a7de1', '#2fb58a', '#f5c400'];

// ---------------------------------------------------------------- the birds (our own cartoon pigeon and hawk)
// root at the feet, facing +z. pose({ flap, fold, tuck, yaw, pitch, roll, look:[x,y], open, puff, head:[yaw,pitch] })
function makeBird({ body = '#8d96a3', wing = '#a0a8b5', bar = '#2c2f36', neck = '#4fa07c', neck2 = '#8a5fb0', chest = null, beak = '#e8b0a0', tip = '#3a3a3a', iris = '#ff8a2a', leg = '#e06a6a', s = 1, hawk = false, name = 'pigeon' } = {}) {
  const g = new THREE.Group(), B = new THREE.Group(); g.add(B); B.scale.setScalar(s);
  const bodyM = std(body, { roughness: 0.85 }), wingM = std(wing, { roughness: 0.85 }), barM = std(bar, { roughness: 0.8 });
  const bodyMesh = mesh(B, sph(0.07, 1, 0.9, 1.5), bodyM, [0, 0.125, -0.01]); bodyMesh.rotation.x = -0.32; bodyMesh.name = name;
  const NECK = mesh(B, sph(0.05, 1, 1.15, 1), std(neck, { roughness: 0.35, metalness: 0.35 }), [0, 0.172, 0.065]); NECK.name = name;
  if (!hawk) mesh(B, sph(0.046, 1.02, 0.6, 1), std(neck2, { roughness: 0.35, metalness: 0.35 }), [0, 0.158, 0.07]);
  if (chest) mesh(B, sph(0.052, 1, 1.1, 0.8), std(chest, { roughness: 0.9 }), [0, 0.135, 0.06]);
  const HEAD = new THREE.Group(); HEAD.position.set(0, 0.215, 0.095); B.add(HEAD);
  mesh(HEAD, sph(0.038, 1, 1, 1.05), bodyM, [0, 0, 0]).name = name;
  const bk = mesh(HEAD, new THREE.ConeGeometry(hawk ? 0.012 : 0.0085, hawk ? 0.032 : 0.03, 12).rotateX(Math.PI / 2), std(beak, { roughness: 0.5 }), [0, -0.006, 0.046]);
  if (hawk) { bk.rotation.x = 0.35; mesh(HEAD, sph(0.006), std(tip), [0, -0.016, 0.058]); }
  else { mesh(HEAD, sph(0.0035), std(tip), [0, -0.006, 0.06]); mesh(HEAD, sph(0.0075, 1.2, 0.7, 1), std('#f6f2ea', { roughness: 0.9 }), [0, 0.003, 0.035]); }
  const EYES = [];
  for (const sx of [-1, 1]) { const e = new THREE.Group(); e.position.set(sx * 0.021, 0.01, 0.025); e.rotation.y = sx * 0.4; HEAD.add(e);
    mesh(e, sph(0.0125), std('#ffffff', { roughness: 0.25 }), [0, 0, 0], { cast: false });
    const ir = mesh(e, sph(0.008, 1, 1, 0.5), std(iris, { roughness: 0.3 }), [0, 0, 0.009], { cast: false });
    const pu = mesh(ir, sph(0.0042, 1, 1, 0.6), std('#0b0b0e', { roughness: 0.1 }), [0, 0, 0.003], { cast: false });
    const lid = mesh(e, new THREE.SphereGeometry(0.0132, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), bodyM, [0, 0, 0], { cast: false }); lid.rotation.x = -1.4;
    EYES.push({ e, ir, pu, lid }); }
  const BROWS = []; if (hawk) for (const sx of [-1, 1]) { const b = mesh(HEAD, new THREE.BoxGeometry(0.026, 0.006, 0.01), std('#2a1a10'), [sx * 0.02, 0.026, 0.03], { cast: false }); b.rotation.z = sx * 0.45; BROWS.push(b); }
  const WINGS = [];
  for (const sx of [-1, 1]) { const p = new THREE.Group(); p.position.set(sx * 0.062, 0.155, 0.03); B.add(p);
    const w = mesh(p, sph(1, 0.16, 0.014, 0.078), wingM, [sx * 0.145, 0, -0.015]); w.name = name; p.userData.w = w;
    for (const dz of [-0.03, 0.0]) mesh(p, new THREE.BoxGeometry(0.1, 0.004, 0.012), barM, [sx * 0.13, 0.011, dz - 0.01], { cast: false });
    mesh(p, sph(1, 0.06, 0.012, 0.05), barM, [sx * 0.27, 0, -0.03], { cast: false });
    p.rotation.order = 'XYZ'; p.userData.deco = p.children.filter((c) => c !== w); WINGS.push({ p, sx }); }
  const tail = new THREE.Group(); tail.position.set(0, 0.105, -0.11); B.add(tail);
  mesh(tail, new THREE.BoxGeometry(hawk ? 0.08 : 0.07, 0.01, 0.1), wingM, [0, 0, -0.05]).name = name; mesh(tail, new THREE.BoxGeometry(hawk ? 0.08 : 0.07, 0.011, 0.02), barM, [0, 0, -0.095], { cast: false }); tail.rotation.x = -0.22;
  const LEGS = [];
  for (const sx of [-1, 1]) { const L = new THREE.Group(); L.position.set(sx * 0.022, 0.075, 0.0); B.add(L);
    mesh(L, new THREE.CylinderGeometry(0.0055, 0.006, 0.075, 8), std(leg, { roughness: 0.6 }), [0, -0.0375, 0]);
    for (const a of [-0.45, 0, 0.45]) { const toe = mesh(L, new THREE.BoxGeometry(0.005, 0.004, 0.03), std(leg, { roughness: 0.6 }), [0, -0.073, 0.012]); toe.rotation.y = a; toe.position.x = Math.sin(a) * 0.012; }
    mesh(L, new THREE.BoxGeometry(0.004, 0.004, 0.016), std(leg), [0, -0.073, -0.009]);
    LEGS.push(L); }
  // the memory card on her leg (cartoon size, so it reads on screen) and the band that holds it
  const CARD = new THREE.Group(); CARD.position.set(0.0, -0.035, 0.009); LEGS[0].add(CARD);
  mesh(CARD, new THREE.TorusGeometry(0.0085, 0.0022, 6, 14).rotateX(Math.PI / 2), std('#ffd23a', { roughness: 0.4 }), [0, 0, -0.009], { cast: false });
  mesh(CARD, new THREE.BoxGeometry(0.028, 0.036, 0.003), std(0xffffff, { map: cardTex, roughness: 0.4 }), [0, -0.004, 0.003], { cast: false }).name = 'memory card';
  CARD.visible = false;
  function pose(o = {}) {
    const fold = o.fold ?? 1, flap = o.flap ?? 0, tuck = o.tuck ?? 0;
    WINGS.forEach(({ p, sx }) => { p.rotation.set(0.05 * fold, sx * Math.PI / 2 * fold * 0.94, sx * (flap * (1 - fold) + 0.06 * fold)); const w = p.userData.w; w.scale.set(lerp(1, 0.62, fold), 1, lerp(1, 0.62, fold)); w.position.set(sx * lerp(0.145, 0.085, fold), -0.012 * fold, -0.015); w.rotation.x = Math.PI / 2 * fold; p.userData.deco.forEach((d) => { d.visible = fold < 0.5; }); });
    LEGS.forEach((L) => { L.rotation.x = -1.25 * tuck; });
    tail.rotation.x = -0.22 + 0.25 * (1 - fold);
    const hd = o.head || [0, 0]; HEAD.rotation.set(hd[1], hd[0], 0);
    HEAD.position.set(0, 0.215 + (o.bob || 0), 0.095 + (o.bob || 0) * 0.6);
    NECK.scale.setScalar(1 + 0.25 * (o.puff || 0)); bodyMesh.scale.set(1 + 0.08 * (o.puff || 0), 1 + 0.08 * (o.puff || 0), 1);
    const lk = o.look || [0, 0], open = o.open ?? 1;
    EYES.forEach(({ ir, lid }) => { ir.position.set(0.004 * lk[0], 0.004 * lk[1], 0.009); lid.rotation.x = lerp(-1.4, 0.15, clamp(1 - open, 0, 1)); lid.visible = open < 0.98; });
    BROWS.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * 0.45 * (o.angry ?? 1); });
    B.rotation.set(o.pitch || 0, 0, o.roll || 0);
  }
  pose();
  return { g, B, pose, CARD, HEAD };
}
// a flight path from keys [t, [x, y, z]] (smooth), plus its direction
function pathAt(keys, t) {
  const n = keys.length; if (t <= keys[0][0]) return v3(...keys[0][1]); if (t >= keys[n - 1][0]) return v3(...keys[n - 1][1]);
  let i = 0; while (keys[i + 1][0] < t) i++;
  const P = (j) => v3(...keys[clamp(j, 0, n - 1)][1]), T = (j) => keys[clamp(j, 0, n - 1)][0];
  const u = (t - T(i)) / (T(i + 1) - T(i)), dt = T(i + 1) - T(i);
  const m0 = P(i + 1).sub(P(i - 1)).divideScalar(Math.max(1e-3, T(i + 1) - T(i - 1))).multiplyScalar(i === 0 ? 0 : dt);
  const m1 = P(i + 2).sub(P(i)).divideScalar(Math.max(1e-3, T(i + 2) - T(i))).multiplyScalar(i + 1 === n - 1 ? 0 : dt);
  const u2 = u * u, u3 = u2 * u;
  return P(i).multiplyScalar(2 * u3 - 3 * u2 + 1).add(m0.multiplyScalar(u3 - 2 * u2 + u)).add(P(i + 1).multiplyScalar(-2 * u3 + 3 * u2)).add(m1.multiplyScalar(u3 - u2));
}
const flyPose = (keys, t, k = 26, amp = 0.95) => { const p = pathAt(keys, t), q = pathAt(keys, t + 0.04), d = q.sub(p); const hz = Math.hypot(d.x, d.z); return { pos: p, yaw: Math.atan2(d.x, d.z), pitch: hz > 1e-5 ? clamp(-Math.atan2(d.y, hz), -0.8, 0.8) : 0, flap: amp * Math.sin(t * k) }; };

// =====================================================================================================================
export function buildWorld(renderer, EVENTS, LINES) {
  const DUR = EVENTS.scene_end;
  JOINS.length = 0; JOINS.push(...SJ);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#dfe8e4', 0.0);
  const SETS = {};
  const mk = (k) => { const g = new THREE.Group(); g.position.copy(O[k]); scene.add(g); SETS[k] = g; return g; };
  const sTex = softTex();

  // ---------------------------------------------------------------- sky + lights
  const SUN = v3(0.55, 0.6, -0.6).normalize();
  const sky = skyDome('#5d93d6', '#a9cdee', '#f1e6d2', SUN); sky.material.fog = false; noOcclude(sky); scene.add(sky); sky.frustumCulled = false;
  { const pm = new THREE.PMREMGenerator(renderer); const es = new THREE.Scene(); es.add(new THREE.Mesh(sky.geometry, sky.material)); const gnd = new THREE.Mesh(new THREE.CircleGeometry(800, 32), new THREE.MeshBasicMaterial({ color: '#9a9284' })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -5; es.add(gnd); scene.environment = pm.fromScene(es, 0.02, 0.1, 3000).texture; pm.dispose(); }
  const hemi = new THREE.HemisphereLight('#e8f2ff', '#a08a70', 0.7); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff0d8', 2.6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02; key.shadow.radius = 3;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#cfe0ff', 0.5); scene.add(fill, fill.target);
  const ceil = new THREE.PointLight('#ffe2b8', 0, 0, 1.6); scene.add(ceil);
  const fireL = new THREE.PointLight('#ff8a3a', 0, 0, 1.6); scene.add(fireL);
  const deskL = new THREE.PointLight('#fff2dc', 0, 0, 2); scene.add(deskL);
  const placeDir = (L, pos, tgt) => { L.position.copy(pos); L.target.position.copy(tgt); L.target.updateMatrixWorld(); };

  function makeFire(parent, pos, s = 1) {
    const g = new THREE.Group(); g.position.copy(pos); g.scale.setScalar(s); parent.add(g);
    const logM = std('#4a2e1a', { roughness: 0.9 }), emb = new THREE.MeshStandardMaterial({ color: '#2a1408', emissive: '#ff5a10', emissiveIntensity: 1.2, roughness: 0.9 });
    for (const [x, ry] of [[-0.05, 0.4], [0.06, -0.5], [0, 1.5]]) { const l = mesh(g, new THREE.CylinderGeometry(0.05, 0.055, 0.42, 10), x === 0 ? emb : logM, [x, 0.06 + (x === 0 ? 0.07 : 0), 0]); l.rotation.set(0, ry, Math.PI / 2); l.name = 'logs'; }
    const FL = [];
    for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ map: flameTex, color: i % 3 ? '#ffb040' : '#ffe08a', transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); f.position.set((i - 4) * 0.04, 0.06, ((i * 7) % 3 - 1) * 0.04); f.userData.noOcclude = true; f.userData.noDepth = true; g.add(f); FL.push(f); }
    return (w, cam) => { const cp = cam.position.clone(); g.worldToLocal(cp); FL.forEach((f, i) => { const fl = 0.75 + 0.25 * Math.sin(w * (9 + i) + i * 2) + 0.12 * Math.sin(w * 23 + i * 3); f.scale.set((0.13 + 0.04 * (i % 3)) * (0.9 + 0.1 * Math.sin(w * 17 + i)), (0.26 + 0.1 * (i % 2)) * fl, 1); f.rotation.set(0, Math.atan2(cp.x - f.position.x, cp.z - f.position.z), 0); }); };
  }
  // a canvas texture that redraws only when its state changes
  function liveTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; let k0 = ''; return { tex: t, set: (st) => { const k = JSON.stringify(st); if (k === k0) return; k0 = k; draw(c.getContext('2d'), w, h, st); t.needsUpdate = true; } }; }
  // a progress bar sign (n3 the home internet; n12 the office line)
  const barDraw = (g, W, H, st) => {
    g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(14,18,34,0.92)'; g.beginPath(); g.roundRect(8, 8, W - 16, H - 16, 40); g.fill(); g.lineWidth = 10; g.strokeStyle = '#ffffff'; g.stroke();
    g.fillStyle = '#ffffff'; g.font = '900 64px Inter'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(st.label, 50, 78);
    g.fillStyle = '#2a3040'; g.beginPath(); g.roundRect(50, 140, W - 100, 70, 35); g.fill();
    g.fillStyle = st.col; g.beginPath(); g.roundRect(50, 140, Math.max(70, (W - 100) * st.k), 70, 35); g.fill();
    g.textAlign = 'right'; g.fillStyle = '#ffd23a'; g.font = '900 64px Inter'; g.fillText(st.txt, W - 50, 78); g.textAlign = 'left';
  };
  function makeBarSign(parent, w) { const lt = liveTex(1200, 250, barDraw); const m = mesh(parent, new THREE.PlaneGeometry(w, w * 250 / 1200), new THREE.MeshBasicMaterial({ map: lt.tex, transparent: true, toneMapped: false, side: THREE.DoubleSide }), [0, 0, 0], { cast: false }); noOcclude(m); m.name = 'progress bar'; return { m, set: lt.set }; }

  // ================================================================ L: the living room
  const LG = mk('L');
  const floor = mesh(LG, new THREE.PlaneGeometry(2 * XW, 5.2).rotateX(-Math.PI / 2), std(0xffffff, { map: (() => { const t = woodTex('#b07a4a', { planks: 9, seed: 5 }); t.repeat.set(2, 2); return t; })(), roughness: 0.55 }), [0, 0, 0.6], { cast: false });
  floor.userData.ground = true; floor.name = 'living-room floor';
  const wallM = std(0xffffff, { map: plasterTex('#bfe9dc', 21), roughness: 0.92 });
  const BACK = new THREE.Group(); LG.add(BACK);
  const wallPiece = (w, h, x, y) => mesh(BACK, new THREE.BoxGeometry(w, h, 0.08), wallM, [x, y, ZB - 0.04]);
  { const x0 = WINX - WINW / 2, x1 = WINX + WINW / 2;
    wallPiece(x0 + XW, HT, (x0 - XW) / 2, HT / 2); wallPiece(XW - x1, HT, (XW + x1) / 2, HT / 2);
    wallPiece(WINW, WY0, WINX, WY0 / 2); wallPiece(WINW, HT - WY1, WINX, (HT + WY1) / 2); }
  const frameM = std('#ffffff', { roughness: 0.45 });
  for (const [w, h, x, y] of [[WINW + 0.12, 0.07, WINX, WY1], [0.07, WY1 - WY0, WINX - WINW / 2, (WY0 + WY1) / 2], [0.07, WY1 - WY0, WINX + WINW / 2, (WY0 + WY1) / 2]]) mesh(BACK, new THREE.BoxGeometry(w, h, 0.06), frameM, [x, y, ZB + 0.01]);
  mesh(BACK, new THREE.BoxGeometry(WINW + 0.2, 0.04, 0.2), frameM, [WINX, WY0 - 0.02, ZB + 0.09]).name = 'windowsill';
  // the window is open (the sash pushed up), so she can fly in and out
  mesh(BACK, new THREE.BoxGeometry(WINW - 0.04, 0.05, 0.05), frameM, [WINX, WY1 - 0.06, ZB - 0.02]);
  const SIDEW = []; for (const s of [-1, 1]) SIDEW.push(mesh(LG, new THREE.BoxGeometry(0.1, HT, 5.2), wallM, [s * (XW + 0.05), HT / 2, 0.6]));
  const ceilM = mesh(LG, new THREE.BoxGeometry(2 * XW + 0.2, 0.1, 5.2), std('#f6f2ea', { roughness: 0.95 }), [0, HT + 0.05, 0.6], { cast: false });
  mesh(LG, new THREE.BoxGeometry(2 * XW, 0.1, 0.02), std('#ffffff'), [0, 0.05, ZB + 0.01]);
  const pend = new THREE.Group(); pend.position.set(-0.9, HT, 0.6); LG.add(pend);
  mesh(pend, new THREE.CylinderGeometry(0.004, 0.004, 0.55, 6), std('#333'), [0, -0.27, 0]);
  mesh(pend, new THREE.SphereGeometry(0.17, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), std('#ff9f8f', { roughness: 0.5, side: THREE.DoubleSide }), [0, -0.55, 0]);
  const brickM = std(0xffffff, { map: brickTex(31), roughness: 0.95 });
  { const B = new THREE.Group(); B.position.set(FX, 0, 0); LG.add(B); const d = FZ - ZB, zc = (FZ + ZB) / 2;
    for (const s of [-1, 1]) mesh(B, new THREE.BoxGeometry(0.35, HT, d), brickM, [s * 0.575, HT / 2, zc]).name = 'fireplace';
    mesh(B, new THREE.BoxGeometry(0.8, HT - 0.85, d), brickM, [0, (HT + 0.85) / 2, zc]).name = 'fireplace';
    mesh(B, new THREE.BoxGeometry(0.8, 0.85, 0.06), std('#2a1a12', { roughness: 0.95 }), [0, 0.425, ZB + 0.03]);
    mesh(B, new THREE.BoxGeometry(1.7, 0.06, d + 0.22), std('#f6f1e8', { roughness: 0.4 }), [0, 1.16, zc + 0.08]).name = 'mantel';
    mesh(B, new THREE.BoxGeometry(1.5, 0.04, 0.32), std('#5a5550', { roughness: 0.8 }), [0, 0.02, FZ + 0.16]).name = 'hearth';
    for (const [x, c] of [[-0.5, '#ffd23f'], [0.45, '#2fb5a0']]) mesh(B, new RoundedBoxGeometry(0.12, 0.22, 0.12, 2, 0.03), std(c, { roughness: 0.5 }), [x, 1.3, zc + 0.05]); }
  const fireLR = makeFire(LG, v3(FX, 0.0, ZB + 0.2), 0.95);
  // the table
  const tblM = std(0xffffff, { map: woodTex('#c08a5a', { planks: 4, seed: 9 }), roughness: 0.5 });
  mesh(LG, new RoundedBoxGeometry(1.0, 0.04, 0.62, 2, 0.01), tblM, [TBL.x, TOP - 0.02, TBL.z]).name = 'table';
  for (const [x, z] of [[-0.44, -0.25], [0.44, -0.25], [-0.44, 0.25], [0.44, 0.25]]) mesh(LG, new THREE.CylinderGeometry(0.022, 0.018, TOP - 0.04, 10), std('#8a5a3a', { roughness: 0.6 }), [TBL.x + x, (TOP - 0.04) / 2, TBL.z + z]).name = 'table leg';
  // the laptop (our own; no logo): its screen faces you
  const lapScr = liveTex(512, 320, (g, W, H, st) => {
    g.fillStyle = st.mode === 'off' ? '#1a1d24' : '#f4f6fa'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (st.mode === 'noinet') { g.fillStyle = '#e8453c'; g.font = '900 120px Inter'; g.fillText('×', W / 2, 120); g.fillStyle = '#1a2a4a'; g.font = '900 44px Inter'; g.fillText('NO INTERNET', W / 2, 220); }
    else if (st.mode === 'pigeon') { g.fillStyle = '#1fbf6a'; g.font = '900 40px Inter'; g.fillText('PIGEON NETWORK', W / 2, 120); g.fillStyle = '#1a2a4a'; g.font = '900 34px Inter'; g.fillText('CONNECTED', W / 2, 190); }
    else if (st.mode === 'video') { g.fillStyle = '#2a3a5a'; g.fillRect(30, 30, W - 60, H - 90); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(W / 2 - 34, 105); g.lineTo(W / 2 + 46, 150); g.lineTo(W / 2 - 34, 195); g.fill(); g.fillStyle = '#9aa4b8'; g.fillRect(30, H - 45, W - 60, 10);
      if (st.cursor) { const cx = W / 2 + 10, cy = 160, k = st.click ? 0.85 : 1; g.save(); g.translate(cx, cy); g.scale(k, k); g.fillStyle = '#111'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 56); g.lineTo(14, 44); g.lineTo(26, 68); g.lineTo(36, 63); g.lineTo(24, 40); g.lineTo(42, 40); g.closePath(); g.stroke(); g.fill(); g.restore(); if (st.click) { g.strokeStyle = '#ffd23a'; g.lineWidth = 6; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26); g.lineTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44); g.stroke(); } } } }
    else if (st.mode === 'buffer') { g.fillStyle = '#2a3a5a'; g.fillRect(30, 30, W - 60, H - 90); g.lineWidth = 12; g.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + st.spin; g.strokeStyle = `rgba(255,255,255,${0.2 + 0.8 * (i / 8)})`; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * 30, 120 + Math.sin(a) * 30); g.lineTo(W / 2 + Math.cos(a) * 52, 120 + Math.sin(a) * 52); g.stroke(); }
      g.fillStyle = '#ffffff'; g.font = '900 30px Inter'; g.fillText('BUFFERING...', W / 2, 205); g.fillStyle = '#ffd23a'; g.font = '900 28px Inter'; g.fillText(`PING: ${st.ping.toLocaleString('en-US')} ms`, W / 2, 245); }
  });
  const LAPG = new THREE.Group(); LAPG.position.copy(LAP); LG.add(LAPG);
  { const al = std('#c9ccd2', { metalness: 0.7, roughness: 0.35 });
    mesh(LAPG, new RoundedBoxGeometry(0.34, 0.016, 0.23, 2, 0.006), al, [0, 0.008, 0]).name = 'laptop';
    mesh(LAPG, new THREE.BoxGeometry(0.3, 0.002, 0.1), std('#2a2d33', { roughness: 0.6 }), [0, 0.0165, -0.03], { cast: false });
    const lid = new THREE.Group(); lid.position.set(0, 0.016, -0.112); lid.rotation.x = -0.2; LAPG.add(lid);
    mesh(lid, new RoundedBoxGeometry(0.34, 0.225, 0.01, 2, 0.006), al, [0, 0.1125, -0.005]).name = 'laptop';
    mesh(lid, new THREE.PlaneGeometry(0.31, 0.194), new THREE.MeshBasicMaterial({ map: lapScr.tex, toneMapped: false }), [0, 0.1125, 0.0006], { cast: false }); }
  // the router (no logo), its cable cut
  const ROUT = new THREE.Group(); LG.add(ROUT);
  { mesh(ROUT, new RoundedBoxGeometry(0.2, 0.035, 0.13, 2, 0.01), std('#1e2026', { roughness: 0.4 }), [0, 0.0175, 0]).name = 'router';
    for (const x of [-0.07, 0, 0.07]) { const a = mesh(ROUT, new THREE.CylinderGeometry(0.005, 0.006, 0.13, 8), std('#1e2026'), [x, 0.09, -0.05]); a.rotation.z = x * 3; }
    for (let i = 0; i < 4; i++) mesh(ROUT, new THREE.BoxGeometry(0.008, 0.004, 0.003), new THREE.MeshStandardMaterial({ color: '#2a4a2a', emissive: '#7fff7a', emissiveIntensity: 1.5 }), [-0.06 + i * 0.03, 0.022, 0.066], { cast: false }); }
  LG.add(makeCable([RTR.clone().add(v3(0.0, 0.01, -0.06)), RTR.clone().add(v3(0.02, 0.003, -0.15)), RTR.clone().add(v3(0.05, 0.003, -0.24))], 0.004));
  // the wall clock
  const CLOCK = new THREE.Group(); CLOCK.position.copy(CLK); LG.add(CLOCK);
  mesh(CLOCK, new THREE.CylinderGeometry(0.17, 0.17, 0.03, 40).rotateX(Math.PI / 2), std('#2a2a30', { roughness: 0.4 }), [0, 0, 0]).name = 'wall clock';
  mesh(CLOCK, new THREE.CircleGeometry(0.155, 40), std(0xffffff, { map: clockTex, roughness: 0.6 }), [0, 0, 0.016], { cast: false });
  const hand = (len, w) => { const p = new THREE.Group(); p.position.z = 0.02; CLOCK.add(p); mesh(p, new THREE.BoxGeometry(w, len, 0.004), std('#1a1a1e'), [0, len / 2 - 0.01, 0], { cast: false }); return p; };
  const HOUR = hand(0.08, 0.012), MIN = hand(0.125, 0.008);
  mesh(CLOCK, new THREE.CylinderGeometry(0.01, 0.01, 0.01, 12).rotateX(Math.PI / 2), std('#e8453c'), [0, 0, 0.025], { cast: false });
  // the floating memory card (n1), with its x-ray layers
  const CARDBIG = new THREE.Group(); CARDBIG.position.copy(CARDF); LG.add(CARDBIG);
  const cShell = new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.4, transparent: true, opacity: 1 });
  mesh(CARDBIG, new THREE.BoxGeometry(0.11, 0.15, 0.008), cShell, [0, 0, 0], { cast: false }).name = 'memory card';
  const LAYERS = []; for (let i = 0; i < 4; i++) { const m = new THREE.MeshStandardMaterial({ color: STK[i], emissive: STK[i], emissiveIntensity: 0.9, transparent: true, depthTest: false }); const l = mesh(CARDBIG, new THREE.BoxGeometry(0.08, 0.1, 0.0012), m, [0, -0.01, 0], { cast: false }); l.renderOrder = 6; LAYERS.push(l); }
  // the document (n4)
  const DOCM = mesh(LG, new THREE.PlaneGeometry(0.33, 0.44), new THREE.MeshStandardMaterial({ map: docTex, roughness: 0.8, side: THREE.DoubleSide }), [DOC.x, DOC.y, DOC.z], { cast: false }); DOCM.name = 'document'; noOcclude(DOCM);
  // the pigeon (L): she lives here
  const PG = makeBird({ name: 'pigeon', s: 1.35 }); LG.add(PG.g);
  const FEATH = []; for (let i = 0; i < 9; i++) { const f = mesh(scene, new THREE.PlaneGeometry(0.035, 0.012), std('#a0a8b5', { side: THREE.DoubleSide, roughness: 0.9 }), [0, -50, 0], { cast: false }); f.userData.noOcclude = true; FEATH.push(f); }
  // the rest of the room: a TV, a lamp, a sofa, a rug; the garden outside the window
  const tvOff = canvasTex(16, 16, (g, w, h) => { g.fillStyle = '#0c0d10'; g.fillRect(0, 0, w, h); });
  const TV = makeFlatTV(tvOff); TV.g.position.set(-XW + 0.3, 0, -0.35); TV.g.rotation.y = Math.PI / 2; LG.add(TV.g);
  const lamp = makeLamp('#ffe6b0'); lamp.position.set(2.45, 0, -1.6); LG.add(lamp);
  const sofa = makeSofa('#ff9f8f'); sofa.position.set(-XW + 0.55, 0, 1.25); sofa.rotation.y = Math.PI / 2; LG.add(sofa);
  const rug = makeRug(1.5, 1.0, '#ffd23f', '#e0785e'); rug.position.set(-1.2, 0.003, 0.35); rug.receiveShadow = true; LG.add(rug);
  { mesh(LG, new THREE.PlaneGeometry(40, 20).rotateX(-Math.PI / 2), std(0xffffff, { map: lawnTex(), roughness: 0.95 }), [0, -0.05, ZB - 10.2], { cast: false });
    const q = mulberry(5); for (const [x, z, s] of [[5.2, -7.5, 1.0], [-1.5, -9, 1.1], [8, -11, 0.9], [2.4, -14, 1.2]]) { const tr = makeLeafyTree(q, s); tr.position.set(x, 0, z); LG.add(tr); } }

  // ================================================================ X: the town (from the air) and the street
  const XG = mk('X');
  const lawnX = mesh(XG, new THREE.PlaneGeometry(260, 220).rotateX(-Math.PI / 2), std(0xffffff, { map: lawnTex('#5f8a34', 60), roughness: 0.95 }), [0, 0, 0], { cast: false }); lawnX.userData.ground = true; lawnX.name = 'lawn';
  mesh(XG, new THREE.PlaneGeometry(260, 5).rotateX(-Math.PI / 2), std(0xffffff, { map: roadTex(), roughness: 0.9 }), [0, 0.006, ROADZ], { cast: false }).name = 'road';
  mesh(XG, new THREE.PlaneGeometry(5, 220).rotateX(-Math.PI / 2), std('#4a4a4e', { roughness: 0.9 }), [-30, 0.005, 0], { cast: false });
  mesh(XG, new THREE.PlaneGeometry(260, 1.6).rotateX(-Math.PI / 2), std(0xffffff, { map: concTex(), roughness: 0.85 }), [0, 0.012, ROADZ + 3.3], { cast: false });
  const HOUSE = new THREE.Group(); XG.add(HOUSE);
  { const clapM = std(0xffffff, { map: clapTex('#8fd6c0', 77), roughness: 0.85 });
    mesh(HOUSE, new THREE.BoxGeometry(7.0, 3.0, 6.0), clapM, [0, 1.9, 0]).name = 'house';
    mesh(HOUSE, new THREE.BoxGeometry(7.1, 0.4, 6.1), std('#8a7a6a', { roughness: 0.95 }), [0, 0.2, 0]);
    for (const x of [-2.2, 2.2]) { mesh(HOUSE, new THREE.BoxGeometry(1.2, 1.1, 0.06), std('#dff2ff', { roughness: 0.1, metalness: 0.2 }), [x, 2.0, 3.0]); mesh(HOUSE, new THREE.BoxGeometry(1.32, 1.22, 0.04), frameM, [x, 2.0, 2.99]); }
    mesh(HOUSE, new THREE.BoxGeometry(1.0, 2.1, 0.06), std('#e0785e', { roughness: 0.6 }), [0.5, 1.45, 3.02]);
    const sh = new THREE.Shape(); sh.moveTo(-3.5, 0); sh.lineTo(3.5, 0); sh.lineTo(0, 1.8); sh.closePath();
    const rg = new THREE.ExtrudeGeometry(sh, { depth: 7.6, bevelEnabled: false }); rg.translate(0, 0, -3.8); rg.rotateY(Math.PI / 2);
    mesh(HOUSE, rg, std(0xffffff, { map: shingleTex('#6a4e44', 9), roughness: 0.85 }), [0, 3.4, 0]).name = 'roof';
    mesh(HOUSE, new THREE.BoxGeometry(0.7, 3.0, 0.7), std(0xffffff, { map: brickTex(32), roughness: 0.95 }), [-1.1, 4.5, 1.0]); }
  { const q = mulberry(8); const PAST = ['#ffc98a', '#c7b3f0', '#ffd6e0', '#9ccff5', '#ffe08a', '#b9e48f', '#ff9f8f'];
    let k = 0; for (let ix = -6; ix <= 8; ix++) for (const z of [-14, -2, 26, 38]) { const x = ix * 12 + (z % 7); if (Math.abs(x) < 6 && z === -2) continue; if (Math.abs(x + 30) < 6) continue; const b = makeBungalow(q, { color: PAST[k++ % PAST.length] }); b.position.set(x, 0, z); if (z > ROADZ) b.rotation.y = Math.PI; XG.add(b); }
    for (let i = 0; i < 60; i++) { const tr = makeLeafyTree(q, 0.9 + q() * 0.5); const x = -80 + q() * 180, z = -40 + q() * 100; if (Math.abs(z - ROADZ) < 4 || Math.abs(x + 30) < 4 || (Math.abs(x) < 5 && Math.abs(z) < 5) || (Math.abs(x - CARX) < 10 && z > ROADZ - 3 && z < ROADZ + 16)) continue; tr.position.set(x, 0, z); XG.add(tr); } }
  const CAR = makeCar('#ff9f8f'); XG.add(CAR); CAR.traverse((o) => { if (o.isMesh) o.name = 'car'; });
  const CAGE = new THREE.Group(); CAR.add(CAGE); CAGE.position.set(0.3, 1.52, 0);
  { const wm = std('#d8dce2', { metalness: 0.8, roughness: 0.3 });
    mesh(CAGE, new THREE.BoxGeometry(0.5, 0.02, 0.36), std('#8a6a4a', { roughness: 0.7 }), [0, 0.01, 0]);
    for (let i = 0; i <= 8; i++) for (const z of [-0.17, 0.17]) mesh(CAGE, new THREE.CylinderGeometry(0.004, 0.004, 0.36, 6), wm, [-0.24 + i * 0.06, 0.19, z]);
    for (let i = 0; i <= 5; i++) mesh(CAGE, new THREE.CylinderGeometry(0.004, 0.004, 0.36, 6), wm, [-0.24, 0.19, -0.15 + i * 0.06]);
    mesh(CAGE, new THREE.BoxGeometry(0.5, 0.02, 0.36), std('#8a6a4a', { roughness: 0.7 }), [0, 0.37, 0]).name = 'cage'; }
  const DOORC = new THREE.Group(); DOORC.position.set(0.24, 0.02, -0.17); CAGE.add(DOORC);
  { const wm = std('#d8dce2', { metalness: 0.8, roughness: 0.3 }); for (let i = 0; i <= 5; i++) mesh(DOORC, new THREE.CylinderGeometry(0.004, 0.004, 0.34, 6), wm, [0, 0.17, 0.02 + i * 0.06]); }
  const PX = makeBird({ name: 'pigeon', s: 1.35 }); XG.add(PX.g);
  const HAWK = makeBird({ name: 'hawk', hawk: true, body: '#7a5233', wing: '#8a5f3a', bar: '#3a2412', neck: '#7a5233', chest: '#efe2c4', beak: '#f0c040', tip: '#2a2a2a', iris: '#ffcc22', leg: '#f0c040', s: 2.3 }); XG.add(HAWK.g);
  const HCARD = new THREE.Group(); HAWK.g.add(HCARD); mesh(HCARD, new THREE.BoxGeometry(0.028, 0.036, 0.003), std(0xffffff, { map: cardTex, roughness: 0.4 }), [0, 0, 0], { cast: false }).name = 'memory card';
  const bar1 = makeBarSign(XG, 6); bar1.m.position.set(9.5, 10.3, -6);
  const CLOUDS = []; { const q = mulberry(41); for (let i = 0; i < 26; i++) { const c = mesh(XG, new THREE.PlaneGeometry(1, 0.6), new THREE.MeshBasicMaterial({ map: sTex, transparent: true, depthWrite: false, opacity: 0.95, toneMapped: false }), [CARX + 1 + (q() - 0.5) * 30, 30 + q() * 22, ROADZ - 4 + (q() - 0.5) * 30], { cast: false }); const s = 10 + q() * 14; c.scale.set(s, s, 1); noOcclude(c); CLOUDS.push(c); } }

  // ================================================================ S: sunny green hills, 2009 (generic: no company names, logos or flags)
  const SG = mk('S');
  { const geo = new THREE.PlaneGeometry(420, 420, 140, 140).rotateX(-Math.PI / 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hS(p.getX(i), p.getZ(i))); geo.computeVertexNormals();
    const t = mesh(SG, geo, std(0xffffff, { map: lawnTex('#6a9a3a', 70, 19), roughness: 0.95 }), [0, 0, 0], { cast: false }); t.userData.ground = true; t.name = 'hills'; }
  const wtex = windowTex(3, { lit: 0.1, warm: 0.2, cols: 6, rows: 3, wall: '#f2efe6' });
  const BLD = [];
  for (const b of [BA, BB]) { const g = new THREE.Group(); g.position.set(b[0], hS(b[0], b[1]) - 0.6, b[1]); SG.add(g); BLD.push(g);
    const wm = std(0xffffff, { map: wtex, roughness: 0.7 });
    mesh(g, new THREE.BoxGeometry(10, 6, 7), [std('#f2efe6', { roughness: 0.8 }), std('#f2efe6', { roughness: 0.8 }), std('#d8d4ca'), std('#d8d4ca'), wm, wm], [0, 3, 0]).name = 'office building';
    mesh(g, new THREE.BoxGeometry(10.4, 0.3, 7.4), std('#b8b4aa', { roughness: 0.8 }), [0, 6.1, 0]);
    mesh(g, new THREE.BoxGeometry(1.6, 2.2, 0.1), std('#3a5a8a', { roughness: 0.3, metalness: 0.4 }), [0, 1.1, 3.52]);
    mesh(g, new THREE.BoxGeometry(1.2, 0.8, 1.2), std('#c8c4ba'), [3, 6.6, -1.5]); }
  { const q = mulberry(17); for (let i = 0; i < 90; i++) { const x = -150 + q() * 300, z = -120 + q() * 170; if (Math.abs(x - BA[0]) < 9 && Math.abs(z - BA[1]) < 8) continue; if (Math.abs(x - BB[0]) < 9 && Math.abs(z - BB[1]) < 8) continue; const tr = makeLeafyTree(q, 1.0 + q() * 0.8, i % 3 ? 0x4a8a2c : 0x6a8a2a); tr.position.set(x, hS(x, z) - 0.2, z); SG.add(tr); } }
  const WIN = makeBird({ name: 'Winston', body: '#6c7480', wing: '#7c8490', bar: '#22252c', neck: '#3f9a70', neck2: '#7a4fa8', s: 1.35 }); SG.add(WIN.g); WIN.CARD.visible = true;
  const bar2 = makeBarSign(SG, 14); bar2.m.position.set(27, bTop(BB) + 10, -26);

  // ================================================================ the host
  const host = makeHuman(PRESETS.host, 7); scene.add(host.root);
  host.root.traverse((o) => { if (o.material && o.material.sheen !== undefined && o.material.emissive) o.material.emissive.multiplyScalar(0.25); });
  const lowestY = (o) => { let m = 1e9; const v = v3(); o.traverse((c) => { if (!c.isMesh || c.material.depthWrite === false) return; const p = c.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(c.matrixWorld); m = Math.min(m, v.y); } }); return m; };
  for (let i = 0; i < 6; i++) host.update(0, { pos: v3(), yaw: 0 });
  host.root.updateMatrixWorld(true);
  const SOLE = -Math.min(lowestY(host.legs.L.kn), lowestY(host.legs.R.kn));
  let poseT = null;
  const pose = (t, o) => { const n = poseT === null || Math.abs(t - poseT) > 0.2 ? 8 : 1; poseT = t; for (let i = 0; i < n; i++) { host.update(t, o); host.root.updateMatrixWorld(true); } host.root.visible = true; };
  const headW = () => host.head.getWorldPosition(v3());
  const VO = EVENTS.vo;
  const talkAt = (t) => { for (const k in VO) { const L = LINES[k]; if (!L || !L.env) continue; const s = VO[k]; if (t >= s && t < s + L.duration) return clamp(L.env[Math.min(L.env.length - 1, Math.floor((t - s) * 60))] * 1.1, 0, 1); } return 0; };
  const EXL = [[0, 'smug'], [0.6, 'excited'], [1.6, 'proud'], [2.6, 'smug'], [3.96, 'proudChin'], [4.71, 'proud'], [7.68, 'smug'], [9.0, 'excited'],
    [12.12, 'smug'], [12.74, 'proudChin'], [13.6, 'smug'], [14.86, 'deadpan'], [16.0, 'worried'], [20.9, 'deadpan'], [22.2, 'nervous'],
    [25.18, 'shock'], [25.5, 'excited'], [25.8, 'sly'], [26.6, 'excited'], [38.7, 'proudChin'], [39.86, 'sly']];
  const LOOPEX = [[-9, 'smug']];
  const REST = [0.06, 0.12, 0.3, 0];
  const FKP = {
    rest: { L: { fk: REST, grip: 0.35 }, R: { fk: REST, grip: 0.35 } },
    spread: { L: { fk: [0.25, 1.2, 0.25, 0], spread: 1, grip: 0.05 }, R: { fk: [0.25, 1.2, 0.25, 0], spread: 1, grip: 0.05 } },
    pointUp: { L: { fk: REST, grip: 0.35 }, R: { fk: [2.4, 0.12, 0.05, 0], point: 1, grip: 0.8 } },
    present: { L: { fk: REST, grip: 0.3 }, R: { fk: [0.75, 0.95, 0.25, 0], spread: 1, grip: 0.05 } },
    presentL: { L: { fk: [0.75, 0.95, 0.25, 0], spread: 1, grip: 0.05 }, R: { fk: REST, grip: 0.3 } },
    hips: { L: { fk: [0.1, 0.55, 1.5, 0], grip: 0.6 }, R: { fk: [0.1, 0.55, 1.5, 0], grip: 0.6 } },
    throwR: { L: { fk: REST, grip: 0.35 }, R: { fk: [2.1, 0.7, 0.2, 0], spread: 1, grip: 0.1 } },
  };
  const blendFK = (a, b, k) => { const o = {}; for (const s of ['L', 'R']) { const x = a[s], y = b[s]; o[s] = { fk: x.fk.map((v, i) => lerp(v, y.fk[i], k)), grip: lerp(x.grip ?? 0.2, y.grip ?? 0.2, k), spread: lerp(x.spread || 0, y.spread || 0, k), point: lerp(x.point || 0, y.point || 0, k) }; } return o; };
  const fkAt = (list, t, f = 0.22) => { let o = FKP[list[0][1]]; for (let i = 1; i < list.length; i++) { if (t < list[i][0]) break; const k = smooth((t - list[i][0]) / f); o = blendFK(o, FKP[list[i][1]], k); } return o; };
  const HEADA = v3(HA.x, 1.62, HA.z), PIGH = PIG0.clone().add(v3(0, 0.3, 0.12));

  // the pigeon in the living room: where she is, per moment (null when she is away)
  const IN_KEYS = [[J.BK, [1.15, 1.9, -7.5]], [21.3, [1.25, 1.55, -4.2]], [21.75, [1.4, 1.12, -2.3]], [21.95, [PIG0.x, PIG0.y + 0.01, PIG0.z]]];
  const OUT_KEYS = [[8.92, [PIG0.x, PIG0.y + 0.04, PIG0.z]], [9.1, [1.35, 1.25, -2.6]], [9.36, [1.2, 1.9, -5.2]]];
  function pigeonL(t, ht) {
    if (t >= J.IN && t < J.TIE) return { pos: PIG0.clone(), yaw: -0.5, look: [-0.8, 0.1], head: [-0.4, 0.15], open: 1.1, bob: 0 };
    if (t >= J.TIE && t < J.X1) {
      if (t < 8.82) return { pos: PIG0.clone(), yaw: -0.35, look: [-0.5, -0.4], head: [-0.2, 0.35 * smooth(ramp(t, 7.9, 8.2)) * (1 - smooth(ramp(t, 8.35, 8.6)))], open: 1, puff: smooth(ramp(t, 8.4, 8.6)) * 0.8 };
      if (t < 8.92) return { pos: PIG0.clone().add(v3(0, 0.04 * Math.sin(ramp(t, 8.82, 8.92) * Math.PI), 0)), yaw: lerp(-0.35, -Math.PI, smooth(ramp(t, 8.82, 8.92))), fold: 1 - ramp(t, 8.82, 8.92), flap: Math.sin(t * 28) };
      const f = flyPose(OUT_KEYS, t); return { pos: f.pos, yaw: f.yaw, pitch: f.pitch, fold: 0, flap: f.flap, tuck: 1 };
    }
    if (t >= J.RF && t < J.BK) return null;
    if (t >= J.BK && t < 21.95) { const f = flyPose(IN_KEYS, t); return { pos: f.pos, yaw: f.yaw, pitch: f.pitch * 0.6, fold: smooth(ramp(t, 21.8, 21.95)), flap: f.flap, tuck: 1 - smooth(ramp(t, 21.7, 21.9)) }; }
    if (t >= 21.95 && t < J.CAR) { const u = t - 21.95; return { pos: PIG0.clone().add(v3(0, Math.max(0, Math.sin(u * 14) * 0.02 * Math.exp(-u * 5)), 0)), yaw: 0, look: [0, 0], open: t > 22.3 ? 0.55 : 1, head: [0, -0.1], puff: smooth(ramp(t, 22.3, 22.5)) }; }
    // frame 1, the loop, the end: on the sill, facing you; she hops on "pigeon"
    const hop = ht >= 1.75 && ht < 2.05 ? Math.sin(ramp(ht, 1.75, 2.05) * Math.PI) * 0.045 : 0;
    const look = (ht >= 0 && ht < 1.6) || t >= J.L2 ? [-0.9, 0.2] : [0, 0];
    const puff = (ht >= 2.5 && ht < J.IN) ? smooth(ramp(ht, 2.5, 2.8)) : (t >= 40.15 && t < J.LP) ? smooth(ramp(t, 40.15, 40.35)) : 0;
    const open = (ht >= 3.9 && ht < J.IN) || (t >= 39.9 && t < J.LP) ? 0.6 : 1;
    return { pos: PIG0.clone().add(v3(0, hop, 0)), yaw: ht >= 1.75 && ht < 2.05 ? 0.25 * Math.sin(ramp(ht, 1.75, 2.05) * Math.PI) : -0.15, look, open, puff, head: [(ht >= 0 && ht < 1.6) || t >= J.L2 ? -0.35 : 0, 0.05 * Math.sin(t * 5)], bob: 0.006 * Math.sin(t * 9) };
  }
  // the pigeon in town: the flight (n3), the hawk (n6), the cage and the take-off (n8-n9)
  const P3 = [[J.X1, [-6, 8.5, 6]], [10.3, [3, 9.2, 2.5]], [11.2, [12, 9.8, -1]], [12.12, [20, 11, -6]]];
  const P6 = [[J.HK, [-24, 11, 8]], [18.4, [-14, 11.2, 6]], [18.74, [-10, 10.9, 5]], [18.95, [-8.6, 10.1, 4.6]], [19.6, [-4, 10.4, 3.5]], [20.9, [6, 11, 1]]];
  const H6 = [[17.95, [-22, 19, 0]], [18.45, [-15, 14, 4]], [18.74, [-10, 11.3, 5]], [19.2, [-5, 14, 1]], [20.9, [8, 22, -12]]];
  const carX = (t) => t < J.CAR ? -26 : t < J.W ? lerp(-26, CARX, 1 - Math.pow(1 - ramp(t, J.CAR, 24.95), 2.2)) : CARX;
  const CAGEW = (t) => Xp(carX(t) + 0.3, 1.52 + 0.02, ROADZ);
  const UP = [[26.6, [CARX + 0.3, 1.6, ROADZ]], [26.9, [CARX + 0.8, 2.6, ROADZ + 0.5]], [27.5, [CARX + 1.6, 8.4, ROADZ - 0.5]], [27.8, [CARX + 2.0, 16.5, ROADZ - 1.6]], [28.1, [CARX + 2.4, 25, ROADZ - 2.8]], [28.6, [CARX + 2.8, 40, ROADZ - 4]]];
  // Winston (S)
  const yA = bTop(BA) + 0.25, yB = bTop(BB) + 0.25;
  const WP = [[33.22, [BA[0] + 3.5, yA, BA[1] + 3.2]], [33.6, [BA[0] + 6, yA + 2.5, BA[1] + 4]], [34.6, [-10, yA + 8, -2]], [35.6, [5, yA + 9, -6]], [36.6, [20, yB + 6, -9]], [37.3, [BB[0] - 3.5, yB + 0.6, BB[1] + 3.2]], [37.45, [BB[0] - 3.2, yB, BB[1] + 3.2]]];
  const winPos = (t) => t < 33.22 ? v3(...WP[0][1]) : t >= 37.45 ? v3(...WP[WP.length - 1][1]) : pathAt(WP, t);

  function hostState(t, ht, cam, set) {
    if (set === 'X') {
      if (t < J.W) return null;
      const pos = HX.clone().add(v3(0, SOLE, 0)), yaw = 0.15, talk = talkAt(t);
      const cage = CAGEW(t).add(v3(0, 0.15, 0)); let look = cam.position.clone(), turn = 0;
      if (t >= 25.75 && t < 26.6) { look = cage; turn = -0.6 * smooth(ramp(t, 25.75, 26.0)); }
      if (t >= 26.6) { look = PX.g.position.clone(); turn = -0.3; }
      pose(t, { pos, yaw, expr: exprAt(EXL, t), look, talk, nod: t >= 26.6 ? -0.35 : 0.05, turn, arms: fkAt([[0, 'rest'], [25.3, 'pointUp'], [25.95, 'rest'], [26.6, 'spread']], t) });
      return { pos, yaw };
    }
    if (set !== 'L') return null;
    const talk = talkAt(t), pos = HA.clone().add(v3(0, SOLE, 0)), yaw = 0;
    if (ht < J.IN || t >= J.L2) {   // ---- frame 1 / the loop / "Still genius."
      const end = t >= J.L2 && ht >= 0;
      let arms = fkAt([[0, 'hips'], [0.5, 'throwR'], [1.15, 'rest'], [1.7, 'presentL'], [3.0, 'hips']], ht), look = cam.position.clone(), turn = 0, nod = 0.02;
      if (ht >= 0.45 && ht < 1.2) { look = RTR.clone(); turn = -0.3; }
      if (ht >= 1.7 && ht < 2.9) { look = PIGH; turn = 0.45 * smooth(ramp(ht, 1.7, 1.95)); }
      if (end) { arms = fkAt([[0, 'hips']], t); if (t >= 39.86) { look = PIGH; turn = 0.5 * smooth(ramp(t, 39.86, 40.1)); } nod = t >= 38.95 && t < 39.6 ? -0.16 : 0.02; }
      pose(t, { pos, yaw, expr: exprAt(ht < 0 ? LOOPEX : EXL, ht), look, talk, nod, turn, arms });
      return { pos, yaw };
    }
    let arms = fkAt([[0, 'hips']], t), look = cam.position.clone(), nod = 0.05, turn = 0, talk2 = talk;
    if (t >= J.IN && t < J.X1) { look = t < J.TIE ? CARDF.clone() : PIGH; turn = 0.45; arms = fkAt([[0, 'hips'], [7.9, 'presentL'], [8.9, 'spread']], t); talk2 = talk; }
    if (t >= J.RF && t < J.P1) { look = t < 12.6 || t > 13.9 ? DOC.clone() : cam.position.clone(); turn = t < 12.6 || t > 13.9 ? -0.35 : 0; arms = fkAt([[0, 'hips'], [12.3, 'present'], [13.5, 'hips']], t); nod = t >= 12.7 && t < 13.2 ? -0.18 : 0.04; }
    if (t >= J.P1 && t < J.HK) { look = LSC.clone(); turn = -0.3; nod = 0.3; arms = fkAt([[0, 'rest'], [15.6, 'pointUp'], [16.2, 'rest']], t); }
    if (t >= J.BK && t < J.CAR) { look = PIGH; turn = 0.45; arms = fkAt([[0, 'hips']], t); }
    pose(t, { pos, yaw, expr: exprAt(EXL, t), look, talk: talk2, nod, turn, arms });
    return { pos, yaw };
  }

  // ================================================================ camera keys [t, pos, look, fov, roll(deg)]
  const s3 = (x, y, z) => v3(x, y, z);
  const K0 = [0.0, s3(0.95, 1.32, 1.75), s3(0.95, 1.2, -1.5), 50, 0];
  const K1 = [1.9, s3(0.96, 1.3, 1.5), s3(0.96, 1.2, -1.5), 49, 0];
  const faceL = (d, yaw = 0, dy = 0) => HEADA.clone().addScaledVector(feetDir(yaw), d).add(v3(0, dy, 0));
  // tracking keys: the camera follows a moving subject with a fixed offset
  const track = (fn, t0, t1, off, lookOff, fov, step = 0.3) => { const out = []; for (let t = t0; t < t1 - 1e-6; t += step) out.push([t, fn(t).add(off), fn(t).add(lookOff), fov, 0]); out.push([t1, fn(t1).add(off), fn(t1).add(lookOff), fov, 0]); return out; };
  const bird3 = (t) => Xp(0, 0, 0).add(pathAt(P3, t)), bird6 = (t) => Xp(0, 0, 0).add(pathAt(P6, t));
  const winW = (t) => O.S.clone().add(winPos(t));
  const KEYS = [
    // ---- frame 1: the router goes; the pigeon hops; "Genius."
    K0, K1,
    [2.6, s3(1.18, 1.22, -0.55), PIGH.clone().add(v3(0, -0.06, 0)), 40, 0],
    [3.25, s3(1.2, 1.2, -0.75), PIGH.clone().add(v3(0, -0.07, 0)), 38, 0],
    [3.32, faceL(1.45, 0.15, -0.03), HEADA, 34, 0],
    [4.69, faceL(1.36, 0.12, -0.03), HEADA, 33, 1],
    // ---- the memory card; x-ray; 2 TB
    [4.73, s3(1.32, 1.17, -1.05), CARDF.clone().add(v3(0.06, -0.01, 0)), 40, 0],
    [6.0, s3(1.3, 1.16, -1.2), CARDF.clone().add(v3(0.04, -0.01, 0)), 38, 0],
    [7.66, s3(1.28, 1.15, -1.3), CARDF.clone().add(v3(0.03, -0.01, 0)), 37, 0],
    // ---- you and the pigeon; the card snaps on; she flies out
    [7.7, s3(0.95, 1.4, 1.3), s3(0.96, 1.2, -1.7), 50, 0],
    [8.6, s3(1.15, 1.3, -0.45), s3(1.35, 1.06, -1.9), 40, 0],
    [9.0, s3(1.15, 1.42, -0.2), s3(1.32, 1.35, -2.4), 46, 0],
    [9.34, s3(1.22, 1.5, -1.5), s3(1.2, 1.8, -5.0), 46, 0],
    // ---- over the town: the pigeon passes the HOME INTERNET bar
    ...track(bird3, J.X1 + 0.02, 12.1, v3(-1.3, 0.45, 2.7), v3(0.35, 0.2, 0), 46, 0.3),
    // ---- the document
    [12.14, s3(0.4, 1.5, 0.75), s3(0.36, 1.5, -1.3), 46, 0],
    [13.4, s3(0.38, 1.5, 0.6), s3(0.36, 1.5, -1.3), 45, 0],
    [14.84, s3(0.37, 1.5, 0.5), s3(0.36, 1.5, -1.3), 44, 0],
    // ---- the laptop: the click, buffering; the clock spins
    [14.88, s3(-0.08, 1.24, -0.3), LSC, 40, 0],
    [15.95, s3(-0.1, 1.2, -0.45), LSC, 36, 0],
    [16.35, s3(-0.15, 1.3, -0.4), LSC.clone().add(v3(-0.03, 0.08, -0.1)), 38, 0],
    [16.75, s3(-0.25, 1.75, -0.6), CLK, 40, 0],
    [17.64, s3(-0.27, 1.85, -0.85), CLK, 36, 0],
    // ---- the hawk
    ...track(bird6, J.HK + 0.02, 18.4, v3(-1.2, 0.45, 2.7), v3(0.3, 0.25, 0), 46, 0.25),
    [18.74, Xp(-12.2, 11.9, 8.4), Xp(-10, 11.3, 4.9), 54, 0],
    [19.3, Xp(-8.4, 11.6, 7.8), Xp(-6, 11.2, 3.9), 52, 0],
    ...track(bird6, 19.9, 20.88, v3(-1.2, 0.4, 2.6), v3(0.35, 0.15, 0), 46, 0.3),
    // ---- she flies home, lands on the sill
    [20.92, s3(1.05, 1.28, -0.55), s3(1.3, 1.25, -3.0), 44, 0],
    [21.6, s3(1.12, 1.24, -0.75), s3(1.36, 1.08, -2.2), 42, 0],
    [22.82, s3(1.2, 1.2, -0.95), PIGH.clone().add(v3(0, -0.07, 0)), 38, 0],
    // ---- the street: the car with the cage on the roof
    ...track(CAGEW, J.CAR + 0.02, 25.16, v3(-2.2, 0.7, 4.6), v3(0.2, 0.0, 0), 40, 0.3),
    // ---- "Wait." you at the kerb; she flies up; crane into the clouds
    [25.2, Xp(5.7, 1.6, ROADZ + 5.6), Xp(5.55, 1.55, ROADZ + 1.0), 42, 0],
    [26.5, Xp(5.9, 1.65, ROADZ + 5.2), Xp(5.75, 1.6, ROADZ + 0.9), 42, 0],
    [27.0, Xp(6.2, 2.6, ROADZ + 5.4), Xp(CARX + 0.9, 3.0, ROADZ), 48, 0],
    [27.6, Xp(6.8, 8, ROADZ + 6), Xp(CARX + 1.7, 9, ROADZ - 0.5), 52, 0],
    [28.53, Xp(8, 30, ROADZ + 3.5), Xp(CARX + 3, 40, ROADZ - 4), 56, 0],
    // ---- the 2009 hills: Winston
    [28.57, Sp(-70, 42, 70), Sp(-8, 4, -12), 50, 0],
    [29.4, Sp(-58, 32, 52), Sp(-16, 5, -10), 48, 0],
    [30.4, Sp(-40, 14, 18), Sp(BA[0] + 1, yA - 2, BA[1]), 46, 0],
    [31.7, Sp(BA[0] + 4.2, yA + 0.45, BA[1] + 5.6), Sp(BA[0] + 3.5, yA + 0.15, BA[1] + 3.2), 44, 0],
    [32.6, Sp(BA[0] + 3.6, yA + 0.3, BA[1] + 4.15), Sp(BA[0] + 3.5, yA + 0.2, BA[1] + 3.2), 38, 0],
    [33.22, Sp(BA[0] + 3.8, yA + 0.4, BA[1] + 4.4), Sp(BA[0] + 3.6, yA + 0.35, BA[1] + 3.2), 40, 0],
    ...track(winW, 33.6, 35.9, v3(-2.2, 0.9, 4.6), v3(0.4, 0.1, 0), 44, 0.35),
    [36.6, Sp(20, yB + 5, 22), Sp(26, yB + 8, -16), 54, 0],
    [37.5, Sp(22, yB + 4, 17), Sp(27, yB + 7, -16), 54, 0],
    [38.68, Sp(23, yB + 3.6, 15), Sp(27.5, yB + 6.6, -16), 52, 0],
    // ---- the living room: "Still genius. So tomorrow..."
    [38.72, s3(0.96, 1.36, 1.6), s3(0.96, 1.26, -1.5), 50, 0],
    [39.9, s3(0.95, 1.34, 1.45), s3(0.96, 1.25, -1.5), 49, 0],
    [40.6, s3(0.94, 1.33, 1.35), s3(0.95, 1.24, -1.5), 49, 0],
  ];
  const LK = [[J.LP + 0.01 - DUR, s3(0.92, 1.36, 2.0), s3(0.94, 1.22, -1.5), 52, 0], K0, K1];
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
  const HITS = [0.92, 1.79, 3.96, 4.76, 6.76, 8.32, 8.82, 10.38, 11.0, 12.74, 15.0, 15.95, 16.9, 17.74, 18.74, 19.6, 21.17, 22.39, 23.99, 25.23, 28.7, 29.44, 30.3, 32.64, 34.93, 38.08, 39.11];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const SHAKE = [[1.0, 0.2, 0.004], [8.32, 0.15, 0.003], [18.74, 0.3, 0.03], [24.95, 0.25, 0.01], [37.45, 0.2, 0.02]];
  const shake = (t) => { const v = v3(); for (const [a, d, amp] of SHAKE) { const k = t > a && t < a + d * 4 ? Math.exp(-(t - a) / d) * amp : 0; v.add(v3(Math.sin(t * 91) * k, Math.sin(t * 77 + 1) * k * 0.8, Math.sin(t * 63 + 2) * k * 0.5)); } return v; };
  function camRaw(t) {
    if (t < J.LP) { const c = camKeys(segKeys(t), t); c.fov *= 1 - 0.07 * punch(t, HITS); c.pos.add(shake(t)); return c; }
    return camKeys(LK, t - DUR);
  }

  // ================================================================ per-frame updates
  const flock = (B, st) => { if (!st) { B.g.visible = false; return; } B.g.visible = true; B.g.position.copy(st.pos); B.g.rotation.set(0, st.yaw || 0, 0); B.pose(st); };
  function lightsDay(cam, ctr, { fog = 0, env = 0.75, shadow = 4 } = {}) {
    sky.visible = true; scene.background = null; sky.position.copy(cam.position);
    scene.fog.color.set('#cfe0ee'); scene.fog.density = fog; scene.environmentIntensity = env;
    hemi.color.set('#e8f2ff'); hemi.groundColor.set('#8a8a6a'); hemi.intensity = 0.75;
    placeDir(key, ctr.clone().add(SUN.clone().multiplyScalar(40)), ctr); key.intensity = 2.8; key.color.set('#fff0d8');
    Object.assign(key.shadow.camera, { left: -shadow, right: shadow, top: shadow, bottom: -shadow, near: 1, far: 120 }); key.shadow.camera.updateProjectionMatrix();
    placeDir(fill, ctr.clone().add(v3(-6, 4, 10)), ctr); fill.intensity = 0.5; fill.color.set('#cfe0ff');
    ceil.intensity = 0; fireL.intensity = 0; deskL.intensity = 0;
  }
  function updL(t, cam) {
    const loop = t >= J.LP, ht = loop ? t - DUR : t, w = loop ? t - DUR : t;
    sky.visible = true; scene.background = null; sky.position.copy(cam.position);
    scene.fog.density = 0; scene.environmentIntensity = 0.7;
    hemi.color.set('#e8f2ff'); hemi.groundColor.set('#a08a70'); hemi.intensity = 0.75;
    placeDir(key, v3(WINX, 1.4, ZB).add(SUN.clone().multiplyScalar(30)), v3(0.4, 0.6, -0.6)); key.intensity = 2.8; key.color.set('#fff0d8');
    Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 60 }); key.shadow.camera.updateProjectionMatrix();
    placeDir(fill, v3(2, 3, 4), v3(0, 0.8, -1)); fill.intensity = 0.4; fill.color.set('#cfe0ff');
    ceil.position.set(-0.9, HT - 0.6, 0.6); ceil.intensity = 0.8; fireL.position.set(FX, 0.55, FZ + 0.25); fireL.intensity = 1.2 + 0.25 * Math.sin(t * 11);
    deskL.position.copy(LAP).add(v3(0.2, 0.45, 0.45)); deskL.intensity = 0.3;
    ceilM.visible = cam.position.y < HT; pend.visible = cam.position.y < HT;
    SIDEW[0].visible = cam.position.x > -XW; SIDEW[1].visible = cam.position.x < XW; BACK.visible = cam.position.z > ZB;
    fireLR(w, cam);
    // the router: you grab it and throw it out of shot (frame 1); gone after that, back for the loop
    const thr = ht >= 0 && ht < J.IN ? ramp(ht, 0.6, 1.15) : t >= J.L2 ? 1 : 0;
    ROUT.visible = thr < 0.999 && !(t >= J.IN && t < J.L2); if (ROUT.visible) { const u = thr; ROUT.position.set(lerp(RTR.x, -1.6, u), RTR.y + Math.sin(u * Math.PI) * 0.45 + (u > 0.6 ? -(u - 0.6) * 1.2 : 0), lerp(RTR.z, -0.2, u)); ROUT.rotation.set(u * 4, u * 6, u * 2); }
    if (t >= J.L2) ROUT.visible = false;
    // the laptop's screen
    let ls = { mode: 'pigeon' };
    if (ht < J.IN && t < J.L2) ls = ht < 0.95 ? { mode: 'video', cursor: false } : ht < 1.8 ? { mode: 'noinet' } : { mode: 'pigeon' };
    if (t >= J.P1 && t < J.HK) ls = t < 15.95 ? { mode: 'video', cursor: t > 15.4, click: false } : t < 16.15 ? { mode: 'video', cursor: true, click: true } : { mode: 'buffer', spin: Math.floor(t * 12) * 0.785, ping: Math.round(Math.min(3600000, 1000 * Math.pow(10, 0.1 + (t - 16.15) * 3.6)) / 1000) * 1000 };
    lapScr.set(ls);
    // the clock: one full hour in a second
    const hr = t >= 16.55 && t < J.HK ? smooth(ramp(t, 16.55, 17.45)) : t >= J.HK ? 1 : 0;
    MIN.rotation.z = -Math.PI * 2 * (0.1 + hr); HOUR.rotation.z = -Math.PI * 2 * (3.1 / 12 + hr / 12);
    // the pigeon (first: the card flies to her leg)
    const ps = pigeonL(t, ht); flock(PG, ps); PG.CARD.visible = !!ps && t >= 8.32 && t < J.X1; PG.g.updateMatrixWorld(true);
    // n1: the card floats; x-ray; the layers stack up
    const cOn = t >= J.IN && t < 8.32; CARDBIG.visible = cOn;
    if (cOn) {
      const fly = smooth(ramp(t, 7.9, 8.32)), legW = PG.CARD.getWorldPosition(v3());
      CARDBIG.position.copy(CARDF).lerp(t >= 7.9 ? legW : CARDF, fly); CARDBIG.position.y += 0.01 * Math.sin(t * 3) * (1 - fly);
      CARDBIG.rotation.set(0.1 * Math.sin(t * 2), t < 5.4 ? (t - 4.76) * 6 : 0.3 * Math.sin(t * 1.5), 0); CARDBIG.scale.setScalar(Math.max(0.001, pop(t, 4.76, 0.3) * lerp(1, 0.27, fly)));
      const xr = t >= 5.6 && t < 7.3 ? smooth(ramp(t, 5.6, 5.9)) * (1 - smooth(ramp(t, 7.1, 7.3))) : 0;
      cShell.opacity = 1 - 0.8 * xr; cShell.depthWrite = xr < 0.5;
      LAYERS.forEach((l, i) => { l.visible = xr > 0.02; const st = smooth(ramp(t, 6.1 + i * 0.12, 6.35 + i * 0.12)); l.position.set(st * (i - 1.5) * 0.022, -0.01 + st * (i - 1.5) * 0.03, 0.006 + i * 0.002); l.scale.setScalar(lerp(1, 0.55, st)); l.material.opacity = xr; });
    }
    // n4: the document
    DOCM.visible = t >= J.RF && t < J.P1; if (DOCM.visible) { const s = pop(t, 12.25, 0.3); DOCM.scale.setScalar(Math.max(0.001, s)); DOCM.position.set(DOC.x, DOC.y + 0.015 * Math.sin(t * 2.2), DOC.z); DOCM.rotation.set(0, 0.2 + 0.05 * Math.sin(t * 1.3), 0.03 * Math.sin(t * 1.7)); }
    // you
    const st = hostState(t, ht, cam, 'L');
    // what the frame must hold
    const focus = []; let fd = 2.5;
    const hd = st ? headW() : null, pg = ps ? PG.HEAD.getWorldPosition(v3()) : null;
    if ((ht >= 0 && ht < 2.05) || (ht >= 3.4 && ht < J.IN) || (t >= J.TIE && t < 8.0) || (t >= J.RF && t < J.P1) || (t >= J.L2 + 0.05 && t < J.LP - 0.1)) { focus.push(['you', hd, host.root]); fd = cam.position.distanceTo(hd); }
    if ((ht >= 2.25 && ht < 3.25) || (t >= 21.9 && t < J.CAR) || (t >= J.L2 + 0.05 && t < J.LP - 0.1) || (t >= J.TIE && t < 8.8)) { focus.push(['pigeon', pg, PG.g]); if (!focus.some((f) => f[0] === 'you')) fd = cam.position.distanceTo(pg); }
    if (t >= 4.85 && t < 7.6) { const c = CARDBIG.getWorldPosition(v3()); focus.push(['memory card', c, CARDBIG]); fd = cam.position.distanceTo(c); }
    if (t >= 12.4 && t < J.P1) focus.push(['document', DOC.clone(), DOCM]);
    if (t >= J.P1 + 0.05 && t < 16.1) { focus.push(['laptop', LSC.clone(), LAPG]); fd = cam.position.distanceTo(LSC); }
    if (t >= 16.95 && t < J.HK) { focus.push(['clock', CLK.clone(), CLOCK]); fd = cam.position.distanceTo(CLK); }
    if (t >= 21.45 && t < 21.9) { focus.push(['pigeon', pg, PG.g]); fd = cam.position.distanceTo(pg); }
    return { focus, fd, st, actors: [] };
  }
  function updX(t, cam) {
    lightsDay(cam, cam.position.clone().setY(0).add(v3(0, 0, -6)), { fog: 0.004, env: 0.8, shadow: t >= J.CAR ? 14 : 30 });
    // n3: the HOME INTERNET bar crawls
    bar1.m.visible = t < J.RF; if (bar1.m.visible) { const k = 0.02 + 0.012 * ramp(t, J.X1, J.RF); bar1.set({ label: 'HOME INTERNET', txt: `${Math.round(k * 100)} %`, k, col: '#e8453c' }); bar1.m.lookAt(cam.position.clone().setY(bar1.m.position.y + O.X.y)); bar1.m.rotation.set(0, bar1.m.rotation.y, 0); }
    // the pigeon
    let pst = null;
    if (t < J.RF) { const f = flyPose(P3, t, 30); pst = { pos: f.pos, yaw: f.yaw, pitch: f.pitch, fold: 0, flap: f.flap, tuck: 1, roll: t > 11.2 ? -0.35 * smooth(ramp(t, 11.2, 11.6)) : 0 }; }
    else if (t < J.BK) { const f = flyPose(P6, t, 30); const dodge = t >= 18.7 && t < 19.4 ? Math.sin(ramp(t, 18.7, 19.4) * Math.PI) : 0; pst = { pos: f.pos, yaw: f.yaw, pitch: f.pitch, fold: 0, flap: f.flap * (1 + 0.3 * dodge), tuck: 1, roll: 1.1 * dodge, open: dodge > 0.2 ? 1.4 : 1 }; }
    else if (t < 26.6) { const c = CAGEW(t).sub(O.X); pst = { pos: c, yaw: 0.2, look: t >= 25.75 ? [-0.6, 0.2] : [0, 0], head: [t >= 25.75 ? -0.4 : 0, 0.05 * Math.sin(t * 6)], open: t >= 25.9 ? 0.6 : 1 }; }
    else { const f = flyPose(UP, t, 30); pst = { pos: f.pos, yaw: f.yaw, pitch: f.pitch, fold: 1 - smooth(ramp(t, 26.6, 26.75)), flap: f.flap, tuck: smooth(ramp(t, 26.6, 26.8)) }; }
    flock(PX, pst); PX.CARD.visible = (t < J.RF) || (t >= J.HK && t < 18.74) || (t >= J.CAR);
    // the hawk (n6): dives, swipes the card at 18.74, flies off with it
    const hOn = t >= 17.95 && t < J.BK; HAWK.g.visible = hOn; HCARD.visible = hOn && t >= 18.74;
    if (hOn) { const f = flyPose(H6, t, 18, 0.8); flock(HAWK, { pos: f.pos, yaw: f.yaw, pitch: f.pitch, fold: t >= 18.45 && t < 18.74 ? 0.55 : 0, flap: f.flap, tuck: t >= 18.6 ? 0 : 1, angry: 1, open: 1 }); HCARD.position.set(0, -0.02, 0.05); HCARD.rotation.set(0.4, 0, 0); }
    FEATH.forEach((fe, i) => { const u = t - 18.74; if (t < J.HK || t >= J.BK || u < 0 || u > 1.2) { fe.visible = false; return; } fe.visible = true; const a = i * 0.7; const c = Xp(0, 0, 0).add(pathAt(P6, 18.74)); fe.position.set(c.x + Math.cos(a) * u * 0.9, c.y + 0.1 + Math.sin(i * 1.3) * u * 0.5 - u * u * 0.6, c.z + Math.sin(a) * u * 0.9); fe.rotation.set(u * 6 + i, u * 4 + i, u * 5); });
    // the car (n8), the cage door (n9)
    CAR.visible = t >= J.CAR; CAR.position.set(carX(t), 0, ROADZ); CAR.rotation.set(0, 0, t >= 24.7 && t < 25.15 ? 0 : 0);
    DOORC.rotation.y = t >= 26.45 ? -1.6 * smooth(ramp(t, 26.45, 26.65)) : 0;
    CLOUDS.forEach((c) => { c.visible = t >= 26.8; c.lookAt(cam.position); });
    const st = hostState(t, t, cam, 'X');
    const focus = []; let fd = 6;
    const pw = PX.HEAD.getWorldPosition(v3());
    if ((t < J.RF && t > J.X1 + 0.1) || (t >= J.HK + 0.1 && t < 18.5) || (t >= 19.4 && t < J.BK)) { focus.push(['pigeon', pw, PX.g]); fd = cam.position.distanceTo(pw); }
    if (t >= 10.3 && t < 10.7) focus.push(['progress bar', bar1.m.getWorldPosition(v3()), bar1.m]);
    if (t >= 18.68 && t < 19.1) { const c = HAWK.g.getWorldPosition(v3()); focus.push(['hawk', c, HAWK.g]); fd = cam.position.distanceTo(c); }
    if (t >= J.CAR + 0.1 && t < J.W) { const c = CAGEW(t); focus.push(['cage', c, CAGE]); fd = cam.position.distanceTo(c); }
    if (t >= J.W + 0.05 && t < 26.4 && st) { const hd = headW(); focus.push(['you', hd, host.root]); fd = cam.position.distanceTo(hd); }
    if (t >= 25.8 && t < 26.55) focus.push(['pigeon', pw, PX.g]);
    if (t >= 26.9 && t < 27.9) { focus.push(['pigeon', pw, PX.g]); fd = cam.position.distanceTo(pw); }
    return { focus, fd, st, actors: [] };
  }
  function updS(t, cam) {
    lightsDay(cam, Sp(0, 6, -6), { fog: 0.0035, env: 0.85, shadow: 60 });
    key.color.set('#fff2d0');
    // Winston: perched on the first building, flies, lands on the second
    let wst;
    if (t < 33.22) wst = { pos: winPos(t).add(v3(0, t >= 32.9 ? 0.02 * Math.sin(ramp(t, 32.9, 33.22) * Math.PI) : 0, 0)), yaw: 0.35, look: t >= 31.9 ? [0, 0] : [-0.4, 0], head: [0.1 * Math.sin(t * 2), 0.05 * Math.sin(t * 5)], open: t >= 32.6 ? 0.65 : 1, puff: t >= 32.6 ? 0.8 : 0, fold: t >= 33.05 ? 1 - ramp(t, 33.05, 33.22) : 1, flap: Math.sin(t * 28) };
    else if (t < 37.45) { const f = flyPose(WP, t, 30); wst = { pos: f.pos, yaw: f.yaw, pitch: f.pitch, fold: smooth(ramp(t, 37.25, 37.45)), flap: f.flap, tuck: 1 - smooth(ramp(t, 37.2, 37.4)) }; }
    else wst = { pos: winPos(t).add(v3(0, Math.max(0, Math.sin((t - 37.45) * 14) * 0.03 * Math.exp(-(t - 37.45) * 5)), 0)), yaw: -0.4, open: 0.6, puff: smooth(ramp(t, 37.6, 37.9)) };
    flock(WIN, wst);
    // the giant progress bar: the office line, the same 4 GB
    const k = 0.04 * smooth(ramp(t, 35.97, 38.1)); bar2.set({ label: 'OFFICE INTERNET', txt: `${Math.round(k * 100)} %`, k, col: '#e8453c' }); bar2.m.lookAt(cam.position.clone().setY(O.S.y + bar2.m.position.y)); bar2.m.rotation.set(0, bar2.m.rotation.y, 0);
    bar2.m.visible = t >= 35.5;
    const focus = []; let fd = 30; const wh = WIN.HEAD.getWorldPosition(v3());
    if (t >= 31.4 && t < 33.2) { focus.push(['Winston', wh, WIN.g]); fd = cam.position.distanceTo(wh); }
    if (t >= 33.9 && t < 35.95) { focus.push(['Winston', wh, WIN.g]); fd = cam.position.distanceTo(wh); }
    if (t >= 36.7 && t < J.L2) { const c = bar2.m.getWorldPosition(v3()); focus.push(['progress bar', c, bar2.m]); fd = cam.position.distanceTo(wh); }
    if (t >= 29.0 && t < 30.4) { const c = BLD[0].getWorldPosition(v3()).add(v3(0, 3, 0)); focus.push(['office building', c, BLD[0]]); fd = cam.position.distanceTo(c); }
    return { focus, fd, st: null, actors: [] };
  }

  function update(t, camera) {
    const set = setOf(t);
    for (const k in SETS) SETS[k].visible = k === set;
    host.root.visible = false; FEATH.forEach((f) => { f.visible = false; });
    camera.updateMatrixWorld(true);
    const r = set === 'L' ? updL(t, camera) : set === 'X' ? updX(t, camera) : updS(t, camera);
    const actors = [...r.actors];
    if (host.root.visible) actors.push(['you', host.root, {}]);
    return { subjects: [], focus: r.focus, focusDist: r.fd, actors };
  }

  // ================================================================ the 2D overlay (tags)
  const FONT = (px) => `900 ${px}px Inter`;
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const STY = { fact: ['#14213d', '#ffd23a'], bad: ['#ff3b4e', '#ffffff'], ok: ['#1fbf6a', '#ffffff'], sun: ['#f5a623', '#14213d'] };
  function pillTag(g, W, x, y, text, style, s, { px = 60, sub = null, check = false } = {}) {
    if (s <= 0.002) return;
    const [bg, fg] = STY[style];
    g.save(); g.translate(x, y); g.scale(s, s);
    g.font = FONT(px); const tw = g.measureText(text).width + (check ? px * 1.0 : 0);
    g.font = FONT(Math.round(px * 0.42)); const sw = sub ? g.measureText(sub).width : 0; g.font = FONT(px);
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
    [6.76, 7.62, '1 MEMORY CARD = 2 TB', 'fact', { sub: 'A MICROSD CARD WEIGHS ≈ 0.25 g' }],
    [11.0, 12.05, 'HALF RIGHT', 'ok', { check: true, sub: '≈ 3 GIGABITS/s ACROSS TOWN (OUR ESTIMATE)' }],
    [13.4, 14.8, 'RFC 1149: IP OVER AVIAN CARRIERS', 'fact', { sub: "A REAL INTERNET DOCUMENT · AN APRIL FOOLS' JOKE (1990)" }],
    [15.0, 15.8, 'PROBLEM 1', 'bad', { px: 72 }],
    [16.9, 17.6, 'PING ≈ 50–100 MIN', 'bad', { sub: 'A REAL PIGEON TEST, NORWAY, 2001' }],
    [17.74, 18.5, 'PROBLEM 2', 'bad', { px: 72 }],
    [19.6, 20.85, 'ONLY 4 OF 9 CAME BACK', 'bad', { sub: 'THE 2001 TEST · THE HAWK IS OUR CARTOON' }],
    [21.17, 21.9, 'PROBLEM 3', 'bad', { px: 72 }],
    [22.1, 22.8, 'HOMING = ONE WAY: HOME', 'fact', { sub: 'TO SEND, YOU CARRY HER THERE FIRST' }],
    [28.7, 29.4, 'PLOT TWIST', 'sun', { px: 72 }],
    [30.3, 31.6, 'TRUE: SOUTH AFRICA, SEPT 2009', 'sun', { sub: 'A PIGEON VS AN OFFICE INTERNET LINE' }],
    [32.64, 33.6, 'WINSTON', 'ok', { sub: 'A REAL HOMING PIGEON' }],
    [34.93, 35.9, '4 GB · ≈ 80 km', 'fact', { sub: 'ON A MEMORY CARD · ABOUT 2 HOURS' }],
    [38.12, 38.66, 'THE LINE: 4 %', 'bad', { sub: 'SAME 4 GB, SAME TIME', y: 0.3 }],
  ];
  function overlay(g, t, W, H) {
    const Y = H * 0.265;
    if (t < 3.0) {   // the cartoon label
      const a = 1 - smooth(ramp(t, 2.7, 3.0)); g.save(); g.globalAlpha = a; g.font = FONT(30); const s = 'CARTOON PIGEON. REAL INTERNET MATH.'; const tw = g.measureText(s).width;
      rr(g, 36, 1500, tw + 44, 56, 28); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fill(); g.fillStyle = '#ffd23a'; g.textBaseline = 'middle'; g.fillText(s, 58, 1529); g.restore();
    }
    for (const [t0, t1, text, sty, o] of TAGS) {
      if (t < t0 || t > t1 + 0.2) continue;
      pillTag(g, W, W / 2, o && o.y ? H * o.y : Y, text, sty, pop(t, t0) * (1 - smooth(ramp(t, t1, t1 + 0.2))), o || {});
    }
  }

  scene.updateMatrixWorld(true);
  return {
    scene, camRaw, update, overlay,
    exposure: (t) => { const s = setOf(t); return s === 'L' ? 1.05 : 1.0; },
    bloom: (t) => { const s = setOf(t); return s === 'L' ? [1.0, 0.45, 0.55] : [1.4, 0.3, 0.5]; },
    post: (t) => {
      const s = setOf(t);
      const close = (t > J.IN && t < J.X1) || (t > J.P1 && t < J.HK) || (t > 31.6 && t < 33.5);
      return { thermal: 0, warp: 0, glare: 0, sat: s === 'S' ? 1.1 : 1.0, aperture: close ? 0.0022 : 0.0012, tint: s === 'S' ? [1.05, 1.02, 0.92] : null };
    },
    vignette: 0.22,
    title: { lines: ['WHAT IF YOU REPLACED', 'YOUR WIFI', 'WITH A PIGEON?'], hi: ['REPLACED', 'WIFI', 'PIGEON?'], hold: 2.2, out: 0.4 },
    cta: { lines: ['WHAT SHOULD I', 'TRY NEXT? 👇'], t0: 38.9, t1: DUR - 0.3 },
    hilite: new Set(['INTERNET', 'PIGEON', 'GENIUS', 'TERABYTES', 'FASTER', 'OFFICIAL', 'PROBLEM', 'HOUR', 'HAWKS', 'PACKETS', 'HOME', 'DRIVE', 'WAIT', 'PLOT', 'TWIST', 'YES', '2009', 'WINSTON', 'GIGABYTES', 'EIGHTY', 'KILOMETRES', 'FOUR', 'PERCENT', 'STILL']),
  };
}
