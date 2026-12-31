import type { Hooks } from '../core/lifecycle.ts';
import { TAU, clamp } from '../lib/numbers.ts';
import { GOLDEN } from './petals.ts';
// How wild flowers are planted: in drifts, as they seed themselves, thick in the middle and
// thinning out to a few strays, wherever the ground suits them.

/** What a flower can ask about a spot. All but `slope` and `shade` are distances, in units. */
export interface Spot { y: number; slope: number; water: number; lane: number; home: number; rail: number; shade: number }
export interface Drift {
  /** how many drifts there are in the valley, how many bunches in each, and how far one reaches, in units */
  drifts: number; bunches: number; reach: number;
  /** how far the middle of a drift keeps from trees and all else, in units */
  clear?: number;
  /** how glad the flower is of a spot, 0 to 1 */
  likes(spot: Spot): number;
}
const APART = 0.3;
const TRIES = 240; // for each drift: what grows on few spots needs many

/** Plants one kind. `look` is the bunch to put down, and `rise` how far its own middle is above the ground. */
export const sow = ({ drifts, bunches, reach, likes, clear = 0 }: Drift, look: number, rise = 0): Hooks => ({
  plants(site) {
    const { land } = site;
    const glad = (x: number, z: number): number => {
      const y = land.at(x, z);
      const slope = land.slope(x, z);
      if (y > 42 || slope > 0.6 || !land.inside(x, z) || land.toFloor(x, z) < 0.6) return 0;
      const gap = (list: Float32Array): number => land.gap(list, x, z);
      return clamp(likes({
        y, slope, water: gap(land.toWater), lane: gap(land.toLane), home: gap(land.toHome), rail: gap(land.toRail), shade: gap(land.shade),
      }));
    };
    // what is wide stands on the lowest ground under it, or a slope would show beneath
    const foot = (x: number, z: number): number => (rise
      ? Math.min(...[[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]].map(([u, w]) => land.at(x + u, z + w))) : land.at(x, z));
    const d = site.dice('drifts');
    for (let tries = drifts * TRIES, left = drifts; tries > 0 && left > 0; tries--) {
      const [cx, cz, luck] = [d.between(-150, 150), d.between(-150, 150), d.next()];
      if (luck >= glad(cx, cz) || (clear && !site.free(cx, cz, clear))) continue;
      left--;
      const each = site.dice(`drift ${left}`);
      const [long, way, room] = [each.between(1, 1.5), each.next() * TAU, reach * each.between(0.75, 1.2)]; // longer one way than the other
      for (let k = 0; k < bunches; k++) {
        const [a, out] = [k * GOLDEN + each.between(-0.5, 0.5), room * ((k + 0.5) / bunches) ** 0.75 * each.between(0.85, 1.15)];
        const [turn, size] = [each.next() * TAU, each.between(0.95, 1.22)];
        const [u, w] = [Math.sin(a) * out * long, Math.cos(a) * out];
        const [x, z] = [cx + u * Math.cos(way) + w * Math.sin(way), cz - u * Math.sin(way) + w * Math.cos(way)];
        if (glad(x, z) < 0.15 || !site.free(x, z, APART)) continue;
        site.take(x, z, APART);
        if (!site.mown(x, z)) site.put({ x, z, y: foot(x, z) + rise * size, turn, size, look, seed: (k % 3) + 1 });
      }
    }
  },
});
