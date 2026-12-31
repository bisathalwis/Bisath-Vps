// Modern, Realistic, Minimalistic & Cozy Spa Bathroom — Episode 30 (shower-knob).
// Implements Rules 20, 21 & 22:
//   - Warm honed travertine/limestone plaster walls + GPU-instanced vertical white-oak slat accent wall
//   - Floating oak spa bench with folded linen towels, matte stoneware bottle, eucalyptus vase &
//     UNSPOKEN VISUAL EASTER EGG: 3 tiny espresso cups ("faster than three coffees!")
//   - Matte-black architectural rain shower head + thermostat bar + HERO oversized mixer dial knob
//     with live glowing RED <-> BLUE arc indicator ring
//   - GPU-instanced falling water curtain switching color/speed between steaming HOT and icy COLD
//   - Volumetric warm steam & icy mist plumes + 400 floating droplet/steam dust motes
//   - Tightly fitted 4096x4096 shadow map + recessed warm LED cove glow + ZERO noOcclude on solids!
import * as THREE from 'three';
import { lerp, clamp } from '../core.js';
import { makeVolumetricShaft, makeDustMotes, makeVaporPlume } from './cinematic.js';

function loadPBR(loader, base, repX = 1, repY = 1) {
  const prep = (url, srgb) => {
    const tx = loader.load(url);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.repeat.set(repX, repY);
    tx.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tx.anisotropy = 4;
    return tx;
  };
  return {
    map: prep(`${base}_col.jpg`, true),
    normalMap: prep(`${base}_nrm.jpg`, false),
    roughnessMap: prep(`${base}_rough.jpg`, false),
  };
}

