// Opens the finished catalogue in a real browser: every thing in it draws, the living
// and running ones move, and the list, keys and address do what they say.
// check.cjs runs this as its `catalogue` part and hands it a way to open pages.
const PAGES = 4;
// everything in these groups should be moving
const MOVING = ['Whole trains', 'Engines and carriages', 'Boats', 'Animals', 'Butterflies, bees and fireflies',
  'Trees and bushes', 'Flowers', 'Grass', 'Smoke, steam and weather'];

// runs in the page: shows every nth thing in all its looks and says what is wrong
async function lookAtAll([part, parts, moving]) {
  const { stage, ENTRIES, choose } = globalThis.catalogue, bad = [];
  const gl = stage.renderer.getContext();
  const picture = () => {
    stage.draw();
    const { drawingBufferWidth: w, drawingBufferHeight: h } = gl, p = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, p);
    return p;
  };
  const unlike = (a, b) => {
    let n = 0;
    for (let i = 0; i < a.length; i += 4) {
      if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 18) n++;
    }
    return n / (a.length / 4);
  };
  let seen = 0;
  for (let i = part; i < ENTRIES.length; i += parts) {
    const e = ENTRIES[i], looks = e.looks?.length || 1, tried = new Set();
    for (let k = 0; k < looks; k++) {
      choose(e.id, k);
      for (let s = 0; s < 20; s++) stage.step(0.05);
      const there = picture();
      seen++;
      if (k === 0 && moving.includes(e.group)) {
        for (let s = 0; s < 9; s++) stage.step(0.05);
        if (unlike(there, picture()) === 0) bad.push(`${e.id} does not move`);
      }
      // asked for each thing it can do, from the same start, it must look different
      const acts = stage.made.acts || e.acts || [], does = acts.map(([act]) => act).join();
      if (!tried.has(does)) {
        tried.add(does); // two looks that do the same things need only one try
        const films = acts.map(([act, name]) => {
          stage.show(e, k, act);
          const film = [];
          for (let f = 0; f < 8; f++) {
            for (let s = 0; s < 20; s++) stage.step(0.117);
            film.push(picture());
          }
          return { name, film };
        });
        films.forEach((a, i) => films.slice(0, i).forEach((b) => {
          if (a.film.every((p, f) => unlike(p, b.film[f]) === 0)) bad.push(`${e.id}/${k}: "${a.name}" looks like "${b.name}"`);
        }));
        choose(e.id, k);
        for (let s = 0; s < 20; s++) stage.step(0.05);
      }
      const { object } = stage.made;
      object.visible = false;
      const share = unlike(there, picture());
      object.visible = true;
      if (share < 0.0006) bad.push(`${e.id}/${k} shows nothing (${share.toFixed(5)})`);
    }
    await new Promise((done) => setTimeout(done));
  }
  return { seen, bad };
}

async function hands(p, url, say) {
  await p.goto(`${url}#animal-fox/1/night`);
  await p.waitForFunction(() => globalThis.catalogue?.now.entry);
  const at = () => p.evaluate(() => {
    const { stage, now } = globalThis.catalogue;
    return { id: now.entry.id, look: now.look, hour: stage.hour, turn: stage.turn, dist: stage.dist, x: stage.target.x, hash: location.hash };
  });
  const first = await at();
  say(first.id === 'animal-fox' && first.look === 1 && first.hour === 22, 'catalogue: the address says what is shown', JSON.stringify(first));
  await p.mouse.move(600, 300);
  await p.mouse.down();
  await p.mouse.move(680, 320, { steps: 3 });
  await p.mouse.up();
  const turned = await at();
  await p.keyboard.down('Shift');
  await p.mouse.down();
  await p.mouse.move(600, 300, { steps: 3 });
  await p.mouse.up();
  await p.keyboard.up('Shift');
  await p.mouse.wheel(0, -300);
  await p.waitForFunction((d) => globalThis.catalogue.stage.dist < d, turned.dist);
  const moved = await at();
  say(turned.turn !== first.turn && turned.x === first.x && moved.x !== first.x && moved.dist < first.dist,
    'catalogue: drag turns, Shift moves, the wheel comes closer', JSON.stringify([first, turned, moved]));
  await p.fill('#search', 'windmill');
  const found = await p.locator('#list button:visible').allTextContents();
  say(found.length > 0 && found.every((n) => /windmill/i.test(n)), 'catalogue: the search finds things by name', found.join(', '));
  await p.locator('#list button:visible').first().click();
  await p.keyboard.press('1');
  const chosen = await at();
  say(/windmere/.test(chosen.hash) && chosen.hour < 8, 'catalogue: a click chooses, a key changes the hour', JSON.stringify(chosen));
}

module.exports = async function catalogue(open, origin, say) {
  const url = `${origin}/catalogue.html`, errors = [];
  const page = async (width, height) => {
    const p = await open({ viewport: { width, height } });
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => m.type() === 'error' && !/favicon|404/.test(m.text()) && errors.push(m.text()));
    return p;
  };
  const watch = async (part) => {
    const p = await page(480, 160);
    await p.goto(`${url}?still`);
    await p.waitForFunction(() => globalThis.catalogue?.now.entry, null, { timeout: 60000 });
    return p.evaluate(lookAtAll, [part, PAGES, MOVING]);
  };
  const parts = await Promise.all(Array.from({ length: PAGES }, (_, k) => watch(k)));
  const bad = parts.flatMap((r) => r.bad), seen = parts.reduce((n, r) => n + r.seen, 0);
  say(!bad.length && seen > 300, `catalogue: every thing can be seen in all its looks, doing all it can (${seen})`, bad.join(', '));
  await hands(await page(900, 600), url, say);
  say(!errors.length, 'catalogue: no errors in the browser', [...new Set(errors)].slice(0, 3).join(' | ').slice(0, 900));
};
