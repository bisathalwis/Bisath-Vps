// "Swallowed Gum: The 7-Year Lie" — Episode 32 (55.36 s, creator's clean zero-tag voice, loops).
// Showcases ALL 6 Rule 26 Cinematic 3D Upgrades (from our 31-video benchmark!):
//   - makeGhostShell (real BodyParts3D stomach fades into glowing cyan wireframe!)
//   - makeExplodeRig (rare blockage gum+coins cluster!)
//   - handheldDrift (organic breathing micro-drift on every shot!)
//   - rackFocus (smooth DoF pull between gum & stomach wall!)
//   - makeStudioGrid (dark clinical radial-fade coordinate grid floor!)
//   - lerpColorScript (warm study -> emerald acid -> crimson blockage -> teal safe verdict!)
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { v3, lerp, smooth, ramp } from './core.js';
import { makeHostHD } from './hosthd.js';
import { EXPR } from './human.js';
import { actBeat, snapExpr, eyelineLead } from './alive.js';
import { updateRiggedHost } from './rig.js';
import { crashZoom, orbitReveal, impactShake, handheldDrift, rackFocus, lerpColorScript, applyFocus } from './zack.js';
import { makeCinemaEnv } from './cinematic.js';
import { makeRoomSet, makeStomachGhostSet, makeAcidBathSet, makePeristalsisSet, makeBlockageSet, makeSafeSet } from './ep32/sets.js';

export const END = 55.36;

export const J = {
  ghost:    4.74,   // "Every teacher swore... Relax! Follow the piece down right now."
  acid:    14.01,   // "Stomach acid splashes it... rubber base? Acid can't touch a single bit!"
  wave:    25.91,   // "Because your gut doesn't wait around... peristalsis... corn skins and seeds!"
  block:   37.97,   // "Swallow tons of wads or coins habitually? Rare blockages."
  safe:    43.69,   // "One accidental piece? Totally harmless!"
  outro:   46.47,   // "Be honest — how many pieces did you swallow as a kid? Comment below!"
  loop:    50.60,   // "Like if an adult scared you too... the second you swallowed your gum!"
};

export const JOINS = Object.values(J).map((t) => ({ t, kind: 'portal' }));

const OFF = {
  room:  v3(0, 0, 0),
  ghost: v3(30, 0, 0),
  acid:  v3(60, 0, 0),
  wave:  v3(90, 0, 0),
  block: v3(120, 0, 0),
  safe:  v3(150, 0, 0),
};

const ease = (t, a, b) => smooth(ramp(t, a, b));

function activeSet(t) {
  if (t < J.ghost) return 'hook';
  if (t < J.acid)  return 'ghost';
  if (t < J.wave)  return 'acid';
  if (t < J.block) return 'wave';
  if (t < J.safe)  return 'block';
  if (t < J.outro) return 'safe';
  if (t < J.loop)  return 'outro';
  return 'loop';
}

const EXPR_KEYS = [
  [0.0,  EXPR.ohno || EXPR.surprised || EXPR.neutral],
  [46.5, EXPR.smug || EXPR.smile || EXPR.neutral],
  [50.6, EXPR.excited || EXPR.smile || EXPR.neutral],
];

const COLOR_SCRIPT = [
  { t: 0.0,  keyCol: '#ffe6c4', rimCol: '#88ccff', sat: 1.14, exposure: 1.05 }, // warm cozy study
  { t: 14.0, keyCol: '#e8ffcb', rimCol: '#9ce835', sat: 1.22, exposure: 1.08 }, // acidic emerald stomach
  { t: 26.0, keyCol: '#ffe0ea', rimCol: '#ff7fb2', sat: 1.18, exposure: 1.06 }, // peristalsis wave tunnel
  { t: 38.0, keyCol: '#ffcab8', rimCol: '#ff4256', sat: 1.20, exposure: 1.04 }, // rare blockage tension
  { t: 43.7, keyCol: '#dcfff0', rimCol: '#42ffaa', sat: 1.16, exposure: 1.09 }, // safe relief verdict
  { t: 50.6, keyCol: '#ffe6c4', rimCol: '#88ccff', sat: 1.14, exposure: 1.05 }, // return to warm study
];

