// "Cold Shower vs. Hot Shower" — Episode 30 (53.88 s, creator's own clean voice, loops).
// Built from line 1 with Rules 20, 21 & 22 + our upgraded workflow:
//   - Modern, realistic, minimalistic, cozy spa bathroom (oak slats, LED cove, rain shower, 3 espresso-cup Easter egg!)
//   - 100% dynamic camera-movement fly-through transitions (portal entries ONLY split camSmooth — NO fake cuts/black dips!)
//   - Macro skin blood-vessel cutaway (vasodilation wide crimson <-> vasoconstriction icy blue + pulsing heart core + split-switch twist!)
//   - REAL ray-parity contact() collision check (host planted at y=0, well clear of shower & bench!)
//   - Live focus = camera.position.distanceTo(focusTarget) every frame
import * as THREE from 'three';
import { v3, lerp, smooth, ramp } from './core.js';
import { makeHostHD } from './hosthd.js';
import { EXPR } from './human.js';
import { makeBathroom } from './bath/bathroom.js';
import { makeVesselSet } from './bath/vessels.js';
import { makeCinemaEnv } from './bath/cinematic.js';

export const END = 53.88;

// n0: 0.00, n1: 5.97, n2: 10.92, n3: 16.10, n4: 18.40, n5: 23.27,
// n6: 27.93, n7: 32.23, n8: 35.15, n9: 38.63, n10: 43.20, n11: 48.33
export const J = {
  v1: 5.90,    // fly straight into glowing RED hot dial ring -> vasodilation macro
  b1: 16.02,   // fly back out to close-up dial knob twisting BLUE
  v2: 18.32,   // dive straight through icy blue shower mist -> vasoconstriction slamming shut
  b2: 27.85,   // soar out to high 3/4 spa bathroom crane shot (Team Ice vs Team Lava!)
  v3: 38.55,   // dive straight back into split-plumbing opposite switches twist!
  b3: 43.12,   // pull out to dynamic orbiting spa finale -> loop to Frame 1 knob!
};

export const JOINS = [
  { t: J.v1, kind: 'portal' },
  { t: J.b1, kind: 'portal' },
  { t: J.v2, kind: 'portal' },
  { t: J.b2, kind: 'portal' },
  { t: J.v3, kind: 'portal' },
  { t: J.b3, kind: 'portal' },
];

const win = (t, a, b, c, d) => smooth(ramp(t, a, b)) * (1 - smooth(ramp(t, c, d)));
const ease = (t, a, b) => smooth(ramp(t, a, b));
const easeIn = (x) => x * x;
const easeOut = (x) => 1 - (1 - x) * (1 - x);
const VESSEL_POS = v3(60, 0, 0);
const isVessel = (t) => (t >= J.v1 && t < J.b1) || (t >= J.v2 && t < J.b2) || (t >= J.v3 && t < J.b3);

