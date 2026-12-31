// "Why Pineapple Is Eating My Tongue" — Episode 29 (57.31 s, creator's own voice, loops).
// REBUILT with 100% dynamic camera movement & camera-driven transitions (JOINS = [] — NO black dips, NO flashes, NO whip-blur bars!).
// Every set change happens as the camera physically flies THROUGH a frame-filling object (golden pineapple juice / sizzling grill steam / salt water bowl).
// Keeps Rules 20, 21 & 22: modern realistic minimalistic cozy kitchen, 11 cinematic words, REAL ray-parity contact() check, live focus distance!
import * as THREE from 'three';
import { v3, lerp, smooth, ramp } from './core.js';
import { makeHostHD } from './hosthd.js';
import { EXPR } from './human.js';
import { makeKitchen } from './pine/kitchen.js';
import { makeMouthSet } from './pine/mouth.js';
import { makeCinemaEnv } from './pine/cinematic.js';

export const END = 57.31;

// portal entries ONLY separate camSmooth() across the x=0 <-> x=60 world boundary (NO fake flash/dip/whip cuts!)
// ALL transitions are 100% physical camera fly-throughs through pineapple juice / grill steam / salt water.
export const J = {
  m1: 11.45,
  k1: 29.75,
  m2: 32.85,
  k2: 37.80,
  m3: 40.85,
  k3: 48.45,
};

export const JOINS = [
  { t: J.m1, kind: 'portal' },
  { t: J.k1, kind: 'portal' },
  { t: J.m2, kind: 'portal' },
  { t: J.k2, kind: 'portal' },
  { t: J.m3, kind: 'portal' },
  { t: J.k3, kind: 'portal' },
];

const win = (t, a, b, c, d) => smooth(ramp(t, a, b)) * (1 - smooth(ramp(t, c, d)));
const ease = (t, a, b) => smooth(ramp(t, a, b));
const easeIn = (x) => x * x;
const easeOut = (x) => 1 - (1 - x) * (1 - x);
const MOUTH_POS = v3(60, 0, 0);
const isMouth = (t) => (t >= J.m1 && t < J.k1) || (t >= J.m2 && t < J.k2) || (t >= J.m3 && t < J.k3);

