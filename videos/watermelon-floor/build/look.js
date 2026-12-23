// Renders looktest.html's shots to _work/look/. Usage: node look.js [outDir]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = __dirname;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.hdr': 'application/octet-stream', '.otf': 'font/otf', '.ttf': 'font/ttf', '.wav': 'audio/wav' };
(async () => {
  const out = process.argv[2] || '_work/look';
  fs.mkdirSync(out, { recursive: true });
  const server = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port;
  const browser = await chromium.launch({ timeout: 900000, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${port}/looktest.html`);
  await page.waitForFunction(() => window.__ready === true, { timeout: 180000 });
  const n = await page.evaluate(() => window.shotCount);
  for (let i = 0; i < n; i++) {
    const name = await page.evaluate((k) => window.shotName(k), i);
    const url = await page.evaluate((k) => window.shot(k), i);
    const f = path.join(out, `${String(i).padStart(2, '0')}_${name}.jpg`);
    fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
    console.log('wrote', f);
  }
  await browser.close(); server.close();
})();
