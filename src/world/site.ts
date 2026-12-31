import { dice } from '../lib/dice.ts';
import type { Dice } from '../lib/dice.ts';
import { stand } from '../lib/matrix.ts';
import type { Mat4 } from '../lib/matrix.ts';
import type { Land } from '../map/land.ts';
import { seedAt } from '../core/thing.ts';
import type { Placement } from '../core/thing.ts';
// What a thing is handed when the world is being built: the land, and a way to be put
// down on it. It cannot reach anything else.
export interface Where { x: number; z: number; turn?: number; y?: number; look?: number; seed?: number; index?: number; size?: number; at?: Mat4 }
export interface Deck { a: readonly [number, number, number]; b: readonly [number, number, number]; half: number }
export interface Plot { x: number; z: number; turn: number; lane: string }

const SQUARE = 8;
/** How long grass is left, of 1: by a mower, and by teeth. Only the shortest is drawn clipped (style/shaders/turf.ts). */
const [MOWN, GRAZED] = [0.16, 0.24];

export class Site {
  readonly land: Land;
  readonly placed: Placement[] = [];
  /** floors to walk on that are not the ground: bridges, platforms */
  readonly decks: Deck[] = [];
  private readonly taken = new Map<string, { x: number; z: number; r: number; who: string }[]>();
  private who = '';

  constructor(land: Land) {
    this.land = land;
  }

  /** Whatever is put down next belongs to this thing. */
  as(who: string): this {
    this.who = who;
    return this;
  }

  dice(name: string): Dice {
    return dice(1977).part(this.land.map.id).part(this.who).part(name);
  }

  put(where: Where): Placement {
    const { x, z } = where;
    const y = where.y ?? this.land.at(x, z);
    const p: Placement = {
      thing: this.who, look: where.look ?? 0, seed: where.seed ?? seedAt(x, z), index: where.index ?? 0,
      at: where.at ?? stand(x, y, z, where.turn ?? 0, where.size ?? 1),
    };
    this.placed.push(p);
    return p;
  }

  /** `low`: it lies on the ground, so nothing may grow through it */
  deck(d: Deck, low = false): void {
    this.decks.push(d);
    if (low) this.land.floors.push({ ax: d.a[0], az: d.a[2], bx: d.b[0], bz: d.b[2], half: d.half });
  }

  /** Grass that is kept short by whoever lives there and eats it: shortest in the middle, longer little by little. */
  graze(x: number, z: number, r: number, long: number = GRAZED): void {
    this.land.shorten(x, z, r, long, r * 0.45);
  }

  /** A lawn, cut by hand, with an edge where the meadow begins. */
  mow(x: number, z: number, r: number): void {
    this.land.shorten(x, z, r, MOWN, 1);
  }

  /** On a lawn or cropped as short, where wild flowers would have been cut with the grass. */
  mown(x: number, z: number): boolean {
    return this.land.cropped(x, z) < GRAZED + 0.2;
  }

  /** Keeps others from being put here. */
  take(x: number, z: number, r: number): void {
    const key = `${Math.floor(x / SQUARE)},${Math.floor(z / SQUARE)}`;
    const list = this.taken.get(key);
    const spot = { x, z, r, who: this.who };
    if (list) list.push(spot);
    else this.taken.set(key, [spot]);
  }

  free(x: number, z: number, r: number): boolean {
    const [i, j] = [Math.floor(x / SQUARE), Math.floor(z / SQUARE)];
    for (let a = -1; a <= 1; a++) {
      for (let b = -1; b <= 1; b++) {
        for (const t of this.taken.get(`${i + a},${j + b}`) ?? []) {
          if (Math.hypot(t.x - x, t.z - z) < t.r + r) return false;
        }
      }
    }
    return true;
  }

  /** Clear of water, rails, lanes and homes by at least this much. */
  open(x: number, z: number, clear: number): boolean {
    const l = this.land;
    return l.inside(x, z) && [l.toWater, l.toRail, l.toLane, l.toHome].every((list) => l.gap(list, x, z) > clear);
  }

  /** Places for homes along the lanes, each facing its lane. */
  plots(radius: number): Plot[] {
    const l = this.land;
    const out: Plot[] = [];
    for (const lane of l.lanes) {
      const roll = this.dice(lane.name);
      const step = Math.max(9, Math.floor(lane.line.length / Math.max(1, lane.homes * 1.6)));
      let got = 0;
      for (let i = 5; i < lane.line.length - 4 && got < lane.homes; i += step) {
        const [a, b] = [lane.line[i - 1], lane.line[i + 1]];
        const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
        const d = Math.hypot(dx, dz);
        const first = roll.chance(0.5) ? 1 : -1;
        for (const side of [first, -first]) {
          const off = radius + 1.2 + roll.between(0, 1.2);
          const x = lane.line[i][0] - (dz / d) * side * off;
          const z = lane.line[i][1] + (dx / d) * side * off;
          const clear = l.gap(l.toWater, x, z) > radius + 1.6 && l.gap(l.toRail, x, z) > radius + 2.5
            && l.gap(l.toLane, x, z) > radius + 0.4 && l.slope(x, z) < 0.4;
          if (!clear || !this.free(x, z, radius + 1.2)) continue;
          out.push({ x, z, turn: Math.atan2((dz / d) * side, (-dx / d) * side) + roll.between(-0.1, 0.1), lane: lane.name });
          this.take(x, z, radius);
          got++;
          break;
        }
      }
    }
    return out;
  }

  /** Takes away all that belongs to one thing. */
  clear(who: string): void {
    for (let i = this.placed.length - 1; i >= 0; i--) if (this.placed[i].thing === who) this.placed.splice(i, 1);
    for (const [key, list] of this.taken) this.taken.set(key, list.filter((t) => t.who !== who));
  }
}
