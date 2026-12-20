// Episode 22 props: the jumping spider, the dew-beaded orb web, the weighing scales, the hallway and the crop field.
// All procedural and deterministic, matching the episode 18/21 prop conventions (feet on y = 0, props flagged for
// the contact check with userData.prop = true).
//
// Accuracy notes (facts checked 20 Dec 2026, see ../../script.md):
//  - Evarcha culicivora is a jumping spider (Salticidae) from around Lake Victoria. Salticid anatomy is the point of
//    the model: a boxy cephalothorax with a FLAT VERTICAL FACE carrying four forward-facing eyes, of which the two
//    central anterior median eyes are enormous. That face is what makes a jumping spider read as a jumping spider,
//    so it is built large and lit to catch a highlight. The body is stout and fuzzy, not spindly.
//  - It selects Anopheles over other mosquitoes, using their angled resting posture as a cue. The model therefore
//    needs a real crouch-and-pounce, not a glide.
//  - An orb web has radial spokes under tension and a sticky capture spiral; dew collects as beads along the spiral.
//    Only the spiral holds dew, so the radials are left clean.
//  - Nothing here is traced from a photograph; it is all built from primitives.
import * as THREE from 'three';
import { v3, lerp, mulberry, canvasTex, mesh, clamp, woodTex } from '../core.js';
import { phMat } from '../ph.js';
import { tube, makeLeg, noOcc } from '../mq/props.js';

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
const ground = (m) => { m.userData.ground = true; return m; };
const prop = (o) => { o.traverse((c) => { if (c.isMesh) c.userData.prop = true; }); return o; };

// ---------------------------------------------------------------- materials
let _S = null;
function spiderMats() {
  if (_S) return _S;
  // copper-brown fuzz with paler speckles: salticids are hairy, so the map is noisy at a fine scale
  const fuzz = canvasTex(256, 256, (g, w, h) => {
    const r = mulberry(91);
    g.fillStyle = '#1d1208'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) {
      const x = r() * w, y = r() * h, L = 2 + r() * 5, a = r() * 6.28;
      g.strokeStyle = ['#3a2616', '#4a331d', '#150c04', '#5a3e22'][i & 3];
      g.lineWidth = 0.8 + r() * 0.9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
    }
    // the pale banding salticids carry: vertical in UV space, so it wraps the body instead of
    // pooling at the sphere's poles
    g.fillStyle = 'rgba(190,160,118,0.20)';
    for (let i = 0; i < 3; i++) g.fillRect(w * (0.14 + i * 0.3), 0, w * 0.045, h);
  });
  fuzz.anisotropy = 8;
  _S = {
    body: new THREE.MeshPhysicalMaterial({ map: fuzz, roughness: 0.9, sheen: 0.06, sheenColor: new THREE.Color('#8a6c40'), sheenRoughness: 0.8, envMapIntensity: 0.5 }),
    leg: new THREE.MeshPhysicalMaterial({ color: '#33210f', roughness: 0.52, clearcoat: 0.3, clearcoatRoughness: 0.45, envMapIntensity: 0.5 }),
    white: new THREE.MeshStandardMaterial({ color: '#5a452b', roughness: 0.88 }),
    face: new THREE.MeshPhysicalMaterial({ map: fuzz, color: '#8e7a5e', roughness: 0.84, envMapIntensity: 0.45 }),
    // the big eyes: near-black, very glossy, so the key light leaves a clean catchlight
    eye: new THREE.MeshPhysicalMaterial({ color: '#0a0a0c', roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, metalness: 0.1 }),
    fang: new THREE.MeshPhysicalMaterial({ color: '#2a1c10', roughness: 0.35, clearcoat: 0.6 }),
  };
  return _S;
}

// A spider leg as one smooth tapered tube: the three-cylinder version read as faceted cardboard
// tubes in macro, so the whole limb is swept along a curve with 14 radial segments and tapers to a
// fine tarsus. A small knee ball hides the crook.
function smoothLeg(par, pts, r0, M) {
  const g = new THREE.Group(); par.add(g);
  const geo = tube(pts, [r0, r0 * 0.88, r0 * 0.60, r0 * 0.20], 14);
  const m = new THREE.Mesh(geo, M.leg); m.castShadow = true; g.add(m);
  const kn = new THREE.Mesh(new THREE.SphereGeometry(r0 * 1.02, 14, 10), M.leg);
  kn.position.copy(pts[1]); kn.castShadow = true; g.add(kn);
  return g;
}

