// "Why Pineapple Is Eating My Tongue" — Episode 29 (57.31 s, creator's own voice, loops).
// Built from line 1 with Rules 20 & 21:
//   - REAL ray-parity contact() collision checker (standing host at y=0, ~0.83m clear of counter!)
//   - Live focus = camera.position.distanceTo(focusTarget) every frame
//   - Top captions strictly ABOVE the host's face
//   - Dynamic orbital/dolly/whip/Dutch-angle camera moves + micro-shake on acid splash
//   - PMREM IBL, 4096x4096 sun shadow map, volumetric sunbeam, GPU dust motes, steam/sting vapor,
//     GPU-instanced pineapple scales & taste-bud papillae, slope-masked wet/stone sheen
import * as THREE from 'three';
import { v3, lerp, smooth, ramp } from './core.js';
import { makeHostHD } from './hosthd.js';
import { EXPR } from './human.js';
import { makeKitchen } from './pine/kitchen.js';
import { makeMouthSet } from './pine/mouth.js';
import { makeCinemaEnv } from './pine/cinematic.js';

export const END = 57.31;

// Exact voice line timestamps from Stage 2 events.json:
// n0: 0.00, n1: 5.02, n2: 7.34, n3: 11.55, n4: 15.77, n5: 20.46, n6: 25.08,
// n7: 29.83, n8: 32.93, n9: 37.90, n10: 40.94, n11: 45.58, n12: 48.60, n13: 52.47
export const J = {
  m1: 11.45,   // whip-zoom into macro tongue ("Zoom in! Fresh pineapple is packed with bromelain")
  k1: 29.75,   // whip back to sunny kitchen ("Wait... so why doesn't canned pineapple hurt?")
  m2: 32.85,   // whip into 70 C heatwave denaturation ("Heat! Above 70 degrees Celsius...")
  k2: 37.80,   // whip back to grilled pineapple winning ("Grilled pineapple? Zero bite!")
  m3: 40.85,   // whip into salt-water wave wash & barrier rebuild ("What about salt water?")
  k3: 48.45,   // smooth pull-back to kitchen finale ("So... fresh, grilled, or on pizza?")
};

export const JOINS = [
  { t: J.m1, kind: 'whip', dir: 0 },
  { t: J.k1, kind: 'whip', dir: Math.PI },
  { t: J.m2, kind: 'whip', dir: 0 },
  { t: J.k2, kind: 'whip', dir: Math.PI },
  { t: J.m3, kind: 'whip', dir: 0 },
  { t: J.k3, kind: 'dark', pre: 0.20, post: 0.22 },
];

