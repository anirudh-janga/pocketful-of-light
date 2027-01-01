const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { play } = require('./browser.cjs');
// npm run thumbs: after a build, takes the small picture of everything in the catalogue and puts them into the art store.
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
  for (const id of (process.env.ONLY?.split(',') ?? await p.evaluate('catalogue.all.map((i) => i.id)'))) {
    const picture = await p.evaluate(async (id) => {
      const c = globalThis.catalogue;
      history.replaceState(null, '', `#${id}`);
      await c.open();
      if (c.item.made.as === 'person') c.eye = { at: [0, 0, .76], far: 1.05, yaw: 0, pitch: 0 };
      while (!c.here) await new Promise((ok) => setTimeout(ok, 30));
      c.draw();
      const small = Object.assign(document.createElement('canvas'), { width: 240, height: 240 });
      small.getContext('2d').drawImage(document.querySelector('#view'), 0, 0, 240, 240);
      return small.toDataURL('image/webp', .82);
    }, id);
    must(`${id} has a small picture`, picture.length > 2000);
    fs.writeFileSync(path.join(folder, `${id}.webp`), Buffer.from(picture.split(',')[1], 'base64'));
  }
});
