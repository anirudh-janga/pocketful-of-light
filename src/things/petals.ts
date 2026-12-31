import type { Shaper } from '../core/shape.ts';
import type { Paint } from '../core/shape.ts';
import type { Dice } from '../lib/dice.ts';
import type { Mat4, V3 } from '../lib/matrix.ts';
import { cross, dot, minus, unit } from '../lib/matrix.ts';
import { TAU } from '../lib/numbers.ts';
// What flowers and their leaves are drawn from. The way petals curve along their length and are
// cupped across it, and bells turned in one piece, come from Sunday Garden, our other game; here they
// are plump and plain, coloured in flat steps like the rest of the drawing.

export const plant = (color: string): Paint => ({ color, kind: 'flower' });
export const GOLDEN = 2.39996; // radians from one leaf or floret to the next, as most plants set them

export const GREEN = '#6f9a45';
export const DEEP = '#55803a';

/** What one plant is drawn with. `k` is which one in the bunch it is. */
export interface Plant { s: Shaper; d: Dice; at: V3; tall: number; k: number; lone: boolean }

export const pick = <T>(list: readonly T[], k: number): T => list[k % list.length];
export const round = (a: number, out: number, y = 0): V3 => [Math.sin(a) * out, y, Math.cos(a) * out];
export const add = (a: V3, b: V3, by = 1): V3 => [a[0] + b[0] * by, a[1] + b[1] * by, a[2] + b[2] * by];
const same = (a: V3, b: V3): boolean => Math.hypot(...minus(a, b)) < 1e-6;

/** Close detail inside the frame `m`. It grows out of the stem at the height where it sits. */
export function close({ s, at }: Plant, m: Mat4, draw: () => void): void {
  s.level(3, () => s.growFrom([at[0], m[13], at[2]], () => s.frame(m, draw)));
}

