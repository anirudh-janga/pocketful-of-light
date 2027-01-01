import type { Spot } from '../garden/geo.ts';
import { uOf, vOf } from '../garden/geo.ts';
// The picture frames on the walls: where each hangs, what somebody put into it, and how that lies in the picture from above.

export interface Frame {
  /** The back wall, or the left one. */
  wall: 'back' | 'left';
  /** Its middle: along the wall, and up. */
  x: number;
  z: number;
  /** How large the picture in it is. */
  w: number;
  h: number;
  /** How far it hangs before the wall. */
  out: number;
}
export interface Walls {
  left: number;
  back: number;
  frames: readonly Frame[];
}
type Corners = [Spot, Spot, Spot, Spot];

const PROUD = 0.026; // the mount lies this far before the wall

/** The corners of a frame's picture in the view: left top, right top, left bottom, right bottom. */
export function cornersOf(walls: Walls, f: Frame): Corners {
  const at = (side: number, up: number): Spot => {
    const along = f.x + (side * f.w) / 2;
    const z = f.z + (up * f.h) / 2;
    const [x, y] = f.wall === 'back' ? [along, walls.back - f.out - PROUD] : [walls.left + f.out + PROUD, along];
    return [uOf(x, y), vOf(x, y, z)];
  };
  return [at(-1, 1), at(1, 1), at(-1, -1), at(1, -1)];
}

/** Which frame is seen at a spot of the view, with a little room around each for a finger. */
export function frameAt(walls: Walls, u: number, v: number, more = 0.06): number {
  return walls.frames.findIndex((f) => {
    const [a, b, c] = cornersOf(walls, f);
    const [ex, ey, fx, fy] = [b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]];
    const k = ex * fy - ey * fx;
    const [x, y] = [u - a[0], v - a[1]];
    const s = (x * fy - y * fx) / k;
    const t = (ex * y - ey * x) / k;
    return s > -more / f.w && s < 1 + more / f.w && t > -more / f.h && t < 1 + more / f.h;
  });
}

/** The part of a picture that fills a frame, from 0 to 1: nothing is squeezed, what is too much is left out on both sides. */
export function fill(w: number, h: number, f: Frame): [x: number, y: number, w: number, h: number] {
  const wide = (w / h) * (f.h / f.w);
  return wide > 1 ? [(1 - 1 / wide) / 2, 0, 1 / wide, 1] : [0, (1 - wide) / 2, 1, wide];
}

const VERSION = 1;
/** Which picture is in which frame, as it is kept: a picture's id for each frame, or null. */
export function readFrames(text: string | null, many: number): (number | null)[] {
  const none = Array<number | null>(many).fill(null);
  try {
    const kept = JSON.parse(text ?? '') as { version?: number; pictures?: unknown };
    if (!Number.isInteger(kept?.version) || !Array.isArray(kept.pictures)) return none;
    const { pictures } = kept;
    return none.map((_, k) => (typeof pictures[k] === 'number' ? pictures[k] : null));
  } catch {
    return none;
  }
}
export const writeFrames = (pictures: readonly (number | null)[]): string => JSON.stringify({ version: VERSION, pictures });
