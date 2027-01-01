import { isOn } from './built.ts';
import type { Deck } from './built.ts';
import type { Spot } from './geo.ts';
import { measure } from './lay.ts';
import type { Ground } from './lay.ts';
import type { Place } from './place.ts';
// Where you can walk in a garden, and the way from one spot to another.
const CELL = 0.25;
const AROUND = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

export interface Floor {
  x0: number;
  y0: number;
  wide: number;
  high: number;
  open: Uint8Array;
}

export function floorOf(p: Place, g: Ground): Floor {
  const [x0, y0, x1, y1] = p.inner;
  const wide = Math.ceil((x1 - x0) / CELL);
  const high = Math.ceil((y1 - y0) / CELL);
  const open = new Uint8Array(wide * high);
  const within = (b: readonly number[], x: number, y: number, more: number): boolean =>
    x > b[0] - more && x < b[2] + more && y > b[1] - more && y < b[3] + more;
  const solid = p.things.filter((t) => p.kinds[t.is].round || p.kinds[t.is].box);
  const decks = p.things.filter((t) => p.kinds[t.is].deck);
  for (let i = 0; i < open.length; i++) {
    const x = x0 + ((i % wide) + 0.5) * CELL;
    const y = y0 + (Math.floor(i / wide) + 0.5) * CELL;
    const deck = decks.some((t) => within(p.kinds[t.is].deck!, x - t.at[0], y - t.at[1], -0.1));
    const wall = (p.solid ?? []).some((b) => within(b, x, y, 0.1));
    const wet = measure(p, g, 'water', x, y) < 0.12;
    const hit = solid.some((t) => {
      const { box, round } = p.kinds[t.is];
      const dx = x - t.at[0];
      const dy = y - t.at[1];
      return box ? within(box, dx, dy, 0.16) : Math.hypot(dx, dy) < round! * (t.size ?? 1) + 0.14;
    });
    open[i] = deck || (!wet && !hit && !wall) ? 1 : 0;
  }
  return { x0, y0, wide, high, open };
}

/** The same floor with what was set up later: bridges to walk on, and round things in the way. */
export function floorWith(f: Floor, solid: readonly (readonly [number, number, number])[], bridges: readonly Deck[] = []): Floor {
  const open = f.open.slice();
  for (const d of bridges) {
    for (let i = 0; i < open.length; i++) {
      const [x, y] = spotOf(f, i);
      if (Math.abs(x - d.x) < d.along && Math.abs(y - d.y) < d.along && isOn(d, x, y)) open[i] = 1;
    }
  }
  for (const [x, y, r] of solid) {
    const far = r + 0.12;
    for (let i = Math.floor((x - far - f.x0) / CELL); i <= (x + far - f.x0) / CELL; i++)
      for (let j = Math.floor((y - far - f.y0) / CELL); j <= (y + far - f.y0) / CELL; j++) {
        if (i < 0 || j < 0 || i >= f.wide || j >= f.high) continue;
        const [cx, cy] = [f.x0 + (i + 0.5) * CELL, f.y0 + (j + 0.5) * CELL];
        if (Math.hypot(cx - x, cy - y) < far) open[j * f.wide + i] = 0;
      }
  }
  return { ...f, open };
}

const cellOf = (f: Floor, x: number, y: number): number => {
  const i = Math.floor((x - f.x0) / CELL);
  const j = Math.floor((y - f.y0) / CELL);
  return i < 0 || j < 0 || i >= f.wide || j >= f.high ? -1 : j * f.wide + i;
};
const spotOf = (f: Floor, c: number): Spot => [f.x0 + ((c % f.wide) + 0.5) * CELL, f.y0 + (Math.floor(c / f.wide) + 0.5) * CELL];

export function isOpen(f: Floor, x: number, y: number): boolean {
  const c = cellOf(f, x, y);
  return c >= 0 && f.open[c] > 0;
}

/** Whether you can go straight from one spot to the other. */
function clear(f: Floor, a: Spot, b: Spot): boolean {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (CELL * 0.15));
  for (let i = 1; i <= n; i++) if (!isOpen(f, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false;
  return true;
}

/** The open spot nearest to this one. */
function nearestOpen(f: Floor, x: number, y: number): Spot | null {
  if (isOpen(f, x, y)) return [x, y];
  let best: Spot | null = null;
  let least = Infinity;
  for (let c = 0; c < f.open.length; c++) {
    if (!f.open[c]) continue;
    const s = spotOf(f, c);
    const d = (s[0] - x) ** 2 + (s[1] - y) ** 2;
    if (d < least) {
      least = d;
      best = s;
    }
  }
  return best;
}

/** The smallest first. */
class Queue {
  private readonly items: [number, number][] = [];
  get size(): number {
    return this.items.length;
  }
  add(what: number, cost: number): void {
    const a = this.items;
    let i = a.push([cost, what]) - 1;
    while (i > 0 && a[(i - 1) >> 1][0] > a[i][0]) {
      const up = (i - 1) >> 1;
      [a[i], a[up]] = [a[up], a[i]];
      i = up;
    }
  }
  take(): number {
    const a = this.items;
    const first = a[0][1];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      for (let i = 0; ;) {
        let s = i;
        for (const k of [i * 2 + 1, i * 2 + 2]) if (k < a.length && a[k][0] < a[s][0]) s = k;
        if (s === i) break;
        [a[i], a[s]] = [a[s], a[i]];
        i = s;
      }
    }
    return first;
  }
}

/** The way from one spot to another as a few straight stretches, or null if there is none. */
export function wayTo(f: Floor, from: Spot, to: Spot): Spot[] | null {
  const a = nearestOpen(f, ...from);
  const b = nearestOpen(f, ...to);
  if (!a || !b) return null;
  if (clear(f, from, b)) return [b];
  const start = cellOf(f, ...a);
  const end = cellOf(f, ...b);
  const cost = new Float32Array(f.open.length).fill(Infinity);
  const back = new Int32Array(f.open.length).fill(-1);
  const left = (c: number): number => Math.hypot((c % f.wide) - (end % f.wide), Math.floor(c / f.wide) - Math.floor(end / f.wide));
  const next = new Queue();
  cost[start] = 0;
  next.add(start, left(start));
  while (next.size) {
    const c = next.take();
    if (c === end) break;
    for (const [i, j] of AROUND) {
      const x = (c % f.wide) + i;
      const y = Math.floor(c / f.wide) + j;
      const q = y * f.wide + x;
      if (x < 0 || y < 0 || x >= f.wide || y >= f.high || !f.open[q]) continue;
      if (i && j && (!f.open[c + i] || !f.open[c + j * f.wide])) continue;
      const d = cost[c] + (i && j ? 1.414 : 1);
      if (d < cost[q]) {
        cost[q] = d;
        back[q] = c;
        next.add(q, d + left(q));
      }
    }
  }
  if (end !== start && back[end] < 0) return null;
  const cells: Spot[] = [b];
  for (let c = back[end]; c >= 0 && c !== start; c = back[c]) cells.push(spotOf(f, c));
  cells.reverse();
  // leave out every stop that can be passed in a straight line
  const out: Spot[] = [];
  let here = a;
  for (let i = 0; i < cells.length;) {
    let k = cells.length - 1;
    while (k > i && !clear(f, here, cells[k])) k--;
    out.push(cells[k]);
    here = cells[k];
    i = k + 1;
  }
  return out;
}
