// Ep 32 — Clean Zack D. Films-Craft Anatomy Assets + Rule 30 (Full 14-Pillar Stack):
//   - Procedural Geometry (dimpled gum blobs, thick-walled cutaway tubes, branching surface vessels)
//   - PBR Texturing (procedural normal/bump/roughness maps for rugae, striations, chewed gum pores)
//   - Subsurface Scattering (`makeSubsurfaceMat` dual-lobe SSS + forward translucency)
//   - Per-Object Motion Blur tags (`motionBlurScale: 1.45` on fast hero gum!)
//   - Clean BodyParts3D stomach.glb & intestines.glb loader (zero double-scaling!)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mulberry } from '../core.js';
import { makeSculptedBlobGeo, makeSubsurfaceMat } from '../vfx9.js';

/** Bright, clean Zack D. Films sky-blue gradient studio backdrop (NOT dark sci-fi void!) */
export function makeSkyStudioDome({ top = '#4aa6d6', mid = '#7ec9eb', bot = '#dff4fc', radius = 28 } = {}) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(top) },
      uMid: { value: new THREE.Color(mid) },
      uBot: { value: new THREE.Color(bot) },
    },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform vec3 uTop, uMid, uBot;
      varying vec3 vD;
      void main(){
        float h = clamp(vD.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = h < 0.52 ? mix(uBot, uMid, h / 0.52) : mix(uMid, uTop, (h - 0.52) / 0.48);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 20), mat);
  m.userData.noOcclude = true;
  m.userData.noMotionBlur = true;
  return m;
}

/** Procedural high-res PBR mucosal roughness + micro-bump canvas texture */
export function makeMucosalPBRTex({ seed = 41, striations = true, dark = '#6e1112', light = '#d8433e' } = {}) {
  const rnd = mulberry(seed);
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = dark; ctx.fillRect(0, 0, 512, 512);
  if (striations) {
    for (let y = 0; y < 512; y += 22) {
      const gr = ctx.createLinearGradient(0, y, 0, y + 22);
      gr.addColorStop(0, dark);
      gr.addColorStop(0.42, light);
      gr.addColorStop(0.65, '#f27870');
      gr.addColorStop(1, dark);
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 512; x += 24) ctx.lineTo(x, y + Math.sin(x * 0.038 + y * 0.09 + seed) * 4.5);
      ctx.lineTo(512, y + 22);
      ctx.lineTo(0, y + 22);
      ctx.closePath(); ctx.fill();
    }
  }
  // Organic capillary specks & pores
  for (let i = 0; i < 480; i++) {
    ctx.fillStyle = rnd() > 0.45 ? 'rgba(255,190,180,0.08)' : 'rgba(60,5,8,0.14)';
    ctx.beginPath(); ctx.arc(rnd() * 512, rnd() * 512, 2 + rnd() * 6, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural chewed-gum micro-dimple bump/roughness texture */
const _gumBumpTex = (() => {
  const rnd = mulberry(91);
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#909090'; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    const x = rnd() * 256, y = rnd() * 256, r = 4 + rnd() * 14;
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rnd() > 0.5 ? 'rgba(255,255,255,0.28)' : 'rgba(30,30,30,0.32)');
    gr.addColorStop(1, 'rgba(144,144,144,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
})();

/** Procedural branching crimson surface blood vessels (adds real anatomical micro-detail & set dressing!) */
export function makeSurfaceVessels(pointsList, { radius = 0.014, color = '#6e0d12' } = {}) {
  const g = new THREE.Group();
  const mat = makeSubsurfaceMat({ color, sssColor: '#d92828', thickness: 0.6, roughness: 0.20, clearcoat: 0.85 });
  for (const pts of pointsList) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, radius, 8, false), mat);
    m.userData.noOcclude = true;
    g.add(m);
  }
  return g;
}

