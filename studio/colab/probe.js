// Finds browser settings that really draw on the graphics card. Prints one JSON line: {ok, renderer, launch}
//   node probe.js <chrome path or ''> [software]
const { chromium } = require('playwright');
const exe = process.argv[2] || undefined, soft = process.argv[3] === 'software';
const G = ['--no-sandbox', '--headless=new', '--ignore-gpu-blocklist', '--enable-gpu', '--disable-gpu-sandbox'];
const TRY = soft ? [['--no-sandbox', '--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']] : [
  [...G, '--use-angle=vulkan', '--enable-features=Vulkan', '--disable-vulkan-surface'],
  [...G, '--use-gl=angle', '--use-angle=gl-egl'],
];
const look = () => {
  const c = document.createElement('canvas'), g = c.getContext('webgl2'); if (!g) return { r: 'no webgl2' };
  const x = g.getExtension('WEBGL_debug_renderer_info');
  return { r: x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'unknown', float: !!g.getExtension('EXT_color_buffer_float'), tex: g.getParameter(g.MAX_TEXTURE_SIZE) };
};
(async () => {
  let last = 'nothing started';
  for (const args of TRY) {
    const launch = { timeout: 120000, headless: false, executablePath: exe, args };   // headless:false + --headless=new = the full browser without a window
    let b; try {
      b = await chromium.launch(launch); const p = await b.newPage(); const r = await p.evaluate(look); await b.close();
      console.error('tried', args.find((a) => a.startsWith('--use-angle')), '->', r.r); last = r.r;
      if (r.float && (soft || (/nvidia|tesla/i.test(r.r) && !/swiftshader|llvmpipe/i.test(r.r)))) { console.log(JSON.stringify({ ok: true, renderer: r.r, launch })); return; }
    } catch (e) { last = String(e.message).split('\n')[0]; console.error('tried', args.find((a) => a.startsWith('--use-angle')), '-> failed:', last); if (b) await b.close().catch(() => 0); }
  }
  console.log(JSON.stringify({ ok: false, renderer: last }));
})();