export function buildWorld(renderer, EVENTS, LINES, HOSTD) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#141210');

  const bEnv = makeCinemaEnv(renderer, 'bedroom');
  const vEnv = makeCinemaEnv(renderer, 'organ');
  scene.environment = bEnv;
  scene.environmentIntensity = 0.85;

  const bath = makeBathroom();
  scene.add(bath.root);

  const vessels = makeVesselSet();
  vessels.root.position.copy(VESSEL_POS);
  scene.add(vessels.root);

  // Host planted cleanly on stone floor (y = 0, x = -0.48, z = 0.16) — wide clear of shower & bench!
  const host = makeHostHD(HOSTD, {}, 7);
  host.root.name = 'host';
  host.root.rotation.order = 'YXZ';
  const blob = host.root.children.find((q) => q.isMesh && q.material && q.material.depthWrite === false);
  if (blob) blob.visible = false;
  scene.add(host.root);

  // Smooth lens-fill portal immersion wash (glowing red hot water / icy blue cold shock / split glow)
  const portalTint = (t) => {
    const p1 = win(t, J.v1 - 0.14, J.v1 - 0.02, J.v1 + 0.02, J.v1 + 0.16);
    if (p1 > 0.01) return { col: '#ff5233', a: p1 * 0.90 };
    const p2 = win(t, J.b1 - 0.14, J.b1 - 0.02, J.b1 + 0.02, J.b1 + 0.16);
    if (p2 > 0.01) return { col: '#ffd9b3', a: p2 * 0.86 };
    const p3 = win(t, J.v2 - 0.14, J.v2 - 0.02, J.v2 + 0.02, J.v2 + 0.16);
    if (p3 > 0.01) return { col: '#3bcaff', a: p3 * 0.90 };
    const p4 = win(t, J.b2 - 0.14, J.b2 - 0.02, J.b2 + 0.02, J.b2 + 0.16);
    if (p4 > 0.01) return { col: '#c4efff', a: p4 * 0.86 };
    const p5 = win(t, J.v3 - 0.14, J.v3 - 0.02, J.v3 + 0.02, J.v3 + 0.16);
    if (p5 > 0.01) return { col: '#ffe1b8', a: p5 * 0.86 };
    const p6 = win(t, J.b3 - 0.14, J.b3 - 0.02, J.b3 + 0.02, J.b3 + 0.16);
    if (p6 > 0.01) return { col: '#d4f0ff', a: p6 * 0.86 };
    return null;
  };

  function camRaw(t) {
    // ------------------------------------------------------------ n0: KNOB CLOSE-UP -> FULL SPA REVEAL -> RED DIVE (0 - 5.90 s)
    if (t < J.v1) {
      if (t < 2.9) {
        // Frame 1 hook: tight dramatic shot right on the matte-black dial knob twisting 1mm with glowing RED ring!
        const u = easeOut(ramp(t, 0, 2.9));
        return {
          pos: v3(lerp(0.86, -0.35, u), lerp(1.20, 1.56, u), lerp(-0.18, 2.55, u)),
          look: v3(lerp(1.02, 0.14, u), lerp(1.22, 1.38, u), lerp(-1.10, -0.32, u)),
          fov: lerp(42, 54, u),
          roll: lerp(-0.04, 0.01, u),
        };
      }
      // Accelerate straight back INTO the glowing red shower knob ring!
      const u = easeIn(ramp(t, 2.9, J.v1));
      return {
        pos: v3(lerp(-0.35, 1.02, u), lerp(1.56, 1.18, u), lerp(2.55, -0.42, u)),
        look: v3(lerp(0.14, 1.02, u), lerp(1.38, 1.18, u), lerp(-0.32, -1.12, u)),
        fov: lerp(54, 34, u),
        roll: lerp(0.01, -0.05, u),
      };
    }

    // ------------------------------------------------------------ MACRO 1: VASODILATION (BOILING HOT, 5.90 - 16.02 s)
    if (t < J.b1) {
      const u = ramp(t, J.v1, J.b1);
      const exit = easeIn(ramp(t, 15.0, J.b1));
      return {
        pos: v3(VESSEL_POS.x + lerp(-1.85, 1.65, u), lerp(0.85, 1.25, Math.sin(u * Math.PI * 0.8)), lerp(3.45, 1.45, exit) + 0.35 * Math.sin(u * Math.PI)),
        look: v3(VESSEL_POS.x + lerp(-0.2, 0.3, u), 0.15, 0),
        fov: lerp(48, 36, exit),
        roll: lerp(-0.025, 0.03, u),
      };
    }

    // ------------------------------------------------------------ n3: BLUE KNOB SNAP DIVE (16.02 - 18.32 s)
    if (t < J.v2) {
      const u = ramp(t, J.b1, J.v2);
      const dive = easeIn(ramp(t, 17.5, J.v2));
      return {
        pos: v3(lerp(0.62, 1.02, u), lerp(1.32, 1.18, dive), lerp(0.32, -0.48, dive)),
        look: v3(1.02, 1.18, -1.12),
        fov: lerp(46, 34, dive),
        roll: lerp(0.04, -0.05, dive),
      };
    }

    // ------------------------------------------------------------ MACRO 2: VASOCONSTRICTION + HEART SPRINT (18.32 - 27.85 s)
    if (t < J.b2) {
      const u = ramp(t, J.v2, J.b2);
      const shk = smooth(ramp(t, 18.5, 19.3)) * (1 - smooth(ramp(t, 22.8, 23.6))) * 0.028 * Math.sin(t * 38.0);
      const trackHeart = ease(t, 23.2, 26.8);
      const exit = easeIn(ramp(t, 26.9, J.b2));
      return {
        pos: v3(VESSEL_POS.x + lerp(-1.45, 2.25, trackHeart) + shk, lerp(0.95, 0.45, trackHeart) + shk * 0.7, lerp(3.65, 2.55, trackHeart) - exit * 1.1),
        look: v3(VESSEL_POS.x + lerp(0.0, 2.15, trackHeart), 0.12, 0),
        fov: lerp(48, 36, exit),
        roll: lerp(-0.045, 0.025, trackHeart),
      };
    }

    // ------------------------------------------------------------ n6-n8: HIGH 3/4 SPA CRANE (TEAM ICE vs TEAM LAVA, 27.85 - 38.55 s)
    if (t < J.v3) {
      const u = ramp(t, J.b2, J.v3);
      const dive = easeIn(ramp(t, 37.6, J.v3));
      const arc = lerp(-0.72, 0.48, u);
      return {
        pos: v3(
          lerp(Math.sin(arc) * 2.55, 1.02, dive),
          lerp(1.92 - 0.32 * Math.sin(u * Math.PI), 1.18, dive),
          lerp(Math.cos(arc) * 2.75, -0.45, dive),
        ),
        look: v3(lerp(0.08, 1.02, dive), lerp(1.28, 1.18, dive), lerp(-0.36, -1.12, dive)),
        fov: lerp(54, 34, dive),
        roll: lerp(0.02, -0.02, u),
      };
    }

    // ------------------------------------------------------------ MACRO 3: SPLIT OPPOSITE SWITCHES (38.55 - 43.12 s)
    if (t < J.b3) {
      const u = ramp(t, J.v3, J.b3);
      const exit = easeIn(ramp(t, 42.2, J.b3));
      return {
        pos: v3(VESSEL_POS.x + lerp(-0.85, 0.85, u), lerp(1.35, 1.85, u), lerp(3.45, 1.85, exit)),
        look: v3(VESSEL_POS.x, 0.14, 0),
        fov: lerp(48, 36, exit),
        roll: 0,
      };
    }

    // ------------------------------------------------------------ n10-n11: ORBITING SPA FINALE -> SEAMLESS LOOP TO FRAME 1 KNOB! (43.12 - 53.88 s)
    const u = ramp(t, J.b3, END);
    const loopBack = ease(t, 50.8, END);
    const arc = lerp(-0.62, 0.48, u);
    return {
      pos: v3(
        lerp(Math.sin(arc) * 2.55, 0.86, loopBack),
        lerp(1.56, 1.20, loopBack),
        lerp(Math.cos(arc) * 2.65, -0.18, loopBack),
      ),
      look: v3(lerp(0.12, 1.02, loopBack), lerp(1.36, 1.22, loopBack), lerp(-0.36, -1.10, loopBack)),
      fov: lerp(52, 42, loopBack),
      roll: lerp(0.015, -0.04, loopBack),
    };
  }

  function focusTarget(t) {
    if (isVessel(t)) {
      const xOff = (t >= J.v2 && t < J.b2) ? lerp(0.0, 2.05, ease(t, 23.2, 26.8)) : 0.0;
      return v3(VESSEL_POS.x + xOff, 0.12, 0);
    }
    if (t < 2.2 || (t >= J.b1 && t < J.v2) || t >= 51.0) return v3(1.02, 1.18, -1.10);
    return v3(-0.48, 1.48, 0.16);
  }

  function update(t, camera) {
    const showV = isVessel(t);
    bath.root.visible = !showV;
    host.root.visible = !showV;
    vessels.root.visible = showV;
    scene.environment = showV ? vEnv : bEnv;

    if (showV) {
      let tempL = 0, tempR = 0, sprint = 0;
      if (t < J.b1) {
        tempL = tempR = 0.0; // boiling hot wide open!
      } else if (t < J.b2) {
        const freeze = smooth(ramp(t, 18.4, 19.6));
        tempL = tempR = freeze;
        sprint = smooth(ramp(t, 23.0, 24.4));
      } else {
        tempL = 0.0; // HOT crimson left
        tempR = 1.0; // COLD icy blue right!
      }
      vessels.update(t, camera, { tempL, tempR, sprint });
      const tgt = focusTarget(t);
      return {
        focusDist: camera ? camera.position.distanceTo(tgt) : 3.2,
        subjects: [['vessels', tgt, vessels.root]],
        focus: [['vessels', tgt, vessels.root, 0.92]],
        actors: [],
      };
    }

    // Bath temperature dial animation
    let temp = 0.0;
    if (t < 2.5) temp = 0.5 + 0.4 * Math.sin(t * 5.0);
    else if (t < J.v1) temp = 0.0;
    else if (t < J.v2) temp = smooth(ramp(t, 16.2, 17.5));
    else if (t < J.v3) temp = smooth(ramp(t, 34.8, 35.8)) * (1 - smooth(ramp(t, 37.2, 38.2)));
    else temp = 0.5 + 0.45 * Math.sin(t * 1.4);

    bath.update(t, camera, temp);

    // Host standing cleanly at (-0.48, 0, 0.16) — wide clear of shower & oak bench!
    let expr = EXPR.neutral;
    let yaw = 0.42;
    let arms = { L: { fk: [0.10, 0.08, 0.28, 0] }, R: { fk: [0.22, 0.12, 0.45, 0] } };
    if (t < J.v1) {
      expr = EXPR.shock || EXPR.surprised || EXPR.neutral;
      arms = { L: { fk: [0.16, 0.14, 0.38, 0] }, R: { fk: [0.58, 0.18, 0.65, 0] } };
    } else if (t < J.v2) {
      expr = EXPR.worry || EXPR.fear || EXPR.neutral;
    } else if (t < J.v3) {
      expr = t < 35.0 ? (EXPR.happy || EXPR.neutral) : (EXPR.shock || EXPR.excited || EXPR.neutral);
      arms = { L: { fk: [0.22, 0.18, 0.48, 0] }, R: { fk: [0.35, 0.16, 0.52, 0] } };
    } else {
      expr = t < 48.3 ? (EXPR.happy || EXPR.neutral) : (EXPR.smug || EXPR.happy || EXPR.neutral);
      const wv = Math.sin(t * 2.6) * 0.12;
      arms = { L: { fk: [0.18 + wv, 0.16, 0.40, 0] }, R: { fk: [0.34 - wv, 0.18, 0.48, 0] } };
    }

    host.root.position.set(-0.48, 0.0, 0.16);
    host.root.rotation.set(0, yaw, 0);
    const hostHead = v3(-0.48, 1.56, 0.16);
    host.update(t, { expr, arms, look: camera ? camera.position.clone() : v3(0, 1.55, 2.2) });

    const trackHost = (t >= 2.1 && t < 3.4) || (t >= 28.5 && t < 36.8) || (t >= 44.0 && t < 50.0);
    return {
      focusDist: camera ? camera.position.distanceTo(focusTarget(t)) : 2.8,
      subjects: trackHost ? [['host_face', hostHead, host.root]] : [],
      focus: trackHost ? [['host_face', hostHead, host.root, 0.92]] : [],
      actors: [['host', host.root, { air: false }]],
    };
  }

  function film(t, camera) {
    const showV = isVessel(t);
    const dist = camera ? camera.position.distanceTo(focusTarget(t)) : (showV ? 3.2 : 2.6);
    return {
      focus: Math.max(0.25, dist),
      aperture: showV ? 0.003 : 0.0035,
      exposure: showV ? 1.12 : 1.04,
      bloomP: [1.35, showV ? 0.24 : 0.12, 0.45],
      sat: 1.16,
      con: 1.08,
      vig: 0.20,
      water: false,
      mirror: false,
      under: false,
    };
  }

  function overlay(g, t, W, H) {
    const pt = portalTint(t);
    if (pt) {
      g.save();
      g.globalAlpha = pt.a;
      g.fillStyle = pt.col;
      g.fillRect(0, 0, W, H);
      g.restore();
    }

    const drawPill = (text, bg, y, a) => {
      if (a < 0.02) return;
      g.save();
      g.globalAlpha = a;
      g.translate(W / 2, y);
      g.font = '900 42px Inter';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const w = g.measureText(text).width + 68, h = 80;
      g.beginPath();
      g.roundRect(-w / 2, -h / 2, w, h, 40);
      g.fillStyle = bg;
      g.fill();
      g.lineWidth = 7;
      g.strokeStyle = '#ffffff';
      g.stroke();
      g.fillStyle = '#ffffff';
      g.fillText(text, 0, 2);
      g.restore();
    };

    drawPill('HOT: VESSELS WIDE OPEN', '#e03b2d', H * 0.84, win(t, 6.2, 6.5, 15.2, 15.6));
    drawPill('COLD: VESSELS SLAM SHUT', '#0d8fc9', H * 0.84, win(t, 18.8, 19.1, 27.0, 27.4));
    drawPill('OPPOSITE PLUMBING SWITCHES', '#6b4dff', H * 0.84, win(t, 38.9, 39.2, 42.4, 42.8));
  }

  return {
    scene,
    camRaw,
    update,
    film,
    overlay,
    title: null,
    hilite: new Set(['ONE', 'MILLIMETER', 'EMERGENCY', 'SWITCH', 'BOILING', 'HOT', 'WIDE', 'OPEN', 'FLOPPY', 'TWENTY', 'BLUE', 'FREEZING', 'COLD', 'SHUT', 'SECONDS', 'HEART', 'GASP', 'ICE', 'LAVA', 'COFFEES', 'OPPOSITE', 'PLUMBING', 'STEAMS', 'LIKE', 'COMMENT']),
    cta: { t0: 43.8, t1: 50.2, lines: ['TEAM ICE 🧊 OR TEAM LAVA 🔥? 👇'], y: 1580 },
  };
}
