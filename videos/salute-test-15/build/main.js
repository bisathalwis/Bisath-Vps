import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { lerp, smooth, ramp, v3 } from './lib/core.js';
import { IKLOG } from './lib/act.js';
import { handheld } from './lib/cam.js';
import { buildSalute } from './lib/salute.js';

const W = 1080, H = 1920, FPS = 30;
export const DUR = 15;

let renderer, camera, composer, renderPass, bloom, out2d, outCtx, SC, EVENTS, LINES;

const HILITE = new Set(['GREETING...', 'CANNONS!', 'FIRE!', 'EMPTY', 'GUN!', 'NO', 'SMOKE!', 'MINUTES.', 'SKY', 'HARMLESS.', 'SALUTE...', 'WHY...']);
let CHUNKS = [];
function buildCaptions() {
  CHUNKS = [];
  for (const [key, start] of Object.entries(EVENTS.vo)) {
    if (!EVENTS.captioned.includes(key)) continue;
    const { text, duration } = LINES[key];
    const rate = EVENTS.rate?.[key] || 1;
    const dur = duration / rate;
    const words = text.toUpperCase().split(/\s+/);
    const wts = words.map((w) => w.length + 2 + (/[,.!?]$/.test(w) ? 3 : 0));
    const total = wts.reduce((a, b) => a + b, 0);
    let acc = 0;
    const times = words.map((w, i) => { const s = start + 0.03 + (acc / total) * dur * 0.94; acc += wts[i]; return s; });
    let i = 0;
    while (i < words.length) {
      const take = (i + 1 < words.length && !/[,.!?]$/.test(words[i]) && words[i].length + words[i + 1].length <= 12) ? 2 : 1;
      CHUNKS.push({ words: words.slice(i, i + take), start: times[i], end: i + take < words.length ? times[i + take] : start + dur + 0.18 });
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
  g.translate(W / 2, H * 0.72);
  g.scale(sc, sc);
  g.font = '900 104px Inter';
  g.textBaseline = 'middle';
  const widths = c.words.map((w) => g.measureText(w).width);
  const space = 26;
  const total = widths.reduce((a, b) => a + b, 0) + space * (c.words.length - 1);
  const fit = Math.min(1, (W - 90) / total);
  g.scale(fit, fit);
  let x = -total / 2;
  c.words.forEach((w, i) => {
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

export async function setup() {
  EVENTS = await (await fetch('events.json')).json();
  LINES = await (await fetch('audio/vo2/lines.json')).json();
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
  SC = buildSalute(renderer);
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  renderPass = new RenderPass(SC.scene, camera);
  composer.addPass(renderPass);
  bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.25, 0.4, 1.05);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  out2d = document.createElement('canvas');
  out2d.width = W; out2d.height = H;
  outCtx = out2d.getContext('2d');
  document.body.appendChild(out2d);
}

function stage(t) {
  const info = SC.update(t);
  const { pos, look, fov } = info.cam;
  const hh = handheld(t, SC.handheld ?? 1);
  camera.position.copy(pos).add(hh);
  camera.up.set(0, 1, 0);
  camera.lookAt(look.clone().add(hh));
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  return info;
}

function renderAt(t) {
  stage(t);
  renderer.toneMappingExposure = SC.exposure;
  [bloom.threshold, bloom.strength, bloom.radius] = SC.bloom;
  renderPass.scene = SC.scene;
  composer.render();
}

function subframes(t) {
  const a = SC.update(t).cam, b = SC.update(Math.min(DUR, t + 1 / FPS)).cam;
  const dp = a.pos.distanceTo(b.pos);
  const da = a.look.clone().sub(a.pos).normalize().angleTo(b.look.clone().sub(b.pos).normalize());
  const v = Math.max(dp / 0.3, da / 0.05);
  return v > 1.5 ? 3 : v > 0.9 ? 2 : 1;
}

export function renderFrame(i) {
  const t = i / FPS;
  const n = subframes(t);
  const g = outCtx;
  for (let k = 0; k < n; k++) {
    const tt = t + (n > 1 ? (k / (n - 1) - 0.5) * (0.45 / FPS) : 0);
    renderAt(Math.max(0, Math.min(DUR - 1e-4, tt)));
    g.globalAlpha = 1 / (k + 1);
    g.drawImage(renderer.domElement, 0, 0);
  }
  g.globalAlpha = 1;
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.62);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, `rgba(0,0,0,${SC.vignette})`);
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  // Subtle warm flash peak on cannon firing
  const flash = Math.max(0, 1 - Math.abs(t - 4.74) / 0.14) * 0.22;
  if (flash > 0.005) { g.fillStyle = `rgba(255,244,210,${flash})`; g.fillRect(0, 0, W, H); }
  const fade = EVENTS.loop ? 0 : smooth(ramp(t, DUR - 0.35, DUR));
  if (fade > 0) { g.fillStyle = `rgba(0,0,0,${fade})`; g.fillRect(0, 0, W, H); }
  drawCaption(g, t);
  return out2d.toDataURL('image/jpeg', 0.92);
}

const ray = new THREE.Raycaster();
let doubleSided = false;
function occluders(scene) {
  if (!doubleSided) {
    scene.traverse((o) => { if (o.isMesh && o.material && !o.userData.water) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.side = THREE.DoubleSide; }); });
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
  const t = i / FPS;
  IKLOG.length = 0;
  const info = stage(t);
  SC.scene.updateMatrixWorld(true);
  const list = occluders(SC.scene);
  const out = { t: +t.toFixed(2), occl: [], clip: [], ik: [...new Set(IKLOG)] };
  for (const [name, p, root] of info.subjects || []) {
    const d = p.clone().sub(camera.position);
    const dist = d.length();
    ray.set(camera.position, d.normalize());
    ray.near = 0; ray.far = dist - 0.12;
    const hit = ray.intersectObjects(list, false).find((h) => !isUnder(h.object, root));
    if (hit) out.occl.push(`${name} by ${label(hit.object)} at ${hit.distance.toFixed(2)}/${dist.toFixed(2)}`);
    const ndc = p.clone().project(camera);
    if (Math.abs(ndc.x) > 0.95 || Math.abs(ndc.y) > 0.95 || ndc.z > 1) out.occl.push(`${name} off-frame ndc=${ndc.x.toFixed(2)},${ndc.y.toFixed(2)}`);
  }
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
