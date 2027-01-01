// Canonical movie-shot film engine (Rules 18, 20, 21, 22 & 23):
//   - 32-pass GPU path-accumulating film renderer (lib/film.js): real DOF, motion blur, soft shadows, AgX, bloom
//   - MakeHuman HD host (lib/hosthd.js) with 52 face shapes, strand hair, SSS skin
//   - Pure physical camera fly-through transitions (`kind: 'portal'` splits camSmooth without fake black cuts!)
//   - REAL ray-parity contact() / occluders() / bodyPoints() collision gate (NEVER stubbed!)
//   - Configurable captionY (defaults to 0.18 top per Rule 20; optional lower-center 0.72 via world.js)
import * as THREE from 'three';
import { lerp, smooth, ramp } from './lib/core.js';
import { buildWorld, JOINS } from './lib/world.js';
import { makeFilm } from './lib/film.js';
import { loadHost } from './lib/hosthd.js';
import { makePerObjectMotionBlur } from './lib/vfx9.js';

const segOf = (t) => {
  let lo = 0, hi = 1e9;
  for (const j of JOINS) {
    if (t < j.t) hi = Math.min(hi, j.t - 0.001);
    else lo = Math.max(lo, j.t + 0.011);
  }
  return [lo, hi];
};

const W = 1080, H = 1920, FPS = 30;
export let DUR = 45;

let film = null, mblur = null, SAMPLES = 32;
let renderer, camera, out2d, outCtx, W0, EVENTS, LINES;

let CHUNKS = [];
function buildCaptions() {
  CHUNKS = [];
  const isZack = W0?.captionStyle === 'zack';
  for (const [key, start] of Object.entries(EVENTS.vo)) {
    if (!EVENTS.captioned.includes(key)) continue;
    const { text, duration } = LINES[key];
    const cleanText = text.replace(/\?!/g, '?');
    const words = (isZack ? cleanText : cleanText.toUpperCase()).split(/\s+/).filter(Boolean);
    const wts = words.map((w) => w.length + 2 + (/[,.!?]$/.test(w) ? 3 : 0));
    const total = wts.reduce((a, b) => a + b, 0);
    let acc = 0;
    let times = words.map((w, i) => {
      const s = start + 0.05 + (acc / total) * duration * 0.94;
      acc += wts[i];
      return s;
    });
    const heard = LINES[key].words;
    if (heard && heard.length === words.length) times = heard.map(([, a]) => start + a);
    let i = 0;
    while (i < words.length) {
      let take = 1;
      if (isZack) {
        let len = words[i].length;
        while (
          take < 3 &&
          i + take < words.length &&
          !/[,.!?]$/.test(words[i + take - 1]) &&
          len + 1 + words[i + take].length <= 16
        ) {
          len += 1 + words[i + take].length;
          take++;
        }
      } else {
        take = (i + 1 < words.length && !/[,.!?]$/.test(words[i]) && words[i].length + words[i + 1].length <= 12) ? 2 : 1;
      }
      CHUNKS.push({
        words: words.slice(i, i + take),
        start: times[i],
        end: i + take < words.length ? times[i + take] : start + duration + 0.25,
      });
      i += take;
    }
  }
}

