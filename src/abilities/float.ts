import { dice } from '../lib/dice.ts';
import { TAU } from '../lib/numbers.ts';
import type { Mat4 } from '../lib/matrix.ts';
import { stand } from '../lib/matrix.ts';
// Drifting about on water, never far from where it lives. Worked out from the time alone.
export interface Floating { x: number; y: number; z: number; seed: number; range: number }

export const afloat = (seed: number, at: Mat4, range: number): Floating =>
  ({ x: at[12], y: at[13], z: at[14], seed, range });

export function drift(s: Floating, time: number): { at: Mat4; dip: number } {
  const d = dice(s.seed);
  const [a, b, slow] = [d.next() * TAU, d.next() * TAU, d.between(0.05, 0.08)];
  const spot = (t: number): [number, number] => [
    s.x + Math.sin(t * slow + a) * s.range, s.z + Math.sin(t * slow * 1.7 + b) * s.range * 0.6];
  const [x, z] = spot(time);
  const [x2, z2] = spot(time + 0.4);
  const bob = Math.sin(time * 1.7 + a) * 0.006;
  const often = d.between(17, 29);
  const dip = Math.max(0, Math.sin((((time + a * 9) % often) / 5) * Math.PI) * (((time + a * 9) % often) < 5 ? 1 : 0));
  return { at: stand(x, s.y + bob, z, Math.atan2(x2 - x, z2 - z)), dip };
}
