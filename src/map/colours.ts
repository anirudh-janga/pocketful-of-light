import { hills, mix, noise, smooth } from '../lib/numbers.ts';
import type { V3 } from '../lib/matrix.ts';
import { hue } from '../core/shape.ts';
import type { Land } from './land.ts';
import { CELL } from './land.ts';
import type { MapPlan } from './types.ts';
// What colour the land is, and how long the grass grows on it. Numbers only.
const GRASS = ['#7ca548', '#8fb356', '#6a9847', '#a6bd66'].map(hue);
const ROCK = ['#b7a48f', '#958a83'].map(hue);
const SLATE = ['#7f879c', '#9d9ca6'].map(hue);
const [SAND, HAY, WOOD, SNOW, ICE] = ['#e4d3a6', '#c9bd62', '#54814c', '#fdfbf6', '#c4e2ec'].map(hue);

const blend = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const dim = (a: V3, by: number): V3 => [a[0] * by, a[1] * by, a[2] * by];

export function meadowColour(x: number, z: number): V3 {
  let c = blend(GRASS[0], GRASS[1], smooth(0.35, 0.6, hills(x / 8, z / 8, 3)));
  c = blend(c, GRASS[2], smooth(0.5, 0.8, hills(x / 4 + 50, z / 4, 3)) * 0.8);
  c = blend(c, GRASS[3], noise(x * 0.6, z * 0.6) * 0.35);
  return blend(c, HAY, smooth(0.52, 0.62, hills(x / 13 + 80, z / 13, 3)) * 0.35);
}

export const snowAt = (x: number, y: number, z: number, up: number): number =>
  smooth(44, 60, y + noise(x / 7, z / 7 + y / 9) * 17)
  * smooth(0.34, 0.56, up + (noise(x / 3, z / 3) - 0.5) * 0.24 + smooth(75, 120, y) * 0.16);

/** `up` is how level the ground is, 0 to 1; `water` how far off the nearest water is. */
export function landColour(map: MapPlan, x: number, y: number, z: number, up: number, water: number): V3 {
  const wooded = smooth(14, 34, y) * 0.75 * smooth(0.3, 0.6, noise(x / 11, z / 11) + 0.15);
  let c = blend(meadowColour(x, z), WOOD, wooded);
  const high = smooth(30, 46, y + noise(x / 6, z / 6) * 12);
  const s = noise(x / 5, y * 1.4 + hills(x / 6, z / 6, 3) * 3);
  let rock = blend(dim(ROCK[0], 0.76 + s * 0.38), ROCK[1], smooth(0.4, 0.6, noise(x / 2, y * 1.2)) * 0.8);
  rock = blend(rock, SLATE[s > 0.5 ? 1 : 0], high * 0.7);
  c = blend(c, rock, Math.max(smooth(0.5, 0.38, up), high * 0.9));
  if (water < 1.4) c = blend(c, SAND, smooth(1.1, 0.1, water + (noise(x * 1.3, z * 1.3) - 0.5) * 0.7));
  c = blend(c, SNOW, snowAt(x, y, z, up));
  const ice = map.ice(x, z);
  return ice > 0 ? blend(c, blend(SNOW, ICE, noise(x / 6, z / 3) * 0.7), smooth(0.05, 0.5, ice)) : c;
}

export interface Cover {
  normal: Float32Array;
  /** the colour of the bare ground */
  ground: Float32Array;
  /** the colour of the grass on it */
  grass: Uint8Array;
  /** how far to a lane, a rail and a home, and how long the grass is */
  map: Uint8Array;
}
const FAR = 8;
const screen = (v: number): number => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) * 255;

/** The whole of the land at once, spot by spot. */
export function coverOf(land: Land): Cover {
  const n = land.count;
  const total = n * n;
  const c: Cover = {
    normal: new Float32Array(total * 3), ground: new Float32Array(total * 3),
    grass: new Uint8Array(total * 4), map: new Uint8Array(total * 4),
  };
  const h = land.height;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const k = j * n + i;
      const [x, y, z] = [land.start + i * CELL, h[k], land.start + j * CELL];
      const gx = (h[k + (i < n - 1 ? 1 : 0)] - h[k - (i ? 1 : 0)]) / (2 * CELL);
      const gz = (h[k + (j < n - 1 ? n : 0)] - h[k - (j ? n : 0)]) / (2 * CELL);
      const up = 1 / Math.hypot(gx, 1, gz);
      const shade = 1 - land.shade[k] * 0.3;
      c.normal.set([-gx * up, up, -gz * up], k * 3);
      c.ground.set(dim(landColour(land.map, x, y, z, up, land.toWater[k]), shade), k * 3);
      const g = dim(blend(meadowColour(x, z), WOOD, smooth(14, 34, y) * 0.45), shade);
      c.grass.set([screen(g[0]), screen(g[1]), screen(g[2]), 255], k * 4);
      const low = smooth(44, 32, y + noise(x / 6, z / 6) * 8) * (1 - snowAt(x, y, z, up));
      const bare = land.map.ice(x, z) > 0 ? 0 : 1 - land.shade[k] * 0.25;
      const long = smooth(0.4, 0.5, up) * smooth(0.25, 0.9, land.toWater[k]) * low * bare;
      c.map.set([...[land.toLane[k], land.toRail[k], land.toHome[k]].map((d) => (Math.max(0, d) / FAR) * 255), long * 255], k * 4);
    }
  }
  return c;
}
