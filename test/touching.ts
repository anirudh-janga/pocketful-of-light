import type { Mat4, V3 } from '../src/lib/matrix.ts';
import { apply, cross, dot, minus } from '../src/lib/matrix.ts';
// Finds what floats. A drawing is a heap of small closed shapes: boxes, bars, balls. Each has to
// touch another that is held up in turn, all the way down to the ground. Whatever does not is
// hanging in the air. Pure, and knows nothing of the game: it is handed lists of triangles.

/** Nearer than this counts as touching: 3 mm, in units. */
export const TOUCH = 0.001;
type Six = [number, number, number, number, number, number];

/** A small drawn card that turns to face you: it is held by what is within its own reach. */
export interface Card { at: V3; size: number }
export interface Loose { middle: V3; size: V3; pieces: number; what: 'solid' | 'card' }

/** The first few of a list, for people. */
export const told = (list: readonly Loose[]): string => list.length && `${list.length} loose: ${list.slice(0, 3).map(({ what, middle, size }) =>
  `${what} at ${middle.map((v) => v.toFixed(2)).join(' ')}, ${Math.round(Math.max(...size) * 3000)} mm`).join('; ')}` || '';

export class Heap {
  /** nine numbers for each triangle */
  readonly triangles: number[] = [];
  readonly cards: Card[] = [];

  add(position: ArrayLike<number>, m: Mat4, end = position.length, index?: ArrayLike<number>): void {
    const many = index ? index.length : end / 3;
    for (let k = 0; k < many; k++) {
      const i = (index ? index[k] : k) * 3;
      this.triangles.push(...apply(m, [position[i], position[i + 1], position[i + 2]]));
    }
  }

  /** All that touches neither the ground nor anything that does. `ground` is how high that is, or 'water' for what
   * lies in water at 0: then whatever breaks the surface is held up by it. It is null for what flies, floats or
   * hangs: then the largest part of it holds the rest, and others nearly as large are more of the same, as in a flock. */
  loose(ground: number | 'water' | null = 0, touch = TOUCH): Loose[] {
    const { boxes, lists } = piecesOf(this.triangles);
    const held = new Groups(boxes.length);
    const near = pairs(boxes, touch);
    for (const [a, b] of near) {
      if (held.of(a) !== held.of(b) && meet(this.triangles, lists[a], lists[b], boxes[a], boxes[b], touch)) held.join(a, b);
    }
    const safe = new Set<number>();
    if (ground === null) {
      const skin = new Map<number, number>();
      lists.forEach((l, k) => skin.set(held.of(k), (skin.get(held.of(k)) ?? 0) + area(this.triangles, l)));
      const most = Math.max(...skin.values());
      for (const [id, much] of skin) if (much > most / 4) safe.add(id);
    } else {
      const wet = ground === 'water';
      const top = wet ? Math.max(touch, 0.002) : ground + touch; // ripples are drawn a hair over the water
      boxes.forEach((b, k) => { if (b[1] <= top && (!wet || b[4] >= -touch)) safe.add(held.of(k)); });
    }
    const groups = new Map<number, number[]>();
    boxes.forEach((_, k) => groups.set(held.of(k), [...(groups.get(held.of(k)) ?? []), k]));
    const out: Loose[] = [];
    const firm = boxes.map((_, k) => k).filter((k) => safe.has(held.of(k)));
    for (const [id, list] of groups) {
      if (safe.has(id)) continue;
      if (list.every((k) => firm.some((f) => within(boxes[k], boxes[f]) && inside(this.triangles, lists[k][0], lists[f])))) continue;
      out.push({ ...about(list.map((k) => boxes[k])), pieces: list.length, what: 'solid' });
    }
    return [...out, ...this.looseCards(boxes, lists)];
  }

