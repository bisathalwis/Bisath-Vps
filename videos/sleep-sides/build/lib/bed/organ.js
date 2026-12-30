// Clean dark-studio 3D cutaway of the J-shaped stomach, esophagus & lower esophageal sphincter (LES) valve.
// World-space gravity-leveled amber acid liquid moves strictly inside the curved stomach volume as the body rolls left/right.
import * as THREE from 'three';
import { v3, lerp, clamp, smooth } from '../core.js';

export function makeOrganSet() {
  const root = new THREE.Group();
  root.name = 'organ_set';

  // Rich deep slate-indigo studio backdrop dome
  const bg = new THREE.Mesh(
    new THREE.SphereGeometry(28, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color('#0a1220') },
        uMid: { value: new THREE.Color('#18273e') },
        uBot: { value: new THREE.Color('#080d16') },
      },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform vec3 uTop, uMid, uBot; varying vec3 vP;
        void main(){
          float h = vP.y;
          vec3 col = h > 0.0 ? mix(uMid, uTop, smoothstep(0.0, 0.75, h)) : mix(uMid, uBot, smoothstep(0.0, -0.7, h));
          float g = smoothstep(0.9, 0.05, length(vP.xy - vec2(0.0, 0.02)));
          col += vec3(0.05, 0.09, 0.16) * g;
          gl_FragColor = vec4(col, 1.0);
        }`,
    }),
  );
  bg.userData.noOcclude = true;
  root.add(bg);

  // Subtle floor grid ring for depth
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.18, 1.21, 64),
    new THREE.MeshBasicMaterial({ color: '#476a96', transparent: true, opacity: 0.25, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -1.25;
  ring.userData.noOcclude = true;
  root.add(ring);

  // Pivot slightly below center so the stomach always clears top captions
  const pivot = new THREE.Group();
  pivot.name = 'stomach_pivot';
  pivot.position.y = -0.10;
  root.add(pivot);

  // Wide, smooth J-curve centerline — ZERO self-intersection pinch folds!
  // Viewer's RIGHT (+X) is the person's anatomical LEFT (where the greater curve hangs).
  const pts = [
    v3(-0.18, 0.96, 0),   // esophagus top
    v3(-0.18, 0.44, 0),   // esophagus above LES valve
    v3(-0.16, 0.16, 0),   // LES / cardia entrance
    v3(0.18, 0.14, 0),    // fundus curve smoothly swinging to +X
    v3(0.46, -0.12, 0),   // wide outer body curve
    v3(0.32, -0.50, 0),   // lower body sweep
    v3(-0.08, -0.58, 0),  // bottom antrum trough
    v3(-0.42, -0.38, 0),  // pyloric curve rising back
    v3(-0.56, -0.10, 0),  // pylorus exit
  ];
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);

  const SEG_U = 128, SEG_V = 40;
  const geo = new THREE.BufferGeometry();
  const pos = [], nrm = [], uvs = [], idx = [];
  const frames = curve.computeFrenetFrames(SEG_U, false);
  const radAt = (u) => {
    if (u < 0.22) return 0.082;
    if (u < 0.30) return lerp(0.082, 0.068, Math.sin(((u - 0.22) / 0.08) * Math.PI)); // clean LES neck
    if (u < 0.60) { const k = (u - 0.30) / 0.30; return lerp(0.082, 0.215, Math.sin(k * Math.PI * 0.56)); } // smooth plump body
    if (u < 0.88) { const k = (u - 0.60) / 0.28; return lerp(0.210, 0.110, smooth(k)); }
    return lerp(0.110, 0.074, smooth((u - 0.88) / 0.12));
  };
  for (let i = 0; i <= SEG_U; i++) {
    const u = i / SEG_U;
    const P = curve.getPointAt(u);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = radAt(u);
    for (let j = 0; j <= SEG_V; j++) {
      const v = j / SEG_V;
      const th = v * Math.PI * 2;
      const dir = N.clone().multiplyScalar(Math.cos(th)).addScaledVector(B, Math.sin(th));
      pos.push(P.x + dir.x * r, P.y + dir.y * r, P.z + dir.z * r * 0.82);
      nrm.push(dir.x, dir.y, dir.z * 1.18);
      uvs.push(u, v);
    }
  }
  const stride = SEG_V + 1;
  for (let i = 0; i < SEG_U; i++) {
    for (let j = 0; j < SEG_V; j++) {
      const a = i * stride + j, b = a + 1, c = a + stride, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  // Translucent coral-glass stomach shell
  const shellUniforms = {
    uT: { value: 0 },
    uDanger: { value: 0 },
    uSafe: { value: 0 },
  };
  const shellMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: shellUniforms,
    vertexShader: `
      varying vec3 vN, vW; varying vec2 vUv;
      void main(){
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vW = wp.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uT, uDanger, uSafe;
      varying vec3 vN, vW; varying vec2 vUv;
      void main(){
        vec3 N = normalize(gl_FrontFacing ? vN : -vN);
        vec3 V = normalize(cameraPosition - vW);
        float fres = pow(1.0 - max(dot(N, V), 0.0), 2.4);
        vec3 base = mix(vec3(0.90, 0.44, 0.48), vec3(0.98, 0.62, 0.58), fres);
        float fold = 0.5 + 0.5 * sin(vUv.x * 84.0 + sin(vUv.y * 10.0) * 1.1);
        base *= mix(0.88, 1.08, fold);
        vec3 rimCol = mix(vec3(1.0, 0.74, 0.68), vec3(1.0, 0.30, 0.14), uDanger);
        rimCol = mix(rimCol, vec3(0.28, 0.96, 0.68), uSafe * 0.58);
        vec3 L = normalize(vec3(0.45, 0.78, 0.85));
        float spec = pow(max(dot(reflect(-L, N), V), 0.0), 42.0) * 0.85;
        vec3 col = base * (0.28 + 0.56 * fres) + rimCol * fres * 0.95 + vec3(1.0, 0.97, 0.92) * spec;
        float alpha = clamp(0.18 + fres * 0.68 + spec * 0.25, 0.15, 0.88);
        gl_FragColor = vec4(col, alpha);
      }`,
  });
  const shell = new THREE.Mesh(geo, shellMat);
  shell.renderOrder = 3;
  shell.userData.noOcclude = true;
  pivot.add(shell);

  // Inner glowing gravity-leveled amber acid liquid
  const acidUniforms = {
    uT: { value: 0 },
    uLevelY: { value: -0.10 },
    uPivotY: { value: -0.10 },
    uDanger: { value: 0 },
    uWave: { value: 0.022 },
  };
  const acidMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: acidUniforms,
    vertexShader: `
      varying vec3 vW, vN; varying vec2 vUv;
      void main(){
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vW = wp.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uT, uLevelY, uPivotY, uDanger, uWave;
      varying vec3 vW, vN; varying vec2 vUv;
      void main(){
        float relY = vW.y - uPivotY;
        float slosh = sin(vW.x * 7.2 + uT * 4.0) * uWave + sin(vW.z * 8.5 - uT * 3.0) * uWave * 0.45;
        float surf = uLevelY + slosh;
        if (relY > surf) discard;
        if (vUv.x < 0.24) discard;
        float depth = clamp((surf - relY) / 0.45, 0.0, 1.0);
        float meniscus = 1.0 - smoothstep(0.0, 0.032, surf - relY);
        vec3 shallow = mix(vec3(1.0, 0.80, 0.16), vec3(1.0, 0.36, 0.08), uDanger);
        vec3 deep    = mix(vec3(0.92, 0.42, 0.05), vec3(0.76, 0.12, 0.04), uDanger);
        vec3 col = mix(shallow, deep, depth);
        float bub = pow(max(0.0, sin(vW.x * 26.0 + uT * 2.5) * cos(relY * 24.0 - uT * 3.6)), 11.0);
        col += vec3(1.0, 0.92, 0.48) * bub * 0.42;
        col += vec3(1.0, 0.95, 0.65) * meniscus * 0.88;
        float alpha = clamp(0.80 + meniscus * 0.18, 0.74, 0.96);
        gl_FragColor = vec4(col, alpha);
      }`,
  });
  const acidMesh = new THREE.Mesh(geo, acidMat);
  acidMesh.scale.set(0.91, 0.91, 0.84);
  acidMesh.renderOrder = 2;
  acidMesh.userData.noOcclude = true;
  pivot.add(acidMesh);

  // LES Valve Ring cleanly aligned perpendicular to the esophagus tangent at u = 0.26
  const valvePos = curve.getPointAt(0.26);
  const valveTan = curve.getTangentAt(0.26).normalize();
  const valveGroup = new THREE.Group();
  valveGroup.position.copy(valvePos);
  valveGroup.quaternion.setFromUnitVectors(v3(0, 0, 1), valveTan);
  const valveMat = new THREE.MeshStandardMaterial({
    color: '#ff9068',
    emissive: '#ff4b1f',
    emissiveIntensity: 0.4,
    roughness: 0.28,
    metalness: 0.1,
  });
  const valveRing = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.024, 16, 36), valveMat);
  valveRing.userData.noOcclude = true;
  valveGroup.add(valveRing);
  pivot.add(valveGroup);

  // Glowing "J" outline guide spline (visible during n2)
  const jPts = pts.slice(1, 8).map((p) => v3(p.x, p.y, p.z + 0.24));
  const jCurve = new THREE.CatmullRomCurve3(jPts, false, 'centripetal', 0.5);
  const jMat = new THREE.MeshBasicMaterial({ color: '#ffd447', transparent: true, opacity: 0.0, depthWrite: false });
  const jGuide = new THREE.Mesh(new THREE.TubeGeometry(jCurve, 64, 0.020, 12, false), jMat);
  jGuide.userData.noOcclude = true;
  pivot.add(jGuide);

  // Acid leak bubbles up the esophagus
  const leakBubbles = [];
  const bubGeo = new THREE.SphereGeometry(0.036, 12, 10);
  const bubMat = new THREE.MeshStandardMaterial({
    color: '#ff7a22',
    emissive: '#ff5214',
    emissiveIntensity: 1.5,
    roughness: 0.18,
  });
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(bubGeo, bubMat);
    m.visible = false;
    m.userData.noOcclude = true;
    pivot.add(m);
    leakBubbles.push(m);
  }

  // World-space gravity arrows
  const arrowGroup = new THREE.Group();
  arrowGroup.userData.noOcclude = true;
  const arrowMat = new THREE.MeshBasicMaterial({ color: '#7cc4ff', transparent: true, opacity: 0.0 });
  for (const ax of [-0.94, 0.94]) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 10), arrowMat);
    shaft.position.set(ax, -0.02, 0.12);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.050, 0.14, 12), arrowMat);
    tip.position.set(ax, -0.26, 0.12);
    tip.rotation.z = Math.PI;
    shaft.userData.noOcclude = tip.userData.noOcclude = true;
    arrowGroup.add(shaft, tip);
  }
  root.add(arrowGroup);

  const key = new THREE.DirectionalLight('#fff2e6', 2.6);
  key.position.set(2.4, 3.6, 3.2);
  const rim = new THREE.DirectionalLight('#6eb8ff', 1.8);
  rim.position.set(-3.0, 2.0, -2.2);
  const hemi = new THREE.HemisphereLight('#94bfff', '#2b1b24', 1.0);
  root.add(key, rim, hemi);

  function update(t, { angle = 0, danger = 0, safe = 0, jAlpha = 0, arrowAlpha = 0, wave = 0.022, leak = 0 }) {
    pivot.rotation.z = angle;
    shellUniforms.uT.value = t;
    shellUniforms.uDanger.value = danger;
    shellUniforms.uSafe.value = safe;
    acidUniforms.uT.value = t;
    acidUniforms.uPivotY.value = root.position.y + pivot.position.y;
    acidUniforms.uDanger.value = danger;
    acidUniforms.uWave.value = wave;
    // World-space gravity surface height:
    //   angle = 0 (upright):     -0.12 (clean J-pool)
    //   angle = -PI/2 (RIGHT):   +0.14 (pools right against valve!)
    //   angle = +PI/2 (LEFT):    -0.06 (generous visible amber pool safely BELOW valve!)
    const s = Math.sin(angle); // -1 right, +1 left
    acidUniforms.uLevelY.value = s < 0 ? lerp(-0.10, 0.15, -s) : lerp(-0.10, -0.22, s);
    acidUniforms.uLevelY.value += 0.012 * Math.sin(t * 2.1);

    const shake = danger * 0.012 * Math.sin(t * 34.0);
    valveGroup.position.set(valvePos.x + shake, valvePos.y, valvePos.z);
    const scalePulse = 1 + danger * 0.14 * Math.sin(t * 14.0);
    valveRing.scale.set(scalePulse, scalePulse, 1);
    valveMat.color.set('#ff9068').lerp(new THREE.Color('#ff3d1f'), danger).lerp(new THREE.Color('#38e39d'), safe);
    valveMat.emissive.set('#ff4b1f').lerp(new THREE.Color('#ff2400'), danger).lerp(new THREE.Color('#13b875'), safe);
    valveMat.emissiveIntensity = 0.4 + danger * 1.15 + safe * 0.65;

    jMat.opacity = clamp(jAlpha, 0, 1) * (0.78 + 0.18 * Math.sin(t * 4.5));
    arrowMat.opacity = clamp(arrowAlpha, 0, 1) * 0.72;
    arrowGroup.position.y = 0.05 * Math.sin(t * 3.0);

    for (let i = 0; i < leakBubbles.length; i++) {
      const m = leakBubbles[i];
      if (leak < 0.05) { m.visible = false; continue; }
      m.visible = true;
      const p = (t * 0.95 + i / leakBubbles.length) % 1;
      const bp = curve.getPointAt(lerp(0.255, 0.03, p));
      m.position.set(bp.x + Math.sin(t * 6 + i * 2) * 0.022, bp.y, bp.z + Math.cos(t * 5 + i) * 0.02);
      m.scale.setScalar((0.55 + 0.75 * Math.sin(p * Math.PI)) * leak);
    }
  }

  return { root, pivot, update, valveGroup };
}
