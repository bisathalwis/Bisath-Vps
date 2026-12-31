import * as THREE from 'three';
import { lerp, smooth, ramp } from './lib/core.js';
import { buildWorld, JOINS } from './lib/world.js';
import { makeFilm } from './lib/film.js';
import { loadHost } from './lib/hosthd.js';

const segOf = (t) => {
  let lo = 0, hi = 1e9;
  for (const j of JOINS) {
    if (t < j.t) hi = Math.min(hi, j.t - 0.001);
    else lo = Math.max(lo, j.t + 0.011);
  }
  return [lo, hi];
};

const W = 1080, H = 1920, FPS = 30;
export let DUR = 46.11;

let film = null, SAMPLES = 32;
let renderer, camera, out2d, outCtx, W0, EVENTS, LINES;

let CHUNKS = [];
function buildCaptions() {
  CHUNKS = [];
  for (const [key, start] of Object.entries(EVENTS.vo)) {
    if (!EVENTS.captioned.includes(key)) continue;
    const { text, duration } = LINES[key];
    const words = text.replace(/\?!/g, '?').toUpperCase().split(/\s+/);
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
      const take = (i + 1 < words.length && !/[,.!?]$/.test(words[i]) && words[i].length + words[i + 1].length <= 12) ? 2 : 1;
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
  const age = t - c.start;
  const sc = age < 0.06 ? lerp(0.75, 1.12, age / 0.06) : age < 0.14 ? lerp(1.12, 1.0, (age - 0.06) / 0.08) : 1;
  g.save();
  g.translate(W / 2, H * 0.18); // captions on top
  g.scale(sc, sc);
  g.font = '900 100px Inter';
  g.textBaseline = 'middle';
  const widths = c.words.map((w) => g.measureText(w).width);
  const space = 24;
  const total = widths.reduce((a, b) => a + b, 0) + space * (c.words.length - 1);
  const fit = Math.min(1, (W - 96) / total);
  g.scale(fit, fit);
  let x = -total / 2;
  c.words.forEach((w, i) => {
    const clean = w.replace(/[^A-Z0-9$'-]/g, '').replace(/'S$/, '');
    const isHi = W0.hilite?.has(clean);
    g.lineJoin = 'round';
    g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 18; g.shadowOffsetY = 8;
    g.lineWidth = 22; g.strokeStyle = '#000';
    g.strokeText(w, x, 0);
    g.shadowColor = 'transparent';
    g.fillStyle = isHi ? '#ffd400' : '#ffffff';
    g.fillText(w, x, 0);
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
  DUR = EVENTS.scene_end ?? 46.11;
  LINES = await (await fetch('audio/vo/lines.json')).json();
  buildCaptions();
  await document.fonts.load('900 100px Inter');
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
  // Wait for all Poly Haven 2K bedroom textures to finish loading before Frame 1 renders!
  await new Promise((res) => {
    let done = false;
    const finish = () => { if (!done) { done = true; res(); } };
    THREE.DefaultLoadingManager.onLoad = finish;
    setTimeout(finish, 4000);
  });
  window.__W0 = W0; window.__THREE = THREE;
  film = makeFilm(renderer, W0.scene, camera, W, H, {});
  window.__film = film;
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
  film.begin();
  let F = null;
  for (let m = 0, k = 0; m < MT; m++) {
    const tt = Math.max(0, Math.min(DUR - 1e-4, o + ((m + 0.5) / MT - 0.5) * shutter / FPS));
    const { info } = stage(tt);
    F = W0.film(tt, camera);
    for (const e = Math.round((m + 1) * SAMPLES / MT); k < e; k++) {
      film.pass(k, { focus: F.focus || info.focusDist || 2.5, aperture: F.aperture ?? 0.01, water: false, mirror: false, under: false });
    }
  }
  film.end({ ...W0.film(o, camera), seed: (Math.round(o * FPS) * 37.13) % 100 });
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
      g.fillStyle = `rgba(6,8,14,${a})`;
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

export function check(i) {
  const t = i / FPS;
  const { info } = stage(t);
  W0.scene.updateMatrixWorld(true);
  const miss = [], occl = [];
  for (const [name, p] of info.focus || []) {
    const ndc = p.clone().project(camera);
    if (Math.abs(ndc.x) > 0.90 || ndc.y > 0.85 || ndc.y < -0.90 || ndc.z > 1) {
      miss.push(`${name} out ndc=${ndc.x.toFixed(2)},${ndc.y.toFixed(2)}`);
    } else if (name === 'host_face' && ndc.y > 0.44 && CHUNKS.some((k) => t >= k.start && t < k.end)) {
      miss.push(`${name} under caption ndc=${ndc.x.toFixed(2)},${ndc.y.toFixed(2)}`);
    }
  }
  const a = camSmooth(t), b = camSmooth(t + 1 / FPS);
  const angv = +(THREE.MathUtils.radToDeg(a.look.clone().sub(a.pos).normalize().angleTo(b.look.clone().sub(b.pos).normalize())) * FPS).toFixed(1);
  const speed = +(a.pos.distanceTo(b.pos) * FPS).toFixed(1);
  return { t: +t.toFixed(2), occl, clip: [], ik: [], miss, sink: [], angv, speed, cam: [camera.position.x, camera.position.y, camera.position.z].map((x) => +x.toFixed(2)) };
}

export function pose(i) { stage(i / FPS); W0.scene.updateMatrixWorld(true); }
