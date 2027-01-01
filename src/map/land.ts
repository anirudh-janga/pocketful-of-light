import { clamp, curve, mix, noise, smooth } from '../lib/numbers.ts';
import type { Point } from '../lib/numbers.ts';
import type { MapPlan } from './types.ts';
import { bank, runStream } from './streams.ts';
import type { Stream } from './streams.ts';
import { layRailway } from './railway.ts';
import type { Railway } from './railway.ts';
// The land, worked out from a map in layers. Each reads the ones before it:
// mountains and valleys, then water, then the railway, then lanes. Things that are
// built later may level the ground they stand on. Numbers only.

export const CELL = 0.625;
const FAR = 8; // distances are kept up to this many units
const WANDER = 0.5; // how far the edge of short grass strays, in units
/** A built floor on the ground, from a to b and so far to each side: nothing grows through it. */
export interface Floor { ax: number; az: number; bx: number; bz: number; half: number }
/** How far a spot is from a line between two others. */
export const offLine = (x: number, z: number, ax: number, az: number, bx: number, bz: number): number => {
  const [dx, dz] = [bx - ax, bz - az];
  const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};
export interface Lane { name: string; homes: number; line: Point[] }
/** Where a lane meets a stream. */
export interface Ford { x: number; z: number; y: number; turn: number; half: number }

export class Land {
  readonly map: MapPlan;
  readonly count: number;
  readonly start: number;
  readonly height: Float32Array;
  readonly toWater: Float32Array;
  readonly toRail: Float32Array;
  readonly toLane: Float32Array;
  readonly toHome: Float32Array;
  readonly shade: Float32Array;
  /** where leaves come down in autumn, 0 to 1 */
  readonly litter: Float32Array;
  readonly streams: Stream[];
  readonly railway: Railway;
  readonly lanes: Lane[];
  readonly fords: Ford[] = [];
  readonly floors: Floor[] = [];
  /** how long the grass is left by whoever mows or grazes there, 0 to 1 */
  readonly kept: Float32Array;

  constructor(map: MapPlan) {
    this.map = map;
    this.count = Math.round(map.wide / CELL) + 1;
    this.start = -map.wide / 2;
    const n = this.count * this.count;
    this.height = new Float32Array(n);
    const gaps = (): Float32Array => new Float32Array(n).fill(FAR);
    [this.toWater, this.toRail, this.toLane, this.toHome] = [gaps(), gaps(), gaps(), gaps()];
    this.shade = new Float32Array(n);
    this.litter = new Float32Array(n);
    this.kept = new Float32Array(n).fill(1);
    this.each((k, x, z) => {
      this.height[k] = map.terrain(x, z);
      this.toWater[k] = clamp(map.lake(x, z), -FAR, FAR);
    });
    this.streams = map.streams.map((s) => runStream(map, s));
    for (const s of this.streams) this.cutStream(s);
    this.railway = layRailway(map.railway, [{ name: map.name, at: map.station }, ...map.halts], this.streams, (x, z) => this.at(x, z));
    this.gradeRailway();
    this.lanes = map.lanes.map((l) => ({ name: l.name, homes: l.homes, line: curve(l.course, 0.6) }));
    for (const l of this.lanes) this.layLane(l);
  }

  private each(f: (k: number, x: number, z: number) => void): void {
    for (let j = 0; j < this.count; j++) {
      for (let i = 0; i < this.count; i++) f(j * this.count + i, this.start + i * CELL, this.start + j * CELL);
    }
  }

  /** Every kept spot within `reach`, with how far away it is. */
  near(x: number, z: number, reach: number, f: (k: number, gap: number) => void): void {
    const cell = (v: number, up: boolean): number =>
      clamp((up ? Math.floor : Math.ceil)((v - this.start) / CELL), 0, this.count - 1);
    const [first, last] = [cell(x - reach, false), cell(x + reach, true)];
    const bottom = cell(z + reach, true);
    for (let j = cell(z - reach, false); j <= bottom; j++) {
      const dz = this.start + j * CELL - z;
      for (let i = first; i <= last; i++) {
        const dx = this.start + i * CELL - x;
        const gap = Math.sqrt(dx * dx + dz * dz); // many times quicker than hypot, and this runs millions of times
        if (gap <= reach) f(j * this.count + i, gap);
      }
    }
  }

  private cutStream(s: Stream): void {
    const reach = 17;
    const best = new Map<number, { gap: number; i: number }>();
    s.spots.forEach((p, i) => this.near(p.x, p.z, reach, (k, gap) => {
      const b = best.get(k);
      if (!b || gap < b.gap) best.set(k, { gap, i });
    }));
    for (const [k, { gap, i }] of best) {
      const p = s.spots[i];
      const inLake = this.toWater[k] < 0.4;
      if (!inLake || s.leaves) {
        const cut = bank(this.height[k], p.y, gap, p.half);
        this.height[k] = inLake ? Math.min(this.height[k], cut) : cut;
      }
      this.toWater[k] = Math.min(this.toWater[k], gap - p.half);
    }
  }

