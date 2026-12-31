import { firnmere } from '../src/map/firnmere.ts';
import { Land } from '../src/map/land.ts';
import { mix } from '../src/lib/numbers.ts';
import { HEARD, another, carries, quiet, tolls, whoAnswers, whoCalls } from '../src/sound/callers.ts';
import type { Caller, Calling } from '../src/sound/callers.ts';
import { mixOf } from '../src/sound/mix.ts';
import { perch, reach, rest, stays } from '../src/sound/perch.ts';
import { lakeAt, side, voices, waterAt } from '../src/sound/water.ts';
import type { Water } from '../src/sound/water.ts';
import { settle, yearOf } from '../src/sound/year.ts';
import { Gate } from '../src/core/registry.ts';
import { things } from '../src/things/index.ts';
import { fresh } from '../src/world/state.ts';
import { World, callerOf } from '../src/world/world.ts';
import { warmth } from '../src/world/weather.ts';
import { between, must } from './say.ts';
import { CALLS } from './standards.ts';
// Running water, heard in the real valley: loud on the bank, gone in the meadow, and always from where it is.
const land = new Land(firnmere);
const all = voices(land.streams, firnmere.lake);
const EAR = 0.55;
const hear = (x: number, z: number): Water => waterAt(all, x, land.at(x, z) + EAR, z);

for (const { name, spots } of land.streams) {
  const k = Math.floor(spots.length * 0.4);
  const [a, b] = [spots[k], spots[k + 1]];
  const long = Math.hypot(b.x - a.x, b.z - a.z);
  const [dx, dz] = [-(b.z - a.z) / long, (b.x - a.x) / long]; // square to the stream
  const away = [a.half + 0.5, 5, 10, 20, 40].map((d) => waterAt(all, a.x + dx * d, a.y + EAR, a.z + dz * d));
  between(`${name} fills your ears on its bank`, away[0].loud, 0.4, 1);
  must(`${name} grows softer with every step away`, away.every((w, i) => !i || w.loud < away[i - 1].loud), away.map((w) => w.loud.toFixed(2)).join());
  between(`${name} can hardly be heard from 120 metres`, away[4].loud, 0, 0.06);
  const w = away[1];
  must(`${name} is heard from where it is`, -(w.x * dx + w.z * dz) > 0.3, `${w.x.toFixed(2)}, ${w.z.toFixed(2)}`);
}
// The kept distances stop at 8 units, so the whole valley used to hear a stream that was not there.
const [sx, sz] = firnmere.views.find((v) => v.id === 'arrive')!.at;
const station = mixOf({ hour: 13, stars: 0, toLake: firnmere.lake(sx, sz), stream: hear(sx, sz).loud, high: land.at(sx, sz) + EAR,
  time: 0, inside: false, year: yearOf(0, 10, 0) });
between('there is no stream at the station, 150 metres from the nearest', station.stream, 0, 0.03);

// ---- nothing jumps as you walk or are carried through it, not even where one bend takes over from another
const STRIDE = 0.05; // units, 15 centimetres: a jump stays as large however short the step, and a swell does not
let [jump, turn] = [0, 0];
for (const { line } of land.lanes) {
  for (let i = 1; i < line.length; i++) {
    const [[ax, az], [bx, bz]] = [line[i - 1], line[i]];
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / STRIDE);
    let before = hear(ax, az);
    for (let k = 1; k <= steps; k++) {
      const now = hear(mix(ax, bx, k / steps), mix(az, bz, k / steps));
      jump = Math.max(jump, Math.abs(now.loud - before.loud));
      turn = Math.max(turn, Math.hypot(now.x - before.x, now.z - before.z) * now.loud);
      before = now;
    }
  }
}
between('the most that running water swells in 15 centimetres along any lane', jump, 0, 0.03);
between('and the most that it moves about you', turn, 0, 0.05);

