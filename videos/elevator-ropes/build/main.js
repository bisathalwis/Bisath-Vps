import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { lerp, smooth, ramp, v3 } from './lib/core.js';
import { buildWorld, JOINS } from './lib/world.js';
import { makeFilmComposer } from './lib/real.js';
import { preloadPH } from './lib/ph.js';
import { loadHost } from './lib/hosthd.js';
// hidden joins: [{ t, kind: 'white' | 'dark' | 'whip' }] (whip: a directional blur smear, no flash) — the camera path is never smoothed across one
const segOf = (t) => { let lo = 0, hi = 1e9; for (const j of JOINS) { if (t < j.t) { hi = Math.min(hi, j.t - 0.001); } else lo = Math.max(lo, j.t + 0.011); } return [lo, hi]; };

const W = 1080, H = 1920, FPS = 30;
export let DUR = 60;

let grade = null;
let renderer, camera, composer, renderPass, bloom, out2d, outCtx, W0, EVENTS, LINES, WARP;

// optional retention edit: output time -> scene time (speed-ramped silent gaps, see warp.py). Off unless events.json has "warp": true.
function sceneT(o) {
  if (!WARP) return o;
  const x = Math.max(0, o) / WARP.dt, i = Math.min(Math.floor(x), WARP.scene.length - 2), f = Math.min(1, x - i);
  return WARP.scene[i] + (WARP.scene[i + 1] - WARP.scene[i]) * f;
}

