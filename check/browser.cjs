// What both checks share: a server for the built site, a browser, and a way to count.
const { spawn } = require('child_process');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

/** Playwright's own browser, or else the one this machine keeps for it, as machines in the cloud do. */
const which = () => {
  if (process.env.CHROMIUM) return process.env.CHROMIUM;
  if (process.env.DESKTOP_CHROMIUM === '1') return undefined;
  const kept = path.join(process.env.PLAYWRIGHT_BROWSERS_PATH || '', 'chromium_headless_shell');
  return process.env.PLAYWRIGHT_BROWSERS_PATH && !fs.existsSync(chromium.executablePath()) && fs.existsSync(kept) ? kept : undefined;
};

const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
exports.play = async (port, page, ready, tests) => {
  const vite = require.resolve('vite').replace(/node_modules\/vite\/.*/, 'node_modules/vite/bin/vite.js');
  // the checks run side by side, each with a server of its own, which Vite would otherwise refuse
  const server = spawn(process.execPath, [vite, 'preview', '--port', String(port), '--strictPort', '--bypass-lock'], { stdio: 'ignore' });
  const bad = [];
  let many = 0;
  const must = (what, ok, more = '') => {
    many++;
    if (!ok) bad.push(more ? `${what} (${more})` : what);
  };
  let browser;
  try {
    // The emulated x64 browser must launch each child directly under QEMU.
    const args = process.env.EMULATED_CHROMIUM === '1' ? ['--no-zygote'] : [];
    const desktop = process.env.DESKTOP_CHROMIUM === '1';
    // The software renderer needs time for large frames.
    if (desktop) args.push('--disable-gpu-watchdog');
    browser = await chromium.launch({ args, headless: !desktop, executablePath: which() });
    const p = await browser.newPage({ viewport: { width: 960, height: 600 } });
    if (process.env.SAY) {
      const renderer = await p.evaluate(() => {
        const gl = document.createElement('canvas').getContext('webgl2');
        const info = gl?.getExtension('WEBGL_debug_renderer_info');
        return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'renderer unavailable';
      });
      console.log(page, process.platform, process.arch, process.version, browser.version(), p.viewportSize(), renderer);
    }
    p.on('pageerror', (e) => must(`no error: ${e.message}`, false));
    p.on('console', (m) => {
      if (m.type() === 'error' || /GL_INVALID|THREE\.WebGLProgram/.test(m.text())) must(`no error: ${m.text().slice(0, 200)}`, false);
    });
    for (let k = 0; k < 40; k++) {
      if (await fetch(`http://localhost:${port}/`).then((r) => r.ok, () => false)) break;
      await wait(150);
    }
    await p.goto(`http://localhost:${port}/${page}`);
    await p.waitForFunction(ready, null, { timeout: 90000 });
    await tests(p, must);
  } catch (e) {
    bad.push(e.message.slice(0, 500));
  } finally {
    await browser?.close();
    server.kill();
  }
  for (const b of bad) console.log(`  wrong: ${b}`);
  console.log(`${page || 'the valley'}: ${many} checks, ${bad.length} wrong`);
  process.exit(bad.length ? 1 : 0);
};
/** Runs in the page: how unlike two pictures are, from 0 to 255 for each dot. */
exports.tools = () => {
  globalThis.dots = (r) => {
    const gl = r.getContext();
    const [w, h] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
    const c = document.createElement('canvas');
    [c.width, c.height] = [240, Math.round((240 * h) / w)];
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(r.domElement, 0, 0, c.width, c.height);
    return g.getImageData(0, 0, c.width, c.height).data;
  };
  globalThis.unlike = (a, b) => a.reduce((n, v, i) => n + Math.abs(v - b[i]), 0) / a.length;
};