// ---------------------------------------------------------------- the jumping spider (Evarcha culicivora)
// Returns { g, legs, eyes, face, abd, L, crouch(k), pounce(u, dist, height), look(yaw, pitch), step(t) }
// Feet rest on y = 0 and the body hangs below the carapace top, as a salticid stands.
export function makeJumpingSpider({ s = 1, seed = 101 } = {}) {
  const M = spiderMats();
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);          // everything that lifts when it jumps
  const r = mulberry(seed);
  const BL = 0.9 * s;                                     // body length, head to abdomen tip
  const STAND = 0.30 * s;                                 // carapace underside height when standing

  // --- cephalothorax: a box-ish dome, tallest at the front, with a flat vertical face
  const ceph = new THREE.Group(); ceph.position.set(0, STAND + 0.10 * s, 0.16 * s); body.add(ceph);
  const cg = new THREE.SphereGeometry(0.21 * s, 28, 20);
  { const p = cg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      // squash vertically, stretch along z, and flatten the front face (z > 0) into a wall
      let nz = z * 1.25, ny = y * 0.70, nx = x * 0.92;
      const fr = clamp((nz / (0.26 * s)), 0, 1);
      nz -= fr * fr * 0.055 * s;                           // pull the very front back so it reads flat
      ny += fr * 0.030 * s;                                // and a touch taller at the face
      p.setXYZ(i, nx, ny, nz);
    }
    cg.computeVertexNormals(); }
  const cm = mesh(ceph, cg, M.body, [0, 0, 0]);
  void cm;
  // the flat face plate the eyes sit on
  const faceP = mesh(ceph, new THREE.CircleGeometry(0.138 * s, 28), M.face, [0, 0.012 * s, 0.245 * s]);
  faceP.scale.set(1, 0.88, 1);

  // --- the four forward eyes. Two huge anterior median eyes in the centre, two smaller lateral ones outside them.
  const eyes = [];
  const mkEye = (x, y, rad) => {
    const e = mesh(ceph, new THREE.SphereGeometry(rad * s, 20, 16), M.eye, [x * s, y * s, 0.247 * s]);
    e.scale.z = 0.72;
    // a thin pale rim, which real salticids have and which separates the eye from the fuzz
    const rim = mesh(ceph, new THREE.RingGeometry(rad * 1.00 * s, rad * 1.06 * s, 28), M.white, [x * s, y * s, 0.252 * s], { cast: false });
    rim.userData.noOcclude = true;
    eyes.push(e); return e;
  };
  const AME_L = mkEye(-0.062, 0.016, 0.062);              // the big pair
  const AME_R = mkEye(0.062, 0.016, 0.062);
  mkEye(-0.137, 0.030, 0.030);                            // the small pair, set wider and slightly higher
  mkEye(0.137, 0.030, 0.030);
  // the two rear eyes, on top of the carapace, barely visible but they complete the silhouette
  for (const sx of [-1, 1]) { const e = mesh(ceph, new THREE.SphereGeometry(0.022 * s, 12, 10), M.eye, [sx * 0.10 * s, 0.138 * s, -0.02 * s]); eyes.push(e); }

  // --- pedipalps: the two short furry "arms" a salticid holds down in front of its face
  const palps = [];
  for (const sx of [-1, 1]) {
    const pg = new THREE.Group(); pg.position.set(sx * 0.072 * s, -0.070 * s, 0.205 * s); ceph.add(pg);
    mesh(pg, tube([v3(0, 0, 0), v3(sx * 0.016 * s, -0.052 * s, 0.040 * s), v3(sx * 0.010 * s, -0.090 * s, 0.062 * s)], [0.017 * s, 0.019 * s, 0.026 * s], 8), M.body, [0, 0, 0]);
    palps.push(pg);
  }
  // --- chelicerae and fangs, tucked under the face
  for (const sx of [-1, 1]) {
    mesh(ceph, new THREE.CapsuleGeometry(0.024 * s, 0.030 * s, 4, 10), M.face, [sx * 0.038 * s, -0.112 * s, 0.200 * s]);
    const f = mesh(ceph, new THREE.ConeGeometry(0.010 * s, 0.042 * s, 10), M.fang, [sx * 0.038 * s, -0.146 * s, 0.208 * s]);
    f.rotation.x = 0.5;
  }

  // --- abdomen: a soft oval behind, joined by a narrow waist. The sphere is turned so its UV poles
  //     face sideways, where the fuzz map's pinch does not show.
  const ag = new THREE.SphereGeometry(0.175 * s, 26, 20); ag.rotateZ(Math.PI / 2);
  const abd = mesh(body, ag, M.body, [0, STAND + 0.070 * s, -0.215 * s]);
  abd.scale.set(0.90, 0.74, 1.28);
  mesh(body, new THREE.CylinderGeometry(0.045 * s, 0.058 * s, 0.065 * s, 12), M.face, [0, STAND + 0.062 * s, -0.045 * s]).rotation.x = Math.PI / 2;

  // --- eight legs. Salticid legs go out and UP to the knee, then down to the foot: compact, not spindly,
  //     and pair I is the thickest. Angles are measured from straight ahead, so the four pairs fan out evenly.
  const legs = [];
  const LEGDEF = [                                   // [rootZ, angle from forward, reach, thickness]
    [0.130, 0.62, 0.42, 1.34], [0.055, 1.12, 0.34, 1.02],
    [-0.020, 1.58, 0.34, 0.96], [-0.100, 2.08, 0.43, 1.04],
  ];
  for (const sx of [-1, 1]) {
    for (const [rz, a, reach, th] of LEGDEF) {
      const rootY = STAND + 0.045 * s;
      const root = v3(sx * 0.115 * s, rootY, rz * s);
      const fx = sx * (0.115 + reach * Math.sin(a)) * s;
      const fz = (rz + reach * Math.cos(a)) * s;
      // the knee sits above and a little inside the midpoint: that crook is the salticid read
      const knee = v3(lerp(root.x, fx, 0.42), rootY + 0.145 * s * th, lerp(root.z, fz, 0.42));
      const mid = v3(lerp(knee.x, fx, 0.52), rootY * 0.46, lerp(knee.z, fz, 0.52));
      const foot = v3(fx, 0.004 * s, fz);
      const lg = smoothLeg(body, [root, knee, mid, foot], 0.0155 * s * th, M);
      legs.push({ g: lg, root, knee, mid, foot, sx, th, phase: r() });
    }
  }

  prop(g);
  g.userData.spider = true;

  const api = {
    g, body, ceph, abd, legs, eyes, face: faceP, palps, L: BL, STAND,
    // crouch before a jump: the body drops and the front legs draw in
    crouch(k) { body.position.y = -0.11 * s * k; ceph.rotation.x = 0.16 * k; },
    // one complete pounce: u 0..1, a real ballistic arc
    pounce(u, dist = 1.2 * s, height = 0.45 * s) {
      const k = clamp(u, 0, 1);
      body.position.z = k * dist;
      body.position.y = 4 * height * k * (1 - k) - 0.11 * s * Math.max(0, 1 - k * 6);
      ceph.rotation.x = -0.25 * Math.sin(k * Math.PI);
      for (const L of legs) L.g.rotation.x = -0.5 * Math.sin(k * Math.PI);   // legs trail back in the air
    },
    look(yaw, pitch = 0) { ceph.rotation.y = yaw; ceph.rotation.x = pitch; },
    // the big eyes track: a tiny parallax shift of the lenses reads as attention
    track(dx, dy) { for (const e of [AME_L, AME_R]) { e.position.x = (e === AME_L ? -0.062 : 0.062) * s + dx * 0.012 * s; e.position.y = 0.016 * s + dy * 0.010 * s; } },
    // a resting idle: legs breathe, abdomen pulses very slightly
    step(t) {
      for (let i = 0; i < legs.length; i++) {
        const L = legs[i];
        L.g.rotation.x = 0.035 * Math.sin(t * 1.7 + L.phase * 6.28) * L.th;
        L.g.rotation.z = 0.02 * Math.sin(t * 1.3 + i);
      }
      abd.scale.y = 0.80 * (1 + 0.018 * Math.sin(t * 2.4));
    },
    reset() { body.position.set(0, 0, 0); ceph.rotation.set(0, 0, 0); for (const L of legs) L.g.rotation.set(0, 0, 0); },
  };
  return api;
}