// ---------------------------------------------------------------- captions
const HILITE = new Set(['BEAR', 'SOLDIER', 'RIDICULOUS', '1942', 'IRAN', 'CUB', 'WOJTEK', 'VODKA', 'GREW', 'BEER', 'CIGARETTES', 'ITALY', 'PROBLEM', 'ANIMALS', 'IDEA', 'PRIVATE', 'MONTE', 'CASSINO', 'CRATES', 'SHELLS', 'BATTLE', 'CORPORAL', 'BADGE', 'SHELL', 'EDINBURGH', 'ZOO', 'BOAT']);
const hi = (w) => (W0.hilite || HILITE).has(w.replace(/[^A-Z0-9$'-]/g, '').replace(/'S$/, ''));
let CHUNKS = [];
function buildCaptions() {
  CHUNKS = [];
  for (const [key, start] of Object.entries(EVENTS.vo)) {
    if (!EVENTS.captioned.includes(key)) continue;
    const { text, duration } = LINES[key];
    const rate = EVENTS.rate?.[key] || 1;
    const dur = duration / rate;
    const words = text.replace(/\?!/g, '?').toUpperCase().split(/\s+/);
    const wts = words.map((w) => w.length + 2 + (/[,.!?]$/.test(w) ? 3 : 0));
    const total = wts.reduce((a, b) => a + b, 0);
    let acc = 0;
    let times = words.map((w, i) => { const s = start + 0.05 + (acc / total) * dur * 0.94; acc += wts[i]; return s; });
    // voice.py v2 stores the real spoken word times: use them when they line up word for word with the caption
    const heard = LINES[key].words;
    if (heard && heard.length === words.length) times = heard.map(([, a]) => start + a / rate);
    let i = 0;
    while (i < words.length) {
      const take = (i + 1 < words.length && !/[,.!?]$/.test(words[i]) && words[i].length + words[i + 1].length <= 12) ? 2 : 1;
      CHUNKS.push({ words: words.slice(i, i + take), start: times[i], end: i + take < words.length ? times[i + take] : start + dur + 0.25 });
      i += take;
    }
  }
}
function drawCaption(g, t) {
  if (t > 43.66) return;                                                            // he falls back through the caption zone here
  const c = CHUNKS.find((k) => t >= k.start && t < k.end);
  if (!c) return;
  const age = t - c.start;
  const sc = age < 0.06 ? lerp(0.75, 1.12, age / 0.06) : age < 0.14 ? lerp(1.12, 1.0, (age - 0.06) / 0.08) : 1;
  g.save();
  g.translate(W / 2, H * 0.2);  // captions on top (standing rule from episode 17)
  g.scale(sc, sc);
  g.font = '900 104px Inter';
  g.textBaseline = 'middle';
  const widths = c.words.map((w) => g.measureText(w).width);
  const space = 26;
  let total = widths.reduce((a, b) => a + b, 0) + space * (c.words.length - 1);
  const fit = Math.min(1, (W - 90) / total);
  g.scale(fit, fit);
  let x = -total / 2;
  c.words.forEach((w, i) => {
    g.lineJoin = 'round';
    g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 18; g.shadowOffsetY = 8;
    g.lineWidth = 22; g.strokeStyle = '#000';
    g.strokeText(w, x, 0);
    g.shadowColor = 'transparent';
    g.fillStyle = hi(w) ? '#ffd400' : '#ffffff';
    g.fillText(w, x, 0);
    x += widths[i] + space;
  });
  g.restore();
}

// hook title at the top (W0.title): fully visible on frame 1 (the feed preview), out by hold + out
function drawTitle(g, t) {
  const T = W0.title;
  if (!T) return;
  const a = Math.max(1 - smooth(ramp(t, T.hold, T.hold + T.out)), EVENTS.loop ? smooth(ramp(t, DUR - 0.3, DUR)) : 0);
  if (a < 0.003) return;
  g.save();
  g.globalAlpha = a;
  g.translate(W / 2, H * 0.165);
  const pulse = 1 + 0.025 * Math.sin(t * 9) * (t < T.hold ? 1 : 0);
  g.scale(pulse, pulse);
  g.font = '900 112px Inter'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  T.lines.forEach((line, li) => {
    const words = line.split(' ');
    const ws = words.map((w) => g.measureText(w).width), sp = 30;
    const total = ws.reduce((x, y) => x + y, 0) + sp * (words.length - 1);
    const fit = Math.min(1, (W - 80) / total);
    g.save(); g.translate(0, li * 132); g.scale(fit, fit);
    let x = -total / 2;
    words.forEach((w, i) => {
      g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 22; g.shadowOffsetY = 10;
      g.lineWidth = 26; g.strokeStyle = '#000'; g.strokeText(w, x, 0);
      g.shadowColor = 'transparent';
      g.fillStyle = T.hi.includes(w) ? '#ffd400' : '#ffffff'; g.fillText(w, x, 0);
      x += ws[i] + sp;
    });
    g.restore();
  });
  g.restore();
}


// comment prompt during the last line (W0.cta): the thumbnail pill style, drawn in the render, gone before the loop point
function drawCta(g, t) {
  const C = W0.cta;
  if (!C) return;
  const a = smooth(ramp(t, C.t0, C.t0 + 0.25)) * (1 - smooth(ramp(t, C.t1 - 0.3, C.t1)));
  if (a < 0.003) return;
  const age = t - C.t0, sc = age < 0.12 ? lerp(0.7, 1.08, age / 0.12) : age < 0.24 ? lerp(1.08, 1.0, (age - 0.12) / 0.12) : 1 + 0.015 * Math.sin(t * 7);
  g.save(); g.globalAlpha = a; g.translate(W / 2, C.y || 1495); g.scale(sc, sc);
  g.font = '900 54px Inter, "Noto Color Emoji"'; g.textBaseline = 'middle'; g.textAlign = 'center';
  const lh = 62, w = Math.max(...C.lines.map((l) => g.measureText(l).width)) + 90, h = lh * C.lines.length + 30;
  const pill = (x, y, ww, hh, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + ww, y, x + ww, y + hh, r); g.arcTo(x + ww, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + ww, y, r); g.closePath(); };
  g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 24; g.shadowOffsetY = 10;
  pill(-w / 2, -h / 2, w, h, 42); g.fillStyle = '#FF3B4E'; g.fill();
  g.shadowColor = 'transparent'; g.lineWidth = 10; g.strokeStyle = '#ffffff'; g.stroke();
  g.fillStyle = '#ffffff';
  C.lines.forEach((l, i) => g.fillText(l, 0, -h / 2 + 15 + lh * (i + 0.5) + 3));
  g.restore();
}

