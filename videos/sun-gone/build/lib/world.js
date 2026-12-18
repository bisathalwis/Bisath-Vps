// "What If the Moon Disappeared Tomorrow?" — the channel's second long video (16:9, 7:18, the user's own voice).
// A sequel to "What If Every Human Disappeared Tomorrow?": the same remote fast-forwards time, chapter by chapter.
// Everything is a pure function of t. Places are joined only inside a whip smear, a white flash or a dark dip.
// Every shot is anchored to a voice line (at('n12')) or a word. House rule §11: nothing flickers — lights fade,
// the Moon fades over half a second, flashes are eased. The video loops: the last shot glides back into frame 1.
import * as THREE from 'three';
import { v3, lerp, smooth, ramp, clamp } from './core.js';
import { makeHuman, EXPR, EXPR_DEF, PRESETS } from './human.js';
import { physSky, envFromSky, starfield } from './realworld.js';
import { PH } from './ph.js';
import { idle, saccade, armsJitter } from './alive.js';
import { buildSets } from './eg/sets.js';
import { makeRemote } from './eg/props.js';
import { buildMoonSets, makeMapPhone, makeCoat } from './mg/sets.js';
import { buildMoonExplain, DX } from './mg/explain.js';
import { makeMoonBall, haloSprite, makeAlarmClock } from './mg/props.js';

export const JOINS = [];
export const BEATS = [];
const D2R = Math.PI / 180;
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
const K = (dt, px, py, pz, lx, ly, lz, fov = 45, roll = 0) => [dt, v3(px, py, pz), v3(lx, ly, lz), fov, roll];
const ease = (t, a, b) => smooth(ramp(t, a, b));

