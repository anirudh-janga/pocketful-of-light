const fs = require('node:fs');
const { play } = require('./browser.cjs');
// Rides the train and stands beside it, with the sound of the game itself, played faster than life. It holds the train against the
// valley round it: she must be heard, and she must be the quieter of the two. SAVE=folder keeps what it heard, to listen to.
const STEP = 0.1; // seconds
const WAIT = 24; // seconds that a train stands, as in src/world/timetable.ts

/** Runs in the page: what you hear from `from` seconds after the train came to rest at the station, with the valley, the train, or both. */
const listen = async ({ from, long, hour, season, stand, valley, train }) => {
  const { world, you, riding, live, speaker: own } = demo;
  const { state, land } = world;
  const [random, Real] = [Math.random, globalThis.AudioContext];
  Math.random = () => 0.3; // the same birds each time, however long it takes to fetch them
  const c = new OfflineAudioContext(2, long * 44100, 44100);
  Object.defineProperty(c, 'state', { get: () => 'running' });
  Object.assign(state, { hour, season, flowing: false, time: from });
  you.board();
  if (stand) {
    const p = world.senses().rail(8); // beside the train as it stands at the station
    Object.assign(state.you, { aboard: false, x: p.x + Math.cos(p.turn) * stand, z: p.z - Math.sin(p.turn) * stand, turn: p.turn - Math.PI / 2, pitch: 0 });
    state.time = 5;
    you.y = you.seen = land.at(state.you.x, state.you.z);
  }
  state.time = from;
  globalThis.AudioContext = function () { return c; };
  const s = new own.constructor(land.streams, land.map.lake, () => world.treetops(), () => []);
  s.start();
  globalThis.AudioContext = Real;
  const step = (dt) => {
    live(dt);
    const cam = you.aim(1.6);
    const way = cam.matrixWorld.elements;
    s.update({ x: cam.position.x, z: cam.position.z, high: cam.position.y, ahead: [-way[8], -way[10]] }, {
      hour, stars: hour > 21 ? 1 : 0, time: state.time, year: own.parts.yearOf(season, [12, 18, 8, -3][season], season === 3 ? 1 : 0), inside: !stand,
      train: train ? riding(world, !stand) : undefined,
    }, dt);
  };
  const rails = s.rails;
  let quiet = 0;
  for (let k = 0; k < 400 && quiet < 5; k++) { // all that is wanted here is fetched first
    const had = s.beds.size + rails.hums.size + rails.singles.size;
    step(0.1);
    state.time = from;
    await new Promise((ok) => setTimeout(ok, 25));
    quiet = s.fetching || rails.fetching || s.beds.size + rails.hums.size + rails.singles.size > had ? 0 : quiet + 1;
  }
  let dice = 7;
  Math.random = () => (dice = (dice * 16807) % 2147483647) / 2147483647;
  if (s.thrush) s.thrush.due = 5;
  Object.assign(rails.told, { knock: 0, puff: 0 });
  if (!valley) {
    for (const g of s.beds.values()) g.disconnect();
    s.thrush = null;
  }
  for (let k = 1; k < long * 10; k++) {
    void c.suspend(k / 10).then(() => {
      step(0.1);
      return c.resume();
    });
  }
  const b = await c.startRendering();
  Math.random = random;
  const sides = [b.getChannelData(0), b.getChannelData(1)];
  const through = async (type, frequency, q) => { // dB, for each tenth of a second, once all has come in
    const e = new OfflineAudioContext(2, b.length, 44100);
    const [filter, whole] = [e.createBiquadFilter(), e.createBufferSource()];
    filter.type = type;
    [filter.frequency.value, filter.Q.value, whole.buffer] = [frequency, q, b];
    whole.connect(filter).connect(e.destination);
    whole.start();
    const h = await e.startRendering();
    return Array.from({ length: Math.floor(b.length / 4410) - 30 }, (_, k) => 10 * Math.log10([0, 1].reduce((sum, n) =>
      sum + h.getChannelData(n).subarray((k + 30) * 4410, (k + 31) * 4410).reduce((m, v) => m + v * v, 0), 0) / 8820 + 1e-12));
  };
  const level = await through('highpass', 400, -3); // roughly as an ear weighs it, which makes little of low rumble
  const pitch = await through('bandpass', 700, 0.5); // the range of pitch that wheels and steam are in: birds above it hide neither
  let sound = '';
  if (globalThis.keepSound) {
    const all = new Int16Array(b.length * 2);
    for (let k = 0; k < b.length; k++) for (const n of [0, 1]) all[k * 2 + n] = Math.max(-1, Math.min(1, sides[n][k])) * 32767;
    const bytes = new Uint8Array(all.buffer);
    for (let at = 0; at < bytes.length; at += 32768) sound += String.fromCharCode(...bytes.subarray(at, at + 32768));
    sound = btoa(sound);
  }
  return { level, pitch, told: { ...rails.told }, beds: [...s.beds.keys()], sound,
    peak: sides.reduce((m, d) => d.reduce((n, v) => Math.max(n, Math.abs(v)), m), 0) };
};
const mean = (level) => 10 * Math.log10(level.reduce((sum, v) => sum + 10 ** (v / 10), 0) / level.length);
const rise = (level) => Math.max(...level.slice(4).map((v, k) => v - level[k]));
const usual = (level, share) => [...level].sort((a, b) => a - b)[Math.floor(level.length * share)];