/** A frame at a spot whose y is the way something faces, turned about that by `roll`. */
export function facing(at: V3, way: V3, roll = 0): Mat4 {
  const y = unit(way);
  const side = unit(cross(Math.abs(y[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0], y));
  const up = cross(side, y);
  const [c, s] = [Math.cos(roll), Math.sin(roll)];
  const x: V3 = [side[0] * c + up[0] * s, side[1] * c + up[1] * s, side[2] * c + up[2] * s];
  const z = cross(x, y);
  return [...x, 0, ...y, 0, ...z, 0, ...at, 1];
}

/** Which way is up, as seen from inside a frame. */
export const skyIn = (m: Mat4): V3 => unit([m[1], m[5], m[9]]);

/** A thin sheet through rows of spots, seen from both sides. Both are lit as the upper one is, as light
 * comes through a petal. Each row has its own colour. `sky` is up, and `soft` is how far
 * it is lit from there whichever way it lies. */
export function sheet(s: Shaper, rows: readonly (readonly V3[])[], colors: readonly string[], sky: V3 = [0, 1, 0], soft = 0.4): void {
  const last = rows.length - 1;
  const wide = (i: number): boolean => !same(rows[i][0], rows[i][rows[i].length - 1]);
  const normal = (i: number, j: number): V3 => {
    const r = rows[wide(i) ? i : i ? i - 1 : 1]; // a point has no width of its own
    const across = minus(r[Math.min(j + 1, r.length - 1)], r[Math.max(j - 1, 0)]);
    const n = unit(cross(minus(rows[Math.min(i + 1, last)][j], rows[Math.max(i - 1, 0)][j]), across));
    const side = dot(n, sky) < 0 ? -1 : 1;
    return unit([n[0] * side + sky[0] * soft, n[1] * side + sky[1] * soft, n[2] * side + sky[2] * soft]);
  };
  for (let i = 0; i < last; i++) {
    const paint = plant(colors[Math.min(i, colors.length - 1)]);
    for (let j = 0; j + 1 < rows[i].length; j++) {
      const four = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const;
      const kept = four.filter(([a, b], k) => {
        const [c, d] = four[(k + 1) % 4];
        return !same(rows[a][b], rows[c][d]);
      });
      if (kept.length < 3) continue;
      const at = kept.map(([a, b]) => rows[a][b]);
      const n = kept.map(([a, b]) => normal(a, b));
      s.face(at, paint, at[0], n);
      s.face([...at].reverse(), paint, at[0], [...n].reverse());
    }
  }
}

/** How wide a petal is along its length: how far along, and how wide. */
const OUTLINE = {
  round: [[0, 0.3], [0.45, 0.94], [0.82, 0.86], [1, 0.36]],
  small: [[0, 0.4], [0.66, 1], [1, 0.6]],
  heart: [[0, 0.2], [0.5, 0.8], [0.86, 1], [1, 0.66]],
  point: [[0, 0.35], [0.42, 1], [1, 0]],
  strap: [[0, 0.6], [0.55, 1], [1, 0]],
} as const;
export interface Petal {
  long: number; wide: number; tip?: keyof typeof OUTLINE;
  /** how far from the flower's own axis it leans, in radians, at its foot and at its tip */
  open: number; curl?: number;
  /** how far its sides are lifted */
  cup?: number;
  /** from the foot to the tip */
  colors: readonly string[];
  /** two halves with a fold between, or one plain sheet */
  plain?: boolean;
  /** how far from the axis it is fixed */
  out?: number;
  /** which way is up, for a flower that does not look there, and how far it is lit from there */
  sky?: V3;
  soft?: number;
}
/** Any spot on a petal: `t` along it, `across` from -1 to 1, where it is `w` of its full width. */
export function onPetal(turn: number, p: Petal): (t: number, w: number, across: number) => V3 {
  const { long, wide, open, curl = open, cup = 0.15, tip = 'round' } = p;
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
  return (t, w, across) => {
    const a = open + (curl - open) * t * 0.5; // so far along, the mean of the way it leans
    const lift = cup * wide * 0.5 * across * across * w;
    const lean = open + (curl - open) * t;
    const [r, y] = [(p.out ?? 0) + Math.sin(a) * long * t - Math.cos(lean) * lift, Math.cos(a) * long * t + Math.sin(lean) * lift];
    const x = across * w * wide * 0.5;
    const notch = tip === 'heart' && t === 1 && across === 0 ? 0.9 : 1;
    return [sin * r * notch + cos * x, y, cos * r * notch - sin * x];
  };
}
/** One petal, or a leaf: it leaves the middle of the frame along z and opens away from y. */
export function petal(s: Shaper, turn: number, p: Petal): void {
  const spot = onPetal(turn, p);
  sheet(s, OUTLINE[p.tip ?? 'round'].map(([t, w]) => (p.plain ? [-1, 1] : [-1, 0, 1]).map((u) => spot(t, w, u))), p.colors, p.sky, p.soft);
}
export function ring(s: Shaper, many: number, from: number, p: Petal): void {
  for (let k = 0; k < many; k++) petal(s, from + (k / many) * TAU, p);
}

/** A pale line down the middle of each leaf in a ring, a hair over them. */
export const ribs = (s: Shaper, many: number, from: number, blade: Petal, color: string): void =>
  s.frame(facing([0, 0.0016, 0], [0, 1, 0]), () => ring(s, many, from, { ...blade, wide: blade.wide * 0.09, cup: 0, plain: true, colors: [color] }));

export interface Bell { rings: readonly (readonly [r: number, y: number])[]; sides: number; colors: readonly string[]; inside?: string
  /** how far the rim runs out in lobes */
  lobe?: number }
/** Something hollow, turned about y: a bell, a sleeve, a trumpet. `inside` is the colour of its throat. */
export function bell(s: Shaper, { rings, sides, colors, inside, lobe = 0 }: Bell): void {
  const last = rings.length - 1;
  const spot = (i: number, j: number): V3 => {
    const [r, y] = rings[i];
    const more = i === last ? (j % 2 ? -lobe : lobe) : 0;
    const a = (j / sides) * TAU;
    return [Math.sin(a) * (r + more * 0.6), y + more, Math.cos(a) * (r + more * 0.6)];
  };
  const out = (i: number, j: number): V3 => {
    const [a, b] = [rings[Math.max(0, i - 1)], rings[Math.min(last, i + 1)]];
    const [dr, dy, turn] = [b[0] - a[0], b[1] - a[1], (j / sides) * TAU];
    return unit([Math.sin(turn) * dy, -dr, Math.cos(turn) * dy]);
  };
  // The lining meets the outside at the rim only. Where both were in one place, dots of it showed along the edge.
  const lining = (i: number, j: number): V3 => {
    const [x, y, z] = spot(i, j);
    const by = i === last ? 1 : 0.93;
    return [x * by, y, z * by];
  };
  for (let i = 0; i < last; i++) {
    for (let j = 0; j < sides; j++) {
      const four = ([[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]] as const).filter(([a], k) => rings[a][0] > 1e-6 || k % 2 === 0);
      const at = four.map(([a, b]) => spot(a, b));
      s.face(at, plant(colors[Math.min(i, colors.length - 1)]), at[0], four.map(([a, b]) => out(a, b)));
      if (!inside || i < last - 1) continue; // only the mouth is seen into; a floor closes the rest
      s.face(four.map(([a, b]) => lining(a, b)).reverse(), plant(inside), at[0]);
    }
  }
  if (inside) s.face(Array.from({ length: sides }, (_, j) => lining(last - 1, j)), plant(inside), [0, 0, 0]);
}

/** A stem along a smooth bow from one spot to another; gives back any spot along it. */
export function stem(s: Shaper, from: V3, to: V3, bow: V3, thick: number, color: string, joints = 3): (t: number) => V3 {
  const at = (t: number): V3 => add([0, 1, 2].map((k) => from[k] + (to[k] - from[k]) * t) as unknown as V3, bow, Math.sin(t * Math.PI));
  for (let k = 0; k < joints; k++) {
    const [a, b] = [k / joints, (k + 1) / joints];
    s.tube(at(a), at(b), thick * (1 - a * 0.4), thick * (1 - b * 0.4), plant(color), 4, false);
  }
  return at;
}

/** One leaf from a spot, `rise` radians above level, arching over. */
export function leaf(s: Shaper, at: V3, turn: number, rise: number, long: number, wide: number, color: string, more: Partial<Petal> = {}): void {
  const open = Math.PI / 2 - rise;
  s.frame([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...at, 1], () => {
    petal(s, turn, { long, wide, open, curl: open + 0.6, tip: 'point', cup: 0.35, colors: [color], ...more });
  });
}
