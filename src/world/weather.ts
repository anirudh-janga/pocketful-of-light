import { mix, noise, smooth } from '../lib/numbers.ts';
import type { Season } from './state.ts';
// How cold it is. Every day has its own weather, worked out from which day it is, so it need
// not be kept. Winters are like those of Davos: about 5 below zero, and now and then a thaw.
export const MEAN = [6, 13, 6, -4.7] as const; // degrees Celsius, the whole day through
const SWING = [5, 5, 5, 11] as const; // how far a warm or a cold spell may go from that

/** `days` is how many have gone by, and the part of this one that has. */
export const warmth = (season: Season, days: number): number =>
  MEAN[season] + (noise(days / 2.6 + 64, 5) - 0.5) * 2 * SWING[season];

const LOOKS = 6;
/** How much of the lake is frozen, 0 to 1. Ice is slow: it goes by the last three days, not by the hour. */
export function iceOn(season: Season, days: number): number {
  if (season !== 3) return 0;
  let sum = 0;
  for (let k = 0; k < LOOKS; k++) sum += warmth(season, days - k * 0.6);
  return smooth(1, -8, sum / LOOKS);
}

/** Moves a little way towards a goal, so that nothing jumps. */
export const towards = (now: number, goal: number, most: number): number =>
  mix(now, goal, Math.min(1, most / Math.max(1e-9, Math.abs(goal - now))));
