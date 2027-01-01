import type * as THREE from 'three';
// The wide picture of the shadows costs nearly as much as the view itself, and hardly changes from one frame to the next. So a
// phone, and any machine on a ride, draws it every second frame. Shadows lie where they were drawn, so nothing trails behind as you
// move. After a jump they are drawn at once. A train that rolls past is quicker: its shadow would jerk along behind it, so then
// they do not wait.
const FAR = 0.3; // units moved
const SUN = 0.9999;

export interface Seen { at: readonly number[]; sun: readonly number[] }
const dot = (a: readonly number[], b: readonly number[]): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const apart = (a: readonly number[], b: readonly number[]): number => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);

/** Exported for its test: whether the shadows drawn at `was` are of no more use. They do not care where you look. */
export const shadeOld = (was: Seen, now: Seen): boolean => apart(was.at, now.at) > FAR || dot(was.sun, now.sun) < SUN;

export class Turns {
  on = false;
  private odd = false;
  private shade: Seen | null = null;

  /** Whether the shadows are to be drawn in this frame. `rolling`: a train goes by, near you. */
  next(cam: THREE.PerspectiveCamera, sun: THREE.Vector3, rolling = false): boolean {
    const m = cam.matrixWorld.elements;
    const now: Seen = { at: [m[12], m[13], m[14]], sun: sun.toArray() };
    this.odd = !this.odd;
    const due = !this.on || this.odd || rolling || !this.shade || shadeOld(this.shade, now);
    if (due) this.shade = now;
    return due;
  }
}
