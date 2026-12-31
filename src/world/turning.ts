import { turnTo } from './state.ts';
import type { WorldState } from './state.ts';
// Going on to a later hour, as the hands of a clock do: away gently, quick in the middle, and
// gently to a stop, so that the light sweeps over the valley and never jumps.
export const HOURS = [5.6, 9.2, 13, 18.9, 22.5] as const; // dawn, morning, noon, sunset, night
const LONG = 3.2; // seconds

export const nextHour = (hour: number): number => HOURS.find((h) => h > hour + 0.2) ?? HOURS[0];

export interface Turning { from: number; by: number; gone: number }
/** Begins to turn, or turns on past the hour it was on its way to. */
export function turning(hour: number, now: Turning | null): Turning {
  const to = nextHour(now ? (now.from + now.by) % 24 : hour);
  return { from: hour, by: (to - hour + 24) % 24, gone: 0 };
}
/** Moves the hour on. Gives back what is left to do, or null when it is there. */
export function turnOn(state: WorldState, t: Turning, dt: number): Turning | null {
  const gone = Math.min(1, t.gone + dt / LONG);
  turnTo(state, (t.from + t.by * gone * gone * (3 - 2 * gone)) % 24);
  return gone < 1 ? { ...t, gone } : null;
}