// ---------------------------------------------------------------- the dew-beaded orb web
// Returns { g, beads, strands, setDew(k), ring(u, amp) } — ring() rings the whole web when something hits it.
export function makeDewWeb({ r = 1.0, radials = 18, rings = 9, seed = 111, dew = true } = {}) {
  const g = new THREE.Group();
  const rnd = mulberry(seed);
  const silk = new THREE.MeshPhysicalMaterial({
    color: '#eaf2ff', roughness: 0.22, metalness: 0, transmission: 0.55, thickness: 0.004,
    transparent: true, opacity: 0.92, side: THREE.DoubleSide, sheen: 1, sheenColor: new THREE.Color('#ffffff'),
  });
  const strands = [];
  const SR = 0.0016 * r;                              // silk radius, thin but thick enough to catch a highlight
  // the frame: a slightly irregular polygon, because a real web is anchored to whatever is there
  const RAD = [];
  for (let i = 0; i < radials; i++) {
    const a = (i / radials) * Math.PI * 2;
    const rr = r * (0.88 + rnd() * 0.22);
    RAD.push({ a, r: rr, x: Math.cos(a) * rr, y: Math.sin(a) * rr });
  }
  // radial spokes: hub to frame, dead straight because they are under tension
  for (const s0 of RAD) {
    const m = mesh(g, tube([v3(0, 0, 0), v3(s0.x * 0.5, s0.y * 0.5, 0), v3(s0.x, s0.y, 0)], [SR * 0.8, SR, SR * 1.1], 5), silk, [0, 0, 0], { cast: false });
    m.userData.noOcclude = true; strands.push(m);
  }
  // the capture spiral: catenary sag between each pair of radials, which is what makes it look woven, not drawn
  const beads = [];
  const beadM = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.02, transmission: 1, thickness: 0.02, ior: 1.33, clearcoat: 1, transparent: true });
  for (let k = 1; k <= rings; k++) {
    const f = 0.16 + (k / rings) * 0.84;
    const pts = [];
    for (let i = 0; i <= radials; i++) {
      const s0 = RAD[i % radials];
      pts.push(v3(s0.x * f, s0.y * f, 0));
    }
    for (let i = 0; i < radials; i++) {
      const a = pts[i], b = pts[i + 1];
      const mid = a.clone().lerp(b, 0.5).multiplyScalar(0.955);     // the sag, pulled toward the hub
      const m = mesh(g, tube([a, mid, b], [SR, SR * 0.85, SR], 4), silk, [0, 0, 0], { cast: false });
      m.userData.noOcclude = true; strands.push(m);
      if (dew && rnd() < 0.55) {
        const u = 0.25 + rnd() * 0.5;
        const p = a.clone().lerp(b, u).multiplyScalar(0.96 + 0.03 * Math.abs(0.5 - u) * 2);
        const rad = (0.005 + rnd() * 0.008) * r;
        const d = mesh(g, new THREE.SphereGeometry(rad, 12, 10), beadM, [p.x, p.y, 0], { cast: false });
        d.scale.y = 0.86; d.userData.noOcclude = true; beads.push(d);
      }
    }
  }
  const hub = mesh(g, new THREE.CircleGeometry(0.026 * r, 16), silk, [0, 0, 0], { cast: false });
  hub.userData.noOcclude = true;
  noOcc(g);
  return {
    g, beads, strands,
    setDew(k) { for (const d of beads) d.visible = k > 0; for (const d of beads) d.scale.setScalar(clamp(k, 0, 1)); },
    // a travelling ripple out from the hub, for the moment a fly hits
    ring(t, amp = 1) {
      for (const m of strands) {
        const d = Math.hypot(m.position.x, m.position.y);
        m.position.z = amp * 0.03 * r * Math.sin(t * 26 - d * 9) * Math.exp(-d * 1.2);
      }
    },
    fade(k) { silk.opacity = 0.92 * k; for (const d of beads) d.visible = k > 0.4; },
  };
}

