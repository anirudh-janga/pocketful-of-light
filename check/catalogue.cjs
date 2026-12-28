const { play, tools } = require('./browser.cjs');
// Opens every entry in the catalogue, in turn, and asks each new thing for all it can do.
// PART=1/2 does half of them, so that two can run side by side.
const [part, parts] = (process.env.PART || '1/1').split('/').map(Number);
play(4311 + part, 'catalogue.html?still', 'globalThis.catalogue', async (p, must) => {
  await p.evaluate(tools);
  const ids = await p.evaluate(() => catalogue.ENTRIES.map((e) => e.id));
  must('everything is listed', ids.length > 200, `${ids.length}`);
  const listed = require('node:fs').readFileSync(`${__dirname}/../plans/CATALOGUE.md`, 'utf8');
  for (const id of await p.evaluate(() => catalogue.ENTRIES.filter((e) => e.stands).map((e) => e.id))) {
    must(`${id} is in plans/CATALOGUE.md`, listed.includes(`\`${id}\``));
  }
  must('nothing is listed as belonging to an older game', !/first game/i.test(await p.evaluate(() => document.body.textContent)));
  for (const id of ids.filter((_, k) => k % parts === part - 1)) {
    const wrong = await p.evaluate(async (id) => {
      const { stage, choose, perform, now } = catalogue;
      const out = [];
      const draw = () => {
        stage.draw();
        return dots(stage.renderer);
      };
      choose(id);
      if (now.entry.id !== id) return ['did not open'];
      for (let k = 0; k < 4; k++) stage.step(0.25);
      draw();
      await stage.made.ready?.();
      stage.step(2);
      draw();
      const there = draw();
      const { object } = stage.made;
      if (!id.startsWith('sky-')) {
        object.visible = false;
        if (unlike(there, draw()) < 0.02) out.push('cannot be seen');
        object.visible = true;
      }
      if (now.entry.stands !== 'sketch') {
        for (const [act] of now.entry.acts ?? []) {
          perform(act);
          for (let k = 0; k < 3; k++) stage.step(0.3);
          draw();
        }
        if (stage.made.detail && !id.startsWith('odd-')) {
          for (const d of [1, 4]) {
            stage.made.detail(d);
            draw();
            await stage.made.ready();
            draw();
          }
        }
      }
      return out;
    }, id).catch((e) => [e.message.slice(0, 200)]);
    must(id, !wrong.length, wrong.join());
  }
  for (const [from, to] of [['old-animal-hen', 'animal-hen'], ['animal-hen', 'animal-hen'], ['old-animal-fox', 'fox'], ['old-platform', 'platforms']]) {
    must(`the old link ${from} still works`, await p.evaluate(async ([a, b]) => {
      location.hash = `#${a}/0`;
      await new Promise((ok) => setTimeout(ok, 100));
      return catalogue.now.entry.id === b;
    }, [from, to]));
  }
});
