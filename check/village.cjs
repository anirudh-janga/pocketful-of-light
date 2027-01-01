const path = require('node:path');
const { play } = require('./browser.cjs');
// The painted village, played at the size of a phone held upright: what a visit loads, the bakery, every neighbor,
// and once round the line. The game's own clock stands still and is stepped by hand, so each run takes the same steps.
const MOST = 10e6; // bytes before the first look
const READY = 'document.querySelector("#curtain.up") !== null';

/** Runs in the page: what the check does with the game's own handles. */
const hands = () => {
  const S = globalThis.scene;
  const run = (seconds) => { for (let i = 0; i < seconds * 30; i++) S.live(1 / 30); };
  const until = (done, seconds) => { for (let i = 0; i < seconds * 30 && !done(); i++) S.live(1 / 30); return done(); };
  globalThis.requestAnimationFrame = () => 0;
  globalThis.hands = {
    run, until,
    /** Brings a traveler to the platform, waits for the train and steps in. */
    board() {
      until(() => S.train.state === 'wait', 400);
      Object.assign(S.me, { x: -3, y: 9.3, way: [] });
      S.train.wait = 15;
      S.board();
      run(3);
      return S.me.ride;
    },
    /** Rides on for so many seconds, and says how far the traveler ever jumped against the train. */
    ride(seconds) {
      let worst = 0;
      for (let i = 0; i < seconds * 30; i++) {
        const before = S.me.x - S.train.x;
        S.live(1 / 30);
        worst = Math.max(worst, Math.abs(S.me.x - S.train.x - before));
      }
      return worst;
    },
    press(words) { [...document.querySelectorAll('#acts button')].find((b) => words.test(b.textContent))?.click(); },
  };
};

