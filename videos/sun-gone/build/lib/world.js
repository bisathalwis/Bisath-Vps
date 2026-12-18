// "What If the Sun Disappeared Tomorrow?" — the channel's third long video (16:9, 7:18, the user's own voice).
// The same remote fast-forwards time, chapter by chapter: +8 min 20 s, +1 hour, +1 day, +1 week, +1 month, +1 year,
// +1 million years, then ⏪ +42,000 years, then ⏪ today. Everything is a pure function of t. Places are joined only inside
// a whip smear, a white flash or a dark dip. Every shot is anchored to a voice line (at('n12')) or a word.
// House rule §11: nothing flickers — the Sun fades over ~1.5 s, lights fade, flashes are eased. The video loops:
// the last shot glides back into frame 1 (the crossing at noon, you shading your eyes from the Sun).
import * as THREE from 'three';
import { v3, lerp, smooth, ramp, clamp } from './core.js';
import { makeHuman, EXPR, EXPR_DEF, PRESETS } from './human.js';
import { physSky, envFromSky, starfield, makeFlame } from './realworld.js';
import { PH } from './ph.js';
import { setCityAge } from './city.js';
import { idle, saccade, armsJitter } from './alive.js';
import { buildSets } from './eg/sets.js';
import { makeRemote } from './eg/props.js';
import { buildMoonSets, makeMapPhone, makeCoat } from './mg/sets.js';
import { makeMoonBall, haloSprite } from './mg/props.js';
import { buildSunSets, makeTurbine, makeFireBarrel, makeBreath } from './sg/sets.js';
import { buildSunExplain, DX } from './sg/explain.js';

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
  const wordOf = (k, w) => { const L = LINES[k].words; const j = L.findIndex((x) => String(x[0]).toLowerCase().replace(/[^a-z]/g, '') === w); if (j < 0) throw new Error(`no word "${w}" in ${k}`); return VO[k] + L[j][1]; };
  const scene = new THREE.Scene();
  const SETK = ['C', 'E', 'V', 'T', 'BE', 'HA', 'SA', 'FI', 'RE', 'EC', 'HG', 'HM', 'DS', 'PR', 'W', 'P', 'R', 'D', 'N', 'Q', 'U', 'K', 'Y', 'B', 'L', 'I', 'F', 'S', 'G', 'M', 'Z', 'H', 'X', 'FR', 'MI', 'SH', 'SO'];
  const O = {}; SETK.forEach((k, i) => { O[k] = v3((i % 6) * 6000 - 15000, 0, Math.floor(i / 6) * 6000 - 9000); });
  O.C = v3(0, 0, 0);

  // ---------------------------------------------------------------- the host (look unchanged) + the remote
  const host = makeHuman(PRESETS.host, 7); scene.add(host.root); host.root.rotation.order = 'YXZ';
  { const blob = host.root.children.find((c) => c.isMesh && c.material && c.material.depthWrite === false); if (blob) blob.visible = false; }
  const remote = makeRemote(); host.arms.R.hand.root.add(remote); remote.position.set(0, -0.085, 0.02); remote.rotation.set(Math.PI / 2, 0, 0);
  const phone = makeMapPhone(); host.arms.L.hand.root.add(phone); phone.position.set(0, -0.09, 0.03); phone.rotation.set(-0.2, 0, 0);
  const coat = makeCoat(); host.arms.L.hand.root.add(coat); coat.position.set(0, -0.06, 0.02);
  const TB = 40;   // the crowd's clock never reaches this: nobody vanishes in this video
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
  const SUND = SK.day.sun.clone().normalize();
  const sunHaze = SK.haze.sun.clone().normalize();   // where the Sun is in the noon sky (the photo sky's own sun)
  // look per sky: [sun colour, sun k, hemi sky, hemi ground, hemi k, env k, exposure, background (null = the sky dome), fog]
  // 'dark' = the world with no Sun and no Moon: starlight, city lights, a black sky. 'frozen' = the same, on ice.
  const LOOK = {
    day: ['#fff1de', 4.4, '#cfe4ff', '#6a5a48', 0.45, 0.6, 0.95, null, ['#c6d2dc', 140, 1100]],
    night: ['#b4c8ff', 1.1, '#3a4a7a', '#141018', 0.7, 0.3, 1.9, null],
    dark: ['#9ab0e0', 0.55, '#2c3858', '#0c0c12', 0.6, 0.22, 2.0, '#010207', ['#03050a', 90, 900]],
    frozen: ['#b0c4ff', 0.7, '#3a4a70', '#1a2030', 0.75, 0.25, 2.1, '#010207', ['#04060c', 120, 1200]],
    high: ['#fff4e8', 4.6, '#b8d0f0', '#dfe6ee', 0.45, 0.8, 0.9],
    haze: ['#fff0e0', 3.4, '#d8e0e8', '#6a6050', 0.7, 0.9, 0.95, null, ['#d8d8d4', 300, 2200]],
    overcast: ['#e8ecf0', 1.4, '#c8ccd0', '#5a5a50', 1.1, 1.0, 1.15, null, ['#c8ccd2', 120, 1200]],
    sunset: ['#ffa060', 2.6, '#d0a890', '#6a4a30', 0.6, 0.8, 1.15],
    indoor: ['#fff4e4', 0.9, '#f4ece0', '#5a5048', 0.7, 0.45, 1.05, '#1a1816'],
    studio: ['#ffffff', 2.4, '#d0d4d8', '#202022', 0.6, 0.4, 1.2, '#18191b'],
    space: ['#fff8f0', 3.2, '#101828', '#000000', 0.06, 0.0, 1.1, '#000000'],
    void: ['#fff8f0', 0.0, '#101828', '#000000', 0.08, 0.0, 1.1, '#000000'],
  };
  const SKYOF = { indoor: 'day', studio: 'day', space: 'night', void: 'night', dark: 'night', frozen: 'night' };
  const hemi = new THREE.HemisphereLight('#fff', '#444', 0.6); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff', 3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02; scene.add(key, key.target);
  const domes = {}; for (const k in SK) { const s = SK[k].sky; s.visible = false; scene.add(s); domes[k] = s; }
  const SUNDIR = { indoor: v3(0.4, 0.8, 0.5), studio: v3(0.6, 0.9, 0.8), space: v3(-0.6, 0.3, 0.75), void: v3(-0.6, 0.3, 0.75), dark: v3(-0.3, 0.8, 0.4), frozen: v3(-0.4, 0.7, 0.5) };

  // ---------------------------------------------------------------- the noon Sun in the sky (a disc + a wide glare), stars, two planets
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ color: '#fffaf0', transparent: true, fog: false, toneMapped: false })); sunDisc.userData.noOcclude = true; scene.add(sunDisc);
  const sunGlare = haloSprite('rgba(255,244,220,0.75)', 'rgba(255,244,220,0)'); scene.add(sunGlare);
  const stars = new THREE.Group(); scene.add(stars); const starPts = starfield(stars, { n: 6000, r0: 1700, r1: 1900, seed: 77 });
  starPts.material.size = 3.4;   // stars must read on a 1080p frame
  const starMats = []; stars.traverse((o) => { if (o.material) { o.material.transparent = true; o.material.fog = false; o.material.depthWrite = false; starMats.push([o.material, o === starPts ? 1 : 0.8]); } });
  // Jupiter and Saturn, still shining an hour after the Sun went out (their light is old): two steady points of light
  const PLAN = [['JUPITER', v3(-0.32, 0.42, -1).normalize(), '#ffe8c8', 7], ['SATURN', v3(0.3, 0.3, -1).normalize(), '#fff0c0', 5]].map(([n, d, c, r]) => { const s = haloSprite(`rgba(255,240,210,0.9)`, 'rgba(255,240,210,0)'); scene.add(s); const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), new THREE.MeshBasicMaterial({ color: c, transparent: true, fog: false, toneMapped: false })); m.userData.noOcclude = true; scene.add(m); return { n, d, s, m, r }; });

  let LBL = [];
  const SET = buildSets({ scene, O, PRE: PRESETS, makeHuman, makePlacer, TB, crowdBlocks: (ct, p) => ct < 11 && ((Math.abs(p.x) > 6.4 && Math.abs(p.z) > 6.4) || Math.hypot(p.x - 16, p.z + 3.5) < 2.5) });
  Object.assign(SET, buildMoonSets({ scene, O, PRE: PRESETS, makeHuman, makePlacer }));
  Object.assign(SET, buildSunSets({ scene, O, PRE: PRESETS, makeHuman, makePlacer }));
  for (const k of ['P', 'R', 'D', 'Q', 'U', 'T', 'Y', 'B', 'L', 'I', 'F', 'S', 'G', 'M', 'Z', 'H', 'X', 'V', 'HA', 'SA', 'RE', 'EC', 'HG', 'HM', 'DS', 'PR']) if (SET[k]) { SET[k].g.visible = false; }
  // the space set: the Moon beside Earth, an ice shell (the frozen rogue Earth), no Sun
  const eMoon = makeMoonBall(16); eMoon.position.set(170, 12, 150); SET.E.g.add(eMoon);
  const eEarth = SET.E.g.children.find((c) => c.userData && c.userData.clouds);
  const eSun = SET.E.g.children.find((c) => c.isMesh && Math.abs(c.position.x + 2400) < 1); if (eSun) eSun.visible = false;
  const iceShell = new THREE.Mesh(new THREE.SphereGeometry(61.2, 96, 48), new THREE.MeshStandardMaterial({ color: '#dfeaff', roughness: 0.55, metalness: 0, transparent: true, opacity: 0, depthWrite: false })); SET.E.g.add(iceShell);
  // the farm: three wind turbines on the far side of the field
  const TURB = [[-34, -72, 0.2], [6, -95, -0.1], [42, -80, 0.3]].map(([x, z, ry]) => { const w = makeTurbine(38); w.position.set(x, 0, z); w.rotation.y = ry; SET.FI.g.add(w); return w; });
  // the street at +1 month: fire barrels with people around them (generic crowd presets only)
  const BARREL = [[-3.2, 5.2], [4.6, -4.2], [-6.0, -5.8]].map(([x, z]) => { const b = makeFireBarrel(makeFlame); b.position.set(x, 0, z); SET.C.g.add(b); b.visible = false; return b; });
  const extra = (preset, seed, top, set) => { const P = { ...PRESETS[preset], outfit: { ...(PRESETS[preset].outfit || {}), top } }; const H = makeHuman(P, seed); H.seed = seed; SET[set].g.add(H.root); H.root.rotation.order = 'YXZ'; H.root.visible = false; return { H, place: makePlacer(H) }; };
  // [who, set, x, z, facing (yaw), arms]
  const PEOPLE = [
    ['wA', 'C', -3.9, 6.0, 2.4, 'warm', '#5a3a2a'], ['mB', 'C', -2.2, 4.4, -0.9, 'warm', '#2a3a4a'], ['kid', 'C', -4.1, 4.5, 0.95, 'warm', '#7a2a3a'],
    ['mC', 'C', 5.5, -3.3, -2.3, 'warm', '#3a4a3a'], ['wC', 'C', 3.7, -5.0, 0.7, 'warm', '#6a5a4a'],
    ['mA', 'MI', 1.0, -6.2, -1.5708, 'rest', '#d8a030'], ['mB', 'MI', -1.2, -7.6, 1.5708, 'rest', '#d8a030'],
    ['wB', 'SH', -0.35, -2.8, -1.5708, 'tend', '#4a6a7a'], ['kid', 'SH', 1.4, -3.75, Math.PI, 'warm', '#7a4a8a'], ['mC', 'SH', 2.6, 0.6, -1.5708, 'rest', '#5a5a4a'],
  ].map(([p, set, x, z, yaw, arms, top], i) => ({ ...extra(p, 300 + i, top, set), set, x, z, yaw, arms }));
  for (const P of PEOPLE) if (P.set === 'C') { const b = BARREL.reduce((m, q) => (Math.hypot(q.position.x - P.x, q.position.z - P.z) < Math.hypot(m.position.x - P.x, m.position.z - P.z) ? q : m)); P.yaw = Math.atan2(b.position.x - P.x, b.position.z - P.z); }
  // the puddle by your feet (+1 day): water that freezes over
  const puddle = new THREE.Group(); puddle.position.set(2.55, 0.004, 3.15); SET.C.g.add(puddle); puddle.visible = false;
  const pudW = new THREE.Mesh(new THREE.CircleGeometry(0.62, 40).rotateX(-Math.PI / 2).scale(1.3, 1, 0.8), new THREE.MeshPhysicalMaterial({ color: '#10141a', roughness: 0.04, metalness: 0.1, clearcoat: 1 })); pudW.userData.noOcclude = true; puddle.add(pudW);
  const pudI = new THREE.Mesh(new THREE.CircleGeometry(0.62, 40).rotateX(-Math.PI / 2).scale(1.3, 1, 0.8), new THREE.MeshStandardMaterial({ color: '#e8f2ff', roughness: 0.35, transparent: true, opacity: 0, depthWrite: false })); pudI.position.y = 0.003; pudI.userData.noOcclude = true; puddle.add(pudI);
  const breath = makeBreath(); scene.add(breath); breath.visible = false;
  // explainer cutaways (W)
  { const g = new THREE.Group(); g.position.copy(O.W); scene.add(g); const D = buildSunExplain(g);
    SET.W = { g, sky: 'space', D, update(t, st) { for (const k in D) D[k].g.visible = k === st.dia; const d = D[st.dia]; if (!d) return { focus: [], actors: [] }; g.updateMatrixWorld(true);
      const labels = (d.update(t, { ...st, t0: t - st.lt, lab: st.lab || (() => 0) }) || []).map(([txt, p, a, dx, dy]) => [txt, d.g.localToWorld(p.clone()), a, dx, dy]);
      return { focus: st.focus === 'none' ? [] : [[st.dia, d.g.localToWorld(v3(...(st.fp || [0, 0, 0])))]], actors: [], labels }; } }; }

  // ---------------------------------------------------------------- arm poses
  const REST = [0.06, 0.12, 0.3, 0];
  const A = {
    rest: { L: { fk: REST, grip: 0.3 }, R: { fk: REST, grip: 0.9 } },
    remote: { L: { fk: REST, grip: 0.3 }, R: { fk: [0.95, 0.1, 1.45, 0], grip: 0.9 } },
    remoteHi: { L: { fk: REST, grip: 0.3 }, R: { fk: [1.25, 0.05, 1.25, 0], grip: 0.9 } },
    open: { L: { fk: REST, grip: 0.3 }, R: { fk: [0.95, 0.15, 0.4, 0], grip: 0.8 } },
    recoil: { L: { fk: [1.2, 0.3, 1.9, 0], grip: 0.1, spread: 1 }, R: { fk: [0.6, 0.3, 0.9, 0], grip: 0.9 } },
    heart: { L: { fk: [0.55, -0.45, 2.1, 0], grip: 0.1, spread: 1 }, R: { fk: REST, grip: 0.9 } },
    shrug: { L: { fk: [0.45, 0.55, 1.5, 0], grip: 0.0, spread: 1 }, R: { fk: [0.45, 0.55, 1.5, 0], grip: 0.9 } },
    show: { L: { fk: REST, grip: 0.3 }, R: { fk: [1.3, 0.0, 0.45, 0], grip: 0.9 } },
    one: { L: { fk: [0.95, 0.2, 1.75, 0], grip: 0.0, point: 1 }, R: { fk: [0.95, 0.1, 1.45, 0], grip: 0.9 } },
    shrugR: { L: { fk: [0.45, 0.55, 1.5, 0], grip: 0.0, spread: 1 }, R: { fk: [0.8, 0.3, 1.3, 0], grip: 0.9 } },
    pointL: { L: { fk: [1.4, 0.15, 0.15, 0], grip: 0.0, point: 1 }, R: { fk: [0.95, 0.1, 1.45, 0], grip: 0.9 } },
    pointUp: { L: { fk: [2.7, 0.2, 0.2, 0], grip: 0.0, point: 1 }, R: { fk: [0.95, 0.1, 1.45, 0], grip: 0.9 } },
    pointDown: { L: { fk: [0.55, 0.15, 0.15, 0], grip: 0.0, point: 1 }, R: { fk: [0.95, 0.1, 1.45, 0], grip: 0.9 } },
    chin: { L: { fk: [0.7, -0.25, 2.4, 0], grip: 0.45 }, R: { fk: [0.95, 0.1, 1.45, 0], grip: 0.9 } },
    openL: { L: { fk: [0.75, 0.45, 0.9, 0], grip: 0.0, spread: 1 }, R: { fk: [0.95, 0.1, 1.45, 0], grip: 0.9 } },
    flip: { L: { fk: REST, grip: 0.3 }, R: { fk: [1.2, -0.25, 1.6, 0.8], grip: 0.9 } },
    pocket: { L: { fk: REST, grip: 0.3 }, R: { fk: [0.1, 0.25, 0.2, 0], grip: 0.9 } },
    shade: { L: { fk: [1.55, -0.25, 2.25, 0.35], grip: 0.05, spread: 0.6 }, R: { fk: [0.1, 0.25, 0.2, 0], grip: 0.9 } },        // a hand over the eyes: the noon Sun
    hug: { L: { fk: [0.45, -0.7, 1.75, 0], grip: 0.6 }, R: { fk: [0.45, -0.7, 1.75, 0], grip: 0.9 } },
    phone: { L: { fk: [1.15, -0.1, 1.75, 0], grip: 0.85 }, R: { fk: [0.1, 0.25, 0.2, 0], grip: 0.9 } },   // reads the map on a phone                         // arms wrapped round: cold
    warm: { L: { fk: [0.9, 0.15, 0.6, 0], grip: 0.0, spread: 1 }, R: { fk: [0.9, 0.15, 0.6, 0], grip: 0.1, spread: 1 } },        // palms to the fire
    tend: { L: { fk: [0.8, 0.1, 0.5, 0], grip: 0.3 }, R: { fk: [0.7, 0.1, 0.4, 0], grip: 0.3 } },                               // hands at the plants
    reachF: { L: { fk: REST, grip: 0.3 }, R: { fk: [1.25, 0.2, 0.3, 0], grip: 0.7 } },                                          // reaches for the freezer handle
  };
  const blendArms = (a, b, k) => { const o = {}; for (const s of ['L', 'R']) o[s] = { fk: a[s].fk.map((x, i) => lerp(x, b[s].fk[i], k)), grip: lerp(a[s].grip, b[s].grip, k), spread: lerp(a[s].spread || 0, b[s].spread || 0, k), point: lerp(a[s].point || 0, b[s].point || 0, k) }; return o; };
  const armsAt = (lt, seq) => { let cur = A[seq[0][1]]; for (let i = 1; i < seq.length; i++) { const [t0, k] = seq[i]; if (lt >= t0) cur = blendArms(cur, A[k], smooth(ramp(lt, t0, t0 + 0.45))); } return cur; };
  const talkAt = (t) => { for (const k in VO) { const L = LINES[k]; if (!L || !L.env) continue; const s = VO[k]; if (t >= s && t < s + L.duration) return clamp(L.env[Math.min(L.env.length - 1, Math.floor((t - s) * 60))] * 1.1, 0, 1); } return 0; };

  // ================================================================ the shot list
  const C = SET.C, RY = C.roofY, HS = v3(1.5, 0, 2);
  const BE = SET.BE, gyB = (x, z) => BE.groundY(x, z);
  const TP = [end('n5'), end('n21'), end('n30'), end('n41'), end('n51'), end('n57'), end('n66'), wordOf('n74', 'plus') - 0.4, at('n82') - 0.25].map((x) => x + 0.15);
  const LP = TP[8] + 0.25;   // the last shot (⏪ TODAY): it ends exactly on frame 1's camera, so the video loops
  const pressK = (t) => Math.max(...TP.map((p) => Math.exp(-(((t - p) / 0.1) ** 2))));
  const KW = (d, dt, px, py, pz, lx, ly, lz, fov = 44) => K(dt, px + DX[d], py, pz, lx + DX[d], ly, lz, fov);
  const labs = (t, list) => (i) => { const w = list[i]; if (!w) return 0; return pop(t, w[0], 0.3) * (1 - smooth(ramp(t, w[1], w[1] + 0.25))); };
  const integ = (f, a, b, n = 60) => { let v = 0; const h = (b - a) / n; for (let i = 0; i < n; i++) v += f(a + (i + 0.5) * h) * h; return v; };   // smooth turbine angles
  const brake = (ct, sp) => (ct < sp ? ct : sp + 1.2 * (1 - Math.exp(-(ct - sp) / 1.2)));   // traffic eases to a stop
  const SUNLOOK = HS.clone().add(v3(0, 1.6, 0)).addScaledVector(SUND, 40);
  // the city at noon (the Sun up) and the city with no Sun (black sky, streetlights on)
  const NOON = (o = {}) => ({ traffic: false, age: 0, sunK: 1, lights: 0, night: 0, stars: 0, ...o });
  const DARKC = (o = {}) => ({ ct: 99, noClothes: true, age: 0, lights: 1, night: 1, tod: 'night', traffic: false, line: false, stars: 1, ...o });
  // frame 1 (and the loop target): the crossing at noon, the crowd walking, you shading your eyes from the Sun
  const F1 = [K(0, 3.4, 1.45, 8.8, 1.4, 1.75, 2.2, 40), K(4.6, 2.6, 1.35, 6.4, 1.5, 1.85, 2.1, 35)];
  // you at frame 1. ht = time from frame 1 (negative in the loop shot): talking to us, then turning up to the Sun
  const openHost = (ht, t) => ({ hip: HS, yaw: lerp(0.32, 0.12, ease(ht, -3.0, -1.2)), expr: ht < -2.7 ? 'sly' : 'smile', camLook: ht < -2.7, look: ht >= -2.7 ? SUNLOOK : null,
    arms: armsAt(ht + 20, [[0, 'remote'], [20 - 2.7, 'pocket'], [20 - 1.7, 'shade']]), noRemote: ht > -2.2, noGest: ht >= -2.7, talk: ht < -2.7 ? talkAt(t) : 0, squint: 1 });
  const cityHost = (lt, t, o = {}) => ({ hip: HS, yaw: 0.25, expr: 'neutral', arms: A.remote, ...o });
  const roofHost = (lt, t, o = {}) => ({ hip: v3(-26, 0, -30), floor: RY, yaw: o.yaw ?? -2.4, expr: o.expr || 'neutral', arms: o.arms || A.remote, ...o });
  const kHost = (lt, t, o = {}) => ({ hip: v3(0.9, 0, 0.35), yaw: 0.2, expr: 'neutral', arms: A.remote, camLook: true, ...o });
  const tStop = wordOf('n11', 'black') - (wordOf('n10', 'then') - 0.3) + 2;   // crowd clock when everyone stops (the n10/n11 shot runs ct = 2 + lt)
  const SH = [
    // ---------------------------------------------------------------- cold open: noon at the crossing
    { t: 0, set: 'C', sky: 'day', join: 'cont', keys: F1,
      st: (lt) => ({ ct: 8 + lt, ...NOON() }), host: (lt, t) => openHost(lt, t) },
    // "the Sun disappeared": out in space, the Sun fades — and its last light keeps going
    { t: wordOf('n0', 'disappeared') - 0.25, set: 'W', sky: 'space', join: 'whip', dir: 0, keys: [KW('trip', 0, -8, 1.2, 9, -8, 0, 0, 40), KW('trip', 4.2, -4, 1.8, 15, -3, 0, 0, 44)],
      st: (lt, t) => ({ dia: 'trip', fp: [-8, 0, 0], gone: wordOf('n0', 'disappeared') + 0.25, lab: labs(t, [[], [], [], [at('n1') + 0.4, end('n1') + 0.3]]) }) },
    // "for eight minutes, nobody noticed": the crowd still walks in the sunshine
    { t: at('n1') + 1.0, set: 'C', sky: 'day', join: 'whip', dir: 0, keys: [K(0, 6.2, 1.8, 10.5, 1.5, 1.5, 2, 44), K(2.4, 5.0, 1.7, 8.8, 1.5, 1.5, 2, 40)],
      st: (lt) => ({ ct: 9.5 + lt, ...NOON() }),
      host: (lt, t) => cityHost(lt, t, { yaw: 0.45, expr: 'deadpan', camLook: true, arms: armsAt(lt, [[0, 'pocket'], [0.6, 'shrug'], [1.9, 'pocket']]), noRemote: true, noGest: true, talk: 0 }) },
    // the three glimpses ahead
    { t: at('n2') - 0.25, set: 'C', sky: 'dark', join: 'white', keys: [K(0, 10, 2.4, 15, 0, 1.4, 0, 46), K(4.9, 7.6, 2.0, 11.8, 0, 1.4, 0, 44)], st: () => DARKC({ snow: 1, lights: 0.25, night: 0.25 }) },
    { t: at('n3') - 0.25, set: 'FR', sky: 'frozen', join: 'white', keys: [K(0, 0, 1.6, 4.2, 2.5, 1.5, -8, 44), K(4.4, -0.5, 1.45, 2.6, 2.5, 1.7, -8, 42)], st: () => ({ flakes: 1, focus: 'car', stars: 1 }) },
    { t: at('n4') - 0.25, set: 'E', sky: 'space', join: 'white', keys: [K(0, 70, 26, 190, 0, 0, 0, 38), K(4.0, 110, 40, 330, 0, 0, 0, 40)], st: (lt) => ({ dark: 1, ice: 0.7, focus: 'earth' }), ex: 1.4 },
    { t: at('n5') - 0.25, set: 'C', sky: 'day', join: 'whip', dir: 0, keys: [K(0, 2.35, 1.5, 4.7, 1.55, 1.52, 2.1, 34), K(3.5, 2.2, 1.55, 4.25, 1.55, 1.55, 2.05, 32)],
      st: (lt) => ({ ct: 2 + lt, ...NOON() }),
      host: (lt, t) => cityHost(lt, t, { yaw: 0.3, expr: lt < 0.5 ? 'deadpan' : lt < 2.0 ? 'sly' : 'excited', camLook: true, noRemote: lt < 0.45, arms: armsAt(lt, [[0, 'pocket'], [0.4, 'remote'], [0.85, 'show'], [2.0, 'remoteHi']]), noGest: true, nod: lt > 2.1 && lt < 2.7 ? 0.15 * Math.sin((lt - 2.1) / 0.6 * Math.PI) : 0 }) },
    // ---------------------------------------------------------------- +8 MIN 20 SEC: still sunny. The last light is on its way.
    { t: TP[0] + 0.25, set: 'C', sky: 'day', join: 'whip', dir: 0, ch: '+8 MIN 20 SEC', keys: [K(0, 13, 8, 19, 0, 1.4, 0, 46), K(5.2, 9.5, 4.2, 14, 0.5, 1.4, 1, 44)],
      st: (lt) => ({ ct: 2 + lt, ...NOON() }) },
    { t: at('n7') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('trip', 0, 0, 2.6, 21, 0, 0, 0, 44), KW('trip', 4.8, 1, 2.0, 18.5, 0.5, 0, 0, 44)],
      st: (lt, t) => ({ dia: 'trip', fp: [0, 0, 0], lab: labs(t, [[at('n7') + 1.4, end('n7') + 0.2], [wordOf('n7', 'eight') - 0.2, end('n7') + 0.2]]) }) },
    { t: at('n8') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('walk', 0, 0, 0.5, 14, 0, 0, 0, 44), KW('walk', 7.4, 1.5, 0.3, 11.5, 0.6, 0, 0, 44)],
      st: (lt, t) => ({ dia: 'walk', fp: [0, 0, 0], dur: 6.2, lab: labs(t, [[at('n8') + 1.6, wordOf('n8', 'bounces') + 0.4], [wordOf('n8', 'bounces') - 0.1, end('n8') - 0.8], [end('n8') - 0.6, end('n8') + 0.2]]) }) },
    { t: at('n9') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('trip', 0, -2, 2.4, 19, -1, 0, 0, 44), KW('trip', 7.9, 3, 1.6, 15, 3.5, 0, 0, 44)],
      st: (lt, t) => ({ dia: 'trip', fp: [0, 0, 0], gone: wordOf('n9', 'last') - 0.2, lab: labs(t, [[], [], [at('n9') + 0.4, wordOf('n9', 'last') - 0.3], [wordOf('n9', 'last') + 0.4, end('n9') + 0.2]]) }) },
    // "and then… it arrives": the last sunlight. The Sun goes out over the crossing; the sky goes black; everyone stops and looks up
    { t: wordOf('n10', 'then') - 0.3, set: 'C', sky: 'day', join: 'whip', dir: 0, keys: [K(0, -1.2, 1.35, -2.2, 3.8, 8.6, 1.8, 50), K(3.8, -1.0, 1.4, -1.9, 3.6, 8.2, 1.9, 48), K(5.4, -0.8, 1.5, -1.5, 2.6, 3.0, 2.8, 46), K(7.6, -0.3, 1.6, -0.9, 2.2, 2.4, 3.6, 44), K(9.4, 0.1, 1.65, -0.5, 2.0, 2.2, 3.8, 42)],
      st: (lt, t) => { const k = 1 - ease(t, end('n10') - 0.45, wordOf('n11', 'black') + 0.35), ct = 2 + lt; const on = ease(t, wordOf('n11', 'noon'), wordOf('n11', 'noon') + 1.8);
        return { ct, traffic: false, skyFocus: lt < 4.8, lookFocus: lt >= 4.8 && lt < 6.1, stop: tStop, lookUp: true, age: 0, sunK: k, stars: 1 - k, lights: on, night: on }; },
      host: (lt, t) => cityHost(lt, t, { noFocus: lt < 6.1, yaw: 2.6, look: SUNLOOK.clone().add(v3(0, 6, 0)), expr: t < wordOf('n11', 'black') - 0.2 ? 'neutral' : 'shock', arms: armsAt(lt, [[0, 'pocket'], [6.4, 'recoil'], [7.6, 'pocket']]), noRemote: true, noGest: true, talk: 0, lean: -0.05 }) },
    { t: at('n12') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('mass', 0, 1, 3.4, 15, 1.2, 1.4, 0, 44), KW('mass', 6.2, 3.2, 2.6, 13.5, 2.4, 1.2, 0, 44)],
      st: (lt, t) => ({ dia: 'mass', fp: [1, 1, 0], split: wordOf('n12', 'ninetynine') - 0.5, lab: labs(t, [[wordOf('n12', 'ninetynine') - 0.1, end('n12') + 0.2], [wordOf('n12', 'ninetynine') + 0.6, end('n12') + 0.2]]) }) },
    { t: at('n13') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('grav', 0, 0, 10, 15, 0, 0, 0, 44), KW('grav', 7.6, 6, 7, 13, 1, 0, 0, 44), KW('grav', 14.9, 9, 9, 15, 4, 0, 4, 46)],
      st: (lt, t) => ({ dia: 'grav', fp: [0, 0, 0], gone: at('n13') + 0.4, reach: at('n15') + 0.2, a0: 0, lab: labs(t, [[at('n13') + 1.2, end('n13') + 0.4], [wordOf('n14', 'circling') - 0.3, end('n14') + 0.2], [wordOf('n15', 'straight') - 0.2, end('n15') + 0.2], [wordOf('n15', 'thirty') - 0.2, end('n15') + 0.2]]) }) },
    { t: at('n16') - 0.25, set: 'C', sky: 'dark', join: 'whip', dir: 0, keys: [K(0, 2.75, 1.52, 4.9, 1.5, 1.5, 2, 36), K(2.1, 2.5, 1.55, 4.4, 1.5, 1.52, 2, 34)],
      st: () => ({ ct: tStop + 4, traffic: false, stop: tStop, lookUp: true, age: 0, lights: 1, night: 1, stars: 1 }),
      host: (lt, t) => cityHost(lt, t, { yaw: 0.3, expr: 'deadpan', camLook: true, arms: armsAt(lt, [[0, 'pocket'], [0.5, 'shrug'], [1.7, 'pocket']]), noRemote: true, noGest: true }) },
    { t: at('n17') - 0.25, set: 'E', sky: 'space', join: 'white', keys: [K(0, 300, 70, 330, 85, 6, 75, 36), K(5.1, 250, 55, 300, 95, 6, 80, 36)],
      st: (lt) => ({ dark: 1, eMoon: 1, focus: 'earth' }), ex: 1.5 },
    { t: at('n18') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('planets', 0, 0, 14, 19, 0, 0, 0, 46), KW('planets', 6.9, 0, 22, 30, 0, 0, 0, 48)],
      st: (lt, t) => ({ dia: 'planets', fp: [0, 0, 0], go: at('n18') + 1.2, lab: labs(t, [[at('n18') + 0.6, end('n18')], [at('n18') + 1.8, end('n18')], [wordOf('n18', 'apart') - 0.6, end('n18') + 0.2]]) }) },
    { t: at('n19') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('voyager', 0, -4, 1.2, 11, -5, 0.2, 0, 44), KW('voyager', 6.0, 1.5, 1.0, 12, 0, 0.2, 0, 44)],
      st: (lt, t) => ({ dia: 'voyager', fp: [-3, 0, 0], lab: labs(t, [[at('n19') + 0.8, end('n19') + 0.2], [wordOf('n19', 'voyager') - 0.1, end('n19') + 0.2]]) }) },
    // the park: pigeons settle as if it were night
    { t: at('n20') - 0.25, set: 'C', sky: 'dark', join: 'whip', dir: 0, keys: [K(0, 7.2, 1.25, 14.6, 10.3, 0.55, 11.9, 40), K(5.5, 8.0, 1.1, 14.1, 10.4, 0.5, 12.0, 37), K(10.0, 8.5, 1.0, 13.7, 10.4, 0.5, 12.0, 35)],
      st: (lt) => DARKC({ pigeons: [[9.6, 13.0, 2.6], [10.9, 13.3, 1.2]].map(([x, z, h], i) => { const u = ease(lt, 0.3 + i * 0.6, 2.2 + i * 0.6); return { x: x + (1 - u) * 2.4, y: h * (1 - u) * (1 - u) + (i === 0 ? 0 : 0), z: z - (1 - u) * 1.2, yaw: -0.6 + i * 1.4, flap: u < 0.95 ? 1 : 0, peck: 0 }; }) }) },
    { t: wordOf('n21', 'thats') - 0.3, set: 'C', sky: 'dark', join: 'whip', dir: 0, keys: [K(0, 2.45, 1.5, 4.5, 1.5, 1.52, 2, 34), K(3.0, 2.3, 1.55, 4.15, 1.5, 1.55, 2, 32)],
      st: () => DARKC(),
      host: (lt, t) => cityHost(lt, t, { yaw: 0.3, expr: lt < 1.0 ? 'deadpan' : 'sly', camLook: true, arms: armsAt(lt, [[0, 'remote'], [1.3, 'remoteHi']]), noGest: true }) },
    // ---------------------------------------------------------------- +1 HOUR
    { t: TP[1] + 0.25, set: 'C', sky: 'dark', join: 'whip', dir: 0, ch: '+1 HOUR', keys: [K(0, -22.2, RY + 1.3, -26.4, -26, RY + 1.7, -30, 38), K(4.0, -22.8, RY + 1.2, -26.9, -26, RY + 1.7, -30, 34)],
      st: () => DARKC({ cut: 0 }),
      host: (lt, t) => roofHost(lt, t, { look: v3(-60, RY + 40, -70), expr: 'worried', arms: A.pocket, noRemote: true, noGest: true, talk: 0 }) },
    { t: at('n23') - 0.25, set: 'E', sky: 'space', join: 'white', keys: [K(0, 215, 28, 205, 170, 12, 150, 34), K(6.4, 205, 24, 190, 170, 12, 150, 32)],
      st: (lt, t) => ({ dark: ease(t, at('n23') + 0.9, at('n23') + 2.2), eMoon: 1, focus: 'moon' }), ex: 1.3 },
    { t: at('n24') - 0.25, set: 'BE', sky: 'dark', join: 'whip', dir: 0, keys: [K(0, 1.4, 1.15, 3.1, -0.3, 3.2, -10, 46), K(4.8, 1.2, 1.2, 2.7, -0.4, 3.6, -10, 44)],
      st: (lt, t) => ({ stars: 1, planets: 1, planetLab: wordOf('n24', 'jupiter') - 0.1 }),
      host: (lt, t) => ({ hip: v3(0, 0, 0), floor: gyB(0, 0), yaw: Math.PI - 0.2, expr: 'excited', look: v3(0, 1.6, 0).addScaledVector(PLAN[0].d, 60), arms: armsAt(lt, [[0, 'remote'], [0.9, 'pointUp']]), noGest: true, talk: 0 }) },
    { t: at('n25') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('ghost', 0, 0, 7, 20, 3, 0, 0, 44), KW('ghost', 9.5, 2, 4, 16, 3, 0, 0, 44), KW('ghost', 10.6, 2, 3.8, 15.6, 3, 0, 0, 44)],
      st: (lt, t) => ({ dia: 'ghost', fp: [3, 0, 0], gone: at('n25') + 0.2, jEnd: at('n26') + 2.4, sEnd: end('n26') - 0.2, lab: labs(t, [[at('n25') + 1.0, end('n26') + 0.2], [at('n25') + 1.6, end('n26') + 0.2], [at('n25') + 2.2, end('n25') + 0.4], [at('n25') + 0.3, at('n25') + 2.4]]) }) },
    { t: at('n27') - 0.25, set: 'SO', sky: 'dark', join: 'whip', dir: 0, keys: [K(0, 5.5, 2.2, 3.0, -2, 0.9, -12, 46), K(2.4, 4.0, 1.4, 1.2, 2.4, 0.9, -1.4, 38), K(4.0, 3.4, 1.15, 0.6, 2.4, 0.88, -1.4, 32)],
      st: (lt) => ({ stars: 1, focus: lt < 1.8 ? 'panels' : 'meter' }) },
    { t: at('n28') - 0.25, set: 'E', sky: 'space', join: 'white', keys: [K(0, 128, 40, -50, 112, 30, -82, 40), K(3.8, 124, 36, -58, 112, 30, -82, 38)],
      st: () => ({ dark: 1, sat: true, focus: 'sat' }), ex: 1.4 },
    { t: wordOf('n28', 'your') - 0.3, set: 'C', sky: 'dark', join: 'whip', dir: 0, keys: [K(0, 2.3, 1.55, 3.9, 1.45, 1.4, 2.0, 32), K(2.9, 2.15, 1.52, 3.6, 1.45, 1.38, 2.0, 30)],
      st: () => DARKC(),
      host: (lt, t) => cityHost(lt, t, { yaw: 0.35, expr: lt < 1.4 ? 'neutral' : 'smile', lookAt: lt < 1.6 ? 'phone' : null, camLook: lt >= 1.6, phone: { screen: 1, torch: 0 }, arms: A.phone, noRemote: true, noGest: true, talk: 0 }) },
    { t: at('n29') - 0.25, set: 'E', sky: 'space', join: 'white', keys: [K(0, 74, 12, 32, 62, 8, 20, 40), K(9.0, 86, 22, 58, 40, 0, 20, 44)],
      st: () => ({ dark: 1, station: true, focus: 'station' }), ex: 1.4 },
    { t: at('n30') - 0.25, set: 'C', sky: 'dark', join: 'whip', dir: 0, keys: [K(0, -23.1, RY + 1.45, -27.4, -26, RY + 1.55, -30, 34), K(4.0, -23.4, RY + 1.5, -27.7, -26, RY + 1.58, -30, 32)],
      st: () => DARKC({ cut: 0 }),
      host: (lt, t) => roofHost(lt, t, { yaw: 0.84, camLook: true, expr: lt < 2.2 ? 'neutral' : 'sly', arms: armsAt(lt, [[0, 'remote'], [0.4, 'openL'], [2.4, 'remoteHi']]), noGest: true }) },
    // ---------------------------------------------------------------- +1 DAY
    { t: TP[2] + 0.25, set: 'C', sky: 'dark', join: 'whip', dir: 0, ch: '+1 DAY', keys: [K(0, 11, 3.2, 17, 0, 1.4, 0, 46), K(4.0, 8.4, 2.4, 13.2, 0, 1.4, 0, 44)], st: () => DARKC() },
    { t: at('n32') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('spin', 0, 0, 1.6, 11.5, 0, 0.4, 0, 44), KW('spin', 5.8, 2, 1.2, 10.5, 0.3, 0.4, 0, 44)],
      st: (lt, t) => ({ dia: 'spin', fp: [0, 0, 0], lab: labs(t, [[at('n32') + 0.5, end('n32') + 0.2], [at('n32') + 1.5, end('n32')]]) }) },
    { t: at('n33') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('heat', 0, 0, 0.6, 14, 0, 0, 0, 44), KW('heat', 4.8, -1.5, 0.4, 12.5, -0.5, 0, 0, 44)],
      st: (lt, t) => ({ dia: 'heat', fp: [0, 0, 0], lab: labs(t, [[at('n33') + 0.8, end('n33') + 0.2], [wordOf('n33', 'nothing') - 0.2, end('n33') + 0.2]]) }) },
    { t: at('n34') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('bath', 0, 0, 0.8, 13, 0, 0.3, 0, 44), KW('bath', 5.9, 1, 0.6, 11.5, 0.3, 0.3, 0, 44)],
      st: (lt, t) => ({ dia: 'bath', fp: [0, 0, 0], lab: labs(t, [[at('n34') + 0.5, end('n34') + 0.2], [wordOf('n34', 'oceans') - 0.1, end('n34') + 0.2]]) }) },
    { t: at('n35') - 0.25, set: 'C', sky: 'dark', join: 'whip', dir: 0, keys: [K(0, 3.1, 1.3, 5.0, 2.1, 0.75, 2.8, 42), K(3.6, 2.6, 1.55, 4.5, 1.6, 1.45, 2.1, 34)],
      st: (lt, t) => DARKC({ puddle: ease(t, wordOf('n35', 'puddles') - 0.2, wordOf('n35', 'puddles') + 1.4) }),
      host: (lt, t) => cityHost(lt, t, { yaw: 0.35, expr: 'worried', camLook: lt > 1.6, look: lt <= 1.6 ? v3(2.5, 0.1, 3.1) : null, arms: armsAt(lt, [[0, 'pocket'], [0.3, 'hug']]), noRemote: true, noGest: true, talk: 0, breath: 1 }) },
    { t: at('n36') - 0.25, set: 'FI', sky: 'dark', join: 'whip', dir: 0, keys: [K(0, 4.5, 1.9, 7, 0, 16, -70, 50), K(2.7, 4.0, 1.8, 6.2, 2, 15, -70, 48)],
      st: (lt, t) => ({ stars: 1, turbA: 1.1 * lt - 0.66 * integ((u) => ease(u, 0.3, 2.7), 0, lt), focus: 'turbines' }) },
    { t: at('n37') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('wind', 0, 1.5, 1.5, 11.5, 0.3, 0.3, 0, 44), KW('wind', 6.4, 3, 1.2, 10, 0.6, 0.3, 0, 44), KW('wind', 12.0, 0, 2, 12, 0, 0.5, 0, 44)],
      st: (lt, t) => ({ dia: 'wind', fp: [0, 0, 0], off: at('n38') + 0.4, speed: 0.25, lab: labs(t, [[at('n37') + 1.4, end('n37') + 0.2], [wordOf('n37', 'warm') - 0.1, end('n37') + 0.2], [wordOf('n37', 'warm') + 0.9, end('n37') + 0.2], [at('n38') + 0.2, end('n38') + 0.2]]) }) },
    { t: at('n39') - 0.25, set: 'FI', sky: 'dark', join: 'whip', dir: 0, keys: [K(0, 2.6, 1.1, 5.2, -2, 0.9, -8, 42), K(3.3, 2.0, 1.0, 4.0, -2, 0.9, -8, 40)],
      st: (lt) => ({ stars: 1, dry: 0.3 + 0.3 * ease(lt, 0.4, 3), turbA: 0.35 * lt + 2, focus: 'field' }) },
    { t: at('n40') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('leaf', 0, -1, 0.8, 13, -1, 0.5, 0, 44), KW('leaf', 4.3, 0, 0.6, 12, 0, 0.2, 0, 44), KW('leaf', 7.0, 2.5, 0.4, 12.5, 2, 0, 0, 44)],
      st: (lt, t) => ({ dia: 'leaf', fp: [0, 0, 0], dark: wordOf('n40', 'small') - 0.5, wilt: wordOf('n40', 'small') + 0.3, store: at('n41') + 0.1, lab: labs(t, [[at('n40') + 0.4, wordOf('n40', 'small') - 0.3], [wordOf('n40', 'sugar') - 0.2, wordOf('n40', 'small') + 0.4], [at('n41') + 0.9, wordOf('n41', 'one')]]) }) },
    { t: wordOf('n41', 'one') - 0.3, set: 'FI', sky: 'dark', join: 'whip', dir: 0, keys: [K(0, 0.85, 1.5, 3.4, 0.25, 1.45, 0.6, 34), K(3.0, 0.75, 1.52, 3.1, 0.25, 1.48, 0.6, 32)],
      st: (lt) => ({ stars: 1, lamp: 1, dry: 0.6, turbA: 0.2 * lt + 4, focus: 'none' }),
      host: (lt, t) => ({ hip: v3(0.25, 0, 0.6), yaw: 0.15, expr: lt < 1.2 ? 'neutral' : 'sly', camLook: true, arms: armsAt(lt, [[0, 'remote'], [1.5, 'remoteHi']]), noGest: true }) },
    // ---------------------------------------------------------------- +1 WEEK
    { t: TP[3] + 0.25, set: 'C', sky: 'dark', join: 'whip', dir: 0, ch: '+1 WEEK', keys: [K(0, 11, 5, 16.5, 0, 1, 0, 46), K(3.8, 9.6, 3.8, 14.6, 0, 1, 0, 44)], st: () => DARKC({ snow: 1 }) },
    { t: at('n43') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('thermo', 0, 0, 1.2, 13, 0, 0.8, 0, 44), KW('thermo', 6.9, 1.5, 0.4, 11.5, 0.2, 0.2, 0, 44)],
      st: (lt, t) => ({ dia: 'thermo', fp: [0, 0, 0], c0: 15, c1: -18, dur: 4.6, lab: labs(t, [[at('n43') + 0.5, end('n43') + 0.3], [wordOf('n43', 'eighteen') - 0.2, end('n43') + 0.3]]) }) },
    { t: at('n44') - 0.25, set: 'K', sky: 'indoor', join: 'whip', dir: 0, keys: [K(0, 2.9, 1.55, 1.4, 1.35, 1.25, -1.2, 42), K(3.6, 2.6, 1.5, 1.15, 1.35, 1.3, -1.0, 38)],
      st: (lt) => ({ open: 0.75 * ease(lt, 0.4, 1.3) * (1 - ease(lt, 1.7, 2.2)) }),
      host: (lt, t) => ({ hip: v3(1.2, 0, -0.3), yaw: lt < 2.0 ? Math.PI : lerp(Math.PI, Math.PI - 2.4, ease(lt, 2.0, 2.8)), expr: lt < 2.0 ? 'neutral' : 'deadpan', look: lt < 2.0 ? v3(1.4, 1.2, -1.4) : null, camLook: lt >= 2.2, arms: armsAt(lt, [[0, 'pocket'], [0.2, 'reachF'], [2.0, 'pocket']]), noRemote: true, noGest: true, breath: 1 }) },
    { t: at('n45') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('cloud', 0, 0, 0.8, 14.5, 0, 0.3, 0, 44), KW('cloud', 8.3, 1.5, 0.6, 13, 0.6, 0.3, 0, 44)],
      st: (lt, t) => ({ dia: 'cloud', fp: [0, 0, 0], off: wordOf('n45', 'with') - 0.2, lab: labs(t, [[at('n45') + 1.0, wordOf('n45', 'with') + 0.4], [wordOf('n45', 'with') + 0.6, end('n45') + 0.2], [wordOf('n45', 'nothing') - 0.2, end('n45') + 0.2]]) }) },
    { t: at('n46') - 0.25, set: 'FI', sky: 'dark', join: 'whip', dir: 0, keys: [K(0, 6, 1.7, 8, -4, 1.8, -12, 46), K(5.0, 5.2, 1.6, 6.8, -4, 1.8, -12, 46)], st: () => ({ stars: 1, snow: 1, focus: 'field' }) },
    { t: at('n47') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('chain', 0, -2, 0.8, 14, -1.5, 0.6, 0, 44), KW('chain', 6.0, 1.5, 0.6, 13, 1, 0.6, 0, 44)],
      st: (lt, t) => ({ dia: 'chain', fp: [0, 0, 0], noSun: true, fade: end('n47') - 0.6, lab: labs(t, [[wordOf('n47', 'tiny') - 0.1, end('n47') + 0.2], [wordOf('n47', 'fish') - 0.1, end('n47') + 0.2], [wordOf('n47', 'bigger') - 0.1, end('n47') + 0.2]]) }) },
    { t: at('n48') - 0.25, set: 'K', sky: 'indoor', join: 'whip', dir: 0, keys: [K(0, 1.5, 1.55, 2.6, 0.95, 1.5, 0.35, 36), K(3.2, 1.4, 1.55, 2.4, 0.95, 1.52, 0.35, 34)],
      host: (lt, t) => kHost(lt, t, { expr: lt < 1.0 ? 'sly' : 'smug', arms: armsAt(lt, [[0, 'remote'], [0.3, 'one'], [1.6, 'remote']]), noGest: true }) },
    { t: at('n49') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('o2', 0, 1.5, 0.6, 13, 1.5, 0.2, 0, 44), KW('o2', 8.9, 3, 0.5, 11.5, 2.5, 0.2, 0, 44)],
      st: (lt, t) => ({ dia: 'o2', fp: [0, 0, 0], lab: labs(t, [[at('n49') + 0.6, end('n49') + 0.2], [wordOf('n49', 'thousands') - 0.2, end('n49') + 0.2]]) }) },
    { t: at('n50') - 0.25, set: 'K', sky: 'indoor', join: 'whip', dir: 0, keys: [K(0, 1.65, 1.55, 2.9, 0.95, 1.5, 0.35, 38), K(6.0, 1.45, 1.55, 2.5, 0.95, 1.52, 0.35, 34), K(12.6, 1.35, 1.55, 2.3, 0.95, 1.55, 0.35, 32)],
      host: (lt, t) => kHost(lt, t, { expr: lt < 1.6 ? 'neutral' : lt < 8.6 ? 'excited' : 'sly', arms: armsAt(t, [[0, 'remote'], [at('n50') + 1.2, 'chin'], [wordOf('n50', 'volcano') - 0.3, 'openL'], [wordOf('n50', 'tell') - 0.2, 'pointDown'], [at('n51'), 'remote'], [at('n51') + 1.6, 'remoteHi']]), noGest: t > wordOf('n50', 'volcano') - 0.3 && t < at('n51') }) },
    // ---------------------------------------------------------------- +1 MONTH: fire barrels in the frozen street
    { t: TP[4] + 0.25, set: 'C', sky: 'dark', join: 'whip', dir: 0, ch: '+1 MONTH', keys: [K(0, 4.2, 2.3, 11.4, -3.2, 1.2, 5.2, 44), K(3.6, 2.4, 1.9, 10.2, -3.2, 1.2, 5.2, 42), K(7.6, 0.8, 1.7, 9.4, -3.2, 1.1, 5.2, 40)],
      st: () => DARKC({ snow: 1, lights: 0.6, night: 0.6, barrels: 1, people: 'C' }) },
    { t: at('n54') - 0.25, set: 'C', sky: 'dark', join: 'whip', dir: 0, keys: [K(0, -0.7, 1.55, 8.9, -1.95, 1.45, 5.75, 34), K(3.0, -0.8, 1.55, 8.5, -1.95, 1.47, 5.75, 32)],
      st: () => DARKC({ snow: 1, lights: 0.6, night: 0.6, barrels: 1, people: 'C' }),
      host: (lt, t) => ({ hip: v3(-1.95, 0, 5.75), yaw: 0.3, expr: lt < 1.3 ? 'neutral' : 'sly', camLook: true, arms: armsAt(t, [[0, 'warm'], [wordOf('n54', 'down') - 0.4, 'pointDown']]), noRemote: true, noGest: true }) },
    { t: at('n55') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('mine', 0, 0, 1.5, 21, 0, 0.5, 0, 44), KW('mine', 4.5, 0, -0.5, 19, 0, -1, 0, 44), KW('mine', 8.5, 1, -1.5, 17, 0, -2.2, 0, 44)],
      st: (lt, t) => ({ dia: 'mine', fp: [0, -0.5, 0], dur: 6.5, lab: labs(t, [[at('n55') + 0.4, at('n55') + 3.2], [at('n55') + 1.4, end('n55') + 0.2]]) }) },
    { t: at('n56') - 0.25, set: 'MI', sky: 'indoor', join: 'whip', dir: 0, keys: [K(0, -0.2, 1.6, 2.8, -0.9, 1.45, -1.2, 40), K(6.1, -0.4, 1.58, 2.2, -0.9, 1.48, -1.2, 36)],
      st: () => ({ people: 'MI' }),
      host: (lt, t) => ({ hip: v3(-1.2, 0, -1.1), yaw: 0.2, expr: lt < 2.2 ? 'neutral' : 'smug', camLook: true, arms: armsAt(t, [[0, 'remote'], [wordOf('n56', 'now') - 0.2, 'openL'], [wordOf('n56', 'cosiest'), 'remote']]) }) },
    { t: at('n57') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('ocean', 0, 0, 1.5, 15, 0, 1, 0, 44), KW('ocean', 8.6, -2, 1.2, 12.5, -1.5, 1.4, 0, 44)],
      st: (lt, t) => ({ dia: 'ocean', fp: [-2, 1.5, 0], ice0: 0.3, ice1: 0.5, sub: true, fish: true, lab: labs(t, [[at('n57') + 0.4, wordOf('n57', 'months')], [], [wordOf('n57', 'months') + 0.3, end('n57') + 0.3]]) }) },
    // ---------------------------------------------------------------- +1 YEAR: the lights are out
    { t: TP[5] + 0.25, set: 'C', sky: 'dark', join: 'whip', dir: 0, ch: '+1 YEAR', keys: [K(0, 13, 7, 19, 0, 1, 0, 46), K(3.8, 10, 4.5, 15.5, 0, 1, 0, 44)], st: () => DARKC({ snow: 1, lights: 0, night: 0 }), ex: 1.2 },
    { t: at('n59') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('thermo', 0, 0, 0.2, 13, 0, -0.2, 0, 44), KW('thermo', 4.4, -1.5, -0.6, 11.5, -0.2, -1.2, 0, 44)],
      st: (lt, t) => ({ dia: 'thermo', fp: [0, -1, 0], c0: -18, c1: -73, dur: 3.2, lab: labs(t, [[at('n59') + 0.3, end('n59') + 0.3], [wordOf('n59', 'seventythree') - 0.2, end('n59') + 0.3]]) }) },
    { t: at('n60') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('core', 0, 3, 2.2, 11, 0, 0, 0, 44), KW('core', 3.2, 2, 1.6, 10, 0, 0, 0, 44)],
      st: (lt, t) => ({ dia: 'core', fp: [0, 0, 0], lab: labs(t, [[at('n60') + 0.2, end('n60') + 0.2], [wordOf('n60', 'heat') - 0.2, end('n60') + 0.2]]) }) },
    { t: at('n61') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('geo', 0, 0, 0.8, 13, 0, -0.2, 0, 44), KW('geo', 4.5, 1, 0.5, 11.5, 0.3, -0.3, 0, 44)],
      st: (lt, t) => ({ dia: 'geo', fp: [0, 0, 0], lab: labs(t, [[wordOf('n61', 'nine') + 0.6, end('n61') + 0.2], [wordOf('n61', 'nine') - 0.2, end('n61') + 0.2]]) }) },
    { t: at('n62') - 0.25, set: 'SH', sky: 'indoor', join: 'whip', dir: 0, keys: [K(0, 2.6, 2.4, 4.6, -1.0, 1.0, -1.6, 46), K(3.4, 1.0, 1.75, 4.0, -0.9, 1.3, 1.0, 40), K(6.5, 0.4, 1.6, 4.2, -1.05, 1.5, 1.9, 34)],
      st: () => ({ people: 'SH' }),
      host: (lt, t) => ({ hip: v3(-1.05, 0, 1.9), yaw: 0.35, expr: lt < 3.0 ? 'neutral' : 'proud', camLook: lt > 2.6, look: lt <= 2.6 ? v3(-3.2, 1.0, -2.0) : null, arms: armsAt(lt, [[0, 'remote'], [3.2, 'openL'], [5.4, 'remote']]) }) },
    { t: at('n63') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('ocean', 0, 0, 3.2, 15, 0, 2.6, 0, 44), KW('ocean', 6.0, 0, 2.2, 14, 0, 1.6, 0, 44), KW('ocean', 12.0, 1, 0.5, 14, 0.5, 0, 0, 44)],
      st: (lt, t) => ({ dia: 'ocean', fp: [0, 2, 0], ice0: 0.5, ice1: 1.5, fish: true, lab: labs(t, [[at('n63') + 1.2, end('n63') + 0.4], [wordOf('n64', 'liquid') - 0.6, end('n64') + 0.2]]) }) },
    { t: at('n65') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('chain', 0, 1.5, 0.6, 13, 1, 0.6, 0, 44), KW('chain', 4.0, -1.5, 0.8, 13, -1, 0.6, 0, 44)],
      st: (lt, t) => ({ dia: 'chain', fp: [0, 0, 0], noSun: true, fade: at('n65') + 0.5, lab: labs(t, [[at('n65') + 0.2, at('n65') + 1.4], [at('n65') + 1.2, at('n65') + 2.6], [at('n65') + 2.2, wordOf('n65', 'but')]]) }) },
    { t: wordOf('n65', 'but') - 0.3, set: 'W', sky: 'studio', join: 'white', keys: [KW('ocean', 0, 2, -1.5, 13, 3, -3, 0, 44), KW('ocean', 7.7, 4, -3.2, 8.5, 4.5, -4.2, 0, 42)],
      st: (lt, t) => ({ dia: 'ocean', fp: [4.5, -4.5, 0], ice0: 1.5, ice1: 1.5, vent: true, fishOut: at('n65') + 3, fish: true, lab: labs(t, [[], [], [], [at('n66') + 0.6, end('n66') + 0.3]]) }) },
    // ---------------------------------------------------------------- +1 MILLION YEARS: the air has frozen; silence
    { t: TP[6] + 0.25, set: 'FR', sky: 'frozen', join: 'whip', dir: 0, ch: '+1 MILLION YEARS', keys: [K(0, -8, 5, 14, 0, 2, -40, 50), K(5.5, -4, 2.4, 9, 2, 1.6, -30, 46)], st: () => ({ flakes: 0.35, stars: 1, focus: 'car' }) },
    { t: at('n69') - 0.25, set: 'FR', sky: 'frozen', join: 'whip', dir: 0, keys: [K(0, 0.6, 1.3, 1.6, 3.8, 1.25, -6, 44), K(4.2, 0.3, 1.2, 0.9, 3.8, 1.35, -6, 42)], st: () => ({ flakes: 1, stars: 1, focus: 'car' }) },
    { t: at('n70') - 0.25, set: 'FR', sky: 'frozen', join: 'whip', dir: 0, keys: [K(0, -1.5, 1.4, -1.0, -5, 2.6, -9, 40), K(4.6, -2.4, 1.3, -2.6, -5, 3.0, -9, 38)], st: () => ({ flakes: 0.25, stars: 1, focus: 'tree' }) },
    { t: at('n71') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('sound', 0, -1, 0.6, 13, -1, 0.2, 0, 44), KW('sound', 5.6, 0.5, 0.5, 12, 0, 0.2, 0, 44)],
      st: (lt, t) => ({ dia: 'sound', fp: [-4, 0, 0], off: wordOf('n71', 'so') - 0.4, lab: labs(t, [[wordOf('n71', 'sound') + 0.3, wordOf('n71', 'so') - 0.2], [wordOf('n71', 'so') - 0.1, end('n71') + 0.3]]) }) },
    { t: at('n72') - 0.25, set: 'E', sky: 'space', join: 'white', keys: [K(0, 60, 20, 170, 0, 0, 0, 38), K(4.0, 80, 26, 215, 0, 0, 0, 38)], st: () => ({ dark: 1, ice: 1, focus: 'earth' }), ex: 1.4 },
    { t: at('n73') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('rogue', 0, 0, 6, 15, 0, 0, 0, 46), KW('rogue', 7.4, 8, 5, 12, 2, 0, 1, 46)],
      st: (lt, t) => ({ dia: 'rogue', fp: [0, 0, 0], show: wordOf('n73', 'billions') - 1.6, lab: labs(t, [[at('n73') + 0.6, end('n73') + 0.2], [wordOf('n73', 'billions') - 0.2, end('n73') + 0.4]]) }) },
    { t: at('n74') - 0.25, set: 'SH', sky: 'indoor', join: 'whip', dir: 0, keys: [K(0, -0.4, 1.6, 4.3, -1.05, 1.5, 1.9, 34), K(4.0, -0.5, 1.6, 4.0, -1.05, 1.52, 1.9, 32)],
      st: () => ({ people: 'SH' }),
      host: (lt, t) => ({ hip: v3(-1.05, 0, 1.9), yaw: 0.25, expr: lt < 1.2 ? 'ohno' : 'sly', camLook: true, arms: armsAt(lt, [[0, 'one'], [1.4, 'flip'], [2.6, 'remoteHi']]), noGest: true }) },
    // ---------------------------------------------------------------- ⏪ +42,000 YEARS: as far as the nearest star; a star went out
    { t: TP[7] + 0.25, set: 'W', sky: 'space', join: 'whip', dir: Math.PI, ch: '⏪ +42,000 YEARS', keys: [KW('star', 0, 0, 2, 9, 1, 0, 0, 44), KW('star', 4.2, 4.5, 2.4, 13, 4.5, 0, 0, 44), KW('star', at('n77') - 0.25 - TP[7] - 0.25, 5, 2.6, 14, 4.5, 0, 0, 44)],
      st: (lt, t) => ({ dia: 'star', fp: [4.5, 0, 0], dur: 4.8, miss: at('n76') + 0.4, lab: labs(t, [[wordOf('n75', 'nearest') - 0.2, end('n76')], [at('n75') + 1.0, at('n76')], [at('n76') + 0.6, end('n76') + 0.3]]) }) },
    { t: at('n77') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('planets', 0, 0, 26, 44, 0, 0, 0, 40), KW('planets', 7.2, 0, 34, 56, 0, 0, 0, 44)],
      st: (lt, t) => ({ dia: 'planets', fp: [0, 0, 0], go: wordOf('n77', 'out') + 1.9 }) },
    // the good news: noon again, the Sun is fine
    { t: at('n78') - 0.25, set: 'C', sky: 'day', join: 'white', keys: [K(0, 3.6, 1.6, 6.6, 1.5, 1.6, 2, 38), K(5.3, 3.0, 1.55, 5.6, 1.5, 1.6, 2, 34)],
      st: (lt) => ({ ct: 3 + lt, ...NOON() }),
      host: (lt, t) => cityHost(lt, t, { yaw: 0.35, expr: lt < 1.2 ? 'smile' : 'proud', camLook: true, arms: armsAt(lt, [[0, 'remote'], [1.8, 'openL'], [3.4, 'remote']]) }) },
    { t: at('n79') - 0.25, set: 'W', sky: 'space', join: 'white', keys: [KW('fuel', 0, 1, 0.5, 15, 1, 0, 0, 44), KW('fuel', 3.3, 2, 0.4, 13.5, 1.5, 0, 0, 44)],
      st: (lt, t) => ({ dia: 'fuel', fp: [-2, 0, 0], lab: labs(t, [[at('n79') + 0.3, end('n79') + 0.3], [wordOf('n79', 'five') - 0.1, end('n79') + 0.3]]) }) },
    // the beach at noon: you face the Sun, eyes closed; then the question
    { t: at('n80') - 0.25, set: 'BE', sky: 'day', join: 'whip', dir: 0, keys: [K(0, 2.6, 1.1, 2.4, 0, 1.55, 0, 40), K(5.1, 2.05, 1.35, 1.75, 0, 1.6, 0, 36)],
      host: (lt, t) => ({ hip: v3(0, 0, 0), floor: gyB(0, 0), yaw: 0.9, expr: 'smile', look: v3(0, 1.6, 0).addScaledVector(SUND, 40), arms: A.pocket, noRemote: true, noGest: true, talk: 0, eyesShut: 1 }) },
    { t: at('n81') - 0.25, set: 'BE', sky: 'day', join: 'whip', dir: 0, keys: [K(0, 1.9, 1.55, 1.75, 0, 1.55, 0, 34), K(LP - at('n81') + 0.25, 1.7, 1.55, 1.55, 0, 1.57, 0, 32)],
      host: (lt, t) => ({ hip: v3(0, 0, 0), floor: gyB(0, 0), yaw: 0.85, expr: lt < 3.4 ? 'excited' : 'sly', camLook: true, arms: armsAt(t, [[0, 'remote'], [at('n81') + 0.4, 'openL'], [wordOf('n81', 'tell') - 0.2, 'pointDown'], [end('n81') + 0.2, 'remoteHi'], [TP[8] - 0.3, 'flip']]), noGest: t > wordOf('n81', 'tell') - 0.2 }) },
    // ---------------------------------------------------------------- ⏪ TODAY: back to the crossing at noon (the loop)
    { t: LP, set: 'C', sky: 'day', join: 'whip', dir: Math.PI, ch: '⏪ TODAY', loop: true, keys: [K(LP - DUR, 6.5, 2.6, 13, 1.5, 1.6, 2, 46), K(-4.2, 4.3, 1.75, 10.6, 1.4, 1.6, 2, 42), K(-1.8, 3.7, 1.5, 9.4, 1.4, 1.7, 2.15, 40), ...F1],
      st: (lt, t) => ({ ct: 8 + (t - DUR), ...NOON() }), host: (lt, t) => openHost(t - DUR, t) },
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
    // the noon Sun: sunK blends the whole look from noon to no-Sun (the sky goes black, the stars come out)
    const sunK = st.sunK;
    if (sunK !== undefined && sky === 'day') { const D0 = LOOK.dark, Ld = LOOK.day, k = sunK;
      key.color.set(D0[0]).lerp(new THREE.Color(Ld[0]), k); key.intensity = lerp(D0[1], Ld[1], k);
      hemi.color.set(D0[2]).lerp(new THREE.Color(Ld[2]), k); hemi.groundColor.set(D0[3]).lerp(new THREE.Color(Ld[3]), k); hemi.intensity = lerp(D0[4], Ld[4], k);
      scene.environmentIntensity = lerp(D0[5], Ld[5], k); scene.backgroundIntensity = 0.55 * k * k;
      if (scene.fog) scene.fog.color.set(D0[8][0]).lerp(new THREE.Color(Ld[8][0]), k);
      sd.lerp(SUNDIR.dark, 1 - k); }
    const disc = sky === 'day' ? (sunK ?? 1) : 0;
    sunDisc.visible = sunGlare.visible = disc > 0.004;
    if (sunDisc.visible) { const p = O[s.set].clone().addScaledVector(SUND, 1500); sunDisc.position.copy(p); sunDisc.scale.setScalar(9); sunDisc.material.opacity = disc; sunGlare.position.copy(p); sunGlare.scale.setScalar(240); sunGlare.material.opacity = 0.9 * disc; }
    // stars: faint while the Moon is up, many more once it is gone
    const sa = st.stars ?? (['dark', 'frozen'].includes(sky) ? 1 : 0); stars.visible = sa > 0.004; stars.position.copy(O[s.set]); for (const [m, k] of starMats) m.opacity = sa * k;
    // Jupiter and Saturn (the +1 hour beach)
    const pa = st.planets ?? 0; for (const P of PLAN) { P.s.visible = P.m.visible = pa > 0.004; if (pa > 0.004) { const p = O[s.set].clone().addScaledVector(P.d, 1500); P.m.position.copy(p); P.m.scale.setScalar(P.r * 0.5); P.m.material.opacity = pa; P.s.position.copy(p); P.s.scale.setScalar(P.r * 9); P.s.material.opacity = pa; } }
    const cl = camera.position.clone().add(camera.getWorldDirection(v3()).multiplyScalar(Math.min(30, camera.position.distanceTo(camRaw(t).look))));
    const small = ['C', 'K', 'BE', 'FI', 'FR', 'MI', 'SH', 'SO'].includes(s.set);
    const ext = small ? 16 : 80;
    key.position.copy(cl).addScaledVector(sd.normalize(), ext * 3); key.target.position.copy(cl); key.target.updateMatrixWorld();
    Object.assign(key.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 0.5, far: ext * 7 }); key.shadow.camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    st.cam = camera.position.clone().sub(O[s.set]);
    st.sunDir = sunHaze;
    const r = SET[s.set].update(t, st) || { focus: [], actors: [] };
    if (r.light !== undefined) { key.intensity *= r.light; hemi.intensity *= r.light; }
    // the space set: no Sun (only a faint rim of starlight), the Moon beside Earth, the ice shell
    if (s.set === 'E') { key.intensity *= lerp(1, 0.07, st.dark ?? 1); eMoon.visible = !!st.eMoon; const ic = st.ice ?? 0; iceShell.visible = ic > 0.01; iceShell.material.opacity = 0.92 * ic; if (st.focus === 'moon') r.focus = [['the Moon', eMoon.getWorldPosition(v3())]]; }
    if (st.planets) r.labels = (r.labels || []).concat(PLAN.map((P, i) => [P.n, P.m.position.clone(), st.planetLab !== undefined ? pop(t, st.planetLab + i * 0.6, 0.3) : 0, 0, -90]));
    LBL = (r.labels || []).filter((l) => l[2] > 0.01).map(([txt, p, a, dx, dy]) => { const q = p.clone().project(camera); return [txt, q.x, q.y, q.z, a, dx, dy]; });
    // the host
    const actors = [...(r.actors || [])];
    const focus = [...(r.focus || [])];
    // the dressing that comes and goes: fire barrels, the puddle, the turbines, people
    BARREL.forEach((b) => { b.visible = s.set === 'C' && !!st.barrels; if (b.visible) b.userData.update(t, 1); });
    puddle.visible = s.set === 'C' && st.puddle !== undefined; if (puddle.visible) pudI.material.opacity = 0.9 * st.puddle;
    if (s.set === 'FI') TURB.forEach((tb, i) => tb.userData.spin((st.turbA ?? 0) + i * 1.3));
    for (const P of PEOPLE) { const on = st.people === P.set && s.set === P.set; P.H.root.visible = on; if (!on) continue; P.place(t, { hip: v3(P.x, 0, P.z), yaw: P.yaw, floor: 0, arms: A[P.arms], expr: 'neutral', energy: 0.8 }); P.H.root.updateMatrixWorld(true); actors.push([`person ${P.H.seed}`, P.H.root, {}]); }
    if (s.set === 'FR') setCityAge(0.2, 0, 1);   // the far frozen city: every window dark
    if (st.skyFocus) focus.push(['the Sun', SUNLOOK.clone().add(O[s.set])]);
    if (s.set === 'FI' && st.focus === 'turbines') focus.splice(0, focus.length, ['the turbines', TURB[1].localToWorld(v3(0, 30, 0))]);
    if (st.lookFocus) focus.push(['the crowd', camRaw(t).look]);   // the tilt down from the black sky to the crowd
    const H = s.host ? s.host(lt, t) : null;
    phone.visible = false; coat.visible = false; remote.visible = false; breath.visible = false;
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
      placeH(t, { hip, yaw, pitch: avg((h) => h.pitch || 0), floor: floorY, expr, look, nod: avg((h) => h.nod || 0), arms, lean: avg((h) => h.lean || 0), talk, turn: avg((h) => h.turn || 0) + headFollow, tilt: avg((h) => h.tilt || 0), walk: H.walk || 0, phase: H.phase || 0, blink: H.eyesShut || 0 });
      remote.userData.press(pressK(t));
      if (H.breath) { breath.visible = true; host.root.updateMatrixWorld(true); const hp = host.head.getWorldPosition(v3()), fwd = v3(Math.sin(yaw), 0, Math.cos(yaw)), ph = (t * 0.32) % 1; breath.position.copy(hp).addScaledVector(fwd, 0.2 + ph * 0.35).add(v3(0, -0.07 + ph * 0.12, 0)); breath.scale.setScalar(0.12 + ph * 0.45); breath.material.opacity = 0.55 * Math.sin(ph * Math.PI) ** 1.5; }
      actors.push(['you', host.root, { air: !!H.air }]);
      host.root.updateMatrixWorld(true);
      if (!H.noFocus) focus.unshift(['you', host.head.getWorldPosition(v3()), host.root]);
    }
    for (const f of focus) if (f.length < 3) f[2] = SET[s.set].g;
    const fd = focus.length ? camera.position.distanceTo(focus[0][1]) : 10;
    return { subjects: [], focus: focus.slice(0, 1), focusDist: fd, actors };
  }

  // props are placed once the camera path is known, so no prop ever sits where the camera flies
  { const pts = []; for (const s of SH) if (s.set === 'C') for (let i = 0; i < s.keys.length; i++) { const a = s.keys[i][1], b = (s.keys[i + 1] || s.keys[i])[1]; const n = Math.ceil(a.distanceTo(b) / 0.5) + 1; for (let j = 0; j <= n; j++) { const p = a.clone().lerp(b, j / n); if (p.y < 6) pts.push([p.x, p.z, 1.2]); } }
    for (const [x, z] of [[-3.2, 5.2], [4.6, -4.2], [-6.0, -5.8], [-1.95, 5.75], [2.55, 3.15]]) pts.push([x, z, 1.6]);
    for (const [x, z] of [[-2.7, 5.3]]) pts.push([x, z, 0.9]);   // a crowd walking line (a prop sat in it)
    SET.C.dressUp(pts); }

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
  // fact pills: every number is a real, sourced figure; estimates say so
  const TAGS = [
    [wordOf('n7', 'sunlight') - 0.1, end('n7') + 0.2, '~8 MIN 20 S', 'fact', { sub: 'SUNLIGHT\'S TRIP TO EARTH' }],
    [wordOf('n8', 'thousands') - 0.2, end('n8'), 'THOUSANDS OF YEARS', 'fact', { sub: 'ESTIMATES VARY A LOT' }],
    [wordOf('n12', 'ninetynine') - 0.2, end('n12') + 0.2, '99.8%', 'fact', { sub: 'OF THE SOLAR SYSTEM\'S MASS' }],
    [wordOf('n17', 'good') - 0.1, end('n17'), 'THE MOON STAYS WITH US', 'ok'],
    [wordOf('n19', 'voyager') - 0.2, end('n19') + 0.2, 'EARTH ~30 KM/S > VOYAGER 1 ~17 KM/S', 'fact'],
    [wordOf('n21', 'eclipse') - 0.1, wordOf('n21', 'thats') - 0.4, 'SEEN IN REAL ECLIPSES', 'fact'],
    [wordOf('n23', 'moonlight') - 0.1, end('n23') + 0.2, 'MOONLIGHT = REFLECTED SUNLIGHT', 'fact'],
    [wordOf('n27', 'zero') - 0.2, end('n27') + 0.2, '0 WATTS', 'bad'],
    [wordOf('n28', 'satellites') - 0.1, wordOf('n28', 'your') - 0.4, 'GPS STILL WORKS', 'ok', { sub: 'SATELLITES CIRCLE EARTH' }],
    [wordOf('n29', 'fortyfive') - 0.4, end('n29') + 0.2, '~16 SUNRISES A DAY → 0', 'bad', { sub: 'ONE ORBIT ≈ 90 MIN' }],
    [wordOf('n30', 'now') - 0.2, end('n30') + 0.1, 'FOR NOW', 'bad'],
    [wordOf('n32', 'twentyfour') - 0.2, end('n32') + 0.2, '24 HOURS OF NIGHT', 'bad'],
    [wordOf('n41', 'decades') - 0.3, end('n41') + 0.1, 'SOME TREES: MAYBE DECADES', 'fact', { sub: 'ONE ESTIMATE' }],
    [wordOf('n43', 'eighteen') - 0.2, end('n43') + 0.2, 'BELOW −18°C', 'bad', { sub: 'ONE ESTIMATE, AFTER ~1 WEEK' }],
    [at('n44') + 0.3, end('n44'), 'A FREEZER: −18°C', 'fact'],
    [wordOf('n45', 'barely') - 0.1, wordOf('n45', 'with') - 0.3, 'BARELY ANY SNOW', 'bad'],
    [wordOf('n46', 'farms') - 0.2, end('n46') + 0.2, 'NO NEW CROPS', 'bad'],
    [wordOf('n48', 'myth') - 0.1, end('n48') + 0.2, 'MYTH', 'bad', { sub: 'WE DON\'T RUN OUT OF AIR' }],
    [wordOf('n49', 'cold') - 0.1, end('n49') + 0.2, 'COLD ✔  HUNGRY ✔  CHOKING ✘', 'fact'],
    [wordOf('n53', 'power') - 0.1, end('n53') + 0.2, 'GRIDS AT THE LIMIT', 'bad'],
    [wordOf('n55', 'sixty') - 0.3, end('n55') + 0.2, 'ROCK ~60°C', 'fact', { sub: '~4 KM DOWN, THE DEEPEST MINES' }],
    [wordOf('n56', 'cosiest') - 0.2, end('n56') + 0.2, 'THE COSIEST PLACE ON EARTH', 'ok'],
    [wordOf('n57', 'food') - 0.2, end('n57') + 0.2, 'THE PROBLEM: FOOD', 'bad'],
    [wordOf('n59', 'seventythree') - 0.2, end('n59') + 0.2, 'ABOUT −73°C', 'bad', { sub: 'ONE ESTIMATE, AFTER ~1 YEAR' }],
    [wordOf('n62', 'sealed') - 0.2, end('n62') + 0.2, 'SEALED + HEATED', 'ok'],
    [wordOf('n64', 'thousands') - 0.2, end('n64') + 0.2, 'THOUSANDS OF YEARS, AT LEAST', 'fact', { sub: 'SCIENTISTS THINK' }],
    [wordOf('n69', 'snow') - 0.2, end('n69') + 0.2, 'AIR SNOW', 'fact', { sub: 'FROZEN OXYGEN + NITROGEN' }],
    [wordOf('n70', 'no') - 0.1, end('n70') + 0.2, 'NO WEATHER. EVER.', 'bad'],
    [wordOf('n72', 'rogue') - 0.2, end('n72') + 0.2, 'A ROGUE PLANET', 'fact'],
    [wordOf('n73', 'billions') - 0.2, end('n73') + 0.2, 'MAYBE BILLIONS', 'fact', { sub: 'IN OUR GALAXY ALONE' }],
    [wordOf('n76', 'empty') - 0.3, end('n76') + 0.2, 'SPACE IS MOSTLY EMPTY', 'fact'],
    [wordOf('n78', 'cant') - 0.1, end('n78') + 0.2, 'IT CAN\'T HAPPEN', 'ok', { sub: 'NOTHING CAN MAKE THE SUN VANISH' }],
    [wordOf('n80', 'eight') - 0.2, end('n80') + 0.2, 'IT LEFT THE SUN ~8 MIN AGO', 'fact'],
  ];
  const CH = SH.filter((s) => s.ch).map((s) => [s.t, s.ch]);
  const REW = TP.map((tp) => { const sh = SH.find((x) => x.t >= tp - 0.01 && x.ch); return !!(sh && sh.ch.startsWith('⏪')); });
  const FLASH = [[at('n2'), at('n3') - 0.3, '+1 WEEK'], [at('n3'), at('n4') - 0.3, '+1 MILLION YEARS'], [at('n4') + 0.2, at('n5') - 0.3, '+1 MILLION YEARS']];
  function overlay(g, t, W, H) {
    // the chapter counter (top left, like a player's on-screen display); during the cold-open glimpses it shows the jump.
    // Frame 1 carries no text: the counter fades in after 0.6 s and fades out before the loop seam.
    let ch = '12:00 NOON'; for (const [t0, c] of CH) if (t >= t0) ch = c;
    if (t >= at('n78') - 0.25 && t < LP) ch = 'TODAY · REAL LIFE';   // back to reality before the final rewind
    let glimpse = null; for (const [t0, t1, c] of FLASH) if (t >= t0 - 0.25 && t < t1) glimpse = c;
    const edge = ease(t, 0.6, 1.2) * (1 - ease(t, DUR - 1.2, DUR - 0.6));
    if (ch && !glimpse && edge > 0.01) {
      const sinceCh = Math.min(...CH.map(([t0]) => (t >= t0 ? t - t0 : 99)).concat([t]));
      const s = sinceCh < 0.4 ? pop(sinceCh, 0, 0.3) : 1;
      g.save(); g.globalAlpha = 0.95 * edge; g.translate(70, 70); g.scale(s, s); g.font = FONT(46, 800); g.textBaseline = 'top'; g.textAlign = 'left';
      const txt = ch.startsWith('⏪') || ch === '12:00 NOON' || ch.startsWith('TODAY') ? ch : '⏩ ' + ch; const tw = g.measureText(txt).width;
      rr(g, -18, -12, tw + 36, 70, 14); g.fillStyle = 'rgba(8,10,14,0.55)'; g.fill(); g.fillStyle = '#ffffff'; g.fillText(txt, 0, 0); g.restore();
    }
    if (glimpse) { const [t0, t1] = FLASH.find((f) => f[2] === glimpse && t >= f[0] - 0.25 && t < f[1]); g.save(); g.globalAlpha = 0.95 * pop(t, t0 - 0.25, 0.3) * (1 - smooth(ramp(t, t1 - 0.2, t1))); g.translate(70, 70); g.font = FONT(46, 800); g.textBaseline = 'top'; const txt = '⏩ ' + glimpse; const tw = g.measureText(txt).width; rr(g, -18, -12, tw + 36, 70, 14); g.fillStyle = 'rgba(8,10,14,0.55)'; g.fill(); g.fillStyle = '#ffd400'; g.fillText(txt, 0, 0); g.restore(); }
    // the big ⏩ on each press (⏪ on the rewinds)
    for (let i = 0; i < TP.length; i++) { const u = t - TP[i], END = 2.95; if (u < -0.05 || u > END) continue; const s = pop(u, -0.05, 0.18) * (1 - smooth(ramp(u, END - 0.3, END))); const sc = lerp(1.15, 0.62, smooth(ramp(u, 0.15, 0.7))) * (1 + 0.06 * Math.sin(u * 9) * smooth(ramp(u, 0.6, 0.9))); g.save(); g.globalAlpha = 0.9 * s; g.translate(W / 2, H * lerp(0.42, 0.36, smooth(ramp(u, 0.15, 0.7)))); g.scale(sc, sc); g.font = FONT(220); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 30; g.fillStyle = '#ffffff'; g.fillText(REW[i] ? '⏪' : '⏩', 0, 0); g.restore(); }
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
    { const t0 = wordOf('n50', 'volcano') - 0.1, t1 = end('n50') + 0.2; if (t > t0 && t < t1 + 0.2) pill(g, W * 0.72, H * 0.3, 'VOLCANO, DEEP SEA OR BUNKER? 👇', 'bad', pop(t, t0) * (1 - smooth(ramp(t, t1, t1 + 0.2))), { px: 44 }); }
  }

  scene.updateMatrixWorld(true);
  return {
    scene, camRaw, update, overlay,
    exposure: (t) => { const s = shotAt(t); const k = s.sky || SET[s.set].sky; const st = typeof s.st === 'function' ? s.st(t - s.t, t) : (s.st || {}); let e0 = LOOK[k] ? LOOK[k][6] : 1; if (st.sunK !== undefined && k === 'day') e0 = lerp(LOOK.dark[6], LOOK.day[6], st.sunK); const e = typeof s.expo === 'function' ? s.expo(t - s.t, t) : 1; return e0 * (s.ex || 1) * e; },
    bloom: (t) => { const s = shotAt(t); const k = s.sky || SET[s.set].sky; return ['night', 'dark', 'frozen', 'space', 'void'].includes(k) ? [0.8, 0.6, 0.5] : [1.2, 0.25, 0.5]; },
    post: (t) => { const s = shotAt(t); return { thermal: 0, warp: 0, glare: 0, sat: 1.04, aperture: s.ap ?? (s.set === 'E' || s.set === 'W' ? 0.0002 : 0.0005) }; },
    vignette: 0.18,
    title: null,
    cta: { lines: ['SUN, MOON OR EVERY HUMAN?', 'TELL ME 👇'], t0: wordOf('n81', 'tell') - 0.1, t1: TP[8] - 0.2, y: 250 },
    hilite: new Set(['SUN', 'NOON', 'DISAPPEARED', 'FREEZER', 'SNOW', 'DARK', 'ALONE', 'FAST-FORWARD', 'EIGHT', 'MINUTES', 'NOBODY', 'THOUSANDS', 'LAST', 'SUNLIGHT', 'BLACK', 'STARS', 'NINETY-NINE', 'PERCENT', 'GRAVITY', 'STRAIGHT', 'THIRTY', 'MOON', 'VOYAGER', 'ECLIPSE', 'JUPITER', 'SATURN', 'GHOSTS', 'ZERO', 'SATELLITES', 'PHONE', 'NOTHING', 'LIGHTS', 'TWENTY-FOUR', 'HEAT', 'BATH', 'FOG', 'FREEZE', 'WIND', 'ENGINE', 'FOOD', 'SUGAR', 'WEEKS', 'DECADES', 'EIGHTEEN', 'BLIZZARD', 'CLOUDS', 'PLANKTON', 'MYTH', 'AIR', 'OXYGEN', 'VOLCANO', 'BUNKER', 'COMMENTS', 'SURVIVE', 'BURNING', 'DOWN', 'SIXTY', 'AIR-CONDITIONING', 'COSIEST', 'SUBMARINES', 'SEVENTY-THREE', 'ICELAND', 'SHELTERS', 'ICE', 'BLANKET', 'LIQUID', 'MICROBES', 'VENTS', 'MILLION', 'FROZEN', 'SILENT', 'ROGUE', 'BILLIONS', 'FORTY-TWO', 'NEAREST', 'ALIEN', 'VANISH', 'FIVE', 'BILLION', 'LOSE', 'REWIND', 'TODAY']),
    debug: { SH, TP, LP, TB },
  };
}
