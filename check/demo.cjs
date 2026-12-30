const { play, tools } = require('./browser.cjs');
const { screenshot } = require('./review/capture.cjs');
// Plays the built valley: look, walk, ride, and let a thing in.
const READY = 'globalThis.demo && document.body.classList.contains("ready")';
play(4311, '?still', READY, async (p, must) => {
  await p.evaluate(tools);
  const see = (f, arg) => p.evaluate(f, arg);
  must('everything is there when the curtain goes up', await see(() => demo.view.crowd.waiting === 0));
  must('it begins with the grass this machine can draw, and no more', await see(() => demo.view.meadow.density === demo.view.meadow.goal));
  must('there is no way to the catalogue on the screen', await see(() => !/catalogue/i.test(document.body.innerText)));
  must('the gate is only shown when asked for', !(await p.locator('#gate').isVisible()));

  must('the first ride comes in to the station soon', await see(() => {
    const { world } = demo;
    const { x, turn } = world.senses().rail(0);
    return Number.isFinite(x + turn) && world.state.time > 200 && world.state.time < 215;
  }));
  must('you begin in the train, by a window', await see(() => {
    const { world, you, frame } = demo;
    frame(0.01);
    const at = you.camera.position;
    const near = Math.min(...world.beings.filter((b) => b.thing.id === 'coach').map((b) => Math.hypot(b.at[12] - at.x, b.at[14] - at.z)));
    return world.state.you.aboard && you.way === 'eyes' && near < 1.5;
  }));
  await screenshot(p, 'train');
  await see(() => { // and now on foot, by the first view
    const { you, land } = { you: demo.world.state.you, land: demo.world.land };
    const { at, look } = land.map.views[0];
    Object.assign(you, { aboard: false, x: at[0], z: at[1], turn: Math.atan2(at[0] - look[0], at[1] - look[1]), pitch: 0 });
  });

  const first = await see(() => {
    const { view, frame } = demo;
    frame(0.01);
    const d = dots(view.renderer);
    return { shades: new Set(d.map((v) => v >> 4)).size, blades: view.meadow.blades, seen: [...view.crowd.seen] };
  });
  must('there is a picture', first.shades > 6, `${first.shades}`);
  must('there is grass', first.blades > 1000, `${first.blades}`);
  must('there are homes in sight', first.seen.includes('farmhouse'), first.seen.join());

  await screenshot(p, 'valley');

  // The mouse looks round by itself after one click, and Esc gives it back.
  const facing = () => see(() => [demo.world.state.you.turn, demo.world.state.you.pitch]);
  const locked = (on) => p.waitForFunction((v) => document.body.classList.contains('looking') === v, on, { timeout: 5000 }).then(() => true, () => false);
  const before = await facing();
  await p.mouse.move(400, 300);
  await p.mouse.move(440, 300);
  must('the mouse does nothing before a click', String(await facing()) === String(before));
  await p.mouse.down();
  await p.mouse.move(520, 300, { steps: 4 });
  await p.mouse.up();
  const dragged = await facing();
  must('dragging still turns you, the way the picture is pulled', dragged[0] > before[0] && !(await see(() => !!document.pointerLockElement)));
  await p.mouse.click(480, 300);
  must('one click lets the mouse look', await locked(true));
  // While the mouse is held, a browser without a screen sends moves of its own between ours. So these
  // moves are made and measured in one go, before any other can come.
  const moved = (x, y) => see(([movementX, movementY]) => {
    const { you } = demo.world.state;
    const from = [you.turn, you.pitch];
    for (let k = 0; k < 4; k++) document.dispatchEvent(new MouseEvent('mousemove', { movementX, movementY }));
    return [you.turn - from[0], you.pitch - from[1]];
  }, [x, y]);
  const right = await moved(20, 0);
  must('moving right looks right', right[0] < -0.05 && right[1] === 0, String(right));
  const down = await moved(0, 15);
  must('moving down looks down', down[1] < -0.05 && Math.abs(down[0]) < 1e-9, String(down));
  must('buttons say their keys', await see(() => getComputedStyle(document.querySelector('#hour'), '::after').content.includes('T')));
  must('a click while looking changes nothing', await see(() => {
    const { you } = demo.world.state;
    const from = String([you.turn, you.pitch]);
    const at = { bubbles: true, pointerType: 'mouse', clientX: 480, clientY: 300 };
    for (const what of ['pointerdown', 'pointerup']) demo.view.renderer.domElement.dispatchEvent(new PointerEvent(what, at));
    return document.body.classList.contains('looking') && String([you.turn, you.pitch]) === from;
  }));
  must('there is no camera, shutter or album', await see(() => !document.querySelector('#shutter, #album, #flash') && !/album|photo|picture/i.test(document.body.innerText)));
  await see(() => document.exitPointerLock());
  must('the mouse can be given back', await locked(false));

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
  await screenshot(p, 'winter');
  const cold = await see(() => { // it is winter now
    const { view, world } = demo;
    const drawn = [...view.crowd.families].filter(([key, f]) => /^(cow|flowers)\|/.test(key)
      && [...f.parts.values()].flat(2).some((b) => b && b.count));
    const ice = view.year.ice;
    world.state.day = 6; // a thaw
    for (let i = 0; i < 40; i++) demo.view.turnYear(0.1);
    return { blades: view.meadow.blades, drawn: drawn.map(([key]) => key), ice, thawed: view.year.ice };
  });
  must('no grass shows through the snow', cold.blades === 0, `${cold.blades}`);
  must('no cattle or flowers are out in it', cold.drawn.length === 0, cold.drawn.join());
  must('the lake freezes when it is cold, and thaws when it is not', cold.ice > 0.9 && cold.thawed < 0.1, JSON.stringify(cold));
});
