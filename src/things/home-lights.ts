import type { Rooms } from '../core/thing.ts';
import { lampsAt } from '../core/evening.ts';
import { clamp } from '../lib/numbers.ts';
// When the lamps in a home are lit. Whoever lives there comes in to cook, sits in the parlour, goes up to bed, and
// lights the stove again before it is day. Each home keeps its own hours, the same every evening.
export const ROOM = { kitchen: 0, parlour: 1, bedroom: 2, loft: 3 } as const;

const GOLDEN = 0.618034; // turns that never come near to each other: no two homes are lit in the same minute
/** A number from 0 to 1 for a home, far from those of its neighbours. `k` gives it several. */
const own = (index: number, k: number): number => (index * GOLDEN + 0.17 + k * 0.37) % 1;
/** Somebody in every eleventh home reads until morning. */
const awake = (index: number): boolean => index % 11 === 7;
const spare = (index: number): boolean => index % 3 === 1; // nobody sleeps in the loft

/** How dark the evening has grown, from the first lamp to the last. */
const dusk = (hour: number, season: number): number => clamp((lampsAt(hour, season) - 0.35) / 1.7);

export function homeLights(index: number, hour: number, season: number): Rooms {
  const dark = dusk(hour, season);
  if (dark === 0) return [0, 0, 0, 0];
  const of = (k: number): number => own(index, k);
  if (hour > 3 && hour < 12) { // up before the sun: only those who are cooking
    return [Number(hour > 4.7 + of(0) * 1.4), 0, Number(awake(index) && hour < 5.5), 0];
  }
  const late = hour < 12 ? hour + 24 : hour;
  const first = of(0) * 0.7;
  const after = (part: number): number => first + (1 - first) * part;
  const between = (from: number, bed: number): number => Number(dark > from && late < bed);
  return [
    between(first, 22.2 + of(1) * 1.6),
    between(after(0.2 + of(1) * 0.5), 22.6 + of(2) * 1.6),
    between(after(0.5 + of(2) * 0.45), awake(index) ? Infinity : 23 + of(0) * 1.7),
    spare(index) ? 0 : between(after(0.4 + of(3) * 0.5), 22.3 + of(3) * 1.6),
  ];
}