  private looseCards(boxes: readonly Six[], lists: readonly number[][]): Loose[] {
    const { cards, triangles } = this;
    if (!cards.length) return [];
    const cell = Math.max(...cards.map((c) => c.size));
    const key = (x: number, y: number, z: number): string => `${x},${y},${z}`;
    const grid = new Map<string, number[]>();
    const spot = cards.map((c) => c.at.map((v) => Math.floor(v / cell)));
    const put = (k: string, n: number): void => void (grid.get(k)?.push(n) ?? grid.set(k, [n]));
    cards.forEach((_, n) => put(key(spot[n][0], spot[n][1], spot[n][2]), n));
    const held = new Uint8Array(cards.length);
    const next: number[] = [];
    const hold = (n: number): void => {
      if (held[n]) return;
      held[n] = 1;
      next.push(n);
    };
    const reach = (n: number): Six => [0, 1, 2, 3, 4, 5].map((k) => cards[n].at[k % 3] + (k < 3 ? -1 : 1) * cards[n].size) as Six;
    const order = boxes.map((b, k) => [b, k] as const);
    cards.forEach((c, n) => {
      if (c.at[1] <= c.size) return hold(n);
      const box = reach(n);
      for (const [b, k] of order) {
        if (apart(box, b) > 0) continue;
        if (lists[k].some((t) => toTriangle(c.at, corners(triangles, t)) <= c.size) || inside3(triangles, c.at, lists[k])) return hold(n);
      }
    });
    while (next.length) {
      const n = next.pop()!;
      for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
        for (const o of grid.get(key(spot[n][0] + x, spot[n][1] + y, spot[n][2] + z)) ?? []) {
          if (!held[o] && Math.hypot(...minus(cards[o].at, cards[n].at)) < (cards[o].size + cards[n].size) * 0.8) hold(o);
        }
      }
    }
    return cards.flatMap((c, n) => (held[n] ? [] : [{ middle: c.at, size: [c.size, c.size, c.size] as V3, pieces: 1, what: 'card' as const }]));
  }
}

class Groups {
  private readonly up: number[];
  constructor(many: number) {
    this.up = Array.from({ length: many }, (_, k) => k);
  }
  of(k: number): number {
    while (this.up[k] !== k) k = this.up[k] = this.up[this.up[k]];
    return k;
  }
  join(a: number, b: number): void {
    this.up[this.of(a)] = this.of(b);
  }
}

/** Triangles that share a corner are one piece. */
function piecesOf(t: readonly number[]): { boxes: Six[]; lists: number[][] } {
  const spots = new Map<string, number>();
  const many = t.length / 9;
  const all = new Groups(many);
  for (let k = 0; k < many; k++) {
    for (let c = 0; c < 3; c++) {
      const i = k * 9 + c * 3;
      const at = `${Math.round(t[i] * 1e5)},${Math.round(t[i + 1] * 1e5)},${Math.round(t[i + 2] * 1e5)}`;
      const other = spots.get(at);
      if (other === undefined) spots.set(at, k);
      else all.join(k, other);
    }
  }
  const byId = new Map<number, number[]>();
  for (let k = 0; k < many; k++) {
    const id = all.of(k);
    const list = byId.get(id);
    if (list) list.push(k);
    else byId.set(id, [k]);
  }
  const lists = [...byId.values()];
  return { lists, boxes: lists.map((l) => around(t, l)) };
}
function around(t: readonly number[], list: readonly number[]): Six {
  const b: Six = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const k of list) {
    for (let i = 0; i < 9; i++) {
      const v = t[k * 9 + i];
      if (v < b[i % 3]) b[i % 3] = v;
      if (v > b[(i % 3) + 3]) b[(i % 3) + 3] = v;
    }
  }
  return b;
}
const apart = (a: Six, b: Six): number =>
  Math.max(a[0] - b[3], b[0] - a[3], a[1] - b[4], b[1] - a[4], a[2] - b[5], b[2] - a[5], 0);
const within = (a: Six, b: Six): boolean => [0, 1, 2].every((k) => a[k] >= b[k] && a[k + 3] <= b[k + 3]);

/** Every two pieces whose boxes come close, found by going along x once. */
function* pairs(boxes: readonly Six[], touch: number): Generator<readonly [number, number]> {
  const order = boxes.map((_, k) => k).sort((a, b) => boxes[a][0] - boxes[b][0]);
  let open: number[] = [];
  for (const k of order) {
    open = open.filter((o) => boxes[o][3] + touch >= boxes[k][0]);
    for (const o of open) if (apart(boxes[k], boxes[o]) <= touch) yield [k, o];
    open.push(k);
  }
}

const corners = (t: readonly number[], k: number): [V3, V3, V3] => {
  const i = k * 9;
  return [[t[i], t[i + 1], t[i + 2]], [t[i + 3], t[i + 4], t[i + 5]], [t[i + 6], t[i + 7], t[i + 8]]];
};
function meet(t: readonly number[], a: readonly number[], b: readonly number[], boxA: Six, boxB: Six, touch: number): boolean {
  const nearA = a.filter((k) => apart(around(t, [k]), boxB) <= touch);
  const nearB = b.filter((k) => apart(around(t, [k]), boxA) <= touch);
  return nearA.some((k) => nearB.some((n) => distance(t, k, n, touch * 1.01) <= touch));
}

