const path = require('node:path');
const { play } = require('./browser.cjs');
// The traveler's room at the size of a phone: its frames start empty, a picture from the album goes into one and hangs there again on
// the next visit, and its doors lead to the garden and to the village. Time stands still and is stepped by hand.
const READY = 'globalThis.home && document.querySelector("#curtain").classList.contains("up")';

/** Puts two pictures into the album, as the camera would. */
const photograph = async () => {
  const db = await new Promise((ok) => {
    const r = indexedDB.open('lantern-halt-album', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('pictures', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
  });
  for (const [id, w, h, title] of [[1, 600, 400, 'The well at noon'], [2, 400, 600, 'Oda by the pump']]) {
    const c = new OffscreenCanvas(w, h);
    const g = c.getContext('2d');
    for (let k = 0; k < 24; k++) { g.fillStyle = `hsl(${id * 90 + k * 9} 60% ${35 + k}%)`; g.fillRect((k % 6) * w / 6, Math.floor(k / 6) * h / 4, w / 6, h / 4); }
    const print = await (await c.convertToBlob({ type: 'image/jpeg' })).arrayBuffer();
    await new Promise((ok) => { db.transaction('pictures', 'readwrite').objectStore('pictures').put({ id, w, h, title, print }).onsuccess = ok; });
  }
  db.close();
};

play(4331, 'home.html', 'document.querySelector("dialog.choose")', async (p, must) => {
  const shot = (name) => process.env.REVIEW_DIR && p.screenshot({ path: path.join(process.env.REVIEW_DIR, `${name}.png`) });
  const failed = [];
  p.on('response', (r) => r.status() >= 400 && failed.push(r.url()));
  const begin = async () => {
    await p.waitForFunction(READY, null, { timeout: 90000 });
    // the curtain takes a moment to rise, and until then nothing under it can be tapped
    await p.waitForFunction(() => document.elementFromPoint(200, 400)?.id === 'view');
    await p.evaluate(() => {
      globalThis.requestAnimationFrame = () => 0;
      globalThis.run = (s) => { for (let i = 0; i < s * 30; i++) home.live(1 / 30); home.draw(); };
      run(2);
    });
  };
  /** Taps the middle of something in the room, given as the eye sees it. */
  const tap = async (u, v) => {
    const [x, y] = await p.evaluate(([a, b]) => { const e = home.sight.eye; return [innerWidth / 2 + (a - e.u) * e.zoom, innerHeight / 2 - (b - e.v) * e.zoom]; }, [u, v]);
    await p.mouse.click(x, y);
  };
  const look = (u) => p.evaluate((a) => { home.sight.move(a - home.sight.eye.u, 0); home.draw(); }, u);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.click('.choose [type=submit]');
  await begin();
  must('the frames start empty', await p.evaluate(() => home.frames.length === 7 && home.frames.every((f) => f === null)));
  // the frames over the fireplace and over the bed
  const [fire, bed] = [[1.67, 1.84], [-0.9, 2.88]];
  await tap(...fire);
  await p.waitForSelector('.shots');
  must('without pictures the album says where to take some', await p.isVisible('.shots .go'));
  await p.click('.shots .top button:last-child');

  await p.evaluate(photograph);
  const hang = async (at, k, frame) => {
    await tap(...at);
    await p.click(`.prints button:nth-child(${k})`);
    await p.waitForFunction((n) => home.frames[n] !== null, frame);
  };
  await hang(fire, 2, 2);
  await look(-1);
  await hang(bed, 1, 0);
  await p.evaluate(() => { home.sight.free = false; run(3); });
  await shot('home-day');
  await tap(...fire);
  must('a picture can be taken out again', await p.waitForSelector('.shots .top button:not([hidden]) >> text=Leave it empty', { timeout: 9000 }).then(() => true, () => false));
  await p.waitForTimeout(400);
  await shot('home-album');
  await p.keyboard.press('Escape');
  await p.reload();
  await begin();
  must('the pictures hang there again on the next visit', await p.evaluate(() => home.frames[0] === 2 && home.frames[2] === 1));
  must('nothing is missing', !failed.length, failed.join(' '));
  await p.click('#garden');
  await p.evaluate(() => run(8));
  await p.waitForURL(/garden\.html/);
  must('the back door leads to the garden', true);
});
