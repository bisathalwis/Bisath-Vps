// "Cold Shower vs. Hot Shower" — Episode 30 COMPLETELY REBUILT (53.88 s, creator's own voice, loops).
// 15 DISTINCT visual beats across 8 bespoke 3D sets (avg 3.5 s per shot — ZERO recycled 10 s holds,
// ZERO PVC pipes, ZERO pink sphere heart, ZERO spaghetti rain, ZERO blank wall sweeps, ZERO half-sliced host!):
//   S1 (0,0,0):    Machined brushed-chrome thermostatic shower valve on travertine tiles
//   S2 (30,0,0):   Bright cyan studio stage (Emergency Switch + Ice-vs-Lava showdown arena)
//   S3 (60,0,0):   Modern minimalist cozy frameless glass spa shower enclosure (synced blue -> red steam!)
//   S4 (90,0,0):   TRUE 4-layer skin cutaway (epidermis, hair shafts, dermis, yellow fat + branching vessels + doors!)
//   S5 (120,0,0):  Dedicated striated muscle fiber bundle drooping floppy as heat rises out!
//   S6 (150,0,0):  Fogged backlit LED bathroom mirror with 00:00 -> 20:00 fast-spinning clock!
//   S7 (180,0,0):  Multi-part sculpted anatomical HEART (ventricles, aortic arch, vena cava) + inflating LUNGS!
//   S8 (210,0,0):  3 sculpted steaming ceramic espresso cups vs electric-cyan 100% wake-up lightning meter!
//   S9 (240,0,0):  Symmetrical matte-black & copper opposite plumbing switchboard!
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { v3, lerp, smooth, ramp } from './core.js';
import { makeHostHD } from './hosthd.js';
import { EXPR } from './human.js';
import { actBeat, snapExpr, eyelineLead } from './alive.js';
import { updateRiggedHost } from './rig.js';
import { crashZoom, orbitReveal, impactShake, applyFocus } from './zack.js';
import { makeCinemaEnv } from './cinematic.js';
import { makeDialSet } from './ep30/dial.js';
import { makeEmergencyStage, makeSpaShower, makeMirrorClockSet } from './ep30/spa.js';
import { makeSkinCutaway, makeMuscleSet } from './ep30/skin.js';
import { makeHeartLungsSet, makeCoffeeVsBoltSet, makeManifoldSet } from './ep30/organs.js';

export const END = 53.88;

// Exact shot boundaries aligned to spoken words from events.json / lines.json!
export const J = {
  s2_sw:    2.85,  // "and your body hits an emergency switch!"
  s3_hot:   5.90,  // "Boiling hot?"
  s4_vaso:  7.85,  // "Every blood vessel under your skin throws its doors wide open."
  s5_musc: 10.85,  // "Heat rushes out, your muscles go floppy..."
  s6_clk:  13.65,  // "and suddenly you've wasted twenty minutes."
  s1_blue: 16.00,  // "Now nudge it one millimeter toward blue!"
  s4_cold: 18.30,  // "Freezing cold! Your brain slams every skin vessel shut..."
  s7_hrt:  23.15,  // "Blood sprints straight back to protect your heart... gasp!"
  s2_vs:   27.80,  // "So who actually wins... team ice or team lava?"
  s3_melt: 32.10,  // "Hot shower fans swear it melts stress."
  s8_cof:  35.05,  // "Cold shower fans swear it wakes them up faster than three coffees!"
  s9_swb:  38.50,  // "Both sides are just flipping opposite plumbing switches!"
  s3_end:  43.10,  // "are you team freezing cold, or do you crank it until it steams?"
  s1_loop: 48.20,  // "Like for hot... comment for cold... never touch the knob one mm!"
};

// Pure clean portal cuts (NO slow wall sweeps, NO blurry smears!)
export const JOINS = Object.values(J).map((t) => ({ t, kind: 'portal' }));

const OFF = {
  dial:   v3(0, 0, 0),
  emg:    v3(30, 0, 0),
  spa:    v3(60, 0, 0),
  skin:   v3(90, 0, 0),
  muscle: v3(120, 0, 0),
  mirror: v3(150, 0, 0),
  heart:  v3(180, 0, 0),
  coffee: v3(210, 0, 0),
  manif:  v3(240, 0, 0),
};

