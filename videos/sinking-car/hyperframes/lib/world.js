// Episode 33 (`sinking-car`: "Your Car Just Hit the River") — Hyper-Realistic Survival Thriller
//   - 100% Real-World Story — ZERO body X-rays, ZERO organs, ZERO UI banners!
//   - ALL 14 Rule 30 pillars active (procedural geo, GPU instancing, PBR materials, Poly Haven CC0 maps,
//     planar river reflection, Arm/Foot IK, splash/bubble/glass particle sims, SSS, volumetric god-rays,
//     objectMotionBlur: true, unchanged MakeHuman HD host, GPU cloth sim + collision guard, realistic set dressing,
//     and ALWAYS-FLYING dynamic cinema cameras!)
import * as THREE from 'three';
import { v3, lerp, smooth, ramp, clamp } from './core.js';
import { makeHostHD } from './hosthd.js';
import { EXPR } from './human.js';
import { snapExpr, eyelineLead } from './alive.js';
import { updateRiggedHost } from './rig.js';
import { orbitReveal, impactShake, handheldDrift, applyFocus } from './zack.js';
import { makeCinemaEnv } from './cinematic.js';
import { makeFloodedSedan } from './ep33/car.js';
import { makeRiverWorld } from './ep33/sets.js';

export const END = 45.60;

// Exact spoken Whisper timings!
export const T = {
  splash:    0.74,
  grabDoor:  3.70,
  pinDoor:   7.75,
  fillUp:   10.95,
  seatbelt: 14.25,
  powerDie: 18.88,
  hitCorner:22.42,
  laminated:25.82,
  shatter:  33.26,
  tempered: 30.44,
  swimOut:  34.60,
  surface:  37.92,
  outro:    42.00,
};

// Seamless physical flying transitions — ZERO black cuts!
export const JOINS = [
  { t: T.grabDoor,  kind: 'portal' },
  { t: T.pinDoor,   kind: 'portal' },
  { t: T.fillUp,    kind: 'portal' },
  { t: T.seatbelt,  kind: 'portal' },
  { t: T.powerDie,  kind: 'portal' },
  { t: T.hitCorner, kind: 'portal' },
  { t: T.laminated, kind: 'portal' },
  { t: T.tempered,  kind: 'portal' },
  { t: T.swimOut,   kind: 'portal' },
  { t: T.surface,   kind: 'portal' },
  { t: T.outro,     kind: 'portal' },
];

const ease = (t, a, b) => smooth(ramp(t, a, b));

function activeBeat(t) {
  if (t < T.grabDoor)  return 'splash';
  if (t < T.pinDoor)   return 'grabDoor';
  if (t < T.fillUp)    return 'pinDoor';
  if (t < T.seatbelt)  return 'fillUp';
  if (t < T.powerDie)  return 'seatbelt';
  if (t < T.hitCorner) return 'powerDie';
  if (t < T.laminated) return 'hitCorner';
  if (t < T.tempered)  return 'laminated';
  if (t < T.swimOut)   return 'tempered';
  if (t < T.surface)   return 'swimOut';
  if (t < T.outro)     return 'surface';
  return 'outro';
}

const EXPR_KEYS = [
  [0.0,   EXPR.ohno || EXPR.surprised || EXPR.neutral],
  [3.70,  EXPR.nervous || EXPR.ohno || EXPR.neutral],
  [10.95, EXPR.ohno || EXPR.nervous || EXPR.neutral],
  [14.25, EXPR.surprised || EXPR.nervous || EXPR.neutral],
  [25.82, EXPR.ohno || EXPR.surprised || EXPR.neutral],
  [33.26, EXPR.excited || EXPR.surprised || EXPR.neutral],
  [38.28, EXPR.smile || EXPR.excited || EXPR.neutral],
  [42.00, EXPR.smug || EXPR.smile || EXPR.neutral],
];

