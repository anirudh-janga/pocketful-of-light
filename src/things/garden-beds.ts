import type { Thing, Year } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Dice } from '../lib/dice.ts';
import type { V3 } from '../lib/matrix.ts';
import { mix, smooth } from '../lib/numbers.ts';
import { cabbage, salad, straw, strawberry } from './garden-low.ts';
import { plantedIn } from './garden-plan.ts';
import { FEET, SOWN, bean, pumpkin, ridge, sunflower } from './garden-tall.ts';
import { BED, garden } from './garden.ts';
import type { Plant } from './petals.ts';
// What grows in a garden, one bed at a time: vegetables in rows, with flowers among them, as farmers' wives in
// the Alps have always done. Every plant is plump and larger than life, and bends from its own root.
const ROOM = BED.half - 0.03;

interface Crop {
  name: string;
  /** how large it has grown by the middle of each season, from spring to winter */
  grown: readonly [number, number, number, number];
  /** where its plants stand, and how each is drawn */
  spots(d: Dice): readonly V3[];
  draw(p: Plant): void;
  /** whatever else there is, that belongs to no one plant */
  round?(s: Shaper): void;
}

/** Rows of so many, each plant nudged a little out of line. */
const rows = (d: Dice, across: number, along: number, stagger = 0): V3[] => Array.from({ length: across * along }, (_, k): V3 => {
  const [i, j] = [k % across, Math.floor(k / across)];
  const x = mix(-ROOM, ROOM, (i + 0.5 + (j % 2 ? stagger : -stagger)) / across);
  return [x + d.between(-0.012, 0.012), 0, mix(-ROOM, ROOM, (j + 0.5) / along) + d.between(-0.012, 0.012)];
});

const grid = (across: number, along: number, stagger = 0) => (d: Dice): V3[] => rows(d, across, along, stagger);
export const CROPS: readonly Crop[] = [
  { name: 'Cabbages', grown: [0.45, 1, 1, 0], spots: grid(3, 3, 0.08), draw: cabbage },
  { name: 'Lettuce and marigolds', grown: [0.6, 1, 0.9, 0], spots: grid(5, 5), draw: salad },
  { name: 'Runner beans', grown: [0, 1, 1, 0], spots: () => FEET, draw: bean, round: ridge },
  { name: 'Sunflowers', grown: [0, 1, 1, 0], spots: () => SOWN, draw: sunflower },
  { name: 'Strawberries', grown: [0.8, 1, 0.85, 0], spots: grid(3, 4, 0.12), draw: strawberry, round: straw },
  { name: 'Pumpkins', grown: [0, 0.8, 1, 0], spots: () => [[-0.13, 0, 0.1], [0.17, 0, 0.18], [0.09, 0, -0.17]], draw: pumpkin },
];

/** How large it has grown: it goes slowly from the size of one season to that of the next. */
export function grownBy({ season }: Year, sizes: Crop['grown']): number {
  const now = Math.floor(season);
  return mix(sizes[now % 4], sizes[(now + 1) % 4], smooth(0.15, 0.85, season - now));
}

export const gardenBed: Thing = {
  id: 'garden-bed', name: 'Garden bed', group: 'Round the houses', size: { long: 1.9, wide: 1.9 }, variants: 2,
  looks: CROPS.map((c) => c.name),
  acts: [['', 'In the breeze'], ['walk', 'Somebody walks through']],
  about: (look, year) => grownBy(year, CROPS[look].grown),
  recipe(look, seed, level) {
    const s = new Shaper(seed, level);
    const crop = CROPS[look % CROPS.length];
    crop.round?.(s);
    crop.spots(s.dice('spots')).forEach((at, k) => {
      const d = s.dice(`plant ${k}`);
      s.growFrom(at, () => crop.draw({ s, d, at, tall: 0, k, lone: false }));
    });
    return { bed: s.done() };
  },
  joins: {
    town(site) { // wherever there is a garden
      for (const { at, index } of site.placed.filter((p) => p.thing === garden.id)) {
        const turn = Math.atan2(at[8], at[10]);
        for (const bed of plantedIn(index, at, turn)) site.put({ x: bed.at[12], z: bed.at[14], ...bed });
      }
    },
  },
};
