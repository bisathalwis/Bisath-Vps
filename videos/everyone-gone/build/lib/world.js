// "What If Every Human Disappeared Tomorrow?" — the channel's first long video (16:9, 8:02.6, the user's own voice).
// You (the host, look unchanged) are the last person on Earth with a remote that fast-forwards time. Everything is a pure
// function of t. Places (lib/eg/sets.js) are joined only inside a whip smear, a white flash or a dark dip (no hard cuts).
// The voice timing comes from events.json; every shot below is anchored to a line (at('n12')) or a word.
// The video loops: the last shot rewinds the city to frame 1 (t >= LP uses ht = t - DUR).
import * as THREE from 'three';
import { v3, lerp, smooth, ramp, clamp, mesh, canvasTex } from './core.js';
import { makeHuman, EXPR, EXPR_DEF, PRESETS } from './human.js';
import { physSky, envFromSky } from './realworld.js';
import { PH } from './ph.js';
import { idle, saccade, armsJitter } from './alive.js';
import { buildSets } from './eg/sets.js';
import { makeRemote } from './eg/props.js';
import { makePlasticBottle } from './eg/props2.js';
import { buildExplain, DX } from './eg/explain.js';
import { hillHeight } from './real.js';

export const JOINS = [];
export const BEATS = [];
const D2R = Math.PI / 180;
const pop = (t, t0, d = 0.25) => { const u = clamp((t - t0) / d, 0, 1); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.35 * (1 - u) + (smooth(u) - 1); };
const K = (dt, px, py, pz, lx, ly, lz, fov = 45, roll = 0) => [dt, v3(px, py, pz), v3(lx, ly, lz), fov, roll];