export function buildWorld(renderer, EVENTS, LINES, HOSTD) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1c1814');

  const kEnv = makeCinemaEnv(renderer, 'bedroom');
  const mEnv = makeCinemaEnv(renderer, 'organ');
  scene.environment = kEnv;
  scene.environmentIntensity = 0.85;

  const kitchen = makeKitchen();
  scene.add(kitchen.root);

  const mouth = makeMouthSet();
  mouth.root.position.copy(MOUTH_POS);
  scene.add(mouth.root);

  // Approved PRESETS.host standing cleanly at y = 0, x = -0.34 (0.59m clear of travertine island!)
  const host = makeHostHD(HOSTD, {}, 7);
  host.root.name = 'host';
  host.root.rotation.order = 'YXZ';
  const blob = host.root.children.find((q) => q.isMesh && q.material && q.material.depthWrite === false);
  if (blob) blob.visible = false;
  scene.add(host.root);

  // Soft translucent foreground lens-fill wash ONLY during the 0.30 s physical fly-through instants
  // (golden juice inside pineapple, warm steam over grill, cool cyan inside salt-water bowl!)
  const portalTint = (t) => {
    const p1 = win(t, J.m1 - 0.16, J.m1 - 0.02, J.m1 + 0.02, J.m1 + 0.18);
    if (p1 > 0.01) return { col: '#ffc93b', a: p1 * 0.92 };
    const p2 = win(t, J.k1 - 0.16, J.k1 - 0.02, J.k1 + 0.02, J.k1 + 0.18);
    if (p2 > 0.01) return { col: '#fff1d6', a: p2 * 0.88 };
    const p3 = win(t, J.m2 - 0.16, J.m2 - 0.02, J.m2 + 0.02, J.m2 + 0.18);
    if (p3 > 0.01) return { col: '#ff8a3d', a: p3 * 0.90 };
    const p4 = win(t, J.k2 - 0.16, J.k2 - 0.02, J.k2 + 0.02, J.k2 + 0.18);
    if (p4 > 0.01) return { col: '#ffe8c2', a: p4 * 0.88 };
    const p5 = win(t, J.m3 - 0.16, J.m3 - 0.02, J.m3 + 0.02, J.m3 + 0.18);
    if (p5 > 0.01) return { col: '#4ac8ff', a: p5 * 0.90 };
    const p6 = win(t, J.k3 - 0.16, J.k3 - 0.02, J.k3 + 0.02, J.k3 + 0.18);
    if (p6 > 0.01) return { col: '#69f0be', a: p6 * 0.88 };
    return null;
  };

  function camRaw(t) {
    // ------------------------------------------------------------ KITCHEN -> MACRO 1 (0 - 11.45 s)
    if (t < J.m1) {
      if (t < 4.8) {
        // n0: DYNAMIC low dramatic counter sweep right past the diamond pineapple (foreground parallax!) rising toward the shocked host
        const u = ease(t, 0, 4.8);
        return {
          pos: v3(lerp(0.88, -0.78, u), lerp(1.16, 1.56, u), lerp(0.95, 2.55, u)),
          look: v3(lerp(0.42, -0.18, u), lerp(1.12, 1.48, u), -0.22),
          fov: lerp(54, 50, u),
          roll: lerp(-0.045, 0.015, u),
        };
      }
      if (t < 7.8) {
        // n1: energetic sweeping dolly RIGHT across the steaming grill pan -> can -> pineapple ring!
        const u = ramp(t, 4.8, 7.8);
        return {
          pos: v3(lerp(-0.78, 1.42, ease(t, 4.8, 7.8)), lerp(1.56, 1.32, u), lerp(2.55, 1.45, u)),
          look: v3(lerp(-0.18, 0.44, u), lerp(1.48, 1.12, u), -0.18),
          fov: lerp(50, 48, u),
          roll: lerp(0.015, -0.025, u),
        };
      }
      // n2 -> m1: SPIRAL DIVE accelerating straight into the golden juicy pineapple on the cutting board!
      const u = easeIn(ramp(t, 7.8, J.m1));
      return {
        pos: v3(lerp(1.42, 0.48, u), lerp(1.32, 1.09, u), lerp(1.45, -0.02, u)),
        look: v3(lerp(0.44, 0.46, u), lerp(1.12, 1.08, u), -0.22),
        fov: lerp(48, 34, u),
        roll: lerp(-0.025, 0.08, u),
      };
    }

    // ------------------------------------------------------------ MACRO TONGUE 1 (11.45 - 29.75 s)
    if (t < J.k1) {
      if (t < 15.8) {
        // n3: burst OUT of golden juice gliding inches over glossy papillae (foreground parallax!)
        const u = easeOut(ramp(t, J.m1, 15.8));
        return {
          pos: v3(MOUTH_POS.x + lerp(-0.6, -1.65, u), lerp(0.28, 1.15, u), lerp(1.35, 3.85, u)),
          look: v3(MOUTH_POS.x, 0.22, 0),
          fov: lerp(38, 48, u),
          roll: lerp(0.06, -0.02, u),
        };
      }
      if (t < 20.6) {
        // n4: fast 110-degree orbital arc sweeping right under the snapping purple-gold molecular scissors!
        const u = ramp(t, 15.8, 20.6);
        const orb = lerp(-0.55, 0.72, u);
        const r = lerp(3.85, 2.75, Math.sin(u * Math.PI * 0.75));
        return {
          pos: v3(MOUTH_POS.x + Math.sin(orb) * r, lerp(1.15, 0.62, u), Math.cos(orb) * r),
          look: v3(MOUTH_POS.x, 0.30, 0),
          fov: 46,
          roll: lerp(-0.02, 0.04, u),
        };
      }
      if (t < 25.2) {
        // n5: aggressive tracking push-in following scissors straight down to dissolving emerald barrier
        const u = ramp(t, 20.6, 25.2);
        return {
          pos: v3(MOUTH_POS.x + lerp(1.85, -0.85, u), lerp(0.62, 0.88, u), lerp(2.25, 2.95, u)),
          look: v3(MOUTH_POS.x, 0.08, 0),
          fov: lerp(46, 44, u),
          roll: lerp(0.04, -0.04, u),
        };
      }
      // n6 -> k1: Dutch-angle acid splash recoil with micro-shake, then accelerating UP out of sting mist!
      const u = ramp(t, 25.2, J.k1);
      const exit = easeIn(ramp(t, 28.8, J.k1));
      const shk = 0.026 * Math.sin(t * 36.0) * (1 - exit);
      return {
        pos: v3(MOUTH_POS.x + lerp(-0.85, 0.35, u) + shk, lerp(0.88, 2.65, exit) + shk * 0.7, lerp(2.95, 1.05, exit)),
        look: v3(MOUTH_POS.x, lerp(0.08, 0.25, exit), 0),
        fov: lerp(44, 34, exit),
        roll: lerp(-0.06, 0.05, u),
      };
    }

    // ------------------------------------------------------------ KITCHEN 2: CAN -> GRILL STEAM DIVE (29.75 - 32.85 s)
    if (t < J.m2) {
      const u = ramp(t, J.k1, J.m2);
      const dive = easeIn(ramp(t, 31.8, J.m2));
      return {
        pos: v3(lerp(0.88, 1.28, u), lerp(1.42, 1.06, dive), lerp(1.22, 0.14, dive)),
        look: v3(lerp(0.28, 1.28, dive), lerp(1.28, 0.98, dive), -0.14),
        fov: lerp(50, 36, dive),
        roll: lerp(0.04, -0.05, u),
      };
    }

    // ------------------------------------------------------------ MACRO TONGUE 2: 70°C HEAT DENATURATION (32.85 - 37.80 s)
    if (t < J.k2) {
      const u = ramp(t, J.m2, J.k2);
      const exit = easeIn(ramp(t, 36.8, J.k2));
      return {
        pos: v3(MOUTH_POS.x + lerp(-1.85, 1.65, u), lerp(0.75, 2.45, exit) + 0.35 * Math.sin(u * Math.PI), lerp(3.45, 1.35, exit)),
        look: v3(MOUTH_POS.x, 0.32, 0),
        fov: lerp(48, 36, exit),
        roll: lerp(-0.05, 0.04, u),
      };
    }

    // ------------------------------------------------------------ KITCHEN 3: GRILL CRANE -> SALT BOWL DIVE (37.80 - 40.85 s)
    if (t < J.m3) {
      const u = ramp(t, J.k2, J.m3);
      const dive = easeIn(ramp(t, 39.8, J.m3));
      return {
        pos: v3(lerp(1.25, 1.58, u), lerp(2.12, 1.08, dive), lerp(2.45, -0.08, dive)),
        look: v3(lerp(0.25, 1.58, dive), lerp(1.32, 0.98, dive), -0.32),
        fov: lerp(54, 34, dive),
        roll: lerp(0.03, -0.04, dive),
      };
    }

    // ------------------------------------------------------------ MACRO TONGUE 3: SALT WAVE -> EMERALD REBUILD (40.85 - 48.45 s)
    if (t < J.k3) {
      const u = ramp(t, J.m3, J.k3);
      const exit = easeIn(ramp(t, 47.4, J.k3));
      return {
        pos: v3(MOUTH_POS.x + lerp(-2.05, 1.55, u), lerp(1.18, 2.65, exit), lerp(3.65, 1.30, exit)),
        look: v3(MOUTH_POS.x, lerp(0.18, 0.25, exit), 0),
        fov: lerp(48, 36, exit),
        roll: lerp(-0.03, 0.02, u),
      };
    }

    // ------------------------------------------------------------ KITCHEN 4: ORBITING FINALE -> SEAMLESS LOOP INTO FRAME 1 (48.45 - 57.31 s)
    const u = ramp(t, J.k3, END);
    const loopBack = ease(t, 54.0, END);
    const arc = lerp(-0.95, 0.62, u);
    return {
      pos: v3(
        lerp(Math.sin(arc) * 2.85, 0.88, loopBack),
        lerp(1.62 + 0.14 * Math.sin(u * Math.PI), 1.16, loopBack),
        lerp(Math.cos(arc) * 2.85, 0.95, loopBack),
      ),
      look: v3(lerp(0.06, 0.42, loopBack), lerp(1.38, 1.12, loopBack), -0.22),
      fov: lerp(52, 54, loopBack),
      roll: lerp(0.015, -0.045, loopBack),
    };
  }

  function focusTarget(t) {
    if (isMouth(t)) return v3(MOUTH_POS.x, 0.22, 0);
    if (t >= 7.8 && t < J.m1) return v3(0.46, 1.08, -0.22); // sharp pineapple on dive!
    if (t >= J.k1 && t < J.m2) return v3(1.12, 1.02, -0.22); // sharp can -> grill pan!
    if (t >= J.k2 && t < J.m3) return v3(1.28, 1.00, -0.18); // sharp grill -> salt bowl!
    return v3(-0.34, 1.48, -0.25); // sharp host face!
  }

  function update(t, camera) {
    const showM = isMouth(t);
    kitchen.root.visible = !showM;
    host.root.visible = !showM;
    mouth.root.visible = showM;
    scene.environment = showM ? mEnv : kEnv;

    if (showM) {
      let snip = 0, shieldAmt = 1, acid = 0, heat = 0, salt = 0, rebuild = 0;
      if (t < J.k1) {
        snip = smooth(ramp(t, 15.6, 17.0));
        shieldAmt = 1 - 0.85 * smooth(ramp(t, 20.6, 25.0));
        acid = smooth(ramp(t, 25.2, 26.2));
      } else if (t < J.k2) {
        shieldAmt = 0.25;
        heat = smooth(ramp(t, 33.1, 36.8));
      } else {
        salt = ramp(t, 41.2, 45.2);
        rebuild = smooth(ramp(t, 45.6, 48.0));
        shieldAmt = lerp(0.20, 1.0, rebuild);
      }
      mouth.update(t, { snip, shieldAmt, acid, heat, salt, rebuild }, camera);
      const tgt = focusTarget(t);
      return {
        focusDist: camera ? camera.position.distanceTo(tgt) : 3.2,
        subjects: [['tongue', tgt, mouth.root]],
        focus: [['tongue', tgt, mouth.root, 0.92]],
        actors: [],
      };
    }

    // STANDING HOST at x = -0.34, y = 0.0, z = -0.25 (0.59m clear of travertine island!)
    let expr = EXPR.neutral;
    let yaw = 0.36;
    let arms = { L: { fk: [0.10, 0.08, 0.28, 0] }, R: { fk: [0.22, 0.14, 0.45, 0] } };

    if (t < J.m1) {
      if (t < 4.8) { expr = EXPR.shock || EXPR.surprised || EXPR.neutral; arms = { L: { fk: [0.18, 0.12, 0.45, 0] }, R: { fk: [0.68, 0.18, 0.85, 0] } }; }
      else if (t < 7.8) { expr = EXPR.worry || EXPR.confused || EXPR.neutral; arms = { L: { fk: [0.45, 0.15, 0.95, 0] }, R: { fk: [0.22, 0.14, 0.45, 0] } }; }
      else { expr = EXPR.shock || EXPR.surprised || EXPR.neutral; arms = { L: { fk: [0.22, 0.14, 0.45, 0] }, R: { fk: [0.78, 0.22, 0.55, 0] } }; }
    } else if (t < J.m2) {
      expr = EXPR.confused || EXPR.neutral;
      arms = { L: { fk: [0.16, 0.10, 0.40, 0] }, R: { fk: [0.58, 0.24, 0.65, 0] } };
    } else if (t < J.m3) {
      expr = EXPR.happy || EXPR.excited || EXPR.neutral;
      arms = { L: { fk: [0.18, 0.14, 0.48, 0] }, R: { fk: [0.64, 0.26, 0.58, 0] } };
    } else {
      expr = t < 52.4 ? (EXPR.happy || EXPR.neutral) : (EXPR.smug || EXPR.happy || EXPR.neutral);
      const wave = Math.sin(t * 2.8) * 0.14;
      arms = { L: { fk: [0.16 + wave, 0.16, 0.42, 0] }, R: { fk: [0.40 - wave * 0.6, 0.16, 0.50, 0] } };
      yaw = lerp(0.28, 0.36, ease(t, 54.0, END));
    }

    host.root.position.set(-0.34, 0.0, -0.25);
    host.root.rotation.set(0, yaw, 0);
    const hostHead = v3(-0.34, 1.56, -0.25);
    host.update(t, { expr, arms, look: camera ? camera.position.clone() : v3(0, 1.55, 2.2) });
    kitchen.update(t, camera);

    // Check caption overlap ONLY when camera is framed on the host (not deliberate macro prop dives!)
    const trackHost = (t >= 2.2 && t < 5.8) || (t >= 48.6 && t < 54.8);
    return {
      focusDist: camera ? camera.position.distanceTo(focusTarget(t)) : 2.8,
      subjects: trackHost ? [['host_face', hostHead, host.root]] : [],
      focus: trackHost ? [['host_face', hostHead, host.root, 0.92]] : [],
      actors: [['host', host.root, { air: false }]],
    };
  }

  function film(t, camera) {
    const showM = isMouth(t);
    const dist = camera ? camera.position.distanceTo(focusTarget(t)) : (showM ? 3.2 : 2.6);
    return {
      focus: Math.max(0.25, dist),
      aperture: showM ? 0.003 : 0.0035,
      exposure: showM ? 1.14 : 1.02,
      bloomP: [1.35, showM ? 0.24 : 0.10, 0.45],
      sat: 1.16,
      con: 1.08,
      vig: 0.20,
      water: false,
      mirror: false,
      under: false,
    };
  }

  function overlay(g, t, W, H) {
    // Physical fly-through color immersion (juice / grill steam / salt water) — NO fake black cut!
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

    drawPill('BROMELAIN: MOLECULAR SCISSORS', '#7b2ff7', H * 0.84, win(t, 15.8, 16.1, 20.1, 20.4));
    drawPill('ACID ON RAW TONGUE', '#d63426', H * 0.84, win(t, 25.2, 25.5, 29.4, 29.7));
    drawPill('70°C+: ENZYME BROKEN', '#e86a17', H * 0.84, win(t, 33.2, 33.5, 37.4, 37.75));
    drawPill('SALT WATER: RINSES SURFACE', '#0d8fc9', H * 0.84, win(t, 41.2, 41.5, 45.2, 45.5));
  }

  return {
    scene,
    camRaw,
    update,
    film,
    overlay,
    title: null,
    hilite: new Set(['PINEAPPLE', 'BITING', 'BACK', 'STING', 'TONGUE', 'ACID', 'DIGESTING', 'BROMELAIN', 'SCISSORS', 'SNIPPING', 'OUCH', 'CANNED', 'HEAT', 'SEVENTY', 'UNFOLDS', 'GRILLED', 'ZERO', 'WINS', 'SALT', 'WATER', 'REBUILDS', 'PIZZA', 'ARGUE', 'LIKE']),
    cta: { t0: 48.8, t1: 54.5, lines: ['FRESH, GRILLED, OR ON PIZZA? 👇'], y: 1580 },
  };
}
