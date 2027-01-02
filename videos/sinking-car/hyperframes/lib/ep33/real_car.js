// Real CLOSED-ROOF High-Poly Car (`car_concept.glb`, KhronosGroup CC0)
//   - Solid closed BodyRoofPanel, BodyDoorLWindow (slides down!), BodyDoorRWindow, BodyWindshield,
//     BodyWindowsRearSides, BodyRearwindow, BodyDoorLHandle01/02, real interior seats/dash/pedals/wheel.
//   - REAL ballistic parabolic bridge-launch physics (ZERO 180° underwater turntable yaw spin!).
//   - Low-glare crystal-clear glass so closed-cabin acting stays sharp from every angle.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, smooth, lerp, mulberry } from '../core.js';

function makeCrackOverlay() {
  const uniforms = { uCrack: { value: 0.0 }, uHitUv: { value: new THREE.Vector2(0.32, 0.28) } };
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float uCrack; uniform vec2 uHitUv; varying vec2 vUv;
      void main() {
        if (uCrack <= 0.005) discard;
        vec2 d = vUv - uHitUv;
        float r = length(d), ang = atan(d.y, d.x);
        float spokes = abs(sin(ang * 14.0 + r * 5.0 * sin(ang * 3.0)));
        float rings = abs(sin(r * 46.0 + sin(ang * 6.0) * 1.2));
        float line = (smoothstep(0.085, 0.0, spokes) * smoothstep(0.68, 0.03, r)
                    + smoothstep(0.11, 0.0, rings) * smoothstep(0.50, 0.02, r)) * uCrack;
        float core = smoothstep(0.08, 0.0, r) * uCrack;
        gl_FragColor = vec4(vec3(0.96, 0.99, 1.0), clamp(line * 0.88 + core * 0.95, 0.0, 0.95));
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.68), mat);
  mesh.position.set(0, 1.04, 0.62);
  mesh.rotation.x = -1.04;
  mesh.userData.noOcclude = true;
  mesh.userData.noMotionBlur = true;
  return { mesh, uniforms };
}