// ---- left is left
const north = [0, -1] as const; // looking north, east is on your right
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9;
const east = side({ x: 1, z: 0 }, north);
must('water in the east is on your right when you look north', near(east.right, 1) && near(east.behind, 0));
must('and on your left when you turn round', near(side({ x: 1, z: 0 }, [0, 1]).right, -1));
must('water in the south is behind you', near(side({ x: 0, z: 1 }, north).behind, 1) && near(side({ x: 0, z: 1 }, north).right, 0));
must('water all around you is on neither side', near(side({ x: 0, z: 0 }, north).right, 0));
const { x, z } = lakeAt(firnmere.lake, sx, sz);
must('the lake lies east of the station', x > 0.5 && Math.abs(z) < x, `${x.toFixed(2)}, ${z.toFixed(2)}`);

// ---- the year: a season comes in slowly, however fast you turn to it, and each voice keeps its own months
const months = (season: number): number[] => [season * 3 + 3, season * 3 + 5]; // spring is March to May, and so on round
for (const [who, part] of [['thrush', 'thrush'], ['frogs', 'frogs']] as const) {
  const [first, last] = CALLS[who].months;
  const heard = ([0, 1, 2, 3] as const).filter((s) => yearOf(s, 12, 0)[part] > 0.2);
  must(`${who} are heard in their own months`, heard.length > 0 && heard.every((s) => months(s)[0] <= last && months(s)[1] >= first), heard.join());
}
between('chorus frogs are half as loud at 5 degrees', yearOf(0, CALLS.frogs.cold, 0).frogs / yearOf(0, 15, 0).frogs, 0.35, 0.65);
const hour = { hour: 7, stars: 0, toLake: 0, stream: 1, high: 3, time: 0, inside: false };
let [leap, year, waited] = [0, yearOf(0, 10, 0), 0];
for (const [season, day] of [[1, 0], [2, 1], [3, 0.4], [0, 2]] as const) { // as fast as the key can be pressed, and then the whole way
  for (let k = 0; k < (season ? 20 : 700); k++) {
    const goal = yearOf(season, warmth(season, day), season === 3 ? 1 : 0);
    const next = settle(year, goal, 0.1);
    const [a, b] = [mixOf({ ...hour, year }), mixOf({ ...hour, year: next })];
    for (const bed of ['dawn', 'day', 'marsh', 'stream'] as const) leap = Math.max(leap, Math.abs(b[bed] - a[bed]));
    if (JSON.stringify(next) !== JSON.stringify(year)) waited += 0.1;
    year = next;
  }
}
between('the most that a season changes any sound in one second', leap * 10, 0.001, 0.03);
must('and it does get there', JSON.stringify(year) === JSON.stringify(yearOf(0, warmth(0, 2), 0)), `${waited.toFixed(0)} s`);

// ---- the thrush has a tree of its own
const tops = [[3, 0], [15, 0], [0, 24], [60, 0]].map(([tx, tz]) => ({ x: tx, y: 4, z: tz }));
const chosen = new Set(Array.from({ length: 50 }, (_, k) => tops.indexOf(perch(tops, 0, 0, k / 50)!)));
must('it sings from a tree that is neither right beside you nor far away', [...chosen].sort().join() === '1,2', [...chosen].join());
must('and from none where there are no woods', perch([tops[3]], 0, 0, 0.5) === null);
must('it stays there as you walk about, and leaves when you are under it or gone', stays(tops[1], 0, 0) && !stays(tops[1], 14, 0) && !stays(tops[1], -40, 0));
const from = (d: number): number => reach({ x: 0, y: 0, z: 0 }, d, 0, 0);
between('its song from twice as far', from(20) / from(10), 0.49, 0.51);
between('and from the next tree', from(2), 0.4, 0.6);
between('it rests longer at noon than at dawn', rest(13, 0.5) / rest(6, 0.5), 2, 8);
must('it sings at dusk as it does at dawn', near(rest(19, 0.5), rest(6, 0.5)));

