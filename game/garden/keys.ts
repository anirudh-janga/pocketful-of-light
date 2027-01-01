// The keys to walk with: the arrows, or W, A, S and D wherever they are on this keyboard.
const NAMES: Record<string, string> = {
  ArrowUp: 'up',
  ArrowLeft: 'left',
  ArrowDown: 'down',
  ArrowRight: 'right',
  KeyW: 'up',
  KeyA: 'left',
  KeyS: 'down',
  KeyD: 'right',
};

export class Keys {
  private readonly held = new Set<string>();

  /** `pressed` is called whenever somebody takes to the keys. */
  constructor(pressed?: () => void) {
    addEventListener('keydown', (e) => {
      const k = NAMES[e.code];
      if (!k || e.metaKey || e.ctrlKey || e.target instanceof HTMLInputElement) return;
      e.preventDefault();
      this.held.add(k);
      pressed?.();
    });
    addEventListener('keyup', (e) => this.held.delete(NAMES[e.code]));
    addEventListener('blur', () => this.held.clear());
  }

  /** Right and up, as the eye sees it: each -1, 0 or 1. */
  get steer(): readonly [number, number] {
    const way = (a: string, b: string): number => Number(this.held.has(a)) - Number(this.held.has(b));
    return [way('right', 'left'), way('up', 'down')];
  }
}
