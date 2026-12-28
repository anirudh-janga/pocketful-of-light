import { STILL, stand, times } from '../lib/matrix.ts';
import type { Mat4 } from '../lib/matrix.ts';
import { TAU, mix } from '../lib/numbers.ts';
// Legs that step. A foot on the ground moves back exactly as fast as the body moves on, so
// it stays where it was put; then it is lifted and swung forward.

/** For one foot: how far forward or back it is, and how high. `cycle` counts strides. */
export function footfall(cycle: number, stride: number, lift: number): { ahead: number; up: number } {
  const t = ((cycle % 1) + 1) % 1;
  const DOWN = 0.62; // the part of each stride a foot spends on the ground
  if (t < DOWN) return { ahead: mix(0.5, -0.5, t / DOWN) * stride * DOWN, up: 0 };
  const s = (t - DOWN) / (1 - DOWN);
  return { ahead: mix(-0.5, 0.5, s * s * (3 - 2 * s)) * stride * DOWN, up: Math.sin(s * Math.PI) * lift };
}

export interface Leg { x: number; hip: number; z: number; upper: number; lower: number; hind: boolean; beat: number }

/** The thigh and shin of one leg, so that its foot is where it should be. */
export function bend(leg: Leg, ahead: number, up: number, drop = 0): { upper: Mat4; lower: Mat4 } {
  const hipY = leg.hip - drop;
  const down = hipY - up;
  const reach = Math.min(Math.hypot(ahead, down), (leg.upper + leg.lower) * 0.9995);
  const lean = Math.atan2(ahead, down);
  const cos = (leg.upper ** 2 + reach ** 2 - leg.lower ** 2) / (2 * leg.upper * reach);
  const open = Math.acos(Math.min(1, Math.max(-1, cos)));
  const thigh = lean + (leg.hind ? open : -open); // a hock bends back, a knee bends forward
  const [kneeZ, kneeY] = [leg.z + Math.sin(thigh) * leg.upper, hipY - Math.cos(thigh) * leg.upper];
  const shin = Math.atan2(leg.z + Math.sin(lean) * reach - kneeZ, kneeY - (hipY - Math.cos(lean) * reach));
  return { upper: stand(leg.x, hipY, leg.z, 0, 1, -thigh), lower: stand(leg.x, kneeY, kneeZ, 0, 1, -shin) };
}

/** All four, from how far the animal has gone. */
export function fourLegs(legs: readonly Leg[], gone: number, going: number, stride: number, lift: number, drop = 0) {
  const upper: Mat4[] = [];
  const lower: Mat4[] = [];
  for (const leg of legs) {
    const f = footfall(gone / stride + leg.beat, stride, lift * going);
    const b = bend(leg, f.ahead * going, f.up, drop);
    upper.push(b.upper);
    lower.push(b.lower);
  }
  return { upper, lower };
}

/** All four tucked under an animal that has lain down, its hips lower by this much. */
export function fold(legs: readonly Leg[], low: number) {
  const [thigh, shin] = [1.35, -1.62];
  return {
    upper: legs.map((l) => stand(l.x * 1.15, l.hip - low, l.z - 0.04, 0, 1, -thigh)),
    lower: legs.map((l) => stand(l.x * 1.15, l.hip - low - Math.cos(thigh) * l.upper, l.z - 0.04 + Math.sin(thigh) * l.upper, 0, 1, -shin)),
  };
}

/** Turned about a joint. */
export const hinge = (x: number, y: number, z: number, pitch: number, turn = 0, roll = 0): Mat4 =>
  stand(x, y, z, turn, 1, pitch, roll);
export { STILL, TAU, times };
