import type { Eye } from './pictures.ts';
import { clamp, groundAt } from './geo.ts';
import type { Spot } from './geo.ts';
// Fingers and mouse on the picture. One finger taps, or drags: what a drag does is up to whoever listens. Two fingers move and zoom.
const FAR = 9; // a finger that moved less than this, in points, has tapped

export interface Hears {
  tap(at: Spot): void;
  /** One finger went down and starts to drag. True if the drag is taken, so the view stays where it is. */
  grab(at: Spot): boolean;
  drag(at: Spot): void;
  drop(): void;
  moved(du: number, dv: number): void;
  zoom(by: number): void;
}

export class Hands {
  private readonly down = new Map<number, [number, number]>();
  private start: [number, number] = [0, 0];
  private state: 'tap' | 'look' | 'hold' = 'tap';
  private apart = 0;

  private readonly view: HTMLCanvasElement;
  private readonly eye: () => Eye & { scale: number };
  private readonly hears: Hears;

  constructor(view: HTMLCanvasElement, eye: () => Eye & { scale: number }, hears: Hears) {
    this.view = view;
    this.eye = eye;
    this.hears = hears;
    view.addEventListener('pointerdown', (e) => this.press(e));
    view.addEventListener('pointermove', (e) => this.move(e));
    for (const k of ['pointerup', 'pointercancel'] as const) view.addEventListener(k, (e) => this.lift(e, k === 'pointerup'));
    view.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        hears.zoom(Math.exp(-e.deltaY * 0.0016));
      },
      { passive: false },
    );
  }

  /** The place on the ground under a point of the screen. */
  private spot(x: number, y: number): Spot {
    const { u, v, scale } = this.eye();
    return groundAt(u + (x - this.view.clientWidth / 2) / scale, v - (y - this.view.clientHeight / 2) / scale);
  }

  private press(e: PointerEvent): void {
    this.view.setPointerCapture(e.pointerId);
    this.down.set(e.pointerId, [e.clientX, e.clientY]);
    this.apart = 0;
    if (this.down.size === 1) {
      this.start = [e.clientX, e.clientY];
      this.state = 'tap';
      return;
    }
    if (this.state === 'hold') this.hears.drop();
    this.state = 'look';
  }

  private move(e: PointerEvent): void {
    const last = this.down.get(e.pointerId);
    if (!last) return;
    const many = this.down.size;
    const { scale } = this.eye();
    this.down.set(e.pointerId, [e.clientX, e.clientY]);
    if (this.state === 'tap') {
      if (Math.hypot(e.clientX - this.start[0], e.clientY - this.start[1]) < FAR) return;
      this.state = this.hears.grab(this.spot(...this.start)) ? 'hold' : 'look';
    }
    if (this.state === 'hold') {
      this.hears.drag(this.spot(e.clientX, e.clientY));
      return;
    }
    this.hears.moved(-(e.clientX - last[0]) / scale / many, (e.clientY - last[1]) / scale / many);
    if (many < 2) return;
    const [a, b] = [...this.down.values()];
    const apart = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (this.apart) this.hears.zoom(clamp(apart / this.apart, 0.8, 1.25));
    this.apart = apart;
  }

  private lift(e: PointerEvent, whole: boolean): void {
    if (!this.down.delete(e.pointerId)) return;
    this.apart = 0;
    if (this.state === 'hold') this.hears.drop();
    else if (this.state === 'tap' && whole) this.hears.tap(this.spot(e.clientX, e.clientY));
    this.state = 'look';
  }
}