function drawCaption(g, t) {
  const c = CHUNKS.find((k) => t >= k.start && t < k.end);
  if (!c) return;
  const isZack = W0?.captionStyle === 'zack';
  const age = t - c.start;
  const sc = isZack
    ? (age < 0.05 ? lerp(0.92, 1.03, age / 0.05) : age < 0.12 ? lerp(1.03, 1.0, (age - 0.05) / 0.07) : 1)
    : (age < 0.06 ? lerp(0.75, 1.12, age / 0.06) : age < 0.14 ? lerp(1.12, 1.0, (age - 0.06) / 0.08) : 1);
  const capY = W0.captionY ?? 0.72; // Default lower-center (Zack D. style, Rule 24/29). Override via captionY in world.js.
  g.save();
  g.translate(W / 2, H * capY);
  g.scale(sc, sc);
  g.font = isZack ? '800 68px Inter' : '900 100px Inter';
  g.textBaseline = 'middle';
  const widths = c.words.map((w) => g.measureText(w).width);
  const space = isZack ? 18 : 24;
  const total = widths.reduce((a, b) => a + b, 0) + space * (c.words.length - 1);
  const fit = Math.min(1, (W - 96) / total);
  g.scale(fit, fit);
  let x = -total / 2;
  c.words.forEach((w, i) => {
    const clean = w.toUpperCase().replace(/[^A-Z0-9$'-]/g, '').replace(/'S$/, '');
    const isHi = !isZack && W0.hilite?.has(clean);
    g.lineJoin = 'round';
    if (isZack) {
      g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 12; g.shadowOffsetY = 5;
      g.lineWidth = 12; g.strokeStyle = 'rgba(10,13,18,0.92)';
      g.strokeText(w, x, 0);
      g.shadowColor = 'transparent';
      g.fillStyle = '#ffffff';
      g.fillText(w, x, 0);
    } else {
      g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 18; g.shadowOffsetY = 8;
      g.lineWidth = 22; g.strokeStyle = '#000';
      g.strokeText(w, x, 0);
      g.shadowColor = 'transparent';
      g.fillStyle = isHi ? '#ffd400' : '#ffffff';
      g.fillText(w, x, 0);
    }
    x += widths[i] + space;
  });
  g.restore();
}

function drawCta(g, t) {
  const C = W0.cta;
  if (!C) return;
  const a = smooth(ramp(t, C.t0, C.t0 + 0.25)) * (1 - smooth(ramp(t, C.t1 - 0.3, C.t1)));
  if (a < 0.003) return;
  const age = t - C.t0;
  const sc = age < 0.12 ? lerp(0.7, 1.08, age / 0.12) : age < 0.24 ? lerp(1.08, 1.0, (age - 0.12) / 0.12) : 1 + 0.015 * Math.sin(t * 7);
  g.save();
  g.globalAlpha = a;
  g.translate(W / 2, C.y || 1510);
  g.scale(sc, sc);
  g.font = '900 48px Inter, "Noto Color Emoji"';
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  const lh = 58, w = Math.max(...C.lines.map((l) => g.measureText(l).width)) + 84, h = lh * C.lines.length + 32;
  g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 24; g.shadowOffsetY = 10;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 42);
  g.fillStyle = '#FF3B4E'; g.fill();
  g.shadowColor = 'transparent'; g.lineWidth = 9; g.strokeStyle = '#ffffff'; g.stroke();
  g.fillStyle = '#ffffff';
  C.lines.forEach((l, i) => g.fillText(l, 0, -h / 2 + 16 + lh * (i + 0.5) + 2));
  g.restore();
}

export async function setup() {
  EVENTS = await (await fetch('events.json')).json();
  DUR = EVENTS.scene_end ?? 45;
  LINES = await (await fetch('audio/vo/lines.json')).json();
  await Promise.all([document.fonts.load('900 100px Inter'), document.fonts.load('800 68px Inter')]);
  renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  SAMPLES = window.__samples || 32;
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  camera = new THREE.PerspectiveCamera(46, W / H, 0.04, 180);
  const HOSTD = await loadHost('./assets/host');
  W0 = buildWorld(renderer, EVENTS, LINES, HOSTD);
  buildCaptions();
  await Promise.all([
    W0.ready || Promise.resolve(),
    new Promise((res) => {
      let done = false;
      const finish = () => { if (!done) { done = true; res(); } };
      THREE.DefaultLoadingManager.onLoad = finish;
      setTimeout(finish, 6000);
    }),
  ]);
  window.__W0 = W0; window.__THREE = THREE;
  film = makeFilm(renderer, W0.scene, camera, W, H, {});
  mblur = makePerObjectMotionBlur(renderer, W, H);
  window.__film = film; window.__mblur = mblur;
  out2d = document.createElement('canvas');
  out2d.width = W; out2d.height = H;
  outCtx = out2d.getContext('2d');
  document.body.appendChild(out2d);
}

