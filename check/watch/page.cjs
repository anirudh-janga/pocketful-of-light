// What `npm run watch` runs in the page. Each function is sent there by itself, so it holds all it needs.

/** Takes many small steps without drawing, and measures the lowest corner of each part at each one. */
async function follow({ id, act, seconds, world, ground, fault }) {
  const METRES = 3;
  const DT = 1 / 60;
  const TOUCH = 0.003; // units from the ground that count as on it
  const post = { // a good one: it stands still
    being: () => ({ at: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], pose: null, height: () => 0 }), step() {},
    parts: { post: { solid: { position: [0, 0, 0, 0, 0.3, 0] }, leaves: null } },
  };
  /** Either page, as one thing that steps and says where it is. */
  const source = async () => {
    if (id === 'post') return post;
    if (!world) {
      catalogue.choose(id);
      catalogue.tread(ground);
      catalogue.perform(act);
      const { stage } = catalogue;
      const { thing } = stage.made.being();
      return { being: stage.made.being, step: () => stage.step(DT), parts: thing.recipe(catalogue.now.look, 7, 2, await thing.carving?.()) };
    }
    demo.world.admit(id);
    const b = demo.world.beings.find((x) => x.thing.id === id);
    const senses = demo.world.senses.bind(demo.world);
    demo.world.senses = () => ({ ...senses(), act, visitor: null });
    return {
      being: () => ({ at: b.at, pose: b.pose, height: (x, z) => demo.world.land.at(x, z) }),
      step: () => demo.world.step(DT, [b.at[12], b.at[14]]),
      parts: b.thing.recipe(b.placement.look, b.placement.seed, 2, await b.thing.carving?.()),
    };
  };
  const times = (a, b) => {
    const at = (r, c) => [0, 1, 2, 3].reduce((n, k) => n + a[k * 4 + r] * b[c * 4 + k], 0);
    return Array.from({ length: 16 }, (_, k) => at(k % 4, k >> 2));
  };
  const spot = (m, p, i) => [0, 1, 2].map((k) => m[k] * p[i] + m[4 + k] * p[i + 1] + m[8 + k] * p[i + 2] + m[12 + k]);
  const spoil = (at, k) => {
    const more = { float: [0, 0.03, 0], sink: [0, -0.03, 0], slide: [k * DT * 0.05, 0, 0], jump: [k % 60 ? 0 : 0.2, 0, 0] }[fault];
    return more ? at.map((v, i) => v + (more[i - 12] ?? 0)) : at;
  };

  const { being, step, parts } = await source();
  const out = { went: 0 };
  for (const k of ['slid', 'up', 'under', 'jump']) out[k] = { most: 0, what: '' };
  const note = (name, units, k, what) => {
    if (units * METRES > out[name].most) out[name] = { most: units * METRES, what: `${what}, ${(k * DT).toFixed(1)} s` };
  };
  const last = new Map(); // where the first corner of each part was
  const down = new Map(); // the corner each part stands on, and where it was put down
  let before = null;
  const heights = [];
  for (let k = 0; k < seconds * 60; k++) {
    step();
    if (k < 90) continue; // it settles into what was asked
    const { at: real, pose, height } = being();
    const at = spoil(real, k);
    if (before) out.went += Math.hypot(real[12] - before[12], real[14] - before[14]) * METRES;
    before = real;
    let lowest = Infinity;
    for (const [name, shape] of Object.entries(parts)) {
      const position = shape.solid?.position;
      if (!position?.length) continue;
      (pose?.[name] ?? (pose ? [] : [null])).forEach((own, n) => {
        const who = `${name} ${n + 1}`;
        const m = own ? times(at, own) : at;
        const off = (c) => c[1] - height(c[0], c[2]);
        let low = null;
        for (let i = 0; i < position.length; i += 3) {
          const c = spot(m, position, i);
          const up = off(c);
          if (!low || up < low.up) low = { up, i, c };
        }
        lowest = Math.min(lowest, low.up);
        note('under', -low.up, k, who);
        const first = spot(m, position, 0);
        if (last.has(who)) note('jump', Math.hypot(...first.map((v, a) => v - last.get(who)[a])), k, who);
        last.set(who, first);
        const foot = down.get(who);
        const now = foot && spot(m, position, foot.i);
        if (foot && off(now) < TOUCH) note('slid', Math.hypot(now[0] - foot.c[0], now[2] - foot.c[2]), k, who);
        else if (low.up < TOUCH) down.set(who, low);
        else down.delete(who);
      });
    }
    // what hops comes down again; what floats does not
    heights.push(lowest);
    if (heights.length >= 40) note('up', Math.min(...heights.slice(-40)), k, 'all of it');
  }
  return out;
}

/** Eight pictures, a tenth of a second or so apart, side by side. */
async function strip({ id, act, world, ground }) {
  const [wide, high, every] = [480, 340, act === 'walk' ? 0.12 : 0.5];
  const sheet = Object.assign(document.createElement('canvas'), { width: wide * 4, height: high * 2 });
  const pen = sheet.getContext('2d');
  const put = (canvas, k) => {
    const cut = Math.min(canvas.width, (canvas.height * wide) / high);
    const tall = (cut * high) / wide;
    pen.drawImage(canvas, (canvas.width - cut) / 2, (canvas.height - tall) / 2, cut, tall, (k % 4) * wide, (k >> 2) * high, wide, high);
  };
  if (!world) {
    const { stage, choose, tread, perform } = catalogue;
    choose(id);
    tread(ground);
    perform(act);
    for (let k = 0; k < 90; k++) stage.step(1 / 30);
    stage.draw();
    await stage.made.ready();
    stage.zoom(0.9);
    for (let k = 0; k < 8; k++) {
      stage.step(every);
      stage.draw();
      put(stage.renderer.domElement, k);
    }
    return sheet.toDataURL('image/png');
  }
  const { view, store, you } = demo;
  const b = demo.world.beings.find((x) => x.thing.id === id);
  const cam = Object.assign(you.camera.clone(), { aspect: wide / high, fov: 34 });
  cam.updateProjectionMatrix();
  const { long = 0, high: tall = 1 } = b.thing.size;
  for (let k = 0; k < 8; k++) {
    for (let j = 0; j < 6; j++) demo.world.step(every / 6, [b.at[12], b.at[14]]);
    const side = Math.atan2(b.at[8], b.at[10]) + 1.15;
    const off = Math.max(0.75, (Math.max(long, tall) / 3) * 2.6);
    const [x, z] = [b.at[12] + Math.sin(side) * off, b.at[14] + Math.cos(side) * off];
    cam.position.set(x, Math.max(demo.world.land.at(x, z), b.at[13]) + 0.3, z);
    cam.lookAt(b.at[12], b.at[13] + tall / 6, b.at[14]);
    cam.updateMatrixWorld();
    view.draw(cam, 0.01, { w: wide, h: high });
    if (!k) {
      await store.settled();
      view.crowd.welcome();
      view.draw(cam, 2, { w: wide, h: high });
    }
    put(view.renderer.domElement, k);
  }
  return sheet.toDataURL('image/png');
}

module.exports = { follow, strip };
