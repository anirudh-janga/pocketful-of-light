const { play } = require('./browser.cjs');
// Does the lake mirror as a real one does, near and far? What it mirrors is changed for a plain picture, so that
// it can be read off the water how much is seen of it. And is it calm: does nothing in it tremble as you go by?
const READY = 'globalThis.demo && document.body.classList.contains("ready")';
play(4316, '?still', READY, async (p, must) => {
  await p.evaluate(tools);
  const seen = await p.evaluate(() => [1, 4, 12, 30].map((far) => ({ far, ...mirrored(far) })));
  if (process.env.SAY) console.table(seen);
  const [feet, near, middle, far] = seen;
  const said = (key) => seen.map((s) => `${s.far}: ${s[key].toFixed(3)}`).join(', ');
  must('you see into the water at your feet', feet.shine < far.shine * 0.25, said('shine'));
  must('it mirrors more the farther off it is', near.shine < middle.shine && middle.shine < far.shine, said('shine'));
  must('far water does not sparkle as you move', far.sparkle < 0.03, said('sparkle'));
  // by train along the shore: does the picture in the water keep up, or slide with the water and jump back?
  const mac = await p.evaluate(() => glides(1, true));
  const phone = await p.evaluate(() => glides(3, false));
  if (process.env.SAY) console.log({ mac, phone });
  must('on a ride on a strong machine the lake mirrors what is there in every frame', mac.moved > 0.3 && mac.off < 0.05, JSON.stringify(mac));
  must('where the reflection has to rest, what it shows hardly slides', phone.moved > 0.3 && phone.off < 0.5, JSON.stringify(phone));
  // a smooth ride changes each dot evenly; where it changes back and forth from one frame to the next, the lake trembles
  for (const [when, step, hour] of [['by day', 1, 11], ['at sunset', 1, 19], ['at night', 1, 22], ['on a phone', 3, 11]]) {
    const { shake, leaps } = await p.evaluate(([s, h]) => trembles(s, h), [step, hour]);
    if (process.env.SAY) console.log({ when, shake, leaps });
    must(`the lake lies calm when you ride past ${when}`, shake < 0.9 && leaps < 0.001, `${shake.toFixed(2)} of 255, ${(leaps * 1000).toFixed(1)} leaps in a thousand`);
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
  const [PART_W, PART_H] = [64, 48]; // the middle of the picture, which is all that is read
  view.crowd.group.visible = false;
  view.mirror.high = 400;
  world.state.season = 1;
  world.state.hour = 11;
  view.renderer.setSize(W, H, false);
  let uniforms = null;
  view.scene.traverse((o) => { if (o.material?.uniforms?.tMirror) ({ uniforms } = o.material); });

  /** Looks at the water `far` units off, from above the deep. */
  const look = (far, step = 0) => {
    const cam = you.aim(W / H);
    cam.position.set(22 + step, HIGH, 22);
    cam.lookAt(22 + step - far * 0.55, 0, 22 - far * 0.835);
    cam.updateMatrixWorld();
    view.draw(cam, 0, { w: W, h: H });
    const g = Object.assign(document.createElement('canvas'), { width: PART_W, height: PART_H }).getContext('2d');
    g.drawImage(view.renderer.domElement, -(W - PART_W) / 2, -(H - PART_H) / 2);
    const { data } = g.getImageData(0, 0, PART_W, PART_H);
    return (x, y) => data[(y * PART_W + x) * 4 + 1];
  };

  /** A picture to mirror: `light` says for each of its dots whether it is white. */
  const SIZE = 256;
  const paint = (light) => {
    const c = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
    const g = c.getContext('2d');
    g.fillRect(0, 0, SIZE, SIZE);
    g.fillStyle = '#fff';
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (light(x, y)) g.fillRect(x, y, 1, 1);
    const picture = new uniforms.tMirror.value.constructor(c);
    picture.needsUpdate = true;
    return picture;
  };
  let pictures = null;

  const mean = (a) => a.reduce((n, v) => n + v, 0) / a.length;
  const row = (at) => Array.from({ length: PART_W }, (_, x) => at(x, PART_H / 2));

  globalThis.mirrored = (far) => {
    look(far); // the true one first, so that there is one to change
    const { update } = view.mirror;
    const real = uniforms.tMirror.value;
    pictures ??= {
      dark: paint(() => false), light: paint(() => true), bars: paint((x, y) => y % 16 < 8),
    };
    view.mirror.update = () => {};
    const as = (name, step) => {
      uniforms.tMirror.value = pictures[name];
      return look(far, step);
    };
    const [dark, light] = [row(as('dark')), row(as('light'))];
    const shine = (mean(light) - mean(dark)) / 255;
    const [still, moved] = [row(as('bars')), row(as('bars', 0.03))];
    uniforms.tMirror.value = real;
    view.mirror.update = update;
    return {
      shine,
      sparkle: mean(still.map((v, k) => Math.abs(v - moved[k]))) / 255 / shine,
    };
  };

  /** Goes along the shore at the speed of a train. off: how far the water of any frame is from one with a new reflection, of 255. */
  globalThis.glides = (step, riding) => {
    const { high } = view.mirror;
    view.crowd.group.visible = true;
    demo.pace.step = step;
    demo.pace.apply();
    view.mirror.high = high;
    view.renderer.setSize(W, H, false);
    view.riding = riding;
    const at = (k) => {
      const cam = you.aim(W / H);
      cam.position.set(22 + (k * 2.6) / 60, 1.6, 24);
      cam.lookAt(cam.position.x - 5.5, 0.9, 24 - 8.35);
      cam.updateMatrixWorld();
      view.draw(cam, 0, { w: W, h: H });
      const g = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d');
      g.drawImage(view.renderer.domElement, 0, 0);
      return g.getImageData(0, H / 2, W, H / 2).data.filter((_, i) => i % 4 === 1);
    };
    const apart = (a, b) => a.reduce((n, v, i) => n + Math.abs(v - b[i]), 0) / a.length;
    for (let k = -6; k < 0; k++) at(k);
    const ride = [0, 1, 2, 3].map(at);
    view.turns.next = () => ({ shade: true, water: true });
    const off = Math.max(...ride.map((was, k) => apart(was, at(k))));
    delete view.turns.next;
    view.riding = false;
    return { off, moved: apart(ride[0], ride[3]) };
  };

  /** Rides along the shore, straight towards the sun or moon across the lake if it stands low, while time runs on. shake: how unevenly a
   *  dot of the water changes, of 255. leaps: how often by a lot. */
  globalThis.trembles = (step, hour) => {
    const { time, hour: was } = world.state;
    const { high } = view.mirror;
    view.crowd.group.visible = true;
    demo.pace.step = step;
    demo.pace.apply();
    view.mirror.high = high;
    view.renderer.setSize(W, H, false);
    world.state.hour = hour;
    look(12); // so that the sun and the moon are where they belong
    const { x, y: z, z: wide, w: deep } = uniforms.uLake.value;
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
      const g = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d');
      g.drawImage(view.renderer.domElement, 0, 0);
      if (k >= 0) shots.push(g.getImageData(0, H / 2, W, H / 2).data.filter((_, i) => i % 4 === 1));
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
