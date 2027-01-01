// "Swallowed Gum: The 7-Year Lie" — Episode 32 (Rule 29 + Rule 30: FULL 14-PILLAR STACK + ALWAYS-FLYING CAMERAS!)
//   - ALWAYS FLYING, banking, swooping, orbiting, diving, and chasing the action — ZERO steady slow drifts!
//   - ALL 14 pillars active: procedural geo, GPU instancing, PBR materials, PBR texturing (Poly Haven CC0!),
//     planar reflections, arm/foot IK, particle sim, dual-lobe SSS, volumetric lighting, per-object motion blur (`true`!),
//     character sculpting (MakeHuman HD look UNCHANGED!), GPU cloth sim + collision guard, minimal modern set dressing!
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

export const J = {
  gutWorry:  2.25,
  stomach3d: 4.74,
  relax:     9.44,
  esoph:    12.10,
  acid:     14.01,
  acidMac:  18.60,
  exitLook: 22.28,
  gutFull:  25.91,
  wave:     28.52,
  corn:     33.85,
  block:    37.97,
  toilet:   43.69,
  outro:    46.47,
  outroCU:  50.60,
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
  scene.environmentIntensity = 0.74;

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

  // RULE 30: ALWAYS-FLYING DYNAMIC CAMERA CHOREOGRAPHY — swooping, diving, banking, orbiting every single beat!
  function camRaw(t) {
    const s = activeSet(t);
    const drift = handheldDrift(t, { ampPos: 0.016, ampRoll: 0.008 });
    const shk = impactShake(t, [
      { t: 0.85, amp: 0.026, dur: 0.24 },
      { t: 14.85, amp: 0.030, dur: 0.28 },
      { t: 44.35, amp: 0.022, dur: 0.22 },
    ]);

    let c;
    switch (s) {
      case 'hook': {
        // Energetic spiral fly-in arcing tightly around the hand raising tiny gum to open mouth!
        const u = ease(t, 0, J.gutWorry);
        const ang = lerp(-0.52, 0.34, u);
        const r = lerp(2.45, 1.62, u);
        c = {
          pos: v3(Math.sin(ang) * r, lerp(1.22, 1.66, u), -0.32 + Math.cos(ang) * r),
          look: v3(0.0, lerp(1.44, 1.54, u), -0.32),
          fov: lerp(48, 40, u),
          roll: lerp(0.048, -0.028, u),
        };
        break;
      }
      case 'gutWorry': {
        // Fast curved crane dive sweeping across the host's panicked face down to clutching hands!
        const u = ease(t, J.gutWorry, J.stomach3d);
        const ang = lerp(0.45, -0.42, u);
        const r = lerp(2.25, 1.75, u);
        c = {
          pos: v3(Math.sin(ang) * r, lerp(1.78, 1.18, u), -0.32 + Math.cos(ang) * r),
          look: v3(0.0, lerp(1.48, 1.18, u), -0.30),
          fov: lerp(46, 42, u),
          roll: lerp(-0.032, 0.038, u),
        };
        break;
      }
      case 'stomach3d': {
        // Sweeping 115-degree diving crane orbit flying right across the glossy crimson BodyParts3D stomach!
        c = orbitReveal(t, J.stomach3d, J.relax, v3(OFF.stomach.x, lerp(0.18, -0.18, ease(t, J.stomach3d, J.relax)), 0), {
          radius0: 4.10, radius1: 2.55, height0: 1.05, height1: -0.25,
          arc0: -0.95, arc1: 1.05, fov0: 50, fov1: 42, rollAmp: 0.036,
        });
        break;
      }
      case 'relax': {
        // Energetic whip-pullback sweeping across the smiling host & plant/slat studio dressing!
        const u = ease(t, J.relax, J.esoph);
        const ang = lerp(-0.55, 0.48, u);
        const r = lerp(1.65, 2.38, u);
        c = {
          pos: v3(Math.sin(ang) * r, lerp(1.68, 1.38, u), -0.35 + Math.cos(ang) * r),
          look: v3(0.0, lerp(1.52, 1.44, u), -0.35),
          fov: lerp(40, 48, u),
          roll: lerp(0.030, -0.024, u),
        };
        break;
      }
      case 'esoph': {
        // High-speed FPV vertical CHASE DIVE plunging straight down beside the falling gum!
        const u = ease(t, J.esoph, J.acid);
        c = {
          pos: v3(OFF.esoph.x + lerp(-0.95, 0.78, u), lerp(1.38, -1.05, u), lerp(2.95, 2.25, u)),
          look: v3(OFF.esoph.x + 0.06, lerp(0.88, -0.92, u), 0.02),
          fov: lerp(50, 44, u),
          roll: lerp(-0.055, 0.052, u),
        };
        break;
      }
      case 'acid': {
        // Sweeping crane dive straight down into the golden acid pool + banking recoil on impact!
        const u = ease(t, J.acid, J.acidMac);
        const ang = lerp(-0.48, 0.36, u);
        const r = lerp(4.25, 3.05, u);
        c = {
          pos: v3(OFF.acid.x + Math.sin(ang) * r, lerp(0.95, -0.22, u), Math.cos(ang) * r),
          look: v3(OFF.acid.x + lerp(-0.12, 0.08, u), lerp(0.32, -0.38, u), 0.06),
          fov: lerp(50, 44, u),
          roll: lerp(-0.042, 0.036, u),
        };
        break;
      }
      case 'acidMac': {
        // Fast curved macro FLY-BY skimming straight across the fizzy golden acid meniscus around the gum!
        const u = ease(t, J.acidMac, J.exitLook);
        const ang = lerp(0.68, -0.58, u);
        const r = lerp(2.38, 1.72, u);
        c = {
          pos: v3(OFF.acid.x + Math.sin(ang) * r, lerp(-0.08, -0.44, u), Math.cos(ang) * r),
          look: v3(OFF.acid.x - 0.02, -0.44, 0.08),
          fov: t >= 18.6 && t < 19.25 ? crashZoom(t, 18.6, 0.24, 50, 38, { overshoot: 0.14 }) : lerp(46, 39, u),
          roll: lerp(0.045, -0.042, u),
        };
        break;
      }
      case 'exitLook': {
        // Dynamic lateral swoop chasing the gum flying toward the right pyloric exit!
        const u = ease(t, J.exitLook, J.gutFull);
        c = {
          pos: v3(OFF.acid.x + lerp(-0.78, 1.25, u), lerp(-0.12, 0.22, u), lerp(2.95, 2.35, u)),
          look: v3(OFF.acid.x + lerp(-0.02, 0.58, u), lerp(-0.42, -0.26, u), 0.08),
          fov: lerp(48, 42, u),
          roll: lerp(-0.035, 0.042, u),
        };
        break;
      }
      case 'gutFull': {
        // Rapid 125-degree high-to-low sweeping orbit zooming right into the coiled glossy intestines!
        c = orbitReveal(t, J.gutFull, J.wave, v3(OFF.gut.x, lerp(0.12, -0.10, ease(t, J.gutFull, J.wave)), 0), {
          radius0: 4.55, radius1: 2.75, height0: 1.15, height1: -0.20,
          arc0: -1.05, arc1: 1.12, fov0: 52, fov1: 42, rollAmp: 0.042,
        });
        break;
      }
      case 'wave': {
        // Banked FPV fly-along racing beside the traveling peristalsis pinch wave pushing the gum!
        const u = ease(t, J.wave, J.corn);
        c = {
          pos: v3(OFF.wave.x + lerp(-1.85, 0.48, u), lerp(0.72, -0.22, u) + Math.sin(u * Math.PI * 2) * 0.22, lerp(2.85, 1.98, u)),
          look: v3(OFF.wave.x + lerp(-1.35, 0.25, u), 0.0, 0.04),
          fov: lerp(50, 42, u),
          roll: Math.sin(u * Math.PI * 2) * 0.055,
        };
        break;
      }
      case 'corn': {
        // Whipping roller-coaster arc weaving across corn kernels, seeds & gum!
        const u = ease(t, J.corn, J.block);
        c = {
          pos: v3(OFF.wave.x + lerp(0.05, 1.92, u), lerp(-0.24, 0.62, u) - Math.sin(u * Math.PI) * 0.25, lerp(2.05, 2.75, u)),
          look: v3(OFF.wave.x + lerp(0.22, 1.48, u), -0.04, 0.04),
          fov: lerp(42, 50, u),
          roll: lerp(-0.048, 0.052, u),
        };
        break;
      }
      case 'block': {
        // Sweeping dramatic 90-degree Dutch-tilt push orbiting tightly across the gleaming coins & jammed wads!
        const u = ease(t, J.block, J.toilet);
        const ang = lerp(-0.78, 0.72, u);
        const r = lerp(2.95, 1.92, u);
        c = {
          pos: v3(OFF.block.x + Math.sin(ang) * r, lerp(0.68, -0.20, u), Math.cos(ang) * r),
          look: v3(OFF.block.x, 0.0, 0.06),
          fov: lerp(50, 40, u),
          roll: lerp(-0.065, 0.065, u),
        };
        break;
      }
      case 'toilet': {
        // Sweeping bathroom crane dive following the falling gum into the glossy porcelain bowl & corner!
        const u = ease(t, J.toilet, J.outro);
        const ang = lerp(0.85, -0.45, u);
        const r = lerp(2.65, 1.78, u);
        c = {
          pos: v3(OFF.toilet.x + Math.sin(ang) * r, lerp(2.15, 1.18, u), Math.cos(ang) * r),
          look: v3(OFF.toilet.x, lerp(0.22, -0.10, u), -0.12),
          fov: lerp(50, 42, u),
          roll: lerp(0.038, -0.032, u),
        };
        break;
      }
      case 'outro': {
        // Energetic sweeping pull-arc around the host & studio set dressing!
        const u = ease(t, J.outro, J.outroCU);
        const ang = lerp(-0.62, 0.44, u);
        const r = lerp(2.45, 1.95, u);
        c = {
          pos: v3(Math.sin(ang) * r, lerp(1.30, 1.66, u), -0.35 + Math.cos(ang) * r),
          look: v3(0.0, 1.46, -0.35),
          fov: lerp(48, 42, u),
          roll: lerp(-0.032, 0.028, u),
        };
        break;
      }
      default: { // outroCU -> sweeping spiral diving smoothly back into Frame 1 hook angle!
        const u = ease(t, J.outroCU, END);
        const ang = lerp(0.44, -0.52, u);
        const r = lerp(1.95, 2.45, u);
        c = {
          pos: v3(Math.sin(ang) * r, lerp(1.66, 1.22, u), -0.32 + Math.cos(ang) * r),
          look: v3(0.0, lerp(1.48, 1.44, u), -0.32),
          fov: lerp(42, 48, u),
          roll: lerp(0.028, 0.048, u),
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
          handTargets = { R: { target: v3(lerp(0.12, 0.04, p), lerp(1.46, 1.38, p), -0.18), weight: 0.90 } };
        }
      } else if (s === 'gutWorry') {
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
        const w = Math.sin(t * 3.8) * 0.04;
        handTargets = { R: { target: v3(0.24 + w, 1.24, -0.05), weight: 0.80 } };
        arms = { L: { fk: [0.22, 0.16, 0.36, 0] }, R: { fk: [0.55, 0.22, 0.55, 0], point: 0.7 } };
      }

      host.root.rotation.set(0, bodyRotY, 0);
      const expr = snapExpr(EXPR_KEYS, t, { snapDur: 0.10 });
      const lk = eyelineLead(t, () => lookPt, { lead: 0.10 });
      updateRiggedHost(
        host, t, { expr, arms, look: lk },
        {
          grounds,
          lookTarget: lk,
          lookWeight: s === 'gutWorry' ? 0.95 : 0.72,
          handTargets,
          rootPosFn: () => v3(0, 0, -0.35),
          enableFootIK: true,
          enableClothGuard: true,
          enableClothSim: true,
          clothAmp: 0.009,
        },
      );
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
    if (inToilet)  { toilet.update(t);  focusTarget = v3(OFF.toilet.x, -0.10, -0.04); }

    return { focusDist: applyFocus(camera, focusTarget), subjects, focus, actors };
  }

  function film(t, camera) {
    return {
      focus: applyFocus(camera, camRaw(t).look, { minDist: 0.20 }),
      aperture: 0.0022,
      exposure: 1.05,
      bloomP: [1.55, 0.08, 0.35],
      sat: 1.12,
      con: 1.05,
      vig: 0.11,
      water: false, mirror: false, under: false,
      motionBlurStrength: 0.82,
    };
  }

  function overlay() {}

  return {
    scene,
    camRaw,
    update,
    film,
    overlay,
    ready: Promise.all([sWhole.ready, gutFull.ready]),
    captionY: 0.72,
    captionStyle: 'zack',
    objectMotionBlur: true, // RULE 30: ALWAYS ON!
    title: null,
    hilite: new Set([]),
    cta: null,
  };
}
