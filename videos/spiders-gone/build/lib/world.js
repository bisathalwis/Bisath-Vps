// "What If Every Spider Disappeared?" — episode 22 (vertical Short, 55.71 s, the user's own voice, loops).
// The episode 18 mechanism with the answer inverted: you get the wish, and the bill arrives. The CGI look:
// Poly Haven photo materials + real HDR skies (lib/ph.js), AgX, AO, depth of field, bloom, grain. Places,
// joined only inside whip smears, white flashes or dark dips (no hard cuts):
//   H  your hallway at dusk (frame 1's skirting board, the shoe, the window webs, the button at the end)
//   G  the garden path at dusk (the porch corner with nothing in it)
//   S  the explainer studio (the species grid, the weighing scales)
//   W  the dew-beaded orb web, macro (a fly hits it)
//   F  the crop field at dusk (the insects come back)      A  the sunlit wall by the lake (the jumping spider)
// Everything is a pure function of t (house rule §11: nothing flickers).
//
// Two hard constraints from STAGES.md, carried into every tag and every shot:
//   - Evarcha culicivora selects malaria VECTORS by their resting posture. No tag says "infected", and nothing
//     here claims the spider controls malaria.
//   - Spiders are shot beautiful, not creepy: dew, backlight, a slow leg, handsome eyes. Nothing is crushed on
//     screen — the pop happens a frame before the shoe lands. The fear lives in the host's acting, not the animal.
//
// time map (events.json, 55.71 s, loops)
//   0.00 H  frame 1: the shoe already swinging at a spider on the skirting board; it pops a frame early
//   2.30 H  the camera pulls back: you, the shoe, your grin dying; the window webs dissolve ............. whip  7.66
//   7.66 G  down the garden path, through the porch corner where a web hung ............................ white 10.93
//  10.93 S  the grid of spider species; one lights red ................................................. whip 16.41
//  16.41 G  back at the porch: you shrug, "now here's the bill" ........................................ dark 20.33
//  20.33 W  macro: the dew-beaded orb web; a fly hits it and the whole web rings ....................... whip 24.48
//  24.48 S  the weighing scales: insects against every human alive; the insect pan goes down ........... whip 32.47
//  32.47 F  the crop field fills with insects, then one huge still mosquito ........................... white 40.24
//  40.24 A  the sunlit wall by the lake: the jumping spider, the two resting postures, the pounce ...... white 46.98
//  46.98 H  back in the hallway: you put the shoe down, then the button ............................... white 55.54 = frame 1
import * as THREE from 'three';
import { v3, lerp, smooth, ramp, mulberry, clamp, mesh, canvasTex } from './core.js';
import { makeHuman, exprAt, PRESETS } from './human.js';
import { idle, saccade, armsJitter, filterArms } from './alive.js';
import { PH, phMat } from './ph.js';
import { buildLeafStudio, makeMosquito } from './mq/sets.js';
import { makeSpark, popSpark, makeButton, makeSwarm } from './mq/props.js';
import {
  makeJumpingSpider, makeDewWeb, makeScales, makeInsectHeap, makeCrowdHeap,
  makeSpiderGrid, makeFly, makeShoe, buildHallway, buildCropField, buildLakeWall, buildGardenPath,
} from './sp/spiders.js';

// ---------------------------------------------------------------- timeline (episode 22; times from the approved take)
const J = { A: 7.66, B: 10.93, C: 16.41, D: 20.33, E2: 24.48, F: 32.47, G: 40.24, H: 46.98, LP: 55.54 };
const SJ = [
  { t: J.A, kind: 'whip', dir: 0 },
  { t: J.B, kind: 'white', pre: 0.16, post: 0.28 },
  { t: J.C, kind: 'whip', dir: Math.PI },
  { t: J.D, kind: 'dark', pre: 0.22, post: 0.34 },
  { t: J.E2, kind: 'whip', dir: Math.PI / 2 },
  { t: J.F, kind: 'whip', dir: 0 },
  { t: J.G, kind: 'white', pre: 0.18, post: 0.32 },
  { t: J.H, kind: 'white', pre: 0.16, post: 0.3 },
  { t: J.LP, kind: 'white', pre: 0.34, post: 0.2 },
];
export const JOINS = [];
export const BEATS = [
  [0, 'frame 1: the shoe already swinging at the spider'], [0.6, 'the spider lifts a front leg'], [1.05, 'it pops — a frame before the shoe lands'],
  [1.28, 'the shoe hits bare skirting board'], [1.9, 'the shoe lifts away'], [2.30, 'the camera pulls back: you, the hallway, the window'],
  [2.9, 'the three window webs dissolve'], [3.6, 'you turn to camera'], [4.4, 'NO MORE WEBS tag'], [5.4, 'your grin dies'], [6.6, 'you look at the shoe'],
  [7.66, 'whip: down the garden path'], [8.4, 'the porch corner'], [9.2, 'you pass through where a web hung'], [10.0, 'the ghost web fades out'],
  [10.93, 'white: the grid of spider species'], [11.8, 'the grid turns'], [12.7, 'one cell lights red'], [13.6, '~25 OF ~53,000 tag'], [15.0, 'push in on the one'],
  [16.41, 'whip: back at the porch'], [17.2, 'you shrug'], [18.3, 'SCARED OF NOTHING tag'], [19.3, 'your hands drop'],
  [20.33, 'dark: macro, the dew-beaded web'], [21.2, 'the dew catches the light'], [22.0, 'a fly hits the web'], [22.4, 'the whole web rings'], [23.3, '400-800 MT A YEAR tag'],
  [24.48, 'whip: the weighing scales, both pans level'], [25.3, 'insects pour into the left pan'], [26.4, 'people fill the right pan'], [27.6, '~300 MILLION T tag'],
  [28.89, 'the beam tips'], [29.8, 'the insect pan goes all the way down'], [31.0, 'MORE THAN ALL OF US tag'], [31.8, 'push in on the low pan'],
  [32.47, 'whip: the crop field at dusk, empty'], [33.3, 'the first insects arrive'], [34.4, 'the sky fills'], [35.4, 'NOTHING ELSE EATS THEM tag'],
  [36.38, 'push through the swarm'], [37.4, 'one huge still mosquito'], [38.4, 'it turns its head'], [39.3, 'THE ONE YOU HATE MOST tag'],
  [40.24, 'white: the sunlit wall by the lake'], [41.2, 'the jumping spider steps into the light'], [42.2, 'its face, the two big eyes'], [43.2, 'EVARCHA CULICIVORA tag'],
  [44.60, 'two mosquitoes on the wall: one flat, one angled'], [45.2, 'the spider picks the angled one'], [45.7, 'the crouch'], [46.0, 'the pounce'],
  [46.98, 'white: back in the hallway'], [47.8, 'you lower the shoe'], [48.6, 'you put it down'], [49.4, 'you look at the empty skirting board'],
  [50.18, 'the button'], [51.4, 'your thumb comes in'], [52.6, 'it stops over the dome'], [53.6, 'LIKE / COMMENT NO tags'], [54.5, 'the thumb hesitates and the dome glows'], [55.54, 'white: frame 1'],
];
const SETK = ['H', 'G', 'S', 'W', 'F', 'A'];
const O = { H: v3(0, 0, 0), G: v3(5000, 0, 0), S: v3(-5000, 0, 0), W: v3(0, 0, 5000), F: v3(0, 0, -5000), A: v3(10000, 0, 0) };
const setOf = (h) => (h < J.A ? 'H' : h < J.B ? 'G' : h < J.C ? 'S' : h < J.D ? 'G' : h < J.E2 ? 'W' : h < J.F ? 'S' : h < J.G ? 'F' : h < J.H ? 'A' : 'H');
const D2R = Math.PI / 180;
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
const ease = (t, a, b) => smooth(ramp(t, a, b));

