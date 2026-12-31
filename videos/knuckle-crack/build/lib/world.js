// "Does Cracking Knuckles Cause Arthritis?" — Episode 31 (61.43 s, creator's own cleaned voice, loops).
// Rule 25 upgrades:
//   - REAL BodyParts3D medically segmented skeleton.glb hand bones (70 left/right hand bones, CC BY-SA 2.1 Japan)
//   - Poly Haven CC0 American walnut veneer PBR (walnut_*.jpg) + study_1k.hdr & studio_interior_1k.hdr IBL
//   - Custom clinical X-Ray / MRI Fresnel + wrapped SSS GLSL shader with animated emerald comparison scanline!
//   - Full Rule 24 production rig (rig.js: Foot IK, Ground Align, Look-At, Spring Bones, Cloth Collision Guard)
//   - Lower-center captions (0.72 H) + badges cleanly below (0.85 H) + zero overlap!
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { v3, lerp, smooth, ramp } from './core.js';
import { makeHostHD } from './hosthd.js';
import { EXPR } from './human.js';
import { actBeat, snapExpr, eyelineLead } from './alive.js';
import { updateRiggedHost } from './rig.js';
import { crashZoom, orbitReveal, impactShake, applyFocus } from './zack.js';
import { makeCinemaEnv } from './cinematic.js';
import { loadBodyPartsHands } from './ep31/xray.js';
import { makeStudySet } from './ep31/study.js';
import { makeHandsStageSet } from './ep31/hands.js';
import { makeJointCutawaySet } from './ep31/joint.js';
import { makeMriSet, makeLightboxSet, makeTrophySet } from './ep31/mri_lightbox_trophy.js';

export const END = 61.43;

// Exact shot boundaries synced to cleaned Whisper word timestamps (events.json / lines.json)!
export const J = {
  cal:       3.82,  // "so one doctor decided to test his own mom... for 60 straight years."
  handsL:    9.47,  // "Dr. Donald Unger cracked his left hand at least twice every single day."
  handsR:   14.70,  // "His right hand? Not a single crack. For six decades!"
  handsPop: 19.19,  // "Wait... what even makes that loud pop?!"
  joint:    22.05,  // "Zoom inside the knuckle! When you pull the joint apart..."
  mri:      31.35,  // "Real-time MRI caught it in 2015!"
  xray:     34.35,  // "So after 60 years, what happened to Unger's left hand? Zero extra arthritis!"
  trophy:   43.34,  // "He even won the 2009 Ig Nobel Prize and shouted, Mother, you were wrong!"
  outro:    49.22,  // "So if someone tells you to stop cracking right now... send them this!"
  loop:     56.84,  // "Like if you just cracked a finger watching this... right after hearing that myth!"
};

export const JOINS = Object.values(J).map((t) => ({ t, kind: 'portal' }));

const OFF = {
  study:    v3(0, 0, 0),
  hands:    v3(30, 0, 0),
  joint:    v3(60, 0, 0),
  mri:      v3(90, 0, 0),
  lightbox: v3(120, 0, 0),
  trophy:   v3(150, 0, 0),
};

const ease = (t, a, b) => smooth(ramp(t, a, b));
const win = (t, a, b, c, d) => smooth(ramp(t, a, b)) * (1 - smooth(ramp(t, c, d)));

function activeSet(t) {
  if (t < J.cal) return 'hook';
  if (t < J.handsL) return 'cal';
  if (t < J.handsR) return 'handsL';
  if (t < J.handsPop) return 'handsR';
  if (t < J.joint) return 'handsPop';
  if (t < J.mri) return 'joint';
  if (t < J.xray) return 'mri';
  if (t < J.trophy) return 'xray';
  if (t < J.outro) return 'trophy';
  if (t < J.loop) return 'outro';
  return 'loop';
}

const EXPR_KEYS = [
  [0.0,   EXPR.ohno || EXPR.surprised || EXPR.neutral],
  [3.9,   EXPR.smug || EXPR.smile || EXPR.neutral],
  [49.3,  EXPR.proudChin || EXPR.smug || EXPR.neutral],
  [53.6,  EXPR.excited || EXPR.smile || EXPR.neutral],
  [57.0,  EXPR.smug || EXPR.smile || EXPR.neutral],
];

