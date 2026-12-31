import type { Senses } from '../core/thing.ts';
import type { Mat4, V3 } from '../lib/matrix.ts';
import { smooth } from '../lib/numbers.ts';
import type { Hold, Leg } from './legs.ts';
import type { Roaming } from './roam.ts';
// Feet that stay where they are put. Each foot keeps its own spot in the world. It lies there, at the
// height of the ground, until its turn comes; then it is carried to where the body will need it next.
// So it cannot slide when the animal turns, or sink where the ground slopes.

export interface Foot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** which way it points */
  readonly turn: number;
  /** how far it is through its step, 0 to 1. At 0 it is on the ground */
  readonly air: number;
  /** how fast the ground rises there, to the east and to the south */
  readonly riseX: number;
  readonly riseZ: number;
}
export interface Walking extends Roaming {
  readonly feet: readonly Foot[];
  /** for each unit its feet carry it: how far on it goes, and how far round, evened out */
  readonly onward: number;
  readonly round: number;
}
export interface Gait {
  readonly legs: readonly Leg[];
  /** units to one stride, and how high a foot is lifted in it */
  readonly stride: number;
  readonly lift: number;
  /** the part of each stride that a foot spends on the ground */
  readonly down: number;
  /** how far a foot may be left from under its hip before it is lifted, whether it is its turn or not */
  readonly reach: number;
  /** the slowest a foot is carried, in steps a second: one that has been lifted is always put down */
  readonly quick: number;
  /** how much further forward each foot belongs when the animal sits */
  readonly sat?: readonly number[];
}

const spot = (s: Roaming, leg: Leg, on = 0, round = 0): readonly [number, number] => {
  const [a, b] = [s.turn + round, s.turn + round / 2];
  return [s.x + Math.sin(b) * on + Math.cos(a) * leg.x + Math.sin(a) * leg.z, s.z + Math.cos(b) * on - Math.sin(a) * leg.x + Math.cos(a) * leg.z];
};

function put([x, z]: readonly [number, number], turn: number, ground: Senses['ground']): Foot {
  const [y, d] = [ground(x, z), 0.03];
  return { x, y, z, turn, air: 0, riseX: (ground(x + d, z) - y) / d || 0, riseZ: (ground(x, z + d) - y) / d || 0 };
}

/** An animal standing square. The ground is not known yet, so its feet find it with their first step. */
export const square = (s: Roaming, { legs }: Gait): Walking =>
  ({ ...s, feet: legs.map((leg) => put(spot(s, leg), s.turn, () => NaN)), onward: 0, round: 0 });

/** Its feet follow, once its body has moved from `was` to `now`. */
export function tread(was: Walking, now: Roaming, gait: Gait, { ground }: Senses, dt: number): Walking {
  const { stride, down, sat } = gait;
  const legs = sat && now.seated > 0 ? gait.legs.map((leg, k) => ({ ...leg, z: leg.z + sat[k] * Math.min(1, now.seated * 3) })) : gait.legs;
  const gone = now.gone - was.gone;
  const even = 1 - Math.exp(-10 * dt);
  const share = (much: number): number => (gone > 1e-6 ? much / gone : 0);
  const onward = was.onward + (share(Math.hypot(now.x - was.x, now.z - was.z)) - was.onward) * even;
  const round = was.round + (share(now.turn - was.turn) - was.round) * even;
  const calm = gone < 0.03 * dt && was.feet.every((f) => f.air === 0);
  const keen = Math.min(1, now.going * 4);
  let [worst, most] = [-1, stride * 0.12];
  const feet = was.feet.map((f, k): Foot => {
    const leg = legs[k];
    const [hereX, hereZ] = spot(now, leg);
    const off = Math.hypot(f.x - hereX, f.z - hereZ);
    if (Number.isNaN(f.y) || off > stride * 2) return put([hereX, hereZ], now.turn, ground);
    if (calm && off > most) [worst, most] = [k, off];
    const turns = (at: number): number => Math.floor(at / stride + leg.beat - down);
    if (f.air === 0) {
      // its turn has come; or it is left too far behind, as when a turn on the spot becomes a walk
      if (turns(now.gone) === turns(was.gone) && off < gait.reach) {
        return ground(f.x, f.z) === f.y ? f : put([f.x, f.z], f.turn, ground);
      }
    }
    const air = f.air + Math.max(gone / stride / (1 - down), gait.quick * dt);
    // it lands ahead of the hip by half of what the body will go while it lies there: less when it is about to stop
    const half = (stride * down) / 2;
    const ahead = keen * (half + stride * Math.max(0, 1 - air) * (1 - down));
    const [thereX, thereZ] = spot(now, leg, onward * ahead, round * ahead);
    const near = Math.min(1, ahead / Math.hypot(thereX - hereX, thereZ - hereZ, 1e-9)); // in a turn, no further than in a walk
    const [toX, toZ] = [hereX + (thereX - hereX) * near, hereZ + (thereZ - hereZ) * near];
    // it goes softly from where it is to there, and has stopped before it touches the ground
    const [before, after] = [smooth(0.04, 0.9, f.air), smooth(0.04, 0.9, air)];
    const by = before < 1 ? (after - before) / (1 - before) : 0;
    const over = put([f.x + (toX - f.x) * by, f.z + (toZ - f.z) * by], f.turn + (now.turn + round * ahead - f.turn) * by, ground);
    return air < 1 ? { ...over, y: over.y + Math.sin(air * Math.PI) * gait.lift, air } : over;
  });
  // standing still, it brings its feet under it, one after another
  if (worst >= 0) feet[worst] = { ...feet[worst], air: 1e-6 };
  return { ...now, feet, onward, round };
}

/** Its feet, as its body sees them. */
export function holds(where: Mat4, feet: readonly Foot[]): Hold[] {
  const size = where[0] ** 2 + where[1] ** 2 + where[2] ** 2;
  const seen = (x: number, y: number, z: number, by: number): V3 =>
    [0, 4, 8].map((c) => (where[c] * x + where[c + 1] * y + where[c + 2] * z) / by) as unknown as V3;
  const facing = Math.atan2(where[8], where[10]);
  return feet.map((f) => ({
    turn: f.turn - facing, lifted: Math.sin(f.air * Math.PI),
    at: seen(f.x - where[12], (Number.isNaN(f.y) ? where[13] : f.y) - where[13], f.z - where[14], size),
    up: seen(-f.riseX, 1, -f.riseZ, Math.sqrt(size * (1 + f.riseX ** 2 + f.riseZ ** 2))),
  }));
}

/** How far the hips are lowered: evenly for the length of its stride as it walks, so that its knees never lock, and
 * further where the ground asks for it, up to a third of their height. */
export const sag = (legs: readonly Leg[], to: readonly Hold[], high: number, { stride, down }: Gait, going: number): number => legs.reduce((most, leg, k) => {
  const { at: [x, y, z], lifted } = to[k];
  const ankle = y + high;
  const long = (leg.upper + leg.lower) * 0.995;
  const need = leg.hip - ankle - Math.sqrt(Math.max(0, long ** 2 - (x - leg.x) ** 2 - (z - leg.z) ** 2));
  return Math.max(most, Math.min(need, leg.hip / 3) * (1 - lifted));
}, going * (legs[0].hip - high - Math.sqrt(((legs[0].upper + legs[0].lower) * 0.97) ** 2 - ((stride * down) / 2) ** 2)));
