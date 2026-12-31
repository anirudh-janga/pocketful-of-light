import { apply, minus } from '../lib/matrix.ts';
import type { V3 } from '../lib/matrix.ts';
import { clamp } from '../lib/numbers.ts';
import { chosen } from '../world/journey.ts';
import { standing } from '../world/timetable.ts';
import type { World } from '../world/world.ts';
import type { Spot } from './reach.ts';
// Getting on the train: any part of any carriage will do, while it waits. Numbers only.
const SIDE = 0.45; // units from the middle of a carriage to its side
const HALF = 1.8; // and to its end
const NEAR = 2.2; // you can step in from the platform, and not from across the lane

/** The spot on the train that is closest to somebody at x and z, at the height of a window. */
export function closest(world: World, x: number, z: number): V3 {
  let best: V3 = [Infinity, 0, Infinity];
  for (const { thing, at } of world.beings) {
    if (thing.id !== 'coach') continue;
    const [dx, , dz] = minus([x, 0, z], [at[12], 0, at[14]]);
    const aside = dx * at[0] + dz * at[2] > 0 ? SIDE : -SIDE;
    const spot = apply(at, [aside, 0.75, clamp(dx * at[8] + dz * at[10], -HALF, HALF)]);
    if (Math.hypot(spot[0] - x, spot[2] - z) < Math.hypot(best[0] - x, best[2] - z)) best = spot;
  }
  return best;
}

/** The train, as something you can use from the platform. */
export function boarding(world: World, board: () => void): Spot {
  const { you } = world.state;
  return {
    get at() { return closest(world, you.x, you.z); },
    round: 0.6, near: NEAR, act: board,
    text: () => {
      const stop = standing(world.land.railway, world.state.time);
      if (you.aboard || !stop) return null;
      const to = chosen(world);
      return to && to !== stop ? `Ride to ${to.name}` : 'Get on the train';
    },
  };
}
