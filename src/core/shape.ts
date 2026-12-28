import { STILL, apply, bent, cross, minus, times, unit } from '../lib/matrix.ts';
import type { Mat4, V3 } from '../lib/matrix.ts';
import { TAU } from '../lib/numbers.ts';
import { dice } from '../lib/dice.ts';
import type { Dice } from '../lib/dice.ts';
// A shape is plain lists of numbers. Recipes make them with a Shaper, which knows
// nothing of the screen, so a shape can be made and measured without a browser.
//
// Every corner carries the LEVEL of detail it belongs to and the spot it GROWS from.
// Coming closer lets it rise out of that spot, so finer detail is added and never swapped.

export type Level = 1 | 2 | 3 | 4;
export const LEVELS: readonly Level[] = [1, 2, 3, 4];

/** What a surface is made of. The marks on it are drawn by the graphics chip. */
export const KIND = {
  plain: 0, stone: 1, boards: 2, plaster: 3, shingle: 4, glass: 5, metal: 6, lamp: 7, fur: 8, stem: 9, rock: 10,
} as const;
export type Kind = keyof typeof KIND;
export interface Paint { color: string; kind?: Kind }

export interface Solid {
  position: Float32Array;
  normal: Float32Array;
  color: Float32Array;
  /** where it grows from, x y z, and its level */
  grow: Float32Array;
  kind: Float32Array;
  /** how many corners there are up to and with each level */
  upTo: readonly number[];
}
/** Small drawn cards that always face you: leaves, needles, blossom. */
export interface Leaves {
  position: Float32Array;
  normal: Float32Array;
  color: Float32Array;
  uv: Float32Array;
  /** sideways and upwards from the middle, and how much it sways */
  card: Float32Array;
  /** level, how many times larger when seen from afar, and how it takes the seasons */
  grow: Float32Array;
  upTo: readonly number[];
}
export interface Shape { solid: Solid | null; leaves: Leaves | null }

export const LEAF = { round: 0, needle: 1, strand: 2, blossom: 3 } as const;
export type Leaf = keyof typeof LEAF;
/** evergreen keeps its colour, turning leaves go gold and fall, blossom is for spring */
export const YEAR = { evergreen: 0, turning: 1, blossom: 2 } as const;

const linear = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const known = new Map<string, V3>();
export function hue(hex: string): V3 {
  let c = known.get(hex);
  if (!c) {
    const n = parseInt(hex.slice(1), 16);
    if (hex.length !== 7 || Number.isNaN(n)) throw new Error(`not a colour: ${hex}`);
    c = [linear((n >> 16) / 255), linear(((n >> 8) & 255) / 255), linear((n & 255) / 255)];
    known.set(hex, c);
  }
  return c;
}

interface Face { level: Level; corners: V3[]; normals: V3[]; color: V3; kind: number; root: V3 }
interface Card {
  level: Level; at: V3; normal: V3; size: number; tile: number; color: V3; turn: number; far: number; sway: number; year: number;
}
export interface Ring { at: V3; wide: number; high: number }
export interface LeafLook { color: string; shade?: number; level?: Level; far?: number; sway?: number; year?: keyof typeof YEAR }

export class Shaper {
  readonly wanted: Level;
  private readonly source: Dice;
  private readonly faces: Face[] = [];
  private readonly cards: Card[] = [];
  private readonly thrown: Dice[] = [];
  private readonly turns = { 1: 0, 2: 0, 3: 0, 4: 0 };
  private now: Level = 1;
  private place: Mat4 = STILL;
  private from: V3 | null = null;
  private curve = 0;

  constructor(seed: number, wanted: Level) {
    this.wanted = wanted;
    this.source = dice(seed);
  }

  /** Dice for one part, by name. */
  dice(part: string): Dice {
    const d = this.source.part(part);
    this.thrown.push(d);
    return d;
  }

  /** Draws only when this much detail is asked for. Numbers thrown in here are put back
   * afterwards, so finer detail can never move anything rougher. */
  level(level: Level, draw: () => void): void {
    const turn = this.turns[level]++;
    if (level > this.wanted) return;
    const before = this.now;
    const back = this.thrown.map((d) => d.aside(`level ${level}, ${turn}`));
    this.now = level;
    draw();
    this.now = before;
    for (const put of back) put();
  }

  /** Draws inside a frame of its own: turned, moved or made larger. */
  frame(m: Mat4, draw: () => void): void {
    const before = this.place;
    this.place = times(before, m);
    draw();
    this.place = before;
  }

  /** Everything drawn inside follows a curve along z, turning this many radians for each unit.
   * Long parts have to be drawn in short pieces, as only their corners are moved. */
  bend(curve: number, draw: () => void): void {
    const before = this.curve;
    this.curve = curve;
    draw();
    this.curve = before;
  }
  private put(v: V3): V3 {
    return bent(apply(this.place, v), this.curve);
  }

  /** Everything drawn inside grows from this one spot. */
  growFrom(spot: V3, draw: () => void): void {
    const before = this.from;
    this.from = this.put(spot);
    draw();
    this.from = before;
  }

