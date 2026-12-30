// "Left Side vs. Right Side" — Episode 28 (vertical Short, 46.11 s, creator's own voice, loops).
// Two seamless worlds:
//   1. Warm realistic night-time bedroom (host rolling between right side, left side, and back)
//   2. Clean dark-studio 3D cutaway of the J-shaped stomach & LES valve with gravity-leveled amber acid
import * as THREE from 'three';
import { v3, lerp, smooth, ramp, clamp } from './core.js';
import { makeHostHD } from './hosthd.js';
import { EXPR } from './human.js';
import { makeBedroom } from './bed/room.js';
import { makeOrganSet } from './bed/organ.js';

export const END = 46.11;

// Exact line timestamps from Stage 2 events.json:
// n0: 0.00, n1: 6.22, n2: 9.21, n3: 12.65, n4: 14.87, n5: 19.01,
// n6: 22.02, n7: 24.80, n8: 27.27, n9: 30.13, n10: 33.31, n11: 38.03, n12: 41.93
export const J = {
  cut1: 3.10,   // smooth X-ray dip into stomach during n0 ("flips your stomach upside down")
  bed1: 12.35,  // whip back to bedroom for n3 ("Roll onto your right side?")
  cut2: 14.65,  // smooth whip into right-side acid slosh (n4)
  bed2: 19.00,  // pull back to shocked face in bed (n5)
  cut3: 24.55,  // smooth whip into left-side drop cutaway (n7-n8)
  bed3: 29.95,  // smooth pull back to bed for n9-n12
};

export const JOINS = [
  { t: J.cut1, kind: 'dark', pre: 0.22, post: 0.24 },
  { t: J.bed1, kind: 'whip', dir: 0 },
  { t: J.cut2, kind: 'whip', dir: Math.PI },
  { t: J.bed2, kind: 'whip', dir: 0 },
  { t: J.cut3, kind: 'whip', dir: Math.PI },
  { t: J.bed3, kind: 'dark', pre: 0.22, post: 0.24 },
];

const win = (t, a, b, c, d) => smooth(ramp(t, a, b)) * (1 - smooth(ramp(t, c, d)));
const ease = (t, a, b) => smooth(ramp(t, a, b));
const ORGAN_POS = v3(60, 0, 0);

const isOrgan = (t) => (t >= J.cut1 && t < J.bed1) || (t >= J.cut2 && t < J.bed2) || (t >= J.cut3 && t < J.bed3);

