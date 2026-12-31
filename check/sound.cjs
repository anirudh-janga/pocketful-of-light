const fs = require('node:fs');
const { play } = require('./browser.cjs');
// Listens to every recording as the browser opens it, and to all of them together as the game plays them.
// It finds clicks, gaps, sudden noises and crackle. It cannot tell whether the valley sounds lovely: that needs ears.
const LOOPS = ['dawn', 'day', 'marsh', 'night', 'pines', 'stream'];
// Our own choice, with the recordings that led to it: a chipping call that ticked every four seconds rose by 32 dB in no time.
const SUDDEN = 20; // dB, the most that anything may rise in four tenths of a second
const EVEN = 7; // dB, how far apart the loudest moments of two recordings may be
const files = fs.readdirSync(`${__dirname}/../public/sound`).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4));

/** Runs in the page: what there is to know about each recording. */
const listen = async (names) => {
  const c = new OfflineAudioContext(2, 1, 44100);
  const db = (power) => 10 * Math.log10(power + 1e-12);
  globalThis.heard = {};
  const say = {};
  for (const name of names) {
    const b = (globalThis.heard[name] = await c.decodeAudioData(await (await fetch(`sound/${name}.mp3`)).arrayBuffer()));
    const sides = Array.from({ length: b.numberOfChannels }, (_, k) => b.getChannelData(k));
    const power = (at, long) => {
      let sum = 0;
      for (const d of sides) for (let k = at; k < at + long; k++) sum += (d[k] ** 2) / sides.length;
      return db(sum / long);
    };
    const { from, to } = demo.speaker.parts.round(b.duration);
    const [first, last] = [from, to].map((s) => Math.round(s * b.sampleRate));
    const long = Math.round(0.4 * b.sampleRate);
    const loud = [];
    for (let at = first; at + long <= last; at += long / 4) loud.push(power(at, long));
    const quarter = Math.round(0.2 * b.sampleRate);
    let [ab, aa, bb, step, usual] = [0, 0, 0, 0, 0];
    for (const d of sides) {
      for (let k = -quarter; k < quarter; k++) {
        ab += d[first + k] * d[last + k];
        aa += d[first + k] ** 2;
        bb += d[last + k] ** 2;
        usual = Math.max(usual, Math.abs(d[last + k] - d[last + k - 1]));
      }
      step = Math.max(step, Math.abs(d[first] - d[last - 1]));
    }
    say[name] = {
      like: ab / Math.sqrt(aa * bb), step, usual, most: Math.max(...loud), least: Math.min(...loud),
      rise: Math.max(...loud.slice(4).map((v, k) => v - loud[k])),
      peak: sides.reduce((m, d) => d.reduce((n, v) => Math.max(n, Math.abs(v)), m), 0),
    };
  }
  return say;
};

/** Runs in the page: the loudest dot of sound the whole desk gives for one place and hour, over a full round of the loops. */
const together = async ([where, names]) => {
  const { desk, loop, mixOf, LOUD } = demo.speaker.parts;
  const mix = mixOf(where);
  const c = new OfflineAudioContext(2, 44100 * 45, 44100);
  const out = desk(c);
  out.gain.value = LOUD;
  for (const name of names) if (mix[name] > 0) loop(c, globalThis.heard[name], out, 0.3).gain.value = mix[name];
  if (where.stars <= 0.25) { // and the thrush sings over it, as loudly as it ever does
    const [s, g] = [c.createBufferSource(), c.createGain()];
    s.buffer = globalThis.heard.thrush;
    g.gain.value = 0.6;
    s.connect(g).connect(out);
    s.start(5);
  }
  const b = await c.startRendering();
  return [0, 1].reduce((m, k) => b.getChannelData(k).reduce((n, v) => Math.max(n, Math.abs(v)), m), 0);
};

play(4319, '?still', 'globalThis.demo && document.body.classList.contains("ready")', async (p, must) => {
  const say = await p.evaluate(listen, files);
  must('every loop is there', LOOPS.every((name) => say[name]), Object.keys(say).join());
  for (const [name, s] of Object.entries(say)) {
    if (process.env.SAY) console.log(name, JSON.stringify(s, (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v)));
    must(`${name} is not cut off at the top`, s.peak < 0.9, s.peak.toFixed(2));
    if (!LOOPS.includes(name)) continue;
    must(`${name} goes on as it began where its ends meet`, s.like > 0.85, s.like.toFixed(3));
    must(`${name} does not click where its ends meet`, s.step <= s.usual * 1.5, `${s.step.toFixed(4)}, usually ${s.usual.toFixed(4)}`);
    must(`${name} has no gap`, s.least > -65, `${s.least.toFixed(1)} dB`);
    must(`nothing in ${name} makes you jump`, s.rise < SUDDEN, `up ${s.rise.toFixed(1)} dB`);
  }
  const most = LOOPS.map((name) => say[name].most);
  must('all recordings are about as loud', Math.max(...most) - Math.min(...most) < EVEN, most.map((v) => v.toFixed(1)).join());

  const here = { toLake: 0, toStream: 0, high: 3, time: 8, inside: false, winter: 0, ice: 0 }; // where the stream meets the lake
  for (const [hour, stars] of [[6.2, 0], [13, 0], [19, 0.2], [23, 1]]) {
    const peak = await p.evaluate(together, [{ ...here, hour, stars }, LOOPS]);
    if (process.env.SAY) console.log(`all together at ${hour}: ${peak.toFixed(2)}`);
    must(`all together never crackle at ${hour}`, peak < 0.92, peak.toFixed(2));
  }
});