export async function makeRealCar() {
  const car = new THREE.Group();
  car.name = 'closed_sedan';

  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync('assets/models/car_concept.glb');
  const model = gltf.scene;

  // Normalize car_concept.glb cleanly to road plane y = 0, centered on X/Z
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const sz = box.getSize(new THREE.Vector3());
  const ctr = box.getCenter(new THREE.Vector3());
  const targetLen = 4.65;
  const maxHoriz = Math.max(sz.x, sz.z);
  const s = targetLen / Math.max(0.01, maxHoriz);
  model.scale.setScalar(s);
  model.position.set(-ctr.x * s, -box.min.y * s, -ctr.z * s);
  // If long axis is X, rotate 90° so car length runs along Z (+Z front, -Z rear)
  const pivot = new THREE.Group();
  pivot.add(model);
  if (sz.x > sz.z) pivot.rotation.y = Math.PI / 2;

  const bodyPaint = new THREE.MeshPhysicalMaterial({
    color: 0x12477f,
    metalness: 0.72,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.15,
  });
  // Low-glare crystal-clear automotive glass so driver's face & hands ALWAYS read sharply!
  const clearGlass = new THREE.MeshPhysicalMaterial({
    color: 0xbce6ff,
    metalness: 0.04,
    roughness: 0.05,
    transparent: true,
    opacity: 0.15,
    depthWrite: false,
    clearcoat: 0.25,
    envMapIntensity: 0.25,
    side: THREE.DoubleSide,
  });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xf4faff, emissive: 0xe6f5ff, emissiveIntensity: 3.0, roughness: 0.1 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff222a, emissive: 0xff161f, emissiveIntensity: 2.5, roughness: 0.18 });
  const darkTrim = new THREE.MeshStandardMaterial({ color: 0x1b1f26, roughness: 0.62, metalness: 0.18 });

  let driverWindow = null;
  let rearSideWindow = null;
  let driverHandle = null;
  const driverWinBaseY = { v: 0 };

  pivot.traverse((o) => {
    const n = (o.name || '').toLowerCase();
    if (n === 'bodydoorlwindow') { driverWindow = o; driverWinBaseY.v = o.position.y; }
    if (n === 'bodywindowsrearsides') rearSideWindow = o;
    if (n === 'bodydoorlhandle01') driverHandle = o;
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    o.userData.motionBlurScale = 1.6;
    const mn = (o.material?.name || '').toLowerCase();
    if (mn.includes('paint 1') || mn.includes('paint 2') || n.includes('bodyroofpanel') || n.includes('bodydoorlcolor') || n.includes('bodydoorrcolor')) {
      o.material = bodyPaint;
    } else if (mn.includes('glass') || n.includes('window') || n.includes('windshield')) {
      if (!n.includes('gasket') && !n.includes('wiper')) {
        o.material = clearGlass;
        o.userData.noMotionBlur = true;
      }
    } else if (mn.includes('headlight') || n.includes('headlight')) {
      o.material = headMat;
    } else if (mn.includes('brakelight') || mn.includes('taillight') || n.includes('taillight')) {
      o.material = tailMat;
    } else if (mn.includes('interior')) {
      o.material = darkTrim;
    }
  });
  car.add(pivot);

  // Subtle curved laminated windshield crack overlay
  const crack = makeCrackOverlay();
  car.add(crack.mesh);

  // Orange spring-loaded glass-breaker punch tool
  const punchTool = new THREE.Group();
  const ptBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.029, 0.20, 14),
    new THREE.MeshPhysicalMaterial({ color: '#ff6a1a', roughness: 0.26, clearcoat: 0.7 }),
  );
  ptBody.rotation.x = Math.PI / 2;
  const ptTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.016, 0.06, 12),
    new THREE.MeshStandardMaterial({ color: '#e6ebf0', metalness: 0.96, roughness: 0.12 }),
  );
  ptTip.rotation.x = Math.PI / 2; ptTip.position.z = 0.12;
  punchTool.add(ptBody, ptTip);
  punchTool.userData.motionBlurScale = 2.0;
  car.add(punchTool);

  // 190 GPU-instanced tempered glass pebbles exploding cleanly out the rear-side window!
  const shardCount = 190;
  const rnd = mulberry(774);
  const shardGeo = new THREE.BoxGeometry(0.044, 0.044, 0.014);
  const shardMat = new THREE.MeshPhysicalMaterial({
    color: '#dff6ff', roughness: 0.08, metalness: 0.12, transparent: true, opacity: 0.90, clearcoat: 1.0,
  });
  const shardMesh = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
  shardMesh.visible = false;
  shardMesh.userData.motionBlurScale = 2.4;
  shardMesh.userData.noOcclude = false;
  const shardData = [];
  for (let i = 0; i < shardCount; i++) {
    shardData.push({
      p0: new THREE.Vector3(-0.92, 0.92 + rnd() * 0.34, -0.58 + rnd() * 0.72),
      v: new THREE.Vector3(-(1.2 + rnd() * 3.4), 0.35 + rnd() * 1.4, (rnd() - 0.5) * 2.4),
      rot: new THREE.Vector3((rnd() - 0.5) * 18, (rnd() - 0.5) * 18, (rnd() - 0.5) * 18),
      sc: 0.65 + rnd() * 1.25,
    });
  }
  car.add(shardMesh);
  const _dm = new THREE.Object3D();

  // Headlight beams cutting into dark emerald water + clean soft cabin fill!
  const beamL = new THREE.SpotLight(0xe0f5ff, 14.0, 16, 0.52, 0.65, 1.5);
  beamL.position.set(-0.68, 0.58, 2.2);
  beamL.target.position.set(-0.68, -0.9, 10.0);
  const beamR = beamL.clone();
  beamR.position.x = 0.68;
  beamR.target.position.set(0.68, -0.9, 10.0);
  const cabinFill = new THREE.PointLight(0xd8eeff, 3.4, 4.5, 1.4);
  cabinFill.position.set(0.05, 1.18, 0.22);
  car.add(beamL, beamL.target, beamR, beamR.target, cabinFill);

  // Car always drives STRAIGHT along -Z off the bridge (rotation.y = Math.PI CONSTANT — ZERO magical yaw spin!)
  function update(t, T) {
    const railT = 0.62;
    const splashT = 1.52;

    if (t < railT) {
      // High-speed highway approach on wet asphalt bridge deck (14.5 m/s)
      const u = clamp(t / railT, 0, 1);
      car.position.set(lerp(-0.18, 0.0, u), 4.08, lerp(15.2, 6.2, u));
      car.rotation.set(0.0, Math.PI, lerp(-0.04, 0.02, Math.sin(u * Math.PI)));
    } else if (t < splashT) {
      // REAL BALLISTIC PARABOLIC FLIGHT (z = z0 - v0*dt, y = y0 + vy0*dt - 0.5*g*dt^2, nose-heavy pitch!)
      const dt = t - railT;
      const u = clamp(dt / (splashT - railT), 0, 1);
      const z = 6.2 - 7.8 * dt;
      const y = 4.08 + 0.45 * dt - 4.905 * dt * dt;
      car.position.set(0.08 * dt, y, z);
      car.rotation.set(-0.04 - 0.58 * Math.pow(u, 1.2), Math.PI, 0.06 * u);
    } else {
      // REAL FLUID ENTRY: hydrodynamic drag glides straight forward along -Z, bounces gently, nose sinks slowly!
      const dt = t - splashT;
      const sinkU = smooth(clamp(dt / (T.surface - splashT), 0, 1));
      const glideZ = -0.82 - 2.4 * (1 - Math.exp(-dt * 1.15));
      const bounceY = Math.exp(-dt * 1.8) * Math.sin(dt * 5.8) * 0.34;
      const pitch = -0.44 * Math.exp(-dt * 1.1) + lerp(-0.14, -0.58, sinkU) + Math.sin(t * 2.1) * 0.028;
      car.position.set(0.07, lerp(0.42, -2.85, Math.pow(sinkU, 1.25)) + bounceY, glideZ);
      car.rotation.set(pitch, Math.PI, Math.sin(t * 1.5) * 0.038);
    }

    // Driver window glides smoothly HALFWAY down when switch is hit!
    if (driverWindow) {
      const wp = smooth(clamp((t - 16.9) / 1.9, 0, 1));
      driverWindow.position.y = driverWinBaseY.v - wp * 0.28;
    }

    // Electrical flicker -> power dead at T.powerDie!
    let alive = 1.0;
    if (t >= T.powerDie && t < T.powerDie + 2.90) {
      const u = t - T.powerDie;
      alive = 0.78 + 0.22 * Math.sin(u * 14.0);
      if ((u > 1.8 && u < 1.94) || (u > 2.25 && u < 2.40) || (u > 2.60 && u < 2.75)) alive = 0.06;
    } else if (t >= T.powerDie + 2.90) {
      alive = 0.0;
    }
    headMat.emissiveIntensity = 3.0 * (t < T.powerDie + 3.2 ? alive : 0.12);
    tailMat.emissiveIntensity = 2.5 * (t < T.powerDie + 3.2 ? alive : 0.16);
    beamL.intensity = 14.0 * (t < T.powerDie + 3.2 ? alive : 0.05);
    beamR.intensity = beamL.intensity;
    cabinFill.intensity = 3.4 * (0.62 + 0.38 * alive);

    // Laminated windshield spiderweb cracks bloom on impact at 27.35s!
    crack.uniforms.uCrack.value = smooth(clamp((t - 27.28) / 0.35, 0, 1));

    // Tempered rear side glass SHATTERS into 190 motion-blurred pebbles at 33.26s!
    if (rearSideWindow) rearSideWindow.visible = t < T.shatter;
    if (t < T.shatter) {
      shardMesh.visible = false;
    } else {
      shardMesh.visible = true;
      const dt = t - T.shatter;
      for (let i = 0; i < shardCount; i++) {
        const sd = shardData[i];
        const drag = 1 - Math.exp(-dt * 1.85);
        _dm.position.set(
          sd.p0.x + sd.v.x * drag * 0.95,
          sd.p0.y + sd.v.y * drag * 0.72 - 0.5 * 2.2 * dt * dt * 0.22,
          sd.p0.z + sd.v.z * drag * 0.95,
        );
        _dm.rotation.set(sd.rot.x * dt * 1.3, sd.rot.y * dt * 1.3, sd.rot.z * dt * 1.3);
        _dm.scale.setScalar(sd.sc * Math.max(0.10, 1 - dt * 0.15));
        _dm.updateMatrix();
        shardMesh.setMatrixAt(i, _dm.matrix);
      }
      shardMesh.instanceMatrix.needsUpdate = true;
    }

    punchTool.visible = t >= T.hitCorner - 0.1 && t < T.swimOut;
  }

  return { group: car, punchTool, bodyPaint, clearGlass, driverHandle, update };
}
