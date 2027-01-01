const path = require('node:path');
const { play } = require('./browser.cjs');
// The catalog of the painted game, at the size of a phone held upright: everything in it is opened by its address, in
// every way it stands, and must fill a fair part of the picture. PART=1/3 takes a third of it.
const [part, parts] = (process.env.PART || '1/1').split('/').map(Number);
const HERE = 'globalThis.catalogue?.here';

play(4330 + part, 'catalogue.html?still', HERE, async (p, must) => {
  const failed = [];
  p.on('response', (r) => r.status() >= 400 && failed.push(r.url()));
  const shot = async (name) => { if (process.env.REVIEW_DIR) await p.screenshot({ path: path.join(process.env.REVIEW_DIR, `${name}.png`) }); };
  const open = async (address) => {
    await p.evaluate(async (a) => { history.replaceState(null, '', a); await catalogue.open(); }, address);
    await p.waitForFunction(HERE, null, { timeout: 60000 });
    await p.evaluate('catalogue.draw()');
  };
  /** How much of the middle of the picture is near, where the thing stands: a part of 1. */
  const filled = () => p.evaluate(() => {
    const { stage, eye } = catalogue;
    let n = 0;
    for (let y = -.55; y <= .55; y += .1) for (let x = -.9; x <= .9; x += .15) { const d = stage.deep(x, y); if (d && d < eye.far * 1.6 && d > eye.far * .3) n++; }
    return n / 156;
  });
  await p.setViewportSize({ width: 300, height: 560 });
  const all = await p.evaluate('catalogue.all.flatMap((i) => (i.looks ?? [0]).map((_, k) => [i.id, k]))');
  for (const [id, look] of all.filter((_, k) => k % parts === part - 1)) {
    await open(look ? `#${id}/day/${look}` : `#${id}`);
    must(`${id} is what its address names`, await p.evaluate('catalogue.item.id') === id);
    must(`${id} ${look} stands in the picture`, await filled() > .12, (await filled()).toFixed(2));
    must(`${id} ${look} arrived without a word of trouble`, !/did not/.test(await p.textContent('#word')));
  }

  await p.setViewportSize({ width: 390, height: 844 });
  if (part === 1) {
    await open('#chalet');
    await shot('things-chalet');
    must('nothing runs off the side', await p.evaluate('document.documentElement.scrollWidth <= innerWidth'));
    // a tap leans in, and the whole is one press away
    const before = await p.evaluate('catalogue.eye.far');
    await p.mouse.click(195, 420);
    const near = await p.evaluate('catalogue.eye.far');
    must('a tap leans in', near < before * .6, `${before} to ${near}`);
    await p.click('#far button:nth-child(3)');
    must('there is a closer look yet', await p.evaluate('catalogue.eye.far') <= .61);
    await p.click('#far button:nth-child(1)');
    must('and the whole again', Math.abs(await p.evaluate('catalogue.eye.far') - before) < .01);
    await p.mouse.move(100, 400); await p.mouse.down(); await p.mouse.move(150, 400); await p.mouse.move(200, 400); await p.mouse.up();
    must('a finger turns it', Math.abs(await p.evaluate('catalogue.eye.yaw')) > .2);
  }
  if (part === parts) {
    // whatever was shown before is given back: on a phone, memory is short
    await open('#cow');
    await p.evaluate(() => {
      const G = WebGL2RenderingContext.prototype;
      globalThis.held = {};
      for (const kind of ['Texture', 'Buffer', 'VertexArray', 'Framebuffer', 'Renderbuffer']) {
        const [make, drop] = [G[`create${kind}`], G[`delete${kind}`]];
        globalThis.held[kind] = 0;
        G[`create${kind}`] = function () { globalThis.held[kind]++; return make.call(this); };
        G[`delete${kind}`] = function (q) { if (q) globalThis.held[kind]--; drop.call(this, q); };
      }
    });
    for (const a of ['#bakery', '#oak', '#juna', '#train', '#willow', '#cow']) await open(a);
    const held = await p.evaluate('JSON.stringify(held)');
    must('nothing is kept of what was shown before', !/[1-9]/.test(held), held);
    await open('#juna/lamplight');
    await shot('things-juna-lamplight');
    await p.click('#all');
    await p.waitForFunction(() => [...document.querySelectorAll('.shelf img')].every((i) => i.complete || i.getBoundingClientRect().top > innerHeight));
    must('everything in sight has its small picture', await p.evaluate(() => [...document.querySelectorAll('.shelf img')].every((i) => !i.complete || i.naturalWidth > 0)));
    await shot('things-list');
    await p.fill('#search', 'hen pecks');
    must('a search that finds nothing says so', await p.isVisible('#none'));
    await p.fill('#search', 'chalet');
    await p.click('.shelf a');
    must('a pick from the list opens it', await p.evaluate('location.hash') === '#chalet/lamplight' && !await p.isVisible('#list'));
  }
  must('everything asked for is there', !failed.length, failed.slice(0, 3).join());
});
