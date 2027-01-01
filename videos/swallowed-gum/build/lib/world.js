// "Swallowed Gum: The 7-Year Lie" — Episode 32 COMPLETE REBUILD (Rule 29: Clean Zack D. Films Craft!)
//   - 14 crisp, fast shots (2.5–4.5 s avg) matching EVERY spoken phrase!
//   - Bright sky-blue anatomy backdrops (#5bb3dc -> #d4f0fa) + clean soft-grey host studio (#d5dde4 -> #f2f5f7)!
//   - ZERO UI banners, ZERO black text boxes, ZERO red CTA pills, ZERO wireframe glitches, ZERO dark voids!
//   - Exact MakeHuman HD host look UNCHANGED — acting naturally (looking down clutching gut, gulping, smiling)!
//   - Signature deep-crimson ridged rugae stomach cutaway + golden-amber gastric acid + porcelain toilet payoff!
//   - Shutter samples clamped strictly inside segOf(o) in main.js -> ZERO double-exposed ghost bleed!
import * as THREE from 'three';
import { v3, lerp, smooth, ramp } from './core.js';
import { makeHostHD } from './hosthd.js';
import { EXPR } from './human.js';
import { snapExpr, eyelineLead } from './alive.js';
import { updateRiggedHost } from './rig.js';
import { crashZoom, orbitReveal, impactShake, handheldDrift, applyFocus } from './zack.js';
import { makeCinemaEnv } from './cinematic.js';
import {
  makeCleanHostStudio,
  makeWholeStomachSet,
  makeEsophagusSet,
  makeAcidCutawaySet,
  makeIntestinesOverviewSet,
  makeSmoothGutTunnelSet,
  makeCleanBlockageSet,
  makeToiletPayoffSet,
} from './ep32/sets.js';

export const END = 55.36;

// 14 crisp Zack D. Films beat boundaries aligned strictly to spoken words!
export const J = {
  gutWorry:  2.25,  // "...and your brain screams, seven years!" (host clutches gut, looks DOWN)
  stomach3d: 4.74,  // "Every teacher swore it glues to your stomach until next decade."
  relax:     9.44,  // "Relax. That's completely fake!"
  esoph:    12.10,  // "Follow the piece down right now."
  acid:     14.01,  // "Stomach acid splashes it — strips sugar and flavor in minutes."
  acidMac:  18.60,  // "The chewy rubber base? Acid can't touch a single bit!"
  exitLook: 22.28,  // "Wait... if nothing digests it, why isn't it stuck forever?"
  gutFull:  25.91,  // "Because your gut doesn't wait around to melt it!"
  wave:     28.52,  // "Strong muscle waves called peristalsis squeeze it right down the tunnel."
  corn:     33.85,  // "Right beside corn skins and seeds — usually out in just a few days!"
  block:    37.97,  // "Swallow tons of wads or coins habitually? Rare blockages."
  toilet:   43.69,  // "One accidental piece? Totally harmless!" (glossy white porcelain bowl!)
  outro:    46.47,  // "Be honest — how many pieces did you swallow as a kid?"
  outroCU:  50.60,  // "Like if an adult scared you too... the second you swallowed your gum!"
};

export const JOINS = Object.values(J).map((t) => ({ t, kind: 'portal' }));

const OFF = {
  host:    v3(0, 0, 0),
  stomach: v3(30, 0, 0),
  esoph:   v3(60, 0, 0),
  acid:    v3(90, 0, 0),
  gut:     v3(120, 0, 0),
  wave:    v3(150, 0, 0),
  block:   v3(180, 0, 0),
  toilet:  v3(210, 0, 0),
};

const ease = (t, a, b) => smooth(ramp(t, a, b));

