// Takes the pictures of the meadow named in route.json, with what each one cost.
// Runs inside the version of the game being recorded, after it is built:
//   node shoot.cjs OUT COMMIT WIDTHxHEIGHT QUALITY
const { spawn } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createRequire } = require('node:module');
const route = require('./route.json');

const [out, commit, size, quality] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const here = createRequire(path.join(process.cwd(), 'package.json')); // the packages of that version
const { chromium } = here('playwright');
const PORT = 4320;
const TIMED = 5;
const bytes = (url) => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
const sha256 = (b) => createHash('sha256').update(b).digest('hex');

/** Runs in the page. Sets the scene, waits until nothing more is being made, and draws it. */
async function take({ patch, time, day, view, scene, step, size: [w, h], timed }) {
  const { world, view: drawing, you, store, pace } = globalThis.demo;
  const { state } = world;
  pace.step = step;
  pace.apply();
  drawing.meadow.density = drawing.meadow.goal + 1e-6; // it would take hundreds of frames to get there
  const still = { ahead: 0, aside: 0, hurry: false };
  you.way = 'eyes';
  you.prints.length = 0;
  state.you.aboard = true;
  for (let k = 0; k < 60; k++) you.step(0, still); // footprints of the last view fade
  Object.assign(state, { time, day, hour: scene.hour, season: scene.season, flowing: false });
  const ground = (x, z) => world.land.at(x, z);
  if (view.aboard) Object.assign(state.you, { turn: view.turn, pitch: view.pitch });
  else {
    const [x, z] = view.stand;
    const [tx, ty, tz] = view.to;
    const [dx, dy, dz] = [tx - x, ground(tx, tz) + ty - (ground(x, z) + 0.55), tz - z];
    Object.assign(state.you, { aboard: false, x, z, turn: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) });
    you.y = you.paths.floor(x, z, 1e3) ?? ground(x, z);
    you.seen = you.y;
  }
  you.zoom = view.zoom;
  drawing.turnYear(10); // the season is there at once
  const dots = pace.size();
  const { renderer } = drawing;
  renderer.setSize(dots.w, dots.h, false);
  const gl = renderer.getContext();
  const one = new Uint8Array(4);
  const place = () => {
    you.step(0, still);
    world.step(0, [state.you.x, state.you.z]);
    const cam = you.aim(dots.w / dots.h);
    if (view.camera) {
      const [[x, y, z], [tx, ty, tz]] = [view.camera, view.to];
      cam.position.set(x, ground(x, z) + y, z);
      cam.lookAt(tx, ground(tx, tz) + ty, tz);
      cam.updateMatrixWorld();
    }
    return cam;
  };
  const draw = (dt) => drawing.draw(place(), dt, dots);
  // Versions with a camera could make ready without drawing. In later ones, drawing a frame is how it is done.
  const ready = (dt) => (drawing.prepare ? drawing.prepare(place(), dt, dots.h) : draw(dt));
  let rounds = 0;
  do {
    ready(4); // asks for shapes, and gives new parts time to grow in
    await store.settled();
    drawing.crowd.welcome();
    rounds++;
  } while ((store.left || drawing.crowd.waiting || rounds < 3) && rounds < 20);
  draw(0);
  const times = [];
  for (let k = 0; k < timed; k++) {
    const from = performance.now();
    draw(0);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); // waits until it is really drawn
    times.push(performance.now() - from);
  }
  const { info } = renderer;
  const auto = info.autoReset;
  info.autoReset = false;
  info.reset();
  draw(0);
  const frame = renderer.domElement.toDataURL('image/png');
  const cost = { triangles: info.render.triangles, calls: info.render.calls, geometries: info.memory.geometries, textures: info.memory.textures };
  info.autoReset = auto;
  const cam = you.camera;
  const spot = cam.position.clone().set(patch[0], ground(...patch) + 0.1, patch[1]).project(cam);
  const side = 512;
  const clamp = (v, most) => Math.round(Math.min(Math.max(v, 0), most));
  const crop = [clamp(((spot.x + 1) / 2) * dots.w - side / 2, dots.w - side), clamp(((1 - spot.y) / 2) * dots.h - side / 2, dots.h - side), side, side];
  const c = document.createElement('canvas');
  c.width = c.height = side;
  const whole = await createImageBitmap(await (await fetch(frame)).blob());
  c.getContext('2d').drawImage(whole, -crop[0], -crop[1]);
  return {
    frame, cropped: c.toDataURL('image/png'),
    told: {
      window: [w, h], drawn: [dots.w, dots.h], pixelRatio: devicePixelRatio, crop, inFrame: Math.abs(spot.x) < 1 && Math.abs(spot.y) < 1 && spot.z < 1,
      camera: {
        position: cam.position.toArray(), quaternion: cam.quaternion.toArray(), fieldDegrees: cam.fov, aspect: cam.aspect, near: cam.near, far: cam.far,
        zoom: you.zoom, unitsAboveGround: cam.position.y - ground(cam.position.x, cam.position.z),
      },
      state: JSON.parse(JSON.stringify(state)), year: { ...drawing.year },
      settings: { step, sharp: drawing.crowd.sharp, grass: drawing.meadow.goal, density: drawing.meadow.density, mirror: drawing.mirror?.high, shade: drawing.painter.shade },
      cost: { blades: drawing.meadow.blades, thingTriangles: Math.round(drawing.crowd.corners / 3), ...cost },
      pending: { orders: store.left, arrivals: drawing.crowd.waiting, rounds },
      frameMs: times.map((t) => +t.toFixed(1)),
    },
  };
}

