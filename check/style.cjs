const fs = require('node:fs');
const path = require('node:path');
const { play } = require('./browser.cjs');
// Is the art style still the one we agreed on? Draws the style sheet and compares every
// picture with the one kept in check/style/. When a picture is wrong, what was drawn is
// left in check/style/now/ to look at.
//
// To change the style on purpose: `npm run style:keep`, look at every picture, and show them.
const { save } = require('./review/capture.cjs');
const KEPT = path.join(__dirname, 'style');
const NOW = path.join(KEPT, 'now');
const keep = process.argv.includes('--keep');
const bytes = (url) => Buffer.from(url.split(',')[1], 'base64');
const url = (file) => `data:image/png;base64,${fs.readFileSync(file).toString('base64')}`;
// how far from the kept picture is still the same: all of it, its worst part, and its pencil lines
// The same computer draws the same picture dot for dot; the room left is for other ones.
const [WHOLE, PART, LINES] = [0.5, 4, 0.04];

play(Number(process.env.PORT ?? 4314), 'style.html?still', 'globalThis.style', async (p, must) => {
  fs.rmSync(NOW, { recursive: true, force: true });
  const names = await p.evaluate(() => style.names);
  for (const name of names) {
    const file = `${name.replaceAll(' ', '-')}.png`;
    const drawn = await p.evaluate((n) => style.draw(n), name);
    if (keep) {
      fs.mkdirSync(KEPT, { recursive: true });
      fs.writeFileSync(path.join(KEPT, file), bytes(drawn));
      continue;
    }
    save('style-' + file, bytes(drawn));
    const kept = path.join(KEPT, file);
    if (!fs.existsSync(kept)) {
      must(`${name} has a kept picture`, false);
      continue;
    }
    const d = await p.evaluate(compare, [url(kept), drawn]);
    const said = `whole ${d.whole.toFixed(2)}, part ${d.part.toFixed(2)}, lines ${d.lines.toFixed(3)}`;
    if (process.env.SAY) console.log(name, said);
    const same = d.whole <= WHOLE && d.part <= PART && d.lines <= LINES;
    must(`${name} looks as agreed`, same, said);
    if (!same) {
      fs.mkdirSync(NOW, { recursive: true });
      fs.writeFileSync(path.join(NOW, file), bytes(drawn));
    }
  }
});

/** Runs in the page. Colours are compared in squares of 8 dots, so that no single dot decides;
 * lines by how much neighbouring dots differ over the whole picture. */
async function compare(urls) {
  const [a, b] = await Promise.all(urls.map(async (u) => {
    const i = await createImageBitmap(await (await fetch(u)).blob());
    const g = new OffscreenCanvas(i.width, i.height).getContext('2d');
    g.drawImage(i, 0, 0);
    return g.getImageData(0, 0, i.width, i.height);
  }));
  const [w, h, S] = [a.width, a.height, 8];
  let [sum, part, many] = [0, 0, 0];
  for (let y = 0; y < h; y += S) {
    for (let x = 0; x < w; x += S) {
      const d = [0, 0, 0];
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) for (let c = 0; c < 3; c++) {
        const k = ((y + j) * w + x + i) * 4 + c;
        d[c] += (a.data[k] - b.data[k]) / (S * S);
      }
      const far = (Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2])) / 3;
      sum += far;
      part = Math.max(part, far);
      many++;
    }
  }
  const edges = ({ data }) => {
    let e = 0;
    for (let k = 0; k < data.length - w * 4 - 4; k += 4) e += Math.abs(data[k + 1] - data[k + 5]) + Math.abs(data[k + 1] - data[k + w * 4 + 1]);
    return e;
  };
  return { whole: sum / many, part, lines: Math.abs(edges(b) / edges(a) - 1) };
}
