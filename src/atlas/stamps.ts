import type { Chart } from './chart.ts';
import { INK } from './inks.ts';
import type { Ink } from './inks.ts';
// Small pictures, dot by dot, that are stamped on the chart. A letter is an ink and a point is nothing.
const LETTERS: Record<string, Ink> = {
  k: INK.line, w: INK.white, c: INK.wall, r: INK.roof, R: INK.roofDark, s: INK.spruce, S: INK.spruceDark, l: INK.leaf, L: INK.leafDark,
  t: INK.trunk, g: INK.gold, e: INK.red, b: INK.cow, d: INK.duck, G: INK.coach,
};
export interface Stamp { rows: readonly string[]; /** the dot that stands on the spot, from the left and the top */ foot: readonly [number, number] }
const stamp = (picture: string, foot: readonly [number, number]): Stamp => ({ rows: picture.trim().split(/\s+/), foot });

export const STAMPS = {
  spruce: stamp('..S.. ..S.. .sSS. .sSS. ssSSS ..t..', [2, 5]),
  maple: stamp('.lll. llLll lLlLL .LLL. ..t..', [2, 4]),
  house: stamp('..k.. .krk. krrRk kcgck kkkkk', [2, 3]),
  barn: stamp('..kkkkk.. .krrrrRk. krrrrrRRk kttttttk. kttkkttk. kkkkkkkk.', [4, 4]),
  station: stamp('....k.... ...keee.. ...keee.. ...k..... .kkkkkkk. krrrrrRRk krrrrRRRk kcgcccgck kcccGccck kkkkkkkkk', [4, 8]),
  halt: stamp('..kkk.. .krrrk. krrrrrk kcktkck kcktkck kkkkkkk', [3, 5]),
  frame: stamp('ggg.....ggg g.........g ........... ........... ........... ........... ........... g.........g ggg.....ggg', [5, 6]),
  cow: stamp('...bk bwbbw bbwb. k..k.', [2, 3]),
  duck: stamp('.dd dd.', [1, 1]),
  coach: stamp('kkk kGk kkk', [1, 1]),
  engine: stamp('.kkk. kGgGk kGGGk kGgGk .kkk.', [2, 2]),
} as const;

const UP = stamp('...k... ..kek.. ..kek.. .keeek. .keeek. keekeek kkk.kkk', [3, 3]);
const ASLANT = stamp('.kkkkkk .keeeek ..keeek .keekek keek.kk kek.... .k.....', [3, 3]);
/** A quarter turn, as a clock goes. */
const quarter = ({ rows, foot }: Stamp): Stamp =>
  ({ rows: rows.map((_, y) => rows.map((_row, x) => rows[rows.length - 1 - x][y]).join('')), foot });
/** Which way you look, in eight: up first, and on round as a clock goes. */
export const ARROWS: readonly Stamp[] = [0, 1, 2, 3].flatMap((k) =>
  [UP, ASLANT].map((way) => Array.from({ length: k }).reduce<Stamp>((s) => quarter(s), way)));

export function press(chart: Chart, { rows, foot }: Stamp, x: number, y: number): void {
  rows.forEach((row, j) => [...row].forEach((letter, i) => {
    if (letter !== '.') chart.put(Math.round(x) - foot[0] + i, Math.round(y) - foot[1] + j, LETTERS[letter]);
  }));
}

/** Capital letters, five dots wide and seven high: each row is a number, its dots counted 16, 8, 4, 2, 1. */
const TYPE: Record<string, readonly number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 14], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31], ' ': [0, 0, 0, 0, 0, 0, 0],
};
export const TALL = 7;
export const widthOf = (text: string): number => text.length * 6 - 1;

/** Writes a name with its middle on a spot, with a dark edge all round so that it can be read on anything. */
export function write(chart: Chart, text: string, x: number, y: number, ink: Ink = INK.white): void {
  const [left, top] = [Math.round(x - widthOf(text) / 2), Math.round(y - TALL / 2)];
  const dots = [...text].flatMap((letter, n) => TYPE[letter].flatMap((row, j) =>
    [0, 1, 2, 3, 4].filter((i) => row & (16 >> i)).map((i) => [left + n * 6 + i, top + j] as const)));
  for (const [i, j] of dots) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) chart.put(i + a, j + b, INK.line);
  for (const [i, j] of dots) chart.put(i, j, ink);
}