/** Runs in the page: the picture a player would save, by the game's own shutter. */
async function shutter() {
  const { photo, album } = globalThis.demo;
  if (!photo || !album) return null;
  const before = new Set((await album.all()).map((p) => p.id));
  await photo();
  const picture = (await album.all()).find((p) => !before.has(p.id));
  if (!picture) throw new Error('the picture did not come out');
  const url = await new Promise((ok) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.readAsDataURL(picture.blob);
  });
  const { width: w, height: h } = await createImageBitmap(picture.blob);
  return { url, size: [w, h] };
}

async function main() {
  const vite = path.join(process.cwd(), 'node_modules/vite/bin/vite.js');
  const server = spawn(process.execPath, [vite, 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
  const flags = ['--disable-gpu-watchdog', ...(process.env.FLAGS ?? '').split(' ').filter(Boolean)];
  let browser;
  try {
    for (let k = 0; k < 60; k++) {
      if (await fetch(`http://localhost:${PORT}/`).then((r) => r.ok, () => false)) break;
      await new Promise((ok) => setTimeout(ok, 150));
    }
    const errors = [];
    // Every picture gets a new browser. A page that has drawn before keeps traces of it, such as
    // parts half grown in, and the game takes up its saved place again even in a page just opened.
    const open = async () => {
      await browser?.close();
      browser = await chromium.launch({ args: flags });
      const page = await browser.newPage({ viewport: { width, height } });
      page.setDefaultTimeout(600000);
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(`http://localhost:${PORT}/?still`);
      await page.waitForFunction(() => globalThis.demo && document.body.classList.contains('ready'));
      return page;
    };
    const only = (process.env.ONLY ?? '').split(',').filter(Boolean); // such as daylight/eye
    for (const [scene, light] of Object.entries(route.scenes)) {
      for (const [name, view] of Object.entries(route.views)) {
        if (only.length && !only.includes(`${scene}/${name}`)) continue;
        if (fs.existsSync(path.join(out, commit, scene, name, size, quality, 'told.json'))) continue; // taken before: go on from there
        const from = Date.now();
        const page = await open();
        const device = await page.evaluate(() => {
          const gl = demo.view.renderer.getContext();
          const info = gl.getExtension('WEBGL_debug_renderer_info');
          return { renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'not told', userAgent: navigator.userAgent, threads: navigator.hardwareConcurrency };
        });
        Object.assign(device, { flags, browser: browser.version(), platform: `${process.platform} ${process.arch}`, node: process.version, processor: os.cpus()[0]?.model, processors: os.cpus().length, memoryBytes: os.totalmem() });
        const shot = await page.evaluate(take, { ...route, view, scene: light, step: route.qualities[quality], size: [width, height], timed: TIMED });
        const saved = await page.evaluate(shutter);
        const files = { 'frame.png': bytes(shot.frame), 'crop.png': bytes(shot.cropped) };
        if (saved) files['export.jpg'] = bytes(saved.url);
        const dir = path.join(out, commit, scene, name, size, quality);
        fs.mkdirSync(dir, { recursive: true });
        for (const [file, b] of Object.entries(files)) fs.writeFileSync(path.join(dir, file), b);
        const sorted = [...shot.told.frameMs].sort((a, b) => a - b);
        const told = {
          commit, scene, view: name, reach: view.reach, quality, ...shot.told,
          frameMsMiddle: sorted[sorted.length >> 1], frameMsWorst: sorted.at(-1),
          export: saved ? { size: saved.size, from: "the game's own shutter, at this quality setting" } : 'this version has no camera',
          sha256: Object.fromEntries(Object.entries(files).map(([f, b]) => [f, sha256(b)])), device, errors: [...errors],
        };
        fs.writeFileSync(path.join(dir, 'told.json'), `${JSON.stringify(told, null, 2)}\n`);
        console.log(`${scene}/${name}/${size}/${quality}`, `${told.frameMsMiddle} ms`, JSON.stringify(told.cost), JSON.stringify(told.pending), `${((Date.now() - from) / 1000).toFixed(0)} s`);
      }
    }
    if (errors.length) throw new Error(errors.join('\n'));
  } finally {
    await browser?.close();
    server.kill();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
