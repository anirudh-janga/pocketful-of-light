import type { V3 } from '../lib/matrix.ts';
import type { Level, Paint, Shaper } from './shape.ts';
// Shapes made in Blender by the scripts in blender/, kept as plain numbers. They are drawn
// through a Shaper like any other, so everything that is true of our shapes is true of them.
export interface Part {
  level: number;
  /** a name that the recipe has a paint for */
  paint: string;
  /** what it grows from */
  root: readonly number[];
  points: readonly number[];
  normals: readonly number[];
  /** three corners to a face */
  faces: readonly number[];
}
export interface Carving {
  madeBy: string;
  /** how many steps there are to a unit */
  step: number;
  /** each spot is a place on the surface and which way it faces: six numbers */
  variants: readonly { spots: readonly number[]; parts: readonly Part[] }[];
}
export interface Spot { at: V3; way: V3 }

const three = (list: readonly number[], k: number, by = 1): V3 => [list[k * 3] / by, list[k * 3 + 1] / by, list[k * 3 + 2] / by];

/** Draws one variant, each part in its own level. Gives back the spots it has marked for the recipe to use. */
export function carve(s: Shaper, { step, variants }: Carving, which: number, paints: Readonly<Record<string, Paint>>): Spot[] {
  const { parts, spots } = variants[which % variants.length];
  for (const { level, paint, root, points, normals, faces } of parts) {
    s.level(level as Level, () => {
      for (let f = 0; f < faces.length; f += 3) {
        const corners = [faces[f], faces[f + 1], faces[f + 2]];
        s.face(corners.map((k) => three(points, k, step)), paints[paint], three(root, 0, step), corners.map((k) => three(normals, k)));
      }
    });
  }
  return Array.from({ length: spots.length / 6 }, (_, k) => ({ at: three(spots, k * 2, step), way: three(spots, k * 2 + 1, 100) }));
}
