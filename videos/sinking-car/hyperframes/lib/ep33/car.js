// Episode 33 (`sinking-car`) — Hyper-Realistic Multi-Part Sculpted Sedan + Interactive Escape Systems
// ALL Rule 30 Pillars:
//   - Procedural Geometry (chamfered hood, trunk, doors, roof pillars, bucket seats, steering wheel, headrest, punch tool)
//   - PBR Materials & Poly Haven CC0 Texturing (metallic clearcoat paint, walnut console inlays, stitched dark leather, brushed chrome)
//   - GPU Instancing (180+ shimmering tempered glass pebble shards exploding cleanly on strike!)
//   - Per-Object Motion Blur (`motionBlurScale: 1.55` on flying shards, rolling window, floating coffee cup, escape punch!)
//   - ZERO fake X-rays — 100% grounded real-world vehicle physics & survival props!
import * as THREE from 'three';
import { clamp, smooth, lerp, mulberry } from '../core.js';
import { makeChamferBoxGeo, makeAdvancedPBRMat } from '../vfx9.js';

const _tl = new THREE.TextureLoader();
function loadTex(url, rx = 2, ry = 2, srgb = false) {
  const t = _tl.load(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Procedural automotive stitched dark leather normal/bump + diffuse grain */
function makeLeatherTex(colorHex = '#1f2329') {
  const rnd = mulberry(331);
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = colorHex; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
    g.beginPath(); g.arc(rnd() * 512, rnd() * 512, 1.2 + rnd() * 2.5, 0, Math.PI * 2); g.fill();
  }
  // Subtle diamond seam stitching lines
  g.strokeStyle = 'rgba(220,225,235,0.12)';
  g.lineWidth = 2; g.setLineDash([8, 6]);
  for (let x = 0; x <= 512; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Procedural raindrop/wet automotive glass normal-like bump texture */
function makeRainGlassTex() {
  const rnd = mulberry(882);
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 190; i++) {
    const x = rnd() * 512, y = rnd() * 512, r = 3 + rnd() * 9;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,0.55)');
    gr.addColorStop(1, 'rgba(128,128,128,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    // tiny streak tail
    g.fillStyle = 'rgba(220,220,220,0.14)';
    g.fillRect(x - 1, y, 2, 16 + rnd() * 28);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1.5);
  return t;
}

/** Procedural digital dashboard instrument cluster texture */
function makeDashScreenTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#070c14'; g.fillRect(0, 0, 512, 160);
  g.strokeStyle = '#38c8ff'; g.lineWidth = 4;
  g.beginPath(); g.arc(120, 92, 54, Math.PI * 0.8, Math.PI * 2.2); g.stroke();
  g.fillStyle = '#ffffff'; g.font = 'bold 42px sans-serif'; g.fillText('0', 108, 102);
  g.fillStyle = '#38c8ff'; g.font = 'bold 14px sans-serif'; g.fillText('MPH', 104, 122);
  // Red warning triangle on right
  g.fillStyle = '#ff3842';
  g.beginPath(); g.moveTo(395, 42); g.lineTo(432, 108); g.lineTo(358, 108); g.closePath(); g.fill();
  g.fillStyle = '#070c14'; g.font = 'bold 38px sans-serif'; g.fillText('!', 388, 100);
  g.fillStyle = '#ffaa32'; g.font = 'bold 20px sans-serif'; g.fillText('WATER', 222, 76);
  g.fillStyle = '#5ee8ff'; g.font = 'bold 18px sans-serif'; g.fillText('00:60', 226, 108);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Procedural laminated-glass spiderweb crack shader material */
function makeLaminatedWindshieldMat(rainTex) {
  const uniforms = {
    uCrack: { value: 0.0 },
    uHitUv: { value: new THREE.Vector2(0.28, 0.25) },
  };
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vN, vW;
      void main(){
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vW = wp.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uCrack;
      uniform vec2 uHitUv;
      varying vec2 vUv;
      varying vec3 vN, vW;
      float hash(float n){ return fract(sin(n) * 43758.5453); }
      void main() {
        vec3 V = normalize(cameraPosition - vW);
        float fres = pow(clamp(1.0 - abs(dot(normalize(vN), V)), 0.0, 1.0), 3.0);
        vec3 baseCol = mix(vec3(0.42, 0.62, 0.72), vec3(0.86, 0.95, 1.0), fres);
        float alpha = 0.22 + fres * 0.42;

        // Spiderweb laminated crack pattern emanating from impact point!
        vec2 d = vUv - uHitUv;
        float r = length(d);
        float ang = atan(d.y, d.x);
        float spokes = abs(sin(ang * 13.0 + r * 6.0 * sin(ang * 3.0)));
        float rings = abs(sin(r * 42.0 + sin(ang * 5.0) * 1.4));
        float line = (smoothstep(0.08, 0.0, spokes) * smoothstep(0.65, 0.04, r)
                   + smoothstep(0.10, 0.0, rings) * smoothstep(0.48, 0.03, r)) * uCrack;
        float core = smoothstep(0.075, 0.0, r) * uCrack;
        vec3 col = mix(baseCol, vec3(0.95, 0.98, 1.0), clamp(line + core * 0.85, 0.0, 1.0));
        alpha = clamp(alpha + line * 0.62 + core * 0.55, 0.0, 0.92);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  return { mat, uniforms };
}

/** Build the complete hyper-realistic sinking sedan! */
export function makeFloodedSedan() {
  const car = new THREE.Group();
  car.name = 'sinking_sedan';

  // ---- PBR Materials (Wet Clearcoat Car Paint + Brushed Chrome + Poly Haven Walnut + Stitched Leather) ----
  const paintMat = makeAdvancedPBRMat({
    color: '#1b4f82',
    metalness: 0.38,
    roughness: 0.28,
    clearcoat: 0.92,
    clearcoatRoughness: 0.09,
    slopeWetness: 0.0,
    envMapIntensity: 0.75,
  });
  const trimBlack = makeAdvancedPBRMat({ color: '#14171c', roughness: 0.42, metalness: 0.15, clearcoat: 0.22 });
  const chrome = makeAdvancedPBRMat({ color: '#e4e8ee', metalness: 0.96, roughness: 0.10, clearcoat: 0.5 });
  const leatherTex = makeLeatherTex('#20242b');
  const leatherMat = makeAdvancedPBRMat({ map: leatherTex, bumpMap: leatherTex, roughness: 0.62, clearcoat: 0.14, sheen: 0.18, sheenColor: '#3a424d' });
  const walnutMat = makeAdvancedPBRMat({
    map: loadTex('assets/real3d/walnut_col.jpg', 2, 1, true),
    normalMap: loadTex('assets/real3d/walnut_nrm.jpg', 2, 1, false),
    roughnessMap: loadTex('assets/real3d/walnut_rough.jpg', 2, 1, false),
    roughness: 0.36, clearcoat: 0.65,
  });
  const carpetMat = new THREE.MeshStandardMaterial({ color: '#17191e', roughness: 0.95 });
  const rainTex = makeRainGlassTex();
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#b8dcf0', roughness: 0.06, bumpMap: rainTex, bumpScale: 0.012,
    transparent: true, opacity: 0.30, clearcoat: 1.0, side: THREE.DoubleSide,
  });
  const dashScreenTex = makeDashScreenTex();
  const dashScreenMat = new THREE.MeshStandardMaterial({
    map: dashScreenTex, emissiveMap: dashScreenTex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.25, roughness: 0.18,
  });
  const headLightMat = new THREE.MeshStandardMaterial({
    color: '#ffffff', emissive: new THREE.Color('#fff2d4'), emissiveIntensity: 3.2, roughness: 0.1,
  });
  const tailLightMat = new THREE.MeshStandardMaterial({
    color: '#ff2b2b', emissive: new THREE.Color('#ff1c1c'), emissiveIntensity: 2.2, roughness: 0.12,
  });

  // ---- Floorpan & Chassis ----
  const floorPan = new THREE.Mesh(makeChamferBoxGeo(1.86, 0.14, 3.90, { bevel: 0.03 }), trimBlack);
  floorPan.position.set(0, -0.07, 0.0); floorPan.castShadow = true; floorPan.receiveShadow = true;
  floorPan.userData.ground = true;
  car.add(floorPan);

  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 2.25), carpetMat);
  carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, 0.005, -0.15); carpet.receiveShadow = true;
  car.add(carpet);

  // ---- Sculpted Hood, Front Bumper, Headlights, Grille ----
  const hood = new THREE.Mesh(makeChamferBoxGeo(1.84, 0.36, 1.38, { bevel: 0.08, segs: 4 }), paintMat);
  hood.position.set(0, 0.60, 1.34); hood.rotation.x = 0.07; hood.castShadow = true; hood.receiveShadow = true;
  car.add(hood);

  const frontBumper = new THREE.Mesh(makeChamferBoxGeo(1.88, 0.42, 0.40, { bevel: 0.09, segs: 4 }), paintMat);
  frontBumper.position.set(0, 0.24, 1.94); frontBumper.castShadow = true;
  car.add(frontBumper);

  const grille = new THREE.Mesh(makeChamferBoxGeo(0.96, 0.20, 0.08, { bevel: 0.02 }), trimBlack);
  grille.position.set(0, 0.32, 2.11);
  car.add(grille);

  for (const sx of [-0.66, 0.66]) {
    const hl = new THREE.Mesh(makeChamferBoxGeo(0.38, 0.11, 0.12, { bevel: 0.03 }), headLightMat);
    hl.position.set(sx, 0.56, 2.02); car.add(hl);
    const tl = new THREE.Mesh(makeChamferBoxGeo(0.42, 0.10, 0.10, { bevel: 0.02 }), tailLightMat);
    tl.position.set(sx, 0.64, -2.02); car.add(tl);
  }

  // ---- Rear Trunk & Bumper ----
  const trunk = new THREE.Mesh(makeChamferBoxGeo(1.84, 0.58, 0.96, { bevel: 0.09, segs: 4 }), paintMat);
  trunk.position.set(0, 0.50, -1.56); trunk.castShadow = true; trunk.receiveShadow = true;
  car.add(trunk);

  // ---- Lower Rocker Sills closing gap cleanly under doors ----
  for (const sx of [-1.02, 1.02]) {
    const sill = new THREE.Mesh(makeChamferBoxGeo(0.14, 0.22, 2.15, { bevel: 0.03 }), trimBlack);
    sill.position.set(sx, 0.08, -0.26); car.add(sill);
  }

  // ---- 4 Wheels (metallic alloy rims + rubber tires!) ----
  const tireMat = new THREE.MeshStandardMaterial({ color: '#111316', roughness: 0.88 });
  for (const [wx, wz] of [[-0.98, 1.28], [0.98, 1.28], [-0.98, -1.28], [0.98, -1.28]]) {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 28), tireMat);
    tire.rotation.z = Math.PI / 2; tire.position.set(wx, 0.20, wz); tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.255, 18), chrome);
    rim.rotation.z = Math.PI / 2; rim.position.set(wx, 0.20, wz);
    car.add(tire, rim);
  }

  // ---- Roof Panel (slightly taller for generous headroom & sleek rounded arch!) ----
  const roof = new THREE.Mesh(makeChamferBoxGeo(1.88, 0.09, 1.92, { bevel: 0.045, segs: 5 }), paintMat);
  roof.position.set(0, 1.56, -0.34); roof.castShadow = true; roof.receiveShadow = true;
  car.add(roof);

  // Side Wing Mirrors (instant sedan silhouette realism!)
  for (const sx of [-1.06, 1.06]) {
    const mir = new THREE.Mesh(makeChamferBoxGeo(0.20, 0.10, 0.13, { bevel: 0.03 }), paintMat);
    mir.position.set(sx * 1.05, 0.90, 0.56); car.add(mir);
  }

  // Pillar helper
  function addPillar(p0, p1, w = 0.085, mat = trimBlack) {
    const a = new THREE.Vector3(...p0), b = new THREE.Vector3(...p1);
    const dir = b.clone().sub(a);
    const m = new THREE.Mesh(makeChamferBoxGeo(w, dir.length(), w, { bevel: 0.015 }), mat);
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    m.castShadow = true; car.add(m);
  }
  for (const sx of [-0.94, 0.94]) {
    addPillar([sx * 1.08, 0.78, 0.74], [sx * 0.97, 1.54, 0.44], 0.075, paintMat); // A pillar
    addPillar([sx * 1.06, 0.78, -0.24], [sx * 0.97, 1.54, -0.24], 0.080, trimBlack); // B pillar
    addPillar([sx * 1.06, 0.78, -1.26], [sx * 0.97, 1.54, -1.10], 0.105, paintMat); // C pillar
  }

  // ---- Side Doors (wider cabin X = ±1.06 for zero shoulder/elbow clipping!) ----
  const driverDoorGroup = new THREE.Group();
  driverDoorGroup.position.set(-1.06, 0.40, 0.72); // hinge at front!
  const dDoorPanel = new THREE.Mesh(makeChamferBoxGeo(0.10, 0.78, 0.94, { bevel: 0.025 }), paintMat);
  dDoorPanel.position.set(0, 0, -0.47); dDoorPanel.castShadow = true; dDoorPanel.receiveShadow = true;
  const dDoorInner = new THREE.Mesh(makeChamferBoxGeo(0.05, 0.72, 0.88, { bevel: 0.015 }), leatherMat);
  dDoorInner.position.set(0.05, 0.02, -0.47);
  // Chrome door handle & glowing power window switch!
  const dHandle = new THREE.Mesh(makeChamferBoxGeo(0.045, 0.04, 0.16, { bevel: 0.01 }), chrome);
  dHandle.position.set(0.09, 0.18, -0.68);
  const winSwitchMat = new THREE.MeshStandardMaterial({ color: '#38d2ff', emissive: '#38d2ff', emissiveIntensity: 2.0 });
  const winSwitch = new THREE.Mesh(makeChamferBoxGeo(0.04, 0.028, 0.055, { bevel: 0.006 }), winSwitchMat);
  winSwitch.position.set(0.10, 0.12, -0.34);
  driverDoorGroup.add(dDoorPanel, dDoorInner, dHandle, winSwitch);

  // Motorized SLIDING Driver Front Window (`driverWindow`)
  const driverWindow = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.68, 0.84), glassMat);
  driverWindow.position.set(0.02, 0.72, -0.44);
  driverWindow.userData.motionBlurScale = 1.4;
  driverDoorGroup.add(driverWindow);
  car.add(driverDoorGroup);

  // Passenger Front Door + Window
  const pDoor = new THREE.Mesh(makeChamferBoxGeo(0.10, 0.78, 0.94, { bevel: 0.025 }), paintMat);
  pDoor.position.set(1.06, 0.40, 0.25); pDoor.castShadow = true; car.add(pDoor);
  const pWin = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.68, 0.84), glassMat);
  pWin.position.set(1.04, 1.12, 0.24); car.add(pWin);

  // Rear Doors (Driver side has SHATTERABLE TEMPERED GLASS!)
  const rlDoor = new THREE.Mesh(makeChamferBoxGeo(0.10, 0.78, 0.98, { bevel: 0.025 }), paintMat);
  rlDoor.position.set(-1.06, 0.40, -0.74); rlDoor.castShadow = true; car.add(rlDoor);
  const rrDoor = new THREE.Mesh(makeChamferBoxGeo(0.10, 0.78, 0.98, { bevel: 0.025 }), paintMat);
  rrDoor.position.set(1.06, 0.40, -0.74); rrDoor.castShadow = true; car.add(rrDoor);

  // Tempered Rear-Left Window (vanishes when struck at tShatter!)
  const temperedWin = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.66, 0.84), glassMat.clone());
  temperedWin.position.set(-1.04, 1.12, -0.72);
  car.add(temperedWin);
  const rrWin = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.66, 0.84), glassMat);
  rrWin.position.set(1.04, 1.12, -0.72); car.add(rrWin);

  // ---- Front LAMINATED Windshield (stays intact with spiderweb crack shader!) ----
  const lam = makeLaminatedWindshieldMat(rainTex);
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.78), lam.mat);
  windshield.position.set(0, 1.12, 0.58);
  windshield.rotation.x = -0.39;
  windshield.userData.noOcclude = true;
  car.add(windshield);

  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.60, 0.68), glassMat);
  rearGlass.position.set(0, 1.12, -1.18); rearGlass.rotation.x = 0.25; rearGlass.userData.noOcclude = true;
  car.add(rearGlass);

  // ---- Interior Cabin: Sculpted Dashboard, Walnut Trim, Glowing Screen, Steering Wheel ----
  const dash = new THREE.Mesh(makeChamferBoxGeo(1.74, 0.42, 0.50, { bevel: 0.045, segs: 3 }), leatherMat);
  dash.position.set(0, 0.64, 0.60); dash.castShadow = true; dash.receiveShadow = true;
  car.add(dash);

  const dashInlay = new THREE.Mesh(makeChamferBoxGeo(1.66, 0.075, 0.06, { bevel: 0.012 }), walnutMat);
  dashInlay.position.set(0, 0.68, 0.35);
  car.add(dashInlay);

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.14), dashScreenMat);
  screen.position.set(-0.44, 0.78, 0.34); screen.rotation.x = -0.14;
  car.add(screen);

  // Center console with walnut lid
  const consoleBox = new THREE.Mesh(makeChamferBoxGeo(0.28, 0.36, 1.05, { bevel: 0.03 }), leatherMat);
  consoleBox.position.set(0, 0.24, -0.02); car.add(consoleBox);
  const consoleTop = new THREE.Mesh(makeChamferBoxGeo(0.24, 0.03, 0.62, { bevel: 0.01 }), walnutMat);
  consoleTop.position.set(0, 0.43, 0.08); car.add(consoleTop);

  // Steering Wheel (left side driver!)
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(-0.44, 0.80, 0.26);
  wheelGroup.rotation.x = -0.35;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.022, 12, 32), leatherMat);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.04, 18), trimBlack);
  hub.rotation.x = Math.PI / 2;
  const spokeL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.028, 0.02), chrome); spokeL.position.x = -0.09;
  const spokeR = spokeL.clone(); spokeR.position.x = 0.09;
  const spokeD = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.15, 0.02), chrome); spokeD.position.y = -0.09;
  wheelGroup.add(rim, hub, spokeL, spokeR, spokeD);
  car.add(wheelGroup);

  // ---- Bucket Seats (Driver + Passenger — sculpted cleanly BEHIND seated host for zero clipping!) ----
  function makeSeat(sx) {
    const sg = new THREE.Group(); sg.position.set(sx, 0, -0.28);
    const cushion = new THREE.Mesh(makeChamferBoxGeo(0.50, 0.14, 0.50, { bevel: 0.04, segs: 3 }), leatherMat);
    cushion.position.set(0, 0.22, 0.08); cushion.castShadow = true; cushion.receiveShadow = true;
    const back = new THREE.Mesh(makeChamferBoxGeo(0.48, 0.64, 0.12, { bevel: 0.035, segs: 3 }), leatherMat);
    back.position.set(0, 0.62, -0.26); back.rotation.x = -0.18; back.castShadow = true;
    const headrest = new THREE.Mesh(makeChamferBoxGeo(0.24, 0.18, 0.10, { bevel: 0.03 }), leatherMat);
    headrest.position.set(0, 1.06, -0.34);
    const prongL = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.18, 10), chrome); prongL.position.set(-0.06, 0.94, -0.32);
    const prongR = prongL.clone(); prongR.position.x = 0.06;
    sg.add(cushion, back, headrest, prongL, prongR);
    return sg;
  }
  car.add(makeSeat(-0.44), makeSeat(0.44));

  // ---- Seatbelt Strap (diagonal cleanly ACROSS chest — BELOW chin!) ----
  const beltMat = new THREE.MeshStandardMaterial({ color: '#2b3038', roughness: 0.85 });
  const seatbelt = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.56, 0.008), beltMat);
  seatbelt.position.set(-0.44, 0.72, 0.02);
  seatbelt.rotation.z = -0.78;
  car.add(seatbelt);

  // ---- Floating Coffee Cup Prop (tumbles across rising turquoise cabin water!) ----
  const cup = new THREE.Group();
  const cupBody = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.034, 0.13, 18), new THREE.MeshStandardMaterial({ color: '#f2f0ec', roughness: 0.72 }));
  const cupSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.039, 0.055, 18), new THREE.MeshStandardMaterial({ color: '#9c7853', roughness: 0.90 }));
  const cupLid = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.022, 18), new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.35 }));
  cupLid.position.y = 0.072;
  cup.add(cupBody, cupSleeve, cupLid);
  cup.userData.motionBlurScale = 1.5;
  car.add(cup);

  // ---- Bright Safety-Orange Escape Spring-Punch Tool ----
  const punchTool = new THREE.Group();
  const pBody = new THREE.Mesh(makeChamferBoxGeo(0.04, 0.04, 0.18, { bevel: 0.01 }), new THREE.MeshStandardMaterial({ color: '#ff5d22', roughness: 0.32 }));
  const pTip = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 12), chrome);
  pTip.rotation.x = Math.PI / 2; pTip.position.z = 0.11;
  punchTool.add(pBody, pTip);
  punchTool.visible = false;
  punchTool.userData.motionBlurScale = 1.65;
  car.add(punchTool);

  // ---- GPU-Instanced SHATTERING TEMPERED GLASS PEBBLE SHARDS (180+ exploding cubes!) ----
  const shardCount = 190;
  const rnd = mulberry(901);
  const shardGeo = new THREE.BoxGeometry(0.030, 0.030, 0.010);
  const shardMat = new THREE.MeshPhysicalMaterial({
    color: '#dff6ff', roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.85, clearcoat: 1.0,
  });
  const shardMesh = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
  shardMesh.visible = false;
  shardMesh.userData.motionBlurScale = 1.9;
  // Keep noOcclude false so vfx9 per-object motion blur streaks EVERY flying glass pebble!
  shardMesh.userData.noOcclude = false;
  const shardData = [];
  for (let i = 0; i < shardCount; i++) {
    shardData.push({
      p0: new THREE.Vector3(-0.90, 0.84 + rnd() * 0.48, -1.12 + rnd() * 0.78),
      v: new THREE.Vector3(-(0.8 + rnd() * 2.8) * (rnd() > 0.3 ? 1 : -0.35), 0.3 + rnd() * 1.4, (rnd() - 0.5) * 2.0),
      rot: new THREE.Vector3((rnd() - 0.5) * 14, (rnd() - 0.5) * 14, (rnd() - 0.5) * 14),
      sc: 0.6 + rnd() * 1.15,
    });
  }
  car.add(shardMesh);

  // ---- Extra Procedural Geometry & Set Dressing: Roof Rails, Taillights, Wipers, Alloy Rims & Swaying Mirror Charm ----
  const tailMat = new THREE.MeshStandardMaterial({ color: '#ff262e', emissive: '#ff1b24', emissiveIntensity: 2.1, roughness: 0.18 });
  for (const sx of [-0.66, 0.66]) {
    const tail = new THREE.Mesh(makeChamferBoxGeo(0.42, 0.14, 0.08, { bevel: 0.015 }), tailMat);
    tail.position.set(sx, 0.68, -2.08);
    const rail = new THREE.Mesh(makeChamferBoxGeo(0.055, 0.045, 1.85, { bevel: 0.01 }), chrome);
    rail.position.set(sx * 1.12, 1.56, -0.35);
    car.add(tail, rail);
  }
  const wiperL = new THREE.Mesh(makeChamferBoxGeo(0.48, 0.02, 0.02, { bevel: 0.004 }), trimBlack);
  wiperL.position.set(-0.34, 0.86, 0.72); wiperL.rotation.z = -0.14;
  const wiperR = new THREE.Mesh(makeChamferBoxGeo(0.48, 0.02, 0.02, { bevel: 0.004 }), trimBlack);
  wiperR.position.set(0.28, 0.86, 0.72); wiperR.rotation.z = -0.18;
  car.add(wiperL, wiperR);

  // 5-spoke metallic alloy wheels on all 4 hubs
  const spokeGeo = makeChamferBoxGeo(0.032, 0.24, 0.055, { bevel: 0.006 });
  for (const wx of [-0.88, 0.88]) {
    for (const wz of [-1.25, 1.25]) {
      for (let sp = 0; sp < 5; sp++) {
        const spoke = new THREE.Mesh(spokeGeo, chrome);
        spoke.position.set(wx > 0 ? wx + 0.11 : wx - 0.11, 0.34, wz);
        spoke.rotation.x = (sp / 5) * Math.PI * 2;
        spoke.rotation.y = Math.PI / 2;
        car.add(spoke);
      }
    }
  }

  // Rear-view mirror dangling pendant reacting physically to plunge/rock/sink!
  const charmPivot = new THREE.Group();
  charmPivot.position.set(0, 1.38, 0.42);
  const charmCord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 6), trimBlack);
  charmCord.position.y = -0.07;
  const charmTag = new THREE.Mesh(makeChamferBoxGeo(0.042, 0.055, 0.012, { bevel: 0.004 }), walnutMat);
  charmTag.position.y = -0.15;
  charmPivot.add(charmCord, charmTag);
  car.add(charmPivot);
  punchTool.userData.motionBlurScale = 1.85;

  // ---- Dynamic Rising Interior Cabin Water Plane ----
  const cabinWaterUniforms = { uTime: { value: 0 } };
  const cabinWaterMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: cabinWaterUniforms,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main(){
        vUv = uv;
        vec3 p = position;
        p.z += sin(p.x * 8.0 + uTime * 4.5) * 0.022 + cos(p.y * 7.0 - uTime * 3.8) * 0.018;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main(){
        float foam = smoothstep(0.75, 1.0, abs(sin(vUv.x * 16.0 + uTime * 3.2) * cos(vUv.y * 12.0 - uTime * 2.5)));
        vec3 col = mix(vec3(0.08, 0.44, 0.56), vec3(0.78, 0.96, 1.0), foam * 0.55);
        gl_FragColor = vec4(col, 0.56);
      }
    `,
  });
  const cabinWater = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 2.24, 24, 24), cabinWaterMat);
  cabinWater.rotation.x = -Math.PI / 2;
  cabinWater.position.set(0, 0.04, -0.18);
  cabinWater.userData.noOcclude = true;
  car.add(cabinWater);

  const _dm = new THREE.Object3D();

  /** Update interactive car physics strictly from `t` and beat timings `T` */
  function update(t, T) {
    cabinWaterUniforms.uTime.value = t * 1.45;

    // 1. REAL BRIDGE DRIVE (0.0 -> 0.38s) -> GUARDRAIL SMASH -> AIRBORNE LAUNCH -> RIVER SLAM (0.88s)!
    const splashT = 0.88;
    const sinkU = smooth(clamp((t - splashT) / (T.surface - splashT), 0, 1));
    if (t < 0.38) {
      // Speeding across yellow-lined bridge deck toward guardrail!
      const u = clamp(t / 0.38, 0, 1);
      car.position.set(0, 4.08, lerp(11.4, 6.2, u));
      car.rotation.set(0.02, Math.PI, -0.05 * Math.sin(u * Math.PI));
    } else if (t < splashT) {
      // Airborne tumbling nose-first off broken bridge cliff into the river below!
      const u = clamp((t - 0.38) / (splashT - 0.38), 0, 1);
      car.position.set(0, lerp(4.08, 0.32, u * u), lerp(6.2, 0.1, u));
      car.rotation.set(lerp(0.05, -0.62, u), Math.PI, lerp(-0.04, 0.12, u));
    } else {
      // Slam bounce -> smooth 180° nose-first settle under water!
      const dt = t - splashT;
      const turnU = smooth(clamp(dt / 0.85, 0, 1));
      const bounce = Math.exp(-dt * 2.2) * Math.sin(dt * 8.0) * 0.42;
      const rock = Math.exp(-dt * 1.5) * Math.sin(dt * 6.2) * 0.14;
      car.position.set(0, lerp(0.56, -2.95, Math.pow(sinkU, 1.18)) + bounce, lerp(0.1, 0.0, turnU));
      car.rotation.set(lerp(0.32, 0.62, sinkU) + Math.sin(t * 2.8) * 0.04 + rock, lerp(Math.PI, 0.0, turnU), Math.sin(t * 1.9) * 0.055 + Math.exp(-dt * 1.9) * Math.cos(dt * 7.2) * 0.11);
    }

    // 2. Cabin water floods rapidly upward past knees -> chest with churning wave wobble!
    const fillU = smooth(clamp((t - 1.1) / 29.0, 0, 1));
    const waterY = lerp(0.04, 1.24, fillU) + Math.sin(t * 4.5) * 0.032 * smooth(clamp(t / 2.0, 0, 1));
    cabinWater.position.y = waterY;
    cabinWater.rotation.x = -Math.PI / 2 + Math.sin(t * 3.1) * 0.04;
    cabinWater.rotation.y = Math.cos(t * 2.6) * 0.035;

    // 3. Coffee cup bobs cleanly on far PASSENGER side (never photobombs camera!)
    if (waterY > 0.25) {
      cup.visible = true;
      cup.scale.setScalar(0.58);
      cup.position.set(
        lerp(0.62, 0.54, smooth(clamp((t - 7.0) / 14.0, 0, 1))) + Math.sin(t * 3.4) * 0.06,
        Math.min(waterY + 0.02, 0.92),
        lerp(-0.28, -0.45, smooth(clamp((t - 7.0) / 14.0, 0, 1))) + Math.cos(t * 2.8) * 0.06,
      );
      cup.rotation.set(Math.sin(t * 4.2) * 0.72 + 0.75, t * 1.4, Math.cos(t * 3.1) * 0.55);
    } else {
      cup.scale.setScalar(0.58);
      cup.position.set(0.54, 0.46, 0.14);
      cup.rotation.set(0, 0, 0);
    }

    // 4. Driver door shudders HARD on 3 rhythmic yank pulls (4.4s, 5.1s, 5.9s) — NEVER opens!
    if (t >= T.grabDoor && t < T.pinDoor) {
      const p1 = Math.exp(-Math.pow((t - 4.42) / 0.12, 2));
      const p2 = Math.exp(-Math.pow((t - 5.05) / 0.12, 2));
      const p3 = Math.exp(-Math.pow((t - 5.88) / 0.14, 2));
      driverDoorGroup.rotation.y = (p1 + p2 + p3 * 1.25) * 0.042 + Math.abs(Math.sin(t * 28.0)) * 0.012 * (p1 + p2 + p3);
    } else {
      driverDoorGroup.rotation.y = 0;
    }

    // 5. Seatbelt unbuckles & snaps upward at T.seatbelt + 0.9s!
    if (t >= T.seatbelt + 0.85) {
      const rp = smooth(clamp((t - (T.seatbelt + 0.85)) / 0.34, 0, 1));
      seatbelt.position.set(-0.44 - rp * 0.44, 0.72 + rp * 0.34, 0.02 - rp * 0.18);
      seatbelt.scale.y = Math.max(0.08, 1 - rp * 0.82);
    } else {
      seatbelt.position.set(-0.44, 0.72, 0.02);
      seatbelt.scale.y = 1.0;
    }

    // 6. Motorized driver window rolls HALFWAY down at 16.9s -> FREEZES dead at powerDie!
    const winP = smooth(clamp((t - (T.seatbelt + 2.55)) / 1.9, 0, 1));
    driverWindow.position.y = lerp(0.72, 0.34, winP);

    // 7. Electronics strobe-flicker 3x and die dark at T.powerDie!
    let alive = 1.0;
    if (t >= T.powerDie && t < T.powerDie + 2.90) {
      const u = t - T.powerDie;
      alive = 0.75 + 0.25 * Math.sin(u * 14.0);
      if (u > 1.8 && u < 1.92) alive = 0.08;
      if (u > 2.25 && u < 2.38) alive = 0.04;
      if (u > 2.60 && u < 2.74) alive = 0.12;
    } else if (t >= T.powerDie + 2.90) {
      alive = 0.0;
    }
    dashScreenMat.emissiveIntensity = 1.45 * alive;
    winSwitchMat.emissiveIntensity = 2.0 * alive;
    headLightMat.emissiveIntensity = 3.4 * (t < T.powerDie + 3.2 ? 1.0 : 0.12);

    // 8. Laminated front windshield spiderweb cracks RACE outward at 27.35s!
    lam.uniforms.uCrack.value = smooth(clamp((t - 27.28) / 0.34, 0, 1));

    // 9. Tempered rear-left side window SHATTERS into 180+ shimmering pebbles at T.shatter!
    if (t < T.shatter) {
      temperedWin.visible = true;
      shardMesh.visible = false;
    } else {
      temperedWin.visible = false;
      shardMesh.visible = true;
      const dt = t - T.shatter;
      for (let i = 0; i < shardCount; i++) {
        const s = shardData[i];
        const drag = 1 - Math.exp(-dt * 1.9);
        const px = s.p0.x + s.v.x * drag * 0.92;
        const py = s.p0.y + s.v.y * drag * 0.72 - 0.5 * 2.4 * dt * dt * 0.22;
        const pz = s.p0.z + s.v.z * drag * 0.92;
        _dm.position.set(px, py, pz);
        _dm.rotation.set(s.rot.x * dt * 1.4, s.rot.y * dt * 1.4, s.rot.z * dt * 1.4);
        _dm.scale.setScalar(s.sc * Math.max(0.08, 1 - dt * 0.16));
        _dm.updateMatrix();
        shardMesh.setMatrixAt(i, _dm.matrix);
      }
      shardMesh.instanceMatrix.needsUpdate = true;
    }

    // 10. Escape punch tool visible during window-strike sequence + dangling charm physics
    punchTool.visible = t >= T.hitCorner - 0.1 && t < T.swimOut;
    charmPivot.rotation.z = -car.rotation.z * 1.6 + Math.sin(t * 5.4) * 0.24;
    charmPivot.rotation.x = -car.rotation.x * 0.75 + Math.cos(t * 4.2) * 0.14;
    const wiperSwing = t < T.powerDie + 2.6 ? Math.sin(t * 4.6) * 0.42 : 0.15;
    wiperL.rotation.z = -0.14 + wiperSwing;
    wiperR.rotation.z = -0.18 + wiperSwing;
  }

  return {
    group: car,
    punchTool,
    driverDoorGroup,
    winSwitchWorld: (out = new THREE.Vector3()) => winSwitch.getWorldPosition(out),
    doorHandleWorld: (out = new THREE.Vector3()) => dHandle.getWorldPosition(out),
    update,
  };
}
