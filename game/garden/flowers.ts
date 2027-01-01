import type { FlowerSheet } from './art.ts';
import type { Home } from './beds.ts';
import list from './flowers.json' with { type: 'json' };
// The flower book's contents: everything known of each flower, and the parts of the world they come from.

export interface Flower {
  id: string;
  name: string;
  /** Its botanical name, and where it grows wild. */
  latin: string;
  native: string;
  region: string;
  seasons: string[];
  home: Home;
  /** How tall the real one grows, in meters, from and to. */
  height: number[];
  /** How far apart they are planted, in units. */
  apart: number;
  /** One or two colors each, parted by a stroke. */
  colors: string[];
  /** Its pictures from above: width, height, foot from the left and the top, rows of colors, looks. */
  sheet: number[];
}
export const FLOWERS: readonly Flower[] = list as Flower[];
export const flowerOf = (id: string): Flower | undefined => FLOWERS.find((f) => f.id === id);
// Petals in the pictures come from their photographs, and CC BY asks that they are named. All of them: studio/flowers/draw/CREDITS.md.
export const THANKS =
  'Some petals come from photographs by Gianni Del Bufalo, Hibiki Katayama, Sandy Wolkenberg, udcmrk and greenjay6 on iNaturalist (CC BY 4.0), cut out and repainted.';
/** How tall the real one grows, in words. */
export const tall = ([a, b]: readonly number[]): string => {
  const cm = (m: number): number => Math.round(m * 100);
  return b < 1 ? `${cm(a)} to ${cm(b)} cm` : `${a.toFixed(1)} to ${b.toFixed(1)} m`;
};
const PPU = 220;
export const SHEETS: Record<string, FlowerSheet> = Object.fromEntries(
  FLOWERS.map(({ id, sheet: [w, h, x, y, colors, looks] }) => [id, { w, h, x, y, colors, looks, ppu: PPU }]),
);

export interface Chapter {
  id: string;
  name: string;
  emblem: string;
  has(f: Flower): boolean;
}
const region = (id: string, name: string, emblem: string): Chapter => ({ id, name, emblem, has: (f) => f.region === id });
const season = (id: string, name: string, emblem: string): Chapter => ({ id, name, emblem, has: (f) => f.seasons.includes(id) });
export const REGIONS: readonly Chapter[] = [
  region('europe', 'Europe', 'foxglove'),
  region('mediterranean', 'Mediterranean and Western Asia', 'tulip'),
  region('east-asia', 'East Asia', 'peony'),
  region('south-asia', 'South and Southeast Asia', 'lotus'),
  region('africa', 'Africa', 'gladiolus'),
  region('north-america', 'North America', 'echinacea'),
  region('mexico', 'Mexico, Central America and the Caribbean', 'dahlia'),
  region('south-america', 'South America', 'fuchsia'),
  region('oceania', 'Australia, New Zealand and the Pacific', 'kangaroo-paw'),
];
export const OTHERS: readonly Chapter[] = [
  season('spring', 'Flowers of spring', 'crocus'),
  season('summer', 'Flowers of summer', 'poppy'),
  season('autumn', 'Flowers of autumn', 'aster'),
  { id: 'water', name: 'For the pond', emblem: 'waterlily', has: (f) => f.home !== 'land' },
];
