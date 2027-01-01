import { lamplight, TILT } from '../style/hours.ts';
export { pane } from '../style/paint.ts';
// What a thing may know of the evening, without knowing how the sky is painted.

/** How strongly lamps burn at an hour of a season: 0 by day, and about 2 at night. */
export const lampsAt = (hour: number, season: number): number => lamplight(hour, TILT[season]);
