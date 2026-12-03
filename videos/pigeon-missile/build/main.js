import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { lerp, smooth, ramp, v3 } from './lib/core.js';
import { IKLOG } from './lib/act.js';
import { handheld } from './lib/cam.js';
import { buildLab } from './lib/lab.js';
import { buildSky } from './lib/sky.js';

const W = 1080, H = 1920, FPS = 30;
export let DUR = 60;
const CUT1 = 25.25, CUT2 = 36.1; // hidden joins: into the cone screen (glow), out of the training screen (white)

let renderer, camera, composer, renderPass, bloom, out2d, outCtx, SC = {}, EVENTS, LINES, WARP;

// optional retention edit: output time -> scene time (speed-ramped silent gaps, see warp.py). Off unless events.json has "warp": true.
function sceneT(o) {
  if (!WARP) return o;
  const x = Math.max(0, o) / WARP.dt, i = Math.min(Math.floor(x), WARP.scene.length - 2), f = Math.min(1, x - i);
  return WARP.scene[i] + (WARP.scene[i + 1] - WARP.scene[i]) * f;
}

// ---------------------------------------------------------------- captions
const HILITE = new Set(['MISSILE', 'PIGEONS', 'JOKE', 'SKINNER', 'SEED', 'SHIPS', 'OVER', 'SECRET', 'THREE', 'LENS', 'SCREEN', 'LEFT', 'FINS', 'TARGET', 'DISTRACTED', 'TWO', 'AGREE', 'CENTRE', 'BRASS', 'CANCELLED', 'WEIRD', 'NAVY', 'ELECTRONICS', 'BIRDS', 'TRUE']);
const hi = (w) => HILITE.has(w.replace(/[^A-Z'-]/g, '').replace(/'S$/, ''));
let CHUNKS = [];
function buildCaptions() {
  CHUNKS = [];
  for (const [key, start] of Object.entries(EVENTS.vo)) {
    if (!EVENTS.captioned.includes(key)) continue;
    const { text, duration } = LINES[key];
    const rate = EVENTS.rate?.[key] || 1;
    const dur = duration / rate;
    const words = text.replace(/\?!/g, '?').replace('B. F.', 'B.F.').toUpperCase().split(/\s+/);
    const wts = words.map((w) => w.length + 2 + (/[,.!?]$/.test(w) ? 3 : 0));
    const total = wts.reduce((a, b) => a + b, 0);
    let acc = 0;
    const times = words.map((w, i) => { const s = start + 0.05 + (acc / total) * dur * 0.94; acc += wts[i]; return s; });
    let i = 0;
    while (i < words.length) {
      const take = (i + 1 < words.length && !/[,.!?]$/.test(words[i]) && words[i].length + words[i + 1].length <= 12) ? 2 : 1;
      CHUNKS.push({ words: words.slice(i, i + take), start: times[i], end: i + take < words.length ? times[i + take] : start + dur + 0.25 });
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
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 3000);
  SC.lab = buildLab(renderer);
  SC.sky = buildSky(renderer);
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  renderPass = new RenderPass(SC.lab.scene, camera);
  composer.addPass(renderPass);
  bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.25, 0.4, 1.05);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  out2d = document.createElement('canvas');
  out2d.width = W; out2d.height = H;
  outCtx = out2d.getContext('2d');
  document.body.appendChild(out2d);
}

function sceneAt(t) { return t < CUT1 ? SC.lab : t < CUT2 ? SC.sky : SC.lab; }

// pose everything for time t and aim the camera; returns {S, info}
function stage(t) {
  const S = sceneAt(t);
  const info = S.update(t);
  const { pos, look, fov } = info.cam;
  const hh = handheld(t, S.handheld ?? 1);
  camera.position.copy(pos).add(hh);
  camera.up.set(0, 1, 0);
  camera.lookAt(look.clone().add(hh));
  if (info.cam.roll) camera.rotateZ(info.cam.roll);
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  return { S, info };
}

function renderAt(t) {
  const { S } = stage(t);
  renderer.toneMappingExposure = S.exposure;
  [bloom.threshold, bloom.strength, bloom.radius] = S.bloom;
  renderPass.scene = S.scene;
  composer.render();
}

// motion-blur sub-frames where the camera moves fast (deterministic per frame)
function subframes(t) {
  if (sceneAt(t) === SC.sky) return 1; // camera rides the missile: per-subframe re-posing ghosts the close-ups
  const a = sceneAt(t).update(t).cam, b = sceneAt(t + 1 / FPS).update(t + 1 / FPS).cam;
  const dp = a.pos.distanceTo(b.pos);
  const da = a.look.clone().sub(a.pos).normalize().angleTo(b.look.clone().sub(b.pos).normalize());
  const v = Math.max(dp / 0.3, da / 0.05);
  return v > 1.5 ? 4 : v > 0.8 ? 3 : 1;
}

export function renderFrame(i) {
  const o = i / FPS, t = sceneT(o);
  const n = subframes(t);
  const g = outCtx;
  for (let k = 0; k < n; k++) {
    const tt = sceneT(o + (n > 1 ? (k / (n - 1) - 0.5) * (0.5 / FPS) : 0));
    renderAt(Math.max(0, Math.min(DUR - 1e-4, tt)));
    g.globalAlpha = 1 / (k + 1);
    g.drawImage(renderer.domElement, 0, 0);
  }
  g.globalAlpha = 1;
  const S = sceneAt(t);
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.62);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, `rgba(0,0,0,${S.vignette})`);
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  // hatch join: black; porthole join: white
  const black = t < CUT1 ? smooth(ramp(t, CUT1 - 0.2, CUT1)) : 1 - smooth(ramp(t, CUT1, CUT1 + 0.25));
  if (black > 0.001 && Math.abs(t - CUT1) < 0.3) { g.fillStyle = `rgba(225,238,255,${black})`; g.fillRect(0, 0, W, H); }
  const white = t < CUT2 ? smooth(ramp(t, CUT2 - 0.22, CUT2)) : 1 - smooth(ramp(t, CUT2, CUT2 + 0.3));
  if (white > 0.001 && Math.abs(t - CUT2) < 0.35) { g.fillStyle = `rgba(246,251,255,${white})`; g.fillRect(0, 0, W, H); }
  // end fade
  // "loop": true in events.json = no fade: the last frame runs straight back into the hook on replay
  const fade = EVENTS.loop ? 0 : smooth(ramp(t, DUR - 0.35, DUR));
  if (fade > 0) { g.fillStyle = `rgba(0,0,0,${fade})`; g.fillRect(0, 0, W, H); }
  drawCaption(g, t);
  return out2d.toDataURL('image/jpeg', 0.92);
}

