import { Gate } from '../src/core/registry.ts';
import type { Rooms } from '../src/core/thing.ts';
import { turnedUp } from '../src/draw/crowd.ts';
import { firnmere } from '../src/map/firnmere.ts';
import { Land } from '../src/map/land.ts';
import { farmhouse } from '../src/things/farmhouse.ts';
import { ROOM, homeLights, stove } from '../src/things/home-lights.ts';
import { things } from '../src/things/index.ts';
import { HOURS } from '../src/world/turning.ts';
import { fresh } from '../src/world/state.ts';
import { World } from '../src/world/world.ts';
import { between, must } from './say.ts';
// Evening comes home: windows are lit one home after the other, and go dark again when their people go to bed.
const world = new World(new Land(firnmere), things(), new Gate({ farmhouse: 'world' }), fresh(0, 0, 0)).build();
const homes = world.beings.map((b) => b.placement.index);
must('each home knows which one it is', new Set(homes).size === homes.length && homes.length > 10, homes.join());
const lit = (rooms: Rooms): boolean => rooms.some((v) => v > 0);
const many = (hour: number, season: number): number => homes.filter((h) => lit(homeLights(h, hour, season))).length;
const MINUTE = 1 / 60;

for (const season of [0, 1, 2, 3]) {
  const when = `in season ${season}`;
  must(`no lamp burns by day ${when}`, many(12, season) === 0 && many(9.2, season) === 0);
  const first = homes.map((h) => {
    let hour = 13;
    while (!lit(homeLights(h, hour, season)) && hour < 24) hour += MINUTE / 4;
    return hour;
  }).sort((a, b) => a - b);
  between(`the first home and the last are lit this many hours apart ${when}`, first.at(-1)! - first[0], 0.5, 4);
  must(`every home is lit before eleven ${when}`, first.at(-1)! < 23, `${first.at(-1)}`);
  const gaps = first.slice(1).map((v, k) => (v - first[k]) * 60);
  between(`no two are lit within the same minute ${when}`, Math.min(...gaps), 1, 60);
  between(`homes still lit late at night ${when}`, many(2, season), 1, 2);
  must(`and the same ones until morning ${when}`, many(3.5, season) === many(2, season) && many(0.99, season) >= many(2, season));
  // a lamp is not lit twice in an evening
  for (const h of homes) {
    for (const [name, room] of Object.entries(ROOM)) {
      let [turns, was] = [0, 0];
      for (let t = 12; t < 27; t += MINUTE) {
        const now = homeLights(h, t % 24, season)[room];
        turns += Number(now !== was);
        was = now;
      }
      must(`home ${h}: the ${name} is lit once an evening ${when}`, turns <= 2, `${turns}`);
    }
  }
}
between('at sunset in summer, only the first are lit', many(HOURS[3], 1) / homes.length, 0.05, 0.6);
between('at night, most homes are still up', many(HOURS[4], 1) / homes.length, 0.5, 1);
between('before dawn in winter, stoves are being lit', many(HOURS[0], 3) / homes.length, 0.3, 0.95);
must('each home keeps the same hours every evening', homes.every((h) => `${homeLights(h, 20, 1)}` === `${homeLights(h, 20, 1)}`));

// nothing is switched on in a single picture
let lamp: Rooms = [0, 0, 0, 0];
let steps = 0;
for (; lamp[0] < 1; steps++) {
  const next = turnedUp(lamp, [1, 0, 1, 0], 1 / 60);
  must('a lamp is turned up little by little', next[0] - lamp[0] < 0.02 && next[1] === 0);
  lamp = next;
}
between('pictures it takes at 60 a second', steps, 60, 120);
must('and turned down again', turnedUp(lamp, [0, 0, 0, 0], 1 / 60)[0] < 1);

// ---- and the stove
for (const seed of [1, 2, 7]) { // the lid is the highest part of a home
  const { position } = farmhouse.recipe(0, seed, 4).house.solid!;
  const spots = Array.from({ length: position.length / 3 }, (_, k) => [...position.slice(k * 3, k * 3 + 3)]);
  const top = Math.max(...spots.map((p) => p[1]));
  const lid = spots.filter((p) => p[1] > top - 0.01);
  const [x, y, z] = farmhouse.hearth!.at(seed);
  for (const [name, at, i] of [['across', x, 0], ['along', z, 2]] as const) {
    const ends = lid.map((p) => p[i]);
    between(`home ${seed}: smoke comes from the middle of its chimney, ${name}`, at - (Math.min(...ends) + Math.max(...ends)) / 2, -0.02, 0.02);
  }
  between(`home ${seed}: and from just under the lid`, top - y, 0, 0.1);
}
const smoking = (hour: number, season: number): number => homes.filter((h) => stove(h, hour, season) > 0.2).length / homes.length;
between('at supper, every chimney smokes', smoking(18.9, 1), 0.9, 1);
between('on a summer morning, a few still do', smoking(HOURS[1], 1), 0.1, 0.5);
must('on a summer afternoon none does, and in winter all do', smoking(15, 1) === 0 && smoking(15, 3) === 1);
must('nobody keeps a fire at night', [0, 1, 2, 3].every((s) => smoking(2, s) === 0));
for (const h of homes) {
  for (let t = 0; t < 24; t += MINUTE) {
    must('a fire burns up and down little by little', Math.abs(stove(h, t, 1) - stove(h, (t + MINUTE) % 24, 1)) < 0.12);
  }
}