// ---------------------------------------------------------------- setup
export async function setup() {
  EVENTS = await (await fetch('events.json')).json();
  DUR = EVENTS.scene_end ?? 60;
  LINES = await (await fetch('audio/vo/lines.json')).json();
  WARP = EVENTS.warp ? await (await fetch('warp.json')).json() : null;
  buildCaptions();
  await document.fonts.load('900 104px Inter');
  renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  camera = new THREE.PerspectiveCamera(50, W / H, 0.03, 9000);
  await preloadPH();   // photo textures + HDR skies (Poly Haven, CC0) before the world is built
  MOTION = await fetch('./motion.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));   // node render.js motion motion.json all
  const [HOSTD, GUARDD] = await Promise.all([loadHost('./assets/host'), loadHost('./assets/guard')]);
  W0 = buildWorld(renderer, EVENTS, LINES, HOSTD, GUARDD);
  window.__W0 = W0;
  // the realistic film finish (episode 9 on): AgX, GTAO, depth of field, bloom, grain / heat vision / glare
  const F = makeFilmComposer(renderer, W0.scene, camera, W, H, { ao: !window.__fast, dof: true });
  composer = F.comp; bloom = F.bloom; grade = F;
  out2d = document.createElement('canvas');
  out2d.width = W; out2d.height = H;
  outCtx = out2d.getContext('2d');
  document.body.appendChild(out2d);
}

// ---------------------------------------------------------------- butter-smooth camera
// Gaussian-smoothed key path (never across the hidden join), plus a gentle multi-octave handheld float.
const TAPS = 9, SIG = 0.09;
function camSmooth(t) {
  if (W0.camExact && W0.camExact(t)) return W0.camRaw(t);   // a camera riding a curve: smoothing would pull it off its subject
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
function float3(t, f, p) { return Math.sin(t * f + p) * 0.55 + Math.sin(t * f * 2.17 + p * 1.3) * 0.3 + Math.sin(t * f * 4.9 + p * 2.1) * 0.15; }

function stage(t) {
  let c = camSmooth(t);
  if (window.__camMod) c = window.__camMod(t, c);  // thumbnail stills: reframe the camera (off for the video)
  const dist = c.pos.distanceTo(c.look);
  const amp = 0.0035 * dist; // <= ~0.2 deg of rotation
  const hh = new THREE.Vector3(float3(t, 0.9, 0.3), float3(t, 0.7, 1.9), float3(t, 0.8, 4.1)).multiplyScalar(amp);
  camera.position.copy(c.pos);
  camera.up.set(0, 1, 0);
  camera.lookAt(c.look.clone().add(hh));
  if (c.roll) camera.rotateZ(c.roll); // dutch tilt (radians), keyed per shot
  camera.fov = c.fov;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  const info = W0.update(t, camera);
  return { info };
}

function renderAt(t) {
  const { info } = stage(t);
  renderer.toneMappingExposure = W0.exposure(t);
  [bloom.threshold, bloom.strength, bloom.radius] = typeof W0.bloom === 'function' ? W0.bloom(t) : W0.bloom;
  const P = W0.post ? W0.post(t) : {};
  const U = grade.finish.uniforms;
  U.uSeed.value = (t * 37.13) % 10; U.uTime.value = t;
  U.uThermal.value = P.thermal || 0; U.uWarp.value = P.warp || 0; U.uGlare.value = P.glare || 0; U.uSat.value = P.sat ?? 1.0;
  if (grade.bokeh) { grade.bokeh.uniforms.focus.value = info.focusDist || 4; grade.bokeh.uniforms.aperture.value = P.aperture ?? 0.0012; }
  composer.render();
}

// motion blur on every frame: a 180-degree shutter sampled by 4-6 sub-frames (more when the image moves fast)
function subframes(t) {
  const a = camSmooth(t), b = camSmooth(t + 1 / FPS);
  const dp = a.pos.distanceTo(b.pos) / Math.max(0.5, a.pos.distanceTo(a.look));
  const da = a.look.clone().sub(a.pos).normalize().angleTo(b.look.clone().sub(b.pos).normalize());
  const v = Math.max(dp / 0.02, da / 0.01);
  return v > 10 ? 16 : v > 6 ? 12 : v > 2.5 ? 7 : v > 1 || t < 3.8 || t > 43.5 ? 4 : 3;
}

let MOTION = {};
// object motion: how many pixels the fastest hand, limb or small prop crosses in one frame (bones, and the box corners of small meshes)
export function motion(i) {
  const grab = (t) => {
    stage(Math.max(0, Math.min(DUR - 1e-4, t))); W0.scene.updateMatrixWorld(true); camera.updateMatrixWorld(true); const M = new Map(), q = new THREE.Vector3();
    const put = (k, v) => { q.copy(v).applyMatrix4(camera.matrixWorldInverse); if (q.z > -0.05) return; q.applyMatrix4(camera.projectionMatrix); if (Math.abs(q.x) < 1.05 && Math.abs(q.y) < 1.05) M.set(k, [(q.x + 1) * W / 2, (1 - q.y) * H / 2]); };
    const walk = (o) => {
      if (!o.visible) return;
      if (o.isBone) put(o.uuid, q.setFromMatrixPosition(o.matrixWorld).clone());
      else if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.userData.ground && !o.userData.room && o.geometry.attributes.position) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox;
        const c = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => new THREE.Vector3(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).applyMatrix4(o.matrixWorld));
        if (c[0].distanceTo(c[7]) < 0.6) c.forEach((v, k) => put(o.uuid + k, v));
      }
      o.children.forEach(walk);
    };
    walk(W0.scene); return M;
  };
  const t = i / FPS, d = 0.25 / FPS, A = grab(t - d), B = grab(t + d); let m = 0, who = '';
  for (const [k, p] of A) { const r = B.get(k); if (!r) continue; const l = 2 * Math.hypot(p[0] - r[0], p[1] - r[1]); if (l > m) { m = l; who = k; } }
  const o = W0.scene.getObjectByProperty('uuid', who.slice(0, 36)); return { px: Math.round(m), who: o ? o.name || (o.parent && o.parent.name) || o.type : '' };
}

