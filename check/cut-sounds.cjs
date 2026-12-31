const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
// npm run sounds -- day: cuts a recording for the game again, from the original. Needs ffmpeg, and the network once.
// Each file is a loop, and one second more that repeats its beginning: src/sound/desk.ts joins it in there.
const NPS = 'https://www.nps.gov/nps-audiovideo/legacy/mp3/imr/avElement/';
const SUN_VALLEY = `${NPS}romo-DawnAmbientROMO6916SunValleyTrailFinal1.mp3`;
const MELT = 2; // seconds over which the end of a loop melts into its beginning
// Nothing is added. `soften` brings the nearest bird a little back among the others. Go easy: the air behind sinks with it.
// `above` takes the hiss away that no bird reaches, which would leave less room in the file for the birds.
const CUTS = {
  dawn: { from: SUN_VALLEY, at: 470, long: 40, below: 160, above: 8500, soften: 'threshold=-40dB:ratio=2:attack=3:release=90:knee=8', gain: 12 },
  day: { from: SUN_VALLEY, at: 60, long: 40, below: 160, above: 8500, gain: 10 },
};

const kept = path.join(os.tmpdir(), 'pocketful-sounds');
const RATE = 44100;
const PLAIN = ['-f', 'f32le', '-ar', RATE, '-ac', 2];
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
  if (!c) throw new Error(`No recipe for ${name}. There are: ${Object.keys(CUTS).join(', ')}`);
  const source = await original(c.from);
  // the filters settle for a second first, so that the beginning is not a swell
  const raw = ffmpeg(['-ss', c.at - 1, '-t', c.long + MELT + 1, '-i', source, '-af',
    `highpass=f=${c.below},lowpass=f=${c.above},lowpass=f=${c.above},${c.soften ? `acompressor=${c.soften},` : ''}volume=${c.gain}dB,atrim=start=1`, ...PLAIN, '-']);
  const heard = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  const [end, melt, more] = [c.long, MELT, 1].map((seconds) => seconds * RATE * 2);
  const loop = new Float32Array(end + more);
  loop.set(heard.subarray(0, end));
  for (let k = 0; k < melt; k++) {
    const t = (k / melt) * (Math.PI / 2); // the two together stay equally loud
    loop[k] = heard[k] * Math.sin(t) + heard[end + k] * Math.cos(t);
  }
  loop.copyWithin(end, 0, more);
  ffmpeg([...PLAIN, '-i', '-', '-b:a', '80k', `public/sound/${name}.mp3`], Buffer.from(loop.buffer));
  console.log(`public/sound/${name}.mp3 is cut`);
}

const names = process.argv.slice(2);
(async () => {
  for (const name of names.length ? names : Object.keys(CUTS)) await cut(name);
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