// ---------------------------------------------------------------- the weighing scales (the 400 Mt vs 300 Mt explainer)
// A balance beam with two shallow pans. setTilt(k): k = -1 left pan down, +1 right pan down.
export function makeScales({ s = 1 } = {}) {
  const g = new THREE.Group();
  const brass = new THREE.MeshPhysicalMaterial({ color: '#b08838', roughness: 0.3, metalness: 0.85, clearcoat: 0.4 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 0.6, metalness: 0.3 });
  mesh(g, new THREE.CylinderGeometry(0.30 * s, 0.38 * s, 0.07 * s, 28), dark, [0, 0.035 * s, 0]);
  mesh(g, new THREE.CylinderGeometry(0.045 * s, 0.055 * s, 1.05 * s, 18), brass, [0, 0.56 * s, 0]);
  const beam = new THREE.Group(); beam.position.set(0, 1.09 * s, 0); g.add(beam);
  mesh(beam, new THREE.BoxGeometry(1.18 * s, 0.040 * s, 0.055 * s), brass, [0, 0, 0]);
  mesh(beam, new THREE.SphereGeometry(0.058 * s, 16, 12), brass, [0, 0, 0]);
  const pans = {};
  for (const [k, sx] of [['left', -1], ['right', 1]]) {
    const hang = new THREE.Group(); hang.position.set(sx * 0.56 * s, 0, 0); beam.add(hang);
    for (const d of [-1, 1]) {
      const w = mesh(hang, new THREE.CylinderGeometry(0.006 * s, 0.006 * s, 0.42 * s, 6), brass, [d * 0.13 * s, -0.21 * s, 0]);
      w.rotation.z = -d * 0.30;
    }
    // a real shallow bowl: the lower cap of a sphere, open at the top, flattened
    const pg = new THREE.SphereGeometry(0.245 * s, 32, 16, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5);
    pg.scale(1, 0.34, 1);
    const pan = mesh(hang, pg, brass, [0, -0.42 * s, 0]);
    pan.material = new THREE.MeshPhysicalMaterial({ color: '#b08838', roughness: 0.3, metalness: 0.85, clearcoat: 0.4, side: THREE.DoubleSide });
    const holder = new THREE.Group(); holder.position.set(0, -0.455 * s, 0); hang.add(holder);
    pans[k] = { hang, pan, holder };
  }
  prop(g);
  return {
    g, pans, beam,
    // the beam tips and both pans stay level, as a real balance does
    setTilt(k) {
      const a = clamp(k, -1, 1) * 0.20;
      beam.rotation.z = -a;
      pans.left.hang.rotation.z = a; pans.right.hang.rotation.z = a;
    },
  };
}

// a loose heap of tiny insect shapes, to pour into a pan
export function makeInsectHeap({ n = 220, rad = 0.26, s = 1, seed = 121 } = {}) {
  const g = new THREE.Group();
  const r = mulberry(seed);
  const m = new THREE.MeshStandardMaterial({ color: '#2a2218', roughness: 0.65 });
  const geo = new THREE.CapsuleGeometry(0.009 * s, 0.022 * s, 3, 6);
  const items = [];
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, rr = rad * s * Math.sqrt(r());
    const h = 0.012 * s + (1 - rr / (rad * s)) * 0.16 * s * r();
    const q = mesh(g, geo, m, [Math.cos(a) * rr, h, Math.sin(a) * rr]);
    q.rotation.set(r() * 3, r() * 6.28, r() * 3); items.push(q);
  }
  prop(g);
  return { g, items };
}

// a dense crowd of small human figures, to fill the other pan
export function makeCrowdHeap({ n = 150, rad = 0.24, s = 1, seed = 131 } = {}) {
  const g = new THREE.Group();
  const r = mulberry(seed);
  const m = new THREE.MeshStandardMaterial({ color: '#cfd6e2', roughness: 0.75 });
  const items = [];
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, rr = rad * s * Math.sqrt(r());
    const G2 = new THREE.Group(); G2.position.set(Math.cos(a) * rr, 0.006 * s, Math.sin(a) * rr);
    G2.rotation.y = r() * 6.28; G2.scale.setScalar(0.85 + r() * 0.3); g.add(G2);
    mesh(G2, new THREE.CapsuleGeometry(0.013 * s, 0.040 * s, 3, 8), m, [0, 0.040 * s, 0]);
    mesh(G2, new THREE.SphereGeometry(0.014 * s, 10, 8), m, [0, 0.080 * s, 0]);
    items.push(G2);
  }
  prop(g);
  return { g, items };
}

// ---------------------------------------------------------------- the species grid (53,000 -> about 25)
// Same idea as episode 21's icon grid, but the glyph is a spider and the gold set is tiny.
export function makeSpiderGrid({ n = 120, cols = 12, gap = 0.1, seed = 141 } = {}) {
  const g = new THREE.Group();
  const tex = canvasTex(64, 64, (x, W, H) => {
    x.clearRect(0, 0, W, H); x.strokeStyle = '#ffffff'; x.lineWidth = 3.4; x.lineCap = 'round';
    x.beginPath(); x.ellipse(32, 38, 9, 11, 0, 0, 7); x.stroke();            // abdomen
    x.beginPath(); x.ellipse(32, 24, 7, 7, 0, 0, 7); x.stroke();             // cephalothorax
    for (const sx of [-1, 1]) for (const [ky, fy] of [[14, 6], [21, 15], [28, 26], [34, 37]]) {
      x.beginPath(); x.moveTo(32 + sx * 5, 24); x.lineTo(32 + sx * 17, ky); x.lineTo(32 + sx * 24, fy); x.stroke();
    }
  });
  const dim = new THREE.MeshBasicMaterial({ map: tex, transparent: true, color: '#8fa6ad', opacity: 0.5, depthWrite: false });
  const gold = new THREE.MeshBasicMaterial({ map: tex, transparent: true, color: '#ff3b4e', depthWrite: false });
  const cells = []; const rows = Math.ceil(n / cols);
  for (let i = 0; i < n; i++) {
    const cx = i % cols, cz = Math.floor(i / cols);
    const m = mesh(g, new THREE.PlaneGeometry(gap * 0.82, gap * 0.82), dim,
      [(cx - (cols - 1) / 2) * gap, ((rows - 1) / 2 - cz) * gap, 0], { cast: false, recv: false });
    m.userData.noOcclude = true; cells.push(m);
  }
  void seed;
  return {
    g, cells,
    setRed(list) { const S = new Set(list); cells.forEach((c, i) => { const on = S.has(i); c.material = on ? gold : dim; c.scale.setScalar(on ? 1.5 : 1); }); },
    // fade all but the listed cells to nearly nothing
    dimAll(k) { dim.opacity = 0.5 * (1 - k) + 0.07 * k; },
  };
}

