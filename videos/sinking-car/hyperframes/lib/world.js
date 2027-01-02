// Episode 33 (`sinking-car`) — REAL Photorealistic Thriller Edition
//   - REAL sculpted car GLB (`ferrari.glb`, sapphire-blue clearcoat, spinning rims, real lights & glass)
//   - REAL Poly Haven CC0 HDRI sky (`overcast_1k.hdr`) + PBR maps (asphalt, concrete, mountain_rock, grass, riverbed)
//   - REAL displaced rocky mountain valley + grassy banks + swaying kelp + 32 swimming silver-blue fish
//   - REAL CMU motion capture curves (`assets/mocap/ep33_mocap.json`: push_pull, panic, swim)
//   - ZERO toy box car, ZERO cone trees, ZERO horizontal cyan cabinWater slab, ZERO camera-inside-head clips!
import * as THREE from 'three';
import { v3, lerp, smooth, ramp, clamp } from './core.js';
import { makeHostHD } from './hosthd.js';
import { EXPR } from './human.js';
import { snapExpr, eyelineLead } from './alive.js';
import { updateRiggedHost } from './rig.js';
import { orbitReveal, impactShake, handheldDrift, applyFocus } from './zack.js';
import { makeRealCar } from './ep33/real_car.js';
import { makeRealRiverWorld } from './ep33/real_sets.js';

export const END = 45.60;

export const T = {
  splash:     1.52,
  grabDoor:   3.70,
  pinDoor:    7.75,
  fillUp:    10.95,
  seatbelt:  14.25,
  powerDie:  18.88,
  hitCorner: 22.42,
  laminated: 25.82,
  tempered:  30.44,
  shatter:   33.26,
  swimOut:   34.60,
  surface:   37.92,
  outro:     42.00,
};

export const JOINS = [
  { t: 1.65,        kind: 'portal' },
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
  [0.0,   EXPR.ohno || EXPR.shock],
  [3.70,  EXPR.nervous || EXPR.worried],
  [10.95, EXPR.ohno || EXPR.shock],
  [14.25, EXPR.worried || EXPR.nervous],
  [25.82, EXPR.shock || EXPR.ohno],
  [33.26, EXPR.excited || EXPR.shock],
  [38.28, EXPR.smile || EXPR.excited],
  [42.00, EXPR.smug || EXPR.smile],
];

/** Sample a baked CMU BVH motion-capture clip cleanly at time `t` */
function sampleMocap(clip, t, speed = 1.0) {
  if (!clip || !clip.frames?.length) return null;
  const idx = ((t * clip.fps * speed) % clip.frames.length + clip.frames.length) % clip.frames.length;
  const i0 = Math.floor(idx);
  const i1 = (i0 + 1) % clip.frames.length;
  const f = idx - i0;
  const a = clip.frames[i0], b = clip.frames[i1];
  const out = {};
  for (const k in a) {
    out[k] = [
      lerp(a[k][0], b[k][0], f),
      lerp(a[k][1], b[k][1], f),
      lerp(a[k][2], b[k][2], f),
    ];
  }
  return out;
}

