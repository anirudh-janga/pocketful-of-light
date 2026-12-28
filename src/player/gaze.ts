// The mouse as your eyes. Click the view once and it looks where you move the mouse, with no
// button held; Esc gives the mouse back. Browsers only allow this after a click.
const SPEED = 0.002; // radians for each dot the mouse moves
const MOST = 250; // some browsers now and then report one wild jump
const STILL = 6; // a press that moves less than this many dots is a click, not a drag

export class Gaze {
  private readonly canvas: HTMLElement;
  private from: { x: number; y: number } | null = null;

  /** `look` hears of every move, and `click` of every click made while looking. */
  constructor(canvas: HTMLElement, look: (dx: number, dy: number) => void, click: () => void) {
    this.canvas = canvas;
    const calm = (v: number): number => Math.max(-MOST, Math.min(MOST, v)) * SPEED;
    document.addEventListener('mousemove', (e) => {
      if (this.on) look(calm(e.movementX), calm(e.movementY));
    });
    document.addEventListener('pointerlockchange', () => {
      this.from = null;
      document.body.classList.toggle('looking', this.on);
    });
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (this.on) click();
      else this.from = { x: e.clientX, y: e.clientY };
    });
    canvas.addEventListener('pointerup', (e) => {
      const { from } = this;
      this.from = null;
      if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) < STILL) void this.take();
    });
  }

  get on(): boolean {
    return document.pointerLockElement === this.canvas;
  }
  private async take(): Promise<void> {
    try {
      await this.canvas.requestPointerLock();
    } catch { /* refused, as just after Esc: dragging still works, and so does another click */ }
  }
  letGo(): void {
    if (this.on) document.exitPointerLock();
  }
}