// ---------------------------------------------------------------- a housefly, for the web and the swarm hero shot
export function makeFly({ s = 1, seed = 151 } = {}) {
  const g = new THREE.Group();
  const bodyM = new THREE.MeshPhysicalMaterial({ color: '#23262a', roughness: 0.42, metalness: 0.35, clearcoat: 0.5, sheen: 0.6, sheenColor: new THREE.Color('#6a7a5a') });
  const eyeM = new THREE.MeshPhysicalMaterial({ color: '#8a2420', roughness: 0.25, clearcoat: 1 });
  const abd = mesh(g, new THREE.SphereGeometry(0.085 * s, 20, 14), bodyM, [0, 0.085 * s, -0.08 * s]);
  abd.scale.set(0.85, 0.80, 1.5);
  const th = mesh(g, new THREE.SphereGeometry(0.070 * s, 18, 14), bodyM, [0, 0.090 * s, 0.055 * s]);
  th.scale.set(0.95, 0.90, 1.05);
  for (const sx of [-1, 1]) { const e = mesh(g, new THREE.SphereGeometry(0.047 * s, 16, 12), eyeM, [sx * 0.040 * s, 0.098 * s, 0.125 * s]); e.scale.set(0.9, 1.05, 0.85); }
  const wingTex = canvasTex(128, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(226,238,250,0.30)'; x.beginPath(); x.ellipse(w / 2, h / 2, w * 0.46, h * 0.36, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(150,170,190,0.55)'; x.lineWidth = 1.1; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(w * 0.1, h * (0.3 + i * 0.1)); x.quadraticCurveTo(w * 0.55, h * (0.2 + i * 0.14), w * 0.9, h * (0.42 + i * 0.05)); x.stroke(); } });
  const wm = new THREE.MeshBasicMaterial({ map: wingTex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const wings = [];
  for (const sx of [-1, 1]) {
    const w = mesh(g, new THREE.PlaneGeometry(0.20 * s, 0.085 * s), wm, [sx * 0.11 * s, 0.112 * s, -0.01 * s], { cast: false });
    w.rotation.set(-0.2, sx * 0.35, sx * 0.12); w.userData.noOcclude = true; wings.push(w);
  }
  const legs = [];
  for (const sx of [-1, 1]) for (const [rz, reach] of [[0.075, 0.10], [0.03, 0.115], [-0.03, 0.13]]) {
    const root = v3(sx * 0.045 * s, 0.075 * s, rz * s);
    const knee = v3(sx * (0.045 + reach * 0.6) * s, 0.105 * s, (rz - reach * 0.3) * s);
    const foot = v3(sx * (0.045 + reach) * s, 0, (rz - reach * 0.7) * s);
    legs.push(makeLeg(g, [root, knee, foot], 0.011 * s, { leg: new THREE.MeshStandardMaterial({ color: '#1a1a1c', roughness: 0.7 }), white: bodyM }, false));
  }
  void seed; prop(g);
  return { g, wings, legs, abd, buzz(t, k = 1) { for (let i = 0; i < wings.length; i++) wings[i].rotation.z = (i ? 1 : -1) * (0.12 + 0.95 * k * Math.sin(t * 95 + i * 1.6)); } };
}

// ---------------------------------------------------------------- H: the hallway (frame 1, and the turn at the end)
// A narrow interior at dusk: wood floor, skirting board, a window in the corner with three webs in it.
export function buildHallway(G) {
  const W = 2.6, D = 7.0, HH = 2.7;
  const floor = mesh(G, new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), phMat('wood_floor', [2, 5]), [0, 0, 0]);
  ground(floor);
  const wallM = phMat('painted_plaster_wall', [3.2, 1.3], { color: '#cdd2d8' });
  const back = mesh(G, new THREE.PlaneGeometry(W, HH), wallM, [0, HH / 2, -D / 2]);
  const left = mesh(G, new THREE.PlaneGeometry(D, HH), wallM, [-W / 2, HH / 2, 0]); left.rotation.y = Math.PI / 2;
  const right = mesh(G, new THREE.PlaneGeometry(D, HH), wallM, [W / 2, HH / 2, 0]); right.rotation.y = -Math.PI / 2;
  mesh(G, new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), std('#e2e4e8'), [0, HH, 0], { cast: false });
  void back;
  // the skirting board the spider sits on — the hero surface of frame 1
  const skirtM = new THREE.MeshPhysicalMaterial({ color: '#f0ece4', roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  const SKIRT = [];
  for (const [sx, ry] of [[-1, Math.PI / 2], [1, -Math.PI / 2]]) {
    const b = new THREE.Group(); b.position.set(sx * (W / 2 - 0.012), 0, 0); b.rotation.y = ry; G.add(b);
    mesh(b, new THREE.BoxGeometry(D, 0.135, 0.024), skirtM, [0, 0.067, 0.012]);
    mesh(b, new THREE.BoxGeometry(D, 0.022, 0.034), skirtM, [0, 0.146, 0.017]);
    SKIRT.push(b);
  }
  // the window, high in the far corner, with evening light coming through
  const win = new THREE.Group(); win.position.set(0, 1.55, -D / 2 + 0.02); G.add(win);
  const dusk = canvasTex(512, 512, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2e4a74'); gr.addColorStop(0.55, '#9a7a68'); gr.addColorStop(1, '#d8a070');
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.fillStyle = '#1a2230'; for (let i = 0; i < 7; i++) x.fillRect(i * 78 - 20, h * (0.70 + 0.04 * Math.sin(i * 1.7)), 70, h);
  });
  mesh(win, new THREE.PlaneGeometry(1.0, 1.15), new THREE.MeshBasicMaterial({ map: dusk, toneMapped: true }), [0, 0, -0.01], { cast: false });
  const frameM = std('#f2efe8', { roughness: 0.45 });
  for (const [x, y, w, h] of [[0, 0.60, 1.12, 0.06], [0, -0.60, 1.12, 0.07], [-0.53, 0, 0.06, 1.26], [0.53, 0, 0.06, 1.26], [0, 0, 0.035, 1.2], [0, 0, 1.05, 0.035]])
    mesh(win, new THREE.BoxGeometry(w, h, 0.055), frameM, [x, y, 0.015]);
  // three webs in the window corners — these are what vanish in frame 1
  const WEBS = [];
  for (const [wx, wy, wr, rot] of [[-0.40, 0.40, 0.30, 0.3], [0.44, 0.34, 0.24, -0.5], [-0.34, -0.42, 0.20, 1.1]]) {
    const w = makeDewWeb({ r: wr, radials: 13, rings: 6, seed: 160 + WEBS.length, dew: true });
    w.g.position.set(wx, wy, 0.05); w.g.rotation.z = rot; win.add(w.g); WEBS.push(w);
  }
  // a doorway at the near end and a radiator, so the corridor is not an empty box
  const doorM = std('#eae6de', { roughness: 0.5 });
  for (const sx of [-1, 1]) mesh(G, new THREE.BoxGeometry(0.08, 2.05, 0.12), doorM, [sx * 0.52, 1.02, D / 2 - 0.3]);
  mesh(G, new THREE.BoxGeometry(1.12, 0.09, 0.12), doorM, [0, 2.07, D / 2 - 0.3]);
  const rad = new THREE.Group(); rad.position.set(W / 2 - 0.09, 0.42, 1.5); G.add(rad);
  for (let i = 0; i < 9; i++) mesh(rad, new THREE.BoxGeometry(0.05, 0.52, 0.09), std('#eef0f2', { roughness: 0.35, metalness: 0.2 }), [0, 0, -0.40 + i * 0.1]);
  // a framed picture and a runner rug
  const pic = canvasTex(256, 200, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#dfe8f2'); gr.addColorStop(1, '#8aa0b4'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = '#4a5a68'; x.beginPath(); x.moveTo(0, h * 0.75); x.lineTo(w * 0.4, h * 0.42); x.lineTo(w * 0.68, h * 0.6); x.lineTo(w, h * 0.38); x.lineTo(w, h); x.lineTo(0, h); x.fill(); });
  mesh(G, new THREE.BoxGeometry(0.50, 0.40, 0.025), std('#2c2620'), [-W / 2 + 0.03, 1.55, -1.1]).rotation.y = Math.PI / 2;
  const pm2 = mesh(G, new THREE.PlaneGeometry(0.43, 0.33), new THREE.MeshStandardMaterial({ map: pic, roughness: 0.5 }), [-W / 2 + 0.045, 1.55, -1.1], { cast: false });
  pm2.rotation.y = Math.PI / 2;
  const runner = canvasTex(256, 512, (x, w, h) => { x.fillStyle = '#5a4038'; x.fillRect(0, 0, w, h); x.strokeStyle = '#cbb08c'; x.lineWidth = 7; x.strokeRect(14, 14, w - 28, h - 28); x.lineWidth = 3; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(26, 50 + i * 50); x.lineTo(w - 26, 50 + i * 50); x.stroke(); } });
  mesh(G, new THREE.PlaneGeometry(1.0, 3.4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: runner, roughness: 0.95 }), [0, 0.004, 0.9], { cast: false });
  // evening light through the window
  const sun = new THREE.SpotLight('#ffcf9a', 26, 12, 0.62, 0.55, 1.1);
  sun.position.set(0.2, 2.5, -D / 2 - 1.4); sun.target.position.set(-0.3, 0.3, -1.2);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0004; G.add(sun, sun.target);
  const amb = new THREE.PointLight('#9fb2cc', 3.2, 9, 1.6); amb.position.set(0, 2.2, 1.6); G.add(amb);
  return { W, D, HH, WEBS, win, SKIRT, sun, amb, floor };
}

