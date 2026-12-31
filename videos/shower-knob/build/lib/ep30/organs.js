// S7: Multi-part sculpted anatomical HEART (ventricles, atria, aortic arch, vena cava, pulmonary trunk, coronary veins)
//     inside translucent inflating LUNGS & subtle curved ribcage arcs (NO pink sphere!)
// S8: Crisp studio pedestal showdown — 3 sculpted ceramic ESPRESSO CUPS on saucers with crema & steam
//     vs electric-cyan wake-up LIGHTNING BOLT meter slamming to 100%!
// S9: Symmetrical matte-black & brushed-copper TWIN PLUMBING SWITCHBOARD ("opposite plumbing switches!")
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { lerp, clamp, canvasTex, smooth } from '../core.js';
import { makeStudioDome, makeFresnelGlowMat, makeOrganicSSSMat, makeFlowArrow } from '../zack.js';
import { makeVaporPlume } from '../cinematic.js';

/** S7: Sculpted Heart + Lungs + Ribcage */
export function makeHeartLungsSet() {
  const root = new THREE.Group();
  root.name = 'heart_lungs_set';
  root.add(makeStudioDome({ radius: 26, mode: 'bio', top: '#081020', mid: '#201028', bot: '#090714' }));

  const heartMat = makeOrganicSSSMat({ color: '#b51e34', sssColor: '#ff4256', sssStrength: 0.45, roughness: 0.28, clearcoat: 0.55 });
  const arteryMat = makeOrganicSSSMat({ color: '#c92a2a', sssColor: '#ff5240', sssStrength: 0.40, roughness: 0.30, clearcoat: 0.45 });
  const veinMat = makeOrganicSSSMat({ color: '#2b6cb0', sssColor: '#58b8ff', sssStrength: 0.40, roughness: 0.32, clearcoat: 0.42 });

  const heart = new THREE.Group();
  heart.position.set(0, -0.05, 0.15);

  // Sculpted asymmetric muscular heart chambers (NO plain sphere!)
  const lv = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 20), heartMat);
  lv.scale.set(0.88, 1.32, 0.84); lv.position.set(0.11, -0.10, 0.02); lv.rotation.z = -0.34;
  const rv = new THREE.Mesh(new THREE.SphereGeometry(0.28, 22, 18), heartMat);
  rv.scale.set(0.84, 1.18, 0.80); rv.position.set(-0.14, -0.06, 0.08); rv.rotation.z = 0.22;
  const ra = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 14), veinMat);
  ra.scale.set(0.95, 0.90, 0.85); ra.position.set(-0.22, 0.20, 0.02);
  const la = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), arteryMat);
  la.scale.set(0.92, 0.86, 0.82); la.position.set(0.20, 0.22, -0.04);

  // Curving AORTIC ARCH with 3 upper arterial branches!
  const aortaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.05, 0.18, 0.0),
    new THREE.Vector3(0.02, 0.56, 0.04),
    new THREE.Vector3(0.18, 0.72, -0.04),
    new THREE.Vector3(0.28, 0.50, -0.18),
    new THREE.Vector3(0.22, -0.45, -0.22),
  ]);
  const aorta = new THREE.Mesh(new THREE.TubeGeometry(aortaCurve, 36, 0.085, 16, false), arteryMat);
  const archBranches = [0.02, 0.12, 0.21].map((bx, i) => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.30, 10), arteryMat);
    b.position.set(bx, 0.72 - i * 0.015, -0.02 - i * 0.02);
    b.rotation.z = -0.10 + i * 0.08;
    return b;
  });

  // Superior & inferior VENA CAVA (blue oxygen-poor blood sprinting in!)
  const svc = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.62, 14), veinMat);
  svc.position.set(-0.26, 0.52, -0.06);
  const ivc = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.078, 0.56, 14), veinMat);
  ivc.position.set(-0.24, -0.42, -0.10);

  // Pulmonary trunk curving forward
  const pulmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0.20, 0.14),
    new THREE.Vector3(-0.02, 0.42, 0.16),
    new THREE.Vector3(-0.34, 0.48, 0.06),
  ]);
  const pulm = new THREE.Mesh(new THREE.TubeGeometry(pulmCurve, 20, 0.068, 14, false), veinMat);

  // Fine branching coronary veins across the front heart wall
  const corCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.02, 0.16, 0.28),
    new THREE.Vector3(0.04, -0.05, 0.30),
    new THREE.Vector3(0.14, -0.32, 0.20),
  ]);
  const cor = new THREE.Mesh(new THREE.TubeGeometry(corCurve, 18, 0.015, 8, false), veinMat);
  heart.add(lv, rv, ra, la, aorta, svc, ivc, pulm, cor, ...archBranches);
  root.add(heart);

  // Load real CC0 anatomical human heart GLB (Mint.gg, 1.77 MB) and swap seamlessly when loaded!
  const realHeartHolder = new THREE.Group();
  realHeartHolder.position.copy(heart.position);
  realHeartHolder.visible = false;
  root.add(realHeartHolder);
  let activeHeart = heart;
  const heartReady = new Promise((resolve) => {
    new GLTFLoader().load(
      './assets/real3d/anatomical_heart.glb',
      (gltf) => {
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        model.scale.setScalar(1.35 / maxDim);
        box.setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        model.position.sub(center);
        model.traverse((o) => {
          if (o.isMesh && o.material) {
            o.material.roughness = Math.min(o.material.roughness ?? 0.35, 0.35);
            o.userData.noOcclude = true;
          }
        });
        realHeartHolder.add(model);
        heart.visible = false;
        realHeartHolder.visible = true;
        activeHeart = realHeartHolder;
        resolve(true);
      },
      undefined,
      () => resolve(false), // keep procedural fallback cleanly if missing
    );
  });

  // Translucent Fresnel-glow LUNGS flanking the heart — visibly SNAP OPEN on "gasp!"
  const lungMat = makeFresnelGlowMat({
    baseColor: '#d97a8c', glowColor: '#ffb0c4', power: 2.2, glowStrength: 0.85,
    opacity: 0.34, roughness: 0.4, transparent: true, doubleSide: true,
  });
  const makeLung = (side) => {
    const g = new THREE.Group();
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.46, 22, 18), lungMat);
    lobe.scale.set(0.76, 1.48, 0.72);
    g.position.set(side * 0.84, 0.08, -0.14);
    g.add(lobe);
    root.add(g);
    return g;
  };
  const lungL = makeLung(-1);
  const lungR = makeLung(1);

  // Crisp subtle ribcage contour arcs wrapping cleanly around BOTH lungs (symmetrical behind/flanks!)
  const ribMat = new THREE.MeshStandardMaterial({ color: '#e6e0d6', roughness: 0.52, transparent: true, opacity: 0.24 });
  for (let i = 0; i < 4; i++) {
    const y = -0.38 + i * 0.30;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(1.18 - Math.abs(i - 1.5) * 0.08, 0.020, 10, 48, Math.PI * 1.25), ribMat);
    rib.rotation.x = Math.PI / 2;
    rib.rotation.z = -Math.PI * 1.125; // centered behind heart across BOTH left & right lungs!
    rib.position.set(0, y, -0.10);
    root.add(rib);
  }

  // Cyan blood-sprint arrows rushing INTO the heart from left/bottom
  const rushArrows = [
    { x: -1.15, y: 0.65, rot: -Math.PI * 0.68 },
    { x: -1.10, y: -0.55, rot: -Math.PI * 0.32 },
  ].map((cfg) => {
    const a = makeFlowArrow({ length: 0.42, radius: 0.022, color: '#78e8ff', glow: 1.2 });
    a.group.position.set(cfg.x, cfg.y, 0.28);
    a.group.rotation.z = cfg.rot;
    root.add(a.group);
    return a;
  });

  // White gasp inhale streaks at top when lungs snap open!
  const gaspMist = makeVaporPlume({ origin: [0, 0.92, 0.1], count: 10, rise: -0.95, radius: 0.34, color: '#d4f6ff', opacity: 0.36, speed: 1.2 });
  root.add(gaspMist.group);

  const key = new THREE.DirectionalLight('#fff2e8', 2.6); key.position.set(2.4, 3.6, 3.2);
  const rim = new THREE.DirectionalLight('#7ac8ff', 2.2); rim.position.set(-2.8, 2.2, -2.0);
  const hemi = new THREE.HemisphereLight('#b29cd8', '#140c18', 0.40);
  root.add(key, rim, hemi);

  function update(t, camera, { sprint = 0.0, gasp = 0.0 } = {}) {
    const bpm = lerp(1.2, 2.8, sprint);
    const beat = Math.pow(Math.max(0, Math.sin(t * bpm * Math.PI)), 4);
    const sc = 1 + (0.09 + 0.09 * sprint) * beat;
    activeHeart.scale.set(sc, sc * 1.03, sc);

    const lungSc = 1 + 0.28 * smooth(gasp) + 0.04 * Math.sin(t * 2.0);
    lungL.scale.set(lungSc, lungSc, lungSc);
    lungR.scale.set(lungSc, lungSc, lungSc);
    lungMat.userData.fresnel.uGlowCol.value.set('#ffb0c4').lerp(new THREE.Color('#8eeeff'), gasp);

    rushArrows.forEach((a, i) => a.update(t, { active: 0.35 + 0.65 * sprint, pulse: 0.12, travel: 0.08, speed: 4.8, phase: i }));
    gaspMist.update(t, camera, gasp * 1.15);
  }

  return { root, update, ready: heartReady };
}