  /** A flat face, its corners against the clock as seen from in front. */
  face(corners: readonly V3[], paint: Paint, middle: V3 = corners[0], normals?: readonly V3[]): void {
    const at = corners.map((c) => this.put(c));
    const flat = unit(cross(minus(at[1], at[0]), minus(at[2], at[0])));
    const o = apply(this.place, [0, 0, 0]);
    const n = normals?.map((v, k) => {
      const way = minus(apply(this.place, v), o);
      const a = apply(this.place, corners[k])[2] * this.curve;
      return unit([way[0] * Math.cos(a) + way[2] * Math.sin(a), way[1], way[2] * Math.cos(a) - way[0] * Math.sin(a)]);
    });
    this.faces.push({
      level: this.now, corners: at, normals: n ?? at.map(() => flat), color: hue(paint.color),
      kind: KIND[paint.kind ?? 'plain'], root: this.from ?? this.put(middle),
    });
  }

  box([x, y, z]: V3, [w, h, d]: V3, paint: Paint): void {
    const p = (a: number, b: number, c: number): V3 => [x + (a * w) / 2, y + (b * h) / 2, z + (c * d) / 2];
    const at: V3 = [x, y, z];
    this.face([p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1)], paint, at);
    this.face([p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1)], paint, at);
    this.face([p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1)], paint, at);
    this.face([p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1)], paint, at);
    this.face([p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1)], paint, at);
    this.face([p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1)], paint, at);
  }

  /** A flat outline (against the clock, x and y) given a thickness from z0 to z1. */
  slab(outline: readonly (readonly [number, number])[], z0: number, z1: number, paint: Paint): void {
    const mid: V3 = [
      outline.reduce((s, p) => s + p[0], 0) / outline.length,
      outline.reduce((s, p) => s + p[1], 0) / outline.length, (z0 + z1) / 2,
    ];
    this.face(outline.map(([x, y]): V3 => [x, y, z1]), paint, mid);
    this.face(outline.map(([x, y]): V3 => [x, y, z0]).reverse(), paint, mid);
    outline.forEach(([ax, ay], i) => {
      const [bx, by] = outline[(i + 1) % outline.length];
      this.face([[ax, ay, z1], [ax, ay, z0], [bx, by, z0], [bx, by, z1]], paint, mid);
    });
  }

  /** A round bar from one spot to another. A radius of 0 makes a point. */
  tube(a: V3, b: V3, ra: number, rb: number, paint: Paint, sides = 10, ends = true): void {
    const way = unit(minus(b, a));
    const side = unit(cross(Math.abs(way[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], way));
    const up = cross(way, side);
    const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const out = (k: number): V3 => {
      const [c, s] = [Math.cos((k / sides) * TAU), Math.sin((k / sides) * TAU)];
      return [side[0] * c + up[0] * s, side[1] * c + up[1] * s, side[2] * c + up[2] * s];
    };
    const at = (p: V3, r: number, v: V3): V3 => [p[0] + v[0] * r, p[1] + v[1] * r, p[2] + v[2] * r];
    for (let k = 0; k < sides; k++) {
      const [u, v] = [out(k), out(k + 1)];
      if (rb > 0) this.face([at(a, ra, u), at(a, ra, v), at(b, rb, v), at(b, rb, u)], paint, mid, [u, v, v, u]);
      else this.face([at(a, ra, u), at(a, ra, v), b], paint, mid, [u, v, u]);
      if (ends && ra > 0) this.face([a, at(a, ra, v), at(a, ra, u)], paint, mid);
      if (ends && rb > 0) this.face([b, at(b, rb, u), at(b, rb, v)], paint, mid);
    }
  }

  ball(at: V3, [rx, ry, rz]: V3, paint: Paint, across = 10, rows = 7, rough = 0): void {
    const lump = this.source.part(`lump${at.join()}`);
    const swell = Array.from({ length: (rows + 1) * across }, () => 1 + (lump.next() - 0.5) * rough);
    const dir = (i: number, j: number): V3 => {
      const [a, b] = [(i / across) * TAU, (j / rows) * Math.PI];
      return [Math.sin(b) * Math.sin(a), Math.cos(b), Math.sin(b) * Math.cos(a)];
    };
    const spot = (i: number, j: number): V3 => {
      const d = dir(i, j);
      const s = swell[(j === 0 || j === rows ? 0 : i % across) + j * across];
      return [at[0] + d[0] * rx * s, at[1] + d[1] * ry * s, at[2] + d[2] * rz * s];
    };
    const n = (i: number, j: number): V3 => {
      const d = dir(i, j);
      return unit([d[0] / rx, d[1] / ry, d[2] / rz]);
    };
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < across; i++) {
        const four: [number, number][] = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]];
        const use = j === 0 ? [four[0], four[1], four[2]] : j === rows - 1 ? [four[0], four[1], four[3]] : four;
        this.face(use.map(([a, b]) => spot(a, b)), paint, at, rough > 0.15 ? undefined : use.map(([a, b]) => n(a, b)));
      }
    }
  }

  /** A smooth skin over a row of ovals, for bodies, necks and hulls. Runs along z. */
  skin(rings: readonly Ring[], paint: Paint | ((along: number, round: number) => Paint), sides = 12): void {
    const spot = (i: number, k: number): V3 => {
      const { at, wide, high } = rings[i];
      const a = (k / sides) * TAU;
      return [at[0] + Math.sin(a) * wide, at[1] + Math.cos(a) * high, at[2]];
    };
    const n = (i: number, k: number): V3 => {
      const along = minus(spot(Math.min(i + 1, rings.length - 1), k), spot(Math.max(i - 1, 0), k));
      return unit(cross(along, minus(spot(i, k + 1), spot(i, k - 1))));
    };
    const last = rings.length - 1;
    const mid = rings[Math.floor(rings.length / 2)].at;
    for (let i = 0; i < last; i++) {
      for (let k = 0; k < sides; k++) {
        const p = typeof paint === 'function' ? paint((i + 0.5) / last, ((k + 0.5) / sides) * TAU) : paint;
        const four: [number, number][] = [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]];
        this.face(four.map(([a, b]) => spot(a, b)), p, mid, four.map(([a, b]) => n(a, b)));
      }
    }
    const end = (i: number): Paint => (typeof paint === 'function' ? paint(i / last, 0) : paint);
    const cap = (i: number): V3[] => Array.from({ length: sides }, (_, k) => spot(i, k));
    this.face(cap(0), end(0), mid);
    this.face(cap(last).reverse(), end(last), mid);
  }

  leaf(at: V3, size: number, normal: V3, tile: Leaf, look: LeafLook, turn: number): void {
    const level = look.level ?? this.now;
    if (level > this.wanted) return;
    const s = look.shade ?? 1;
    const c = hue(look.color);
    this.cards.push({
      level, at: apply(this.place, at), normal, size, tile: LEAF[tile], color: [c[0] * s, c[1] * s, c[2] * s], turn,
      far: look.far ?? 1, sway: look.sway ?? 1, year: YEAR[look.year ?? 'evergreen'],
    });
  }

  done(): Shape {
    return { solid: this.faces.length ? solidOf(this.faces) : null, leaves: this.cards.length ? leavesOf(this.cards) : null };
  }
}