// A shoe, held and swung in frame 1. Its origin is at the sole's contact face, so placing the
// origin on a surface puts the shoe flat on it; the body runs along local +z, toe forward.
export function makeShoe({ s = 1, seed = 171 } = {}) {
  const g = new THREE.Group();
  const canvas = new THREE.MeshPhysicalMaterial({ map: woodTex('#272e3c', { planks: 1, seams: 0, seed, dark: 0.18, grain: 0.3 }), roughness: 0.74, sheen: 0.7, sheenColor: new THREE.Color('#6a7a96') });
  const rubber = new THREE.MeshStandardMaterial({ color: '#2b2d31', roughness: 0.92 });
  const midsole = new THREE.MeshPhysicalMaterial({ color: '#e6e2d8', roughness: 0.62, clearcoat: 0.25 });
  const lace = new THREE.MeshStandardMaterial({ color: '#d8d3c6', roughness: 0.9 });
  const L = 0.285 * s, Wd = 0.098 * s;

  // outsole: a flat slab with a rounded toe and a slight toe-spring
  const og = new THREE.BoxGeometry(Wd, 0.018 * s, L, 8, 1, 20);
  { const p = og.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = z / (L / 2);
      p.setX(i, x * (1 - 0.30 * Math.max(0, u) ** 2 - 0.22 * Math.max(0, -u) ** 2));
      p.setY(i, y + 0.016 * s * Math.max(0, u) ** 3);
    } og.computeVertexNormals(); }
  mesh(g, og, rubber, [0, 0.009 * s, 0]);
  // midsole: the pale band that makes it read as a trainer from across the frame
  const mg = og.clone(); mg.scale(0.985, 1, 0.99);
  mesh(g, mg, midsole, [0, 0.026 * s, 0]).scale.y = 0.85;

  // upper: a long dome, higher and fuller at the heel
  const ug = new THREE.SphereGeometry(0.5, 30, 20);
  { const p = ug.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const u = z * 2;                                   // -1 heel .. +1 toe
      const taper = 1 - 0.34 * Math.max(0, u) ** 2;
      const hgt = 0.085 * s * (1 - 0.52 * Math.max(0, u) ** 1.5) * (1 + 0.28 * Math.max(0, -u) ** 2);
      p.setXYZ(i, x * Wd * 0.96 * taper, Math.max(y, 0) * 2 * hgt, z * L * 0.97);
    } ug.computeVertexNormals(); }
  mesh(g, ug, canvas, [0, 0.034 * s, -0.008 * s]);
  // heel counter
  mesh(g, new THREE.SphereGeometry(0.052 * s, 18, 14), canvas, [0, 0.062 * s, -0.118 * s]).scale.set(0.92, 1.25, 0.72);
  // tongue and four laces across it
  const tn = mesh(g, new THREE.BoxGeometry(0.052 * s, 0.012 * s, 0.085 * s), canvas, [0, 0.098 * s, -0.012 * s]);
  tn.rotation.x = -0.22;
  for (let i = 0; i < 4; i++) {
    const lz = (-0.048 + i * 0.030) * s;
    const lc = mesh(g, new THREE.CylinderGeometry(0.0035 * s, 0.0035 * s, 0.062 * s, 6), lace, [0, (0.100 - i * 0.004) * s, lz]);
    lc.rotation.z = Math.PI / 2; lc.rotation.y = (i % 2 ? 1 : -1) * 0.22;
  }
  prop(g);
  return { g, L };
}

