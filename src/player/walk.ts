import { smooth } from '../lib/numbers.ts';
import { apply } from '../lib/matrix.ts';
import { offLine } from '../map/land.ts';
import type { Land } from '../map/land.ts';
import type { Deck, Site } from '../world/site.ts';
import type { World } from '../world/world.ts';
// Where you can go on foot. Numbers only: the tests walk the land by these same rules.
export const EYE = 0.55; // 1.65 m
export const PACE = 0.95; // units a second: an easy walk is 1.4 m/s, and this is a small island, so twice that
const CLIMB = 0.42; // the highest step up
const STEEP = 1.15; // about 50 degrees
const BODY = 0.16;

const BESIDE = 0.11; // you turn your shoulder to go through a gate

/** What you cannot walk through: a wall from a to b, or a round thing, whose ends are one. `r` is how near your middle can come. */
interface Solid { ax: number; az: number; bx: number; bz: number; r: number }
const SQUARE = 6;

export class Paths {
  private readonly land: Land;
  private readonly decks: readonly Deck[];
  private solids = new Map<string, Solid[]>();

  constructor(site: Site) {
    this.land = site.land;
    this.decks = site.decks;
  }

  /** Learns what stands where. */
  learn(world: World): this {
    this.solids = new Map();
    for (const { thing, placement: p } of world.beings) {
      if (thing.where) continue; // animals step aside, and trains keep to their rails
      const [x, z] = [p.at[12], p.at[14]];
      if (thing.solid) this.block({ ax: x, az: z, bx: x, bz: z, r: thing.solid * Math.hypot(p.at[0], p.at[1], p.at[2]) + BODY });
      for (const [ax, az, bx, bz] of thing.walls ?? []) {
        const [a, b] = [apply(p.at, [ax, 0, az]), apply(p.at, [bx, 0, bz])];
        this.block({ ax: a[0], az: a[2], bx: b[0], bz: b[2], r: BESIDE });
      }
    }
    return this;
  }
  private block(s: Solid): void {
    const square = (v: number): number => Math.floor(v / SQUARE);
    for (let i = square(Math.min(s.ax, s.bx) - s.r); i <= square(Math.max(s.ax, s.bx) + s.r); i++) {
      for (let j = square(Math.min(s.az, s.bz) - s.r); j <= square(Math.max(s.az, s.bz) + s.r); j++) {
        const key = `${i},${j}`;
        this.solids.set(key, [...(this.solids.get(key) ?? []), s]);
      }
    }
  }

  /** How high your feet are here, or null where there is only water. */
  floor(x: number, z: number, from: number): number | null {
    let best: number | null = this.land.gap(this.land.toWater, x, z) > 0.12 ? this.land.at(x, z) : null;
    for (const d of this.decks) {
      const [dx, dz] = [d.b[0] - d.a[0], d.b[2] - d.a[2]];
      const long = Math.hypot(dx, dz);
      const along = ((x - d.a[0]) * dx + (z - d.a[2]) * dz) / long;
      const side = Math.abs((x - d.a[0]) * dz - (z - d.a[2]) * dx) / long;
      if (along < -0.1 || along > long + 0.1 || side > d.half) continue;
      const y = d.a[1] + (d.b[1] - d.a[1]) * Math.min(1, Math.max(0, along / long));
      if (y - from <= CLIMB && (best === null || y > best)) best = y;
    }
    return best;
  }

  private open(x: number, z: number, fromX: number, fromZ: number): boolean {
    for (const s of this.solids.get(`${Math.floor(x / SQUARE)},${Math.floor(z / SQUARE)}`) ?? []) {
      const gap = offLine(x, z, s.ax, s.az, s.bx, s.bz);
      if (gap < s.r && gap <= offLine(fromX, fromZ, s.ax, s.az, s.bx, s.bz)) return false; // you may always walk out
    }
    return true;
  }

  /** Can you take this step? Gives the new height, or null. */
  step(x: number, y: number, z: number, toX: number, toZ: number): number | null {
    if (!this.land.inside(toX, toZ) || !this.open(toX, toZ, x, z)) return null;
    const floor = this.floor(toX, toZ, y);
    if (floor === null) return null;
    const up = floor - y;
    const far = Math.hypot(toX - x, toZ - z);
    return up <= CLIMB && (up < 0.12 || up / Math.max(far, 0.1) < STEEP || up <= CLIMB * 0.99 && far > 0.02 && this.onDeck(toX, toZ, floor)) ? floor : null;
  }
  private onDeck(x: number, z: number, y: number): boolean {
    return y > this.land.at(x, z) + 0.05;
  }

  /** Walks, sliding along whatever is in the way. */
  walk(at: { x: number; y: number; z: number }, dx: number, dz: number): { x: number; y: number; z: number; moved: number } {
    const long = Math.hypot(dx, dz);
    if (long < 1e-6) return { ...at, moved: 0 };
    for (const turn of [0, 0.5, -0.5, 1, -1, 1.35, -1.35]) {
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const by = smooth(1.8, 0, Math.abs(turn));
      const x = at.x + (dx * c - dz * s) * by;
      const z = at.z + (dx * s + dz * c) * by;
      const y = this.step(at.x, at.y, at.z, x, z);
      if (y !== null) return { x, y, z, moved: long * by };
    }
    return { ...at, moved: 0 };
  }
}
