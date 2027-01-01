const { play } = require('./browser.cjs');
// Is the water calm? Does nothing in it tremble as you go by, and do foam and glints stay soft?
const READY = 'globalThis.demo && document.body.classList.contains("ready")';
play(4316, '?still', READY, async (p, must) => {
  await p.evaluate(tools);
  const { feet, far } = await p.evaluate(() => depths());
  must('you see into the water at your feet, and far off it is deep and blue', feet > far * 1.15, `${feet.toFixed(0)} and ${far.toFixed(0)} of 255`);
  // a smooth ride changes each dot evenly; where it changes back and forth from one frame to the next, the lake trembles
  for (const [when, step, hour] of [['by day', 1, 11], ['at sunset', 1, 19], ['at night', 1, 22], ['on a phone', 3, 11]]) {
    const { shake, leaps } = await p.evaluate(([s, h]) => trembles(s, h), [step, hour]);
    if (process.env.SAY) console.log({ when, shake, leaps });
    must(`the lake lies calm when you ride past ${when}`, shake < 0.4 && leaps < 0.001, `${shake.toFixed(2)} of 255, ${(leaps * 1000).toFixed(1)} leaps in a thousand`);
  }
  const foam = await p.evaluate(() => foamy());
  must('foam lies along the shore in thin broken lines, not in sheets', foam > 0.005 && foam < 0.2, `${foam.toFixed(3)} of the shallows is white`);
  for (const [where, k, spot, way, high] of [['down a slope', 1, 52, -9, 0.9], ['on the level', 3, 30, 3, 1.2]]) {
    const { cut, shake } = await p.evaluate((a) => runs(...a), [k, spot, way, high]);
    if (process.env.SAY) console.log({ where, cut, shake });
    must(`foam on a stream ${where} is soft, with no cut-out shapes`, cut < 0.01, `${(cut * 100).toFixed(1)}% of its dots lie on a hard edge`);
    must(`a stream ${where} flows and does not flicker`, shake < 0.5, `${shake.toFixed(2)} of 255`);
  }
});

