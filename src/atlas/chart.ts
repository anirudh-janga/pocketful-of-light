import { clamp, noise } from '../lib/numbers.ts';
import type { Point } from '../lib/numbers.ts';
import type { Land } from '../map/land.ts';
import { INK } from './inks.ts';
import type { Ink } from './inks.ts';
// The land as a chart: a small square picture with one ink to each dot, as the games of the
// eighties were drawn. Numbers only: it knows nothing of the screen, or of the season.
export const WIDE = 180; // dots across, so that one is 2 units, or 6 metres

/** Where a spot lies on the chart, in dots: the first dot is one edge of the land and the last is the other. */
export const toDot = (v: number, land: number): number => ((WIDE - 1) * (v + land / 2)) / land;
/** And back again: where the middle of a dot lies. */
export const toLand = (dot: number, land: number): number => (dot / (WIDE - 1)) * land - land / 2;

export class Chart {
  readonly dots: Uint8Array;

  constructor(dots = new Uint8Array(WIDE * WIDE)) {
    this.dots = dots;
  }
  copy(): Chart {
    return new Chart(this.dots.slice());
  }
  put(x: number, y: number, ink: Ink): void {
    if (x >= 0 && y >= 0 && x < WIDE && y < WIDE) this.dots[y * WIDE + x] = ink;
  }
  at(x: number, y: number): number {
    return x >= 0 && y >= 0 && x < WIDE && y < WIDE ? this.dots[y * WIDE + x] : -1;
  }
  /** Every dot from one to the other, each touching the last. */
  line(a: Point, b: Point, each: (x: number, y: number) => void): void {
    const n = Math.max(1, Math.round(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
    for (let k = 0; k <= n; k++) each(Math.round(a[0] + ((b[0] - a[0]) * k) / n), Math.round(a[1] + ((b[1] - a[1]) * k) / n));
  }
}

/** Two inks make a third, in a pattern of 4 by 4: how strong a tone must be for each dot to take the darker one. */
const WEAVE = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const woven = (x: number, y: number, tone: number): boolean => tone > WEAVE[(y % 4) * 4 + (x % 4)];

/** The ink of one dot of land. `lit` is how far it is turned to the light, which comes from the top left. */
function ground(land: Land, i: number, j: number): Ink {
  const { map } = land;
  const [x, z] = [toLand(i, map.wide), toLand(j, map.wide)];
  const y = land.at(x, z);
  const water = land.gap(land.toWater, x, z);
  if (water < 0.35) {
    const deep = -map.lake(x, z);
    return deep > 9 || (deep > 3 && woven(i, j, (deep - 3) / 6)) ? INK.deep : INK.water;
  }
  const d = map.wide / WIDE;
  const lit = clamp(0.5 + (land.at(x + d, z + d) - land.at(x - d, z - d)) / (d * 5), 0, 1);
  if (map.ice(x, z) > 0.4) return woven(i, j, 0.75 - lit) ? INK.glacierDark : INK.glacier;
  if (water < 1.5) return INK.sand;
  const high = y + (noise(x / 9, z / 9) - 0.5) * 16;
  if (high > 54) return lit < 0.42 && woven(i, j, 1 - lit) ? INK.snowDark : INK.snow;
  if (high > 34) return woven(i, j, 1.05 - lit) ? INK.rockDark : INK.rock;
  if (high > 15) return woven(i, j, 1 - lit) ? INK.woodDark : INK.wood;
  return woven(i, j, (0.5 - lit) * 1.6 + noise(x / 7, z / 7) * 0.55) ? INK.grassDark : INK.grass;
}

/** The land and its water, with the lanes and the railway on it. */
export function chartOf(land: Land): Chart {
  const c = new Chart();
  for (let j = 0; j < WIDE; j++) for (let i = 0; i < WIDE; i++) c.put(i, j, ground(land, i, j));
  const at = (x: number, z: number): Point => [toDot(x, land.map.wide), toDot(z, land.map.wide)];
  for (const { line } of land.lanes) {
    for (let i = 1; i < line.length; i++) c.line(at(...line[i - 1]), at(...line[i]), (x, y) => c.put(x, y, INK.lane));
  }
  const r = land.railway;
  const n = r.x.length;
  let k = 0;
  let last = '';
  for (let i = 0; i < n; i++) { // dark and light by turns, as railways are drawn on charts
    const [x, y] = at(r.x[i], r.z[i]).map(Math.round);
    if (`${x},${y}` === last) continue;
    last = `${x},${y}`;
    c.put(x, y, k++ % 4 < 2 ? INK.line : INK.rail);
  }
  return c;
}
