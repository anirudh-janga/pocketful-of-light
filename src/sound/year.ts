import { clamp, mix, smooth } from '../lib/numbers.ts';
// Who is there to be heard at a time of year, and how fast that may change. Numbers only.
// Spring is March to May, and so on round. Real ones: a thrush sings from April into the summer, chorus frogs call until
// late August, and hardly below 5 degrees (sources in test/standards.ts). Most songbirds go south for the winter.
const BIRDS = [1, 0.9, 0.45, 0] as const;
const THRUSH = [1, 0.7, 0, 0] as const;
const FROGS = [1, 0.8, 0.1, 0] as const;
const COLD = 0.3; // the share that falls silent on a cold day
const LONG = 60; // seconds from all to nothing: a season comes in like a tide, and you never hear it arrive

/** How much there is of each, 0 to 1. */
export interface Year { birds: number; thrush: number; frogs: number; ice: number }

/** `warm` is in degrees Celsius. */
export function yearOf(season: 0 | 1 | 2 | 3, warm: number, ice: number): Year {
  const lively = mix(1 - COLD, 1, smooth(-2, 8, warm));
  return { birds: BIRDS[season] * lively, thrush: THRUSH[season] * lively, frogs: FROGS[season] * smooth(2, 8, warm), ice };
}

/** The year as you hear it goes a little way towards the year as it is. */
export function settle(heard: Year, now: Year, dt: number): Year {
  const near = (a: number, b: number): number => a + clamp(b - a, -dt / LONG, dt / LONG);
  return {
    birds: near(heard.birds, now.birds), thrush: near(heard.thrush, now.thrush),
    frogs: near(heard.frogs, now.frogs), ice: near(heard.ice, now.ice),
  };
}