export function buildWorld(renderer, EVENTS, LINES, HOSTD) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0f16);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  let envStudy = makeCinemaEnv(renderer);
  let envStudio = envStudy;
  const rgbe = new RGBELoader();
  const loadHdr = (u) => new Promise((res) => rgbe.load(u, (tex) => {
    tex.mapping = THREE.EquirectangularReflectionMapping;
    const rt = pmrem.fromEquirectangular(tex).texture;
    tex.dispose(); res(rt);
  }, undefined, () => res(null)));
  const hdrReady = Promise.all([
    loadHdr('./assets/real3d/study_1k.hdr'),
    loadHdr('./assets/real3d/studio_interior_1k.hdr'),
  ]).then(([a, b]) => { if (a) envStudy = a; if (b) envStudio = b; scene.environment = envStudy; });

  const room  = makeRoomSet();         room.root.position.copy(OFF.room);
  const ghost = makeStomachGhostSet(); ghost.root.position.copy(OFF.ghost);
  const acid  = makeAcidBathSet();     acid.root.position.copy(OFF.acid);
  const wave  = makePeristalsisSet();  wave.root.position.copy(OFF.wave);
  const block = makeBlockageSet();     block.root.position.copy(OFF.block);
  const safe  = makeSafeSet();         safe.root.position.copy(OFF.safe);

  scene.add(room.root, ghost.root, acid.root, wave.root, block.root, safe.root);

  const host = makeHostHD(HOSTD, {}, 7);
  host.root.name = 'host';
  host.root.position.set(0, 0, -0.35);
  scene.add(host.root);
  const grounds = room.floor ? [room.floor] : [];

  function camRaw(t) {
    const s = activeSet(t);
    const drift = handheldDrift(t, { ampPos: 0.015, ampRoll: 0.005 });
    const shk = impactShake(t, [
      { t: 0.85, amp: 0.025, dur: 0.24 },
      { t: 14.9, amp: 0.030, dur: 0.28 },
      { t: 20.5, amp: 0.024, dur: 0.24 },
      { t: 42.6, amp: 0.042, dur: 0.34 },
    ]);

    let c;
    switch (s) {
      case 'hook': {
        // ACTED GUM-CHASE CAMERA: tight on hand/gum entering mouth (0-0.8s) -> recoil on gulp (0.8-2.2s) -> plunge toward throat (2.2-4.74s)!
        if (t < 0.85) {
          const u = ease(t, 0, 0.85);
          c = {
            pos: v3(lerp(0.42, 0.18, u), lerp(1.58, 1.56, u), lerp(1.55, 1.38, u)),
            look: v3(lerp(0.08, 0.0, u), lerp(1.52, 1.56, u), -0.22),
            fov: lerp(42, 38, u),
            roll: lerp(0.015, -0.010, u),
          };
        } else if (t < 2.2) {
          const u = ease(t, 0.85, 2.2);
          c = {
            pos: v3(lerp(0.18, -0.28, u), lerp(1.56, 1.52, u), lerp(1.38, 2.65, u)),
            look: v3(0.0, lerp(1.54, 1.44, u), -0.35),
            fov: lerp(38, 50, u),
            roll: lerp(-0.010, 0.012, u),
          };
        } else {
          // Dive straight toward host's throat/chest to chase the swallowed gum inside!
          const u = ease(t, 2.2, J.ghost);
          c = {
            pos: v3(lerp(-0.28, 0.0, u), lerp(1.52, 1.32, u), lerp(2.65, 1.52, u)),
            look: v3(0.0, lerp(1.44, 1.24, u), -0.35),
            fov: lerp(50, 40, u),
            roll: lerp(0.012, 0.0, u),
          };
        }
        break;
      }
      case 'ghost': {
        // Physically follow the FALLING GUM down the esophagus into the ghosted BodyParts3D stomach!
        const drop = smooth(ramp(t, J.ghost, J.acid - 0.5));
        const gy = 0.82 - drop * 1.15;
        const gx = Math.sin(drop * Math.PI * 1.8) * 0.14;
        c = {
          pos: v3(OFF.ghost.x + lerp(-0.95, 0.82, drop), lerp(0.95, -0.05, drop), lerp(3.45, 3.15, drop)),
          look: v3(OFF.ghost.x + gx * 0.5, lerp(0.45, Math.max(-0.1, gy + 0.18), drop), 0.08),
          fov: lerp(48, 46, drop),
          roll: lerp(-0.015, 0.014, drop),
        };
        break;
      }
      case 'acid': {
        // Chase the gum splashing DOWN into the churning GLSL acid (14.0-14.9s), then orbit tight!
        if (t < 15.1) {
          const u = ease(t, J.acid, 15.1);
          c = {
            pos: v3(OFF.acid.x + lerp(-0.35, 0.15, u), lerp(1.25, 0.28, u), lerp(3.55, 2.95, u)),
            look: v3(OFF.acid.x, lerp(0.75, 0.02, u), 0),
            fov: lerp(50, 44, u),
            roll: lerp(0.018, -0.012, u),
          };
        } else {
          c = orbitReveal(t, 15.1, J.wave, v3(OFF.acid.x, 0.12, 0), {
            radius0: 3.45, radius1: 3.15, height0: 0.36, height1: 0.22,
            arc0: 0.16, arc1: -0.28, fov0: 46, fov1: 48, rollAmp: -0.014,
          });
          if (t >= 20.2 && t < 20.8) c.fov = crashZoom(t, 20.2, 0.20, 48, 42, { overshoot: 0.14 });
        }
        break;
      }
      case 'wave': {
        // LIVE RIDE-ALONG CHASE CAMERA tracking right beside the pink gum through peristalsis rings!
        const wp = Math.max(0, Math.min(1, (t - 28.4) / 8.8));
        const gx = -1.25 + wp * 2.5;
        const u = ease(t, J.wave, J.block);
        c = {
          pos: v3(OFF.wave.x + gx * 0.72 + lerp(-0.35, 0.25, u), lerp(0.32, 0.16, u), lerp(4.15, 3.65, u)),
          look: v3(OFF.wave.x + gx * 0.65, 0.10, 0.36),
          fov: lerp(52, 48, u),
          roll: lerp(-0.014, 0.014, u),
        };
        break;
      }
      case 'block': {
        c = orbitReveal(t, J.block, J.safe, v3(OFF.block.x, 0.08, 0), {
          radius0: 3.45, radius1: 3.05, height0: 0.32, height1: 0.20,
          arc0: -0.26, arc1: 0.26, fov0: 50, fov1: 46, rollAmp: 0.020,
        });
        break;
      }
      case 'safe': {
        const u = ease(t, J.safe, J.outro);
        c = {
          pos: v3(OFF.safe.x + lerp(-0.22, 0.22, u), lerp(0.24, 0.18, u), lerp(3.45, 3.05, u)),
          look: v3(OFF.safe.x, 0.12, 0),
          fov: lerp(48, 45, u),
          roll: 0,
        };
        break;
      }
      case 'outro': {
        const u = ease(t, J.outro, J.loop);
        c = {
          pos: v3(OFF.room.x + lerp(0.38, -0.28, u), lerp(1.50, 1.48, u), lerp(2.98, 2.82, u)),
          look: v3(OFF.room.x + 0.04, 1.38, -0.35),
          fov: lerp(50, 48, u),
          roll: 0,
        };
        break;
      }
      default: { // loop -> Frame 1
        const u = ease(t, J.loop, END);
        c = {
          pos: v3(OFF.room.x + lerp(-0.28, -0.48, u), lerp(1.48, 1.54, u), lerp(2.82, 2.75, u)),
          look: v3(OFF.room.x + 0.04, 1.38, -0.35),
          fov: lerp(48, 48, u),
          roll: lerp(0, -0.012, u),
        };
        break;
      }
    }

    c.pos.add(drift.pos).add(shk);
    c.look.addScaledVector(shk, 0.35);
    c.roll = (c.roll || 0) + drift.roll;
    return c;
  }

  function update(t, camera) {
    const s = activeSet(t);
    const inRoom = s === 'hook' || s === 'outro' || s === 'loop';
    room.root.visible  = inRoom;
    ghost.root.visible = s === 'ghost';
    acid.root.visible  = s === 'acid';
    wave.root.visible  = s === 'wave';
    block.root.visible = s === 'block';
    safe.root.visible  = s === 'safe';
    host.root.visible  = inRoom;
    scene.environment  = inRoom ? envStudy : envStudio;

    let focusTarget = v3(0, 1.38, -0.35);
    let subjects = [], focus = [], actors = [];

    if (inRoom) {
      room.update(t);
      host.root.position.set(0, 0, -0.35);
      // Real Analytical Two-Bone Arm IK (`handTargets`) + Foot IK (`grounds`):
      // Right hand physically grips & carries `room.gumWorldPos` into mouth, then both hands IK-recoil to throat!
      let bodyRotY = s === 'hook' ? 0.12 : 0.0;
      let arms;
      let handTargets = null;
      if (s === 'hook') {
        if (t < 0.72) {
          const p = smooth(ramp(t, 0.0, 0.65));
          arms = {
            L: { fk: [0.22, 0.16, 0.38, 0], grip: 0.25 },
            R: { fk: [0.85, 0.25, 0.65, 0], grip: 0.78 },
          };
          // Exact 3D world-space Two-Bone Arm IK lock onto the moving pink gum wad!
          const gPos = room.gumWorldPos;
          handTargets = {
            R: {
              target: v3(gPos.x + 0.065, gPos.y - 0.025, gPos.z + 0.035),
              poleDirW: v3(0.65, -0.55, 0.12),
              weight: 0.96,
              clavicleLift: 0.36,
            },
          };
          bodyRotY = lerp(0.18, 0.04, p);
        } else if (t < 1.55) {
          const p = smooth(ramp(t, 0.72, 1.05));
          arms = {
            L: { fk: [0.55, 0.25, 0.55, 0], grip: 0.35, spread: 0.5 },
            R: { fk: [0.65, 0.25, 0.55, 0], grip: 0.35, spread: 0.5 },
          };
          // Both hands IK-reach straight toward throat/collarbone on the shocked gulp!
          handTargets = {
            L: { target: v3(lerp(-0.22, -0.09, p), lerp(1.18, 1.38, p), -0.18), weight: p * 0.92 },
            R: { target: v3(lerp(0.14, 0.09, p), lerp(1.48, 1.39, p), -0.18), weight: 0.92 },
          };
        } else {
          const w = Math.sin(t * 7.5) * 0.04;
          arms = {
            L: { fk: [0.85, 0.34, 0.62, 0], spread: 0.7 },
            R: { fk: [0.88, 0.34, 0.62, 0], spread: 0.7 },
          };
          const openP = smooth(ramp(t, 1.55, 1.95));
          handTargets = {
            L: { target: v3(lerp(-0.09, -0.44, openP), lerp(1.38, 1.24 + w, openP), lerp(-0.18, -0.12, openP)), weight: 0.88 },
            R: { target: v3(lerp(0.09, 0.44, openP), lerp(1.39, 1.24 - w, openP), lerp(-0.18, -0.12, openP)), weight: 0.88 },
          };
        }
      } else {
        const act = actBeat(t, 46.8, { hold: 1.5 });
        const wave = Math.sin(t * 4.5) * 0.05;
        arms = {
          L: { fk: [0.42, 0.22, 0.48, 0], spread: 0.3 },
          R: { fk: [0.85 * act + 0.38, 0.28, 0.65, 0], point: 0.85, grip: 0.65 },
        };
        handTargets = {
          R: { target: v3(0.24 + wave, 1.24 + 0.16 * act, -0.06), weight: 0.85 },
        };
      }
      host.root.rotation.set(0, bodyRotY, 0);
      const expr = snapExpr(EXPR_KEYS, t, { snapDur: 0.10 });
      const lk = eyelineLead(t, () => camera ? camera.position.clone() : v3(0, 1.5, 2.6), { lead: 0.10 });
      updateRiggedHost(
        host, t, { expr, arms, look: lk },
        { grounds, lookTarget: lk, lookWeight: 0.76, handTargets, rootPosFn: () => v3(0, 0, -0.35) },
      );
      focusTarget = v3(0, 1.50, -0.35);
      subjects = [['host_face', focusTarget, host.root]];
      focus = [['host_face', focusTarget, host.root, 0.90]];
      actors = [['host', host.root, { air: false }]];
    }
    if (s === 'ghost') { ghost.update(t); focusTarget = v3(OFF.ghost.x, 0.08, 0); }
    if (s === 'acid')  { acid.update(t);  focusTarget = v3(OFF.acid.x, 0.05, 0); }
    if (s === 'wave')  { wave.update(t);  focusTarget = v3(OFF.wave.x, 0.02, 0.18); }
    if (s === 'block') { block.update(t); focusTarget = v3(OFF.block.x, 0.08, 0); }
    if (s === 'safe')  { safe.update(t);  focusTarget = v3(OFF.safe.x, 0.12, 0); }

    return { focusDist: applyFocus(camera, focusTarget), subjects, focus, actors };
  }

  function film(t, camera) {
    const cs = lerpColorScript(t, COLOR_SCRIPT);
    const baseDist = applyFocus(camera, camRaw(t).look, { minDist: 0.25 });
    const fDist = (t >= 10.5 && t <= 12.2) ? rackFocus(t, 10.5, 1.5, baseDist + 0.65, baseDist) : baseDist;
    return {
      focus: fDist,
      aperture: 0.0024,
      exposure: cs.exposure,
      bloomP: [1.30, 0.20, 0.45],
      sat: cs.sat,
      con: 1.08,
      vig: 0.18,
      water: false, mirror: false, under: false,
    };
  }

  function overlay(g, t, W, H) {
    // Minimal clean captions handled by main.js (0.72 H); keep extra chrome super clean!
  }

  return {
    scene,
    camRaw,
    update,
    film,
    overlay,
    ready: Promise.all([hdrReady, ghost.ready, wave.ready]),
    captionY: 0.72,
    title: null,
    hilite: new Set(['SWALLOWED', 'GUM', 'SEVEN', 'YEARS', 'FAKE', 'ACID', 'SUGAR', 'RUBBER', 'PERISTALSIS', 'MUSCLE', 'DAYS', 'BLOCKAGES', 'HARMLESS', 'LIKE']),
    cta: { t0: 50.65, t1: 54.6, lines: ['HOW MANY PIECES? COMMENT 👇'], y: 1660 },
  };
}