const TAPS = 9, SIG = 0.09;
function camSmooth(t) {
  const [lo, h0] = segOf(t), hi = Math.min(h0, DUR);
  const pos = new THREE.Vector3(), look = new THREE.Vector3();
  let fov = 0, roll = 0, wsum = 0;
  for (let k = 0; k < TAPS; k++) {
    const d = (k / (TAPS - 1) - 0.5) * 4 * SIG;
    const tt = Math.min(hi, Math.max(lo, t + d));
    const w = Math.exp(-0.5 * (d / SIG) ** 2);
    const c = W0.camRaw(tt);
    pos.addScaledVector(c.pos, w); look.addScaledVector(c.look, w); fov += c.fov * w; roll += (c.roll || 0) * w; wsum += w;
  }
  return { pos: pos.divideScalar(wsum), look: look.divideScalar(wsum), fov: fov / wsum, roll: roll / wsum };
}

function stage(t) {
  const c = camSmooth(t);
  camera.position.copy(c.pos);
  camera.up.set(0, 1, 0);
  camera.lookAt(c.look);
  if (c.roll) camera.rotateZ(c.roll);
  camera.fov = c.fov;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  const info = W0.update(t, camera);
  return { info };
}

function renderAt(o, shutter, MT) {
  const [lo, hi] = segOf(o);
  const useObjMB = (window.__forceMBlur || !window.__still) && mblur && (W0.objectMotionBlur !== false);
  if (useObjMB) {
    const tPrev = Math.max(lo, o - (shutter * 0.9) / FPS);
    if (o - tPrev > 1e-4) {
      stage(tPrev);
      mblur.snapshotPrev(W0.scene, camera);
    }
  }
  film.begin();
  let F = null;
  for (let m = 0, k = 0; m < MT; m++) {
    // Clamp shutter samples strictly inside segOf(o) so ZERO double-exposed ghost frames bleed across portal cuts!
    const tt = Math.max(lo, Math.min(hi, Math.min(DUR - 1e-4, o + ((m + 0.5) / MT - 0.5) * shutter / FPS)));
    const { info } = stage(tt);
    F = W0.film(tt, camera);
    for (const e = Math.round((m + 1) * SAMPLES / MT); k < e; k++) {
      film.pass(k, { focus: F.focus || info.focusDist || 2.5, aperture: F.aperture ?? 0.01, water: !!F.water, mirror: !!F.mirror, under: !!F.under });
    }
  }
  let velBlur = null;
  const fCenter = W0.film(o, camera);
  if (useObjMB) {
    const strength = fCenter.motionBlurStrength ?? 0.85;
    if (strength > 0.01) {
      stage(o);
      mblur.captureVelocity(W0.scene, camera);
      velBlur = (srcRT) => mblur.applyBlurRT(srcRT, strength);
    }
  }
  film.end({ ...fCenter, velBlur, seed: (Math.round(o * FPS) * 37.13) % 100 });
}

let _smear = null;
function smearCanvas() {
  if (!_smear) { _smear = document.createElement('canvas'); _smear.width = W; _smear.height = H; }
  return _smear;
}

export function renderFrame(i) {
  const o = i / FPS, t = o, still = window.__still, g = outCtx;
  renderAt(o, 0.5, still ? 1 : Math.min(SAMPLES, 8));
  g.globalAlpha = 1; g.drawImage(renderer.domElement, 0, 0);
  for (const j of JOINS) {
    if (j.kind === 'portal') continue;
    if (j.kind === 'whip') {
      const a = t < j.t ? smooth(ramp(t, j.t - 0.12, j.t)) : 1 - smooth(ramp(t, j.t, j.t + 0.14));
      if (a > 0.01 && Math.abs(t - j.t) < 0.45) {
        const tmp = smearCanvas(); const tg = tmp.getContext('2d'); tg.globalAlpha = 1; tg.drawImage(out2d, 0, 0);
        const n = 10, L = a * W * 0.30, dx = Math.cos(j.dir ?? 0), dy = Math.sin(j.dir ?? 0);
        for (let k = 0; k < n; k++) { const off = (k / (n - 1) - 0.5) * L; g.globalAlpha = 1 / (k + 1); g.drawImage(tmp, off * dx, off * dy); }
        g.globalAlpha = 1;
      }
      continue;
    }
    const a = t < j.t ? smooth(ramp(t, j.t - (j.pre ?? 0.22), j.t)) : 1 - smooth(ramp(t, j.t, j.t + (j.post ?? 0.24)));
    if (a > 0.001 && Math.abs(t - j.t) < 0.45) {
      g.fillStyle = j.kind === 'white' ? `rgba(255,252,244,${a})` : `rgba(6,8,14,${a})`;
      g.fillRect(0, 0, W, H);
    }
  }
  if (!window.__clean) {
    if (W0.overlay) W0.overlay(g, t, W, H);
    drawCaption(g, t);
    drawCta(g, t);
  }
  return out2d.toDataURL('image/jpeg', window.__q || 0.97);
}

