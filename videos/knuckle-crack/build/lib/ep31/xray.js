// Ep 31 shader & real BodyParts3D anatomy loader (Rule 25 upgrade!)
// Uses BodyParts3D skeleton.glb (CC BY-SA 2.1 Japan, DBCLS / organui/skeleton-3d) with MeshoptDecoder.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

/** Clinical X-ray / MRI Fresnel + wrapped SSS GLSL shader with optional laser scan band */
export function makeXRayBoneMat({
  baseColor = 0x05283d,
  glowColor = 0x7ef7ff,
  fresnelPower = 2.2,
  sssStrength = 0.9,
  opacity = 0.92,
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uBase: { value: new THREE.Color(baseColor) },
      uGlow: { value: new THREE.Color(glowColor) },
      uFresnelPow: { value: fresnelPower },
      uSss: { value: sssStrength },
      uOpacity: { value: opacity },
      uScanY: { value: -99.0 },
      uScanColor: { value: new THREE.Color(0x3bffa0) },
      uLightPos: { value: new THREE.Vector3(1.5, 4.0, -3.5) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying vec3 vWorldPos;
      void main() {
        vNormalV = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying vec3 vWorldPos;
      uniform vec3 uBase;
      uniform vec3 uGlow;
      uniform float uFresnelPow;
      uniform float uSss;
      uniform float uOpacity;
      uniform float uScanY;
      uniform vec3 uScanColor;
      uniform vec3 uLightPos;
      void main() {
        vec3 n = normalize(vNormalV);
        vec3 v = normalize(vViewPos);
        float fr = pow(clamp(1.0 - abs(dot(v, n)), 0.0, 1.0), uFresnelPow);
        vec3 l = normalize(uLightPos - vWorldPos);
        float sss = pow(max(0.0, dot(-l, n) * 0.5 + 0.5), 2.0) * uSss;
        vec3 col = mix(uBase, uGlow, fr) + uGlow * (sss * 0.45);
        // subtle horizontal scanline shimmer
        float lines = 0.94 + 0.06 * sin(vWorldPos.y * 140.0);
        col *= lines;
        // emerald comparison scan band
        float scan = exp(-pow((vWorldPos.y - uScanY) * 14.0, 2.0));
        col += uScanColor * scan * 1.45;
        float a = clamp(uOpacity * (0.28 + fr * 0.78 + sss * 0.25 + scan * 0.35), 0.0, 0.98);
        gl_FragColor = vec4(col, a);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/** Realistic warm ivory cortical bone PBR material */
export function makeBonePBRMat({ color = 0xe8dfd0, roughness = 0.46, emissive = 0x000000, emissiveIntensity = 0.0 } = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness: 0.02,
    clearcoat: 0.14,
    clearcoatRoughness: 0.52,
    sheen: 0.18,
    sheenColor: new THREE.Color(0xfff3de),
    emissive,
    emissiveIntensity,
  });
}

/** Glossy blue-white hyaline cartilage capping synovial joint condyles */
export function makeCartilageMat() {
  return new THREE.MeshPhysicalMaterial({
    color: 0xdff2ff,
    roughness: 0.14,
    metalness: 0.0,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    transmission: 0.18,
    thickness: 0.4,
    ior: 1.42,
    emissive: 0x3b8fb8,
    emissiveIntensity: 0.14,
  });
}

/** Check if a BodyParts3D bone name belongs STRICTLY to the left or right HAND (no toes/foot!) */
function isHandBone(name, side) {
  const n = name.toLowerCase();
  if (!n.includes(side)) return false;
  if (n.includes('toe') || n.includes('foot') || n.includes('hallux') || n.includes('metatarsal') || n.includes('tarsal')) return false;
  if (n.includes('phalanx')) {
    return n.includes('thumb') || n.includes('finger');
  }
  return (
    n.includes('metacarpal') ||
    n.includes('scaphoid') ||
    n.includes('lunate') ||
    n.includes('triquetrum') ||
    n.includes('pisiform') ||
    n.includes('trapezium') ||
    n.includes('trapezoid') ||
    n.includes('capitate') ||
    n.includes('hamate')
  );
}

/** Build a normalized hand group centered at its metacarpal/wrist center, fingers pointing UP (+Y) */
function buildNormalizedHand(meshes, side, matFactory) {
  const raw = new THREE.Group();
  const cloned = [];
  for (const m of meshes) {
    // Use exact matrixWorld ONCE without double-applying m's transform or mutating quantized buffers!
    const c = new THREE.Mesh(m.geometry, matFactory(m.name));
    c.castShadow = true;
    c.receiveShadow = true;
    c.userData.boneName = m.name;
    m.updateWorldMatrix(true, false);
    c.matrixAutoUpdate = false;
    c.matrix.copy(m.matrixWorld);
    c.matrixWorldNeedsUpdate = true;
    raw.add(c);
    cloned.push(c);
  }
  raw.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(raw);
  const sz = box.getSize(new THREE.Vector3());
  const ctr = box.getCenter(new THREE.Vector3());
  const s = 0.96 / Math.max(sz.x, sz.y, sz.z, 0.001);
  // Flip around Z by 180 deg so fingers point UP (+Y) and dorsum/knuckles face +Z camera!
  const pivot = new THREE.Group();
  raw.position.set(-ctr.x, -ctr.y, -ctr.z);
  pivot.add(raw);
  pivot.scale.setScalar(s);
  pivot.rotation.z = Math.PI;
  pivot.rotation.y = side === 'left' ? -0.18 : 0.18;

  const wrap = new THREE.Group();
  wrap.name = `real_${side}_hand`;
  wrap.add(pivot);
  wrap.userData.meshes = cloned;
  return wrap;
}

/**
 * Load real BodyParts3D skeleton.glb and return factory functions to spawn
 * left/right anatomical hands in any material (solid ivory bone, amber/teal glow, or X-ray Fresnel!).
 */
export function loadBodyPartsHands(url = './assets/real3d/skeleton.glb') {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  let leftMeshes = [];
  let rightMeshes = [];
  let loaded = false;

  const ready = new Promise((resolve) => {
    loader.load(
      url,
      (gltf) => {
        gltf.scene.updateMatrixWorld(true);
        gltf.scene.traverse((obj) => {
          if (!obj.isMesh) return;
          const nm = obj.name || obj.parent?.name || '';
          if (isHandBone(nm, 'left')) leftMeshes.push(obj);
          else if (isHandBone(nm, 'right')) rightMeshes.push(obj);
        });
        loaded = leftMeshes.length > 0 && rightMeshes.length > 0;
        console.log(`[BodyParts3D] loaded skeleton.glb: leftHand=${leftMeshes.length} bones, rightHand=${rightMeshes.length} bones`);
        resolve(loaded);
      },
      undefined,
      (err) => {
        console.warn('[BodyParts3D] skeleton.glb load failed:', err);
        resolve(false);
      }
    );
  });

  function spawn(side, matFactory) {
    const list = side === 'left' ? leftMeshes : rightMeshes;
    if (list.length > 0) return buildNormalizedHand(list, side, matFactory);
    // Safety fallback only if GLB failed to load
    const g = new THREE.Group();
    const mat = matFactory('fallback');
    for (let i = -2; i <= 2; i++) {
      const len = i === -2 ? 0.5 : 0.72 - Math.abs(i) * 0.08;
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, len, 6, 10), mat);
      b.position.set(i * 0.13, len * 0.35, 0);
      g.add(b);
    }
    return g;
  }

  return { ready, spawn, isLoaded: () => loaded };
}