export function buildWorld(renderer, EVENTS, LINES, HOSTD) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0f16);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  let envStudy = makeCinemaEnv(renderer);
  let envStudio = envStudy;

  const rgbe = new RGBELoader();
  const loadHdr = (url) => new Promise((res) => {
    rgbe.load(url, (tex) => {
      tex.mapping = THREE.EquirectangularReflectionMapping;
      const rt = pmrem.fromEquirectangular(tex).texture;
      tex.dispose();
      res(rt);
    }, undefined, () => res(null));
  });
  const hdrReady = Promise.all([
    loadHdr('./assets/real3d/study_1k.hdr'),
    loadHdr('./assets/real3d/studio_interior_1k.hdr'),
  ]).then(([a, b]) => {
    if (a) envStudy = a;
    if (b) envStudio = b;
    scene.environment = envStudy;
  });

  // Load real BodyParts3D skeleton.glb once (70 left/right hand bones!)
  const anatomy = loadBodyPartsHands('./assets/real3d/skeleton.glb');

  // Build all bespoke sets positioned cleanly far apart (30 m offsets)
  const study    = makeStudySet();           study.root.position.copy(OFF.study);
  const hands    = makeHandsStageSet(anatomy); hands.root.position.copy(OFF.hands);
  const joint    = makeJointCutawaySet();    joint.root.position.copy(OFF.joint);
  const mri      = makeMriSet();             mri.root.position.copy(OFF.mri);
  const lightbox = makeLightboxSet(anatomy); lightbox.root.position.copy(OFF.lightbox);
  const trophy   = makeTrophySet();          trophy.root.position.copy(OFF.trophy);

  scene.add(study.root, hands.root, joint.root, mri.root, lightbox.root, trophy.root);

  // HD MakeHuman host standing cleanly behind the walnut desk (z = -0.35, desk starts z = 0.30 -> 0.65m clearance!)
  const host = makeHostHD(HOSTD, {}, 7);
  host.root.name = 'host';
  host.root.position.set(0, 0, -0.35);
  scene.add(host.root);

  // Flat floor plane reference for Foot IK grounding
  const studyFloor = study.root.getObjectByName('study_floor');
  const grounds = studyFloor ? [studyFloor] : [];

  function camRaw(t) {
    const s = activeSet(t);
    const shk = impactShake(t, [
      { t: 1.15, amp: 0.025, dur: 0.25 },
      { t: 11.45, amp: 0.020, dur: 0.22 },
      { t: 21.65, amp: 0.032, dur: 0.28 },
      { t: 29.85, amp: 0.055, dur: 0.42 }, // BIG cavitation bubble snap!
      { t: 39.00, amp: 0.024, dur: 0.26 },
      { t: 57.85, amp: 0.025, dur: 0.22 },
    ]);

    let c;
    switch (s) {
      case 'hook': {
        // Wider cozy study shot framing lamp, mug, walnut slats, framed X-ray art & host!
        const u = ease(t, 0, J.cal);
        c = {
          pos: v3(lerp(-0.56, 0.36, u), lerp(1.56, 1.50, u), lerp(2.75, 3.15, u)),
          look: v3(lerp(0.06, 0.14, u), lerp(1.36, 1.30, u), -0.35),
          fov: lerp(48, 52, u),
          roll: lerp(-0.014, 0.012, u),
        };
        break;
      }
      case 'cal': {
        // Dynamic push-in glide right onto the spinning 1950 -> 2010 brass flip calendar!
        const u = ease(t, J.cal, J.handsL);
        c = {
          pos: v3(OFF.study.x + lerp(0.88, 0.56, u), lerp(1.30, 1.08, u), lerp(1.85, 1.46, u)),
          look: v3(OFF.study.x + 0.42, 0.96, 0.72),
          fov: lerp(44, 40, u),
          roll: lerp(0.015, -0.010, u),
        };
        break;
      }
      case 'handsL': {
        // Orbit tightly around REAL BodyParts3D LEFT amber skeletal hand!
        c = orbitReveal(t, J.handsL, J.handsR, v3(OFF.hands.x - 0.78, 0.18, 0), {
          radius0: 2.75, radius1: 2.38, height0: 0.32, height1: 0.22,
          arc0: -0.30, arc1: 0.26, fov0: 48, fov1: 44, rollAmp: 0.012,
        });
        break;
      }
      case 'handsR': {
        // Contrast whip-orbit over to RIGHT control hand inside frosted glass bell jar!
        c = orbitReveal(t, J.handsR, J.handsPop, v3(OFF.hands.x + 0.78, 0.18, 0), {
          radius0: 2.78, radius1: 2.45, height0: 0.34, height1: 0.24,
          arc0: 0.32, arc1: -0.22, fov0: 48, fov1: 44, rollAmp: -0.012,
        });
        break;
      }
      case 'handsPop': {
        // Keep real LEFT hand centered cleanly as we crash-zoom straight into the knuckle!
        const u = ease(t, J.handsPop, J.joint);
        c = {
          pos: v3(OFF.hands.x - 0.78, lerp(0.24, 0.18, u), lerp(2.55, 1.48, u)),
          look: v3(OFF.hands.x - 0.78, lerp(0.16, 0.18, u), 0),
          fov: t >= 21.30 && t < 22.0 ? crashZoom(t, 21.30, 0.24, 48, 36, { overshoot: 0.18 }) : lerp(48, 40, u),
          roll: lerp(0.0, 0.016, u),
        };
        break;
      }
      case 'joint': {
        // Hero Zack D.-style orbital dive inside the synovial joint cutaway (full gauge + condyles + bubble!)
        c = orbitReveal(t, J.joint, J.mri, v3(OFF.joint.x, 0.18, 0.02), {
          radius0: 3.55, radius1: 3.25, height0: 0.36, height1: 0.22,
          arc0: -0.24, arc1: 0.24, fov0: 50, fov1: 48, rollAmp: 0.014,
        });
        if (t >= 29.75 && t < 30.35) {
          c.fov = crashZoom(t, 29.75, 0.18, 49, 45, { overshoot: 0.12 });
        }
        break;
      }
      case 'mri': {
        const u = ease(t, J.mri, J.xray);
        c = {
          pos: v3(OFF.mri.x + lerp(-0.34, 0.26, u), lerp(0.20, 0.14, u), lerp(4.25, 3.82, u)),
          look: v3(OFF.mri.x, 0.12, 0),
          fov: lerp(50, 47, u),
          roll: lerp(-0.01, 0.01, u),
        };
        break;
      }
      case 'xray': {
        // Symmetrical clinical lightbox shot framing BOTH real BodyParts3D X-ray hands + verdict stamp!
        const u = ease(t, J.xray, J.trophy);
        c = {
          pos: v3(OFF.lightbox.x + lerp(-0.14, 0.14, u), lerp(0.20, 0.16, u), lerp(4.45, 4.05, u)),
          look: v3(OFF.lightbox.x, 0.18, -0.05),
          fov: t >= 38.95 && t < 39.45 ? crashZoom(t, 38.95, 0.20, 48, 43, { overshoot: 0.14 }) : lerp(50, 47, u),
          roll: 0,
        };
        break;
      }
      case 'trophy': {
        c = orbitReveal(t, J.trophy, J.outro, v3(OFF.trophy.x, 0.34, 0), {
          radius0: 3.35, radius1: 2.95, height0: 0.56, height1: 0.44,
          arc0: -0.32, arc1: 0.30, fov0: 50, fov1: 46, rollAmp: 0.010,
        });
        break;
      }
      case 'outro': {
        const u = ease(t, J.outro, J.loop);
        c = {
          pos: v3(OFF.study.x + lerp(0.42, -0.32, u), lerp(1.50, 1.48, u), lerp(3.05, 2.85, u)),
          look: v3(OFF.study.x + 0.08, 1.34, -0.35),
          fov: lerp(50, 48, u),
          roll: 0,
        };
        break;
      }
      default: { // loop -> matches Frame 1 smoothly!
        const u = ease(t, J.loop, END);
        c = {
          pos: v3(OFF.study.x + lerp(-0.32, -0.56, u), lerp(1.48, 1.56, u), lerp(2.85, 2.75, u)),
          look: v3(OFF.study.x + 0.08, 1.36, -0.35),
          fov: lerp(48, 48, u),
          roll: lerp(0.0, -0.014, u),
        };
        break;
      }
    }

    c.pos.add(shk);
    c.look.addScaledVector(shk, 0.35);
    return c;
  }

  function update(t, camera) {
    const s = activeSet(t);
    const inStudy = s === 'hook' || s === 'cal' || s === 'outro' || s === 'loop';
    const inHands = s === 'handsL' || s === 'handsR' || s === 'handsPop';
    const inJoint = s === 'joint';
    const inMri   = s === 'mri';
    const inXray  = s === 'xray';
    const inTroph = s === 'trophy';

    study.root.visible    = inStudy;
    hands.root.visible    = inHands;
    joint.root.visible    = inJoint;
    mri.root.visible      = inMri;
    lightbox.root.visible = inXray;
    trophy.root.visible   = inTroph;
    host.root.visible     = inStudy && s !== 'cal';
    scene.environment     = inStudy ? envStudy : envStudio;

    let focusTarget = v3(0, 1.38, -0.35);
    let subjects = [], focus = [], actors = [];

    if (inStudy) {
      study.update(t);
      if (host.root.visible) {
        host.root.position.set(0, 0, -0.35);
        host.root.rotation.set(0, s === 'hook' ? 0.14 : 0.0, 0);
        const expr = snapExpr(EXPR_KEYS, t, { snapDur: 0.10 });
        const wave = actBeat(t, s === 'hook' ? 1.15 : 53.6, { hold: 1.4 });
        const lk = eyelineLead(t, () => camera ? camera.position.clone() : v3(0, 1.5, 2.2), { lead: 0.10 });
        const arms = (s === 'outro' || s === 'loop')
          ? { L: { fk: [0.36 + 0.25 * Math.sin(t * 2.2), 0.22, 0.44, 0] }, R: { fk: [0.42 + 0.35 * wave, 0.20, 0.50, 0] } }
          : { L: { fk: [0.32, 0.18, 0.42, 0] }, R: { fk: [0.65 * wave + 0.24, 0.24, 0.48, 0] } };
        updateRiggedHost(
          host, t, { expr, arms, look: lk },
          { grounds, lookTarget: lk, lookWeight: 0.72, rootPosFn: () => v3(0, 0, -0.35) }
        );
        focusTarget = v3(0, 1.50, -0.35);
        subjects = [['host_face', focusTarget, host.root]];
        focus = [['host_face', focusTarget, host.root, 0.90]];
        actors = [['host', host.root, { air: false }]];
      } else {
        focusTarget = v3(0.42, 0.96, 0.72);
      }
    }

    if (inHands) {
      hands.update(t);
      focusTarget = s === 'handsR'
        ? v3(OFF.hands.x + 0.78, 0.16, 0)
        : v3(OFF.hands.x - 0.78, 0.16, 0);
    }
    if (inJoint) {
      joint.update(t);
      focusTarget = v3(OFF.joint.x, 0.04, 0.02);
    }
    if (inMri) {
      mri.update(t);
      focusTarget = v3(OFF.mri.x, 0.14, 0);
    }
    if (inXray) {
      lightbox.update(t);
      focusTarget = v3(OFF.lightbox.x, 0.16, -0.05);
    }
    if (inTroph) {
      trophy.update(t);
      focusTarget = v3(OFF.trophy.x, 0.30, 0);
    }

    return { focusDist: applyFocus(camera, focusTarget), subjects, focus, actors };
  }

  function film(t, camera) {
    const s = activeSet(t);
    const clin = s === 'joint' || s === 'mri' || s === 'xray';
    return {
      focus: applyFocus(camera, camRaw(t).look, { minDist: 0.25 }),
      aperture: clin ? 0.0022 : 0.0026,
      exposure: clin ? 1.10 : 1.06,
      bloomP: [1.30, clin ? 0.24 : 0.12, 0.46],
      sat: 1.15,
      con: 1.08,
      vig: 0.18,
      water: false, mirror: false, under: false,
    };
  }

  function overlay(g, t, W, H) {
    const drawBadge = (text, bg, y, a) => {
      if (a < 0.02) return;
      g.save(); g.globalAlpha = a; g.translate(W / 2, y);
      g.font = '900 38px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const w = g.measureText(text).width + 64, h = 74;
      g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 37);
      g.fillStyle = bg; g.fill(); g.lineWidth = 6; g.strokeStyle = '#ffffff'; g.stroke();
      g.fillStyle = '#ffffff'; g.fillText(text, 0, 2);
      g.restore();
    };
    drawBadge('DR. DONALD UNGER · 1950–2010', '#b8761c', H * 0.85, win(t, 9.6, 9.9, 14.2, 14.5));
    drawBadge('CONTROL HAND · 0 CRACKS', '#0d8fc9', H * 0.85, win(t, 15.0, 15.3, 18.8, 19.1));
    drawBadge('CAVITATION GAS BUBBLE', '#0ca3b8', H * 0.85, win(t, 28.0, 28.3, 31.1, 31.3));
    drawBadge('2015 REAL-TIME MRI · KAWCHUK', '#165a8a', H * 0.85, win(t, 31.5, 31.8, 34.0, 34.25));
    drawBadge('CRACKERS 🦴  vs  HATERS 🙉', '#7a3eb8', H * 0.85, win(t, 53.6, 53.9, 56.6, 56.8));
  }

  return {
    scene,
    camRaw,
    update,
    film,
    overlay,
    ready: Promise.all([hdrReady, anatomy.ready]),
    captionY: 0.72,
    title: null,
    hilite: new Set(['MOM', 'CRACKING', 'KNUCKLES', 'RUIN', '60', 'YEARS', 'UNGER', 'LEFT', 'TWICE', 'RIGHT', 'ZERO', 'DECADES', 'POP', 'ZOOM', 'PRESSURE', 'BUBBLE', 'MRI', '2015', 'ARTHRITIS', 'IDENTICAL', 'NOBEL', 'WRONG', 'LIKE', 'MYTH']),
    cta: { t0: 56.9, t1: 60.8, lines: ['LIKE IF YOU JUST CRACKED ONE 🦴'], y: 1660 },
  };
}
