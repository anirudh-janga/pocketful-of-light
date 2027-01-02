const fs = require('node:fs');
const path = require('node:path');
const { play } = require('./browser.cjs');
// The camera in the painted village, at the size of a phone held upright: raised and lowered twenty times, a picture that
// outlives the page, and the view from above as it was. PLACES=20 also takes that many pictures from random places,
// and with SELFIES=1 those are of the traveler, every other one with a neighbor.
const READY = 'document.querySelector("#curtain.up") !== null';
const TIMES = 20;

/** Runs before the page: counts what lies on the graphics chip. */
const counted = () => {
  const G = WebGL2RenderingContext.prototype;
  globalThis.chip = {};
  for (const kind of ['Texture', 'Buffer', 'Framebuffer', 'Renderbuffer', 'VertexArray', 'Program']) {
    const [make, drop] = [G[`create${kind}`], G[`delete${kind}`]];
    globalThis.chip[kind] = 0;
    G[`create${kind}`] = function () { globalThis.chip[kind]++; return make.call(this); };
    G[`delete${kind}`] = function (q) { if (q) globalThis.chip[kind]--; drop.call(this, q); };
  }
};

/** Runs in the page. The game's own clock stands still and is stepped by hand. */
const hands = () => {
  const S = globalThis.scene, C = globalThis.shoot, V = globalThis.village;
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  globalThis.requestAnimationFrame = () => 0;
  globalThis.hands = {
    /** Puts the traveler somewhere, as the village sees it, at an hour. */
    stand(x, y, hour) {
      Object.assign(S.me, { x, y, z: V.floor(x, y), way: [], then: null });
      S.clock = hour; S.cam.cut = 1; S.live(.01); S.live(.01);
    },
    /** Waits until the view from above has everything in it, and draws it. */
    async above() {
      for (let i = 0; i < 200; i++) { S.step(); const all = S.keepUp(.5); S.draw(); if (all && i > 5) break; await wait(30); }
      S.keepUp(1); S.draw();
    },
    /** Raises the camera once all that it could see has arrived. */
    async raise() {
      for (let i = 0; i < 900; i++) { if (C.near() && !C.MODEL.ready.length && !C.MODEL.busy) break; await wait(20); }
      C.open();
      for (let i = 0; i < 3; i++) { C.frame(.016); await wait(10); } // the first ones also prepare the focus
      return C.up;
    },
    chip: () => JSON.stringify(globalThis.chip),
    /** A spot with room to walk, never the same twice in a run. */
    somewhere(k) {
      for (let i = 1; ; i++) {
        const [a, b] = [Math.sin(k * 91.7 + i * 12.9), Math.sin(k * 47.3 + i * 78.2)].map((q) => q * 43758.5 - Math.floor(q * 43758.5));
        const [x, y] = V.spot((a - .5) * 50, (b - .5) * 62);
        if (S.open(x, y) && !S.inHouse(x, y)) return [x, y];
      }
    },
  };
};

play(4333, 'village.html', READY, async (p, must) => {
  const failed = [];
  p.on('response', (r) => r.status() >= 400 && failed.push(r.url()));
  await p.setViewportSize({ width: 390, height: 844 });
  await p.addInitScript(counted);
  const open = async () => { await p.reload(); await p.waitForFunction(READY, null, { timeout: 90000 }); await p.evaluate(hands); };
  const ask = (what) => p.evaluate(what);
  await open();
  await p.addStyleTag({ content: '#curtain,#say{display:none!important}' });

  await ask('hands.stand(-8.4, -9.3, 16); hands.above()');
  const before = await p.locator('#view').screenshot();
  must('the camera can be raised', await ask('hands.raise()'));
  await p.waitForFunction('shoot.near(), shoot.gather(), shoot.myPicture()', null, { timeout: 20000, polling: 50 }); // at hand, for a selfie
  await ask('shoot.lower()');
  const first = await ask('hands.chip()');
  for (let k = 1; k < TIMES; k++) await ask('hands.raise().then(() => shoot.lower())');
  const last = await ask('hands.chip()');
  must('twenty times up and down leaves nothing behind', first === last, `${first} then ${last}`);
  await ask('hands.above()');
  must('the view from above is as it was', before.equals(await p.locator('#view').screenshot()));

  await ask('hands.raise().then(() => { shoot.draft = 4; return shoot.take(); })');
  must('a picture goes into the album', await ask('shoot.album.length') === 1);
  await ask('shoot.turnRound(true)');
  must('the camera turns round to you', await p.waitForFunction('shoot.frame(.05); shoot.MODEL.busy || shoot.MODEL.ready.length ? 0 : shoot.mine.length', null, { timeout: 9000, polling: 50 }).then(() => true, () => false));
  await ask('shoot.invite(scene.folk[0]); shoot.take()');
  must('a picture of yourself is told apart', await ask('shoot.album[0].self?.names.length === 2 && shoot.album[0].who[0].kind === "you"'));
  await ask('shoot.lower()');
  must('put away, it looks forward again', await ask('!shoot.ME.on && !document.body.classList.contains("selfie")'));
  await open();
  must('the album outlives the page', await p.waitForFunction('shoot.album.length === 2', null, { timeout: 9000 }).then(() => true, () => false));

  await ask('village.back(); scene.me.x = 150; scene.live(.01); shoot.raise()');
  must('out along the line it stays down', !await ask('shoot.up'));
  must('and says so', /Lantern Halt/.test(await ask('document.querySelector("#say").textContent')));

  for (let k = 0; k < (+process.env.PLACES || 0); k++) {
    for (const hour of [13, 21]) {
      await ask(`shoot.up && shoot.lower(); hands.stand(...hands.somewhere(${k}), ${hour})`);
      await ask(`scene.me.a = ${k * 2.4}; hands.raise().then(() => { shoot.draft = 2; })`);
      if (process.env.SELFIES) {
        await ask(`shoot.turnRound(true); Object.assign(shoot.ME, { pose: ['self1', 'self2', 'self3'][${k} % 3], mood: ['smile', 'laugh', 'wink', 'calm'][${k} % 4] }); if (${k} % 2) shoot.invite(scene.folk[${k} % 5])`);
        await p.waitForFunction('shoot.frame(.1); !shoot.MODEL.busy && !shoot.MODEL.ready.length && shoot.ME.in === (shoot.ME.friend ? 1 : 0)', null, { timeout: 30000, polling: 50 });
      }
      await ask('shoot.take()');
      const jpeg = await ask('btoa(new Uint8Array(shoot.album[0].print).reduce((a, x) => a + String.fromCharCode(x), ""))');
      fs.writeFileSync(path.join(process.env.REVIEW_DIR || '.', `place-${k}-${hour}.jpg`), Buffer.from(jpeg, 'base64'));
    }
  }
  // a picture taken here can hang at home
  await p.goto(p.url().replace(/village\.html.*/, 'home.html'));
  await p.click('.choose [type=submit]');
  await p.waitForFunction('globalThis.home && document.elementFromPoint(200, 400)?.id === "view"', null, { timeout: 90000 });
  await p.mouse.click(...await p.evaluate(() => { const e = home.sight.eye; return [innerWidth / 2 + (1.67 - e.u) * e.zoom, innerHeight / 2 - (1.84 - e.v) * e.zoom]; }));
  await p.click('.prints button');
  must('a picture from the camera hangs in a frame', await p.waitForFunction(() => home.frames.some((f) => f !== null), null, { timeout: 9000 }).then(() => true, () => false));
  must('everything asked for is there', !failed.length, failed.slice(0, 3).join());
});