export function buildWorld(renderer, EVENTS, LINES) {
  const DUR = EVENTS.scene_end, VO = EVENTS.vo;
  const at = (k, f = 0) => VO[k] + f * LINES[k].duration;
  const end = (k) => VO[k] + LINES[k].duration;
  const word = (k, i) => { const w = LINES[k].words; const j = i < 0 ? w.length + i : i; return VO[k] + w[j][1]; };
  const wordOf = (k, w) => { const L = LINES[k].words; const j = L.findIndex((x) => String(x[0]).toLowerCase().replace(/[^a-z]/g, '') === w); if (j < 0) throw new Error(`no word "${w}" in ${k}`); return VO[k] + L[j][1]; };
  const scene = new THREE.Scene();
  const SETK = ['C', 'E', 'V', 'T', 'BE', 'HA', 'SA', 'FI', 'RE', 'EC', 'HG', 'HM', 'DS', 'PR', 'W', 'P', 'R', 'D', 'N', 'Q', 'U', 'K', 'Y', 'B', 'L', 'I', 'F', 'S', 'G', 'M', 'Z', 'H', 'X'];
  const O = {}; SETK.forEach((k, i) => { O[k] = v3((i % 6) * 6000 - 15000, 0, Math.floor(i / 6) * 6000 - 9000); });
  O.C = v3(0, 0, 0);

  // ---------------------------------------------------------------- the host (look unchanged) + the remote + a phone + a coat
  const host = makeHuman(PRESETS.host, 7); scene.add(host.root); host.root.rotation.order = 'YXZ';
  { const blob = host.root.children.find((c) => c.isMesh && c.material && c.material.depthWrite === false); if (blob) blob.visible = false; }
  const remote = makeRemote(); host.arms.R.hand.root.add(remote); remote.position.set(0, -0.085, 0.02); remote.rotation.set(Math.PI / 2, 0, 0);
  const phone = makeMapPhone(); host.arms.L.hand.root.add(phone); phone.position.set(0, -0.09, 0.03); phone.rotation.set(-0.2, 0, 0);
  const coat = makeCoat(); host.arms.L.hand.root.add(coat); coat.position.set(0, -0.06, 0.02);
  const TB = 60;   // the crowd walks (they never vanish in this video)
  function makePlacer(H) {
    const SAMP = [];
    H.root.traverse((m) => { if (!m.isMesh || !m.geometry?.attributes?.position) return; const mat = Array.isArray(m.material) ? m.material[0] : m.material; if (mat && (mat.depthWrite === false || (mat.transparent && mat.opacity < 0.5))) return; if (m.parent === remote || [phone, coat].some((x) => { for (let p = m.parent; p; p = p.parent) if (p === x) return true; return false; })) return; const n = m.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 40)); const idx = []; for (let i = 0; i < n; i += st) idx.push(i); SAMP.push([m, idx]); });
    const _v = v3();
    const lowest = () => { let lo = 1e9; for (const [m, idx] of SAMP) { let vis = true; for (let p = m; p; p = p.parent) if (!p.visible) { vis = false; break; } if (!vis) continue; const pa = m.geometry.attributes.position; for (const i of idx) { _v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); if (_v.y < lo) lo = _v.y; } } return lo; };
    return function place(t, { hip, yaw = 0, pitch = 0, floor = 0, expr = 'neutral', look, nod = 0, turn = 0, tilt = 0, arms, lean = 0, talk = 0, walk = 0, phase = 0, energy = 1, still = false, blink = 0 }) {
      const I = still || walk > 0.3 ? { nod: 0, turn: 0, tilt: 0, lean: 0, yaw: 0, dx: 0, weight: 0 } : idle(t, H.seed || 7, energy);
      const lk = look ? look.clone().add(saccade(t, H.seed || 7, 0.03)) : null;
      const am = arms && !still && walk < 0.3 ? armsJitter(arms, t, H.seed || 7, energy) : arms;
      for (let it = 0; it < 2; it++) {
        H.root.rotation.set(pitch, yaw + I.yaw, 0);
        if (it === 0) H.root.position.set(hip.x, floor, hip.z);
        H.root.updateMatrixWorld(true);
        H.update(t, { expr: typeof expr === 'object' ? expr : EXPR[expr] || EXPR.neutral, look: lk, talk, nod: nod + I.nod, turn: turn + I.turn, tilt: tilt + I.tilt, lean: lean + I.lean, arms: am, weight: I.weight * 0.8, walk, phase, blink });
        H.root.updateMatrixWorld(true);
        H.root.position.y += floor + 0.002 - lowest() + ((typeof window !== 'undefined' && window.__P && window.__P.sink) || 0);
        H.root.updateMatrixWorld(true);
      }
      H.root.visible = true;
    };
  }
  host.seed = 7;
  const placeH = makePlacer(host);

  // ---------------------------------------------------------------- skies and light
  const SK = {
    day: physSky({ elev: 38, az: 135, turbidity: 3, rayleigh: 1.8 }),
    night: physSky({ elev: -11, az: 250, turbidity: 2, rayleigh: 1.2 }),
    high: physSky({ elev: 22, az: 110, turbidity: 2, rayleigh: 1.4 }),
    haze: physSky({ elev: 30, az: 150, turbidity: 8, rayleigh: 2.2 }),
    overcast: physSky({ elev: 30, az: 160, turbidity: 18, rayleigh: 3.5, mie: 0.02 }),
    dawn: physSky({ elev: 6, az: 95, turbidity: 6, rayleigh: 2.6, mie: 0.006, g: 0.85 }),
    sunset: physSky({ elev: 3, az: 255, turbidity: 7, rayleigh: 2.8, mie: 0.007, g: 0.86 }),
  };
  const ENV = {}; for (const k in SK) ENV[k] = envFromSky(renderer, SK[k].sky, k === 'night' ? 0x060810 : 0x3a3428);
  if (PH.sky_day) {
    const pm = new THREE.PMREMGenerator(renderer); ENV.day = ENV.high = pm.fromEquirectangular(PH.sky_day).texture; pm.dispose();
    const a = (0.605 - 0.5) * 2 * Math.PI, el = 49.5 * Math.PI / 180;
    SK.day.sun = v3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el));
  }
  // look per sky: [sun colour, sun k, hemi sky, hemi ground, hemi k, env k, exposure, background (null = the sky dome), fog]
  const LOOK = {
    day: ['#fff1de', 4.4, '#cfe4ff', '#6a5a48', 0.45, 0.6, 0.95, null, ['#c6d2dc', 140, 1100]],
    night: ['#b4c8ff', 1.1, '#3a4a7a', '#141018', 0.7, 0.3, 1.9, null],
    high: ['#fff4e8', 4.6, '#b8d0f0', '#dfe6ee', 0.45, 0.8, 0.9],
    haze: ['#fff0e0', 3.4, '#d8e0e8', '#6a6050', 0.7, 0.9, 0.95, null, ['#d8d8d4', 300, 2200]],
    overcast: ['#e8ecf0', 1.4, '#c8ccd0', '#5a5a50', 1.1, 1.0, 1.15, null, ['#c8ccd2', 120, 1200]],
    dawn: ['#ffc890', 2.6, '#c0c8e0', '#5a5048', 0.6, 0.8, 1.1, null, ['#d8c8c0', 300, 2500]],
    sunset: ['#ffa060', 2.6, '#d0a890', '#6a4a30', 0.6, 0.8, 1.15],
    indoor: ['#fff4e4', 0.9, '#f4ece0', '#5a5048', 0.7, 0.45, 1.05, '#1a1816'],
    studio: ['#ffffff', 2.4, '#d0d4d8', '#202022', 0.6, 0.4, 1.2, '#18191b'],
    space: ['#fff8f0', 3.2, '#101828', '#000000', 0.06, 0.0, 1.1, '#000000'],
    void: ['#fff8f0', 0.0, '#101828', '#000000', 0.08, 0.0, 1.1, '#000000'],
    moon: ['#ffffff', 3.6, '#101010', '#000000', 0.04, 0.0, 1.05, '#000000'],
    reef: ['#cfe8ff', 1.5, '#5a9ad0', '#0a2030', 1.0, 0.3, 1.35, '#05263e', ['#073452', 2, 34]],
    primal: ['#ffb080', 2.4, '#d08060', '#2a1810', 0.6, 0.6, 1.05, null, ['#8a5a48', 150, 1600]],
  };
  const SKYOF = { indoor: 'day', studio: 'day', space: 'night', void: 'night', moon: 'night', reef: 'night', primal: 'sunset' };
  const hemi = new THREE.HemisphereLight('#fff', '#444', 0.6); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff', 3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02; scene.add(key, key.target);
  const domes = {}; for (const k in SK) { const s = SK[k].sky; s.visible = false; scene.add(s); domes[k] = s; }
  const SUNDIR = { indoor: v3(0.4, 0.8, 0.5), studio: v3(0.6, 0.9, 0.8), space: v3(-0.6, 0.3, 0.75), void: v3(-0.6, 0.3, 0.75), moon: v3(0.5, 0.35, 0.6), reef: v3(0.2, 1, 0.3) };

  // ---------------------------------------------------------------- the sky Moon (one, shared by every sky), stars, a meteor
  const MOOND = v3(-0.1, 0.3, -1).normalize(), MDIST = 1500;
  const skyMoon = makeMoonBall(1, { glow: 1.25 }); scene.add(skyMoon); skyMoon.material.fog = false;
  const moonHalo = haloSprite('rgba(220,230,255,0.55)', 'rgba(220,230,255,0)'); moonHalo.material.fog = false; scene.add(moonHalo);
  const stars = new THREE.Group(); scene.add(stars); const starPts = starfield(stars, { n: 6000, r0: 1700, r1: 1900, seed: 77 });
  starPts.material.size = 3.4;   // stars must read on a 1080p frame
  const starMats = []; stars.traverse((o) => { if (o.material) { o.material.transparent = true; o.material.fog = false; o.material.depthWrite = false; starMats.push([o.material, o === starPts ? 1 : 0.8]); } });
  const meteor = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.05, 160, 8).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe8c0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); meteor.userData.noOcclude = true; scene.add(meteor);

  let LBL = [];
  const SET = buildSets({ scene, O, PRE: PRESETS, makeHuman, makePlacer, TB, crowdBlocks: (ct, p) => ct < 11 && ((Math.abs(p.x) > 6.4 && Math.abs(p.z) > 6.4) || Math.hypot(p.x - 16, p.z + 3.5) < 2.5) });
  Object.assign(SET, buildMoonSets({ scene, O, PRE: PRESETS, makeHuman, makePlacer }));
  for (const k of ['P', 'R', 'D', 'N', 'Q', 'U', 'K', 'Y', 'B', 'L', 'I', 'F', 'S', 'G', 'M', 'Z', 'H', 'X']) if (SET[k]) { SET[k].g.visible = false; }
  const VX = SET.extraV(SET.V.g);
  // the Moon in the space set (for the wide Earth-and-Moon shot), and handles on the planet
  const eMoon = makeMoonBall(16); eMoon.position.set(170, 12, 150); SET.E.g.add(eMoon);
  const eEarth = SET.E.g.children.find((c) => c.userData && c.userData.clouds);
  // the alarm clock on the hotel-room bedside table (the bedroom)
  const clock = makeAlarmClock(); clock.position.set(-1.55, 0.6, -2.15); clock.rotation.y = 0.5; SET.T.g.add(clock);
  // explainer cutaways (W)
  { const g = new THREE.Group(); g.position.copy(O.W); scene.add(g); const D = buildMoonExplain(g);
    SET.W = { g, sky: 'space', D, update(t, st) { for (const k in D) D[k].g.visible = k === st.dia; const d = D[st.dia]; if (!d) return { focus: [], actors: [] }; g.updateMatrixWorld(true);
      const labels = (d.update(t, { ...st, t0: t - st.lt, lab: st.lab || (() => 0) }) || []).map(([txt, p, a, dx, dy]) => [txt, d.g.localToWorld(p.clone()), a, dx, dy]);
      return { focus: st.focus === 'none' ? [] : [[st.dia, d.g.localToWorld(v3(...(st.fp || [0, 0, 0])))]], actors: [], labels }; } }; }

  // ---------------------------------------------------------------- arm poses
  const REST = [0.06, 0.12, 0.3, 0];
  const A = {
    rest: { L: { fk: REST, grip: 0.3 }, R: { fk: REST, grip: 0.9 } },
    remote: { L: { fk: REST, grip: 0.3 }, R: { fk: [0.95, 0.1, 1.45, 0], grip: 0.9 } },
    remoteHi: { L: { fk: REST, grip: 0.3 }, R: { fk: [1.25, 0.05, 1.25, 0], grip: 0.9 } },
    tap: { L: { fk: REST, grip: 0.3 }, R: { fk: [0.9, 0.05, 0.5, 0], grip: 0.6 } },
    open: { L: { fk: REST, grip: 0.3 }, R: { fk: [0.95, 0.15, 0.4, 0], grip: 0.8 } },
    recoil: { L: { fk: [1.2, 0.3, 1.9, 0], grip: 0.1, spread: 1 }, R: { fk: [0.6, 0.3, 0.9, 0], grip: 0.9 } },
    heart: { L: { fk: [0.55, -0.45, 2.1, 0], grip: 0.1, spread: 1 }, R: { fk: REST, grip: 0.9 } },
    bottle: { L: { fk: [1.15, 0.15, 1.5, 0], grip: 0.85 }, R: { fk: [0.6, 0.12, 1.1, 0], grip: 0.9 } },
    shrug: { L: { fk: [0.45, 0.55, 1.5, 0], grip: 0.0, spread: 1 }, R: { fk: [0.45, 0.55, 1.5, 0], grip: 0.9 } },
    lie: { L: { fk: [0.2, 0.6, 0.4, 0], grip: 0.2 }, R: { fk: [1.4, 0.2, 1.4, 0], grip: 0.9 } },
    show: { L: { fk: REST, grip: 0.3 }, R: { fk: [1.3, 0.0, 0.45, 0], grip: 0.9 } },                                  // holds the remote out to the lens
    one: { L: { fk: [0.95, 0.2, 1.75, 0], grip: 0.0, point: 1 }, R: { fk: [0.95, 0.1, 1.45, 0], grip: 0.9 } },          // "one button": a raised finger
    shrugR: { L: { fk: [0.45, 0.55, 1.5, 0], grip: 0.0, spread: 1 }, R: { fk: [0.8, 0.3, 1.3, 0], grip: 0.9 } },
    pointL: { L: { fk: [1.4, 0.15, 0.15, 0], grip: 0.0, point: 1 }, R: { fk: [0.95, 0.1, 1.45, 0], grip: 0.9 } },        // points at you / at something
    pointUp: { L: { fk: [2.7, 0.2, 0.2, 0], grip: 0.0, point: 1 }, R: { fk: [0.95, 0.1, 1.45, 0], grip: 0.9 } },       // "up there"
    pointDown: { L: { fk: [0.55, 0.15, 0.15, 0], grip: 0.0, point: 1 }, R: { fk: [0.95, 0.1, 1.45, 0], grip: 0.9 } },   // "down in the comments"
    chin: { L: { fk: [0.7, -0.25, 2.4, 0], grip: 0.45 }, R: { fk: [0.95, 0.1, 1.45, 0], grip: 0.9 } },                 // thinking
    shh: { L: { fk: [0.85, -0.3, 2.5, 0], grip: 0.0, point: 1 }, R: { fk: [0.95, 0.1, 1.45, 0], grip: 0.9 } },         // finger to the lips: "quiet"
    openL: { L: { fk: [0.75, 0.45, 0.9, 0], grip: 0.0, spread: 1 }, R: { fk: [0.95, 0.1, 1.45, 0], grip: 0.9 } },      // an open palm, explaining
  };
  const blendArms = (a, b, k) => { const o = {}; for (const s of ['L', 'R']) o[s] = { fk: a[s].fk.map((x, i) => lerp(x, b[s].fk[i], k)), grip: lerp(a[s].grip, b[s].grip, k), spread: lerp(a[s].spread || 0, b[s].spread || 0, k) }; return o; };
  const armsAt = (lt, seq) => { let cur = A[seq[0][1]]; for (let i = 1; i < seq.length; i++) { const [t0, k] = seq[i]; if (lt >= t0) cur = blendArms(cur, A[k], smooth(ramp(lt, t0, t0 + 0.45))); } return cur; };
  const talkAt = (t) => { for (const k in VO) { const L = LINES[k]; if (!L || !L.env) continue; const s = VO[k]; if (t >= s && t < s + L.duration) return clamp(L.env[Math.min(L.env.length - 1, Math.floor((t - s) * 60))] * 1.1, 0, 1); } return 0; };

  Object.assign(A, {
    phone: { L: { fk: [1.15, -0.1, 1.75, 0], grip: 0.85 }, R: { fk: [0.95, 0.1, 1.45, 0], grip: 0.9 } },      // holds the phone up to read it
    torch: { L: { fk: [1.35, 0.1, 0.5, 0], grip: 0.85 }, R: { fk: [0.95, 0.1, 1.45, 0], grip: 0.9 } },        // points the phone torch ahead
    coat: { L: { fk: [0.35, 0.25, 0.35, 0], grip: 0.9 }, R: { fk: [0.95, 0.1, 1.45, 0], grip: 0.9 } },        // carries the coat by the collar
    coatUp: { L: { fk: [1.3, 0.35, 0.6, 0], grip: 0.9 }, R: { fk: [0.95, 0.1, 1.45, 0], grip: 0.9 } },        // holds it out
    flip: { L: { fk: REST, grip: 0.3 }, R: { fk: [1.2, -0.25, 1.6, 0.8], grip: 0.9 } },                         // turns the remote over (⏪)
    reach: { L: { fk: [0.75, 0.1, 0.25, 0], grip: 0.2, spread: 1 }, R: { fk: [0.95, 0.1, 1.45, 0], grip: 0.9 } }, // reaches down
    pocket: { L: { fk: REST, grip: 0.3 }, R: { fk: [0.1, 0.25, 0.2, 0], grip: 0.9 } },                         // the remote still in the pocket
  });

  // ================================================================ the shot list
  const BE = SET.BE, gyB = (x, z) => BE.groundY(x, z);
  const TP = [end('n6'), end('n16'), end('n28'), end('n40'), end('n49'), end('n59'), end('n67'), end('n74'), end('n82')].map((x) => x + 0.15);
  const LP = at('n88') - 0.25;   // the last shot (it ends exactly on frame 1's camera, so the video loops)
  const pressK = (t) => Math.max(...TP.map((p) => Math.exp(-(((t - p) / 0.1) ** 2))));
  const KW = (d, dt, px, py, pz, lx, ly, lz, fov = 44) => K(dt, px + DX[d], py, pz, lx + DX[d], ly, lz, fov);
  const labs = (t, list) => (i) => { const w = list[i]; if (!w) return 0; return pop(t, w[0], 0.3) * (1 - smooth(ramp(t, w[1], w[1] + 0.25))); };
  const sunHaze = SK.haze.sun.clone().normalize();
  const MOON_UP = (a = 1, o = {}) => ({ moon: a, moonlight: a, ...o });
  // frame 1 (and the loop target): you on the beach under a huge full Moon
  const F1 = [K(0, 2.7, 1.05, 3.5, -0.9, 3.1, -8, 40), K(4.4, 2.3, 1.15, 2.9, -0.7, 3.0, -8, 38)];
  const beHost = (lt, t, o = {}) => ({ hip: v3(0, 0, 0), floor: gyB(0, 0), yaw: Math.PI - 0.5, expr: 'neutral', arms: A.remote, ...o });
  const SH = [
    // ---------------------------------------------------------------- cold open: the beach at midnight; the Moon fades out over half a second
    { t: 0, set: 'BE', sky: 'night', join: 'cont', keys: F1,
      st: (lt, t) => { const f = 1 - ease(t, wordOf('n0', 'disappeared') + 0.15, wordOf('n0', 'disappeared') + 0.65); return MOON_UP(f, { stars: lerp(0.9, 0.3, f) }); },
      host: (lt, t) => { const g = wordOf('n0', 'disappeared') + 0.15; return beHost(lt, t, { expr: t < g ? 'neutral' : t < g + 1.2 ? 'shock' : 'worried', look: v3(0, 0, 0).addScaledVector(MOOND, 60).add(v3(0, 1.6, 0)), lean: t > g && t < g + 0.6 ? -0.08 * Math.sin((t - g) / 0.6 * Math.PI) : 0, arms: A.pocket, noRemote: true, noGest: true, talk: 0 }); } },
    { t: at('n1') - 0.25, set: 'BE', sky: 'night', join: 'whip', dir: 0, keys: [K(0, 1.0, 1.55, -2.6, 0, 1.6, 0, 36), K(3.6, 0.75, 1.58, -2.2, 0, 1.62, 0, 34)],
      st: () => ({ stars: 0.95 }),
      host: (lt, t) => beHost(lt, t, { yaw: Math.PI - 0.15 + 0.15 * ease(lt, 1.6, 2.4) * 0, expr: lt < 1.6 ? 'worried' : 'deadpan', look: lt < 1.4 ? v3(0, 40, -60) : null, camLook: lt >= 1.4, arms: armsAt(lt, [[0, 'pocket'], [1.6, 'shrug'], [3.0, 'pocket']]), noRemote: true, noGest: lt < 1.6 }) },
    // the three glimpses ahead (a fast look into the future)
    { t: at('n2') - 0.25, set: 'HA', sky: 'dawn', join: 'white', keys: [K(0, 6, 3.2, 6, -3, -3.2, -9, 44), K(3.6, 2, 2.6, 5, -6, -3.4, -10, 42)], st: { tide: -3.3 } },
    { t: at('n3') - 0.25, set: 'SA', sky: 'night', join: 'white', keys: [K(0, -1.5, 1.0, 3.0, -2.6, 0.9, -11, 26), K(2.7, -1.7, 0.98, 1.8, -2.6, 0.9, -11, 22)], st: { stars: 1, eyes: 1, focus: 'lions' } },
    { t: at('n4') - 0.25, set: 'E', sky: 'space', join: 'white', keys: [K(0, 40, 30, 260, 0, 0, 0, 40), K(5.6, 20, 20, 220, 0, 0, 0, 38)], st: (lt) => ({ tilt: lerp(0.41, 0.95, ease(lt, 0.4, 5.4)), focus: 'earth' }) },
    { t: at('n5') - 0.25, set: 'BE', sky: 'night', join: 'whip', dir: 0, keys: [K(0, 0.6, 1.4, -1.9, 0.05, 1.3, 0, 34), K(4.2, 0.55, 1.45, -1.6, 0.05, 1.35, 0, 32)],
      st: () => ({ stars: 0.95 }),
      host: (lt, t) => beHost(lt, t, { yaw: Math.PI - 0.1, expr: lt < 0.6 ? 'deadpan' : lt < 2.2 ? 'sly' : 'excited', camLook: true, noRemote: lt < 0.55, arms: armsAt(lt, [[0, 'pocket'], [0.5, 'remote'], [0.95, 'show'], [2.1, 'remoteHi']]), noGest: true, nod: lt > 2.2 && lt < 2.8 ? 0.15 * Math.sin((lt - 2.2) / 0.6 * Math.PI) : 0 }) },
    // ---------------------------------------------------------------- +1.3 SECONDS: the city still sees the Moon (its last light is on the way)
    { t: TP[0] + 0.25, set: 'C', sky: 'night', join: 'whip', dir: 0, ch: '+1.3 SECONDS', keys: [K(0, 7, 1.5, 14, 0, 4, -6, 46), K(9.0, 4.8, 1.55, 10, 0, 3.6, -6, 44)],
      st: (lt) => ({ ct: lt + 1, age: 0, lights: 1, tod: 'night', traffic: false, ...MOON_UP(1, { stars: 0.3, moonDir: [-0.15, 0.32, -1] }) }) },
    { t: at('n9') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('light', 0, 0, 2.4, 17, 0, 0, 0, 44), KW('light', 6.3, 1.5, 1.4, 14.5, 0.5, 0, 0, 44), KW('light', 9.6, -3.5, 1.0, 11.5, -3, 0, 0, 44)],
      st: (lt, t) => ({ dia: 'light', fp: [0, 0, 0], cut: wordOf('n10', 'then') - 0.4, lab: labs(t, [[at('n9') + 0.6, end('n9')], [at('n9') + 0.9, wordOf('n10', 'then') + 1.2], [wordOf('n9', 'so') + 0.2, end('n9') + 0.2], [wordOf('n10', 'last'), wordOf('n10', 'then')]]) }) },
    { t: wordOf('n10', 'then') - 0.3, set: 'C', sky: 'night', join: 'whip', dir: 0, keys: [K(0, 6.2, 1.5, 12.6, 0.5, 3.4, -4, 40), K(5.6, 5.6, 1.5, 11.6, 0.5, 3.0, -4, 38)],
      st: (lt, t) => { const f = 1 - ease(t, wordOf('n10', 'lights') - 0.1, wordOf('n10', 'lights') + 0.4); return { ct: lt + 0.5, age: 0, lights: 1, tod: 'night', traffic: false, ...MOON_UP(f, { stars: lerp(0.7, 0.3, f), moonDir: [-0.15, 0.32, -1] }) }; } },
    { t: at('n11') - 0.25, set: 'E', sky: 'space', join: 'white', keys: [K(0, 60, 90, 760, 85, 0, 75, 40), K(5.7, 120, 110, 840, 85, 0, 75, 40)], st: { eMoon: 1, focus: 'earth' } },
    { t: at('n12') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('bary', 0, 0, 13, 9, 3, 0, 0, 44), KW('bary', 5.9, 1, 9, 11, 2.5, 0, 0, 42), KW('bary', 9.9, -2, 7, 12, 0, 0.5, 0, 44)],
      st: (lt, t) => ({ dia: 'bary', fp: [0, 0, 0], gone: wordOf('n13', 'gone') - 0.1, drift: 0.35, lab: labs(t, [[at('n12') + 1.5, end('n12')], [wordOf('n12', 'four'), end('n12') + 0.4], [at('n12') + 2.6, wordOf('n13', 'gone')], [wordOf('n13', 'loop'), end('n13') + 0.4]]) }) },
    { t: at('n14') - 0.25, set: 'BE', sky: 'night', join: 'dark', keys: [K(0, -2.6, 1.3, 4.2, 0.4, 1.9, -2, 40), K(5.6, -1.8, 1.4, 3.4, 0.3, 1.8, -2, 38)],
      st: (lt) => ({ stars: lerp(0.5, 1.15, ease(lt, 0.6, 3.5)) }),
      host: (lt, t) => beHost(lt, t, { yaw: Math.PI + 0.6 - 0.9 * ease(lt, 1.0, 3.2), expr: lt < 3.6 ? 'worried' : 'neutral', look: lt < 3.6 ? v3(-6 + 6 * ease(lt, 0.5, 3), 30, -40) : null, arms: armsAt(lt, [[0, 'remote'], [3.6, 'phone'], [4.6, 'torch']]), phone: lt > 3.5 ? { screen: 0.6, torch: ease(lt, 4.7, 5.0) } : null, noGest: true, camLook: false }) },
    { t: at('n15') - 0.25, set: 'BE', sky: 'night', join: 'whip', dir: Math.PI / 2, keys: [K(0, 1.3, 1.55, -1.7, 0, 1.45, 0, 36), K(4.4, 1.1, 1.55, -1.5, 0, 1.47, 0, 32)],
      st: () => ({ stars: 1.1 }), ap: 0.0012,
      host: (lt, t) => beHost(lt, t, { yaw: Math.PI / 2 - 0.4, expr: lt < 1.4 ? 'worried' : 'smile', lookAt: 'phone', arms: A.phone, phone: { screen: 1, torch: 0 }, noGest: true, nod: lt > 1.6 && lt < 2.3 ? 0.12 * Math.sin((lt - 1.6) / 0.7 * Math.PI) : 0 }) },
    { t: at('n16') - 0.25, set: 'BE', sky: 'night', join: 'whip', dir: 0, keys: [K(0, 1.4, 1.6, 2.2, 0, 1.5, 0, 36), K(2.4, 1.6, 1.9, 2.6, -1, 0.2, -10, 44), K(4.6, 1.5, 2.0, 2.5, -1, -0.4, -16, 46)],
      st: () => ({ stars: 1.1 }),
      host: (lt, t) => beHost(lt, t, { yaw: Math.PI - 0.6, expr: lt < 2 ? 'sly' : 'neutral', camLook: lt < 1.6, look: lt >= 1.6 ? v3(-1, -0.5, -16) : null, arms: armsAt(lt, [[0, 'remote'], [0.5, 'pointL'], [2.4, 'remote'], [3.6, 'remoteHi']]), noGest: true }) },
    // ---------------------------------------------------------------- +6 HOURS: the harbour at dawn; the tide stays out
    { t: TP[1] + 0.25, set: 'HA', sky: 'dawn', join: 'whip', dir: 0, ch: '+6 HOURS', keys: [K(0, -24, 9, 14, -2, -3, -12, 46), K(4.2, -16, 6, 10, -2, -3, -10, 44)], st: { tide: -3.3 } },
    { t: at('n18') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('tides', 0, 0, 14, 7, 0, 0, 0, 46), KW('tides', 6.5, 2, 9, 12, 1.5, 0, 0, 44), KW('tides', 11.2, 6, 6, 11, 2.5, 0, 0.5, 44), KW('tides', 18.8, -3, 9, 12, -2, 0, 0, 46)],
      st: (lt, t) => ({ dia: 'tides', fp: [0, 0, 0], spin: 0.45, mk: 1 - ease(t, wordOf('n20', 'without'), wordOf('n20', 'shrink') + 0.3) * 0.999, sk: ease(t, wordOf('n21', 'sun') - 0.2, wordOf('n21', 'sun') + 0.5), sunAng: Math.PI / 2, gauge: t > at('n19') - 0.2 ? 1 : 0, arrows: t < at('n19') ? 1 : 0,
        lab: labs(t, [[wordOf('n18', 'harder'), end('n18') + 0.3], [wordOf('n18', 'weaker'), end('n18') + 0.3], [at('n19') + 0.6, end('n21')], [wordOf('n21', 'half'), end('n21') + 0.5], [], [wordOf('n19', 'two'), end('n19') + 0.3]]) }) },
    { t: at('n22') - 0.25, set: 'HA', sky: 'dawn', join: 'white', keys: [K(0, 7.4, 1.7, 4.6, 3.2, 0.0, -0.4, 48), K(2.8, 6.8, 1.55, 4.0, 3.0, -0.3, 0, 46)], st: (lt) => ({ tide: lerp(-3.3, -2.9, ease(lt, 0, 2.6)), focus: 'board' }),
      host: (lt, t) => ({ hip: v3(3.6, 0, 1.0), yaw: Math.PI + 0.15, expr: lt < 1.4 ? 'neutral' : 'deadpan', look: lt < 1.6 ? v3(3, -2.4, 0) : null, camLook: lt >= 1.6, lean: lt < 1.6 ? 0.12 : 0, arms: armsAt(lt, [[0, 'remote'], [0.3, 'pointDown'], [1.6, 'shrugR'], [2.6, 'remote']]), noGest: true }) },
    { t: at('n23') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('tides', 0, -6, 7, 11, -2, 0, 0, 46), KW('tides', 5.5, 3, 8, 12, 0, 0, 0, 46)],
      st: (lt, t) => ({ dia: 'tides', fp: [0, 0, 0], spin: 0.3, mk: Math.max(1 - ease(t, wordOf('n23', 'gone') - 0.1, wordOf('n23', 'gone') + 0.4), ease(t, wordOf('n23', 'line') - 0.2, wordOf('n23', 'line') + 0.4)), sk: 1, sunAng: 0, gauge: 0, arrows: 0,
        lab: labs(t, [[], [], [], [], [at('n23') + 0.3, wordOf('n23', 'gone') - 0.2], []]) }) },
    { t: wordOf('n23', 'line') + 0.9, set: 'W', sky: 'space', join: 'cont', keys: [KW('tides', 0, 3, 8, 12, 0, 0, 0, 46), KW('tides', 2.4, 4, 7, 12.5, 0, 0, 0, 46)],
      st: (lt, t) => ({ dia: 'tides', fp: [0, 0, 0], spin: 0.3, mk: 1, sk: 1, sunAng: 0, gauge: 0, arrows: 0, lab: labs(t, [[], [], [], [], [wordOf('n23', 'pull') - 0.4, end('n23') + 0.3], []]) }) },
    { t: at('n24') - 0.25, set: 'HA', sky: 'dawn', join: 'white', keys: [K(0, -11.2, -2.9, -4.4, -13, -3.4, -6.4, 34), K(4.8, -10.3, -3.0, -4.6, -12, -3.4, -6.0, 32)], st: { tide: -4.3, focus: 'pool' }, ap: 0.0011 },
    { t: at('n25') - 0.25, set: 'HA', sky: 'dawn', join: 'whip', dir: 0, keys: [K(0, 30, 4, -150, 0, -3, -230, 40), K(4.9, 14, 3, -168, 0, -3, -230, 38)], st: (lt, t) => { const a = wordOf('n25', 'lose'); const w0 = 1.6, w1 = 0.25; const x = t - (at('n25') - 0.25); const tl = Math.max(0, t - a), k = 1.2; return { tide: -4.3, focus: 'barrage', spinA: w0 * x - (w0 - w1) * (tl - k * (1 - Math.exp(-tl / k))), flow: 1 - 0.75 * ease(t, a, a + 2.5) }; } },
    { t: at('n26') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('mix', 0, 0, 1.2, 14, 0, 0.3, 0, 46), KW('mix', 9.8, 2.5, 0.8, 12, 1.5, 0, 0, 46)],
      st: (lt, t) => ({ dia: 'mix', fp: [0, 0, 0], speed0: 1, speed1: 0.45, slowAt: wordOf('n27', 'weaker'), lab: labs(t, [[at('n26') + 0.4, end('n26')], [wordOf('n26', 'heat') - 0.6, end('n27')], [wordOf('n26', 'heat') - 0.3, end('n27')], [wordOf('n27', 'nobody'), end('n27') + 0.3]]) }) },
    { t: at('n28') - 0.25, set: 'HA', sky: 'dawn', join: 'white', keys: [K(0, 1.4, 1.5, 6.2, 3.5, 1.3, 1.0, 36), K(2.9, 1.6, 1.55, 5.6, 3.5, 1.4, 1.0, 34)], st: { tide: -3.0 },
      host: (lt, t) => ({ hip: v3(3.6, 0, 1.0), yaw: -0.6, expr: lt < 1.2 ? 'neutral' : 'sly', camLook: true, arms: armsAt(lt, [[0, 'remote'], [0.4, 'openL'], [1.6, 'remote'], [2.1, 'remoteHi']]), noGest: true }) },
    // ---------------------------------------------------------------- +1 NIGHT: the savanna with no Moon
    { t: TP[2] + 0.25, set: 'SA', sky: 'night', join: 'whip', dir: 0, ch: '+1 NIGHT', keys: [K(0, 6, 1.4, 9, -2, 3.5, -14, 50), K(4.0, 4.6, 1.5, 7.4, -2, 2.8, -12, 48)], st: { stars: 1.2, eyes: 0.6 } },
    { t: at('n30') - 0.25, set: 'SA', sky: 'night', join: 'whip', dir: 0, keys: [K(0, 1.5, 1.1, 2.5, -2.6, 0.9, -11, 24), K(1.7, 1.3, 1.1, 2.0, -2.6, 0.9, -11, 21)], st: { stars: 1.2, eyes: 1, focus: 'lions' } },
    { t: at('n31') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('lions', 0, 0, 0.6, 14, 0, 0.2, 0, 46), KW('lions', 9.2, 1.5, 0.2, 12.5, 1.2, 0, 0, 46)],
      st: (lt, t) => ({ dia: 'lions', fp: [0, 0, 0], grow: at('n31') + 1.5, lab: labs(t, [[wordOf('n31', 'full') - 0.2, end('n31')], [wordOf('n31', 'bright'), end('n31') + 0.2], [wordOf('n31', 'dark') - 0.3, end('n31') + 0.2]]) }) },
    { t: at('n32') - 0.25, set: 'SA', sky: 'night', join: 'white', keys: [K(0, 2.4, 1.5, 4.6, -0.6, 1.2, 0, 40), K(3.2, 1.6, 1.45, 4.0, -0.9, 1.1, 0.5, 38)], st: (lt) => ({ stars: 1.2, eyes: 0.8, uneasy: 0.5 }),
      host: (lt, t) => ({ hip: v3(lerp(0.4, -0.35, ease(lt, 0.6, 2.2)), 0, lerp(0.2, 0.75, ease(lt, 0.6, 2.2))), yaw: lerp(-2.6, -2.2, ease(lt, 0.6, 2.2)), walk: lt > 0.6 && lt < 2.2 ? 0.6 : 0, phase: lerp(0, 1.6, ease(lt, 0.6, 2.2)), expr: 'worried', look: v3(-3, 0.9, -11), arms: armsAt(lt, [[0, 'remote'], [2.3, 'heart']]), noGest: true }) },
    { t: at('n33') - 0.25, set: 'SA', sky: 'night', join: 'whip', dir: 0, keys: [K(0, -2.4, 1.85, 0.0, -3.35, 2.42, -2.0, 30), K(4.0, -2.55, 1.9, -0.3, -3.35, 2.43, -2.0, 27)], st: (lt) => ({ stars: 1.2, owlTurn: lerp(-1.4, 0.2, ease(lt, 1.2, 2.2)), focus: 'owl' }), ap: 0.001 },
    { t: at('n34') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('plank', 0, 0, -1, 12, 0, 0, 0, 46), KW('plank', 8.2, 1.2, 1.5, 10.5, 1, 1.5, 0, 46)],
      st: (lt, t) => ({ dia: 'plank', fp: [0, 2, 0], lostAt: end('n34') + 0.2, lab: labs(t, [[at('n34') + 0.8, end('n34')], [wordOf('n34', 'surface'), wordOf('n34', 'in')], [wordOf('n34', 'arctic'), end('n34') + 0.2]]) }) },
    { t: at('n35') - 0.25, set: 'SA', sky: 'night', join: 'white', keys: [K(0, 2.15, 0.07, 3.35, 2.45, 0.03, 3.2, 34), K(3.6, 2.42, 0.075, 3.38, 2.62, 0.03, 3.2, 32)], st: (lt) => ({ stars: 1.2, arrow: 1 - ease(lt, 3.0, 3.6), wobble: 0, focus: 'beetle' }), ap: 0.0002 },
    { t: wordOf('n35', 'moonless') - 0.3, set: 'SA', sky: 'night', join: 'whip', dir: -Math.PI / 2, keys: [K(0, 2.6, 0.1, 3.5, 2.6, 5, -2, 40), K(2.6, 2.6, 0.1, 3.5, 2.2, 8, -3, 56)], st: { stars: 1.4 } },
    { t: wordOf('n35', 'milky') + 0.25, set: 'SA', sky: 'night', join: 'whip', dir: Math.PI / 2, keys: [K(0, 2.45, 0.08, 3.42, 2.85, 0.03, 3.2, 32), K(1.8, 2.5, 0.08, 3.44, 2.9, 0.03, 3.2, 32)], st: (lt) => ({ stars: 1.2, arrow: 0, wobble: 1, focus: 'beetle', lt: lt + 5 }), ap: 0.0002 },
    { t: at('n36') - 0.25, set: 'BE', sky: 'night', join: 'white', keys: [K(0, 3.2, 0.22, -0.6, 2.4, 0.02, -2.4, 34), K(6.3, 2.6, 0.2, -1.4, 2.4, 0.0, -3.6, 34)], st: (lt) => ({ stars: 1.1, hatch: lt + 0.2 }), ap: 0.0009 },
    { t: at('n37') - 0.25, set: 'BE', sky: 'night', join: 'whip', dir: 0, keys: [K(0, 1.0, 1.5, 1.6, 3.6, 0.5, -1.8, 44), K(3.7, 0.9, 1.4, 0.9, 3.6, 0.4, -2.0, 44)], st: (lt) => ({ stars: 1.1, hatch: lt + 6.4, lure: 0.55, fix: 1, fixAge: lt - 1.3 }),
      host: (lt, t) => beHost(lt, t, { hip: v3(3.3, 0, -0.9), floor: gyB(3.3, -0.9), yaw: Math.PI * 0.6, expr: lt < 1.2 ? 'worried' : 'smile', look: v3(3.9, 0, -1.6), lean: 0.3 * ease(lt, 0.8, 1.3) * (1 - ease(lt, 2.8, 3.4)), arms: armsAt(lt, [[0, 'remote'], [0.9, 'reach'], [2.9, 'remote']]), noGest: true }) },
    { t: at('n38') - 0.25, set: 'FI', sky: 'sunset', join: 'white', keys: [K(0, 6, 1.6, 7, -4, 2.4, -14, 46), K(6.2, 4.4, 1.5, 5, -3, 2.2, -14, 44)],
      st: (lt) => ({ lamp: ease(lt, 2.4, 3.6), window: ease(lt, 3, 4.5), ...MOON_UP(0.95, { moonDir: [-0.25, 0.17, -1], moonR: 85, moonCol: '#ffc98a', moonlight: undefined }), focus: 'lantern' }) },
    { t: at('n39') - 0.25, set: 'FI', sky: 'sunset', join: 'whip', dir: 0, keys: [K(0, -0.4, 1.55, 3.0, 0.4, 1.5, 0, 36), K(6.9, -0.25, 1.58, 2.5, 0.35, 1.52, 0, 34)], st: { lamp: 1, window: 1 },
      host: (lt, t) => ({ hip: v3(0.3, 0, 0), yaw: -0.15, expr: lt < 3.2 ? 'sly' : 'smile', camLook: true, arms: armsAt(lt, [[0, 'remote'], [0.4, 'one'], [1.4, 'openL'], [3.0, 'chin'], [4.6, 'pointDown'], [6.2, 'remote']]), noGest: true, tilt: lt > 3 && lt < 4.6 ? 0.12 : 0 }) },
    { t: at('n40') - 0.25, set: 'FI', sky: 'sunset', join: 'whip', dir: 0, keys: [K(0, 1.4, 1.55, 2.6, 0.3, 1.5, 0, 34), K(2.6, 1.2, 1.6, 2.2, 0.3, 1.55, 0, 32)], st: { lamp: 1, window: 1 },
      host: (lt, t) => ({ hip: v3(0.3, 0, 0), yaw: 0.35, expr: 'excited', camLook: true, arms: armsAt(lt, [[0, 'remote'], [0.6, 'remoteHi']]), noGest: true }) },
    // ---------------------------------------------------------------- +1 MONTH: phases, calendars, coral spawning
    { t: TP[3] + 0.25, set: 'HM', sky: 'indoor', join: 'whip', dir: 0, ch: '+1 MONTH', keys: [K(0, 1.8, 1.6, 2.2, -0.2, 1.4, -1.9, 44), K(4.0, 1.4, 1.55, 1.6, 0.2, 1.45, -1.9, 42)], st: { icons: 1, focus: 'calendar' } },
    { t: at('n42') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('phases', 0, 0, 0, 12, 0, 0, 0, 46), KW('phases', 6.1, 0.8, 0.5, 10.5, 0, 0, 0, 46)],
      st: (lt, t) => ({ dia: 'phases', fp: [0, 0, 0], fade: end('n42') + 0.4, lab: labs(t, [[wordOf('n42', 'twentynine') - 0.2, end('n42') + 0.6], [wordOf('n42', 'cycle'), end('n42')], [wordOf('n42', 'cycle') + 0.3, end('n42')]]) }) },
    { t: at('n43') - 0.25, set: 'HM', sky: 'indoor', join: 'white', keys: [K(0, 0.9, 1.6, -1.0, 0.7, 1.52, -2, 34), K(4.9, 0.85, 1.58, -1.2, 0.7, 1.52, -2, 32)], st: (lt, t) => ({ icons: 1 - ease(t, wordOf('n43', 'those'), end('n43') - 0.2), focus: 'calendar' }), ap: 0.0009 },
    { t: at('n44') - 0.25, set: 'HM', sky: 'indoor', join: 'whip', dir: 0, keys: [K(0, 0.9, 1.5, 1.6, -1.2, 1.35, -1.8, 40), K(2.9, 0.7, 1.5, 1.3, -1.0, 1.35, -1.8, 38)], st: { icons: 0, focus: 'costume' },
      host: (lt, t) => ({ hip: v3(-0.4, 0, -0.9), yaw: 0.2, expr: lt < 1.4 ? 'deadpan' : 'smile', camLook: lt > 0.8, look: lt <= 0.8 ? v3(-1.55, 1.4, -2) : null, arms: armsAt(lt, [[0, 'remote'], [0.2, 'pointL'], [1.2, 'shrugR'], [2.4, 'remote']]), noGest: true, tilt: lt > 1.2 && lt < 2.4 ? 0.12 : 0 }) },
    { t: at('n45') - 0.25, set: 'RE', sky: 'reef', join: 'white', keys: [K(0, 2, 12, 12, 0, -1.6, -2, 48), K(2.1, 1.5, 4.5, 7.5, 0, 0.3, 0.6, 46)], st: { spawn: 'none' } },
    { t: at('n46') - 0.25, set: 'RE', sky: 'reef', join: 'cont', keys: [K(0, 1.5, 4.5, 7.5, 0, 0.3, 0.6, 46), K(3.2, 1.2, 2.2, 6.0, 0, 1.2, -1, 46), K(7.2, -1.5, 1.4, 4.6, 0, 1.35, -2, 48)], st: () => ({ spawn: 'sync', s0: at('n46') + 2.2 }) },
    { t: at('n47') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('cues', 0, 0, 0.5, 14, 0, 0.5, 0, 46), KW('cues', 5.2, 0.6, 0.6, 12.5, 0, 0.6, 0, 46)],
      st: (lt, t) => ({ dia: 'cues', fp: [0, 0, 0], a0: wordOf('n47', 'moonlight') - 0.2, a1: wordOf('n47', 'water') - 0.2, spawn: end('n47') - 0.6, lab: labs(t, [[wordOf('n47', 'moonlight'), end('n47') + 0.2], [wordOf('n47', 'water'), end('n47') + 0.2], [end('n47') - 0.5, end('n47') + 0.3]]) }) },
    { t: at('n48') - 0.25, set: 'RE', sky: 'reef', join: 'white', keys: [K(0, 2.6, 1.6, 4.4, 0, 1.4, 0, 44), K(5.2, 1.6, 1.4, 3.6, 0, 1.3, 0.5, 42)], st: () => ({ spawn: 'scatter', s0: at('n48') - 6, focus: 'loner' }) },
    { t: at('n49') - 0.25, set: 'BE', sky: 'night', join: 'dark', keys: [K(0, -1.8, 1.0, 2.8, 0, 2.2, -6, 40), K(5.4, -1.3, 1.15, 2.2, 0, 2.0, -6, 38)], st: { stars: 1.1 },
      host: (lt, t) => beHost(lt, t, { yaw: Math.PI - 0.2 + 1.0 * ease(lt, 2.6, 3.4), expr: lt < 2.6 ? 'sad' : 'sly', look: lt < 2.6 ? v3(0, 40, -60) : null, camLook: lt >= 2.9, arms: armsAt(lt, [[0, 'remote'], [3.2, 'remoteHi']]), noGest: true }) },
    // ---------------------------------------------------------------- +1 YEAR: no more eclipses; the mirrors; the bootprints
    { t: TP[4] + 0.25, set: 'EC', sky: 'haze', join: 'whip', dir: 0, ch: '+1 YEAR', keys: (() => { const s = sunHaze, hx = s.x / Math.hypot(s.x, s.z), hz = s.z / Math.hypot(s.x, s.z); return [K(0, hx * 7 - hz * 2, 2.6, hz * 7 + hx * 2, 0, 1.5, 0, 42), K(4.2, hx * 5.5 - hz * 1, 2.2, hz * 5.5 + hx * 1, 0, 1.6, 0, 40)]; })(), st: { focus: 'people', sunDir: sunHaze } },
    { t: at('n51') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('eclipse', 0, -2, 4, 17, -2, 0, 0, 44), KW('eclipse', 4.2, 1, 3, 14, 1, 0, 0, 44)],
      st: (lt, t) => ({ dia: 'eclipse', fp: [0, 0, 0], lab: labs(t, [[at('n51') + 0.4, end('n51')], [wordOf('n51', 'moon') - 0.1, end('n51')], [at('n51') + 0.8, end('n51')], [end('n51') - 1.2, end('n51') + 0.3]]) }) },
    { t: at('n52') - 0.25, set: 'EC', sky: 'haze', join: 'white', keys: (() => { const s = sunHaze, hx = s.x / Math.hypot(s.x, s.z), hz = s.z / Math.hypot(s.x, s.z); return [K(0, hx * 3.2 + hz * 1.6, 1.7, hz * 3.2 - hx * 1.6, -1.2, 1.6, -0.6, 36), K(2.4, hx * 2.8 + hz * 1.4, 1.7, hz * 2.8 - hx * 1.4, -1.2, 1.6, -0.6, 34)]; })(), st: (lt) => ({ lower: ease(lt, 0.9, 1.6), focus: 'people', sunDir: sunHaze }) },
    { t: at('n53') - 0.25, set: 'EC', sky: 'night', join: 'dark', keys: [K(0, 4, 1.6, 9, 0, 6, -10, 50), K(3.1, 3.4, 1.4, 8, 0, 8, -10, 52)], st: (lt) => ({ night: true, stars: 1.2, moon: 0.75 * (1 - ease(lt, 1.0, 2.6)), moonDir: [0, 0.4, -1], moonCol: '#c8442a' }) },
    { t: at('n54') - 0.25, set: 'E', sky: 'space', join: 'white', keys: [K(0, 20, 20, 140, 0, 0, 0, 44), K(2.9, 120, 40, 420, 170, 12, 150, 40)], st: { focus: 'earth' } },
    { t: at('n55') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('laser', 0, -3, 2, 14, -2, 0, 0, 46), KW('laser', 5.4, 2, 2, 13, 2, 0, 0, 46), KW('laser', 9.6, 3, 1.5, 13, 3, 0, 0, 46)],
      st: (lt, t) => ({ dia: 'laser', fp: [0, 0, 0], drift: at('n56') + 0.4, gone: end('n56') - 0.9, lab: labs(t, [[wordOf('n55', 'lasers'), end('n55') + 0.2], [wordOf('n55', 'reflectors'), end('n55') + 0.4], [wordOf('n56', 'three'), end('n56') - 0.9], [end('n56') - 0.6, end('n56') + 0.3]]) }) },
    { t: at('n57') - 0.25, set: 'V', sky: 'moon', join: 'white', keys: [K(0, 0.9, 0.7, 1.1, 0, 0, 0, 38), K(4.9, 0.7, 0.6, 0.9, 0, 0, 0, 36)] },
    { t: at('n58') - 0.25, set: 'V', sky: 'moon', join: 'whip', dir: 0, keys: [K(0, 3.5, 1.6, 4, -2.5, 0.2, -6, 42), K(5.6, 5, 2.4, 6, -2.5, 0.35, -7, 44)], expo: (lt) => 1 - 0.97 * ease(lt, 3.2, 5.3) },
    { t: at('n59') - 0.25, set: 'EC', sky: 'night', join: 'dark', keys: [K(0, 1.6, 1.55, 3.2, 0, 1.5, 0, 36), K(2.6, 1.3, 1.6, 2.7, 0, 1.55, 0, 34)], st: { night: true, stars: 1.2 },
      host: (lt, t) => ({ hip: v3(0.2, 0, 1.4), floor: SET.EC.groundY(0.2, 1.4), yaw: 0.3, expr: lt < 1.2 ? 'sly' : 'excited', camLook: true, arms: armsAt(lt, [[0, 'remote'], [0.4, 'openL'], [1.4, 'remote'], [1.9, 'remoteHi']]), noGest: true }) },
    // ---------------------------------------------------------------- +100 YEARS: the shield myth; the stepping stone
    { t: TP[5] + 0.25, set: 'BE', sky: 'night', join: 'whip', dir: 0, ch: '+100 YEARS', keys: [K(0, -3, 1.2, 4, 0, 6, -10, 50), K(4.0, -2.4, 1.1, 3.4, 0, 6.5, -10, 50)], st: (lt) => ({ stars: 1.2, meteor: lt - 0.6 }) },
    { t: at('n61') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('shield', 0, 4, 2, 9, 3.5, 0.5, 1, 40), KW('shield', 3.6, 2, 2, 12, 2, 0.5, 0.5, 44)],
      st: (lt, t) => ({ dia: 'shield', fp: [3.2, 0.6, 1.2], mode: 'myth', lab: labs(t, [[at('n61') + 0.3, end('n61') + 0.2]]) }) },
    { t: at('n62') - 0.25, set: 'W', sky: 'space', join: 'cont', keys: [KW('shield', 0, 2, 2, 12, 2, 0.5, 0.5, 44), KW('shield', 6.4, 0, 5, 18, 1, 0, 0, 46)],
      st: (lt, t) => ({ dia: 'shield', fp: [0, 0, 0], mode: 'real', crack: at('n62') + 1.4, lab: labs(t, [[], [wordOf('n62', 'tiny') - 0.2, wordOf('n62', 'it') + 0.6], [wordOf('n62', 'blocks'), end('n62') + 0.3]]) }) },
    { t: at('n63') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('craters', 0, 0, 1, 16, 0, 0.6, 0, 46), KW('craters', 7.4, 2.6, 1.2, 12, 2.6, 0.9, 0, 44)],
      st: (lt, t) => ({ dia: 'craters', fp: [2, 0, 0], t1: wordOf('n63', 'no') - 0.4, lab: labs(t, [[wordOf('n63', 'air') - 0.6, end('n63')], [wordOf('n63', 'no'), end('n63')], [wordOf('n63', 'weather'), end('n63') + 0.3]]) }) },
    { t: at('n64') - 0.25, set: 'HG', sky: 'indoor', join: 'white', keys: [K(0, 7, 1.8, 9, 1, 2.2, -2, 42), K(4.6, 5.6, 1.7, 7.4, 1, 2.2, -2, 40)], st: { off: 0, focus: 'lander' },
      host: (lt, t) => ({ hip: v3(2.4, 0, 3.0), yaw: Math.PI + 0.35 - 0.9 * ease(lt, 2.2, 3.0), expr: lt < 2.4 ? 'proud' : 'smile', look: lt < 2.4 ? v3(0, 3, -3) : null, camLook: lt >= 2.6, arms: armsAt(lt, [[0, 'remote'], [0.6, 'pointL'], [2.2, 'remote']]), noGest: true }) },
    { t: at('n65') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('ice', 0, -2, 2, 12, -1, -0.5, 0, 46), KW('ice', 7.5, 1.2, 1.2, 12, 1, 0, 0, 46)],
      st: (lt, t) => ({ dia: 'ice', fp: [0, 0, 0], show: wordOf('n65', 'drinking') - 0.3, lab: labs(t, [[at('n65') + 0.5, end('n65') + 0.2], [wordOf('n65', 'drinking'), end('n65') + 0.2], [wordOf('n65', 'air'), end('n65') + 0.2], [wordOf('n65', 'rocket'), end('n65') + 0.2]]) }) },
    { t: at('n66') - 0.25, set: 'HG', sky: 'indoor', join: 'white', keys: [K(0, 9, 3, 13, 0, 4, -4, 48), K(6.7, 8, 2.6, 11.5, 0, 3.6, -4, 46)], st: (lt) => ({ off: 6 * ease(lt, 0.6, 4.6), focus: 'lander' }),
      host: (lt, t) => ({ hip: v3(2.4, 0, 3.0), yaw: Math.PI + 0.35, expr: lt < 2 ? 'neutral' : 'sad', look: v3(0, 3, -3), arms: armsAt(lt, [[0, 'remote'], [4.6, 'shrugR'], [6, 'remote']]), noGest: true }) },
    { t: at('n67') - 0.25, set: 'HG', sky: 'indoor', join: 'whip', dir: 0, keys: [K(0, 3.6, 1.55, 5.4, 2.4, 1.5, 3.0, 34), K(3.0, 3.5, 1.6, 5.0, 2.4, 1.55, 3.0, 32)], st: { off: 6 }, ex: 1.25,
      host: (lt, t) => ({ hip: v3(2.4, 0, 3.0), yaw: 0.4, expr: lt < 1.2 ? 'neutral' : 'sly', camLook: true, arms: armsAt(lt, [[0, 'remote'], [1.6, 'remoteHi']]), noGest: true }) },
    // ---------------------------------------------------------------- +1 MILLION YEARS: the tidal brake
    { t: TP[6] + 0.25, set: 'E', sky: 'space', join: 'whip', dir: 0, ch: '+1 MILLION YEARS', keys: [K(0, -30, 40, 300, 0, 0, 0, 40), K(4.4, -10, 30, 250, 0, 0, 0, 38)], st: (lt) => ({ spin: lt * 0.6, focus: 'earth' }) },
    { t: at('n69') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('brake', 0, 0, 3, 14, 0, 1, 0, 44), KW('brake', 6.2, 2, 4, 12, 0.5, 1.5, 0, 44), KW('brake', 10.3, -2, 3.5, 12.5, 0, 1.5, 0, 44)],
      st: (lt, t) => ({ dia: 'brake', fp: [0, 1, 0], hours: t < at('n70') + 1 ? 24 : 22, ferns: at('n70') + 1.6, lab: labs(t, [[wordOf('n69', 'brake') - 0.2, end('n69') + 0.2], [wordOf('n69', 'longer') - 0.6, end('n69') + 0.2], [at('n70') + 0.8, end('n70') + 0.2]]) }) },
    { t: at('n71') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('fossil', 0, -1.5, 1.2, 9, 0, 0, 0, 44), KW('fossil', 9.1, 1.5, 0.6, 7.5, 0, 0, 0, 44)],
      st: (lt, t) => ({ dia: 'fossil', fp: [0, 0, 0], count: wordOf('n71', 'grew') - 0.2, lab: labs(t, [[at('n71') + 0.4, end('n71') + 0.2], [wordOf('n71', 'grew') - 0.2, end('n71') + 0.2], [wordOf('n71', 'around'), end('n71') + 0.2]]) }) },
    { t: at('n72') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('brake', 0, 2, 4, 12, 0.5, 1.5, 0, 44), KW('brake', 6.7, 0, 3.5, 13, 0, 1.5, 0, 44)],
      st: (lt, t) => ({ dia: 'brake', fp: [0, 1, 0], hours: 24, ferns: 1e9, gone: at('n72') + 0.2, lift: at('n72') + 0.8, lab: labs(t, [[], [], [], [at('n72') + 1.2, end('n72') + 0.2], [wordOf('n72', 'less') - 0.6, end('n72') + 0.3]]) }) },
    { t: at('n73') - 0.25, set: 'T', sky: 'indoor', join: 'white', keys: [K(0, 1.5, 1.6, 1.1, -0.6, 0.75, -1.9, 40), K(5.3, 1.3, 1.5, 0.8, -0.7, 0.75, -1.9, 38)],
      host: (lt, t) => ({ hip: v3(0, 0, -0.75), yaw: 0, pitch: -1.45, floor: 0.76, expr: lt < 1.0 ? 'neutral' : 'annoyed', look: lt < 2.4 ? v3(-1.55, 0.7, -2.15).add(O.T) : null, camLook: lt >= 2.4, arms: A.lie, noGest: true, talk: 0 }) },
    { t: at('n74') - 0.25, set: 'T', sky: 'indoor', join: 'whip', dir: 0, keys: [K(0, 1.4, 1.55, 0.9, -0.2, 0.9, -1.6, 38), K(3.3, 1.3, 1.5, 0.8, -0.2, 0.95, -1.6, 36)],
      host: (lt, t) => ({ hip: v3(0, 0, -0.75), yaw: 0, pitch: -1.45, floor: 0.76, expr: lt < 1.4 ? 'deadpan' : 'sly', camLook: true, arms: armsAt(lt, [[0, 'lie'], [1.0, 'remoteHi']]), noGest: true }) },
    // ---------------------------------------------------------------- +100 MILLION YEARS: the tilt
    { t: TP[7] + 0.25, set: 'E', sky: 'space', join: 'whip', dir: 0, ch: '+100 MILLION YEARS', keys: [K(0, 0, 10, 290, 0, 0, 0, 40), K(4.6, 20, 5, 250, 0, 0, 0, 38)], st: (lt) => ({ tilt: lerp(0.41, 0.7, ease(lt, 0.5, 4)), focus: 'earth' }) },
    { t: at('n76') - 0.25, set: 'W', sky: 'void', join: 'white', keys: [KW('seasons', 0, 0, 7, 12, 0, 0, 0, 46), KW('seasons', 4.1, 3, 5, 12, 0.5, 0, 0, 46)],
      st: (lt, t) => ({ dia: 'seasons', fp: [0, 0, 0], orbit: 0.45, a0: 2.6, lab: labs(t, [[wordOf('n76', 'leans'), end('n76') + 0.2], [wordOf('n76', 'seasons') - 0.4, end('n76') + 0.2]]) }) },
    { t: at('n77') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('gyro', 0, 3, 1.5, 9, 0, 0.5, 0, 44), KW('gyro', 6.8, 1.5, 1.2, 8, 0, 0.6, 0, 44), KW('gyro', 14.8, -2, 1.5, 9, 0, 0.6, 0, 46)],
      st: (lt, t) => ({ dia: 'gyro', fp: [0, 0.6, 0], gone: at('n78') + 0.4, wild: at('n78') + 1.4, lab: labs(t, [[at('n77') + 0.6, end('n78')], [wordOf('n77', 'wobbles') - 0.3, end('n77') + 0.2], [wordOf('n78', 'ten') - 0.3, end('n78') + 0.2]]) }) },
    { t: at('n79') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('mars', 0, 0, 1, 12, 0, 0, 0, 44), KW('mars', 8.3, 2.5, 0.8, 10, 2, 0, 0, 44)],
      st: (lt, t) => ({ dia: 'mars', fp: [0, 0, 0], lab: labs(t, [[at('n79') + 0.8, end('n79')], [wordOf('n79', 'mars') + 0.2, end('n79')], [wordOf('n79', 'fifteen') - 0.4, end('n79') + 0.3]]) }) },
    { t: at('n80') - 0.25, set: 'FI', sky: 'high', join: 'white', keys: [K(0, 6, 1.7, 8, -4, 1.8, -12, 46), K(3.2, 5.4, 1.65, 7.2, -4, 1.8, -12, 46)], st: { dry: 1, focus: 'field' } },
    { t: wordOf('n80', 'colder') - 0.3, set: 'FI', sky: 'overcast', join: 'white', keys: [K(0, 5.4, 1.65, 7.2, -4, 1.8, -12, 46), K(2.2, 5.0, 1.6, 6.6, -4, 1.8, -12, 46)], st: { snow: 1, focus: 'field' } },
    { t: at('n81') - 0.25, set: 'DS', sky: 'haze', join: 'white', keys: [K(0, 3.0, 1.5, 4.6, 0, 1.2, 0, 40), K(5.5, 2.4, 1.45, 3.8, 0, 1.2, 0, 38)],
      host: (lt, t) => ({ hip: v3(0, 0, 0), floor: SET.DS.groundY(0, 0), yaw: 0.5, expr: lt < 2.6 ? 'annoyed' : 'deadpan', camLook: lt > 1.0, look: lt <= 1.0 ? v3(10, 30, -20) : null, arms: armsAt(lt, [[0, 'coat'], [2.4, 'coatUp'], [4.2, 'coat']]), coat: true, noGest: true }) },
    { t: at('n82') - 0.25, set: 'DS', sky: 'haze', join: 'whip', dir: 0, keys: [K(0, 1.6, 1.55, 3.0, 0, 1.5, 0, 34), K(4.4, 1.4, 1.6, 2.6, 0, 1.55, 0, 32)],
      host: (lt, t) => ({ hip: v3(0, 0, 0), floor: SET.DS.groundY(0, 0), yaw: 0.45, expr: lt < 1.6 ? 'sad' : 'excited', camLook: true, arms: armsAt(lt, [[0, 'remote'], [0.4, 'heart'], [1.8, 'flip'], [3.0, 'remoteHi']]), noGest: true }) },
    // ---------------------------------------------------------------- ⏪ 4.5 BILLION YEARS: the giant impact, the young Moon
    { t: TP[8] + 0.25, set: 'E', sky: 'space', join: 'whip', dir: Math.PI, ch: '⏪ 4.5 BILLION YEARS', keys: [K(0, 30, 20, 220, 0, 0, 0, 40), K(5.7, 10, 10, 280, 0, 0, 0, 42)], st: (lt) => ({ spin: -lt * 3.2, tilt: 0.41, focus: 'earth' }) },
    { t: at('n84') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('impact', 0, 2, 3, 16, 2, 0, 0, 46), KW('impact', 5.4, 0, 2, 13, 1.5, 0, 0, 44), KW('impact', 9.4, 1, 2.5, 13, 2, 0, 0.5, 44)],
      st: (lt, t) => ({ dia: 'impact', fp: [2, 0, 0], hit: wordOf('n84', 'smashed') + 0.1, clump: at('n85') + 0.2, lab: labs(t, [[wordOf('n84', 'young') - 0.2, end('n85')], [wordOf('n84', 'planet') - 0.2, wordOf('n84', 'smashed') + 0.1], [wordOf('n84', 'smashed') + 1.2, at('n85') + 1.2], [at('n85') + 1.4, end('n85') + 0.4]]) }) },
    { t: at('n86') - 0.25, set: 'PR', sky: 'primal', join: 'white', keys: [K(0, 0, 2.2, 7, 0, 7, -60, 46), K(3.1, 0, 1.9, 6, 0, 8, -60, 46)], st: { moon: 1, moonDir: [0.12, 0.1, -1], moonR: 150, moonCol: '#e8d8c8' } },
    // ---------------------------------------------------------------- back to today: the Moon is there; look up, say thanks; then the loop
    { t: at('n87') - 0.25, set: 'BE', sky: 'night', join: 'white', keys: [K(0, 1.3, 1.2, 2.4, -0.6, 2.6, -6, 40), K(3.2, 1.1, 1.3, 2.0, -0.5, 2.8, -6, 38)], st: () => MOON_UP(1, { stars: 0.3 }),
      host: (lt, t) => beHost(lt, t, { expr: lt < 1.4 ? 'smile' : 'proud', look: v3(0, 0, 0).addScaledVector(MOOND, 60).add(v3(0, 1.6, 0)), nod: lt > 2.0 && lt < 2.7 ? 0.18 * Math.sin((lt - 2.0) / 0.7 * Math.PI) : 0, arms: armsAt(lt, [[0, 'remote'], [1.6, 'heart'], [2.9, 'remote']]), noGest: true }) },
    { t: LP, set: 'BE', sky: 'night', join: 'whip', dir: 0, loop: true, keys: [K(LP - DUR, 0.9, 1.5, -2.3, 0, 1.55, 0, 34), K(-3.0, 1.2, 1.45, -1.4, 0.1, 1.5, 0, 36), K(-2.2, 2.0, 1.4, 1.0, -0.2, 1.7, -1.5, 40), K(-1.4, 2.4, 1.15, 2.4, -0.7, 2.6, -6, 40), ...F1],
      st: (lt, t) => MOON_UP(1, { stars: 0.3 }),
      host: (lt, t) => { const ht = t - DUR; return beHost(lt, t, { yaw: lerp(Math.PI - 0.1, Math.PI - 0.5, ease(ht, -3.4, -1.6)), expr: ht < -3.4 ? 'excited' : 'neutral', camLook: ht < -3.4, look: ht >= -3.4 ? v3(0, 0, 0).addScaledVector(MOOND, 60).add(v3(0, 1.6, 0)) : null, arms: armsAt(lt, [[0, 'remote'], [0.3, 'pointDown'], [2.6, 'remote'], [DUR - LP - 2.2, 'pocket']]), noRemote: ht > -1.4, noGest: true }); } },

  ];
  SH.sort((a, b) => a.t - b.t);
  SH.forEach((s, i) => { s.i = i; s.t1 = i + 1 < SH.length ? SH[i + 1].t : DUR; });
  JOINS.length = 0; for (const s of SH) if (s.t > 0 && s.join !== 'cont') JOINS.push({ t: s.t, kind: s.join, dir: s.dir ?? 0, ...(s.join === 'white' ? { pre: 0.2, post: 0.3 } : s.join === 'dark' ? { pre: 0.25, post: 0.35 } : {}) });
  BEATS.length = 0; for (const s of SH) BEATS.push([+s.t.toFixed(2), `${s.set}${s.ch ? ' ' + s.ch : ''}`]);
  const shotAt = (t) => { let lo = 0, hi = SH.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (SH[m].t <= t) lo = m; else hi = m - 1; } return SH[lo]; };

  // ---------------------------------------------------------------- the camera
  function herm(keys, t, f) {
    if (t <= keys[0][0]) return f(keys[0]).clone(); if (t >= keys[keys.length - 1][0]) { const n = keys.length - 1, P = f(keys[n]).clone(); if (n < 1) return P;   // past the last key: glide out on the end velocity, decaying (tau 1 s) — never a dead stop, never a runaway
      const dt = Math.max(1e-3, keys[n][0] - keys[n - 1][0]), v = P.clone().sub(f(keys[n - 1])).multiplyScalar(1 / dt); return P.add(v.multiplyScalar(1 - Math.exp(-(t - keys[n][0])))); }
    let i = 0; while (keys[i + 1][0] < t) i++;
    const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(keys.length - 1, i + 2)];
    const u = (t - k1[0]) / (k2[0] - k1[0]);
    const P1 = f(k1), P2 = f(k2), d1 = (k2[0] - k1[0]);
    const m1 = f(k2).clone().sub(f(k0)).multiplyScalar(d1 / Math.max(1e-3, k2[0] - k0[0])), m2 = f(k3).clone().sub(f(k1)).multiplyScalar(d1 / Math.max(1e-3, k3[0] - k1[0]));
    if (k0 === k1) m1.copy(P2).sub(P1); if (k3 === k2) m2.copy(P2).sub(P1);
    const u2 = u * u, u3 = u2 * u;
    return P1.clone().multiplyScalar(2 * u3 - 3 * u2 + 1).add(m1.multiplyScalar(u3 - 2 * u2 + u)).add(P2.clone().multiplyScalar(-2 * u3 + 3 * u2)).add(m2.multiplyScalar(u3 - u2));
  }
  function camRaw(t) {
    const loop = t >= LP || t < SH[1].t;
    const s = t >= LP ? SH[SH.length - 1] : shotAt(t);
    let keys, lt;
    if (loop) { keys = SH[SH.length - 1].keys; lt = t >= LP ? t - DUR : t; }
    else { keys = s.keys; lt = t - s.t; }
    const o = O[s.set];
    const pos = herm(keys, lt, (k) => k[1]).add(o), look = herm(keys, lt, (k) => k[2]).add(o);
    const fr = herm(keys, lt, (k) => v3(k[3], k[4] || 0, 0));
    const pk = pressK(t); fr.x *= 1 - 0.05 * pk;
    return { pos, look, fov: fr.x, roll: fr.y * D2R };
  }

  // ---------------------------------------------------------------- per-frame update
  let curSky = null;
  function setSky(k, set) {
    const L = LOOK[k]; const dk = SKYOF[k] || k;
    const photo = !L[7] && dk === 'day' && PH.sky_day;
    for (const d in domes) domes[d].visible = !L[7] && !photo && d === dk && !SET[set].ownSky;
    for (const d in domes) domes[d].position.copy(O[set]);
    scene.background = L[7] ? new THREE.Color(L[7]) : photo ? PH.sky_day : null; scene.backgroundIntensity = photo ? 0.55 : 1;
    scene.environment = ENV[dk]; scene.environmentIntensity = L[5];
    hemi.color.set(L[2]); hemi.groundColor.set(L[3]); hemi.intensity = L[4];
    key.color.set(L[0]); key.intensity = L[1];
    scene.fog = L[8] ? new THREE.Fog(L[8][0], L[8][1], L[8][2]) : null;
    curSky = k;
  }
  function update(t, camera) {
    const s = shotAt(t);
    const lt = t - s.t;
    const st0 = typeof s.st === 'function' ? s.st(lt, t) : (s.st || {});
    const st = { lt, ...st0 };
    for (const k in SET) if (SET[k].g) SET[k].g.visible = k === s.set;
    host.root.visible = false;
    const sky = s.sky || SET[s.set].sky;
    setSky(sky, s.set);
    const sd = (SUNDIR[sky] || (SK[SKYOF[sky] || sky] ? SK[SKYOF[sky] || sky].sun.clone() : v3(0.5, 0.8, 0.3))).clone();
    if (sky === 'night') sd.set(-0.4, 0.7, -0.5);
    // the sky Moon: a glowing disc far away in its own direction; when it is up it is also the key light
    const ma = st.moon ?? 0, mdir = st.moonDir ? v3(...st.moonDir).normalize() : MOOND;
    skyMoon.visible = moonHalo.visible = ma > 0.004;
    if (ma > 0.004) { const p = O[s.set].clone().addScaledVector(mdir, MDIST); skyMoon.position.copy(p); skyMoon.scale.setScalar(st.moonR ?? 34); skyMoon.material.opacity = ma; skyMoon.material.emissiveIntensity = 1.25; skyMoon.material.emissive.set(st.moonCol || '#ffffff'); skyMoon.material.color.set(st.moonCol || '#ffffff'); skyMoon.rotation.set(0.3, 2.2, 0);
      moonHalo.position.copy(p); moonHalo.scale.setScalar((st.moonR ?? 34) * 9); moonHalo.material.opacity = 0.75 * ma; moonHalo.material.color.set(st.moonCol || '#ffffff'); }
    if (st.moonlight !== undefined) { sd.copy(mdir); key.intensity *= lerp(0.03, 1, st.moonlight); /* no Moon, no moonlit glints on the sea */ hemi.intensity *= lerp(0.45, 1, st.moonlight); }
    // stars: faint while the Moon is up, many more once it is gone
    const sa = st.stars ?? 0; stars.visible = sa > 0.004; stars.position.copy(O[s.set]); for (const [m, k] of starMats) m.opacity = sa * k;
    // a meteor (the +100 years opening): a soft streak gliding across, faded in and out
    meteor.visible = st.meteor !== undefined; if (meteor.visible) { const u = st.meteor; meteor.position.copy(O[s.set]).add(v3(-260 + u * 150, 300 - u * 40, -700)); meteor.rotation.set(0, 0.1, -0.22); meteor.material.opacity = 0.9 * ease(u, 0, 0.4) * (1 - ease(u, 2.2, 3.0)); }
    const cl = camera.position.clone().add(camera.getWorldDirection(v3()).multiplyScalar(Math.min(30, camera.position.distanceTo(camRaw(t).look))));
    const small = ['C', 'T', 'HM', 'BE', 'SA', 'FI', 'HA', 'EC', 'DS', 'HG'].includes(s.set);
    const ext = small ? 16 : 80;
    key.position.copy(cl).addScaledVector(sd.normalize(), ext * 3); key.target.position.copy(cl); key.target.updateMatrixWorld();
    Object.assign(key.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 0.5, far: ext * 7 }); key.shadow.camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    st.cam = camera.position.clone().sub(O[s.set]);
    st.sunDir = sunHaze;
    const r = SET[s.set].update(t, st) || { focus: [], actors: [] };
    if (r.light !== undefined) { key.intensity *= r.light; hemi.intensity *= r.light; }
    // space set extras: the Moon beside Earth, Earth's tilt and spin
    if (s.set === 'E') { eMoon.visible = !!st.eMoon; if (eMoon.visible) eMoon.material.opacity = st.eMoon; if (eEarth) { eEarth.rotation.z = st.tilt ?? 0; if (st.spin !== undefined) eEarth.rotation.y = st.spin; } }
    if (s.set === 'V') { for (const o of Object.values(VX)) o.visible = true; }
    LBL = (r.labels || []).filter((l) => l[2] > 0.01).map(([txt, p, a, dx, dy]) => { const q = p.clone().project(camera); return [txt, q.x, q.y, q.z, a, dx, dy]; });
    // the host
    const actors = [...(r.actors || [])];
    const focus = [...(r.focus || [])];
    const H = s.host ? s.host(lt, t) : null;
    phone.visible = false; coat.visible = false; remote.visible = false;
    if (H) {
      const o = O[s.set];
      // SMOOTH, NOT ROBOTIC (user, 16 Dec 2026): the host's pose is sampled around t and blended, so arm poses, faces,
      // body turns and eye targets ease in and out instead of snapping. Taps never reach across the shot's own edges.
      // The elbow trails the shoulder by 0.08 s and the wrist/hand by 0.13 s (follow-through), with a small overshoot.
      // Talk, walk, step phase and the on/off flags stay exactly on t, so lips and feet keep perfect sync.
      const cache = new Map();
      const at2 = (dt) => { const tt = clamp(t + dt, s.t, s.t1 - 1e-3); const key = Math.round(tt * 1000); if (!cache.has(key)) cache.set(key, Math.abs(tt - t) < 1e-6 ? H : s.host(tt - s.t, tt)); return cache.get(key); };
      const TAPS = [[-0.36, 0.05], [-0.28, 0.09], [-0.2, 0.14], [-0.12, 0.18], [-0.05, 0.2], [0.03, 0.17], [0.1, 0.11], [0.16, 0.06]];
      const avg = (fn, shift = 0, taps = TAPS) => { let v = 0, ws = 0; for (const [d, w] of taps) { const x = fn(at2(d + shift)); if (x === undefined || x === null || Number.isNaN(x)) continue; v += x * w; ws += w; } return ws ? v / ws : fn(H); };
      const hipW = (h) => h.hip.clone().add(o);
      const hip = H.walk ? hipW(H) : (() => { const p = v3(); let ws = 0; for (const [d, w] of TAPS) { p.addScaledVector(hipW(at2(d)), w); ws += w; } return p.multiplyScalar(1 / ws); })();
      const floorY = (H.floor || 0) + o.y, eye = v3(hip.x, floorY + 1.58, hip.z);
      const lookOf = (h) => { if (h.camLook) return camera.position.clone(); if (h.lookAt === 'phone' || h.lookRemote) { host.root.updateMatrixWorld(true); return (h.lookRemote ? host.arms.R.hand.root : host.arms.L.hand.root).getWorldPosition(v3()); } if (h.look) return h.look.clone(); const y = h.yaw || 0; return eye.clone().add(v3(Math.sin(y) * 3, 0, Math.cos(y) * 3)); };
      const lookAvg = (taps) => { const dsum = v3(); let dist = 0, ws = 0; for (const [d, w] of taps) { const v = lookOf(at2(d)).sub(eye), L = Math.max(0.2, v.length()); dsum.addScaledVector(v.multiplyScalar(1 / L), w); dist += L * w; ws += w; } return dsum.lengthSq() < 1e-6 ? null : eye.clone().addScaledVector(dsum.normalize(), dist / ws); };
      const anyLook = TAPS.some(([d]) => { const h = at2(d); return h.camLook || h.look || h.lookAt || h.lookRemote; });
      // the eyes move quickly (about 0.15 s), the head follows them more slowly
      const look = anyLook ? lookAvg([[-0.1, 0.2], [-0.05, 0.3], [0, 0.3], [0.04, 0.2]]) : null;
      const yaw = avg((h) => h.yaw || 0);
      let headFollow = 0;
      if (anyLook) { const slow = lookAvg(TAPS).sub(eye); const rel = Math.atan2(slow.x, slow.z) - yaw; headFollow = clamp(Math.atan2(Math.sin(rel), Math.cos(rel)), -0.9, 0.9) * 0.28; }
      remote.visible = !H.noRemote; phone.visible = !!H.phone; coat.visible = !!H.coat; if (H.phone) phone.userData.set(H.phone.screen ?? 1, H.phone.torch ?? 0);
      const talk = H.talk ?? (H.camLook ? talkAt(t) : 0);
      // arms: staggered joints + a little overshoot as a gesture lands
      let arms = H.arms;
      if (arms) {
        const fkAvg = (side, i, shift) => avg((h) => (h.arms ? h.arms[side].fk[i] : undefined), shift);
        const sm = {};
        for (const side of ['L', 'R']) {
          const fk = [fkAvg(side, 0, 0), fkAvg(side, 1, 0), fkAvg(side, 2, -0.08), fkAvg(side, 3, -0.13)];
          const late = at2(-0.3).arms, now = H.arms;
          if (late) for (let i = 0; i < 4; i++) fk[i] += (now[side].fk[i] - late[side].fk[i]) * 0.1 - (now[side].fk[i] - fk[i]) * 0.06;
          sm[side] = { ...H.arms[side], fk, grip: avg((h) => (h.arms ? h.arms[side].grip ?? 0.3 : undefined), -0.13), spread: avg((h) => (h.arms ? h.arms[side].spread || 0 : undefined), -0.13), point: avg((h) => (h.arms ? h.arms[side].point || 0 : undefined), -0.13) };
        }
        arms = sm;
      }
      if (arms && !H.noGest && (H.talk !== undefined || H.camLook) && arms.L.fk[2] < 0.6 && !H.walk) {
        // talking hands: the free left arm follows the voice's energy (smoothed), never a fixed pose while you speak
        let e = 0; for (let k = 0; k < 8; k++) e += talkAt(t - k * 0.045) / 8;
        e = clamp(e * 1.6, 0, 1) * (0.7 + 0.3 * Math.sin(t * 2.3 + 1.1));
        arms = { R: arms.R, L: { ...arms.L, fk: [arms.L.fk[0] + 0.45 * e, arms.L.fk[1] + 0.15 * e, arms.L.fk[2] + 0.9 * e, arms.L.fk[3]], grip: lerp(arms.L.grip, 0.15, e), spread: (arms.L.spread || 0) + 0.7 * e } };
      }
      // the face blends between expressions (about 0.3 s) instead of switching
      const expr = {}; for (const k in EXPR_DEF) expr[k] = avg((h) => (EXPR[h.expr] || EXPR.neutral)[k] ?? EXPR_DEF[k]);
      placeH(t, { hip, yaw, pitch: avg((h) => h.pitch || 0), floor: floorY, expr, look, nod: avg((h) => h.nod || 0), arms, lean: avg((h) => h.lean || 0), talk, turn: avg((h) => h.turn || 0) + headFollow, tilt: avg((h) => h.tilt || 0), walk: H.walk || 0, phase: H.phase || 0 });
      remote.userData.press(pressK(t));
      actors.push(['you', host.root, { air: !!H.air }]);
      host.root.updateMatrixWorld(true);
      if (!H.noFocus) focus.unshift(['you', host.head.getWorldPosition(v3()), host.root]);
    }
    for (const f of focus) if (f.length < 3) f[2] = SET[s.set].g;
    const fd = focus.length ? camera.position.distanceTo(focus[0][1]) : 10;
    return { subjects: [], focus: focus.slice(0, 1), focusDist: fd, actors };
  }

  // ---------------------------------------------------------------- the 2D overlay: the chapter counter, the ⏩ press, fact tags
  // ---------------------------------------------------------------- the 2D overlay: the chapter counter, the ⏩ press, fact tags
  const FONT = (px, w = 900) => `${w} ${px}px Inter, "Noto Color Emoji"`;
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const STY = { fact: ['#14213d', '#ffd23a'], bad: ['#ff3b4e', '#ffffff'], ok: ['#1fbf6a', '#ffffff'], ff: ['rgba(10,12,16,0.72)', '#ffffff'] };
  function pill(g, x, y, text, style, s, { px = 50, sub = null } = {}) {
    if (s <= 0.002) return;
    const [bg, fg] = STY[style]; g.save(); g.translate(x, y); g.scale(s, s);
    g.font = FONT(px); const tw = g.measureText(text).width; let sw = 0; if (sub) { g.font = FONT(Math.round(px * 0.46)); sw = g.measureText(sub).width; g.font = FONT(px); }
    const h = px * 1.5 + (sub ? px * 0.62 : 0), w = Math.max(tw, sw) + px * 1.1;
    g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 20; g.shadowOffsetY = 8; rr(g, -w / 2, -h / 2, w, h, Math.min(h / 2, 36)); g.fillStyle = bg; g.fill();
    g.shadowColor = 'transparent'; g.lineWidth = 6; g.strokeStyle = '#ffffff'; g.stroke();
    g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = fg; g.fillText(text, 0, -(sub ? px * 0.31 : 0) + px * 0.04);
    if (sub) { g.font = FONT(Math.round(px * 0.46)); g.globalAlpha = 0.92; g.fillText(sub, 0, px * 0.55); }
    g.restore();
  }
  const TAGS = [
    [at('n9') + 1.0, end('n9'), '~1.3 SECONDS', 'fact', { sub: 'MOONLIGHT\'S TRIP TO EARTH' }],
    [wordOf('n12', 'four'), end('n12') + 0.3, '~4,700 KM', 'fact', { sub: 'FROM EARTH\'S CENTRE' }],
    [at('n15') + 1.4, end('n15'), 'GPS STILL WORKS', 'ok', { sub: 'SATELLITES DON\'T NEED THE MOON' }],
    [wordOf('n22', 'much'), end('n22') + 0.2, 'MUCH SMALLER TIDES', 'bad'],
    [wordOf('n23', 'gone') - 0.1, wordOf('n23', 'those') + 0.4, 'SPRING TIDES: GONE', 'bad'],
    [wordOf('n25', 'lose'), end('n25'), 'LESS POWER', 'bad'],
    [at('n31') + 0.6, end('n31'), 'ONE STUDY: TANZANIA', 'fact', { sub: 'PLOS ONE, 2011' }],
    [at('n33') + 1.6, end('n33'), 'OWLS: FINE', 'ok'],
    [wordOf('n35', 'milky') - 0.2, end('n35') + 0.2, 'THEY NAVIGATE BY THE MILKY WAY', 'fact'],
    [wordOf('n36', 'brightest') - 0.1, end('n36'), 'THE BRIGHTEST HORIZON', 'fact', { sub: 'USUALLY THE SEA' }],
    [wordOf('n37', 'trap') - 0.3, end('n37') + 0.2, 'LIGHTS = A TRAP', 'bad'],
    [wordOf('n42', 'twentynine') - 0.1, end('n42'), '~29.5 DAYS', 'fact', { sub: 'ONE CYCLE OF PHASES' }],
    [wordOf('n46', 'spring') - 0.2, end('n46'), 'AFTER THE FULL MOON', 'fact', { sub: 'GREAT BARRIER REEF' }],
    [wordOf('n48', 'fewer') - 0.2, end('n48') + 0.2, 'FEWER EGGS MEET', 'bad'],
    [wordOf('n52', 'none') - 0.1, end('n52') + 0.3, 'NO MORE TOTAL ECLIPSES', 'bad'],
    [wordOf('n53', 'no'), end('n53') + 0.2, 'NO MORE BLOOD MOONS', 'bad'],
    [wordOf('n56', 'three') - 0.2, end('n56') - 0.9, '~3.8 CM A YEAR', 'fact', { sub: 'MEASURED WITH LASERS' }],
    [at('n58') + 0.3, end('n58'), 'ALL GONE', 'bad', { sub: 'FLAGS, ROVERS, BOOTPRINTS' }],
    [at('n61') + 1.0, end('n61') + 0.1, 'A SHIELD?', 'bad'],
    [wordOf('n62', 'doesnt') - 0.1, end('n62'), 'MYTH', 'bad', { sub: 'IT BLOCKS VERY FEW ROCKS' }],
    [wordOf('n65', 'water') - 0.2, wordOf('n65', 'it') - 0.2, 'WATER ICE: CONFIRMED', 'fact', { sub: 'NEAR THE MOON\'S POLES' }],
    [wordOf('n66', 'base') - 0.2, wordOf('n66', 'next') - 0.1, 'MOON BASE: CANCELLED', 'bad'],
    [wordOf('n70', 'twentytwo') - 0.2, end('n70') + 0.2, '~22-HOUR DAYS', 'fact', { sub: 'AN ESTIMATE' }],
    [wordOf('n71', 'four') - 0.2, wordOf('n71', 'grew') - 0.3, '~400 MILLION YEARS AGO', 'fact'],
    [wordOf('n73', 'twentyfour') - 0.2, end('n73'), 'STILL ~24 HOURS', 'bad', { sub: 'NO EXTRA SLEEP' }],
    [wordOf('n76', 'tilt') - 0.1, end('n76'), 'TILT: 23.4°', 'fact'],
    [wordOf('n78', 'one'), end('n78'), 'ONE STUDY: ~10–40°', 'fact', { sub: 'OVER LONG TIMESCALES' }],
    [wordOf('n79', 'over') - 0.1, end('n79'), 'MARS: ~15–45°', 'fact', { sub: 'LAST 10 MILLION YEARS' }],
    [wordOf('n80', 'hotter') - 0.2, end('n80') + 0.2, 'WILDER SEASONS', 'bad'],
    [wordOf('n81', 'millions') - 0.2, end('n81'), 'MILLIONS OF YEARS', 'fact'],
    [at('n84') + 0.3, end('n84'), 'THE LEADING THEORY', 'fact', { sub: 'SCIENTISTS THINK' }],

  ];
  const CH = SH.filter((s) => s.ch).map((s) => [s.t, s.ch]);
  const FLASH = [[at('n2'), at('n3') - 0.3, '+6 HOURS'], [at('n3'), at('n4') - 0.3, '+1 NIGHT'], [at('n4') + 0.2, at('n5') - 0.3, '+100 MILLION YEARS']];
  function overlay(g, t, W, H) {
    // the chapter counter (top left, like a player's on-screen display); during the cold-open glimpses it shows the jump
    let ch = 'MIDNIGHT'; for (const [t0, c] of CH) if (t >= t0) ch = c;
    if (t >= at('n87') - 0.3) ch = 'TODAY';
    let glimpse = null; for (const [t0, t1, c] of FLASH) if (t >= t0 - 0.25 && t < t1) glimpse = c;
    if (ch && !glimpse) {
      const sinceCh = Math.min(...CH.map(([t0]) => (t >= t0 ? t - t0 : 99)).concat([t]));
      const s = sinceCh < 0.4 ? pop(sinceCh, 0, 0.3) : 1;
      g.save(); g.globalAlpha = 0.95; g.translate(70, 70); g.scale(s, s); g.font = FONT(46, 800); g.textBaseline = 'top'; g.textAlign = 'left';
      const txt = ch.startsWith('⏪') || ch === 'TODAY' || ch === 'MIDNIGHT' ? ch : '⏩ ' + ch; const tw = g.measureText(txt).width;
      rr(g, -18, -12, tw + 36, 70, 14); g.fillStyle = 'rgba(8,10,14,0.55)'; g.fill(); g.fillStyle = '#ffffff'; g.fillText(txt, 0, 0); g.restore();
    }
    if (glimpse) { const [t0, t1] = FLASH.find((f) => f[2] === glimpse); g.save(); g.globalAlpha = 0.95 * pop(t, t0 - 0.25, 0.3) * (1 - smooth(ramp(t, t1 - 0.2, t1))); g.translate(70, 70); g.font = FONT(46, 800); g.textBaseline = 'top'; const txt = '⏩ ' + glimpse; const tw = g.measureText(txt).width; rr(g, -18, -12, tw + 36, 70, 14); g.fillStyle = 'rgba(8,10,14,0.55)'; g.fill(); g.fillStyle = '#ffd400'; g.fillText(txt, 0, 0); g.restore(); }
    // the big ⏩ on each press (⏪ on the rewind)
    for (let i = 0; i < TP.length; i++) { const u = t - TP[i], END = 2.95; if (u < -0.05 || u > END) continue; const s = pop(u, -0.05, 0.18) * (1 - smooth(ramp(u, END - 0.3, END))); const sc = lerp(1.15, 0.62, smooth(ramp(u, 0.15, 0.7))) * (1 + 0.06 * Math.sin(u * 9) * smooth(ramp(u, 0.6, 0.9))); g.save(); g.globalAlpha = 0.9 * s; g.translate(W / 2, H * lerp(0.42, 0.36, smooth(ramp(u, 0.15, 0.7)))); g.scale(sc, sc); g.font = FONT(220); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 30; g.fillStyle = '#ffffff'; g.fillText(i === TP.length - 1 ? '⏪' : '⏩', 0, 0); g.restore(); }
    let pillOn = false;
    for (const [t0, t1, text, sty, o] of TAGS) { if (t < t0 || t > t1 + 0.2) continue; pillOn = true; pill(g, W / 2, H * 0.17, text, sty, pop(t, t0) * (1 - smooth(ramp(t, t1, t1 + 0.2))), o || {}); }
    // diagram labels: a dot on the thing, a leader line, a dark tag with white text.
    // Tags stay in a safe box: never in the caption band (below 0.68 H), never under a fact pill, never on top of each other.
    g.save(); g.font = FONT(34, 800);
    const tags = LBL.filter((l) => l[3] <= 1 && l[3] >= -1).map(([txt, nx, ny, nz, a, dx = 0, dy = -80]) => { const x = (nx + 1) / 2 * W, y = (1 - ny) / 2 * H, tw = g.measureText(txt).width; return { txt, a, x, y, tw, lx: x + dx, ly: y + dy }; });
    g.restore();
    const yMin = pillOn ? H * 0.31 : H * 0.1, yMax = H * 0.66;
    for (const q of tags) { q.ly = clamp(q.ly, yMin, yMax); q.lx = clamp(q.lx, q.tw / 2 + 50, W - q.tw / 2 - 50); }
    for (let it = 0; it < 12; it++) for (let a1 = 0; a1 < tags.length; a1++) for (let b1 = a1 + 1; b1 < tags.length; b1++) {
      const A = tags[a1], B = tags[b1]; if (Math.abs(A.lx - B.lx) > (A.tw + B.tw) / 2 + 50 || Math.abs(A.ly - B.ly) > 66) continue;
      const push = (66 - Math.abs(A.ly - B.ly)) / 2 + 1, up = A.ly <= B.ly ? A : B, dn = up === A ? B : A;
      up.ly -= push; dn.ly += push; if (up.ly < yMin) { dn.ly += yMin - up.ly; up.ly = yMin; } if (dn.ly > yMax) { up.ly -= dn.ly - yMax; dn.ly = yMax; }
    }
    for (const { txt, a, x, y, tw, lx, ly } of tags) {
      const k = clamp(a, 0, 1.2); g.save(); g.globalAlpha = clamp(a, 0, 1);
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(lx, ly); g.stroke();
      g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(x, y, 7, 0, 6.29); g.fill(); g.strokeStyle = '#14213d'; g.lineWidth = 2; g.stroke();
      g.translate(lx, ly); g.scale(k, k); g.font = FONT(34, 800);
      rr(g, -tw / 2 - 18, -28, tw + 36, 56, 14); g.fillStyle = 'rgba(14,20,34,0.88)'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#ffd23a'; g.stroke();
      g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, 1); g.restore();
    }
    // the mid-video question
    { const t0 = wordOf('n39', 'moon') - 0.1, t1 = end('n39') + 0.3; if (t > t0 && t < t1 + 0.2) pill(g, W * 0.74, H * 0.3, 'THE MOON OR THE STARS? 👇', 'bad', pop(t, t0) * (1 - smooth(ramp(t, t1, t1 + 0.2))), { px: 46 }); }
  }

  scene.updateMatrixWorld(true);
  return {
    scene, camRaw, update, overlay,
    exposure: (t) => { const s = shotAt(t); const k = s.sky || SET[s.set].sky; const e = typeof s.expo === 'function' ? s.expo(t - s.t, t) : 1; return (LOOK[k] ? LOOK[k][6] : 1) * (s.ex || 1) * e; },
    bloom: (t) => { const s = shotAt(t); const k = s.sky || SET[s.set].sky; return ['night', 'space', 'void', 'reef'].includes(k) ? [0.8, 0.6, 0.5] : [1.2, 0.25, 0.5]; },
    post: (t) => { const s = shotAt(t); return { thermal: 0, warp: 0, glare: 0, sat: 1.04, aperture: s.ap ?? (s.set === 'E' || s.set === 'W' ? 0.0002 : 0.0005) }; },
    vignette: 0.18,
    title: null,
    cta: { lines: ['THE MOON OR THE STARS?', 'TELL ME 👇'], t0: wordOf('n88', 'tell') - 0.1, t1: DUR - 1.2, y: 250 },
    hilite: new Set(['MOON', 'MIDNIGHT', 'DISAPPEARED', 'GONE', 'TIDE', 'TIDES', 'LIONS', 'TIP', 'FAST-FORWARD', 'SECONDS', 'NOBODY', 'LIGHT', 'PAST', 'JUMP', 'BALANCE', 'DARKER', 'GPS', 'SEA', 'HOURS', 'BULGES', 'SUN', 'HALF', 'SMALLER', 'SPRING', 'CRABS', 'POWER', 'HEAT', 'NIGHT', 'DARK', 'TWO', 'FOUR', 'OWLS', 'BILLIONS', 'MOONLIGHT', 'MILKY', 'WAY', 'TURTLES', 'TRAP', 'HARVEST', 'STARS', 'COMMENTS', 'MONTH', 'CALENDARS', 'WEREWOLVES', 'CORALS', 'EGGS', 'SYNC', 'TIMING', 'YEAR', 'ECLIPSES', 'NONE', 'BLOOD', 'MIRRORS', 'LASERS', 'CENTIMETRES', 'BOOTPRINTS', 'SHIELD', 'ASTEROIDS', 'TINY', 'CRATERS', 'ICE', 'WATER', 'FUEL', 'MARS', 'MILLION', 'BRAKE', 'LONGER', 'TWENTY-TWO', 'FOSSIL', 'HUNDRED', 'SLEEP', 'TILT', 'SEASONS', 'WOBBLE', 'TEN', 'FORTY', 'FIFTEEN', 'FORTY-FIVE', 'HOTTER', 'COLDER', 'REWIND', 'BILLION', 'SMASHED', 'THANKS', 'STARS']),
    debug: { SH, TP, LP, TB },
  };
}
