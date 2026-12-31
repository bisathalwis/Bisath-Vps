// S1: Hero multi-part machined brushed-chrome & matte-black thermostatic shower valve
// Mounted on large-format honed travertine porcelain tiles with real grout lines,
// crisp canvas-painted temperature dial face (COLD <- 38°C -> HOT + 1mm tick marks),
// knurled radial grip ribs, recessed bezel ring, glass water droplets & soft LED edge glow.
import * as THREE from 'three';
import { lerp, clamp, canvasTex, mulberry } from '../core.js';
import { makeVaporPlume } from '../cinematic.js';

function makeTileTex() {
  return canvasTex(1024, 1024, (g, w, h) => {
    const r = mulberry(14);
    g.fillStyle = '#d8cfc0';
    g.fillRect(0, 0, w, h);
    // Warm honed travertine veining
    for (let i = 0; i < 65; i++) {
      const y = r() * h;
      g.fillStyle = r() > 0.5 ? `rgba(176,162,142,${0.08 + r() * 0.14})` : `rgba(246,241,232,${0.10 + r() * 0.18})`;
      g.fillRect(0, y, w, 4 + r() * 18);
    }
    for (let i = 0; i < 1600; i++) {
      g.fillStyle = `rgba(110,98,82,${r() * 0.08})`;
      g.fillRect(r() * w, r() * h, 2 + r() * 4, 1 + r() * 2);
    }
    // Crisp recessed tile grout grid
    g.strokeStyle = 'rgba(112,102,88,0.65)';
    g.lineWidth = 6;
    for (let y = 0; y <= h; y += 256) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    for (let x = 0; x <= w; x += 512) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  }, { repeat: [2.2, 2.2] });
}

function makeDialFaceTex() {
  return canvasTex(1024, 1024, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    // Brushed radial gunmetal plate
    const rg = g.createRadialGradient(cx, cy, 40, cx, cy, w * 0.5);
    rg.addColorStop(0, '#2a2d33');
    rg.addColorStop(0.68, '#1b1e23');
    rg.addColorStop(1, '#121418');
    g.fillStyle = rg;
    g.fillRect(0, 0, w, h);

    // Subtle concentric brushed lathe rings
    g.lineWidth = 1.5;
    for (let rad = 110; rad < 490; rad += 6) {
      g.strokeStyle = rad % 12 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
      g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.stroke();
    }

    // Temperature gradient arc: ELECTRIC BLUE (left) -> WHITE (38°C) -> HOT RED (right)
    const arcR = 392;
    const steps = 80;
    g.lineWidth = 34;
    g.lineCap = 'butt';
    for (let i = 0; i < steps; i++) {
      const u = i / steps;
      const a0 = Math.PI * (0.78 + u * 1.44);
      const a1 = Math.PI * (0.78 + (u + 1.15 / steps) * 1.44);
      let col;
      if (u < 0.46) {
        const k = u / 0.46;
        col = `rgb(${Math.round(lerp(34, 210, k))},${Math.round(lerp(185, 232, k))},${Math.round(lerp(255, 245, k))})`;
      } else {
        const k = (u - 0.46) / 0.54;
        col = `rgb(${Math.round(lerp(245, 255, k))},${Math.round(lerp(220, 56, k))},${Math.round(lerp(190, 38, k))})`;
      }
      g.strokeStyle = col;
      g.beginPath(); g.arc(cx, cy, arcR, a0, a1); g.stroke();
    }

    // Crisp 1mm laser-etched tick marks around the entire arc
    for (let i = 0; i <= 48; i++) {
      const u = i / 48;
      const ang = Math.PI * (0.78 + u * 1.44);
      const major = i % 6 === 0;
      const r0 = major ? 330 : 346, r1 = 368;
      g.strokeStyle = major ? '#ffffff' : 'rgba(255,255,255,0.58)';
      g.lineWidth = major ? 7 : 3.5;
      g.beginPath();
      g.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      g.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      g.stroke();
    }

    // Crisp labels
    g.font = '900 44px Inter, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#4ad2ff';
    g.fillText('COLD', cx - 220, cy + 295);
    g.fillStyle = '#ff5436';
    g.fillText('HOT', cx + 220, cy + 295);
    g.fillStyle = '#ffffff';
    g.font = '900 36px Inter, sans-serif';
    g.fillText('38°C', cx, cy - 322);
    g.font = '700 28px Inter, sans-serif';
    g.fillStyle = 'rgba(255,255,255,0.68)';
    g.fillText('1MM', cx, cy + 318);
  });
}

