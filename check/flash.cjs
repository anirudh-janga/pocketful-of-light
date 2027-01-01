/** Runs in the page: how many dots of a tree change shade all at once. Anirudh saw leaves change colour in a flash from the train.
 * `turned`: as you pass it, when one clump of leaves came out before another in a single frame.
 * `moved`: as the shadow pictures come along with you, while the tree and the camera hold still.
 * Only a patch at least five dots across counts, so that no edge does that has moved on by a dot. */
exports.flashes = async (id) => {
  const WIDE = 360;
  const { stage, choose } = catalogue;
  choose(id);
  stage.step(0.1);
  stage.draw();
  await stage.made.ready?.();
  stage.step(1);
  stage.dt = 0; // no wind
  stage.dist *= 0.6;
  stage.high = 0.1;
  const c = document.createElement('canvas');
  c.width = c.height = WIDE;
  const g = c.getContext('2d', { willReadFrequently: true });
  const look = () => {
    stage.draw();
    const { domElement: from } = stage.renderer;
    const side = Math.min(from.width, from.height);
    g.drawImage(from, (from.width - side) / 2, (from.height - side) / 2, side, side, 0, 0, WIDE, WIDE);
    return g.getImageData(0, 0, WIDE, WIDE).data;
  };
  let was = look();
  const patch = () => {
    const now = look();
    const run = new Uint8Array(WIDE * WIDE); // how many dots to the left and above changed, as the side of a square
    let many = 0;
    for (let y = 1; y < WIDE; y++) {
      for (let x = 1; x < WIDE; x++) {
        const k = y * WIDE + x;
        if (Math.abs(now[k * 4 + 1] - was[k * 4 + 1]) <= 18) continue;
        run[k] = Math.min(254, run[k - 1], run[k - WIDE], run[k - WIDE - 1]) + 1;
        if (run[k] >= 5) many++;
      }
    }
    was = now;
    return many;
  };
  const found = { turned: 0, moved: 0 };
  for (let k = 0; k < 60; k++) {
    stage.turn += 0.0015;
    found.turned += patch();
  }
  const { follow } = Object.getPrototypeOf(stage.sky);
  for (let off = 0; off <= 10; off += 0.5) {
    stage.sky.follow = (at) => follow.call(stage.sky, at.clone().setX(at.x + off));
    found.moved += patch();
  }
  delete stage.sky.follow;
  return found;
};
