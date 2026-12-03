import * as THREE from 'three';
import { drawPerson, drawRat, drawCat, drawGull, topHat } from './characters.js';

export const W = 1080, H = 1920, FPS = 30, DURATION = 15.6;

// ---------------------------------------------------------------- helpers
const gradientMap = (() => {
  const d = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();
const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap, ...extra });
const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const ramp = (t, a, b) => clamp01((t - a) / (b - a));
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, k) => a.clone().lerp(b, k);

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  t.anisotropy = 4;
  return t;
}

function plankTex(base, line, repeat) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    g.strokeStyle = line; g.lineWidth = 4;
    for (let y = 0; y <= h; y += 64) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
      const off = (y / 64) % 2 ? 160 : 380;
      g.beginPath(); g.moveTo(off, y); g.lineTo(off, y + 64); g.stroke();
    }
    g.globalAlpha = 0.08;
    for (let i = 0; i < 300; i++) { g.fillStyle = i % 2 ? '#000' : '#fff'; g.fillRect(Math.random() * w, Math.random() * h, 40, 2); }
  }, repeat);
}

function gradTex(stops, vertical = true) {
  return canvasTex(64, 256, (g, w, h) => {
    const gr = vertical ? g.createLinearGradient(0, 0, 0, h) : g.createLinearGradient(0, 0, w, 0);
    stops.forEach(([o, c]) => gr.addColorStop(o, c));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}

function glowTex(color) {
  return canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}

// ---------------------------------------------------------------- puppets
class Puppet {
  constructor(scene, draw, cw, ch, worldH, { tint = 0xffffff, shadow = true } = {}) {
    this.draw = draw;
    this.canvas = document.createElement('canvas');
    this.canvas.width = cw; this.canvas.height = ch;
    this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, alphaTest: 0.35, color: tint, fog: true }));
    this.sprite.center.set(0.5, 0);
    this.baseScale = [worldH * cw / ch, worldH];
    this.sprite.scale.set(...this.baseScale, 1);
    scene.add(this.sprite);
    if (shadow) {
      this.shadow = new THREE.Mesh(new THREE.CircleGeometry(worldH * 0.22, 24),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }));
      this.shadow.rotation.x = -Math.PI / 2;
      this.shadow.scale.set(1.3, 0.6, 1);
      scene.add(this.shadow);
    }
  }
  set(pos, state, { visible = true, scale = 1, groundY = null } = {}) {
    this.sprite.visible = visible;
    if (this.shadow) this.shadow.visible = visible && groundY !== null;
    if (!visible) return;
    this.sprite.position.copy(pos);
    this.sprite.scale.set(this.baseScale[0] * scale, this.baseScale[1] * scale, 1);
    if (this.shadow && groundY !== null) this.shadow.position.set(pos.x, groundY + 0.02, pos.z);
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    if (state.flip) { ctx.translate(canvas.width, 0); ctx.scale(-1, 1); }
    this.draw(ctx, canvas.width, canvas.height, state);
    ctx.restore();
    this.tex.needsUpdate = true;
  }
}

const personDraw = (ctx, w, h, st) => drawPerson(ctx, w, h, st);
const catDraw = (ctx, w, h, st) => drawCat(ctx, w / 2, h * 0.62, 1.25, st.pose, st.t);
const ratDraw = (ctx, w, h, st) => drawRat(ctx, w, h, st);
const hatDraw = (ctx, w, h) => topHat(ctx, w / 2, h * 0.92, 1.4);
const gullDraw = (ctx, w, h, st) => drawGull(ctx, w, h, st.t);