export async function buildWorld(renderer, EVENTS, LINES, HOSTD) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#6e8d9c', 0.0085);

  const [river, car, mocap] = await Promise.all([
    makeRealRiverWorld(renderer, scene),
    makeRealCar(),
    fetch('assets/mocap/ep33_mocap.json').then((r) => r.json()).catch(() => ({})),
  ]);
  scene.add(river.root, car.group);

  // Soft frontal hero fill light attached to scene above water so polo/hair/eyes NEVER crush dark!
  const heroLight = new THREE.DirectionalLight(0xeef6ff, 1.35);
  heroLight.position.set(2, 6, 8);
  scene.add(heroLight);

  // Exact approved MakeHuman HD host (appearance 100% UNCHANGED!)
  const host = makeHostHD(HOSTD, {}, 7);
  host.root.name = 'host';
  car.group.add(host.root);

  const carToWorld = (lx, ly, lz) => v3(lx, ly, lz).applyMatrix4(car.group.matrixWorld);

  function poseSeatedLegs(t) {
    const kick = Math.sin(t * 5.0) * 0.04;
    for (const side of ['L', 'R']) {
      const L = host.legs?.[side];
      if (!L) continue;
      // Deeper knee tuck so shoes rest cleanly INSIDE the closed sedan floorpan (zero poke-through!)
      L.hp.rotation.set(-1.58 + (side === 'L' ? kick : -kick), 0, side === 'L' ? -0.05 : 0.05);
      L.kn.rotation.set(1.56, 0, 0);
      L.an.rotation.set(0.10, 0, 0);
    }
  }

  const swimmerPos = new THREE.Vector3();
  function computeSwimmerWorld(t) {
    if (t < T.surface) {
      // Smooth horizontal-to-diagonal climb away from submerged car toward surface (NO weird vertical leap!)
      const u = smooth(clamp((t - T.swimOut) / (T.surface - T.swimOut), 0, 1));
      const startW = carToWorld(-1.15, 0.72, -0.35);
      swimmerPos.set(
        lerp(startW.x, -1.65, u) + Math.sin(t * 4.5) * 0.08,
        lerp(startW.y, -1.18, u),
        lerp(startW.z, -0.65, u),
      );
    } else if (t < T.surface + 1.0) {
      const u = smooth(clamp((t - T.surface) / 1.0, 0, 1));
      swimmerPos.set(-1.65, lerp(-1.18, -0.92, u), -0.65);
    } else {
      const dt = t - T.surface;
      swimmerPos.set(-1.65 + Math.sin(dt * 1.4) * 0.12, -0.92 + Math.sin(dt * 2.8) * 0.05, -0.65 + Math.cos(dt * 1.2) * 0.08);
    }
    return swimmerPos;
  }

  function camRaw(t) {
    car.update(t, T);
    car.group.updateMatrixWorld(true);
    const s = activeBeat(t);
    const drift = handheldDrift(t, { ampPos: 0.022, ampRoll: 0.012 });
    const shk = impactShake(t, [
      { t: 0.62, amp: 0.075, dur: 0.24 },  // guardrail smash!
      { t: 1.52, amp: 0.14, dur: 0.42 },   // river splash slam!
      { t: 5.32, amp: 0.045, dur: 0.18 },  // door yank 1
      { t: 6.12, amp: 0.052, dur: 0.18 },  // door yank 2
      { t: 6.92, amp: 0.060, dur: 0.20 },  // door yank 3
      { t: 27.35, amp: 0.065, dur: 0.26 }, // laminated bounce!
      { t: 33.26, amp: 0.10, dur: 0.34 },  // tempered shatter!
      { t: 38.28, amp: 0.065, dur: 0.26 }, // surface gasp!
    ]);

    let c;
    switch (s) {
      case 'splash': {
        if (t < 1.65) {
          // WIDE TRACKING BRIDGE CRASH: complete 180m grounded bridge -> guardrail smash (0.62s) -> ballistic arc -> river slam (1.52s)!
          const u = ease(t, 0, 1.65);
          c = {
            pos: v3(lerp(-9.5, -5.8, u), lerp(7.8, 3.2, u), lerp(15.2, 2.5, u)),
            look: car.group.position.clone().add(v3(0, 0.55, 0)),
            fov: lerp(54, 48, u),
            roll: lerp(-0.025, 0.055, u),
          };
        } else {
          // Low river-level chase framing full CLOSED-ROOF blue sedan + planar reflection + splash + mountains!
          const u = ease(t, 1.65, T.grabDoor);
          c = {
            pos: v3(lerp(-5.6, -4.0, u), lerp(1.75, 1.35, u), lerp(2.2, 0.6, u)),
            look: car.group.position.clone().add(v3(0, 0.62, 0)),
            fov: lerp(50, 44, u),
            roll: lerp(0.025, -0.02, u),
          };
        }
        break;
      }
      case 'grabDoor': {
        // Crisp front-3/4 closed-cabin view (same cinema angle as 20.5s!) framing panicked face + door yank!
        const u = ease(t, T.grabDoor, T.pinDoor);
        const yp = Math.exp(-Math.pow((t - 5.32) / 0.20, 2)) + Math.exp(-Math.pow((t - 6.12) / 0.20, 2)) + Math.exp(-Math.pow((t - 6.92) / 0.22, 2));
        c = {
          pos: carToWorld(lerp(-1.95, -1.55, u) + yp * 0.05, lerp(1.38, 1.28, u), lerp(2.35, 1.95, u)),
          look: carToWorld(-0.42, 0.88, 0.04),
          fov: lerp(46, 42, u) - yp * 2.5,
          roll: lerp(-0.025, 0.02, u),
        };
        break;
      }
      case 'pinDoor': {
        // Wide sweeping 85° exterior underwater orbit showcasing sculpted car + swaying kelp + swimming silver fish!
        const u = ease(t, T.pinDoor, T.fillUp);
        const ang = lerp(-1.85, -0.65, u);
        c = {
          pos: carToWorld(Math.sin(ang) * 4.2, lerp(1.35, 0.85, u), Math.cos(ang) * 3.9),
          look: carToWorld(-0.35, 0.72, 0.0),
          fov: lerp(52, 46, u),
          roll: lerp(-0.04, 0.03, u),
        };
        break;
      }
      case 'fillUp': {
        // Clean front-3/4 closed-cabin view framing panicked host + steering wheel + waving arms!
        const u = ease(t, T.fillUp, T.seatbelt);
        c = {
          pos: carToWorld(lerp(-1.75, -1.35, u), lerp(1.38, 1.28, u), lerp(2.45, 2.05, u)),
          look: carToWorld(-0.34, 0.88, 0.02),
          fov: lerp(46, 42, u),
          roll: lerp(0.025, -0.02, u),
        };
        break;
      }
      case 'seatbelt': {
        // Clean passenger-front 3/4 view framing both hands unbuckling seatbelt & reaching toward door!
        const u = ease(t, T.seatbelt, T.powerDie);
        c = {
          pos: carToWorld(lerp(1.85, 1.45, u), lerp(1.36, 1.26, u), lerp(2.35, 1.95, u)),
          look: carToWorld(-0.34, 0.80, 0.04),
          fov: lerp(46, 42, u),
          roll: lerp(-0.025, 0.025, u),
        };
        break;
      }
      case 'powerDie': {
        // Front-3/4 hero close-up pushing smoothly toward flickering headlights & wide-eyed host!
        const u = ease(t, T.powerDie, T.hitCorner);
        c = {
          pos: carToWorld(lerp(-1.55, -1.15, u), lerp(1.28, 1.16, u), lerp(2.65, 2.05, u)),
          look: carToWorld(-0.36, 0.92, 0.12),
          fov: lerp(46, 40, u),
          roll: lerp(0.025, -0.03, u),
        };
        break;
      }
      case 'hitCorner': {
        // Clear exterior-side framing showing overhead punch wind-up & 2 corner strikes!
        const u = ease(t, T.hitCorner, T.laminated);
        c = {
          pos: carToWorld(lerp(-2.55, -2.05, u), lerp(1.28, 1.16, u), lerp(1.35, 0.65, u)),
          look: carToWorld(-0.46, 0.88, 0.12),
          fov: lerp(50, 44, u),
          roll: lerp(-0.035, 0.035, u),
        };
        break;
      }
      case 'laminated': {
        // CLEAN exterior front windshield shot framing full shocked eyes BELOW the twist card + cracks!
        const u = ease(t, T.laminated, T.tempered);
        c = {
          pos: carToWorld(lerp(-0.45, -1.05, u), lerp(1.42, 1.32, u), lerp(2.85, 2.45, u)),
          look: carToWorld(-0.26, 1.06, 0.35),
          fov: lerp(46, 42, u),
          roll: lerp(0.03, -0.025, u),
        };
        break;
      }
      case 'tempered': {
        // Crisp rear-left exterior whip capturing 190 motion-blurred glass pebbles exploding outward!
        const u = ease(t, T.tempered, T.swimOut);
        c = {
          pos: carToWorld(lerp(-3.15, -2.45, u), lerp(1.28, 1.05, u), lerp(0.25, -1.85, u)),
          look: carToWorld(-0.78, 0.86, -0.25),
          fov: lerp(48, 42, u),
          roll: lerp(-0.04, 0.045, u),
        };
        break;
      }
      case 'swimOut': {
        // Wide graceful underwater side-chase framing FULL swimming host, swaying tapered kelp & fish!
        const u = ease(t, T.swimOut, T.surface);
        const sw = computeSwimmerWorld(t);
        c = {
          pos: v3(sw.x + lerp(-3.6, -2.9, u), lerp(-0.85, -0.35, u), sw.z + lerp(3.4, 2.9, u)),
          look: v3(sw.x + 0.35, sw.y + 0.45, sw.z),
          fov: lerp(56, 52, u),
          roll: lerp(0.03, -0.025, u),
        };
        break;
      }
      case 'surface': {
        // Hero breakthrough against rocky mountain valley & HDRI sky!
        const u = ease(t, T.surface, T.outro);
        const sw = computeSwimmerWorld(t);
        c = {
          pos: v3(sw.x + lerp(-2.2, 1.5, u), lerp(0.65, 1.35, u), sw.z + lerp(3.4, 2.75, u)),
          look: v3(sw.x, 0.55, sw.z),
          fov: lerp(48, 42, u),
          roll: lerp(-0.025, 0.02, u),
        };
        break;
      }
      default: { // outro — warm tight hero portrait orbit (ZERO tiny distant silhouette!)
        const sw = computeSwimmerWorld(t);
        c = orbitReveal(t, T.outro, END, v3(sw.x, 0.52, sw.z), {
          radius0: 2.35, radius1: 2.65, height0: 0.72, height1: 0.98,
          arc0: -0.68, arc1: 0.68, fov0: 42, fov1: 46, rollAmp: 0.025,
        });
        break;
      }
    }

    c.pos.add(drift.pos).add(shk);
    c.look.addScaledVector(shk, 0.25);
    c.roll = (c.roll || 0) + drift.roll;
    return c;
  }

  function update(t, camera) {
    car.update(t, T);
    car.group.updateMatrixWorld(true);
    const mouthW = host.headJ ? host.headJ.getWorldPosition(v3()).add(v3(0, -0.06, 0.09)) : null;
    river.update(t, car.group.position, mouthW);

    const s = activeBeat(t);
    const inCar = t < T.swimOut;

    // Gentle distance fog matching overcast mountain valley (NEVER thick neon teal milk!)
    const under = camera.position.y < -0.05;
    scene.fog.color.set(under ? '#183e48' : '#7a98a8');
    scene.fog.density = under ? 0.018 : 0.0075;

    if (inCar) {
      if (host.root.parent !== car.group) car.group.add(host.root);
      // Scale 0.84x cleanly inside sleek closed coupe so head clears BELOW roof AND shoes stay INSIDE floorpan!
      host.root.scale.setScalar(0.84);
      host.root.position.set(-0.36, -0.22, -0.18);
      host.root.rotation.set(0, 0, 0);
    } else {
      if (host.root.parent !== scene) scene.add(host.root);
      host.root.scale.setScalar(1.0);
      const sw = computeSwimmerWorld(t);
      host.root.position.copy(sw);
      // Horizontal/angled swimming posture climbing forward smoothly!
      host.root.rotation.set(t < T.surface ? 1.12 : 0.0, t < T.surface ? 0.35 : 0.22, 0);
    }

    // Layer REAL CMU BVH Motion Capture curves onto acting beats!
    const mcPush = sampleMocap(mocap.push_pull, t, 1.1);
    const mcPanic = sampleMocap(mocap.panic, t, 0.9);
    const mcSwim = sampleMocap(mocap.swim, t, 1.25);

    let lookPt = camera.position.clone();
    let arms = { L: { fk: [0.32, 0.20, 0.42, 0] }, R: { fk: [0.32, 0.20, 0.42, 0] } };
    let handTargets = null;
    let torsoPitch = 0, torsoYaw = 0, torsoRoll = 0;

    if (s === 'splash') {
      const imp = t >= T.splash ? Math.exp(-(t - T.splash) * 3.5) : 0;
      torsoPitch = -0.14 * imp + 0.08;
      handTargets = {
        L: { target: carToWorld(-0.56, 0.78, 0.24), weight: 0.92 },
        R: { target: carToWorld(-0.22, 0.78, 0.24), weight: 0.92 },
      };
      lookPt = carToWorld(-0.38, 0.92, 2.0);
    } else if (s === 'grabDoor' || s === 'pinDoor') {
      const p1 = Math.exp(-Math.pow((t - 5.32) / 0.20, 2));
      const p2 = Math.exp(-Math.pow((t - 6.12) / 0.20, 2));
      const p3 = Math.exp(-Math.pow((t - 6.92) / 0.22, 2));
      const yank = clamp(p1 + p2 + p3, 0, 1.2);
      torsoYaw = (mcPush?.Spine?.[1] ?? 0.2) * 0.4 + 0.26;
      torsoPitch = (mcPush?.Spine?.[0] ?? 0) * 0.25 + 0.12 - yank * 0.20;
      const tx = -0.78 + yank * 0.18;
      handTargets = {
        L: { target: carToWorld(tx, 0.80, 0.20), weight: 0.95 },
        R: { target: carToWorld(tx + 0.16, 0.84, 0.24), weight: 0.90 },
      };
      lookPt = carToWorld(-0.78, 0.88, 0.22);
    } else if (s === 'fillUp') {
      const pa = mcPanic?.LeftArm?.[0] ?? Math.sin(t * 6.0) * 0.4;
      torsoYaw = (mcPanic?.Spine?.[1] ?? 0) * 0.35 + Math.sin(t * 3.0) * 0.22;
      arms = {
        L: { fk: [0.85 + clamp(pa, -0.5, 0.7) * 0.55, 0.32, 0.65, 0] },
        R: { fk: [0.85 - clamp(pa, -0.5, 0.7) * 0.55, 0.32, 0.65, 0] },
      };
      lookPt = carToWorld(-0.36 + Math.sin(t * 3.8) * 0.8, 1.08, 1.1);
    } else if (s === 'seatbelt') {
      const u = smooth(clamp((t - T.seatbelt) / 1.4, 0, 1));
      torsoPitch = lerp(0.24, 0.08, u);
      handTargets = {
        L: { target: carToWorld(lerp(-0.46, -0.74, u), lerp(0.56, 0.78, u), lerp(0.02, 0.22, u)), weight: 0.95 },
        R: { target: carToWorld(-0.26, 0.66, 0.10), weight: 0.88 },
      };
      lookPt = carToWorld(-0.48, 0.72, 0.12);
    } else if (s === 'powerDie') {
      torsoPitch = -0.08;
      handTargets = {
        L: { target: carToWorld(-0.70, 0.78, 0.22), weight: 0.92 },
        R: { target: carToWorld(-0.26, 0.82, 0.20), weight: 0.88 },
      };
      lookPt = carToWorld(-0.36, 0.90, 1.8);
    } else if (s === 'hitCorner' || s === 'laminated' || s === 'tempered') {
      const cyc = ((t - T.hitCorner) % 1.35 + 1.35) % 1.35;
      let st = cyc < 0.65 ? -smooth(cyc / 0.65) : (cyc < 0.82 ? lerp(-1, 1, smooth((cyc - 0.65) / 0.17)) : lerp(1, 0, smooth((cyc - 0.82) / 0.53)));
      const tgtLocal = s === 'laminated'
        ? v3(-0.34, 0.88, lerp(0.18, 0.62, smooth(clamp(1 - Math.abs(t - 27.35) * 2.2, 0, 1))))
        : (s === 'tempered'
          ? v3(-0.84, 0.82, -0.15)
          : v3(lerp(-0.24, -0.82, (st + 1) * 0.5), lerp(1.16, 0.80, (st + 1) * 0.5), lerp(-0.04, 0.28, (st + 1) * 0.5)));
      handTargets = { R: { target: carToWorld(tgtLocal.x, tgtLocal.y, tgtLocal.z), weight: 0.96 } };
      lookPt = carToWorld(tgtLocal.x, tgtLocal.y, tgtLocal.z);
      car.punchTool.position.copy(tgtLocal).add(v3(0.05, -0.02, -0.04));
      car.punchTool.lookAt(carToWorld(tgtLocal.x - 0.08, tgtLocal.y, tgtLocal.z + 0.25));
    } else if (s === 'swimOut') {
      // Real CMU swimming strokes!
      const swL = mcSwim?.LeftArm?.[0] ?? Math.sin(t * 7.5);
      const swR = mcSwim?.RightArm?.[0] ?? -Math.sin(t * 7.5);
      torsoRoll = (mcSwim?.Spine?.[2] ?? 0) * 0.35 + Math.cos(t * 6.5) * 0.14;
      arms = {
        L: { fk: [1.45 + Math.sin(t * 7.5) * 0.85 + swL * 0.15, 0.28, 0.42, 0] },
        R: { fk: [1.45 - Math.sin(t * 7.5) * 0.85 + swR * 0.15, 0.28, 0.42, 0] },
      };
      lookPt = v3(host.root.position.x, 1.4, host.root.position.z - 0.8);
    } else if (s === 'surface') {
      const b = Math.sin(t * 3.8) * 0.14;
      arms = { L: { fk: [0.68 + b, 0.30, 0.48, 0] }, R: { fk: [0.68 - b, 0.30, 0.48, 0] } };
      lookPt = camera.position.clone();
    } else {
      // Natural relaxed treading water & friendly double point (ZERO stiff T-pose!)
      const w = Math.sin(t * 4.2) * 0.12;
      arms = {
        L: { fk: [0.38 + w, 0.18, 0.36, 0] },
        R: { fk: [0.92 + w, 0.16, 0.32, 0], point: 1.0 },
      };
      lookPt = camera.position.clone();
    }

    const expr = snapExpr(EXPR_KEYS, t, { snapDur: 0.12 });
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
        clothAmp: inCar ? 0.016 : 0.026,
      },
    );
    if (host.chest) {
      host.chest.rotation.x += torsoPitch;
      host.chest.rotation.y += torsoYaw;
      host.chest.rotation.z += torsoRoll;
    }

    // Real breath-holding morph acting (13.8 -> 38.0s) -> relieved surface gasp (38.2s)!
    if (host.skin?.morphTargetDictionary && host.skin?.morphTargetInfluences) {
      const md = host.skin.morphTargetDictionary, mi = host.skin.morphTargetInfluences;
      const setM = (k, v) => { if (md[k] !== undefined) mi[md[k]] = v; };
      if (t >= 13.8 && t < T.surface + 0.15) {
        setM('jawOpen', 0.0); setM('mouthClose', 0.95); setM('mouthFunnel', 0.0);
        setM('mouthLowerDownLeft', 0.0); setM('mouthLowerDownRight', 0.0);
        setM('mouthPucker', 0.42); setM('cheekPuff', 0.82 + Math.sin(t * 2.2) * 0.10);
        setM('browInnerUp', 0.82); setM('eyeWideLeft', 0.76); setM('eyeWideRight', 0.76);
      } else if (t >= T.surface + 0.15 && t < T.surface + 1.8) {
        const g = Math.exp(-(t - (T.surface + 0.15)) * 1.4);
        setM('cheekPuff', 0.0); setM('mouthClose', 0.0);
        setM('jawOpen', 0.88 * g + 0.14); setM('mouthFunnel', 0.50 * g);
      }
    }

    if (inCar) {
      poseSeatedLegs(t);
    } else if (s === 'swimOut') {
      for (const side of ['L', 'R']) {
        const Lg = host.legs?.[side];
        if (!Lg) continue;
        const k = Math.sin(t * 11.5 + (side === 'L' ? 0 : Math.PI));
        Lg.hp.rotation.set(k * 0.48, 0, side === 'L' ? -0.06 : 0.06);
        Lg.kn.rotation.set(Math.max(0.08, -k * 0.42 + 0.22), 0, 0);
      }
    } else {
      for (const side of ['L', 'R']) {
        const Lg = host.legs?.[side];
        if (!Lg) continue;
        const k = Math.sin(t * 3.8 + (side === 'L' ? 0 : Math.PI));
        Lg.hp.rotation.set(-0.22 + k * 0.24, 0, side === 'L' ? -0.06 : 0.06);
        Lg.kn.rotation.set(0.42 + k * 0.16, 0, 0);
      }
    }

    const headW = host.headJ ? host.headJ.getWorldPosition(v3()) : host.root.position.clone().add(v3(0, 1.4, 0));
    return {
      focusDist: applyFocus(camera, headW, { minDist: 0.25 }),
      subjects: [['host_face', headW, host.root]],
      focus: [['host_face', headW, host.root, 0.90]],
      actors: [['host', host.root, { air: true }]],
    };
  }

  function film(t, camera) {
    const under = camera.position.y < -0.05;
    return {
      focus: applyFocus(camera, camRaw(t).look, { minDist: 0.25 }),
      exposure: under ? 1.15 : 1.02,
      sat: 1.12,
      con: 1.07,
      motionBlurStrength: (t < 2.2 || (t >= 33.0 && t < 35.0)) ? 1.38 : 1.12,
    };
  }

  return { scene, camRaw, update, film, ready: Promise.resolve(), captionY: 0.72, captionStyle: 'zack', objectMotionBlur: true };
}
