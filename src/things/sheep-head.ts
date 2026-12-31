import type { Shaper } from '../core/shape.ts';
import { stand } from '../lib/matrix.ts';
import type { V3 } from '../lib/matrix.ts';
import { mix } from '../lib/numbers.ts';
import { fur, lerp } from './creature.ts';
// What makes a Valais Blacknose of a sheep's head: its horns and the mop of curls over its brow.

/** A horn leaves the brow, lies back over the ear and turns out to the side, and its tip lifts (references/wildlife/sheep-1). */
const HORN: readonly V3[] = [
  [-0.004, -0.004, 0.002], [0.012, 0.01, -0.009], [0.027, 0.013, -0.017], [0.041, 0.007, -0.018],
  [0.053, -0.002, -0.011], [0.065, -0.005, 0.001], [0.077, -0.001, 0.011], [0.086, 0.01, 0.015],
];
export function horn(s: Shaper, side: number): void {
  const many = (HORN.length - 1) * 2; // two rings to each bend: real horns are ribbed
  const on = (k: number): V3 => {
    const at = Math.min(HORN.length - 2, k >> 1);
    const [x, y, z] = lerp(HORN[at], HORN[at + 1], k / 2 - at);
    return [side * x, y, z];
  };
  for (let k = 0; k < many; k++) {
    const thick = mix(0.0125, 0.0035, k / many);
    s.tube(on(k), on(k + 1), thick, thick * 0.86, { color: k % 2 ? '#c3ad8b' : '#dcc9a6' }, 8);
  }
}

/** A mop of long ringlets that hang over the brow, longest in the middle, and stop short of the eyes. */
export function ringlets(s: Shaper, wool: string, shade: string): void {
  const d = s.dice('ringlets');
  for (let k = 0; k < 9; k++) {
    const across = (k - 4) / 4;
    const long = mix(0.021, 0.0135, Math.abs(across)) * d.between(0.9, 1.12);
    const at: V3 = [across * 0.034, 0.047 - long - Math.abs(across) * 0.004, 0.0405 - across * across * 0.02];
    s.frame(stand(...at, across * 0.8, 1, d.between(-0.08, 0.08), across * 0.22), () => {
      s.ball([0, 0, 0], [0.0068, long, 0.0068], fur(k % 3 === 1 ? shade : wool), 7, 5);
    });
  }
}
