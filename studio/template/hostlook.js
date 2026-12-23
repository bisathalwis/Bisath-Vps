// Host look test. node hostlook.js <outDir> '<json list of shots>'   e.g. '[{"name":"front","cam":"front","expr":"smile"}]'
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright'), ROOT = __dirname;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
(async () => {
  const out = process.argv[2], shots = JSON.parse(process.argv[3]); fs.mkdirSync(out, { recursive: true });
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await b.newPage({ viewport: { width: 900, height: 1125 } });
  pg.on('console', (m) => { if (m.type() === 'error') console.log('[page]', m.text().slice(0, 600)); }); pg.on('pageerror', (e) => console.log('[pageerror]', e.message, (e.stack || '').split('\n')[1]));
  const t0 = Date.now(); await pg.goto(`http://localhost:${srv.address().port}/hostlook.html`); await pg.waitForFunction(() => window.__ready === true, { timeout: 90000 }); console.log('built in', Date.now() - t0, 'ms', JSON.stringify(await pg.evaluate(() => window.LM)));
  for (const s of shots) { const r = await pg.evaluate((o) => window.shot(o), s); fs.writeFileSync(path.join(out, s.name + '.jpg'), Buffer.from(r.u.split(',')[1], 'base64')); console.log(s.name, Math.round(r.ms), 'ms', r.tris, 'tris'); }
  await b.close(); srv.close();
})();