export function makeDialSet() {
  const root = new THREE.Group();
  root.name = 'dial_set';

  // Photo-scanned CC0 Poly Haven architectural tile wall (real micro-roughness & normal relief!)
  const loader = new THREE.TextureLoader();
  const prep = (url, srgb) => {
    const tx = loader.load(url);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.repeat.set(2.4, 2.4);
    tx.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tx.anisotropy = 4;
    return tx;
  };
  const wallMat = new THREE.MeshStandardMaterial({
    map: prep('./assets/real3d/tile_col.jpg', true),
    normalMap: prep('./assets/real3d/tile_nrm.jpg', false),
    roughnessMap: prep('./assets/real3d/tile_rough.jpg', false),
    color: '#ebe4d8',
    roughness: 0.78,
    normalScale: new THREE.Vector2(0.85, 0.85),
    metalness: 0.04,
  });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 5.2), wallMat);
  wall.position.set(0, 0, -0.34);
  wall.receiveShadow = true;
  root.add(wall);

  // Subtle side accent strip (brushed matte-black riser trim off-center right, never blocking dial!)
  const chrome = new THREE.MeshStandardMaterial({ color: '#d8dde4', metalness: 0.92, roughness: 0.18 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#1b1d22', metalness: 0.78, roughness: 0.28 });

  // Vertical recessed escutcheon mounting bar (beveled horizontal capsule silhouette)
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.36, 0.09), darkMetal);
  bar.position.set(0, 0, -0.29);
  bar.castShadow = bar.receiveShadow = true;
  root.add(bar);

  // Machined outer brushed-chrome trim bezel
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.036, 24, 64), chrome);
  bezel.position.set(0, 0, -0.22);
  bezel.castShadow = true;
  root.add(bezel);

  // Recessed LED backlit glow ring (smooth 64-seg torus, NEVER faceted!)
  const ledMat = new THREE.MeshBasicMaterial({ color: '#ff4b2b' });
  const ledRing = new THREE.Mesh(new THREE.TorusGeometry(0.422, 0.013, 16, 72), ledMat);
  ledRing.position.set(0, 0, -0.245);
  root.add(ledRing);

  // Crisp printed dial face plate
  const dialFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.415, 72),
    new THREE.MeshStandardMaterial({ map: makeDialFaceTex(), roughness: 0.38, metalness: 0.55 }),
  );
  dialFace.position.set(0, 0, -0.238);
  root.add(dialFace);

  // Center rotating KNURLED thermostatic knob (40 machined grip ribs + chamfered chrome cap!)
  const knobPivot = new THREE.Group();
  knobPivot.position.set(0, 0, -0.17);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.225, 0.19, 48), darkMetal);
  stem.rotation.x = Math.PI / 2;
  stem.castShadow = true;
  knobPivot.add(stem);

  // 36 machined radial knurl ribs around the grip circumference
  const ribGeo = new THREE.BoxGeometry(0.012, 0.016, 0.155);
  const ribs = new THREE.InstancedMesh(ribGeo, chrome, 36);
  const rd = new THREE.Object3D();
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    rd.position.set(Math.cos(a) * 0.214, Math.sin(a) * 0.214, 0.01);
    rd.rotation.set(0, 0, a);
    rd.updateMatrix();
    ribs.setMatrixAt(i, rd.matrix);
  }
  ribs.castShadow = true;
  knobPivot.add(ribs);

  // Chamfered front brushed-chrome cap
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.198, 0.032, 48), chrome);
  cap.rotation.x = Math.PI / 2;
  cap.position.z = 0.098;
  knobPivot.add(cap);

  // Recessed machined pointer needle (compact so 38°C stays crisp & legible!)
  const pointer = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.125, 0.018), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  pointer.position.set(0, 0.10, 0.112);
  const pointerTip = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.048, 0.020), ledMat);
  pointerTip.position.set(0, 0.175, 0.113);
  knobPivot.add(pointer, pointerTip);

  // Small knurled side lever pin for realistic tactile grab silhouette
  const tab = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.10, 20), chrome);
  tab.position.set(0, 0.245, 0.02);
  knobPivot.add(tab);
  root.add(knobPivot);

  // 28 realistic translucent water condensation droplets beaded on the brushed plate & tile
  const r = mulberry(91);
  const dropGeo = new THREE.SphereGeometry(0.012, 12, 10);
  const dropMat = new THREE.MeshPhysicalMaterial({ color: '#e6f6ff', roughness: 0.06, clearcoat: 1.0, transparent: true, opacity: 0.72 });
  const drops = new THREE.InstancedMesh(dropGeo, dropMat, 32);
  const dd = new THREE.Object3D();
  for (let i = 0; i < 32; i++) {
    const x = (r() - 0.5) * 2.2;
    const y = (r() - 0.5) * 1.8;
    const onDial = Math.hypot(x, y) < 0.45 && Math.hypot(x, y) > 0.24;
    if (Math.hypot(x, y) < 0.24) continue;
    dd.position.set(x, y, onDial ? -0.232 : -0.332);
    const s = 0.65 + r() * 1.15;
    dd.scale.set(s, s * (1.2 + r() * 0.5), s * 0.45);
    dd.updateMatrix();
    drops.setMatrixAt(i, dd.matrix);
  }
  drops.instanceMatrix.needsUpdate = true;
  root.add(drops);

  // Soft misty steam curling off to the upper-left corner (never covering the knob!)
  const steam = makeVaporPlume({ origin: [-0.55, 0.25, -0.18], count: 10, rise: 1.05, radius: 0.28, color: '#fff0dc', opacity: 0.20, speed: 0.52 });
  root.add(steam.group);

  // Dynamic temperature edge glow point light (off-axis top so ZERO harsh white glare dot on front cap!)
  const glowLight = new THREE.PointLight('#ff5233', 5.2, 4.2, 1.5);
  glowLight.position.set(0.35, 0.45, 0.45);
  const key = new THREE.DirectionalLight('#fff5e6', 2.4);
  key.position.set(-2.2, 3.0, 2.8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  const rim = new THREE.DirectionalLight('#9ad2ff', 1.45);
  rim.position.set(2.4, 1.8, 0.8);
  const hemi = new THREE.HemisphereLight('#d6e6ff', '#4a3d32', 0.46);
  root.add(key, rim, hemi, glowLight);

  const hotC = new THREE.Color('#ff4526');
  const coldC = new THREE.Color('#2ec5ff');
  const warmMid = new THREE.Color('#f5ede4');

  /**
   * temp: 0.0 = HOT (+right), 0.5 = neutral 38°C (up), 1.0 = COLD (-left)
   */
  function update(t, camera, temp = 0.0) {
    const k = clamp(temp, 0, 1);
    const ang = lerp(-0.56, 0.56, k); // subtle crisp rotation (right = HOT, left = COLD)
    knobPivot.rotation.z = ang;
    const c = k < 0.5
      ? hotC.clone().lerp(warmMid, k * 2)
      : warmMid.clone().lerp(coldC, (k - 0.5) * 2);
    ledMat.color.copy(c);
    glowLight.color.copy(c);
    steam.update(t, camera, lerp(1.3, 0.35, k));
  }

  return { root, update };
}
