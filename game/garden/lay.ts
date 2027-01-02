import { clamp } from './geo.ts';
import type { Spot } from './geo.ts';
import type { Line, Place, Round } from './place.ts';
// Turns the description of a garden into a map of its ground: for every spot, how far it is from a path, a bed and the water.
// Below nothing is inside. The edges wander a little, because nobody cuts a lawn with a ruler.

const nearLine = (x: number, y: number, along: readonly Spot[]): number => {
  let best = Infinity;
  for (let i = 1; i < along.length; i++) {
    const [ax, ay] = along[i - 1];
    const dx = along[i][0] - ax;
    const dy = along[i][1] - ay;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return best;
};

/** A line through the same places without corners. */
function flowing(along: readonly Spot[], steps = 7): Spot[] {
  const at = (i: number): Spot => along[clamp(i, 0, along.length - 1)];
  const out: Spot[] = [];
  for (let i = 0; i < along.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const one = (k: 0 | 1): number =>
        0.5 *
        (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      out.push([one(0), one(1)]);
    }
  }
  return [...out, along[along.length - 1]];
}

/** Two distances become one, and where they meet the corner is rounded off. */
export const join = (a: number, b: number, soft: number): number => {
  const h = Math.max(soft - Math.abs(a - b), 0) / soft;
  return Math.min(a, b) - h * h * soft * 0.25;
};
export const wander = (x: number, y: number): number =>
  Math.sin(x * 1.7 + 1.3 * Math.sin(y * 1.1)) * 0.05 +
  Math.sin(y * 2.3 + 1.7 * Math.sin(x * 0.9)) * 0.045 +
  Math.sin(x * 5.1 - y * 4.3) * 0.014;

const patches = (x: number, y: number, all: readonly Round[], soft: number): number =>
  all.reduce((d, p) => join(d, Math.hypot(x - p.at[0], y - p.at[1]) - p.r, soft), 9);
const ways = (x: number, y: number, all: readonly Line[]): number =>
  all.reduce((d, p) => join(d, nearLine(x, y, p.along) - p.wide, 0.5), 9);

export interface Ground {
  /** Cells to a unit, and how many there are. */
  fine: number;
  wide: number;
  high: number;
  /** Four numbers a cell: distance from a path, a bed, the water, and one left free. */
  cells: Float32Array;
}

export function layGround(p: Place, fine = 8): Ground {
  const wide = Math.round((p.to[0] - p.from[0]) * fine);
  const high = Math.round((p.to[1] - p.from[1]) * fine);
  const cells = new Float32Array(wide * high * 4);
  const paths = p.paths.map((l) => ({ ...l, along: flowing(l.along) }));
  for (let j = 0, i = 0; j < high; j++) {
    for (let k = 0; k < wide; k++, i += 4) {
      const x = p.from[0] + (k + 0.5) / fine;
      const y = p.from[1] + (j + 0.5) / fine;
      const w = wander(x, y);
      cells[i] = ways(x, y, paths) + w;
      cells[i + 1] = patches(x, y, p.beds, 0.7) + w;
      cells[i + 2] = patches(x, y, p.water, 1.6) + w * 1.6;
    }
  }
  return { fine, wide, high, cells };
}

/** One of the three distances at a spot. */
export function measure(p: Place, g: Ground, what: 'path' | 'bed' | 'water', x: number, y: number): number {
  const k = clamp(Math.floor((x - p.from[0]) * g.fine), 0, g.wide - 1);
  const j = clamp(Math.floor((y - p.from[1]) * g.fine), 0, g.high - 1);
  return g.cells[(j * g.wide + k) * 4 + { path: 0, bed: 1, water: 2 }[what]];
}
