const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
// npm run sounds -- day: cuts a recording for the game again, from the original. Needs ffmpeg, and the network once.
// A CUT is a loop, and one second more that repeats its beginning: src/sound/desk.ts joins it in there.
// CALLS are single calls of an animal, one every SLOT seconds with silence between: src/sound/calls.ts plays one at a time.
const NPS = 'https://www.nps.gov/nps-audiovideo/legacy/mp3/imr/avElement/';
const SUN_VALLEY = `${NPS}romo-DawnAmbientROMO6916SunValleyTrailFinal1.mp3`;
// Down from Torpantau on a narrow line in Wales, and a steam train in Prague. Stretches with no voice in them, by spectrum.
const BRECON = 'https://archive.org/download/aporee_53305_60903/GuardsvanTorpantautoMuseum15719.mp3';
const BRANIK = 'https://archive.org/download/aporee_58159_66684/0011321steamtrainBranikStationedit.wav';
const MELT = 2; // seconds over which the end of a loop melts into its beginning
// Nothing is added. `soften` brings the nearest bird a little back among the others. Go easy: the air behind sinks with it.
// `above` takes the hiss away that no bird reaches, which would leave less room in the file for the birds.
const CUTS = {
  dawn: { from: SUN_VALLEY, at: 470, long: 40, below: 160, above: 8500, soften: 'threshold=-40dB:ratio=2:attack=3:release=90:knee=8', gain: 12 },
  day: { from: SUN_VALLEY, at: 60, long: 40, below: 160, above: 8500, gain: 10 },
  // the train: under the floor of a guard's van, and a steam engine waiting at a platform. One side is enough: each comes from a spot
  rolling: { from: BRECON, at: 207, long: 15, below: 90, above: 2500, soften: 'threshold=-24dB:ratio=3:attack=5:release=200:knee=8', gain: 0, sides: 1 },
  resting: { from: BRANIK, at: 50.3, long: 13, below: 150, above: 3500, gain: 18, sides: 1 },
};
const SHETLAND = 'https://archive.org/download/aporee_65114_75208/R07002205292024MuckleRoeSheep.mp3';
const SLOT = 2; // seconds, the same as in src/sound/callers.ts
const LEAD = 0.15; // seconds of silence before each call
// Where each call begins and how long it is, in seconds. Chosen by spectrum: one voice alone, with nothing else near it.
const CALLS = {
  sheep: { from: SHETLAND, calls: [[322.7, 1.3], [310.6, 1.3], [316.7, 1.7], [349.05, 1.35]], below: 170, above: 5500 },
  lamb: { from: SHETLAND, calls: [[350.55, 0.95], [284.5, 1], [253.2, 0.8]], below: 250, above: 4500 },
  // one stroke of a village bell, and as much of its ringing as there is before a car comes by
  bell: { from: 'https://archive.org/download/aporee_14385_16739/BettelKircheGlocke13Uhr.mp3', calls: [[5.33, 11.5]], below: 130, above: 6500, slot: 11.6, lead: 0, open: 0.004, shut: 5 },
  // wheels, one knock each, and an engine that sets off, one puff each: src/sound/rails.ts
  knock: { from: BRECON, calls: [[70.27, 0.25], [70.77, 0.25], [71.27, 0.25], [71.73, 0.25], [72.68, 0.25], [73.1, 0.25]],
    below: 90, above: 1800, slot: 0.5, lead: 0.05, open: 0.015, shut: 0.12 },
  puff: { from: BRANIK, calls: [[97.42, 0.5], [98.32, 0.5], [99.07, 0.5], [99.78, 0.5], [100.42, 0.45], [100.94, 0.5]],
    below: 120, above: 2600, slot: 0.65, lead: 0.05, open: 0.04, shut: 0.25 },
  duck: { from: `${NPS}romo-MALLROMO672017BierstadtLake.mp3`, calls: [[33.15, 1.75], [29.3, 0.8], [28, 0.5]], below: 450, above: 4500 },
};
const AS_LOUD = 0.05; // how strong the loudest fifth of a second of every call is made
const [OPEN, SHUT] = [0.04, 0.2]; // seconds over which a call comes out of the silence, and goes back into it

