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
}
