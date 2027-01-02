const fs = require('node:fs');
const path = require('node:path');
const { play } = require('./browser.cjs');
// npm run closeup -- bakery: after a build, takes the six standard pictures of a thing in the catalogue and lays them beside
// photographs of real ones, as one sheet for the pull request.
const id = process.argv[2], began = Date.now();
if (!id) { console.error('Say which thing: npm run closeup -- bakery'); process.exit(1); }
const folder = 'visual-review/closeup', W = 720, H = 960;
// how far away, from which side (degrees round it), where in the picture to lean in, and the light
const SIX = [
  ['The whole of it', 'day', 0, 0], ['From behind', 'day', 180, 0], ['By lamplight', 'lamplight', 0, 0],
  ['From 3 m', 'day', 0, 3, [0, 0]], ['From 0.6 m', 'day', 0, .6, [-.25, -.1]], ['From 0.6 m, higher up', 'day', 0, .6, [.2, .35]],
];
play(4344, `catalogue.html?still#${id}`, 'globalThis.catalogue?.here', async (p, must) => {
  const found = await p.evaluate('catalogue.item.id') === id, flat = await p.evaluate('document.body.classList.contains("flat")');
  must(`there is a thing called ${id}`, found);
  must(`${id} is a model, not only a painting`, !flat);
  if (!found || flat) return;
  await p.setViewportSize({ width: W, height: H });
  await p.addStyleTag({ content: '#name,#all,#word,#hands,#list{display:none!important}body{display:block!important}main{height:100%}' });
  const pictures = [];
  for (const [words, light, side, far, at] of SIX) {
    const picture = await p.evaluate(async ([id, light, side, far, at]) => {
      const c = globalThis.catalogue;
      history.replaceState(null, '', `#${id}/${light}`);
      await c.open();
      c.close(0);
      c.eye = { ...c.eye, yaw: c.eye.yaw + side * Math.PI / 180 };
      c.draw();
      // the spot may be beside a thin thing: then the nearest part of it
      if (far) for (const round of [.07, .2, .5, 1]) if (c.lean(...at, far, round)) break;
      while (!c.here) await new Promise((ok) => setTimeout(ok, 30));
      c.draw();
      return [document.querySelector('#view').toDataURL('image/jpeg', .92), c.eye.far];
    }, [id, light, side, far, at]);
    must(`${words} is taken`, picture[0].length > 20000 && (!far || Math.abs(picture[1] - far) < .01));
    pictures.push([words, picture[0]]);
  }
  const photos = await p.evaluate(async () => {
    document.querySelector('#real').hidden || document.querySelector('#real').click();
    for (let k = 0; k < 100 && !document.querySelector('.photo') && !document.querySelector('#real').hidden; k++) await new Promise((ok) => setTimeout(ok, 50));
    return [...document.querySelectorAll('.photo')].map((f) => [[...f.querySelector('figcaption').childNodes].map((n) => n.textContent).join(' ').replace(/ Source$/, ''), f.querySelector('img').src]);
  });
  const sheet = await p.context().browser().newPage();
  await sheet.setViewportSize({ width: photos.length ? 2000 : 1500, height: 1000 });
  const text = (s) => s.replace(/[<&]/g, (c) => `&#${c.charCodeAt(0)};`), card = ([words, src]) => `<figure><img src="${src}"><figcaption>${text(words)}</figcaption></figure>`;
  await sheet.setContent(`<style>body{margin:12px;display:flex;gap:12px;background:#fbf1dc;color:#3b2a1f;font:16px/1.35 system-ui}figure{margin:0}img{width:100%;display:block}
    figcaption{padding:5px 0 10px}.six{flex:1;display:grid;grid-template-columns:repeat(3,1fr);gap:0 8px;align-content:start}.real{width:480px}</style>
    <div class="six">${pictures.map(card).join('')}</div>${photos.length ? `<div class="real">${photos.map(card).join('')}</div>` : ''}`, { waitUntil: 'load' });
  fs.mkdirSync(folder, { recursive: true });
  const file = path.join(folder, `${id}.png`);
  await sheet.screenshot({ path: file, fullPage: true });
  console.log(`${file}, in ${((Date.now() - began) / 1000).toFixed(0)} seconds${photos.length ? '' : '. No photographs are named for it in game/catalogue/likeness.ts'}`);
});