/** S8: 3 sculpted ceramic espresso cups on saucers vs electric-cyan wake-up lightning meter! */
export function makeCoffeeVsBoltSet() {
  const root = new THREE.Group();
  root.name = 'coffee_bolt_set';
  root.add(makeStudioDome({ radius: 24, mode: 'dark', top: '#0c1628', mid: '#1c2a40', bot: '#090f1a' }));

  // Sleek dark slate studio pedestal shelf
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.16, 1.8),
    new THREE.MeshStandardMaterial({ color: '#242933', roughness: 0.38, metalness: 0.22 }),
  );
  slab.position.set(0, -0.58, 0);
  slab.receiveShadow = true;
  root.add(slab);

  // LEFT: 3 beautifully sculpted ceramic ESPRESSO CUPS on saucers with rich crema!
  const cupMat = new THREE.MeshPhysicalMaterial({ color: '#f4efe6', roughness: 0.22, clearcoat: 0.65 });
  const cremaMat = new THREE.MeshStandardMaterial({ color: '#5c3118', roughness: 0.34 });
  const steams = [];
  for (let i = 0; i < 3; i++) {
    const cx = -1.20 + i * 0.52;
    const grp = new THREE.Group();
    grp.position.set(cx, -0.50, (i === 1 ? 0.14 : -0.06));
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.12, 0.025, 28), cupMat);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.095, 0.20, 28), cupMat);
    cup.position.y = 0.11;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 10, 20, Math.PI * 1.4), cupMat);
    handle.position.set(0.115, 0.11, 0); handle.rotation.z = -Math.PI * 0.7;
    const liquid = new THREE.Mesh(new THREE.CircleGeometry(0.114, 24), cremaMat);
    liquid.rotation.x = -Math.PI / 2; liquid.position.y = 0.202;
    grp.add(saucer, cup, handle, liquid);
    root.add(grp);

    const sm = makeVaporPlume({ origin: [cx, -0.26, grp.position.z], count: 6, rise: 0.55, radius: 0.10, color: '#fff3e2', opacity: 0.28, speed: 0.55 });
    root.add(sm.group);
    steams.push(sm);
  }

  // RIGHT: Electric-cyan energy meter bar + 3D extruded lightning bolt slamming to 100%!
  const meterBg = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 1.38, 0.16),
    new THREE.MeshStandardMaterial({ color: '#141a24', roughness: 0.35, metalness: 0.6 }),
  );
  meterBg.position.set(0.82, 0.22, -0.05);
  const meterFillMat = new THREE.MeshBasicMaterial({ color: '#2ee8ff' });
  const meterFill = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.24, 0.18), meterFillMat);
  meterFill.position.set(0.82, -0.40, -0.04);
  root.add(meterBg, meterFill);

  const boltShape = new THREE.Shape();
  boltShape.moveTo(0.08, 0.55); boltShape.lineTo(-0.22, 0.02); boltShape.lineTo(0.02, 0.02);
  boltShape.lineTo(-0.14, -0.55); boltShape.lineTo(0.24, 0.08); boltShape.lineTo(-0.02, 0.08);
  boltShape.closePath();
  const boltGeo = new THREE.ExtrudeGeometry(boltShape, { depth: 0.09, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 });
  boltGeo.center();
  const boltMat = new THREE.MeshStandardMaterial({ color: '#5cf2ff', emissive: '#18c8ff', emissiveIntensity: 1.25, roughness: 0.18 });
  const bolt = new THREE.Mesh(boltGeo, boltMat);
  bolt.position.set(0.82, 0.26, 0.24);
  root.add(bolt);

  // Subtle divider line: "VS" feel without clutter
  const div = new THREE.Mesh(new THREE.BoxGeometry(0.018, 1.4, 0.02), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.3 }));
  div.position.set(0.18, 0.20, 0);
  root.add(div);

  const key = new THREE.DirectionalLight('#fff6eb', 2.4); key.position.set(-1.8, 3.4, 3.2);
  const rim = new THREE.DirectionalLight('#4ad8ff', 2.1); rim.position.set(2.6, 2.0, -1.6);
  const hemi = new THREE.HemisphereLight('#d6e8ff', '#1c2028', 0.48);
  root.add(key, rim, hemi);

  function update(t, camera, { charge = 1.0 } = {}) {
    const k = clamp(charge, 0.05, 1.0);
    meterFill.scale.y = k;
    meterFill.position.y = -0.40 + 0.62 * k;
    const pulse = 1 + 0.08 * Math.sin(t * 9.0) * k;
    bolt.scale.setScalar(0.85 + 0.25 * k * pulse);
    bolt.position.y = 0.26 + Math.sin(t * 4.5) * 0.03;
    steams.forEach((s) => s.update(t, camera, 1.0));
  }

  return { root, update };
}