// ---------------------------------------------------------------- ship builder
function makeShip({ hull, stripe, sail, deck, flag, grate = false }) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  [[-8, -2.6], [5, -2.6], [8.6, 0], [5, 2.6], [-8, 2.6]].forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)));
  const hullGeo = new THREE.ExtrudeGeometry(shape, { depth: 4, bevelEnabled: false });
  hullGeo.rotateX(-Math.PI / 2);
  hullGeo.translate(0, -1, 0);
  const hullMesh = new THREE.Mesh(hullGeo, toon(hull));
  hullMesh.castShadow = hullMesh.receiveShadow = true;
  g.add(hullMesh);
  // deck surface
  const deckShape = new THREE.Shape();
  [[-7.9, -2.45], [5, -2.45], [8.3, 0], [5, 2.45], [-7.9, 2.45]].forEach(([x, z], i) => (i ? deckShape.lineTo(x, -z) : deckShape.moveTo(x, -z)));
  const deckGeo = new THREE.ShapeGeometry(deckShape);
  deckGeo.rotateX(-Math.PI / 2);
  const uv = deckGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4);
  const deckMesh = new THREE.Mesh(deckGeo, toon(0xffffff, { map: plankTex(deck, 'rgba(60,30,10,0.55)', [1, 1]) }));
  deckMesh.position.y = 3.01;
  deckMesh.receiveShadow = true;
  g.add(deckMesh);
  // stripes along the hull
  for (const [y, c, hgt] of [[2.55, stripe, 0.22], [1.55, 0x1a1a1a, 0.35]]) {
    for (const s of [-1, 1]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(13.1, hgt, 0.08), toon(c));
      b.position.set(-1.45, y, s * 2.63);
      g.add(b);
    }
  }
  // gun ports
  for (let x = -6; x <= 3; x += 2.2) for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.1), toon(0x111111));
    p.position.set(x, 1.6, s * 2.66);
    g.add(p);
  }
  // rails
  for (const s of [-1, 1]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(13, 0.7, 0.18), toon(hull));
    r.position.set(-1.5, 3.35, s * 2.52);
    r.castShadow = true;
    g.add(r);
  }
  // stern castle
  const castle = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.8, 5.2), toon(hull));
  castle.position.set(-6.4, 3.9, 0);
  castle.castShadow = castle.receiveShadow = true;
  g.add(castle);
  const cTop = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 5.2), toon(0xffffff, { map: plankTex(deck, 'rgba(60,30,10,0.55)', [1, 1]) }));
  cTop.rotation.x = -Math.PI / 2;
  cTop.position.set(-6.4, 4.81, 0);
  g.add(cTop);
  // bowsprit
  const bs = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 5, 8), toon(0x5b3a1e));
  bs.rotation.z = Math.PI / 2 - 0.35;
  bs.position.set(10.2, 3.9, 0);
  g.add(bs);
  // masts, yards, sails
  const sailMat = toon(sail, { side: THREE.DoubleSide });
  for (const [mx, top] of [[-2, 21], [3.5, 18.5]]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, top - 3, 10), toon(0x5b3a1e));
    m.position.set(mx, 3 + (top - 3) / 2, 0);
    m.castShadow = true;
    g.add(m);
    for (const [y0, y1, wdt] of [[7, 12.5, 7.5], [13.3, top - 1.5, 5.6]]) {
      const geo = new THREE.PlaneGeometry(wdt, y1 - y0, 12, 12);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) / wdt + 0.5, v = p.getY(i) / (y1 - y0) + 0.5;
        p.setZ(i, Math.sin(Math.PI * u) * Math.sin(Math.PI * (0.15 + 0.85 * v)) * 0.9);
      }
      geo.computeVertexNormals();
      geo.rotateY(Math.PI / 2);
      const s = new THREE.Mesh(geo, sailMat);
      s.position.set(mx + 0.25, (y0 + y1) / 2, 0);
      s.castShadow = true;
      g.add(s);
      const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, wdt + 0.8, 8), toon(0x5b3a1e));
      yard.rotation.x = Math.PI / 2;
      yard.position.set(mx + 0.1, y1 + 0.1, 0);
      g.add(yard);
    }
    // flag
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.0), toon(flag, { side: THREE.DoubleSide }));
    f.position.set(mx - 0.9, top + 0.3, 0);
    g.add(f);
  }
  // rigging
  const lineMat = new THREE.LineBasicMaterial({ color: 0x2b1d12 });
  const pts = [];
  for (const [mx, top] of [[-2, 21], [3.5, 18.5]]) {
    for (const s of [-1, 1]) pts.push(v3(mx, top - 0.5, 0), v3(mx - 2.5, 3.6, s * 2.5));
  }
  pts.push(v3(3.5, 18, 0), v3(12.3, 4.7, 0), v3(-2, 20.5, 0), v3(3.5, 18, 0), v3(-2, 20.5, 0), v3(-7.8, 4.8, 0));
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
  // cannons on deck
  for (const x of [-4, -1, 2.6]) for (const s of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.4, 12), toon(0x222222));
    c.rotation.x = Math.PI / 2;
    c.position.set(x, 3.45, s * 1.75);
    c.castShadow = true;
    g.add(c);
    const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.35, 0.9), toon(0x6b4423));
    carriage.position.set(x, 3.18, s * 1.6);
    g.add(carriage);
  }
  if (grate) {
    const gt = canvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#050403'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#7a5230';
      for (let i = 0; i <= 6; i++) { c.fillRect(i * 40, 0, 16, h); c.fillRect(0, i * 40, w, 16); }
      c.strokeStyle = '#2b1a0c'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10);
    });
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: gt }));
    gr.rotation.x = -Math.PI / 2;
    gr.position.set(1.0, 3.03, 0.6);
    g.add(gr);
  }
  return g;
}