/** Where you are, what of the way you hear there, and how many puffs at the least. */
const PLACES = {
  'in your seat by day': { from: WAIT + 14, long: 16, hour: 13, season: 1 },
  'in your seat at night': { from: WAIT + 14, long: 16, hour: 23, season: 1 },
  'in your seat in winter': { from: WAIT + 14, long: 16, hour: 13, season: 3 },
  'in your seat as she sets off': { from: WAIT - 2, long: 13, hour: 9, season: 0, puffs: 10 },
  'on the platform as she sets off': { from: WAIT - 2, long: 13, hour: 9, season: 0, stand: 2, puffs: 10 },
};

play(4325, '?still', 'globalThis.demo && document.body.classList.contains("ready")', async (p, must) => {
  const keep = process.env.SAVE;
  if (keep) await p.evaluate(() => { globalThis.keepSound = true; });
  for (const [where, how] of Object.entries(PLACES)) {
    const heard = {};
    for (const [what, valley, train] of [['valley', true, false], ['train', false, true], ['both', true, true]]) {
      heard[what] = await p.evaluate(listen, { ...how, valley, train });
      if (keep) fs.writeFileSync(`${keep}/${where.replaceAll(' ', '-')}-${what}.pcm`, Buffer.from(heard[what].sound, 'base64'));
    }
    const { valley, train, both } = heard;
    const under = mean(valley.level) - mean(train.level);
    const over = usual(train.pitch, 0.9) - usual(valley.pitch, 0.5); // the knocks and puffs, over the valley between two bird calls
    if (process.env.SAY) {
      console.log(where, JSON.stringify({ under, over, peak: both.peak, rise: rise(both.level), told: train.told, beds: valley.beds },
        (k, v) => (typeof v === 'number' ? +v.toFixed(2) : v)));
    }
    must(`the train is quieter than the valley, ${where}`, under > 1, `${under.toFixed(1)} dB`);
    must(`and yet she is heard, ${where}`, over > 1 && over < 9, `${over.toFixed(1)} dB`);
    must(`nothing crackles, ${where}`, both.peak < 0.92, both.peak.toFixed(2));
    must(`nothing makes you jump, ${where}`, rise(both.level) < 20, `up ${rise(both.level).toFixed(1)} dB`);
    must(`her wheels knock, ${where}`, train.told.knock > 20, `${train.told.knock}`);
    must(`she puffs only as she sets off, ${where}`, how.puffs ? train.told.puff >= how.puffs : train.told.puff === 0, `${train.told.puff}`);
  }
  if (keep) { // longer, for whoever listens
    for (const [name, how] of [['ride', { from: WAIT - 10, long: 50 }], ['platform', { from: WAIT - 10, long: 30, stand: 2 }]]) {
      const { sound } = await p.evaluate(listen, { hour: 9, season: 0, valley: true, train: true, ...how });
      fs.writeFileSync(`${keep}/${name}.pcm`, Buffer.from(sound, 'base64'));
    }
  }
  const far = await p.evaluate(listen, { from: WAIT, long: 6, hour: 13, season: 1, stand: 70, valley: false, train: true });
  must('from 200 metres she is not heard at all', mean(far.level) < -90 && !far.told.puff && !far.told.knock, JSON.stringify([mean(far.level), far.told]));

  // and in the game itself: a press starts the sound, and the nest box hushes the train with the valley
  await p.mouse.click(480, 200);
  const hushed = await p.evaluate(async () => {
    const { world, you, live, speaker, riding } = demo;
    const go = async (many) => { // the valley goes on, with nothing drawn
      for (let k = 0; k < many; k++) {
        live(0.1);
        const { x, y: high, z } = you.aim(1.6).position;
        speaker.update({ x, z, high, ahead: [0, -1] }, { hour: 13, stars: 0, time: world.state.time, inside: true,
          year: speaker.parts.yearOf(1, 18, 0), train: riding(world, true) }, 0.1);
        await new Promise((ok) => setTimeout(ok, 20));
      }
    };
    you.board();
    world.state.time = 24 + 14;
    for (let k = 0; k < 30 && !speaker.rails?.singles.has('puff'); k++) await go(5);
    world.state.time = 24 + 14;
    await go(1);
    const count = () => speaker.rails.told.knock;
    const seen = [count()];
    await go(40);
    seen.push(count());
    world.grant('sound');
    await go(40);
    seen.push(count());
    world.grant('sound');
    await go(2);
    seen.push(count());
    await go(38);
    seen.push(count());
    // hushed while she stands, and let sing again a little after she has set off
    world.state.time = 22;
    await go(3);
    world.grant('sound');
    await go(55);
    const puffs = speaker.rails.told.puff;
    world.grant('sound');
    await go(1);
    return { seen, bunched: speaker.rails.told.puff - puffs, hums: [...speaker.rails.hums.keys()] };
  });
  const [begin, rode, hush, back, on] = hushed.seen;
  must('in the game the wheels knock as you ride', rode > begin && hushed.hums.length === 2, JSON.stringify(hushed));
  must('not one knock is heard while the valley is hushed', hush === rode, JSON.stringify(hushed));
  must('they do not all come at once when it sings again', back - hush < 6 && on > back && hushed.bunched < 3, JSON.stringify(hushed));
});
