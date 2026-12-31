// What `npm run film` runs in the page. Each function is sent there by itself, so it holds all it needs.

/**
 * Watches ours walk, and says when each foot lands, as a part of a stride that begins with the right hind foot.
 * `start` is when that foot lands: ours does the same each time it is chosen.
 */
async function feet({ id, act }) {
  const DT = 1 / 120;
  const TOUCH = 0.003; // units from the ground that count as on it
  const { stage, choose, tread, perform, now } = catalogue;
  choose(id);
  tread('');
  perform(act);
  const { thing } = stage.made.being();
  const parts = thing.recipe(now.look, 7, 2);
  const last = parts.foot ? 'foot' : 'lower'; // some legs end in a foot of its own, and others in the shin
  const { position } = parts[last].solid;
  const height = (m, i) => m[1] * position[i] + m[5] * position[i + 1] + m[9] * position[i + 2] + m[13];
  const lowest = (m) => {
    let low = Infinity;
    for (let i = 0; i < position.length; i += 3) low = Math.min(low, height(m, i));
    return low;
  };
  const named = (m) => `${m[12] > 0 ? 'left' : 'right'} ${m[14] > 0 ? 'front' : 'hind'}`; // it looks along z, so its left is at x above 0
  const seen = new Map(stage.made.being().pose[last].map((m) => [named(m), { landed: [], down: 0, on: true }]));
  const names = [...seen.keys()];
  const STEPS = 12 / DT;
  for (let k = 0; k < STEPS; k++) {
    stage.step(DT);
    if (k < 2 / DT) continue; // it gets into its stride
    stage.made.being().pose[last].forEach((m, n) => {
      const foot = seen.get(names[n]);
      const on = lowest(m) < TOUCH;
      if (on && !foot.on) foot.landed.push(k * DT);
      if (on) foot.down++;
      foot.on = on;
    });
  }
  const first = seen.get('right hind').landed;
  const stride = (first.at(-1) - first[0]) / (first.length - 1);
  const middling = (list) => list.sort((a, b) => a - b)[list.length >> 1];
  const lands = {};
  for (const [name, { landed }] of seen) {
    const each = first.slice(0, -1).map((t) => (landed.find((l) => l >= t - 1e-6) - t) / stride);
    lands[name] = middling(each);
  }
  const down = [...seen.values()].reduce((n, f) => n + f.down, 0) / seen.size / (STEPS - 2 / DT);
  return { stride, lands, down, start: first[1] + DT };
}

/** Pictures of ours, evenly apart in time, from so many seconds after it was chosen. What walks is seen from its right. */
async function pictures({ id, act, turn, high, zoom, start, every, many, walks }) {
  const DT = 1 / 120;
  const { stage, choose, tread, perform } = catalogue;
  choose(id);
  if (walks) tread('');
  perform(act);
  const pass = (seconds) => {
    const steps = Math.max(1, Math.round(seconds / DT));
    for (let k = 0; k < steps; k++) stage.step(seconds / steps);
  };
  pass(start);
  stage.draw();
  await stage.made.ready?.();
  stage.zoom(zoom);
  const out = [];
  for (let k = 0; k < many; k++) {
    if (k) pass(every);
    if (walks) {
      const { at } = stage.made.being();
      stage.turn = Math.atan2(at[8], at[10]) - Math.PI / 2;
      stage.high = 0.08;
    } else Object.assign(stage, { turn, high });
    stage.draw();
    const { width, height } = stage.renderer.domElement;
    const small = Object.assign(document.createElement('canvas'), { width: 480, height: Math.round((480 * height) / width) });
    small.getContext('2d').drawImage(stage.renderer.domElement, 0, 0, small.width, small.height);
    out.push(small.toDataURL('image/png'));
  }
  return out;
}

/** Lays the film above ours, four moments to a line. */
async function sheet({ rows, names, about }) {
  const [WIDE, HIGH, LINE, ACROSS] = [480, 320, 30, 4];
  const lines = Math.ceil(names.length / ACROSS);
  const all = Object.assign(document.createElement('canvas'), { width: WIDE * ACROSS, height: (HIGH * 2 + LINE) * lines });
  const pen = all.getContext('2d');
  pen.fillStyle = '#fffaf0';
  pen.fillRect(0, 0, all.width, all.height);
  pen.font = '18px sans-serif';
  for (const [r, row] of rows.entries()) {
    for (const [k, url] of row.entries()) {
      const picture = Object.assign(new Image(), { src: url });
      await picture.decode();
      const { width, height } = picture;
      const scale = Math.max(WIDE / width, HIGH / height);
      const [cutW, cutH] = [WIDE / scale, HIGH / scale];
      const [x, y] = [(k % ACROSS) * WIDE, Math.floor(k / ACROSS) * (HIGH * 2 + LINE) + LINE];
      pen.drawImage(picture, (width - cutW) / 2, (height - cutH) / 2, cutW, cutH, x + 1, y + r * HIGH + 1, WIDE - 2, HIGH - 2);
      pen.fillStyle = '#33302a';
      if (!r) pen.fillText(names[k], x + 8, y - 9);
      if (k % ACROSS) continue;
      pen.fillStyle = 'rgba(255, 250, 240, 0.85)';
      pen.fillRect(x + 6, y + r * HIGH + 6, pen.measureText(about[r]).width + 12, 26);
      pen.fillStyle = '#33302a';
      pen.fillText(about[r], x + 12, y + r * HIGH + 25);
    }
  }
  return all.toDataURL('image/png');
}

module.exports = { feet, pictures, sheet };