// ---------------------------------------------------------------- outdoor world
function buildOutdoor() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xcfeeff, 70, 320);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: {},
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vP; void main(){ float h = clamp(vP.y*1.6, 0.0, 1.0); vec3 top = vec3(0.16,0.50,0.92); vec3 hor = vec3(0.80,0.93,1.0); gl_FragColor = vec4(mix(hor, top, pow(h,0.7)), 1.0); }',
  }));
  scene.add(sky);
  scene.add(new THREE.HemisphereLight(0xcfeeff, 0x4f7a8a, 1.4));
  const sun = new THREE.DirectionalLight(0xfff3d6, 3.2);
  sun.position.set(25, 45, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 140 });
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  // ocean
  const water = new THREE.Mesh(new THREE.PlaneGeometry(700, 700, 160, 160), new THREE.MeshPhongMaterial({ color: 0x17a7c9, flatShading: true, shininess: 60, specular: 0x88ddff }));
  water.geometry.rotateX(-Math.PI / 2);
  water.receiveShadow = true;
  scene.add(water);
  const base = Float32Array.from(water.geometry.attributes.position.array);

  // clouds
  const cloudMat = toon(0xffffff);
  const rnd = mulberry(7);
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Group();
    for (let k = 0; k < 5; k++) {
      const s = new THREE.Mesh(new THREE.IcosahedronGeometry(4 + rnd() * 4, 1), cloudMat);
      s.position.set(k * 5 - 10, rnd() * 3, rnd() * 4);
      s.scale.y = 0.6;
      c.add(s);
    }
    const a = rnd() * Math.PI * 2, r = 140 + rnd() * 140;
    c.position.set(Math.cos(a) * r, 45 + rnd() * 45, Math.sin(a) * r - 40);
    scene.add(c);
  }

  // harbour: dock, buildings, hills
  const dock = new THREE.Mesh(new THREE.BoxGeometry(30, 0.4, 4.5), toon(0xffffff, { map: plankTex('#a8743f', 'rgba(50,25,8,0.6)', [3, 0.5]) }));
  dock.position.set(-4, 1.05, 11.2);
  dock.receiveShadow = dock.castShadow = true;
  scene.add(dock);
  for (let x = -18; x <= 10; x += 3.5) for (const z of [9.1, 13.3]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 3, 8), toon(0x5b3a1e));
    p.position.set(x, 0, z);
    scene.add(p);
  }
  const plank = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.15, 6.7), toon(0xffffff, { map: plankTex('#b07a45', 'rgba(50,25,8,0.6)', [0.3, 1.5]) }));
  plank.position.set(-3, 2.4, 5.9);
  plank.rotation.x = Math.atan2(2.3, 6.2);
  plank.castShadow = plank.receiveShadow = true;
  scene.add(plank);
  const houseCols = [0xf4d06f, 0xff8c61, 0x8fd694, 0xf7f7f2, 0x7ec4cf, 0xe5989b];
  for (let i = 0; i < 14; i++) {
    const w = 4 + rnd() * 3, h = 4 + rnd() * 5;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 4), toon(houseCols[i % houseCols.length]));
    const x = -40 + i * 5.6, z = 22 + rnd() * 3;
    b.position.set(x, h / 2 + 1, z);
    b.castShadow = true;
    scene.add(b);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.78, 2.4, 4), toon(0xb23a48));
    roof.rotation.y = Math.PI / 4;
    roof.position.set(x, h + 2.2, z);
    scene.add(roof);
  }
  const quay = new THREE.Mesh(new THREE.BoxGeometry(160, 1.5, 14), toon(0xbfa37a));
  quay.position.set(-10, 0.4, 24);
  scene.add(quay);
  for (let i = 0; i < 6; i++) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(30 + rnd() * 20, 16, 10), toon(0x5e9c3c));
    hill.scale.y = 0.45;
    hill.position.set(-90 + i * 40, -4, 70 + rnd() * 20);
    scene.add(hill);
  }

  const hero = makeShip({ hull: 0x8b2e1f, stripe: 0xf2c14e, sail: 0xf3e9d2, deck: '#b07a45', flag: 0xd7263d, grate: true });
  hero.traverse((o) => { if (o.isMesh) o.castShadow = o.castShadow || false; });
  scene.add(hero);
  const rival = makeShip({ hull: 0x1c1c22, stripe: 0xd4a017, sail: 0x5a5a63, deck: '#6e5a48', flag: 0x111111 });
  rival.position.set(6, 0, -42);
  scene.add(rival);
  // rival helm wheel
  const wheel = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 8, 24), toon(0x6b4423));
  wheel.add(rim);
  for (let k = 0; k < 4; k++) {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6), toon(0x6b4423));
    sp.rotation.z = (k * Math.PI) / 4;
    wheel.add(sp);
  }
  wheel.position.set(3.0, 3.9, -41.0);
  scene.add(wheel);
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.9, 0.25), toon(0x6b4423));
  post.position.set(3.0, 3.45, -41.2);
  scene.add(post);
  // rival hatch
  const hatch = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ color: 0x050505 }));
  hatch.rotation.x = -Math.PI / 2;
  hatch.position.set(6.5, 3.03, -42);
  scene.add(hatch);

  const P = {
    deckhand: new Puppet(scene, personDraw, 512, 768, 2.0),
    captain: new Puppet(scene, personDraw, 512, 768, 2.15),
    rival: new Puppet(scene, personDraw, 512, 768, 2.1),
    cat: new Puppet(scene, catDraw, 512, 512, 1.0),
    hat: new Puppet(scene, hatDraw, 256, 256, 0.75, { shadow: false }),
    ratHat: new Puppet(scene, ratDraw, 256, 256, 0.9),
    rats: Array.from({ length: 10 }, () => new Puppet(scene, ratDraw, 256, 256, 0.75)),
    gulls: Array.from({ length: 3 }, () => new Puppet(scene, gullDraw, 256, 128, 0.9, { shadow: false })),
  };
  return { scene, water, base, wheel, P };
}

