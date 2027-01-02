// Real Sculpted High-Poly Car (`ferrari.glb`, MIT) tinted sapphire-blue metallic clearcoat
// + real spinning wheels, steering wheel, headlights/taillights, laminated crack shader,
//   180+ motion-blurred shattering glass pebbles, & orange escape punch tool.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { clamp, smooth, lerp, mulberry } from '../core.js';

/** Procedural laminated-glass spiderweb crack shader placed over curved front windshield */
function makeCrackOverlay() {
  const uniforms = { uCrack: { value: 0.0 }, uHitUv: { value: new THREE.Vector2(0.32, 0.28) } };
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float uCrack;
      uniform vec2 uHitUv;
      varying vec2 vUv;
      void main() {
        if (uCrack <= 0.005) discard;
        vec2 d = vUv - uHitUv;
        float r = length(d);
        float ang = atan(d.y, d.x);
        float spokes = abs(sin(ang * 14.0 + r * 5.0 * sin(ang * 3.0)));
        float rings = abs(sin(r * 46.0 + sin(ang * 6.0) * 1.2));
        float line = (smoothstep(0.085, 0.0, spokes) * smoothstep(0.68, 0.03, r)
                    + smoothstep(0.11, 0.0, rings) * smoothstep(0.50, 0.02, r)) * uCrack;
        float core = smoothstep(0.08, 0.0, r) * uCrack;
        float a = clamp(line * 0.85 + core * 0.92, 0.0, 0.95);
        gl_FragColor = vec4(vec3(0.95, 0.99, 1.0), a);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.72), mat);
  mesh.position.set(0, 0.96, 0.42);
  mesh.rotation.x = -1.16;
  mesh.userData.noOcclude = true;
  mesh.userData.noMotionBlur = true;
  return { mesh, uniforms };
}