// ---- the animals: each calls from where it stands, and a ewe and her lamb answer each other
const VOICES = { sheep: { calls: 'sheep', loud: 0.8, answers: ['lamb'] }, lamb: { calls: 'lamb', loud: 0.5, answers: ['sheep'] } };
const at = (id: 'sheep' | 'lamb' | 'rabbit', ax: number): Caller => ({ id, x: ax, y: 0, z: 0, voice: id === 'rabbit' ? null : VOICES[id] });
const field = [at('rabbit', 1), at('sheep', 5), at('lamb', 9), at('sheep', 11), at('sheep', HEARD + 20)];
const ears = { x: 0, y: 0, z: 0 };
const heardOnes = new Set(Array.from({ length: 60 }, (_, k) => field.indexOf(whoCalls(field, ears, k / 60)!)));
must('only those with a voice who are near enough call', [...heardOnes].sort().join() === '1,2,3', [...heardOnes].join());
const tower: Caller = { id: 'chapel', x: 2, y: 4, z: 0, voice: { calls: 'bell', loud: 1, answers: [], rung: [[0.4, 1]] } };
must('a bell is silent until it is rung', whoCalls([tower], ears, 0.5) === null);
between('and is heard a long way off', tolls(tower, { x: 60, y: 0, z: 0 }), 0.05, 0.3);
must('nobody calls where nobody is', whoCalls([], ears, 0.5) === null && whoCalls([field[4]], ears, 0.5) === null);
must('the nearest ewe answers a lamb, and a lamb answers a ewe', whoAnswers(field, field[2]) === field[3] && whoAnswers(field, field[1]) === field[2]);
must('and nobody answers a rabbit', whoAnswers(field, field[0]) === null);
const loudAt = (d: number): number => carries(field[1] as Calling, { x: 5 + d, y: 0, z: 0 });
between('a call from twice as far', loudAt(20) / loudAt(10), 0.49, 0.51);
must('and it grows no louder right beside you', near(loudAt(0.3), loudAt(2)));
must('no call comes twice in a row', [2, 3, 4].every((many) => [0, 1].every((last) => [0, 0.5, 0.99].every((roll) => {
  const next = another(many, last, roll);
  return next !== last && next >= 0 && next < many;
}))));
between('seconds of quiet, at the least', quiet(0), 10, 60);

// ---- and in the valley itself
const state = fresh(0, 0, 0);
const flock = new World(new Land(firnmere), things(), new Gate({ sheep: 'world', lamb: 'world', duck: 'world', duckling: 'world' }), state).build();
const of = (id: string) => flock.beings.filter((b) => b.thing.id === id);
const [ewe] = of('sheep');
flock.step(0.1, [ewe.at[12], ewe.at[14]]);
const summer = { season: 1, ice: 0 };
const lambNow = callerOf(of('lamb').find((b) => b.awake)!);
must('a ewe of its own flock answers a lamb', Math.hypot(whoAnswers(flock.callers(summer), lambNow)!.x - lambNow.x, whoAnswers(flock.callers(summer), lambNow)!.z - lambNow.z) < 8);
must('no sheep is heard in winter', !flock.callers({ season: 3, ice: 0 }).some((c) => c.voice && c.voice.calls !== 'duck'));
const [family] = of('duck');
flock.step(0.1, [family.at[12], family.at[14]]);
const out = flock.callers(summer).filter((c) => c.id === 'duck');
must('of a pair of ducks one quacks', out.filter((c) => c.voice).length * 2 === out.length && out.length > 0, `${out.length}`);
must('her mother answers when you pet a duckling', whoAnswers(out, callerOf(of('duckling').find((b) => b.awake)!))?.id === 'duck');
const used: string[] = [];
flock.life.register('test', { used: ({ being }) => used.push(being.thing.id) });
flock.use(family);
flock.use(family, 'far');
must('the valley hears of it when you pet one, and not when you call it', used.join() === 'duck');