export function renderFrame(i) {
  const o = i / FPS, t = sceneT(o);
  const still = window.__still || JOINS.some((j) => Math.abs(t - j.t) < 0.05), nc = still ? 1 : subframes(t), px = still ? 0 : (MOTION[i] || { px: 0 }).px;
  const sh = nc >= 10 ? 0.9 : nc > 4 ? 0.5 : 0.28, n = px > 90 ? Math.max(nc, Math.min(14, Math.ceil(px * sh / 9) + 1)) : nc;   // a fast hand gets a sub-frame every 9 px, so its blur has no steps
  const g = outCtx; renderer.shadowMap.autoUpdate = false;                          // shadows once per frame: they move less than a texel between sub-frames
  for (let k = 0; k < n; k++) {
    renderer.shadowMap.needsUpdate = k === 0 || px > 200;
    const tt = sceneT(o + (n > 1 ? (k / (n - 1) - 0.5) * (sh / FPS) : 0));
    renderAt(Math.max(0, Math.min(DUR - 1e-4, tt)));
    g.globalAlpha = 1 / (k + 1);
    g.drawImage(renderer.domElement, 0, 0);
  }
  g.globalAlpha = 1;
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.62);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, `rgba(0,0,0,${W0.vignette})`);
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  // hidden joins: a white flash or a dip through darkness, the camera keeps moving through it
  for (const j of JOINS) {
    if (j.kind === 'whip') continue;
    const a = t < j.t ? smooth(ramp(t, j.t - (j.pre ?? 0.22), j.t)) : 1 - smooth(ramp(t, j.t, j.t + (j.post ?? 0.3)));
    if (a > 0.001 && Math.abs(t - j.t) < 0.5) { g.fillStyle = j.kind === 'dark' ? `rgba(6,5,4,${a})` : `rgba(255,252,240,${a})`; g.fillRect(0, 0, W, H); }
  }
  // whip joins: a directional smear (the camera is already whipping on both sides; the jump hides in the blur)
  for (const j of JOINS) {
    if (j.kind !== 'whip') continue;
    const a = t < j.t ? smooth(ramp(t, j.t - (j.pre ?? 0.12), j.t)) : 1 - smooth(ramp(t, j.t, j.t + (j.post ?? 0.14)));
    if (a < 0.01 || Math.abs(t - j.t) > 0.5) continue;
    const tmp = smearCanvas(); const tg = tmp.getContext('2d'); tg.globalAlpha = 1; tg.drawImage(out2d, 0, 0);
    const n = 12, L = a * W * 0.34, dx = Math.cos(j.dir ?? 0), dy = Math.sin(j.dir ?? 0);
    for (let k = 0; k < n; k++) { const o = (k / (n - 1) - 0.5) * L; g.globalAlpha = 1 / (k + 1); g.drawImage(tmp, o * dx, o * dy); }
    g.globalAlpha = 1;
    g.fillStyle = `rgba(255,255,255,${0.12 * a})`; g.fillRect(0, 0, W, H);
  }
  const fade = EVENTS.loop ? 0 : smooth(ramp(t, DUR - 0.35, DUR));
  if (fade > 0) { g.fillStyle = `rgba(0,0,0,${fade})`; g.fillRect(0, 0, W, H); }
  if (!window.__clean) { if (W0.overlay) W0.overlay(g, t, W, H); drawTitle(g, t); drawCaption(g, t); drawCta(g, t); }  // __clean: thumbnail stills without title or captions
  return out2d.toDataURL('image/jpeg', 0.92);
}

