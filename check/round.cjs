const { play } = require('./browser.cjs');
const { READY, PROVE, open } = require('./painted.cjs');
// A whole ride round the line, with the land arriving as it does in the game: the eye never jerks, and what is held in
// memory stays level, both after the ride (PART=1/2) and after a visit to another map (PART=2/2). PROVE=1 puts a leak and a jerk in.
// Times what it was after the first minute, and 1 MB in the page, as a browser also keeps code that has run.
// The eye in metres from one step to the next: where the land gets lower it glides .124.
const MOST = { more: 1.05, slack: 1, jerk: .15 };

/** In the page: rides on for so many seconds, letting the land arrive, and gives the worst jerk of the eye against the train. */
const ride = async ({ seconds, jerk }) => {
  const S = globalThis.scene, V = globalThis.village;
  const off = () => { const x = S.train.x; return [S.cam.u - x * V.rx, S.cam.v - x * V.fx * V.SP]; };
  let worst = 0;
  for (let i = 0; i < seconds * 30; i++) {
    const a = off(), z = S.cam.z;
    S.live(1 / 30);
    if (jerk && i === 50) S.cam.u += .5;
    const b = off();
    if (Math.abs(S.cam.z - z) < .01) worst = Math.max(worst, Math.hypot(a[0] - b[0], a[1] - b[1]));
    if (i % 60 === 59) await globalThis.hands.arrive();
  }
  return worst;
};

const part = parseInt(process.env.PART ?? '0', 10); // none: both

play(4347 + part, 'village.html', READY, async (p, must) => {
  const ask = (what) => p.evaluate(what);
  const cdp = await p.context().newCDPSession(p);
  const held = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    const { usedSize } = await cdp.send('Runtime.getHeapUsage');
    return { page: usedSize / 1e6, chip: await ask('chipBytes()') / 1e6, tiles: await ask('scene.shelfOf.size'), columns: await ask('scene.packs.size') };
  };
  const say = (m) => `${m.page.toFixed(1)} MB in the page, ${m.chip.toFixed(0)} MB on the chip, ${m.tiles} tiles, ${m.columns} columns`;
  const level = (what, a, b) => must(what, b.page < a.page * MOST.more + MOST.slack && b.chip < a.chip * MOST.more, `${say(a)}, then ${say(b)}`);
  const setOff = async () => {
    await open(p);
    must('you can board the train', await ask('scene.clock = 11, hands.board()'));
    await ask('scene.train.wait = 0; scene.train.pace = 2; hands.run(2)');
    await p.evaluate(ride, { seconds: 50 });
  };

  await setOff();
  const first = await held();
  console.log(`after the first minute: ${say(first)}`);
  if (part !== 2) {
    let worst = 0, far = 0, round = false;
    for (let k = 0; k < 60 && !round; k++) {
      if (PROVE) await ask('(globalThis.leak ??= []).push(Array.from({ length: 1e5 }, (_, i) => ({ i })))');
      worst = Math.max(worst, await p.evaluate(ride, { seconds: 5, jerk: PROVE && k === 1 }));
      const x = await ask('scene.train.x');
      far = Math.max(far, x);
      round = x < far - 100;
      if (PROVE && k === 3) break;
    }
    const last = await held();
    if (PROVE) {
      must('a leak is seen', last.page > first.page * MOST.more + MOST.slack, say(last));
      must('a jerk is seen', worst > MOST.jerk, worst.toFixed(3));
      return;
    }
    console.log(`after once round: ${say(last)}; the eye moved at most ${worst.toFixed(3)} m in a step`);
    must('the line leads once round', round, `as far as ${far.toFixed(0)}`);
    must('the eye never jerks', worst < MOST.jerk, worst.toFixed(3));
    level('a whole ride leaves nothing behind', first, last);
  }
  if (part === 1) return;

  await p.goto(p.url().replace(/village\.html.*/, 'garden.html'));
  await p.click('.choose [type=submit]');
  await p.waitForFunction(() => document.elementFromPoint(200, 400)?.id === 'view', null, { timeout: 90000 });
  await p.goto(p.url().replace(/garden\.html.*/, 'village.html'));
  await p.waitForFunction(READY, null, { timeout: 90000 });
  await setOff();
  const again = await held();
  console.log(`after another map, and the first minute again: ${say(again)}`);
  level('another map leaves nothing behind', first, again);
});
