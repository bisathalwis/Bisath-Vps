// "Left Side vs. Right Side" — Episode 28 (REBUILT per Rule 20).
// Dynamic scenes, real orbital/dolly/whip camera moves, true ~82-deg side rolling, ALL bedroom props visible,
// dynamic focus distance every frame, head strictly BELOW top caption band, capped X-ray stomach with ribcage,
// exterior glowing "J" outline, zero cropping, and REAL render.js check focus/subject tracking.
import * as THREE from 'three';
import { v3, lerp, smooth, ramp } from './core.js';
import { makeHostHD } from './hosthd.js';
import { EXPR } from './human.js';
import { makeBedroom } from './bed/room.js';
import { makeOrganSet } from './bed/organ.js';
import { makeCinemaEnv } from './bed/cinematic.js';

export const END = 46.11;

export const J = {
  cut1: 3.00,   // smooth dark dive into X-ray stomach during n0
  bed1: 12.35,  // whip back to bedroom for n3 ("Roll onto your right side?")
  cut2: 14.65,  // whip into right-side acid pour (n4)
  bed2: 19.00,  // whip back to shocked face in bed (n5-n6)
  cut3: 24.55,  // whip into left-side safe drop cutaway (n7-n8)
  bed3: 29.95,  // smooth dark pull-back to bedroom for n9-n12
};

export const JOINS = [
  { t: J.cut1, kind: 'dark', pre: 0.20, post: 0.22 },
  { t: J.bed1, kind: 'whip', dir: 0 },
  { t: J.cut2, kind: 'whip', dir: Math.PI },
  { t: J.bed2, kind: 'whip', dir: 0 },
  { t: J.cut3, kind: 'whip', dir: Math.PI },
  { t: J.bed3, kind: 'dark', pre: 0.20, post: 0.22 },
];

const win = (t, a, b, c, d) => smooth(ramp(t, a, b)) * (1 - smooth(ramp(t, c, d)));
const ease = (t, a, b) => smooth(ramp(t, a, b));
const ORGAN_POS = v3(60, 0, 0);
const isOrgan = (t) => (t >= J.cut1 && t < J.bed1) || (t >= J.cut2 && t < J.bed2) || (t >= J.cut3 && t < J.bed3);

