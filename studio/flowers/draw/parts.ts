import type { Color, Vector3 } from 'three';
import { colour, through } from './frame.ts';
import type { Frame, Kit } from './frame.ts';
import type { Corner, Hold } from './mesh.ts';
import { floretPetals } from './petals.ts';
import type { FloretShape } from './petals.ts';
import { bead } from './stems.ts';

/** The parts that flowers are drawn from, in one place for the recipes. */
export { Frame, GOLD, UP, V, ballDir, clamp, colour } from './frame.ts';
export type { Kit } from './frame.ts';
export { petal, ring, whorls } from './petals.ts';
export type { PetalShape } from './petals.ts';
export { bud, disc, speck, studded, turned } from './turned.ts';
export { cane, stalk, stamens, thread } from './stems.ts';
export { calyx, kite, oval } from './leaves.ts';

/** A tiny flower of a head: a flat star or saucer of a few petals with an eye. */
export function floret(k: Kit, F: Frame, o: FloretShape) {
  floretPetals(k, F, o);
  if (o.eye) bead(k, F.o.clone(), F.y, o.r * (o.eyeR ?? 0.17), 0.9, { petal: false, color: colour(o.eye), kind: 'grain' }, 1);
}

/** How a corner is colored: `[shade, edge, own]`. */
export type Paint = [number, number, Color?];
export interface Point {
  p: Vector3;
  n: Vector3;
  c: Paint;
}
export interface Hinge {
  hinge?: Vector3;
  axis?: Vector3;
  close?: number;
  petal?: boolean;
  color?: Color;
}
/** One triangle, for the recipes that set their own. */
export function tri(k: Kit, a: Point, b: Point, c: Point, o: Hinge) {
  k.m.tri(a.p, b.p, c.p, {
    color: o.color ?? colour('#ffffff'),
    petal: o.petal ?? true,
    hinge: o.hinge,
    axis: o.axis,
    close: o.close,
    shade: [a.c[0], b.c[0], c.c[0]],
    edge: [a.c[1], b.c[1], c.c[1]],
    own: [a.c[2], b.c[2], c.c[2]],
  });
}

/** A smooth surface through a few rows of points, `more` times as fine as they are. */
export function smooth(k: Kit, rows: Point[][], h: Hinge & { kind?: Hold['kind'] }, more = 4) {
  const [m, n] = [rows.length - 1, rows[0].length - 1];
  const f = Math.max(1, Math.round(more * k.fine));
  const grid = (pick: (q: Point) => number) => {
    const all = rows.map((r) => r.map(pick));
    return (i: number, j: number) =>
      through(
        all.map((r) => through(r, j)),
        i,
      );
  };
  const [x, y, z] = [grid((q) => q.p.x), grid((q) => q.p.y), grid((q) => q.p.z)];
  const [shade, edge, mix] = [grid((q) => q.c[0]), grid((q) => q.c[1]), grid((q) => (q.c[2] ? 1 : 0))];
  const at = (i: number, j: number): Corner => {
    const own =
      rows[Math.round(i)][Math.round(j)].c[2] ?? rows[Math.floor(i)][Math.floor(j)].c[2] ?? rows[Math.ceil(i)][Math.ceil(j)].c[2];
    const p = rows[0][0].p.clone().set(x(i, j), y(i, j), z(i, j));
    return {
      p,
      shade: shade(i, j),
      edge: edge(i, j),
      own,
      mix: own ? Math.min(1, Math.max(0, mix(i, j))) : 0,
      t: i / m,
      w: (j / n) * 2 - 1,
    };
  };
  k.m.sheet(
    Array.from({ length: m * f + 1 }, (_, i) => Array.from({ length: n * f + 1 }, (_, j) => at(i / f, j / f))),
    h,
  );
}
