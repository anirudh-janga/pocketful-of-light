// A round controller under a thumb. It rests in a lower corner of the screen, comes to meet the
// thumb that reaches for it, and goes back when it is let go. Numbers in, numbers out, but for `show`.
export const RIM = 54; // dots from the middle of the ring to its rim
const REST = 0.12; // a thumb is never quite still: this much of the way does nothing
const FAR = 1.45; // slid well past the rim

export interface Push { x: number; y: number; far: boolean }
export const NONE: Push = { x: 0, y: 0, far: false };

/** How hard the thumb pushes, from -1 to 1 each way: gentle near the middle, full at the rim. */
export function push(dx: number, dy: number): Push {
  const long = Math.hypot(dx, dy) / RIM;
  if (long <= REST) return NONE;
  const hard = Math.min(1, (long - REST) / (1 - REST)) ** 1.5;
  return { x: (dx / RIM / long) * hard, y: (dy / RIM / long) * hard, far: long > FAR };
}

export class Stick {
  private readonly ring: HTMLElement;
  private readonly knob: HTMLElement;
  private held: { id: number; x: number; y: number } | null = null;
  now: Push = NONE;

  constructor(ring: HTMLElement) {
    this.ring = ring;
    this.knob = ring.querySelector<HTMLElement>('i')!;
  }

  /** Is this touch near enough to be meant for it? `reach` is in dots from the middle of the ring at rest. */
  near(x: number, y: number, reach: number): boolean {
    const box = this.ring.getBoundingClientRect(); // empty while the ring is not shown
    return !this.held && box.width > 0 && Math.hypot(x - box.x - box.width / 2, y - box.y - box.height / 2) < reach;
  }
  has(id: number): boolean {
    return this.held?.id === id;
  }
  take(id: number, x: number, y: number): void {
    const box = this.ring.getBoundingClientRect();
    this.held = { id, x, y };
    this.show(x - box.x - box.width / 2, y - box.y - box.height / 2, 0, 0);
  }
  slide(x: number, y: number): void {
    if (!this.held) return;
    const [dx, dy] = [x - this.held.x, y - this.held.y];
    this.now = push(dx, dy);
    const by = Math.min(1, RIM / (Math.hypot(dx, dy) || 1));
    this.knob.style.translate = `${dx * by}px ${dy * by}px`;
    this.ring.classList.toggle('far', this.now.far);
  }
  drop(): void {
    this.held = null;
    this.now = NONE;
    this.show(0, 0, 0, 0);
    this.ring.classList.remove('held', 'far');
  }
  private show(x: number, y: number, dx: number, dy: number): void {
    this.ring.classList.add('held');
    this.ring.style.translate = `${x}px ${y}px`;
    this.knob.style.translate = `${dx}px ${dy}px`;
  }
}
