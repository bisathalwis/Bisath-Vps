// Macro inside-the-mouth bromelain cutaway for Episode 29 (pineapple-bite).
// Implements Rule 21 (11 cinematic words):
//   - Organic pink tongue terrain with GPU-instanced taste-bud papillae (160 rounded moist bumps!)
//   - Slope-masked glossy wet saliva sheen (normal.y smoothstep!)
//   - Protective translucent protein barrier layer that SNIPS/DISSOLVES under enzymes, then REBUILDS emerald-fresh!
//   - 6 sculpted metallic-violet & gold "molecular scissors" bromelain enzymes snapping shut ->
//     UNFOLDING & BREAKING APART above 70 °C heat -> WASHED AWAY by cyan salt-water ripple waves!
//   - Acid splash droplets + fiery orange volumetric sting vapor mist!
import * as THREE from 'three';
import { lerp, clamp } from '../core.js';
import { makeVaporPlume } from './cinematic.js';

function makeScissorEnzyme() {
  const g = new THREE.Group();
  const bladeMat = new THREE.MeshStandardMaterial({
    color: '#9c4dff',
    emissive: '#4d14a8',
    emissiveIntensity: 0.45,
    metalness: 0.72,
    roughness: 0.24,
  });
  const handleMat = new THREE.MeshStandardMaterial({
    color: '#ffd242',
    metalness: 0.85,
    roughness: 0.20,
  });
  const bladeL = new THREE.Group();
  const bladeR = new THREE.Group();

  const bGeo = new THREE.BoxGeometry(0.032, 0.26, 0.016);
  bGeo.translate(0, 0.11, 0);
  const mL = new THREE.Mesh(bGeo, bladeMat);
  const mR = new THREE.Mesh(bGeo, bladeMat);
  const hGeo = new THREE.TorusGeometry(0.042, 0.012, 10, 20);
  const hL = new THREE.Mesh(hGeo, handleMat);
  hL.position.set(-0.045, -0.045, 0);
  const hR = new THREE.Mesh(hGeo, handleMat);
  hR.position.set(0.045, -0.045, 0);
  const pivotPin = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), handleMat);

  [mL, mR, hL, hR, pivotPin].forEach((m) => { m.userData.noOcclude = true; });
  bladeL.add(mL, hL);
  bladeR.add(mR, hR);
  g.add(bladeL, bladeR, pivotPin);
  return { group: g, bladeL, bladeR, bladeMat };
}