play(4327, 'village.html', READY, async (p, must) => {
  const failed = [];
  const strange = [];
  const asked = [];
  p.on('request', (r) => asked.push(r.url()));
  p.on('response', (r) => r.status() >= 400 && failed.push(r.url()));
  p.on('request', (r) => /^http/.test(r.url()) && new URL(r.url()).hostname !== 'localhost' && strange.push(r.url()));
  await p.setViewportSize({ width: 390, height: 844 });
  await p.reload();
  await p.waitForFunction(READY, null, { timeout: 90000 });
  const first = await p.evaluate(() => performance.getEntriesByType('resource').map((r) => r.encodedBodySize));
  const sum = first.reduce((a, b) => a + b, 0);
  console.log(`the first look at the village: ${first.length} files, ${(sum / 1e6).toFixed(1)} MB`);
  must('the first look stays small', sum > 1e6 && sum < MOST, `${(sum / 1e6).toFixed(1)} MB`);

  // ---- you choose who you are and give a name, and can change both later
  const you = () => p.evaluate(() => [...document.querySelectorAll('#book li:first-child :is(b, small)')].map((e) => e.textContent).join(', '));
  must('the first visit asks who you are', await p.isVisible('dialog.choose'));
  await p.keyboard.press('Escape');
  must('and waits for an answer', await p.isVisible('dialog.choose'));
  await p.click('.choose .both label:nth-child(2)');
  await p.fill('#your-name', '  Kaya  Lind ');
  if (process.env.REVIEW_DIR) await p.screenshot({ path: path.join(process.env.REVIEW_DIR, 'village-choose.png') });
  const drawn = p.waitForResponse(/people\/wayfarer\.webp/);
  await p.click('.choose [type=submit]');
  must('the other traveler is fetched', (await drawn).ok());
  must('the village greets you by name', await p.waitForFunction('/Kaya Lind/.test(document.querySelector("#say").textContent)', null, { timeout: 5000 }).then(() => true, () => false));
  await p.reload();
  await p.waitForFunction(READY, null, { timeout: 90000 });
  must('a second visit does not ask again', !await p.isVisible('dialog.choose'));
  await p.click('#who');
  must('you are first in the book', (await you()).startsWith('Kaya Lind, You'), await you());
  await p.click('#book li:first-child button');
  await p.keyboard.press('Escape');
  must('a change can be called off', !await p.isVisible('dialog.choose'));
  await p.click('#who');
  await p.click('#book li:first-child button');
  await p.fill('#your-name', '');
  await p.click('.choose [type=submit]');
  await p.click('#who');
  must('without a name you are lent one', (await you()).startsWith('Ren, You'), await you());
  await p.click('#shut');

  await p.evaluate(hands);
  await p.addStyleTag({ content: '#curtain{display:none!important}' });
  /** Waits until all that is in view has arrived, and draws it. */
  const settle = async () => {
    for (let i = 0; i < 200; i++) {
      const whole = await p.evaluate(() => { const S = globalThis.scene; S.step(); const all = S.keepUp(.5); S.draw(); return all; });
      if (whole) break;
      await p.waitForTimeout(30);
    }
    return p.evaluate(() => { const S = globalThis.scene; S.keepUp(1); S.draw(); return S.keepUp(1); });
  };
  const shot = async (name) => {
    must(`all of ${name} has arrived`, await settle());
    if (process.env.REVIEW_DIR) await p.screenshot({ path: path.join(process.env.REVIEW_DIR, `${name}.png`) });
  };
  const ask = (what) => p.evaluate(what);

  await shot('village-day');
  await ask('scene.go(scene.PLACES.shop.x, scene.PLACES.shop.y); hands.run(14)');
  must('you can walk into the bakery', await ask('!!scene.inHouse(scene.me.x, scene.me.y)'));
  await settle();
  must('the inside of the bakery is there', await p.waitForFunction('scene.step(), scene.ready', null, { timeout: 20000 }).then(() => true, () => false));

  for (const [k, name] of (await ask('scene.folk.map((p) => p.id)')).entries()) {
    await ask(`scene.meet(scene.folk[${k}]); hands.until(() => !document.querySelector('#talk').hidden, 60)`);
    const said = await ask('[document.querySelector("#talk h2").textContent, document.querySelector("#talk p").textContent]');
    must(`${name} talks with you`, said[0].toLowerCase().startsWith(name) && said[1].length > 5, said.join(': '));
    await ask('for (let i = 0; i < 20 && !document.querySelector("#talk").hidden; i++) scene.next()');
  }

  // Everybody knows your name by the end of their story, and no gap in a line is ever left unfilled.
  const lines = await ask(`scene.folk.map((p) => p.story.flat().map((text) => {
    Object.assign(scene.talk, { who: p, pages: [text], k: -1 });
    scene.next();
    return document.querySelector('#talk p').textContent;
  }))`);
  must('each neighbor uses your name', lines.every((l) => l.some((text) => /\bRen\b/.test(text))));
  must('no line shows a gap', !lines.flat().some((text) => /[{}]/.test(text)));
  await ask('scene.next()');

  // Grass gives way where you walk, and nowhere else: no wind blows over the land.
  await ask('scene.clock = 13; Object.assign(scene.me, { x: -2.3, y: 4.2, z: 0, way: [] }); scene.back(); scene.cam.cut = 1; hands.run(3)');
  await settle();
  const meadow = () => p.evaluate(() => {
    const S = globalThis.scene, view = document.querySelector('#view'), gl = view.getContext('webgl2'), { width: w, height: h } = view, k = S.cam.z * w / view.clientWidth;
    S.clock = 13; S.draw();
    const read = (x, y) => { const r = Math.round(.5 * k), d = new Uint8Array(r * r * 4); gl.readPixels(Math.round(w / 2 + x * k - r / 2), Math.round(h / 2 + y * k - r / 2), r, r, gl.RGBA, gl.UNSIGNED_BYTE, d); return [...d]; };
    return { far: read(-1.7, -2.2), feet: read(-.35, -.55) };
  });
  const apart = (a, b) => a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length;
  await ask('scene.cam.free = 1; Object.assign(scene.me, { x: 2, y: 2 }); hands.run(4)');
  const before = await meadow();
  await ask('hands.run(10)');
  const later = await meadow();
  must('no wind moves the grass', apart(before.far, later.far) + apart(before.feet, later.feet) < .05, apart(before.far, later.far).toFixed(3));
  await ask('Object.assign(scene.me, { x: -2.3, y: 4.2 }); hands.run(1)');
  const pressed = await meadow();
  must('grass gives way to your feet', apart(before.feet, pressed.feet) > 1, apart(before.feet, pressed.feet).toFixed(2));
  await ask('Object.assign(scene.me, { x: 2, y: 2 }); hands.run(4)');
  const risen = await meadow();
  must('and springs back when you have gone', apart(before.feet, risen.feet) < .05, apart(before.feet, risen.feet).toFixed(3));
  if (process.env.REVIEW_DIR) { await ask('scene.back(); Object.assign(scene.me, { x: -2.3, y: 4.9, way: [] }); scene.cam.cut = 1; hands.run(1); scene.go(1.5, 4.2); hands.run(.6)'); await shot('village-grass'); }

  await ask('scene.clock = 20.5; scene.me.x = -1.2; scene.me.y = -4.9; scene.me.z = 0; scene.me.way = []; scene.back(); scene.cam.cut = 1; hands.run(2)');
  await shot('village-lamplight');

  await ask('scene.clock = 11');
  must('you can board the train', await ask('hands.board()'));
  await ask('scene.train.wait = 0; scene.train.pace = 2; scene.walkTrain(-2, 0); hands.until(() => scene.me.lx > -2.1, 60)');
  must('you can walk through to the engine', await ask('scene.me.lx > -2.1'), String(await ask('scene.me.lx')));
  must('the train sets off', await ask('hands.until(() => scene.train.x > 60, 60)'));
  await shot('village-line');
  const over = await p.evaluate(() => {
    const seen = [...document.querySelectorAll('button, #say')].map((b) => [b.textContent.trim(), b.getBoundingClientRect()]).filter(([, r]) => r.width && r.height);
    return seen.flatMap(([a, r], i) => seen.slice(0, i).filter(([, q]) => r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom).map(([b]) => `${a} over ${b}`));
  });
  must('no button lies over another, or over what is said', !over.length, over.join());
  // The ring is one world long: whoever has gone past its end is set back once round, train and all.
  let worst = 0;
  let round = false;
  let far = 0;
  for (let k = 0; k < 60 && !round; k++) {
    worst = Math.max(worst, await ask('hands.ride(5)'));
    const at = await ask('scene.train.x');
    far = Math.max(far, at);
    round = at < far - 100;
  }
  must('the line leads once round', round, `as far as ${far.toFixed(0)}`);
  must('nothing jumps on the way', worst < .5, worst.toFixed(2));

  await ask('hands.until(() => scene.train.x > 100 && scene.train.x < 200, 200); hands.press(/Stop here/); hands.until(() => scene.train.state === "wait", 90); hands.press(/Get off/); hands.run(8)');
  must('you can get off out in the land', await ask('!scene.me.ride && scene.me.x > 90'), String(await ask('[scene.me.ride, scene.me.x, scene.train.state]')));
  must('and all of it has arrived', await settle());
  must('the catalog costs the game nothing', !asked.some((u) => /catalogue/.test(u)), asked.filter((u) => /catalogue/.test(u)).join());
  // home and back, by the front door
  await p.reload();
  await p.waitForFunction(READY, null, { timeout: 90000 });
  await p.evaluate(hands);
  await ask('scene.clock = 21');
  await p.click('#who');
  await p.click('#book button:has-text("Your home")');
  must('you find the way to your own door', await ask('hands.until(() => scene.me.goingIn, 90)'));
  must('it opens before you go in', await ask('hands.until(() => village.DOORS[4].open > .6, 3) && !!scene.me.way.length'));
  await Promise.all([p.waitForURL(/home\.html/), ask('hands.run(2)')]);
  await p.waitForFunction('globalThis.home && document.querySelector("#curtain.up") !== null', null, { timeout: 90000 });
  must('it is as late inside as it was outside', Math.abs(await ask('home.hour') - 21) < .5, String(await ask('home.hour')));
  await p.waitForFunction(() => document.elementFromPoint(200, 400)?.id === 'view');
  await p.click('#village');
  await p.waitForURL(/village\.html/, { timeout: 90000 });
  await p.waitForFunction(READY, null, { timeout: 90000 });
  must('and you come out at your own door', await ask('Math.hypot(scene.me.x - village.DOORS[4].h.x, scene.me.y - village.DOORS[4].h.y) < 3'));
  must('everything asked for is there', !failed.length, failed.slice(0, 3).join());
  must('no other site is asked for anything', !strange.length, strange.slice(0, 3).join());
});
