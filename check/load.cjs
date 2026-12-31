const fs = require('node:fs');
const path = require('node:path');
const { gzipSync } = require('node:zlib');
const { play } = require('./browser.cjs');
// What a visit loads: a first one, one after that, and one with no connection.
const MOST = 340; // KB of scripts, as they are sent
const READY = 'document.body.classList.contains("ready")';
const KEPT = 'caches.open("pocketful-of-light").then((c) => c.keys()).then((all) => all.map((r) => r.url))';

/** The files a page has asked for before it was ready, and how long that took. */
const loaded = (p) => p.evaluate(() => {
  const all = performance.getEntriesByType('resource');
  return { files: all.map((r) => new URL(r.name).pathname), sent: all.reduce((sum, r) => sum + r.transferSize, 0) };
});
const size = (file) => gzipSync(fs.readFileSync(path.join('dist', file))).length / 1024;

play(4313, '', READY, async (p, must) => {
  await p.setViewportSize({ width: 320, height: 200 }); // the pictures are not what is tried here
  const { files } = await loaded(p);
  const scripts = [...new Set(files.filter((f) => f.endsWith('.js')))];
  const total = scripts.reduce((sum, f) => sum + size(f), 0);
  console.log(`a first visit: ${scripts.length} scripts, ${total.toFixed(0)} KB`);
  must('the scripts stay small', total > 0 && total < MOST, `${total.toFixed(0)} KB, and ${MOST} at most`);
  must('no sound is fetched before you touch anything', !files.some((f) => f.endsWith('.mp3')));
  must('no photograph is fetched by the game', !files.some((f) => f.endsWith('.jpg')), files.join());

  const all = await p.waitForFunction((want) => caches.open('pocketful-of-light').then((c) => c.keys())
    .then((kept) => kept.length > want && kept.length), scripts.length, { timeout: 20000 }).then(() => true, () => false);
  must('the game is kept for next time', all, String(await p.evaluate(KEPT)));

  await p.reload();
  await p.waitForFunction(READY, null, { timeout: 60000 });
  const again = await loaded(p);
  must('a second visit fetches no script', !again.sent, `${again.sent} bytes`);

  await p.context().setOffline(true);
  await p.reload();
  must('it starts with no connection', await p.waitForFunction(READY, null, { timeout: 60000 }).then(() => true, () => false));
  await p.context().setOffline(false);
});