export async function makeRealCar() {
  const car = new THREE.Group();
  car.name = 'real_sinking_car';

  const draco = new DRACOLoader();
  draco.setDecoderPath('vendor/three/examples/jsm/libs/draco/gltf/');
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);

  const gltf = await loader.loadAsync('assets/models/ferrari.glb');
  const model = gltf.scene.children[0];
  model.rotation.y = Math.PI; // align nose toward +Z so forward cameras match world.js cleanly!
  // Slightly widen cockpit interior clearance so our MakeHuman HD host sits naturally inside!
  model.scale.set(1.06, 1.12, 1.06);

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x16528f,
    metalness: 0.78,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.25,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbeeff,
    metalness: 0.1,
    roughness: 0.05,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
  });
  const detailMat = new THREE.MeshStandardMaterial({ color: 0x20242b, metalness: 0.4, roughness: 0.52 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff222a, emissive: 0xff161f, emissiveIntensity: 2.2, roughness: 0.2 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xf4faff, emissive: 0xeaf6ff, emissiveIntensity: 2.8, roughness: 0.1 });

  const wheels = [];
  let steeringWheel = null;

  model.traverse((o) => {
    if (o.name === 'wheel_fl' || o.name === 'wheel_fr' || o.name === 'wheel_rl' || o.name === 'wheel_rr') wheels.push(o);
    if (o.name === 'steering_wheel') steeringWheel = o;
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    const n = (o.name || '').toLowerCase();
    const mn = (o.material?.name || '').toLowerCase();
    if (n.includes('body') || mn.includes('body')) {
      o.material = bodyMat;
    } else if (n.includes('glass') || mn.includes('glass_gray')) {
      o.material = glassMat;
    } else if (n.includes('lights_red') || mn.includes('taillight')) {
      o.material = tailMat;
    } else if (n === 'lights' || n === 'leds' || mn.includes('projector')) {
      o.material = headMat;
    } else if (mn.includes('interior') || mn.includes('leather')) {
      o.material = detailMat;
    }
  });
  car.add(model);

  // Subtle AO shadow pad underneath chassis on asphalt
  const aoTex = new THREE.TextureLoader().load('assets/models/ferrari_ao.png');
  const shadowPad = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 5.1),
    new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, opacity: 0.65, depthWrite: false, color: 0x000000 }),
  );
  shadowPad.rotation.x = -Math.PI / 2;
  shadowPad.position.y = 0.04;
  shadowPad.userData.noOcclude = true;
  car.add(shadowPad);

  // Laminated spiderweb crack overlay sitting right over curved front windshield
  const crack = makeCrackOverlay();
  car.add(crack.mesh);

  // Orange spring-loaded glass-breaker punch tool (real motion blur!)
  const punchTool = new THREE.Group();
  const ptBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.028, 0.19, 14),
    new THREE.MeshPhysicalMaterial({ color: '#ff6a1a', roughness: 0.28, clearcoat: 0.7 }),
  );
  ptBody.rotation.x = Math.PI / 2;
  const ptTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.015, 0.055, 12),
    new THREE.MeshStandardMaterial({ color: '#e6ebf0', metalness: 0.96, roughness: 0.12 }),
  );
  ptTip.rotation.x = Math.PI / 2; ptTip.position.z = 0.12;
  punchTool.add(ptBody, ptTip);
  punchTool.userData.motionBlurScale = 1.9;
  car.add(punchTool);

  // GPU-instanced 180 tempered glass pebbles exploding cleanly from driver/rear side window!
  const shardCount = 190;
  const rnd = mulberry(774);
  const shardGeo = new THREE.BoxGeometry(0.042, 0.042, 0.014);
  const shardMat = new THREE.MeshPhysicalMaterial({
    color: '#dff6ff', roughness: 0.08, metalness: 0.12, transparent: true, opacity: 0.88, clearcoat: 1.0,
  });
  const shardMesh = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
  shardMesh.visible = false;
  shardMesh.userData.motionBlurScale = 2.0;
  shardMesh.userData.noOcclude = false;
  const shardData = [];
  for (let i = 0; i < shardCount; i++) {
    shardData.push({
      p0: new THREE.Vector3(-0.92, 0.78 + rnd() * 0.36, -0.35 + rnd() * 0.82),
      v: new THREE.Vector3(-(1.0 + rnd() * 3.0), 0.35 + rnd() * 1.4, (rnd() - 0.5) * 2.2),
      rot: new THREE.Vector3((rnd() - 0.5) * 16, (rnd() - 0.5) * 16, (rnd() - 0.5) * 16),
      sc: 0.65 + rnd() * 1.25,
    });
  }
  car.add(shardMesh);
  const _dm = new THREE.Object3D();

  // Dynamic headlight beams illuminating murky river water!
  const beamL = new THREE.SpotLight(0xdff4ff, 12.0, 14, 0.52, 0.65, 1.6);
  beamL.position.set(-0.68, 0.55, 2.05);
  beamL.target.position.set(-0.68, -0.8, 9.5);
  const beamR = beamL.clone();
  beamR.position.x = 0.68;
  beamR.target.position.set(0.68, -0.8, 9.5);
  car.add(beamL, beamL.target, beamR, beamR.target);

  // Subtle soft cabin dome fill so host's face & hands NEVER crush into pure black!
  const cabinFill = new THREE.PointLight(0xceeaff, 2.2, 4.2, 1.5);
  cabinFill.position.set(0.1, 1.15, 0.25);
  car.add(cabinFill);

  function update(t, T) {
    const splashT = 0.96;
    const sinkU = smooth(clamp((t - splashT) / (T.surface - splashT), 0, 1));

    // 1. Real bridge drive (0.0 -> 0.42s) -> guardrail smash -> airborne arc -> river slam (0.96s) -> nose-first sink!
    if (t < 0.42) {
      const u = clamp(t / 0.42, 0, 1);
      car.position.set(0, 4.08, lerp(12.2, 6.2, u));
      car.rotation.set(0.01, Math.PI, -0.04 * Math.sin(u * Math.PI));
      shadowPad.visible = true;
      for (const w of wheels) w.rotation.x = -t * 24.0;
    } else if (t < splashT) {
      const u = clamp((t - 0.42) / (splashT - 0.42), 0, 1);
      car.position.set(0, lerp(4.08, 0.28, u * u), lerp(6.2, 0.1, u));
      car.rotation.set(lerp(0.04, -0.58, u), Math.PI, lerp(-0.04, 0.10, u));
      shadowPad.visible = false;
      for (const w of wheels) w.rotation.x = -t * 24.0;
    } else {
      const dt = t - splashT;
      const turnU = smooth(clamp(dt / 0.95, 0, 1));
      const bounce = Math.exp(-dt * 2.1) * Math.sin(dt * 7.6) * 0.36;
      const rock = Math.exp(-dt * 1.4) * Math.sin(dt * 5.8) * 0.11;
      car.position.set(0, lerp(0.45, -2.85, Math.pow(sinkU, 1.15)) + bounce, lerp(0.1, 0.0, turnU));
      car.rotation.set(lerp(0.28, 0.56, sinkU) + Math.sin(t * 2.4) * 0.035 + rock, lerp(Math.PI, 0.0, turnU), Math.sin(t * 1.6) * 0.045);
      shadowPad.visible = false;
      for (const w of wheels) w.rotation.x = -splashT * 24.0;
    }

    // 2. Steering wheel twitches frantically on crash
    if (steeringWheel) {
      steeringWheel.rotation.z = t < T.powerDie ? Math.sin(t * 5.2) * 0.28 : 0.12;
    }

    // 3. Strobe electrical flicker -> die dark at powerDie!
    let alive = 1.0;
    if (t >= T.powerDie && t < T.powerDie + 2.90) {
      const u = t - T.powerDie;
      alive = 0.78 + 0.22 * Math.sin(u * 14.0);
      if ((u > 1.8 && u < 1.94) || (u > 2.25 && u < 2.40) || (u > 2.60 && u < 2.75)) alive = 0.06;
    } else if (t >= T.powerDie + 2.90) {
      alive = 0.0;
    }
    headMat.emissiveIntensity = 2.8 * (t < T.powerDie + 3.2 ? alive : 0.08);
    tailMat.emissiveIntensity = 2.2 * (t < T.powerDie + 3.2 ? alive : 0.10);
    beamL.intensity = 12.0 * (t < T.powerDie + 3.2 ? alive : 0.05);
    beamR.intensity = beamL.intensity;
    cabinFill.intensity = 2.2 * (0.45 + 0.55 * alive); // keeps hero face readable even after dash dies!

    // 4. Laminated windshield spiderweb cracks bloom right on impact at 27.35s!
    crack.uniforms.uCrack.value = smooth(clamp((t - 27.28) / 0.35, 0, 1));

    // 5. Tempered glass EXPLODES at T.shatter!
    if (t < T.shatter) {
      shardMesh.visible = false;
    } else {
      shardMesh.visible = true;
      const dt = t - T.shatter;
      for (let i = 0; i < shardCount; i++) {
        const s = shardData[i];
        const drag = 1 - Math.exp(-dt * 1.85);
        _dm.position.set(
          s.p0.x + s.v.x * drag * 0.95,
          s.p0.y + s.v.y * drag * 0.72 - 0.5 * 2.2 * dt * dt * 0.22,
          s.p0.z + s.v.z * drag * 0.95,
        );
        _dm.rotation.set(s.rot.x * dt * 1.3, s.rot.y * dt * 1.3, s.rot.z * dt * 1.3);
        _dm.scale.setScalar(s.sc * Math.max(0.10, 1 - dt * 0.15));
        _dm.updateMatrix();
        shardMesh.setMatrixAt(i, _dm.matrix);
      }
      shardMesh.instanceMatrix.needsUpdate = true;
    }

    punchTool.visible = t >= T.hitCorner - 0.1 && t < T.swimOut;
  }

  return {
    group: car,
    punchTool,
    bodyMat,
    glassMat,
    update,
  };
}
