// node videos/_brand/scene/shoot.cjs shots.json outDir   -> transparent PNG stills of the host + button
const http = require('http'), fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const ROOT = path.resolve(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.otf': 'font/otf' };
(async () => {
  const shots = JSON.parse(fs.readFileSync(process.argv[2])), out = process.argv[3]; fs.mkdirSync(out, { recursive: true });
  const srv = http.createServer((q, s) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); });
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage(); pg.on('pageerror', (e) => console.log('[pageerror]', e.message)); pg.on('console', (m) => m.type() === 'error' && console.log('[page]', m.text()));
  await pg.goto(`http://localhost:${srv.address().port}/_brand/scene/scene.html`); await pg.waitForFunction(() => window.__ready === true, { timeout: 120000 });
  for (const [name, o] of Object.entries(shots)) { const u = await pg.evaluate((x) => window.shoot(x), o); fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(u.split(',')[1], 'base64')); console.log('wrote', name); }
  await b.close(); srv.close();
})();