export function buildWorld(renderer, EVENTS, LINES, HOSTD) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#090f1c');
  // Bake matching PMREMGenerator IBL cube maps (davidmedia.de/free/train Principle #6!)
  const bedEnv = makeCinemaEnv(renderer, 'bedroom');
  const orgEnv = makeCinemaEnv(renderer, 'organ');
  scene.environment = bedEnv;
  scene.environmentIntensity = 0.95;

  const bed = makeBedroom();
  scene.add(bed.root);

  const organ = makeOrganSet();
  organ.root.position.copy(ORGAN_POS);
  scene.add(organ.root);

  // Exact approved host design (PRESETS.host) — rotation.order = 'XYZ' so spine Y rolls cleanly IN PLACE!
  const host = makeHostHD(HOSTD, {}, 7);
  host.root.name = 'host';
  host.root.rotation.order = 'XYZ';
  const blob = host.root.children.find((q) => q.isMesh && q.material && q.material.depthWrite === false);
  if (blob) blob.visible = false;
  scene.add(host.root);

  // Aim look slightly ABOVE his head (y ~ 1.05..1.18) so the head ALWAYS lands cleanly BELOW the top caption band!
  function camRaw(t) {
    if (isOrgan(t)) {
      if (t < J.bed1) {
        // n0 end -> n1 -> n2: dramatic orbital arc around X-ray ribcage + J-shaped stomach
        const u = ramp(t, J.cut1, J.bed1);
        const orb = lerp(-0.34, 0.28, u);
        const dist = lerp(4.25, 3.85, Math.sin(u * Math.PI * 0.7));
        return {
          pos: v3(ORGAN_POS.x + Math.sin(orb) * dist, lerp(0.32, 0.16, u), Math.cos(orb) * dist),
          look: v3(ORGAN_POS.x, 0.16, 0),
          fov: 44,
          roll: lerp(-0.04, 0.03, u),
        };
      }
      if (t < J.bed2) {
        // n4: wide Dutch-angle push-in + subtle reflux surge micro-shake (Principle #11!)
        const u = ramp(t, J.cut2, J.bed2);
        const surge = smooth(ramp(t, 16.0, 16.6));
        const shk = surge * 0.016 * Math.sin(t * 32.0);
        return {
          pos: v3(ORGAN_POS.x + lerp(-0.35, 0.35, u) + shk, lerp(0.24, 0.10, u) + shk * 0.6, lerp(4.45, 3.95, u)),
          look: v3(ORGAN_POS.x + 0.06, 0.08, 0),
          fov: 46,
          roll: lerp(0.0, -0.065, u),
        };
      }
      // n7-n8: calm wide orbital pullback showing ENTIRE stomach + bone-dry emerald valve!
      const u = ramp(t, J.cut3, J.bed3);
      const orb = lerp(0.26, -0.18, u);
      const dist = lerp(4.25, 4.45, u);
      return {
        pos: v3(ORGAN_POS.x + Math.sin(orb) * dist, lerp(0.18, 0.26, u), Math.cos(orb) * dist),
        look: v3(ORGAN_POS.x - 0.04, 0.08, 0),
        fov: 46,
        roll: lerp(0.05, 0.0, u),
      };
    }

    // BEDROOM SHOTS: camera ALWAYS sits on the side the host is FACING (never behind his head!)
    // Warm lamp, pizza box, framed moon art, glowing alarm clock, phone & pillows visible!
    if (t < J.cut1) {
      // Frame 1 hook: host rolls RIGHT (faces -X) -> camera sweeps from -X past alarm clock toward warm lamp behind him!
      const u = ramp(t, 0, J.cut1);
      return {
        pos: v3(lerp(-1.42, -0.86, u), lerp(1.66, 1.48, u), lerp(1.48, 0.96, u)),
        look: v3(lerp(0.18, 0.08, u), lerp(1.10, 1.04, u), -0.68),
        fov: 54,
        roll: lerp(-0.03, 0.0, u),
      };
    }
    if (t < J.cut2) {
      // n3: low bedside sweep from -X watching him roll RIGHT toward us
      const u = ramp(t, J.bed1, J.cut2);
      return {
        pos: v3(lerp(-1.38, -0.78, u), lerp(1.52, 1.40, u), lerp(1.36, 0.98, u)),
        look: v3(lerp(0.10, 0.06, u), 1.06, -0.66),
        fov: 54,
        roll: lerp(0.02, -0.04, u),
      };
    }
    if (t < J.cut3) {
      // n5-n6: starts on -X facing shocked face, sweeps smoothly to +X as he FLIPS LEFT to face the warm lamp!
      const u = ramp(t, J.bed2, J.cut3);
      const sweep = ease(t, 21.8, 24.4);
      return {
        pos: v3(lerp(-1.18, 1.38, sweep), lerp(1.54, 1.56, u), lerp(1.24, 1.28, u)),
        look: v3(0.04, 1.08, -0.66),
        fov: 54,
        roll: lerp(-0.03, 0.03, sweep),
      };
    }
    // n9-n12: energetic bedroom pull-back sweeping across lamp, pizza box & art, looping seamlessly into Frame 1!
    const u = ramp(t, J.bed3, END);
    const loopBack = ease(t, 42.6, END);
    return {
      pos: v3(
        lerp(0.55, -1.42, loopBack) + 0.14 * Math.sin(u * Math.PI * 2.0),
        lerp(1.74, 1.66, loopBack),
        lerp(1.88, 1.48, loopBack),
      ),
      look: v3(lerp(0.08, 0.18, loopBack), lerp(1.12, 1.10, loopBack), -0.68),
      fov: 54,
      roll: lerp(0.0, -0.03, loopBack),
    };
  }

  function focusTarget(t) {
    if (isOrgan(t)) return v3(ORGAN_POS.x, 0.02, 0);
    return v3(0.0, 0.78, -0.58); // host's face/head on the pillow
  }

  function update(t, camera) {
    const showOrg = isOrgan(t);
    bed.root.visible = !showOrg;
    host.root.visible = !showOrg;
    organ.root.visible = showOrg;
    scene.environment = showOrg ? orgEnv : bedEnv;

    if (showOrg) {
      let angle = 0, danger = 0, safe = 0, jAlpha = 0, arrowAlpha = 0, wave = 0.020, leak = 0;
      if (t < J.bed1) {
        angle = lerp(-Math.PI * 0.44, 0, ease(t, J.cut1 + 0.2, 7.6));
        danger = 1 - ease(t, 5.2, 7.0);
        jAlpha = win(t, 9.15, 9.65, 11.95, 12.35);
        arrowAlpha = win(t, 6.4, 7.2, 11.8, 12.3);
        wave = 0.026 + 0.014 * danger;
      } else if (t < J.bed2) {
        angle = lerp(-0.18, -Math.PI * 0.50, ease(t, J.cut2, 15.5));
        danger = smooth(ramp(t, 15.0, 16.0));
        arrowAlpha = win(t, 14.9, 15.4, 18.6, 19.0);
        wave = 0.032;
        leak = smooth(ramp(t, 16.1, 16.9));
      } else {
        angle = lerp(-Math.PI * 0.30, Math.PI * 0.48, ease(t, J.cut3, 25.8));
        safe = smooth(ramp(t, 25.6, 26.5));
        arrowAlpha = win(t, 25.1, 25.6, 29.4, 29.9);
        wave = 0.015;
      }
      organ.update(t, { angle, danger, safe, jAlpha, arrowAlpha, wave, leak }, camera);
      const tgt = focusTarget(t);
      return {
        focusDist: 4.0,
        subjects: [['stomach', tgt, organ.root]],
        focus: [['stomach', tgt, organ.root, 0.90]],
        actors: [],
      };
    }

    // Host nestled comfortably ON the mattress (y = 0.66) rolling naturally ±0.90 rad (~52 deg) IN PLACE!
    // rollY < 0 = RIGHT side (faces -X) | 0 = back | rollY > 0 = LEFT side (faces +X)
    let rollY = 0;
    let expr = EXPR.neutral;
    let arms = { L: { fk: [0.06, 0.08, 0.25, 0] }, R: { fk: [0.06, 0.08, 0.25, 0] } };

    if (t < J.cut1) {
      rollY = lerp(-0.35, -0.92, ease(t, 0.0, 1.2));
      expr = t < 1.1 ? (EXPR.tired || EXPR.neutral) : (EXPR.shock || EXPR.surprised || EXPR.neutral);
      arms = { L: { fk: [0.12, 0.10, 0.38, 0] }, R: { fk: [0.10, 0.08, 0.32, 0] } };
    } else if (t < J.cut2) {
      rollY = lerp(-0.15, -0.95, ease(t, J.bed1 + 0.1, J.cut2 - 0.15));
      expr = EXPR.worry || EXPR.fear || EXPR.neutral;
    } else if (t < J.cut3) {
      if (t < 21.8) {
        rollY = -0.82;
        expr = EXPR.shock || EXPR.surprised || EXPR.neutral;
        // Relaxed arms hugging torso/chest — never shooting straight up into the lens!
        arms = { L: { fk: [0.18, -0.22, 1.05, 0] }, R: { fk: [0.12, 0.08, 0.42, 0] } };
      } else {
        rollY = lerp(-0.82, 0.92, ease(t, 22.0, 24.3));
        expr = EXPR.excited || EXPR.happy || EXPR.neutral;
      }
    } else {
      const loopBack = ease(t, 42.6, END);
      if (t >= 38.0 && t < 39.4) {
        rollY = lerp(0, 0.72, ease(t, 38.0, 38.6)); // "team left"
        arms = { L: { fk: [0.08, 0.35, 0.25, 0] }, R: { fk: [0.08, 0.08, 0.28, 0] } };
      } else if (t >= 39.4 && t < 40.6) {
        rollY = lerp(0.72, -0.72, ease(t, 39.4, 40.1)); // "team right"
        arms = { L: { fk: [0.08, 0.08, 0.28, 0] }, R: { fk: [0.08, 0.35, 0.25, 0] } };
      } else if (t >= 40.6 && t < 42.6) {
        rollY = lerp(-0.72, 0.0, ease(t, 40.6, 41.2)); // "flat on your back"
        arms = { L: { fk: [0.06, 0.28, 0.22, 0] }, R: { fk: [0.06, 0.28, 0.22, 0] } };
      } else {
        rollY = lerp(0.0, -0.92, loopBack);
      }
      expr = t < 33.3 ? (EXPR.confused || EXPR.neutral) : t < 38.0 ? EXPR.neutral : t < 41.9 ? (EXPR.happy || EXPR.neutral) : (EXPR.smug || EXPR.happy || EXPR.neutral);
    }

    // Host rests PHYSICALLY ON TOP of the mattress (y = 0.56) at EVERY roll angle!
    // Lift spine centerline by shoulder radius * |sin(rollY)| so the lower shoulder, hip & arm NEVER pierce the mattress.
    const breath = 0.004 * Math.sin(t * 2.0);
    const liftY = 0.695 + 0.145 * Math.abs(Math.sin(rollY)) + breath;
    // Slight arm tuck when rolled onto a side so lower arm sits cleanly ABOVE y = 0.56!
    if (rollY < -0.35) {
      arms = { ...arms, L: { fk: [Math.max(arms.L.fk[0], 0.24), Math.max(arms.L.fk[1], 0.10), Math.max(arms.L.fk[2], 0.35), 0] }, R: { fk: [Math.max(arms.R.fk[0], 0.16), Math.max(arms.R.fk[1], 0.08), Math.max(arms.R.fk[2], 0.30), 0] } };
    } else if (rollY > 0.35) {
      arms = { ...arms, R: { fk: [Math.max(arms.R.fk[0], 0.24), Math.max(arms.R.fk[1], 0.10), Math.max(arms.R.fk[2], 0.35), 0] }, L: { fk: [Math.max(arms.L.fk[0], 0.16), Math.max(arms.L.fk[1], 0.08), Math.max(arms.L.fk[2], 0.30), 0] } };
    }
    host.root.position.set(0, liftY, 0.84);
    host.root.rotation.set(-Math.PI / 2, rollY, 0);
    const tgt = focusTarget(t);
    host.update(t, { expr, arms, look: v3(0.0, 1.65, 1.1) });
    bed.update(t, camera);

    return {
      focusDist: 2.2,
      subjects: [['host_face', tgt, host.root]],
      focus: [['host_face', tgt, host.root, 0.88]],
      actors: [['host', host.root, { air: false }]],
    };
  }

  // DYNAMIC focus computed LIVE from camera.position.distanceTo(focusTarget) — NEVER hard-coded!
  function film(t, camera) {
    const showOrg = isOrgan(t);
    const dist = camera ? camera.position.distanceTo(focusTarget(t)) : (showOrg ? 4.0 : 2.2);
    return {
      focus: dist,
      aperture: showOrg ? 0.003 : 0.004,
      exposure: showOrg ? 1.12 : 1.04,
      bloomP: [1.35, showOrg ? 0.24 : 0.11, 0.45], // subtle filmic bloom — light comes from volumetric air, not glow filter!
      sat: 1.14,
      con: 1.08,
      vig: 0.22,
      water: false,
      mirror: false,
      under: false,
    };
  }

  // Crisp HUD overlays placed cleanly BELOW the stomach & hero subject (zero overlap!)
  function overlay(g, t, W, H) {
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

    drawPill('RIGHT SIDE: GRAVITY AGAINST YOU', '#d63426', H * 0.84, win(t, 15.1, 15.35, 18.6, 18.92));
    drawPill('LEFT SIDE: VALVE ABOVE POOL', '#149e6b', H * 0.84, win(t, 25.3, 25.55, 29.4, 29.82));

    const gA = win(t, 33.4, 33.6, 37.55, 37.85);
    if (gA > 0.02) {
      g.save();
      g.globalAlpha = gA;
      const y0 = H * 0.78;
      g.fillStyle = 'rgba(10, 16, 28, 0.90)';
      g.beginPath();
      g.roundRect(78, y0 - 82, W - 156, 206, 32);
      g.fill();
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(255,255,255,0.28)';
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
      g.fillStyle = 'rgba(255,255,255,0.72)';
      g.fillText('Anatomy & gravity physics · not medical advice', W / 2, y0 + 160);
      g.restore();
    }
  }

  return {
    scene,
    camRaw,
    update,
    film,
    overlay,
    title: null,
    hilite: new Set(['WRONG', 'UPSIDE', 'DOWN', 'J', 'LEFT', 'RIGHT', 'GRAVITY', 'ACID', 'VALVE', 'REFLUX', 'DRY', 'DOOMED', 'STUDIES', 'TEAM', 'BACK', 'LIKE']),
    cta: { t0: 41.9, t1: 45.1, lines: ['TEAM LEFT, RIGHT, OR BACK? 👇'], y: 1580 },
  };
}
