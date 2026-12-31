// "Cold Shower vs. Hot Shower" — Episode 30 (53.88 s, creator's own clean voice, loops).
// UPGRADED with Rule 23 (Zack D. Films-inspired camera, acting & cutaway craft):
//   - macroDive() plunging into the glowing RED dial ring & ICY BLUE dial ring
//   - crashZoom() overshoot FOV snaps on hook twist, cold-shock slam, heart sprint & split twist
//   - impactShake() deterministic micro-shake on clicks & cold shock
//   - orbitReveal() curved parallax crane shot in the cozy Rule 22 spa bathroom (3 espresso cups Easter egg!)
//   - scalePullback() dramatic orbiting finale looping straight back to Frame 1 knob
//   - actBeat(), snapExpr() & eyelineLead() weighted snappy acting (eyes lead head!)
//   - REAL ray-parity contact() collision check (host planted at y=0, 0 sinks/floats!)
import * as THREE from 'three';
import { v3, lerp, smooth, ramp } from './core.js';
import { makeHostHD } from './hosthd.js';
import { EXPR } from './human.js';
import { actBeat, snapExpr, eyelineLead } from './alive.js';
import { macroDive, crashZoom, orbitReveal, scalePullback, impactShake, applyFocus } from './zack.js';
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
const VESSEL_POS = v3(60, 0, 0);
const KNOB_POS = v3(1.02, 1.18, -1.10);
const HOST_HEAD = v3(-0.48, 1.56, 0.16);
const isVessel = (t) => (t >= J.v1 && t < J.b1) || (t >= J.v2 && t < J.b2) || (t >= J.v3 && t < J.b3);

// Deterministic hit times for subtle micro-shake (knob jerks, cold slam, heart burst, twist!)
const SHAKE_HITS = [
  { t: 0.92, amp: 0.018 },
  { t: 16.35, amp: 0.022 },
  { t: 18.65, amp: 0.042 },
  { t: 23.30, amp: 0.028 },
  { t: 38.80, amp: 0.026 },
];

// Snappy Zack-style expression timeline (3-frame crisp hits!)
const EXPR_KEYS = [
  [0.00, EXPR.shock || EXPR.surprised || EXPR.neutral],
  [5.90, EXPR.neutral],
  [16.02, EXPR.nervous || EXPR.worried || EXPR.neutral],
  [27.85, EXPR.smug || EXPR.smile || EXPR.neutral],
  [32.25, EXPR.excited || EXPR.grin || EXPR.neutral],
  [35.15, EXPR.ohno || EXPR.shock || EXPR.neutral],
  [43.12, EXPR.smile || EXPR.neutral],
  [48.33, EXPR.smug || EXPR.smile || EXPR.neutral],
];

