import { mix, smooth } from '../lib/numbers.ts';
// Where the thrush sits, how far its song carries, and how long it rests. Numbers only.
// A real one sits still near the top of a tree for a long time, and sings most at dawn and dusk.
export interface Spot { x: number; y: number; z: number }

export const SHY = 8; // units, 24 metres: nearer than this it would not begin to sing
const HEARD = 28; // units: it chooses no tree further off
const LEFT = 42; // units: once you are this far away, another one nearer to you takes over
const LOUDEST = 0.5;

const apart = (s: Spot, x: number, y: number, z: number): number => Math.hypot(s.x - x, s.y - y, s.z - z);
const flat = (s: Spot, x: number, z: number): number => Math.hypot(s.x - x, s.z - z);

/** A treetop to sing from, or null where there are no woods. `roll` is from 0 to 1. */
export function perch(tops: readonly Spot[], x: number, z: number, roll: number): Spot | null {
  const good = tops.filter((s) => flat(s, x, z) > SHY && flat(s, x, z) < HEARD);
  return good[Math.floor(roll * good.length)] ?? null;
}

/** Whether it goes on from the tree where it is. */
export const stays = (s: Spot, x: number, z: number): boolean => flat(s, x, z) > SHY && flat(s, x, z) < LEFT;

/** How loud its song is where you stand: full from close by, and half as loud from twice as far. */
export const reach = (s: Spot, x: number, y: number, z: number): number => LOUDEST * Math.min(1, SHY / apart(s, x, y, z));

/** Seconds of rest between two songs: short at dawn and dusk, long in the middle of the day. */
export function rest(hour: number, roll: number): number {
  const dawn = smooth(4, 5, hour) * smooth(9, 7, hour);
  const dusk = smooth(17, 18.5, hour);
  return mix(80, 18, Math.max(dawn, dusk)) * (0.7 + 0.8 * roll);
}
