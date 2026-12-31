import { Atlas, facing } from '../src/atlas/atlas.ts';
import { chartOf, toDot, toLand, WIDE } from '../src/atlas/chart.ts';
import { INK, inksOf } from '../src/atlas/inks.ts';
import { ARROWS, STAMPS, widthOf } from '../src/atlas/stamps.ts';
import { Gate } from '../src/core/registry.ts';
import { firnmere } from '../src/map/firnmere.ts';
import { Land } from '../src/map/land.ts';
import { things } from '../src/things/index.ts';
import { ADMITTED } from '../src/world/admitted.ts';
import { fresh } from '../src/world/state.ts';
import { World } from '../src/world/world.ts';
import { between, must } from './say.ts';
// The map shows things where they are.
must('both edges and the middle of the land are where they should be', [-180, 0, 180].map((v) => toDot(v, 360)).join() === `0,${(WIDE - 1) / 2},${WIDE - 1}`);
must('there and back is the same spot', [-180, -77.7, 0, 12.3, 180].every((v) => Math.abs(toLand(toDot(v, 360), 360) - v) < 1e-9));

const land = new Land(firnmere);
const chart = chartOf(land);
let [wrong, wet] = [0, 0];
for (let j = 0; j < WIDE; j++) {
  for (let i = 0; i < WIDE; i++) {
    const deep = firnmere.lake(toLand(i, firnmere.wide), toLand(j, firnmere.wide)) < -2;
    const blue = chart.at(i, j) === INK.water || chart.at(i, j) === INK.deep;
    wet += Number(deep);
    wrong += Number(deep && !blue);
  }
}
must('the lake is blue all over', wet > 300 && wrong === 0, `${wrong} of ${wet}`);

const state = fresh(0, 0, 0);
const world = new World(land, things(), new Gate(ADMITTED), state).build();
const atlas = new Atlas(world);
/** The dots that differ between two pictures: how far their middle is from a spot, and how many they are. */
const marked = (at: readonly [number, number]): { far: number; many: number } => {
  const [a, b] = [atlas.now(true).dots, atlas.now(false).dots];
  const [xs, ys]: [number[], number[]] = [[], []];
  a.forEach((ink, k) => {
    if (ink === b[k]) return;
    xs.push(k % WIDE);
    ys.push(Math.floor(k / WIDE));
  });
  const middle = (list: number[]): number => (Math.min(...list) + Math.max(...list)) / 2;
  return { far: Math.max(Math.abs(middle(xs) - at[0]), Math.abs(middle(ys) - at[1])), many: xs.length };
};
for (const { name, at: [x, z] } of firnmere.views) {
  Object.assign(state.you, { x, z, turn: 0 });
  const { far, many } = marked([toDot(x, firnmere.wide), toDot(z, firnmere.wide)]);
  must(`${name}: your mark is where you stand, to a dot`, far <= 1 && many > 15, `${far}, ${many}`);
}
const quarter = Math.PI / 2;
must('it points where you look: north, west, south and east', [0, quarter, 2 * quarter, -quarter].map(facing).join() === '0,6,4,2');
must('and in between', facing(-quarter / 2) === 1 && facing(quarter / 2) === 7 && facing(20 * quarter) === 0);
const rows = (k: number): readonly string[] => ARROWS[k].rows;
must('the arrows point up, right, down and left', rows(0)[0] === '...k...' && rows(2).map((r) => r[6]).join('') === '...k...'
  && rows(4)[6] === '...k...' && rows(6).map((r) => r[0]).join('') === '...k...');
must('and to the four corners', rows(1)[0][6] === 'k' && rows(3)[6][6] === 'k' && rows(5)[6][0] === 'k' && rows(7)[0][0] === 'k');

state.you.aboard = true;
for (const time of [5, 60, 200]) { // on the train you are where your carriage is, and look out of its window
  state.time = time;
  world.step(0.01, [0, 0]);
  const coach = world.beings.filter((b) => b.thing.id === 'coach')[1].at;
  state.you.turn = 0;
  const { x, z, turn } = atlas.you();
  between(`on the train after ${time} s, how far your mark is from your seat`, Math.hypot(x - coach[12], z - coach[14]), 0, 1e-9);
  must('and you look along the carriage', Math.abs(Math.sin(turn) - coach[8]) < 0.05 && Math.abs(Math.cos(turn) - coach[10]) < 0.05);
}
state.you.aboard = false;

const cows = (): number => atlas.now(false).dots.reduce((n, ink) => n + Number(ink === INK.cow), 0);
const grazing = cows();
state.season = 3;
must('the cattle are out in summer, and not in winter', grazing > 20 && cows() === 0, `${grazing}`);
must('every season has all its inks', [0, 1, 2, 3].every((s) => [true, false].every((ice) => {
  const list = inksOf(s, ice);
  return list.length === Object.keys(INK).length && list.every((ink) => /^#[0-9a-f]{6}$/.test(ink));
})));
must('every stamp is a full square of dots', Object.values(STAMPS).every((s) => s.rows.every((r) => r.length === s.rows[0].length)));
for (const [name, [x, z]] of [[firnmere.name, firnmere.names.lake], ['Glacier', firnmere.names.ice]] as const) {
  const half = widthOf(name) / 2 + 1;
  must(`${name} is written on the map and not over its edge`, toDot(x, 360) - half >= 0 && toDot(x, 360) + half < WIDE && toDot(z, 360) > 5);
}