// ---------------------------------------------------------------- the hold
function buildHold() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x020101);
  scene.fog = new THREE.Fog(0x1a0f08, 6, 16);
  scene.add(new THREE.AmbientLight(0x6b4a33, 1.1));
  scene.add(new THREE.HemisphereLight(0xffcc88, 0x1a0d05, 0.6));
  const wood = toon(0xffffff, { map: plankTex('#6b4428', 'rgba(20,10,4,0.7)', [6, 2]) });
  const darkWood = toon(0x4a2e18);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(14, 0.2, 5.2), wood);
  floor.position.set(0, -0.1, 0);
  scene.add(floor);
  for (const s of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(14, 4.4, 0.2), wood);
    wall.position.set(0, 2, s * 2.6);
    scene.add(wall);
    for (let x = -6.6; x <= 6.6; x += 1.2) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.2, 0.25), darkWood);
      rib.position.set(x, 2, s * 2.42);
      scene.add(rib);
    }
  }
  for (const s of [-1, 1]) {
    const end = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4.4, 5.2), wood);
    end.position.set(s * 7, 2, 0);
    scene.add(end);
  }
  // ceiling with a grate hole at x 0.3..1.7, z -0.1..1.3
  const ceil = (x0, x1, z0, z1) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.2, z1 - z0), wood);
    m.position.set((x0 + x1) / 2, 4.1, (z0 + z1) / 2);
    scene.add(m);
  };
  ceil(-7, 0.3, -2.6, 2.6); ceil(1.7, 7, -2.6, 2.6); ceil(0.3, 1.7, -2.6, -0.1); ceil(0.3, 1.7, 1.3, 2.6);
  for (let i = 0; i < 4; i++) {
    const a = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.08), darkWood);
    a.position.set(1.0, 4.1, -0.1 + (i + 0.5) * 0.35);
    scene.add(a);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.4), darkWood);
    b.position.set(0.3 + (i + 0.5) * 0.35, 4.1, 0.6);
    scene.add(b);
  }
  for (let x = -6.5; x <= 6.5; x += 1.6) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 5.2), darkWood);
    beam.position.set(x, 3.85, 0);
    scene.add(beam);
  }
  // barrels
  const prof = [];
  for (let i = 0; i <= 10; i++) { const y = i / 10; prof.push(new THREE.Vector2(0.4 + Math.sin(Math.PI * y) * 0.09, y * 1.2)); }
  const barrelGeo = new THREE.LatheGeometry(prof, 20);
  const barrelMat = toon(0x9a6232);
  const bandMat = toon(0x2e2e2e);
  const barrels = [[0.6, -1.6], [-0.5, -1.65], [-1.6, -1.6], [-2.7, -1.65], [-3.8, -1.6], [-4.9, -1.65], [1.8, -1.6], [-6.0, -1.0]];
  for (const [x, z] of barrels) {
    const b = new THREE.Mesh(barrelGeo, barrelMat);
    b.position.set(x, 0, z);
    scene.add(b);
    for (const y of [0.2, 1.0]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 6, 24), bandMat);
      band.rotation.x = Math.PI / 2;
      band.position.set(x, y, z);
      scene.add(band);
    }
    const lid = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20), toon(0x7a4a22));
    lid.rotation.x = -Math.PI / 2;
    lid.position.set(x, 1.201, z);
    scene.add(lid);
  }
  // sacks, crates, biscuits
  for (const [x, z] of [[-0.2, -0.6], [-2.1, -0.5]]) {
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), toon(0xc9b28a));
    sack.scale.set(1, 0.7, 0.8);
    sack.position.set(x, 0.3, z);
    scene.add(sack);
  }
  for (const [x, z, s] of [[-6.1, 1.4, 1.1], [-5.9, 0.4, 0.8], [2.8, -1.2, 1.0]]) {
    const cr = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), toon(0xb07a45));
    cr.position.set(x, s / 2, z);
    scene.add(cr);
  }
  const bisc = toon(0xd9a35b);
  for (let i = 0; i < 9; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.18), bisc);
    b.position.set(-0.2 + (i % 3) * 0.2 - 0.2, 0.62 + Math.floor(i / 3) * 0.06, -0.6 + ((i * 7) % 3) * 0.12 - 0.12);
    scene.add(b);
  }
  // rope coil + rope to wall
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.09, 8, 24), toon(0xc8a165));
  coil.rotation.x = Math.PI / 2;
  coil.position.set(-1.25, 0.1, -0.35);
  scene.add(coil);
  const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(-1.25, 0.15, -0.7), v3(-1.4, 0.6, -1.9), v3(-1.3, 2.6, -2.35)]), 20, 0.05, 6), toon(0xc8a165));
  scene.add(rope);
  // lanterns
  const lanterns = [];
  for (const [x, z] of [[0.6, 0.2], [-2.6, 0.1], [-5.2, 0.3]]) {
    const l = new THREE.PointLight(0xffa64d, 9, 8.5, 1.3);
    l.position.set(x, 3.1, z);
    scene.add(l);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.3, 10), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
    body.position.set(x, 3.1, z);
    scene.add(body);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.15, 10), toon(0x222222));
    cap.position.set(x, 3.32, z);
    scene.add(cap);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,190,90,0.9)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    glow.scale.set(1.4, 1.4, 1);
    glow.position.copy(body.position);
    scene.add(glow);
    lanterns.push(l);
  }
  // god rays
  const rayTex = gradTex([[0, 'rgba(255,220,150,0.55)'], [1, 'rgba(255,200,120,0)']]);
  const rayMat = new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (const [x, z, rz] of [[-0.6, -0.8, 0.25], [-1.9, 0.2, 0.3], [-3.4, -0.6, 0.22], [-4.6, 0.6, 0.28], [1.0, 0.6, 0.05]]) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 4.4), rayMat);
    r.position.set(x, 2.0, z);
    r.rotation.set(0, 0.6, rz);
    scene.add(r);
    const r2 = r.clone();
    r2.rotation.y += Math.PI / 2;
    scene.add(r2);
  }
  // porthole
  const port = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 10, 32), toon(0xd4a017));
  port.add(ring);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.4, 32), new THREE.MeshBasicMaterial({ color: 0xf4fbff, fog: false }));
  disc.position.z = -0.01;
  port.add(disc);
  port.position.set(-5.6, 2.2, -2.42);
  scene.add(port);
  const pglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(200,235,255,0.9)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  pglow.scale.set(2.2, 2.2, 1);
  pglow.position.set(-5.6, 2.2, -2.3);
  scene.add(pglow);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.0, 3, 20, 1, true), new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, opacity: 0.5, fog: false }));
  beam.rotation.x = Math.PI / 2 + 0.25;
  beam.position.set(-5.6, 1.85, -0.9);
  scene.add(beam);
  // dust
  const N = 500, dpos = new Float32Array(N * 3), rndm = mulberry(3);
  for (let i = 0; i < N; i++) { dpos[i * 3] = -7 + rndm() * 14; dpos[i * 3 + 1] = rndm() * 4; dpos[i * 3 + 2] = -2.4 + rndm() * 4.8; }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 0.035, color: 0xffd9a0, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, map: glowTex('rgba(255,255,255,1)') }));
  scene.add(dust);
  const dustBase = Float32Array.from(dpos);

  const tint = 0xe8c9a0;
  const P = {
    cat: new Puppet(scene, catDraw, 512, 512, 1.0, { tint: 0xfff0dd }),
    rats: Array.from({ length: 6 }, () => new Puppet(scene, ratDraw, 256, 256, 0.62, { tint })),
  };
  return { scene, lanterns, dust, dustBase, P };
}

