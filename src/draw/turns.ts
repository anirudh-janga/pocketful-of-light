import type * as THREE from 'three';
// The wide picture of the shadows and the reflection in the lake each cost nearly as much as the view itself, and hardly
// change from one frame to the next. So a phone draws one of them in each frame. Shadows lie where they were drawn, so nothing trails
// behind as you move. A reflection does not: it moves with you, and one that rests can only be put nearly right (water.ts).
// So a stronger machine lets its shadows rest on a ride, but never the lake. After a jump both are drawn at once.
// A train that rolls past is quicker: its shadow would jerk along behind it, so then the shadows do not wait, and the
// lake has every third frame.
const FAR = 0.3; // units moved
const TURNED = 0.03; // so far across the picture, of 1. The reflection has a little to spare at its edges (mirror.ts)
const SUN = 0.9999;

export interface Seen { at: readonly number[]; way: readonly number[]; lens: number; sun: readonly number[] }
const dot = (a: readonly number[], b: readonly number[]): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const apart = (a: readonly number[], b: readonly number[]): number => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);

/** Exported for its test: whether the shadows drawn at `was` are of no more use. They do not care where you look. */
export const shadeOld = (was: Seen, now: Seen): boolean => apart(was.at, now.at) > FAR || dot(was.sun, now.sun) < SUN;
/** Exported for its test: whether the reflection is. */
export const waterOld = (was: Seen, now: Seen): boolean => apart(was.at, now.at) > FAR
  || apart(was.way, now.way) * now.lens > TURNED * 2 || Math.abs(now.lens / was.lens - 1) > 0.02;

export class Turns {
  /** whether the shadows may rest */
  shades = false;
  /** whether the reflection may */
  lake = false;
  private odd = false;
  private count = 0;
  private shade: Seen | null = null;
  private water: Seen | null = null;

  /** What is to be drawn in this frame. `rolling`: a train goes by, near you. */
  next(cam: THREE.PerspectiveCamera, sun: THREE.Vector3, rolling = false): { shade: boolean; water: boolean } {
    const m = cam.matrixWorld.elements;
    const lens = Math.max(cam.projectionMatrix.elements[0], cam.projectionMatrix.elements[5]);
    const now: Seen = { at: [m[12], m[13], m[14]], way: [m[8], m[9], m[10]], lens, sun: sun.toArray() };
    this.odd = !this.odd;
    this.count = (this.count + 1) % 3;
    const shade = !this.shades || this.odd || rolling || !this.shade || shadeOld(this.shade, now);
    const water = !this.lake || (rolling ? this.count === 0 : !this.odd) || !this.water || waterOld(this.water, now);
    if (shade) this.shade = now;
    if (water) this.water = now;
    return { shade, water };
  }
}