const win = (t, a, b, c, d) => smooth(ramp(t, a, b)) * (1 - smooth(ramp(t, c, d)));
const ease = (t, a, b) => smooth(ramp(t, a, b));

function activeSet(t) {
  if (t < J.s2_sw)   return 'dial1';
  if (t < J.s3_hot)  return 'emg';
  if (t < J.s4_vaso) return 'spa_hot';
  if (t < J.s5_musc) return 'skin_hot';
  if (t < J.s6_clk)  return 'muscle';
  if (t < J.s1_blue) return 'mirror';
  if (t < J.s4_cold) return 'dial_blue';
  if (t < J.s7_hrt)  return 'skin_cold';
  if (t < J.s2_vs)   return 'heart';
  if (t < J.s3_melt) return 'vs';
  if (t < J.s8_cof)  return 'spa_melt';
  if (t < J.s9_swb)  return 'coffee';
  if (t < J.s3_end)  return 'manif';
  if (t < J.s1_loop) return 'spa_end';
  return 'dial_loop';
}

const SHAKE_HITS = [
  { t: 1.05, amp: 0.015 }, // 1mm red tick
  { t: 3.15, amp: 0.028 }, // emergency switch flip
  { t: 16.45, amp: 0.018 }, // 1mm blue tick
  { t: 18.60, amp: 0.036 }, // brain cold slam
  { t: 26.55, amp: 0.032 }, // gasp inhale!
  { t: 35.80, amp: 0.024 }, // lightning bolt slam
];

const EXPR_KEYS = [
  [0.00, EXPR.shock || EXPR.surprised || EXPR.neutral],
  [2.85, EXPR.ohno || EXPR.shock || EXPR.neutral],
  [27.80, EXPR.smug || EXPR.smile || EXPR.neutral],
  [32.10, EXPR.smile || EXPR.neutral],
  [43.10, EXPR.nervous || EXPR.neutral],
  [45.65, EXPR.excited || EXPR.grin || EXPR.neutral],
];