export function buildWorld(renderer, EVENTS, LINES, HOSTD) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c121e');

  const bed = makeBedroom();
  scene.add(bed.root);

  const organ = makeOrganSet();
  organ.root.position.copy(ORGAN_POS);
  scene.add(organ.root);

  // Exact approved host design (PRESETS.host)
  const host = makeHostHD(HOSTD, {}, 7);
  host.root.name = 'host';
  host.root.rotation.order = 'XYZ';
  const blob = host.root.children.find((q) => q.isMesh && q.material && q.material.depthWrite === false);
  if (blob) blob.visible = false;
  scene.add(host.root);

  function camRaw(t) {
    if (isOrgan(t)) {
      if (t < J.bed1) {
        // n0 end -> n1 -> n2: clean reveal of J-shaped stomach
        const u = ramp(t, J.cut1, J.bed1);
        const angle = lerp(-0.35, 0.08, ease(t, J.cut1, 6.4));
        const x = ORGAN_POS.x + lerp(-0.35, 0.25, u) + 0.14 * Math.sin(angle);
        const y = lerp(0.18, 0.02, ease(t, J.cut1, 7.6));
        const z = lerp(3.45, 3.15, u);
        return { pos: v3(x, y, z), look: v3(ORGAN_POS.x + 0.04, 0.02, 0), fov: 44, roll: 0 };
      }
      if (t < J.bed2) {
        // n4: tight dramatic right-side acid pour against valve
        const u = ramp(t, J.cut2, J.bed2);
        return {
          pos: v3(ORGAN_POS.x - 0.12 + 0.22 * u, 0.08 - 0.05 * u, lerp(3.15, 2.72, u)),
          look: v3(ORGAN_POS.x - 0.08, 0.05, 0),
          fov: 42,
          roll: lerp(0, -0.06, u),
        };
      }
      // n7-n8: calm left-side drop view (valve dry above pool)
      const u = ramp(t, J.cut3, J.bed3);
      return {
        pos: v3(ORGAN_POS.x + 0.18 - 0.20 * u, 0.02 + 0.08 * u, lerp(3.05, 3.28, u)),
        look: v3(ORGAN_POS.x + 0.06, -0.04, 0),
        fov: 44,
        roll: lerp(0.05, 0, u),
      };
    }

    // Bedroom shots — proven warm framing centered on the host's FACE, pillows & headboard
    if (t < J.cut1) {
      const u = ramp(t, 0, J.cut1);
      return { pos: v3(lerp(-0.10, 0.04, u), lerp(1.90, 1.72, u), lerp(0.22, 0.06, u)), look: v3(0.0, 0.76, -0.62), fov: 48, roll: -0.02 };
    }
    if (t < J.cut2) {
      const u = ramp(t, J.bed1, J.cut2);
      return { pos: v3(lerp(-0.14, 0.08, u), 1.82, lerp(0.20, 0.08, u)), look: v3(0.0, 0.76, -0.62), fov: 48, roll: lerp(0, -0.05, u) };
    }
    if (t < J.cut3) {
      const u = ramp(t, J.bed2, J.cut3);
      return { pos: v3(lerp(0.18, -0.18, smooth(ramp(t, 21.8, 24.4))), lerp(1.82, 1.84, u), lerp(0.18, 0.16, u)), look: v3(0.0, 0.76, -0.62), fov: 48, roll: 0 };
    }
    // n9-n12: cozy head-on view looking down at host on pillows + seamless loop back to Frame 1
    const u = ramp(t, J.bed3, END);
    const loopBack = ease(t, 43.2, END);
    return {
      pos: v3(lerp(0.02, -0.10, loopBack) + 0.08 * Math.sin(u * Math.PI * 1.4), lerp(1.88, 1.90, loopBack), lerp(0.18, 0.22, loopBack)),
      look: v3(0.0, 0.76, -0.62),
      fov: 48,
      roll: lerp(0, -0.02, loopBack),
    };
  }

  function update(t) {
    const showOrg = isOrgan(t);
    bed.root.visible = !showOrg;
    host.root.visible = !showOrg;
    organ.root.visible = showOrg;

    // Organ animation (strictly driven by t)
    if (showOrg) {
      let angle = 0, danger = 0, safe = 0, jAlpha = 0, arrowAlpha = 0, wave = 0.024, leak = 0;
      if (t < J.bed1) {
        // n0 end -> n1 -> n2: tilt gently from right side to upright J reveal
        angle = lerp(-Math.PI * 0.42, 0, ease(t, J.cut1 + 0.3, 7.6));
        danger = 1 - ease(t, 5.4, 7.2);
        jAlpha = win(t, 9.15, 9.65, 11.95, 12.35);
        arrowAlpha = win(t, 6.4, 7.2, 11.8, 12.3);
        wave = 0.028 + 0.015 * danger;
      } else if (t < J.bed2) {
        // n4: RIGHT side roll (-90 deg) — gravity pours acid straight against the valve!
        angle = lerp(-0.18, -Math.PI * 0.50, ease(t, J.cut2, 15.6));
        danger = smooth(ramp(t, 15.1, 16.2));
        arrowAlpha = win(t, 14.9, 15.4, 18.6, 19.0);
        wave = 0.036;
        leak = smooth(ramp(t, 16.2, 17.0));
      } else {
        // n7-n8: LEFT side flip (+90 deg) — deep J drops safely BELOW dry valve!
        angle = lerp(-Math.PI * 0.30, Math.PI * 0.48, ease(t, J.cut3, 25.8));
        safe = smooth(ramp(t, 25.8, 26.8));
        arrowAlpha = win(t, 25.1, 25.6, 29.4, 29.9);
        wave = 0.016;
      }
      organ.update(t, { angle, danger, safe, jAlpha, arrowAlpha, wave, leak });
      return { focusDist: 3.1, subjects: [], focus: [], actors: [] };
    }

    // Bedroom host pose: lying comfortably on the mattress (top y = 0.56 m)
    // Oriented head toward -Z (pillow), feet toward +Z (under duvet)
    let rollZ = 0; // -1 = right side, 0 = back, +1 = left side
    let expr = EXPR.neutral;
    let arms = { L: { fk: [0.15, 0.12, 0.35, 0] }, R: { fk: [0.15, 0.12, 0.35, 0] } };

    if (t < J.cut1) {
      rollZ = lerp(-0.3, -1.0, ease(t, 0.0, 1.0));
      expr = t < 1.0 ? EXPR.tired || EXPR.neutral : EXPR.shock || EXPR.surprised || EXPR.neutral;
    } else if (t < J.cut2) {
      rollZ = lerp(0.0, -1.0, ease(t, J.bed1 + 0.1, J.cut2 - 0.15));
      expr = EXPR.worry || EXPR.fear || EXPR.neutral;
    } else if (t < J.cut3) {
      if (t < 21.8) {
        rollZ = -0.85;
        expr = EXPR.shock || EXPR.surprised || EXPR.neutral;
        arms = { L: { fk: [0.32, 0.26, 0.72, 0] }, R: { fk: [0.32, 0.26, 0.72, 0] } };
      } else {
        rollZ = lerp(-0.85, 1.0, ease(t, 22.0, 24.3));
        expr = EXPR.excited || EXPR.happy || EXPR.neutral;
      }
    } else {
      // n9-n12: cozy propped on back looking at camera, then rolling right at loop end
      const loopBack = ease(t, 43.2, END);
      rollZ = lerp(0.0, -1.0, loopBack);
      expr = t < 33.3 ? (EXPR.confused || EXPR.neutral) : t < 38.0 ? (EXPR.neutral) : t < 41.9 ? (EXPR.happy || EXPR.neutral) : (EXPR.smug || EXPR.happy || EXPR.neutral);
      arms = {
        L: { fk: [0.22 + 0.10 * Math.sin(t * 2.2), 0.18, 0.42, 0] },
        R: { fk: [0.22 + 0.10 * Math.cos(t * 2.0), 0.18, 0.42, 0] },
      };
    }

    const breath = 0.012 * Math.sin(t * 1.9);
    // rotation.order = 'XYZ': tilt flat on X first, then roll cleanly IN PLACE around local spine Y!
    host.root.position.set(0, 0.74 + breath, 0.86);
    host.root.rotation.set(-Math.PI / 2 + 0.08, rollZ * 0.52, 0);
    host.update(t, { expr, arms, look: v3(0.0, 1.65, 0.12) });

    return {
      focusDist: 1.85,
      subjects: [],
      focus: [],
      actors: [],
    };
  }

  function film(t) {
    const showOrg = isOrgan(t);
    return {
      focus: showOrg ? 3.1 : 1.9,
      aperture: showOrg ? 0.008 : 0.012,
      exposure: showOrg ? 1.12 : 1.08,
      bloomP: [1.15, showOrg ? 0.34 : 0.18, 0.55],
      sat: 1.14,
      con: 1.08,
      vig: 0.24,
      water: false,
      mirror: false,
      under: false,
    };
  }

  // Clean 2D graphic overlays (below top caption zone; never cluttering Frame 1)
  function overlay(g, t, W, H) {
    const drawPill = (text, bg, y, a) => {
      if (a < 0.02) return;
      g.save();
      g.globalAlpha = a;
      g.translate(W / 2, y);
      g.font = '900 44px Inter';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const w = g.measureText(text).width + 72, h = 84;
      g.beginPath();
      g.roundRect(-w / 2, -h / 2, w, h, 42);
      g.fillStyle = bg;
      g.fill();
      g.lineWidth = 7;
      g.strokeStyle = '#ffffff';
      g.stroke();
      g.fillStyle = '#ffffff';
      g.fillText(text, 0, 2);
      g.restore();
    };

    // Status pills on the cutaway showdowns
    drawPill('RIGHT SIDE: GRAVITY AGAINST YOU', '#d63426', H * 0.78, win(t, 15.2, 15.5, 18.6, 18.95));
    drawPill('LEFT SIDE: VALVE ABOVE POOL', '#149e6b', H * 0.78, win(t, 25.4, 25.75, 29.4, 29.85));

    // Simple side-by-side gauge during n10
    const gA = win(t, 33.4, 33.75, 37.55, 37.9);
    if (gA > 0.02) {
      g.save();
      g.globalAlpha = gA;
      const y0 = H * 0.73;
      g.fillStyle = 'rgba(10, 16, 28, 0.84)';
      g.beginPath();
      g.roundRect(78, y0 - 82, W - 156, 210, 32);
      g.fill();
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(255,255,255,0.22)';
      g.stroke();

      g.font = '900 34px Inter';
      g.textAlign = 'left';
      g.fillStyle = '#4ef0ab';
      g.fillText('LEFT SIDE  ·  faster clearance', 120, y0 - 26);
      g.fillStyle = '#149e6b';
      g.beginPath(); g.roundRect(120, y0 - 4, 620, 28, 14); g.fill();

      g.fillStyle = '#ff8a6b';
      g.fillText('RIGHT SIDE ·  acid pools longer', 120, y0 + 56);
      g.fillStyle = '#d63426';
      g.beginPath(); g.roundRect(120, y0 + 78, 280, 28, 14); g.fill();

      g.font = '600 24px Inter';
      g.textAlign = 'center';
      g.fillStyle = 'rgba(255,255,255,0.68)';
      g.fillText('Anatomy & gravity physics · not medical advice', W / 2, y0 + 162);
      g.restore();
    }
  }

  return {
    scene,
    camRaw,
    update,
    film,
    overlay,
    title: null, // Rule 5: no title text on frame 1
    hilite: new Set(['WRONG', 'UPSIDE', 'DOWN', 'J', 'LEFT', 'RIGHT', 'GRAVITY', 'ACID', 'VALVE', 'REFLUX', 'DRY', 'DOOMED', 'STUDIES', 'TEAM', 'BACK', 'LIKE']),
    cta: { t0: 41.9, t1: 45.2, lines: ['TEAM LEFT, RIGHT, OR BACK? 👇'], y: 1510 },
  };
}
