const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { play } = require('./browser.cjs');
// npm run thumbs: after a build, takes the small picture of everything in the catalogue (what is in the flower book has a portrait) and puts them into the art store.
// `-- FOLDER` keeps them in a folder instead, to look at first.
const folder = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'thumbs-'));
fs.mkdirSync(folder, { recursive: true });
process.on('exit', (code) => {
  if (code || process.argv[2]) return;
  const sent = spawnSync(process.execPath, ['--experimental-strip-types', '--no-warnings', 'studio/send-art.ts', folder, 'catalogue', 'thumbs'], { stdio: 'inherit' });
  if (sent.status) process.exitCode = 1;
});

play(4329, 'catalogue.html?still', 'globalThis.catalogue?.here', async (p, must) => {
  await p.setViewportSize({ width: 240, height: 240 });
  await p.addStyleTag({ content: '#name,#all,#word,#hands,#list{display:none!important}body{display:block!important}main{height:100%}' });
  for (const id of (process.env.ONLY?.split(',') ?? await p.evaluate('catalogue.all.filter((i) => !/flower|built/.test(i.made.as)).map((i) => i.id)'))) {
    const picture = await p.evaluate(async (id) => {
      const c = globalThis.catalogue;
      history.replaceState(null, '', `#${id}`);
      await c.open();
      if (c.item.made.as === 'person') c.eye = { at: [0, 0, .76], far: 1.05, yaw: 0, pitch: 0 };
      while (!c.here) await new Promise((ok) => setTimeout(ok, 30));
      const thing = document.querySelector('#drawn canvas');
      if (!thing) c.draw();
      const small = Object.assign(document.createElement('canvas'), { width: 240, height: 240 });
      const g = small.getContext('2d');
      if (thing) {
        // as large as what is painted allows: a bird's picture has room for its wings
        const { data } = thing.getContext('2d').getImageData(0, 0, thing.width, thing.height);
        let [l, t, r, b] = [thing.width, thing.height, 0, 0];
        for (let i = 3; i < data.length; i += 4) {
          if (data[i] < 40) continue;
          const [x, y] = [(i >> 2) % thing.width, Math.floor((i >> 2) / thing.width)];
          [l, t, r, b] = [Math.min(l, x), Math.min(t, y), Math.max(r, x + 1), Math.max(b, y + 1)];
        }
        const k = Math.min(3, 190 / Math.max(r - l, b - t)), [w, h] = [(r - l) * k, (b - t) * k];
        g.fillStyle = document.querySelector('#drawn.pond') ? '#78aab4' : '#84aa60';
        g.fillRect(0, 0, 240, 240);
        g.imageSmoothingQuality = 'high';
        g.drawImage(thing, l, t, r - l, b - t, 120 - w / 2, 120 - h / 2, w, h);
      } else g.drawImage(document.querySelector('#view'), 0, 0, 240, 240);
      return small.toDataURL('image/webp', .82);
    }, id);
    must(`${id} has a small picture`, picture.length > 900);
    fs.writeFileSync(path.join(folder, `${id}.webp`), Buffer.from(picture.split(',')[1], 'base64'));
  }
});
