const fs = require('node:fs');
const path = require('node:path');
const { play } = require('./browser.cjs');
const { follow, strip } = require('./watch/page.cjs');
// npm run watch -- fox [act] [seconds]: follows one thing in the catalogue, over each kind of ground. It saves
// strips of pictures to look at, and measures what a picture hides: feet that slide, float or sink, and
// sudden moves. `--world` does it in the open world instead. `--prove` spoils a good one on purpose, to
// show that each fault is found.
const flags = process.argv.slice(2).filter((w) => w.startsWith('--'));
const [id = 'post', act = 'walk', seconds = 8] = process.argv.slice(2).filter((w) => !w.startsWith('--'));
const world = flags.includes('--world');
const prove = flags.includes('--prove');
if (id === 'post' && !prove) throw Error('Say what to watch: npm run watch -- fox');
// In metres: how far a foot may slide while it is down, how far everything may stay off the ground for two thirds of a second, how deep
// a part may go into it, and how far anything may move in a sixtieth of a second.
const MOST = { slid: 0.02, up: 0.03, under: 0.03, jump: 0.2 };
const FAULTS = { float: 'up', slide: 'slid', sink: 'under', jump: 'jump' };
const found = (r) => Object.keys(MOST).filter((k) => r[k].most > MOST[k]);
const say = (r) => Object.keys(MOST).map((k) => `${k} ${(r[k].most * 100).toFixed(1)} cm${r[k].what && ` (${r[k].what})`}`).join(', ');

const page = world ? '?still' : 'valley-catalogue.html?still';
const ready = world ? 'globalThis.demo && document.body.classList.contains("ready")' : 'globalThis.catalogue';
play(4315, page, ready, async (p, must) => {
  const ask = { id, act, seconds: Number(seconds), world, ground: '', fault: '' };
  if (prove) {
    must('a good one is not reported', !found(await p.evaluate(follow, ask)).length);
    for (const [fault, finds] of Object.entries(FAULTS)) {
      const r = await p.evaluate(follow, { ...ask, fault });
      must(`one made to ${fault} is found`, found(r).includes(finds), say(r));
    }
    return;
  }
  const folder = path.join('visual-review', `watch-${id}`);
  fs.mkdirSync(folder, { recursive: true });
  for (const ground of world ? [''] : ['', 'slope', 'uneven', 'shore']) {
    const name = world ? 'world' : ground || 'flat';
    const r = await p.evaluate(follow, { ...ask, ground });
    console.log(`${id}, ${act}, ${name}: went ${r.went.toFixed(1)} m; ${say(r)}`);
    for (const k of found(r)) must(`${name}, ${k}: at most ${MOST[k] * 100} cm`, false, r[k].what);
    must(`${name} was watched`, true);
    const url = await p.evaluate(strip, { ...ask, ground });
    fs.writeFileSync(path.join(folder, `${act}-${name}.png`), Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log(`Look at the pictures in ${folder}`);
});
