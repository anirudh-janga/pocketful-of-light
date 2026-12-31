import { AXLES, ENGINE, MIDDLES, PUFF } from '../things/train.ts';
import type { World } from '../world/world.ts';
// The train as your ears have it: where each part of it is, how far it has gone, and which carriage you sit in.
const YOURS = 1; // the middle one, as in src/player/explorer.ts
const HIGH = { engine: 1, coach: 0.4 } as const; // units above the rail: the chimney, and the floor

interface Spot { x: number; y: number; z: number }
export interface Riding {
  gone: number; speed: number; engine: Spot; coaches: Spot[];
  axles: readonly (readonly number[])[]; puff: number; yours: number | null;
}

export function riding(world: World, seated: boolean): Riding {
  const { rail } = world.senses();
  const spot = (back: number, high: number): Spot => {
    const { x, y, z } = rail(back);
    return { x, y: y + high, z };
  };
  const { gone, speed } = rail(0);
  return {
    gone, speed, engine: spot(ENGINE / 4, HIGH.engine), coaches: MIDDLES.map((back) => spot(back, HIGH.coach)),
    axles: AXLES, puff: PUFF, yours: seated ? YOURS : null,
  };
}