const counts = (list: readonly { level: Level }[], each: (item: never) => number): number[] =>
  LEVELS.map((l) => list.reduce((n, f) => (f.level <= l ? n + each(f as never) : n), 0));

function solidOf(faces: Face[]): Solid {
  const upTo = counts(faces, (f: Face) => (f.corners.length - 2) * 3);
  const total = upTo[3];
  const s: Solid = {
    position: new Float32Array(total * 3), normal: new Float32Array(total * 3), color: new Float32Array(total * 3),
    grow: new Float32Array(total * 4), kind: new Float32Array(total), upTo,
  };
  let i = 0;
  for (const level of LEVELS) {
    for (const f of faces) {
      if (f.level !== level) continue;
      for (let k = 1; k < f.corners.length - 1; k++) {
        for (const c of [0, k, k + 1]) {
          s.position.set(f.corners[c], i * 3);
          s.normal.set(f.normals[c], i * 3);
          s.color.set(f.color, i * 3);
          s.grow.set(f.root, i * 4);
          s.grow[i * 4 + 3] = level;
          s.kind[i] = f.kind;
          i++;
        }
      }
    }
  }
  return s;
}

const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] as const;
const SHEET = 256;
function leavesOf(cards: Card[]): Leaves {
  const upTo = counts(cards, () => 6);
  const total = upTo[3];
  const l: Leaves = {
    position: new Float32Array(total * 3), normal: new Float32Array(total * 3), color: new Float32Array(total * 3),
    uv: new Float32Array(total * 2), card: new Float32Array(total * 3), grow: new Float32Array(total * 3), upTo,
  };
  let i = 0;
  for (const level of LEVELS) {
    for (const q of cards) {
      if (q.level !== level) continue;
      const [c, s] = [Math.cos(q.turn) * q.size, Math.sin(q.turn) * q.size];
      for (const [a, b] of CORNERS) {
        l.position.set(q.at, i * 3);
        l.normal.set(q.normal, i * 3);
        l.color.set(q.color, i * 3);
        l.uv.set([(q.tile + 0.5 + a * 0.485) / 4, (64 + SHEET * (0.5 + b * 0.485)) / (SHEET + 64)], i * 2);
        l.card.set([a * c - b * s, a * s + b * c, q.sway], i * 3);
        l.grow.set([level, q.far, q.year], i * 3);
        i++;
      }
    }
  }
  return l;
}

/** How large a shape is, in units, with all its detail grown. */
export function extent(shapes: readonly Shape[]): { low: V3; high: V3 } {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (const { solid, leaves } of shapes) {
    for (const p of [solid?.position, leaves?.position]) {
      if (!p) continue;
      for (let i = 0; i < p.length; i++) {
        low[i % 3] = Math.min(low[i % 3], p[i]);
        high[i % 3] = Math.max(high[i % 3], p[i]);
      }
    }
  }
  return { low: low as unknown as V3, high: high as unknown as V3 };
}
