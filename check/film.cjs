const { execFile, execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { promisify } = require('node:util');
const { play } = require('./browser.cjs');
const { feet, pictures, sheet } = require('./film/page.cjs');
// npm run film -- cow: lays eight frames of real film above ours, at the same moments. What walks is matched by its
// stride, from one landing of a foot to the next. Water is matched by the clock. The films are listed in
// references/films.json. A film is fetched once, into visual-review/, which is never kept in the repository.
const FILMS = JSON.parse(fs.readFileSync('references/films.json', 'utf8'));
const id = process.argv[2];
const film = FILMS[id];
if (!film) throw Error(`Say which film: npm run film -- ${Object.keys(FILMS).join(', or ')}`);
const MANY = 8;
if (spawnSync('ffmpeg', ['-version']).error) throw Error('This needs ffmpeg, to take frames from a film');
const folder = path.join('visual-review', 'films');
const kept = path.join(folder, `${id}.mp4`);

function fetchFilm() {
  if (fs.existsSync(kept)) return;
  fs.mkdirSync(folder, { recursive: true });
  console.log(`Fetching the film from ${film.page}`);
  execFileSync('curl', ['--fail', '--silent', '--show-error', '--location', '--max-time', '300',
    '--output', `${kept}.part`, film.file]);
  fs.renameSync(`${kept}.part`, kept);
}

/** Where the middle of the picture is at a time, between the places noted by eye. */
function middle(t) {
  const spots = film.middle;
  const k = spots.findIndex(([at]) => at > t);
  if (k <= 0) return spots.at(k).slice(1);
  const [a, b] = [spots[k - 1], spots[k]];
  const part = (t - a[0]) / (b[0] - a[0]);
  return [1, 2].map((n) => a[n] + (b[n] - a[n]) * part);
}

/** One frame of the film, cut to what matters. */
async function frame(t) {
  const [wide, high] = film.size;
  const [x, y] = middle(t);
  const cut = `crop=${wide}:${high}:${Math.round(x - wide / 2)}:${Math.round(y - high / 2)},scale=480:-2`;
  const args = ['-v', 'error', '-ss', t.toFixed(3), '-i', kept, '-frames:v', '1', '-vf', cut, '-f', 'image2pipe', '-c:v', 'png', '-'];
  const { stdout } = await promisify(execFile)('ffmpeg', args, { encoding: 'buffer', maxBuffer: 1 << 26 });
  return `data:image/png;base64,${stdout.toString('base64')}`;
}

const say = (lands) => Object.entries(lands).sort((a, b) => a[1] - b[1]).map(([foot, at]) => `${foot} ${at.toFixed(2)}`).join(', ');

fetchFilm();
play(4316, 'valley-catalogue.html?still', 'globalThis.catalogue', async (p, must) => {
  const every = film.stride ? film.stride / MANY : film.every;
  const times = Array.from({ length: MANY }, (_, k) => film.from + k * every);
  const real = await Promise.all(times.map(frame));
  let ours = { every, start: 3 };
  if (film.stride) {
    ours = await p.evaluate(feet, film.ours);
    must('ours was seen to walk', ours.stride > 0);
    ours.every = ours.stride / MANY;
    console.log(`film: ${say(film.lands)} of a stride. A stride takes ${film.stride} s, and a foot is down for ${film.down} of it`);
    console.log(`ours: ${say(ours.lands)} of a stride. A stride takes ${ours.stride.toFixed(2)} s, and a foot is down for ${ours.down.toFixed(2)} of it`);
  }
  const drawn = await p.evaluate(pictures, { ...film.ours, start: ours.start, every: ours.every, many: MANY, walks: !!film.stride });
  const name = (k) => (film.stride ? `${k} of ${MANY} of a stride` : `${(k * every).toFixed(1)} s`);
  const url = await p.evaluate(sheet, {
    rows: [real, drawn], names: times.map((_, k) => name(k)), about: [`Film, ${film.by}: ${times[0].toFixed(2)} to ${times.at(-1).toFixed(2)} s`, 'Ours'],
  });
  const to = path.join(folder, `${id}.png`);
  fs.writeFileSync(to, Buffer.from(url.split(',')[1], 'base64'));
  must('there are pictures of both', real.length === MANY && drawn.length === MANY);
  console.log(`Look at ${to}`);
});
