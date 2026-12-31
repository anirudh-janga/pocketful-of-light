import { apply, minus } from '../lib/matrix.ts';
import type { V3 } from '../lib/matrix.ts';
import { clamp, mix, smooth, TAU } from '../lib/numbers.ts';
import { EYE as SITTING, SEAT } from '../things/bench.ts';
import type { Being, World } from '../world/world.ts';
import type { Spot } from './reach.ts';
import { EYE } from './walk.ts';
// Sitting down on a bench, and getting up again. Numbers only: the eyes go where these say.
const TAKES = 1.1; // seconds to sit down, and to get up
const AHEAD = 0.4; // units before the bench: where you stand up, clear of it
const NEAR = 1.1;
const LISTEN = [4, 20] as const; // seconds until the small sounds come forward, and until they are all there

/** You on a bench. It is replaced as time goes by, and is null once you are on your feet. */
export interface Rest {
  /** where your eyes are while you sit, and which way the bench looks */
  eyes: V3;
  turn: number;
  /** where your eyes were on your feet, and will be again */
  stood: V3;
  /** where you get up */
  before: readonly [x: number, z: number];
  /** 0 on your feet, 1 sitting */
  down: number;
  rising: boolean;
  /** seconds you have been sitting */
  long: number;
}

const front = (b: Being): V3 => apply(b.at, [0, 0, AHEAD]);
const facing = ({ at }: Being): number => Math.atan2(-at[8], -at[10]); // eyes look along -z

/** The nearest bench that you stand in front of. */
export function free(world: World, x: number, z: number): Being | null {
  let best: Being | null = null;
  let least = NEAR;
  for (const b of world.beings) {
    if (b.thing.id !== 'bench') continue;
    const [dx, , dz] = minus([x, 0, z], [b.at[12], 0, b.at[14]]);
    const far = Math.hypot(dx, dz);
    if (far < least && dx * b.at[8] + dz * b.at[10] > 0.1) [best, least] = [b, far];
  }
  return best;
}

export function sitOn(b: Being, stood: V3): Rest {
  const [x, , z] = front(b);
  return { eyes: apply(b.at, [0, SITTING, SEAT.deep]), turn: facing(b), stood, before: [x, z], down: 0, rising: false, long: 0 };
}
/** You get up in front of the bench, wherever you came from. `floor` is how high the ground is there. */
export const rise = (r: Rest, floor: number): Rest => ({ ...r, rising: true, stood: r.down === 1 ? [r.before[0], floor + EYE, r.before[1]] : r.stood });

/** A little later: null once you stand. */
export function settle(r: Rest, dt: number): Rest | null {
  const down = clamp(r.down + (r.rising ? -dt : dt) / TAKES, 0, 1);
  return r.rising && down === 0 ? null : { ...r, down, long: r.rising ? 0 : r.long + dt };
}
/** Where your eyes are: forward and down together, slow at both ends. */
export function eyesOf({ stood, eyes, down }: Rest): V3 {
  const [along, low] = [smooth(0, 0.92, down), smooth(0.12, 1, down)];
  return [mix(stood[0], eyes[0], along), mix(stood[1], eyes[1], low), mix(stood[2], eyes[2], along)];
}
/** How far to turn in this step, so that you end up looking where the bench does. */
export function turned(r: Rest, now: number, next: number, turn: number): number {
  const left = 1 - smooth(0, 1, now);
  if (left <= 0) return 0;
  const way = ((((r.turn - turn) % TAU) + TAU * 1.5) % TAU) - TAU / 2; // the shorter way round
  return way * clamp((smooth(0, 1, next) - smooth(0, 1, now)) / left, 0, 1);
}
/** How still it has become, 0 to 1. */
export const stillness = (r: Rest | null): number => (r ? smooth(LISTEN[0], LISTEN[1], r.long) : 0);

/** The bench before you, as something you can use. */
export function resting(world: World, sit: (b: Being) => void, sits: () => boolean): Spot {
  const { you } = world.state;
  const it = (): Being | null => free(world, you.x, you.z);
  return {
    get at(): V3 { const b = it(); return b ? apply(b.at, [0, SEAT.high + 0.1, 0]) : [Infinity, 0, Infinity]; },
    round: 0.32, near: NEAR, over: 0.22, act: () => { const b = it(); if (b) sit(b); },
    text: () => (!you.aboard && !sits() && it() ? 'Sit down' : null),
  };
}
