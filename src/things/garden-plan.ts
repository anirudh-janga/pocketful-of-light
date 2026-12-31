import type { Mat4 } from '../lib/matrix.ts';
import { stand, times } from '../lib/matrix.ts';
import { BED } from './garden.ts';
// Which crop goes in which bed. As a gardener would: what grows tall stands in the two beds to the north, where
// it keeps the sun off nobody. No two gardens of the valley are planted alike.
const [CABBAGES, SALAD, BEANS, SUNFLOWERS, STRAWBERRIES, PUMPKINS] = [0, 1, 2, 3, 4, 5] as const;
const TALL = [BEANS, SUNFLOWERS] as const;

const pairs = (list: readonly number[]): [number, number][] => list.flatMap((a) => list.filter((b) => b !== a).map((b): [number, number] => [a, b]));
/** Every way to plant four beds: the two to the north, from west to east, and then the two to the south. */
export const PLANS: readonly (readonly number[])[] = pairs([...TALL, CABBAGES, PUMPKINS])
  .filter((north) => north.some((c) => (TALL as readonly number[]).includes(c)))
  .flatMap((north) => pairs([CABBAGES, SALAD, STRAWBERRIES, PUMPKINS].filter((c) => !north.includes(c))).map((south) => [...north, ...south]));
const STRIDE = 17; // shares nothing with how many plans there are, so all are used before one comes again

export interface Planted { look: number; seed: number; at: Mat4 }
/** What stands in the four beds of garden number `k`, which stands at `at` and is turned by `turn`. */
export function plantedIn(k: number, at: Mat4, turn: number): Planted[] {
  const plan = PLANS[(k * STRIDE) % PLANS.length];
  const beds = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => {
    const spot = stand(x * BED.at, BED.soil, z * BED.at);
    const m = times(at, spot);
    return { spot, east: m[12] - at[12], south: m[14] - at[14] };
  }).sort((a, b) => a.south - b.south);
  const order = [beds.slice(0, 2), beds.slice(2)].flatMap((two) => two.sort((a, b) => a.east - b.east));
  return order.map(({ spot }, i) => {
    // sunflowers look east; everything else is turned any way that fits its square bed
    const quarter = plan[i] === SUNFLOWERS ? Math.round((Math.PI / 2 - turn) / (Math.PI / 2)) : (k + i * 3) % 4;
    return { look: plan[i], seed: ((k + i) % 2) + 1, at: times(times(at, spot), stand(0, 0, 0, (quarter * Math.PI) / 2)) };
  });
}
