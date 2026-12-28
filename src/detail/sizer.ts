import { clamp } from '../lib/numbers.ts';
// How much detail a thing is given. It depends only on how large it looks on the
// screen, zoom included, and never on which way you look.

/** How many dots tall a thing looks when each level is fully there. */
export const DOTS = [25, 60, 320, 1200] as const;

/** Dots of the screen to one unit, seen from one unit away. */
export const lens = (screenHigh: number, fovDegrees: number): number =>
  screenHigh / (2 * Math.tan((fovDegrees * Math.PI) / 360));

/** 1 to 4, and anything between while a level is growing in. A strong machine has `sharp` above 1. */
export function detailOf(dots: number, sharp = 1): number {
  const d = dots * sharp;
  if (d <= DOTS[0]) return 1;
  for (let k = 1; k < DOTS.length; k++) {
    if (d < DOTS[k]) return k + Math.log(d / DOTS[k - 1]) / Math.log(DOTS[k] / DOTS[k - 1]);
  }
  return 4;
}

/** The level that has to be made for it, a little before it is needed. */
export const levelFor = (detail: number, ahead = 0): 1 | 2 | 3 | 4 =>
  clamp(Math.ceil(detail + ahead - 0.001), 1, 4) as 1 | 2 | 3 | 4;