// ---------------------------------------------------------------- F: the crop field at dusk (the insects return)
export function buildCropField(G) {
  const SZ = 60;
  const gsoil = new THREE.PlaneGeometry(SZ, SZ, 40, 40); gsoil.rotateX(-Math.PI / 2);
  { const p = gsoil.attributes.position; const r = mulberry(181);
    for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getX(i) * 0.08) * 0.22 + Math.cos(p.getZ(i) * 0.06) * 0.18 + r() * 0.03);
    gsoil.computeVertexNormals(); }
  ground(mesh(G, gsoil, phMat('brown_mud_02', [14, 14]), [0, 0, 0]));
  // rows of crop: card clusters, cheap but they read as a worked field
  const r = mulberry(191);
  const cropTex = canvasTex(256, 256, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    // a dense clump of broad crop leaves, drawn edge to edge so the billboards tile into a solid field
    for (let i = 0; i < 70; i++) {
      const bx = r() * w, bw = 9 + r() * 16, up = 0.30 + r() * 0.60;
      const gr = x.createLinearGradient(0, h, 0, h * (1 - up));
      gr.addColorStop(0, '#2f3f16'); gr.addColorStop(0.55, '#5c7626'); gr.addColorStop(1, '#93ad47');
      x.fillStyle = gr; x.beginPath(); x.moveTo(bx, h);
      x.quadraticCurveTo(bx + bw * 0.9, h * (1 - up * 0.45), bx + bw * (r() < 0.5 ? -1.8 : 1.8), h * (1 - up));
      x.quadraticCurveTo(bx + bw * 0.2, h * (1 - up * 0.4), bx + bw, h); x.fill();
    }
    // a few seed heads, so the field reads as a crop and not as grass
    x.strokeStyle = '#c8b25a'; x.lineWidth = 3;
    for (let i = 0; i < 14; i++) { const bx = r() * w, by = h * (0.12 + r() * 0.3); x.beginPath(); x.moveTo(bx, h); x.quadraticCurveTo(bx + 8, h * 0.5, bx + 2, by); x.stroke(); }
  });
  const cropM = new THREE.MeshStandardMaterial({ map: cropTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.85 });
  const cg = new THREE.PlaneGeometry(1.5, 1.7);
  const rows = new THREE.Group(); G.add(rows);
  for (let z = -26; z < 20; z += 0.85) for (let x = -24; x < 24; x += 0.75) {
    if (Math.hypot(x - 0.4, z + 1.3) < 2.2) continue;              // keep the hero patch clear
    // and keep a corridor clear along the camera's dive, or a leaf passes through the lens
    { const ax = 2.60, az = 4.20, bx = 0.63, bz = -0.78;
      const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz;
      const u = clamp(((x - ax) * vx + (z - az) * vz) / L2, 0, 1);
      if (Math.hypot(x - (ax + vx * u), z - (az + vz * u)) < 0.62) continue; }
    const c = mesh(rows, cg, cropM, [x + r() * 0.3, 0.80 + Math.sin(x * 0.08) * 0.22 + Math.cos(z * 0.06) * 0.18, z + r() * 0.3], { cast: false });
    c.rotation.y = r() * 3.1; c.scale.setScalar(0.9 + r() * 0.35);
  }
  // one leaf close to camera for the fly and the beetle to sit on
  const leaf = new THREE.Group(); leaf.position.set(0.44, 0.93, -1.34); G.add(leaf);
  const lg = new THREE.PlaneGeometry(1.25, 0.62, 14, 8);
  { const p = lg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -0.07 * (p.getX(i) / 0.62) ** 2 + 0.018 * Math.sin(p.getY(i) * 9)); lg.computeVertexNormals(); }
  const lm = mesh(leaf, lg, new THREE.MeshPhysicalMaterial({ color: '#6f9a3a', roughness: 0.55, side: THREE.DoubleSide, sheen: 0.7, transmission: 0.12, thickness: 0.01 }), [0, 0, 0]);
  lm.rotation.x = -1.46;
  mesh(leaf, new THREE.CylinderGeometry(0.010, 0.015, 0.90, 8), std('#5f7f3c'), [-0.52, -0.45, 0.03]);
  prop(leaf);
  const bd = mesh(G, new THREE.PlaneGeometry(200, 90), new THREE.MeshBasicMaterial({
    map: canvasTex(256, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#20304e'); gr.addColorStop(0.5, '#6a5668'); gr.addColorStop(1, '#c08a58'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }), fog: false,
  }), [0, 22, -42], { cast: false });
  noOcc(bd);
  const key = new THREE.DirectionalLight('#ffbe86', 2.2); key.position.set(-14, 7, -20); key.target.position.set(0, 0.8, -2);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 50 });
  key.shadow.camera.updateProjectionMatrix(); G.add(key, key.target);
  return { leaf, key, SZ };
}

