import type { Thing } from '../core/thing.ts';
import { dice } from '../lib/dice.ts';
import type { Dice } from '../lib/dice.ts';
import { Shaper } from '../core/shape.ts';
import type { Paint } from '../core/shape.ts';
import { mix } from '../lib/numbers.ts';
import { door, roof, tint, window } from './joinery.ts';
import { ROOM, homeLights, stove } from './home-lights.ts';
import { flowerBox } from './window-box.ts';
import type { WindowLook } from './joinery.ts';
// An Alpine farmhouse: a stone ground floor for the cold, timber above it for the
// people, and a wide roof that keeps the snow off the balcony.
const LOOKS = [
  { name: 'Green shutters', wall: '#efe5d0', wood: '#8a5a38', roof: '#8d6f5b', shutter: '#4f7d5c', flowers: ['#d8433f', '#ef7d92'] },
  { name: 'Red shutters', wall: '#f3ead9', wood: '#6f4a33', roof: '#77706c', shutter: '#a63d35', flowers: ['#f5f0e2', '#f2b632'] },
  { name: 'Blue shutters', wall: '#e9e2d6', wood: '#9c6b43', roof: '#9a7258', shutter: '#4a6f94', flowers: ['#ef7d92', '#f7e6ef'] },
  { name: 'All timber', wall: '#a6764c', wood: '#7c5236', roof: '#6f6a69', shutter: '#d9b25c', flowers: ['#d8433f', '#f5f0e2'] },
] as const;

const [WIDE, EAVES] = [3, 1.72];
const BESIDE = 0.5; // the chimney, from the ridge
/** What differs from one home to the next, and has to be known from outside. */
const built = (pick: Dice): { long: number; ridge: number; chimneyAt: number } => (
  { long: pick.between(3, 3.3), ridge: EAVES + WIDE * 0.36, chimneyAt: pick.chance(0.5) ? 0.7 : -0.7 });
const YARD = 5.5; // units from the middle of the house to where its lawn ends

export const farmhouse: Thing = {
  id: 'farmhouse', name: 'Farmhouse', group: 'Homes and buildings', place: 'Firnmere', looks: LOOKS.map((l) => l.name), variants: 2, solid: 2.2,
  size: { wide: 11.7, long: 12, high: 9 }, lights: homeLights,
  hearth: {
    at: (seed) => {
      const { chimneyAt, ridge } = built(dice(seed).part('choices'));
      return [BESIDE, ridge + 0.46, chimneyAt]; // from under the lid
    },
    burns: stove,
  },
  recipe(look, seed, level) {
    const c = LOOKS[look % LOOKS.length];
    const s = new Shaper(seed, level);
    const pick = s.dice('choices');
    const { long, ridge, chimneyAt } = built(pick);
    const [wide, floor, eaves] = [WIDE, 0.92, EAVES];
    const wood: Paint = { color: c.wood, kind: 'boards' };
    const wall: Paint = { color: c.wall, kind: look === 3 ? 'boards' : 'plaster' };
    const stone: Paint = { color: '#b3aa9b', kind: 'stone' };
    const front = long / 2;

    s.box([0, 0, 0], [wide + 0.1, 0.5, long + 0.1], stone); // the footing goes into the ground
    s.box([0, 0.25 + (floor - 0.25) / 2, 0], [wide, floor - 0.25, long], wall);
    s.box([0, (floor + eaves) / 2, 0], [wide + 0.06, eaves - floor, long + 0.06], wood);
    const h = wide / 2 + 0.03;
    s.slab([[-h, eaves], [h, eaves], [0, ridge - 0.01]], -front - 0.03, front + 0.03, wood);
    roof(s, { wide, long, eaves, ridge, side: 0.42, gable: 0.45, tiles: { color: c.roof, kind: 'shingle' }, wood });
    chimney(s, chimneyAt, ridge);

    const frame: Paint = { color: '#f4eedf' };
    const shutters: Paint = { color: c.shutter, kind: 'boards' };
    const dressed: WindowLook = { frame, shutters, flowers: c.flowers };
    const plain: WindowLook = { frame, shutters };
    const doorAt = pick.chance(0.5) ? 0.62 : -0.62;
    const face = front + 0.01;
    door(s, [doorAt, 0.24, face], 0.33, 0.62, { color: tint(c.shutter, -0.12), kind: 'boards' }, wood, ROOM.kitchen);
    window(s, [-doorAt, 0.6, face], 0.3, 0.34, { ...dressed, room: ROOM.kitchen });
    window(s, [doorAt > 0 ? 1.12 : -1.12, 0.6, face], 0.24, 0.3, { ...plain, room: ROOM.kitchen });
    for (const x of [-0.8, 0, 0.8]) window(s, [x, 1.33, front + 0.04], 0.28, 0.36, { ...plain, room: ROOM.bedroom });
    window(s, [0, 2.02, front + 0.04], 0.24, 0.26, { ...plain, room: ROOM.loft });
    for (const [turn, reach, low, high] of [ // the kitchen and the bedroom have a corner each
      [1, wide / 2, ROOM.kitchen, ROOM.bedroom], [2, front, ROOM.parlour, ROOM.loft], [3, wide / 2, ROOM.parlour, ROOM.loft]] as const) {
      s.frame(quarter(turn), () => {
        for (const x of [-0.85, 0.05, 0.9]) window(s, [x, 0.6, reach + 0.01], 0.25, 0.3, { ...plain, room: low });
        for (const x of [-0.6, 0.6]) window(s, [x, 1.33, reach + 0.04], 0.25, 0.32, { ...plain, room: high });
      });
    }
    balcony(s, front, floor, wide, wood, c.flowers);
    beams(s, front, eaves, floor, wide, wood);
    woodpile(s, wide / 2 + 0.2, pick.between(-0.5, 0.3));
    moss(s, wide, long);
    return { house: s.done() };
  },
  joins: {
    town(site) {
      site.plots(1.95).forEach((p, i) => {
        const y = site.land.level(p.x, p.z, 2.05) - 0.02;
        site.mow(p.x, p.z, YARD);
        site.put({ x: p.x, z: p.z, turn: p.turn, y, look: i % LOOKS.length, seed: (i % 2) + 1, index: i });
      });
    },
  },
};