function mulberry(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------------------------------------------------------------- camera path
// Time-parameterised cubic Hermite (Catmull-Rom tangents) => continuous velocity, never a cut.
const PATH_A = [
  [0.0, [-2.35, 2.72, 8.35], [-3.0, 2.62, 7.76]],
  [0.6, [-1.7, 3.25, 8.4], [-3.0, 2.9, 6.9]],
  [1.3, [1.2, 6.2, 12.5], [-2.6, 3.6, 5.0]],
  [2.0, [3.6, 8.6, 15.6], [-1.4, 4.4, 2.5]],
  [2.55, [4.2, 9.0, 16.2], [-0.6, 4.6, 1.5]],
  [2.95, [5.4, 4.9, 3.6], [2.1, 4.0, -0.6]],
  [3.4, [4.55, 4.5, 1.95], [2.0, 4.1, -0.6]],
  [4.0, [2.63, 4.6, 2.95], [1.8, 4.0, -0.5]],
  [4.5, [0.48, 5.0, 2.66], [1.2, 3.4, 0.2]],
  [4.9, [1.0, 4.4, 1.4], [1.0, 3.0, 0.62]],
  [5.2, [1.0, 3.2, 0.64], [1.0, 2.0, 0.55]],
];
const PATH_B = [
  [5.2, [1.0, 4.35, 0.62], [1.0, 3.0, 0.55]],
  [5.55, [0.95, 3.1, 0.75], [0.2, 1.8, -0.5]],
  [6.3, [0.3, 1.55, 1.3], [-1.6, 1.1, -1.3]],
  [7.4, [-0.9, 1.25, 1.4], [-2.9, 1.05, -1.4]],
  [8.5, [-2.0, 1.15, 1.35], [-3.8, 1.0, -1.5]],
  [9.4, [-2.7, 1.1, 1.25], [-4.3, 1.0, -1.5]],
  [9.75, [-3.2, 1.45, 0.9], [-4.0, 1.25, -1.5]],
  [10.4, [-4.2, 1.8, 0.6], [-5.0, 1.4, -1.6]],
  [11.0, [-5.2, 2.15, -0.6], [-5.6, 2.2, -2.5]],
  [11.6, [-5.6, 2.2, -2.28], [-5.6, 2.2, -3.5]],
];
const PATH_C = [
  [11.6, [-4.6, 1.7, -3.2], [-4.0, 2.0, -12]],
  [12.0, [-3.6, 2.3, -9.0], [1.0, 3.0, -40]],
  [12.6, [-1.0, 4.6, -20.0], [4.5, 3.2, -42]],
  [13.15, [1.8, 7.2, -31.5], [5.6, 3.6, -41.8]],
  [13.45, [3.0, 7.0, -34.0], [5.8, 4.2, -41.8]],
  [13.9, [4.5, 7.2, -30.0], [5.8, 5.0, -41.5]],
  [14.6, [10.5, 6.0, -12.0], [3.5, 4.4, -40]],
  [15.2, [8.2, 4.8, 2.8], [1.6, 4.0, -38]],
  [15.6, [8.0, 4.6, 3.6], [1.5, 4.0, -38]],
];

function hermitePath(keys, t, idx) {
  const n = keys.length;
  if (t <= keys[0][0]) return v3(...keys[0][idx]);
  if (t >= keys[n - 1][0]) return v3(...keys[n - 1][idx]);
  let i = 0;
  while (keys[i + 1][0] < t) i++;
  const [t0, t1] = [keys[i][0], keys[i + 1][0]];
  const p0 = v3(...keys[i][idx]), p1 = v3(...keys[i + 1][idx]);
  const tan = (j) => {
    const a = keys[Math.max(0, j - 1)], b = keys[Math.min(n - 1, j + 1)];
    if (j === 0 || j === n - 1) return v3(0, 0, 0).add(v3(...b[idx])).sub(v3(...a[idx])).multiplyScalar(0.5 / (b[0] - a[0]));
    return v3(...b[idx]).sub(v3(...a[idx])).divideScalar(b[0] - a[0]);
  };
  const m0 = tan(i).multiplyScalar(t1 - t0), m1 = tan(i + 1).multiplyScalar(t1 - t0);
  const s = (t - t0) / (t1 - t0), s2 = s * s, s3 = s2 * s;
  return p0.multiplyScalar(2 * s3 - 3 * s2 + 1).add(m0.multiplyScalar(s3 - 2 * s2 + s)).add(p1.multiplyScalar(-2 * s3 + 3 * s2)).add(m1.multiplyScalar(s3 - s2));
}

function shake(t) {
  let a = 0;
  if (t > 9.45 && t < 9.8) a = 0.04 * Math.sin(Math.PI * ramp(t, 9.45, 9.8));
  if (t > 13.45 && t < 14.0) a = 0.12 * Math.sin(Math.PI * ramp(t, 13.45, 14.0));
  return v3(Math.sin(t * 91) * a, Math.sin(t * 77 + 1) * a, Math.sin(t * 63 + 2) * a);
}

// ---------------------------------------------------------------- captions
let LINES = null;
const START = { n1: 0.25, cap: 3.0, n2: 5.35, n3: 9.75, n4: 11.85, n5: 13.75 };
const HILITE = new Set(['CAT', 'KITTENS!', 'RATS', 'DISEASE.', 'HUNTED', 'NO', 'CAT...', 'BRAND-NEW', 'CREW.']);
let CHUNKS = [];
function buildCaptions() {
  CHUNKS = [];
  for (const key of Object.keys(START)) {
    const { text, duration } = LINES[key];
    const words = text.toUpperCase().split(/\s+/);
    const wts = words.map((w) => w.length + 2 + (/[,.!]$/.test(w) ? 3 : 0));
    const total = wts.reduce((a, b) => a + b, 0);
    let acc = 0;
    const times = words.map((w, i) => { const s = START[key] + (acc / total) * duration; acc += wts[i]; return s; });
    let i = 0;
    while (i < words.length) {
      const take = (i + 1 < words.length && !/[,.!]$/.test(words[i]) && (words[i].length + words[i + 1].length) <= 13) ? 2 : 1;
      CHUNKS.push({ words: words.slice(i, i + take), start: times[i], end: i + take < words.length ? times[i + take] : START[key] + duration + 0.2 });
      i += take;
    }
  }
}
function drawCaption(g, t) {
  const c = CHUNKS.find((k) => t >= k.start && t < k.end);
  if (!c) return;
  const age = t - c.start;
  const sc = age < 0.06 ? lerp(0.75, 1.12, age / 0.06) : age < 0.14 ? lerp(1.12, 1.0, (age - 0.06) / 0.08) : 1;
  g.save();
  g.translate(W / 2, H * 0.71);
  g.scale(sc, sc);
  g.font = '900 104px Inter';
  g.textBaseline = 'middle';
  const parts = c.words;
  const widths = parts.map((w) => g.measureText(w).width);
  const space = 26;
  let x = -(widths.reduce((a, b) => a + b, 0) + space * (parts.length - 1)) / 2;
  parts.forEach((w, i) => {
    g.lineJoin = 'round';
    g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 18; g.shadowOffsetY = 8;
    g.lineWidth = 22; g.strokeStyle = '#000';
    g.strokeText(w, x, 0);
    g.shadowColor = 'transparent';
    g.fillStyle = HILITE.has(w) ? '#ffd400' : '#ffffff';
    g.fillText(w, x, 0);
    x += widths[i] + space;
  });
  g.restore();
}

// ---------------------------------------------------------------- animation of actors
const GP0 = v3(-3, 1.25, 9.0), GP1 = v3(-3, 3.55, 2.8);
const RAT_SPOTS = [[1.5, -42.8], [9.5, -41.0], [4.6, -43.4], [11.5, -42.6], [8.0, -43.5], [5.0, -40.6], [10.2, -43.2], [2.2, -42.2], [7.4, -40.5], [12.4, -41.8]];

function animateOutdoor(O, t) {
  const P = O.P;
  // ocean swell
  const pos = O.water.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = O.base[i * 3], z = O.base[i * 3 + 2];
    pos.array[i * 3 + 1] = 0.28 * Math.sin(0.16 * x + t * 1.3) + 0.22 * Math.sin(0.21 * z - t * 1.1) + 0.12 * Math.sin(0.45 * (x + z) + t * 2.1);
  }
  pos.needsUpdate = true;
  O.wheel.rotation.z = t > 13.4 ? Math.sin(t * 9) * 1.2 : 0;

  // deckhand
  if (t < 2.6) {
    const u = 0.2 + 0.6 * (t / 2.6);
    const p = lerpV(GP0, GP1, u);
    P.deckhand.set(p, { kind: 'deckhand', holdCat: true, walk: true, t, eyes: 'half', mouth: 'flat', bob: -Math.abs(Math.sin(t * 7)) * 8 }, { groundY: p.y });
  } else if (t < 11.6) {
    P.deckhand.set(v3(0.1, 3.0, -0.3), { kind: 'deckhand', holdCat: true, t, eyes: 'half', mouth: 'flat' }, { groundY: 3.0 });
  } else {
    P.deckhand.set(v3(6.4, 3.0, -1.4), { kind: 'deckhand', t, eyes: 'half', mouth: t > 14.4 ? 'smirk' : 'flat', armL: 25, armR: -25 }, { groundY: 3.0 });
  }
  // cat (outdoor, only when not held)
  if (t >= 11.6) P.cat.set(v3(7.0, 3.72, -2.0), { pose: t > 14.25 ? 'lick' : 'sit', t, flip: true }, { scale: 0.8 });
  else P.cat.set(v3(), {}, { visible: false });

  // captain
  {
    let mouth = 'smirk', open = 1, eyes = 'open', bob = 0, armL = 20;
    if ((t > 2.5 && t < 3.0) || (t > 4.65 && t < 5.3)) { mouth = 'laugh'; eyes = 'closed'; open = 0.5 + 0.5 * Math.abs(Math.sin(t * 26)); bob = Math.sin(t * 52) * 7; }
    else if (t >= 3.0 && t <= 4.65) { mouth = 'laugh'; open = 0.25 + 0.75 * Math.abs(Math.sin(t * 17)); eyes = 'open'; armL = -105 + Math.sin(t * 20) * 6; bob = Math.sin(t * 34) * 3; }
    P.captain.set(v3(2.0, 3.0, -0.6), { kind: 'captain', mouth, open, eyes, bob, armL, armR: -20, t }, { groundY: 3.0, visible: t < 11.6 });
  }
  // rival captain
  {
    const R0 = v3(5.0, 3.0, -41.0), R1 = v3(9.1, 7.6, -41.6);
    if (t < 13.45) P.rival.set(R0, { kind: 'rival', mouth: 'grin', eyes: 'half', armL: 35, armR: -150 + Math.sin(t * 6) * 8, t }, { groundY: 3.0 });
    else {
      const k = smooth(ramp(t, 13.45, 13.8));
      const p = lerpV(R0, R1, k);
      p.y += Math.sin(Math.PI * k) * 1.5;
      P.rival.set(p, { kind: 'rival', mouth: 'scream', open: 0.6 + 0.4 * Math.abs(Math.sin(t * 30)), eyes: 'wide', look: Math.sin(t * 25), armL: -170, armR: 170, sweat: true, hat: false, t, bob: Math.sin(t * 60) * 5 }, { groundY: k < 0.3 ? 3.0 : null });
    }
  }
  // flying top hat
  if (t >= 13.45 && t < 13.95) {
    const k = ramp(t, 13.45, 13.95);
    const p = lerpV(v3(5.0, 4.6, -41.0), v3(3.0, 4.55, -40.85), k);
    p.y += Math.sin(Math.PI * k) * 1.6;
    P.hat.set(p, {}, {});
  } else P.hat.set(v3(), {}, { visible: false });
  // rat at the wheel
  if (t > 13.3) {
    const pop = smooth(ramp(t, 13.3, 13.45));
    P.ratHat.set(v3(3.0, 3.0, -40.75), { pose: 'steer', hat: t >= 13.95, t, flip: true }, { scale: Math.max(0.01, pop), groundY: 3.0 });
  } else P.ratHat.set(v3(), {}, { visible: false });
  // rat swarm
  P.rats.forEach((r, i) => {
    const t0 = 13.32 + i * 0.035;
    if (t < t0) { r.set(v3(), {}, { visible: false }); return; }
    const k = smooth(ramp(t, t0, t0 + 0.4));
    const [tx, tz] = RAT_SPOTS[i];
    const p = lerpV(v3(6.5, 3.0, -42), v3(tx, 3.0, tz), k);
    p.y += Math.sin(Math.PI * k) * 1.4 + (k >= 1 ? Math.abs(Math.sin((t + i) * 11)) * 0.25 : 0);
    r.set(p, { pose: k < 1 ? 'run' : 'cheer', t: t + i, flip: tx < 6.5 }, { groundY: 3.0 });
  });
  // gulls
  P.gulls.forEach((gl, i) => {
    const a = t * 0.6 + i * 2.1;
    gl.set(v3(-1 + Math.cos(a) * (6 + i * 2), 13 + i * 2 + Math.sin(t * 2 + i), 4 + Math.sin(a) * 5), { t: t + i }, { visible: t < 5.2 });
  });
}

