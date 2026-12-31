import type * as THREE from 'three';
// The two pictures of the shadows and the reflection in the lake cost together as much as the view itself, and hardly
// change from one frame to the next. So a phone draws one of them in each frame. They lie where they were
// drawn, and not on the screen, so nothing trails behind as you move. After a jump all are drawn at once.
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

export interface Due { wide: boolean; close: boolean; water: boolean }
type Picture = keyof Due;
const ORDER: readonly Picture[] = ['wide', 'close', 'water'];

export class Turns {
  on = false;
  private turn = 0;
  private readonly drawn: Partial<Record<Picture, Seen>> = {};

  /** What is to be drawn in this frame. */
  next(cam: THREE.PerspectiveCamera, sun: THREE.Vector3): Due {
    const m = cam.matrixWorld.elements;
    const lens = Math.max(cam.projectionMatrix.elements[0], cam.projectionMatrix.elements[5]);
    const now: Seen = { at: [m[12], m[13], m[14]], way: [m[8], m[9], m[10]], lens, sun: sun.toArray() };
    const whose = ORDER[this.turn++ % ORDER.length];
    const due: Due = { wide: false, close: false, water: false };
    for (const which of ORDER) {
      const was = this.drawn[which];
      const old = which === 'water' ? waterOld : shadeOld;
      due[which] = !this.on || which === whose || !was || old(was, now);
      if (due[which]) this.drawn[which] = now;
    }
    return due;
  }
}
