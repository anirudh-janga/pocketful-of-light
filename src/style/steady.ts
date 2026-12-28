import type { V3 } from '../lib/matrix.ts';
import { dot } from '../lib/matrix.ts';
// Where the middle of the shadow picture is. The picture is made of dots, and their edges
// only hold still if the dots stay on the same spots of ground. So the middle is a spot in
// the world, close to you, that the sun turns about. It moves only when you do, by whole dots.

/** The next middle, for someone standing at `at`. `side`, `up` and `sun` are at right angles; `size` is that of one dot. */
export function steady(middle: V3, at: V3, side: V3, up: V3, sun: V3, size: number): V3 {
  const off: V3 = [at[0] - middle[0], at[1] - middle[1], at[2] - middle[2]];
  const a = Math.round(dot(off, side) / size) * size;
  const b = Math.round(dot(off, up) / size) * size;
  const c = dot(off, sun); // towards the sun there are no dots to keep to
  return [0, 1, 2].map((k) => middle[k] + side[k] * a + up[k] * b + sun[k] * c) as unknown as V3;
}