const quarter = (k: number): readonly number[] => {
  const [c, n] = [[1, 0], [0, 1], [-1, 0], [0, -1]][k];
  return [c, 0, -n, 0, 0, 1, 0, 0, n, 0, c, 0, 0, 0, 0, 1];
};

function chimney(s: Shaper, z: number, ridge: number): void {
  const stone: Paint = { color: '#a59b8d', kind: 'stone' };
  s.box([BESIDE, ridge - 0.05, z], [0.28, 0.75, 0.34], stone);
  s.level(2, () => s.box([BESIDE, ridge + 0.35, z], [0.36, 0.06, 0.42], { color: '#8f877c', kind: 'rock' }));
  s.level(3, () => {
    for (const m of [-1, 1]) s.box([BESIDE + m * 0.1, ridge + 0.428, z], [0.05, 0.1, 0.05], stone);
    s.box([BESIDE, ridge + 0.494, z], [0.4, 0.035, 0.4], { color: '#7f7a75', kind: 'rock' });
  });
}

function balcony(s: Shaper, front: number, floor: number, wide: number, wood: Paint, flowers: readonly string[]): void {
  const [y, out] = [floor + 0.03, front + 0.36];
  const span = wide * 0.94;
  s.level(2, () => {
    s.box([0, y, front + 0.18], [span, 0.05, 0.38], wood);
    s.box([0, y + 0.33, out], [span, 0.045, 0.05], wood);
    s.box([0, y + 0.1, out], [span, 0.03, 0.035], wood);
    for (const x of [-0.5, -0.17, 0.17, 0.5]) s.box([x * span, y + 0.17, out], [0.045, 0.34, 0.05], wood);
    for (const x of [-0.45, 0, 0.45]) s.box([x * span, y - 0.1, front + 0.14], [0.05, 0.16, 0.24], wood);
  });
  const light: Paint = { ...wood, color: tint(wood.color, 0.14) };
  s.level(3, () => { // cut balusters
    const n = 32;
    for (let k = 0; k <= n; k++) {
      const x = mix(-span / 2 + 0.05, span / 2 - 0.05, k / n);
      s.box([x, y + 0.21, out], [0.05, 0.2, 0.016], light);
      s.level(4, () => s.ball([x, y + 0.22, out + 0.008], [0.012, 0.018, 0.004], { color: tint(wood.color, -0.45) }, 8, 4));
    }
  });
  for (const x of [-0.33, 0, 0.33]) flowerBox(s, [x * span, y + 0.31, out + 0.063], span * 0.28, flowers);
}

function beams(s: Shaper, front: number, eaves: number, floor: number, wide: number, wood: Paint): void {
  const dark: Paint = { ...wood, color: tint(wood.color, -0.2) };
  s.level(2, () => {
    for (const z of [front, -front]) {
      s.box([0, eaves, z], [wide + 0.12, 0.07, 0.12], dark);
      for (const m of [-1, 1]) s.box([m * (wide / 2 + 0.01), (floor + eaves) / 2, z], [0.1, eaves - floor, 0.1], dark);
    }
  });
  s.level(3, () => { // log ends where the walls cross
    for (const z of [front, -front]) {
      for (const m of [-1, 1]) {
        for (let k = 0; k < 6; k++) {
          const y = floor + 0.08 + k * 0.125;
          s.box([m * (wide / 2 + 0.1), y, z], [0.12, 0.085, 0.085], wood);
          s.box([m * (wide / 2), y + 0.06, z + Math.sign(z) * 0.09], [0.085, 0.085, 0.12], wood);
        }
      }
    }
  });
}

function woodpile(s: Shaper, x: number, z: number): void {
  const roll = s.dice('woodpile');
  s.level(2, () => s.box([x, 0.2, z], [0.2, 0.46, 1.1], { color: '#8d6a48', kind: 'boards' }));
  s.level(3, () => {
    for (let j = 0; j < 6; j++) {
      for (let k = 0; k < 14; k++) {
        const [y, at] = [0.06 + j * 0.07, z - 0.52 + (k + (j % 2) * 0.5) * 0.077];
        const r = roll.between(0.03, 0.042);
        s.tube([x - 0.08, y, at], [x + 0.125, y, at], r, r, { color: roll.pick(['#c79a68', '#b98a58', '#d3ab7c']) }, 7);
      }
    }
    s.box([x + 0.02, 0.46, z], [0.34, 0.03, 1.24], { color: '#7f6a55', kind: 'boards' });
  });
}

function moss(s: Shaper, wide: number, long: number): void {
  const roll = s.dice('moss');
  s.level(4, () => {
    for (let k = 0; k < 60; k++) {
      const side = roll.chance(0.5) ? 1 : -1;
      const z = roll.between(-long / 2, long / 2);
      s.ball([side * (wide / 2 + 0.05), roll.between(0.02, 0.24), z], [0.012, roll.between(0.015, 0.03), roll.between(0.02, 0.05)],
        { color: roll.pick(['#6f8a4a', '#87a05a', '#5d7a45']) }, 6, 4, 0.1);
    }
  });
}
