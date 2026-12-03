// Usage: node render.js <outDir> [frame,frame,...|all] [start end]
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = __dirname;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wav': 'audio/wav' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

(async () => {
  const outDir = process.argv[2];
  const which = process.argv[3] || 'all';
  fs.mkdirSync(outDir, { recursive: true });
  await new Promise((r) => server.listen(8765, r));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('console', (m) => console.log('[page]', m.text()));
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto('http://localhost:8765/index.html');
  await page.waitForFunction(() => window.__ready === true);
  await page.evaluate(() => window.setup());
  const total = Math.round(15.6 * 30);
  let frames;
  if (which === 'all') {
    const s = +(process.argv[4] || 0), e = +(process.argv[5] || total);
    frames = Array.from({ length: e - s }, (_, k) => s + k);
  } else frames = which.split(',').map(Number);
  const t0 = Date.now();
  for (const f of frames) {
    const url = await page.evaluate((i) => window.renderFrame(i), f);
    fs.writeFileSync(path.join(outDir, `f${String(f).padStart(4, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
    if (f % 15 === 0) console.log(`frame ${f} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  }
  await browser.close();
  server.close();
})();