const kept = path.join(os.tmpdir(), 'pocketful-sounds');
const RATE = 44100;
const ffmpeg = (args, input) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { input, maxBuffer: 1 << 28 });

async function original(url) {
  const file = path.join(kept, path.basename(url));
  if (fs.existsSync(file)) return file;
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`${url} answered ${answer.status}`);
  fs.mkdirSync(kept, { recursive: true });
  fs.writeFileSync(file, Buffer.from(await answer.arrayBuffer()));
  return file;
}

async function cut(name) {
  const c = CUTS[name];
  if (!c) throw new Error(`No recipe for ${name}. There are: ${[...Object.keys(CUTS), ...Object.keys(CALLS)].join(', ')}`);
  const source = await original(c.from);
  const { sides = 2 } = c;
  const plain = ['-f', 'f32le', '-ar', RATE, '-ac', sides];
  // the filters settle for a second first, so that the beginning is not a swell
  const raw = ffmpeg(['-ss', c.at - 1, '-t', c.long + MELT + 1, '-i', source, '-af',
    `highpass=f=${c.below},lowpass=f=${c.above},lowpass=f=${c.above},${c.soften ? `acompressor=${c.soften},` : ''}volume=${c.gain}dB,atrim=start=1`, ...plain, '-']);
  const heard = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  const [end, melt, more] = [c.long, MELT, 1].map((seconds) => seconds * RATE * sides);
  const loop = new Float32Array(end + more);
  loop.set(heard.subarray(0, end));
  for (let k = 0; k < melt; k++) {
    const t = (k / melt) * (Math.PI / 2); // the two together stay equally loud
    loop[k] = heard[k] * Math.sin(t) + heard[end + k] * Math.cos(t);
  }
  loop.copyWithin(end, 0, more);
  ffmpeg([...plain, '-i', '-', '-b:a', sides === 1 ? '64k' : '80k', `public/sound/${name}.mp3`], Buffer.from(loop.buffer));
  console.log(`public/sound/${name}.mp3 is cut`);
}

/** The strongest that a sound is over any fifth of a second. */
function strongest(heard) {
  const long = RATE / 5;
  let most = 0;
  for (let at = 0; at + long <= heard.length; at += long / 4) most = Math.max(most, Math.hypot(...heard.subarray(at, at + long)) / Math.sqrt(long));
  return most;
}

async function single(name) {
  const c = CALLS[name];
  const source = await original(c.from);
  const { slot = SLOT, lead = LEAD, open = OPEN, shut = SHUT } = c;
  const all = new Float32Array(Math.round(c.calls.length * slot * RATE));
  c.calls.forEach(([at, long], k) => {
    const raw = ffmpeg(['-ss', at - 1, '-t', long + 1, '-i', source, '-af',
      `highpass=f=${c.below},highpass=f=${c.below},lowpass=f=${c.above},atrim=start=1`, '-f', 'f32le', '-ar', RATE, '-ac', 1, '-']);
    const heard = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
    const gain = AS_LOUD / strongest(heard);
    const seconds = heard.length / RATE;
    const first = Math.round((k * slot + lead) * RATE);
    heard.forEach((v, j) => {
      const edge = Math.min(1, j / RATE / open, (seconds - j / RATE) / shut);
      all[first + j] = v * gain * Math.sin((edge * Math.PI) / 2);
    });
  });
  ffmpeg(['-f', 'f32le', '-ar', RATE, '-ac', 1, '-i', '-', '-b:a', '64k', `public/sound/${name}.mp3`], Buffer.from(all.buffer));
  console.log(`public/sound/${name}.mp3 is cut, ${c.calls.length} calls`);
}

const names = process.argv.slice(2);
(async () => {
  for (const name of names.length ? names : [...Object.keys(CUTS), ...Object.keys(CALLS)]) await (CALLS[name] ? single : cut)(name);
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
