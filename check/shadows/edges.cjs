// Are the edges of shadows smooth, and do they glide? Runs in the page, on the straight shadow of a white box.
// All is told in dots of the picture that the shadow is read from: those dots are what must never show.

/** `far`: how far off you stand. From close by the fine picture is read, from afar the wide one. */
exports.edges = ({ far }) => {
  const { stage, choose } = catalogue;
  const { renderer, sky, cam, painter } = stage;
  const HIGH = 400;
  const VIEW = far > 8 ? 11 : 34; // dots of the shadow picture across the view
  const [START, SECONDS, STEPS] = [15, 4, 24];
  choose('odd-sundial');
  renderer.setSize(HIGH, HIGH, false);
  cam.aspect = 1;
  cam.updateProjectionMatrix();
  stage.step(0.01);
  let hour = START;
  stage.made.light = () => ({ hour });
  painter.shade = false;
  let walked = 0;
  const you = stage.target.clone();
  sky.follow = () => Object.getPrototypeOf(sky).follow.call(sky, you.set(far + walked, 0.6, walked * 0.6));
  stage.draw();
  const shown = sky.shades[far > 8 ? 0 : 1];
  const sun = shown.light.position.clone().sub(shown.light.target.position).normalize();
  // straight above the middle of the shadow's far edge
  Object.assign(stage, { turn: 0, high: 1.5, dist: (shown.dot * VIEW) / (2 * Math.tan((cam.fov * Math.PI) / 360)) });
  stage.target.set(-Math.sign(sun.x) * 0.45 - (sun.x * 0.9) / sun.y, 0, -(sun.z * 0.9) / sun.y);
  const across = HIGH / VIEW;
  const gl = renderer.getContext();
  const ink = new Uint8Array(HIGH * HIGH * 4);
  /** in each row, where it is half light, and how far it is from nearly light to nearly dark */
  const edge = () => {
    stage.draw();
    gl.readPixels(0, 0, HIGH, HIGH, gl.RGBA, gl.UNSIGNED_BYTE, ink);
    const rows = [];
    [rows.dark, rows.light] = [255, 0];
    for (let y = 60; y < HIGH - 60; y += 2) {
      const row = Array.from({ length: HIGH }, (_, x) => ink[(y * HIGH + x) * 4 + 1]);
      if (row[0] > row[HIGH - 1]) row.reverse();
      const [dark, light] = [row[0], row[HIGH - 1]];
      [rows.dark, rows.light] = [Math.min(rows.dark, dark), Math.max(rows.light, light)];
      const at = (part) => {
        const level = dark + (light - dark) * part;
        const x = row.findIndex((v) => v >= level);
        return (x - (row[x] - level) / Math.max(1, row[x] - row[x - 1])) / across;
      };
      rows.push(light - dark < 30 ? { at: NaN, wide: NaN } : { at: at(0.5), wide: at(0.8) - at(0.2) });
    }
    return rows;
  };
  const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
  const first = edge();
  // how far the edge strays from the straight line it should be
  const n = first.length;
  const mean = first.reduce((s, r) => s + r.at, 0) / n;
  const lean = first.reduce((s, r, k) => s + (r.at - mean) * (k - (n - 1) / 2), 0) / ((n * (n * n - 1)) / 12);
  const strays = Math.max(...first.map((r, k) => Math.abs(r.at - mean - lean * (k - (n - 1) / 2))));
  let slips = 0;
  for (const step of [0.013, 0.05, 0.31]) {
    walked = step;
    edge().forEach((r, k) => { slips = Math.max(slips, Math.abs(r.at - first[k].at)); });
  }
  walked = 0;
  // as the sun goes round, each row should move by as much in one step as in the next
  const path = [];
  for (let k = 0; k <= STEPS; k++) {
    hour = START + (k * SECONDS) / 3600;
    path.push(edge());
  }
  const leaps = middle(first.map((_, row) => {
    const moves = path.slice(1).map((rows, k) => Math.abs(rows[row].at - path[k][row].at));
    return Math.max(...moves);
  }));
  const went = middle(first.map((_, row) => Math.abs(path[STEPS][row].at - path[0][row].at)));
  // at the foot of the box, on its dark side, all is in shadow: how much of a full step from dark to light leaks in
  hour = START;
  stage.target.set(-Math.sign(sun.x) * (0.45 + shown.dot * 5), 0, 0);
  stage.draw();
  const [dark, light] = [first.dark, first.light];
  gl.readPixels(0, 0, HIGH, HIGH, gl.RGBA, gl.UNSIGNED_BYTE, ink);
  let brightest = 0;
  for (let k = 1; k < ink.length; k += 4) brightest = Math.max(brightest, ink[k]);
  const leaks = (brightest - dark) / (light - dark);
  delete sky.follow;
  painter.shade = true;
  return { strays, wide: middle(first.map((r) => r.wide)), slips, leaps, went, leaks };
};