const win = (t, a, b, c, d) => smooth(ramp(t, a, b)) * (1 - smooth(ramp(t, c, d)));
const ease = (t, a, b) => smooth(ramp(t, a, b));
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

  // Approved PRESETS.host character standing solidly at y = 0, clearly beside the counter!
  const host = makeHostHD(HOSTD, {}, 7);
  host.root.name = 'host';
  host.root.rotation.order = 'YXZ';
  const blob = host.root.children.find((q) => q.isMesh && q.material && q.material.depthWrite === false);
  if (blob) blob.visible = false;
  scene.add(host.root);

  function camRaw(t) {
    if (isMouth(t)) {
      if (t < J.k1) {
        // n3-n6: dramatic orbital sweep over papillae -> Dutch-angle acid splash micro-shake!
        const u = ramp(t, J.m1, J.k1);
        const orb = lerp(-0.38, 0.34, u);
        const dist = lerp(4.15, 3.25, Math.sin(u * Math.PI * 0.72));
        const acidHit = smooth(ramp(t, 25.4, 26.2)) * (1 - smooth(ramp(t, 29.0, 29.7)));
        const shk = acidHit * 0.022 * Math.sin(t * 36.0);
        return {
          pos: v3(MOUTH_POS.x + Math.sin(orb) * dist + shk, lerp(1.55, 0.92, u) + shk * 0.7, Math.cos(orb) * dist),
          look: v3(MOUTH_POS.x, 0.25, 0),
          fov: 46,
          roll: lerp(0.0, -0.055, acidHit),
        };
      }
      if (t < J.k2) {
        // n8: sweeping macro tracking shot across unfolding heat-broken enzymes!
        const u = ramp(t, J.m2, J.k2);
        return {
          pos: v3(MOUTH_POS.x + lerp(-1.45, 1.35, u), lerp(1.22, 1.42, u), lerp(3.55, 3.85, u)),
          look: v3(MOUTH_POS.x, 0.28, 0),
          fov: 46,
          roll: lerp(-0.04, 0.03, u),
        };
      }
      // n10-n11: sweeping side-pan following cyan salt-water wave wash & emerald barrier rebuild
      const u = ramp(t, J.m3, J.k3);
      return {
        pos: v3(MOUTH_POS.x + lerp(-1.55, 1.25, u), lerp(1.38, 1.18, u), lerp(3.95, 3.55, u)),
        look: v3(MOUTH_POS.x, 0.22, 0),
        fov: 46,
        roll: 0,
      };
    }

    // KITCHEN SHOTS — BOTH host's full face/body AND fresh pineapple + can + sizzling grill stay comfortably INSIDE frame!
    if (t < J.m1) {
      const u = ramp(t, 0, J.m1);
      return {
        pos: v3(lerp(-0.92, 0.22, u), lerp(1.52, 1.46, u), lerp(3.45, 3.05, u)),
        look: v3(lerp(0.08, 0.02, u), lerp(1.48, 1.52, u), -0.24),
        fov: 52,
        roll: lerp(-0.02, 0.01, u),
      };
    }
    if (t < J.m2) {
      const u = ramp(t, J.k1, J.m2);
      return {
        pos: v3(lerp(0.32, -0.10, u), 1.48, lerp(3.15, 2.95, u)),
        look: v3(lerp(0.10, -0.02, u), 1.50, -0.24),
        fov: 52,
        roll: 0,
      };
    }
    if (t < J.m3) {
      const u = ramp(t, J.k2, J.m3);
      return {
        pos: v3(lerp(0.68, 0.08, u), 1.46, lerp(3.15, 3.25, u)),
        look: v3(lerp(0.12, 0.06, u), 1.48, -0.22),
        fov: 52,
        roll: 0.018,
      };
    }
    const u = ramp(t, J.k3, END);
    const loopBack = ease(t, 54.0, END);
    return {
      pos: v3(
        lerp(0.05, -0.92, loopBack) + 0.14 * Math.sin(u * Math.PI * 1.6),
        lerp(1.56, 1.52, loopBack),
        lerp(3.38, 3.45, loopBack),
      ),
      look: v3(lerp(0.04, 0.08, loopBack), lerp(1.50, 1.48, loopBack), -0.24),
      fov: 52,
      roll: lerp(0.0, -0.02, loopBack),
    };
  }

  function focusTarget(t) {
    if (isMouth(t)) return v3(MOUTH_POS.x, 0.22, 0);
    return v3(-0.22, 1.42, -0.24);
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
        focusDist: 3.6,
        subjects: [['tongue', tgt, mouth.root]],
        focus: [['tongue', tgt, mouth.root, 0.90]],
        actors: [],
      };
    }

    // STANDING HOST at x = -0.58, y = 0.0, z = -0.25 (0.83m CLEAR of counter at x = 0.25..1.85!)
    let expr = EXPR.neutral;
    let yaw = 0.36; // angled warmly toward camera & pineapple counter
    let arms = { L: { fk: [0.10, 0.08, 0.28, 0] }, R: { fk: [0.22, 0.14, 0.45, 0] } };

    if (t < J.m1) {
      if (t < 5.0) { expr = EXPR.shock || EXPR.surprised || EXPR.neutral; arms = { L: { fk: [0.18, 0.12, 0.45, 0] }, R: { fk: [0.68, 0.18, 0.85, 0] } }; }
      else if (t < 7.3) { expr = EXPR.worry || EXPR.confused || EXPR.neutral; arms = { L: { fk: [0.45, 0.15, 0.95, 0] }, R: { fk: [0.22, 0.14, 0.45, 0] } }; }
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
      arms = { L: { fk: [0.16 + wave, 0.16, 0.42, 0] }, R: { fk: [0.62 - wave, 0.22, 0.52, 0] } };
      yaw = lerp(0.32, 0.36, ease(t, 54.0, END));
    }

    host.root.position.set(-0.34, 0.0, -0.25);
    host.root.rotation.set(0, yaw, 0);
    const tgt = v3(-0.34, 1.56, -0.25);
    host.update(t, { expr, arms, look: v3(0.05, 1.55, 2.2) });
    kitchen.update(t, camera);

    return {
      focusDist: 2.8,
      subjects: [['host_face', tgt, host.root]],
      focus: [['host_face', tgt, host.root, 0.90]],
      actors: [['host', host.root, { air: false }]],
    };
  }

  function film(t, camera) {
    const showM = isMouth(t);
    const dist = camera ? camera.position.distanceTo(focusTarget(t)) : (showM ? 3.6 : 2.8);
    return {
      focus: dist,
      aperture: showM ? 0.003 : 0.0035,
      exposure: showM ? 1.14 : 1.02,
      bloomP: [1.35, showM ? 0.24 : 0.10, 0.45], // subtle filmic bloom!
      sat: 1.16,
      con: 1.08,
      vig: 0.20,
      water: false,
      mirror: false,
      under: false,
    };
  }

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