function animateHold(Hd, t) {
  const P = Hd.P;
  Hd.lanterns.forEach((l, i) => { l.intensity = 9 + Math.sin(t * 13 + i * 2) * 0.8 + Math.sin(t * 29 + i) * 0.5; });
  const d = Hd.dust.geometry.attributes.position;
  for (let i = 0; i < d.count; i++) {
    d.array[i * 3] = Hd.dustBase[i * 3] + Math.sin(t * 0.4 + i) * 0.15;
    d.array[i * 3 + 1] = (Hd.dustBase[i * 3 + 1] + t * 0.05 + Math.sin(t * 0.7 + i * 3) * 0.05) % 4;
  }
  d.needsUpdate = true;
  // rats: [x, y, z, pose, food, stink]
  const RATS = [
    [-0.5, 1.2, -1.65, 'chew', true, false],
    [-1.6, 1.2, -1.6, 'chew', true, true],
    [-1.05, 0.0, -0.75, 'chew', false, false], // chewing the rope
    [-2.7, 1.2, -1.65, 'chew', true, true],
    [-3.8, 1.2, -1.6, 'chew', true, false],
    [0.05, 0.55, -0.55, 'chew', true, true], // on the biscuit sack
  ];
  RATS.forEach(([x, y, z, pose, food, stink], i) => {
    const flee = 9.5 + i * 0.07;
    let p = v3(x, y, z), st = { pose, food, stink, t: t + i * 0.37, flip: i % 2 === 0 };
    if (t > flee) {
      const k = ramp(t, flee, flee + 1.4);
      st = { pose: 'run', t: t * 1.5 + i, flip: true };
      if (i === 4) {
        // the escapee dives out of the porthole
        const kk = smooth(ramp(t, 9.8, 11.15));
        p = lerpV(v3(x, y, z), v3(-5.6, 2.2, -2.45), kk);
        p.y += Math.sin(Math.PI * kk) * 0.8;
        P.rats[i].set(p, st, { scale: 1 - smooth(ramp(t, 10.95, 11.15)), visible: t < 11.15, groundY: kk < 0.2 ? y : null });
        return;
      }
      p = v3(x - k * 4.5, y + Math.abs(Math.sin(t * 14 + i)) * 0.12, z - 0.2);
      P.rats[i].set(p, st, { visible: p.x > -6.6 && k < 0.98, groundY: y });
      return;
    }
    P.rats[i].set(p, st, { groundY: y });
  });
  // cat
  if (t < 9.42) P.cat.set(v3(), {}, { visible: false });
  else if (t < 9.85) {
    const k = ramp(t, 9.42, 9.85);
    const p = lerpV(v3(-2.45, 1.35, 1.5), v3(-3.8, 1.2, -1.45), smooth(k));
    p.y += Math.sin(Math.PI * k) * 0.5;
    P.cat.set(p, { pose: 'pounce', t, flip: true }, { scale: lerp(1.15, 1.0, k) });
  } else if (t < 10.9) {
    const k = ramp(t, 9.85, 10.9);
    P.cat.set(v3(lerp(-3.8, -5.0, k), 1.2 + Math.abs(Math.sin(t * 20)) * 0.06, -1.55), { pose: 'run', t, flip: true }, { groundY: 1.2 });
  } else {
    const k = smooth(ramp(t, 10.9, 11.2));
    const p = lerpV(v3(-5.0, 1.2, -1.55), v3(-4.85, 1.6, -2.05), k);
    p.y += Math.sin(Math.PI * k) * 0.3;
    P.cat.set(p, { pose: k < 1 ? 'pounce' : 'sit', t, flip: true }, { scale: 0.85 });
  }
}

