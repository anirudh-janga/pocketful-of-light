import type { V3 } from '../lib/matrix.ts';
// What a surface can be told: its colour, and what it is made of. Numbers only, so that
// shapes can be made and measured without a screen.

/** What a surface is made of. The marks on it are drawn by the graphics chip. */
export const KIND = {
  plain: 0, stone: 1, boards: 2, plaster: 3, shingle: 4, glass: 5, metal: 6, lamp: 7, fur: 8, stem: 9, rock: 10,
} as const;
export type Kind = keyof typeof KIND;
export interface Paint { color: string; kind?: Kind }

/** The drawn sheet of leaves: four pictures side by side, each this many dots across, over a white strip. */
export const LEAF = { round: 0, needle: 1, strand: 2, blossom: 3 } as const;
export type Leaf = keyof typeof LEAF;
export const LEAF_DOTS = 256;
export const LEAF_STRIP = 64;
/** evergreen keeps its colour, turning leaves go gold and fall, blossom is for spring */
export const YEAR = { evergreen: 0, turning: 1, blossom: 2 } as const;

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