/** How far apart two triangles are, or `most` if it is more than that. */
function distance(t: readonly number[], a: number, b: number, most: number): number {
  if (apart(around(t, [a]), around(t, [b])) >= most) return most;
  const [p, q] = [corners(t, a), corners(t, b)];
  if (beside(p, q, most) || beside(q, p, most)) return most;
  let best = most;
  for (const [one, two] of [[p, q], [q, p]]) {
    for (let k = 0; k < 3; k++) {
      if (pierces(one[k], one[(k + 1) % 3], two)) return 0;
      best = Math.min(best, toTriangle(one[k], two));
    }
  }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) best = Math.min(best, between(p[i], p[(i + 1) % 3], q[j], q[(j + 1) % 3]));
  return best;
}
/** Is all of one triangle to one side of the other's plane, and further off than `most`? */
function beside([a, b, c]: readonly [V3, V3, V3], other: readonly V3[], most: number): boolean {
  const n = cross(minus(b, a), minus(c, a));
  const reach = most * Math.hypot(...n);
  const high = other.map((p) => dot(minus(p, a), n));
  return high.every((h) => h > reach) || high.every((h) => h < -reach);
}
/** Where the line from p to q goes through the triangle, as a part of its length, or null. */
function through(p: V3, way: V3, [a, b, c]: readonly [V3, V3, V3]): number | null {
  const [u, v] = [minus(b, a), minus(c, a)];
  const h = cross(way, v);
  const det = dot(u, h);
  if (Math.abs(det) < 1e-14) return null;
  const s = minus(p, a);
  const x = dot(s, h) / det;
  if (x < 0 || x > 1) return null;
  const g = cross(s, u);
  const y = dot(way, g) / det;
  return y < 0 || x + y > 1 ? null : dot(v, g) / det;
}
function pierces(p: V3, q: V3, tri: readonly [V3, V3, V3]): boolean {
  const at = through(p, minus(q, p), tri);
  return at !== null && at >= 0 && at <= 1;
}
const along = (a: V3, way: V3, t: number): V3 => [a[0] + way[0] * t, a[1] + way[1] * t, a[2] + way[2] * t];
const far = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const part = (v: number): number => (v > 0 ? Math.min(1, v) : 0);
function toLine(p: V3, a: V3, b: V3): number {
  const way = minus(b, a);
  return far(p, along(a, way, part(dot(minus(p, a), way) / (dot(way, way) || 1))));
}
function toTriangle(p: V3, tri: readonly [V3, V3, V3]): number {
  const [a, b, c] = tri;
  const n = cross(minus(b, a), minus(c, a));
  const long = Math.hypot(...n);
  if (long > 1e-14) {
    const high = dot(minus(p, a), n) / long;
    const flat = along(p, n, -high / long);
    const sides = [[a, b], [b, c], [c, a]].map(([u, v]) => dot(cross(minus(v, u), minus(flat, u)), n));
    if (sides.every((s) => s >= 0)) return Math.abs(high);
  }
  return Math.min(toLine(p, a, b), toLine(p, b, c), toLine(p, c, a));
}
/** How near two edges come to each other. */
function between(p: V3, p2: V3, q: V3, q2: V3): number {
  const [u, v, w] = [minus(p2, p), minus(q2, q), minus(p, q)];
  const [a, b, c, d, e] = [dot(u, u), dot(u, v), dot(v, v), dot(u, w), dot(v, w)];
  const det = a * c - b * b;
  const s = det > 1e-16 ? part((b * e - c * d) / det) : 0;
  const t = part((b * s + e) / (c || 1));
  const s2 = part((b * t - d) / (a || 1));
  return far(along(p, u, s2), along(q, v, t));
}

/** Is this triangle shut away inside a closed piece, where nobody can see it? */
const inside = (t: readonly number[], k: number, shell: readonly number[]): boolean => inside3(t, corners(t, k)[0], shell);
function inside3(t: readonly number[], p: V3, shell: readonly number[]): boolean {
  const ways: V3[] = [[0.5377, 0.8339, 0.1258], [-0.8622, 0.3188, 0.3077], [0.4336, -0.3426, 0.8579]];
  return ways.every((way) => {
    let many = 0;
    for (const k of shell) {
      const at = through(p, way, corners(t, k));
      if (at !== null && at > 0) many++;
    }
    return many % 2 === 1;
  });
}
function area(t: readonly number[], list: readonly number[]): number {
  return list.reduce((sum, k) => {
    const [a, b, c] = corners(t, k);
    return sum + Math.hypot(...cross(minus(b, a), minus(c, a))) / 2;
  }, 0);
}
function about(boxes: readonly Six[]): { middle: V3; size: V3 } {
  const low = [0, 1, 2].map((k) => Math.min(...boxes.map((b) => b[k])));
  const high = [3, 4, 5].map((k) => Math.max(...boxes.map((b) => b[k])));
  return { middle: low.map((v, k) => (v + high[k]) / 2) as unknown as V3, size: low.map((v, k) => high[k] - v) as unknown as V3 };
}