export function buildWorld(renderer, EVENTS, LINES) {
  const DUR = EVENTS.scene_end;
  JOINS.length = 0; JOINS.push(...SJ);
  void LINES;
  const scene = new THREE.Scene();
  const SETS = {}; const mk = (k) => { const g = new THREE.Group(); g.position.copy(O[k]); scene.add(g); SETS[k] = g; return g; };
  const hemi = new THREE.HemisphereLight('#fff4e4', '#6a5a48', 0.5); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff0dc', 2.6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0002; key.shadow.normalBias = 0.01; key.shadow.radius = 2;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#b9d0ff', 0); scene.add(rim, rim.target);
  const fill = new THREE.DirectionalLight('#b9d0ff', 0.4); scene.add(fill, fill.target);
  const placeDir = (L, pos, tgt, ext = 4, near = 0.05, far = 60) => { L.position.copy(pos); L.target.position.copy(tgt); L.target.updateMatrixWorld(); if (L.castShadow) { Object.assign(L.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near, far }); L.shadow.camera.updateProjectionMatrix(); } };
  const pm = new THREE.PMREMGenerator(renderer);
  const ENV = {}; for (const k of ['dusk', 'dawn', 'arctic', 'day']) ENV[k] = pm.fromEquirectangular(PH[`sky_${k}`]).texture; pm.dispose();

  // ================================================================ the host (look unchanged)
  const host = makeHuman(PRESETS.host, 7); scene.add(host.root); host.root.rotation.order = 'YXZ';
  { const blob = host.root.children.find((c) => c.isMesh && c.material && c.material.depthWrite === false); if (blob) blob.visible = false; }
  host.seed = 7;
  const PP = () => (typeof window !== 'undefined' && window.__P) || {};
  function makePlacer(H) {
    const SAMP = [];
    H.root.traverse((m) => { if (!m.isMesh || !m.geometry?.attributes?.position) return; const mat = Array.isArray(m.material) ? m.material[0] : m.material; if (mat && (mat.depthWrite === false || (mat.transparent && mat.opacity < 0.5))) return; if (m.userData.prop) return; const n = Math.min(64, m.geometry.attributes.position.count), st = m.geometry.attributes.position.count / n; const idx = []; for (let k = 0; k < n; k++) idx.push(Math.floor(k * st)); SAMP.push([m, idx]); });
    const _v = v3();
    const lowest = () => { let lo = 1e9; for (const [m, idx] of SAMP) { let vis = true; for (let p = m; p; p = p.parent) if (!p.visible) { vis = false; break; } if (!vis || m.userData.prop) continue; const pa = m.geometry.attributes.position; for (const i of idx) { _v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); if (_v.y < lo) lo = _v.y; } } return lo; };
    return function place(t, { hip, yaw, floor = 0, clear = 0.002, expr, look, nod = 0, turn = 0, tilt = 0, arms, lean = 0, blink = 0, talk = 0, energy = 1, still = false, sit = 0, legsOut = false }) {
      const I = still ? { nod: 0, turn: 0, tilt: 0, lean: 0, yaw: 0, dx: 0, weight: 0 } : idle(t, H.seed, energy);
      if (sit) I.weight = 0;
      const lk = look ? look.clone().add(saccade(t, H.seed, 0.035 * Math.max(0.6, look.distanceTo(H.root.position) * 0.4))) : look;
      const am = arms && !still ? armsJitter(arms, t, H.seed, energy) : arms;
      if (arms) for (const s of ['L', 'R']) if (arms[s].target) { am[s].target = arms[s].target; am[s].pole = arms[s].pole; am[s].wrist = arms[s].wrist; }
      const yw = yaw + I.yaw, side = v3(Math.cos(yw), 0, -Math.sin(yw));
      for (let it = 0; it < 3; it++) {
        H.root.rotation.set(0, yw, 0);
        if (it === 0) H.root.position.set(hip.x + side.x * I.dx, floor, hip.z + side.z * I.dx);
        H.root.updateMatrixWorld(true);
        H.update(t, { expr, look: lk, talk, nod: nod + I.nod, turn: turn + I.turn, tilt: tilt + I.tilt, lean: lean + I.lean, blink, arms: am, weight: I.weight * 0.8, sit, legsOut });
        H.root.updateMatrixWorld(true);
        H.root.position.y += floor + clear - lowest() + (PP().sink ?? 0);
        H.root.updateMatrixWorld(true);
      }
      H.root.visible = true;
    };
  }
  const placeH = makePlacer(host);
  const headW = () => host.head.getWorldPosition(v3());
  const handW = (s = 'R') => { host.root.updateMatrixWorld(true); return host.arms[s].hand.root.getWorldPosition(v3()); };
  const REST = [0.06, 0.12, 0.3, 0];
  const ARMS = {
    rest: { L: { fk: REST, grip: 0.35 }, R: { fk: REST, grip: 0.35 } },
    shrug: { L: { fk: [0.45, 0.55, 1.5, 0], grip: 0.0, spread: 1 }, R: { fk: [0.45, 0.55, 1.5, 0], grip: 0.0, spread: 1 } },
    palms: { L: { fk: [0.75, 0.32, 1.05, -0.4], grip: 0.05, spread: 1 }, R: { fk: [0.75, 0.32, 1.05, -0.4], grip: 0.05, spread: 1 } },
    finger: { L: { fk: REST, grip: 0.35 }, R: { fk: [1.25, 0.12, 2.15, 0], grip: 0.85, point: 1 } },
    present: { L: { fk: [0.65, 0.35, 0.65, -0.5], grip: 0.05, spread: 1 }, R: { fk: [0.55, 0.15, 1.1, 0], grip: 0.3 } },
    // the shoe hand: down and across for the swing, then up and closed to hold it
    swing: { L: { fk: [0.2, 0.4, 1.1, 0], grip: 0.4 }, R: { fk: [2.05, 0.55, 0.85, 0], grip: 0.95 } },
    hold: { L: { fk: [0.2, 0.35, 1.0, 0], grip: 0.4 }, R: { fk: [1.05, 0.30, 1.25, 0], grip: 0.95 } },
    down: { L: { fk: [0.1, 0.2, 0.6, 0], grip: 0.4 }, R: { fk: [0.35, 0.18, 0.45, 0], grip: 0.9 } },
  };

  // ================================================================ the sets
  const Hs = buildHallway(mk('H'));
  buildGardenPath(mk('G'));
  const Ss = buildLeafStudio(mk('S'));
  Ss.F.g.visible = false; Ss.Mm.g.visible = false;          // episode 21's two mosquitoes stay out of this one
  const Fs = buildCropField(mk('F'));
  const As = buildLakeWall(mk('A'));
  mk('W');
  const W = (k, x, y, z) => O[k].clone().add(v3(x, y, z));
  const Hw = (x, y, z) => W('H', x, y, z), Gw = (x, y, z) => W('G', x, y, z), Sw = (x, y, z) => W('S', x, y, z);
  const Ww = (x, y, z) => W('W', x, y, z), Fw = (x, y, z) => W('F', x, y, z), Aw = (x, y, z) => W('A', x, y, z);

  // ---------------------------------------------------------------- H: the spider, the shoe, the side table, the button
  // the spider sits on the top bead of the skirting board on the left-hand wall
  const SPOT = v3(-1.255, 0.162, -1.62);
  const SPH = makeJumpingSpider({ s: 0.012, seed: 101 });
  SPH.g.position.copy(SPOT); SPH.g.rotation.y = Math.PI / 2 - 0.95;   // out from the wall and a little toward us
  SETS.H.add(SPH.g);
  const SPK_H = makeSpark(); scene.add(SPK_H); SPK_H.visible = false;
  const SHOE = makeShoe({ s: 1 }); SETS.H.add(SHOE.g);
  // a small side table at the near end, for the shoe and the button
  const TBL = new THREE.Group(); TBL.position.set(0.72, 0, -0.55); SETS.H.add(TBL);
  { const wm = phMat('wood_floor', [1, 1], { color: '#8a6a46' });
    mesh(TBL, new THREE.BoxGeometry(0.52, 0.035, 0.40), wm, [0, 1.020, 0]);
    mesh(TBL, new THREE.BoxGeometry(0.46, 0.028, 0.34), wm, [0, 0.420, 0]);
    for (const [dx, dz] of [[-0.22, -0.16], [0.22, -0.16], [-0.22, 0.16], [0.22, 0.16]]) mesh(TBL, new THREE.CylinderGeometry(0.019, 0.016, 1.02, 10), wm, [dx, 0.51, dz]);
    TBL.traverse((m) => { if (m.isMesh) m.userData.prop = true; }); }
  const BTN = makeButton(0.95);
  BTN.g.position.set(0.58, 1.0375, -0.675); BTN.g.rotation.y = -0.45; SETS.H.add(BTN.g);
  BTN.g.traverse((m) => { if (m.isMesh) m.userData.prop = true; });
  BTN.g.visible = false;

  // ---------------------------------------------------------------- G: the ghost of a web in the porch corner
  const GWEB = makeDewWeb({ r: 0.46, radials: 14, rings: 6, seed: 171, dew: false });
  GWEB.g.position.set(-0.82, 2.08, -4.14); GWEB.g.rotation.set(0.12, 0.26, 0.14);
  GWEB.g.scale.set(0.72, 0.60, 0.72); SETS.G.add(GWEB.g);

  // ---------------------------------------------------------------- S: the species grid and the weighing scales
  const GRID = makeSpiderGrid({ n: 120, cols: 12, gap: 0.1 });
  GRID.g.position.set(0, 1.02, 0); SETS.S.add(GRID.g); GRID.g.visible = false;
  const SCL = makeScales({ s: 1 });
  SETS.S.add(SCL.g); SCL.g.visible = false;
  const BUGS = makeInsectHeap({ n: 240, rad: 0.25, s: 1, seed: 121 });
  const PPL = makeCrowdHeap({ n: 160, rad: 0.23, s: 1, seed: 131 });
  SCL.pans.left.holder.add(BUGS.g); SCL.pans.right.holder.add(PPL.g);

  // ---------------------------------------------------------------- W: the dew web, macro, backlit
  const WEB = makeDewWeb({ r: 0.24, radials: 20, rings: 10, seed: 181, dew: true });
  WEB.g.position.set(0, 0.30, 0); SETS.W.add(WEB.g);
  { const stemM = new THREE.MeshStandardMaterial({ color: '#4a5a28', roughness: 0.8 });
    for (const sx of [-1, 1]) { const s = mesh(SETS.W, new THREE.CylinderGeometry(0.006, 0.009, 0.72, 8), stemM, [sx * 0.265, 0.33, -0.01]); s.rotation.z = sx * 0.07; s.userData.prop = true; }
    const bd = mesh(SETS.W, new THREE.PlaneGeometry(6, 4), new THREE.MeshBasicMaterial({
      map: canvasTex(256, 256, (x, w, h) => { const g2 = x.createRadialGradient(w * 0.62, h * 0.42, 6, w / 2, h / 2, w * 0.66); g2.addColorStop(0, '#9a6a34'); g2.addColorStop(0.45, '#2e2a22'); g2.addColorStop(1, '#0a0c0a'); x.fillStyle = g2; x.fillRect(0, 0, w, h); }), fog: false,
    }), [0, 0.6, -1.6], { cast: false });
    bd.userData.noOcclude = true; }
  const FLY = makeFly({ s: 0.10, seed: 151 }); SETS.W.add(FLY.g);

  // ---------------------------------------------------------------- F: the swarm over the crop field, and one mosquito
  const SWG = makeSwarm(1400, 0.17, '#1a1510'); SETS.F.add(SWG);
  const SWCOUNT = SWG.count ?? 1400;
  const swr = mulberry(37);
  const SWD = Array.from({ length: SWCOUNT }, () => ({ r: [swr() - 0.5, swr(), swr() - 0.5], f: 0.8 + swr() * 2.2, ph: swr() * 6.28, tp: 33.0 + 1.9 * swr() }));
  const MQ1 = makeMosquito({ male: false, s: 0.135, seed: 11 });
  MQ1.g.position.set(0.44, 0.955, -1.31); MQ1.g.rotation.set(0, -1.15, 0); SETS.F.add(MQ1.g);
  MQ1.g.traverse((m) => { if (m.isMesh) m.userData.prop = true; });
  MQ1.g.visible = false;

  // ---------------------------------------------------------------- A: the jumping spider and the two resting postures
  const JS = makeJumpingSpider({ s: 0.0198, seed: 211 });
  JS.g.position.set(-0.055, 0.72, 0.075); JS.g.rotation.y = 0.35; SETS.A.add(JS.g);
  // two mosquitoes resting on the wall: one flat against it, one at the angle Anopheles holds
  const MQ_FLAT = makeMosquito({ male: false, s: 0.030, seed: 12 });
  MQ_FLAT.g.position.set(0.055, 0.722, 0.070); MQ_FLAT.g.rotation.set(0, -1.5, 0.02); SETS.A.add(MQ_FLAT.g);
  const MQ_ANG = makeMosquito({ male: false, s: 0.030, seed: 13 });
  MQ_ANG.g.position.set(0.012, 0.718, 0.070); MQ_ANG.g.rotation.set(0, -1.5, -0.80); SETS.A.add(MQ_ANG.g);   // ~45 deg, head down
  for (const q of [MQ_FLAT, MQ_ANG]) q.g.traverse((m) => { if (m.isMesh) m.userData.prop = true; });

  // ================================================================ host reference positions
  // placeH writes host.root.position in WORLD space, so every hip is a world position
  const HPH = Hw(-0.62, 0, -1.28);                 // hallway: beside the skirting board
  const HPG = Gw(-0.22, 0, -2.55);                 // garden: just in front of the porch beam
  const HPB = Hw(0.26, 0, -1.02);                  // hallway: at the side table, for the button
  placeH(0, { hip: HPH, yaw: -1.18, arms: ARMS.swing, still: true });
  const SWING_HAND = handW('R');
  placeH(0, { hip: HPH, yaw: 0.10, arms: ARMS.hold, still: true });
  const HOLD_HAND = handW('R');
  placeH(0, { hip: HPB, yaw: 0.55, arms: ARMS.finger, still: true });
  const THUMB = handW('R');
  host.root.visible = false;

  // ================================================================ camera keys [t, pos, look, fov, roll(deg)] (world)
  const K = (t, p, l, fov = 40, roll = 0) => [t, p, l, fov, roll];
  const sp = (x, y, z) => Hw(SPOT.x + x, SPOT.y + y, SPOT.z + z);
  const we = (x, y, z) => Ww(x, 0.30 + y, z);
  const js = (x, y, z) => Aw(-0.055 + x, 0.7280 + y, 0.075 + z);   // 0.728 is the spider's eye height
  const bt = (x, y, z) => Hw(0.58 + x, 1.1275 + y, -0.675 + z);
  const SEGK = [[
    // ---- 0-7.66  frame 1: the shoe swings, the spider is already gone; the camera pulls back to you
    K(0.0, sp(0.0620, 0.0135, 0.0520), sp(0.0045, 0.0062, 0.0015), 30), K(0.85, sp(0.0530, 0.0110, 0.0445), sp(0.0042, 0.0060, 0.0015), 29),
    K(1.10, sp(0.1500, 0.0700, 0.1340), sp(0.0120, 0.0130, 0.0030), 33),
    K(1.28, sp(0.3100, 0.2050, 0.3400), sp(0.0300, 0.0260, 0.0060), 38),
    K(1.90, Hw(0.84, 1.40, 0.48), Hw(-0.46, 1.02, -1.42), 46),
    K(2.70, Hw(0.88, 1.60, 0.95), Hw(-0.38, 1.32, -1.42), 44),
    K(3.60, Hw(0.70, 1.54, 0.88), Hw(-0.34, 1.44, -1.34), 38),
    K(5.20, Hw(0.60, 1.54, 0.62), Hw(-0.36, 1.46, -1.30), 35),
    K(6.80, Hw(0.52, 1.55, 0.42), Hw(-0.38, 1.46, -1.28), 33), K(7.66, Hw(0.49, 1.555, 0.34), Hw(-0.39, 1.46, -1.28), 32),
  ], [
    // ---- 7.66-10.93  down the garden path and through the empty porch corner
    K(7.66, Gw(0.30, 1.60, 2.40), Gw(-0.25, 1.70, -3.0), 44), K(9.00, Gw(0.05, 1.66, 0.35), Gw(-0.62, 1.84, -3.4), 40),
    K(10.20, Gw(-0.30, 1.74, -1.60), Gw(-0.76, 1.90, -4.0), 36), K(10.93, Gw(-0.46, 1.78, -2.40), Gw(-0.78, 1.92, -4.15), 34),
  ], [
    // ---- 10.93-16.41  the grid of spider species; one of them lights red
    K(10.93, Sw(0.78, 1.26, 2.70), Sw(0, 1.02, 0), 37), K(12.40, Sw(0.20, 1.08, 2.25), Sw(0, 1.02, 0), 35),
    K(14.00, Sw(-0.14, 0.99, 1.70), Sw(-0.04, 0.94, 0), 32), K(16.41, Sw(-0.20, 0.93, 1.16), Sw(-0.05, 0.87, 0), 29),
  ], [
    // ---- 16.41-20.33  back at the porch: you shrug, then hold the shoe up
    K(16.41, Gw(0.95, 1.54, -0.35), Gw(-0.20, 1.44, -2.55), 38), K(18.20, Gw(0.74, 1.52, -0.78), Gw(-0.21, 1.42, -2.56), 35),
    K(20.33, Gw(0.60, 1.48, -1.08), Gw(-0.22, 1.38, -2.57), 32),
  ], [
    // ---- 20.33-24.48  macro: the dew web, then the fly hits it
    K(20.33, we(0.35, 0.30, 1.15), we(0, 0.02, 0), 34), K(21.60, we(0.26, 0.20, 0.80), we(0.02, 0.0, 0), 32),
    K(22.40, we(0.17, 0.10, 0.46), we(0.060, -0.045, 0), 30), K(24.48, we(0.13, 0.07, 0.34), we(0.070, -0.050, 0), 29),
  ], [
    // ---- 24.48-32.47  the weighing scales: the beam, then the insect pan going down
    K(24.48, Sw(1.95, 1.55, 4.75), Sw(0.10, 0.95, 0), 37), K(26.60, Sw(1.42, 1.30, 4.15), Sw(0.06, 0.90, 0), 37),
    K(28.89, Sw(0.88, 1.18, 3.85), Sw(-0.02, 0.86, 0), 38), K(30.60, Sw(-0.20, 0.95, 2.70), Sw(-0.62, 0.58, 0), 33),
    K(32.47, Sw(-0.55, 0.80, 2.10), Sw(-0.78, 0.45, 0), 31),
  ], [
    // ---- 32.47-40.24  the crop field fills, then one huge still mosquito
    K(32.47, Fw(2.60, 1.95, 4.20), Fw(0, 1.30, -1.60), 46), K(34.40, Fw(1.70, 2.20, 2.60), Fw(0.10, 1.70, -2.20), 50),
    K(36.38, Fw(1.15, 1.55, 0.85), Fw(0.45, 1.12, -1.30), 40),
    K(38.00, Fw(0.72, 1.16, -0.52), Fw(0.47, 1.06, -1.28), 32), K(40.24, Fw(0.63, 1.11, -0.78), Fw(0.47, 1.05, -1.28), 29),
  ], [
    // ---- 40.24-46.98  the sunlit wall: the spider, its face, the two postures, the pounce
    // the targets follow the spider as it walks in, or it sits off the left edge at this magnification
    K(40.24, js(0.102, 0.029, 0.144), js(-0.027, 0.0020, 0.0), 32), K(41.60, js(0.054, 0.014, 0.086), js(-0.010, 0.0016, 0.0), 29),
    K(42.90, js(0.021, 0.010, 0.051), js(0.0, 0.0014, 0.0), 26),
    // hold on the face until the line is nearly over, then move off fast: a slow drift across
    // bare wall left the 44 s frame empty
    K(44.34, js(0.024, 0.011, 0.056), js(0.0, 0.0014, 0.0), 26),
    // right in on each resting posture: at 0.3 m the mosquitoes were specks on a brown wall,
    // and each posture is held still before the move to the next, so neither is ever mid-air
    K(44.60, Aw(0.030, 0.760, 0.152), Aw(0.050, 0.726, 0.070), 30),
    K(45.28, Aw(0.028, 0.758, 0.150), Aw(0.050, 0.726, 0.070), 30),
    K(45.62, Aw(-0.004, 0.766, 0.166), Aw(0.014, 0.722, 0.070), 29),
    // the landing lands at about x = +0.013, so the last two keys are centred on it
    K(46.30, Aw(0.006, 0.764, 0.150), Aw(0.010, 0.726, 0.072), 30),
    K(46.98, Aw(0.018, 0.758, 0.142), Aw(0.016, 0.724, 0.072), 29),
  ], [
    // ---- 46.98-55.54  the hallway again: the shoe goes down, then the button
    K(46.98, Hw(0.72, 1.58, 0.78), Hw(-0.45, 1.42, -1.28), 40),
    K(47.60, Hw(0.70, 1.44, 0.68), Hw(-0.32, 1.54, -1.24), 42),          // your head sits below the caption band
    K(48.05, Hw(0.68, 1.12, 0.54), Hw(-0.20, 0.52, -0.93), 44),          // the tilt down follows the shoe, not the floor
    K(48.60, Hw(0.66, 1.24, 0.42), Hw(-0.26, 0.50, -0.98), 44),
    K(49.30, Hw(0.76, 1.00, 0.32), Hw(-0.04, 0.24, -0.86), 42),          // hold on the shoe, then rise to the table
    K(49.85, Hw(1.00, 1.40, 0.60), Hw(0.50, 1.14, -0.58), 38),
    K(50.18, Hw(1.02, 1.42, 0.62), Hw(0.46, 1.10, -0.50), 38),
    K(51.80, bt(0.42, 0.34, 0.62), bt(0, 0.020, 0), 34), K(53.60, bt(0.34, 0.26, 0.50), bt(0, 0.025, 0), 32),
    K(55.54, bt(0.30, 0.22, 0.44), bt(0, 0.028, 0), 31),
  ]];
  // the loop tail (t >= LP plays frame 1 at t - DUR)
  const LK = [K(-0.6, sp(0.0810, 0.0180, 0.0680), sp(0.0045, 0.0062, 0.0015), 30), K(0, sp(0.0620, 0.0135, 0.0520), sp(0.0045, 0.0062, 0.0015), 30)];
  function herm(keys, t, idx) {
    const n = keys.length, V3 = (a) => v3(a[0], a[1], a[2]);
    if (t <= keys[0][0]) return V3(keys[0][idx]);
    if (t >= keys[n - 1][0]) return V3(keys[n - 1][idx]);
    let i = 0; while (keys[i + 1][0] < t) i++;
    const seg = (j) => V3(keys[j + 1][idx]).sub(V3(keys[j][idx])).divideScalar(keys[j + 1][0] - keys[j][0]);
    const tan = (j) => { if (j === 0 || j === n - 1) return v3(); const a2 = seg(j - 1), b2 = seg(j); const m = V3(keys[j + 1][idx]).sub(V3(keys[j - 1][idx])).divideScalar(keys[j + 1][0] - keys[j - 1][0]); const lim = 1.6 * Math.min(a2.length(), b2.length()); if (a2.dot(b2) <= 0) return v3(); return m.length() > lim ? m.setLength(lim) : m; };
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
  if (SEGK.length !== SJ.length) throw new Error(`camera segments ${SEGK.length} != joins ${SJ.length}`);
  function segKeys(t) { const i = SJ.filter((j) => t >= j.t).length; return SEGK[Math.min(i, SEGK.length - 1)]; }
  const HITS = [1.05, 1.28, 4.40, 12.70, 17.20, 22.00, 25.30, 28.89, 33.30, 37.40, 41.20, 46.00, 48.60, 52.60];
  const punch = (x, hits) => hits.reduce((m, h) => { const u = x - h; return Math.max(m, u < 0 ? Math.exp(-((u / 0.07) ** 2)) : Math.exp(-u / 0.32)); }, 0);
  const SHAKE = [[1.28, 0.11, 0.0022], [22.00, 0.09, 0.0010], [28.89, 0.16, 0.0048], [46.00, 0.10, 0.0009], [48.60, 0.12, 0.0026], [55.40, 0.20, 0.0060]];
  const shake = (t) => { const v = v3(); for (const [a, d, amp] of SHAKE) { const k = t > a && t < a + d * 4 ? Math.exp(-(t - a) / d) * amp : 0; v.add(v3(Math.sin(t * 91) * k, Math.sin(t * 77 + 1) * k * 0.8, Math.sin(t * 63 + 2) * k * 0.5)); } return v; };
  function camRaw(t) {
    if (t < J.LP) { const c = camKeys(segKeys(t), t); c.fov *= 1 - 0.05 * punch(t, HITS); c.pos.add(shake(t)); return c; }
    return camKeys(LK, t - DUR);
  }

  // ================================================================ labels
  let LBL = [];
  const label = (text, p, a, dy = -90) => { if (a > 0.01) LBL.push([text, p.clone(), a, dy]); };

  // ================================================================ lighting per set
  const FOG = { H: new THREE.FogExp2('#3a3a46', 0.055), G: new THREE.FogExp2('#4a4454', 0.030), F: new THREE.FogExp2('#6a5a52', 0.020) };
  function lights(set, t, ht, cam) {
    rim.intensity = 0; scene.backgroundIntensity = 1; scene.backgroundBlurriness = 0; scene.backgroundRotation.set(0, 0, 0); scene.environmentRotation.set(0, 0, 0);
    if (set === 'H') {
      scene.background = new THREE.Color('#10131a'); scene.environment = ENV.dusk; scene.environmentRotation.set(0, 2.4, 0);
      scene.environmentIntensity = 0.30; scene.fog = FOG.H;
      hemi.color.set('#cdd8ea'); hemi.groundColor.set('#3a3028'); hemi.intensity = 0.30;
      placeDir(key, Hw(0.4, 2.6, -5.0), Hw(-0.4, 0.6, -1.8), 3, 0.5, 14); key.intensity = 1.5; key.color.set('#ffc896');
      placeDir(fill, Hw(1.6, 2.0, 2.2), Hw(0, 1.2, -1.2), 3); fill.intensity = 0.42; fill.color.set('#9fb0cc');
      placeDir(rim, Hw(-1.4, 1.8, -3.2), Hw(-0.2, 1.3, -1.0), 3); rim.intensity = 0.55; rim.color.set('#ffd2a0');
      if (ht < 2.1 || ht >= 50.0) {
        // the two macro moments: a soft bounce so the skirting board and the button read in the dark
        hemi.intensity = 0.55; scene.environmentIntensity = 0.55;
        placeDir(fill, Hw(0.6, 1.5, -0.1), Hw(-0.6, 0.6, -1.3), 1.4, 0.05, 5); fill.intensity = 2.1; fill.color.set('#dce8ff');
        key.intensity = 2.2;
      }
    } else if (set === 'G') {
      scene.background = PH.sky_dusk; scene.backgroundRotation.set(0, 2.1, 0); scene.backgroundIntensity = 0.55;
      scene.environment = ENV.dusk; scene.environmentRotation.set(0, 2.1, 0); scene.environmentIntensity = 0.5; scene.fog = FOG.G;
      hemi.color.set('#c8bcd8'); hemi.groundColor.set('#3a3428'); hemi.intensity = 0.34;
      placeDir(key, Gw(-7, 4.0, -12), Gw(0, 1.3, -3), 6, 0.5, 40); key.intensity = 1.8; key.color.set('#ffab74');
      placeDir(fill, Gw(3, 2.6, 4), Gw(0, 1.3, -2)); fill.intensity = 0.5; fill.color.set('#9fb4e0');
      placeDir(rim, Gw(2.5, 2.0, -6), Gw(0, 1.4, -2.5)); rim.intensity = 0.9; rim.color.set('#ffc49a');
    } else if (set === 'S') {
      scene.background = new THREE.Color('#06080a'); scene.environment = ENV.arctic; scene.environmentIntensity = 0.42; scene.fog = null;
      hemi.color.set('#e4eef4'); hemi.groundColor.set('#121a20'); hemi.intensity = 0.34;
      placeDir(key, Sw(1.6, 4.0, 3.0), Sw(0, 0.8, 0), 3); key.intensity = 2.9; key.color.set('#fff8f0');
      placeDir(rim, Sw(-2.2, 1.6, -3.0), Sw(0, 0.9, 0)); rim.intensity = 2.2; rim.color.set('#a0d8ff');
      placeDir(fill, Sw(3.0, 1.3, -2.5), Sw(0, 0.9, 0)); fill.intensity = 1.4; fill.color.set('#ffc890');
    } else if (set === 'W') {
      // the macro web: backlit, so the dew beads glow and the silk draws itself
      scene.background = new THREE.Color('#0a0c0c'); scene.environment = ENV.dusk; scene.environmentIntensity = 0.22; scene.fog = null;
      hemi.color.set('#d8c8a8'); hemi.groundColor.set('#101410'); hemi.intensity = 0.22;
      placeDir(key, Ww(0.45, 0.62, -1.15), Ww(0, 0.30, 0), 0.8, 0.05, 4); key.intensity = 5.2; key.color.set('#ffcf90');
      placeDir(rim, Ww(-0.55, 0.52, -0.95), Ww(0, 0.30, 0), 0.8, 0.05, 4); rim.intensity = 3.2; rim.color.set('#cfe4ff');
      placeDir(fill, Ww(0.30, 0.40, 0.95), Ww(0, 0.30, 0), 0.8, 0.05, 4); fill.intensity = 0.55; fill.color.set('#9fb4cc');
    } else if (set === 'F') {
      scene.background = PH.sky_dusk; scene.backgroundRotation.set(0, 0.8, 0); scene.backgroundIntensity = 0.7;
      scene.environment = ENV.dusk; scene.environmentRotation.set(0, 0.8, 0); scene.environmentIntensity = 0.62; scene.fog = FOG.F;
      hemi.color.set('#ffd2a8'); hemi.groundColor.set('#443828'); hemi.intensity = 0.38;
      placeDir(key, Fw(-14, 6.5, -18), Fw(0, 1.1, -2), 8, 0.5, 50); key.intensity = 2.4; key.color.set('#ffb074');
      placeDir(fill, Fw(5, 3.0, 5), Fw(0, 1.2, -1.5)); fill.intensity = 0.52; fill.color.set('#a8bce8');
      placeDir(rim, Fw(-6, 2.4, -10), Fw(0.4, 1.1, -1.4)); rim.intensity = 1.5; rim.color.set('#ffc088');
    } else {
      // A: the mud-brick wall in full sun by the lake
      scene.background = PH.sky_day; scene.backgroundBlurriness = 0.25; scene.backgroundRotation.set(0, 1.0, 0);
      scene.environment = ENV.day; scene.environmentIntensity = 0.55; scene.fog = null;
      hemi.color.set('#fff6e2'); hemi.groundColor.set('#6a5a3a'); hemi.intensity = 0.45;
      placeDir(key, Aw(2.6, 2.4, 1.9), Aw(0, 0.74, 0), 1.2, 0.1, 8); key.intensity = 3.6; key.color.set('#fff2d8');
      placeDir(fill, Aw(-1.8, 1.2, 1.4), Aw(0, 0.74, 0), 1.2, 0.1, 8); fill.intensity = 0.85; fill.color.set('#cfe4ff');
      placeDir(rim, Aw(-0.9, 1.0, -0.8), Aw(0, 0.74, 0), 1.2, 0.1, 6); rim.intensity = 1.6; rim.color.set('#ffe2b0');
    }
    void t; void cam;
  }

  // ================================================================ per-set updates
  const EX_OPEN = [[0, 'grin'], [3.30, 'proud'], [4.9, 'deadpan'], [6.1, 'worried']];
  const EX_PORCH = [[16.5, 'sheepish'], [18.0, 'deadpan'], [19.2, 'worried']];
  const EX_END = [[47.1, 'worried'], [48.9, 'sheepish'], [50.3, 'deadpan'], [52.4, 'sly']];

  // ---- H: where the shoe is, at any time. It is a free body, so it never clips the hand.
  // The sole lands flat against the skirting board, so the shoe is turned a quarter turn: with
  // rz = -pi/2 its local +y (the sole's outward normal) points along world +x, away from the wall.
  const SLAP = SPOT.clone().add(v3(0.016, 0.008, 0.004));
  function shoeAt(ht, hand) {
    const held = (h) => (h || HOLD_HAND).clone().add(ht > 46.9 ? v3(0.082, -0.185, 0.046) : v3(0.030, -0.185, 0.040));   // pushed clear of the thigh only while the arm hangs down
    if (ht < 2.80) {
      // the swing: a weighted arc onto the board, a dead stop, a small rebound, then back to the hand
      const u = smooth(clamp(ht / 1.28, 0, 1));
      const a = SLAP.clone().add(v3(0.40, 0.46, 0.26));
      const p = a.clone().lerp(SLAP, u);
      p.y += 0.07 * Math.sin(Math.PI * u) * (1 - u);
      const bounce = ht > 1.28 ? Math.exp(-(ht - 1.28) / 0.09) * 0.05 : 0;
      p.add(v3(bounce, bounce * 0.5, bounce * 0.4));
      const back = smooth(ramp(ht, 1.60, 2.80));
      const h = held(hand);
      p.lerp(h, back);
      return { p, rz: lerp(-2.30, -Math.PI / 2, u) * (1 - back) + 0.55 * back, ry: 1.35 * (1 - back) + 0.55 * back, rx: 0.2 * (1 - u) * (1 - back) };
    }
    if (ht < 47.6) { const h = held(hand); return { p: h, rz: 0.55, ry: 0.55, rx: 0 }; }
    const d = smooth(ramp(ht, 47.6, 48.6));
    const to = v3(-0.14, 0.030, -0.80);                                // on the runner, beside your feet
    return { p: held(hand).lerp(to, d), rz: lerp(0.55, 0.0, d), ry: lerp(0.55, -0.25, d), rx: 0 };
  }

  // ---- H, 0-7.66: the swing, the pop, the pull-back, the grin dying
  function updHall1(t, ht, cam) {
    SPH.g.visible = ht < 1.05;
    if (SPH.g.visible) {
      SPH.step(t);
      SPH.look(0.25 * Math.sin(t * 1.1), 0.08 * Math.sin(t * 0.9));
      SPH.track(Math.sin(t * 1.7), 0.3 * Math.sin(t * 1.1));
      // it lifts a front leg a beat before it goes — the last thing it does is small and calm
      SPH.legs[0].g.rotation.x = -0.45 * ease(ht, 0.55, 0.95);
      SPH.legs[4].g.rotation.x = -0.30 * ease(ht, 0.62, 1.0);
    }
    SPK_H.visible = ht >= 1.05 && ht < 1.75;
    if (SPK_H.visible) { SPK_H.position.copy(SPOT).add(O.H).add(v3(0, 0.006, 0)); popSpark(SPK_H, ht, 1.05, 0.016); }
    // the three webs in the window corner dissolve once the camera can see them
    const fade = 1 - ease(ht, 2.55, 3.45);
    for (const w of Hs.WEBS) { w.fade(fade); w.g.visible = fade > 0.02; }
    // you: turned to the wall for the swing, then round to camera at "Finally."
    const turn = smooth(ramp(ht, 2.45, 3.45));
    const yaw = lerp(-1.18, 0.10, turn);
    const arms = ht < 2.5 ? ARMS.swing : ARMS.hold;
    if (ht > 1.55) placeH(t, { hip: HPH, yaw, expr: exprAt(EX_OPEN, ht), look: turn > 0.5 ? cam.position.clone() : SPOT.clone().add(O.H), arms, energy: 0.9 });
    const sh = shoeAt(ht, host.root.visible ? handW('R') : null);
    SHOE.g.position.copy(sh.p); SHOE.g.rotation.set(sh.rx, sh.ry, sh.rz);
    const onHost = host.root.visible && ht >= 2.2;
    const f = onHost ? headW() : SPOT.clone().add(O.H);
    label('GONE', SPOT.clone().add(O.H).add(v3(0.03, 0.055, 0)), ease(ht, 1.25, 1.45) * (1 - ease(ht, 2.05, 2.25)), -70);
    return { focus: [[onHost ? 'you' : 'the spider', f, onHost ? host.root : null, 0.9]], fd: cam.position.distanceTo(f) };
  }

  // ---- G, 7.66-10.93: down the path, through the corner where a web hung
  function updPath(t, ht, cam) {
    const k = 1 - ease(ht, 8.9, 10.1);                       // the ghost web is already going as we reach it
    GWEB.fade(k * 0.38); GWEB.g.visible = k > 0.03;
    GWEB.g.scale.setScalar(1 + 0.08 * (1 - k));
    const f = Gw(-0.78, 1.92, -4.15);
    label('NOTHING IN THE CORNER', f.clone().add(v3(0.05, 0.12, 0)), ease(ht, 10.0, 10.25) * (1 - ease(ht, 10.75, 10.9)), -80);
    void t;
    return { focus: [['the empty corner', f, null, 0.95]], fd: cam.position.distanceTo(f) };
  }

  // ---- S, 10.93-16.41: the grid of species; one lights red
  function updGrid(t, ht, cam) {
    GRID.g.visible = true; SCL.g.visible = false;
    GRID.g.rotation.y = 0.30 * (1 - smooth(ramp(ht, 10.93, 12.6))) + 0.02 * Math.sin(t * 0.6);
    const lit = ht >= 12.70;
    GRID.setRed(lit ? [77] : []);
    GRID.dimAll(ease(ht, 12.9, 14.2));
    GRID.g.updateMatrixWorld(true);
    const cell = GRID.cells[77].getWorldPosition(v3());
    label('ABOUT 25', cell.clone().add(v3(0.10, 0.16, 0)), ease(ht, 13.6, 13.85) * (1 - ease(ht, 16.1, 16.3)), -70);
    const f = lit ? cell : GRID.g.getWorldPosition(v3());
    return { focus: [['the grid', f, GRID.g, 0.95]], fd: cam.position.distanceTo(f) };
  }

  // ---- G, 16.41-20.33: the shrug at the porch
  function updPorch(t, ht, cam) {
    GWEB.g.visible = false;
    const arms = filterArms((x) => (x < 17.0 ? ARMS.rest : x < 19.2 ? ARMS.shrug : ARMS.palms), ht, 16.5, 0.22);
    placeH(t, { hip: HPG, yaw: 0.18, expr: exprAt(EX_PORCH, ht), look: cam.position.clone(), arms, energy: 1.05 });
    const h = headW();
    return { focus: [['you', h, host.root]], fd: cam.position.distanceTo(h) };
  }

  // ---- W, 20.33-24.48: the dew web, and the fly that hits it
  function updWeb(t, ht, cam) {
    WEB.setDew(ease(ht, 20.33, 21.30));
    const hit = 22.00;
    WEB.ring(Math.max(0, ht - hit), ht > hit ? Math.exp(-(ht - hit) / 0.42) : 0);
    // the fly comes in from the right, stops dead in the silk, then struggles
    const u = smooth(clamp((ht - 20.9) / (hit - 20.9), 0, 1));
    // FLY.g is a child of SETS.W, so these are SET-LOCAL, not world: using Ww() here put the fly
    // 5000 m away and it never appeared in frame.
    const a = v3(0.46, 0.44, 0.22), b = v3(0.072, 0.252, 0.004);
    const p = a.clone().lerp(b, u);
    p.y += 0.035 * Math.sin(Math.PI * u) * (1 - u);
    if (ht > hit) { const s = Math.exp(-(ht - hit) / 0.8); p.add(v3(0.004 * s * Math.sin(t * 24), 0.004 * s * Math.sin(t * 19 + 1), 0)); }
    FLY.g.position.copy(p);
    FLY.g.rotation.set(0.1 + (ht > hit ? 0.5 : 0), -2.1 + 0.9 * u, ht > hit ? -0.9 : -0.25);
    FLY.buzz(t, ht > hit ? 0.35 * Math.exp(-(ht - hit) / 1.1) : 1);
    FLY.g.updateMatrixWorld(true);
    const fw = FLY.g.getWorldPosition(v3());
    const f = ht > hit - 0.4 ? fw : Ww(0, 0.30, 0);
    label('CAUGHT', fw.clone().add(v3(0, 0.030, 0)), ease(ht, 22.25, 22.5) * (1 - ease(ht, 23.1, 23.3)), -62);
    return { focus: [['the web', f, null, 0.85]], fd: cam.position.distanceTo(f) };
  }

  // ---- S, 24.48-32.47: the weighing scales
  function updScales(t, ht, cam) {
    GRID.g.visible = false; SCL.g.visible = true;
    BUGS.items.forEach((q, i) => { const t0 = 25.30 + (i / BUGS.items.length) * 2.1; q.visible = ht > t0; if (q.visible) q.scale.setScalar(Math.max(0.001, pop(ht, t0, 0.18))); });
    PPL.items.forEach((q, i) => { const t0 = 26.40 + (i / PPL.items.length) * 2.0; q.visible = ht > t0; if (q.visible) q.scale.setScalar(Math.max(0.001, pop(ht, t0, 0.18)) * (0.85 + 0.3 * ((i * 7) % 5) / 5)); });
    // 24.48-28.89 the beam holds level; at "they eat more than all of us weigh" it goes right over
    const tilt = -smooth(ramp(ht, 28.89, 30.40));
    SCL.setTilt(tilt + 0.05 * Math.sin(t * 1.3) * (1 - Math.abs(tilt)));
    SCL.g.updateMatrixWorld(true);
    const lp = SCL.pans.left.pan.getWorldPosition(v3()), rp = SCL.pans.right.pan.getWorldPosition(v3());
    label('400-800 MT', lp.clone().add(v3(0, 0.22, 0)), ease(ht, 26.0, 26.25) * (1 - ease(ht, 31.6, 31.85)), -64);
    label('~300 MT', rp.clone().add(v3(0, 0.22, 0)), ease(ht, 27.6, 27.85) * (1 - ease(ht, 29.05, 29.35)), -64);  // out as the pan swings up and off frame
    const f = ht < 28.4 ? SCL.beam.getWorldPosition(v3()) : lp;
    return { focus: [['the scales', f, SCL.g, 0.9]], fd: cam.position.distanceTo(f) };
  }

  // ---- F, 32.47-40.24: the field fills, then one mosquito
  function updField(t, ht, cam) {
    // positions are local to set F; the swarm thins toward the camera so the hero mosquito stays clear
    SWG.userData.set((i) => {
      const d = SWD[i];
      const k = ht > d.tp ? Math.max(1e-4, pop(ht, d.tp, 0.3)) : 1e-4;
      return [
        0.3 + d.r[0] * 13 + 0.26 * Math.sin(t * d.f + d.ph),
        0.7 + d.r[1] * 3.2 + 0.20 * Math.sin(t * d.f * 1.3 + d.ph * 2),
        -3.4 + d.r[2] * 15 + 0.26 * Math.cos(t * d.f * 0.9 + d.ph),
        k, d.ph,
      ];
    }, t);
    MQ1.g.visible = ht >= 36.9;
    if (MQ1.g.visible) {
      MQ1.setWings(t, 0.08);
      MQ1.g.rotation.y = -1.15 + 0.22 * ease(ht, 38.4, 39.1);         // it turns its head to camera
      MQ1.g.position.y = 0.955 + 0.003 * Math.sin(t * 1.6);
      MQ1.g.scale.setScalar(Math.max(0.001, pop(ht, 36.9, 0.35)));
    }
    Fs.key.intensity = 2.4;
    const f = MQ1.g.visible ? MQ1.g.getWorldPosition(v3()).add(v3(0, 0.08, 0)) : Fw(0.35, 1.25, -2.4);
    return { focus: [[MQ1.g.visible ? 'the mosquito' : 'the swarm', f, MQ1.g.visible ? MQ1.g : null, 0.9]], fd: cam.position.distanceTo(f) };
  }

  // ---- A, 40.24-46.98: the jumping spider, the two postures, the pounce
  function updSpider(t, ht, cam) {
    JS.reset();
    JS.step(t);
    // 40.24-41.60  it walks a few steps into the light and turns its face to us
    const walk = smooth(ramp(ht, 40.24, 41.60));
    JS.g.position.set(lerp(-0.082, -0.055, walk), 0.72, 0.075);
    JS.g.rotation.y = lerp(0.95, 0.30, walk) + 0.10 * Math.sin(t * 0.8);
    JS.look(0.12 * Math.sin(t * 0.9), -0.05 + 0.05 * Math.sin(t * 0.7));
    JS.track(Math.sin(t * 1.6) * 0.6, 0.4 * Math.sin(t * 1.1));
    // 44.6-45.7  it looks between the two resting mosquitoes and settles on the angled one
    if (ht >= 44.60) {
      const pick = smooth(ramp(ht, 44.80, 45.45));
      JS.g.rotation.y = lerp(0.30, 1.50, pick);        // round to face the angled one, which is off to its right
      JS.look(lerp(0.3, -0.05, pick), -0.14);
    }
    // 45.70-46.35  the crouch and the pounce onto the angled one
    if (ht >= 45.70 && ht < 46.35) {
      const u = (ht - 45.70) / 0.65;
      if (u < 0.32) JS.crouch(smooth(u / 0.32));
      else JS.pounce((u - 0.32) / 0.68, 0.068, 0.020);
    } else if (ht >= 46.35) JS.pounce(1, 0.068, 0.020);
    for (const q of [MQ_FLAT, MQ_ANG]) { q.setWings(t, 0); q.g.visible = ht >= 44.30; }
    if (ht >= 46.30) MQ_ANG.g.visible = false;                          // it is taken inside the pounce, never shown
    As.key.intensity = 3.6;
    JS.g.updateMatrixWorld(true);
    const face = JS.ceph.getWorldPosition(v3());
    label('RESTS FLAT', MQ_FLAT.g.getWorldPosition(v3()).add(v3(0, 0.012, 0)), ease(ht, 44.8, 45.0) * (1 - ease(ht, 45.65, 45.8)), -58);
    label('RESTS ANGLED', MQ_ANG.g.getWorldPosition(v3()).add(v3(0, 0.012, 0)), ease(ht, 45.0, 45.2) * (1 - ease(ht, 45.65, 45.8)), -58);
    const f = ht < 44.48 ? face
      : ht < 45.45 ? MQ_FLAT.g.getWorldPosition(v3())
      : ht < 46.30 ? MQ_ANG.g.getWorldPosition(v3()) : face;
    const sub = ht < 44.48 ? ['the jumping spider', JS.g]
      : ht < 45.45 ? ['the flat-resting mosquito', MQ_FLAT.g]
      : ht < 46.30 ? ['the angled mosquito', MQ_ANG.g]
      : ['the jumping spider', JS.g];
    return { focus: [[sub[0], f, sub[1], 0.85]], fd: cam.position.distanceTo(f) };
  }

  // ---- H, 46.98-55.54: the shoe goes down, then the button
  function updHall2(t, ht, cam) {
    SPH.g.visible = false; SPK_H.visible = false;
    for (const w of Hs.WEBS) w.g.visible = false;
    BTN.g.visible = ht >= 49.45;
    if (BTN.g.visible) { BTN.g.scale.setScalar(Math.max(0.001, pop(ht, 49.45, 0.3))); BTN.press(0); }  // never pressed on screen
    const toBtn = ht >= 50.4;
    const hip = toBtn ? HPB : HPH;
    const yaw = toBtn ? 0.55 : 0.10;
    if (toBtn) {
      // the thumb comes in over the dome and stops about a centimetre short
      BTN.g.updateMatrixWorld(true);
      const u = smooth(ramp(ht, 51.2, 52.6));
      // the hesitation: after holding, the thumb lifts a centimetre and the dome warms up,
      // so the last two seconds are not a frozen hold
      const back = smooth(ramp(ht, 54.20, 54.75)) * (1 - smooth(ramp(ht, 55.05, 55.45)));
      const stop = BTN.g.getWorldPosition(v3()).add(v3(0, 0.205 + 0.016 * back, 0.045 + 0.010 * back));
      BTN.dome.material.emissiveIntensity = 0.30 * smooth(ramp(ht, 54.10, 55.10));
      const from = THUMB.clone().add(v3(0.10, 0.17, 0.12));
      const target = from.clone().lerp(stop, u);
      placeH(t, { hip, yaw, expr: exprAt(EX_END, ht), look: BTN.g.getWorldPosition(v3()), energy: 0.8,
        arms: { L: { fk: REST, grip: 0.35 }, R: { fk: [1.25, 0.12, 2.15, 0], grip: 0.75, point: 1, target, pole: v3(0.9, 1.1, -0.2), wrist: 0.1 } } });
    } else {
      const arms = filterArms((x) => (x < 48.9 ? ARMS.down : ARMS.rest), ht, 47.1, 0.25);
      placeH(t, { hip, yaw, expr: exprAt(EX_END, ht), look: ht < 49.2 ? cam.position.clone() : SPOT.clone().add(O.H), arms, energy: 0.95 });
    }
    const sh = shoeAt(ht, handW('R'));
    SHOE.g.position.copy(sh.p); SHOE.g.rotation.set(sh.rx, sh.ry, sh.rz);
    const onBtn = ht >= 49.62;
    const onShoe = !onBtn && ht >= 47.92;                 // the camera is down at your feet and the shoe here
    const h = onBtn ? BTN.g.getWorldPosition(v3()) : (onShoe ? SHOE.g.getWorldPosition(v3()) : headW());
    const nm = onBtn ? 'the button' : (onShoe ? 'the shoe' : 'you');
    return { focus: [[nm, h, onBtn ? BTN.g : (onShoe ? SHOE.g : host.root), 0.9]], fd: cam.position.distanceTo(h) };
  }

  function update(t, camera) {
    const ht = t >= J.LP ? t - DUR : t;
    const set = setOf(ht);
    for (const k of SETK) SETS[k].visible = k === set;
    host.root.visible = false; LBL = [];
    camera.updateMatrixWorld(true);
    lights(set, t, ht, camera);
    let r;
    if (set === 'H') r = ht < J.A ? updHall1(t, ht, camera) : updHall2(t, ht, camera);
    else if (set === 'G') r = ht < J.B ? updPath(t, ht, camera) : updPorch(t, ht, camera);
    else if (set === 'S') r = ht < J.C ? updGrid(t, ht, camera) : updScales(t, ht, camera);
    else if (set === 'W') r = updWeb(t, ht, camera);
    else if (set === 'F') r = updField(t, ht, camera);
    else r = updSpider(t, ht, camera);
    const actors = [];
    if (host.root.visible) actors.push(['you', host.root, { air: false }]);
    if (typeof window !== 'undefined') window.__cam = camera;
    return { subjects: [], focus: r.focus, focusDist: r.fd, actors };
  }

  // ================================================================ the 2D overlay
  const FONT = (px) => `900 ${px}px Inter, "Noto Color Emoji"`;
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const STY = { fact: ['#14213d', '#ffd23a'], bad: ['#ff3b4e', '#ffffff'], ok: ['#1fbf6a', '#ffffff'], dark: ['rgba(10,12,16,0.78)', '#ffffff'] };
  function pillTag(g, W2, x, y, text, style, s, { px = 60, sub = null } = {}) {
    if (s <= 0.002) return;
    const [bg, fg] = STY[style];
    g.save(); g.translate(x, y); g.scale(s, s);
    g.font = FONT(px); const tw = g.measureText(text).width;
    let sw = 0; if (sub) { g.font = FONT(Math.round(px * 0.42)); sw = g.measureText(sub).width; g.font = FONT(px); }
    const k = Math.min(1, (W2 - 140) / Math.max(tw, sw)); g.scale(k, k);
    const h = px * 1.55 + (sub ? px * 0.62 : 0), w = Math.max(tw, sw) + px * 1.1;
    g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 22; g.shadowOffsetY = 9;
    rr(g, -w / 2, -h / 2, w, h, Math.min(h / 2, 44)); g.fillStyle = bg; g.fill();
    g.shadowColor = 'transparent'; g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.stroke();
    g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = fg;
    g.fillText(text, 0, -(sub ? px * 0.31 : 0) + px * 0.04);
    if (sub) { g.font = FONT(Math.round(px * 0.42)); g.globalAlpha = 0.9; g.fillText(sub, 0, px * 0.52); }
    g.restore();
  }
  // Every figure here is the one the script says, with its source or its caveat in the sub-line.
  const TAGS = [
    [1.35, 3.10, 'IT WAS ALREADY GONE', 'ok', { px: 56, y: 0.70 }],
    [4.40, 7.40, 'NO MORE WEBS', 'dark', { px: 58, y: 0.705, sub: 'EVERY SPIDER ON EARTH, ALL AT ONCE' }],
    [13.60, 16.20, 'ABOUT 25 OF ~53,000', 'fact', { px: 48, y: 0.70, sub: 'MEDICALLY SIGNIFICANT SPECIES · UNDER 1 IN 2,000' }],
    [17.60, 20.10, 'YOU WERE SCARED OF NOTHING', 'ok', { px: 44, y: 0.705 }],
    [22.30, 24.30, '400-800 MILLION TONNES', 'fact', { px: 46, y: 0.70, sub: 'OF INSECTS A YEAR · MODELLED ESTIMATE, NYFFELER & BIRKHOFER 2017' }],
    [27.00, 28.70, 'EVERY HUMAN ALIVE: ~300 MT', 'fact', { px: 44, y: 0.705, sub: 'TOTAL HUMAN BODY MASS, WET WEIGHT' }],
    [29.60, 32.30, 'MORE THAN ALL OF US WEIGH', 'bad', { px: 44, y: 0.70, sub: 'EVERY SINGLE YEAR' }],
    [34.60, 36.20, 'NOTHING ELSE EATS LIKE THAT', 'bad', { px: 44, y: 0.705 }],
    [38.40, 40.10, 'FLIES. CROP PESTS.', 'bad', { px: 54, y: 0.70, sub: 'AND THE ONE YOU HATE MOST' }],
    [42.90, 44.40, 'EVARCHA CULICIVORA', 'ok', { px: 48, y: 0.70, sub: 'A JUMPING SPIDER FROM AROUND LAKE VICTORIA' }],
    [44.90, 46.80, 'IT PICKS THE ANGLED ONES', 'ok', { px: 44, y: 0.705, sub: 'ANOPHELES RESTS AT AN ANGLE — THE MOSQUITOES THAT CARRY MALARIA' }],
    [47.60, 50.00, 'IT WAS ON YOUR SIDE', 'ok', { px: 54, y: 0.70 }],
    [51.30, 55.40, '👍 = STILL PRESS IT', 'bad', { px: 56, y: 0.585 }],
    [52.60, 55.40, '💬 NO = LEAVE THEM', 'ok', { px: 54, y: 0.69 }],
  ];
  function overlay(g, t, W2, H2) {
    const ht = t >= J.LP ? t - DUR : t;
    const Y = H2 * 0.70;
    const cam = typeof window !== 'undefined' ? window.__cam : null;
    if (cam) for (const [text, p, a, dy] of LBL) {
      const q = p.clone().project(cam); if (q.z > 1) continue;
      const x = (q.x * 0.5 + 0.5) * W2, y = (-q.y * 0.5 + 0.5) * H2;
      g.save(); g.globalAlpha = a; g.font = FONT(44); const tw = g.measureText(text).width;
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + dy + 34); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill();
      rr(g, x - tw / 2 - 22, y + dy - 30, tw + 44, 64, 32); g.fillStyle = 'rgba(12,14,20,0.82)'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + dy + 3); g.restore();
    }
    for (const [t0, t1, text, sty, o] of TAGS) {
      if (ht < t0 || ht > t1 + 0.2) continue;
      pillTag(g, W2, W2 / 2, o && o.y ? H2 * o.y : Y, text, sty, pop(ht, t0) * (1 - ease(ht, t1, t1 + 0.2)), o || {});
    }
  }

  scene.updateMatrixWorld(true);
  return {
    scene, camRaw, update, overlay,
    exposure: (t) => {
      const ht = t >= J.LP ? t - DUR : t; const s = setOf(ht);
      const e = { H: 0.90, G: 1.00, S: 1.15, W: 1.25, F: 1.00, A: 0.95 }[s];
      return s === 'H' && (ht < 2.2 || ht >= 50.4) ? e * 1.7 : e;
    },
    bloom: () => [1.2, 0.3, 0.5],
    post: (t) => {
      const ht = t >= J.LP ? t - DUR : t; const s = setOf(ht);
      const macro = (s === 'H' && (ht < 2.2 || ht >= 51.0)) || s === 'W' || s === 'A' || (s === 'F' && ht >= 37.6);
      return { thermal: 0, warp: 0, glare: 0, sat: 1.08, aperture: macro ? 0.0009 : s === 'S' ? 0.0025 : s === 'G' ? 0.0016 : 0.0013 };
    },
    vignette: 0.2,
    title: null,
    cta: null,
    hilite: new Set(['SPIDER', 'SPIDERS', 'VANISHED', 'FINALLY', 'MISTAKE', 'WEBS', 'CORNER', 'FIFTY-THREE', 'THOUSAND', 'SPECIES', 'TWENTY-FIVE', 'HURT', 'NOTHING', 'BILL', 'FOUR', 'HUNDRED', 'MILLION', 'TONNES', 'INSECTS', 'WEIGHS', 'THREE', 'MORE', 'YEAR', 'BACK', 'FLIES', 'PESTS', 'HATE', 'AFRICA', 'JUMPING', 'HUNTS', 'MOSQUITOES', 'MALARIA', 'POSTURE', 'SIDE', 'BUTTON', 'LIKE', 'PRESS', 'COMMENT']),
  };
}