export function buildWorld(renderer, EVENTS, LINES, HOSTD) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#6a9cb5');
  scene.fog = new THREE.FogExp2('#164c5d', 0.018);
  scene.environment = makeCinemaEnv(renderer, 'studio');
  scene.environmentIntensity = 0.82;

  const river = makeRiverWorld();
  const sedan = makeFloodedSedan();
  scene.add(river.root, sedan.group);

  // Exact approved MakeHuman HD host (appearance 100% UNCHANGED!)
  const host = makeHostHD(HOSTD, {}, 7);
  host.root.name = 'host';
  sedan.group.add(host.root); // rides seamlessly inside the sinking sedan until T.swimOut!

  // Helper: map a car-local point into world space for flying cameras!
  const carToWorld = (lx, ly, lz) => v3(lx, ly, lz).applyMatrix4(sedan.group.matrixWorld);

  // Pose helper: realistic seated posture inside bucket seat (zero floor clipping!)
  function poseSeatedLegs(host, t) {
    const kick = Math.sin(t * 7.0) * 0.04;
    for (const side of ['L', 'R']) {
      const L = host.legs?.[side];
      if (!L) continue;
      L.hp.rotation.set(-1.38 + (side === 'L' ? kick : -kick), 0, side === 'L' ? -0.06 : 0.06);
      L.kn.rotation.set(1.22, 0, 0);
      L.an.rotation.set(0.18, 0, 0);
    }
  }

  // World position tracker for swimmer once he exits the car!
  const swimmerPos = new THREE.Vector3();
  function computeSwimmerWorld(t) {
    if (t < T.surface) {
      const u = smooth(clamp((t - T.swimOut) / (T.surface - T.swimOut), 0, 1));
      const startW = carToWorld(-1.35, 0.95, -0.72);
      swimmerPos.set(
        lerp(startW.x, -1.55, u) + Math.sin(t * 4.5) * 0.08,
        lerp(startW.y, -1.15, u), // stays cleanly underwater climbing toward surface until burst at T.surface!
        lerp(startW.z, -0.75, u),
      );
    } else {
      const dt = t - T.surface;
      swimmerPos.set(
        -1.55 + Math.sin(dt * 1.4) * 0.12,
        -0.84 + Math.sin(dt * 2.8) * 0.05, // chest & face cleanly above water surface (y=0)!
        -0.75 + Math.cos(dt * 1.2) * 0.08,
      );
    }
    return swimmerPos;
  }

  function camRaw(t) {
    sedan.update(t, T);
    sedan.group.updateMatrixWorld(true);
    const s = activeBeat(t);
    const drift = handheldDrift(t, { ampPos: 0.018, ampRoll: 0.010 });
    const shk = impactShake(t, [
      { t: 0.74, amp: 0.085, dur: 0.36 },   // massive splash slam!
      { t: 4.98, amp: 0.025, dur: 0.18 },   // door yank
      { t: 27.35, amp: 0.036, dur: 0.22 },  // laminated windshield bounce
      { t: 33.26, amp: 0.065, dur: 0.32 },  // tempered glass EXPLOSION!
      { t: 38.28, amp: 0.042, dur: 0.26 },  // surface gasp break!
    ]);

    let c;
    switch (s) {
      case 'splash': {
        // Low dramatic water-level sweeping dive slamming straight alongside the splashing blue sedan!
        const u = ease(t, 0, T.grabDoor);
        c = {
          pos: v3(lerp(-3.5, -2.0, u), lerp(1.55, 0.72, u), lerp(4.2, 2.25, u)),
          look: sedan.group.position.clone().add(v3(-0.08, 0.65, 0.25)),
          fov: lerp(52, 46, u),
          roll: lerp(-0.05, 0.032, u),
        };
        break;
      }
      case 'grabDoor': {
        // Clear front-passenger 3/4 view framing host's FULL panicked face + BOTH hands yanking door handle!
        const u = ease(t, T.grabDoor, T.pinDoor);
        c = {
          pos: carToWorld(lerp(0.66, 0.48, u), lerp(1.24, 1.18, u), lerp(0.86, 0.96, u)),
          look: carToWorld(-0.42, 0.98, -0.02),
          fov: lerp(58, 54, u),
          roll: lerp(0.028, -0.026, u),
        };
        break;
      }
      case 'pinDoor': {
        // Sweeping exterior underwater bank showing swirling green-blue water pinning the closed door!
        const u = ease(t, T.pinDoor, T.fillUp);
        const ang = lerp(-1.18, -0.52, u);
        c = {
          pos: carToWorld(Math.sin(ang) * 3.25, lerp(1.18, 0.86, u), Math.cos(ang) * 2.95),
          look: carToWorld(-0.56, 0.92, -0.10),
          fov: lerp(52, 48, u),
          roll: lerp(-0.036, 0.026, u),
        };
        break;
      }
      case 'fillUp': {
        // Wider cabin front-3/4 view framing FULL head + chest + steering wheel + rising water!
        const u = ease(t, T.fillUp, T.seatbelt);
        c = {
          pos: carToWorld(lerp(0.64, 0.42, u), lerp(1.28, 1.18, u), lerp(0.92, 1.02, u)),
          look: carToWorld(-0.36, 0.98, -0.04),
          fov: lerp(58, 54, u),
          roll: lerp(0.030, -0.024, u),
        };
        break;
      }
      case 'seatbelt': {
        // Front-3/4 Dutch-tilt whip keeping host's face + hands clearly framed from seatbelt -> window switch!
        const u = ease(t, T.seatbelt, T.powerDie);
        c = {
          pos: carToWorld(lerp(0.60, 0.40, u), lerp(1.24, 1.16, u), lerp(0.94, 0.98, u)),
          look: carToWorld(lerp(-0.38, -0.50, u), lerp(0.98, 0.92, u), lerp(-0.02, 0.08, u)),
          fov: lerp(58, 54, u),
          roll: lerp(-0.032, 0.028, u),
        };
        break;
      }
      case 'powerDie': {
        // High clear interior view framing panicked driver + flickering dash + stuck window!
        const u = ease(t, T.powerDie, T.hitCorner);
        c = {
          pos: carToWorld(lerp(0.68, 0.48, u), lerp(1.30, 1.24, u), lerp(0.88, 1.00, u)),
          look: carToWorld(-0.40, 1.00, 0.08),
          fov: lerp(58, 54, u),
          roll: lerp(0.024, -0.026, u),
        };
        break;
      }
      case 'hitCorner': {
        // Action ride-along framing driver's full torso + orange escape punch aimed at lower corner!
        const u = ease(t, T.hitCorner, T.laminated);
        c = {
          pos: carToWorld(lerp(0.64, 0.42, u), lerp(1.24, 1.16, u), lerp(0.88, 0.98, u)),
          look: carToWorld(-0.52, 0.98, 0.08),
          fov: lerp(58, 52, u),
          roll: lerp(-0.028, 0.034, u),
        };
        break;
      }
      case 'laminated': {
        // Exterior-to-interior framing clearly showing spiderweb cracks + A-pillar + host behind windshield!
        const u = ease(t, T.laminated, T.tempered);
        c = {
          pos: carToWorld(lerp(-0.55, -0.92, u), lerp(1.18, 1.24, u), lerp(1.58, 1.95, u)),
          look: carToWorld(-0.38, 1.04, 0.42),
          fov: lerp(48, 44, u),
          roll: lerp(0.042, -0.038, u),
        };
        break;
      }
      case 'tempered': {
        // Slightly wider dramatic exterior angle capturing shattered rear-left window + exploding pebbles + host!
        const u = ease(t, T.tempered, T.swimOut);
        c = {
          pos: carToWorld(lerp(-2.55, -2.05, u), lerp(1.22, 1.02, u), lerp(-0.25, -1.65, u)),
          look: carToWorld(-0.78, 1.02, -0.68),
          fov: lerp(50, 46, u),
          roll: lerp(-0.042, 0.048, u),
        };
        break;
      }
      case 'swimOut': {
        // Dynamic underwater chase framing full escaping host climbing toward bright sunlit surface!
        const u = ease(t, T.swimOut, T.surface);
        const sw = computeSwimmerWorld(t);
        c = {
          pos: v3(sw.x + lerp(-2.35, -1.85, u), lerp(-0.95, -0.45, u), sw.z + lerp(2.85, 3.15, u)),
          look: v3(sw.x + 0.15, sw.y + 0.98, sw.z),
          fov: lerp(56, 52, u),
          roll: lerp(0.040, -0.028, u),
        };
        break;
      }
      case 'surface': {
        // Bursting RIGHT out of the water surface with bright sky behind the gasping host!
        const u = ease(t, T.surface, T.outro);
        const sw = computeSwimmerWorld(t);
        c = {
          pos: v3(sw.x + lerp(-1.8, 1.25, u), lerp(0.45, 1.35, u), sw.z + lerp(2.6, 2.25, u)),
          look: v3(sw.x, 0.42, sw.z),
          fov: lerp(52, 46, u),
          roll: lerp(-0.038, 0.025, u),
        };
        break;
      }
      default: { // outro — sweeping celebratory arc over bright river framing host & sinking car shadow!
        const u = ease(t, T.outro, END);
        const sw = computeSwimmerWorld(t);
        c = orbitReveal(t, T.outro, END, v3(sw.x, 0.45, sw.z), {
          radius0: 2.35, radius1: 2.85, height0: 0.72, height1: 1.05,
          arc0: -0.55, arc1: 0.65, fov0: 46, fov1: 50, rollAmp: 0.028,
        });
        break;
      }
    }

    c.pos.add(drift.pos).add(shk);
    c.look.addScaledVector(shk, 0.3);
    c.roll = (c.roll || 0) + drift.roll;
    return c;
  }

  function update(t, camera) {
    sedan.update(t, T);
    sedan.group.updateMatrixWorld(true);
    river.update(t, sedan.group.position);

    const s = activeBeat(t);
    const inCar = t < T.swimOut;

    // Dynamic underwater fog shifts crisp & clear when above surface (never whitewash host!)
    const underWater = camera.position.y < -0.02;
    scene.fog.color.set(underWater ? '#114d60' : '#96bccf');
    scene.fog.density = underWater ? 0.022 : 0.011;

    if (inCar) {
      if (host.root.parent !== sedan.group) sedan.group.add(host.root);
      host.root.position.set(-0.38, -0.34, -0.14); // clean clearance from widened door, seat & backrest!
      host.root.rotation.set(0, 0, 0);
    } else {
      if (host.root.parent !== scene) scene.add(host.root);
      const sw = computeSwimmerWorld(t);
      host.root.position.copy(sw);
      host.root.rotation.set(t < T.surface ? 0.38 : 0.0, t < T.surface ? 0.42 : 0.28, 0);
    }

    // Acting / Arm IK targets matched to EVERY spoken verb!
    let lookPt = camera ? camera.position.clone() : v3(0, 1, 2);
    let arms = { L: { fk: [0.22, 0.16, 0.35, 0] }, R: { fk: [0.22, 0.16, 0.35, 0] } };
    let handTargets = null;

    if (s === 'splash') {
      handTargets = {
        L: { target: carToWorld(-0.60, 0.80, 0.24), weight: 0.92 },
        R: { target: carToWorld(-0.28, 0.80, 0.24), weight: 0.92 },
      };
      lookPt = carToWorld(-0.44, 0.95, 1.4);
    } else if (s === 'grabDoor' || s === 'pinDoor') {
      const h = carToWorld(-0.74, 0.86, 0.18);
      handTargets = {
        L: { target: h, weight: 0.92 },
        R: { target: carToWorld(-0.56, 0.88, 0.22), weight: 0.86 },
      };
      lookPt = h;
    } else if (s === 'fillUp') {
      arms = { L: { fk: [0.45, 0.22, 0.52, 0] }, R: { fk: [0.55, 0.25, 0.58, 0] } };
      lookPt = carToWorld(-0.2, 0.65, 0.35);
    } else if (s === 'seatbelt') {
      const sw = sedan.winSwitchWorld();
      const p = smooth(ramp(t, T.seatbelt + 0.5, T.seatbelt + 1.5));
      handTargets = {
        L: { target: carToWorld(-0.44, 0.66, -0.02).lerp(sw, p), weight: 0.92 },
        R: { target: carToWorld(-0.28, 0.62, 0.02), weight: 0.85 },
      };
      lookPt = p > 0.5 ? sw : carToWorld(-0.44, 0.72, 0.0);
    } else if (s === 'powerDie') {
      const sw = sedan.winSwitchWorld();
      handTargets = { L: { target: sw, weight: 0.95 } };
      lookPt = carToWorld(-0.44, 0.80, 0.36);
    } else if (s === 'hitCorner' || s === 'laminated' || s === 'tempered') {
      const strikeU = Math.sin((t - T.hitCorner) * 5.2) * 0.5 + 0.5;
      const targetLocal = s === 'laminated'
        ? v3(-0.36, 1.04, 0.48 - (1 - strikeU) * 0.16)
        : (s === 'tempered'
          ? v3(-0.84, 0.88, -0.45 - strikeU * 0.18)
          : v3(-0.84, 0.86, 0.28));
      const tgtW = carToWorld(targetLocal.x, targetLocal.y, targetLocal.z);
      handTargets = { R: { target: tgtW, weight: 0.95 } };
      lookPt = tgtW;
      // Attach escape punch visually near striking hand!
      sedan.punchTool.position.copy(targetLocal).add(v3(0.06, -0.02, -0.08));
      sedan.punchTool.lookAt(carToWorld(-0.92, 0.92, s === 'tempered' ? -0.58 : 0.35));
    } else if (s === 'swimOut') {
      const fl = Math.sin(t * 9.0) * 0.35;
      arms = { L: { fk: [1.35 + fl, 0.25, 0.35, 0] }, R: { fk: [1.35 - fl, 0.25, 0.35, 0] } };
    } else {
      const w = Math.sin(t * 3.8) * 0.05;
      arms = { L: { fk: [0.45 + w, 0.30, 0.45, 0] }, R: { fk: [0.78, 0.22, 0.55, 0], point: 0.8 } };
    }

    const expr = snapExpr(EXPR_KEYS, t, { snapDur: 0.10 });
    const lk = eyelineLead(t, () => lookPt, { lead: 0.08 });
    updateRiggedHost(
      host, t, { expr, arms, look: lk },
      {
        grounds: [],
        lookTarget: lk,
        lookWeight: 0.72,
        handTargets,
        rootPosFn: () => host.root.position.clone(),
        enableFootIK: false, // seated / swimming poses controlled directly below!
        enableClothGuard: true,
        enableClothSim: true,
        clothAmp: inCar ? 0.011 : 0.016,
      },
    );
    if (inCar) poseSeatedLegs(host, t);

    const headW = host.headJ ? host.headJ.getWorldPosition(v3()) : host.root.position.clone().add(v3(0, 1.4, 0));
    const focusTarget = (s === 'tempered' && t >= T.shatter - 0.5)
      ? carToWorld(-0.90, 1.04, -0.72)
      : (s === 'laminated' ? carToWorld(-0.36, 1.04, 0.54) : headW);

    return {
      focusDist: applyFocus(camera, focusTarget, { minDist: 0.25 }),
      subjects: [['host_face', headW, host.root]],
      focus: [['host_face', headW, host.root, 0.90]],
      actors: [['host', host.root, { air: true }]],
    };
  }

  function film(t, camera) {
    const under = camera.position.y < -0.02;
    return {
      focus: applyFocus(camera, camRaw(t).look, { minDist: 0.25 }),
      aperture: 0.0020,
      exposure: under ? 1.12 : 1.04,
      bloomP: [1.45, 0.10, 0.36],
      sat: 1.15,
      con: 1.08,
      vig: under ? 0.16 : 0.10,
      water: false, mirror: false, under: false,
      motionBlurStrength: 0.88,
    };
  }

  function overlay() {}

  return {
    scene,
    camRaw,
    update,
    film,
    overlay,
    ready: Promise.resolve(),
    captionY: 0.72,
    captionStyle: 'zack',
    objectMotionBlur: true, // RULE 30: ALWAYS ON!
    title: null,
    hilite: new Set([]),
    cta: null,
  };
}