/** Runs in the page. */
function tools() {
  const { view, world, you } = demo;
  const [W, H, HIGH] = [320, 200, 2]; // your eyes are so far above the water
  const LAKE = { x: 5, z: 2, wide: 43, deep: 30 }; // its middle, and how far it goes each way
  view.crowd.group.visible = false;
  world.state.season = 1;
  world.state.hour = 11;
  view.renderer.setSize(W, H, false);
  let uniforms = null;
  view.scene.traverse((o) => { if (o.material?.uniforms?.uCalm) ({ uniforms } = o.material); });

  const mean = (a) => a.reduce((n, v) => n + v, 0) / a.length;
  const green = (w, h, top = 0) => {
    const g = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d');
    g.drawImage(view.renderer.domElement, 0, 0);
    return g.getImageData(0, top, w, h - top).data.filter((_, i) => i % 4 === 1);
  };

  /** How light the water is in the middle of the picture, where you stand in the shallows and where you look out over the deep. */
  globalThis.depths = () => {
    const look = (from, to) => {
      const cam = you.aim(W / H);
      cam.position.set(...from);
      cam.lookAt(...to);
      cam.updateMatrixWorld();
      view.draw(cam, 0, { w: W, h: H });
      const all = green(W, H);
      return mean(all.filter((_, i) => Math.abs((i % W) - W / 2) < 20 && Math.abs(Math.floor(i / W) - H / 2) < 15));
    };
    return { feet: look([22, 1.2, 25.6], [22, 0, 24]), far: look([22, HIGH, 22], [5.5, 0, -3]) };
  };

  /** Rides along the shore, straight towards the sun or moon across the lake if it stands low, while time runs on. shake: how unevenly a
   *  dot of the water changes, of 255. leaps: how often by a lot. */
  globalThis.trembles = (step, hour) => {
    const { time, hour: was } = world.state;
    view.crowd.group.visible = true;
    demo.pace.step = step;
    demo.pace.apply();
    view.renderer.setSize(W, H, false);
    world.state.hour = hour;
    view.draw(you.aim(W / H), 0, { w: W, h: H }); // so that the sun and the moon are where they belong
    const { x, z, wide, deep } = LAKE;
    const sun = uniforms.uSun.value.clone().setY(0).normalize();
    const shots = [];
    for (let k = -4; k < 10; k++) {
      world.state.time = time + k / 60;
      const cam = you.aim(W / H);
      const gone = (k * 2.6) / 60;
      if (hour > 12) cam.position.set(x - sun.x * wide * 0.85 - sun.z * gone, 1.6, z - sun.z * deep * 0.85 + sun.x * gone);
      else cam.position.set(22 + gone, 1.6, 24);
      const [ax, az] = hour > 12 ? [sun.x * 10, sun.z * 10] : [-5.5, -8.35];
      cam.lookAt(cam.position.x + ax, 0.9, cam.position.z + az);
      cam.updateMatrixWorld();
      view.draw(cam, 1 / 60, { w: W, h: H });
      if (k >= 0) shots.push(green(W, H, H / 2));
    }
    Object.assign(world.state, { time, hour: was });
    const uneven = shots.slice(2).flatMap((c, k) => Array.from(c, (v, i) => Math.abs(shots[k][i] - 2 * shots[k + 1][i] + v)));
    return { shake: mean(uneven), leaps: uneven.filter((v) => v > 24).length / uneven.length };
  };

  /** How much of the first half metre of depth is white, over a few waves, from as near as you can stand. */
  globalThis.foamy = () => {
    const [w, h] = [640, 400];
    view.renderer.setSize(w, h, false);
    const cam = you.aim(w / h);
    cam.position.set(22, 1.2, 25.6);
    cam.lookAt(22, 0, 24);
    cam.updateMatrixWorld();
    const dots = [];
    for (let x = 20.8; x < 23.2; x += 0.02) {
      for (let z = 23; z < 25.6; z += 0.02) {
        const deep = -world.land.at(x, z);
        if (deep < 0.005 || deep > 0.16) continue;
        const at = cam.position.clone().set(x, 0, z).project(cam);
        const [px, py] = [Math.round((at.x + 1) * w / 2), Math.round((1 - at.y) * h / 2)];
        if (px >= 0 && px < w && py >= 0 && py < h) dots.push((py * w + px) * 4);
      }
    }
    const { time } = world.state;
    const white = Array.from({ length: 5 }, (_, k) => {
      world.state.time = time + k * 2.3;
      view.draw(cam, 0, { w, h });
      const g = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d');
      g.drawImage(view.renderer.domElement, 0, 0);
      const { data } = g.getImageData(0, 0, w, h);
      return dots.filter((d) => Math.min(data[d], data[d + 1], data[d + 2]) > 215).length / dots.length;
    });
    world.state.time = time;
    if (globalThis.sayFoam) console.log(white.join(' '), dots.length);
    return mean(white);
  };

  /** A piece of a stream, seen from the spot `way` units above it (or below, if less than 0). cut: how much of the water lies on a hard edge
   *  between light and dark. shake: how unevenly a dot of it changes from frame to frame, of 255, while you stand still. */
  globalThis.runs = (k, spot, way, high) => {
    const [w, h] = [640, 400];
    view.renderer.setSize(w, h, false);
    Object.assign(world.state, { hour: 11 });
    const { spots } = world.land.streams[k];
    const [a, b] = [spots[spot], spots[spot + 6]];
    const long = Math.hypot(b.x - a.x, b.z - a.z);
    const [dx, dz] = [(b.x - a.x) / long, (b.z - a.z) / long];
    const cam = you.aim(w / h);
    const [x, z] = [a.x - dx * way - dz * 1.5, a.z - dz * way + dx * 1.5];
    cam.position.set(x, Math.max(world.land.at(x, z), a.y) + high, z);
    cam.lookAt(a.x + dx * 1.5, a.y, a.z + dz * 1.5);
    cam.updateMatrixWorld();
    const dots = new Set();
    for (const s of spots.slice(spot - 6, spot + 10)) {
      for (let side = -0.6; side <= 0.6; side += 0.05) {
        const at = cam.position.clone().set(s.x - dz * side * s.half, s.y, s.z + dx * side * s.half).project(cam);
        const [px, py] = [Math.round(((at.x + 1) * w) / 2), Math.round(((1 - at.y) * h) / 2)];
        if (at.z < 1 && px > 1 && px < w - 2 && py > 1 && py < h - 2) for (let n = -1; n < 2; n++) dots.add(py * w + px + n);
      }
    }
    const { time } = world.state;
    const shots = Array.from({ length: 6 }, (_, n) => {
      world.state.time = time + n / 60;
      view.draw(cam, 0, { w, h });
      const g = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d');
      g.drawImage(view.renderer.domElement, 0, 0);
      return g.getImageData(0, 0, w, h).data.filter((_, i) => i % 4 === 0); // red: most of it is in the white
    });
    world.state.time = time;
    const all = [...dots];
    const [one] = shots;
    const hard = (d) => Math.abs(one[d + 1] - one[d - 1]) > 30; // sideways only: seen flat, even a soft edge is steep upright
    const uneven = shots.slice(2).flatMap((c, n) => all.map((d) => Math.abs(shots[n][d] - 2 * shots[n + 1][d] + c[d])));
    return { cut: all.filter(hard).length / all.length, shake: mean(uneven) };
  };
}
