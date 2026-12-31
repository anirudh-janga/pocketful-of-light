import { apply } from '../lib/matrix.ts';
import type { Mat4 } from '../lib/matrix.ts';
import { TAU } from '../lib/numbers.ts';
import type { Site } from '../world/site.ts';
import { farmhouse } from './farmhouse.ts';
// Finds the ground for a garden: beside or behind a home, as level with it as can be, off the lane.
export interface Home { at: Mat4; turn: number }
export interface GardenPlot { x: number; z: number; y: number; turn: number }

export const homesOf = (site: Site): Home[] =>
  site.placed.filter((p) => p.thing === farmhouse.id).map(({ at }) => ({ at, turn: Math.atan2(at[8], at[10]) }));

/** Clear of the eaves and of the way round the house. */
const OFF = 3.35;
/** Where its middle could be from the middle of the house, and how far it is turned from it: its gate
 * faces the lane from beside the house, and the side from behind it. */
const SPOTS = [1, -1].flatMap((side) => [0.6, 0, -0.6, -1.2].map((z): [number, number, number] => [side * OFF, z, 0]))
  .concat([1, -1].flatMap((side) => [0, 0.8, -0.8].map((x): [number, number, number] => [x, -OFF - 0.2, (side * Math.PI) / 2])));
const BEHIND = 0.12; // it is nicer seen from the lane: behind only if the ground there is this much more level
const MOST = 0.6; // no higher or lower than this, or it would need walls to hold it

/** `half` is how far the garden reaches from its middle. */
export function gardenBeside(site: Site, home: Home, half: number): GardenPlot | null {
  const { land } = site;
  const others = homesOf(site).filter(({ at }) => at !== home.at);
  /** How far the ground is from level there, at the most, or Infinity where something is in the way. */
  const rough = ({ x, z, y, turn }: GardenPlot): number => {
    // the ground under every other home stays as it is
    if (others.some(({ at }) => Math.hypot(at[12] - x, at[14] - z) < half * 1.45 + 3.3)) return Infinity;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    let most = 0;
    for (let i = -1; i <= 1; i += 0.5) {
      for (let j = -1; j <= 1; j += 0.5) {
        const [u, v] = [x + (c * i + s * j) * half, z + (c * j - s * i) * half];
        const clear = land.gap(land.toWater, u, v) > 1.2 && land.gap(land.toRail, u, v) > 2.6 && land.gap(land.toLane, u, v) > 1;
        if (!clear || !site.free(u, v, 0.15)) return Infinity;
        most = Math.max(most, Math.abs(land.at(u, v) - y));
      }
    }
    return most;
  };
  const best = (plots: readonly { plot: GardenPlot; extra: number }[]): GardenPlot | null => {
    const [first] = plots.map(({ plot, extra }) => ({ plot, steep: rough(plot), extra }))
      .filter(({ steep }) => steep < MOST).sort((a, b) => a.steep + a.extra - b.steep - b.extra);
    return first?.plot ?? null;
  };
  const beside = SPOTS.map(([ax, az, turned]) => {
    const [x, , z] = apply(home.at, [ax, 0, az]);
    // level with the house, whose ground is not to move
    return { plot: { x, z, y: home.at[13] + 0.02, turn: home.turn + turned }, extra: turned ? BEHIND : 0 };
  });
  // on a steep bank it lies a few steps off, on ground of its own, with its gate towards the house
  const apart = [5, 5.6, 6.2, 6.8].flatMap((far) => Array.from({ length: 24 }, (_, k) => {
    const a = (k / 24) * TAU;
    const [x, z] = [home.at[12] + Math.sin(a) * far, home.at[14] + Math.cos(a) * far];
    return { plot: { x, z, y: land.at(x, z), turn: a + Math.PI }, extra: far * 0.05 };
  }));
  return best(beside) ?? best(apart);
}
