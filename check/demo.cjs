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
    return Number.isFinite(x + turn) && world.state.time > 250 && world.senses().rail(0).speed > 0 && !demo.you.offer()?.text.startsWith('Get off');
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

  // What a phone has to draw here, counted over four frames, as it draws some things by turns. How fast cannot be told without one.
  const cost = await see(async () => {
    const { view, you, pace, store } = demo;
    const [before, size] = [pace.step, { w: 780, h: 1688 }];
    const { info } = view.renderer;
    const draw = () => view.draw(you.aim(size.w / size.h), 0, size);
    const use = (step) => {
      pace.step = step;
      pace.apply();
      view.meadow.fill(view.meadow.goal);
    };
    use(3);
    draw();
    await store.settled();
    view.crowd.welcome();
    draw();
    info.autoReset = false;
    info.reset();
    for (let k = 0; k < 4; k++) draw();
    const { triangles, calls } = info.render;
    info.autoReset = true;
    use(before);
    return { triangles: triangles / 4, calls: calls / 4 };
  });
  console.log(`a phone: ${(cost.triangles / 1e6).toFixed(1)} million triangles and ${cost.calls.toFixed(0)} calls to a frame`);
  must('a phone is not given too much to draw', cost.triangles < 2.7e6 && cost.calls < 900, JSON.stringify(cost));

  // A lawn at your feet, on a phone at its lightest and on a Mac at its best. Upright pegs once stood there in rows: edges that run up the
  // picture were then twice as strong as those across. In a photograph of a lawn (references/plants/lawn-1.jpg) they are about even.
  const lawn = ([step, w, h]) => see(async ([step, w, h]) => {
    const { world, you, view, pace, store } = demo;
    const [me, before] = [world.state.you, pace.step];
    const was = { ...me };
    const home = world.beings.filter((b) => b.thing.id === 'farmhouse')[1].at;
    const from = (x, z) => [home[0] * x + home[8] * z + home[12], home[2] * x + home[10] * z + home[14]];
    const [[x, z], [lx, lz]] = [from(5, 9), from(9, 16)];
    Object.assign(me, { x, z, turn: Math.atan2(x - lx, z - lz), pitch: -0.75 });
    you.y = you.seen = world.land.at(x, z);
    pace.step = step;
    pace.apply();
    view.meadow.fill(view.meadow.goal);
    const draw = () => view.draw(you.aim(w / h), 0, { w, h });
    draw();
    await store.settled();
    view.crowd.welcome();
    draw();
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(view.renderer.domElement, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data;
    const light = (a, b) => { const k = (b * w + a) * 4; return 0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2]; };
    let [up, across] = [0, 0];
    for (let b = Math.round(h * 0.45); b < h * 0.95; b++) for (let a = 0; a < w - 1; a++) {
      up += (light(a + 1, b) - light(a, b)) ** 2;
      across += (light(a, b + 1) - light(a, b)) ** 2;
    }
    const out = { ratio: up / across, fine: (up + across) / (w * h), grass: view.meadow.density };
    pace.step = before;
    pace.apply();
    view.meadow.fill(view.meadow.goal);
    Object.assign(me, was);
    you.y = you.seen = world.land.at(me.x, me.z);
    return out;
  }, [step, w, h]);
  for (const [who, how] of [['a phone', [5, 581, 1032]], ['a Mac', [0, 1200, 1000]]]) {
    const seen = await lawn(how);
    if (process.env.SAY) console.log('lawn', who, JSON.stringify(seen));
    must(`a mown lawn is grass on ${who}, and no board of pegs`, seen.ratio < 1.5 && seen.fine > 18, JSON.stringify(seen));
  }

  // A house that gains detail once came to the graphics chip all at once, 6.6 MB of it, and held up the picture on a phone.
  const parcels = await see(async () => {
    const { view: { crowd, renderer }, you, store } = demo;
    await store.settled();
    crowd.welcome();
    const [key, f] = [...crowd.families].filter(([k, g]) => store.made(k)?.level === g.level && g.level > 1)
      .sort(([a], [b]) => size(b) - size(a))[0];
    function size(k) {
      return Object.values(store.made(k).parts).flatMap((q) => Object.values(q.solid ?? {})).reduce((n, l) => n + (l.byteLength ?? 0), 0);
    }
    const gl = renderer.getContext();
    const real = gl.bufferData;
    let sent = 0;
    gl.bufferData = function data(...a) {
      sent += a[1].byteLength ?? a[1];
      return real.apply(this, a);
    };
    const { rough } = crowd;
    crowd.rough = true;
    crowd.send(renderer, you.camera);
    const all = f.level;
    f.level = 1;
    crowd.hear(store.made(key));
    const each = [];
    while (crowd.waiting && each.length < 60) {
      sent = 0;
      crowd.load();
      crowd.send(renderer, you.camera);
      each.push(sent);
    }
    crowd.rough = rough;
    delete gl.bufferData;
    return { key, whole: size(key), most: Math.max(...each), frames: each.length, back: f.level === all };
  });
  must('a new shape comes in small parcels', parcels.back && parcels.frames > 1 && parcels.most < 2e6 && parcels.most < parcels.whole / 2, JSON.stringify(parcels));
  if (process.env.SAY) console.log('parcels', JSON.stringify(parcels));

  // Drag to look, tap to touch, and never both. The mouse is never taken away.
  const facing = () => see(() => [demo.world.state.you.turn, demo.world.state.you.pitch]);
  const taps = () => see(() => globalThis.taps.length);
  await see(() => {
    globalThis.taps = [];
    globalThis.wired = demo.orders.tap;
    demo.orders.tap = (x, y) => globalThis.taps.push([x, y]);
  });
  const before = await facing();
  await p.mouse.move(400, 300);
  await p.mouse.move(440, 300);
  must('the mouse does nothing until it is pressed', String(await facing()) === String(before));
  await p.mouse.down();
  await p.mouse.move(520, 300, { steps: 4 });
  const across = await facing();
  await p.mouse.move(520, 360, { steps: 4 });
  await p.mouse.up();
  const dragged = await facing();
  must('dragging turns you, the way the picture is pulled', across[0] > before[0] + 0.1 && dragged[1] > across[1] + 0.05, `${before} ${dragged}`);
  must('a drag is not also a tap', await taps() === 0);
  await p.mouse.move(600, 300);
  must('letting go ends the look', String(await facing()) === String(dragged));
  await p.mouse.click(720, 150);
  must('a click is a tap on that spot', await see(() => String(globalThis.taps) === '0.5,0.5'), await see(() => String(globalThis.taps)));
  must('a click keeps the mouse free and turns nothing', !(await see(() => !!document.pointerLockElement)) && String(await facing()) === String(dragged));

  // Fingers: two sticks come up, and go again once a mouse is used.
  const shown = (id) => p.locator(id).isVisible();
  must('no sticks for a mouse', !(await shown('#walk')) && !(await shown('#gaze')));
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, ...at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at.map(([x, y], id) => ({ x, y, id })) });
  const go = (many) => see((n) => {
    const { you } = demo.world.state;
    const from = [you.x, you.z, you.turn];
    for (let k = 0; k < n; k++) demo.live(0.1); // nothing drawn, which a machine without a graphics chip does slowly
    return { far: Math.hypot(you.x - from[0], you.z - from[1]), turn: you.turn - from[2] };
  }, many);
  await see(() => document.body.classList.add('afoot'));
  await touch('touchStart', [480, 200]);
  await touch('touchEnd');
  must('a touch brings the two sticks up', await shown('#walk') && await shown('#gaze'));
  must('a quick touch is a tap', await taps() === 2);
  const boxes = await see(() => ['walk', 'gaze'].map((id) => {
    const b = document.getElementById(id).getBoundingClientRect();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, wide: b.width, free: b.x >= 12 && b.right <= innerWidth - 12 && b.bottom <= innerHeight - 12 };
  }));
  must('the sticks are large enough and clear of the corners', boxes.every((b) => b.wide >= 100 && b.free), JSON.stringify(boxes));
  const [w, g] = boxes;
  await see(() => { // kept to explain a failure: this has gone wrong once, and nobody could say why
    globalThis.felt = [];
    for (const kind of ['pointerdown', 'pointermove', 'pointercancel']) addEventListener(kind, (e) => felt.push(`${kind} ${e.pointerId} ${e.clientX | 0} ${e.target.id}`), true);
  });
  await touch('touchStart', [w.x, w.y], [g.x, g.y]);
  await touch('touchMove', [w.x, w.y - 50], [g.x + 50, g.y]);
  const both = await go(10);
  must('one thumb walks while the other looks', both.far > 0.3 && both.turn < -0.5, JSON.stringify({ ...both, felt: await see(() => felt) }));
  await see(() => dispatchEvent(new Event('resize')));
  await go(10);
  const turned = await go(5);
  must('turning the screen round lets go of both sticks', turned.far < 1e-3 && Math.abs(turned.turn) < 1e-3, JSON.stringify(turned));
  await touch('touchEnd');
  await touch('touchStart', [w.x, w.y]);
  await touch('touchMove', [w.x, w.y - 50]);
  await touch('touchEnd');
  must('a thumb lifted stops you', (await go(5)).far < 1e-3);
  must('a stick is not also a tap', await taps() === 2);
  const free = await facing();
  await touch('touchStart', [480, 200]);
  await touch('touchMove', [560, 200]);
  await touch('touchEnd');
  must('a finger anywhere else drags the view', (await facing())[0] > free[0] + 0.1);
  await touch('touchStart', [440, 200], [520, 200]);
  await touch('touchMove', [400, 200], [560, 200]);
  must('two fingers come closer', await see(() => demo.you.zoom > 1.3));
  await touch('touchEnd');
  await see(() => { demo.you.zoom = 1; });
  await p.mouse.click(480, 200);
  must('a mouse puts the sticks away', !(await shown('#walk')) && !(await shown('#gaze')));
  must('there is no camera, shutter or album', await see(() => !document.querySelector('#shutter, #album, #flash') && !/album|photo|picture/i.test(document.body.innerText)));

  await p.keyboard.down('w');
  const walked = await see(() => {
    const { you } = demo.world.state;
    const from = [you.x, you.z];
    for (let k = 0; k < 12; k++) demo.live(0.1);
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

  // A cow: go up to her, press E, and she shuts her eyes and leans in.
  const cow = await see(() => {
    const { world, you } = demo;
    const at = world.state.you;
    const her = world.beings.find((b) => b.thing.id === 'cow');
    [at.x, at.z] = [her.at[12] + 3, her.at[14]];
    world.step(0.01, [at.x, at.z]);
    [at.x, at.z] = [her.at[12] + her.at[8] * 1.3, her.at[14] + her.at[10] * 1.3];
    at.turn = Math.atan2(at.x - her.at[12], at.z - her.at[14]);
    at.pitch = 0;
    you.y = you.seen = world.land.at(at.x, at.z);
    you.aim(1.6);
    const offer = you.offer();
    const { x, y } = offer ? you.camera.position.clone().set(...offer.at).project(you.camera) : {};
    return { text: offer?.text, x: (x + 1) / 2, y: (1 - y) / 2 };
  });
  must('a cow beside you can be petted', cow.text === 'Pet the cow', cow.text);
  await p.keyboard.press('e');
  must('and she enjoys it', await see(() => {
    const { world } = demo;
    const { x, z } = world.state.you;
    for (let k = 0; k < 5; k++) world.step(0.1, [x, z]);
    const { state } = world.beings.find((b) => b.thing.id === 'cow');
    return state.mood === 'pet' && state.joy > 0.6;
  }));
  await see(() => {
    demo.orders.tap = globalThis.wired;
    demo.world.beings.find((b) => b.thing.id === 'cow').state.mood = 'look';
  });
  const wide = p.viewportSize();
  await p.mouse.click(cow.x * wide.width, cow.y * wide.height);
  must('a click on her does the same', await see(() => demo.world.beings.find((b) => b.thing.id === 'cow').state.mood === 'pet'));

  // The train: it waits, you get on, it goes, and you may not get off until it stops.
  const ride = await see(() => {
    const { world, you, frame } = demo;
    const s = world.state;
    s.time = 0;
    frame(0.01);
    const coach = world.beings.find((b) => b.thing.id === 'coach').at;
    [s.you.x, s.you.z] = [coach[12] + coach[0] * 1.4, coach[14] + coach[2] * 1.4];
    s.you.turn = Math.atan2(coach[0], coach[2]);
    s.you.pitch = 0;
    you.y = you.seen = coach[13];
    frame(0.01);
    const on = document.querySelector('#act').textContent;
    const b = document.querySelector('#act').getBoundingClientRect();
    const seen = b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight && b.height >= 44;
    you.offer()?.act();
    s.time = 60;
    frame(0.1);
    const moving = you.offer();
    const [x, z] = [you.camera.position.x, you.camera.position.z];
    for (let k = 0; k < 5; k++) demo.live(0.1);
    you.aim(1.6);
    return { on, seen, aboard: s.you.aboard, moving: moving?.text, far: Math.hypot(you.camera.position.x - x, you.camera.position.z - z) };
  });
  must('you can get on', ride.on === 'Get on the train (E)' && ride.seen && ride.aboard, JSON.stringify(ride));
  must('you cannot get off while it runs', ride.moving === 'Look from outside', `${ride.moving}`);
  must('it takes you along', ride.far > 0.8, `${ride.far}`);
  await p.keyboard.press('v');
  must('you can look from outside', await see(() => demo.you.way === 'beside'));
  await p.mouse.click(480, 200);
  must('a click sits you down again', await see(() => demo.you.way === 'eyes'));
  await p.mouse.click(480, 200);
  must('and a click by the window looks from outside', await see(() => demo.you.way === 'beside'));
  must('going back and closer walks through the views', await see(() => {
    const { you, orders, live } = demo;
    const ways = [];
    for (const by of [0.5, 0.5, 0.5, 9, 9, 9, 9]) {
      for (let k = 0; k < 10; k++) live(0.1);
      orders.zoom(by);
      ways.push(you.way);
    }
    you.zoom = 1;
    return ways.join() === 'above,above,above,beside,eyes,eyes,eyes';
  }));
  must('the offer to look from outside goes away by itself', await see(() => {
    for (let k = 0; k < 90; k++) demo.live(0.1);
    return demo.you.offer() === null;
  }));
  must('you can get off again', await see(() => {
    demo.world.state.time = 5;
    demo.you.offer()?.act();
    return !demo.world.state.you.aboard && demo.you.way === 'eyes';
  }));

  /** Stands you in front of a thing, and says what is offered there. */
  const beside = (id) => see((which) => {
    const { world, you, live } = demo;
    const [c, y] = [world.beings.find((b) => b.thing.id === which).at, world.state.you];
    Object.assign(y, { x: c[12] + c[8] * 1.1, z: c[14] + c[10] * 1.1, turn: Math.atan2(c[8], c[10]), pitch: 0 });
    you.y = you.seen = you.paths.floor(y.x, y.z, c[13]) ?? c[13];
    live(0.01);
    you.aim(1.6);
    return you.offer()?.text;
  }, id);
  must('beside the clock, the clock is offered and not the train', await beside('clock') === 'Turn the clock on');
  await p.keyboard.press('e');
  must('it takes the day on to the next hour, a little at a time', await see(() => {
    const { state } = demo.world;
    const from = state.hour;
    demo.live(0.1);
    const soon = state.hour - from;
    for (let k = 0; k < 40; k++) demo.live(0.1);
    return from < 12 && soon < 0.1 && Math.abs(state.hour - 13) < 0.05;
  }), await see(() => `${demo.world.state.hour}`));
  const lamps = await see(() => {
    const { world, view, frame } = demo;
    const { hour } = world.state;
    const shown = () => { // how far each lamp is turned up that the graphics chip is told of
      frame(0.01);
      const all = [];
      view.crowd.group.traverse((o) => {
        const lit = o.geometry?.attributes.aLit;
        if (lit && o.visible) all.push(...lit.array.slice(0, o.count * 4));
      });
      return Math.max(0, ...all);
    };
    const day = shown();
    world.state.hour = 22.5;
    const [first, second] = [shown(), shown()];
    for (let k = 0; k < 20; k++) view.draw(demo.you.camera, 0.1, { w: 96, h: 60 });
    const full = shown();
    world.state.hour = hour;
    for (let k = 0; k < 20; k++) view.draw(demo.you.camera, 0.1, { w: 96, h: 60 });
    return { day, first, second, full, after: shown() };
  });
  must('lamps in the homes are turned up little by little, and down again', lamps.day === 0 && lamps.first < 0.1
    && lamps.second > lamps.first && lamps.second < 0.1 && lamps.full === 1 && lamps.after === 0, JSON.stringify(lamps));
  const smoke = await see(() => { // alone against nothing, from the south: how far east of its chimney it is, low down and high up
    const { view, world, frame } = demo;
    const { renderer: r, smoke: { mesh } } = view;
    const { hour } = world.state;
    world.state.hour = 18.9;
    for (let k = 0; k < 9; k++) view.draw(demo.you.camera, 1, { w: 96, h: 60 });
    const at = mesh.geometry.attributes.iAt;
    const [x, y, z] = [at.getX(0), at.getY(0), at.getZ(0)];
    const cam = demo.you.camera.clone();
    Object.assign(cam, { fov: 30, aspect: 1, near: 0.1, far: 12 }); // far enough for this one alone
    cam.position.set(x + 0.8, y + 1, z + 8);
    cam.lookAt(x + 0.8, y + 1, z);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const [wide, parent, auto] = [120, mesh.parent, r.autoClear];
    r.setRenderTarget(null);
    r.setSize(wide, wide, false);
    r.setClearColor(0, 1);
    r.autoClear = true;
    const rows = Array.from({ length: wide }, () => [0, 0]);
    for (let t = 0; t < 12; t += 0.5) {
      mesh.material.uniforms.uTime.value = 500 + t;
      r.render(mesh, cam);
      const gl = r.getContext();
      const d = new Uint8Array(wide * wide * 4);
      gl.readPixels(0, 0, wide, wide, gl.RGBA, gl.UNSIGNED_BYTE, d);
      for (let i = 0; i < wide * wide; i++) {
        const row = rows[Math.floor(i / wide)];
        row[0] += d[i * 4];
        row[1] += d[i * 4] * (i % wide);
      }
    }
    parent.add(mesh);
    r.autoClear = auto;
    world.state.hour = hour;
    frame(0.01);
    const middle = (from, to) => { // of all the smoke between two heights, in dots
      const some = rows.slice(from, to);
      return some.reduce((n, v) => n + v[1], 0) / some.reduce((n, v) => n + v[0], 0);
    };
    return { low: middle(35, 50), high: middle(70, 90) };
  });
  must('smoke rises from a chimney and leans the way the wind blows, to the east', smoke.high - smoke.low > 8, JSON.stringify(smoke));
  must('beside the weather house, the next season is offered', await beside('weather-house') === 'Bring in autumn');
  await p.keyboard.press('e');
  must('it brings the season in, and offers the one after', await see(() => {
    const { world, you, live } = demo;
    live(0.1);
    const next = you.offer()?.text;
    const { season } = world.state;
    world.state.season = 1;
    return season === 2 && next === 'Bring in winter';
  }));

  must('beside the nest box, it can be hushed', await beside('nest-box') === 'Hush the valley');
  await p.keyboard.press('e');
  must('then the valley is quiet, and it says so', await see(() => !demo.world.state.sound && !demo.speaker.on)
    && await p.textContent('#say') === 'The valley is hushed.');
  await p.keyboard.press('h');
  must('H lets it sing again', await see(() => demo.world.state.sound && demo.speaker.on));
  must('only the map keeps a button of its own', (await p.locator('button:visible:not(#act)').allTextContents()).join() === 'Map');

  must('beside the board on the platform, the map is offered', await beside('map-board') === 'Look at the map');
  await p.keyboard.press('e');
  await p.waitForSelector('#map[open]');
  await p.keyboard.press('m');

  await p.click('#open');
  await p.waitForSelector('#map[open]');
  const inks = () => see(() => {
    const c = document.querySelector('#map canvas');
    return { list: new Set(new Uint32Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer)).size, edge: c.offsetWidth, high: innerHeight };
  });
  const summer = await inks();
  must('the map is drawn in a few inks, and fits the screen', summer.list > 12 && summer.list <= 32 && summer.edge <= summer.high, JSON.stringify(summer));
  must('the world goes on under it', await see(() => {
    const { time } = demo.world.state;
    demo.frame(0.1);
    return demo.world.state.time > time;
  }));
  await p.keyboard.press('m');
  must('M puts it away', await see(() => !document.querySelector('#map').open));
  // A bench: walk up to it, sit, look at the view, and walk off again.
  const sat = await see(() => {
    const { world, you, orders, live, frame } = demo;
    const me = world.state.you;
    const { at } = world.beings.filter((b) => b.thing.id === 'bench')[1];
    const facing = Math.atan2(-at[8], -at[10]);
    const spot = (far) => [at[12] + at[8] * far, at[14] + at[10] * far];
    const was = { ...me };
    [me.x, me.z] = spot(0.9);
    Object.assign(me, { aboard: false, turn: facing + Math.PI, pitch: -0.2 });
    you.y = you.seen = world.land.at(me.x, me.z); // carried there, so your feet have to be put down
    frame(0.01);
    frame(0.01);
    const out = { asked: you.offer()?.text, most: 0 };
    orders.act();
    let last = you.camera.position.clone();
    for (let k = 0; k < 90; k++) {
      live(1 / 60);
      const now = you.aim(1.6).position.clone();
      out.most = Math.max(out.most, now.distanceTo(last) * 60);
      last = now;
    }
    out.off = Math.abs(Math.atan2(Math.sin(me.turn - facing), Math.cos(me.turn - facing)));
    out.low = last.y - at[13];
    out.then = you.offer()?.text;
    for (let k = 0; k < 300; k++) live(0.1);
    out.still = you.still;
    you.getUp();
    for (let k = 0; k < 90; k++) live(1 / 60);
    const up = you.aim(1.6).position;
    out.high = up.y - world.land.at(me.x, me.z);
    out.clear = Math.hypot(me.x - at[12], me.z - at[14]);
    Object.assign(me, was);
    you.y = you.seen = world.land.at(me.x, me.z);
    frame(0.01);
    return out;
  });
  must('you can sit down on a bench, and it turns you to the view', sat.asked === 'Sit down' && sat.off < 0.01 && Math.abs(sat.low - 0.4) < 0.01, JSON.stringify(sat));
  must('nothing jolts on the way', sat.most > 0.5 && sat.most < 2.5, JSON.stringify(sat));
  must('it grows still, and you get up clear of it', sat.then === 'Get up' && sat.still === 1 && Math.abs(sat.high - 0.55) < 0.05 && sat.clear > 0.35, JSON.stringify(sat));

  await p.keyboard.press('m');
  await p.waitForSelector('#map[open]');
  await p.click('#map .shut');
  must('M opens it, and so does Close put it away', await see(() => !document.querySelector('#map').open));

  // Choose a stop on the map, ride there, and get off.
  await see(() => { demo.world.state.time = 5; demo.you.board(); demo.frame(0.01); });
  await p.click('#open');
  await p.waitForSelector('#map[open]');
  const stops = await p.locator('#map .stop').evaluateAll((all) => all.map((b) => ({ name: b.ariaLabel, wide: b.offsetWidth, high: b.offsetHeight })));
  must('every stop can be pressed, with a finger too', stops.length === 3 && stops.every((s) => s.wide >= 44 && s.high >= 44), JSON.stringify(stops));
  await p.locator('#map .stop').nth(2).focus();
  await p.keyboard.press('Enter');
  await see(() => demo.frame(0.01));
  const planned = await p.textContent('#told');
  must('the map says when you will be there', /^You will be at .+ in \d minutes\.$/.test(planned), planned);
  await p.click('#map .shut');
  const arrived = await see(() => {
    const { world, you } = demo;
    const to = world.land.railway.stops[2];
    for (let k = 0; k < 700 && you.offer()?.text !== `Get off at ${to.name}`; k++) world.step(0.5, [0, 0]);
    const { text } = you.offer() ?? {};
    you.offer()?.act();
    const { x, z } = world.state.you;
    const near = Math.min(...world.beings.filter((b) => b.thing.id === 'platform').map((b) => Math.hypot(b.at[12] - x, b.at[14] - z)));
    return { text, near, aboard: world.state.you.aboard, bound: world.state.bound };
  });
  must('the train takes you there, and you get off on the platform',
    /^Get off at /.test(arrived.text) && arrived.near < 1.5 && !arrived.aboard && arrived.bound === null, JSON.stringify(arrived));

  must('a thing can be let in', await see(() => {
    demo.world.admit('larch');
    demo.frame(0.1);
    return demo.world.beings.some((b) => b.thing.id === 'larch');
  }));
  await see(() => { // out in the open, where the year shows
    const { you } = demo.world.state;
    const { at, look } = demo.world.land.map.views[0];
    Object.assign(you, { x: at[0], z: at[1], turn: Math.atan2(at[0] - look[0], at[1] - look[1]), pitch: 0 });
    demo.you.y = demo.you.seen = demo.world.land.at(you.x, you.z);
  });
  for (const season of [0, 2, 3]) {
    must(`season ${season} looks different`, await see((k) => {
      demo.frame(0.01); // the last picture may be gone by now, and anything is unlike an empty one
      const a = dots(demo.view.renderer);
      demo.world.state.season = k;
      for (let i = 0; i < 40; i++) demo.view.turnYear(0.1);
      demo.frame(0.1);
      return unlike(a, dots(demo.view.renderer)) > 1;
    }, season));
  }
  await see(async () => { // the larches were only just let in
    await demo.store.settled();
    demo.view.crowd.welcome(); // all at once: with one to a picture, a machine without a graphics chip falls far behind
    demo.frame(0.01);
    await demo.store.settled();
    demo.view.crowd.welcome();
    demo.frame(0.01);
  });
  await screenshot(p, 'winter');
  // Edges thinner than a dot once left single brown dots all over a snowy roof, where edges are smoothed afterwards.
  const specks = await see(() => {
    demo.frame(0.01);
    const from = demo.view.renderer.domElement;
    const c = document.createElement('canvas');
    const [w, h] = [c.width, c.height] = [from.width, from.height];
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(from, 0, 0);
    const d = g.getImageData(0, 0, w, h).data;
    const light = (k) => 0.3 * d[k * 4] + 0.59 * d[k * 4 + 1] + 0.11 * d[k * 4 + 2];
    let n = 0;
    for (let y = Math.round(h * 0.48); y < h * 0.58; y++) for (let x = Math.round(w * 0.64); x < w * 0.86; x++) { // on the nearest roof
      const k = y * w + x;
      const round = [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1].map((by) => light(k + by));
      if (Math.min(...round) > 180 && round.reduce((a, b) => a + b) / 8 - light(k) > 4) n++;
    }
    return { n, w, h, smoothed: demo.view.painter.whole };
  });
  must('no specks on the snow', specks.n < 12, JSON.stringify(specks));
  if (process.env.SAY) console.log('specks', JSON.stringify(specks));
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
