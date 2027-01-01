const { play, tools } = require('./browser.cjs');
const { lines } = require('./lines.cjs');
const { cuts } = require('./cuts.cjs');
const { flashes } = require('./flash.cjs');
const { edges } = require('./shadows/edges.cjs');
const { ours, shaded, REACH } = require('./shadows/page.cjs');
const { screenshot, selected } = require('./review/capture.cjs');
const { rows } = require('../test/catalogue-inventory.json');
// Opens every entry in the catalogue, in turn, and asks each new thing for all it can do.
// PART=1/4 does a quarter of them, so that four can run side by side. SAY=1 names the slowest.
// Every check has a port of its own: demo 4311, style 4314, watch 4315, these from 4321.
const [part, parts] = (process.env.PART || '1/1').split('/').map(Number);
play(4320 + part, 'valley-catalogue.html?still', 'globalThis.catalogue', async (p, must) => {
  await p.evaluate(tools);
  await p.evaluate(lines);
  const ids = await p.evaluate(() => catalogue.ENTRIES.map((e) => e.id));
  must('everything is listed', ids.length > 200, `${ids.length}`);
  const listed = new Set(rows.map((r) => r.id));
  const strays = [...ids.filter((id) => !listed.has(id)), ...[...listed].filter((id) => !ids.includes(id))];
  must('the page shows what the list in test/catalogue-inventory.json says', rows.length === listed.size && !strays.length, strays.join());
  const lost = await p.evaluate((all) => all.filter(([link, id]) => catalogue.moved(link) !== id).map(([link]) => link),
    rows.flatMap((r) => r.links.map((link) => [link, r.id])));
  must('every old link in the list leads to its entry', !lost.length, lost.join());
  must('nothing is listed as belonging to an older game', !/first game/i.test(await p.evaluate(() => document.body.textContent)));
  must('every photograph belongs to something listed', await p.evaluate(() => {
    const { ENTRIES, LIKENESS } = catalogue;
    return Object.keys(LIKENESS).filter((k) => !ENTRIES.some((e) => e.id === k.split('/')[0])).join();
  }) === '');
  must('the photographs stand beside it, and can be put away', await p.evaluate(async () => {
    catalogue.choose('cow');
    const pane = document.querySelector('#photos');
    const pictures = [...pane.querySelectorAll('img')];
    await Promise.all(pictures.map((i) => i.decode()));
    const wide = document.querySelector('#view').clientWidth;
    document.querySelector('#compare').click();
    const away = pane.hidden && document.querySelector('#view').clientWidth > wide && location.hash.includes('alone');
    document.querySelector('#compare').click();
    return pictures.length > 1 && !pane.hidden && away;
  }));
  await p.setViewportSize({ width: 640, height: 400 }); // large enough to see each thing, and quicker
  if (part === 1) {
    const grounds = await p.evaluate(async () => {
      const { stage, choose, tread, perform } = catalogue;
      const walkers = [];
      const off = [];
      for (const { id } of catalogue.ENTRIES.filter((e) => e.group === 'Animals' && e.stands !== 'sketch')) {
        choose(id);
        if (!stage.made.stand) continue;
        walkers.push(id);
        for (const ground of ['slope', 'uneven', 'shore']) {
          tread(ground);
          perform('walk');
          for (let k = 0; k < 400; k++) {
            stage.step(0.1);
            const { at, height } = stage.made.being();
            if (Math.abs(at[13] - height(at[12], at[14])) > 0.05 || (ground === 'shore' && at[13] < 0)) off.push(`${id} on ${ground}`);
          }
          if (!location.hash.includes(ground)) off.push(`${ground} is not in the address`);
        }
        tread('');
      }
      choose('duck');
      return { walkers, off: [...new Set(off)], duck: !!stage.made.stand };
    });
    must('what walks can be tried on other ground, and stays on it', grounds.walkers.includes('cow') && !grounds.off.length, JSON.stringify(grounds));
    must('what swims is not put on a slope', !grounds.duck);
  }
  { // without what stops it in src/style/surfaces.ts, each of the four has one of these above 100
    const tree = ['maple', 'birch', 'larch', 'spruce'][(part - 1) % 4];
    const { turned, moved } = await p.evaluate(flashes, tree);
    must(`no leaves of a ${tree} change in a flash as you pass it`, turned < 10, `${turned} dots`);
    must(`nor as its shadows come along with you`, moved < 10, `${moved} dots`);
    if (part < 3) { // the needles of the other two are too thin to tell. Without what stops it: 2549 for a maple, 371 for a birch
      const { many, leafy } = await p.evaluate(cuts, tree);
      must(`no clump of leaves of a ${tree} cuts through another`, leafy > 50000 && many < 60, `${many} of ${leafy} dots`);
    }
  }
  const long = [];
  for (const id of ids.filter((_, k) => k % parts === part - 1)) {
    const from = Date.now();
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
      if (!/^(sky|light)-/.test(id)) {
        const { drawn, behind } = linesFromAbove(stage);
        if (drawn > 30 && behind > 0.02) out.push(`${Math.round(behind * 100)}% of its pencil lines fall on what is behind it`);
        if (id === 'cow' && drawn < 300) out.push(`it has hardly any pencil lines (${drawn} dots)`);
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
    long.push([Date.now() - from, id]);
  }
  if (process.env.SAY) console.log('longest:', long.sort((a, b) => b[0] - a[0]).slice(0, 12).map(([ms, id]) => `${id} ${(ms / 1000).toFixed(1)} s`).join(', '));
  for (const [from, to] of [['old-animal-hen', 'animal-hen'], ['animal-hen', 'animal-hen'], ['old-animal-fox', 'fox'], ['old-platform', 'platforms']]) {
    must(`the old link ${from} still works`, await p.evaluate(async ([a, b]) => {
      location.hash = `#${a}/0`;
      await new Promise((ok) => setTimeout(ok, 100));
      return catalogue.now.entry.id === b;
    }, [from, to]));
  }
  // Most of the shadow Blender finds. Without the fine picture (src/style/sky.ts) a hare had 114 and a lamp 54,
  // and under mist a cow had next to none in the evening.
  if (part === 1) {
    const asked = [['hare', 300], ['lamp', 95], ['flower-foxglove', 15], ['cow', 1500, 19], ['cow', 600, 22]];
    for (const [id, least, hour = 15] of asked) {
      const { picture, bare } = await p.evaluate(ours, { id, hour, reach: REACH });
      const found = await p.evaluate(shaded, [picture, bare]);
      must(`the ${id} throws its whole shadow at ${hour}:00`, found > least, `${Math.round(found)}, not ${least}`);
    }
    // Anirudh saw jagged, jerky shadows on an iPhone. In dots of the shadow picture; an edge used to stray by 0.27, and was 0.45 wide.
    for (const [far, where] of [[0, 'close by'], [24, 'far off']]) {
      const { strays, wide, slips, leaps, leaks } = await p.evaluate(edges, { far });
      const told = (v) => `${v.toFixed(2)} dots`;
      must(`the edge of a shadow is straight ${where}, without ledges`, strays < 0.12, told(strays));
      must(`and soft ${where}, but not a blur`, wide > 1.5 && wide < 3.5, told(wide));
      must(`it holds still ${where} as you walk`, slips < 0.12, told(slips));
      must(`it glides ${where} as the sun goes round`, leaps < (far ? 0.5 : 0.2), told(leaps));
      must(`no light leaks in where a thing stands on the ground ${where}`, leaks < 0.15, `${Math.round(leaks * 100)}%`);
    }
    const wrong = await p.evaluate(async () => {
      catalogue.choose('farmhouse');
      await catalogue.stage.made.ready?.();
      const found = [];
      catalogue.stage.scene.traverse((o) => {
        if (o.isMesh && o.castShadow && o.material.side === 0 && o.material.shadowSide !== 0) found.push(o.material.type);
      });
      return found;
    });
    must('what stands in the valley throws its shadow from the side towards the sun', !wrong.length, wrong.join(', '));
  }
  const requested = ids.filter((id, k) => selected.has(id) && k % parts === part - 1);
  if (requested.length) await p.setViewportSize({ width: 1440, height: 900 });
  for (const id of requested) {
    await p.evaluate(async (id) => {
      const { stage, choose } = catalogue;
      choose(id);
      stage.resize();
      stage.home();
      stage.step(1);
      stage.draw();
      await stage.made.ready?.();
      stage.draw();
    }, id);
    await screenshot(p, 'catalogue-' + id);
  }
});
