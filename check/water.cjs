const { play } = require('./browser.cjs');
// Does the lake mirror as a real one does, near and far? What it mirrors is changed for a plain picture, so that
// it can be read off the water how much is seen of it, and how far the ripples move it.
const READY = 'globalThis.demo && document.body.classList.contains("ready")';
play(4316, '?still', READY, async (p, must) => {
  await p.evaluate(tools);
  const seen = await p.evaluate(() => [1, 4, 12, 30].map((far) => ({ far, ...mirrored(far) })));
  if (process.env.SAY) console.table(seen);
  const [feet, near, middle, far] = seen;
  const said = (key) => seen.map((s) => `${s.far}: ${s[key].toFixed(3)}`).join(', ');
  must('you see into the water at your feet', feet.shine < far.shine * 0.25, said('shine'));
  must('it mirrors more the farther off it is', near.shine < middle.shine && middle.shine < far.shine, said('shine'));
  must('ripples move what is mirrored', near.upright > 0.5 && near.aside > 0.2, `${said('upright')}; ${said('aside')}`);
  must('far off they draw it out upright, and hardly move it aside', far.aside < far.upright * 0.15, `${said('upright')}; ${said('aside')}`);
  must('far water does not sparkle as you move', far.sparkle < 0.03, said('sparkle'));
  // by train along the shore: does the picture in the water keep up, or slide with the water and jump back?
  const mac = await p.evaluate(() => glides(1, true));
  const phone = await p.evaluate(() => glides(3, false));
  if (process.env.SAY) console.log({ mac, phone });
  must('on a ride on a strong machine the lake mirrors what is there in every frame', mac.moved > 0.5 && mac.off < 0.05, JSON.stringify(mac));
  must('where the reflection has to rest, what it shows hardly slides', phone.moved > 0.5 && phone.off < 1.8, JSON.stringify(phone));
  const foam = await p.evaluate(() => foamy());
  must('foam lies along the shore in thin broken lines, not in sheets', foam > 0.005 && foam < 0.2, `${foam.toFixed(3)} of the shallows is white`);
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
  const spread = (a) => Math.sqrt(mean(a.map((v) => (v - mean(a)) ** 2)));
  const row = (at) => Array.from({ length: PART_W }, (_, x) => at(x, PART_H / 2));
  const column = (at) => Array.from({ length: PART_H }, (_, y) => at(PART_W / 2, y));
  /** where a line of dots goes from dark to light: as many dots as are light, by how light each is */
  const edge = (line, dark, light) => line.reduce((n, v, k) => n + Math.min(1, Math.max(0, (v - dark[k]) / Math.max(1, light[k] - dark[k]))), 0);

  globalThis.mirrored = (far) => {
    look(far); // the true one first, so that there is one to change
    const { update } = view.mirror;
    const real = uniforms.tMirror.value;
    pictures ??= {
      dark: paint(() => false), light: paint(() => true), beside: paint((x) => x < SIZE / 2), above: paint((x, y) => y < SIZE / 2),
      bars: paint((x, y) => y % 16 < 8),
    };
    view.mirror.update = () => {};
    const as = (name, step) => {
      uniforms.tMirror.value = pictures[name];
      return look(far, step);
    };
    const { time } = world.state;
    const edges = { beside: [], above: [] };
    for (let k = 0; k < 6; k++) {
      world.state.time = time + k * 1.7;
      const [dark, light] = [as('dark'), as('light')];
      edges.beside.push(edge(row(as('beside')), row(dark), row(light)));
      edges.above.push(edge(column(as('above')), column(dark), column(light)));
    }
    world.state.time = time;
    const [dark, light] = [row(as('dark')), row(as('light'))];
    const shine = (mean(light) - mean(dark)) / 255;
    const [still, moved] = [row(as('bars')), row(as('bars', 0.03))];
    uniforms.tMirror.value = real;
    view.mirror.update = update;
    return {
      shine, aside: spread(edges.beside), upright: spread(edges.above),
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
}
