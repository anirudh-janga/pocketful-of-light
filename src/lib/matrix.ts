// Where a thing stands and which way it faces, as sixteen numbers in the order
// the graphics chip wants. Kept free of any drawing library.
export type V3 = readonly [x: number, y: number, z: number];
export type Mat4 = readonly number[];

export const STILL: Mat4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

/** Turned by `turn` about the upright, then `pitch` (nose down), then `roll`, and set down at a place. */
export function stand(x: number, y: number, z: number, turn = 0, size = 1, pitch = 0, roll = 0): Mat4 {
  const [cy, sy, cx, sx] = [Math.cos(turn), Math.sin(turn), Math.cos(pitch), Math.sin(pitch)];
  const [cz, sz] = [Math.cos(roll), Math.sin(roll)];
  return [
    (cy * cz + sy * sx * sz) * size, cx * sz * size, (-sy * cz + cy * sx * sz) * size, 0,
    (-cy * sz + sy * sx * cz) * size, cx * cz * size, (sy * sz + cy * sx * cz) * size, 0,
    sy * cx * size, -sx * size, cy * cx * size, 0,
    x, y, z, 1,
  ];
}

export function times(a: Mat4, b: Mat4): Mat4 {
  const out = new Array<number>(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
  }
  return out;
}

/** The way back, for a place that is turned and moved and no larger or smaller. */
export function back(m: Mat4): Mat4 {
  const to = (k: number): number => -(m[k] * m[12] + m[k + 1] * m[13] + m[k + 2] * m[14]);
  return [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, to(0), to(4), to(8), 1];
}

export function apply(m: Mat4, [x, y, z]: V3): V3 {
  return [
    m[0] * x + m[4] * y + m[8] * z + m[12],
    m[1] * x + m[5] * y + m[9] * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14],
  ];
}

export const minus = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a: V3, b: V3): V3 =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Bends what lies along z into part of a circle. `curve` is how far it turns, in radians, for each unit. */
export function bent([x, y, z]: V3, curve: number): V3 {
  const a = z * curve;
  if (Math.abs(curve) < 1e-6) return [x, y, z];
  return [(1 - Math.cos(a)) / curve + x * Math.cos(a), y, Math.sin(a) / curve - x * Math.sin(a)];
}
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function unit(a: V3): V3 {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}