const ray = new THREE.Raycaster();
function occluders(scene) {
  scene.traverse((o) => {
    if (o.isMesh && o.material && !o.material.isShaderMaterial) {
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.side = THREE.DoubleSide; });
    }
  });
  const list = [];
  scene.traverse((o) => {
    let vis = true;
    for (let p = o; p; p = p.parent) if (!p.visible) { vis = false; break; }
    if (vis && o.isMesh && !o.isSkinnedMesh && !o.userData.noOcclude && !(o.material && o.material.transparent && o.material.opacity < 0.5) && !(o.material && o.material.isShaderMaterial)) {
      list.push(o);
    }
  });
  return list;
}
const isUnder = (o, root) => { for (let p = o; p; p = p.parent) if (p === root) return true; return false; };
const label = (o) => {
  const n = [];
  for (let p = o; p && n.length < 3; p = p.parent) n.push(p.name || p.type);
  const w = o.getWorldPosition(new THREE.Vector3());
  return `${n.join('<')}@${w.x.toFixed(2)},${w.y.toFixed(2)},${w.z.toFixed(2)}`;
};
const _samp = new WeakMap(), UPV = new THREE.Vector3(0, 1, 0), DNV = new THREE.Vector3(0, -1, 0);
const DIRS = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].map((q) => new THREE.Vector3(...q));

function bodyPoints(root) {
  const pts = [];
  root.traverse((m) => {
    if (!m.isMesh || !m.geometry?.attributes?.position || ['hair', 'beard', 'brow'].includes(m.name) || m.userData.noBody) return;
    for (let p = m; p; p = p.parent) if (!p.visible) return;
    const mat = Array.isArray(m.material) ? m.material[0] : m.material;
    if (mat && (mat.depthWrite === false || (mat.transparent && mat.opacity < 0.5))) return;
    const pos = m.geometry.attributes.position;
    let idx = _samp.get(m.geometry);
    if (!idx) {
      idx = [];
      const src = m.geometry.index, tot = src ? src.count : pos.count;
      const n = Math.min(m.isSkinnedMesh ? 480 : 32, tot), st = tot / n;
      for (let k = 0; k < n; k++) { const q = Math.floor(k * st); idx.push(src ? src.getX(q) : q); }
      _samp.set(m.geometry, idx);
    }
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const c = m.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(m.matrixWorld);
    for (const i of idx) {
      const v = m.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(m.matrixWorld);
      if (m.isSkinnedMesh) { pts.push(v); continue; }
      const d = c.clone().sub(v); const L = d.length();
      if (L > 0.012) v.addScaledVector(d, 0.012 / L);
      pts.push(v);
    }
  });
  return pts;
}

function solidsBelow(pts, solids) {
  let best = Infinity;
  for (const p of [...pts].sort((a, b) => a.y - b.y).slice(0, 48)) {
    ray.near = 0; ray.far = 2; ray.set(p, DNV);
    const h = ray.intersectObjects(solids, false)[0];
    if (h) best = Math.min(best, h.distance);
  }
  return best;
}