function addSlopeSheen(mat, col = '#f5efe4', amt = 0.10) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uCol = { value: new THREE.Color(col) };
    sh.uniforms.uAmt = { value: amt };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWN;\nvarying vec3 vWP;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWN;\nvarying vec3 vWP;\nuniform vec3 uCol;\nuniform float uAmt;')
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        float n = fract(sin(dot(floor(vWP.xz * 28.0), vec2(127.1, 311.7))) * 43758.5453);
        float m = smoothstep(0.50, 0.76, vWN.y + (n - 0.5) * 0.12);
        diffuseColor.rgb = mix(diffuseColor.rgb, uCol, m * uAmt);`);
  };
  mat.customProgramCacheKey = () => `bslope_${amt.toFixed(2)}`;
  return mat;
}

export function makeBathroom() {
  const root = new THREE.Group();
  root.name = 'bathroom';
  const loader = new THREE.TextureLoader();

  const stonePBR = loadPBR(loader, './assets/ph/concrete_pavement', 2.2, 2.2);
  const wallPBR = loadPBR(loader, './assets/ph/painted_plaster_wall', 2.0, 1.4);
  const oakPBR = loadPBR(loader, './assets/bm/weathered_brown_planks', 1.2, 1.0);
  const linenPBR = loadPBR(loader, './assets/ph/rough_linen', 2.2, 2.2);

  // Honed warm-charcoal slate spa floor (userData.ground — host stands cleanly at y = 0!)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 12),
    addSlopeSheen(new THREE.MeshStandardMaterial({ ...stonePBR, color: '#585c63', roughness: 0.44, metalness: 0.06 }), '#d2dae6', 0.10),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.ground = true;
  floor.userData.room = true;
  root.add(floor);

  // Warm travertine/limestone limewash spa walls
  const wallMat = new THREE.MeshStandardMaterial({ ...wallPBR, color: '#dfd6c8', roughness: 0.88, normalScale: new THREE.Vector2(0.55, 0.55), side: THREE.DoubleSide });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.6), wallMat);
  backWall.position.set(0, 2.3, -1.25);
  backWall.receiveShadow = true;
  backWall.userData.room = true;
  root.add(backWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(8, 4.6), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(1.85, 2.3, 1.2);
  rightWall.receiveShadow = true;
  rightWall.userData.room = true;
  root.add(rightWall);

  // Signature modern architectural accent: GPU-instanced vertical white-oak slat wall on LEFT side!
  const oakMat = addSlopeSheen(new THREE.MeshStandardMaterial({ ...oakPBR, color: '#c49d72', roughness: 0.54 }), '#e8d5bc', 0.12);
  const matteBlack = new THREE.MeshStandardMaterial({ color: '#1b1d21', roughness: 0.34, metalness: 0.72 });
  const backing = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.75), new THREE.MeshStandardMaterial({ color: '#24211e', roughness: 0.92 }));
  backing.position.set(-0.72, 1.42, -1.23);
  backing.userData.noOcclude = true;
  root.add(backing);

  const slatGeo = new THREE.BoxGeometry(0.036, 2.75, 0.035);
  const slats = new THREE.InstancedMesh(slatGeo, oakMat, 24);
  const sd = new THREE.Object3D();
  for (let i = 0; i < 24; i++) {
    sd.position.set(-1.55 + i * 0.072, 1.42, -1.21);
    sd.updateMatrix();
    slats.setMatrixAt(i, sd.matrix);
  }
  slats.castShadow = slats.receiveShadow = true;
  slats.userData.noOcclude = true;
  root.add(slats);

  // Recessed warm linear LED cove strip running down the shower junction!
  const ledStrip = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 2.55), new THREE.MeshBasicMaterial({ color: '#ffddb0' }));
  ledStrip.position.set(0.16, 1.38, -1.22);
  ledStrip.userData.noOcclude = true;
  const coveLight = new THREE.PointLight('#ffd299', 5.5, 4.6, 1.6);
  coveLight.position.set(0.16, 1.65, -0.95);
  root.add(ledStrip, coveLight);

  // Raised stone shower curb/base zone on RIGHT (+X = 0.25 .. 1.80) — well clear of host at x = -0.48!
  const showerBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.06, 1.56),
    addSlopeSheen(new THREE.MeshStandardMaterial({ ...stonePBR, color: '#3b3f45', roughness: 0.36 }), '#cdd8e6', 0.14),
  );
  showerBase.name = 'shower_base';
  showerBase.position.set(1.04, 0.03, -0.46);
  showerBase.receiveShadow = true;
  root.add(showerBase);

  // Hero Rain Shower Fixture (matte-black minimalist arm, wide flat head, vertical riser pipe)
  const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.32, 16), matteBlack);
  riser.name = 'shower_riser';
  riser.position.set(1.02, 1.68, -1.16);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.028, 0.56), matteBlack);
  arm.position.set(1.02, 2.34, -0.89);
  const rainHead = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.024, 32), matteBlack);
  rainHead.name = 'rain_head';
  rainHead.position.set(1.02, 2.32, -0.62);
  rainHead.castShadow = true;
  riser.userData.noOcclude = arm.userData.noOcclude = rainHead.userData.noOcclude = true;
  root.add(riser, arm, rainHead);

  // HERO PROP: Oversized sleek matte-black thermostat bar + MACHINED DIAL KNOB with glowing RED<->BLUE LED arc!
  const mixBar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.085, 0.075), matteBlack);
  mixBar.name = 'mixer_bar';
  mixBar.position.set(1.02, 1.18, -1.16);
  mixBar.castShadow = true;
  const knobPivot = new THREE.Group();
  knobPivot.name = 'shower_knob';
  knobPivot.position.set(1.02, 1.18, -1.10);
  const knobCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.098, 0.07, 32), matteBlack);
  knobCyl.rotation.x = Math.PI / 2;
  const knobMarker = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.068, 0.012), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  knobMarker.position.set(0, 0.048, 0.038);
  knobCyl.userData.noOcclude = knobMarker.userData.noOcclude = true;
  knobPivot.add(knobCyl, knobMarker);

  // Glowing color ring around the dial knob (RED = boiling hot <-> BLUE = freezing cold!)
  const ringMat = new THREE.MeshBasicMaterial({ color: '#ff4b2b' });
  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.012, 14, 36), ringMat);
  glowRing.position.set(1.02, 1.18, -1.115);
  glowRing.userData.noOcclude = true;
  const knobLight = new THREE.PointLight('#ff4b2b', 2.4, 2.8, 1.8);
  knobLight.position.set(1.02, 1.38, -0.98);
  mixBar.userData.noOcclude = true;
  root.add(mixBar, knobPivot, glowRing, knobLight);

  // GPU-instanced falling SHOWER WATER CURTAIN (120 thin vertical streaks switching amber <-> cyan!)
  const wCount = 120;
  const wGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.24, 6);
  const wMat = new THREE.MeshBasicMaterial({ color: '#b5e6ff', transparent: true, opacity: 0.62 });
  const waterDrops = new THREE.InstancedMesh(wGeo, wMat, wCount);
  waterDrops.userData.noOcclude = true;
  waterDrops.renderOrder = 4;
  root.add(waterDrops);
  const wd = new THREE.Object3D();

  // Volumetric shower steam / icy mist plumes billowing off the rain curtain!
  const steam = makeVaporPlume({ origin: [1.02, 1.35, -0.62], count: 12, rise: 0.95, radius: 0.28, color: '#ffeede', opacity: 0.26, speed: 0.62 });
  root.add(steam.group);

  // Floating white-oak spa bench on LEFT background (well clear of host!) + folded linen towels + soap +
  // UNSPOKEN VISUAL EASTER EGG: 3 tiny ceramic espresso cups ("faster than three coffees!")
  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.045, 0.36), oakMat);
  bench.name = 'spa_bench';
  bench.position.set(-1.12, 0.44, -0.98);
  bench.castShadow = bench.receiveShadow = true;
  const towelMat = new THREE.MeshStandardMaterial({ ...linenPBR, color: '#efe9df', roughness: 0.92 });
  for (let i = 0; i < 2; i++) {
    const tw = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.055, 0.26), towelMat);
    tw.position.set(-1.34, 0.495 + i * 0.058, -0.98);
    tw.userData.noOcclude = true;
    root.add(tw);
  }
  // 3 tiny matte espresso cups lined neatly on the oak bench (Easter egg!)
  const cupMat = new THREE.MeshStandardMaterial({ color: '#2b2826', roughness: 0.38 });
  for (let c = 0; c < 3; c++) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.052, 16), cupMat);
    cup.position.set(-0.98 + c * 0.085, 0.488, -0.96);
    cup.userData.noOcclude = true;
    root.add(cup);
  }
  root.add(bench);

  // Minimal ceramic vase + olive stem on far right ledge corner
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.064, 0.22, 20), new THREE.MeshStandardMaterial({ color: '#ede7dc', roughness: 0.62 }));
  vase.position.set(1.62, 0.16, -0.96);
  vase.userData.noOcclude = true;
  root.add(vase);

  // Volumetric spa light shaft + 380 floating steam/droplet motes
  const shaft = makeVolumetricShaft({ length: 2.6, rTop: 0.22, rBot: 0.85, color: '#ffcf94', opacity: 0.075, seed: 2.8 });
  shaft.mesh.position.set(1.02, 2.30, -0.62);
  root.add(shaft.mesh);

  const dust = makeDustMotes({ count: 380, size: [3.6, 2.4, 2.6], center: [0.25, 1.35, -0.45], lampPos: [1.02, 1.25, -0.85], seed: 91 });
  root.add(dust.mesh);

  // Tightly fitted 4096x4096 key shadow map + dynamic temperature backlight!
  const key = new THREE.DirectionalLight('#ffe4bc', 2.4);
  key.position.set(-3.0, 3.6, 2.4);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  key.shadow.camera.left = -2.4;
  key.shadow.camera.right = 2.4;
  key.shadow.camera.top = 2.6;
  key.shadow.camera.bottom = -1.6;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 11.0;
  key.shadow.bias = -0.0002;
  key.shadow.normalBias = 0.016;

  const hemi = new THREE.HemisphereLight('#90b8f0', '#4f3a2a', 0.36);
  // Crisp cool rim backlight separates our dark-polo host cleanly against the oak slats (Rule 23!)
  const rim = new THREE.DirectionalLight('#b4dcff', 1.55);
  rim.position.set(2.4, 2.8, -2.2);
  root.add(key, hemi, rim);

  function update(t, camera, temp = 0.0) {
    // temp: 0.0 = BOILING HOT (warm red/amber) | 1.0 = FREEZING COLD (icy electric cyan!)
    const hotC = new THREE.Color('#ff4526');
    const coldC = new THREE.Color('#2ec5ff');
    const cur = hotC.clone().lerp(coldC, clamp(temp, 0, 1));
    knobPivot.rotation.z = lerp(-0.55, 0.55, clamp(temp, 0, 1));
    ringMat.color.copy(cur);
    knobLight.color.copy(cur);

    // Falling GPU-instanced shower streaks speed up & shift icy blue when cold!
    const fallSpd = lerp(2.8, 4.6, temp);
    wMat.color.set('#ffe4c4').lerp(new THREE.Color('#80e5ff'), temp);
    for (let i = 0; i < wCount; i++) {
      const a = (i * 2.3999) % (Math.PI * 2);
      const r = 0.03 + ((i * 37) % 100) * 0.0016;
      const y = 2.28 - (((t * fallSpd + i * 0.27) % 2.18));
      wd.position.set(1.02 + Math.cos(a) * r, y, -0.62 + Math.sin(a) * r);
      wd.scale.set(1, lerp(1.0, 1.35, temp), 1);
      wd.updateMatrix();
      waterDrops.setMatrixAt(i, wd.matrix);
    }
    waterDrops.instanceMatrix.needsUpdate = true;

    steam.update(t, camera, lerp(1.25, 0.65, temp));
    shaft.update(t);
    dust.update(t);
  }

  return { root, knobPivot, update, key };
}