export function buildWorld(renderer, EVENTS, LINES, HOSTD) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#141210');

  const bEnv = makeCinemaEnv(renderer, 'bedroom');
  const vEnv = makeCinemaEnv(renderer, 'organ');
  scene.environment = bEnv;
  scene.environmentIntensity = 0.88;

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

  const portalTint = (t) => {
    const p1 = win(t, J.v1 - 0.13, J.v1 - 0.02, J.v1 + 0.02, J.v1 + 0.15);
    if (p1 > 0.01) return { col: '#ff5233', a: p1 * 0.90 };
    const p2 = win(t, J.b1 - 0.13, J.b1 - 0.02, J.b1 + 0.02, J.b1 + 0.15);
    if (p2 > 0.01) return { col: '#ffd9b3', a: p2 * 0.86 };
    const p3 = win(t, J.v2 - 0.13, J.v2 - 0.02, J.v2 + 0.02, J.v2 + 0.15);
    if (p3 > 0.01) return { col: '#3bcaff', a: p3 * 0.90 };
    const p4 = win(t, J.b2 - 0.13, J.b2 - 0.02, J.b2 + 0.02, J.b2 + 0.15);
    if (p4 > 0.01) return { col: '#c4efff', a: p4 * 0.86 };
    const p5 = win(t, J.v3 - 0.13, J.v3 - 0.02, J.v3 + 0.02, J.v3 + 0.15);
    if (p5 > 0.01) return { col: '#ffe1b8', a: p5 * 0.86 };
    const p6 = win(t, J.b3 - 0.13, J.b3 - 0.02, J.b3 + 0.02, J.b3 + 0.15);
    if (p6 > 0.01) return { col: '#d4f0ff', a: p6 * 0.86 };
    return null;
  };

  function camRaw(t) {
    const shake = impactShake(t, SHAKE_HITS, { decay: 10.5, freq: 44 });
    let c;

    // ------------------------------------------------------------ n0: HOOK KNOB -> CRASH ZOOM -> SCALE PULLBACK -> RED MACRO DIVE
    if (t < J.v1) {
      if (t < 2.9) {
        c = scalePullback(t, 0.0, 2.9, v3(0.74, 1.24, -0.28), v3(-0.22, 1.54, 3.05), KNOB_POS, v3(0.06, 1.32, -0.28), { fovNear: 40, fovFar: 56, curve: 1.1 });
        if (t >= 0.90 && t < 1.32) c.fov = crashZoom(t, 0.90, 0.24, c.fov, c.fov - 5.5, { overshoot: 0.14 });
      } else {
        c = macroDive(t, 2.9, J.v1, v3(-0.22, 1.54, 3.05), v3(1.02, 1.18, -0.44), v3(0.06, 1.32, -0.28), KNOB_POS, { fovOuter: 56, fovInner: 33, curve: 1.9, roll: -0.04 });
      }
    }
    // ------------------------------------------------------------ MACRO 1: VASODILATION (WIDE HOT + OUTWARD ARROWS)
    else if (t < J.b1) {
      const u = ramp(t, J.v1, J.b1);
      const center = v3(VESSEL_POS.x + lerp(-0.12, 0.18, u), 0.12, 0);
      if (t < 14.9) {
        c = orbitReveal(t, J.v1, 14.9, center, { radius0: 4.18, radius1: 3.78, height0: 0.96, height1: 1.18, arc0: -0.44, arc1: 0.38, fov0: 50, fov1: 45, rollAmp: 0.02 });
      } else {
        const tgt = v3(VESSEL_POS.x, 0.12, 0);
        c = macroDive(t, 14.9, J.b1, v3(VESSEL_POS.x + 1.45, 1.15, 3.15), v3(VESSEL_POS.x, 0.25, 1.55), tgt, tgt, { fovOuter: 45, fovInner: 36, curve: 1.6 });
      }
    }
    // ------------------------------------------------------------ n3: BLUE KNOB SNAP DIVE
    else if (t < J.v2) {
      c = macroDive(t, J.b1, J.v2, v3(0.62, 1.32, 0.34), v3(1.02, 1.18, -0.48), KNOB_POS, KNOB_POS, { fovOuter: 46, fovInner: 33, curve: 2.1, roll: -0.04 });
      if (t >= 16.32 && t < 16.8) c.fov = crashZoom(t, 16.32, 0.20, c.fov, c.fov - 5.5, { overshoot: 0.18 });
    }
    // ------------------------------------------------------------ MACRO 2: VASOCONSTRICTION + HEART SPRINT ARROWS
    else if (t < J.b2) {
      const trackHeart = ease(t, 23.2, 26.8);
      const focusX = VESSEL_POS.x + lerp(0.0, 2.05, trackHeart);
      if (t < 26.8) {
        c = {
          pos: v3(VESSEL_POS.x + lerp(-1.25, 2.25, trackHeart), lerp(0.92, 0.46, trackHeart), lerp(3.85, 2.85, trackHeart)),
          look: v3(focusX, 0.12, 0),
          fov: lerp(50, 42, trackHeart),
          roll: lerp(-0.04, 0.025, trackHeart),
        };
        if (t >= 18.60 && t < 19.2) c.fov = crashZoom(t, 18.60, 0.22, 50, 39, { overshoot: 0.20 });
        if (t >= 23.28 && t < 23.8) c.fov = crashZoom(t, 23.28, 0.22, c.fov, c.fov - 6.0, { overshoot: 0.15 });
      } else {
        const tgt = v3(VESSEL_POS.x + 2.05, 0.12, 0);
        c = macroDive(t, 26.8, J.b2, v3(VESSEL_POS.x + 2.25, 0.46, 2.85), v3(VESSEL_POS.x + 2.15, 0.14, 1.48), tgt, tgt, { fovOuter: 42, fovInner: 35, curve: 1.7 });
      }
    }
    // ------------------------------------------------------------ n6-n8: HIGH 3/4 SPA CRANE (HOST + 3 CUPS + SHOWER KNOB ALL IN FRAME!)
    else if (t < J.v3) {
      const ctr = v3(0.08, 1.26, -0.32);
      if (t < 37.5) {
        c = orbitReveal(t, J.b2, 37.5, ctr, { radius0: 3.45, radius1: 3.22, height0: 0.56, height1: 0.34, arc0: -0.22, arc1: 0.16, fov0: 58, fov1: 54, rollAmp: 0.015 });
      } else {
        c = macroDive(t, 37.5, J.v3, v3(0.60, 1.60, 2.86), v3(1.02, 1.18, -0.45), ctr, KNOB_POS, { fovOuter: 54, fovInner: 33, curve: 2.0 });
      }
    }
    // ------------------------------------------------------------ MACRO 3: SPLIT OPPOSITE SWITCHES TWIST!
    else if (t < J.b3) {
      const center = v3(VESSEL_POS.x, 0.12, 0);
      if (t < 42.2) {
        c = orbitReveal(t, J.v3, 42.2, center, { radius0: 4.10, radius1: 3.85, height0: 1.15, height1: 1.55, arc0: -0.22, arc1: 0.22, fov0: 50, fov1: 45, rollAmp: 0.01 });
        if (t >= 38.75 && t < 39.25) c.fov = crashZoom(t, 38.75, 0.22, c.fov, c.fov - 5.5, { overshoot: 0.16 });
      } else {
        c = macroDive(t, 42.2, J.b3, v3(VESSEL_POS.x + 0.85, 1.62, 3.65), v3(VESSEL_POS.x + 0.1, 0.35, 1.55), center, center, { fovOuter: 45, fovInner: 35, curve: 1.8 });
      }
    }
    // ------------------------------------------------------------ n10-n11: ORBITING SPA FINALE -> SEAMLESS LOOP TO FRAME 1 KNOB!
    else if (t < 50.8) {
      const ctr = v3(0.08, 1.28, -0.32);
      c = orbitReveal(t, J.b3, 50.8, ctr, { radius0: 3.42, radius1: 3.24, height0: 0.28, height1: 0.22, arc0: -0.22, arc1: 0.14, fov0: 58, fov1: 54, rollAmp: 0.012 });
    } else {
      c = macroDive(t, 50.8, END, v3(0.52, 1.50, 2.88), v3(0.74, 1.24, -0.28), v3(0.08, 1.28, -0.32), KNOB_POS, { fovOuter: 54, fovInner: 40, curve: 1.6, roll: -0.04 });
    }

    c.pos.add(shake);
    c.look.addScaledVector(shake, 0.45);
    return c;
  }

  function focusTarget(t) {
    if (isVessel(t)) {
      const xOff = (t >= J.v2 && t < J.b2) ? lerp(0.0, 2.05, ease(t, 23.2, 26.8)) : 0.0;
      return v3(VESSEL_POS.x + xOff, 0.12, 0);
    }
    if (t < 2.2 || (t >= J.b1 && t < J.v2) || t >= 51.0) return KNOB_POS.clone();
    return HOST_HEAD.clone();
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
        tempL = tempR = 0.0;
      } else if (t < J.b2) {
        tempL = tempR = smooth(ramp(t, 18.4, 19.6));
        sprint = smooth(ramp(t, 23.0, 24.4));
      } else {
        tempL = 0.0; // HOT crimson left + outward arrows!
        tempR = 1.0; // COLD icy cyan right + inward arrows!
      }
      vessels.update(t, camera, { tempL, tempR, sprint });
      const tgt = focusTarget(t);
      return {
        focusDist: applyFocus(camera, tgt),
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

    // Weighted snappy Zack-style acting using actBeat(), snapExpr() & eyelineLead()!
    const expr = snapExpr(EXPR_KEYS, t, { snapDur: 0.10 });
    const g1 = actBeat(t, 0.70, { hold: 1.6 });
    const g2 = actBeat(t, 28.6, { hold: 2.0 });
    const g3 = actBeat(t, 35.2, { hold: 1.4 });
    const g4 = actBeat(t, 43.8, { hold: 2.2 });

    const yaw = 0.42 + 0.12 * g1 - 0.10 * g2 + 0.08 * g4;
    const arms = {
      L: { fk: [0.12 + 0.18 * g2 + 0.14 * g4, 0.10 + 0.08 * g3, 0.30 + 0.24 * g2, 0] },
      R: { fk: [0.22 + 0.38 * g1 + 0.20 * g3 + 0.16 * g4, 0.12 + 0.08 * g1, 0.42 + 0.28 * g1 + 0.16 * g4, 0] },
    };

    // Eyeline darts toward knob / camera 120 ms BEFORE head/arms turn!
    const lookTargetAt = (tt) => {
      if (tt < 2.1 || (tt >= J.b1 && tt < J.v2) || tt >= 50.5) return KNOB_POS.clone();
      return camera ? camera.position.clone() : v3(0, 1.55, 2.2);
    };
    const lookPt = eyelineLead(t, lookTargetAt, { lead: 0.12 });

    host.root.position.set(-0.48, 0.0, 0.16);
    host.root.rotation.set(0, yaw, 0);
    host.update(t, { expr, arms, look: lookPt });

    const trackHost = (t >= 2.1 && t < 3.4) || (t >= 28.5 && t < 36.8) || (t >= 44.0 && t < 50.0);
    return {
      focusDist: applyFocus(camera, focusTarget(t)),
      subjects: trackHost ? [['host_face', HOST_HEAD.clone(), host.root]] : [],
      focus: trackHost ? [['host_face', HOST_HEAD.clone(), host.root, 0.92]] : [],
      actors: [['host', host.root, { air: false }]],
    };
  }

  function film(t, camera) {
    const showV = isVessel(t);
    return {
      focus: applyFocus(camera, focusTarget(t), { minDist: 0.25 }),
      aperture: showV ? 0.0028 : 0.0034,
      exposure: showV ? 1.14 : 1.05,
      bloomP: [1.32, showV ? 0.26 : 0.12, 0.46],
      sat: 1.18,
      con: 1.09,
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