// ---------------------------------------------------------------- renderer & frame loop
let renderer, camera, OUT, HOLD, out2d, outCtx;

export async function setup() {
  LINES = await (await fetch('audio/vo/lines.json')).json();
  buildCaptions();
  await document.fonts.load('900 104px Inter');
  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  camera = new THREE.PerspectiveCamera(52, W / H, 0.04, 900);
  OUT = buildOutdoor();
  HOLD = buildHold();
  out2d = document.createElement('canvas');
  out2d.width = W; out2d.height = H;
  outCtx = out2d.getContext('2d');
  document.body.appendChild(out2d);
}

function blurSubframes(t) {
  for (const [a, b] of [[2.5, 3.05], [5.0, 5.5], [9.4, 9.95], [11.35, 12.4], [13.35, 13.75], [14.3, 14.9]]) if (t >= a && t <= b) return 5;
  return 1;
}

function renderAt(t) {
  let scene, pos, look;
  if (t < 5.2) { scene = OUT.scene; pos = hermitePath(PATH_A, t, 1); look = hermitePath(PATH_A, t, 2); animateOutdoor(OUT, t); }
  else if (t < 11.6) { scene = HOLD.scene; pos = hermitePath(PATH_B, t, 1); look = hermitePath(PATH_B, t, 2); animateHold(HOLD, t); }
  else { scene = OUT.scene; pos = hermitePath(PATH_C, t, 1); look = hermitePath(PATH_C, t, 2); animateOutdoor(OUT, t); }
  const sh = shake(t);
  camera.position.copy(pos.add(sh));
  camera.up.set(0, 1, 0);
  camera.lookAt(look.add(sh));
  renderer.render(scene, camera);
}

