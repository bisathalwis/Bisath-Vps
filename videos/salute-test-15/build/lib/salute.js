// Continuous 15s test scene: warship fires a blank cannon salute in a sunlit harbour.
// Everything is a pure function of time t (0..15.0), looping cleanly back to t=0.
import * as THREE from 'three';
import { v3, ballistic, hopTime, landSquash, ramp, smooth, lerp, lerpV, mulberry, WAVES_HARBOUR } from './core.js';
import { addSky, addClouds, makeWater, makeShip, buildHarbourProps, DECK_Y } from './world.js';
import { makePerson, makeCat, poseCat, makeGull, poseGull, personPoint } from './rigs.js';
import { place, idleFK } from './act.js';
import { camAt } from './cam.js';

export const T_FIRE = 4.72;
const HERO_CANNON_POS = v3(-0.8, DECK_Y, -1.65);

function makeHeroCannon() {
  const g = new THREE.Group();
  g.name = 'heroCannon';
  const carriage = new THREE.Group();
  const darkIron = new THREE.MeshStandardMaterial({ color: 0x22262b, metalness: 0.88, roughness: 0.32 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd4a448, metalness: 0.85, roughness: 0.28 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x724322, roughness: 0.78 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x3b2412, roughness: 0.85 });

  // Carriage body
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.38, 1.18), wood);
  base.position.set(0, 0.24, 0.08);
  base.castShadow = true; base.receiveShadow = true;
  carriage.add(base);

  // Wheels
  const wGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.1, 16).rotateZ(Math.PI / 2);
  for (const dz of [-0.42, 0.42]) {
    for (const dx of [-0.46, 0.46]) {
      const w = new THREE.Mesh(wGeo, wheelMat);
      w.position.set(dx, 0.14, dz);
      w.castShadow = true;
      carriage.add(w);
    }
  }

  // Barrel pointing along -Z (out over the open harbour)
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.17, 1.85, 20).rotateX(Math.PI / 2),
    darkIron
  );
  barrel.position.set(0, 0.62, -0.18);
  barrel.castShadow = true;
  carriage.add(barrel);

  // Brass reinforcement bands & muzzle ring
  for (const [z, r] of [[-1.08, 0.195], [-0.45, 0.205], [0.22, 0.235], [0.68, 0.255]]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(r, 0.025, 10, 22), brass);
    band.position.set(0, 0.62, z);
    carriage.add(band);
  }
  // Cascabel knob at breech
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), brass);
  knob.position.set(0, 0.62, 0.8);
  carriage.add(knob);

  // Muzzle flash cone (hidden except for ~0.16s after T_FIRE)
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xffd25a, transparent: true, opacity: 0.95 });
  const flash = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.9, 14).rotateX(-Math.PI / 2), flashMat);
  flash.position.set(0, 0.62, -1.95);
  flash.visible = false;
  flash.userData.noOcclude = true;
  carriage.add(flash);

  // Core bright white flash ball
  const flashCore = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  flashCore.position.set(0, 0.62, -1.25);
  flashCore.visible = false;
  flashCore.userData.noOcclude = true;
  carriage.add(flashCore);

  g.add(carriage);
  g.scale.setScalar(1.18);
  g.position.copy(HERO_CANNON_POS);
  return { root: g, carriage, flash, flashCore, flashMat };
}

function makeSmokePuffs() {
  const rng = mulberry(42);
  const group = new THREE.Group();
  group.name = 'cannonSmoke';
  const puffs = [];
  const matBase = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.95, metalness: 0.0, transparent: true, opacity: 0.9 });
  const geo = new THREE.IcosahedronGeometry(1, 2);
  for (let i = 0; i < 18; i++) {
    const m = new THREE.Mesh(geo, matBase.clone());
    m.userData.noOcclude = true;
    m.castShadow = false;
    m.receiveShadow = false;
    m.visible = false;
    group.add(m);
    puffs.push({
      mesh: m,
      speed: 2.2 + rng() * 3.0,
      spreadX: (rng() - 0.5) * 1.35,
      spreadY: 0.45 + rng() * 1.15,
      baseScale: 0.26 + rng() * 0.26,
      delay: i * 0.014,
      rotSpd: (rng() - 0.5) * 1.2,
    });
  }
  // Also small wispy pre-ignition fuse smoke curl
  const wisps = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xefefef, transparent: true, opacity: 0.55 }));
    m.userData.noOcclude = true;
    m.visible = false;
    group.add(m);
    wisps.push({ mesh: m, phase: i * 0.2, driftX: (rng() - 0.5) * 0.25 });
  }
  return { group, puffs, wisps };
}

