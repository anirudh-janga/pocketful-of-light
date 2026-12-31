import type { Wishes } from './explorer.ts';
import { RIM, Stick } from './stick.ts';
// Turns keys, mouse and fingers into wishes. Nothing else in the game knows about them.
export interface Orders {
  look(dx: number, dy: number): void;
  zoom(times: number): void;
  /** a quick press on one spot, from -1 to 1 across and from -1 at the bottom to 1 at the top */
  tap(x: number, y: number): void;
  act(): void;
  way(): void;
  hour(): void;
  season(): void;
  sound(): void;
  map(): void;
}
const HELD: Record<string, readonly [number, number]> = {
  w: [1, 0], arrowup: [1, 0], s: [-1, 0], arrowdown: [-1, 0], a: [0, -1], d: [0, 1],
};
const TURNS: Record<string, number> = { arrowleft: -1, arrowright: 1, q: -1 };

const PULL = 1.6; // radians for a drag as long as the view is high
const TURN = [2.1, 1.2] as const; // radians a second with the looking stick at its rim: across, and up or down
const FOLLOW = 12; // how soon the eyes follow that stick. They start and stop softly
const QUICK = 400; // a tap is over within this many milliseconds
const STILL = { mouse: 8, touch: 12 }; // and moves less than this many dots

interface Press { x: number; y: number; from: { x: number; y: number; at: number }; tap: boolean; still: number }

export class Hands {
  private readonly down = new Set<string>();
  /** every finger, and the mouse while its button is held */
  private readonly presses = new Map<number, Press>();
  private readonly walk: Stick;
  private readonly gaze: Stick;
  private readonly turning = { x: 0, y: 0 };
  private readonly canvas: HTMLElement;
  private readonly orders: Orders;

  constructor(canvas: HTMLElement, sticks: { walk: HTMLElement; gaze: HTMLElement }, orders: Orders) {
    this.canvas = canvas;
    this.orders = orders;
    this.walk = new Stick(sticks.walk);
    this.gaze = new Stick(sticks.gaze);
    const press: Record<string, () => void> = {
      e: orders.act, v: orders.way, t: orders.hour, y: orders.season, h: orders.sound, m: orders.map,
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
    for (const e of ['blur', 'resize']) addEventListener(e, () => this.letGo());
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      orders.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0013)));
    }, { passive: false });
    canvas.addEventListener('pointerdown', (e) => this.press(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    canvas.addEventListener('pointerup', (e) => this.lift(e, true));
    canvas.addEventListener('pointercancel', (e) => this.lift(e, false));
    this.touching(matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1); // an iPad with a keyboard too
  }

  /** The two sticks are there for whoever uses their fingers, and gone once a mouse is used. */
  private touching(yes: boolean): void {
    document.body.classList.toggle('touch', yes);
  }
  /** Lets go of everything, as when the page is left or the screen is turned round. */
  private letGo(): void {
    this.down.clear();
    this.presses.clear();
    this.walk.drop();
    this.gaze.drop();
  }

  private press(e: PointerEvent): void {
    const mouse = e.pointerType === 'mouse';
    this.touching(!mouse);
    this.canvas.setPointerCapture(e.pointerId);
    const [x, y] = [e.clientX, e.clientY];
    const alone = this.presses.size === 0;
    for (const p of this.presses.values()) p.tap = false;
    const tap = alone && (!mouse || (e.button === 0 && !e.ctrlKey));
    this.presses.set(e.pointerId, { x, y, from: { x, y, at: e.timeStamp }, tap, still: mouse ? STILL.mouse : STILL.touch });
    if (mouse) return;
    if (this.walk.near(x, y, RIM * 2.2)) this.walk.take(e.pointerId, x, y);
    else if (this.gaze.near(x, y, RIM * 1.5)) this.gaze.take(e.pointerId, x, y);
  }

  private move(e: PointerEvent): void {
    const p = this.presses.get(e.pointerId);
    if (!p) return;
    if (Math.hypot(e.clientX - p.from.x, e.clientY - p.from.y) >= p.still) p.tap = false;
    const spread = this.spread();
    const [dx, dy] = [e.clientX - p.x, e.clientY - p.y];
    [p.x, p.y] = [e.clientX, e.clientY];
    const stick = [this.walk, this.gaze].find((s) => s.has(e.pointerId));
    if (stick) stick.slide(p.x, p.y);
    else if (spread) this.orders.zoom(this.spread() / spread);
    else this.orders.look((-dx / this.canvas.clientHeight) * PULL, (-dy / this.canvas.clientHeight) * PULL);
  }
  /** How far apart two fingers are, if there are two that hold no stick. */
  private spread(): number {
    const [a, b] = [...this.presses].filter(([id]) => !this.walk.has(id) && !this.gaze.has(id)).map(([, p]) => p);
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }
  private lift(e: PointerEvent, meant: boolean): void {
    for (const s of [this.walk, this.gaze]) if (s.has(e.pointerId)) s.drop();
    const p = this.presses.get(e.pointerId);
    this.presses.delete(e.pointerId);
    if (!meant || !p?.tap || e.timeStamp - p.from.at > QUICK) return;
    const box = this.canvas.getBoundingClientRect();
    this.orders.tap(((p.from.x - box.x) / box.width) * 2 - 1, 1 - ((p.from.y - box.y) / box.height) * 2);
  }

  wishes(dt: number): Wishes {
    let [ahead, aside] = [0, 0];
    for (const key of this.down) {
      const h = HELD[key];
      if (h) [ahead, aside] = [ahead + h[0], aside + h[1]];
      if (TURNS[key]) this.orders.look(TURNS[key] * dt * 1.3, 0);
    }
    const { x, y } = this.gaze.now;
    const soon = 1 - Math.exp(-dt * FOLLOW);
    this.turning.x += (x * TURN[0] - this.turning.x) * soon;
    this.turning.y += (y * TURN[1] - this.turning.y) * soon;
    if (Math.hypot(this.turning.x, this.turning.y) > 0.002) this.orders.look(this.turning.x * dt, this.turning.y * dt);
    const w = this.walk.now;
    return { ahead: ahead - w.y, aside: aside + w.x, hurry: this.down.has('shift') || w.far };
  }
}
