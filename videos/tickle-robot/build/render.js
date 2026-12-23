// Usage:
//   node render.js render <outDir> <frames: all | a-b | f1,f2,...> [workers]
//   node render.js check  <outFile.json> <frames> [workers]
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = __dirname;
const FPS = 30;
const WARPF = path.join(__dirname, 'warp.json');
const EVJ = JSON.parse(fs.readFileSync(path.join(__dirname, 'events.json')));
const DUR = EVJ.warp ? JSON.parse(fs.readFileSync(WARPF)).dur : (EVJ.scene_end ?? 60);  // output length after an optional warp
const TOTAL = Math.round(DUR * FPS);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wav': 'audio/wav', '.otf': 'font/otf', '.ttf': 'font/ttf', '.jpg': 'image/jpeg', '.hdr': 'application/octet-stream' };

function parseFrames(spec) {
  if (spec === 'all') return Array.from({ length: TOTAL }, (_, k) => k);
  // comma-separated list of frames or ranges a-b[:step]
  const out = [];
  for (const part of spec.split(',')) {
    const m = /^(\d+)-(\d+)(?::(\d+))?$/.exec(part);
    if (m) for (let f = +m[1]; f <= +m[2]; f += +(m[3] || 1)) out.push(f);
    else if (/^\d+$/.test(part)) out.push(+part);
    else throw new Error('bad frame spec: ' + part);
  }
  return out.filter((f) => f >= 0 && f < TOTAL);
}

async function worker(port, frames, fn) {
  const browser = await chromium.launch({ timeout: 900000, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${port}/index.html`);
  await page.waitForFunction(() => window.__ready === true);
  await page.evaluate(() => window.setup());
  if (process.env.CLEAN) await page.evaluate(() => { window.__clean = true; });
  if (process.env.STILL) await page.evaluate(() => { window.__still = true; });
  if (process.env.PP) await page.evaluate((j) => { window.__P = JSON.parse(j); }, process.env.PP);  // look-dev parameters (world.js PP())  // storyboard stills: one sample per frame, no motion blur
  if (process.env.CAMMOD) await page.evaluate((src) => { window.__still = true; window.__camMod = eval(src); }, process.env.CAMMOD);
  for (const f of frames) await fn(page, f);
  await browser.close();
}

(async () => {
  const [mode, out, spec = 'all', nw = '1'] = process.argv.slice(2);
  const frames = parseFrames(spec);
  const server = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port;
  const W = Math.max(1, +nw);
  const chunks = Array.from({ length: W }, (_, k) => frames.filter((_, i) => i % W === k));
  const t0 = Date.now();
  let done = 0;
  const results = [];
  if (mode === 'render') fs.mkdirSync(out, { recursive: true });
  await Promise.all(chunks.map((ch) => worker(port, ch, async (page, f) => {
    if (mode === 'render') {
      const url = await page.evaluate((i) => window.renderFrame(i), f);
      fs.writeFileSync(path.join(out, `f${String(f).padStart(4, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
    } else {
      const r = await page.evaluate(([i, k]) => window[k](i), [f, mode]);
      results.push({ f, ...r });
    }
    done++;
    if (done % 20 === 0 || done === frames.length) console.log(`${done}/${frames.length} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  })));
  if (mode === 'check') {
    results.sort((a, b) => a.f - b.f);
    fs.writeFileSync(out, JSON.stringify(results, null, 1));
    const bad = results.filter((r) => r.occl.length || r.clip.length || r.ik.length || (r.miss || []).length || (r.sink || []).length);
    const fast = results.filter((r) => r.angv > 160).map((r) => `${r.t}:${r.angv}`);
    if (fast.length) console.log("fast turns (deg/s):", fast.join(" "));
    for (const r of bad) console.log(r.f, r.t, [...(r.sink || []).map((c) => 'SINK ' + c), ...(r.miss || []).map((c) => 'MISS ' + c), ...r.occl, ...r.clip.map((c) => 'CLIP ' + c), ...r.ik.map((c) => 'IK ' + c)].join(' | '));
    console.log(`${bad.length} problem frames of ${results.length}`);
  }
  if (mode === 'motion') { const m = {}; for (const r of results) m[r.f] = r; fs.writeFileSync(out, JSON.stringify(m)); }   // per-frame object speed, read by subframes()
  server.close();
})();
