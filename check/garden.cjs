const path = require('node:path');
const { play } = require('./browser.cjs');
// The garden behind the traveler's house, at the size of a phone: it loads behind its curtain, you walk, open the flower book,
// plant, take back, and find all of it there again. Its own clock stands still and is stepped by hand.
const MOST = 9e6; // bytes before the first look
const READY = 'globalThis.garden && document.querySelector("#curtain").classList.contains("up")';

play(4329, 'garden.html', 'document.querySelector("dialog.choose")', async (p, must) => {
  const shot = (name) => process.env.REVIEW_DIR && p.screenshot({ path: path.join(process.env.REVIEW_DIR, `${name}.png`) });
  const failed = [];
  p.on('response', (r) => r.status() >= 400 && failed.push(r.url()));
  const stop = () => p.evaluate(() => {
    globalThis.requestAnimationFrame = () => 0;
    globalThis.run = (s) => { for (let i = 0; i < s * 30; i++) garden.live(1 / 30); garden.draw(); };
  });
  const run = (s) => p.evaluate((n) => run(n), s);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.click('.choose [type=submit]');
  await p.waitForFunction(READY, null, { timeout: 90000 });
  await stop();
  const sum = await p.evaluate(() => performance.getEntriesByType('resource').reduce((n, r) => n + r.encodedBodySize, 0));
  console.log(`the first look at the garden: ${(sum / 1e6).toFixed(1)} MB`);
  must('the first look stays small', sum > 1e6 && sum < MOST, `${(sum / 1e6).toFixed(1)} MB`);
  await run(0.5);
  await p.waitForTimeout(900);
  await shot('garden-day');

  const where = () => p.evaluate(() => [garden.parts.me.x, garden.parts.me.y]);
  const plants = () => p.evaluate(() => garden.parts.beds.plants.length);
  const before = await where();
  await p.mouse.click(200, 560);
  await run(3);
  const after = await where();
  must('a tap on the ground makes you walk there', Math.hypot(after[0] - before[0], after[1] - before[1]) > 1, String(after));

  const had = await plants();
  await p.click('#plant');
  await p.click('.chapters button:first-child');
  await p.click('.flowers .grid button:first-child');
  must('choosing a flower puts it in the tray', await p.isVisible('.tray'));
  await p.waitForTimeout(500);
  await p.mouse.move(60, 600);
  await p.mouse.down();
  for (let x = 60; x < 330; x += 15) await p.mouse.move(x, 600 + Math.sin(x / 40) * 20);
  await p.mouse.up();
  const drift = await plants();
  must('a line over the lawn leaves a drift of flowers', drift - had > 6, `${drift - had}`);
  must('two fingers or a drag while planting do not move the view', await p.evaluate(() => !garden.sight.free));
  await run(12);
  await shot('garden-planted');
  await p.click('.tray [aria-label=Undo]');
  must('undo takes the whole line back', await plants() === had);
  await p.mouse.click(120, 320);
  const kept = await plants();
  must('a tap plants a clump', kept > had);
  await p.click('.tray .done');

  await p.click('#plant');
  await p.click('.flowers .back');
  await p.click('.sets');
  await p.click('.flowers .grid button:has-text("White fence")');
  await p.waitForTimeout(900);
  const fenced = await plants();
  await p.mouse.move(90, 380);
  await p.mouse.down();
  for (let x = 90; x < 330; x += 12) await p.mouse.move(x, 380 + Math.sin(x / 60) * 30);
  await p.mouse.up();
  await run(0.5);
  must('a fence goes up along the finger', await plants() - fenced > 3, `${await plants() - fenced}`);
  await shot('garden-fence');
  for (let n = await plants(); n > kept; n = await plants()) await p.click('.tray [aria-label=Undo]');
  await p.click('.tray .done');

  const draw = async (name, across) => {
    await p.click('#plant');
    if (!await p.isVisible('.sets')) await p.click('.flowers .back');
    await p.click('.sets');
    await p.click(`.flowers .grid button:has-text("${name}")`);
    await p.waitForTimeout(600);
    await p.mouse.move(...across[0]);
    await p.mouse.down();
    await p.mouse.move(...across[1], { steps: 12 });
    await p.mouse.up();
    await run(1);
    await p.click('.tray .done');
  };
  const own = await plants();
  await draw('Pond', [[70, 400], [230, 430]]);
  must('a pond can be dug', await p.evaluate(() => garden.parts.beds.plants.some((q) => q.id === 'pond')));
  await draw('Little bridge', [[150, 415], [150, 415]]);
  must('a bridge finds its way over it', await p.evaluate(() => garden.parts.beds.plants.some((q) => q.id === 'bridge')));
  await shot('garden-pond');
  await p.evaluate(() => { for (let k = 0; k < 2; k++) garden.step(garden.parts.beds.undo()); });
  must('and both taken back', await plants() === own && !await p.evaluate(() => garden.parts.beds.plants.some((q) => q.id === 'pond')));

  await p.evaluate(() => { garden.hour = 21.9; run(0.1); });
  await shot('garden-lamplight');
  await p.reload();
  await p.waitForFunction(READY, null, { timeout: 90000 });
  await stop();
  must('the garden is there again on the next visit', await plants() === kept);
  const drawn = await p.evaluate(() => garden.parts.painter.said.sprites);
  must('only what can be seen is drawn', drawn > 20 && drawn < 900, `${drawn}`);
  must('nothing is missing', !failed.length, failed.join(' '));
  await p.click('#leave');
  await p.waitForURL(/village\.html/);
  must('the gate leads to the village', true);
});
