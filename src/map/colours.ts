import { hills, mix, noise, smooth } from '../lib/numbers.ts';
import type { V3 } from '../lib/matrix.ts';
import { GRASS, HAY, ICE, ROCK, SAND, SLATE, SNOW, WOOD } from '../style/palette.ts';
import type { Land } from './land.ts';
import { CELL, offLine } from './land.ts';
import type { MapPlan } from './types.ts';
// What colour the land is, and how long the grass grows on it. Numbers only.

const blend = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const dim = (a: V3, by: number): V3 => [a[0] * by, a[1] * by, a[2] * by];

function meadowColour(x: number, z: number): V3 {
  let c = blend(GRASS[0], GRASS[1], smooth(0.35, 0.6, hills(x / 8, z / 8, 3)));
  c = blend(c, GRASS[2], smooth(0.5, 0.8, hills(x / 4 + 50, z / 4, 3)) * 0.8);
  c = blend(c, GRASS[3], noise(x * 0.6, z * 0.6) * 0.35);
  return blend(c, HAY, smooth(0.52, 0.62, hills(x / 13 + 80, z / 13, 3)) * 0.35);
}

const snowAt = (x: number, y: number, z: number, up: number): number =>
  smooth(44, 60, y + noise(x / 7, z / 7 + y / 9) * 17)
  * smooth(0.34, 0.56, up + (noise(x / 3, z / 3) - 0.5) * 0.24 + smooth(75, 120, y) * 0.16);

/** `up` is how level the ground is, 0 to 1; `water` how far off the nearest water is; `meadow` and `snow` are for the same spot. */
function landColour(map: MapPlan, x: number, y: number, z: number, up: number, water: number, meadow: V3, snow: number): V3 {
  const wooded = smooth(14, 34, y) * 0.75 * smooth(0.3, 0.6, noise(x / 11, z / 11) + 0.15);
  let c = blend(meadow, WOOD, wooded);
  const high = smooth(30, 46, y + noise(x / 6, z / 6) * 12);
  const s = noise(x / 5, y * 1.4 + hills(x / 6, z / 6, 3) * 3);
  let rock = blend(dim(ROCK[0], 0.76 + s * 0.38), ROCK[1], smooth(0.4, 0.6, noise(x / 2, y * 1.2)) * 0.8);
  rock = blend(rock, SLATE[s > 0.5 ? 1 : 0], high * 0.7);
  c = blend(c, rock, Math.max(smooth(0.5, 0.38, up), high * 0.9));
  if (water < 1.4) c = blend(c, SAND, smooth(1.1, 0.1, water + (noise(x * 1.3, z * 1.3) - 0.5) * 0.7));
  c = blend(c, SNOW, snow);
  const ice = map.ice(x, z);
  return ice > 0 ? blend(c, blend(SNOW, ICE, noise(x / 6, z / 3) * 0.7), smooth(0.05, 0.5, ice)) : c;
}

/** No meadow is one height: here it stands a little lower than there. */
const uneven = (x: number, z: number): number => mix(0.7, 1, smooth(0.3, 0.65, noise(x / 9 + 30, z / 9)));

export interface Cover {
  normal: Float32Array;
  /** the colour of the bare ground */
  ground: Float32Array;
  /** the colour of the grass on it, and where leaves fall */
  grass: Uint8Array;
  /** how far to a lane, a rail and a home, and how long the grass is */
  map: Uint8Array;
  /** how far to a lane and to a built floor, on a finer net */
  edge: Uint8Array;
  /** how long the grass is left by whoever mows or grazes it */
  kept: Uint8Array;
}
const FAR = 8;
/** A lawn is no lower than this, of 1, or it would be gone beside a wall. */
const SHORTEST = 0.24;
const screen = (v: number): number => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) * 255;

/** Where lanes and built floors end, on a finer net: how far to each, 255 being 3 units and 1.5. */
const EDGES = 1920;
function edgesOf(land: Land): Uint8Array {
  const out = new Uint8Array(EDGES * EDGES * 2).fill(255);
  const cell = land.map.wide / EDGES;
  const draw = (at: 0 | 1, far: number, half: number, ax: number, az: number, bx: number, bz: number): void => {
    const r = far + half;
    const span = (a: number, b: number): [number, number] => [Math.max(0, Math.floor((Math.min(a, b) - r - land.start) / cell)),
      Math.min(EDGES - 1, Math.ceil((Math.max(a, b) + r - land.start) / cell))];
    const [i0, i1] = span(ax, bx);
    const [j0, j1] = span(az, bz);
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const d = offLine(land.start + (i + 0.5) * cell, land.start + (j + 0.5) * cell, ax, az, bx, bz) - half;
        const k = (j * EDGES + i) * 2 + at;
        out[k] = Math.min(out[k], (Math.max(0, d) / far) * 255);
      }
    }
  };
  for (const { line } of land.lanes) for (let i = 1; i < line.length; i++) draw(0, 3, 0, ...line[i - 1], ...line[i]);
  // one spot wider all round, so that nothing stands on the rim of a floor
  for (const f of land.floors) draw(1, 1.5, f.half + cell, f.ax, f.az, f.bx, f.bz);
  return out;
}

/** The whole of the land at once, spot by spot. */
export function coverOf(land: Land): Cover {
  const n = land.count;
  const total = n * n;
  const c: Cover = {
    normal: new Float32Array(total * 3), ground: new Float32Array(total * 3),
    grass: new Uint8Array(total * 4), map: new Uint8Array(total * 4), edge: edgesOf(land),
    kept: Uint8Array.from(land.kept, (v) => v * 255),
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
      const meadow = meadowColour(x, z);
      const snow = snowAt(x, y, z, up);
      c.ground.set(dim(landColour(land.map, x, y, z, up, land.toWater[k], meadow, snow), shade), k * 3);
      const g = dim(blend(meadow, WOOD, smooth(14, 34, y) * 0.45), shade);
      c.grass.set([screen(g[0]), screen(g[1]), screen(g[2]), 255 * (1 - land.litter[k])], k * 4);
      const low = smooth(44, 32, y + noise(x / 6, z / 6) * 8) * (1 - snow);
      const bare = land.map.ice(x, z) > 0 ? 0 : 1 - land.shade[k] * 0.25;
      const long = smooth(0.4, 0.5, up) * smooth(0.25, 0.9, land.toWater[k]) * low * bare * Math.max(land.kept[k], SHORTEST) * uneven(x, z);
      c.map.set([...[land.toLane[k], land.toRail[k], land.toHome[k]].map((d) => (Math.max(0, d) / FAR) * 255), long * 255], k * 4);
    }
  }
  return c;
}