export function buildSalute(renderer) {
  const scene = new THREE.Scene();
  const L = addSky(scene, renderer, { elevation: 35, azimuth: 28, turbidity: 3.4, rayleigh: 1.35, fog: [0xcfe3ef, 120, 700] });
  addClouds(scene, 5, 22);
  const water = makeWater(WAVES_HARBOUR, { deep: 0x174a58, shallow: 0x2f8a8c, hulls: [[0.3, 0, 8.6, 2.85]] });
  water.material.uniforms.sunDir.value.copy(L.sun);
  scene.add(water);

  const ship = makeShip({ sailsSet: false, gangway: true, hatch: [2.0, 0.6] });
  scene.add(ship);
  buildHarbourProps(scene);

  const cannon = makeHeroCannon();
  ship.add(cannon.root);
  const smoke = makeSmokePuffs();
  ship.add(smoke.group);

  const dh = makePerson('deckhand', 1.95);
  const cap = makePerson('captain', 2.0);
  const sa = makePerson('sailorA', 1.9);
  const sb = makePerson('sailorB', 1.95);
  for (const R of [dh, cap, sa, sb]) R.shadow.visible = false;
  const cat = makeCat();
  cat.shadow.visible = false;
  ship.add(cat.root);
  const gulls = [0, 1, 2].map(() => { const g = makeGull(); scene.add(g.root); return g; });

  const DH_POS = v3(0.22, DECK_Y, -1.08);
  const CAP_POS = v3(1.22, DECK_Y, -1.28);
  const SA_POS = v3(-2.55, DECK_Y, -0.15);
  const SB_POS = v3(0.55, DECK_Y, 0.85);
  const CAT_POS = v3(-2.05, DECK_Y, -1.05);

  // Camera keys: exact match at t=0 and t=15 for a seamless loop!
  const CAM_KEYS = [
    [0.0,  [-2.4, DECK_Y + 2.25, -6.4], [ 0.05, DECK_Y + 1.00, -1.20], 50],
    [2.5,  [-1.5, DECK_Y + 2.05, -5.8], [ 0.15, DECK_Y + 1.05, -1.15], 49],
    [4.35, [-0.6, DECK_Y + 2.05, -5.6], [ 0.10, DECK_Y + 1.08, -1.20], 49],
    [5.4,  [-2.3, DECK_Y + 2.55, -7.8], [-0.25, DECK_Y + 1.25, -1.45], 54],
    [8.2,  [-6.2, DECK_Y + 4.95, -10.8],[-0.15, DECK_Y + 1.35, -0.80], 52],
    [11.3, [-5.0, DECK_Y + 4.20, -11.4],[ 0.00, DECK_Y + 1.20, -0.85], 52],
    [13.6, [-3.4, DECK_Y + 2.95, -8.8], [ 0.02, DECK_Y + 1.00, -1.10], 50],
    [15.0, [-2.4, DECK_Y + 2.25, -6.4], [ 0.05, DECK_Y + 1.00, -1.20], 50],
  ];

  function updateDeckhand(t) {
    const fk = idleFK(t, { t });
    const lean = smooth(ramp(t, 3.8, 4.55)) * (1 - smooth(ramp(t, 4.9, 5.5)));
    fk.torsoX = 0.20 * lean;
    fk.headY = t > 2.8 && t < 4.7 ? -0.3 : Math.sin(t * 0.8) * 0.1;
    fk.eyes = t > T_FIRE && t < T_FIRE + 0.8 ? 'wide' : 'half';
    fk.mouth = t > T_FIRE + 0.2 && t < T_FIRE + 2.2 ? 'smirk' : 'flat';

    const restL = () => personPoint(dh, 'torso', [0.37, 0.0, 0.08]);
    const restR = () => personPoint(dh, 'torso', [-0.37, 0.0, 0.08]);
    const fusePt = () => ship.localToWorld(v3(-0.22, DECK_Y + 1.05, -1.16));
    const kReach = lean;
    const handL = () => lerpV(restL(), fusePt(), kReach);
    place(dh, ship, { pos: DH_POS, yaw: Math.PI + 0.35, fk, hands: { L: { p: handL }, R: { p: restR } } }, 'salute.deckhand');
  }

  function updateCaptain(t) {
    const fk = idleFK(t, { t });
    const shout = t >= 3.02 && t <= 4.65;
    const proud = t > 5.0 && t < 12.2;
    fk.torsoX = shout ? 0.08 : proud ? -0.05 : 0;
    fk.headY = shout ? -0.22 : 0.1;
    fk.eyes = shout ? 'wide' : proud ? 'smug' : 'open';
    fk.brow = shout ? -0.3 : 0.08;
    fk.mouth = shout ? 'talk' : proud ? 'smirk' : 'smile';
    fk.open = shout ? 0.45 + 0.55 * Math.abs(Math.sin(t * 15)) : 0;

    const hip = (side) => personPoint(cap, 'torso', [(side === 'L' ? 1 : -1) * 0.4 * cap.B, 0.08, 0.02]);
    const raiseR = () => personPoint(cap, 'torso', [-0.42, 0.62, 0.28]);
    const waveR = () => personPoint(cap, 'torso', [-0.45 + Math.sin(t * 9) * 0.18, 0.68, 0.24]);
    const kShout = smooth(ramp(t, 2.9, 3.25)) * (1 - smooth(ramp(t, 4.75, 5.2)));
    const kWave = smooth(ramp(t, 8.6, 9.0)) * (1 - smooth(ramp(t, 12.2, 12.7)));
    const handR = () => {
      let p = hip('R');
      if (kShout > 0) p = lerpV(p, raiseR(), kShout);
      if (kWave > 0) p = lerpV(p, waveR(), kWave);
      return p;
    };
    const sideOut = (side) => () => personPoint(cap, 'torso', [(side === 'L' ? 1 : -1) * 1.2, 0.2, -0.6]);
    place(cap, ship, { pos: CAP_POS, yaw: Math.PI - 0.18, fk, hands: { L: { p: () => hip('L'), pole: sideOut('L')() }, R: { p: handR, pole: sideOut('R')() } } }, 'salute.captain');
  }

  function updateSailor(R, pos, yaw, t, seed) {
    const fk = idleFK(t + seed, { t: t + seed });
    const shock = t > T_FIRE && t < T_FIRE + 0.65;
    const kWave = smooth(ramp(t, 8.7, 9.1)) * (1 - smooth(ramp(t, 12.5, 13.0)));
    fk.eyes = shock ? 'wide' : 'open';
    fk.mouth = shock ? 'scream' : kWave > 0.2 ? 'smile' : 'flat';
    const hipL = () => personPoint(R, 'torso', [0.36, 0.04, 0.06]);
    const hipR = () => personPoint(R, 'torso', [-0.36, 0.04, 0.06]);
    const upR = () => personPoint(R, 'torso', [-0.42 + Math.sin(t * 8 + seed) * 0.2, 0.66, 0.2]);
    place(R, ship, { pos, yaw, fk, hands: { L: { p: hipL }, R: { p: () => lerpV(hipR(), upR(), kWave) } } }, 'salute.sailor');
  }

  function updateCat(t) {
    const tJump0 = T_FIRE + 0.06;
    const dur = hopTime(CAT_POS, CAT_POS, 0.62);
    const tJump1 = tJump0 + dur;
    cat.root.position.copy(CAT_POS);
    cat.root.scale.setScalar(0.8);
    cat.root.rotation.set(0, Math.PI + 0.4, 0);
    if (t >= tJump0 && t <= tJump1) {
      const p = ballistic(CAT_POS, CAT_POS, tJump0, dur, t);
      cat.root.position.copy(p);
      poseCat(cat, 'leap', t, { eyes: 'wide' });
    } else {
      const sq = 1 - landSquash(t, tJump1, 0.22);
      cat.root.scale.set(0.8 / sq, 0.8 * sq, 0.8 / sq);
      poseCat(cat, 'sit', t, { eyes: t > T_FIRE && t < T_FIRE + 2.0 ? 'wide' : 'smug', headYaw: Math.sin(t * 0.7) * 0.35 });
    }
  }

  function updateCannonAndSmoke(t) {
    const dt = t - T_FIRE;
    // Recoil along +Z (backward) with smooth return by t ~ 11s
    let recoil = 0;
    if (dt >= 0) {
      const kick = 1 - Math.exp(-dt * 24);
      const recover = Math.exp(-dt * 0.65);
      recoil = 0.62 * kick * recover;
    }
    cannon.carriage.position.z = recoil;

    // Muzzle flash (brief bright pop for 0.16s)
    const showFlash = dt >= 0 && dt < 0.16;
    cannon.flash.visible = showFlash;
    cannon.flashCore.visible = showFlash;
    if (showFlash) {
      const s = 0.8 + 0.6 * (1 - dt / 0.16);
      cannon.flash.scale.set(s, s, 1 + 0.5 * (1 - dt / 0.16));
      cannon.flashCore.scale.setScalar(s);
    }

    // Pre-ignition fuse wisps (t = 3.5..4.72)
    for (const w of smoke.wisps) {
      if (t > 3.5 && t < T_FIRE + 0.3) {
        const u = ((t - 3.5) * 1.4 + w.phase) % 1;
        w.mesh.visible = true;
        w.mesh.position.set(HERO_CANNON_POS.x + 0.15 + w.driftX * u, DECK_Y + 0.9 + u * 0.9, HERO_CANNON_POS.z + 0.35 - u * 0.15);
        w.mesh.scale.setScalar(0.08 + u * 0.16);
        w.mesh.material.opacity = 0.5 * (1 - u);
      } else {
        w.mesh.visible = false;
      }
    }

    // Billowing white cannon smoke puffs (t >= T_FIRE .. 14.2)
    const muzzleZ = HERO_CANNON_POS.z - 1.3;
    for (const p of smoke.puffs) {
      const age = dt - p.delay;
      if (age <= 0 || age > 7.5) {
        p.mesh.visible = false;
        continue;
      }
      p.mesh.visible = true;
      const life = age / 7.5;
      // Exponential drag out along -Z, gently rising upward
      const out = p.speed * (1 - Math.exp(-age * 1.45));
      p.mesh.position.set(
        HERO_CANNON_POS.x + p.spreadX * (0.25 + out * 0.25) + age * 0.18,
        DECK_Y + 0.72 + p.spreadY * Math.pow(age, 0.72) * 0.75,
        muzzleZ - out * 1.15
      );
      const sc = p.baseScale * (0.45 + 2.4 * Math.pow(Math.min(1, age / 2.2), 0.75));
      p.mesh.scale.setScalar(sc);
      p.mesh.rotation.y = age * p.rotSpd;
      p.mesh.material.opacity = 0.9 * Math.max(0, 1 - Math.pow(life, 1.35));
    }
  }

  function update(t) {
    water.material.uniforms.t.value = t;
    // Gentle harbour roll/pitch (periodic with 15s for smooth loop!)
    const w = (2 * Math.PI * t) / 15.0;
    ship.position.y = Math.sin(w * 2) * 0.08;
    ship.rotation.z = Math.sin(w) * 0.018;
    ship.rotation.x = Math.cos(w * 2) * 0.008;

    updateDeckhand(t);
    updateCaptain(t);
    updateSailor(sa, SA_POS, Math.PI + 0.2, t, 1.1);
    updateSailor(sb, SB_POS, Math.PI - 0.1, t, 2.7);
    updateCat(t);
    updateCannonAndSmoke(t);

    // Gulls orbiting (periodic over 15s + slight scatter outward on boom)
    const scatter = smooth(ramp(t, T_FIRE, T_FIRE + 0.8)) * (1 - smooth(ramp(t, T_FIRE + 2.5, T_FIRE + 6.0)));
    gulls.forEach((g, i) => {
      const a = w * 2 + (i * Math.PI * 2) / 3;
      const rad = 6.5 + i * 2.2 + scatter * 4.5;
      g.root.position.set(Math.cos(a) * rad, DECK_Y + 6.5 + i * 1.1 + scatter * 2.0, Math.sin(a) * rad - 2.0);
      g.root.rotation.y = -a;
      poseGull(g, t * (1 + scatter * 0.8) + i * 1.7);
    });

    const cam = camAt(CAM_KEYS, t);
    // Punchy recoil camera shake right at T_FIRE (decays cleanly in 0.55s)
    const dt = t - T_FIRE;
    if (dt >= 0 && dt < 0.55) {
      const env = Math.exp(-dt * 8.0);
      cam.pos.x += Math.sin(dt * 75) * 0.18 * env;
      cam.pos.y += Math.cos(dt * 63) * 0.15 * env;
      cam.look.y += Math.sin(dt * 52) * 0.08 * env;
    }

    const subjects = [
      ['cannon', ship.localToWorld(HERO_CANNON_POS.clone().add(v3(0, 0.72, -0.2))), cannon.root],
      ['deckhand', ship.localToWorld(DH_POS.clone().add(v3(0, 1.35, 0))), dh.root],
      ['captain', ship.localToWorld(CAP_POS.clone().add(v3(0, 1.4, 0))), cap.root],
    ];
    return { cam, subjects };
  }

  return { scene, update, bloom: [1.05, 0.25, 0.4], exposure: 0.62, vignette: 0.22, handheld: 0.85 };
}
