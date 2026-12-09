// node snap.js page.html out.jpg  -> screenshot of window.__url (a data URL the page builds)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.otf': 'font/otf' };
const srv = http.createServer((q, r) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage();
  p.on('pageerror', (e) => console.log('pageerror', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text()));
  await p.goto(`http://localhost:${srv.address().port}/${process.argv[2]}`);
  await p.waitForFunction(() => window.__url, null, { timeout: 900000 });
  const u = await p.evaluate(() => window.__url);
  fs.writeFileSync(process.argv[3], Buffer.from(u.split(',')[1], 'base64'));
  await b.close(); srv.close();
});
