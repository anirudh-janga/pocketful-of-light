import { STILL, apply, stand, times } from '../lib/matrix.ts';
import type { Mat4, V3 } from '../lib/matrix.ts';
import { TAU } from '../lib/numbers.ts';
// A leg of two bones: how it bends so that its foot is where it should be. Where that is, steps.ts says.

export interface Leg { x: number; hip: number; z: number; upper: number; lower: number; hind: boolean; beat: number }

interface Bones { upper: Mat4; lower: Mat4; foot: Mat4 }
/** The thigh and shin of one leg, from its hip to its foot. A foot out of reach is only pointed at. */
export function bend(leg: Leg, hip: V3, foot: V3): { upper: Mat4; lower: Mat4 } {
  const [out, down, ahead] = [foot[0] - hip[0], hip[1] - foot[1], foot[2] - hip[2]];
  const long = Math.hypot(out, down);
  const reach = Math.min(Math.hypot(ahead, long), (leg.upper + leg.lower) * 0.9995);
  const lean = Math.atan2(ahead, long);
  const cos = (leg.upper ** 2 + reach ** 2 - leg.lower ** 2) / (2 * leg.upper * reach);
  const open = Math.acos(Math.min(1, Math.max(-1, cos)));
  const thigh = lean + (leg.hind ? open : -open); // a hock bends back, a knee bends forward
  const [kneeZ, kneeY] = [Math.sin(thigh) * leg.upper, -Math.cos(thigh) * leg.upper];
  const shin = Math.atan2(Math.sin(lean) * reach - kneeZ, kneeY + Math.cos(lean) * reach);
  const side = stand(...hip, 0, 1, 0, Math.atan2(out, down)); // the whole leg swings out from the hip
  return { upper: times(side, stand(0, 0, 0, 0, 1, -thigh)), lower: times(side, stand(0, kneeY, kneeZ, 0, 1, -shin)) };
}

/** Where a foot belongs as seen from the body, which way is straight up from the ground there, how far it points to one
 * side, and how high it is in its step, 0 to 1. */
export interface Hold { at: V3; up: V3; turn: number; lifted: number }

/** A leg with a foot of its own at the end, whose ankle is this `high`. The foot lies flat, and hangs by its toes when lifted. */
export function onFoot(leg: Leg, hip: V3, { at: [x, y, z], up, turn, lifted }: Hold, high: number, hang = 0.7): Bones {
  const { upper, lower } = bend(leg, hip, [x + up[0] * high, y + up[1] * high, z + up[2] * high]);
  const ankle = apply(lower, [0, -leg.lower, 0]);
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const [side, front] = [up[0] * c - up[2] * s, up[0] * s + up[2] * c]; // the slope, as the foot itself meets it
  return { upper, lower, foot: hinge(...ankle, Math.atan2(front, up[1]) + lifted * hang, turn, -Math.asin(Math.max(-1, Math.min(1, side)))) };
}

/** The bones of several legs, thigh by thigh and shin by shin, as a pose lists them. */
export const limbs = (all: readonly Bones[]) => (
  { upper: all.map((b) => b.upper), lower: all.map((b) => b.lower), foot: all.map((b) => b.foot) });

/** All four tucked under an animal that has lain down, its hips lower by this much. */
export function fold(legs: readonly Leg[], low: number) {
  const [thigh, shin] = [1.35, -1.62];
  const lower = legs.map((l) => stand(l.x * 1.15, l.hip - low - Math.cos(thigh) * l.upper, l.z - 0.04 + Math.sin(thigh) * l.upper, 0, 1, -shin));
  return {
    upper: legs.map((l) => stand(l.x * 1.15, l.hip - low, l.z - 0.04, 0, 1, -thigh)), lower,
    foot: legs.map((l, k) => times(lower[k], stand(0, -l.lower, 0))),
  };
}

/** Turned about a joint. */
export const hinge = (x: number, y: number, z: number, pitch: number, turn = 0, roll = 0): Mat4 =>
  stand(x, y, z, turn, 1, pitch, roll);
export { STILL, TAU, times };
