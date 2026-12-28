const { play, tools } = require('./browser.cjs');
// Plays the built valley: look, walk, ride, take a picture, and let a thing in.
const READY = 'globalThis.demo && document.body.classList.contains("ready")';
play(4311, '?still', READY, async (p, must) => {
  await p.evaluate(tools);
  const see = (f, arg) => p.evaluate(f, arg);
  must('there is no way to the catalogue on the screen', await see(() => !/catalogue/i.test(document.body.innerText)));
  must('the gate is only shown when asked for', !(await p.locator('#gate').isVisible()));

  const first = await see(() => {
    const { view, frame } = demo;
    frame(0.01);
    const d = dots(view.renderer);
    return { shades: new Set(d.map((v) => v >> 4)).size, blades: view.meadow.blades, seen: [...view.crowd.seen] };
  });
  must('there is a picture', first.shades > 6, `${first.shades}`);
  must('there is grass', first.blades > 1000, `${first.blades}`);
  must('there are homes in sight', first.seen.includes('farmhouse'), first.seen.join());

  await p.keyboard.down('w');
  const walked = await see(() => {
    const { you } = demo.world.state;
    const from = [you.x, you.z];
    for (let k = 0; k < 12; k++) demo.frame(0.1);
    return Math.hypot(you.x - from[0], you.z - from[1]);
  });
  await p.keyboard.up('w');
  must('W walks', walked > 0.4 && walked < 2, `${walked}`);

  // Detail goes only by how large a thing looks. Turn right round and come back, with the
  // wind held still: the picture must be the one we left.
  const same = await see(() => {
    const { world, view, you } = demo;
    const flowing = world.state.time;
    const draw = () => {
      world.state.time = flowing;
      view.draw(you.aim(1.6), 0, { w: 960, h: 600 });
      return dots(view.renderer);
    };
    const { turn } = world.state.you;
    draw();
    const a = draw();
    for (let k = 1; k < 6; k++) {
      world.state.you.turn = turn + k;
      draw();
    }
    world.state.you.turn = turn;
    return unlike(a, draw());
  });
  must('turning away and back changes nothing', same < 0.3, `${same}`);

  const step = await see(() => { // a very small step may only change the picture a little
    const { world, view, you } = demo;
    const at = world.state.you;
    const draw = () => {
      view.draw(you.aim(1.6), 0, { w: 960, h: 600 });
      return dots(view.renderer);
    };
    let most = 0;
    let last = draw();
    for (let k = 0; k < 6; k++) {
      at.x += 0.01;
      const now = draw();
      most = Math.max(most, unlike(last, now));
      last = now;
    }
    return most;
  });
  must('a small step makes a small change', step < 6, `${step}`);

  // The train: it waits, you get on, it goes, and you may not get off until it stops.
  const ride = await see(() => {
    const { world, you, frame } = demo;
    const s = world.state;
    s.time = 0;
    frame(0.01);
    const coach = world.beings.find((b) => b.thing.id === 'coach').at;
    [s.you.x, s.you.z] = [coach[12], coach[14]];
    const on = you.offer()?.text;
    you.offer()?.act();
    s.time = 60;
    frame(0.1);
    const moving = you.offer();
    const [x, z] = [you.camera.position.x, you.camera.position.z];
    for (let k = 0; k < 5; k++) frame(0.1);
    return { on, aboard: s.you.aboard, moving, far: Math.hypot(you.camera.position.x - x, you.camera.position.z - z) };
  });
  must('you can get on', ride.on === 'Get on the train' && ride.aboard, JSON.stringify(ride));
  must('you cannot get off while it runs', ride.moving === null);
  must('it takes you along', ride.far > 0.8, `${ride.far}`);
  await p.keyboard.press('v');
  must('you can look from outside', await see(() => demo.you.way === 'beside'));
  must('you can get off again', await see(() => {
    demo.world.state.time = 5;
    demo.you.offer()?.act();
    return !demo.world.state.you.aboard && demo.you.way === 'eyes';
  }));

  must('a picture lands in the album', await see(async () => {
    const before = (await demo.album.all()).length;
    await demo.photo();
    const all = await demo.album.all();
    const map = await createImageBitmap(all[0].blob);
    return all.length === before + 1 && Math.max(map.width, map.height) === 2560;
  }));
  must('a thing can be let in', await see(() => {
    demo.world.admit('chapel');
    demo.frame(0.1);
    return demo.world.beings.some((b) => b.thing.id === 'chapel');
  }));
  for (const season of [0, 2, 3]) {
    must(`season ${season} looks different`, await see((k) => {
      const a = dots(demo.view.renderer);
      demo.world.state.season = k;
      for (let i = 0; i < 40; i++) demo.view.turnYear(0.1);
      demo.frame(0.1);
      return unlike(a, dots(demo.view.renderer)) > 1;
    }, season));
  }
});
