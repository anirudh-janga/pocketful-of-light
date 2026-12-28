import type { Level } from '../core/shape.ts';
import type { Made, Order } from './maker.ts';
// Keeps every shape that has been made, and asks for finer ones. The nearest go first.
interface Kept { made: Made | null; asked: number }

export class Store {
  private readonly kept = new Map<string, Kept>();
  private readonly waiting = new Map<string, Order & { near: number }>();
  private busy = 0;
  private readonly makers: Worker[];
  private readonly free: Worker[];
  private hear: ((made: Made) => void)[] = [];

  constructor() {
    const many = Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 4) - 2));
    this.makers = Array.from({ length: many }, () => new Worker(new URL('./maker.ts', import.meta.url), { type: 'module' }));
    this.free = [...this.makers];
    for (const m of this.makers) {
      m.onmessage = ({ data }: MessageEvent<Made>) => {
        this.kept.get(data.key)!.made = data;
        this.busy--;
        this.free.push(m);
        for (const f of this.hear) f(data);
        this.next();
      };
      m.onerror = (e) => {
        console.error('A shape could not be made', e.message);
        this.busy--;
        this.free.push(m);
        this.next();
      };
    }
  }

  /** Tells `hear` whenever a shape is ready. */
  onMade(hear: (made: Made) => void): void {
    this.hear.push(hear);
  }

  /** The finest that has been made so far. */
  made(key: string): Made | null {
    return this.kept.get(key)?.made ?? null;
  }
  hush(hear: (made: Made) => void): void {
    this.hear = this.hear.filter((h) => h !== hear);
  }

  ask(thing: string, look: number, seed: number, level: Level, near = 0): string {
    const key = `${thing}|${look}|${seed}`;
    const k = this.kept.get(key) ?? { made: null, asked: 0 };
    this.kept.set(key, k);
    const waiting = this.waiting.get(key);
    if (waiting) waiting.near = Math.min(waiting.near, near);
    if (level <= k.asked) return key;
    k.asked = level;
    this.waiting.set(key, { key, thing, look, seed, level, near });
    this.next();
    return key;
  }

  private next(): void {
    while (this.free.length && this.waiting.size) {
      const order = [...this.waiting.values()].reduce((a, b) => (b.near < a.near ? b : a));
      this.waiting.delete(order.key);
      this.busy++;
      this.free.pop()!.postMessage(order);
    }
  }

  get left(): number {
    return this.busy + this.waiting.size;
  }
  /** When all that was asked for has been made. */
  async settled(): Promise<void> {
    while (this.left) await new Promise((ok) => setTimeout(ok, 16));
  }
}