/** Load BodyParts3D organ GLB safely (zero double-scaling!) */
export function loadOrganGLB(url, name, { targetSize = 2.0, matFactory } = {}) {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const holder = new THREE.Group();
  holder.name = name;
  let loaded = false;

  const ready = new Promise((resolve) => {
    loader.load(url, (gltf) => {
      gltf.scene.updateMatrixWorld(true);
      const raw = new THREE.Group();
      let count = 0;
      gltf.scene.traverse((obj) => {
        if (!obj.isMesh) return;
        const mat = matFactory ? matFactory(obj.name || '', count) : makeSubsurfaceMat({
          color: '#b82522', sssColor: '#ff4838', thickness: 0.72, wrap: 0.45, roughness: 0.24, clearcoat: 0.72,
        });
        const m = new THREE.Mesh(obj.geometry, mat);
        m.castShadow = true; m.receiveShadow = true;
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
      resolve(loaded);
    }, undefined, () => resolve(false));
  });

  return { group: holder, ready, isLoaded: () => loaded };
}

/** Tiny, realistic chewed off-white / cream-pink gum wad with SSS, PBR dimple bump & per-object motion blur! */
const _tinyGumA = makeSculptedBlobGeo({ radius: 0.085, widthSegs: 28, heightSegs: 20, squash: [1.18, 0.84, 0.96], amp: 0.014, seed: 11 });
const _tinyGumB = makeSculptedBlobGeo({ radius: 0.055, widthSegs: 20, heightSegs: 16, squash: [1.10, 0.90, 0.95], amp: 0.010, seed: 23 });
export function makeRealisticGum({ scale = 1.0, color = '#ece2d4', motionBlurScale = 1.45 } = {}) {
  const g = new THREE.Group();
  const mat = makeSubsurfaceMat({
    color,
    sssColor: '#ffd4c8',
    thickness: 0.45,
    wrap: 0.35,
    roughness: 0.26,
    clearcoat: 0.82,
    clearcoatRoughness: 0.12,
  });
  mat.bumpMap = _gumBumpTex;
  mat.bumpScale = 0.018;
  const a = new THREE.Mesh(_tinyGumA, mat);
  const b = new THREE.Mesh(_tinyGumB, mat); b.position.set(0.055, 0.018, 0.022);
  const c = new THREE.Mesh(_tinyGumB, mat); c.position.set(-0.048, -0.016, -0.018); c.scale.setScalar(0.88);
  for (const m of [a, b, c]) {
    m.castShadow = true; m.receiveShadow = true;
    m.userData.noOcclude = true;
    m.userData.motionBlurScale = motionBlurScale;
  }
  g.add(a, b, c);
  g.scale.setScalar(scale);
  return { group: g, mat };
}

/**
 * Clean thick-walled cutaway tube along ANY 3D CatmullRomCurve3 — ALWAYS opens cleanly toward +Z!
 */
export function makeCutawayTube(curve, {
  tubularSegments = 96,
  arcSegments = 28,
  innerRadius = 0.36,
  thickness = 0.075,
  openHalfAngle = 0.92,
  innerMat,
  outerMat,
  rimMat,
} = {}) {
  const outerRadius = innerRadius + thickness;
  const g = new THREE.Group();
  const frames = curve.computeFrenetFrames(tubularSegments, false);

  const centers = [];
  const rights = [];
  const ups = [];
  const worldZ = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    const p = curve.getPointAt(u);
    const T = frames.tangents[i].clone().normalize();
    const U = new THREE.Vector3().crossVectors(worldZ, T).normalize();
    if (U.lengthSq() < 0.001) U.set(0, 1, 0);
    const Z = new THREE.Vector3().crossVectors(T, U).normalize();
    if (Z.z < 0) { Z.negate(); U.negate(); }
    centers.push(p);
    ups.push(U);
    rights.push(Z);
  }

  const phiStart = openHalfAngle;
  const phiEnd = Math.PI * 2 - openHalfAngle;

  function buildSurface(r, flipWinding) {
    const verts = [];
    const uvs = [];
    const idx = [];
    const basePts = [];
    for (let i = 0; i <= tubularSegments; i++) {
      const u = i / tubularSegments;
      const c = centers[i], U = ups[i], Z = rights[i];
      for (let j = 0; j <= arcSegments; j++) {
        const v = j / arcSegments;
        const phi = phiStart + v * (phiEnd - phiStart);
        const dx = Math.cos(phi) * Z.x + Math.sin(phi) * U.x;
        const dy = Math.cos(phi) * Z.y + Math.sin(phi) * U.y;
        const dz = Math.cos(phi) * Z.z + Math.sin(phi) * U.z;
        verts.push(c.x + dx * r, c.y + dy * r, c.z + dz * r);
        uvs.push(u * 4.0, v);
        basePts.push({ u, cx: c.x, cy: c.y, cz: c.z, dx, dy, dz, r });
      }
    }
    const stride = arcSegments + 1;
    for (let i = 0; i < tubularSegments; i++) {
      for (let j = 0; j < arcSegments; j++) {
        const a = i * stride + j;
        const b = a + stride;
        const c = b + 1;
        const d = a + 1;
        if (flipWinding) idx.push(a, c, b, a, d, c);
        else idx.push(a, b, c, a, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return { geo, basePts };
  }

  function buildRimStrip(phi) {
    const verts = [];
    const uvs = [];
    const idx = [];
    const basePts = [];
    for (let i = 0; i <= tubularSegments; i++) {
      const u = i / tubularSegments;
      const c = centers[i], U = ups[i], Z = rights[i];
      const dx = Math.cos(phi) * Z.x + Math.sin(phi) * U.x;
      const dy = Math.cos(phi) * Z.y + Math.sin(phi) * U.y;
      const dz = Math.cos(phi) * Z.z + Math.sin(phi) * U.z;
      verts.push(c.x + dx * innerRadius, c.y + dy * innerRadius, c.z + dz * innerRadius);
      basePts.push({ u, cx: c.x, cy: c.y, cz: c.z, dx, dy, dz, r: innerRadius });
      uvs.push(u * 4.0, 0);
      verts.push(c.x + dx * outerRadius, c.y + dy * outerRadius, c.z + dz * outerRadius);
      basePts.push({ u, cx: c.x, cy: c.y, cz: c.z, dx, dy, dz, r: outerRadius });
      uvs.push(u * 4.0, 1);
    }
    for (let i = 0; i < tubularSegments; i++) {
      const a = i * 2, b = a + 2, c = b + 1, d = a + 1;
      idx.push(a, b, c, a, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return { geo, basePts };
  }

  const inner = buildSurface(innerRadius, true);
  const outer = buildSurface(outerRadius, false);
  const rimA = buildRimStrip(phiStart);
  const rimB = buildRimStrip(phiEnd);

  const iMesh = new THREE.Mesh(inner.geo, innerMat);
  const oMesh = new THREE.Mesh(outer.geo, outerMat);
  const rAMesh = new THREE.Mesh(rimA.geo, rimMat);
  const rBMesh = new THREE.Mesh(rimB.geo, rimMat);
  for (const m of [iMesh, oMesh, rAMesh, rBMesh]) {
    m.castShadow = true; m.receiveShadow = true;
  }
  g.add(oMesh, iMesh, rAMesh, rBMesh);

  const parts = [inner, outer, rimA, rimB];
  function applyScale(scaleFn) {
    for (const part of parts) {
      const attr = part.geo.attributes.position;
      for (let k = 0; k < part.basePts.length; k++) {
        const bp = part.basePts[k];
        const s = scaleFn(bp.u, bp.cx);
        const nr = bp.r * s;
        attr.setXYZ(k, bp.cx + bp.dx * nr, bp.cy + bp.dy * nr, bp.cz + bp.dz * nr);
      }
      attr.needsUpdate = true;
      part.geo.computeVertexNormals();
    }
  }

  return { group: g, applyScale, sampleCenter: (u) => curve.getPointAt(u) };
}

function normalizeShapeUVs(geo) {
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const dx = Math.max(0.001, bb.max.x - bb.min.x);
  const dy = Math.max(0.001, bb.max.y - bb.min.y);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - bb.min.x) / dx, (pos.getY(i) - bb.min.y) / dy);
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * SIGNATURE ZACK D. FILMS STOMACH CROSS-SECTION (sealed rugae cavity + golden acid + branching vessels!)
 */
export function makeStomachCutaway() {
  const g = new THREE.Group();
  g.name = 'zack_stomach_cutaway';

  const outer = new THREE.Shape();
  outer.moveTo(-0.36, 1.42);
  outer.lineTo(-0.36, 0.78);
  outer.bezierCurveTo(-0.96, 0.62, -1.14, -0.06, -0.88, -0.66);
  outer.bezierCurveTo(-0.62, -1.24, 0.24, -1.24, 0.74, -0.82);
  outer.bezierCurveTo(1.06, -0.54, 1.18, -0.18, 1.32, -0.12);
  outer.lineTo(1.32, 0.14);
  outer.bezierCurveTo(1.08, 0.12, 0.90, 0.04, 0.74, -0.08);
  outer.bezierCurveTo(0.46, -0.28, 0.06, -0.28, -0.06, 0.18);
  outer.bezierCurveTo(-0.14, 0.48, -0.08, 0.78, -0.06, 1.42);
  outer.closePath();

  const inner = new THREE.Path();
  inner.moveTo(-0.27, 1.40);
  inner.lineTo(-0.27, 0.74);
  inner.bezierCurveTo(-0.82, 0.56, -0.98, -0.04, -0.74, -0.58);
  inner.bezierCurveTo(-0.50, -1.08, 0.20, -1.08, 0.64, -0.72);
  inner.bezierCurveTo(0.92, -0.46, 1.04, -0.12, 1.30, -0.04);
  inner.lineTo(1.30, 0.07);
  inner.bezierCurveTo(1.02, 0.04, 0.82, -0.04, 0.64, -0.18);
  inner.bezierCurveTo(0.36, -0.40, -0.06, -0.40, -0.18, 0.12);
  inner.bezierCurveTo(-0.24, 0.44, -0.17, 0.78, -0.16, 1.40);
  inner.closePath();

  const wallShape = outer.clone();
  wallShape.holes.push(inner);

  const rimMat = makeSubsurfaceMat({ color: '#f2b8b2', sssColor: '#ff9088', thickness: 0.42, roughness: 0.32, clearcoat: 0.35 });
  const outerMat = makeSubsurfaceMat({ color: '#a81e1b', sssColor: '#ff4232', thickness: 0.80, wrap: 0.48, roughness: 0.20, clearcoat: 0.84 });

  const wallGeo = new THREE.ExtrudeGeometry(wallShape, {
    depth: 0.48, bevelEnabled: true, bevelThickness: 0.042, bevelSize: 0.025, bevelSegments: 5, curveSegments: 40,
  });
  wallGeo.translate(0, 0, -0.24);
  const wall = new THREE.Mesh(wallGeo, [rimMat, outerMat]);
  wall.castShadow = true; wall.receiveShadow = true;
  g.add(wall);

  const rugaeTex = makeMucosalPBRTex({ seed: 41, striations: true, dark: '#540909', light: '#c92e28' });
  const rugaeMat = new THREE.MeshPhysicalMaterial({
    map: rugaeTex, bumpMap: rugaeTex, bumpScale: 0.09,
    roughness: 0.16, clearcoat: 0.94, clearcoatRoughness: 0.07,
    emissive: 0x3b0505, emissiveIntensity: 0.20,
  });
  const backWall = new THREE.Mesh(normalizeShapeUVs(new THREE.ShapeGeometry(outer, 40)), rugaeMat);
  backWall.position.z = -0.22;
  g.add(backWall);

  const rearCap = new THREE.Mesh(new THREE.ShapeGeometry(outer, 36), outerMat);
  rearCap.position.z = -0.26;
  rearCap.rotation.y = Math.PI;
  rearCap.scale.x = -1;
  g.add(rearCap);

  // Set dressing: subtle branching blood vessels curving cleanly along OUTER crimson wall (behind pale-pink front bevel!)
  g.add(makeSurfaceVessels([
    [[-0.44, 0.72, -0.02], [-0.82, 0.44, -0.02], [-1.02, 0.02, -0.02], [-0.86, -0.58, -0.02]],
    [[-0.82, 0.44, -0.02], [-0.94, 0.22, -0.06], [-0.98, -0.08, -0.08]],
    [[0.48, -1.00, -0.02], [0.84, -0.70, -0.02], [1.10, -0.26, -0.02]],
  ], { radius: 0.014, color: '#6b0a0e' }));

  // Rich translucent GOLDEN-AMBER GASTRIC ACID POOL
  const acidShape = new THREE.Shape();
  acidShape.moveTo(-0.88, -0.26);
  acidShape.bezierCurveTo(-0.92, -0.68, -0.52, -1.08, 0.10, -1.08);
  acidShape.bezierCurveTo(0.54, -1.06, 0.88, -0.78, 1.00, -0.26);
  acidShape.lineTo(-0.88, -0.26);
  acidShape.closePath();

  const acidUniforms = { uTime: { value: 0 } };
  const acidMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: acidUniforms,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        if (uv.y > 0.88) p.y += sin(p.x * 7.5 + uTime * 4.2) * 0.028 + cos(p.x * 13.0 - uTime * 2.8) * 0.014;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec3 deep = vec3(0.76, 0.44, 0.06);
        vec3 mid  = vec3(0.95, 0.72, 0.14);
        vec3 top  = vec3(1.00, 0.88, 0.36);
        vec3 col = vUv.y < 0.65 ? mix(deep, mid, vUv.y / 0.65) : mix(mid, top, (vUv.y - 0.65) / 0.35);
        vec2 buv = vUv * vec2(15.0, 11.0);
        buv.y -= uTime * 1.6;
        vec2 id = floor(buv), gv = fract(buv) - 0.5;
        float r = hash(id);
        float d = length(gv);
        float b = smoothstep(0.18, 0.07, d) * step(0.74, r);
        col += vec3(1.0, 0.97, 0.76) * b * 0.72;
        col += vec3(1.0, 0.96, 0.78) * smoothstep(0.93, 1.0, vUv.y) * 0.45;
        gl_FragColor = vec4(col, 0.74);
      }
    `,
  });
  const acid = new THREE.Mesh(normalizeShapeUVs(new THREE.ShapeGeometry(acidShape, 36)), acidMat);
  acid.position.z = 0.05;
  acid.userData.noOcclude = true;
  g.add(acid);

  return { group: g, update(t) { acidUniforms.uTime.value = t; } };
}