export function buildWorld(renderer, EVENTS, LINES) {
  const DUR = EVENTS.scene_end, VO = EVENTS.vo;
  const at = (k, f = 0) => VO[k] + f * LINES[k].duration;
  const end = (k) => VO[k] + LINES[k].duration;
  const word = (k, i) => { const w = LINES[k].words; const j = i < 0 ? w.length + i : i; return VO[k] + w[j][1]; };
  const wordOf = (k, w) => { const L = LINES[k].words; const j = L.findIndex((x) => String(x[0]).toLowerCase().replace(/[^a-z]/g, '') === w); return VO[k] + L[Math.max(0, j)][1]; };
  const scene = new THREE.Scene();
  const SETK = ['C', 'P', 'R', 'D', 'N', 'Q', 'E', 'U', 'K', 'T', 'Y', 'B', 'L', 'I', 'F', 'S', 'G', 'M', 'Z', 'H', 'V', 'X', 'W'];
  const O = {}; SETK.forEach((k, i) => { O[k] = v3((i % 6) * 6000 - 15000, 0, Math.floor(i / 6) * 6000 - 9000); });
  O.C = v3(0, 0, 0);

  // ---------------------------------------------------------------- the host (look unchanged) + a remote + a bottle
  const host = makeHuman(PRESETS.host, 7); scene.add(host.root); host.root.rotation.order = 'YXZ';
  { const blob = host.root.children.find((c) => c.isMesh && c.material && c.material.depthWrite === false); if (blob) blob.visible = false; }
  const remote = makeRemote(); host.arms.R.hand.root.add(remote); remote.position.set(0, -0.085, 0.02); remote.rotation.set(Math.PI / 2, 0, 0);
  const hbottle = makePlasticBottle(); host.arms.L.hand.root.add(hbottle); hbottle.position.set(0, -0.11, 0.03); hbottle.rotation.set(0, 0, 0);
  const TB = word('n0', -1) + 0.05;   // "...disappeared": everyone blinks out
  function makePlacer(H) {
    const SAMP = [];
    H.root.traverse((m) => { if (!m.isMesh || !m.geometry?.attributes?.position) return; const mat = Array.isArray(m.material) ? m.material[0] : m.material; if (mat && (mat.depthWrite === false || (mat.transparent && mat.opacity < 0.5))) return; if (m.parent === remote || m.parent === hbottle || m.parent?.parent === hbottle) return; const n = m.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 40)); const idx = []; for (let i = 0; i < n; i += st) idx.push(i); SAMP.push([m, idx]); });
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
    dusk: physSky({ elev: 2.5, az: 250, turbidity: 9, rayleigh: 2.4, mie: 0.008, g: 0.88 }),
    night: physSky({ elev: -6, az: 250, turbidity: 2, rayleigh: 1.2 }),
    high: physSky({ elev: 22, az: 110, turbidity: 2, rayleigh: 1.4 }),
    haze: physSky({ elev: 30, az: 150, turbidity: 8, rayleigh: 2.2 }),
    overcast: physSky({ elev: 30, az: 160, turbidity: 18, rayleigh: 3.5, mie: 0.02 }),
    dawn: physSky({ elev: 6, az: 95, turbidity: 6, rayleigh: 2.6, mie: 0.006, g: 0.85 }),
    sunset: physSky({ elev: 5, az: 255, turbidity: 7, rayleigh: 2.8, mie: 0.007, g: 0.86 }),
    forest: physSky({ elev: 45, az: 150, turbidity: 3, rayleigh: 1.8 }),
  };
  const ENV = {}; for (const k in SK) ENV[k] = envFromSky(renderer, SK[k].sky, k === 'night' ? 0x060810 : 0x3a3428);
  // CGI look: the day sky is a real sky photo (HDR); it lights and reflects in everything, and the sun follows it
  if (PH.sky_day) {
    const pm = new THREE.PMREMGenerator(renderer); ENV.day = ENV.high = pm.fromEquirectangular(PH.sky_day).texture; pm.dispose();
    const a = (0.605 - 0.5) * 2 * Math.PI, el = 49.5 * Math.PI / 180;   // the sun in the photo (u 0.605, 49.5 deg up)
    SK.day.sun = v3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el));
  }
  // look per sky: [sun colour, sun k, hemi sky, hemi ground, hemi k, env k, exposure, background (null = the sky dome), fog]
  const LOOK = {
    day: ['#fff1de', 4.4, '#cfe4ff', '#6a5a48', 0.45, 0.6, 0.95, null, ['#c6d2dc', 140, 1100]],
    dusk: ['#ffb070', 1.6, '#8aa0d0', '#4a3a30', 0.5, 0.7, 1.25],
    night: ['#9ab4ff', 0.9, '#3a4a7a', '#141018', 0.7, 0.25, 1.9, '#0a1024'],
    high: ['#fff4e8', 4.4, '#b8d0f0', '#dfe6ee', 0.45, 0.8, 0.9],   // CGI look: a shaded, glossy plane (sun from the side, soft sky fill)
    haze: ['#fff0e0', 2.6, '#d8e0e8', '#6a6050', 0.8, 0.9, 1.0, null, ['#c8d0d8', 400, 2200]],
    overcast: ['#e8ecf0', 1.3, '#c8ccd0', '#5a5a50', 1.1, 1.0, 1.15, null, ['#b8bec4', 200, 1500]],
    dawn: ['#ffc890', 2.4, '#c0c8e0', '#5a5048', 0.6, 0.8, 1.1, null, ['#d8c8c0', 300, 2500]],
    fog: ['#f0eee8', 1.2, '#c8ccd0', '#6a6a64', 1.0, 0.9, 1.15, '#b8c0c6', ['#b8c0c6', 60, 520]],
    sunset: ['#ffa060', 2.8, '#d0a890', '#6a4a30', 0.6, 0.8, 1.05],
    forest: ['#fff0d0', 2.6, '#cfe4c8', '#3a3020', 0.7, 0.8, 1.05],
    indoor: ['#fff4e4', 1.0, '#f4ece0', '#5a5048', 0.7, 0.45, 1.05, '#1a1816'],
    studio: ['#ffffff', 2.4, '#d0d4d8', '#202022', 0.6, 0.4, 1.2, '#18191b'],
    space: ['#fff8f0', 3.2, '#101828', '#000000', 0.05, 0.0, 1.1, '#000000'],
    moon: ['#ffffff', 3.6, '#101010', '#000000', 0.04, 0.0, 1.05, '#000000'],
  };
  const SKYOF = { indoor: 'day', studio: 'day', space: 'night', moon: 'night', fog: 'overcast' };
  const hemi = new THREE.HemisphereLight('#fff', '#444', 0.6); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff', 3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02; scene.add(key, key.target);
  const domes = {}; for (const k in SK) { const s = SK[k].sky; s.visible = false; scene.add(s); domes[k] = s; }
  const SUNDIR = { indoor: v3(0.4, 0.8, 0.5), studio: v3(0.6, 0.9, 0.8), space: v3(-0.6, 0.3, 0.75), moon: v3(0.5, 0.35, 0.6) };

  // the crowd keeps clear of you and of the lens's line to you (cold open: you walk +z along x 1.5 to (1.5, 2); the camera dollies (3.6, 9.6) -> (2.1, 4.9))
  const crowdBlocks = (ct, p) => {
    const hz = 2 - 1.3 * (TB + 0.25) + 1.3 * Math.max(0, Math.min(ct, TB)), k = Math.max(0, Math.min(1, ct / 6.9));
    const cx = lerp(3.6, 2.1, k), cz = lerp(9.6, 4.9, k), ax = 1.5 - cx, az = hz - cz, L2 = ax * ax + az * az;
    const u = Math.max(0, Math.min(1, ((p.x - cx) * ax + (p.z - cz) * az) / L2));
    return Math.hypot(p.x - 1.5, p.z - hz) < 1.3 || Math.hypot(p.x - (cx + ax * u), p.z - (cz + az * u)) < 0.8;
  };
  let LBL = [];   // diagram labels for this frame: [text, ndcX, ndcY, ndcZ, alpha, dx, dy]
  const SET = buildSets({ scene, O, PRE: PRESETS, makeHuman, makePlacer, TB, crowdBlocks });
  // explainer cutaways (W): one diagram per explanation, st.dia picks it; st.lab(i) gives each label's alpha
  { const g = new THREE.Group(); g.position.copy(O.W); scene.add(g); const D = buildExplain(g);
    SET.W = { g, sky: 'studio', D, update(t, st) { for (const k in D) D[k].g.visible = k === st.dia; const d = D[st.dia]; if (!d) return { focus: [], actors: [] }; g.updateMatrixWorld(true);
      const labels = (d.update(t, { ...st, t0: t - st.lt, lab: st.lab || (() => 0) }) || []).map(([txt, p, a, dx, dy]) => [txt, d.g.localToWorld(p.clone()), a, dx, dy]);
      return { focus: st.focus === 'none' ? [] : [[st.dia, d.g.localToWorld(v3(...(st.fp || [0, 0, 0])))]], actors: [], labels }; } }; }
  // extra city pieces: the re-entry streak (night sky), roof trees (age 1)
  const streak = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.05, 90, 8).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd8a0', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); streak.userData.noOcclude = true; SET.C.g.add(streak);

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

  // ================================================================ the shot list
  // { t, set, sky, join ('whip' | 'white' | 'dark' | 'cont'), dir, keys: [K(dt...)], st: {} | (lt, t) => ({}), host: (lt, t) => opts | null }
  const C = SET.C, RY = C.roofY, HS = v3(1.5, 0, 2);
  const TP = [end('n6') + 0.15, end('n19') + 1.5, end('n26') + 0.12, end('n37') + 0.15, end('n49') + 0.15, end('n61') + 0.15, end('n65') + 0.15, end('n78') + 0.15];
  const LP = TP[7] + 0.25;   // the loop shot (the rewind) starts here
  const pressK = (t) => Math.max(...TP.map((p) => Math.exp(-(((t - p) / 0.1) ** 2))));
  const cityAgeAt = (t) => (t < 151 ? 0 : t < 230 ? 0.15 : t < 307 ? 0.45 : 1);
  // the fast-forward (after each press): the world rushes forward for ~2.4 s inside the new shot
  const ff = (lt, a0, a1, d = 2.3) => lerp(a0, a1, smooth(clamp(lt / d, 0, 1)));
  const sp = (lt) => { const a = lt * 0.02 + 0.3, R = 66 - lt * 0.08; return v3(Math.cos(a) * R, 8, Math.sin(a) * R); };
  const gp = (lt) => { const a = lt * 0.01 - 0.6; return v3(Math.cos(a) * 140, 30, Math.sin(a) * 140); };
  const wolfP = (lt) => v3(-15 + 1.4 * lt * Math.sin(1.2), 0, 10 + 1.4 * lt * Math.cos(1.2));
  const packX = (lt) => 12 - 2.2 * lt;
  const top = SET.H.top;
  const roofHost = (lt, t, o = {}) => ({ set: 'C', hip: v3(-26, 0, -30), floor: RY, yaw: o.yaw ?? -2.4, expr: o.expr || 'neutral', look: o.look, arms: o.arms || A.remote, ...o });
  const KW = (d, dt, px, py, pz, lx, ly, lz, fov = 44) => K(dt, px + DX[d], py, pz, lx + DX[d], ly, lz, fov);
  const labs = (t, list) => (i) => { const w = list[i]; if (!w) return 0; return pop(t, w[0], 0.3) * (1 - smooth(ramp(t, w[1], w[1] + 0.25))); };
  const SH = [
    // ---------------------------------------------------------------- cold open
    { t: 0, set: 'C', sky: 'day', join: 'cont', keys: [K(0, 3.6, 1.55, 9.6, 1.3, 1.45, 2, 40), K(3.4, 2.9, 1.58, 7.6, 1.4, 1.52, 2, 38), K(6.9, 2.1, 1.64, 4.9, 1.5, 1.62, 2, 32)],
      st: (lt) => ({ ct: lt, age: 0 }),
      host: (lt, t) => {
        // you cross with the crowd (1.3 m/s), stop dead at the blink, look left and right, then turn to us: "except me"
        const V0 = 1.3, u = clamp((lt - TB) / 0.5, 0, 1), d = V0 * Math.min(lt, TB) + V0 * 0.25 * (1 - (1 - u) ** 2), z0 = HS.z - V0 * (TB + 0.25);
        const yaw = lt < TB + 0.3 ? 0.02 : lt < 4.75 ? lerp(0.02, -0.75, smooth(ramp(lt, TB + 0.3, 4.4))) : lt < 5.4 ? lerp(-0.75, 0.6, smooth(ramp(lt, 4.75, 5.3))) : lerp(0.6, 0.25, smooth(ramp(lt, 5.4, 5.9)));
        return { hip: v3(HS.x, 0, z0 + d), yaw, walk: lt < TB ? 1 : 1 - smooth(u), phase: d / (1.42 * host.P.height / 1.8), noRemote: true, noGest: true,
          expr: lt < TB ? 'neutral' : lt < TB + 0.9 ? 'shock' : lt < 5.5 ? 'worried' : 'nervous',
          look: lt < TB ? v3(0.5, 1.6, 8) : lt < 5.4 ? null : null, camLook: lt > 5.5, lean: lt > TB && lt < TB + 0.5 ? -0.12 * Math.sin((lt - TB) / 0.5 * Math.PI) : 0,
          arms: armsAt(lt, [[0, 'rest'], [TB, 'recoil'], [TB + 0.9, 'rest'], [5.55, 'heart'], [6.5, 'rest']]),
          turn: lt > TB + 0.2 && lt < 5.4 ? 0.55 * Math.sin((lt - TB - 0.2) * 3.2) * (1 - smooth(ramp(lt, 4.6, 5.4))) : 0, talk: lt > 5.5 ? talkAt(t) : 0 };
      } },
    { t: at('n2') - 0.25, set: 'C', sky: 'night', join: 'whip', dir: 0, keys: [K(0, -20, 37, -24, 60, 20, 60, 50), K(2.6, -19, 37.4, -23, 70, 16, 40, 48)],
      st: (lt) => ({ ct: 99, age: 0, lights: 1, cut: lerp(1, 0.2, smooth(ramp(lt, 0.4, 2.4))), tod: 'night', traffic: false, line: false }) },
    { t: at('n3') - 0.25, set: 'U', sky: 'indoor', join: 'whip', dir: 0, keys: [K(0, -1, 1.7, 3.6, 18, -0.6, -0.4, 52), K(3.1, 2.2, 1.45, 3.3, 20, -0.5, -0.6, 50)], st: (lt) => ({ level: 0.42 + 0.42 * smooth(clamp(lt / 3.0, 0, 1)), pump: 0, fx: 12 }) },
    { t: at('n4') - 0.25, set: 'V', sky: 'moon', join: 'white', keys: [K(0, 0.8, 0.6, 1.1, 0, 0, 0, 40), K(2.2, 1.4, 1.1, 2.4, 0, 0.1, -0.8, 42), K(5.9, 3.4, 2.2, 6, -1.5, 2.6, -18, 50)], st: (lt) => ({ lander: lt > 3.4 }) },   // the reveal: bootprint -> trail -> lander -> Earth in the sky
    { t: at('n5') - 0.25, set: 'C', sky: 'day', join: 'whip', dir: 0, keys: [K(0, 2.15, 1.42, 3.5, 1.65, 1.4, 2.3, 34), K(3.9, 2.15, 1.5, 4.2, 1.6, 1.42, 2.1, 35), K(6.4, 2.25, 1.62, 4.7, 1.5, 1.52, 2, 36)],
      st: () => ({ ct: 99, age: 0, traffic: false }),
      host: (lt, t) => ({ hip: HS, yaw: lerp(0.32, 0.2, smooth(ramp(lt, 0, 4))), talk: talkAt(t), lookRemote: lt < 0.9, camLook: lt >= 0.9,
        expr: lt < 0.9 ? 'worried' : lt < 3.6 ? 'sly' : lt < 4.4 ? 'deadpan' : 'excited', lean: lt > 0.9 && lt < 2.3 ? 0.08 : lt > 4.6 ? 0.05 : 0,
        nod: lt > 4.9 && lt < 5.6 ? 0.18 * Math.sin((lt - 4.9) / 0.7 * Math.PI) : 0, tilt: lt > 3.6 && lt < 4.3 ? 0.12 : 0,
        arms: armsAt(lt, [[0, 'remote'], [0.85, 'show'], [2.45, 'one'], [3.55, 'shrugR'], [4.35, 'remote'], [4.9, 'remoteHi']]) }) },
    // ---------------------------------------------------------------- +1 hour
    { t: TP[0] + 0.25, set: 'C', sky: 'day', join: 'whip', dir: 0, ch: '+1 HOUR', keys: [K(0, 15, 2.6, 16, 6, 2.2, 6, 46), K(3.0, 13, 2.2, 15, 4, 1.8, 4, 44), K(4.7, 12.4, 2.0, 14.5, 3, 1.6, 3, 43)],
      // +1 hour (user, 15 Dec 2026: "something must happen"): a stray dog trots across, pigeons lift off ahead of it,
      // and a driverless car still in gear creeps down the road, bumps the kerb and sits there with its hazards flashing
      st: (lt) => { const u = smooth(clamp(lt / 3.6, 0, 1)), bump = lt > 3.6 ? Math.exp(-(lt - 3.6) * 6) * Math.sin((lt - 3.6) * 30) : 0;
        return { ct: 99, age: 0, ff: 1 - smooth(ramp(lt, 1.9, 2.6)), traffic: false, line: false,
          roller: { x: lerp(-20, -6.5, u), z: lerp(3.5, 5.9, smooth(ramp(lt, 1.2, 3.6))), yaw: -0.22 * Math.sin(Math.PI * smooth(ramp(lt, 1.2, 3.6))), pitch: 0.02 * bump, hazard: lt > 3.4 },
          pack: [{ x: 0.5 + 1.9 * lt, z: 9.6, yaw: Math.PI / 2, walk: 1, phase: (1.9 * lt) / 0.9, tailWag: 0.6 }],
          pigeons: [[6.2, 9.0], [6.9, 9.9], [5.6, 10.3]].map(([px, pz], i) => { const f = lt - 2.3 - i * 0.12; return { x: px + Math.max(0, f) * 2.2, y: Math.max(0, f) * 2.6, z: pz - Math.max(0, f) * 1.2, yaw: f > 0 ? 1.4 : 0.6 + i, flap: f > 0 ? 1 : 0, peck: f > 0 ? 0 : 1 }; }) }; } },
    { t: at('n8') - 0.25, set: 'P', sky: 'high', join: 'white', keys: [K(0, 34, 7, 25, 0, 0, 2, 40), K(4.0, 26, 5, 34, 0, -1, 18, 40), K(8.4, 30, -2, 58, 0, -9, 33, 42)], st: { bankAt: 5.2 } },
    { t: at('n9') - 0.25, set: 'C', sky: 'day', join: 'whip', dir: 0, keys: [K(0, 14, 1.3, 0.3, 40, 1.0, 0, 44), K(4.4, 36, 1.4, 0.2, 70, 1.1, 0.5, 44), K(8.6, 58, 6.5, 0.2, 100, 5, 0, 46)], st: () => ({ ct: 99, age: 0, traffic: false }) },
    { t: at('n10') - 0.25, set: 'R', sky: 'indoor', join: 'white', keys: [K(0, 5, 2.4, 6.5, 0, 2.0, -3.9, 44), K(5, 3, 2.2, 4.5, 0, 2.1, -3.9, 42), K(10.9, 1.2, 2.1, 1.9, 0, 2.2, -3.9, 40)], st: (lt, t) => ({ trip: smooth(ramp(t, at('n11') + 1.5, at('n11') + 6)) }) },
    { t: at('n12') - 0.25, set: 'C', sky: 'dusk', join: 'whip', dir: 0, keys: [K(0, -19, 37.2, -23, 80, 14, -6, 50), K(3.2, -18.5, 37.4, -22.4, 80, 12, 20, 48)], st: (lt) => ({ ct: 99, age: 0, lights: 1, cut: lerp(1, 0, smooth(ramp(lt, 0.6, 2.9))), tod: 'night', traffic: false, line: false }) },
    { t: at('n13') - 0.25, set: 'D', sky: 'day', join: 'white', keys: [K(0, 34, 0, 130, 0, 12, 6, 46), K(2.2, 29, 3, 119, 0, 12.6, 6, 45)] },
    { t: wordOf('n13', 'dams') - 0.3, set: 'W', sky: 'studio', join: 'white', keys: [KW('dam', 0, 1.5, 2.6, 19.5, 2.5, 1.2, -1), KW('dam', 4.5, 3.4, 1.6, 16.5, 3.2, 0.6, -1)],
      st: (lt, t) => ({ dia: 'dam', fp: [3, 0, 0], lab: labs(t, [[wordOf('n13', 'spinning'), end('n13') + 0.2], [wordOf('n13', 'turbines'), end('n13') + 0.2], [wordOf('n13', 'days'), end('n13') + 0.2]]) }) },
    { t: at('n14') - 0.25, set: 'N', sky: 'haze', join: 'whip', dir: 0, keys: [K(0, -60, 30, 300, -30, 70, -40, 44), K(2.6, -44, 27.6, 280, -26, 66, -44, 43)], st: { steam: 1 } },
    { t: wordOf('n14', 'theyre') - 0.3, set: 'W', sky: 'studio', join: 'white', keys: [KW('reactor', 0, 1.2, 1.2, 13.5, 0, 0.6, -0.6, 48), KW('reactor', 4.1, 0.4, -0.2, 10.5, 0, -0.4, -0.6, 46)],
      st: (lt, t) => ({ dia: 'reactor', fp: [0, -1, -0.5], drop: wordOf('n14', 'automatically'), lab: labs(t, [[wordOf('n14', 'theyre') + 0.3, end('n14') + 0.3], [wordOf('n14', 'shut'), end('n14') + 0.3], [wordOf('n14', 'automatically') + 0.6, end('n14') + 0.3]]) }) },
    { t: at('n15') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('pool', 0, -2.5, 1.2, 21, -2.5, -0.6, -2, 44), KW('pool', 6.5, -3.5, 0.6, 18.5, -3.2, -0.8, -2, 44), KW('pool', 11.0, 2.5, 0.8, 19.5, 2.0, -0.8, -2, 44), KW('pool', 17.9, 0.5, 0.6, 16.5, 0.4, -1.4, -2, 44)],
      st: (lt, t) => ({ dia: 'pool', fp: [0, -2, -2], drain0: wordOf('n15', 'run'), stop: at('n16') + 0.15, boil: wordOf('n16', 'boil'),
        lab: labs(t, [[wordOf('n15', 'fuel'), wordOf('n15', 'those')], [wordOf('n15', 'kept'), at('n16') - 0.1], [wordOf('n15', 'backup'), at('n16') + 0.1], [at('n16') + 0.35, wordOf('n16', 'slowly')], [wordOf('n16', 'boil') + 0.2, end('n16')]]) }) },
    { t: at('n17') - 0.25, set: 'E', sky: 'space', join: 'white', keys: [K(0, 30, 40, 330, 0, 0, 0, 44), K(10.6, 40, 70, 640, 0, 0, 0, 44)], st: { rings: 1 } },
    { t: at('n19') - 0.25, set: 'E', sky: 'space', join: 'white', keys: [K(0, 0, 60, 9220, 0, 0, 9000, 44), K(5.4, 0, 80, 9260, 0, 0, 9000, 46)], st: (lt) => ({ bubble: lerp(12, 100, smooth(lt / 5)), focus: 'bubble' }) },
    { t: end('n19') + 0.15, set: 'C', sky: 'night', join: 'dark', keys: [K(0, -22.4, RY + 1.25, -26.6, -26, RY + 1.6, -30, 36), K(1.6, -22.8, RY + 1.3, -27.0, -26, RY + 1.6, -30, 34)], st: () => ({ ct: 99, age: 0, lights: 1, cut: 0, tod: 'night', traffic: false, line: false }),
      host: (lt, t) => roofHost(lt, t, { look: t < TP[1] - 0.6 ? v3(-60, RY + 40, -70) : null, expr: t < TP[1] - 0.6 ? 'worried' : 'sly', arms: armsAt(lt, [[0, 'remote'], [0.9, 'remoteHi']]), camLook: t > TP[1] - 0.6 }) },
    // ---------------------------------------------------------------- +2 days
    { t: TP[1] + 0.25, set: 'C', sky: 'day', join: 'whip', dir: 0, ch: '+2 DAYS', keys: [K(0, 3, 1.8, 26, 0, 2, 0, 44), K(2.0, 2, 1.6, 21, 0, 1.6, 0, 42)], st: (lt) => ({ ct: 99, age: 0, ff: 1 - smooth(ramp(lt, 0.2, 0.9)), traffic: false }) },
    { t: at('n21') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('subway', 0, 0, 1.2, 25, 0, 0.4, -2, 46), KW('subway', 6.6, 0.8, -1.2, 19, 0.8, -2.4, -2, 46), KW('subway', 13.6, 1.0, -2.6, 15.5, 0.8, -3.8, -2, 46)],
      st: (lt, t) => ({ dia: 'subway', fp: [0, -4, -2], wt: wordOf('n21', 'water'), leak: wordOf('n21', 'leaks'), sunny: wordOf('n21', 'even'), off: wordOf('n23', 'power') - 0.1, flood0: wordOf('n23', 'pumps') - 0.1, flood1: wordOf('n23', 'experts') + 0.1,
        lab: labs(t, [[wordOf('n21', 'water'), end('n21')], [wordOf('n21', 'leaks'), end('n21') + 0.2], [wordOf('n22', 'pumps'), at('n23')], [wordOf('n23', 'power'), wordOf('n23', 'experts')]]) }) },
    { t: wordOf('n23', 'experts') + 0.1, set: 'U', sky: 'indoor', join: 'white', keys: [K(0, -8, 1.8, 5.6, -20, -0.6, 0, 46), K(2.6, -5, 1.6, 5.6, -18, -0.5, 0, 46)],
      st: (lt, t) => ({ pump: 0, level: 0.25 + 0.75 * smooth(ramp(t, wordOf('n23', 'experts'), end('n23') + 0.1)), fx: -14 }) },
    { t: at('n24') - 0.25, set: 'K', sky: 'indoor', join: 'whip', dir: 0, keys: [K(0, 0.8, 1.6, 1.4, -1.6, 1.05, -1.7, 40), K(2.2, 0.6, 1.6, 1.25, -1.6, 1.15, -1.6, 39)],
      host: (lt) => ({ hip: v3(-1.6, 0, -1.1), yaw: Math.PI, expr: lt < 1.0 ? 'neutral' : 'annoyed', arms: armsAt(lt, [[0, 'rest'], [0.1, 'tap'], [1.5, 'rest']]), look: v3(-1.6, 0.95, -1.8).add(O.K), tilt: lt > 1.1 ? 0.12 : 0 }),
      st: (lt) => ({ tapOn: smooth(ramp(lt, 0.3, 0.7)), dripK: lt > 0.8 && lt < 2.1 ? 1 : 0 }) },
    { t: wordOf('n24', 'city') - 0.3, set: 'W', sky: 'studio', join: 'white', keys: [KW('tower', 0, -1.5, 6.5, 30, -1, 5.8, -2, 44), KW('tower', 7.2, 1.8, 7.5, 27, 1.8, 6.6, -2, 44)],
      st: (lt, t) => ({ dia: 'tower', fp: [0, 6, -2], off: wordOf('n24', 'without'),
        lab: labs(t, [[wordOf('n24', 'city') + 0.2, wordOf('n24', 'without')], [wordOf('n24', 'push'), wordOf('n24', 'pressure')], [wordOf('n24', 'pressure'), end('n24') + 0.2], [wordOf('n24', 'fades') + 0.4, end('n24') + 0.2]]) }) },
    { t: at('n25') - 0.25, set: 'K', sky: 'indoor', join: 'whip', dir: 0, keys: [K(0, 2.9, 1.55, 1.4, 1.35, 1.25, -1.2, 42), K(3.6, 2.7, 1.5, 1.2, 1.3, 1.2, -1.2, 40)],
      host: (lt) => ({ hip: v3(1.4, 0, -0.55), yaw: Math.PI, expr: lt < 1.3 ? 'neutral' : 'ohno', lean: lt > 1.4 && lt < 3.2 ? -0.18 : 0, arms: armsAt(lt, [[0, 'rest'], [0.3, 'open'], [1.5, 'recoil'], [3.0, 'open'], [3.6, 'rest']]), look: v3(1.4, 1.2, -1.4).add(O.K) }),
      st: (lt) => ({ open: smooth(ramp(lt, 0.6, 1.3)) * (1 - smooth(ramp(lt, 3.0, 3.4))), rot: 1 }) },
    { t: at('n25') + 3.75, set: 'K', sky: 'indoor', join: 'whip', dir: Math.PI / 2, keys: [K(0, 0.55, 0.16, 0.4, 0.3, 0.08, -0.6, 40), K(3.2, 0.5, 0.14, 0.25, 0.3, 0.09, -0.6, 38)],
      st: (lt) => ({ rot: 1, rat: { x: 0.3, z: -0.6, yaw: 0.3, sit: smooth(ramp(lt, 0.4, 1.0)), look: 0.2 * Math.sin(lt * 2) } }) },
    { t: at('n26') - 0.25, set: 'C', sky: 'day', join: 'white', keys: [K(0, 7, 1.4, 13, 1.6, 1.2, 2, 40), K(3.9, 5.6, 1.45, 10.6, 1.6, 1.3, 2, 38)], st: (lt) => ({ ct: 99, age: 0, traffic: false, pigeons: [{ x: 2.7, y: Math.max(0, 3 - (lt - 1.2) * 4.0), z: 3.2, yaw: -0.6, flap: lt < 2.0 ? 1 : 0 }, { x: 0.2, y: 0, z: 3.6, yaw: 0.8, flap: 0 }] }),
      host: (lt, t) => ({ hip: HS, yaw: lerp(0.35, 0.2, smooth(ramp(lt, 0, 2))), expr: t < TP[2] - 0.5 ? (lt < 2.2 ? 'neutral' : 'deadpan') : 'sly', arms: armsAt(lt, [[0, 'remote'], [0.4, 'openL'], [1.6, 'remote'], [2.25, 'shh'], [3.1, 'remoteHi']]), look: lt < 1.8 ? v3(2.7, 0.4, 3.2) : null, camLook: lt >= 1.8, noGest: lt > 2.1, turn: lt < 1.8 ? 0.3 * Math.sin(lt * 2.2) : 0 }) },
    // ---------------------------------------------------------------- +1 year
    { t: TP[2] + 0.25, set: 'C', sky: 'day', join: 'whip', dir: 0, ch: '+1 YEAR', keys: [K(0, 3, 0.4, 9.5, 1, 0.05, 4, 42), K(5.5, 2.2, 0.28, 7.2, 0.6, 0.05, 3.2, 38)], st: (lt) => ({ ct: 99, age: ff(lt, 0, 0.15, 2.4), ff: 1 - smooth(ramp(lt, 1.9, 2.6)), traffic: false, noClothes: lt > 1.2 }) },
    { t: at('n29') - 0.25, set: 'W', sky: 'studio', join: 'whip', dir: Math.PI / 2, keys: [KW('crack', 0, 0.9, 1.5, 4.6, 0, -0.15, -1.0, 40), KW('crack', 6.8, 0.3, 1.0, 3.5, 0, -0.2, -1.0, 40)],
      st: (lt, t) => ({ dia: 'crack', fp: [0, -0.2, -1], water: wordOf('n29', 'water'), freeze: wordOf('n29', 'freezes'), swell: wordOf('n29', 'swells'), bigger: word('n29', 11), grass: wordOf('n29', 'then'),
        lab: labs(t, [[wordOf('n29', 'water'), wordOf('n29', 'freezes') - 0.05], [wordOf('n29', 'freezes'), wordOf('n29', 'swells') - 0.05], [wordOf('n29', 'swells'), wordOf('n29', 'then') - 0.3], [word('n29', 11) + 0.2, end('n29') + 0.1]]) }) },
    { t: at('n30') - 0.25, set: 'E', sky: 'space', join: 'white', keys: [0, 3.9].map((d) => { const p = sp(d); return K(d, p.x + 3.5 + d * 0.1, p.y + 1.4, p.z + 4.5, p.x, p.y - 0.4, p.z, 44); }), st: { station: true, sink: 1, focus: 'station' } },
    { t: wordOf('n30', 'slowly') - 0.3, set: 'W', sky: 'space', join: 'white', keys: [KW('orbit', 0, 0, 8.5, 13.5, 0, -0.4, 0, 44), KW('orbit', 7.0, 2.5, 6.6, 12.0, 0, -0.6, 0, 44)],
      st: (lt, t) => ({ dia: 'orbit', fp: [0, 0, 0], boosts: [wordOf('n30', 'push')], last: at('n31'),
        lab: labs(t, [[wordOf('n30', 'sinks'), wordOf('n30', 'push') - 0.1], [wordOf('n30', 'push'), at('n31') - 0.1], [at('n31') + 0.2, at('n31') + 2.4]]) }) },
    { t: at('n31') + 2.3, set: 'C', sky: 'night', join: 'dark', keys: [K(0, -28.6, RY + 1.0, -26.8, -10, RY + 7, -50, 50), K(4.1, -28.8, RY + 0.95, -26.6, -6, RY + 6.5, -50, 50)], st: (lt) => ({ ct: 99, age: 0.15, lights: 0, tod: 'night', traffic: false, line: false, streak: lt }),
      host: (lt) => roofHost(lt, 0, { yaw: -2.6, look: v3(-30 + lt * 12, RY + 30, -80), expr: 'sad', lean: -0.06 * smooth(ramp(lt, 0.5, 1.5)), nod: lt > 2.2 && lt < 3.2 ? -0.12 * Math.sin((lt - 2.2) * Math.PI) : 0, arms: armsAt(lt, [[0, 'rest'], [1.0, 'heart'], [2.6, 'rest']]) }) },
    { t: at('n32') - 0.25, set: 'E', sky: 'space', join: 'white', keys: [0, 4, 8.6].map((d) => { const p = gp(d); const k = d / 8.6; return K(d, p.x + 8 + 20 * k, p.y + 3 + 8 * k, p.z + 10 + 40 * k, p.x * (1 - k * 0.6), p.y * (1 - k), p.z * (1 - k * 0.6), 44); }), st: (lt) => ({ sat: true, focus: lt < 3 ? 'sat' : 'earth' }) },
    { t: at('n32') + 8.35, set: 'C', sky: 'day', join: 'whip', dir: 0, keys: [K(0, 9.7, 1.05, 12.85, 10.45, 0.62, 12.3, 30), K(5.5, 9.8, 0.95, 12.75, 10.45, 0.62, 12.3, 28)], st: (lt) => ({ ct: 99, age: 0.15, traffic: false, noClothes: true, phoneOn: 2.2 * smooth(ramp(lt, 0.8, 1.0)) * (1 - smooth(ramp(lt, 3.6, 4.4))) }) },
    { t: at('n33') - 0.25, set: 'C', sky: 'day', join: 'white', keys: [K(0, -1.5, 1.0, 11, -9, 0.9, 4, 40), K(2.7, -2.2, 1.0, 10.4, -8, 0.9, 4, 40)], st: (lt) => ({ ct: 99, age: 0.15, traffic: false, noClothes: true, deer: [{ x: -13 + 0.55 * lt, z: 4, yaw: Math.PI / 2, walk: 0.7, phase: 0.55 * lt / 1.5, look: 0.3 }, { x: -15 + 0.55 * lt, z: 6, yaw: Math.PI / 2, walk: 0.7, phase: 0.55 * lt / 1.5 + 0.3, s: 0.92 }] }) },
    { t: at('n34') - 0.25, set: 'Y', sky: 'overcast', join: 'white', keys: [K(0, -36, 9, 52, 15, 12, -25, 46), K(9.4, -24, 6.5, 40, 15, 12, -25, 44)], st: { age: 0.3 } },
    { t: at('n35') - 0.25, set: 'Y', sky: 'overcast', join: 'whip', dir: 0, keys: [0, 4, 8].map((d) => { const w = wolfP(d); return K(d, w.x + 1.5, 1.3, w.z + 7, w.x, 0.6, w.z, 40); }), st: { age: 0.9, wolf: { x: -15, z: 10, yaw: 1.2 } } },
    { t: at('n36') - 0.25, set: 'C', sky: 'day', join: 'whip', dir: 0, keys: [K(0, 1.7, 1.55, 4.9, 1.5, 1.45, 2, 34), K(8.2, 1.6, 1.58, 4.3, 1.5, 1.5, 2, 32)], st: () => ({ ct: 99, age: 0.15, traffic: false, noClothes: true }),
      host: (lt, t) => ({ hip: HS, yaw: 0.05, expr: lt < 6 ? 'excited' : 'smile', talk: talkAt(t), arms: armsAt(lt, [[0, 'remote'], [0.5, 'one'], [1.3, 'remoteHi'], [2.3, 'remote'], [2.6, 'pointL'], [4.2, 'remote'], [4.6, 'shrug'], [6.2, 'pointDown'], [7.2, 'heart'], [8.0, 'remote']]), camLook: true, noGest: true, lean: lt > 2.6 && lt < 4.2 ? 0.1 : 0, nod: lt > 7.4 && lt < 8.1 ? 0.15 * Math.sin((lt - 7.4) / 0.7 * Math.PI) : 0, tilt: lt > 4.6 && lt < 5.9 ? 0.12 : 0 }) },
    { t: at('n37') - 0.25, set: 'T', sky: 'indoor', join: 'whip', dir: 0, keys: [K(0, 2.0, 1.55, 2.4, 0, 1.0, -1.2, 40), K(2.6, 2.0, 1.75, 2.4, 0, 1.15, -1.3, 44), K(4.9, 1.6, 1.9, 1.2, 0, 0.75, -1.7, 40)],
      host: (lt, t) => { const f = smooth(ramp(lt, 2.4, 2.95)); return { hip: v3(0, 0, -0.1 + 0.1 * f), yaw: 0, pitch: -1.45 * f, floor: 0.76 * smooth(clamp(f / 0.3, 0, 1)), expr: lt < 2.2 ? 'smug' : 'proud', talk: lt < 2.2 ? talkAt(t) : 0, arms: f > 0.5 ? (t > TP[3] - 0.8 ? A.lie : blendArms(A.lie, A.rest, 0.4)) : A.remote, camLook: lt < 2.2, air: f > 0.02 && f < 0.98 }; } },
    // ---------------------------------------------------------------- +10 years
    { t: TP[3] + 0.25, set: 'B', sky: 'day', join: 'whip', dir: 0, ch: '+10 YEARS', keys: [K(0, -52, 3.4, -3, -32, 2.6, 13, 44), K(9.6, -30, 3.8, -3.5, -10, 2.6, 13.9, 44)],
      st: (lt) => ({ age: ff(lt, 0, 0.25, 2.3) }) },
    { t: at('n40') - 0.25, set: 'W', sky: 'studio', join: 'white', keys: [KW('roof', 0, -0.4, 2.3, 7.8, -0.8, 1.5, -1.2, 44), KW('roof', 5.0, -1.4, 1.9, 5.2, -1.6, 1.3, -1.2, 42)],
      st: (lt, t) => ({ dia: 'roof', fp: [-1.6, 1.3, -0.2], leak: wordOf('n40', 'leak') - 0.2, wet: wordOf('n40', 'rainy'), rot: wordOf('n40', 'wood'),
        lab: labs(t, [[wordOf('n40', 'leak'), wordOf('n40', 'rainy') + 0.3], [wordOf('n40', 'rainy') + 0.2, wordOf('n40', 'rot')], [wordOf('n40', 'rot'), end('n40') + 0.2]]) }) },
    { t: end('n40') + 0.1, set: 'B', sky: 'day', join: 'white', keys: [K(0, -21, 4.3, -3.7, -3, 2.7, 13.9, 44), K(4.7, -8, 5, -4, 8, 2.8, 14, 44)],
      st: (lt, t) => ({ age: t < at('n41') ? 0.5 : lerp(0.5, 0.95, smooth(ramp(t, at('n41'), end('n41')))) }) },
    { t: at('n42') - 0.25, set: 'L', sky: 'studio', join: 'white', keys: [K(0, 1.0, 2.6, 2.7, 0, 2, 0, 40), K(10.6, 0.45, 2.25, 1.7, 0, 2, 0, 38)], st: (lt) => ({ k: smooth(ramp(lt, 0.8, 10)) }) },
    { t: at('n43') - 0.25, set: 'C', sky: 'day', join: 'white', keys: [K(0, -10, 6, 32, 0, 5, 0, 48), K(4.2, -6, 24, 24, 0, 6, -10, 50)], st: { ct: 99, age: 0.45, traffic: false, noClothes: true } },
    { t: at('n44') - 0.25, set: 'I', sky: 'overcast', join: 'white', keys: [K(0, 0, 14, 190, 0, 18, 0, 44), K(9.2, 40, 12, 140, 0, 18, 0, 42)], st: { age: 0.55 } },
    { t: at('n45') - 0.25, set: 'I', sky: 'overcast', join: 'whip', dir: 0, keys: [K(0, -26, 17, 38, -8, 16, 10, 44), K(8.7, 22, 16, 36, 36, 15, 8, 44)], st: { age: 0.75 } },
    { t: at('n46') - 0.25, set: 'C', sky: 'day', join: 'white', keys: [K(0, -12.0, 1.65, 4.2, -14.0, 1.4, -3.0, 40), K(5.6, -12.4, 1.6, 3.7, -14.0, 1.4, -3.0, 38)], st: (lt) => ({ ct: 99, age: 0.4, traffic: false, line: false, noClothes: true, cat: { x: -14.2, y: 0, z: -1.7, yaw: 1.2, look: 0.6, headDown: 0.25 }, mouse: { x: -12.9, z: -2.4, yaw: -2 + lt * 0.2, walk: 0.5, phase: lt * 2 } }),
      host: (lt) => ({ hip: v3(-11.3, 0, -1.6), yaw: -1.2, expr: lt < 3 ? 'neutral' : 'proud', nod: lt > 3.4 && lt < 4.2 ? 0.25 * Math.sin((lt - 3.4) * Math.PI / 0.8) : 0, look: v3(-15.2, 1.65, -3.45), arms: armsAt(lt, [[0, 'rest'], [1.3, 'openL'], [2.3, 'rest'], [2.8, 'pointL'], [4.2, 'rest'], [4.7, 'shrugR'], [5.6, 'rest']]) }) },
    { t: at('n47') - 0.25, set: 'C', sky: 'day', join: 'whip', dir: Math.PI, keys: [0, 4, 8.1].map((d) => K(d, packX(d) - 3, 0.8, 6, packX(d) + 0.5, 0.5, 1, 40)), st: (lt) => ({ ct: 99, age: 0.45, traffic: false, line: false, noClothes: true, pack: [[0, 0], [1.2, 1.3], [-1.0, 1.6], [2.2, -0.6]].map(([dx, dz], i) => ({ x: packX(lt) + dx, z: 1 + dz, yaw: -Math.PI / 2, walk: 1, phase: (2.2 * lt) / (0.9 + i * 0.05) + i * 0.3, tailWag: 0.4 })) }) },
    { t: at('n48') - 0.25, set: 'C', sky: 'day', join: 'whip', dir: 0, keys: [K(0, 3.7, 0.9, 6.3, 3.2, 0.55, 3, 38), K(4.5, 3.8, 1.0, 6.4, 3.3, 0.65, 3, 38), K(6.9, 3.9, 1.2, 6.3, 3.6, 0.95, 2.6, 40)], st: (lt) => ({ ct: 99, age: 0.45, traffic: false, line: false, noClothes: true, morph: { x: 3.2, z: 3.0, yaw: 0.1, morph: smooth(ramp(lt, 1.0, 5.4)), look: 0.15 * Math.sin(lt), tailWag: 0.5 } }),
      host: (lt) => ({ hip: v3(4.3, 0, 1.6 - 0.35 * smooth(ramp(lt, 5.4, 6.2))), yaw: -0.2, walk: lt > 5.4 && lt < 6.2 ? 0.6 : 0, phase: -0.35 * smooth(ramp(lt, 5.4, 6.2)) / 0.7, expr: lt < 4.4 ? 'worried' : lt < 5.2 ? 'ohno' : 'nervous', lean: lt > 2 && lt < 4.4 ? 0.1 : lt > 5.4 ? -0.08 : 0, look: lt < 5.2 ? v3(3.2, 0.6, 3) : null, arms: armsAt(lt, [[0, 'rest'], [1.6, 'openL'], [3.2, 'rest'], [5.4, 'recoil'], [6.6, 'rest']]), camLook: lt > 5.2 }) },
    { t: at('n49') - 0.25, set: 'F', sky: 'day', join: 'white', keys: [K(0, 2.4, 1.2, 57, 0, 2, 49, 50), K(2.2, 2.2, 1.2, 56, 0, 35, 0, 55), K(5.9, 2.0, 1.3, 55.5, 0, 60, 0, 58)], st: { rust: 0, fy: 40 },
      host: (lt, t) => ({ hip: v3(0, 0, 51), yaw: Math.PI, expr: lt < 2 ? 'neutral' : 'worried', look: v3(0, 80, 0).add(O.F), lean: -0.12 * smooth(ramp(lt, 1.6, 3)), arms: armsAt(lt, [[0, 'remote'], [1.8, 'pointUp'], [3.2, 'remoteHi']]), noFocus: lt > 1.6 }) },
    // ---------------------------------------------------------------- +100 years
    { t: TP[4] + 0.25, set: 'F', sky: 'day', join: 'whip', dir: 0, ch: '+100 YEARS', keys: [K(0, 130, 40, 170, 0, 60, 0, 44), K(5.2, 110, 50, 140, 0, 62, 0, 44)], st: (lt) => ({ rust: ff(lt, 0, 0.12), age: ff(lt, 0.2, 0.7) }) },
    { t: at('n52') - 0.25, set: 'F', sky: 'day', join: 'whip', dir: 0, keys: [K(0, 33.5, 11.5, 33.5, 27.4, 10, 27.4, 34), K(6.2, 32.5, 10.6, 32.5, 27.4, 10, 27.4, 32)], st: (lt) => ({ rust: lerp(0.12, 0.35, smooth(lt / 6)), age: 0.7, fy: 10 }) },
    { t: at('n53') - 0.25, set: 'F', sky: 'day', join: 'whip', dir: 0, keys: [K(0, 72, 26, 74, 22, 24, 22, 44), K(8.2, 62, 22, 64, 22, 24, 22, 42)], st: (lt) => ({ rust: lerp(0.35, 1, smooth(lt / 7)), age: 0.75, fy: 24 }) },
    { t: at('n54') - 0.25, set: 'S', sky: 'dawn', join: 'white', keys: [K(0, 62, 22, 112, 0, 38, 0, 42), K(3.9, 46, 28, 92, 0, 40, 0, 40)], st: { green: 1 } },
    { t: at('n54') + 3.7, set: 'S', sky: 'dawn', join: 'whip', dir: 0, keys: [K(0, 32.1, 3.05, 18.13, 32.02, 3.001, 18, 34), K(2.9, 32.09, 3.045, 18.12, 32.02, 3.001, 18, 32)], st: { green: 1, coins: true } },
    { t: at('n55') - 0.25, set: 'S', sky: 'dawn', join: 'whip', dir: 0, keys: [K(0, 22, 52, 30, 0, 50, 0, 40), K(1.6, 21.2, 51.6, 29.2, 0, 50, 0, 39.6)], st: (lt) => ({ green: smooth(ramp(lt, 0.2, 1.4)), fy: 50 }) },
    { t: wordOf('n55', 'its') - 0.3, set: 'W', sky: 'studio', join: 'white', keys: [KW('patina', 0, 1.8, 1.7, 4.4, 0, -0.1, -1.2, 40), KW('patina', 6.3, -0.6, 1.3, 3.9, 0, -0.1, -1.2, 40)],
      st: (lt, t) => ({ dia: 'patina', fp: [0, 0, -1.2], coat: wordOf('n55', 'actually'),
        lab: labs(t, [[wordOf('n55', 'its') + 0.2, wordOf('n55', 'and')], [wordOf('n55', 'protective'), end('n55') + 0.1], [wordOf('n55', 'copper'), end('n55') + 0.1]]) }) },
    { t: at('n56') - 0.25, set: 'S', sky: 'dawn', join: 'whip', dir: 0, keys: [K(0, 160, 32, 280, 0, 32, 0, 40), K(7.4, 140, 28, 250, 0, 32, 0, 40)], st: { green: 1 } },
    { t: at('n57') - 0.25, set: 'G', sky: 'fog', join: 'white', keys: [K(0, 170, 30, 150, 0, 26, 0, 44), K(12.6, 120, 22, 100, 0, 18, 0, 44)], st: (lt, t) => ({ rust: lerp(0.25, 0.85, smooth(ramp(t, at('n57'), end('n57')))), sag: smooth(ramp(t, at('n58') + 1.0, end('n58') + 0.2)) }) },
    { t: at('n59') - 0.25, set: 'C', sky: 'day', join: 'white', keys: [K(0, -60, 42, 62, 0, 0, -30, 50), K(2.9, -40, 38, 44, 10, 0, -30, 50)], st: { ct: 99, age: 1, traffic: false, line: false, noClothes: true } },
    { t: at('n60') - 0.25, set: 'C', sky: 'day', join: 'whip', dir: 0, keys: [K(0, -20, RY + 2.2, -24, 20, 22, 20, 46), K(1.9, -19, RY + 2.2, -22.5, 25, 20, 25, 46)], st: { ct: 99, age: 1, traffic: false, line: false, noClothes: true, roofTrees: true } },
    { t: at('n60') + 1.85, set: 'C', sky: 'day', join: 'whip', dir: 0, keys: [K(0, 34, 2.4, 1, -30, 1, 0, 46), K(2.0, 28, 2.4, 0.6, -30, 1, 0, 46)], st: { ct: 99, age: 1, traffic: false, line: false, noClothes: true, river: true } },
    { t: at('n60') + 3.85, set: 'C', sky: 'day', join: 'whip', dir: 0, keys: [K(0, 6.5, 1.3, 10, 0, 0.8, 3, 40), K(2.3, 5.9, 1.25, 9.2, 0, 0.8, 3, 40)], st: (lt) => ({ ct: 99, age: 1, traffic: false, line: false, noClothes: true, deer: [{ x: -0.5, z: 3, yaw: 0.6, headDown: 0.9, walk: 0 }, { x: 1.6, z: 1.4, yaw: -0.8, headDown: lt > 1 ? 0.8 : 0.2, walk: 0, s: 0.9 }] }) },
    { t: at('n61') - 0.25, set: 'M', sky: 'forest', join: 'white', keys: [K(0, 0.7, 1.55, 3.4, 0.1, 1.45, 1.2, 36), K(4.4, 0.6, 1.6, 3.1, 0.05, 1.5, 1.2, 34)], st: { bottle: false },
      host: (lt, t) => ({ hip: v3(0, 0, 1.2), yaw: 0.15, expr: lt < 2.8 ? 'worried' : 'sly', look: lt < 2.8 ? null : null, arms: armsAt(lt, [[0, 'bottle'], [3.3, 'remoteHi']]), bottle: true, camLook: lt > 3.0, lookAt: lt < 2.8 ? 'bottle' : null }) },
    // ---------------------------------------------------------------- +1,000 years
    { t: TP[5] + 0.25, set: 'M', sky: 'forest', join: 'whip', dir: 0, ch: '+1,000 YEARS', keys: [K(0, 0.8, 0.3, 1.1, 0.4, 0.03, 0.6, 36), K(10.0, 0.62, 0.2, 0.95, 0.38, 0.02, 0.6, 34)], st: (lt) => ({ decay: ff(lt, 0, 1, 2.3) }) },
    { t: at('n64') - 0.25, set: 'M', sky: 'forest', join: 'whip', dir: 0, keys: [K(0, -0.1, 0.5, 1.0, -0.3, 0.03, 0, 40), K(5.1, -0.25, 0.42, 0.85, -0.3, 0.03, 0, 38)], st: { decay: 1, bottle: false, glass: true } },
    { t: at('n65') - 0.25, set: 'Z', sky: 'sunset', join: 'white', keys: [K(0, 340, 18, 390, 0, 55, 0, 40), K(8.2, 270, 26, 310, 0, 55, 0, 40)] },
    { t: end('n65') - 0.6, set: 'Z', sky: 'sunset', join: 'whip', dir: 0, keys: [K(0, 123.5, 1.5, 153.5, 120, 1.5, 150, 34), K(2.9, 123.4, 1.55, 153.2, 120, 1.55, 150, 33)],
      host: (lt, t) => ({ hip: v3(120, 0, 150), yaw: 0.7, expr: 'sly', talk: talkAt(t), arms: armsAt(lt, [[0, 'remote'], [0.4, 'openL'], [1.6, 'one'], [2.6, 'remoteHi']]), noGest: true, tilt: lt > 0.4 && lt < 1.6 ? 0.1 : 0, camLook: true }) },
    // ---------------------------------------------------------------- +10,000 years
    { t: TP[6] + 0.25, set: 'H', sky: 'day', join: 'whip', dir: -Math.PI / 2, ch: '+10,000 YEARS', keys: (() => { const h = (x, z) => hillHeight(x, z);
        return [K(0, 40, h(40, -60) + 55, -60, 40, h(40, -250) + 8, -250, 46), K(4.6, 40, h(40, -140) + 28, -140, 42, h(42, -260) + 4, -260, 46), K(7.4, 34, h(34, -178) + 9, -178, 46, h(46, -250) + 3, -250, 44), K(10.1, 30, h(30, -205) + 24, -205, 50, h(50, -330) + 2, -330, 46)]; })(), st: { focus: 'none' } },
    { t: at('n68') - 0.25, set: 'H', sky: 'day', join: 'white', keys: [K(0, 3, top + 0.9, 6, 0, top + 1.3, 0, 40), K(2.6, 2.6, top + 0.8, 5.4, 0, top + 1.4, 0, 42), K(4.4, 2.2, top + 0.7, 4.6, 3.5, top + 2.6, -0.9, 46)], st: (lt) => ({ focus: lt > 3.4 ? 'moon' : 'hill' }),
      host: (lt, t) => ({ hip: v3(0, 0, 0), floor: top, yaw: lt < 2.5 ? 0.45 : lerp(0.45, Math.PI + 0.25, smooth(ramp(lt, 2.5, 3.3))), expr: lt < 2.5 ? 'sly' : 'proud', talk: lt < 2.6 ? talkAt(t) : 0, camLook: lt < 2.5, look: lt >= 2.5 ? SET.H.moon.getWorldPosition(v3()) : null, arms: armsAt(lt, [[0, 'remote'], [0.6, 'openL'], [2.0, 'remote'], [3.1, 'pointUp']]), noGest: lt > 0.5, noFocus: lt > 3.6 }) },
    { t: at('n70') - 0.25, set: 'V', sky: 'moon', join: 'white', keys: [K(0, 1.2, 0.8, 1.6, 0, 0, 0, 40), K(4.2, 0.4, 1.4, 1.0, -1, 0.2, -3, 42), K(9.4, -4, 2.2, -8, -9, 1.5, -16, 44)], st: { lander: true } },
    { t: at('n71') - 0.25, set: 'X', sky: 'space', join: 'white', keys: [K(0, 9, 3.5, 11, 0, 0.5, 0, 44), K(6.4, 6.5, 2.5, 8.5, 0, 0.5, 0, 42)] },
    { t: at('n72') - 0.25, set: 'X', sky: 'space', join: 'white', keys: [K(0, 30.7, 0.35, 2.4, 30, 0, 0, 40), K(13.5, 30.2, 0.12, 1.65, 30, 0, 0, 38)], st: { rec: true, ripple: 1 } },
    // ---------------------------------------------------------------- the ending
    { t: at('n74') - 0.25, set: 'H', sky: 'night', join: 'dark', keys: [K(0, 2.8, top + 1.3, 4.6, 0, top + 1.3, 0, 38), K(4.9, 2.4, top + 1.4, 4.0, 0, top + 1.4, 0, 36)],
      host: (lt, t) => ({ hip: v3(0, 0, 0), floor: top, yaw: 0.45, expr: lt < 2.2 ? 'deadpan' : lt < 4.2 ? 'sad' : 'smile', talk: lt < 2.2 ? talkAt(t) : 0, camLook: lt < 2.2, look: lt >= 2.2 ? v3(-30, top + 20, -60).add(O.H) : null, arms: armsAt(lt, [[0, 'remote'], [0.8, 'openL'], [1.8, 'remote'], [4.2, 'heart']]), noGest: lt > 0.7 }) },
    { t: at('n75') + 2.6, set: 'C', sky: 'day', join: 'white', keys: [K(0, -9, 2, 8, 2, 0.5, -4, 44), K(5.4, -5, 2, 7, 6, 0.5, -4, 44)], st: (lt) => ({ ct: 99, age: 1, traffic: false, line: false, noClothes: true, river: true, wolves: [0, 1, 2].map((i) => ({ x: -8 + 1.3 * lt - i * 1.6, z: -4.4 - i * 0.7, yaw: Math.PI / 2, walk: 1, phase: (1.3 * lt) / 1.3 + i * 0.4 })) }) },
    { t: at('n76') - 0.25, set: 'V', sky: 'moon', join: 'white', keys: [K(0, 0.9, 0.7, 1.1, 0, 0, 0, 38), K(2.5, 0.75, 0.62, 0.95, 0, 0, 0, 38)] },
    { t: at('n76') + 2.25, set: 'X', sky: 'space', join: 'white', keys: [K(0, 30.5, 0.25, 2.0, 30, 0, 0, 40), K(2.6, 30.3, 0.2, 1.8, 30, 0, 0, 40)], st: { rec: true, ripple: 1 } },
    { t: at('n76') + 4.85, set: 'E', sky: 'space', join: 'white', keys: [K(0, 150, 40, 900, 0, 0, 0, 30), K(2.8, 260, 80, 1700, 0, 0, 0, 30)] },
    { t: at('n77') - 0.25, set: 'H', sky: 'night', join: 'dark', keys: [K(0, 1.4, top + 1.6, 2.6, 0, top + 1.45, 0, 32), K(9.4, 1.15, top + 1.6, 2.2, 0, top + 1.5, 0, 30)],
      host: (lt, t) => ({ hip: v3(0, 0, 0), floor: top, yaw: 0.45, expr: t < at('n78') ? 'neutral' : t < TP[7] - 0.6 ? 'smile' : 'sly', talk: t > at('n78') ? talkAt(t) : 0, look: t < at('n77') + 2.5 ? null : null, arms: armsAt(lt, [[0, 'remote'], [0.9, 'chin'], [2.2, 'openL'], [3.9, 'heart'], [5.8, 'remote'], [6.6, 'shrug'], [7.3, 'pointL'], [8.6, 'remoteHi']]), noGest: true, tilt: lt > 0.9 && lt < 2.2 ? 0.14 : 0, nod: lt > 9.1 && lt < 9.7 ? 0.15 * Math.sin((lt - 9.1) / 0.6 * Math.PI) : 0, camLook: t > at('n78') - 0.3, lookRemote: t < at('n78') - 0.3 }) },
    // ---------------------------------------------------------------- the rewind: the city runs backwards into frame 1 (ht = t - DUR)
    { t: LP, set: 'C', sky: 'day', join: 'white', loop: true, keys: [K(LP - DUR, 9, 9, 26, 1.5, 3, 0, 52), K(-1.8, 5, 2.6, 14, 1.4, 1.6, 2, 44), K(0, 3.6, 1.55, 9.6, 1.3, 1.45, 2, 40), K(3.4, 2.9, 1.58, 7.6, 1.4, 1.52, 2, 38), K(6.9, 2.1, 1.64, 4.9, 1.5, 1.62, 2, 32)],
      st: (lt, t) => { const ht = t - DUR; return { ct: ht, back: -0.7, age: 1 - smooth(ramp(ht, LP - DUR + 0.2, -1.1)), ff: smooth(ramp(ht, LP - DUR, LP - DUR + 0.4)) * (1 - smooth(ramp(ht, -1.3, -0.8))), rewind: true }; },
      host: (lt, t) => ({ hip: HS, yaw: 0.15, expr: 'neutral', look: v3(-3, 1.6, 8), arms: A.rest }) },
  ];
  // dress the city now that the camera path is known: no prop within reach of any camera position in a city shot
  { const pts = []; for (const s of SH) if (s.set === 'C') for (let i = 0; i < s.keys.length; i++) { const a = s.keys[i][1], b = (s.keys[i + 1] || s.keys[i])[1]; const n = Math.ceil(a.distanceTo(b) / 0.5) + 1; for (let j = 0; j <= n; j++) { const p = a.clone().lerp(b, j / n); if (p.y < 6) pts.push([p.x, p.z, 1.2]); } }
    SET.C.dressUp(pts); }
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
    for (const d in domes) domes[d].visible = !L[7] && !photo && d === dk && !SET[set].ownSky;   // a set may paint its own sky (P: above the clouds)
    for (const d in domes) domes[d].position.copy(O[set]);
    scene.background = L[7] ? new THREE.Color(L[7]) : photo ? PH.sky_day : null; scene.backgroundIntensity = photo ? 0.55 : 1;
    scene.environment = ENV[dk]; scene.environmentIntensity = L[5];
    hemi.color.set(L[2]); hemi.groundColor.set(L[3]); hemi.intensity = L[4];
    key.color.set(L[0]); key.intensity = L[1];
    scene.fog = L[8] ? new THREE.Fog(L[8][0], L[8][1], L[8][2]) : null;
    curSky = k;
  }
  function update(t, camera) {
    const s = t >= LP ? SH[SH.length - 1] : shotAt(t);
    const lt = t - s.t;
    const st0 = typeof s.st === 'function' ? s.st(lt, t) : (s.st || {});
    const st = { lt, ...st0 };
    for (const k in SET) SET[k].g.visible = k === s.set;
    host.root.visible = false;
    let sky = s.sky || SET[s.set].sky;
    setSky(sky, s.set);
    // light: the sun direction for this sky (spun during a fast-forward), shadows around what the camera looks at
    const sd = (SUNDIR[sky] || (SK[SKYOF[sky] || sky] ? SK[SKYOF[sky] || sky].sun.clone() : v3(0.5, 0.8, 0.3))).clone();
    if (sky === 'night') sd.set(-0.4, 0.7, -0.5);
    const ffk = st.ff || 0;
    if (ffk > 0) { const a = t * (st.rewind ? -9 : 9); sd.set(Math.cos(a) * 0.8, 0.5 + 0.3 * Math.sin(a * 0.5), Math.sin(a) * 0.8); key.intensity *= 0.6 + 0.4 * Math.abs(Math.sin(a * 1.7)); }
    const cl = camera.position.clone().add(camera.getWorldDirection(v3()).multiplyScalar(Math.min(30, camera.position.distanceTo(camRaw(t).look))));
    const ext = s.set === 'C' || s.set === 'K' || s.set === 'T' || s.set === 'M' || s.set === 'L' ? 14 : 80;
    key.position.copy(cl).addScaledVector(sd.normalize(), ext * 3); key.target.position.copy(cl); key.target.updateMatrixWorld();
    Object.assign(key.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 0.5, far: ext * 7 }); key.shadow.camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    st.cam = camera.position.clone().sub(O[s.set]);
    const r = SET[s.set].update(t, st) || { focus: [], actors: [] };
    LBL = (r.labels || []).filter((l) => l[2] > 0.01).map(([txt, p, a, dx, dy]) => { const q = p.clone().project(camera); return [txt, q.x, q.y, q.z, a, dx, dy]; });
    // the re-entry streak (night city)
    streak.visible = s.set === 'C' && st.streak !== undefined; if (streak.visible) { const u = st.streak; streak.position.set(-40 + u * 16, RY + 34 + u * -3, -95); streak.rotation.set(0, 0.2, -0.12); streak.material.opacity = 0.9 * Math.min(1, u * 2) * (1 - smooth(ramp(u, 3.4, 4.1))); }
    // the host
    const actors = [...(r.actors || [])];
    const focus = [...(r.focus || [])];
    const H = s.host ? s.host(lt, t) : null;
    hbottle.visible = false; remote.visible = false;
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
      const lookOf = (h) => { if (h.camLook) return camera.position.clone(); if (h.lookAt === 'bottle' || h.lookRemote) { host.root.updateMatrixWorld(true); return (h.lookRemote ? host.arms.R.hand.root : host.arms.L.hand.root).getWorldPosition(v3()); } if (h.look) return h.look.clone(); const y = h.yaw || 0; return eye.clone().add(v3(Math.sin(y) * 3, 0, Math.cos(y) * 3)); };
      const lookAvg = (taps) => { const dsum = v3(); let dist = 0, ws = 0; for (const [d, w] of taps) { const v = lookOf(at2(d)).sub(eye), L = Math.max(0.2, v.length()); dsum.addScaledVector(v.multiplyScalar(1 / L), w); dist += L * w; ws += w; } return dsum.lengthSq() < 1e-6 ? null : eye.clone().addScaledVector(dsum.normalize(), dist / ws); };
      const anyLook = TAPS.some(([d]) => { const h = at2(d); return h.camLook || h.look || h.lookAt || h.lookRemote; });
      // the eyes move quickly (about 0.15 s), the head follows them more slowly
      const look = anyLook ? lookAvg([[-0.1, 0.2], [-0.05, 0.3], [0, 0.3], [0.04, 0.2]]) : null;
      const yaw = avg((h) => h.yaw || 0);
      let headFollow = 0;
      if (anyLook) { const slow = lookAvg(TAPS).sub(eye); const rel = Math.atan2(slow.x, slow.z) - yaw; headFollow = clamp(Math.atan2(Math.sin(rel), Math.cos(rel)), -0.9, 0.9) * 0.28; }
      remote.visible = !H.noRemote; hbottle.visible = !!H.bottle;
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
    [at('n2'), at('n3') - 0.3, '+10 HOURS', 'ff'], [at('n3'), at('n4') - 0.3, '+2 DAYS', 'ff'], [at('n4') + 0.4, at('n5') - 0.3, '+10,000 YEARS', 'ff'],
    [at('n12') + 0.3, at('n13') - 0.3, '+10 HOURS', 'fact', { sub: 'CITIES GO DARK' }],
    [at('n16') + 1.5, end('n16'), "EXPERTS' WORRY", 'bad', { sub: 'COOLING POOLS COULD BOIL DRY' }],
    [at('n19') + 0.8, end('n19'), '~100 LIGHT-YEARS', 'fact', { sub: 'OUR OLDEST BROADCASTS SO FAR' }],
    [at('n22') + 1.0, end('n22'), '~13 MILLION GALLONS', 'fact', { sub: 'PUMPED OUT EVERY DAY' }],
    [at('n31') + 0.4, at('n31') + 2.2, '1–2 YEARS', 'fact', { sub: 'THE STATION FALLS BACK' }],
    [at('n32') + 2.0, at('n32') + 8.2, '20,200 KM UP', 'fact', { sub: 'GPS SATELLITES' }],
    [at('n34') + 2.0, end('n34'), 'PRIPYAT, 1986', 'fact', { sub: 'EVACUATED AFTER CHERNOBYL' }],
    [at('n35') + 3.0, end('n35'), 'WOLVES: ~7× MORE', 'ok', { sub: 'THAN IN NEARBY RESERVES' }],
    [at('n41') + 0.5, end('n41'), '+50 YEARS', 'ff'],
    [at('n44') + 1.4, end('n44'), 'HASHIMA, JAPAN', 'fact'], [at('n45') + 0.5, end('n45'), 'EMPTY SINCE 1974', 'fact'],
    [wordOf('n48', 'might'), end('n48'), 'PROBABLY', 'bad', { sub: 'NOBODY KNOWS EXACTLY' }],
    [at('n52') + 1.2, end('n52'), 'REPAINTED ~20 TIMES', 'fact', { sub: 'ABOUT EVERY 7 YEARS' }],
    [at('n53') + 2.0, end('n53'), 'NOBODY KNOWS WHEN', 'bad'],
    [at('n54') + 3.9, at('n55') - 0.3, '~2.4 MM', 'fact', { sub: 'ABOUT TWO COINS' }],
    [at('n63') + 1.5, end('n63'), 'SOME LAST CENTURIES', 'fact', { sub: 'THEN TINY BITS' }],
    [at('n65') + 2.0, end('n65') - 0.8, '~4,500 YEARS OLD', 'fact'],
    [at('n70') + 4.0, end('n70'), 'MILLIONS OF YEARS', 'fact', { sub: 'NO WIND, NO RAIN' }],
    [at('n73') + 0.3, end('n73') + 0.5, '1,000,000,000 YEARS', 'ok'],
  ];
  const CH = SH.filter((s) => s.ch).map((s) => [s.t, s.ch]);
  function overlay(g, t, W, H) {
    // the chapter counter (top left, like a player's on-screen display)
    let ch = t < TP[0] + 0.25 ? 'TODAY' : null; for (const [t0, c] of CH) if (t >= t0) ch = c;
    if (t >= LP) ch = '⏪ TODAY';
    if (ch && !(t > at('n2') - 0.3 && t < at('n5') - 0.3)) {
      const sinceCh = Math.min(...CH.map(([t0]) => (t >= t0 ? t - t0 : 99)).concat([t]));
      const s = sinceCh < 0.4 ? pop(sinceCh, 0, 0.3) : 1;
      g.save(); g.globalAlpha = 0.95; g.translate(70, 70); g.scale(s, s); g.font = FONT(46, 800); g.textBaseline = 'top'; g.textAlign = 'left';
      const txt = ch.startsWith('⏪') || ch === 'TODAY' ? ch : '⏩ ' + ch; const tw = g.measureText(txt).width;
      rr(g, -18, -12, tw + 36, 70, 14); g.fillStyle = 'rgba(8,10,14,0.55)'; g.fill(); g.fillStyle = '#ffffff'; g.fillText(txt, 0, 0); g.restore();
    }
    // the big ⏩ on each press (⏪ on the last)
    for (let i = 0; i < TP.length; i++) { const u = t - TP[i], END = 2.95; if (u < -0.05 || u > END) continue; const s = pop(u, -0.05, 0.18) * (1 - smooth(ramp(u, END - 0.3, END))); const sc = lerp(1.15, 0.62, smooth(ramp(u, 0.15, 0.7))) * (1 + 0.06 * Math.sin(u * 9) * smooth(ramp(u, 0.6, 0.9))); g.save(); g.globalAlpha = 0.9 * s; g.translate(W / 2, H * lerp(0.42, 0.36, smooth(ramp(u, 0.15, 0.7)))); g.scale(sc, sc); g.font = FONT(220); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 30; g.fillStyle = '#ffffff'; g.fillText(i === 7 ? '⏪' : '⏩', 0, 0); g.restore(); }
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
    // the comment ask (mid-video)
    { const t0 = at('n36') + 4.6, t1 = end('n36') + 0.3; if (t > t0 && t < t1 + 0.2) pill(g, W * 0.74, H * 0.3, 'YOUR ANSWER 👇', 'bad', pop(t, t0) * (1 - smooth(ramp(t, t1, t1 + 0.2))), { px: 52 }); }
  }

  scene.updateMatrixWorld(true);
  const EXPO = { C: 1.0 };
  return {
    scene, camRaw, update, overlay,
    exposure: (t) => { const s = t >= LP ? SH[SH.length - 1] : shotAt(t); const k = s.sky || SET[s.set].sky; return (LOOK[k] ? LOOK[k][6] : 1) * (EXPO[s.set] || 1); },
    bloom: (t) => { const s = shotAt(t); const k = s.sky || SET[s.set].sky; return k === 'night' || k === 'space' ? [0.8, 0.6, 0.5] : [1.2, 0.25, 0.5]; },
    post: (t) => { const s = shotAt(t); const near = s.set === 'M' || s.set === 'K' || (s.set === 'V' && t < at('n70') + 4); return { thermal: 0, warp: 0, glare: 0, sat: s.set === 'P' ? 1.15 : 1.04, aperture: near ? 0.0022 : s.set === 'E' || s.set === 'X' ? 0.0002 : 0.0005 }; },
    vignette: 0.18,
    title: null,
    cta: { lines: ['THE LAST PERSON ON EARTH?', 'YES or NO 👇'], t0: at('n78') + 0.2, t1: DUR - 0.4, y: 250 },
    hilite: new Set(['EVERY', 'HUMAN', 'DISAPPEARED', 'ME', 'LIGHTS', 'SUBWAY', 'RIVER', 'PLANET', 'BUTTON', 'FAST-FORWARD', 'HOUR', 'PLANES', 'AUTOPILOT', 'FUEL', 'ELECTRICITY', 'DARK', 'DAMS', 'NUCLEAR', 'BOIL', 'SPACE', 'LIGHT', 'DAYS', 'PUMPS', 'THIRTEEN', 'FLOOD', 'TAPS', 'RATS', 'QUIET', 'YEAR', 'GRASS', 'STATION', 'BURNS', 'GPS', 'ANIMALS', 'CHERNOBYL', 'FOREST', 'WOLVES', 'SEVEN', 'COMMENTS', 'HOTEL', 'YEARS', 'ROT', 'CONCRETE', 'HASHIMA', 'CATS', 'DOGS', 'WOLVES', 'HUNDRED', 'EIFFEL', 'IRON', 'RUST', 'TWENTY', 'COPPER', 'GREEN', 'ALONE', 'BRIDGES', 'TREES', 'DEER', 'PLASTIC', 'GLASS', 'PYRAMID', 'THOUSAND', 'MOON', 'BOOTPRINTS', 'VOYAGER', 'GOLDEN', 'RECORD', 'BILLION', 'HEAL', 'FOOTPRINTS', 'PLANET', 'LAST', 'YES', 'NO']),
    debug: { SH, TP, LP, TB },
  };
}