export function renderFrame(i) {
  const t = i / FPS;
  const n = blurSubframes(t);
  const g = outCtx;
  for (let k = 0; k < n; k++) {
    const tt = t + (n > 1 ? (k / (n - 1) - 0.5) * (0.6 / FPS) : 0);
    renderAt(Math.max(0, tt));
    g.globalAlpha = 1 / (k + 1);
    g.drawImage(renderer.domElement, 0, 0);
  }
  g.globalAlpha = 1;
  // vignette
  const inHold = t >= 5.2 && t < 11.6;
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.62);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, inHold ? 'rgba(0,0,0,0.55)' : 'rgba(0,0,0,0.22)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  // transition fills (seams hidden inside the camera move)
  const black = t < 5.2 ? smooth(ramp(t, 5.02, 5.2)) : 1 - smooth(ramp(t, 5.2, 5.42));
  if (black > 0 && t < 5.5) { g.fillStyle = `rgba(3,2,1,${black})`; g.fillRect(0, 0, W, H); }
  const white = t < 11.6 ? smooth(ramp(t, 11.42, 11.6)) : 1 - smooth(ramp(t, 11.6, 11.9));
  if (white > 0 && t > 11.3 && t < 12.0) { g.fillStyle = `rgba(244,251,255,${white})`; g.fillRect(0, 0, W, H); }
  drawCaption(g, t);
  return out2d.toDataURL('image/jpeg', 0.92);
}