export function makeMouthSet() {
  const root = new THREE.Group();
  root.name = 'mouth_set';

  // Deep ruby-indigo oral macro backdrop dome
  const bg = new THREE.Mesh(
    new THREE.SphereGeometry(24, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color('#180a16') },
        uMid: { value: new THREE.Color('#2c1022') },
        uBot: { value: new THREE.Color('#0c060b') },
      },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform vec3 uTop, uMid, uBot; varying vec3 vP;
        void main(){
          float h = vP.y;
          vec3 col = h > 0.0 ? mix(uMid, uTop, smoothstep(0.0, 0.72, h)) : mix(uMid, uBot, smoothstep(0.0, -0.68, h));
          gl_FragColor = vec4(col, 1.0);
        }`,
    }),
  );
  bg.userData.noOcclude = true;
  root.add(bg);

  // Displaced organic tongue surface with slope-masked wet saliva sheen
  const tGeo = new THREE.PlaneGeometry(7.2, 5.4, 72, 54);
  tGeo.rotateX(-Math.PI / 2);
  const posAttr = tGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i), z = posAttr.getZ(i);
    const bump = Math.sin(x * 1.9) * Math.cos(z * 1.7) * 0.07 + Math.sin(x * 4.5 + z * 3.8) * 0.025;
    posAttr.setY(i, -0.45 + bump);
  }
  tGeo.computeVertexNormals();
  const tongueMat = new THREE.MeshStandardMaterial({
    color: '#d95c72',
    roughness: 0.24,
    metalness: 0.06,
  });
  tongueMat.onBeforeCompile = (sh) => {
    sh.uniforms.uSting = { value: 0 };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWN;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWN;\nuniform float uSting;')
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        float wet = smoothstep(0.55, 0.85, vWN.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.72, 0.78), wet * 0.16);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.26, 0.14), uSting * 0.45);`);
  };
  const tongue = new THREE.Mesh(tGeo, tongueMat);
  tongue.receiveShadow = true;
  tongue.userData.noOcclude = true;
  root.add(tongue);

  // GPU-instanced taste-bud papillae (160 glossy rounded bumps across the tongue!)
  const papCount = 160;
  const papGeo = new THREE.CapsuleGeometry(0.068, 0.11, 8, 12);
  const papMat = new THREE.MeshStandardMaterial({ color: '#e86f86', roughness: 0.22, metalness: 0.05 });
  const papillae = new THREE.InstancedMesh(papGeo, papMat, papCount);
  const d = new THREE.Object3D();
  for (let i = 0; i < papCount; i++) {
    const gx = ((i % 16) - 7.5) * 0.34 + Math.sin(i * 3.1) * 0.08;
    const gz = (Math.floor(i / 16) - 4.5) * 0.34 + Math.cos(i * 2.7) * 0.08;
    d.position.set(gx, -0.40 + Math.sin(gx * 1.9) * Math.cos(gz * 1.7) * 0.06, gz);
    d.scale.set(0.9 + (i % 4) * 0.12, 0.75 + (i % 5) * 0.16, 0.9 + (i % 3) * 0.12);
    d.rotation.set(Math.sin(i) * 0.12, i * 0.7, Math.cos(i) * 0.12);
    d.updateMatrix();
    papillae.setMatrixAt(i, d.matrix);
  }
  papillae.userData.noOcclude = true;
  root.add(papillae);

  // Protective translucent mucin protein barrier layer floating cleanly above papillae
  const shieldMat = new THREE.MeshStandardMaterial({
    color: '#7ef0cc',
    emissive: '#1e9972',
    emissiveIntensity: 0.28,
    transparent: true,
    opacity: 0.44,
    roughness: 0.18,
    side: THREE.DoubleSide,
  });
  const shield = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 3.8, 24, 16), shieldMat);
  shield.rotation.x = -Math.PI / 2;
  shield.position.y = -0.10;
  shield.userData.noOcclude = true;
  root.add(shield);

  // 6 Hero 3D Bromelain Molecular Scissors!
  const enzymes = [];
  for (let i = 0; i < 6; i++) {
    const sc = makeScissorEnzyme();
    sc.group.position.set((i - 2.5) * 0.52, 0.42 + (i % 2) * 0.18, (i % 3 - 1) * 0.35);
    root.add(sc.group);
    enzymes.push(sc);
  }

  // Acid splash droplets (amber-yellow glossy orbs splashing during n6)
  const drops = [];
  const dGeo = new THREE.SphereGeometry(0.065, 14, 12);
  const dMat = new THREE.MeshStandardMaterial({ color: '#ffd12e', emissive: '#ff9900', emissiveIntensity: 0.85, roughness: 0.12 });
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(dGeo, dMat);
    m.visible = false;
    m.userData.noOcclude = true;
    root.add(m);
    drops.push(m);
  }

  // Fiery volumetric sting mist (acid hitting raw spots!)
  const stingVapor = makeVaporPlume({ origin: [0, -0.25, 0], count: 12, rise: 0.85, radius: 0.32, color: '#ff5d22', opacity: 0.34, speed: 0.72 });
  root.add(stingVapor.group);

  // Translucent cyan salt-water wave plane sweeping cleanly across during n10
  const waveMat = new THREE.MeshStandardMaterial({
    color: '#5ad2ff',
    emissive: '#1e88cc',
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.0,
    roughness: 0.10,
    side: THREE.DoubleSide,
  });
  const saltWave = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.95, 0.36), waveMat);
  saltWave.userData.noOcclude = true;
  root.add(saltWave);

  // Heat glow overlay plane (climbs glowing amber-red at 70 °C during n8!)
  const heatGlow = new THREE.PointLight('#ff6a1f', 0.0, 8.0, 1.5);
  heatGlow.position.set(0, 1.6, 1.2);
  root.add(heatGlow);

  const key = new THREE.DirectionalLight('#fff2e0', 2.4);
  key.position.set(2.8, 4.2, 3.0);
  const rim = new THREE.DirectionalLight('#9ec8ff', 1.6);
  rim.position.set(-3.2, 2.2, -2.0);
  const hemi = new THREE.HemisphereLight('#d99eb4', '#2e101c', 0.52);
  root.add(key, rim, hemi);

  function update(t, { snip = 0, shieldAmt = 1, acid = 0, heat = 0, salt = 0, rebuild = 0 }, camera) {
    // Protective barrier dissolves under bromelain, then heals emerald-fresh
    shieldMat.opacity = clamp(0.46 * shieldAmt, 0, 0.52);
    shieldMat.color.set('#7ef0cc').lerp(new THREE.Color('#ff5e3a'), (1 - shieldAmt) * (1 - rebuild)).lerp(new THREE.Color('#42ffa8'), rebuild * 0.6);
    shieldMat.emissive.set('#1e9972').lerp(new THREE.Color('#c22414'), (1 - shieldAmt) * (1 - rebuild));
    shield.position.y = -0.10 + Math.sin(t * 2.1) * 0.015;

    // Bromelain molecular scissors: snap violently -> UNFOLD & break under 70°C heat -> wash away under salt!
    for (let i = 0; i < enzymes.length; i++) {
      const e = enzymes[i];
      const baseX = (i - 2.5) * 0.48;
      const baseZ = (i % 3 - 1) * 0.32;
      const chop = Math.abs(Math.sin(t * 10.5 + i * 1.1)) * snip;
      const unfold = clamp(heat, 0, 1);
      const wash = clamp(salt, 0, 1);
      e.group.position.set(
        baseX + wash * 3.8 + unfold * Math.sin(i * 4.2) * 0.25,
        0.38 + (i % 2) * 0.16 - snip * 0.18 * (0.5 + 0.5 * Math.sin(t * 6 + i)) + unfold * 0.42,
        baseZ + unfold * Math.cos(i * 3.7) * 0.22,
      );
      e.group.rotation.set(unfold * 1.4 * (i % 2 ? 1 : -1), t * 0.6 * (1 - unfold) + i, unfold * 2.2 + Math.sin(t * 3 + i) * 0.25);
      // Blades scissor smoothly OR fly apart broken when denatured by heat!
      e.bladeL.rotation.z = lerp(0.18 + chop * 0.65, 1.85, unfold);
      e.bladeR.rotation.z = lerp(-(0.18 + chop * 0.65), -1.85, unfold);
      e.bladeL.position.x = -unfold * 0.14;
      e.bladeR.position.x = unfold * 0.14;
      e.bladeMat.color.set('#9c4dff').lerp(new THREE.Color('#66626e'), unfold * 0.85);
      e.bladeMat.emissive.set('#4d14a8').lerp(new THREE.Color('#ff3d12'), unfold * (1 - Math.max(0, heat - 0.8) * 3));
    }

    // Acid splash droplets
    for (let i = 0; i < drops.length; i++) {
      const m = drops[i];
      if (acid < 0.05) { m.visible = false; continue; }
      m.visible = true;
      const life = (t * 1.15 + i / drops.length) % 1.0;
      const ang = (i / drops.length) * Math.PI * 2;
      const r = 0.25 + life * 1.15;
      m.position.set(Math.cos(ang) * r, 0.95 - 1.35 * life * life, Math.sin(ang) * r * 0.7);
      m.scale.setScalar((0.7 + 0.5 * Math.sin(life * Math.PI)) * acid);
    }

    // Fiery sting mist + heat lamp
    stingVapor.update(t, camera, acid);
    heatGlow.intensity = heat * 16.0;

    // Cyan salt-water wave sweeping left -> right
    if (salt > 0.01) {
      waveMat.opacity = Math.sin(salt * Math.PI) * 0.56;
      saltWave.position.set(lerp(-3.2, 3.2, salt), 0.15, 0);
    } else {
      waveMat.opacity = 0;
    }
  }

  return { root, update, enzymes };
}
