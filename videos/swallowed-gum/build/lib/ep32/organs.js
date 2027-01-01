// Ep 32: Real BodyParts3D Stomach & Intestines Loader + Custom Acid & Peristalsis GLSL Shaders (Rule 25 + 26)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

/** Load a BodyParts3D organ GLB safely (matrixAutoUpdate=false preserves quantized buffers!) */
export function loadOrganGLB(url, name, { targetSize = 1.6, matFactory } = {}) {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const holder = new THREE.Group();
  holder.name = name;
  let loaded = false;

  const ready = new Promise((resolve) => {
    loader.load(
      url,
      (gltf) => {
        gltf.scene.updateMatrixWorld(true);
        const raw = new THREE.Group();
        let count = 0;
        gltf.scene.traverse((obj) => {
          if (!obj.isMesh) return;
          const mat = matFactory ? matFactory(obj.name || '', count) : new THREE.MeshPhysicalMaterial({
            color: 0xd96b75, roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.18,
          });
          const m = new THREE.Mesh(obj.geometry, mat);
          m.castShadow = true;
          m.receiveShadow = true;
          m.matrixAutoUpdate = false;
          m.matrix.copy(obj.matrixWorld);
          m.matrixWorldNeedsUpdate = true;
          raw.add(m);
          count++;
        });
        raw.updateMatrixWorld(true);
        const bx = new THREE.Box3().setFromObject(raw);
        const sz = bx.getSize(new THREE.Vector3());
        const ctr = bx.getCenter(new THREE.Vector3());
        const s = targetSize / Math.max(sz.x, sz.y, sz.z, 0.001);
        const pivot = new THREE.Group();
        raw.position.set(-ctr.x, -ctr.y, -ctr.z);
        pivot.add(raw);
        pivot.scale.setScalar(s);
        holder.add(pivot);
        loaded = count > 0;
        console.log(`[BodyParts3D] ${name}: loaded ${count} meshes, scale=${s.toFixed(3)}`);
        resolve(loaded);
      },
      undefined,
      (err) => {
        console.warn(`[BodyParts3D] ${name} load failed:`, err);
        resolve(false);
      }
    );
  });

  return { group: holder, ready, isLoaded: () => loaded };
}

/** Custom GLSL bubbling gastric acid surface shader (Rule 25 research!) */
export function makeAcidFluidMat() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0.0 },
      uDeep: { value: new THREE.Color('#27470a') },
      uBright: { value: new THREE.Color('#9ce835') },
      uBubble: { value: new THREE.Color('#e2ff8f') },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNorm;
      varying vec3 vView;
      void main() {
        vUv = uv;
        vec3 p = position;
        float w = sin(p.x * 6.5 + uTime * 3.1) * cos(p.z * 6.0 - uTime * 2.4) * 0.045;
        float b = sin(p.x * 16.0 - uTime * 5.2) * sin(p.z * 14.0 + uTime * 4.5) * 0.018;
        p.y += w + b;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vNorm = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uDeep, uBright, uBubble;
      varying vec2 vUv;
      varying vec3 vNorm;
      varying vec3 vView;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec2 uv = vUv * 5.0;
        float sw = 0.5 + 0.5 * sin(uv.x * 2.4 + uTime * 1.4 + cos(uv.y * 2.2 - uTime * 1.1));
        vec3 col = mix(uDeep, uBright, smoothstep(0.15, 0.9, sw));
        vec2 buv = vUv * 12.0;
        buv.y -= uTime * 1.2;
        vec2 gv = fract(buv) - 0.5;
        vec2 id = floor(buv);
        float r = hash(id);
        float d = length(gv);
        float ring = smoothstep(0.24, 0.19, d) - smoothstep(0.16, 0.11, d);
        col += uBubble * ring * step(0.62, r) * 1.35;
        float fr = pow(clamp(1.0 - abs(dot(vView, normalize(vNorm))), 0.0, 1.0), 2.5);
        col += uBubble * fr * 0.42;
        gl_FragColor = vec4(col, 0.88);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
  });
}

/** Smooth glossy chewed pink bubblegum wad */
export function makeGumWad({ scale = 1.0, shield = false } = {}) {
  const g = new THREE.Group();
  const gumMat = new THREE.MeshPhysicalMaterial({
    color: 0xff5fa2,
    roughness: 0.22,
    metalness: 0.0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
    sheen: 0.25,
    sheenColor: new THREE.Color(0xffb8d9),
  });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.18, 28, 22), gumMat);
  core.scale.set(1.22, 0.82, 0.96);
  const lobe1 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), gumMat);
  lobe1.position.set(0.13, 0.04, 0.05);
  const lobe2 = new THREE.Mesh(new THREE.SphereGeometry(0.10, 20, 16), gumMat);
  lobe2.position.set(-0.12, -0.04, -0.04);
  g.add(core, lobe1, lobe2);

  let shieldMesh = null;
  if (shield) {
    shieldMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 28, 22),
      new THREE.MeshBasicMaterial({ color: 0x56f0ff, transparent: true, opacity: 0.0, wireframe: false, side: THREE.DoubleSide, depthWrite: false })
    );
    shieldMesh.scale.set(1.2, 0.95, 1.05);
    g.add(shieldMesh);
  }
  g.scale.setScalar(scale);
  return { group: g, gumMat, shieldMesh };
}