  private gradeRailway(): void {
    const r = this.railway;
    const best = new Map<number, { gap: number; i: number }>();
    for (let i = 0; i < r.x.length; i++) {
      this.near(r.x[i], r.z[i], 12, (k, gap) => {
        const b = best.get(k);
        if (!b || gap < b.gap) best.set(k, { gap, i });
      });
    }
    const n = r.x.length;
    for (const [k, { gap, i }] of best) {
      this.toRail[k] = Math.min(FAR, gap);
      // a bridge stands clear of the ground, which keeps its own shape under it
      const bridged = r.crossings.reduce((m, c) => {
        const off = Math.abs(((i - c.at + n * 1.5) % n) - n / 2) - (c.to - c.at);
        return Math.max(m, smooth(3, -1, off));
      }, 0);
      const bed = r.y[i] - 0.3;
      const reach = 1.5 + Math.abs(this.height[k] - bed) * 1.7 + 0.6;
      const made = mix(bed, this.height[k], smooth(1.35, Math.min(12, reach), gap));
      this.height[k] = mix(made, Math.min(this.height[k], bed - 0.25), bridged);
    }
  }

  private layLane(l: Lane): void {
    const y = l.line.map(([x, z]) => this.at(x, z));
    const even = y.map((_, i) => {
      const part = y.slice(Math.max(0, i - 5), i + 6);
      return part.reduce((a, b) => a + b, 0) / part.length;
    });
    let wet = -9;
    l.line.forEach(([x, z], i) => {
      const gap = this.gap(this.toWater, x, z);
      if (gap < 0.1 && i - wet > 8) {
        const s = this.streams.flatMap((q) => q.spots).reduce((a, b) =>
          (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a));
        const [a, b] = [l.line[Math.max(0, i - 2)], l.line[Math.min(l.line.length - 1, i + 2)]];
        this.fords.push({ x: s.x, z: s.z, y: s.y, half: s.half, turn: Math.atan2(b[0] - a[0], b[1] - a[1]) });
      }
      if (gap < 0.1) wet = i;
      this.near(x, z, FAR, (k, d) => {
        this.toLane[k] = Math.min(this.toLane[k], d);
        if (d < 2.2 && this.toWater[k] > 1.2 && this.toRail[k] > 3) {
          this.height[k] = mix(this.height[k], even[i], 0.3 * smooth(2.2, 0.6, d));
        }
      });
    });
  }

  /** Makes level ground for something to stand on, and keeps the grass off it. It slopes to what is round it
   *  over `edge` units. `bare` is how far from the middle no grass grows, where that is not all of it. */
  level(x: number, z: number, radius: number, y = this.at(x, z), edge = 3, bare = radius): number {
    this.near(x, z, radius + FAR, (k, d) => {
      this.height[k] = mix(y, this.height[k], smooth(radius, radius + edge, d));
      this.toHome[k] = Math.min(this.toHome[k], Math.max(0, d - bare));
    });
    return y;
  }

  /** Raises the ground to a height near a spot, and leaves the grass on it. What is higher already stays. */
  bank(x: number, z: number, radius: number, y: number): void {
    this.near(x, z, radius + 3, (k, d) => {
      if (this.toRail[k] > 1.35) this.height[k] = Math.max(this.height[k], mix(y, this.height[k], smooth(radius, radius + 3, d)));
    });
  }

  /** The height of the ground, just as it is drawn. */
  at(x: number, z: number): number {
    const u = clamp((x - this.start) / CELL, 0, this.count - 1.001);
    const v = clamp((z - this.start) / CELL, 0, this.count - 1.001);
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [a, b, k] = [u - i, v - j, j * this.count + i];
    const h = this.height;
    const [p, q, r, s] = [h[k], h[k + 1], h[k + this.count], h[k + this.count + 1]];
    return a + b < 1 ? p + (q - p) * a + (r - p) * b : s + (r - s) * (1 - a) + (q - s) * (1 - b);
  }

  /** One of the kept distances, at any spot. */
  gap(list: Float32Array, x: number, z: number): number {
    const i = clamp(Math.round((x - this.start) / CELL), 0, this.count - 1);
    const j = clamp(Math.round((z - this.start) / CELL), 0, this.count - 1);
    return list[j * this.count + i];
  }

  /** How far to the nearest built floor; 0 on it. */
  toFloor(x: number, z: number): number {
    return this.floors.reduce((m, f) => Math.min(m, Math.max(0, offLine(x, z, f.ax, f.az, f.bx, f.bz) - f.half)), FAR);
  }

  /** Keeps the grass short round a spot: `long` in the middle, and as it was from `r` on. It changes over the last
   *  `edge` units, along a line that wanders as one cut by hand does. */
  shorten(x: number, z: number, r: number, long: number, edge: number): void {
    this.near(x, z, r + WANDER, (k, gap) => {
      const [px, pz] = [this.start + (k % this.count) * CELL, this.start + Math.floor(k / this.count) * CELL];
      const d = gap + (noise(px * 0.4 + 9, pz * 0.4) - 0.5) * 2 * WANDER;
      this.kept[k] = Math.min(this.kept[k], mix(long, 1, smooth(r - edge, r, d)));
    });
  }

  /** How long the grass is left there, 0 to 1. */
  cropped(x: number, z: number): number {
    return this.gap(this.kept, x, z);
  }

  slope(x: number, z: number): number {
    const d = 0.7;
    return Math.hypot(this.at(x + d, z) - this.at(x - d, z), this.at(x, z + d) - this.at(x, z - d)) / (2 * d);
  }

  inside(x: number, z: number, edge = 4): boolean {
    const most = this.map.wide / 2 - edge;
    return Math.abs(x) < most && Math.abs(z) < most;
  }

  /** Good ground for animals to live on: nearly level, and further than `by` from water, rails, lanes and houses. */
  quiet(x: number, z: number, by: number): boolean {
    return this.inside(x, z) && [this.toWater, this.toRail, this.toLane, this.toHome].every((list) => this.gap(list, x, z) > by) && this.slope(x, z) < 0.3;
  }
}