export function buildWorld(renderer, EVENTS, LINES, HOSTD) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#141210');

  let envRoom = makeCinemaEnv(renderer, 'bedroom');
  const envBio  = makeCinemaEnv(renderer, 'organ');
  scene.environment = envRoom;
  scene.environmentIntensity = 0.88;

  // Load real photographed CC0 Poly Haven bathroom HDRI into PMREMGenerator!
  const hdrReady = new Promise((resolve) => {
    const pm = new THREE.PMREMGenerator(renderer);
    pm.compileEquirectangularShader();
    new RGBELoader().load(
      './assets/real3d/bathroom_1k.hdr',
      (hdr) => {
        const rt = pm.fromEquirectangular(hdr);
        envRoom = rt.texture;
        hdr.dispose();
        pm.dispose();
        resolve(true);
      },
      undefined,
      () => { pm.dispose(); resolve(false); },
    );
  });

  const dial = makeDialSet();       dial.root.position.copy(OFF.dial);     scene.add(dial.root);
  const emg  = makeEmergencyStage(); emg.root.position.copy(OFF.emg);      scene.add(emg.root);
  const spa  = makeSpaShower();     spa.root.position.copy(OFF.spa);       scene.add(spa.root);
  const skin = makeSkinCutaway();   skin.root.position.copy(OFF.skin);     scene.add(skin.root);
  const musc = makeMuscleSet();     musc.root.position.copy(OFF.muscle);   scene.add(musc.root);
  const mirr = makeMirrorClockSet(); mirr.root.position.copy(OFF.mirror);  scene.add(mirr.root);
  const hrt  = makeHeartLungsSet(); hrt.root.position.copy(OFF.heart);     scene.add(hrt.root);
  const cof  = makeCoffeeVsBoltSet(); cof.root.position.copy(OFF.coffee);  scene.add(cof.root);
  const man  = makeManifoldSet();   man.root.position.copy(OFF.manif);     scene.add(man.root);

  // Approved HD host (re-parented cleanly at root y=0, positioned strictly per visible host set!)
  const host = makeHostHD(HOSTD, {}, 7);
  host.root.name = 'host';
  host.root.rotation.order = 'YXZ';
  const blob = host.root.children.find((q) => q.isMesh && q.material && q.material.depthWrite === false);
  if (blob) blob.visible = false;
  scene.add(host.root);

  function camRaw(t) {
    const s = activeSet(t);
    const shk = impactShake(t, SHAKE_HITS, { decay: 10.5, freq: 42 });
    let c;

    switch (s) {
      case 'dial1': {
        const u = ease(t, 0, J.s2_sw);
        c = {
          pos: v3(OFF.dial.x + lerp(-0.18, 0.08, u), lerp(0.08, 0.04, u), lerp(2.05, 1.52, u)),
          look: v3(OFF.dial.x, 0.02, -0.18),
          fov: t >= 1.0 && t < 1.5 ? crashZoom(t, 1.0, 0.22, 46, 40, { overshoot: 0.14 }) : lerp(48, 42, u),
          roll: lerp(-0.02, 0.015, u),
        };
        break;
      }
      case 'emg': {
        const u = ease(t, J.s2_sw, J.s3_hot);
        c = {
          pos: v3(OFF.emg.x + lerp(-0.32, 0.04, u), lerp(1.52, 1.48, u), lerp(3.75, 3.35, u)),
          look: v3(OFF.emg.x + 0.14, 1.38, 0.05),
          fov: t >= 3.10 && t < 3.6 ? crashZoom(t, 3.10, 0.22, 48, 43, { overshoot: 0.15 }) : lerp(51, 47, u),
          roll: lerp(0.015, -0.015, u),
        };
        break;
      }
      case 'spa_hot': {
        const u = ease(t, J.s3_hot, J.s4_vaso);
        c = {
          pos: v3(OFF.spa.x + lerp(-0.35, 0.55, u), lerp(1.56, 1.48, u), lerp(3.35, 2.45, u)),
          look: v3(OFF.spa.x + lerp(0.65, 0.88, u), 1.36, -0.78),
          fov: lerp(52, 46, u),
          roll: 0.015,
        };
        break;
      }
      case 'skin_hot': {
        c = orbitReveal(t, J.s4_vaso, J.s5_musc, v3(OFF.skin.x, 0.14, 0.12), {
          radius0: 4.10, radius1: 3.65, height0: 0.35, height1: 0.22,
          arc0: -0.26, arc1: 0.22, fov0: 50, fov1: 45, rollAmp: 0.015,
        });
        break;
      }
      case 'muscle': {
        const u = ease(t, J.s5_musc, J.s6_clk);
        c = {
          pos: v3(OFF.muscle.x + lerp(-0.35, 0.32, u), lerp(0.32, 0.16, u), lerp(4.75, 4.35, u)),
          look: v3(OFF.muscle.x, 0.04, 0),
          fov: lerp(54, 50, u),
          roll: lerp(-0.015, 0.015, u),
        };
        break;
      }
      case 'mirror': {
        const u = ease(t, J.s6_clk, J.s1_blue);
        c = {
          pos: v3(OFF.mirror.x + lerp(0.24, -0.14, u), lerp(0.26, 0.18, u), lerp(3.25, 2.65, u)),
          look: v3(OFF.mirror.x, 0.14, -0.22),
          fov: lerp(48, 43, u),
          roll: 0,
        };
        break;
      }
      case 'dial_blue': {
        const u = ease(t, J.s1_blue, J.s4_cold);
        c = {
          pos: v3(OFF.dial.x + lerp(0.22, -0.05, u), lerp(0.06, 0.02, u), lerp(1.92, 1.48, u)),
          look: v3(OFF.dial.x, 0.02, -0.18),
          fov: t >= 16.40 && t < 16.9 ? crashZoom(t, 16.40, 0.22, 46, 39, { overshoot: 0.18 }) : lerp(46, 40, u),
          roll: -0.02,
        };
        break;
      }
      case 'skin_cold': {
        c = orbitReveal(t, J.s4_cold, J.s7_hrt, v3(OFF.skin.x, 0.14, 0.12), {
          radius0: 4.05, radius1: 3.55, height0: 0.30, height1: 0.18,
          arc0: 0.24, arc1: -0.20, fov0: 50, fov1: 44, rollAmp: -0.015,
        });
        if (t >= 18.55 && t < 19.05) c.fov = crashZoom(t, 18.55, 0.20, 50, 42, { overshoot: 0.18 });
        break;
      }
      case 'heart': {
        const u = ease(t, J.s7_hrt, J.s2_vs);
        c = {
          pos: v3(OFF.heart.x + lerp(-0.48, 0.42, u), lerp(0.24, 0.18, u), lerp(5.15, 4.55, u)),
          look: v3(OFF.heart.x, 0.10, 0.0),
          fov: t >= 26.50 && t < 27.0 ? crashZoom(t, 26.50, 0.22, 50, 44, { overshoot: 0.16 }) : lerp(54, 50, u),
          roll: lerp(-0.018, 0.018, u),
        };
        break;
      }
      case 'vs': {
        const u = ease(t, J.s2_vs, J.s3_melt);
        c = {
          pos: v3(OFF.emg.x + lerp(-0.32, 0.32, u), lerp(1.48, 1.44, u), lerp(4.25, 3.85, u)),
          look: v3(OFF.emg.x, 1.18, -0.05),
          fov: lerp(52, 48, u),
          roll: 0,
        };
        break;
      }
      case 'spa_melt': {
        const u = ease(t, J.s3_melt, J.s8_cof);
        c = {
          pos: v3(OFF.spa.x + lerp(-0.75, -0.25, u), lerp(1.58, 1.48, u), lerp(3.45, 2.95, u)),
          look: v3(OFF.spa.x + 0.08, 1.32, -0.35),
          fov: lerp(52, 48, u),
          roll: 0,
        };
        break;
      }
      case 'coffee': {
        const u = ease(t, J.s8_cof, J.s9_swb);
        c = {
          pos: v3(OFF.coffee.x + lerp(-0.28, 0.24, u), lerp(0.32, 0.20, u), lerp(6.65, 6.15, u)),
          look: v3(OFF.coffee.x - 0.12, 0.02, 0),
          fov: t >= 35.75 && t < 36.2 ? crashZoom(t, 35.75, 0.20, 54, 48, { overshoot: 0.14 }) : lerp(55, 52, u),
          roll: 0,
        };
        break;
      }
      case 'manif': {
        const u = ease(t, J.s9_swb, J.s3_end);
        c = {
          pos: v3(OFF.manif.x + lerp(-0.25, 0.25, u), lerp(0.26, 0.18, u), lerp(6.55, 6.05, u)),
          look: v3(OFF.manif.x, 0.22, 0),
          fov: lerp(55, 52, u),
          roll: 0,
        };
        break;
      }
      case 'spa_end': {
        const u = ease(t, J.s3_end, J.s1_loop);
        c = {
          pos: v3(OFF.spa.x + lerp(-0.82, -0.22, u), lerp(1.56, 1.48, u), lerp(3.75, 3.35, u)),
          look: v3(OFF.spa.x - 0.02, 1.30, -0.35),
          fov: lerp(55, 52, u),
          roll: 0,
        };
        break;
      }
      default: { // dial_loop -> lands cleanly on Frame 1!
        const u = ease(t, J.s1_loop, END);
        c = {
          pos: v3(OFF.dial.x + lerp(0.24, -0.18, u), lerp(0.06, 0.08, u), lerp(1.75, 2.05, u)),
          look: v3(OFF.dial.x, 0.02, -0.18),
          fov: lerp(44, 48, u),
          roll: lerp(0.015, -0.02, u),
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
    const inDial   = s === 'dial1' || s === 'dial_blue' || s === 'dial_loop';
    const inEmg    = s === 'emg' || s === 'vs';
    const inSpa    = s === 'spa_hot' || s === 'spa_melt' || s === 'spa_end';
    const inSkin   = s === 'skin_hot' || s === 'skin_cold';
    const inMusc   = s === 'muscle';
    const inMirror = s === 'mirror';
    const inHeart  = s === 'heart';
    const inCoffee = s === 'coffee';
    const inManif  = s === 'manif';

    dial.root.visible = inDial;
    emg.root.visible  = inEmg;
    spa.root.visible  = inSpa;
    skin.root.visible = inSkin;
    musc.root.visible = inMusc;
    mirr.root.visible = inMirror;
    hrt.root.visible  = inHeart;
    cof.root.visible  = inCoffee;
    man.root.visible  = inManif;
    scene.environment = (inSkin || inMusc || inHeart) ? envBio : envRoom;

    const showHost = inEmg || s === 'spa_melt' || s === 'spa_end';
    host.root.visible = showHost;

    let focusTarget = OFF.dial.clone();
    let subjects = [], focus = [], actors = [];

    if (inDial) {
      let temp = 0.48;
      if (s === 'dial1') temp = lerp(0.50, 0.02, ease(t, 0.85, 2.0));
      else if (s === 'dial_blue') temp = lerp(0.45, 0.98, ease(t, 16.25, 17.5));
      else temp = lerp(0.95, 0.50, ease(t, J.s1_loop, END));
      dial.update(t, camera, temp);
      focusTarget = v3(OFF.dial.x, 0.02, -0.18);
    }

    if (inEmg) {
      const flipped = s === 'emg' ? ease(t, 3.05, 3.45) : 0;
      emg.update(t, { flipped, showdown: s === 'vs' });
      const hx = OFF.emg.x + (s === 'emg' ? -0.34 : 0.0);
      host.root.position.set(hx, 0, 0.05);
      host.root.rotation.set(0, s === 'emg' ? 0.36 : 0.0, 0);
      const expr = snapExpr(EXPR_KEYS, t, { snapDur: 0.10 });
      const reach = actBeat(t, 3.0, { hold: 1.5 });
      const lk = s === 'vs'
        ? eyelineLead(t, (tt) => v3(OFF.emg.x + Math.sin(tt * 2.2) * 1.1, 1.45, 0.0), { lead: 0.12 })
        : eyelineLead(t, () => v3(OFF.emg.x + 0.58, 1.48, 0.25), { lead: 0.12 });
      const arms = s === 'emg'
        ? { L: { fk: [0.15, 0.12, 0.32, 0] }, R: { fk: [0.85 * reach + 0.25, 0.28, 0.35, 0] } }
        : { L: { fk: [0.35, 0.28, 0.55, 0] }, R: { fk: [0.35, 0.28, 0.55, 0] } };
      updateRiggedHost(
        host, t, { expr, arms, look: lk },
        {
          grounds: emg.grounds,
          lookTarget: lk,
          lookWeight: 0.72,
          rootPosFn: () => v3(hx, 0, 0.05),
        },
      );
      focusTarget = v3(hx, 1.50, 0.05);
      subjects = [['host_face', focusTarget, host.root]];
      focus = [['host_face', focusTarget, host.root, 0.92]];
      actors = [['host', host.root, { air: false }]];
    }

    if (inSpa) {
      // STRICTLY sync dial/steam color to spoken words!
      let temp = 0.0;
      if (s === 'spa_hot' || s === 'spa_melt') temp = 0.0; // HOT glowing red + thick warm steam!
      else temp = lerp(1.0, 0.0, ease(t, 45.25, 46.25));   // BLUE on "freezing cold" -> RED + steam on "crank it until it steams"!
      spa.update(t, camera, temp);
      if (showHost) {
        const hx = OFF.spa.x - 0.54;
        host.root.position.set(hx, 0, 0.18);
        host.root.rotation.set(0, 0.35, 0);
        const expr = snapExpr(EXPR_KEYS, t, { snapDur: 0.10 });
        const arms = s === 'spa_melt'
          ? { L: { fk: [0.22, 0.14, 0.42, 0] }, R: { fk: [0.28, 0.14, 0.46, 0] } }
          : { L: { fk: [0.18, 0.14, 0.38, 0] }, R: { fk: [0.46, 0.20, 0.55, 0] } };
        const lookPt = camera ? camera.position.clone() : v3(hx, 1.55, 2.5);
        updateRiggedHost(
          host, t, { expr, arms, look: lookPt },
          {
            grounds: spa.grounds,
            lookTarget: lookPt,
            lookWeight: 0.65,
            rootPosFn: () => v3(hx, 0, 0.18),
          },
        );
        focusTarget = v3(hx, 1.52, 0.18);
        subjects = [['host_face', focusTarget, host.root]];
        focus = [['host_face', focusTarget, host.root, 0.92]];
        actors = [['host', host.root, { air: false }]];
      } else {
        focusTarget = v3(OFF.spa.x + 0.95, 1.28, -0.78);
      }
    }

    if (inSkin) {
      const isCold = s === 'skin_cold';
      const cold = isCold ? ease(t, 18.45, 19.65) : 0.0;
      const brainFlash = isCold ? win(t, 18.40, 18.55, 18.85, 19.25) : 0.0;
      skin.update(t, camera, { cold, brainFlash, heat: isCold ? 0.0 : 1.0 });
      focusTarget = v3(OFF.skin.x, 0.14, 0.12);
    }

    if (inMusc) {
      musc.update(t, camera, { floppy: ease(t, 11.15, 12.85) });
      focusTarget = v3(OFF.muscle.x, 0.04, 0);
    }

    if (inMirror) {
      mirr.update(t, camera, { mins: ease(t, 13.45, 15.65) * 20 });
      focusTarget = v3(OFF.mirror.x, 0.14, -0.22);
    }

    if (inHeart) {
      hrt.update(t, camera, { sprint: ease(t, 23.3, 25.0), gasp: win(t, 26.25, 26.60, 27.30, 27.75) });
      focusTarget = v3(OFF.heart.x, 0.12, 0);
    }

    if (inCoffee) {
      cof.update(t, camera, { charge: ease(t, 35.35, 36.15) });
      focusTarget = v3(OFF.coffee.x, 0.05, 0);
    }

    if (inManif) {
      man.update(t, camera, { flip: ease(t, 39.2, 41.2) });
      focusTarget = v3(OFF.manif.x, 0.18, 0);
    }

    return { focusDist: applyFocus(camera, focusTarget), subjects, focus, actors };
  }

  function film(t, camera) {
    const s = activeSet(t);
    const bio = s === 'skin_hot' || s === 'skin_cold' || s === 'muscle' || s === 'heart';
    return {
      focus: applyFocus(camera, camRaw(t).look, { minDist: 0.25 }),
      aperture: bio ? 0.0025 : 0.0028,
      exposure: bio ? 1.12 : 1.05,
      bloomP: [1.35, bio ? 0.22 : 0.11, 0.45],
      sat: 1.16,
      con: 1.08,
      vig: 0.18,
      water: false, mirror: false, under: false,
    };
  }

  function overlay(g, t, W, H) {
    const drawBadge = (text, bg, y, a) => {
      if (a < 0.02) return;
      g.save(); g.globalAlpha = a; g.translate(W / 2, y);
      g.font = '900 40px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const w = g.measureText(text).width + 64, h = 76;
      g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 38);
      g.fillStyle = bg; g.fill(); g.lineWidth = 6; g.strokeStyle = '#ffffff'; g.stroke();
      g.fillStyle = '#ffffff'; g.fillText(text, 0, 2);
      g.restore();
    };

    drawBadge('44°C / 111°F — BOILING HOT', '#e03b2d', H * 0.85, win(t, 6.0, 6.25, 8.15, 8.4));
    drawBadge('VASODILATION: DOORS OPEN', '#e03b2d', H * 0.85, win(t, 8.6, 8.85, 10.55, 10.8));
    drawBadge('HEAT OUT — MUSCLES FLOPPY', '#d9731e', H * 0.85, win(t, 11.0, 11.25, 13.05, 13.3));
    drawBadge('VASOCONSTRICTION: SHUT', '#0d8fc9', H * 0.85, win(t, 18.7, 18.95, 22.8, 23.1));
    drawBadge('COLD SHOCK GASP', '#0d8fc9', H * 0.85, win(t, 23.5, 23.75, 27.4, 27.7));
    drawBadge('3 COFFEES  vs  COLD SHOCK', '#3056d3', H * 0.85, win(t, 35.2, 35.45, 38.2, 38.45));
  }

  return {
    scene,
    camRaw,
    update,
    film,
    overlay,
    ready: Promise.all([hdrReady, hrt.ready]),
    captionY: 0.72, // Zack-style lower-center captions (Rule 24)
    title: null,
    hilite: new Set(['ONE', 'MILLIMETER', 'EMERGENCY', 'SWITCH', 'BOILING', 'HOT', 'WIDE', 'OPEN', 'FLOPPY', 'TWENTY', 'MINUTES', 'BLUE', 'FREEZING', 'COLD', 'SHUT', 'HEART', 'GASP', 'ICE', 'LAVA', 'COFFEES', 'OPPOSITE', 'PLUMBING', 'STEAMS', 'LIKE', 'COMMENT']),
    cta: { t0: 48.25, t1: 52.8, lines: ['LIKE HOT 🔥 · COMMENT COLD 🧊'], y: 1660 },
  };
}