// ---------------------------------------------------------------- verification
const ray = new THREE.Raycaster();
let doubleSided = false;
function occluders(scene) {
  if (!doubleSided) {
    for (const s of Object.values(SC)) s.scene.traverse((o) => { if (o.isMesh && o.material && !o.userData.water) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.side = THREE.DoubleSide; }); });
    doubleSided = true;
  }
  const list = [];
  scene.traverse((o) => {
    let vis = true;
    for (let p = o; p; p = p.parent) if (!p.visible) { vis = false; break; }
    if (vis && o.isMesh && !o.userData.noOcclude && !o.userData.water && !(o.material && o.material.transparent && o.material.opacity < 0.5)) list.push(o);
  });
  return list;
}
const isUnder = (o, root) => { for (let p = o; p; p = p.parent) if (p === root) return true; return false; };
const label = (o) => { const n = []; for (let p = o; p && n.length < 4; p = p.parent) n.push(p.name || p.type); const w = o.getWorldPosition(v3()); return `${n.join('<')}@${w.x.toFixed(1)},${w.y.toFixed(1)},${w.z.toFixed(1)}`; };
export function check(i) {
  const t = sceneT(i / FPS);
  IKLOG.length = 0;
  const { S, info } = stage(t);
  S.scene.updateMatrixWorld(true);
  const list = occluders(S.scene);
  const out = { t: +t.toFixed(2), occl: [], clip: [], ik: [...new Set(IKLOG)] };
  for (const [name, p, root] of info.subjects || []) {
    const d = p.clone().sub(camera.position);
    const dist = d.length();
    ray.set(camera.position, d.normalize());
    ray.near = 0; ray.far = dist - 0.12;
    const hit = ray.intersectObjects(list, false).find((h) => !isUnder(h.object, root));
    if (hit) out.occl.push(`${name} by ${label(hit.object)} at ${hit.distance.toFixed(2)}/${dist.toFixed(2)}`);
    // is the subject inside the frame?
    const ndc = p.clone().project(camera);
    if (Math.abs(ndc.x) > 0.95 || Math.abs(ndc.y) > 0.95 || ndc.z > 1) out.occl.push(`${name} off-frame ndc=${ndc.x.toFixed(2)},${ndc.y.toFixed(2)}`);
  }
  // something big and out of focus filling the middle of the frame (not one of the shot's subjects)
  const roots = (info.subjects || []).map((s) => s[2]).filter(Boolean);
  let nearHits = 0, nearName = '';
  for (const [x, y] of [[0, 0], [-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) {
    const dir = v3(x, y, 0.5).unproject(camera).sub(camera.position).normalize();
    ray.set(camera.position, dir);
    ray.near = 0; ray.far = 0.45;
    const hit = ray.intersectObjects(list, false).find((h) => !roots.some((r) => isUnder(h.object, r)));
    if (hit) { nearHits++; nearName = label(hit.object); }
  }
  if (nearHits >= 3) out.clip.push(`NEAR ${nearHits}/5 ${nearName}`);
  for (const [x, y] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const dir = v3(x, y, 0.5).unproject(camera).sub(camera.position).normalize();
    ray.set(camera.position, dir);
    ray.near = 0; ray.far = 0.16;
    const hit = ray.intersectObjects(list, false)[0];
    if (hit) { out.clip.push(`${x},${y} ${label(hit.object)} ${hit.distance.toFixed(3)}`); break; }
  }
  return out;
}
