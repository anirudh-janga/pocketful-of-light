import type { Plant } from './beds.ts';
import type { Flower } from './flowers.ts';
import { clamp } from './geo.ts';
import type { Spot } from './geo.ts';
import { join, wander } from './lay.ts';
import type { Ground } from './lay.ts';
import type { Place, Round } from './place.ts';
// What the player changes about the ground itself: ponds and paths. Each stroke leaves a row of round patches that flow into one another.
// A patch is kept like a flower, and how large it is takes the place of its color.

export interface Dug {
  id: string;
  name: string;
  /** Which of the ground's distances it changes. */
  cell: 0 | 2;
  /** How far a patch reaches from its middle: small, middling, large. */
  sizes: readonly number[];
  /** How softly it flows into what was there before. */
  soft: number;
}
export const DUG: readonly Dug[] = [
  { id: 'pond', name: 'Pond', cell: 2, sizes: [0.75, 1.15, 1.8], soft: 1.1 },
  { id: 'path', name: 'Garden path', cell: 0, sizes: [0.34, 0.5, 0.75], soft: 0.5 },
];
const byId = new Map(DUG.map((d) => [d.id, d]));
export const dugOf = (id: string): Dug | undefined => byId.get(id);
export const sizeOf = (d: Dug, p: Plant): number => d.sizes[clamp(p.color, 0, d.sizes.length - 1)];
/** How far a stroke goes until the next patch. */
export const apartOf = (r: number): number => Math.max(0.2, r * 0.4);

/** The same words the flowers are described with. */
export const diggable = (d: Dug): Flower => ({
  id: d.id,
  name: d.name,
  latin: '',
  native: '',
  region: '',
  seasons: [],
  home: 'land',
  height: [],
  apart: 1,
  colors: [''],
  sheet: [],
  dug: d,
});

const PAST = 1.6; // farther from a patch than this, nobody can tell that it is there
export type Rows = [from: number, to: number];

/** The ground as the place describes it, with all that was dug since. */
export class Earth {
  /** Where there is water now. */
  ponds: Round[];
  private readonly place: Place;
  private readonly ground: Ground;
  private readonly before: Float32Array;

  constructor(place: Place, ground: Ground) {
    this.place = place;
    this.ground = ground;
    this.before = ground.cells.slice();
    this.ponds = place.water;
  }

  /** Lays the ground anew round the patches that came or went. Says which rows of it are different now, or null. */
  change(all: readonly Plant[], about: readonly Plant[]): Rows | null {
    const { fine, wide, high, cells } = this.ground;
    const dug = all.flatMap((p) => {
      const d = dugOf(p.id);
      return d ? [{ x: p.x, y: p.y, r: sizeOf(d, p), cell: d.cell, soft: d.soft }] : [];
    });
    this.ponds = [...this.place.water, ...dug.filter((d) => d.cell === 2).map(({ x, y, r }) => ({ at: [x, y] as Spot, r }))];
    const changed = about.filter((p) => dugOf(p.id));
    if (!changed.length) return null;
    const [x0, y0] = this.place.from;
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of changed) {
      const r = sizeOf(dugOf(p.id)!, p) + PAST;
      box[0] = Math.min(box[0], p.x - r);
      box[1] = Math.min(box[1], p.y - r);
      box[2] = Math.max(box[2], p.x + r);
      box[3] = Math.max(box[3], p.y + r);
    }
    const [i0, i1] = [box[0], box[2]].map((x) => clamp(Math.floor((x - x0) * fine), 0, wide - 1));
    const [j0, j1] = [box[1], box[3]].map((y) => clamp(Math.floor((y - y0) * fine), 0, high - 1));
    const near = dug.filter(
      (d) => d.x + d.r + PAST > box[0] && d.x - d.r - PAST < box[2] && d.y + d.r + PAST > box[1] && d.y - d.r - PAST < box[3],
    );
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const at = (j * wide + i) * 4;
        const [x, y] = [x0 + (i + 0.5) / fine, y0 + (j + 0.5) / fine];
        for (const d of DUG) {
          let least = Infinity;
          for (const p of near) if (p.cell === d.cell) least = Math.min(least, Math.hypot(x - p.x, y - p.y) - p.r);
          const was = this.before[at + d.cell];
          cells[at + d.cell] = least < PAST ? join(was, least + wander(x, y) * (d.cell === 2 ? 1.6 : 1), d.soft) : was;
        }
      }
    }
    return [j0, j1 + 1];
  }
}