let _smear = null;
function smearCanvas() { if (!_smear) { _smear = document.createElement('canvas'); _smear.width = W; _smear.height = H; } return _smear; }

// ---------------------------------------------------------------- verification
const ray = new THREE.Raycaster();
function occluders(scene) {
  { scene.traverse((o) => { if (o.isMesh && o.material && !o.material.isShaderMaterial) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.side = THREE.DoubleSide; }); }); }   // every call: props join the scene late, and a one-sided mesh fails the parity test silently
  const list = [];
  scene.traverse((o) => {
    let vis = true;
    for (let p = o; p; p = p.parent) if (!p.visible) { vis = false; break; }
    if (vis && o.isMesh && !o.isSkinnedMesh && !o.userData.noOcclude && !(o.material && o.material.transparent && o.material.opacity < 0.5) && !(o.material && o.material.isShaderMaterial)) list.push(o);
  });
  return list;
}
const isUnder = (o, root) => { for (let p = o; p; p = p.parent) if (p === root) return true; return false; };
const label = (o) => { const n = []; for (let p = o; p && n.length < 4; p = p.parent) n.push(p.name || p.type); const w = o.getWorldPosition(new THREE.Vector3()); return `${n.join('<')}@${w.x.toFixed(1)},${w.y.toFixed(1)},${w.z.toFixed(1)}`; };
let prevAng = null;
const _samp = new WeakMap(), UPV = new THREE.Vector3(0, 1, 0), DNV = new THREE.Vector3(0, -1, 0);
function bodyPoints(root) {
  const pts = [];
  root.traverse((m) => {
    if (!m.isMesh || !m.geometry?.attributes?.position || ['hair', 'beard', 'brow'].includes(m.name) || m.userData.noBody) return;
    for (let p = m; p; p = p.parent) if (!p.visible) return;
    const mat = Array.isArray(m.material) ? m.material[0] : m.material;
    if (mat && (mat.depthWrite === false || (mat.transparent && mat.opacity < 0.5))) return;   // contact shadow, lenses
    const pos = m.geometry.attributes.position;
    let idx = _samp.get(m.geometry);
    if (!idx) { idx = []; const src = m.geometry.index, tot = src ? src.count : pos.count, n = Math.min(m.isSkinnedMesh ? 420 : 24, tot), st = tot / n; for (let k = 0; k < n; k++) { const q = Math.floor(k * st); idx.push(src ? src.getX(q) : q); } _samp.set(m.geometry, idx); }
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const c = m.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(m.matrixWorld);
    for (const i of idx) { const v = m.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(m.matrixWorld); if (m.isSkinnedMesh) { pts.push(v); continue; } const d = c.clone().sub(v); const L = d.length(); if (L > 0.015) v.addScaledVector(d, 0.015 / L); pts.push(v); }
  });
  return pts;
}
const DIRS = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].map((q) => new THREE.Vector3(...q)), soft = (m) => { for (let p = m; p; p = p.parent) if (/foam/i.test(p.name)) return true; return false; };
function solidsBelow(pts, solids) {   // the smallest gap from the body down to any solid under it (a seat, a step)
  let best = Infinity;
  for (const p of [...pts].sort((a, b) => a.y - b.y).slice(0, 40)) { ray.near = 0; ray.far = 2; ray.set(p, DNV); const h = ray.intersectObjects(solids, false)[0]; if (h) best = Math.min(best, h.distance); }
  return best;
}
function contact(name, root, list, opt) {
  const res = [];
  root.updateMatrixWorld(true);
  const pts = bodyPoints(root);
  if (!pts.length) return res;
  if (opt.bite) for (let k = pts.length - 1; k >= 0; k--) if (pts[k].distanceTo(opt.bite) < 0.075) pts.splice(k, 1);   // a mouth on food: only the lips and teeth are let off
  const abox = new THREE.Box3().setFromPoints(pts).expandByScalar(0.02);
  const solids = list.filter((m) => !m.userData.ground && !m.userData.room && !m.isInstancedMesh && !isUnder(m, root) && (() => { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); return m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld).intersectsBox(abox); })());
  const count = new Map();
  for (const p of pts) for (const m of solids) {
    ray.near = 0; ray.far = Infinity;
    ray.set(p, UPV); const up = ray.intersectObject(m, false).length; if (!(up & 1)) continue;
    ray.set(p, DNV); const dn = ray.intersectObject(m, false).length; if (!(dn & 1)) continue;
    let dep = Infinity; for (const d of DIRS) { ray.set(p, d); const h = ray.intersectObject(m, false)[0]; if (h) dep = Math.min(dep, h.distance); }
    if (dep < (soft(m) ? 0.014 : 0.004)) continue;                                  // skin and foam squash a little where they press; more than that is a pass-through
    const c0 = count.get(m) || { n: 0, p: new THREE.Vector3() }; c0.n++; c0.d = Math.max(c0.d || 0, dep); c0.p.add(p); count.set(m, c0);
  }
  for (const [m, c0] of count) { const c = c0.p.divideScalar(c0.n), b = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); res.push(`${name} SINKS into ${label(m)} (${c0.n} pts, ${(c0.d * 100).toFixed(1)} cm deep, around ${c.toArray().map((x) => x.toFixed(2)).join()}, box y ${b.min.y.toFixed(2)}-${b.max.y.toFixed(2)} z ${b.min.z.toFixed(2)}-${b.max.z.toFixed(2)})`); }
  // hollow sets (userData.room: a mouth, a dome, a tube) are the other way round: being inside is right, poking out through the wall is the error
  for (const m of list) {
    if (!m.userData.room || !m.geometry.boundingBox?.clone().applyMatrix4(m.matrixWorld).intersectsBox(abox)) continue;
    let n = 0, all = 0;
    for (let k = 0; k < pts.length; k += 8) { all++; ray.near = 0; ray.far = Infinity; ray.set(pts[k], UPV); if (ray.intersectObject(m, false).length & 1) continue; ray.set(pts[k], DNV); if (!(ray.intersectObject(m, false).length & 1)) n++; }
    if (n) res.push(`${name} POKES OUT of ${label(m)} (${n}/${all} pts)`);
  }
  // ground: the 16 lowest points against the rendered ground straight below them
  const grounds = [];
  W0.scene.traverse((o) => { if (o.isMesh && o.userData.ground) { for (let p = o; p; p = p.parent) if (!p.visible) return; grounds.push(o); } });
  if (grounds.length) {
    let worst = 0, lowest = Infinity, gAt = 0;
    for (const p of [...pts].sort((a, b) => a.y - b.y).slice(0, 16)) {
      ray.near = 0; ray.far = Infinity; ray.set(p.clone().add(new THREE.Vector3(0, 3, 0)), DNV);
      const h = ray.intersectObjects(grounds, false)[0];
      if (h && p.y < h.point.y - 0.002) worst = Math.max(worst, h.point.y - p.y);
      if (h && p.y - h.point.y < lowest) { lowest = p.y - h.point.y; gAt = h.point.y; }
    }
    if (worst > 0) res.push(`${name} SINKS ${(worst * 100).toFixed(1)} cm below the ground`);
    // and the opposite: unless the shot says they are jumping, the lowest point rests on something (ground or a seat) within 4 cm
    if (!opt.air && lowest > 0.04 + 0.015) { const seat = solidsBelow(pts, solids); if (seat > 0.04 + 0.015) res.push(`${name} FLOATS ${((Math.min(lowest, seat) - 0.015) * 100).toFixed(1)} cm above what it stands or sits on`); }
  }
  return res;
}
export function check(i) {
  const t = sceneT(i / FPS);
  const { info } = stage(t);
  W0.scene.updateMatrixWorld(true);
  const list = occluders(W0.scene);
  const out = { t: +t.toFixed(2), occl: [], clip: [], ik: [], miss: [] };
  for (const [name, p, root] of info.subjects || []) {
    const d = p.clone().sub(camera.position);
    const dist = d.length();
    ray.set(camera.position, d.normalize());
    ray.near = 0; ray.far = dist - 0.15;
    const hit = ray.intersectObjects(list, false).find((h) => !isUnder(h.object, root));
    if (hit) out.occl.push(`${name} by ${label(hit.object)} at ${hit.distance.toFixed(2)}/${dist.toFixed(2)}`);
    const ndc = p.clone().project(camera);
    if (Math.abs(ndc.x) > 0.9 || Math.abs(ndc.y) > 0.9 || ndc.z > 1) out.occl.push(`${name} off-frame ndc=${ndc.x.toFixed(2)},${ndc.y.toFixed(2)}`);
  }
  for (const [name, p, root, need] of info.focus || []) {
    const ndc = p.clone().project(camera);
    const lim = need || 0.8;
    if (Math.abs(ndc.x) > lim || ndc.y > lim || ndc.y < -0.86 || ndc.z > 1) { out.miss.push(`${name} out ndc=${ndc.x.toFixed(2)},${ndc.y.toFixed(2)} p=${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`); continue; }
    if (ndc.y > 0.49 && ndc.y < 0.71 && Math.abs(ndc.x) < 0.42 && CHUNKS.some((k) => t >= k.start && t < k.end)) out.miss.push(`${name} under caption ndc=${ndc.x.toFixed(2)},${ndc.y.toFixed(2)}`);
    if (W0.title && t < W0.title.hold + W0.title.out && ndc.y > 0.42) out.miss.push(`${name} under title`);
    const d = p.clone().sub(camera.position), dist = d.length();
    ray.set(camera.position, d.normalize()); ray.near = 0; ray.far = dist - 0.1;
    const hit = ray.intersectObjects(list, false).find((h) => !root || !isUnder(h.object, root));
    if (hit) out.miss.push(`${name} blocked by ${label(hit.object)} at ${hit.distance.toFixed(2)}/${dist.toFixed(2)}`);
    out.focus = (out.focus || 0) + 1;
  }
  for (const [x, y] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const dir = new THREE.Vector3(x, y, 0.5).unproject(camera).sub(camera.position).normalize();
    ray.set(camera.position, dir);
    ray.near = 0; ray.far = 0.12;
    const hit = ray.intersectObjects(list, false)[0];
    if (hit) { out.clip.push(`${x},${y} ${label(hit.object)} ${hit.distance.toFixed(3)}`); break; }
  }
  // CONTACT TEST (standing rule from episode 9): a character never sinks into an object or the ground.
  // Points over every body mesh (pulled 1.5 cm inward, so touching is fine) must not be inside any nearby solid mesh
  // (ray parity up AND down), and the lowest points must not be below the rendered ground (meshes flagged userData.ground).
  out.sink = [];
  for (const [name, root, opt] of info.actors || []) out.sink.push(...contact(name, root, list, opt || {}));
  // camera smoothness: angular speed (deg/s) of the view direction
  const a = camSmooth(t), b = camSmooth(t + 1 / FPS);
  out.angv = +(THREE.MathUtils.radToDeg(a.look.clone().sub(a.pos).normalize().angleTo(b.look.clone().sub(b.pos).normalize())) * FPS).toFixed(1);
  out.speed = +(a.pos.distanceTo(b.pos) * FPS).toFixed(1);
  out.cam = [camera.position.x, camera.position.y, camera.position.z].map((x) => +x.toFixed(2));
  void prevAng;
  return out;
}