function activeSet(t) {
  if (t < J.gutWorry)  return 'hook';
  if (t < J.stomach3d) return 'gutWorry';
  if (t < J.relax)     return 'stomach3d';
  if (t < J.esoph)     return 'relax';
  if (t < J.acid)      return 'esoph';
  if (t < J.acidMac)   return 'acid';
  if (t < J.exitLook)  return 'acidMac';
  if (t < J.gutFull)   return 'exitLook';
  if (t < J.wave)      return 'gutFull';
  if (t < J.corn)      return 'wave';
  if (t < J.block)     return 'corn';
  if (t < J.toilet)    return 'block';
  if (t < J.outro)     return 'toilet';
  if (t < J.outroCU)   return 'outro';
  return 'outroCU';
}

const EXPR_KEYS = [
  [0.0,  EXPR.ohno || EXPR.surprised || EXPR.neutral],
  [2.25, EXPR.nervous || EXPR.ohno || EXPR.neutral],
  [9.44, EXPR.smile || EXPR.neutral],
  [46.5, EXPR.smug || EXPR.smile || EXPR.neutral],
  [50.6, EXPR.excited || EXPR.smile || EXPR.neutral],
];

export function buildWorld(renderer, EVENTS, LINES, HOSTD) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#78c5e8');
  scene.environment = makeCinemaEnv(renderer, 'studio');
  scene.environmentIntensity = 0.72;

  const hStudio = makeCleanHostStudio();       hStudio.root.position.copy(OFF.host);
  const sWhole  = makeWholeStomachSet();       sWhole.root.position.copy(OFF.stomach);
  const esoph   = makeEsophagusSet();          esoph.root.position.copy(OFF.esoph);
  const acidCut = makeAcidCutawaySet();        acidCut.root.position.copy(OFF.acid);
  const gutFull = makeIntestinesOverviewSet(); gutFull.root.position.copy(OFF.gut);
  const tunnel  = makeSmoothGutTunnelSet();    tunnel.root.position.copy(OFF.wave);
  const block   = makeCleanBlockageSet();      block.root.position.copy(OFF.block);
  const toilet  = makeToiletPayoffSet();       toilet.root.position.copy(OFF.toilet);

  scene.add(hStudio.root, sWhole.root, esoph.root, acidCut.root, gutFull.root, tunnel.root, block.root, toilet.root);

  // EXACT approved MakeHuman HD host (appearance 100% UNCHANGED!)
  const host = makeHostHD(HOSTD, {}, 7);
  host.root.name = 'host';
  host.root.position.set(0, 0, -0.35);
  scene.add(host.root);
  const grounds = [hStudio.floor];

  function camRaw(t) {
    const s = activeSet(t);
    const drift = handheldDrift(t, { ampPos: 0.011, ampRoll: 0.003 });
    const shk = impactShake(t, [
      { t: 0.85, amp: 0.020, dur: 0.22 },
      { t: 14.85, amp: 0.024, dur: 0.24 },
      { t: 44.35, amp: 0.016, dur: 0.18 },
    ]);

    let c;
    switch (s) {
      case 'hook': {
        // Tight 3/4 MCU on hand raising tiny gum to open mouth -> swallow!
        const u = ease(t, 0, J.gutWorry);
        c = {
          pos: v3(lerp(0.55, 0.24, u), lerp(1.56, 1.54, u), lerp(1.58, 1.48, u)),
          look: v3(0.0, lerp(1.50, 1.52, u), -0.32),
          fov: lerp(42, 40, u),
          roll: lerp(0.01, -0.008, u),
        };
        break;
      }
      case 'gutWorry': {
        // Crisp Zack D. angle: host clutching stomach, looking DOWN in panic!
        const u = ease(t, J.gutWorry, J.stomach3d);
        c = {
          pos: v3(lerp(-0.34, 0.12, u), lerp(1.48, 1.44, u), lerp(2.05, 1.85, u)),
          look: v3(0.0, lerp(1.36, 1.32, u), -0.32),
          fov: lerp(44, 42, u),
          roll: 0,
        };
        break;
      }
      case 'stomach3d': {
        // Bright sky-blue studio orbiting glossy crimson BodyParts3D stomach + falling gum
        c = orbitReveal(t, J.stomach3d, J.relax, v3(OFF.stomach.x, 0.0, 0), {
          radius0: 3.45, radius1: 3.05, height0: 0.35, height1: 0.15,
          arc0: -0.28, arc1: 0.24, fov0: 46, fov1: 44, rollAmp: 0.008,
        });
        break;
      }
      case 'relax': {
        // Host smiles warmly, hands relaxed off gut!
        const u = ease(t, J.relax, J.esoph);
        c = {
          pos: v3(lerp(0.18, -0.14, u), lerp(1.54, 1.52, u), lerp(1.92, 1.76, u)),
          look: v3(0.0, 1.48, -0.35),
          fov: lerp(42, 40, u),
          roll: 0,
        };
        break;
      }
      case 'esoph': {
        // Chase tiny gum plunging straight down pink esophagus next to teal trachea!
        const u = ease(t, J.esoph, J.acid);
        c = {
          pos: v3(OFF.esoph.x + lerp(-0.22, 0.18, u), lerp(0.85, -0.75, u), lerp(2.85, 2.65, u)),
          look: v3(OFF.esoph.x - 0.05, lerp(0.65, -0.82, u), 0),
          fov: 46,
          roll: 0,
        };
        break;
      }
      case 'acid': {
        // Signature Zack D. cutaway stomach framing: full J-shaped crimson rugae + golden acid splash!
        const u = ease(t, J.acid, J.acidMac);
        c = {
          pos: v3(OFF.acid.x + lerp(-0.18, 0.06, u), lerp(0.24, -0.12, u), lerp(4.10, 3.55, u)),
          look: v3(OFF.acid.x + 0.06, lerp(0.02, -0.22, u), 0.02),
          fov: 46,
          roll: 0,
        };
        break;
      }
      case 'acidMac': {
        // Tight macro push right onto the untouched cream-white rubber gum bobbing in amber acid!
        const u = ease(t, J.acidMac, J.exitLook);
        c = {
          pos: v3(OFF.acid.x + lerp(0.35, -0.25, u), lerp(-0.28, -0.34, u), lerp(2.25, 1.92, u)),
          look: v3(OFF.acid.x - 0.02, -0.40, 0.08),
          fov: t >= 18.6 && t < 19.2 ? crashZoom(t, 18.6, 0.22, 46, 39, { overshoot: 0.12 }) : lerp(44, 40, u),
          roll: 0,
        };
        break;
      }
      case 'exitLook': {
        // Side-tracking toward the pyloric exit valve as gum glides up & out right!
        const u = ease(t, J.exitLook, J.gutFull);
        c = {
          pos: v3(OFF.acid.x + lerp(-0.18, 0.65, u), lerp(-0.24, -0.16, u), lerp(2.85, 2.95, u)),
          look: v3(OFF.acid.x + lerp(0.05, 0.45, u), lerp(-0.38, -0.32, u), 0.08),
          fov: 46,
          roll: 0,
        };
        break;
      }
      case 'gutFull': {
        // Clean reveal of real glossy crimson BodyParts3D intestines!
        c = orbitReveal(t, J.gutFull, J.wave, v3(OFF.gut.x, 0.0, 0), {
          radius0: 3.95, radius1: 3.55, height0: 0.28, height1: 0.16,
          arc0: -0.25, arc1: 0.22, fov0: 48, fov1: 46, rollAmp: 0.008,
        });
        break;
      }
      case 'wave': {
        // Ride-along camera chasing tiny gum as peristalsis waves squeeze directly behind it!
        const u = ease(t, J.wave, J.corn);
        c = {
          pos: v3(OFF.wave.x + lerp(-1.35, 0.22, u), lerp(0.28, 0.12, u), lerp(2.65, 2.35, u)),
          look: v3(OFF.wave.x + lerp(-1.25, 0.22, u), 0.0, 0.04),
          fov: 46,
          roll: 0,
        };
        break;
      }
      case 'corn': {
        // Continues ride-along tracking corn kernels + seeds beside the gum!
        const u = ease(t, J.corn, J.block);
        c = {
          pos: v3(OFF.wave.x + lerp(0.22, 1.38, u), lerp(0.12, 0.22, u), lerp(2.35, 2.58, u)),
          look: v3(OFF.wave.x + lerp(0.22, 1.38, u), -0.02, 0.04),
          fov: 46,
          roll: 0,
        };
        break;
      }
      case 'block': {
        // Tight dramatic shot on jammed cluster of gum wads & coins!
        const u = ease(t, J.block, J.toilet);
        c = {
          pos: v3(OFF.block.x + lerp(-0.35, 0.35, u), lerp(0.18, 0.10, u), lerp(2.75, 2.35, u)),
          look: v3(OFF.block.x, 0.0, 0),
          fov: 46,
          roll: lerp(-0.015, 0.015, u),
        };
        break;
      }
      case 'toilet': {
        // SIGNATURE ZACK D. FILMS PAYOFF: unmistakable glossy white porcelain toilet in clean elevated 3/4 view!
        const u = ease(t, J.toilet, J.outro);
        c = {
          pos: v3(OFF.toilet.x + lerp(0.92, 0.48, u), lerp(1.92, 1.66, u), lerp(2.10, 1.78, u)),
          look: v3(OFF.toilet.x, -0.05, -0.12),
          fov: lerp(46, 44, u),
          roll: 0,
        };
        break;
      }
      case 'outro': {
        const u = ease(t, J.outro, J.outroCU);
        c = {
          pos: v3(lerp(-0.24, 0.22, u), lerp(1.52, 1.50, u), lerp(2.05, 1.88, u)),
          look: v3(0.0, 1.44, -0.35),
          fov: 44,
          roll: 0,
        };
        break;
      }
      default: { // outroCU -> warm close smirk looping smoothly to Frame 1
        const u = ease(t, J.outroCU, END);
        c = {
          pos: v3(lerp(0.22, 0.55, u), lerp(1.50, 1.56, u), lerp(1.88, 1.58, u)),
          look: v3(0.0, 1.50, -0.32),
          fov: lerp(42, 42, u),
          roll: 0,
        };
        break;
      }
    }

    c.pos.add(drift.pos).add(shk);
    c.look.addScaledVector(shk, 0.25);
    c.roll = (c.roll || 0) + drift.roll;
    return c;
  }

  function update(t, camera) {
    const s = activeSet(t);
    const inHost    = s === 'hook' || s === 'gutWorry' || s === 'relax' || s === 'outro' || s === 'outroCU';
    const inStom    = s === 'stomach3d';
    const inEsoph   = s === 'esoph';
    const inAcid    = s === 'acid' || s === 'acidMac' || s === 'exitLook';
    const inGutFull = s === 'gutFull';
    const inWave    = s === 'wave' || s === 'corn';
    const inBlock   = s === 'block';
    const inToilet  = s === 'toilet';

    hStudio.root.visible = inHost;
    sWhole.root.visible  = inStom;
    esoph.root.visible   = inEsoph;
    acidCut.root.visible = inAcid;
    gutFull.root.visible = inGutFull;
    tunnel.root.visible  = inWave;
    block.root.visible   = inBlock;
    toilet.root.visible  = inToilet;
    host.root.visible    = inHost;

    let focusTarget = v3(0, 1.48, -0.35);
    let subjects = [], focus = [], actors = [];

    if (inHost) {
      hStudio.update(t);
      host.root.position.set(0, 0, -0.35);
      let bodyRotY = 0.0;
      let lookPt = camera ? camera.position.clone() : v3(0, 1.5, 2.0);
      let arms = { L: { fk: [0.16, 0.14, 0.34, 0] }, R: { fk: [0.16, 0.14, 0.34, 0] } };
      let handTargets = null;

      if (s === 'hook') {
        bodyRotY = 0.18;
        if (t < 0.72) {
          arms = { L: { fk: [0.12, 0.14, 0.28, 0] }, R: { fk: [0.72, 0.18, 0.58, 0], grip: 0.78 } };
          handTargets = { R: { target: hStudio.gumPos.clone().add(v3(0.06, -0.035, 0.045)), weight: 0.94, clavicleLift: 0.22 } };
          lookPt = hStudio.gumPos.clone();
        } else {
          const p = smooth(ramp(t, 0.72, 1.15));
          arms = { L: { fk: [0.12, 0.14, 0.28, 0] }, R: { fk: [0.55, 0.15, 0.45, 0] } };
          handTargets = {
            R: { target: v3(lerp(0.12, 0.04, p), lerp(1.46, 1.38, p), -0.18), weight: 0.90 },
          };
        }
      } else if (s === 'gutWorry') {
        // EXACT Zack D. Films pose: looking DOWN at stomach, hands clutching gut in worry!
        bodyRotY = -0.06;
        lookPt = v3(0.0, 0.95, 0.12);
        handTargets = {
          L: { target: v3(-0.08, 1.16, -0.14), weight: 0.94 },
          R: { target: v3(0.08, 1.14, -0.13), weight: 0.94 },
        };
      } else if (s === 'relax') {
        bodyRotY = 0.04;
        arms = { L: { fk: [0.14, 0.16, 0.28, 0], spread: 0.3 }, R: { fk: [0.16, 0.16, 0.30, 0], spread: 0.3 } };
      } else {
        // Warm playful outro
        const w = Math.sin(t * 3.8) * 0.04;
        handTargets = { R: { target: v3(0.24 + w, 1.24, -0.05), weight: 0.80 } };
        arms = { L: { fk: [0.22, 0.16, 0.36, 0] }, R: { fk: [0.55, 0.22, 0.55, 0], point: 0.7 } };
      }

      host.root.rotation.set(0, bodyRotY, 0);
      const expr = snapExpr(EXPR_KEYS, t, { snapDur: 0.10 });
      const lk = eyelineLead(t, () => lookPt, { lead: 0.10 });
      updateRiggedHost(host, t, { expr, arms, look: lk }, { grounds, lookTarget: lk, lookWeight: s === 'gutWorry' ? 0.95 : 0.72, handTargets, rootPosFn: () => v3(0, 0, -0.35) });
      focusTarget = v3(0, 1.48, -0.35);
      subjects = [['host_face', focusTarget, host.root]];
      focus = [['host_face', focusTarget, host.root, 0.90]];
      actors = [['host', host.root, { air: false }]];
    }

    if (inStom)    { sWhole.update(t);  focusTarget = v3(OFF.stomach.x, 0.0, 0); }
    if (inEsoph)   { esoph.update(t);   focusTarget = esoph.gum.getWorldPosition(v3()); }
    if (inAcid)    { acidCut.update(t); focusTarget = acidCut.gum.getWorldPosition(v3()); }
    if (inGutFull) { gutFull.update(t); focusTarget = v3(OFF.gut.x, 0.0, 0); }
    if (inWave)    { tunnel.update(t);  focusTarget = tunnel.gum.getWorldPosition(v3()); }
    if (inBlock)   { block.update(t);   focusTarget = v3(OFF.block.x, 0.0, 0); }
    if (inToilet)  { toilet.update(t);  focusTarget = v3(OFF.toilet.x, -0.18, 0.04); }

    return { focusDist: applyFocus(camera, focusTarget), subjects, focus, actors };
  }

  function film(t, camera) {
    return {
      focus: applyFocus(camera, camRaw(t).look, { minDist: 0.20 }),
      aperture: 0.0020,
      exposure: 1.06,
      bloomP: [1.55, 0.08, 0.35], // clean film look, zero neon glow haze!
      sat: 1.12,
      con: 1.05,
      vig: 0.10,
      water: false, mirror: false, under: false,
      motionBlurStrength: 0.65,
    };
  }

  // Rule 29: ZERO UI banners, ZERO text boxes, ZERO bottom pills!
  function overlay() {}

  return {
    scene,
    camRaw,
    update,
    film,
    overlay,
    ready: Promise.all([sWhole.ready, gutFull.ready]),
    captionY: 0.72,
    captionStyle: 'zack', // sleek clean white sentence-case captions!
    objectMotionBlur: false, // rely on real shutter-clamped multi-pass blur for crystal clean silhouettes!
    title: null,
    hilite: new Set([]),
    cta: null,
  };
}
