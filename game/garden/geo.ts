// How a garden lies in the picture: seen from above at a slant, as everywhere in the painted game.
// x runs along the house, y away from it, z up. In the picture u is to the right and v is up, in the same units.
const TURN = Math.PI / 6;
const DOWN = (40 * Math.PI) / 180;
export const RX = Math.cos(TURN);
export const RY = Math.sin(TURN);
export const SLANT = Math.sin(DOWN);
export const RISE = Math.cos(DOWN);

export type Spot = readonly [x: number, y: number];

export const clamp = (x: number, a: number, b: number): number => (x < a ? a : x > b ? b : x);
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const ease = (t: number): number => t * t * (3 - 2 * t);
export const turned = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

export const uOf = (x: number, y: number): number => x * RX + y * RY;
/** How far off something stands, as the eye sees it: whatever is nearer is drawn over it. */
export const farOf = (x: number, y: number): number => y * RX - x * RY;
export const vOf = (x: number, y: number, z = 0): number => farOf(x, y) * SLANT + z * RISE;
/** The place on the ground that is seen at u, v. */
export function groundAt(u: number, v: number): Spot {
  const g = v / SLANT;
  return [u * RX - g * RY, u * RY + g * RX];
}

/** Numbers that look like chance, and are the same each time for the same seed. */
export function chance(seed: number): () => number {
  let a = (Math.imul(seed, 2654435761) ^ 0x9e3779b9) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
