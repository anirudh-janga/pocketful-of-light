import type { FlowerSheet } from './art.ts';
import type { Home } from './beds.ts';
import type { Built } from './built.ts';
import type { Dug } from './dig.ts';
import type { Part } from './mixes.ts';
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
  /** Not a flower at all, but something that is set up. */
  built?: Built;
  /** Or something that is dug. */
  dug?: Dug;
  /** Or several flowers that are planted together, and how to get others instead. */
  mix?: readonly Part[];
  again?: () => Flower;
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
  /** Whether a color belongs here, in a chapter about one color. */
  paints?(color: string): boolean;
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

/** What people call a color. */
function called(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255);
  const [high, low] = [Math.max(r, g, b), Math.min(r, g, b)];
  const d = high - low;
  if (high > 0.84 && d < 0.17) return 'white';
  if (high < 0.4) return 'dark';
  const hue = (60 * (high === r ? (g - b) / d + 6 : high === g ? (b - r) / d + 2 : (r - g) / d + 4)) % 360;
  if (hue >= 330 || hue < 14) return (hue >= 330 || low > 0.4) && high - low < 0.72 && high > 0.6 ? 'pink' : 'red';
  if (hue < 38) return 'orange';
  if (hue < 66) return 'yellow';
  if (hue < 170) return 'green';
  if (hue < 246) return 'blue';
  return hue < 292 ? 'purple' : 'pink';
}
const color = (id: string, paint: string): Chapter & { paint: string } => ({
  id,
  name: `${id[0].toUpperCase()}${id.slice(1)} flowers`,
  emblem: '',
  paint,
  has: (f) => f.colors.some((c) => called(c) === id),
  paints: (c) => called(c) === id,
});
export const COLORS = [
  color('white', '#fbf8f2'),
  color('yellow', '#f6d23a'),
  color('orange', '#f58a2a'),
  color('red', '#d9202a'),
  color('pink', '#f08fb4'),
  color('purple', '#8a5cc8'),
  color('blue', '#4a78d8'),
  color('green', '#9dbb5a'),
  color('dark', '#3a1c26'),
];
