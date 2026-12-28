import { Gaze } from './gaze.ts';
import type { Wishes } from './photographer.ts';
// Turns keys, mouse and fingers into wishes. Nothing else in the game knows about them.
export interface Orders {
  look(dx: number, dy: number): void;
  zoom(times: number): void;
  act(): void;
  photo(): void;
  way(): void;
  hour(): void;
  season(): void;
  album(): void;
  sound(): void;
}
const HELD: Record<string, readonly [number, number]> = {
  w: [1, 0], arrowup: [1, 0], s: [-1, 0], arrowdown: [-1, 0], a: [0, -1], d: [0, 1],
};
const TURNS: Record<string, number> = { arrowleft: -1, arrowright: 1, q: -1 };

export class Hands {
  private readonly down = new Set<string>();
  private stick: { id: number; x: number; y: number; dx: number; dy: number } | null = null;
  private readonly fingers = new Map<number, { x: number; y: number }>();
  private readonly orders: Orders;
  private readonly gaze: Gaze;

  constructor(canvas: HTMLElement, orders: Orders) {
    this.orders = orders;
    this.gaze = new Gaze(canvas, orders.look, orders.photo);
    const press: Record<string, () => void> = {
      e: orders.act, ' ': orders.photo, v: orders.way, t: orders.hour, y: orders.season, b: orders.album, m: orders.sound,
      '+': () => orders.zoom(1.2), '=': () => orders.zoom(1.2), '-': () => orders.zoom(1 / 1.2),
    };
    addEventListener('keydown', (e) => {
      const onButton = e.target instanceof HTMLElement && e.target.closest('button, input, a, dialog');
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
      const key = e.key.toLowerCase();
      if (onButton && (key === ' ' || key === 'enter')) return;
      if (key in HELD || key in TURNS || key === 'shift') this.down.add(key);
      else if (press[key] && !e.repeat) press[key]();
      else return;
      if (key !== 'shift') e.preventDefault();
    });
    addEventListener('keyup', (e) => this.down.delete(e.key.toLowerCase()));
    addEventListener('blur', () => this.down.clear());
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      orders.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0013)));
    }, { passive: false });
    canvas.addEventListener('pointerdown', (e) => this.press(canvas, e));
    canvas.addEventListener('pointermove', (e) => this.move(canvas, e));
    for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, (e) => this.lift(e as PointerEvent));
  }

  /** Gives the mouse back, for when there is a page to read. */
  letGo(): void {
    this.gaze.letGo();
  }

  private press(canvas: HTMLElement, e: PointerEvent): void {
    if (this.gaze.on) return;
    canvas.setPointerCapture(e.pointerId);
    const touch = e.pointerType === 'touch';
    if (touch && !this.stick && e.clientX < innerWidth * 0.4 && e.clientY > innerHeight * 0.35) {
      this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
    } else this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  private move(canvas: HTMLElement, e: PointerEvent): void {
    if (this.stick?.id === e.pointerId) {
      this.stick.dx = (e.clientX - this.stick.x) / 60;
      this.stick.dy = (e.clientY - this.stick.y) / 60;
      return;
    }
    const f = this.fingers.get(e.pointerId);
    if (!f) return;
    const spread = this.spread();
    const [dx, dy] = [e.clientX - f.x, e.clientY - f.y];
    [f.x, f.y] = [e.clientX, e.clientY];
    if (this.fingers.size === 2) this.orders.zoom(this.spread() / (spread || 1));
    else this.orders.look((-dx / canvas.clientHeight) * 1.6, (-dy / canvas.clientHeight) * 1.6);
  }
  private spread(): number {
    const [a, b] = [...this.fingers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }
  private lift(e: PointerEvent): void {
    if (this.stick?.id === e.pointerId) this.stick = null;
    this.fingers.delete(e.pointerId);
  }

  wishes(dt: number): Wishes {
    let [ahead, aside] = [0, 0];
    for (const key of this.down) {
      const h = HELD[key];
      if (h) [ahead, aside] = [ahead + h[0], aside + h[1]];
      if (TURNS[key]) this.orders.look(TURNS[key] * dt * 1.3, 0);
    }
    const s = this.stick;
    if (s) [ahead, aside] = [ahead - Math.max(-1, Math.min(1, s.dy)), aside + Math.max(-1, Math.min(1, s.dx))];
    return { ahead, aside, hurry: this.down.has('shift') || (!!s && Math.hypot(s.dx, s.dy) > 1.6) };
  }
}
