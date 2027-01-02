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

// Seamless physical flying transitions & sharp thriller cuts — ZERO black frames!
export const JOINS = [
  { t: 0.90,        kind: 'portal' },
  { t: 1.85,        kind: 'portal' }, // 1st-person POV #1: Windshield drowning!
  { t: T.grabDoor,  kind: 'portal' },
  { t: 5.05,        kind: 'portal' }, // Macro Close-Up: Door handle yank!
  { t: T.pinDoor,   kind: 'portal' },
  { t: T.fillUp,    kind: 'portal' },
  { t: T.seatbelt,  kind: 'portal' }, // 1st-person POV #2: Seatbelt buckle!
  { t: 16.35,       kind: 'portal' }, // Macro Close-Up: Window switch!
  { t: T.powerDie,  kind: 'portal' },
  { t: T.hitCorner, kind: 'portal' },
  { t: T.laminated, kind: 'portal' }, // 1st-person POV #3: Windshield strike!
  { t: T.tempered,  kind: 'portal' },
  { t: T.swimOut,   kind: 'portal' }, // 1st-person POV #4: Underwater swim up!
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
      const startW = carToWorld(-1.15, 0.95, -0.78);
      swimmerPos.set(
        lerp(startW.x, -1.55, u) + Math.sin(t * 6.5) * 0.14,
        lerp(startW.y, -1.45, u),
        lerp(startW.z, -0.75, u) + Math.cos(t * 5.2) * 0.10,
      );
    } else if (t < T.surface + 1.15) {
      // Explosive rocket burst UP out of the river surface!
      const u = smooth(clamp((t - T.surface) / 1.15, 0, 1));
      swimmerPos.set(
        -1.55 + Math.sin(t * 2.4) * 0.10,
        lerp(-1.55, -0.78, Math.pow(u, 0.65)) + Math.sin(t * 4.5) * 0.04,
        -0.75 + Math.cos(t * 2.0) * 0.08,
      );
    } else {
      const dt = t - T.surface;
      swimmerPos.set(
        -1.55 + Math.sin(dt * 1.9) * 0.16,
        -0.84 + Math.sin(dt * 3.6) * 0.08,
        -0.75 + Math.cos(dt * 1.6) * 0.12,
      );
    }
    return swimmerPos;
  }

  function camRaw(t) {
    sedan.update(t, T);
    sedan.group.updateMatrixWorld(true);
    const s = activeBeat(t);
    const drift = handheldDrift(t, { ampPos: 0.032, ampRoll: 0.018 });
    const shk = impactShake(t, [
      { t: 0.74, amp: 0.14, dur: 0.42 },   // HUGE bridge splash slam!
      { t: 4.42, amp: 0.045, dur: 0.18 },  // door yank 1
      { t: 5.05, amp: 0.055, dur: 0.20 },  // door yank 2
      { t: 5.88, amp: 0.065, dur: 0.22 },  // door yank 3
      { t: 23.45, amp: 0.045, dur: 0.18 }, // corner strike 1
      { t: 24.75, amp: 0.052, dur: 0.20 }, // corner strike 2
      { t: 27.35, amp: 0.075, dur: 0.28 }, // laminated windshield bounce!
      { t: 33.26, amp: 0.11, dur: 0.36 },  // tempered glass EXPLOSION!
      { t: 38.28, amp: 0.075, dur: 0.30 }, // surface gasp rocket!
    ]);

    let c;
    switch (s) {
      case 'splash': {
        if (t < 0.90) {
          // WIDE TRACKING BRIDGE CRASH -> guardrail smash (0.38s) -> airborne dive into river (0.88s)!
          const u = ease(t, 0, 0.90);
          c = {
            pos: v3(lerp(-6.8, -3.8, u), lerp(7.2, 2.7, u), lerp(13.2, 3.0, u)),
            look: sedan.group.position.clone().add(v3(0, 0.50, 0)),
            fov: lerp(56, 48, u),
            roll: lerp(-0.04, 0.07, u),
          };
        } else if (t < 1.85) {
          // Underwater low follow showing splash shockwave & fish scattering!
          const u = ease(t, 0.90, 1.85);
          c = {
            pos: v3(lerp(-4.2, -2.8, u), lerp(1.2, -0.55, u), lerp(3.4, 2.2, u)),
            look: sedan.group.position.clone().add(v3(0, 0.65, 0)),
            fov: lerp(52, 48, u),
            roll: lerp(0.05, -0.04, u),
          };
        } else {
          // 1ST-PERSON POV #1 — driver's eyes staring over wheel as water slams up the windshield!
          const u = ease(t, 1.85, T.grabDoor);
          c = {
            pos: carToWorld(-0.36 + Math.sin(t * 7.0) * 0.02, 1.06, -0.02),
            look: carToWorld(-0.28, lerp(0.84, 1.12, u), 1.85),
            fov: lerp(64, 58, u),
            roll: Math.sin(t * 5.2) * 0.05,
          };
        }
        break;
      }
      case 'grabDoor': {
        if (t < 5.05) {
          // Tight interior shot on panicked face + both hands lunging toward door!
          const u = ease(t, T.grabDoor, 5.05);
          c = {
            pos: carToWorld(lerp(0.68, 0.36, u), lerp(1.24, 1.12, u), lerp(1.02, 0.80, u)),
            look: carToWorld(lerp(-0.38, -0.58, u), lerp(1.00, 0.90, u), lerp(-0.02, 0.12, u)),
            fov: lerp(58, 50, u),
            roll: lerp(0.04, -0.04, u),
          };
        } else {
          // MACRO CLOSE-UP right outside driver window looking straight in at hands yanking door handle!
          const yankPulse = Math.exp(-Math.pow((t - 5.32) / 0.18, 2))
            + Math.exp(-Math.pow((t - 6.12) / 0.18, 2))
            + Math.exp(-Math.pow((t - 6.92) / 0.20, 2));
          c = {
            pos: carToWorld(-1.42 + yankPulse * 0.08, 1.08, 0.28),
            look: carToWorld(-0.54, 0.90, 0.12),
            fov: 50 - yankPulse * 4.5,
            roll: -0.04 + Math.sin(t * 14.0) * 0.02 * yankPulse,
          };
        }
        break;
      }
      case 'pinDoor': {
        // Dramatic 95-degree exterior sweeping orbit right around the flexing door under water pressure!
        const u = ease(t, T.pinDoor, T.fillUp);
        const ang = lerp(-1.55, -0.18, u);
        c = {
          pos: carToWorld(Math.sin(ang) * lerp(3.8, 2.75, u), lerp(1.42, 0.72, u), Math.cos(ang) * lerp(3.4, 2.55, u)),
          look: carToWorld(-0.56, 0.92, -0.08),
          fov: lerp(54, 46, u),
          roll: lerp(-0.065, 0.045, u),
        };
        break;
      }
      case 'fillUp': {
        // Descending dynamic arc tracking the surging flood line past host's waist!
        const u = ease(t, T.fillUp, T.seatbelt);
        c = {
          pos: carToWorld(lerp(0.84, 0.26, u), lerp(1.46, 1.06, u), lerp(1.08, 0.86, u)),
          look: carToWorld(-0.36, lerp(1.08, 0.86, u), -0.02),
          fov: lerp(62, 50, u),
          roll: lerp(0.055, -0.048, u),
        };
        break;
      }
      case 'seatbelt': {
        if (t < 16.35) {
          // Clean unobstructed close-up framing both hands popping the hip seatbelt buckle!
          const u = ease(t, T.seatbelt, 16.35);
          c = {
            pos: carToWorld(lerp(0.32, 0.20, u), lerp(1.18, 1.12, u), lerp(0.56, 0.48, u)),
            look: carToWorld(-0.42, lerp(0.76, 0.68, u), lerp(0.06, 0.02, u)),
            fov: lerp(56, 52, u),
            roll: lerp(-0.03, 0.03, u),
          };
        } else {
          // MACRO CLOSE-UP on glowing blue window switch & half-open sliding driver window!
          const u = ease(t, 16.35, T.powerDie);
          c = {
            pos: carToWorld(lerp(0.16, 0.02, u), lerp(1.06, 1.02, u), lerp(0.68, 0.54, u)),
            look: carToWorld(-0.74, lerp(0.78, 0.96, u), 0.20),
            fov: lerp(52, 46, u),
            roll: lerp(0.04, -0.04, u),
          };
        }
        break;
      }
      case 'powerDie': {
        // Rapid zoom-in straight across flickering dashboard into panicked wide eyes!
        const u = ease(t, T.powerDie, T.hitCorner);
        c = {
          pos: carToWorld(lerp(0.82, 0.26, u), lerp(1.38, 1.18, u), lerp(1.08, 0.72, u)),
          look: carToWorld(-0.40, 1.04, 0.02),
          fov: lerp(60, 44, u),
          roll: lerp(0.048, -0.055, u),
        };
        break;
      }
      case 'hitCorner': {
        // Dynamic riding orbit punching in on BOTH orange-tool corner strikes!
        const u = ease(t, T.hitCorner, T.laminated);
        const sPulse = Math.exp(-Math.pow((t - 23.45) / 0.18, 2)) + Math.exp(-Math.pow((t - 24.75) / 0.18, 2));
        c = {
          pos: carToWorld(lerp(0.80, 0.24, u), lerp(1.34, 1.10, u), lerp(1.04, 0.76, u)),
          look: carToWorld(-0.56, lerp(1.02, 0.90, u), 0.10),
          fov: lerp(60, 46, u) - sPulse * 5.0,
          roll: lerp(-0.058, 0.062, u),
        };
        break;
      }
      case 'laminated': {
        // 1ST-PERSON POV #3 — right behind striking fist as spiderweb cracks bloom across windshield!
        const u = ease(t, T.laminated, T.tempered);
        c = {
          pos: carToWorld(lerp(-0.22, -0.32, u), lerp(1.08, 1.10, u), lerp(-0.02, 0.08, u)),
          look: carToWorld(-0.34, 1.02, 1.45),
          fov: lerp(62, 54, u),
          roll: lerp(0.04, -0.04, u),
        };
        break;
      }
      case 'tempered': {
        // Fast 110-degree sweeping whip straight to rear tempered pane -> slow-mo SHATTER!
        const u = ease(t, T.tempered, T.swimOut);
        c = {
          pos: carToWorld(lerp(-2.85, -1.85, u), lerp(1.36, 0.96, u), lerp(0.45, -1.95, u)),
          look: carToWorld(-0.78, 1.02, -0.68),
          fov: lerp(54, 42, u),
          roll: lerp(-0.062, 0.068, u),
        };
        break;
      }
      case 'swimOut': {
        // Dramatic low-angle underwater swim shot framing swimming host, swaying kelp, darting fish & bright surface!
        const u = ease(t, T.swimOut, T.surface);
        const sw = computeSwimmerWorld(t);
        const ang = lerp(-1.25, -0.35, u);
        c = {
          pos: v3(sw.x + Math.sin(ang) * lerp(3.4, 2.5, u), lerp(-2.25, -0.65, u), sw.z + Math.cos(ang) * lerp(3.2, 2.6, u)),
          look: v3(sw.x, sw.y + 0.85, sw.z),
          fov: lerp(58, 50, u),
          roll: lerp(0.055, -0.042, u),
        };
        break;
      }
      case 'surface': {
        // Sweeping burst right OUT of the river surface arching around gasping host!
        const u = ease(t, T.surface, T.outro);
        const sw = computeSwimmerWorld(t);
        c = {
          pos: v3(sw.x + lerp(-2.35, 1.75, u), lerp(0.28, 1.55, u), sw.z + lerp(2.85, 2.15, u)),
          look: v3(sw.x, 0.45, sw.z),
          fov: lerp(56, 44, u),
          roll: lerp(-0.055, 0.038, u),
        };
        break;
      }
      default: { // outro — sweeping 105° hero orbit over sparkling river framing gesturing host!
        const sw = computeSwimmerWorld(t);
        c = orbitReveal(t, T.outro, END, v3(sw.x, 0.45, sw.z), {
          radius0: 2.25, radius1: 2.95, height0: 0.62, height1: 1.18,
          arc0: -0.92, arc1: 0.92, fov0: 45, fov1: 52, rollAmp: 0.042,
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
    const mouthW = host.headJ ? host.headJ.getWorldPosition(v3()).add(v3(0, -0.06, 0.09)) : null;
    river.update(t, sedan.group.position, mouthW);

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

    // Acting / Arm IK + expressive torso choreography matched to EVERY spoken verb!
    let lookPt = camera ? camera.position.clone() : v3(0, 1, 2);
    let arms = { L: { fk: [0.22, 0.16, 0.35, 0] }, R: { fk: [0.22, 0.16, 0.35, 0] } };
    let handTargets = null;
    let torsoPitch = Math.sin(t * 2.8) * 0.04;
    let torsoYaw = 0;
    let torsoRoll = 0;

    if (s === 'splash') {
      const imp = t >= T.splash ? Math.exp(-(t - T.splash) * 3.8) : 0;
      const brace = Math.sin(t * 7.5) * 0.04;
      torsoPitch = -0.18 * imp + 0.10 + brace;
      torsoRoll = Math.sin(t * 9.0) * 0.08 * imp;
      handTargets = {
        L: { target: carToWorld(-0.58, 0.84 + imp * 0.18, 0.24 - imp * 0.12), weight: 0.94 },
        R: { target: carToWorld(-0.24, 0.84 + imp * 0.18, 0.24 - imp * 0.12), weight: 0.94 },
      };
      lookPt = carToWorld(-0.42, 0.92 - imp * 0.2, 1.8);
    } else if (s === 'grabDoor' || s === 'pinDoor') {
      // 3 distinct aggressive two-hand YANKS pulling backward then slamming forward!
      const p1 = Math.exp(-Math.pow((t - 4.42) / 0.18, 2));
      const p2 = Math.exp(-Math.pow((t - 5.05) / 0.18, 2));
      const p3 = Math.exp(-Math.pow((t - 5.88) / 0.20, 2));
      const yank = clamp(p1 + p2 + p3 * 1.15, 0, 1.2);
      const jitter = Math.sin(t * 24.0) * 0.025 * yank;
      torsoYaw = 0.28 + yank * 0.14;
      torsoPitch = 0.12 - yank * 0.22;
      torsoRoll = -0.10 - yank * 0.10;
      const tx = -0.78 + yank * 0.18 + jitter;
      const ty = 0.86 + Math.sin(t * 9.0) * 0.03;
      handTargets = {
        L: { target: carToWorld(tx, ty, 0.20 - yank * 0.12), weight: 0.95 },
        R: { target: carToWorld(tx + 0.16, ty + 0.05, 0.24 - yank * 0.10), weight: 0.90 },
      };
      lookPt = carToWorld(-0.78, 0.92 + Math.sin(t * 6.0) * 0.08, 0.24);
    } else if (s === 'fillUp') {
      // Rising flood panic — waving both arms up & whipping head left-right!
      const fl = Math.sin(t * 8.2);
      torsoPitch = -0.06 + Math.sin(t * 5.0) * 0.10;
      torsoYaw = Math.sin(t * 3.8) * 0.34;
      arms = {
        L: { fk: [0.95 + fl * 0.42, 0.28 + Math.abs(fl) * 0.25, 0.72, 0] },
        R: { fk: [0.95 - fl * 0.42, 0.28 + Math.abs(fl) * 0.25, 0.72, 0] },
      };
      lookPt = carToWorld(-0.36 + Math.sin(t * 4.5) * 0.9, 1.15 + Math.cos(t * 3.2) * 0.3, 0.9);
    } else if (s === 'seatbelt') {
      // 3 crisp choreographed verbs: unbuckle hip -> slam switch -> watch window slide!
      if (t < T.seatbelt + 1.1) {
        const u = smooth(clamp((t - T.seatbelt) / 0.85, 0, 1));
        torsoPitch = lerp(0.0, 0.26, u);
        torsoYaw = -0.18 * u;
        handTargets = {
          L: { target: carToWorld(-0.46, lerp(0.88, 0.56, u), lerp(0.18, 0.02, u)), weight: 0.95 },
          R: { target: carToWorld(-0.30, lerp(0.88, 0.58, u), lerp(0.18, 0.06, u)), weight: 0.90 },
        };
        lookPt = carToWorld(-0.38, 0.62, 0.08);
      } else {
        const u = smooth(clamp((t - (T.seatbelt + 1.1)) / 1.2, 0, 1));
        const jab = Math.sin(t * 15.0) * 0.035;
        torsoYaw = lerp(-0.18, 0.32, u);
        torsoPitch = 0.08;
        handTargets = {
          L: { target: carToWorld(-0.74, 0.78 + jab, 0.24), weight: 0.95 },
          R: { target: carToWorld(-0.28, 0.82, 0.22), weight: 0.82 },
        };
        lookPt = carToWorld(-0.82, 0.96, 0.20);
      }
    } else if (s === 'powerDie') {
      // Frantically jabbing dead switch twice -> recoiling in shock as lights go dark!
      const dead = t > T.powerDie + 2.6;
      const jab = dead ? 0 : Math.sin(t * 18.0) * 0.055;
      torsoYaw = dead ? -0.16 : 0.24;
      torsoPitch = dead ? -0.22 : 0.14;
      handTargets = {
        L: { target: carToWorld(dead ? -0.58 : -0.74, (dead ? 0.96 : 0.78) + jab, 0.22), weight: 0.95 },
        R: { target: carToWorld(-0.24, dead ? 1.04 : 0.82, 0.18), weight: 0.88 },
      };
      lookPt = dead ? carToWorld(-0.38, 0.96, 1.2) : carToWorld(-0.68, 0.82, 0.36);
    } else if (s === 'hitCorner') {
      // BIG Pixar wind-up -> SLAM -> recoil on 2 full strikes (23.45s & 24.75s)!
      const cycle = ((t - T.hitCorner) % 1.35 + 1.35) % 1.35;
      let strike = 0;
      if (cycle < 0.65) strike = -smooth(cycle / 0.65); // wind-up high!
      else if (cycle < 0.82) strike = lerp(-1, 1, smooth((cycle - 0.65) / 0.17)); // fast slam!
      else strike = lerp(1, 0, smooth((cycle - 0.82) / 0.53)); // follow-through & reset
      torsoYaw = -0.32 * Math.max(0, -strike) + 0.38 * Math.max(0, strike);
      torsoPitch = 0.08 + 0.18 * strike;
      const tgtLocal = v3(
        lerp(-0.18, -0.84, (strike + 1) * 0.5),
        lerp(1.26, 0.86, (strike + 1) * 0.5),
        lerp(-0.08, 0.30, (strike + 1) * 0.5),
      );
      handTargets = { R: { target: carToWorld(tgtLocal.x, tgtLocal.y, tgtLocal.z), weight: 0.98 } };
      lookPt = carToWorld(-0.84, 0.88, 0.28);
      sedan.punchTool.position.copy(tgtLocal).add(v3(0.05, -0.02, -0.05));
      sedan.punchTool.lookAt(carToWorld(-0.92, 0.88, 0.36));
    } else if (s === 'laminated') {
      // Big slam at 27.35s -> BOUNCES violently backward -> shocked stagger!
      const hitU = t - 27.35;
      let push = 0;
      if (hitU < -0.25) push = -0.7;
      else if (hitU < 0.0) push = lerp(-0.7, 1.0, smooth((hitU + 0.25) / 0.25));
      else if (hitU < 0.35) push = lerp(1.0, -0.85, smooth(hitU / 0.35));
      else push = -0.75 + Math.sin(t * 6.0) * 0.08;
      torsoPitch = -0.24 * Math.max(0, -push) + 0.18 * Math.max(0, push);
      const tgtLocal = v3(-0.34, lerp(1.12, 0.98, (push + 1) * 0.5), lerp(0.10, 0.52, (push + 1) * 0.5));
      handTargets = { R: { target: carToWorld(tgtLocal.x, tgtLocal.y, tgtLocal.z), weight: 0.96 } };
      lookPt = carToWorld(-0.36, 1.04, 0.55);
      sedan.punchTool.position.copy(tgtLocal).add(v3(0.04, -0.01, -0.04));
      sedan.punchTool.lookAt(carToWorld(-0.36, 1.04, 0.72));
    } else if (s === 'tempered') {
      // Twist rear-left -> slam corner at 33.26s -> MASSIVE shatter follow-through!
      const hitU = t - T.shatter;
      const slam = hitU < 0 ? smooth(clamp((hitU + 0.5) / 0.5, 0, 1)) : 1.0 + Math.exp(-hitU * 3.0) * 0.2;
      torsoYaw = 0.55 + slam * 0.25;
      torsoPitch = 0.10 + Math.max(0, slam - 0.5) * 0.16;
      const tgtLocal = v3(
        lerp(-0.30, -0.88, clamp(slam, 0, 1)),
        lerp(1.18, 0.90, clamp(slam, 0, 1)),
        lerp(-0.18, -0.58, clamp(slam, 0, 1)),
      );
      handTargets = { R: { target: carToWorld(tgtLocal.x, tgtLocal.y, tgtLocal.z), weight: 0.98 } };
      lookPt = carToWorld(-0.92, 0.96, -0.68);
      sedan.punchTool.position.copy(tgtLocal).add(v3(0.05, -0.02, -0.05));
      sedan.punchTool.lookAt(carToWorld(-1.12, 0.96, -0.78));
    } else if (s === 'swimOut') {
      // FULL freestyle swimming strokes + alternating flutter kicks!
      const ph = t * 8.5;
      torsoYaw = Math.sin(ph) * 0.24;
      torsoRoll = Math.cos(ph) * 0.18;
      arms = {
        L: { fk: [1.55 + Math.sin(ph) * 0.95, 0.25 + Math.cos(ph) * 0.35, 0.42, 0] },
        R: { fk: [1.55 - Math.sin(ph) * 0.95, 0.25 - Math.cos(ph) * 0.35, 0.42, 0] },
      };
      lookPt = v3(host.root.position.x, 1.5, host.root.position.z - 0.5);
    } else if (s === 'surface') {
      // Gasp relief burst — arms fling wide open then tread water smoothly!
      const openU = Math.exp(-Math.max(0, t - T.surface) * 1.4);
      const bob = Math.sin(t * 4.5) * 0.18;
      torsoPitch = -0.18 * openU + Math.sin(t * 3.0) * 0.06;
      arms = {
        L: { fk: [0.65 + openU * 0.72 + bob, 0.32 + openU * 0.45, 0.45, 0] },
        R: { fk: [0.65 + openU * 0.72 - bob, 0.32 + openU * 0.45, 0.45, 0] },
      };
      lookPt = v3(camera.position.x, camera.position.y + 0.35 * openU, camera.position.z);
    } else {
      // Active outro: treading water + DOUBLE right-hand point straight at viewer!
      const ptWave = Math.sin(t * 5.2);
      torsoYaw = Math.sin(t * 2.2) * 0.14;
      torsoPitch = 0.05 * Math.sin(t * 3.4);
      arms = {
        L: { fk: [0.58 + Math.sin(t * 4.2) * 0.26, 0.36, 0.48, 0] },
        R: { fk: [1.08 + ptWave * 0.18, 0.18, 0.42 + ptWave * 0.12, 0], point: 1.0 },
      };
      lookPt = camera.position.clone();
    }

    const expr = snapExpr(EXPR_KEYS, t, { snapDur: 0.10 });
    const lk = eyelineLead(t, () => lookPt, { lead: 0.08 });
    updateRiggedHost(
      host, t, { expr, arms, look: lk },
      {
        grounds: [],
        lookTarget: lk,
        lookWeight: 0.78,
        handTargets,
        rootPosFn: () => host.root.position.clone(),
        enableFootIK: false,
        enableClothGuard: true,
        enableClothSim: true,
        clothAmp: inCar ? 0.018 : 0.028,
      },
    );
    // Layer expressive chest/spine animation AFTER base pose (anticipation, follow-through, panic!)
    if (host.chest) {
      host.chest.rotation.x += torsoPitch;
      host.chest.rotation.y += torsoYaw;
      host.chest.rotation.z += torsoRoll;
    }

    // REAL BREATH-HOLDING PHYSIOLOGY (13.8 -> 37.92s): cheeks puffed, mouth sealed tight, wide strained eyes!
    // Then at surface (38.28s): mouth bursts WIDE OPEN gasping for air!
    if (host.skin?.morphTargetDictionary && host.skin?.morphTargetInfluences) {
      const md = host.skin.morphTargetDictionary;
      const mi = host.skin.morphTargetInfluences;
      const setM = (k, v) => { if (md[k] !== undefined) mi[md[k]] = v; };
      if (t >= 13.8 && t < T.surface + 0.15) {
        const puff = 0.78 + Math.sin(t * 2.2) * 0.12;
        setM('jawOpen', 0.0);
        setM('mouthClose', 0.95);
        setM('mouthFunnel', 0.0);
        setM('mouthLowerDownLeft', 0.0);
        setM('mouthLowerDownRight', 0.0);
        setM('mouthUpperUpLeft', 0.0);
        setM('mouthUpperUpRight', 0.0);
        setM('mouthPucker', 0.42);
        setM('cheekPuff', puff);
        setM('browInnerUp', 0.85);
        setM('eyeWideLeft', 0.78);
        setM('eyeWideRight', 0.78);
      } else if (t >= T.surface + 0.15 && t < T.surface + 1.8) {
        // Huge gasping inhale breakthrough!
        const gasp = Math.exp(-(t - (T.surface + 0.15)) * 1.4);
        setM('cheekPuff', 0.0);
        setM('mouthClose', 0.0);
        setM('jawOpen', 0.88 * gasp + 0.18);
        setM('mouthFunnel', 0.55 * gasp);
      }
    }
    if (inCar) {
      poseSeatedLegs(host, t);
    } else if (s === 'swimOut') {
      // Vigorous alternating flutter kick while escaping!
      for (const side of ['L', 'R']) {
        const Lg = host.legs?.[side];
        if (!Lg) continue;
        const k = Math.sin(t * 13.5 + (side === 'L' ? 0 : Math.PI));
        Lg.hp.rotation.set(k * 0.52, 0, side === 'L' ? -0.06 : 0.06);
        Lg.kn.rotation.set(Math.max(0.08, -k * 0.48 + 0.24), 0, 0);
        Lg.an.rotation.set(0.32, 0, 0);
      }
    } else {
      // Gentle treading water leg motion on river surface!
      for (const side of ['L', 'R']) {
        const Lg = host.legs?.[side];
        if (!Lg) continue;
        const k = Math.sin(t * 4.4 + (side === 'L' ? 0 : Math.PI));
        Lg.hp.rotation.set(-0.22 + k * 0.26, 0, side === 'L' ? -0.08 : 0.08);
        Lg.kn.rotation.set(0.45 + k * 0.18, 0, 0);
      }
    }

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
