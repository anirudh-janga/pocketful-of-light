import type { V3 } from '../lib/matrix.ts';
// What a surface can be told: its colour, and what it is made of. Numbers only, so that
// shapes can be made and measured without a screen.

/** What a surface is made of. The marks on it are drawn by the graphics chip. */
export const KIND = {
  plain: 0, stone: 1, boards: 2, plaster: 3, shingle: 4, glass: 5, metal: 6, lamp: 7, fur: 8, stem: 9, rock: 10,
  /** what fills a crown behind its leaves. It goes with them, and shrinks into its middle */
  leafy: 11,
  /** fur with markings: a pale coat, and patches of the paint's own colour where its `mark` says */
  pied: 12,
  /** a stem that grows from the ground, and all it carries: it also leans out of the way of your feet */
  flower: 13,
  /** glass with a flame behind it that is burning, whatever the hour; a lamp only shines when it grows dark */
  flame: 14,
} as const;
export type Kind = keyof typeof KIND;
export interface Paint {
  color: string;
  kind?: Kind;
  /** For pied fur: how far inside a patch a spot is, from -1 well outside to 1 well inside. */
  /** For boards: 1 for a small shingle, which snow buries. */
  /** For glass: the `pane` of a room, whose lamp somebody lights and puts out. */
  mark?: (at: V3) => number;
}
/** What a surface is made of and how marked it is, as one number: the kind, and up to 0.45 either way. */
export function kindAt({ kind = 'plain', mark }: Paint, at: V3): number {
  return KIND[kind] + (mark ? Math.max(-1, Math.min(1, mark(at))) * 0.45 : 0);
}

export const ROOMS = 4; // lamps of its own that a home can have
const STEP = 0.2;
/** Glass with a room behind it, from 0 up. Without this mark, it lights up with the lamps outside. */
export const pane = (room: number) => (): number => (room + 1) * STEP;
/** How far apart two rooms are in `kindAt`, for the graphics chip. */
export const ROOM_STEP = STEP * 0.45;

/** The drawn sheet of leaves: a bough of each tree, small leaves for hedges and window boxes, blossom, and one leaf of each
 * kind by itself, for those that fall. */
export const LEAF = {
  maple: 0, birch: 1, spruce: 2, larch: 3, round: 4, blossom: 5, single: 6, mapleLeaf: 7, birchLeaf: 8, larchTuft: 9, spruceTip: 10,
} as const;
export type Leaf = keyof typeof LEAF;
/** How many dots wide and high the sheet is. */
export const SHEET = [2048, 768] as const;
/** Where each picture lies on it: from the left, from the top, and how many dots across. In the order of LEAF. */
export const LEAF_AT: readonly (readonly [x: number, y: number, size: number])[] = [
  [0, 0, 512], [512, 0, 512], [1024, 0, 512], [1536, 0, 512], [0, 512, 256], [256, 512, 256],
  [512, 512, 128], [640, 512, 128], [768, 512, 128], [896, 512, 128], [1024, 512, 128],
];
/** Where a corner of a card finds its picture on the sheet. `a` and `b` are -1 or 1. */
export function leafUv(tile: number, a: number, b: number): [number, number] {
  const [x, y, size] = LEAF_AT[tile];
  return [(x + size * (0.5 + a * 0.485)) / SHEET[0], 1 - (y + size * (0.5 - b * 0.485)) / SHEET[1]];
}
/** evergreen keeps its colour, turning leaves go gold and fall, blossom is for spring; falling ones are
 * on their way down in autumn; and summer is for what is planted out, and brought in before the snow */
export const YEAR = { evergreen: 0, turning: 1, blossom: 2, falling: 3, summer: 4 } as const;

const linear = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const known = new Map<string, V3>();
/** A colour as light: red, green and blue, each from 0 to 1. */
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
