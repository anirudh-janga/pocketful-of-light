const path = require('node:path');
const { play } = require('./browser.cjs');
// The catalog of the painted game, at the size of a phone held upright: everything in it is opened by its address, in
// every way it stands, and must fill a fair part of the picture. PART=1/3 takes a third of it.
const [part, parts] = (process.env.PART || '1/1').split('/').map(Number);
const HERE = 'globalThis.catalogue?.here';

play(4340 + part, 'catalogue.html?still', HERE, async (p, must) => {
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
  /** Whether what is only painted is there, and fits. */
  const painted = () => p.evaluate(() => {
    const all = [...document.querySelectorAll('#drawn :is(img, canvas)')];
    return all.length > 0 && all.every((i) => i.offsetWidth > 20 && i.offsetWidth <= innerWidth - 32 && (i.naturalWidth ?? i.width) > 20);
  });
  await p.setViewportSize({ width: 300, height: 560 });
  const all = await p.evaluate('catalogue.all.filter((i) => i.made.as !== "flower").flatMap((i) => (i.looks ?? [0]).map((_, k) => [i.id, k]))');
  for (const [id, look] of all.filter((_, k) => k % parts === part - 1)) {
    await open(look ? `#${id}/day/${look}` : `#${id}`);
    must(`${id} is what its address names`, await p.evaluate('catalogue.item.id') === id);
    if (await p.evaluate('document.body.classList.contains("flat")')) must(`${id} has its pictures`, await painted());
    else must(`${id} ${look} stands in the picture`, await filled() > .12, (await filled()).toFixed(2));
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
    // photographs of the real thing beside it
    await p.click('#real');
    await p.waitForFunction(() => { const all = [...document.querySelectorAll('.photo img')]; return all.length === 3 && all[0].naturalWidth > 300; }, null, { timeout: 15000 });
    await p.evaluate('catalogue.draw()');
    must('ours and the photographs share the picture', await p.evaluate(() => {
      const [a, b] = ['#view', '#photos'].map((q) => document.querySelector(q).getBoundingClientRect());
      return a.height > 200 && b.height > 150 && a.bottom <= b.top + 1;
    }));
    await shot('things-photographs');
    await open('#juna');
    must('who has no photographs has the whole picture again', !await p.isVisible('#photos') && !await p.isVisible('#real'));
    await open('#poppy');
    must('a flower has its photographs after it', await p.evaluate('document.querySelectorAll("#drawn .photo").length') === 2);
    await open('#chalet');
    await p.click('#real');
    must('and they go away again', !await p.isVisible('#photos'));
  }
  if (part === 2) {
    // every flower has its pictures, and a few of them are opened
    const flowers = await p.evaluate('catalogue.all.filter((i) => i.made.as === "flower").map((i) => i.id)');
    const there = await p.evaluate(async (ids) => {
      const ok = await Promise.all(ids.flatMap((id) => ['book', 'flowers'].map(async (f) => (await fetch(`art/home-garden/${f}/${id}.webp`, { method: 'HEAD' })).headers.get('content-type') === 'image/webp')));
      return ok.filter((v) => !v).length;
    }, flowers);
    must(`all ${flowers.length} flowers have their pictures`, flowers.length > 200 && there === 0, `${there} missing`);
    for (const id of ['hydrangea', 'waterlily', flowers[0], flowers.at(-1)]) { await open(`#${id}`); must(`${id} is shown`, await painted()); }
    await open('#hydrangea');
    await shot('things-hydrangea');
    await p.click('#all');
    await p.click('#jumps button');
    must('the list goes to the flowers', await p.evaluate(() => { const y = document.querySelector('[data-group^="Flowers"]').getBoundingClientRect().top; return y > 60 && y < 400; }));
    await p.click('#shut');
    // a model that arrives late does not cover the flower that was asked for after it
    await p.evaluate(async () => { history.replaceState(null, '', '#train'); const late = catalogue.open(); history.replaceState(null, '', '#hydrangea'); await catalogue.open(); await late; });
    must('the last one asked for is the one shown', await painted() && await p.evaluate('catalogue.here && !document.querySelector("#cost").textContent.trim() && !document.querySelector("#word").textContent'));
  }
  if (part === 2) {
    // the wheel of the mill goes round: its far rim is somewhere else a while later
    await open('#mill-wheel');
    const wheel = (rolled) => p.evaluate((r) => { const c = globalThis.catalogue; c.stage.state.rolled = r; c.draw(); return document.querySelector('#view').toDataURL(); }, rolled);
    must('the mill wheel turns', await wheel(0) === await wheel(0) && await wheel(0) !== await wheel(.4));
    // without ?still, the animals of the garden go round on the spot
    await p.goto(p.url().replace(/\?still.*/, '#garden-ducks'));
    await p.waitForFunction(HERE, null, { timeout: 60000 });
    const seen = () => p.evaluate('document.querySelector("#drawn canvas").toDataURL()');
    const one = await seen();
    await p.waitForTimeout(700);
    must('the ducks turn round', await seen() !== one);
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