// ---------------------------------------------------------------- A: the sunlit wall by the lake (the jumping spider)
export function buildLakeWall(G) {
  const wallM = phMat('clay_plaster', [64, 38], { color: '#d2a878' });   // tiled fine: every shot here is macro
  const wall = mesh(G, new THREE.PlaneGeometry(6.0, 3.2, 20, 12), wallM, [0, 1.6, 0]);
  { const p = wall.geometry.attributes.position; const r = mulberry(201);
    for (let i = 0; i < p.count; i++) p.setZ(i, (r() - 0.5) * 0.035);
    wall.geometry.computeVertexNormals(); }
  ground(mesh(G, new THREE.PlaneGeometry(14, 10).rotateX(-Math.PI / 2), phMat('brown_mud_02', [6, 5]), [0, 0, 1.8]));
  // the lake behind, low and bright
  const water = mesh(G, new THREE.PlaneGeometry(90, 50).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({
    color: '#4a6d84', roughness: 0.08, metalness: 0.2, clearcoat: 1, transmission: 0.25, thickness: 0.4,
  }), [0, 0.02, -28], { cast: false });
  noOcc(water);
  const bd = mesh(G, new THREE.PlaneGeometry(200, 80), new THREE.MeshBasicMaterial({
    map: canvasTex(256, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7ab0dc'); gr.addColorStop(0.72, '#cfe2ee'); gr.addColorStop(1, '#9fae86'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }), fog: false,
  }), [0, 18, -60], { cast: false });
  noOcc(bd);
  // a few reeds at the wall foot, so it is not a bare plane
  const reedM = new THREE.MeshStandardMaterial({ color: '#7f8f45', roughness: 0.8, side: THREE.DoubleSide });
  const r = mulberry(211);
  for (let i = 0; i < 26; i++) {
    const x = -2.6 + r() * 5.2, z = 0.5 + r() * 1.2, hgt = 0.4 + r() * 0.5;
    const b = mesh(G, new THREE.PlaneGeometry(0.035, hgt), reedM, [x, hgt / 2, z], { cast: false });
    b.rotation.set(0, r() * 3, (r() - 0.5) * 0.4);
  }
  const key = new THREE.DirectionalLight('#fff2d8', 1.8); key.position.set(3.5, 4.2, 3.0); key.target.position.set(0, 1.5, 0);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 20 });
  key.shadow.camera.updateProjectionMatrix(); G.add(key, key.target);
  return { wall, water, key };
}

// ---------------------------------------------------------------- G: the garden path at dusk (the empty corner)
export function buildGardenPath(G) {
  ground(mesh(G, new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), phMat('brown_mud_02', [10, 10]), [0, 0, 0]));
  const path = mesh(G, new THREE.PlaneGeometry(1.5, 26).rotateX(-Math.PI / 2), phMat('concrete_pavement', [2, 18]), [0, 0.01, 0], { cast: false });
  void path;
  // the porch: two posts and a beam, whose corner is conspicuously empty of webs
  const postM = new THREE.MeshPhysicalMaterial({ map: woodTex('#9a7a52', { planks: 2, seams: 1, seed: 23, dark: 0.45 }), roughness: 0.68 });
  const porch = new THREE.Group(); porch.position.set(0, 0, -4.2); G.add(porch);
  for (const sx of [-1, 1]) mesh(porch, new THREE.BoxGeometry(0.14, 2.35, 0.14), postM, [sx * 1.05, 1.175, 0]);
  mesh(porch, new THREE.BoxGeometry(2.4, 0.16, 0.18), postM, [0, 2.42, 0]);
  mesh(porch, new THREE.BoxGeometry(2.5, 0.08, 1.3), postM, [0, 2.56, -0.55]);
  prop(porch);
  // shrubs either side, lit from behind
  const shrubTex = canvasTex(128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); const r = mulberry(31); for (let i = 0; i < 40; i++) { const cx = r() * w, cy = r() * h, rr = 7 + r() * 13; x.fillStyle = ['#2f4a1e', '#43602a', '#5a7a36'][i % 3]; x.beginPath(); x.arc(cx, cy, rr, 0, 7); x.fill(); } });
  const shrubM = new THREE.MeshStandardMaterial({ map: shrubTex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 });
  const r2 = mulberry(41);
  for (let i = 0; i < 42; i++) {
    const sx = (i % 2 ? 1 : -1) * (1.3 + r2() * 1.6), z = -6 + r2() * 11;
    const b = mesh(G, new THREE.PlaneGeometry(1.1, 1.0), shrubM, [sx, 0.5 + r2() * 0.3, z], { cast: false });
    b.rotation.y = r2() * 3.1;
  }
  const bd = mesh(G, new THREE.PlaneGeometry(160, 70), new THREE.MeshBasicMaterial({
    map: canvasTex(256, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1e2c4a'); gr.addColorStop(0.55, '#5c5068'); gr.addColorStop(1, '#2a3024'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }), fog: false,
  }), [0, 16, -34], { cast: false });
  noOcc(bd);
  const key = new THREE.DirectionalLight('#ffb07a', 1.9); key.position.set(-8, 4.5, -14); key.target.position.set(0, 1.2, -2);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 40 });
  key.shadow.camera.updateProjectionMatrix(); G.add(key, key.target);
  const porchL = new THREE.PointLight('#ffd8a0', 6, 7, 1.8); porchL.position.set(0, 2.3, -3.6); G.add(porchL);
  return { porch, key, porchL };
}
