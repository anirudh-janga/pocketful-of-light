import type { Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Paint } from '../core/shape.ts';
import { stand } from '../lib/matrix.ts';
import { curve } from '../lib/numbers.ts';
import { firnmere } from '../map/firnmere.ts';
import { along } from '../map/railway.ts';
import type { MapPlan } from '../map/types.ts';
import { roof } from './joinery.ts';
import { flowerBox } from './window-box.ts';
// The board on the platform with the map on it, under a small roof, as they stand at stations in the
// Alps. The map is painted on in squares, like the one that opens when you look at it, and it is
// worked out from the plan of the land, so it is always a true one.
const PLACES: readonly MapPlan[] = [firnmere];
/** One board for each stop: they differ in where the pin is. */
const BOARDS = PLACES.flatMap((plan) => [{ name: plan.name, at: plan.station }, ...plan.halts].map((stop) => ({ plan, stop })));
const ACROSS = 40; // squares from one side of the map to the other
const WIDE = 0.52; // 1.56 m
const MIDDLE = 0.57; // the middle of the map is as high as your eyes
const FACE = 0.018; // how far the map is in front of the middle of the posts
const WOOD: Paint = { color: '#7d4f36', kind: 'boards' };
const PALE: Paint = { color: '#a87850', kind: 'boards' };
const INKS = {
  grass: '#93c457', wood: '#5d9448', rock: '#b3a69a', snow: '#fffdf4', ice: '#c4e6ef', water: '#4aa3c7', lane: '#f0dfad', line: '#33292b',
} as const;
type Ink = keyof typeof INKS;

/** What is painted on each square, from the north-west corner, row by row. */
export function painted(map: MapPlan, across = ACROSS): Ink[] {
  const step = map.wide / across;
  const at = (k: number): number => (k + 0.5) * step - map.wide / 2;
  const land = Array.from({ length: across * across }, (_, k): Ink => {
    const [x, z] = [at(k % across), at(Math.floor(k / across))];
    if (map.lake(x, z) < 0) return 'water';
    if (map.ice(x, z) > 0.4) return 'ice';
    const y = map.terrain(x, z);
    return y > 54 ? 'snow' : y > 34 ? 'rock' : y > 15 ? 'wood' : 'grass';
  });
  const draw = (line: readonly (readonly [number, number])[], ink: Ink): void => {
    for (const [x, z] of line) {
      const [i, j] = [x, z].map((v) => Math.floor((v + map.wide / 2) / step));
      if (i >= 0 && j >= 0 && i < across && j < across) land[j * across + i] = ink;
    }
  };
  for (const s of map.streams) draw(curve(s.course, step / 4), 'water');
  for (const l of map.lanes) draw(curve(l.course, step / 4), 'lane');
  draw(curve(map.railway, step / 4, true), 'line');
  return land;
}

function map(s: Shaper, { plan, stop }: (typeof BOARDS)[number]): void {
  s.box([0, MIDDLE, FACE - 0.01], [WIDE, WIDE, 0.02], { color: INKS.grass });
  s.level(2, () => {
    const inks = painted(plan);
    const size = WIDE / ACROSS;
    const z = FACE + 0.0012;
    for (let j = 0; j < ACROSS; j++) {
      for (let i = 0; i < ACROSS;) { // squares of one colour that lie side by side are one piece
        const ink = inks[j * ACROSS + i];
        const from = i;
        while (i < ACROSS && inks[j * ACROSS + i] === ink) i++;
        if (ink === 'grass') continue;
        const [left, right] = [from, i].map((k) => k * size - WIDE / 2);
        const [top, low] = [j, j + 1].map((k) => MIDDLE + WIDE / 2 - k * size);
        s.face([[left, low, z], [right, low, z], [right, top, z], [left, top, z]], { color: INKS[ink] }, [(left + right) / 2, (low + top) / 2, z]);
      }
    }
    for (const at of [plan.station, ...plan.halts.map((h) => h.at)]) { // a white stud for every stop
      const [x, y] = at.map((v) => (v / plan.wide) * WIDE);
      s.ball([x, MIDDLE - y, FACE + 0.002], [0.011, 0.011, 0.006], { color: '#fbf8ee' }, 10, 6);
    }
    // and a red pin where you are
    const [x, y] = stop.at.map((v) => (v / plan.wide) * WIDE);
    s.tube([x, MIDDLE - y, FACE], [x, MIDDLE - y, FACE + 0.022], 0.004, 0.004, { color: '#8e8a84', kind: 'metal' }, 6);
    s.ball([x, MIDDLE - y, FACE + 0.026], [0.014, 0.014, 0.012], { color: '#d63b35' }, 10, 7);
  });
}

function frame(s: Shaper): void {
  const half = WIDE / 2;
  for (const m of [-1, 1]) {
    s.box([m * (half + 0.035), 0.445, 0], [0.05, 1, 0.05], WOOD); // the posts, from under the platform up into the roof
    s.level(2, () => s.box([0, MIDDLE + m * (half + 0.015), 0.008], [WIDE + 0.04, 0.034, 0.05], PALE));
    s.level(3, () => { // a brace under each end of the roof
      s.frame(stand(m * (half + 0.035), 0.86, 0.045, 0, 1, 0.8), () => s.box([0, 0, 0], [0.03, 0.13, 0.026], WOOD));
    });
  }
  s.box([0, MIDDLE, FACE - 0.03], [WIDE + 0.03, WIDE + 0.03, 0.022], WOOD);
  s.frame(stand(0, 0, 0, Math.PI / 2), () => // its ridge runs along the board
    roof(s, { wide: 0.1, long: WIDE + 0.12, eaves: 0.91, ridge: 0.96, side: 0.09, gable: 0.05, tiles: { color: '#a65f45', kind: 'shingle' }, wood: WOOD }));
  s.level(2, () => s.box([0, 0.17, 0], [WIDE + 0.04, 0.05, 0.026], PALE)); // what the flower box hangs on
  flowerBox(s, [0, MIDDLE - half - 0.1, 0.05], WIDE * 0.9, ['#d8433f', '#f5f0e2', '#ef7d92'], 0.037);
}

export const mapBoard: Thing<object> = {
  id: 'map-board', name: 'Map at the station', group: 'Railway', solid: 0.24, size: { wide: 1.9, high: 3 },
  looks: BOARDS.map(({ stop }) => stop.name),
  recipe(look, seed, level) {
    const s = new Shaper(seed, level);
    frame(s);
    map(s, BOARDS[look]);
    return { board: s.done() };
  },
  start: () => ({}),
  room: [[-WIDE / 2, MIDDLE - WIDE / 2, FACE - 0.005], [WIDE / 2, MIDDLE + WIDE / 2, 0.12]], // a lamp under the roof, to read it by at night
  use: {
    text: () => 'Look at the map', act: (state) => state, wish: 'map', near: 1.7, middle: [0, MIDDLE, 0], round: 0.34, over: 0.44, front: true,
  },
  joins: {
    railway(site) { // at the end of every platform, facing whoever gets off the train
      const { map: plan, railway } = site.land;
      for (const { name, at } of railway.stops) {
        const p = along(railway, at - 10.4);
        const [x, z] = [p.x + Math.cos(p.turn) * 2.02, p.z - Math.sin(p.turn) * 2.02];
        const look = BOARDS.findIndex((b) => b.plan === plan && b.stop.name === name);
        site.take(x, z, 0.4);
        site.put({ x, z, y: p.y - 0.06, turn: p.turn - Math.PI * 0.42, look: Math.max(0, look), seed: 1 });
      }
    },
  },
};