/** S9: Symmetrical Copper / Matte-Black Opposite Plumbing Switchboard */
export function makeManifoldSet() {
  const root = new THREE.Group();
  root.name = 'manifold_set';
  root.add(makeStudioDome({ radius: 24, mode: 'dark', top: '#0c1018', mid: '#1a202c', bot: '#090b12' }));

  const backMat = new THREE.MeshStandardMaterial({ color: '#262b34', roughness: 0.56, metalness: 0.35 });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.6, 0.14), backMat);
  plate.position.set(0, 0.1, -0.35);
  root.add(plate);

  const copper = new THREE.MeshStandardMaterial({ color: '#cf7d4e', metalness: 0.88, roughness: 0.24 });
  const steel = new THREE.MeshStandardMaterial({ color: '#8ab4d8', metalness: 0.82, roughness: 0.22 });

  const makeValvePipe = (x, color, isHot) => {
    const grp = new THREE.Group();
    grp.position.set(x, 0.1, 0);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 2.4, 28), isHot ? copper : steel);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.52), new THREE.MeshStandardMaterial({ color: '#17191e', roughness: 0.34, metalness: 0.72 }));
    const leverPiv = new THREE.Group(); leverPiv.position.set(0, 0, 0.32);
    const leverBar = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.56, 0.08), new THREE.MeshBasicMaterial({ color }));
    leverBar.position.y = 0.20;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), new THREE.MeshBasicMaterial({ color }));
    knob.position.y = 0.46;
    leverPiv.add(leverBar, knob);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 14, 36), new THREE.MeshBasicMaterial({ color }));
    ring.position.z = 0.28;
    // Crisp glowing indicator label above pipe
    const labelTex = canvasTex(512, 160, (g, w, h) => {
      g.fillStyle = color; g.beginPath(); g.roundRect(10, 10, w - 20, h - 20, 32); g.fill();
      g.fillStyle = '#ffffff'; g.font = '900 72px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(isHot ? 'HOT OPEN' : 'COLD SHUT', w / 2, h / 2 + 4);
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.36), new THREE.MeshBasicMaterial({ map: labelTex, transparent: true }));
    sign.position.set(0, 1.18, 0.32);
    grp.add(pipe, housing, leverPiv, ring, sign);
    root.add(grp);
    return { leverPiv };
  };

  const hotV = makeValvePipe(-0.88, '#ff4d33', true);
  const coldV = makeValvePipe(0.88, '#2ec5ff', false);

  const key = new THREE.DirectionalLight('#fff2e4', 2.4); key.position.set(2.0, 3.0, 3.5);
  const rim = new THREE.DirectionalLight('#8ac4ff', 1.6); rim.position.set(-2.5, 2.0, -1.0);
  const hemi = new THREE.HemisphereLight('#c4d8f2', '#1a1c22', 0.48);
  root.add(key, rim, hemi);

  function update(t, camera, { flip = 0.5 } = {}) {
    // Opposite levers rock smoothly opposite each other!
    const rock = Math.sin(t * 2.4) * 0.15;
    hotV.leverPiv.rotation.z = lerp(-0.1, -1.05, flip) + rock;
    coldV.leverPiv.rotation.z = lerp(0.1, 1.05, flip) - rock;
  }

  return { root, update };
}
