// Rides the finished valley in a real browser and measures the acceptance
// criteria in VALLEY.md. Run after `npm run build`. Needs Playwright.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../dist/valley'), TYPES = { '.html': 'text/html', '.js': 'text/javascript' };
const CHECKS = [
  ['2 water always runs downhill', () => lab.land.RUNS.every((r) => r.path.every((p, i) => !i || p.y <= r.path[i - 1].y + 1e-6))],
  ['2 streams stay inside their banks', () => { const bad = lab.land.RUNS.flatMap((r) => r.path.filter((p) => lab.land.lakeEdge(p.x, p.z) > 3 && Math.abs(p.x) < 146 && Math.abs(p.z) < 121 && lab.land.hAt(p.x, p.z) > p.y)); return bad.length === 0 || `${bad.length} dry spots, first ${bad[0].x | 0},${bad[0].z | 0}`; }],
  ['2 mountains on every side', () => { let low = 1e9; for (let a = 0; a < 24; a++) { let h = 0; for (let r = 200; r < 430; r += 6) h = Math.max(h, lab.land.base(Math.cos(a * 0.2618) * r, Math.sin(a * 0.2618) * r)); low = Math.min(low, h); } return low > 55 || `lowest side ${low.toFixed(0)}`; }],
  ['2 grass all along the line', () => { let few = 1e9; for (let k = 0; k < 16; k++) { lab.st.u = k / 16; lab.aim(); lab.world.meadow.update(lab.cam); few = Math.min(few, lab.world.meadow.blades); } return few > 60000 || `only ${few} blades somewhere`; }],
  ['2 camera stays above ground and water', () => { for (const pitch of [-0.1, 0.16, 0.8]) for (let k = 0; k < 400; k++) { lab.st.u = k / 400; lab.st.yaw = k * 0.7; lab.st.pitch = pitch; lab.aim(); const p = lab.cam.position; if (p.y < Math.max(0, lab.land.hAt(p.x, p.z)) + 0.3) return `under at ${p.x | 0},${p.z | 0}`; } return true; }],
];
(async () => {
  const srv = http.createServer((q, s) => { const f = path.join(ROOT, q.url === '/' ? 'index.html' : q.url.split(/[?#]/)[0]); fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
  await new Promise((r) => srv.once('listening', r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 900, height: 600 } }), errors = [];
  p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/favicon|404/.test(m.text()) && errors.push(m.text()));
  await p.goto(`http://localhost:${srv.address().port}/#still`); await p.waitForFunction(() => window.lab, null, { timeout: 60000 }); let bad = 0;
  for (const [name, f] of CHECKS) { let r; try { r = await p.evaluate(f); } catch (e) { r = e.message.split('\n')[0]; } if (r !== true) bad++; console.log(r === true ? 'pass' : 'FAIL', name, r === true ? '' : `(${r})`); }
  await p.evaluate(() => lab.paint()); if (errors.length) { bad++; console.log('FAIL no errors in the browser', errors.slice(0, 3)); } else console.log('pass no errors in the browser');
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
