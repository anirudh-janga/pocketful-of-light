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
const together = async ([where, names, right]) => {
  const { desk, loop, mixOf, place, yearOf, LOUD } = demo.speaker.parts;
  const mix = mixOf({ ...where, year: yearOf(0, 12, 0) });
  const c = new OfflineAudioContext(2, 44100 * 45, 44100);
  const out = desk(c);
  out.gain.value = LOUD;
  const from = place(c, out);
  from.turn(right, 0);
  for (const name of names) {
    const into = ['stream', 'marsh', 'night'].includes(name) ? from.into : out;
    if (mix[name] > 0) loop(c, globalThis.heard[name], into, 0.3).gain.value = mix[name];
  }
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

/** Runs in the page: how much louder it gets in four tenths of a second, in dB, when the thrush begins close by on a quiet day. */
const begins = async (near) => {
  const { desk, loop, LOUD } = demo.speaker.parts;
  const c = new OfflineAudioContext(2, 44100 * 16, 44100);
  const out = desk(c);
  out.gain.value = LOUD;
  loop(c, globalThis.heard.day, out, 0).gain.value = 0.9;
  loop(c, globalThis.heard.pines, out, 0).gain.value = 0.2;
  const [s, g] = [c.createBufferSource(), c.createGain()];
  s.buffer = globalThis.heard.thrush;
  g.gain.value = near;
  s.connect(g).connect(out);
  s.start();
  const d = (await c.startRendering()).getChannelData(0);
  const long = 17640;
  const loud = [];
  for (let at = 0; at + long <= d.length; at += long / 4) loud.push(10 * Math.log10(d.subarray(at, at + long).reduce((sum, v) => sum + v * v, 0) / long));
  return Math.max(...loud.slice(4).map((v, k) => v - loud[k]));
};

/** Runs in the page: how loud the stream is in each ear, in dB, and how much of that is bright, when it lies there. */
const ears = async ([right, behind]) => {
  const { loop, place } = demo.speaker.parts;
  const c = new OfflineAudioContext(2, 44100 * 3, 44100);
  const from = place(c, c.destination);
  from.turn(right, behind);
  loop(c, globalThis.heard.stream, from.into, 0).gain.value = 1;
  const b = await c.startRendering();
  const db = (f) => 10 * Math.log10(b.getChannelData(f.side).slice(44100).reduce((sum, v, k, d) => sum + f.of(v, d[k - 1] ?? v) ** 2, 0) / 88200);
  const [left, other, bright] = [{ side: 0, of: (v) => v }, { side: 1, of: (v) => v }, { side: 1, of: (v, last) => v - last }].map(db);
  return { left, right: other, bright: bright - other };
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

  const here = { toLake: 0, stream: 1, high: 3, time: 8, inside: false }; // where the stream meets the lake
  for (const [hour, stars, right] of [[6.2, 0, 0], [13, 0, 0], [13, 0, 1], [19, 0.2, 0], [23, 1, 0], [23, 1, 1]]) {
    const peak = await p.evaluate(together, [{ ...here, hour, stars }, LOOPS, right]);
    if (process.env.SAY) console.log(`all together at ${hour}${right ? ', water beside you' : ''}: ${peak.toFixed(2)}`);
    must(`all together never crackle at ${hour}${right ? ' with the water beside you' : ''}`, peak < 0.92, peak.toFixed(2));
  }

  const near = await p.evaluate(() => demo.speaker.parts.reach({ x: 0, y: 0, z: 0 }, 1, 0, 0));
  const up = await p.evaluate(begins, near);
  if (process.env.SAY) console.log(`the thrush begins: up ${up.toFixed(1)} dB`);
  must('the thrush does not make you jump, even from the nearest tree', up < SUDDEN, `up ${up.toFixed(1)} dB`);

  const [front, east, back] = [await p.evaluate(ears, [0, 0]), await p.evaluate(ears, [1, 0]), await p.evaluate(ears, [0, 1])];
  if (process.env.SAY) console.log(JSON.stringify({ front, east, back }));
  must('water on your right is louder in your right ear', east.right - east.left > 4, JSON.stringify(east));
  must('but no louder there than in front of you by much', east.right - front.right < 3, `${front.right} ${east.right}`);
  must('water behind you is softer and duller', back.right < front.right - 2 && back.bright < front.bright - 2, JSON.stringify([front, back]));

  // and in the game itself: a click starts the sound, and the stream comes in when you stand beside it
  await p.mouse.click(480, 200);
  const began = await p.evaluate(async () => {
    const { you, speaker, world, frame } = { ...demo, you: demo.world.state.you };
    demo.you.way = 'eyes'; // the click also showed the train from beside
    const a = world.land.streams[0].spots[90];
    Object.assign(you, { aboard: false, x: a.x + a.half + 1, z: a.z, turn: 0 });
    for (let k = 0; k < 60 && !speaker.beds.has('stream'); k++) {
      frame(0.1);
      await new Promise((ok) => setTimeout(ok, 100));
    }
    return { state: speaker.c?.state, beds: [...speaker.beds.keys()] };
  });
  must('beside the stream you hear the stream', began.state === 'running' && began.beds.includes('stream'), JSON.stringify(began));

  // the thrush: it chooses a tree of the wood you stand in, and is heard from there
  const sung = await p.evaluate(async () => {
    const { speaker, world, frame } = demo;
    const { you } = world.state;
    const [x, z] = world.land.map.views.find((v) => v.id === 'arrive').at;
    Object.assign(world.state, { season: 0, hour: 6.5, flowing: false });
    Object.assign(you, { aboard: false, x, z, turn: 0 });
    speaker.thrush.due = 5;
    frame(0.1); // its song is fetched before it is wanted
    for (let k = 0; k < 50 && !speaker.thrush.song; k++) await new Promise((ok) => setTimeout(ok, 100));
    const ear = speaker.c.createAnalyser();
    speaker.thrush.carries.connect(ear);
    const wave = new Float32Array(ear.fftSize);
    let peak = 0;
    speaker.thrush.due = 0;
    frame(0.1);
    const { at, due } = speaker.thrush;
    for (let k = 0; k < 100 && peak < 0.01; k++) { // it begins softly, after two seconds of wood
      await new Promise((ok) => setTimeout(ok, 40));
      ear.getFloatTimeDomainData(wave);
      peak = wave.reduce((most, v) => Math.max(most, Math.abs(v)), peak);
    }
    for (let k = 0; k < 300; k++) speaker.thrush.update({ x, z, high: 1, ahead: [0, -1] }, { hour: 13, stars: 0, inside: false, thrush: 0 }, 1);
    const waits = speaker.thrush.due; // after a winter of silence
    return { far: at && Math.hypot(at.x - x, at.z - z), tree: world.treetops().some((t) => at && t.x === at.x && t.z === at.z), due, peak, waits,
      loud: speaker.thrush.carries.gain.value };
  });
  must('the thrush sings from a tree near you', sung.tree && sung.far > 8 && sung.far < 28 && sung.loud > 0.1 && sung.peak >= 0.01, JSON.stringify(sung));
  must('and it is soon back after the winter', sung.waits <= 10, `${sung.waits} s`);
});
