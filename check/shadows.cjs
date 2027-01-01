const { execFile } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { promisify } = require('node:util');
const { python } = require('../blender/home.cjs');
const { play } = require('./browser.cjs');
const { ours, compare, REACH } = require('./shadows/page.cjs');
// npm run shadows -- cow hare: holds our shadows against the true ones, which Blender finds by following the light. Give
// no name and it does the whole catalogue, worst first. `--hour 9` asks for another hour than three in the afternoon.
// `--prove` turns Blender's sun by ten degrees, and then takes our shadow away, and says that it sees both.
// The pictures are in visual-review/shadows/: white is right, blue is missing from ours, red is ours alone.
const words = process.argv.slice(2);
const at = words.indexOf('--hour');
const hour = at < 0 ? 15 : Number(words.splice(at, 2)[1]);
const prove = words.includes('--prove');
const names = words.filter((w) => !w.startsWith('--'));
const folder = path.join('visual-review', 'shadows');
const HANDS = 3; // pages, and then Blenders, at work side by side
const png = (url) => Buffer.from(url.split(',')[1], 'base64');
const url = (file) => `data:image/png;base64,${fs.readFileSync(file).toString('base64')}`;

const shares = (list) => Array.from({ length: HANDS }, (_, k) => list.filter((_, i) => i % HANDS === k)).filter((s) => s.length);
/** Blender draws all of these. */
async function blender(files) {
  const home = python();
  await Promise.all(shares(files).map((s) => promisify(execFile)(home, ['blender/shadow.py', ...s], { maxBuffer: 1 << 27 })));
}
const turned = ([x, y, z], by) => [x * Math.cos(by) + z * Math.sin(by), y, z * Math.cos(by) - x * Math.sin(by)];

play(4316, 'valley-catalogue.html?still', 'globalThis.catalogue', async (p, must) => {
  fs.mkdirSync(folder, { recursive: true });
  const all = await p.evaluate(() => catalogue.ENTRIES.filter((e) => e.ground !== false && !e.inside && !/^(sky|light|land|odd)-/.test(e.id)).map((e) => e.id));
  const ids = prove ? ['farmhouse'] : names.length ? names : all;
  const lost = ids.filter((id) => !all.includes(id));
  if (lost.length) throw Error(`Not in the catalogue, or without a floor for its shadow: ${lost.join(', ')}`);
  const shown = [];
  await Promise.all(shares(ids).map(async (share) => {
    const page = await p.context().browser().newPage();
    await page.setViewportSize({ width: 1100, height: 560 });
    await page.goto(p.url());
    await page.waitForFunction('globalThis.catalogue', null, { timeout: 90000 });
    for (const id of share) {
      const { picture, bare, ...told } = await page.evaluate(ours, { id, hour, reach: REACH });
      const file = path.join(folder, `${id}.json`);
      fs.writeFileSync(file, JSON.stringify(told));
      shown.push({ id, file, told: { sun: told.sun, leaves: told.leaves }, picture, bare });
    }
    await page.close();
  }));
  const judge = async ({ file, picture, bare, told }) => {
    const found = await p.evaluate(compare, [picture, bare, url(file.replace('.json', '-blender.png'))]);
    fs.writeFileSync(file.replace('.json', '.png'), png(found.map));
    return { right: found.right, leaves: told.leaves };
  };
  await blender(shown.map((s) => s.file));
  if (prove) {
    const [one] = shown;
    const { right } = await judge(one);
    const gone = await judge({ ...one, picture: one.bare });
    fs.writeFileSync(one.file, JSON.stringify({ ...JSON.parse(fs.readFileSync(one.file)), sun: turned(one.told.sun, Math.PI / 18) }));
    await blender([one.file]);
    const askew = await judge(one);
    console.log(`farmhouse ${percent(right)}, with the sun turned ${percent(askew.right)}, with no shadow ${percent(gone.right)}`);
    must('a sun that is ten degrees off is seen', askew.right < right - 0.05);
    must('a shadow that is missing is seen', gone.right === 0);
    return;
  }
  const list = [];
  for (const s of shown) list.push({ id: s.id, ...(await judge(s)) });
  list.sort((a, b) => (a.right ?? 2) - (b.right ?? 2));
  for (const { id, right, leaves } of list) {
    console.log(`${right === null ? 'no shadow to see' : percent(right).padStart(4)}  ${id}${leaves ? ', without its leaves' : ''}`);
  }
  for (const s of shown) fs.rmSync(s.file);
});
const percent = (v) => `${Math.round(v * 100)}%`;