function contact(name, root, list, opt = {}) {
  const res = [];
  root.updateMatrixWorld(true);
  const pts = bodyPoints(root);
  if (!pts.length) return res;
  const abox = new THREE.Box3().setFromPoints(pts).expandByScalar(0.02);
  const solids = list.filter((m) => !m.userData.ground && !m.userData.room && !m.isInstancedMesh && !isUnder(m, root) && (() => {
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    return m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld).intersectsBox(abox);
  })());
  const count = new Map();
  for (const p of pts) for (const m of solids) {
    ray.near = 0; ray.far = Infinity;
    ray.set(p, UPV); const up = ray.intersectObject(m, false).length; if (!(up & 1)) continue;
    ray.set(p, DNV); const dn = ray.intersectObject(m, false).length; if (!(dn & 1)) continue;
    let dep = Infinity;
    for (const d of DIRS) { ray.set(p, d); const h = ray.intersectObject(m, false)[0]; if (h) dep = Math.min(dep, h.distance); }
    if (dep < 0.004) continue;
    const c0 = count.get(m) || { n: 0, p: new THREE.Vector3(), d: 0 };
    c0.n++; c0.d = Math.max(c0.d, dep); c0.p.add(p); count.set(m, c0);
  }
  for (const [m, c0] of count) {
    const c = c0.p.divideScalar(c0.n);
    const b = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld);
    res.push(`${name} SINKS into ${label(m)} (${c0.n} pts, ${(c0.d * 100).toFixed(1)} cm deep, around ${c.toArray().map((x) => x.toFixed(2)).join()}, box y ${b.min.y.toFixed(2)}-${b.max.y.toFixed(2)})`);
  }
  if (!opt.air && solids.length) {
    const seat = solidsBelow(pts, solids);
    if (seat > 0.055 && seat < 10) res.push(`${name} FLOATS ${((seat - 0.01) * 100).toFixed(1)} cm above nearest solid`);
  }
  return res;
}

export function check(i) {
  const t = i / FPS;
  const { info } = stage(t);
  W0.scene.updateMatrixWorld(true);
  const list = occluders(W0.scene);
  const out = { t: +t.toFixed(2), occl: [], clip: [], ik: [], miss: [], sink: [] };
  for (const [name, p, root] of info.subjects || []) {
    const d = p.clone().sub(camera.position), dist = d.length();
    ray.set(camera.position, d.normalize()); ray.near = 0; ray.far = Math.max(0.01, dist - 0.15);
    const hit = ray.intersectObjects(list, false).find((h) => !isUnder(h.object, root));
    if (hit) out.occl.push(`${name} by ${label(hit.object)} at ${hit.distance.toFixed(2)}/${dist.toFixed(2)}`);
  }
  for (const [name, p] of info.focus || []) {
    const ndc = p.clone().project(camera);
    if (Math.abs(ndc.x) > 0.90 || ndc.y > 0.85 || ndc.y < -0.90 || ndc.z > 1) {
      out.miss.push(`${name} out ndc=${ndc.x.toFixed(2)},${ndc.y.toFixed(2)}`);
    } else if (name === 'host_face' && (W0.captionY ?? 0.18) < 0.35 && ndc.y > 0.44 && CHUNKS.some((k) => t >= k.start && t < k.end)) {
      out.miss.push(`${name} under caption ndc=${ndc.x.toFixed(2)},${ndc.y.toFixed(2)}`);
    }
  }
  for (const [x, y] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const dir = new THREE.Vector3(x, y, 0.5).unproject(camera).sub(camera.position).normalize();
    ray.set(camera.position, dir); ray.near = 0; ray.far = 0.12;
    const hit = ray.intersectObjects(list, false)[0];
    if (hit) { out.clip.push(`${x},${y} ${label(hit.object)} ${hit.distance.toFixed(3)}`); break; }
  }
  for (const [name, root, opt] of info.actors || []) out.sink.push(...contact(name, root, list, opt || {}));
  const a = camSmooth(t), b = camSmooth(t + 1 / FPS);
  out.angv = +(THREE.MathUtils.radToDeg(a.look.clone().sub(a.pos).normalize().angleTo(b.look.clone().sub(b.pos).normalize())) * FPS).toFixed(1);
  out.speed = +(a.pos.distanceTo(b.pos) * FPS).toFixed(1);
  out.cam = [camera.position.x, camera.position.y, camera.position.z].map((x) => +x.toFixed(2));
  return out;
}

export function pose(i) { stage(i / FPS); W0.scene.updateMatrixWorld(true); }
