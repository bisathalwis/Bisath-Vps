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
// hidden joins: [{ t, kind: 'white' | 'dark' | 'whip' }] (whip: a directional blur smear, no flash) — the camera path is never smoothed across one
const segOf = (t) => { let lo = 0, hi = 1e9; for (const j of JOINS) { if (t < j.t) { hi = Math.min(hi, j.t - 0.001); } else lo = Math.max(lo, j.t + 0.011); } return [lo, hi]; };

const W = 1920, H = 1080, FPS = 30;   // the long video: 16:9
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
  const c = CHUNKS.find((k) => t >= k.start && t < k.end);
  if (!c) return;
  const age = t - c.start;
  const sc = age < 0.06 ? lerp(0.75, 1.12, age / 0.06) : age < 0.14 ? lerp(1.12, 1.0, (age - 0.06) / 0.08) : 1;
  g.save();
  g.translate(W / 2, H * 0.8);  // captions at the bottom (standing rule from the first long video, 15 Dec 2026)
  g.scale(sc, sc);
  g.font = '900 80px Inter';
  g.textBaseline = 'middle';
  const widths = c.words.map((w) => g.measureText(w).width);
  const space = 22;
  let total = widths.reduce((a, b) => a + b, 0) + space * (c.words.length - 1);
  const fit = Math.min(1, (W - 420) / total);
  g.scale(fit, fit);
  let x = -total / 2;
  c.words.forEach((w, i) => {
    g.lineJoin = 'round';
    g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 18; g.shadowOffsetY = 8;
    g.lineWidth = 17; g.strokeStyle = '#000';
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
  await preloadPH();   // photo materials + the real sky (CGI look)
  W0 = buildWorld(renderer, EVENTS, LINES);
  // the realistic film finish (episode 9 on): AgX, GTAO, depth of field, bloom, grain / heat vision / glare
  const F = makeFilmComposer(renderer, W0.scene, camera, W, H, { ao: true, dof: true });   // CGI look (user, 15 Dec 2026): soft contact shadows (GTAO) back on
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
// v2 (16 Dec 2026): REAL whip-pans. Around a whip join the camera rotates fast about its own axis: it accelerates away
// from the outgoing shot (A*u^3) and arrives from the opposite side into the incoming one (-A*(1-u)^3), so the motion
// never stops and the jump hides inside true 3D motion blur (not a striped 2D smear).
const WHIP_W = 0.22, WHIP_A = 1.2;
function whipAt(t) {
  for (const j of JOINS) {
    if (j.kind !== 'whip' || Math.abs(t - j.t) > WHIP_W) continue;
    const sgn = 1, th = t < j.t ? WHIP_A * ((t - (j.t - WHIP_W)) / WHIP_W) ** 3 : -WHIP_A * (1 - (t - j.t) / WHIP_W) ** 3;
    return { dir: j.dir ?? 0, th: -th * sgn };
  }
  return null;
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
  { const w = whipAt(t); if (w) camera.rotateOnAxis(new THREE.Vector3(Math.sin(w.dir), Math.cos(w.dir), 0), w.th); }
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
  return v > 10 ? 8 : v > 6 ? 6 : v > 2.5 ? 4 : v > 1 ? 3 : 2;   // render fast (standing rule): fewer blur samples
}

export function renderFrame(i) {
  const o = i / FPS, t = sceneT(o);
  const inWhip = JOINS.some((j) => j.kind === 'whip' && Math.abs(t - j.t) < WHIP_W + 0.02);
  const n = window.__still ? 1 : inWhip ? 12 : subframes(t);
  const [slo, shi] = segOf(t);
  const g = outCtx;
  for (let k = 0; k < n; k++) {
    const tt = sceneT(o + (n > 1 ? (k / (n - 1) - 0.5) * ((n >= 10 ? 0.9 : 0.5) / FPS) : 0));
    renderAt(Math.max(0, slo, Math.min(DUR - 1e-4, shi - 1e-4, tt)));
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
    const a = t < j.t ? smooth(ramp(t, j.t - (j.pre ?? 0.22), j.t - 0.035)) : 1 - smooth(ramp(t, j.t + 0.035, j.t + (j.post ?? 0.3)));
    if (a > 0.001 && Math.abs(t - j.t) < 0.5) { g.fillStyle = j.kind === 'dark' ? `rgba(6,5,4,${a})` : `rgba(255,252,240,${a})`; g.fillRect(0, 0, W, H); }
  }
  // whip joins: a directional smear (the camera is already whipping on both sides; the jump hides in the blur)
  for (const j of JOINS) {
    if (j.kind !== 'whip') continue;
    const u = Math.abs(t - j.t) / WHIP_W; if (u >= 1) continue;
    const a = (1 - u) ** 2;   // angular speed of the whip, normalised
    const tmp = smearCanvas(); const tg = tmp.getContext('2d'); tg.globalAlpha = 1; tg.drawImage(out2d, 0, 0);
    const n = 6, L = a * 90, dx = Math.cos(j.dir ?? 0), dy = Math.sin(j.dir ?? 0);
    for (let k = 0; k < n; k++) { const o = (k / (n - 1) - 0.5) * L; g.globalAlpha = 1 / (k + 1); g.drawImage(tmp, o * dx, o * dy); }
    g.globalAlpha = 1;
    g.fillStyle = `rgba(255,252,244,${0.06 * a})`; g.fillRect(0, 0, W, H);
  }
  ffFX(g, t);
  const fade = EVENTS.loop ? 0 : smooth(ramp(t, DUR - 0.35, DUR));
  if (fade > 0) { g.fillStyle = `rgba(0,0,0,${fade})`; g.fillRect(0, 0, W, H); }
  if (!window.__clean) { if (W0.overlay) W0.overlay(g, t, W, H); ffCounter(g, t); drawTitle(g, t); drawCaption(g, t); drawCta(g, t); }  // __clean: thumbnail stills without title or captions
  return out2d.toDataURL('image/jpeg', 0.92);
}

// v2.1 (user, 16 Dec 2026: "when fast forwarding add some effects"): the time-rush around every ⏩ press.
// From 1.3 s before the press (while the clock races) to 2.6 s after it: a time tunnel (zoom-blur copies pulled
// toward the centre, pushed out when rewinding), a thin colour fringe, tape-tracking bands rolling down the frame,
// faint scanlines, streaks flying out from the centre, and a speed counter under the big ⏩ that climbs to the true
// speed of that jump (the time skipped / the ~2.5 s it takes on screen). The camera itself stays smooth (no shake).
const FF_FX = { T0: -1.3, T1: 2.6 };
let _ffInfo = null;
function ffInfo() {
  if (_ffInfo) return _ffInfo;
  const TP = (W0.debug && W0.debug.TP) || [], SH = (W0.debug && W0.debug.SH) || [];
  const UNIT = { HOUR: 3600, HOURS: 3600, DAY: 86400, DAYS: 86400, YEAR: 31557600, YEARS: 31557600 };
  let prev = 0;   // every chapter counts from the day everyone vanished, so a jump is the difference
  _ffInfo = TP.map((tp, i) => {
    const sh = SH.find((x) => x.t >= tp - 0.01 && x.ch);
    const m = sh && /\+([\d,]+)\s+([A-Z]+)/.exec(sh.ch);
    const rew = i === TP.length - 1;
    const sec = rew ? 0 : m ? parseFloat(m[1].replace(/,/g, '')) * (UNIT[m[2]] || 0) : prev;
    const speed = Math.abs(sec - prev) / 2.5; prev = sec;
    return { tp, rew, speed };
  });
  return _ffInfo;
}
function ffK(u) { return u < 0 ? smooth(ramp(u, FF_FX.T0, 0)) : 1 - smooth(ramp(u, 0.6, FF_FX.T1)); }
function ffFX(g, t) {
  for (const f of ffInfo()) {
    const u = t - f.tp; if (u < FF_FX.T0 || u > FF_FX.T1) continue;
    const k = ffK(u); if (k < 0.01) continue;
    const tmp = smearCanvas(); const tg = tmp.getContext('2d'); tg.globalCompositeOperation = 'source-over'; tg.globalAlpha = 1; tg.drawImage(out2d, 0, 0);
    // 1. the time tunnel
    for (let j = 1; j <= 4; j++) { const sc = 1 + (f.rew ? -0.022 : 0.03) * k * j; g.globalAlpha = 0.3 * k / (j + 0.6); g.drawImage(tmp, (W - W * sc) / 2, (H - H * sc) / 2, W * sc, H * sc); }
    // 2. a thin colour fringe (red one way, blue the other)
    const tint = tintCanvas(); const ng = tint.getContext('2d'); const off = 7 * k;
    for (const [col, dx] of [['#ff2a10', off], ['#1040ff', -off]]) {
      ng.globalCompositeOperation = 'source-over'; ng.globalAlpha = 1; ng.drawImage(tmp, 0, 0);
      ng.globalCompositeOperation = 'multiply'; ng.fillStyle = col; ng.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.28 * k; g.drawImage(tint, dx, 0);
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    // 3. tape-tracking bands rolling down (a slice of the picture slipped sideways, with a bright noisy edge)
    for (let b = 0; b < 2; b++) {
      const y = (((u + 1.3) * (0.55 + 0.25 * b) + b * 0.47) % 1) * H, h = 22 + 18 * b, sx = (b ? -1 : 1) * 26 * k * (0.6 + 0.4 * Math.sin(u * 23 + b));
      g.globalAlpha = 0.85 * k; g.drawImage(tmp, 0, y, W, h, sx, y, W, h);
      g.globalAlpha = 0.16 * k; g.fillStyle = '#ffffff';
      for (let x = 0; x < W; x += 9) { const r = Math.sin(x * 12.9898 + Math.floor(u * 30) * 78.233 + b) * 43758.5453; if (r - Math.floor(r) > 0.62) g.fillRect(x, y + h - 3, 7, 2); }
    }
    // 4. faint scanlines
    g.globalAlpha = 0.07 * k; g.fillStyle = '#000000'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1.5);
    // 5. streaks flying out from the centre (inward when rewinding), kept to the outer ring so the subject stays clear
    g.strokeStyle = '#ffffff'; g.lineCap = 'round';
    for (let s = 0; s < 34; s++) {
      const r0 = Math.sin(s * 91.7) * 43758.5453, a = (r0 - Math.floor(r0)) * Math.PI * 2;
      let ph = ((u + 1.3) * 1.6 + s * 0.137) % 1; if (f.rew) ph = 1 - ph;
      const R = H * (0.42 + 0.55 * ph), len = H * 0.16 * k * (0.5 + ph);
      g.globalAlpha = 0.32 * k * Math.sin(Math.PI * ph); g.lineWidth = 2 + 3 * ph;
      g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * R, H / 2 + Math.sin(a) * R * 0.7); g.lineTo(W / 2 + Math.cos(a) * (R + len), H / 2 + Math.sin(a) * (R + len) * 0.7); g.stroke();
    }
    g.globalAlpha = 1;
  }
}
function fmtSpeed(x) {
  if (x >= 1e9) return `${(x / 1e9).toFixed(x >= 1e10 ? 0 : 1)} BILLION`;
  if (x >= 1e6) return `${(x / 1e6).toFixed(x >= 1e7 ? 0 : 1)} MILLION`;
  return Math.round(x).toLocaleString('en-US');
}
function ffCounter(g, t) {
  for (const f of ffInfo()) {
    const u = t - f.tp; if (u < 0 || u > 2.9 || !f.speed) continue;
    const a = smooth(ramp(u, 0.5, 0.75)) * (1 - smooth(ramp(u, 2.5, 2.9)));   // after the ⏩ has shrunk into place
    const v = Math.exp(Math.log(Math.max(2, f.speed)) * smooth(ramp(u, 0.55, 1.6)));   // climbs to the true speed
    const txt = `${f.rew ? 'REWIND' : 'SPEED'} ×${fmtSpeed(v)}`;
    g.save(); g.globalAlpha = a; g.font = '900 50px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = g.measureText(txt).width; const y = H * 0.36 + 132;
    g.fillStyle = 'rgba(8,10,14,0.6)'; g.beginPath(); g.roundRect(W / 2 - tw / 2 - 26, y - 38, tw + 52, 76, 18); g.fill();
    g.fillStyle = '#ffd400'; g.fillText(txt, W / 2, y + 2); g.restore();
  }
}
let _tint = null;
function tintCanvas() { if (!_tint) { _tint = document.createElement('canvas'); _tint.width = W; _tint.height = H; } return _tint; }

let _smear = null;
function smearCanvas() { if (!_smear) { _smear = document.createElement('canvas'); _smear.width = W; _smear.height = H; } return _smear; }

// ---------------------------------------------------------------- verification
const ray = new THREE.Raycaster();
let prepared = false;
function occluders(scene) {
  if (!prepared) { scene.traverse((o) => { if (o.isMesh && o.material && !o.material.isShaderMaterial) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.side = THREE.DoubleSide; }); }); prepared = true; }
  const list = [];
  scene.traverse((o) => {
    let vis = true;
    for (let p = o; p; p = p.parent) if (!p.visible) { vis = false; break; }
    if (vis && o.isMesh && !o.userData.noOcclude && !(o.material && o.material.transparent && o.material.opacity < 0.5) && !(o.material && o.material.isShaderMaterial)) list.push(o);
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
    if (!m.isMesh || !m.geometry?.attributes?.position) return;
    for (let p = m; p; p = p.parent) if (!p.visible) return;
    const mat = Array.isArray(m.material) ? m.material[0] : m.material;
    if (mat && (mat.depthWrite === false || (mat.transparent && mat.opacity < 0.5))) return;   // contact shadow, lenses
    const pos = m.geometry.attributes.position;
    let idx = _samp.get(m.geometry);
    if (!idx) { idx = []; const n = Math.min(24, pos.count), st = pos.count / n; for (let k = 0; k < n; k++) idx.push(Math.floor(k * st)); _samp.set(m.geometry, idx); }
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const c = m.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(m.matrixWorld);
    for (const i of idx) { const v = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); const d = c.clone().sub(v); const L = d.length(); if (L > 0.015) v.addScaledVector(d, 0.015 / L); pts.push(v); }
  });
  return pts;
}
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
  const abox = new THREE.Box3().setFromPoints(pts).expandByScalar(0.02);
  const solids = list.filter((m) => !m.userData.ground && !m.isInstancedMesh && !isUnder(m, root) && (() => { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); return m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld).intersectsBox(abox); })());
  const count = new Map();
  for (const p of pts) for (const m of solids) {
    ray.near = 0; ray.far = Infinity;
    ray.set(p, UPV); const up = ray.intersectObject(m, false).length; if (!(up & 1)) continue;
    ray.set(p, DNV); const dn = ray.intersectObject(m, false).length; if (!(dn & 1)) continue;
    count.set(m, (count.get(m) || 0) + 1);
  }
  for (const [m, n] of count) res.push(`${name} SINKS into ${label(m)} (${n} pts)`);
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
    if (Math.abs(ndc.x) > lim || ndc.y > lim || ndc.y < -0.8 || ndc.z > 1) { out.miss.push(`${name} out ndc=${ndc.x.toFixed(2)},${ndc.y.toFixed(2)} p=${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`); continue; }
    if (ndc.y < -0.45 && ndc.y > -0.78 && Math.abs(ndc.x) < 0.5 && CHUNKS.some((k) => t >= k.start && t < k.end)) out.miss.push(`${name} under caption ndc=${ndc.x.toFixed(2)},${ndc.y.toFixed(2)}`);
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
// the shot list (for storyboards and checks): [start, end, set]
export function shots() { const d = W0.debug; return d ? d.SH.map((s) => [+s.t.toFixed(3), +s.t1.toFixed(3), s.set, s.ch || '', Array.isArray(s.keys) && s.keys.length ? s.keys[s.keys.length - 1][0] : -1]) : []; }
